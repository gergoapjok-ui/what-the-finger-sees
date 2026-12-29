import { repair, BOARD, LINE, GAP } from './repair.js';
import { traceMask } from './trace.js';
import { EXAMPLES } from './examples.js';
import { braille, unicode } from './braille.js';
import { model } from './model.js';
import { solid, toStl } from './stl.js';
import { sheetSvg } from './sheet.js';
import { PX, layer, paint, blur, feelSpot, follow } from './felt.js';
import { startShelf } from './shelf-ui.js';

const PEN = 1.1;                   // a drawn pen line, mm

const $ = (id) => document.getElementById(id);
const eye = $('eye').getContext('2d');
const touch = $('touch').getContext('2d');
const ink = layer(), felt = layer();

let strokes = [];                  // the drawing, in millimetres
let repaired = null;               // result of repair(), until the drawing changes
let view = 'drawn';
let tip = [BOARD / 2, BOARD / 2];
let drawing = null;

function renderFelt() {
  if (view === 'repaired') blur(felt, ink, repaired);
  else blur(felt, ink, { lines: strokes, dots: [] }, PEN);
}

const drawTouch = () => feelSpot(touch, felt, tip, $('whole').checked);

function render() {
  eye.clearRect(0, 0, PX, PX);
  paint(eye, strokes, [], PEN, '#16181d');
  renderFelt();
  drawTouch();
  $('repair').disabled = $('stl').disabled = $('sheet').disabled = $('share').disabled = !strokes.length;
  $('which').hidden = !repaired;
  $('changes').hidden = !repaired;
  $('as-drawn').setAttribute('aria-pressed', view === 'drawn');
  $('as-repaired').setAttribute('aria-pressed', view === 'repaired');
}

function changed() {
  repaired = null;
  view = 'drawn';
  $('message').textContent = '';
  render();
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function describe({ removed, shortened, dotted }) {
  const said = [];
  if (removed) said.push(`Took away ${count(removed, 'mark', 'marks')} too small or too crowded for a fingertip.`);
  if (shortened) said.push(`Cut back ${count(shortened, 'line', 'lines')} that ran closer than ${GAP} mm to another line.`);
  if (dotted) said.push(`Made ${count(dotted, 'small mark', 'small marks')} into raised dots you can find.`);
  if (!said.length) said.push('Nothing had to be cut: the lines already keep their distance.');
  said.push(`Drew every line ${LINE} mm wide, so it stands up on the page.`);
  return said;
}

$('repair').addEventListener('click', () => {
  repaired = repair(strokes);
  view = 'repaired';
  $('changes').querySelector('ul').replaceChildren(...describe(repaired.changes).map((text) => Object.assign(document.createElement('li'), { textContent: text })));
  render();
});
$('as-drawn').addEventListener('click', () => { view = 'drawn'; render(); });
$('as-repaired').addEventListener('click', () => { view = 'repaired'; render(); });
$('whole').addEventListener('change', drawTouch);
$('undo').addEventListener('click', () => { strokes = strokes.slice(0, -1); changed(); });
$('clear').addEventListener('click', () => { strokes = []; changed(); });

for (const [name, example] of Object.entries(EXAMPLES)) {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
  button.addEventListener('click', () => { strokes = [...example]; changed(); });
  $('examples').append(button);
}

// Where on the board, in millimetres, a pointer is.
const at = (event) => {
  const box = event.target.getBoundingClientRect();
  return [(event.clientX - box.left) / box.width * BOARD, (event.clientY - box.top) / box.height * BOARD];
};

$('eye').addEventListener('pointerdown', (event) => {
  event.target.setPointerCapture(event.pointerId);
  drawing = [at(event)];
  strokes = [...strokes, drawing];
  changed();
});
$('eye').addEventListener('pointermove', (event) => {
  if (!drawing) return;
  const q = at(event), last = drawing[drawing.length - 1];
  if (Math.hypot(q[0] - last[0], q[1] - last[1]) < .6) return;
  drawing.push(q);
  render();
});
for (const end of ['pointerup', 'pointercancel']) $('eye').addEventListener(end, () => { drawing = null; });

follow($('touch'), tip, drawTouch);

// Opening a picture: fit it on a 520 pixel square, take the dark pixels, trace them into strokes.
$('file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) { $('message').textContent = 'That file could not be read as a picture. Try a PNG or JPG.'; return; }
  const side = BOARD * 4, scale = side * .92 / Math.max(bitmap.width, bitmap.height);
  const c = Object.assign(document.createElement('canvas'), { width: side, height: side }).getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#fff';
  c.fillRect(0, 0, side, side);
  const w = bitmap.width * scale, h = bitmap.height * scale;
  c.drawImage(bitmap, (side - w) / 2, (side - h) / 2, w, h);
  const { data } = c.getImageData(0, 0, side, side);
  const mask = new Uint8Array(side * side);
  let dark = 0;
  for (let i = 0; i < mask.length; i++) {
    mask[i] = data[i * 4] * .3 + data[i * 4 + 1] * .6 + data[i * 4 + 2] * .1 < 128 ? 1 : 0;
    dark += mask[i];
  }
  if (dark > mask.length * .3) { $('message').textContent = 'This looks like a photo or a filled shape. The app reads line drawings: dark lines on a light background.'; return; }
  const found = traceMask(mask, side, side).map((line) => line.map(([x, y]) => [x / 4, y / 4]));
  if (!found.length) { $('message').textContent = 'No dark lines were found. Use a drawing with dark lines on a light background.'; return; }
  strokes = found;
  changed();
});

// The name in braille, shown as it is typed.
function spelled() {
  const { cells, unknown } = braille($('name').value.trim(), $('language').value);
  $('cells').textContent = unicode(cells);
  $('name-note').textContent = unknown.length ? `Left out, no braille for: ${[...new Set(unknown)].join(' ')}` : '';
  return cells;
}
$('name').addEventListener('input', spelled);
$('language').addEventListener('change', spelled);

function save(name, data, type) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// What is in the fingertip view goes into the file and onto the shelf: as drawn or repaired.
const current = () => (view === 'repaired' ? repaired : { lines: strokes, dots: [] });
function download(extension, type, make) {
  try {
    save(`touch-picture-${view}.${extension}`, make(model(current(), spelled())), type);
  } catch (error) {
    $('name-note').textContent = error.message;
  }
}
$('stl').addEventListener('click', () => download('stl', 'model/stl', (m) => toStl(solid(m))));
$('sheet').addEventListener('click', () => download('svg', 'image/svg+xml', sheetSvg));

strokes = [...EXAMPLES.Cat];
render();
startShelf(current);
