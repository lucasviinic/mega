// Writes the app's first render into dist/index.html, so crawlers that don't
// run JavaScript (most AI ones) still get the text.
import { readFile, writeFile } from 'node:fs/promises';
import { html } from '../node_modules/.prerender/prerender.js';

const EMPTY_ROOT = '<div id="root"></div>';
const file = new URL('../dist/index.html', import.meta.url);

const page = await readFile(file, 'utf8');
if (!page.includes(EMPTY_ROOT)) throw new Error('dist/index.html has no empty #root');
await writeFile(file, page.replace(EMPTY_ROOT, () => `<div id="root">${html}</div>`));
