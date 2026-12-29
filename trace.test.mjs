import test from 'node:test';
import assert from 'node:assert/strict';
import { traceMask } from './trace.js';
import { length } from './repair.js';

const near = (got, want, tol) => assert.ok(Math.abs(got - want) <= tol, `expected about ${want}, got ${got}`);
// rects are [x0, y0, x1, y1], both corners included
const mask = (w, h, rects) => {
  const m = new Uint8Array(w * h);
  for (const [x0, y0, x1, y1] of rects) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y * w + x] = 1;
  return m;
};
const total = (lines) => lines.reduce((sum, line) => sum + length(line), 0);

test('an empty picture has no lines', () => {
  assert.deepEqual(traceMask(mask(20, 20, []), 20, 20), []);
});

test('a thick bar becomes one line along its middle', () => {
  const lines = traceMask(mask(60, 30, [[5, 10, 54, 14]]), 60, 30);
  assert.equal(lines.length, 1);
  near(total(lines), 49, 6);
  for (const [, y] of lines[0]) near(y, 12, 1);
});

test('a T shape keeps all three arms', () => {
  const lines = traceMask(mask(60, 50, [[5, 10, 55, 12], [29, 12, 31, 45]]), 60, 50);
  assert.ok(lines.length >= 2 && lines.length <= 3, `${lines.length} lines`);
  near(total(lines), 50 + 33, 8);
});

test('a square outline comes back as a closed line', () => {
  const lines = traceMask(mask(60, 60, [[10, 10, 50, 12], [10, 48, 50, 50], [10, 10, 12, 50], [48, 10, 50, 50]]), 60, 60);
  assert.equal(lines.length, 1);
  near(total(lines), 4 * 38, 12);
  assert.deepEqual(lines[0][0], lines[0][lines[0].length - 1]);
});

test('the input picture is not modified', () => {
  const m = mask(30, 30, [[5, 5, 20, 9]]);
  const copy = m.slice();
  traceMask(m, 30, 30);
  assert.deepEqual(m, copy);
});
