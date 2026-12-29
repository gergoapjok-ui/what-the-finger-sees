// Copies the files the site needs into dist/, the folder Amplify publishes.
import { mkdir, rm, copyFile, writeFile } from 'node:fs/promises';

const files = ['index.html', 'style.css', 'app.js', 'repair.js', 'trace.js', 'examples.js', 'braille.js', 'model.js', 'stl.js', 'sheet.js', 'felt.js', 'shelf.js', 'shelf-ui.js'];
await rm('dist', { recursive: true, force: true });
await mkdir('dist');
await Promise.all(files.map((file) => copyFile(file, `dist/${file}`)));

// Amplify gives the build the backend's address and publishable key (safe in a browser; row rules protect the data).
const { AMPLIFY_BACKEND_URL: url, AMPLIFY_BACKEND_PUBLISHABLE_KEY: key } = process.env;
await writeFile('dist/config.js', `export const BACKEND = ${url && key ? JSON.stringify({ url, key }) : 'null'};\n`);
