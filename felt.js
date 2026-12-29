// Painting a picture, and what one fingertip gets of it.
import { BOARD, LINE, DOT } from './repair.js';

export const S = 5, PX = BOARD * S;   // screen pixels for one millimetre, side of the boards in pixels
const BLUR = 2.6 / 2.355;             // how much a fingertip smears a raised line (sigma, mm; still to be checked on paper)
const TIP = [6, 7.5];                 // half width and half height of the spot under one fingertip, mm

export const layer = () => Object.assign(document.createElement('canvas'), { width: PX, height: PX });

export function paint(context, lines, dots, width, colour) {
  context.save();
  context.scale(S, S);
  context.strokeStyle = context.fillStyle = colour;
  context.lineCap = context.lineJoin = 'round';
  context.lineWidth = width;
  for (const p of lines) {
    context.beginPath();
    if (p.length === 1) { context.arc(p[0][0], p[0][1], width / 2 + .4, 0, 7); context.fill(); continue; }
    p.forEach((q, i) => (i ? context.lineTo(...q) : context.moveTo(...q)));
    context.stroke();
  }
  for (const [x, y] of dots) { context.beginPath(); context.arc(x, y, DOT, 0, 7); context.fill(); }
  context.restore();
}

// The picture the finger gets: blurred. A shadow is used for the blur because every browser can do it.
export function blur(felt, ink, { lines, dots }, width = LINE) {
  const c = ink.getContext('2d');
  c.clearRect(0, 0, PX, PX);
  paint(c, lines, dots, width, '#fff');
  const f = felt.getContext('2d');
  f.clearRect(0, 0, PX, PX);
  f.save();
  f.shadowColor = '#fff';
  f.shadowBlur = 2 * BLUR * S;
  f.shadowOffsetX = PX;
  f.drawImage(ink, -PX, 0);
  f.restore();
}

// Only the spot under the fingertip, or everything.
export function feelSpot(context, felt, tip, whole) {
  context.clearRect(0, 0, PX, PX);
  if (whole) { context.drawImage(felt, 0, 0); return; }
  const spot = () => { context.beginPath(); context.ellipse(tip[0] * S, tip[1] * S, TIP[0] * S, TIP[1] * S, 0, 0, 7); };
  context.save();
  spot();
  context.fillStyle = '#1b3b5f';
  context.fill();
  context.clip();
  context.drawImage(felt, 0, 0);
  context.restore();
  spot();
  context.strokeStyle = '#f2bd1d';
  context.lineWidth = 3;
  context.stroke();
}

// Moves the fingertip with a mouse, a finger or the arrow keys.
export function follow(canvas, tip, moved) {
  const LIFT = 14;   // on a touch screen the spot sits above the finger, so it stays visible
  const feel = (event) => {
    const box = canvas.getBoundingClientRect();
    tip[0] = (event.clientX - box.left) / box.width * BOARD;
    tip[1] = (event.clientY - box.top) / box.height * BOARD - (event.pointerType === 'touch' ? LIFT : 0);
    moved();
  };
  canvas.addEventListener('pointerdown', feel);
  canvas.addEventListener('pointermove', feel);
  canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[event.key];
    if (!step) return;
    event.preventDefault();
    step.forEach((by, i) => { tip[i] = Math.max(0, Math.min(BOARD, tip[i] + by)); });
    moved();
  });
}
