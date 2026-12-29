import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { morning } from './morning.mjs';
const root = new URL('..', import.meta.url), port = Number(process.env.PORT ?? 3000);
const TYPES = { html: 'text/html; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2', svg: 'image/svg+xml' };
// A short list of what may be served. Private projects and state are not on it.
const OPEN = /^\/(web\/[\w/-]+\.(?:html|mjs|css|woff2|svg)|core\/[\w-]+\.mjs|data\/demo\/house\.mjs)$/;
const HEAD = { 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'", 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
let last, running;
const run = () => (running ??= morning().then((r) => (last = r)).finally(() => (running = undefined)));
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
export const server = createServer(async (q, s) => {
  const path = new URL(q.url, 'http://x').pathname;
  const send = (code, type, body) => { s.writeHead(code, { ...HEAD, 'content-type': type }); s.end(body); };
  try {
    if (path === '/health') return send(200, 'text/plain', 'ok');
    if (path === '/morning.json' && q.method === 'GET') return send(200, 'application/json', JSON.stringify(last ?? (await run())));
    // The alarm clock outside wakes the Sprite with this call. Without a token set, it is switched off.
    if (path === '/run' && q.method === 'POST') { const t = process.env.RUN_TOKEN; if (!t || !same(q.headers.authorization ?? '', `Bearer ${t}`)) return send(403, 'text/plain', 'no'); await run(); return send(200, 'text/plain', 'done'); }
    if (q.method !== 'GET') return send(405, 'text/plain', 'no');
    const file = path === '/' ? '/web/index.html' : path;
    if (!OPEN.test(file)) return send(404, 'text/plain', 'not found');
    send(200, TYPES[file.split('.').pop()], await readFile(new URL(`.${file}`, root)));
  } catch (e) { if (!s.headersSent) send(e.code === 'ENOENT' ? 404 : 500, 'text/plain', 'not available'); }
});
if (process.argv[1]?.endsWith('server.mjs')) server.listen(port, () => console.log(`http://localhost:${port}`));
