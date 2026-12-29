// The arithmetic. Same scope for every way, a range where nobody has said, and no figure without a source.
export const eur = (n) => `${Math.round(n) < 0 ? '−' : ''}€${Math.abs(Math.round(n)).toLocaleString('en-GB')}`;
export const range = ([a, b]) => (Math.round(a) === Math.round(b) ? eur(a) : `${eur(a)} to ${eur(b)}`);
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

export function cost(way) {
  const sum = (k) => way.parts.filter((x) => k.includes(x.kind)).reduce((s, x) => add(s, x.net), [0, 0]);
  return { paper: sum(['offer']), missing: sum(['gap', 'silent', 'allow']), total: sum(['offer', 'gap', 'silent', 'allow']) };
}

/** A way counts as safe to choose when nothing blocks it and nobody has left a part without any price. */
export const usable = (w) => !w.blocked && !(w.open ?? []).length;

export function rank(trade) {
  const all = trade.ways.map((w) => ({ way: w, ...cost(w) }));
  // A way that makes the house worse (needsYes) is offered, never picked for the owner.
  const may = all.filter((x) => usable(x.way) && !x.way.needsYes), ok = may.filter((x) => !x.way.offSpec);
  const pool = ok.length ? ok : may;
  // The careful choice: the lowest price if every open question goes against you. When two are within 3%,
  // take the one that leaves less unsaid: a price you can sign beats a price you can hope for.
  const low = Math.min(...pool.map((x) => x.total[1]));
  const best = pool.filter((x) => x.total[1] <= low * 1.03).sort((a, b) => a.missing[1] - b.missing[1] || a.total[1] - b.total[1])[0];
  const cheapestOnPaper = [...all].sort((a, b) => a.paper[0] - b.paper[0])[0];
  // Ways that could still beat it if the answers are good. Those are worth a letter.
  const contenders = all.filter((x) => x !== best && !x.way.blocked && x.total[0] < best.total[0]);
  return { trade, all, best, cheapestOnPaper, contenders };
}

export const bestChoice = (house) => Object.fromEntries(house.trades.map((t) => [t.id, rank(t).best.way.id]));

/** The same house with only the trades the owner wants counted. */
export const scoped = (house, off = []) => (off.length ? { ...house, trades: house.trades.filter((t) => !off.includes(t.id)) } : house);

export function planTotal(house, choice) {
  // Some ways bring another trade with them: a ready house comes with its windows.
  const brings = new Set(house.trades.flatMap((t) => t.ways.find((w) => w.id === choice[t.id])?.replaces ?? []));
  const rows = house.trades.map((t) => { if (brings.has(t.id)) return { trade: t, way: { id: 'in', title: 'Comes with the ready house', parts: [] }, paper: [0, 0], missing: [0, 0], total: [0, 0] }; const way = t.ways.find((w) => w.id === choice[t.id]); if (!way) throw new Error(`No way ${choice[t.id]} for ${t.id}`); return { trade: t, way, ...cost(way) }; });
  const net = rows.reduce((s, r) => add(s, r.total), [0, 0]);
  const k = 1 + house.vat / 100;
  const contracts = new Set(rows.flatMap((r) => r.way.parts.filter((x) => x.kind === 'offer').map((x) => x.firm ?? r.way.firm)));
  return { rows, net, gross: [net[0] * k, net[1] * k], contracts: [...contracts] };
}

export function compareToOneFirm(house, choice) {
  const one = planTotal(house, house.oneFirm.ways), mix = planTotal(house, choice);
  // Worst case of ours against best case of theirs, and the other way round.
  return { one, mix, saves: [one.gross[0] - mix.gross[1], one.gross[1] - mix.gross[0]] };
}

const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** What a professional would notice. Each one names the money, the words it comes from and what to do. */
export function catches(house, today = house.today) {
  const out = [], firm = (id) => house.firms[id].name;
  for (const t of house.trades) for (const w of t.ways) {
    if (w.move === 'option' || w.move === 'own-work') {
      const cut = w.parts.filter((x) => x.kind === 'offer' && x.net[0] < 0);
      for (const c of cut) out.push({ type: w.move, trade: t.id, firm: w.firm, worth: -c.net[0], title: w.move === 'option' ? `${firm(w.firm)}: the nicer option is cheaper` : `${firm(w.firm)}: bring a helper, drop a line`, what: w.idea, do: w.you, quote: c.quote, ask: w.move === 'option' ? 'option' : 'helpers' });
    }
    if (w.blocked) { const c = cost(w); out.push({ type: 'no-proof', trade: t.id, firm: w.firm, worth: 0, title: `${firm(w.firm)}: cheap to ask for, not allowed to build yet`, what: `On paper the panels cost ${range(w.parts.filter((x) => x.kind === 'offer' && (x.firm ?? w.firm) === w.firm).reduce((s, x) => add(s, x.net), [0, 0]))}. With all that is missing the whole shell comes to ${range(c.total)}. ${w.blocked}`, do: 'Do not order. Ask for the test report first.', quote: w.blockedQuote, ask: 'proof' }); }
  }
  if (house.separable) out.push({ type: 'separable', firm: house.separable.firm, worth: 0, title: `${firm(house.separable.firm)}: you may order the groups one by one`, what: 'They confirmed in writing that each group can be ordered alone at the same price. So you can keep the groups where they are cheapest and place the rest elsewhere.', do: 'Have this sentence put into the contract.', quote: house.separable.quote, ask: 'separable' });
  // The same item in very different quantities, for the same drawings.
  const by = Map.groupBy(house.lines ?? [], (l) => l.item);
  for (const [item, ls] of by) {
    const lo = ls.reduce((a, b) => (b.qty < a.qty ? b : a)), hi = ls.reduce((a, b) => (b.qty > a.qty ? b : a));
    if (hi.qty >= lo.qty * 3) out.push({ type: 'quantity', firm: hi.firm, worth: (hi.qty - lo.qty) * hi.price, title: `${firm(hi.firm)}: ${hi.qty} ${item}, another firm counts ${lo.qty}`, what: `Same drawings, ${hi.qty} against ${lo.qty}. At their own price of ${eur(hi.price)} each, the difference is ${eur((hi.qty - lo.qty) * hi.price)}.`, do: 'Ask how they counted before you sign.', quote: hi.quote, ask: 'quantity', data: { item, hi: hi.qty, lo: lo.qty } });
  }
  for (const x of house.terms ?? []) {
    if (x.type === 'change-penalty') out.push({ type: x.type, firm: x.firm, worth: 0, title: `${firm(x.firm)}: every change costs ${x.factor} times its value`, what: `If you change something after the drawings are agreed, they may charge ${x.factor} times what the change costs, in advance.`, do: 'Have it struck out, or agree the drawings completely first.', quote: x.quote, ask: 'penalty' });
    if (x.type === 'all-or-nothing') out.push({ type: x.type, firm: x.firm, worth: 0, title: `${firm(x.firm)}: the prices hold only for the whole package`, what: 'You cannot take single lines out of this offer at these prices.', do: 'Compare it as one piece, never line by line.', quote: x.quote });
    if (x.type === 'by-the-hour') out.push({ type: x.type, firm: x.firm, worth: 0, title: `${firm(x.firm)}: this is an estimate, not a fixed price`, what: 'You pay for the hours and material actually used.', do: 'Ask for a ceiling: no more than 10% above the offer without your written consent.', quote: x.quote, ask: 'ceiling' });
    if (x.type === 'early-payment') out.push({ type: x.type, firm: x.firm, worth: x.base * (1 + house.vat / 100) * x.percent / 100, title: `${firm(x.firm)}: ${x.percent}% off for paying within ${x.days} days`, what: 'Only worth it when the work is finished and checked.', do: 'Inspect within the first week, then pay in time.', quote: x.quote });
  }
  for (const [id, f] of Object.entries(house.firms)) {
    if (f.prepay >= 50) out.push({ type: 'prepay', firm: id, worth: 0, title: `${f.name}: ${f.prepay}% before anything arrives`, what: `If the firm fails, that money is an ordinary claim in an insolvency.`, do: 'Offer smaller steps, or ask for a bank guarantee over the advance.', ask: 'prepay', data: { percent: f.prepay } });
    if (f.vatUnknown) out.push({ type: 'vat', firm: id, worth: 0, title: `${f.name}: with or without tax?`, what: 'The offer does not say. We treat it as without tax, which is the usual case for an export. If tax is inside, the offer is better than it looks.', do: 'One question settles it.', ask: 'vat' });
    if (f.valid) { const d = days(today, f.valid); if (d < 21) out.push({ type: 'expiry', firm: id, worth: 0, title: d < 0 ? `${f.name}: the offer ran out ${-d} days ago` : `${f.name}: the offer runs out in ${d} days`, what: `Valid until ${f.valid}.`, do: 'Ask for a written extension now. It is free.', ask: 'extend', data: { date: f.valid } }); }
  }
  return out.sort((a, b) => b.worth - a.worth);
}

/** Which single answer could move the most money. */
export function bestQuestion(house) {
  const all = [];
  for (const t of house.trades) { const r = rank(t); for (const x of r.contenders) for (const part of x.way.parts) if (part.kind === 'silent') all.push({ trade: t, way: x.way, firm: x.way.firm, what: part.what, worth: part.net[1], could: r.best.total[0] - x.total[0] }); }
  const per = Map.groupBy(all, (a) => a.way.id);
  return [...per.values()].map((g) => ({ ...g[0], items: g.map((x) => x.what), worth: g.reduce((s, x) => s + x.worth, 0) })).sort((a, b) => b.worth - a.worth);
}
