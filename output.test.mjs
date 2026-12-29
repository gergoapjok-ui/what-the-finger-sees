import test from 'node:test';
import assert from 'node:assert/strict';
import { braille, unicode, brailleDots } from './braille.js';
import { model, MAX_CELLS } from './model.js';
import { solid, toStl, BASE, RAISE } from './stl.js';
import { sheetSvg } from './sheet.js';

test('Hungarian accented letters follow the liblouis table', () => {
  assert.deepEqual(braille('áéíóöőúüű', 'hu').cells, [[4], [1, 6], [3, 4], [2, 4, 6], [1, 2, 3, 4, 5], [1, 2, 4, 5, 6], [3, 4, 6], [1, 2, 3, 5, 6], [2, 3, 4, 5, 6]]);
});

test('Hungarian double letters are one cell, long ones two', () => {
  assert.deepEqual(braille('cs gy ly ny sz ty zs', 'hu').cells.filter((c) => c.length), [[1, 4, 6], [1, 4, 5, 6], [4, 5, 6], [1, 2, 4, 6], [1, 5, 6], [1, 2, 5, 6], [3, 4, 5]]);
  assert.deepEqual(braille('ssz', 'hu').cells, [[1, 5, 6], [1, 5, 6]]);
});

test('z and q differ between Hungarian and English', () => {
  assert.deepEqual(braille('zq', 'hu').cells, [[1, 2, 6], [1, 2, 3, 4, 6]]);
  assert.deepEqual(braille('zq', 'en').cells, [[1, 3, 5, 6], [1, 2, 3, 4, 5]]);
  assert.deepEqual(braille('sz', 'en').cells.length, 2);
});

test('a capital gets the capital sign, and unknown signs are reported', () => {
  assert.deepEqual(braille('A', 'en').cells, [[4, 6], [1]]);
  assert.deepEqual(braille('a*b', 'en'), { cells: [[1], [1, 2]], unknown: ['*'] });
  assert.deepEqual(braille('á', 'en').unknown, ['á']);
});

test('unicode braille shows the same dots', () => {
  assert.equal(unicode(braille('ab c', 'en').cells), '⠁⠃⠀⠉');
});

test('braille dots sit 2.5 mm apart in cells 6 mm apart', () => {
  assert.deepEqual(brailleDots([[1, 2, 4], [6]], 10, 100), [[10, 100], [10, 102.5], [12.5, 100], [18.5, 105]]);
});

const picture = { lines: [[[10, 10], [60, 10]]], dots: [[30, 40]] };

test('a name adds a strip under the picture; a long name is refused', () => {
  assert.equal(model(picture, []).height, 130);
  const named = model(picture, braille('cat', 'en').cells);
  assert.equal(named.height, 144);
  assert.ok(named.braille.every(([x, y]) => x > 0 && x < 130 && y > 130 && y < 144));
  assert.throws(() => model(picture, Array(MAX_CELLS + 1).fill([1])), /too long/);
});

const span = (triangles, axis) => {
  const values = triangles.flatMap((t) => t.map((p) => p[axis]));
  return [Math.min(...values), Math.max(...values)];
};

// A closed surface uses every edge once in each direction.
function open(triangles) {
  const edges = new Map();
  for (const t of triangles) for (let i = 0; i < 3; i++) {
    const a = t[i].join(), b = t[(i + 1) % 3].join();
    edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) || 0) + 1);
  }
  return [...edges].filter(([key, n]) => edges.get(key.split('|').reverse().join('|')) !== n).length;
}
const volume = (triangles) => triangles.reduce((sum, [a, b, c]) => sum + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);

test('the printed plate is a closed solid of the right size', () => {
  const plate = solid(model({ lines: [], dots: [] }, []));
  assert.equal(open(plate), 0);
  assert.deepEqual([span(plate, 0), span(plate, 1), span(plate, 2)], [[0, 130], [0, 130], [0, BASE]]);
  assert.ok(Math.abs(volume(plate) - 130 * 130 * BASE) < 1e-6);
});

test('every raised part is closed and faces outwards', () => {
  const bare = solid(model({ lines: [], dots: [] }, [])).length;
  for (const shape of [{ lines: [[[10, 10], [60, 30]]], dots: [] }, { lines: [], dots: [[30, 40]] }, { lines: [[[20, 20]]], dots: [] }]) {
    const raised = solid(model(shape, [])).slice(bare);
    assert.ok(raised.length > 0);
    assert.equal(open(raised), 0);
    assert.ok(volume(raised) > 0);
    assert.equal(span(raised, 2)[1], BASE + RAISE);
  }
});

test('the print is not mirrored: the top of the picture is the far edge of the plate', () => {
  const bare = solid(model({ lines: [], dots: [] }, [])).length;
  const raised = solid(model({ lines: [], dots: [[10, 20]] }, [])).slice(bare);
  assert.ok(Math.abs(span(raised, 0)[0] - 8) < .01 && Math.abs(span(raised, 1)[1] - 112) < .01);
});

test('the STL file is binary with one record per triangle', () => {
  const triangles = solid(model(picture, []));
  const file = toStl(triangles);
  assert.equal(file.byteLength, 84 + 50 * triangles.length);
  assert.equal(new DataView(file).getUint32(80, true), triangles.length);
});

test('the swell paper page is A4 at real size', () => {
  const svg = sheetSvg(model(picture, braille('a', 'en').cells));
  assert.match(svg, /width="210mm" height="297mm" viewBox="0 0 210 297"/);
  assert.match(svg, /stroke-width="1.6"/);
  assert.equal(svg.match(/<circle/g).length, 2);
});
