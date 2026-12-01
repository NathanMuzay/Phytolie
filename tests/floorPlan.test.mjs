import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { reconstructFloor } from '../server/floorPlan.mjs';
import { estimatePlacement, homeLevels, luxPoints, newHome, validateHome, validPosition } from '../src/features/home/home.ts';
import { gardenWithHome } from '../src/features/home/homeGarden.ts';

test('A plan with an outer rectangle and partition produces editable walls and scaled rooms', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><path fill="white" d="M0 0h480v320H0z"/><path fill="none" stroke="black" stroke-width="8" d="M40 40h400v240H40z M240 40v240"/></svg>';
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const floor = { ...newHome(), ...await reconstructFloor({ image: `data:image/png;base64,${png.toString('base64')}`, widthMeters: 10 }) };
  validateHome(floor);
  assert.equal(floor.width, 10);
  assert.ok(Math.abs(floor.height - 6) < .2);
  assert.equal(floor.walls.length, 5);
  assert.ok(floor.walls.some(wall => wall.exterior));
  assert.equal(floor.areas.length, 2);
  assert.ok(floor.areas.every(room => room.width > 4.5 && room.width < 5));
  const reference = await sharp(Buffer.from(floor.background.split(',')[1], 'base64')).metadata();
  assert.ok(Math.abs(reference.width / reference.height - floor.width / floor.height) < .01);
  assert.ok(reference.width < 960);
});

test('A blank plan or a width without a usable scale is rejected', async () => {
  const png = await sharp({ create: { width: 256, height: 256, channels: 3, background: 'white' } }).png().toBuffer();
  const image = `data:image/png;base64,${png.toString('base64')}`;
  await assert.rejects(reconstructFloor({ image, widthMeters: 10 }), { status: 422 });
  await assert.rejects(reconstructFloor({ image, widthMeters: 0 }), { status: 400 });
});

test('An L-shaped room keeps a measurement zone inside its walls', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><path fill="white" d="M0 0h480v320H0z"/><path fill="none" stroke="black" stroke-width="8" d="M40 40h400v90H185v150H40z"/></svg>';
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const floor = { ...newHome(), ...await reconstructFloor({ image: `data:image/png;base64,${png.toString('base64')}`, widthMeters: 10 }) };
  validateHome(floor);
  assert.equal(floor.areas.length, 1, JSON.stringify(floor.areas));
  const [room] = floor.areas;
  assert.ok(room.x + room.width <= 3.65 || room.y + room.height <= 2.25);
  assert.equal(luxPoints(floor).length, 1);
});

test('A turning corridor keeps both arms as editable zones', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><path fill="white" d="M0 0h480v320H0z"/><path fill="none" stroke="black" stroke-width="6" d="M40 40h400v54H94v186H40z"/></svg>';
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const floor = { ...newHome(), ...await reconstructFloor({ image: `data:image/png;base64,${png.toString('base64')}`, widthMeters: 10 }) };
  validateHome(floor);
  assert.equal(floor.areas.length, 2, JSON.stringify(floor.areas));
  assert.ok(floor.areas.every(area => area.name.startsWith('Couloir')));
  assert.ok(floor.areas.some(area => area.width > area.height));
  assert.ok(floor.areas.some(area => area.height > area.width));
});

test('A hatched terrace beyond the wall bounds extends the crop without changing the wall scale', async () => {
  const hatch = Array.from({ length: 25 }, (_, i) => `M${248 + i * 5} 68v192`).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><path fill="white" d="M0 0h480v320H0z"/><path fill="none" stroke="black" stroke-width="8" d="M40 40h200v240H40z"/><path stroke="#b0b0b0" stroke-width="2" d="${hatch}"/></svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const floor = { ...newHome(), ...await reconstructFloor({ image: `data:image/png;base64,${png.toString('base64')}`, widthMeters: 8 }) };
  validateHome(floor);
  assert.equal(floor.areas.filter(area => area.kind === 'room').length, 1);
  const [terrace] = floor.areas.filter(area => area.kind === 'garden');
  assert.ok(terrace.x >= 7.7 && terrace.width >= 2);
  assert.ok(floor.width > 10);
  assert.ok(Math.max(...floor.walls.map(wall => wall.end.x)) <= 8.001);
  assert.ok(luxPoints(floor).some(point => point.label === 'Zone extérieure'));
});

test('Door gaps and light window strokes can close rooms without being exported as walls', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><path fill="white" d="M0 0h480v320H0z"/><path fill="none" stroke="black" stroke-width="8" d="M40 40h400v240H40v-85 M40 125V40 M240 40v90 M240 164v116"/><path stroke="#a0a0a0" stroke-width="2" d="M40 125v70"/></svg>';
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const floor = await reconstructFloor({ image: `data:image/png;base64,${png.toString('base64')}`, widthMeters: 10 });
  validateHome({ ...newHome(), ...floor });
  assert.equal(floor.areas.length, 2);
  assert.ok(floor.areas.some(room => room.windows.length));
  const points = luxPoints({ ...newHome(), ...floor });
  assert.ok(points.some(point => point.label === 'Près de la fenêtre'));
  assert.ok(points.every(point => floor.areas.some(room => room.name === point.room && point.x > room.x && point.x < room.x + room.width && point.y > room.y && point.y < room.y + room.height)));
  const vertical = floor.walls.filter(wall => wall.start.x === wall.end.x);
  const yInsideBothGaps = floor.height * .45;
  assert.ok(vertical.some(wall => wall.start.x > 9));
  assert.ok(vertical.filter(wall => wall.start.x < 6).every(wall => wall.end.y < yInsideBothGaps || wall.start.y > yInsideBothGaps));
});

test('Positions and estimates resolve their own level and duplicate area IDs are rejected', () => {
  const area = { id: 'base', kind: 'room', name: 'Salon', x: 1, y: 1, width: 4, height: 3, windows: [], shade: 'none' };
  const level = { ...newHome(), floor: 1, areas: [{ ...area, id: 'upper', name: 'Bureau' }] };
  const home = { ...newHome(), areas: [area], levels: [level] };
  const position = { areaId: 'upper', x: 2, y: 2, height: .5 };
  validateHome(home);
  assert.deepEqual(homeLevels(home).map(item => item.floor), [0, 1]);
  assert.equal(validPosition(position, home), true);
  assert.equal(validPosition(position, homeLevels(home)[0]), false);
  assert.ok(estimatePlacement(home, position, 'Monstera').reasons.some(reason => reason.includes('Étage déclaré : 1')));
  const garden = gardenWithHome({ plants: [{ id: 'p', room: 'Salon', species: 'Monstera' }], reminders: false }, home, { p: position });
  assert.equal(garden.plants[0].room, 'Bureau');
  assert.throws(() => validateHome({ ...home, levels: [{ ...level, areas: [area] }] }), /identifiant/);
  assert.throws(() => validateHome({ ...home, dwelling: 'apartment' }), /seul niveau/);
});
