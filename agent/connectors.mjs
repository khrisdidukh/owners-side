// On a Sprite every outside service is reached through Fly.io's connector gateway. This process never holds a key.
import { execFile } from 'node:child_process';
const LIST = process.env.SPRITES_GATEWAY_LIST ?? 'http://sprite.internal/v1/gateway/list';
const api = async (url, init = {}, ms = 20_000) => {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw Object.assign(new Error(`${new URL(url).pathname.split('/').slice(-2).join('/')} answered ${r.status}`), { status: r.status, body: await r.text().catch(() => '') });
  return r;
};
const post = (url, body, ms) => api(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }, ms).then((r) => r.json());

export async function connectors() {
  try { return ((await (await api(LIST, {}, 6000)).json()).connections ?? []).filter((c) => c.gateway_base_url); } catch { return []; }
}
const text = (pdf) => new Promise((ok) => { const p = execFile('pdftotext', ['-layout', '-', '-'], { maxBuffer: 16e6 }, (e, out) => ok(e ? '' : out)); p.stdin.on('error', () => ok('')); p.stdin.end(pdf); });

/** The owner's filing cabinet in Box: offers come in, letters and notes go out. Nothing is ever deleted or shared. */
export async function cabinet(list) {
  const c = (list ?? (await connectors())).find((x) => x.provider === 'box'); if (!c) return undefined;
  const base = c.gateway_base_url.replace(/\/$/, ''), url = `${base}/2.0`;
  const inside = async (id) => { const all = []; for (let o = 0; ; o += 1000) { const r = await (await api(`${url}/folders/${id}/items?limit=1000&offset=${o}&fields=id,name,type`)).json(); all.push(...(r.entries ?? [])); if (all.length >= (r.total_count ?? 0) || !r.entries?.length) return all; } };
  const folder = async (parent, name) => (await inside(parent)).find((x) => x.type === 'folder' && x.name === name)?.id ?? (await post(`${url}/folders`, { name, parent: { id: parent } })).id;
  const home = await folder('0', 'Owner’s Side'), inbox = await folder(home, 'New offers'), out = await folder(home, 'Letters to read and send'), notes = await folder(home, 'Morning notes');
  return {
    /** Offers not read yet, with their text. */
    async offers(known = {}) {
      const got = [];
      for (const f of (await inside(inbox)).filter((x) => x.type === 'file' && /\.(txt|md|eml|csv|pdf)$/i.test(x.name) && !known[`box-${x.id}`])) {
        const r = await api(`${url}/files/${f.id}/content`, {}, 60_000), raw = Buffer.from(await r.arrayBuffer());
        got.push({ id: `box-${f.id}`, file: f.id, name: f.name, text: /\.pdf$/i.test(f.name) ? await text(raw) : raw.toString('utf8') });
      }
      return got;
    },
    /** Box AI reads the file where it lies. Its answer is checked against the text afterwards. */
    async ask(file, prompt) { return (await post(`${url}/ai/ask`, { mode: 'single_item_qa', prompt, items: [{ type: 'file', id: file }] }, 120_000)).answer; },
    /** Writes a text file once. A file of that name that is there already belongs to the owner and stays as it is. */
    async file(where, name, body) {
      const id = { letters: out, notes }[where]; if ((await inside(id)).some((x) => x.name === name)) return false;
      const form = new FormData(); form.append('attributes', JSON.stringify({ name, parent: { id } })); form.append('file', new Blob([body], { type: 'text/plain' }), name);
      await api(`${base}/upload/files/content`, { method: 'POST', body: form }, 60_000); return true;
    },
  };
}

/** Another model, if the owner has linked one. */
export async function ask(system, user, list) {
  const c = (list ?? (await connectors())).find((x) => ['claude', 'anthropic'].includes(x.provider)); if (!c) return undefined;
  const r = await api(`${c.gateway_base_url.replace(/\/$/, '')}/v1/messages`, { method: 'POST', headers: { 'content-type': 'application/json', 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: process.env.MODEL ?? 'claude-haiku-5-5', max_tokens: 8000, system, messages: [{ role: 'user', content: user }] }) }, 120_000);
  return (await r.json()).content.filter((x) => x.type === 'text').map((x) => x.text).join('');
}
