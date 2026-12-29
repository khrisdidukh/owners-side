import { bestChoice, bestQuestion, catches, compareToOneFirm, cost, eur, planTotal, range, rank } from '../core/plan.mjs';
import { letters } from '../core/letters.mjs';
import { holdPoints } from '../core/quality.mjs';
import { house } from '../data/demo/house.mjs';

const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...kids.flat().filter((x) => x !== undefined && x !== false)); return n; };
const app = document.querySelector('#app'), why = document.querySelector('#why');
const start = bestChoice(house); let choice = { ...start };
const found = catches(house), questions = bestQuestion(house), mail = letters(house, found, questions);
const firm = (id) => house.firms[id];

function openWhy(way, title = way.title) {
  const c = cost(way), rows = way.parts.map((p) => el('tr', {}, el('td', {}, ...[p.what, p.firm ? ` (${firm(p.firm).name})` : '', el('br'), p.kind === 'offer' ? el('q', {}, p.quote ?? '') : el('span', { className: 'flag' }, p.kind === 'gap' ? 'Not in the offer.' : 'Not mentioned: free, or up to this.'), p.kind !== 'offer' ? ` Price from ${p.from}.` : '', p.kind === 'gap' && p.quote ? [' ', el('q', {}, p.quote)] : ''].flat()), el('td', {}, range(p.net))));
  why.replaceChildren(el('h3', { id: 'why-title', tabIndex: -1, autofocus: true }, title), el('p', {}, 'Every figure without tax, with the words it comes from.'), el('div', { className: 'scroll' }, el('table', {}, el('tbody', {}, rows, el('tr', {}, el('th', {}, 'Same scope, all in'), el('th', {}, range(c.total)))))), ...(way.open ?? []).map((o) => el('p', { className: 'flag' }, o)), el('p', {}, el('button', { className: 'plain', onclick: () => why.close() }, 'Close')));
  why.showModal(); why.scrollTop = 0;
}
why.addEventListener('click', (e) => { if (e.target === why) why.close(); });

const lead = el('div', { className: 'top' });
function drawLead() {
  const r = compareToOneFirm(house, choice), max = Math.max(r.one.gross[1], r.mix.gross[1]), k = 1 + house.vat / 100;
  const bar = (plan, keep) => el('div', { className: 'stack' }, plan.rows.map((x, i) => { const v = x.total[1] * k; const b = el('button', { className: `t${i + 1}`, title: `${x.trade.name}: ${range(x.total)} net`, onclick: () => openWhy(x.way, `${x.trade.name}: ${x.way.title}`) }, x.trade.name); b.style.flex = `${v} 1 0`; return b; }), keep > 0 ? (() => { const d = el('div', { className: 'keep' }, 'yours'); d.style.flex = `${keep} 1 0`; return d; })() : undefined);
  const good = r.saves[0] > 0, own = r.mix.rows.find((x) => x.way.move === 'own-work'), slip = found.find((c) => c.type === 'quantity');
  lead.replaceChildren(el('div', { className: 'wrap' },
    el('h1', {}, good ? `Same house. ${eur(Math.floor(r.saves[0] / 1000) * 1000)} less.` : r.saves[1] > 0 ? 'Same house. Not clearly cheaper yet.' : 'This mix costs more than one firm.'),
    el('p', {}, `One firm offered to build it. We took twelve other offers for the same drawings, filled what each one leaves out, and looked for better ways to buy each part.`),
    el('div', { className: 'pair' },
      el('div', { className: 'build' }, el('div', {}, el('span', { className: 'num' }, range(r.one.gross)), el('small', {}, 'All from the cooperative, with tax')), bar(r.one, max - r.one.gross[1])),
      el('div', { className: 'build' }, el('div', {}, el('span', { className: 'num' }, range(r.mix.gross)), el('small', {}, `Your choice, ${r.mix.contracts.length} contracts, with tax`)), bar(r.mix, max - r.mix.gross[1]))),
    own ? el('p', {}, `Includes your side of the deal: ${own.way.you}`) : '',
    slip && r.one.rows.some((x) => x.way.firm === slip.firm) && r.mix.rows[0].way.firm !== slip.firm ? el('p', {}, `If the cooperative’s ${slip.data.hi} ${slip.data.item} are a slip of the pen, the gap shrinks by ${eur(slip.worth * k)}.`) : '',
    el('div', { className: 'note', id: 'morning' }, note ?? el('p', {}, 'This morning’s note is on its way.'))));
}
let note;

function wayRow(t, w, max) {
  const c = cost(w), on = choice[t.id] === w.id, id = `w-${w.id}`, pct = (n) => `${(100 * n) / max}%`;
  const seg = (cls, a, b) => { const i = el('i', { className: cls }); i.style.left = pct(a); i.style.width = pct(Math.max(0, b - a)); return i; };
  return el('div', { className: `way${on ? ' chosen' : ''}${w.blocked ? ' off' : ''}` },
    el('input', { type: 'radio', name: t.id, id, checked: on, disabled: !!w.blocked, onchange: () => { choice = { ...choice, [t.id]: w.id }; draw(); document.getElementById(id)?.focus({ preventScroll: true }); } }),
    el('label', { htmlFor: id }, w.title),
    el('p', { className: 'fine' }, w.blocked ? el('span', { className: 'flag' }, 'Not an option yet: no proof the panel may carry a house. ') : '', w.offSpec ? el('span', { className: 'flag' }, `${w.offSpec} `) : '', (w.open ?? []).map((o) => el('span', { className: 'flag' }, `${o}. `))),
    el('div', { className: 'right' }, el('div', { className: 'meter', role: 'img', 'aria-label': `Offer ${range(c.paper)}, same scope ${range(c.total)}` }, seg('paper', 0, c.paper[0]), seg('sure', c.paper[0], c.total[0]), seg('maybe', c.total[0], c.total[1])),
      el('div', { className: 'sum' }, el('span', {}, `Offer ${range(c.paper)}`), el('b', {}, range(c.total)), el('button', { className: 'link', onclick: () => openWhy(w, `${t.name}: ${w.title}`) }, 'Show the words'))),
    w.idea ? el('p', { className: 'idea' }, `${w.idea} `, el('b', {}, w.you)) : '');
}
const ways = el('section', { id: 'ways' });
function drawWays() {
  ways.replaceChildren(el('div', { className: 'wrap' }, el('h2', {}, 'Do not only compare firms. Compare ways.'), el('p', {}, 'Pick another way and the total above follows. Prices here are without tax.'),
    el('ul', { className: 'key' }, [['var(--timber)', 'in the offer'], ['var(--timber-2)', 'missing, priced from the other offers'], ['repeating-linear-gradient(135deg,var(--timber-2) 0 3px,#e3eae1 3px 7px)', 'nobody has said']].map(([bg, s]) => { const i = el('i'); i.style.background = bg; return el('li', {}, i, s); })),
    house.trades.map((t) => { const r = rank(t), max = Math.max(...r.all.map((x) => x.total[1])); return el('article', { className: 'trade' }, el('header', {}, el('div', {}, el('h3', {}, t.name), el('p', {}, t.scope)), start[t.id] !== choice[t.id] ? el('button', { className: 'link', onclick: () => { choice = { ...choice, [t.id]: start[t.id] }; draw(); } }, 'Back to our pick') : ''), [...r.all].sort((a, b) => (!!a.way.blocked) - (!!b.way.blocked) || a.total[1] - b.total[1]).map((x) => wayRow(t, x.way, max))); })));
}
function draw() { drawLead(); drawWays(); }

const shown = el('div', { className: 'finds' });
let all = false;
function drawFinds() {
  const list = all ? found : found.slice(0, 6);
  shown.replaceChildren(...list.map((c) => el('div', { className: 'find' }, el('div', { className: c.worth ? 'num' : 'num none' }, c.worth ? eur(c.worth) : 'Risk'), el('div', {}, el('h3', {}, c.title), el('p', {}, c.what), el('p', { className: 'do' }, c.do)), c.quote ? el('q', {}, c.quote) : el('span'))));
}
drawFinds();
const small = el('section', { id: 'catches' }, el('div', { className: 'wrap' }, el('h2', {}, 'What sits in the small print'), el('p', {}, 'Money first, then the risks. Each one with the firm’s own words.'), shown, el('p', {}, el('button', { className: 'plain', onclick: (e) => { all = !all; drawFinds(); e.target.textContent = all ? 'Show fewer' : `Show all ${found.length}`; } }, `Show all ${found.length}`))));

const top = questions[0], body = el('div'), names = el('ul');
let open = mail.find((m) => m.firm === top?.firm) ?? mail[0];
function drawMail() {
  names.replaceChildren(...mail.map((m) => el('li', {}, el('button', { 'aria-pressed': String(m === open), onclick: () => { open = m; drawMail(); } }, firm(m.firm).name))));
  const said = el('span', { role: 'status' });
  body.replaceChildren(el('pre', { lang: open.lang }, open.text), el('button', { className: 'plain', onclick: async () => { try { await navigator.clipboard.writeText(open.text); said.textContent = ' Copied. You send it from your own mailbox.'; } catch { said.textContent = ' Select the text and copy it.'; } } }, 'Copy the letter'), said);
}
drawMail();
const post = el('section', { id: 'letters' }, el('div', { className: 'wrap' }, el('h2', {}, 'Letters ready to send'), el('p', {}, top ? `The most valuable one goes to ${firm(top.firm).name}: ${top.items.length} open points, worth up to ${eur(top.worth)}. ` : '', 'No letter names your budget or another firm. The agent cannot send anything.'), el('div', { className: 'mail' }, names, body)));

const inspect = el('section', { id: 'inspect' }, el('div', { className: 'wrap' }, el('h2', {}, 'Look before it is covered'), el('p', {}, 'Eight moments when a mistake can still be seen. The money for the step waits until the photos are there.'), el('ul', { className: 'points' }, holdPoints.map((h) => el('li', {}, el('h3', {}, h.when), h.look.map((l) => el('label', {}, el('input', { type: 'checkbox' }), el('span', {}, l))), el('p', {}, `Photo: ${h.photo}.`), el('p', { className: 'hold' }, `Hold back: ${h.holds.toLowerCase()}.`))))));

const firmsBody = el('tbody');
const watch = el('section', { id: 'firms' }, el('div', { className: 'wrap' }, el('h2', {}, 'Is the firm still sound?'), el('p', {}, 'Looked at every morning, and again before every payment.'), el('div', { className: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, ['Firm', 'Offer valid until', 'Paid before you get anything', 'Checks'].map((h) => el('th', { scope: 'col' }, h)))), firmsBody))));
function drawFirms(checks = {}) {
  firmsBody.replaceChildren(...Object.entries(house.firms).map(([id, f]) => el('tr', {}, el('td', {}, `${f.name}, ${f.country}`), el('td', {}, f.valid ?? 'not stated'), el('td', {}, f.prepay ? `${Math.round(f.prepay)}%` : 'not stated'), el('td', {}, checks[id]?.length ? checks[id].map((c) => el('div', { className: c.state === 'warn' ? 'flag' : '' }, `${c.what}: ${c.say} `, c.link ? el('a', { href: c.link, target: '_blank', rel: 'noreferrer' }, 'Open the register') : '')) : 'Starts when you choose this firm'))));
}
drawFirms();
app.replaceChildren(lead, ways, small, post, inspect, watch); draw();
fetch('morning.json').then((r) => r.json()).then((m) => { note = m.note.map((n) => el('p', {}, n.text)); document.querySelector('#morning')?.replaceChildren(...note); drawFirms(m.firms); }).catch(() => { note = [el('p', {}, 'The agent is not running here. The figures on this page are worked out in your browser.')]; document.querySelector('#morning')?.replaceChildren(...note); });
