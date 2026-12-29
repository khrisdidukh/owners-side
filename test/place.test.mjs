import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { place, priceOf, sayPlace } from '../core/place.mjs';
import { eur, range } from '../core/plan.mjs';
import { house } from '../data/demo/house.mjs';
const example = (n) => readFile(new URL(`../data/demo/offers/Example offer, ${n}.txt`, import.meta.url), 'utf8');

test('a cheap window offer is caught leaving out the fitting', async () => {
  const p = place(house, await example('windows'));
  assert.equal(p.trade, 'glass'); assert.equal(p.price.net, 45830); assert.equal(p.price.basis, 'net');
  assert.deepEqual(p.gaps.map((g) => [g.what, g.state]), [['Fitting', 'excluded'], ['The sealed joint to the wall', 'silent']]);
  assert.match(sayPlace(p, eur, range), /below the best I have, on paper\. It says nothing about, or leaves out: fitting \(left out\)/);
});
test('a slab offer that says everything is compared straight', async () => {
  const p = place(house, await example('slab')); assert.equal(p.trade, 'ground'); assert.equal(p.price.net, 90700); assert.equal(p.gaps.length, 0); assert.ok(p.save[0] > 0);
});
test('totals: net before gross, gross turned into net, subtotals ignored', () => {
  assert.equal(priceOf('Zwischensumme netto 999.999,00\nSumme netto 1.000,00\nGesamt brutto 1.200,00').net, 1000);
  assert.equal(priceOf('Gesamtbetrag brutto 1.200,00 EUR').net, 1000);
  assert.equal(priceOf('Разом 5 000,00 грн').foreign, true); assert.equal(priceOf('Guten Tag'), undefined);
});
test('it says so when it cannot tell, and does not compare a misread or a mixed total', () => {
  assert.equal(place(house, 'Hallo, anbei unser Prospekt.').trade, undefined);
  assert.equal(place(house, 'Fenster Rahmen Verglasung Uw Beschlag\nSumme netto 1.699,00 EUR').save, undefined);
  assert.equal(place(house, 'Fenster Verglasung Rahmen\nBodenplatte Aushub Estrich\nSumme netto 90.000,00 EUR').save, undefined);
});
