import test from 'node:test';
import assert from 'node:assert/strict';
import { cabinet } from '../agent/connectors.mjs';
import { parse, totals, verify } from '../core/read-offer.mjs';

// A small Box that behaves like the real one where it matters: folders, files, uploads, the reader.
function fakeBox({ ai = 200 } = {}) {
  const items = new Map([['0', []]]), body = new Map(), calls = []; let n = 100;
  const add = (parent, type, name, text) => { const id = String(++n); items.get(parent).push({ id, name, type }); if (type === 'folder') items.set(id, []); else body.set(id, text); return id; };
  const reply = (x, status = 200) => new Response(typeof x === 'string' ? x : JSON.stringify(x), { status });
  const fetch = async (u, init = {}) => {
    const url = new URL(u), path = url.pathname.replace('/gw/box/c1', ''); calls.push(`${init.method ?? 'GET'} ${path}`);
    let m;
    if ((m = path.match(/^\/2\.0\/folders\/(\d+)\/items$/))) { const e = items.get(m[1]); return reply({ entries: e, total_count: e.length }); }
    if (path === '/2.0/folders') { const b = JSON.parse(init.body); return reply({ id: add(b.parent.id, 'folder', b.name) }, 201); }
    if ((m = path.match(/^\/2\.0\/files\/(\d+)\/content$/))) return reply(body.get(m[1]));
    if (path === '/2.0/ai/ask') return ai === 200 ? reply({ answer: '```json\n{"lines":[{"what":"Slab","net":1234.5,"state":"priced","quote":"Bodenplatte 1.234,50 EUR"},{"what":"Invented","net":99,"state":"priced","quote":"Rabatt 99 EUR"}],"basis":"net"}\n```' }) : reply('{"code":"insufficient_scope"}', ai);
    if (path === '/upload/files/content') { const a = JSON.parse(init.body.get('attributes')); add(a.parent.id, 'file', a.name, await init.body.get('file').text()); return reply({}, 201); }
    return reply('no', 404);
  };
  const find = (name) => [...items.values()].flat().find((x) => x.name === name);
  return { fetch, items, body, calls, add, find };
}
const link = [{ provider: 'box', gateway_base_url: 'http://gw.test/gw/box/c1/' }];
const using = async (box, f) => { const real = globalThis.fetch; globalThis.fetch = box.fetch; try { return await f(); } finally { globalThis.fetch = real; } };

test('offers come in from Box, are read there, and only what stands in the text is kept', () => { const b = fakeBox(); return using(b, async () => {
  let c = await cabinet(link); b.add(b.find('New offers').id, 'file', 'slab.txt', 'Angebot\nBodenplatte   1.234,50 EUR\nGesamtsumme netto 1.234,50 EUR'); b.add(b.find('New offers').id, 'file', 'photo.jpg', 'x');
  const [o, ...rest] = await c.offers(); assert.equal(rest.length, 0); assert.equal(o.name, 'slab.txt');
  const v = verify(o.text, parse(await c.ask(o.file, 'read')).lines); assert.equal(v.kept.length, 1); assert.equal(v.dropped.length, 1);
  assert.equal((await c.offers({ [o.id]: {} })).length, 0);
  c = await cabinet(link); assert.equal(b.items.get('0').length, 1, 'folders are made once');
}); });
test('letters are filed once and never written over', () => { const b = fakeBox(); return using(b, async () => {
  const c = await cabinet(link); assert.equal(await c.file('letters', 'a.txt', 'one'), true); assert.equal(await c.file('letters', 'a.txt', 'two'), false); assert.equal(b.body.get(b.find('a.txt').id), 'one');
  assert.ok(!b.calls.some((x) => x.startsWith('DELETE') || x.startsWith('PUT')));
}); });
test('a reader that is not allowed fails loudly, and the totals are still found', () => { const b = fakeBox({ ai: 403 }); return using(b, async () => {
  const c = await cabinet(link); await assert.rejects(c.ask('1', 'x'), /403/);
  assert.deepEqual(totals('Pos 1 Kran 500,00\nGesamtsumme netto 12.345,60 EUR').map((l) => l.net), [12345.6]);
}); });
test('no Box, no cabinet', async () => assert.equal(await cabinet([]), undefined));
