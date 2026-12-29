// Puts one trade out to competition. Every firm prices the same list, nobody sees another firm's price, and there is
// one last round. The text carries no name, no address, no budget. The owner posts it; nothing here can.
export function tender(house, id, { region = 'Niederösterreich', until = '…', start = 'Juni 2027' } = {}) {
  const t = house.tenders[id]; if (!t) throw new Error(`No list for ${id}`);
  const rows = t.items.map(([what, qty, unit], i) => `${i + 1}. ${what}: ${qty} ${unit} | Einheitspreis netto: ______ | Summe netto: ______`);
  return `Ausschreibung: ${t.de}\nNeubau Einfamilienhaus in Holzriegelbau, ${region}\nAusführung: ab ${start}. Angebote bis: ${until}\n\n${rows.join('\n')}\n\nGesamtsumme netto: ______   USt: ______\n\nBitte beachten:\n- Alle Firmen erhalten dieselbe Liste. Bitte jede Position einzeln anbieten. Was nicht enthalten ist, bitte ausdrücklich nennen.\n- Alternativen, die günstiger und gleichwertig sind, bitte als eigene Zeile.\n- Bitte angeben: Fixpreis oder Abrechnung nach Aufwand, Gültigkeit, Zahlungsplan, Lieferzeit, Gewährleistung.\n- Nach der Frist gibt es eine letzte Runde für die besten Angebote. Preise anderer Firmen werden nicht weitergegeben.\n- Pläne sende ich auf Anfrage. Bitte nur schriftlich.`;
}
/** Only true when at least two firms priced the same list; otherwise it would be a bluff. */
export function lastRound(n, until = '…') {
  if (n < 2) return undefined;
  return `Sehr geehrte Damen und Herren,\n\nvielen Dank für Ihr Angebot. Es liegen ${n} Angebote für dieselbe Liste vor, Ihres ist in der letzten Runde. Bitte senden Sie mir bis ${until} Ihren endgültigen Preis und sagen Sie mir, bei welchen Positionen Sie durch eine andere Ausführung oder einen anderen Termin sparen können.\n\nPreise anderer Firmen gebe ich nicht weiter.\n\nMit freundlichen Grüßen`;
}
