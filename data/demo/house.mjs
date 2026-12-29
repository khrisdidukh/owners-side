// A real house in Lower Austria, priced by real firms in December 2026. Firm names, contacts, the plot and
// the owner are removed. Every figure is net, in euro, and carries the words of the offer it comes from.
// kind of a part: 'offer' = the firm's own price. 'gap' = the offer says it is missing. 'silent' = the offer
// does not mention it. Gaps are priced only from other offers for the same house: `from` names them.
const p = (what, net, quote, more = {}) => ({ what, net: Array.isArray(net) ? net : [net, net], kind: 'offer', quote, ...more });
const gap = (what, net, from, quote) => ({ what, net, kind: 'gap', from, quote });
const silent = (what, high, from) => ({ what, net: [0, high], kind: 'silent', from });

const CRANE = 5906.25, SCAFFOLD = [2852.72, 4990], STEEL = 6790.90, STAIR = [3240, 4910.11], LAYER = 4580.40;
const ASSEMBLY = 35150, FITTING = [13865.13, 34175.62];
export const house = {
  id: 'demo', title: 'Timber house with garage, 8 × 19 m, Lower Austria', country: 'AT', vat: 20, today: '2026-12-29',
  spec: { uw: 0.70, floor: 'polished screed', start: '2027-06' },
  firms: {
    coop: { name: 'Cooperative', country: 'AT', lang: 'de', valid: '2027-01-12', prepay: 33.3, fixed: false },
    builder1: { name: 'Builder 1', country: 'AT', lang: 'de', fixed: false },
    builder2: { name: 'Builder 2', country: 'AT', lang: 'de', fixed: false },
    carpenter: { name: 'Carpenter', country: 'AT', lang: 'de', valid: '2027-01-23', fixed: true },
    roofer: { name: 'Roofer', country: 'AT', lang: 'de', valid: '2027-01-25', fixed: false },
    kit1: { name: 'Kit maker 1', country: 'UA', lang: 'uk', vatUnknown: true },
    kit2: { name: 'Kit maker 2', country: 'UA', lang: 'uk', valid: '2027-01-03', prepay: 50 },
    kit3: { name: 'Kit maker 3', country: 'UA', lang: 'en', prepay: 60 },
    kit4: { name: 'Kit maker 4', country: 'UA', lang: 'uk', vatUnknown: true, valid: '2026-12-24' },
    straw: { name: 'Straw panel maker', country: 'UA', lang: 'uk' },
    glazier: { name: 'Glazier', country: 'AT', lang: 'de', valid: '2027-01-20' },
    windowUa: { name: 'Window maker', country: 'UA', lang: 'uk' },
    plumber: { name: 'Plumber', country: 'AT', lang: 'de' },
  },
  trades: [
    {
      id: 'ground', name: 'Ground and slab', scope: 'Earthworks, drains, insulated slab, sealed plinth, pergola footings, polished screed',
      ways: [
        { id: 'g-coop', firm: 'coop', title: 'Cooperative', parts: [
          p('Site set-up', 5980, 'Summe Baustellengemeinkosten 10.970,00', { note: 'Without the €4,990 for permit drawings.' }),
          p('Slab, plinth and sealing', 51540, 'Summe Fundamentplatte 51.540,00'),
          p('Earthworks', 25659.39, 'Summe Erdbauleistungen 25.659,39'),
          p('Drains and soakaway', 27835, 'Regensinkkästen 40,00 Stk 250,00 10.000,00'),
          p('Screed', 9515, 'Summe Fußbodenaufbau 9.515,00'),
          p('Outdoor footings', 1250, 'Summe Außenanlagen 1.250,00'),
          gap('Polishing the screed', [10797.07, 10797.07], 'Builder 2, whose screed is polished', 'keine Kosten für Veredelung enthalten!'),
        ] },
        { id: 'g-b1', firm: 'builder1', title: 'Builder 1', parts: [
          p('Everything listed, after 3% discount', 89558.49, 'Nettobetrag 89.558,49'),
          gap('Polishing the screed', [9213.02, 9213.02], 'Builder 2, whose screed is polished', 'Zementestrich E225 7,0cm inkl. Arbeitszeit'),
        ] },
        { id: 'g-b2', firm: 'builder2', title: 'Builder 2', parts: [
          p('Everything listed, radon barrier and polished screed included', 108212.50, 'Gesamtpreis in EUR 108.212,50'),
        ] },
        { id: 'g-b2h', firm: 'builder2', title: 'Builder 2, with your own helpers', move: 'own-work',
          idea: 'The offer drops the labourer’s line completely if you bring one or two helpers. That is 210 hours.',
          you: '210 hours of labouring, by people who are properly registered and insured. What you pay them is not in this figure.',
          parts: [
            p('Everything listed, radon barrier and polished screed included', 108212.50, 'Gesamtpreis in EUR 108.212,50'),
            p('Labourer’s lines fall away', -14452.20, 'Diese Position entfällt bei der Beistellung von ein bis zwei Helfer durch den Auftraggeber zur Gänze.'),
          ] },
      ],
    },
    {
      id: 'shell', name: 'Timber shell and metal skin', scope: 'Walls, floor and roof with insulation and lining, stair, standing seam aluminium on roof and facade, all fitted',
      ways: [
        { id: 's-coop', firm: 'coop', title: 'Cooperative for both', parts: [
          p('Timber shell, crane and scaffold', 159735.56, 'Summe Holzbau 159.735,56'),
          p('Metal roof and facade', 76037.33, 'Summe Spenglerarbeiten Alu 76.037,33'),
        ] },
        { id: 's-carp', firm: 'carpenter', with: ['roofer'], title: 'Carpenter and roofer, each on their own contract', move: 'split', parts: [
          p('Timber shell and scaffold', 146956.53, 'Nettobetrag € 146.956,53'),
          p('Metal roof and facade', 55726.84, 'Nettosumme € 55 726,84', { firm: 'roofer' }),
          silent('Crane', CRANE, 'the cooperative'), silent('Separating layer behind the facade', LAYER, 'the cooperative'),
        ] },
        { id: 's-carpw', firm: 'carpenter', with: ['roofer'], title: 'Carpenter and roofer, timber ceiling instead of plasterboard', move: 'option',
          idea: 'The carpenter lists a visible timber ceiling as an option. It costs less than the standard one, and it is already finished.',
          you: 'Have the price confirmed in writing: an option that costs less than the standard is sometimes a slip.',
          parts: [
            p('Timber shell and scaffold', 146956.53, 'Nettobetrag € 146.956,53'),
            p('Timber ceiling replaces the plasterboard one', -6068.39, 'OPTIONAL: Steildach für Blecheindeckung (Holzuntersicht) € 45.340,43'),
            p('Metal roof and facade', 55726.84, 'Nettosumme € 55 726,84', { firm: 'roofer' }),
            silent('Crane', CRANE, 'the cooperative'), silent('Separating layer behind the facade', LAYER, 'the cooperative'),
          ] },
        { id: 's-kit1', firm: 'kit1', with: ['roofer'], title: 'Kit maker 1 and a local roofer', move: 'import', parts: [
          p('Kit, design, delivery and assembly', 169292, 'Разом готовий каркас будинку 169 292 €'),
          p('Metal roof and facade', 55726.84, 'Nettosumme € 55 726,84', { firm: 'roofer' }),
          gap('Crane', [CRANE, CRANE], 'the cooperative', 'НЕ ВХОДИТЬ У ВАРТІСТЬ — Кран і будівельні риштування'),
          gap('Scaffold', SCAFFOLD, 'carpenter and cooperative', 'НЕ ВХОДИТЬ У ВАРТІСТЬ — Кран і будівельні риштування'),
          silent('Steel frame around the glass gable', STEEL, 'carpenter'), silent('Stair', STAIR[1], 'carpenter'), silent('Separating layer behind the facade', LAYER, 'the cooperative'),
        ] },
        { id: 's-kit2', firm: 'kit2', title: 'Kit maker 2, metal included, crew hired here', move: 'import', parts: [
          p('Kit, metal, delivery and a supervisor', 169702.70, 'Разом 169 702,70 €'),
          gap('Assembly crew', [ASSEMBLY, ASSEMBLY], 'Kit maker 1, the only offer that prices assembly alone', 'монтажну бригаду наймає замовник'),
          gap('Fitting the metal', FITTING, 'roofer and cooperative, less this maker’s metal', 'Монтаж фальцю виконує покрівельник замовника'),
          gap('Crane', [CRANE, CRANE], 'the cooperative', 'Замовник зобов’язаний забезпечити … крана з вильотом стріли не менше 24 м'),
          gap('Scaffold', SCAFFOLD, 'carpenter and cooperative', 'за власний кошт встановлення необхідного будівельного обладнання'),
          silent('Stair', STAIR[1], 'carpenter'),
        ] },
        { id: 's-kit3', firm: 'kit3', title: 'Kit maker 3, metal included, crew hired here', move: 'import', parts: [
          p('Kit with metal', 101764, 'The price of this house kit is: 101 764 euro'),
          gap('Assembly crew', [ASSEMBLY, ASSEMBLY], 'Kit maker 1', 'The installation of the house is calculated separately.'),
          gap('Delivery', [8957.82, 12000], 'Kit makers 1 and 2', 'Delivery of the house kit from production to your site is calculated separately.'),
          gap('Crane', [CRANE, CRANE], 'the cooperative', 'workers and a construction crane are required (the customer provides them'),
          silent('Fitting the metal', FITTING[1], 'roofer and cooperative'), silent('Scaffold', SCAFFOLD[1], 'cooperative'),
          silent('Steel frame around the glass gable', STEEL, 'carpenter'), silent('Stair', STAIR[1], 'carpenter'),
        ] },
        { id: 's-kit4', firm: 'kit4', title: 'Kit maker 4, thinner timber', move: 'import', offSpec: 'Studs of 195 mm; the drawings say 240 mm. The maker says the insulation value is kept.', parts: [
          p('Kit', 95027, 'Загальна ціна: 95 027 EUR'), p('Metal', 43242, 'Загальна ціна: 43 242 EUR'),
          gap('Crane', [CRANE, CRANE], 'the cooperative', 'Не враховано у вартість: Оренда спецтехніки (автокрана)'),
          gap('Scaffold', SCAFFOLD, 'carpenter and cooperative', 'Оренда та монтаж риштування'),
          gap('Stair', STAIR, 'cooperative and carpenter', 'Міжповерхові сходи'),
          silent('Assembly crew', ASSEMBLY, 'Kit maker 1'), silent('Fitting the metal', FITTING[1], 'roofer and cooperative'),
          silent('Delivery', 12000, 'Kit maker 1'), silent('Steel frame around the glass gable', STEEL, 'carpenter'),
        ] },
        { id: 's-straw', firm: 'straw', with: ['roofer'], title: 'Straw panels and a local roofer', move: 'other-material',
          blocked: 'The maker cannot give a CE mark or a declaration of performance for a load-bearing panel. Until a structural engineer and the building authority accept it in writing, this is not an option.',
          blockedQuote: 'Щодо CE і DoP: наразі не можемо надати ці документи саме на нашу панель як цілий несучий елемент.',
          parts: [
            p('Wall, floor and roof panels', 40140, '142 м² × 85 €/м² · 73 м² × 90 €/м² · 215 м² × 100 €/м²'),
            p('Fitting the panels', 14340, 'Стінові панелі — 25 €/м² … Дахові панелі — 40 €/м²'),
            p('Delivery, two lorries', [8000, 10000], 'Дві фури відповідно 8000-10000€'),
            p('Clay plaster, both sides', [11360, 14200], '40–50 €/м² за одну сторону стіни'),
            p('Metal roof and facade', 55726.84, 'Nettosumme € 55 726,84', { firm: 'roofer' }),
            gap('Inner walls', [16821.98, 16821.98], 'carpenter'), gap('Battens under the metal facade', [6364.17, 7865.44], 'carpenter and cooperative'),
            gap('Steel frame around the glass gable', [4990, STEEL], 'cooperative and carpenter'), gap('Stair', STAIR, 'cooperative and carpenter'),
            gap('Shop drawings and statics', [3580, 3735.68], 'cooperative and carpenter'), gap('Crane', [CRANE, CRANE], 'the cooperative'), gap('Scaffold', SCAFFOLD, 'carpenter and cooperative'),
            silent('Separating layer behind the facade', LAYER, 'the cooperative'),
          ] },
      ],
    },
    {
      id: 'glass', name: 'Windows and glass gable', scope: 'Seven elements in aluminium, fitted. Uw 0.70 specified',
      ways: [
        { id: 'w-at', firm: 'glazier', title: 'Glazier, fitted', offSpec: 'Uw 1.0 to 1.1 offered, 0.70 specified.', parts: [p('All seven elements, fitted', 63348.60, 'Summe netto EUR 63.348,60')] },
        { id: 'w-mix', firm: 'glazier', with: ['windowUa'], title: 'Four small ones from Ukraine, the large ones here', move: 'split', offSpec: 'Uw 1.4 to 1.8 on the four small ones, 0.70 specified. Colder than the local ones.', parts: [
          p('The three large elements, fitted', 51947.90, 'Hebe Schiebe 20.483,70 · Pfosten Riegel 26.034,30 · Rundfenster 5.429,90'),
          p('Four small elements', 4558.92, 'Nettowert 804.21 · 1199.23 · 1070.04 · 1485.44', { firm: 'windowUa' }),
          { what: 'Delivery', net: [0, 2100], kind: 'silent', from: 'the maker’s price for a full lorry' },
        ], open: ['Fitting the four small ones: nobody has priced it'] },
      ],
    },
    {
      id: 'services', name: 'Heating, water, ventilation', scope: 'Heat pump, underfloor heating, first-fix plumbing, ventilation with heat recovery',
      ways: [
        { id: 'h-coop', firm: 'coop', title: 'Cooperative', parts: [p('Heating, plumbing and ventilation', 44140.53, 'Summe Sanitär & Heizungstechnik 44.140,53')] },
        { id: 'h-pl', firm: 'plumber', title: 'Plumber', parts: [p('Heating, plumbing and ventilation', 46957.22, 'Summe Netto € 46.957,22')] },
      ],
    },
    { id: 'electric', name: 'Electrics and solar', scope: 'Installation and 6.4 kWp of solar panels', ways: [
      { id: 'e-coop', firm: 'coop', title: 'Cooperative', parts: [p('Electrics and solar', 38241.29, 'Summe Elektrotechnik 38.241,29')] },
    ] },
  ],
  oneFirm: { firm: 'coop', ways: { ground: 'g-coop', shell: 's-coop', glass: 'w-at', services: 'h-coop', electric: 'e-coop' }, note: 'The cooperative has not priced the windows yet, so the glazier’s price is used in both.' },
  separable: { firm: 'coop', quote: 'Ja kann auch einzeln beauftragt werden. Preise bleiben gleich.' },
  // Things in the small print and in the quantities, found by comparing offers for the same drawings.
  lines: [
    { firm: 'coop', item: 'rain gullies', qty: 40, unit: 'pcs', price: 250, quote: 'Regensinkkästen 40,00 Stk 250,00 10.000,00' },
    { firm: 'builder1', item: 'rain gullies', qty: 2, unit: 'pcs', price: 63.75, quote: '2,00 St. Regensinkkasten HL 600N neu DN 100/125' },
  ],
  terms: [
    { firm: 'kit2', type: 'change-penalty', factor: 3, quote: 'оплату в трикратному розмірі від розрахованої вартості внесених змін' },
    { firm: 'builder1', type: 'all-or-nothing', quote: 'Einheitspreise sind nur bei einer Abnahme der gesamten angebotenen Produkte gültig' },
    { firm: 'builder2', type: 'by-the-hour', quote: 'Die Verrechnung erfolgt nach tatsächlichen Stunden-, Geräte- und Materialeinsätzen.' },
    { firm: 'glazier', type: 'early-payment', percent: 2, days: 14, base: 63348.60, quote: 'Skonto bei Zahlung innerhalb von 14 Tagen (Skonto 2 %' },
    { firm: 'coop', type: 'instalments', quote: '1/3 vor Arbeitsbeginn, 1/3 während Arbeitseinsatz und Restzahlung nach Fertigstellung' },
  ],
};
