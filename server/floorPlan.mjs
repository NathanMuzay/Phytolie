import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { HttpError } from './errors.mjs';

function scanWalls(mask, width, height, transpose, minimumFraction = .065) {
  const across = transpose ? height : width;
  const rows = transpose ? width : height;
  const minimum = Math.max(12, Math.round(Math.min(width, height) * minimumFraction));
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
      const samples = [];
      for (let i = 1; i <= 9; i++) {
        const along = Math.floor(start + (end - start) * i / 10);
        let dark = 0;
        for (let row = first; row <= last; row++) dark += mask[transpose ? along * width + row : row * width + along];
        if (dark) samples.push(dark);
      }
      samples.sort((a, b) => a - b);
      return {
        start: transpose ? { x: center, y: start } : { x: start, y: center },
        end: transpose ? { x: center, y: end } : { x: end, y: center },
        thickness: samples[Math.floor(samples.length / 2)] ?? last - first + 1,
      };
    });
}

function roomBarriers(segments, pixels, width, height) {
  const barriers = new Uint8Array(width * height);
  const tolerance = Math.max(3, Math.round(Math.min(width, height) * .018));
  const gap = Math.round(Math.min(width, height) * .16);
  const axes = [true, false].map(horizontal => {
    const horizontalWalls = segments.filter(wall => (wall.start.y === wall.end.y) === horizontal);
    const cross = horizontal ? 'y' : 'x';
    const along = horizontal ? 'x' : 'y';
    const tracks = [];
    for (const wall of horizontalWalls.sort((a, b) => b.thickness - a.thickness)) {
      const coordinate = wall.start[cross];
      let track = tracks.find(candidate => Math.abs(candidate.coordinate - coordinate) <= tolerance);
      if (!track) { track = { coordinate, spans: [] }; tracks.push(track); }
      track.spans.push({ start: wall.start[along], end: wall.end[along], thickness: wall.thickness });
    }
    return tracks;
  });
  for (const [axis, tracks] of axes.entries()) {
    const horizontal = axis === 0;
    const perpendicular = axes[1 - axis];
    for (const { coordinate, spans } of tracks) {
      const visibleConnector = (start, end) => {
        if (end - start > Math.min(width, height) * .4) return false;
        const across = horizontal ? height : width;
        for (let row = Math.max(0, Math.round(coordinate) - tolerance); row < Math.min(across, Math.round(coordinate) + tolerance + 1); row++) {
          let covered = 0;
          for (let i = start; i < end; i++) if (pixels[horizontal ? row * width + i : i * width + row] < 228) covered++;
          if (covered >= (end - start) * .68) return true;
        }
        return false;
      };
      spans.sort((a, b) => a.start - b.start);
      const connected = [];
      for (const span of spans) {
        const last = connected.at(-1);
        const junctions = last && perpendicular.filter(track => track.coordinate > last.end && track.coordinate < span.start &&
          track.spans.some(side => Math.abs(side.start - coordinate) <= tolerance * 2 || Math.abs(side.end - coordinate) <= tolerance * 2));
        if (last && (span.start - last.end <= gap || (!horizontal && junctions.length >= 2) || visibleConnector(last.end, span.start))) last.end = Math.max(last.end, span.end);
        else connected.push({ ...span });
      }
      for (const { start, end, thickness } of connected) {
        const reach = (edge, direction) => {
          const crossing = perpendicular.filter(track => Math.abs(track.coordinate - edge) <= gap &&
            track.spans.some(span => span.start - tolerance <= coordinate && span.end + tolerance >= coordinate));
          if (crossing.some(track => Math.abs(track.coordinate - edge) <= tolerance)) return edge;
          const stops = crossing.filter(track => (track.coordinate - edge) * direction > 0);
          return stops.length ? (direction < 0 ? Math.max : Math.min)(...stops.map(track => track.coordinate)) : edge;
        };
        const from = Math.max(0, Math.floor(reach(start, -1) - tolerance));
        const to = Math.min(horizontal ? width : height, Math.ceil(reach(end, 1) + tolerance));
        const half = Math.max(tolerance, Math.min(10, Math.ceil(thickness / 2)));
        const low = Math.max(0, Math.round(coordinate) - half);
        const high = Math.min(horizontal ? height : width, Math.round(coordinate) + half + 1);
        for (let row = low; row < high; row++) {
          if (horizontal) barriers.fill(1, row * width + from, row * width + to);
          else for (let i = from; i < to; i++) barriers[i * width + row] = 1;
        }
      }
    }
  }
  return barriers;
}

function largestRoomRectangle(mask, width, bounds, minimum) {
  const { left, right, top, bottom } = bounds;
  const columns = right - left + 1;
  const heights = new Int32Array(columns + 1);
  const stack = new Int32Array(columns);
  let best;
  let bestArea = 0;
  // Each row gives the heights of uninterrupted columns in this room.
  for (let y = top; y <= bottom; y++) {
    let size = 0;
    for (let column = 0; column <= columns; column++) {
      if (column < columns) heights[column] = mask[y * width + left + column] === 2 ? heights[column] + 1 : 0;
      while (size && heights[stack[size - 1]] > heights[column]) {
        const height = heights[stack[--size]];
        const start = size ? stack[size - 1] + 1 : 0;
        const width = column - start;
        if (width >= minimum && height >= minimum && width * height > bestArea) {
          best = { x: left + start, y: y - height + 1, width, height };
          bestArea = width * height;
        }
      }
      if (column < columns) stack[size++] = column;
    }
  }
  return best;
}

function isCorridor({ width, height }, scale) {
  const narrow = Math.min(width, height);
  const long = Math.max(width, height);
  return narrow * scale <= 1.8 && long * scale >= 2 && long >= narrow * 2.6;
}

function enclosedRooms(mask, width, height, scale) {
  const queue = new Int32Array(mask.length);
  const rooms = [];
  const minimum = Math.max(8, Math.ceil(.5 / scale));
  for (let index = 0; index < mask.length; index++) {
    if (mask[index]) continue;
    let tail = 0, left = width, right = 0, top = height, bottom = 0;
    const push = id => { if (!mask[id]) { mask[id] = 2; queue[tail++] = id; } };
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
    if (left > 0 && top > 0 && right < width - 1 && bottom < height - 1 && right - left + 1 >= minimum && bottom - top + 1 >= minimum) {
      const bounds = { left, right, top, bottom };
      const room = largestRoomRectangle(mask, width, bounds, minimum);
      if (room && room.width * room.height * scale ** 2 >= .5) {
        rooms.push(room);
        if (isCorridor(room, scale)) {
          for (let y = room.y; y < room.y + room.height; y++) mask.fill(1, y * width + room.x, y * width + room.x + room.width);
          const branch = largestRoomRectangle(mask, width, bounds, minimum);
          if (branch && isCorridor(branch, scale)) rooms.push(branch);
        }
      }
    }
    for (let i = 0; i < tail; i++) mask[queue[i]] = 1;
  }
  return rooms;
}

// Decking and terrace hatches form repeated straight light-grey strokes.
// Require the same pattern in both halves of a tile to reject text and symbols.
function hasDeckHatching(pixels, width, x, y, size, transpose) {
  const half = size / 2;
  const strokes = [];
  for (let across = 0; across < size; across++) {
    let first = 0, second = 0;
    for (let along = 0; along < size; along++) {
      const offset = transpose ? (y + across) * width + x + along : (y + along) * width + x + across;
      const value = pixels[offset];
      if (value >= 95 && value <= 237) {
        if (along < half) first++;
        else second++;
      }
    }
    if (Math.min(first, second) < half * .65) continue;
    const last = strokes.at(-1);
    if (last && last.end === across - 1) last.end = across;
    else strokes.push({ start: across, end: across });
  }
  const narrow = strokes.filter(stroke => stroke.end - stroke.start < size / 8);
  if (narrow.length < 4) return false;
  const gaps = narrow.slice(1).map((stroke, i) => stroke.start - narrow[i].start);
  const pitch = gaps.toSorted((a, b) => a - b)[Math.floor(gaps.length / 2)];
  return gaps.filter(gap => Math.abs(gap - pitch) <= Math.max(1, pitch * .25)).length >= gaps.length * .75;
}

function deckAreas(pixels, width, height, building, interiors, scale) {
  const tile = Math.max(16, 2 * Math.round(Math.min(width, height) * .035));
  const columns = Math.floor(width / tile), rows = Math.floor(height / tile);
  if (!columns || !rows) return [];
  const tiles = new Uint8Array(columns * rows);
  const padding = Math.min(Math.round(5 / scale), Math.round(Math.min(width, height) * .3));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const x = col * tile, y = row * tile;
      if (x + tile < building.left - padding || y + tile < building.top - padding || x > building.right + padding || y > building.bottom + padding) continue;
      if (interiors.some(room => x < room.x + room.width && x + tile > room.x && y < room.y + room.height && y + tile > room.y)) continue;
      if (hasDeckHatching(pixels, width, x, y, tile, false) || hasDeckHatching(pixels, width, x, y, tile, true)) tiles[row * columns + col] = 2;
    }
  }
  const decks = [];
  const bounds = { left: 0, top: 0, right: columns - 1, bottom: rows - 1 };
  const minimum = Math.max(2, Math.ceil(.5 / (tile * scale)));
  while (decks.length < 12) {
    const deck = largestRoomRectangle(tiles, columns, bounds, minimum);
    if (!deck || deck.width * deck.height * (tile * scale) ** 2 < 1.5) break;
    decks.push({ x: deck.x * tile, y: deck.y * tile, width: deck.width * tile, height: deck.height * tile });
    for (let row = deck.y; row < deck.y + deck.height; row++) tiles.fill(0, row * columns + deck.x, row * columns + deck.x + deck.width);
  }
  return decks;
}

// Only infer a glazed opening when two solid wall ends bound a continuous light
// stroke and a room has a matching perimeter edge. Furniture and open doors
// without a straight connector are deliberately ignored.
function exteriorWindows(segments, rooms, pixels, width, height, origin, scale) {
  const tolerance = Math.max(3, Math.round(Math.min(width, height) * .026));
  for (const room of rooms) {
    for (const side of ['top', 'right', 'bottom', 'left']) {
      const horizontal = side === 'top' || side === 'bottom';
      const far = side === 'bottom' || side === 'right';
      const edge = horizontal ? room.y + (far ? room.height : 0) : room.x + (far ? room.width : 0);
      const from = horizontal ? room.x : room.y;
      const length = horizontal ? room.width : room.height;
      const oppositeOccupied = rooms.some(other => other !== room && (() => {
        const outerEdge = horizontal ? other.y + (far ? 0 : other.height) : other.x + (far ? 0 : other.width);
        const start = horizontal ? other.x : other.y;
        const extent = horizontal ? other.width : other.height;
        return Math.abs(outerEdge - edge) <= tolerance * 2 * scale && Math.min(start + extent, from + length) - Math.max(start, from) > .35;
      })());
      if (oppositeOccupied) continue;
      const across = horizontal ? 'y' : 'x', along = horizontal ? 'x' : 'y';
      const target = edge / scale + origin[across];
      const low = from / scale + origin[along], high = (from + length) / scale + origin[along];
      const tracks = segments.filter(wall => wall.start[across] === wall.end[across] && Math.abs(wall.start[across] - target) <= tolerance)
        .sort((a, b) => a.start[along] - b.start[along]);
      for (let index = 1; index < tracks.length; index++) {
        const first = tracks[index - 1], second = tracks[index];
        const start = first.end[along], end = second.start[along];
        if (Math.abs(first.start[across] - second.start[across]) > tolerance / 2 ||
          start < low || end > high || (end - start) * scale < .4 || (end - start) * scale > 4) continue;
        const center = Math.round((first.start[across] + second.start[across]) / 2);
        const axisLimit = horizontal ? height : width;
        let support = 0;
        for (let row = Math.max(0, center - tolerance); row <= Math.min(axisLimit - 1, center + tolerance); row++) {
          let light = 0;
          for (let p = start; p < end; p++) {
            const value = pixels[horizontal ? row * width + p : p * width + row];
            if (value >= 95 && value < 230) light++;
          }
          support = Math.max(support, light / (end - start));
        }
        if (support >= .6 && room.windows.length < 30) room.windows.push({ id: randomUUID(), wall: side, offset: ((start + end) / 2 - low) * scale,
          width: (end - start) * scale, sill: .8, height: 1.2, filtered: false, obstruction: 'none' });
      }
    }
  }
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
  const horizontal = scanWalls(mask, width, height, false);
  const vertical = scanWalls(mask, width, height, true);
  const bottomOfWalls = Math.max(0, ...vertical.map(wall => wall.end.y));
  const margin = Math.round(height * .02);
  const candidates = horizontal.filter(wall => !vertical.length || wall.start.y <= bottomOfWalls + margin);
  const segments = [...candidates, ...vertical];
  if (segments.length < 2 || segments.length > 200) throw new HttpError(422, 'Les murs ne sont pas assez distincts. Importez une vue de dessus nette, avec des murs foncés sur fond clair.');
  const x0 = Math.min(...segments.map(w => w.start.x)), x1 = Math.max(...segments.map(w => w.end.x));
  const y0 = Math.min(...segments.map(w => w.start.y)), y1 = Math.max(...segments.map(w => w.end.y));
  const scale = widthMeters / (x1 - x0);
  const depth = (y1 - y0) * scale;
  if (!Number.isFinite(depth) || depth < 1 || depth > 100) throw new HttpError(422, 'La profondeur calculée sort des limites du plan. Vérifiez la largeur donnée et le cadrage.');
  // Close door-sized interruptions for room inference only. Keep the wall openings
  // in the editable geometry. Use lighter strokes here to include window edges.
  const softMask = Uint8Array.from(raster.data, value => value < 172 ? 1 : 0);
  const lighter = [...scanWalls(softMask, width, height, false, .045), ...scanWalls(softMask, width, height, true, .045)]
    .sort((a, b) => (b.end.x - b.start.x + b.end.y - b.start.y) - (a.end.x - a.start.x + a.end.y - a.start.y))
    .slice(0, 300);
  const barriers = roomBarriers([...segments, ...lighter], raster.data, width, height);
  const interiors = enclosedRooms(barriers, width, height, scale)
    .filter(r => r.x >= x0 && r.y >= y0 && r.x + r.width <= x1 && r.y + r.height <= y1);
  const decks = deckAreas(raster.data, width, height, { left: x0, top: y0, right: x1, bottom: y1 }, interiors, scale)
    .filter(deck => (Math.max(x1, deck.x + deck.width) - Math.min(x0, deck.x)) * scale <= 100 &&
      (Math.max(y1, deck.y + deck.height) - Math.min(y0, deck.y)) * scale <= 100);
  const left = Math.min(x0, ...decks.map(deck => deck.x));
  const top = Math.min(y0, ...decks.map(deck => deck.y));
  const right = Math.max(x1, ...decks.map(deck => deck.x + deck.width));
  const bottom = Math.max(y1, ...decks.map(deck => deck.y + deck.height));
  if ((right - left) * scale > 100 || (bottom - top) * scale > 100) decks.length = 0;
  const origin = decks.length ? { x: left, y: top } : { x: x0, y: y0 };
  const planRight = decks.length ? right : x1;
  const planBottom = decks.length ? bottom : y1;
  const point = p => ({ x: (p.x - origin.x) * scale, y: (p.y - origin.y) * scale });
  const walls = segments.map(w => ({ id: randomUUID(), start: point(w.start), end: point(w.end), thickness: Math.min(1, Math.max(.05, w.thickness * scale)) }));
  const area = (r, name, kind, shade) => ({ id: randomUUID(), name, kind, ...point(r), width: r.width * scale, height: r.height * scale, windows: [], shade });
  let roomNumber = 0, corridorNumber = 0;
  const areas = interiors.slice(0, 60 - decks.length).map(room => area(room,
    isCorridor(room, scale) ? `Couloir ${++corridorNumber}` : `Pièce ${++roomNumber}`, 'room', 'none'));
  const cropLeft = Math.floor(origin.x), cropTop = Math.floor(origin.y);
  const reference = await sharp(raster.data, { raw: { width, height, channels: raster.info.channels } })
    .extract({ left: cropLeft, top: cropTop, width: Math.ceil(planRight) - cropLeft, height: Math.ceil(planBottom) - cropTop })
    .png({ palette: true, colours: 128 }).toBuffer();
  exteriorWindows(segments, areas, raster.data, width, height, origin, scale);
  for (const wall of walls) {
    const horizontal = wall.start.y === wall.end.y;
    const cross = horizontal ? 'y' : 'x', along = horizontal ? 'x' : 'y';
    const extent = horizontal ? 'width' : 'height', across = horizontal ? 'height' : 'width';
    const line = wall.start[cross];
    const onEachSide = [false, true].map(far => areas.some(room => {
      const edge = room[cross] + (far ? room[across] : 0);
      const overlap = Math.min(wall.end[along], room[along] + room[extent]) - Math.max(wall.start[along], room[along]);
      return Math.abs(edge - line) < .65 && overlap >= Math.min(.8, (wall.end[along] - wall.start[along]) * .6);
    }));
    const minimum = ((horizontal ? y0 : x0) - origin[cross]) * scale;
    const perimeter = line - minimum < .4 || minimum + (horizontal ? depth : widthMeters) - line < .4;
    if (perimeter && onEachSide[0] !== onEachSide[1]) wall.exterior = true;
  }
  return { width: decks.length ? (planRight - origin.x) * scale : widthMeters, height: (planBottom - origin.y) * scale, walls,
    areas: [...areas, ...decks.map((deck, i) => area(deck, `Terrasse ${i + 1}`, 'garden', 'partial'))],
    background: `data:image/png;base64,${reference.toString('base64')}` };
}
