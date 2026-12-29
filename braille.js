// Uncontracted braille. A cell is the list of its raised dots (1-3 left column, 4-6 right), a space is [].
// Hungarian patterns: the liblouis table hu-hu-g1.ctb and hu-chardefs.cti (IT Foundation for the
// Visually Impaired, Hungary), read 28 December 2026.
const cell = (digits) => [...digits].map(Number);
const BASIC = '1 12 14 145 15 124 1245 125 24 245 13 123 134 1345 135 1234 12345 1235 234 2345 136 1236 2456 1346 13456 1356'.split(' ');
const ENGLISH = Object.fromEntries(BASIC.map((dots, i) => [String.fromCharCode(97 + i), [dots]]));
const HUNGARIAN = {
  ...ENGLISH, q: ['12346'], z: ['126'],
  á: ['4'], é: ['16'], í: ['34'], ó: ['246'], ö: ['12345'], ő: ['12456'], ú: ['346'], ü: ['12356'], ű: ['23456'],
  cs: ['146'], gy: ['1456'], ly: ['456'], ny: ['1246'], sz: ['156'], ty: ['1256'], zs: ['345'],
};
for (const pair of ['cs', 'gy', 'ly', 'ny', 'sz', 'ty', 'zs']) HUNGARIAN[pair[0] + pair] = [HUNGARIAN[pair][0], HUNGARIAN[pair][0]];

export function braille(text, language) {
  const table = language === 'hu' ? HUNGARIAN : ENGLISH;
  const cells = [], unknown = [];
  const word = text.normalize('NFC');
  for (let i = 0; i < word.length;) {
    if (word[i] === ' ') { cells.push([]); i++; continue; }
    const size = [3, 2, 1].find((n) => table[word.slice(i, i + n).toLowerCase()]);
    if (!size) { unknown.push(word[i]); i++; continue; }
    if (word[i] !== word[i].toLowerCase()) cells.push([4, 6]);
    cells.push(...table[word.slice(i, i + size).toLowerCase()].map(cell));
    i += size;
  }
  return { cells, unknown };
}

export const unicode = (cells) => cells.map((dots) => String.fromCharCode(0x2800 + dots.reduce((bits, d) => bits | (1 << (d - 1)), 0))).join('');

// Centres of the dots in millimetres; (x, y) is where dot 1 of the first cell goes.
export const brailleDots = (cells, x, y) => cells.flatMap((dots, i) => dots.map((d) => [x + i * 6 + (d > 3 ? 2.5 : 0), y + ((d - 1) % 3) * 2.5]));
