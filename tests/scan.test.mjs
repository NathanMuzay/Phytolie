import test from 'node:test';
import assert from 'node:assert/strict';
import { plantNeeds, fitInHome } from '../src/features/scan/plantFit.ts';
import { readPlantLabel, cleanBarcode } from '../server/label.mjs';

const window = { id: 'w1', wall: 'bottom', offset: 3, width: 3, sill: 0, height: 3, filtered: false, obstruction: 'none' };
const salon = { id: 'salon', name: 'Salon', kind: 'room', x: 0, y: 0, width: 6, height: 5, windows: [window], shade: 'none' };
const cellier = { id: 'cellier', name: 'Cellier', kind: 'room', x: 6, y: 0, width: 4, height: 5, windows: [], shade: 'none' };
const home = { version: 1, width: 12, height: 10, northAngle: 0, floor: 0, latitude: 48.85, month: 6, areas: [salon, cellier] };

test('Plant groups give needs, with a flagged generic profile for unknown species', () => {
  assert.equal(plantNeeds('Aloe vera').preferred, 'sun');
  assert.equal(plantNeeds('Fougère de Boston').humidity, 'high');
  assert.equal(plantNeeds('Monstera deliciosa').preferred, 'indirect');
  assert.equal(plantNeeds('Monstera deliciosa').generic, false);
  assert.equal(plantNeeds('Plante inconnue').generic, true);
});

test('Rooms are ranked by how well they meet the plant’s needs', () => {
  const { rooms } = fitInHome('Monstera deliciosa', home, [], 6);
  assert.equal(rooms.length, 2);
  assert.equal(rooms[0].name, 'Salon');
  assert.ok(rooms[0].score > rooms[1].score);
  assert.ok(rooms.every(room => room.score >= 0 && room.score <= 100 && room.reasons.length));
});

test('Temperatures recorded for plants already in a room count against tender plants', () => {
  const warm = fitInHome('Phalaenopsis', home, [{ room: 'Salon', temperature: 21 }], 6).rooms.find(room => room.name === 'Salon');
  const cold = fitInHome('Phalaenopsis', home, [{ room: 'Salon', temperature: 12 }], 6).rooms.find(room => room.name === 'Salon');
  assert.equal(warm.temperature, 21);
  assert.ok(cold.score < warm.score);
  assert.match(cold.reasons.join(' '), /trop frais/);
});

test('Without a home plan there is nothing to rank', () => {
  assert.deepEqual(fitInHome('Aloe vera', undefined, []).rooms, []);
});

test('Label reading keeps plausible barcodes and printed names only', async () => {
  assert.equal(cleanBarcode('3 760123 456789'), '3760123456789');
  assert.equal(cleanBarcode('12345'), null);
  const image = 'data:image/jpeg;base64,AAAA';
  const reply = output => async () => ({ ok: true, json: async () => ({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(output) }] }] }) });
  const label = await readPlantLabel({ image }, { apiKey: 'test', fetchImpl: reply({ readable: true, reason: '', barcode: '3760123456789', scientificName: ' Ficus  elastica ', commonName: null }) });
  assert.deepEqual(label, { barcode: '3760123456789', scientificName: 'Ficus elastica', commonName: null });
  await assert.rejects(readPlantLabel({ image }, { apiKey: 'test', fetchImpl: reply({ readable: false, reason: 'Floue', barcode: null, scientificName: null, commonName: null }) }), e => e.status === 422);
  await assert.rejects(readPlantLabel({ image: 'nope' }, { apiKey: 'test' }), e => e.status === 400);
  await assert.rejects(readPlantLabel({ image }, { apiKey: '' }), e => e.status === 503);
});
