// Runs once a day on the Sprite. Reads new offers, recomputes everything, checks the firms, writes one short note
// and prepares letters. It cannot send, sign or pay: there is no code here that could.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { bestChoice, bestQuestion, catches, compareToOneFirm, eur, range } from '../core/plan.mjs';
import { search } from '../core/next.mjs';
import { letters } from '../core/letters.mjs';
import { parse, PROMPT, totals, verify } from '../core/read-offer.mjs';
import { ask, cabinet, connectors } from './connectors.mjs';
import { place, sayPlace } from '../core/place.mjs';
import { checkFirm } from './watch.mjs';

const PLAIN = 'plain reading, totals only';
const root = new URL('..', import.meta.url), state = new URL('state/', root);
const json = async (u, d) => { try { return JSON.parse(await readFile(u, 'utf8')); } catch { return d; } };

export async function loadHouse(which = process.env.HOUSE ?? 'demo') {
  if (!/^[a-z0-9-]+$/.test(which)) throw new Error('Bad project name');
  return (await import(new URL(`data/${which}/house.mjs`, root))).house;
}

export async function morning({ today = new Date().toISOString().slice(0, 10), online = true } = {}) {
  await mkdir(new URL('inbox/', state), { recursive: true });
  const house = await loadHouse(), before = await json(new URL('last.json', state), {}), read = await json(new URL('read.json', state), {}), goal = await json(new URL('goal.json', state), {}), sent = await json(new URL('filed.json', state), {});
  const local = await Promise.all((await readdir(new URL('inbox/', state))).filter((n) => /\.(txt|md|eml)$/i.test(n)).map(async (n) => ({ id: `file-${n}`, name: n, text: await readFile(new URL(`inbox/${encodeURIComponent(n)}`, state), 'utf8') })));
  const links = online ? await connectors() : [], trouble = [];
  const box = links.length ? await cabinet(links).catch((e) => void trouble.push(`Box: ${e.message}`)) : undefined;
  // What was only read plainly is tried again: a model may be there by now.
  const known = Object.fromEntries(Object.entries(read).filter(([, x]) => x.by !== PLAIN));
  const found = [...local, ...(box ? await box.offers(known).catch((e) => (trouble.push(`Box: ${e.message}`), [])) : [])].filter((o) => !known[o.id]), waiting = [];
  for (const o of found) {
    if (!o.text.trim()) { waiting.push(o.name); continue; }
    let answer, by;
    { try { answer = parse(await ask(PROMPT, o.text.slice(0, 60_000), links)); by = 'Claude'; } catch (e) { trouble.push(`Claude: ${e.message}`); } }
    // No model, or a broken answer: still say what the offer itself calls a total.
    const lines = answer?.lines ?? totals(o.text);
    read[o.id] = { name: o.name, on: today, by: answer ? by : PLAIN, ...verify(o.text, lines), basis: answer?.basis ?? 'unknown', at: place(house, o.text) };
  }

  const choice = bestChoice(house), r = compareToOneFirm(house, choice), seen = catches(house, today), questions = bestQuestion(house);
  const firms = {};
  for (const id of r.mix.contracts) firms[id] = online ? await checkFirm(house.firms[id]) : [];
  const alarms = Object.entries(firms).flatMap(([id, cs]) => cs.filter((c) => c.state === 'warn').map((c) => `${house.firms[id].name}: ${c.say}`));
  const old = new Set(before.titles ?? []), fresh = seen.filter((c) => !old.has(c.title));

  const note = [];
  if (alarms.length) note.push({ kind: 'stop', text: alarms.join(' ') });
  const hunt = search(house, goal, choice);
  if (goal.satisfied) note.push({ kind: 'money', text: `You said ${range(hunt.now)} is enough. I stopped looking for a lower price and only watch the firms and the dates.` });
  else {
    note.push({ kind: 'money', text: `The plan stands at ${range(hunt.now)} with tax. Your target is ${eur(hunt.target)}. ${{ reached: 'It is reached even in the worst case. I keep looking until you say it is enough.', sure: 'It can be done.', possible: 'It is possible, not certain.', out: 'It cannot be done with the offers we have.' }[hunt.verdict]}` });
    if (hunt.verdict !== 'reached') note.push({ kind: 'floor', text: `The lowest price I can find in everything we have is ${range(hunt.low.sure.gross)}.` });
    if (hunt.next) note.push({ kind: 'next', text: `Next: ${hunt.next.title[0].toLowerCase()}${hunt.next.title.slice(1)}. ${hunt.next.save ? `Worth ${range(hunt.next.save.map((n) => n * (1 + house.vat / 100)))} with tax.` : 'Nobody has put a figure on it yet.'}` });
    if (hunt.thin[0]) note.push({ kind: 'tender', text: `${hunt.thin[0].trade.name}: only ${hunt.thin[0].firms === 1 ? 'one firm has' : `${hunt.thin[0].firms} firms have`} bid. The list for a tender is ready to post.` });
  }
  const soon = seen.filter((c) => c.type === 'expiry' && r.mix.contracts.includes(c.firm)).sort((a, b) => a.data.date.localeCompare(b.data.date))[0];
  if (soon) note.push({ kind: 'date', text: `${soon.title}. ${soon.do}` });
  if (questions[0]) note.push({ kind: 'ask', text: `The letter worth most today goes to ${house.firms[questions[0].firm].name}: ${questions[0].items.length} open points, up to ${eur(questions[0].worth)} between a good and a bad answer.` });
  // What came in during the last ten days stands first: that is the news.
  const lately = new Date(Date.parse(today) - 10 * 864e5).toISOString().slice(0, 10);
  note.splice(alarms.length ? 1 : 0, 0, ...Object.values(read).filter((x) => x.on > lately && x.at).sort((a, b) => b.on.localeCompare(a.on)).map((x) => ({ kind: 'offer', name: x.name, text: `New offer “${x.name}”. ${sayPlace(x.at, eur, range)}${x.dropped.length ? ` ${x.dropped.length} figures were thrown out because they are not in the text.` : ''}` })));
  if (waiting.length) note.push({ kind: 'offer', text: `No text could be found in ${waiting.join(', ')}. It may be a scan.` });

  for (const t of new Set(trouble)) note.push({ kind: 'trouble', text: `Did not work today: ${t}.` });

  const drafts = letters(house, seen, questions), text = note.map((n) => `- ${n.text}`).join('\n');
  let filed = 0;
  if (box) {
    try {
      // A letter is filed again only when it says something new.
      for (const l of drafts) if (sent[l.firm] !== l.text && (await box.file('letters', `${house.firms[l.firm].name}, ${today}.txt`, l.text))) { sent[l.firm] = l.text; filed++; }
// The day's note once; if something came in later that day, one more with the hour.
      const body = `${text}\n\nNothing was sent, signed or paid.\n`;
      if (sent.note !== body && ((await box.file('notes', `${today}.txt`, body)) || (await box.file('notes', `${today}, ${new Date().toISOString().slice(11, 16).replace(':', '.')} UTC.txt`, body)))) { sent.note = body; filed++; }
    } catch (e) { note.push({ kind: 'trouble', text: `Could not file in Box: ${e.message}.` }); }
  }
  const result = { today, note, filed, goal: { target: hunt.target, now: hunt.now, gap: hunt.gap, verdict: hunt.verdict, lowest: hunt.low.sure.gross, left: hunt.left.length }, fresh: fresh.map((c) => c.title), firms, connectors: links.map((c) => c.provider), letters: drafts, offers: Object.values(read) };
  await writeFile(new URL('filed.json', state), JSON.stringify(sent, null, 1));
  await writeFile(new URL('read.json', state), JSON.stringify(read, null, 1));
  await writeFile(new URL('last.json', state), JSON.stringify({ ...result, titles: seen.map((c) => c.title) }, null, 1));
  return result;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const r = await morning({ online: !process.argv.includes('--offline') }); console.log(r.note.map((n) => `• ${n.text}`).join('\n')); }
