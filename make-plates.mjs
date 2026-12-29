// Writes the STL test plates that people feel before the entry. Usage: node make-plates.mjs <folder>
import { writeFile } from 'node:fs/promises';
import { repair } from './repair.js';
import { braille } from './braille.js';
import { model } from './model.js';
import { solid, toStl } from './stl.js';
import { EXAMPLES } from './examples.js';

for (const name of ['Cat', 'Key']) {
  const plate = model(repair(EXAMPLES[name]), braille(name.toLowerCase(), 'en').cells);
  await writeFile(`${process.argv[2]}/${name.toLowerCase()}.stl`, new Uint8Array(toStl(solid(plate))));
}
