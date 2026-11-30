import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { reconstructFloor } from '../server/floorPlan.mjs';
import { estimatePlacement, homeLevels, newHome, validateHome, validPosition } from '../src/features/home/home.ts';
import { gardenWithHome } from '../src/features/home/homeGarden.ts';

test('A plan with an outer rectangle and partition produces editable walls and scaled rooms', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><path fill="white" d="M0 0h480v320H0z"/><path fill="none" stroke="black" stroke-width="8" d="M40 40h400v240H40z M240 40v240"/></svg>';
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const floor = { ...newHome(), ...await reconstructFloor({ image: `data:image/png;base64,${png.toString('base64')}`, widthMeters: 10 }) };
  validateHome(floor);
  assert.equal(floor.width, 10);
  assert.ok(Math.abs(floor.height - 6) < .2);
  assert.equal(floor.walls.length, 5);
  assert.equal(floor.areas.length, 2);
  assert.ok(floor.areas.every(room => room.width > 4.5 && room.width < 5));
});

test('A blank plan or a width without a usable scale is rejected', async () => {
  const png = await sharp({ create: { width: 256, height: 256, channels: 3, background: 'white' } }).png().toBuffer();
  const image = `data:image/png;base64,${png.toString('base64')}`;
  await assert.rejects(reconstructFloor({ image, widthMeters: 10 }), { status: 422 });
  await assert.rejects(reconstructFloor({ image, widthMeters: 0 }), { status: 400 });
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
});
