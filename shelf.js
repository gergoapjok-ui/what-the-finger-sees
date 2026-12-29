// The shared shelf: pictures that others try to recognise by touch. Talks to the backend's Data API.
const LARGEST = 50000;   // characters of one picture; the database has its own limit

const bare = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^\p{L}\p{N} ]/gu, ' ').trim().replace(/\s+/g, ' ').replace(/^(a|an|the|az|egy) /, '');

export const sameName = (guess, title) => bare(guess) !== '' && bare(guess) === bare(title);

const tenth = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
export const pack = ({ lines, dots }) => ({ lines: lines.map((line) => line.map(tenth)), dots: dots.map(tenth) });

export function shelfClient(url, key, get = (...args) => fetch(...args)) {
  const call = async (path, options = {}) => {
    const response = await get(`${url}/rest/${path}`, { ...options, headers: { apikey: key, ...options.headers } });
    if (!response.ok) throw new Error('The shelf did not answer. Try again in a moment.');
    return response;
  };
  const send = (table, row) => call(table, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row),
  });

  return {
    pictures: async () => (await call('pictures?select=id,title,picture&order=id')).json(),
    async add(title, drawn) {
      const name = title.trim(), picture = pack(drawn);
      if (!name) throw new Error('Give the picture a name first.');
      if (!picture.lines.length && !picture.dots.length) throw new Error('The picture is empty.');
      if (JSON.stringify(picture).length > LARGEST) throw new Error('This drawing is too large for the shelf.');
      await send('pictures', { title: name.slice(0, 40), picture });
    },
    async guess(id, correct) { await send('guesses', { picture_id: id, correct }); },
    async score(id) {
      const rows = await (await call(`guesses?select=correct&picture_id=eq.${Number(id)}`)).json();
      return { right: rows.filter((row) => row.correct).length, tries: rows.length };
    },
  };
}
