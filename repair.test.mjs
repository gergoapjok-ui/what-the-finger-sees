import test from 'node:test';
import assert from 'node:assert/strict';
import { repair, length } from './repair.js';

const near = (got, want, tol = 1) => assert.ok(Math.abs(got - want) <= tol, `expected about ${want}, got ${got}`);
const ring = (x, y, r, n = 36) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);

test('a single long line passes through unchanged', () => {
  const r = repair([[[10, 50], [110, 50]]]);
  assert.equal(r.lines.length, 1);
  near(length(r.lines[0]), 100);
  assert.deepEqual(r.changes, { removed: 0, shortened: 0, dotted: 0 });
});

test('of two lines 2 mm apart only the longer one stays', () => {
  const r = repair([[[10, 52], [90, 52]], [[10, 50], [110, 50]]]);
  assert.equal(r.lines.length, 1);
  near(length(r.lines[0]), 100);
  assert.equal(r.changes.removed, 1);
});

test('two lines 5 mm apart both stay', () => {
  const r = repair([[[10, 50], [110, 50]], [[10, 55], [110, 55]]]);
  assert.equal(r.lines.length, 2);
});

test('lines crossing at a right angle both stay whole', () => {
  const r = repair([[[10, 60], [110, 60]], [[60, 20], [60, 100]]]);
  assert.equal(r.lines.length, 2);
  near(length(r.lines[1]), 80);
});

test('a line that starts on another line stays connected to it', () => {
  const r = repair([[[10, 50], [110, 50]], [[60, 50], [60, 90]]]);
  assert.equal(r.lines.length, 2);
  near(length(r.lines[1]), 40);
  near(r.lines[1][0][1], 50);
});

test('only the part that runs too close is cut off', () => {
  const r = repair([[[10, 50], [110, 50]], [[10, 52], [40, 52], [40, 90]]]);
  assert.equal(r.lines.length, 2);
  near(length(r.lines[1]), 90 - 54.8); // cut until the centres are a gap plus one line width apart
  assert.equal(r.changes.shortened, 1);
});

test('a small round mark on its own becomes a raised dot', () => {
  const r = repair([ring(50, 50, 2)]);
  assert.equal(r.lines.length, 0);
  assert.equal(r.dots.length, 1);
  near(r.dots[0][0], 50);
  near(r.dots[0][1], 50);
  assert.equal(r.changes.dotted, 1);
});

test('a short tick is too small to feel and is removed', () => {
  const r = repair([[[20, 20], [25, 20]]]);
  assert.equal(r.lines.length + r.dots.length, 0);
  assert.equal(r.changes.removed, 1);
});

test('a single tap stays a dot', () => {
  const r = repair([[[30, 30]]]);
  assert.deepEqual(r.dots, [[30, 30]]);
});

test('a dot too close to a line is removed', () => {
  const r = repair([[[10, 50], [110, 50]], [[60, 52]]]);
  assert.equal(r.dots.length, 0);
  assert.equal(r.changes.removed, 1);
});

test('a wobbly hand-drawn line is smoothed', () => {
  const wobbly = Array.from({ length: 101 }, (_, i) => [10 + i, 50 + (i % 2 ? 0.3 : -0.3)]);
  const r = repair([wobbly]);
  assert.ok(r.lines[0].length <= 3, `still ${r.lines[0].length} points`);
});

test('a small ring that cannot keep its whole outline becomes a dot', () => {
  const r = repair([[[10, 50], [110, 50]], ring(60, 57, 4)]);
  assert.equal(r.lines.length, 1);
  assert.equal(r.dots.length, 1);
  near(r.dots[0][1], 57);
  assert.deepEqual(r.changes, { removed: 0, shortened: 0, dotted: 1 });
});

test('a bigger echo shape that does not fit is removed, not turned into a dot', () => {
  const r = repair([[[10, 50], [110, 50]], [[50, 52], [66, 52], [58, 62], [50, 52]]]);
  assert.equal(r.dots.length, 0);
  assert.deepEqual(r.changes, { removed: 1, shortened: 0, dotted: 0 });
});

test('a mark that is mostly crowded goes whole, not as scraps', () => {
  const r = repair([[[10, 50], [110, 50]], [[10, 52], [80, 52], [80, 70]]]);
  assert.equal(r.lines.length, 1);
  assert.deepEqual(r.changes, { removed: 1, shortened: 0, dotted: 0 });
});

test('the pieces of one outline come before a longer loose line', () => {
  const r = repair([[[20, 52], [80, 52]], [[10, 50], [50, 50]], [[50, 50], [90, 50]]]);
  assert.equal(r.lines.length, 2);
  for (const line of r.lines) { near(length(line), 40); near(line[0][1], 50); }
});

test('the input strokes are not modified', () => {
  const input = [[[10, 52], [90, 52]], [[10, 50], [110, 50]]];
  const copy = JSON.stringify(input);
  repair(input);
  assert.equal(JSON.stringify(input), copy);
});
