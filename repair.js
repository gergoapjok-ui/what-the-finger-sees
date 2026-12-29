// Turns a drawing made for the eye into one a fingertip can follow.
// All lengths are millimetres. A stroke is a list of [x, y] points; a closed shape repeats its first point.
export const BOARD = 130;            // side of the square picture
export const LINE = 1.6;             // width of a raised line
export const GAP = 3.2;              // smallest clear space between two raised marks
export const DOT = 2;                // radius of a raised dot
const APART = GAP + LINE;            // the same, measured centre to centre
const TOUCH = 1.2;                   // closer than this means the two lines are meant to meet
const JOIN = 2.5 * APART;            // a meeting or a crossing may stay inside the gap for this long
const MIN_FEEL = 10;                 // a mark smaller than this cannot be followed as a line
const MIN_PIECE = 6;                 // shorter leftovers are dropped
const SMOOTH = 0.65;                 // how much hand wobble is ironed out
const STEP = 0.5;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const length = (p) => p.reduce((sum, q, i) => (i ? sum + dist(p[i - 1], q) : 0), 0);

function extent(p) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { w: x1 - x0, h: y1 - y0, size: Math.hypot(x1 - x0, y1 - y0), centre: [(x0 + x1) / 2, (y0 + y1) / 2] };
}

// Distance from a point to the segment a-b.
function toSegment(q, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2)) : 0;
  return dist(q, [a[0] + dx * t, a[1] + dy * t]);
}

// Marks where one ends on another belong to one outline. Each gets the number and the size of its outline.
function outlines(marks) {
  const root = marks.map((_, i) => i);
  const find = (i) => (root[i] === i ? i : (root[i] = find(root[i])));
  const endsOn = (a, b) => [a[0], a[a.length - 1]].some((q) => b.some((p, i) => i && toSegment(q, b[i - 1], p) <= TOUCH));
  marks.forEach((a, i) => marks.forEach((b, j) => { if (j > i && (endsOn(a.s, b.s) || endsOn(b.s, a.s))) root[find(j)] = find(i); }));
  const points = marks.map(() => []);
  marks.forEach((m, i) => points[find(i)].push(...m.s));
  marks.forEach((m, i) => { m.group = find(i); m.groupSize = extent(points[m.group]).size; });
}

function resample(p) {
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], n = Math.ceil(dist(a, b) / STEP);
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}

// Ramer-Douglas-Peucker: keep only the points that change the shape by more than tol.
function simplify(p, tol) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1];
  let worst = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = toSegment(p[i], a, b);
    if (d > worst) { worst = d; at = i; }
  }
  if (worst <= tol) return [a, b];
  return [...simplify(p.slice(0, at + 1), tol), ...simplify(p.slice(at), tol).slice(1)];
}

// The parts of one stroke that keep their distance from everything already on the page.
function clearParts(stroke, near) {
  let samples = resample(stroke);
  let d = samples.map(near);
  const closed = dist(stroke[0], stroke[stroke.length - 1]) < 0.01;
  if (closed && d[0] < APART) { // start a closed shape at a free point, so no crowded stretch is cut in two
    const free = d.findIndex((v) => v >= APART);
    if (free > 0) {
      const turn = (list) => [...list.slice(free, -1), ...list.slice(0, free + 1)];
      samples = turn(samples);
      d = turn(d);
    }
  }
  const keep = d.map((v) => v >= APART);
  for (let i = 0; i < d.length; i++) {
    if (keep[i]) continue;
    let j = i, closest = d[i];
    while (j + 1 < d.length && d[j + 1] < APART) closest = Math.min(closest, d[++j]);
    if (closest <= TOUCH && length(samples.slice(i, j + 1)) <= JOIN) keep.fill(true, i, j + 1);
    i = j;
  }
  const parts = [[]];
  samples.forEach((q, i) => (keep[i] ? parts[parts.length - 1].push(q) : parts.push([])));
  return { parts: parts.filter((part) => length(part) >= MIN_PIECE), total: length(samples) };
}

export function repair(strokes) {
  const lines = [], dots = [], placed = [];
  const changes = { removed: 0, shortened: 0, dotted: 0 };
  const near = (q) => {
    let best = Infinity;
    for (const k of placed) best = Math.min(best, (q[0] - k[0]) ** 2 + (q[1] - k[1]) ** 2);
    return Math.sqrt(best);
  };
  // The biggest outlines go first: they are what a finger finds, so details give way to them.
  const marks = strokes.filter((s) => s.length).map((s) => ({ s, ...extent(s), len: length(s) }));
  outlines(marks);
  marks.sort((a, b) => b.groupSize - a.groupSize || a.group - b.group || b.size - a.size || b.len - a.len);
  // A small mark that does not fit becomes a raised dot, if even that has room.
  const dot = (mark) => {
    if (near(mark.centre) < GAP + DOT) { changes.removed++; return; }
    if (mark.size > 0) changes.dotted++;
    dots.push(mark.centre);
    placed.push(mark.centre);
  };
  for (const mark of marks) {
    if (mark.size < MIN_FEEL) {
      const round = Math.min(mark.w, mark.h) >= Math.max(mark.w, mark.h) / 2;
      if (round) dot(mark); else changes.removed++;
      continue;
    }
    const { parts, total } = clearParts(mark.s, near);
    const kept = parts.reduce((sum, part) => sum + length(part), 0);
    const ring = mark.size < 1.5 * MIN_FEEL && dist(mark.s[0], mark.s[mark.s.length - 1]) < 0.01;
    if (ring && kept < total - 1) { dot(mark); continue; }  // half an eye is no eye
    if (kept < total / 2) { changes.removed++; continue; }  // what is mostly crowded would only leave scraps
    if (kept < total - 1) changes.shortened++;
    for (const part of parts) lines.push(simplify(part, SMOOTH));
    for (const part of parts) placed.push(...part);
  }
  return { lines, dots, changes };
}
