// The shelf on the page: feel one picture, guess it, see how often others got it.
import { BOARD } from './repair.js';
import { layer, blur, feelSpot, follow } from './felt.js';
import { shelfClient, sameName } from './shelf.js';
import { BACKEND } from './config.js';

export function startShelf(current) {
  if (!BACKEND) return;   // no backend configured: the section stays hidden
  const $ = (id) => document.getElementById(id);
  const shelf = shelfClient(BACKEND.url, BACKEND.key);
  const screen = $('shelf-touch').getContext('2d');
  const ink = layer(), felt = layer(), tip = [BOARD / 2, BOARD / 2];
  let pictures = [], at = 0, answered = false;

  const draw = () => feelSpot(screen, felt, tip, answered);
  follow($('shelf-touch'), tip, draw);

  function show() {
    const item = pictures[at];
    answered = false;
    blur(felt, ink, item.picture);
    draw();
    $('guess').value = '';
    $('guess').disabled = $('answer').disabled = false;
    $('verdict').textContent = `Picture ${at + 1} of ${pictures.length}`;
  }

  async function answer(guess) {
    if (answered || !pictures.length) return;
    const item = pictures[at], correct = sameName(guess, item.title);
    answered = true;
    $('guess').disabled = $('answer').disabled = true;
    draw();
    const said = `${correct ? 'Yes' : 'No'}, it is: ${item.title}.`;
    $('verdict').textContent = said;
    try {
      await shelf.guess(item.id, correct);
      const { right, tries } = await shelf.score(item.id);
      $('verdict').textContent = `${said} Recognised ${right} of ${tries} ${tries === 1 ? 'time' : 'times'}.`;
    } catch (error) {
      $('verdict').textContent = `${said} ${error.message}`;
    }
  }

  $('guess-form').addEventListener('submit', (event) => { event.preventDefault(); if ($('guess').value.trim()) answer($('guess').value); });
  $('next').addEventListener('click', () => { if (pictures.length) { at = (at + 1) % pictures.length; show(); } });

  $('share').hidden = false;
  $('share').addEventListener('click', async () => {
    const button = $('share');
    button.disabled = true;
    try {
      await shelf.add($('name').value, current());
      $('name-note').textContent = 'Sent. It appears on the shelf after someone has looked at it.';
    } catch (error) {
      $('name-note').textContent = error.message;
    }
    button.disabled = false;
  });

  $('shelf').hidden = false;
  shelf.pictures().then((rows) => {
    pictures = rows;
    if (pictures.length) { at = Math.floor(Math.random() * pictures.length); show(); }
    else $('verdict').textContent = 'The shelf is empty. Put the first picture on it.';
  }, (error) => { $('verdict').textContent = error.message; });
}
