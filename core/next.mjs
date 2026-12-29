// The part that does not stop. Being cheaper than one firm is not the goal: the owner's own figure is, and only
// the owner can say it is enough. If the figure cannot be reached, say so and show the lowest price that was found.
import { bestChoice, cost, planTotal, rank, scoped, usable } from './plan.mjs';

const minus = (a, b) => [a[0] - b[1], a[1] - b[0]], sum = (a, b) => [a[0] + b[0], a[1] + b[1]];

/** Is this way or move still open under the owner's conditions? keep = what must not be given up. */
export const allowed = (house, x, { keep = [], advance = 100, no = [] } = {}) =>
  !no.includes(x.id) && !(x.gives ?? []).some((g) => keep.includes(g)) && !((house.firms[x.firm]?.prepay ?? 0) > advance && x.parts);
const fits = (m, ids) => (!m.needs || m.needs.some((n) => ids.includes(n))) && !(m.not ?? []).some((n) => ids.includes(n));
/** Closing the gable saves the steel frame only where the frame is a price in the offer, not where it is an open question. */
const worth = (m, ids) => (m.frame && !ids.some((i) => ['s-carp', 's-carpw', 's-coop'].includes(i)) ? [m.save[0], m.save[0]] : m.save);

/** Everything still to try from where the plan stands: another way to buy, a question, a change of the house. */
export function moves(house, choice = bestChoice(house), rules = {}) {
  const out = [], ids = Object.values(choice);
  for (const t of house.trades) for (const w of t.ways) {
    if (!w.needsYes || w.blocked || w.id === choice[t.id] || !allowed(house, w, rules)) continue;
    const mine = cost(t.ways.find((x) => x.id === choice[t.id])).total;
    const gone = (w.replaces ?? []).reduce((s, id) => { const r = house.trades.find((x) => x.id === id); return r ? sum(s, cost(r.ways.find((x) => x.id === choice[id])).total) : s; }, [0, 0]);
    const real = minus(sum(mine, gone), cost(w).total);
    if (real[1] > 0) out.push({ id: w.id, group: 'buy', trade: t.id, title: w.title, save: real, why: w.idea, warn: w.offSpec, do: w.you, gives: w.gives, from: 'both offers' });
  }
  out.push(...(house.moves ?? []).filter((m) => allowed(house, m, rules) && fits(m, ids)));
  return out.sort((a, b) => (b.save?.[0] ?? -1) - (a.save?.[0] ?? -1) || (b.save?.[1] ?? 0) - (a.save?.[1] ?? 0));
}

/** The lowest price in everything we have: every way with every move, under the owner's conditions.
 *  `sure` has the lowest worst case. `hope` could go lower still, if its open questions are answered well. */
export function floor(house, rules = {}) {
  const k = 1 + house.vat / 100; let plans = [{ choice: {}, brings: [] }];
  for (const t of house.trades) {
    let ways = t.ways.filter((w) => usable(w) && allowed(house, w, rules));
    if (!ways.length) ways = [t.ways.find((w) => w.id === house.oneFirm.ways[t.id])]; // somebody has to do it
    plans = plans.flatMap((p) => ways.map((w) => ({ choice: { ...p.choice, [t.id]: w.id }, brings: [...p.brings, ...(w.replaces ?? [])] })));
  }
  for (const p of plans) {
    const ids = Object.entries(p.choice).filter(([t]) => !p.brings.includes(t)).map(([, w]) => w);
    p.plan = planTotal(house, p.choice); p.moves = (house.moves ?? []).filter((m) => m.save && allowed(house, m, rules) && fits(m, ids)).map((m) => ({ ...m, save: worth(m, ids) }));
    const net = p.moves.reduce((s, m) => minus(s, m.save), p.plan.net); p.gross = net.map((n) => n * k);
  }
  const by = (f) => plans.reduce((a, b) => (f(b) < f(a) ? b : a));
  const sure = by((p) => p.gross[1] + p.gross[0] / 1e6), hope = by((p) => p.gross[0] + p.gross[1] / 1e6);
  for (const p of [sure, hope]) p.gives = [...new Set([...house.trades.flatMap((t) => t.ways.find((w) => w.id === p.choice[t.id])?.gives ?? []), ...p.moves.flatMap((m) => m.gives ?? [])])];
  return { sure, hope };
}

/** How many firms really competed for each trade. One bid is not a price, it is a wish. */
export function bids(house) {
  return house.trades.map((t) => ({ trade: t, firms: new Set(t.ways.filter((w) => !w.blocked).map((w) => w.firm)).size, spend: rank(t).best.total })).filter((b) => b.firms < 3).sort((a, b) => a.firms - b.firms || b.spend[1] - a.spend[1]);
}

/** goal = { target (with tax), yes, no: [ids], keep: [conditions], advance: % , off: [trades], satisfied }. */
export function search(full, goal = {}, from) {
  const house = scoped(full, goal.off), choice = from ?? bestChoice(house), k = 1 + house.vat / 100, target = goal.target ?? full.target, yes = goal.yes ?? [], no = goal.no ?? [];
  const rules = { keep: goal.keep ?? [], advance: goal.advance ?? 100, no };
  const taken = [], swaps = moves(house, choice, rules).filter((m) => m.group === 'buy' && yes.includes(m.id)); let at = choice;
  for (const m of swaps) { taken.push(m); at = { ...at, [m.trade]: m.id }; }
  const start = planTotal(house, choice).gross, rest = moves(house, at, rules);
  taken.push(...rest.filter((m) => m.group !== 'buy' && yes.includes(m.id)));
  const now = taken.filter((m) => m.group !== 'buy' && m.save).reduce((s, m) => minus(s, m.save.map((n) => n * k)), planTotal(house, at).gross);
  const left = rest.filter((m) => !yes.includes(m.id)), low = floor(house, rules), thin = bids(house);
  // reached: even the worst case is under the target. possible: only if open questions go well. Otherwise it is out of reach.
  const verdict = now[1] <= target ? 'reached' : low.sure.gross[1] <= target ? 'sure' : low.hope.gross[0] <= target ? 'possible' : 'out';
  return { target, start, now, low, verdict, reached: verdict === 'reached', gap: Math.max(0, now[1] - target), short: Math.max(0, low.hope.gross[0] - target), taken, left, next: left[0], thin, waiting: full.waiting ?? [], keepGoing: !goal.satisfied, choice: at };
}
