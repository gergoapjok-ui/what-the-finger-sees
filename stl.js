// A plate for a 3D printer. Every raised part is its own closed solid standing on the plate;
// slicers join overlapping solids. Millimetres, z up.
import { LINE, DOT } from './repair.js';

export const BASE = 1.2;          // plate thickness
export const RAISE = 1.2;         // height of lines and picture dots
const BRAILLE_HEIGHT = 0.6, BRAILLE_RADIUS = 0.75;

// An upright prism on a convex outline given counterclockwise, seen from above.
function prism(out, outline, z0, z1) {
  const low = outline.map(([x, y]) => [x, y, z0]), high = outline.map(([x, y]) => [x, y, z1]);
  for (let i = 1; i < outline.length - 1; i++) out.push([high[0], high[i], high[i + 1]], [low[0], low[i + 1], low[i]]);
  outline.forEach((_, i) => {
    const j = (i + 1) % outline.length;
    out.push([low[i], low[j], high[j]], [low[i], high[j], high[i]]);
  });
}

const round = ([x, y], r, n = 24) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);

// A rounded dot: two prisms, the upper one narrower, so it is kind to a fingertip.
function dome(out, centre, r, height) {
  prism(out, round(centre, r), BASE, BASE + height * .6);
  prism(out, round(centre, r * .65), BASE + height * .6, BASE + height);
}

export function solid({ width, height, lines, dots, braille }) {
  const out = [];
  prism(out, [[0, 0], [width, 0], [width, height], [0, height]], 0, BASE);
  const flip = ([x, y]) => [x, height - y]; // the screen counts downwards, the printer away from you
  for (const line of lines) {
    const p = line.map(flip);
    for (const joint of p) prism(out, round(joint, LINE / 2, 12), BASE, BASE + RAISE);
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], length = Math.hypot(bx - ax, by - ay);
      if (!length) continue;
      const nx = -(by - ay) / length * LINE / 2, ny = (bx - ax) / length * LINE / 2;
      prism(out, [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]], BASE, BASE + RAISE);
    }
  }
  for (const dot of dots) dome(out, flip(dot), DOT, RAISE);
  for (const dot of braille) dome(out, flip(dot), BRAILLE_RADIUS, BRAILLE_HEIGHT);
  return out;
}

export function toStl(triangles) {
  const file = new ArrayBuffer(84 + 50 * triangles.length);
  const view = new DataView(file);
  view.setUint32(80, triangles.length, true);
  triangles.forEach((t, i) => t.flat().forEach((v, k) => view.setFloat32(84 + 50 * i + 12 + 4 * k, v, true))); // slicers compute the normals
  return file;
}
