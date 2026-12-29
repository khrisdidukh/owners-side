// The part that does not stop. Being cheaper than one firm is not the goal: the owner's own figure is, and only
// the owner can say it is enough. Every move carries what it is worth if it goes badly and if it goes well.
import { bestChoice, cost, planTotal, rank } from './plan.mjs';

const minus = (a, b) => [a[0] - b[1], a[1] - b[0]];

/** Everything still to try: another way to buy, a question, a change of the house, a trade with too few bids. */
export function moves(house, choice = bestChoice(house)) {
  const out = [];
  for (const t of house.trades) {
    const now = cost(t.ways.find((w) => w.id === choice[t.id])).total;
    for (const w of t.ways) {
      if (!w.needsYes || w.blocked || w.id === choice[t.id]) continue;
      const save = minus(now, cost(w).total);
      if (save[1] > 0) out.push({ id: w.id, group: 'buy', trade: t.id, title: w.title, save, why: w.idea, warn: w.offSpec, do: w.you, from: 'both offers' });
    }
  }
  out.push(...(house.moves ?? []));
  return out.sort((a, b) => (b.save?.[0] ?? -1) - (a.save?.[0] ?? -1) || (b.save?.[1] ?? 0) - (a.save?.[1] ?? 0));
}

/** How many firms really competed for each trade. One bid is not a price, it is a wish. */
export function bids(house) {
  return house.trades.map((t) => ({ trade: t, firms: new Set(t.ways.filter((w) => !w.blocked).map((w) => w.firm)).size, spend: rank(t).best.total })).filter((b) => b.firms < 3).sort((a, b) => a.firms - b.firms || b.spend[1] - a.spend[1]);
}

/** goal = { target (with tax), yes: [ids], no: [ids], satisfied }. */
export function search(house, goal = {}, choice = bestChoice(house)) {
  const k = 1 + house.vat / 100, target = goal.target ?? house.target, yes = new Set(goal.yes ?? []), no = new Set(goal.no ?? []);
  const all = moves(house, choice), taken = all.filter((m) => yes.has(m.id)), left = all.filter((m) => !yes.has(m.id) && !no.has(m.id));
  const start = planTotal(house, choice).gross;
  const less = (from, ms) => ms.reduce(([a, b], m) => (m.save ? [a - m.save[1] * k, b - m.save[0] * k] : [a, b]), from);
  const now = less(start, taken), possible = less(now, left), thin = bids(house);
  // The target counts as reached only when the worst case is under it. And even then the owner decides.
  const reached = now[1] <= target, gap = Math.max(0, now[1] - target);
  return { target, start, now, possible, reached, gap, taken, left, next: left[0], thin, waiting: house.waiting ?? [], keepGoing: !goal.satisfied };
}
