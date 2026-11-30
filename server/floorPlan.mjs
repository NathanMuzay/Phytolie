import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { HttpError } from './errors.mjs';

function scanWalls(mask, width, height, transpose) {
  const across = transpose ? height : width;
  const rows = transpose ? width : height;
  const minimum = Math.max(14, Math.round(Math.min(width, height) * .065));
  const bands = [];
  let previous = [];
  for (let row = 0; row < rows; row++) {
    const current = [];
    for (let start = 0; start < across;) {
      if (!mask[transpose ? start * width + row : row * width + start]) { start++; continue; }
      let end = start + 1;
      while (end < across && mask[transpose ? end * width + row : row * width + end]) end++;
      if (end - start >= minimum) {
        const band = previous.find(item => !current.includes(item) && Math.min(end, item.end) - Math.max(start, item.start) >= Math.min(end - start, item.end - item.start) * .78);
        if (band) {
          band.last = row;
          band.start = Math.min(start, band.start);
          band.end = Math.max(end, band.end);
          current.push(band);
        } else {
          const next = { first: row, last: row, start, end };
          bands.push(next);
          current.push(next);
        }
      }
      start = end;
    }
    previous = current;
  }
  return bands.filter(band => band.last > band.first && band.end - band.start >= 3 * (band.last - band.first + 1))
    .map(({ first, last, start, end }) => {
      const center = (first + last + 1) / 2;
      return {
        start: transpose ? { x: center, y: start } : { x: start, y: center },
        end: transpose ? { x: center, y: end } : { x: end, y: center },
        thickness: last - first + 1,
      };
    });
}

function enclosedRooms(mask, width, height) {
  const queue = new Int32Array(mask.length);
  const rooms = [];
  for (let index = 0; index < mask.length; index++) {
    if (mask[index]) continue;
    let tail = 0, left = width, right = 0, top = height, bottom = 0;
    const push = id => { if (!mask[id]) { mask[id] = 1; queue[tail++] = id; } };
    push(index);
    for (let head = 0; head < tail; head++) {
      const id = queue[head], x = id % width, y = Math.floor(id / width);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
      if (x > 0) push(id - 1);
      if (x < width - 1) push(id + 1);
      if (y > 0) push(id - width);
      if (y < height - 1) push(id + width);
    }
    const w = right - left + 1, h = bottom - top + 1;
    if (left > 0 && top > 0 && right < width - 1 && bottom < height - 1 && w >= 15 && h >= 15 && tail >= w * h * .9) {
      rooms.push({ x: left, y: top, width: w, height: h });
    }
  }
  return rooms;
}

export async function reconstructFloor(input) {
  const { image, widthMeters } = input;
  if (typeof image !== 'string' || image.length > 4_000_000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    throw new HttpError(400, 'Choisissez un plan JPEG, PNG ou WebP de moins de 3 Mo.');
  }
  if (!Number.isFinite(widthMeters) || widthMeters < 1 || widthMeters > 100) throw new HttpError(400, 'Indiquez la largeur réelle du plan, entre 1 et 100 m.');
  let raster;
  try {
    raster = await sharp(Buffer.from(image.split(',')[1], 'base64'), { limitInputPixels: 25_000_000 })
      .autoOrient().resize({ width: 960, height: 960, fit: 'inside' }).flatten({ background: '#ffffff' })
      .greyscale().raw().toBuffer({ resolveWithObject: true });
  } catch { throw new HttpError(422, 'Cette image ne peut pas être lue. Essayez une autre exportation du plan.'); }
  const { width, height } = raster.info;
  const mask = Uint8Array.from(raster.data, value => value < 95 ? 1 : 0);
  const segments = [...scanWalls(mask, width, height, false), ...scanWalls(mask, width, height, true)];
  if (segments.length < 2 || segments.length > 200) throw new HttpError(422, 'Les murs ne sont pas assez distincts. Importez une vue de dessus nette, avec des murs foncés sur fond clair.');
  const x0 = Math.min(...segments.map(w => w.start.x)), x1 = Math.max(...segments.map(w => w.end.x));
  const y0 = Math.min(...segments.map(w => w.start.y)), y1 = Math.max(...segments.map(w => w.end.y));
  const scale = widthMeters / (x1 - x0);
  const depth = (y1 - y0) * scale;
  if (!Number.isFinite(depth) || depth < 1 || depth > 100) throw new HttpError(422, 'La profondeur calculée sort des limites du plan. Vérifiez la largeur donnée et le cadrage.');
  // Flood-fill only the detected walls, so symbols and dimensions do not create rooms.
  const barriers = new Uint8Array(mask.length);
  for (const wall of segments) {
    const horizontal = wall.start.y === wall.end.y;
    const x = horizontal ? wall.start.x : Math.floor(wall.start.x - wall.thickness / 2);
    const y = horizontal ? Math.floor(wall.start.y - wall.thickness / 2) : wall.start.y;
    const right = horizontal ? wall.end.x : x + wall.thickness;
    const bottom = horizontal ? y + wall.thickness : wall.end.y;
    for (let row = y; row < bottom; row++) barriers.fill(1, row * width + x, row * width + right);
  }
  const point = p => ({ x: (p.x - x0) * scale, y: (p.y - y0) * scale });
  const walls = segments.map(w => ({ id: randomUUID(), start: point(w.start), end: point(w.end), thickness: Math.min(1, Math.max(.05, w.thickness * scale)) }));
  const areas = enclosedRooms(barriers, width, height)
    .filter(r => r.x >= x0 && r.y >= y0 && r.x + r.width <= x1 && r.y + r.height <= y1 && r.width * scale >= .5 && r.height * scale >= .5)
    .filter((r, i, all) => !all.some((s, j) => j !== i && r.x < s.x + s.width && s.x < r.x + r.width && r.y < s.y + s.height && s.y < r.y + r.height))
    .slice(0, 60)
    .map((r, i) => ({ id: randomUUID(), name: `Pièce ${i + 1}`, kind: 'room', ...point(r), width: r.width * scale, height: r.height * scale, windows: [], shade: 'none' }));
  return { width: widthMeters, height: depth, walls, areas };
}
