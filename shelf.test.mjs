import test from 'node:test';
import assert from 'node:assert/strict';
import { sameName, pack, shelfClient } from './shelf.js';

test('a guess counts without regard to case, accents, article or punctuation', () => {
  assert.ok(sameName('  A Teapot! ', 'teapot'));
  assert.ok(sameName('egy teaskanna', 'Teáskanna'));
  assert.ok(sameName('az alma', 'Alma'));
});

test('another word does not count, and neither does nothing', () => {
  assert.ok(!sameName('kettle', 'teapot'));
  assert.ok(!sameName('', 'teapot'));
  assert.ok(!sameName('?!', '...'));
});

test('a packed picture keeps a tenth of a millimetre', () => {
  assert.deepEqual(pack({ lines: [[[1.234, 5.678], [9, 9.95]]], dots: [[3.06, 4]] }),
    { lines: [[[1.2, 5.7], [9, 10]]], dots: [[3.1, 4]] });
});

const fake = (answer = [], ok = true) => {
  const calls = [];
  return { calls, fetch: async (url, options = {}) => { calls.push({ url, ...options }); return { ok, json: async () => answer }; } };
};

test('the shelf is read with the publishable key', async () => {
  const { calls, fetch } = fake([{ id: 1 }]);
  assert.deepEqual(await shelfClient('https://b.example', 'KEY', fetch).pictures(), [{ id: 1 }]);
  assert.equal(calls[0].url, 'https://b.example/rest/pictures?select=id,title,picture&order=id');
  assert.equal(calls[0].headers.apikey, 'KEY');
});

test('a new picture sends only its name and shape, never an approval', async () => {
  const { calls, fetch } = fake();
  await shelfClient('', 'KEY', fetch).add(' Cat ', { lines: [[[1, 2], [3, 4]]], dots: [] });
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].headers.Prefer, 'return=minimal');
  assert.deepEqual(JSON.parse(calls[0].body), { title: 'Cat', picture: { lines: [[[1, 2], [3, 4]]], dots: [] } });
});

test('a picture without a name, or empty, or too large is not sent', async () => {
  const { calls, fetch } = fake();
  const shelf = shelfClient('', 'KEY', fetch);
  await assert.rejects(shelf.add('  ', { lines: [[[1, 2]]], dots: [] }), /name/);
  await assert.rejects(shelf.add('Cat', { lines: [], dots: [] }), /empty/);
  await assert.rejects(shelf.add('Cat', { lines: [Array(8000).fill([11.1, 11.1])], dots: [] }), /large/);
  assert.equal(calls.length, 0);
});

test('the score counts the tries and the right ones', async () => {
  const { calls, fetch } = fake([{ correct: true }, { correct: false }, { correct: true }]);
  assert.deepEqual(await shelfClient('', 'KEY', fetch).score(7), { right: 2, tries: 3 });
  assert.equal(calls[0].url, '/rest/guesses?select=correct&picture_id=eq.7');
});

test('a guess is sent with its picture', async () => {
  const { calls, fetch } = fake();
  await shelfClient('', 'KEY', fetch).guess(7, false);
  assert.deepEqual(JSON.parse(calls[0].body), { picture_id: 7, correct: false });
});

test('a refused request is an error', async () => {
  await assert.rejects(shelfClient('', 'KEY', fake([], false).fetch).pictures(), /shelf/);
});
