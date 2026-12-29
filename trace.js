// Turns the dark pixels of a line drawing into strokes: thin every line to one pixel, then walk along it.
const MIN_RUN = 4; // shorter scraps left by thinning are noise, in pixels
// The eight neighbours, clockwise from north. The even ones touch by a side.
const AROUND = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

// Zhang-Suen thinning.
function thin(mask, w, h) {
  const m = mask.slice();
  for (let x = 0; x < w; x++) m[x] = m[(h - 1) * w + x] = 0;
  for (let y = 0; y < h; y++) m[y * w] = m[y * w + w - 1] = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (const pass of [0, 1]) {
      const gone = [];
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (!m[y * w + x]) continue;
        const p = AROUND.map(([dx, dy]) => m[(y + dy) * w + x + dx]);
        const count = p.reduce((a, b) => a + b, 0);
        if (count < 2 || count > 6) continue;
        if (p.filter((v, i) => !v && p[(i + 1) % 8]).length !== 1) continue;
        const [n, , e, , s, , west] = p;
        if (pass === 0 ? (n && e && s) || (e && s && west) : (n && e && west) || (n && s && west)) continue;
        gone.push(y * w + x);
      }
      for (const i of gone) m[i] = 0;
      if (gone.length) changed = true;
    }
  }
  return m;
}

export function traceMask(mask, w, h) {
  const bones = thin(mask, w, h);
  const seen = new Uint8Array(w * h);
  const neighbours = (i) => {
    const x = i % w, y = (i - x) / w;
    return AROUND.map(([dx, dy], side) => ({ i: (y + dy) * w + x + dx, side })).filter((n) => bones[n.i]);
  };
  const point = (i) => [i % w, Math.floor(i / w)];

  const walk = (from) => {
    const path = [from];
    seen[from] = 1;
    let at = from, heading = null;
    for (;;) {
      const turn = (side) => (heading === null ? 0 : Math.min((side - heading + 8) % 8, (heading - side + 8) % 8));
      // side neighbours first, so that a staircase does not skip pixels; then the straightest way on
      const next = neighbours(at).filter((n) => !seen[n.i]).sort((a, b) => (a.side % 2) - (b.side % 2) || turn(a.side) - turn(b.side))[0];
      if (!next) return path;
      heading = next.side;
      at = next.i;
      seen[at] = 1;
      path.push(at);
    }
  };

  const paths = [];
  const start = (i) => {
    const before = neighbours(i).find((n) => seen[n.i]); // a branch stays joined to the line it leaves
    const path = walk(i);
    if (path.length < MIN_RUN) return;
    if (before) path.unshift(before.i);
    else if (path.length > 2 * MIN_RUN && neighbours(path[path.length - 1]).some((n) => n.i === i)) path.push(i);
    paths.push(path.map(point));
  };
  // open lines from their ends first, then whatever is left: rings and branches
  for (let i = 0; i < bones.length; i++) if (bones[i] && !seen[i] && neighbours(i).length === 1) start(i);
  for (let i = 0; i < bones.length; i++) if (bones[i] && !seen[i]) start(i);
  return paths;
}
