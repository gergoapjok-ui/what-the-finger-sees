// What goes on the page: the picture, and under it a strip with the name in braille.
import { brailleDots } from './braille.js';
import { BOARD } from './repair.js';

export const STRIP = 14;
export const MAX_CELLS = 20;

export function model(picture, cells) {
  if (cells.length > MAX_CELLS) throw new Error(`The name is too long: ${cells.length} braille cells, at most ${MAX_CELLS} fit.`);
  const left = (BOARD - (cells.length * 6 - 3.5)) / 2;
  return {
    width: BOARD,
    height: BOARD + (cells.length ? STRIP : 0),
    lines: picture.lines,
    dots: picture.dots,
    braille: brailleDots(cells, left, BOARD + 3),
  };
}
