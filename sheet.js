// An A4 page at real size for swell paper: what is black rises when heated. Print at 100%.
import { LINE, DOT } from './repair.js';

export function sheetSvg({ width, height, lines, dots, braille }) {
  const n = (v) => +v.toFixed(2);
  const circle = ([x, y], r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}"/>`;
  const paths = lines.map((p) => {
    const rest = p.length > 1 ? p.slice(1) : p; // a single point still leaves a round mark
    return `<path d="M${p[0].map(n).join(' ')}${rest.map((q) => `L${q.map(n).join(' ')}`).join('')}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
<g transform="translate(${(210 - width) / 2} ${(297 - height) / 2})">
<g fill="none" stroke="#000" stroke-width="${LINE}" stroke-linecap="round" stroke-linejoin="round">${paths.join('')}</g>
<g fill="#000">${dots.map((d) => circle(d, DOT)).join('')}${braille.map((d) => circle(d, 0.75)).join('')}</g>
</g>
</svg>
`;
}
