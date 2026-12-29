import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { morning } from './morning.mjs';
const root = new URL('..', import.meta.url), port = Number(process.env.PORT ?? 3000);
const TYPES = { html: 'text/html; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2', svg: 'image/svg+xml' };
// A short list of what may be served. Private projects and state are not on it.
const OPEN = /^\/(web\/[\w/-]+\.(?:html|mjs|css|woff2|svg)|core\/[\w-]+\.mjs|data\/demo\/house\.mjs)$/;
const HEAD = { 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'", 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
const house = process.env.HOUSE ?? 'demo';
let running;
// The public page shows the note, never the letters or what was said about a real offer. Example offers may be seen.
const shown = (n) => n.kind !== 'trouble' && (n.kind !== 'offer' || (house === 'demo' && /^example/i.test(n.name)));
const open = ({ today, note, goal, firms, connectors, filed }) => ({ today, note: note.filter(shown), goal, firms, connectors, filed });
// A morning done by the automation, or before the Sprite went to sleep, is still today's morning.
const saved = async () => { try { const m = JSON.parse(await readFile(new URL('state/last.json', root), 'utf8')); return m.today === new Date().toISOString().slice(0, 10) ? m : undefined; } catch { return undefined; } };
const run = () => (running ??= morning().finally(() => (running = undefined)));
export const server = createServer(async (q, s) => {
  const path = new URL(q.url, 'http://x').pathname;
  const send = (code, type, body) => { s.writeHead(code, { ...HEAD, 'content-type': type }); s.end(body); };
  try {
    if (path === '/health') return send(200, 'text/plain', 'ok');
    if (path === '/morning.json' && q.method === 'GET') return send(200, 'application/json', JSON.stringify(open((await saved()) ?? (await run()))));
    if (q.method !== 'GET') return send(405, 'text/plain', 'no');
    const file = path === '/' ? '/web/index.html' : path;
    if (!OPEN.test(file)) return send(404, 'text/plain', 'not found');
    send(200, TYPES[file.split('.').pop()], await readFile(new URL(`.${file}`, root)));
  } catch (e) { if (!s.headersSent) send(e.code === 'ENOENT' ? 404 : 500, 'text/plain', 'not available'); }
});
if (process.argv[1]?.endsWith('server.mjs')) server.listen(port, () => console.log(`http://localhost:${port}`));
