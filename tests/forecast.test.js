import test from 'node:test';
import assert from 'node:assert/strict';
import { forecast, unfinished, word, MIN, HR } from '../src/forecast.js';
import { createDemoStore, sampleWeek } from '../demo/store.js';

const DAY = 24 * HR;
const today = +new Date(2030, 5, 10); // midnight, at the start of a made-up day
const cfg = { born: new Date(2029, 9, 1), gap: [[120, 210, 165], [180, 270, 220], [210, 300, 250]], nap: [45, 90] };
const milk = (t, ml) => ({ k: 'milk', t, ml });
const sleep = (t, e) => ({ k: 'sleep', t, e });
const at = (rows, n, more = {}) => forecast({ rows: [...rows].sort((a, b) => a.t - b.t), n, cfg: { ...cfg, ...more } });

test('an entry with no details is unfinished', () => {
  assert.equal(unfinished(milk(today, 0)), true);
  assert.equal(unfinished(milk(today, 120)), false);
  assert.equal(unfinished({ k: 'diaper', pee: 0 }), true);
  assert.equal(unfinished({ k: 'diaper', pee: 0, poo: 'Small' }), false);
  assert.equal(unfinished(sleep(today, 0)), false);
});

test('unfinished milk stays out of the total, and her usual bottle stands in for the forecast', () => {
  const before = Array.from({ length: 10 }, (_, i) => milk(today - (i + 1) * 5 * HR, 170));
  const open = at([...before, milk(today + 9 * HR, 0)], today + 10 * HR);
  const done = at([...before, milk(today + 9 * HR, 170)], today + 10 * HR);
  assert.equal(open.stats().milk.now, 0);
  assert.equal(done.stats().milk.now, 170);
  assert.deepEqual(open.milkNext(), done.milkNext());
});

test('with little data the next milk uses the starting guess for that bottle size', () => {
  const t = today + 9 * HR;
  assert.deepEqual(at([milk(t, 100)], t + HR).milkNext(), cfg.gap[0].map(m => t + m * MIN));
  assert.deepEqual(at([milk(t, 170)], t + HR).milkNext(), cfg.gap[2].map(m => t + m * MIN));
});

test('with enough data the next milk follows her own gaps', () => {
  const rows = Array.from({ length: 12 }, (_, i) => milk(today + 9 * HR - i * 3 * HR, 150));
  assert.deepEqual(at(rows, today + 10 * HR).milkNext(), Array(3).fill(today + 12 * HR));
});

test('a milk from more than 12 hours ago gives no forecast', () => {
  assert.equal(at([milk(today, 150)], today + 13 * HR).milkNext(), null);
});

test('the next nap stays within the time awake for her age', () => {
  const woke = today + 7 * HR;
  const next = at([sleep(today - 4 * HR, woke)], woke + HR).sleepNext();
  assert.equal(next.n, 'Nap');
  assert.deepEqual(next.w, [woke + 150 * MIN, woke + 270 * MIN]); // 8 months old
});

test('a sleep under 10 minutes is treated as a mis-tap', () => {
  const t = today + 10 * HR;
  assert.equal(at([sleep(t, t + 5 * MIN)], t + HR).sleepNow(), undefined);
});

test('a nap left running for over 3 hours is questioned', () => {
  const nap = sleep(today + 10 * HR, 0);
  assert.equal(at([nap], today + 12 * HR).tooLong(nap), false);
  assert.equal(at([nap], today + 14 * HR).tooLong(nap), true);
});

test('a night nobody logged is reported as missing', () => {
  assert.equal(at([milk(today + 8 * HR, 150)], today + 9 * HR).stats().sleep.night, false);
  assert.equal(at([sleep(today - 4 * HR, today + 6 * HR)], today + 9 * HR).stats().sleep.night, true);
});

test('suggests stopping diapers, then milk, then sleep as she grows', () => {
  const n = today + 9 * HR;
  const born = months => ({ born: new Date(2030, 5 - months, 1) });
  assert.equal(at([], n, born(11)).stopAsk({}), undefined);
  assert.equal(at([], n, born(12)).stopAsk({})[0], 'diaper');
  assert.equal(at([], n, born(13)).stopAsk({ diaper: 'stop' })[0], 'milk');
  assert.equal(at([], n, born(24)).stopAsk({ diaper: 'stop', milk: 'keep' })[0], 'sleep');
});

test('a time is Later, then Soon, then Now', () => {
  const window = [today + 11 * HR, today + 13 * HR]; // centre: noon
  assert.equal(word(window, today + 10 * HR), 'Later');
  assert.equal(word(window, today + 11.2 * HR), 'Soon');
  assert.equal(word(window, today + 11.9 * HR), 'Now');
});

test('the demo week has nothing in the future at any hour, and starts with one entry to finish', () => {
  for (let h = 0; h < 24; h++) {
    const n = today + h * HR + 7 * MIN;
    const rows = sampleWeek(n);
    assert.ok(rows.every(x => x.t <= n && (x.e || 0) <= n && x.t > n - 9 * DAY), 'at ' + h);
    assert.equal(rows.filter(unfinished).length, 1);
    assert.equal(new Set(rows.map(x => x.id)).size, rows.length);
  }
});

test('the demo store adds, changes and removes entries', () => {
  let draws = 0;
  const store = createDemoStore({ onChange: () => draws++, now: today + 15 * HR });
  const count = store.all().length;
  store.put({ id: 'new', k: 'milk', t: today, ml: 0 });
  store.put({ ...store.get('new'), ml: 130 });
  assert.equal(store.get('new').ml, 130);
  store.drop('new');
  assert.equal(store.all().length, count);
  assert.equal(draws, 3);
});
