// Six drawings made the way a person draws with a pen: outline plus the usual small details.
const ring = (x, y, rx, ry = rx) => Array.from({ length: 65 }, (_, i) => [x + rx * Math.cos(i / 32 * Math.PI), y + ry * Math.sin(i / 32 * Math.PI)]);

function record(draw) {
  const out = [];
  draw({
    line: (a, b, c, d) => out.push([[a, b], [c, d]]),
    circle: (x, y, r) => out.push(ring(x, y, r)),
    ellipse: (x, y, rx, ry) => out.push(ring(x, y, rx, ry)),
    dot: (x, y, r) => out.push(ring(x, y, r)),
    curve: (a, b, c, d, e, f) => out.push(Array.from({ length: 25 }, (_, i) => {
      const t = i / 24, u = 1 - t;
      return [u * u * a + 2 * u * t * c + t * t * e, u * u * b + 2 * u * t * d + t * t * f];
    })),
    poly: (p) => out.push([...p, p[0]]),
    path: (p) => out.push(p),
  });
  return out;
}

export const EXAMPLES = {
  Cat: record((g) => {
    g.circle(65, 72, 36); g.poly([[36, 51], [34, 20], [56, 37]]); g.poly([[94, 51], [96, 20], [74, 37]]);
    for (const s of [-1, 1]) { g.circle(65 + s * 14, 64, 6); g.dot(65 + s * 14, 64, 2.2); for (const k of [-1, 0, 1]) g.line(65 + s * 13, 82 + k * 2, 65 + s * 47, 80 + k * 8); }
    g.poly([[61, 76], [69, 76], [65, 81]]); g.curve(65, 81, 60, 92, 52, 87); g.curve(65, 81, 70, 92, 78, 87);
    for (const k of [-1, 0, 1]) g.line(65 + k * 5, 38 + Math.abs(k), 65 + k * 4, 47);
    g.poly([[40, 44], [39, 28], [50, 37]]); g.poly([[90, 44], [91, 28], [80, 37]]);
  }),
  Teapot: record((g) => {
    g.ellipse(62, 78, 34, 27); g.ellipse(62, 52, 17, 4); g.curve(46, 51, 62, 34, 78, 51); g.circle(62, 38, 3.5);
    g.curve(94, 70, 118, 58, 112, 46); g.curve(92, 86, 112, 78, 121, 47); g.line(112, 46, 121, 47);
    g.curve(31, 66, 8, 58, 13, 80); g.curve(13, 80, 18, 96, 34, 91); g.curve(33, 70, 15, 66, 18, 79); g.curve(18, 79, 21, 90, 32, 86);
    g.ellipse(62, 104, 18, 3); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.circle(62 + 8 * Math.cos(a), 78 + 8 * Math.sin(a), 4); } g.circle(62, 78, 3);
  }),
  Key: record((g) => {
    g.circle(34, 50, 20); g.circle(34, 50, 14); g.circle(28, 42, 3);
    g.line(53, 46, 116, 46); g.line(53, 54, 88, 54); g.line(116, 46, 119, 50); g.line(119, 50, 115, 54);
    g.path([[88, 54], [88, 66], [93, 66], [93, 60], [97, 60], [97, 68], [102, 68], [102, 58], [106, 58], [106, 64], [110, 64], [110, 54], [115, 54]]);
    g.line(56, 49, 112, 49); g.line(56, 51, 112, 51);
  }),
  Bicycle: record((g) => {
    for (const x of [34, 96]) { g.circle(x, 84, 23); g.circle(x, 84, 20.5); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.line(x, 84, x + 20 * Math.cos(a), 84 + 20 * Math.sin(a)); } }
    g.path([[34, 84], [52, 52], [84, 52], [60, 84], [34, 84]]); g.line(60, 84, 48, 44); g.line(42, 43, 55, 43);
    g.line(96, 84, 82, 42); g.curve(82, 42, 90, 34, 94, 42); g.circle(60, 84, 5); g.line(60, 84, 66, 92); g.line(63, 93, 70, 92);
  }),
  Fish: record((g) => {
    g.curve(18, 66, 50, 30, 90, 62); g.curve(18, 66, 50, 102, 90, 70); g.path([[90, 62], [114, 44], [108, 66], [114, 90], [90, 70]]);
    g.circle(34, 60, 4); g.dot(34, 60, 1.6); g.curve(46, 47, 54, 66, 46, 85); g.curve(18, 66, 24, 70, 28, 70);
    for (let i = 0; i < 4; i++) for (let k = -2; k <= 2; k++) g.curve(56 + i * 8, 64 + k * 6 - 3, 60 + i * 8, 64 + k * 6, 56 + i * 8, 64 + k * 6 + 3);
    g.curve(50, 44, 62, 30, 74, 50); for (const x of [98, 103]) g.line(94, 66, x + 6, 66 + (x - 100) * 4);
  }),
  House: record((g) => {
    g.poly([[26, 58], [104, 58], [104, 112], [26, 112]]); g.poly([[18, 60], [65, 22], [112, 60]]); g.poly([[56, 84], [74, 84], [74, 112], [56, 112]]); g.dot(71, 98, 1.2);
    for (const x of [33, 81]) { g.poly([[x, 68], [x + 16, 68], [x + 16, 84], [x, 84]]); g.line(x + 8, 68, x + 8, 84); g.line(x, 76, x + 16, 76); }
    g.poly([[84, 38], [84, 22], [94, 22], [94, 46]]); for (let i = 0; i < 5; i++) g.line(30 + i * 7, 57 - i * 5.4, 100 - i * 7, 57 - i * 5.4);
  }),
};
