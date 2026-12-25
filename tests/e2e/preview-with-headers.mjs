import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const port = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function parseGlobalHeaders(headersPath) {
  const result = {};
  if (!fs.existsSync(headersPath)) return result;
  const lines = fs.readFileSync(headersPath, 'utf-8').split(/\r?\n/);
  let inGlobal = false;
  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      inGlobal = line.trim() === '/*';
      continue;
    }
    if (!inGlobal) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim();
    result[key] = val;
  }
  return result;
}

const globalHeaders = parseGlobalHeaders(path.join(distDir, '_headers'));

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let relPath = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath);
  if (relPath.endsWith('/')) relPath += 'index.html';

  const safePath = path.normalize(path.join(distDir, relPath));
  let filePath = safePath;
  let statusCode = 200;

  if (safePath.startsWith(distDir)) {
    if (fs.existsSync(safePath) && !fs.statSync(safePath).isDirectory()) {
      filePath = safePath;
    } else if (!path.extname(safePath) && fs.existsSync(`${safePath}.html`)) {
      filePath = `${safePath}.html`;
    } else {
      statusCode = 404;
      filePath = path.join(distDir, '404.html');
    }
  } else {
    statusCode = 404;
    filePath = path.join(distDir, '404.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const headers = {
    ...globalHeaders,
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
  };

  res.writeHead(statusCode, headers);
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`BeatVault CSP preview server listening at http://127.0.0.1:${port}`);
});
