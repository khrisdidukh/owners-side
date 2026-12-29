// Reads a new offer without any model: which part of the house it is for, what it costs in the firm's own words,
// what it does not say, and whether it beats the best price so far. Every figure stands next to its quote.
import { cost, rank } from './plan.mjs';
import { numbersIn } from './read-offer.mjs';
const squash = (s) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const OUT = /nicht enthalten|nicht inbegriffen|nicht im preis|bauseits|bauseitig|\bohne\b|exklusive|\bexkl|не входить|не включ|без монтажу|окремо|not included|excluded|by others|\bwithout\b/i;

// Words that give a trade away, in the three languages offers for this house came in.
const WORDS = {
  ground: [/bodenplatte|fundament/i, /aushub|erdarbeit|erdbau/i, /estrich|screed/i, /drainage|sickerschacht|kanal/i, /frostsch|rollierung|schotter/i, /beton|concrete|бетон/i, /bewehrung|baustahl/i, /slab|foundation|фундамент/i, /xps/i],
  shell: [/riegelwand|holzriegel|holzbau|zimmer/i, /dachstuhl|sparren|pfette|rafter/i, /osb/i, /bsh|kvh|glulam|клеєн/i, /dampfbremse|vapou?r|пароізол/i, /stehfalz|blechdach|spengler/i, /каркас|домокомплект|timber frame|house kit|frame house|panel/i, /mineralwolle|zellulose|insulation|утеплен/i, /стін|wall|wand/i],
  glass: [/fenster|window|вікн/i, /schiebet|hebeschiebe|sliding|розсув/i, /pfosten.?riegel|curtain wall/i, /verglasung|glazing|склопакет/i, /\buw\b|u-wert|\bug\b/i, /haust[üu]r|front door|двер/i, /rahmen|profil/i, /beschlag|hardware|фурнітур/i],
  services: [/w[äa]rmepumpe|heat pump|тепловий насос/i, /fu[ßs]+bodenheizung|underfloor|тепла підлога/i, /sanit[äa]r|plumb|сантех/i, /l[üu]ftung|ventilation|вентиляц/i, /warmwasser|boiler|бойлер/i, /heizkreis|verteiler/i, /abfluss|k[üu]hl/i],
  electric: [/elektro|electric|електр/i, /steckdose|socket|розетк/i, /schalter|switch|вимикач/i, /z[äa]hlerkasten|verteilerkasten|meter board/i, /leitung nym|nym-|yml|cable|кабел/i, /erdung|earthing|заземл/i],
  solar: [/photovoltaik|\bpv\b|solar|сонячн/i, /wechselrichter|inverter|інвертор/i, /kwp/i, /pv-?modul|solar panel/i, /speicher|battery|акумулятор/i],
};
// What an owner forgets to ask. Silence in an offer is the most expensive line in it.
const ASKS = {
  glass: [['Fitting', /montage|einbau|versetzen|fitting|install|монтаж/i], ['Delivery', /liefer|zustell|transport|deliver|доставк/i], ['The sealed joint to the wall', /anschlussfuge|abdicht|dichtband|\bral\b|sealing tape|joint|герметиз/i], ['The heat value of the whole window (Uw)', /\buw\b|u-wert/i]],
  shell: [['Timber walls and roof', /riegelwand|holzbau|außenwand|каркас|стін|frame|kit\b|wall/i], ['Metal roof and façade', /stehfalz|blechdach|spengler|metalldach|standing seam|фальц/i], ['Assembly', /montage|aufstell|assembl|erect|монтаж|збірк/i], ['Delivery', /liefer|transport|deliver|доставк/i], ['Crane', /\bkran|autokran|crane|кран/i], ['Scaffold', /ger[üu]st|scaffold|риштуван/i], ['Statics', /statik|structural|static|розрахунок констр/i], ['Stair', /treppe|stiege|stair|сход/i]],
  ground: [['Digging and carting away', /aushub|abtransport|deponie|excavat/i], ['Insulation under the slab', /xps|d[äa]mmung|insulation/i], ['Sealing the plinth', /abdichtung|bitumen|sockel|sealing/i], ['Polishing the screed', /schleifen|versiegel|poliert|polish/i]],
  services: [['Heat pump', /w[äa]rmepumpe|heat pump/i], ['Ventilation', /l[üu]ftung|ventilation/i], ['Start-up and test', /inbetriebnahme|druckprob|commission/i]],
  electric: [['Meter board', /z[äa]hler|verteiler|meter board/i], ['Test report', /pr[üu]fprotokoll|befund|attest|test report/i], ['Earthing', /erdung|earthing/i]],
  solar: [['Inverter', /wechselrichter|inverter/i], ['Fitting', /montage|install/i], ['Grid registration', /netz(anmeldung|zugang|betreiber)|grid/i]],
};

export function tradeOf(text) {
  const s = Object.entries(WORDS).map(([id, ws]) => {
    const hits = ws.map((w) => (text.match(new RegExp(w.source, 'gi')) ?? []).length).filter(Boolean);
    return { id, score: hits.length + hits.reduce((a, n) => a + Math.log2(n + 1), 0) / 2, words: hits.length };
  }).sort((a, b) => b.score - a.score);
  // Two trades that score alike mean the offer covers both, or is not clear. Say so instead of choosing.
  return s[0].words >= 2 ? { id: s[0].id, sure: s[0].score >= s[1].score * 1.25, also: s[1].score * 1.25 > s[0].score ? s[1].id : undefined } : undefined;
}

const NET = /netto|\bex\.? ?vat|exkl\.? ?(ust|mwst)|ohne (ust|mwst)|\bnet\b|excl\.? ?vat|без пдв/i, GROSS = /brutto|zivilrechtlich|inkl\.? ?\d* ?%? ?(ust|mwst)|incl\.? ?vat|з пдв|gross/i;
const TOTAL = /gesamt|summe|endbetrag|angebotspreis|nettobetrag|nettowert|total|всього|разом|загальна (вартість|сума)|вартість замовлення|до сплати/i;
/** One line for the owner. */
export function sayPlace(p, eur, range, vat = 20) {
  if (!p.trade) return p.say;
  if (!p.price) return `It is for ${p.name.toLowerCase()}, but I find no total in it. Ask for one.`;
  if (p.price.foreign) return `It is for ${p.name.toLowerCase()} and not in euro: “${p.price.quote}”.`;
  if (p.odd) return `It is for ${p.name.toLowerCase()}. I read a total of ${eur(p.price.net)}, and that cannot be right. Please look yourself: “${p.price.quote.slice(0, 120)}”.`;
  if (!p.save) return `It covers more than one part (${p.name.toLowerCase()}${p.also ? `, ${p.also.toLowerCase()}` : ''}), so I do not compare its total. Ask for a total per part.`;
  const [lo, hi] = p.save, w = (a) => range(a.map((n) => Math.abs(n)));
  const versus = lo > 0 ? `${w([lo, hi])} below the best I have` : hi < 0 ? `${w([hi, lo])} above the best I have` : 'about the same as the best I have';
  const open = p.gaps.map((g) => `${g.what[0].toLowerCase()}${g.what.slice(1)}${g.state === 'excluded' ? ' (left out)' : ''}`);
  return `${p.name}, ${eur(p.price.net)} net: ${versus}, on paper. ${open.length ? `It says nothing about, or leaves out: ${open.join('; ')}. Ask before you compare.` : 'It answers everything I ask of this part.'}${p.price.basis === 'unknown' ? ' It does not say whether tax is in it.' : ''}`;
}

/** The grand total, as the firm words it. The largest net total wins; a gross one is only used when there is no net one. */
export function priceOf(text, vat = 20) {
  const x = total(text, vat); if (x && !/€|\beur\b|euro/i.test(x.quote) && /грн|\buah\b|\bpln\b|\bczk\b|\bhuf\b|\bchf\b|zł/i.test(text) && !/€|\beur\b|euro/i.test(text)) x.foreign = true;
  return x;
}
function total(text, vat) {
  const lines = String(text).split('\n').map(squash).filter((l) => l && l.length < 220 && TOTAL.test(l) && !/zwischensumme|übertrag|subtotal|carried/i.test(l));
  const of = (test) => lines.filter(test).map((quote) => ({ quote, n: Math.max(-1, ...numbersIn(quote.replace(/\d{1,2}[.,]?\d*\s*%/g, '')).filter((n) => n >= 100)) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0];
  const net = of((l) => NET.test(l) && !GROSS.test(l)); if (net) return { net: net.n, basis: 'net', quote: net.quote };
  const gross = of((l) => GROSS.test(l)); if (gross) return { net: gross.n / (1 + vat / 100), gross: gross.n, basis: 'gross', quote: gross.quote };
  const any = of(() => true); return any && { net: any.n, basis: 'unknown', quote: any.quote };
}

export function place(house, text) {
  const t = tradeOf(text), trade = t && house.trades.find((x) => x.id === t.id), price = priceOf(text, house.vat);
  if (!trade) return { price, say: 'I cannot tell which part of the house this is for.' };
  const lines = text.split('\n').map(squash);
  const gaps = (ASKS[trade.id] ?? []).flatMap(([what, re]) => {
    const hit = lines.filter((l) => re.test(l)); if (!hit.length) return [{ what, state: 'silent' }];
    // Excluded only if no line offers it.
    return hit.every((l) => OUT.test(l)) ? [{ what, state: 'excluded', quote: hit[0].slice(0, 160) }] : [];
  });
  const best = rank(trade).best, now = cost(best.way).total, out = { trade: trade.id, name: trade.name, sure: t.sure, price, gaps, best: { title: best.way.title, net: now } };
  // A total far below everything known is a misread table, not a bargain.
  if (price && price.net < now[0] * 0.08) out.odd = true;
  // Compared only when the offer is clearly for this one part and clearly in this currency.
  if (price && t.sure && !price.foreign && !out.odd) out.save = [now[0] - price.net, now[1] - price.net];
  if (!t.sure) out.also = house.trades.find((x) => x.id === t.also)?.name;
  return out;
}
