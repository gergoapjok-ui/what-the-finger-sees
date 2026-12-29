// Serves this folder on this PC only, for trying the app: node serve.js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { repair } from './repair.js';
import { pack } from './shelf.js';
import { EXAMPLES } from './examples.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const port = Number(process.env.PORT) || 5178;

// A practice shelf in memory, so the page can be tried without AWS. It is not the real database.
const shelf = { pictures: [], guesses: [] };
for (const [title, strokes] of Object.entries(EXAMPLES)) shelf.pictures.push({ id: shelf.pictures.length + 1, title, picture: pack(repair(strokes)), approved: true });

async function practice(request, response, url) {
  const table = shelf[url.pathname.slice('/rest/'.length)];
  if (!table) return response.writeHead(404).end();
  if (request.method === 'POST') {
    let body = '';
    for await (const part of request) body += part;
    table.push({ id: table.length + 1, approved: false, ...JSON.parse(body) });
    return response.writeHead(201).end();
  }
  const wanted = url.searchParams.get('picture_id')?.slice(3);
  const rows = table.filter((row) => (wanted ? String(row.picture_id) === wanted : row.approved !== false));
  response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(rows));
}

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname.startsWith('/rest/')) return practice(request, response, url);
  if (url.pathname === '/config.js') return response.writeHead(200, { 'Content-Type': 'text/javascript' }).end("export const BACKEND = { url: '', key: 'practice' };");
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname)).replace(/^([/\\]|\.\.)+/, '') || 'index.html';
  try {
    const body = await readFile(join(root, path));
    response.writeHead(200, { 'Content-Type': `${types[extname(path)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' });
    response.end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
