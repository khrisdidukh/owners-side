// Letters are drafts. They name no budget, no other firm and no other price, and nothing here can send them.
const T = {
  de: {
    hi: 'Sehr geehrte Damen und Herren,', bye: 'Bitte antworten Sie schriftlich per E-Mail.\n\nMit freundlichen Grüßen',
    intro: 'vielen Dank für Ihr Angebot. Bevor ich mich entscheide, bitte ich um eine kurze Bestätigung:',
    option: () => 'Die optionale Ausführung mit sichtbarer Holzuntersicht ist günstiger als die Standardausführung. Bitte bestätigen Sie, dass der Preis stimmt und die gesamte Dachfläche umfasst.',
    helpers: () => 'Ich möchte ein bis zwei Helfer beistellen. Bitte nennen Sie mir den Gesamtpreis ohne die Positionen „Bauhelfer“ und was die Helfer können und mitbringen müssen.',
    separable: () => 'Sie haben bestätigt, dass die Gruppen einzeln zu gleichen Preisen beauftragt werden können. Bitte nehmen Sie diesen Satz in den Vertrag auf.',
    quantity: (d) => `Bei den Regensinkkästen sind ${d.hi} Stück angesetzt. Bitte prüfen Sie die Menge anhand des Plans und nennen Sie mir die korrigierte Summe.`,
    ceiling: () => 'Die Abrechnung erfolgt nach Aufwand. Bitte vereinbaren wir eine Obergrenze: höchstens 10 % über dem Angebot, mehr nur nach meiner schriftlichen Zustimmung.',
    prepay: (d) => `Die Anzahlung von ${d.percent} % ist für mich zu hoch. Ist eine Zahlung nach Baufortschritt oder eine Bankgarantie über die Anzahlung möglich?`,
    extend: (d) => `Ihr Angebot gilt bis ${d.date}. Bitte bestätigen Sie mir die Preise schriftlich für weitere acht Wochen.`,
    vat: () => 'Verstehen sich Ihre Preise netto oder inklusive Umsatzsteuer?', missing: (w) => `Ist Folgendes in Ihrem Preis enthalten? Wenn nicht, was kostet es netto: ${w}?`, proof: () => 'Bitte senden Sie mir die Leistungserklärung und den Prüfbericht für das tragende Element.', penalty: () => 'Bitte streichen Sie die Klausel, nach der Änderungen dreifach verrechnet werden.',
  },
  uk: {
    hi: 'Добрий день!', bye: 'Прошу відповісти письмово, на цю адресу.\n\nЗ повагою', intro: 'Дякую за пропозицію. Перш ніж вирішити, прошу коротко підтвердити:',
    prepay: (d) => `Передоплата ${d.percent} % для мене зависока. Чи можлива оплата частинами за виконане або банківська гарантія на суму авансу?`, extend: (d) => `Ваша пропозиція діє до ${d.date}. Прошу письмово підтвердити ціни ще на вісім тижнів.`,
    vat: () => 'Ціни вказані з ПДВ чи без?', missing: (w) => `Чи входить це у вашу ціну? Якщо ні, скільки коштує без ПДВ: ${w}?`, proof: () => 'Прошу надіслати декларацію характеристик і протокол випробувань саме на несучий елемент.', penalty: () => 'Прошу прибрати умову, за якою зміни оплачуються в трикратному розмірі.', ceiling: () => 'Прошу погодити верхню межу вартості.',
  },
  en: {
    hi: 'Dear Sir or Madam,', bye: 'Please reply in writing, by email.\n\nKind regards', intro: 'Thank you for your offer. Before I decide, please confirm briefly:',
    prepay: (d) => `An advance of ${d.percent}% is too high for me. Can we agree on payment by progress, or a bank guarantee over the advance?`, extend: (d) => `Your offer is valid until ${d.date}. Please confirm the prices in writing for another eight weeks.`,
    vat: () => 'Are your prices net or with tax?', missing: (w) => `Is this in your price? If not, what does it cost, net: ${w}?`, penalty: () => 'Please remove the clause that charges changes at three times their value.', proof: () => 'Please send the declaration of performance and the test report for the load-bearing element.', ceiling: () => 'Please agree a ceiling.',
  },
};
const WORDS = {
  uk: { Crane: 'кран', Scaffold: 'риштування', Stair: 'сходи', 'Assembly crew': 'монтаж бригадою', 'Fitting the metal': 'монтаж фальцю', Delivery: 'доставка до ділянки', 'Steel frame around the glass gable': 'сталева рама скляного фронтону', 'Separating layer behind the facade': 'розділовий шар під фасадом' },
  de: { Crane: 'Kran', Scaffold: 'Gerüst', Stair: 'Treppe', Delivery: 'Lieferung', 'Assembly crew': 'Montage', 'Steel frame around the glass gable': 'Stahlrahmen der Giebelverglasung', 'Separating layer behind the facade': 'Trennlage hinter der Fassade', 'Fitting the metal': 'Montage der Blechdeckung' },
};
export function letter(house, firmId, catches, questions) {
  const f = house.firms[firmId], t = T[f.lang] ?? T.en, points = [];
  const q = questions.find((x) => x.firm === firmId);
  if (q) points.push(t.missing(q.items.map((i) => WORDS[f.lang]?.[i] ?? i.toLowerCase()).join(', ')));
  for (const c of catches) if (c.firm === firmId && c.ask && t[c.ask]) points.push(t[c.ask](c.data ?? {}));
  return points.length ? { firm: firmId, lang: f.lang, text: `${t.hi}\n\n${t.intro}\n\n${points.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n${t.bye}` } : undefined;
}
export const letters = (house, c, q) => Object.keys(house.firms).map((id) => letter(house, id, c, q)).filter(Boolean);
