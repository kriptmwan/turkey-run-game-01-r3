// Serve game/ on http://localhost:8080 for local play-testing in desktop Chrome.
// Node 22, standard library only: no dependencies, no build step.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer((req, res) => {
  let path = (req.url ?? '/').split('?')[0];
  if (path === '/' || path === '') path = '/index.html';
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file)) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store', // screenshots must always get the newest build
  });
  res.end(readFileSync(file));
});

server.listen(8080, () => {
  console.log('Gobble Dash at http://localhost:8080 — open it in desktop Chrome.');
});
