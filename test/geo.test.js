const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Geo = require('../js/geo.js');
const Game = require('../js/game.js');
const { PLACES } = require('../js/places.js');
require('../data/world.js');

const world = Geo.unpackWorld(globalThis.WORLD);
const at = (lat, lng) => ({ lat, lng });

test('distances match known ones', () => {
  assert.ok(Math.abs(Geo.distanceKm(at(41.3275, 19.8187), at(41.9028, 12.4964)) - 614) < 5); // Tirana to Rome
  assert.ok(Math.abs(Geo.distanceKm(at(0, 179), at(0, -179)) - 222) < 2); // across the date line
  assert.equal(Geo.distanceKm(at(10, 10), at(10, 10)), 0);
});

test('points go down with distance and hints, never below zero', () => {
  assert.equal(Geo.points(0), 5000);
  assert.equal(Geo.points(50), 5000);
  assert.ok(Geo.points(500) > Geo.points(1000));
  assert.equal(Geo.points(0, 2), 4000);
  assert.equal(Geo.points(20000, 3), 0);
});

test('finds the country under a pin', () => {
  assert.equal(Geo.countryAt(world, at(41.33, 19.82)), 'Albania');
  assert.equal(Geo.countryAt(world, at(-29.6, 28.2)), 'Lesotho'); // inside South Africa
  assert.equal(Geo.countryAt(world, at(-29.1, 26.2)), 'South Africa');
  assert.equal(Geo.countryAt(world, at(35, 139 - 360)), Geo.countryAt(world, at(35, 139)));
  assert.equal(Geo.countryAt(world, at(0, -30)), null);
  assert.equal(Geo.countryAt(world, at(66.5, -175)), 'Russia'); // past the date line
  assert.equal(Geo.countryAt(world, at(66.5, 175)), 'Russia');
  assert.equal(Geo.countryAt(world, at(-85, 100)), 'Antarctica');
});

test('no border jumps across the whole map', () => {
  for (const { name, polygons } of world) for (const ring of polygons.flat()) {
    ring.forEach(([lng, lat], n) => assert.ok(!n || lat < -89 || Math.abs(lng - ring[n - 1][0]) < 180, name));
  }
});

test('every place is in the country it names', () => {
  for (const place of PLACES) {
    const near = [[0, 0], [0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]].map(([a, b]) => Geo.countryAt(world, at(place.lat + a, place.lng + b)));
    assert.ok(near.includes(place.country), `${place.id}: ${near}`);
  }
});

test('every place has a photo, three clues and a credit', () => {
  assert.equal(new Set(PLACES.map((place) => place.id)).size, PLACES.length);
  for (const place of PLACES) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', place.photo)), place.photo);
    assert.equal(place.clues.length, 3);
    assert.ok(place.author && place.licence.startsWith('CC BY') && place.source.startsWith('https://commons.wikimedia.org/wiki/File:'));
  }
});

test('hints do not name the country', () => {
  for (const place of PLACES) for (const [look] of place.clues) assert.ok(!look.includes(place.country), look);
});

test('reads coordinates from map links and typed text', () => {
  const read = (text) => Geo.readCoordinates(text);
  assert.deepEqual(read('https://www.google.com/maps/@41.3275,19.8187,15z'), at(41.3275, 19.8187));
  assert.deepEqual(read('https://www.google.com/maps/place/X/@41.1,19.1,17z/data=!3m1!3d41.3275!4d19.8187'), at(41.3275, 19.8187));
  assert.deepEqual(read('https://maps.google.com/?q=-33.92%2C18.41'), at(-33.92, 18.41));
  assert.deepEqual(read('https://www.openstreetmap.org/#map=15/41.3275/19.8187'), at(41.3275, 19.8187));
  assert.deepEqual(read(' 41.3275, 19.8187 '), at(41.3275, 19.8187));
  assert.equal(read('https://maps.app.goo.gl/abc'), null);
  assert.equal(read('120.5, 10'), null);
  assert.equal(read('%E0%A4%A'), null);
});

/** A tiny JPEG that holds only a location. */
function jpeg(little, latRef, lngRef, gps = true) {
  const tiff = Buffer.alloc(150);
  const w16 = (value, offset) => (little ? tiff.writeUInt16LE(value, offset) : tiff.writeUInt16BE(value, offset));
  const w32 = (value, offset) => (little ? tiff.writeUInt32LE(value, offset) : tiff.writeUInt32BE(value, offset));
  tiff.write(little ? 'II' : 'MM', 0); w16(42, 2); w32(8, 4);
  w16(1, 8); w16(gps ? 0x8825 : 0x0112, 10); w16(4, 12); w32(1, 14); w32(26, 18);
  w16(4, 26);
  [[1, 2, 2], [2, 5, 3], [3, 2, 2], [4, 5, 3]].forEach(([tag, type, count], i) => { const o = 28 + i * 12; w16(tag, o); w16(type, o + 2); w32(count, o + 4); });
  tiff.write(latRef, 28 + 8); w32(80, 28 + 12 + 8); tiff.write(lngRef, 28 + 24 + 8); w32(104, 28 + 36 + 8);
  [[41, 1], [19, 1], [3900, 100], [19, 1], [49, 1], [730, 100]].forEach(([a, b], i) => { w32(a, 80 + i * 8); w32(b, 84 + i * 8); });
  const head = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(2 + 6 + tiff.length, 10);
  const all = Buffer.concat([head, Buffer.from('Exif\0\0'), tiff, Buffer.from([0xff, 0xd9])]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
}

test('reads the location inside a photo', () => {
  for (const little of [true, false]) {
    const north = Geo.photoLocation(jpeg(little, 'N', 'E'));
    assert.ok(Math.abs(north.lat - 41.3275) < 1e-6 && Math.abs(north.lng - 19.8187) < 1e-4);
    const south = Geo.photoLocation(jpeg(little, 'S', 'W'));
    assert.ok(south.lat < 0 && south.lng < 0);
  }
  assert.equal(Geo.photoLocation(jpeg(true, 'N', 'E', false)), null);
  assert.equal(Geo.photoLocation(jpeg(true, 'N', 'E').slice(0, 60)), null);
  assert.equal(Geo.photoLocation(new ArrayBuffer(0)), null);
  assert.equal(Geo.photoLocation(new TextEncoder().encode('not a photo').buffer), null);
});

test('the daily game is the same for everyone and uses every place before one returns', () => {
  const ids = (key) => Game.dailyPlaces(PLACES, key).map((place) => place.id);
  assert.deepEqual(ids('2027-01-04'), ids('2027-01-04'));
  for (let day = 1; day <= 28; day += 1) assert.equal(new Set(ids(`2027-02-${String(day).padStart(2, '0')}`)).size, 5);
  const days = Array.from({ length: 14 }, (_, n) => ids(`2027-03-${String(n + 1).padStart(2, '0')}`));
  assert.ok(days.some((_, n) => n + 7 <= 14 && new Set(days.slice(n, n + 7).flat()).size === 35));
});

test('a free game starts with places you have not seen', () => {
  let saved = Game.empty();
  const got = new Set();
  for (let game = 0; game < 7; game += 1) {
    for (const place of Game.freePlaces(PLACES, saved, Game.random(game))) { got.add(place.id); saved = Game.remember(saved, place, 1000, 900); }
  }
  assert.equal(got.size, PLACES.length);
});

test('missed places come back until you know them', () => {
  let saved = Game.remember(Game.empty(), PLACES[0], 1200, 3000);
  saved = Game.remember(saved, PLACES[1], 400, 5000);
  assert.deepEqual(Game.missedPlaces(PLACES, saved).map((place) => place.id), [PLACES[1].id, PLACES[0].id]);
  saved = Game.remember(saved, PLACES[1], 4800, 100);
  assert.deepEqual(Game.missedPlaces(PLACES, saved).map((place) => place.id), [PLACES[0].id]);
});

test('counts days in a row, also over the end of a year', () => {
  const daily = { '2026-12-30': 1, '2026-12-31': 1, '2027-01-01': 1 };
  assert.equal(Game.streak(daily, '2027-01-01'), 3);
  assert.equal(Game.streak(daily, '2027-01-02'), 3);
  assert.equal(Game.streak(daily, '2027-01-03'), 0);
});

test('share text and broken saves', () => {
  assert.equal(Game.shareText('Geo Practice', [{ points: 4500 }, { points: 2500 }, { points: 100 }], 'link'), 'Geo Practice: 7,100 / 15,000\n🟩🟨🟥\nlink');
  assert.deepEqual(Game.parse('{oops'), Game.empty());
  assert.deepEqual(Game.parse('{"seen":null,"daily":{}}'), Game.empty());
});
