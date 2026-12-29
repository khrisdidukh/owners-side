// On a Sprite every outside service is reached through Fly.io's connector gateway. This process never holds a key.
const LIST = process.env.SPRITES_GATEWAY_LIST ?? 'https://api.sprites.dev/v1/gateway/list';
let cache;
export async function connectors() {
  if (cache) return cache;
  try {
    const r = await fetch(LIST, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return (cache = []);
    const found = [];
    (function walk(x) { if (!x || typeof x !== 'object') return; if (typeof x.gateway_base_url === 'string') found.push(x); for (const v of Object.values(x)) walk(v); })(await r.json());
    return (cache = found);
  } catch { return (cache = []); }
}
export const connector = async (name) => (await connectors()).find((c) => c.gateway_base_url.includes(`/gateway/${name}/`));

export async function ask(system, user) {
  const c = await connector('openrouter');
  if (!c) return undefined;
  const base = c.gateway_base_url.replace(/\/$/, '');
  const r = await fetch(`${base}/api/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(90_000),
    body: JSON.stringify({ model: process.env.MODEL ?? 'openrouter/auto', temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) });
  if (!r.ok) throw new Error(`The model answered ${r.status}`);
  return JSON.parse((await r.json()).choices[0].message.content);
}

/** Offers dropped into one Box folder. Text files only; the folder id is the only setting. */
export async function boxOffers(folder = process.env.BOX_FOLDER) {
  const c = folder && (await connector('box'));
  if (!c) return [];
  const base = c.gateway_base_url.replace(/\/$/, '');
  const list = await (await fetch(`${base}/2.0/folders/${encodeURIComponent(folder)}/items?limit=200`, { signal: AbortSignal.timeout(20_000) })).json();
  const out = [];
  for (const f of (list.entries ?? []).filter((e) => e.type === 'file' && /\.(txt|md|eml|csv)$/i.test(e.name))) {
    const r = await fetch(`${base}/2.0/files/${f.id}/content`, { signal: AbortSignal.timeout(20_000) });
    if (r.ok) out.push({ id: `box-${f.id}`, name: f.name, text: await r.text() });
  }
  return out;
}
