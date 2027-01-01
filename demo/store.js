// The demo's stand-in for the live app's storage: everything stays in this page and goes back to the start on reload.
import { HR, MIN, day0 } from '../src/forecast.js';

export const PEOPLE = [['Alex', '#a9dcff'], ['Sam', '#ffc4d5'], ['Nana', '#ffd9a8'], ['Pop', '#d6ccff']];

// A made-up week, built around the time the page is opened. None of it comes from a real baby.
export function sampleWeek(now) {
  const rows = [];
  const people = PEOPLE.map(p => p[0]);
  const add = x => x.t <= now && (x.e || 0) <= now && rows.push({ ...x, id: 's' + rows.length, by: people[rows.length % people.length] });
  for (let d = 7; d >= 0; d--) {
    const day = day0(now - d * 24 * HR);
    const at = (h, m) => day + h * HR + (m + (d * 7) % 20) * MIN;
    add({ k: 'sleep', t: at(-4, 10), e: at(6, 20) });
    [[6, 40, 180], [10, 30, 150], [14, 20, 150], [18, 0, 170]].forEach(([h, m, ml]) => add({ k: 'milk', t: at(h, m), ml: ml - (d % 2) * 10 }));
    add({ k: 'sleep', t: at(9, 0), e: at(10, 15) });
    add({ k: 'sleep', t: at(13, 5), e: at(14, 10 + d) });
    [[6, 30, 100], [10, 45, 50], [14, 35, 75], [18, 30, 50]].forEach(([h, m, pee], i) =>
      add({ k: 'diaper', t: at(h, m), pee, ...(i === 1 ? { poo: 'Big', col: 'Brown' } : {}) }));
  }
  // Someone tapped Diaper and had to walk away
  rows.push({ id: 'todo', k: 'diaper', t: now - 12 * MIN, pee: 0, by: 'Sam' });
  return rows;
}

export function createDemoStore({ onChange, now = Date.now() }) {
  const rows = new Map(sampleWeek(now).map(x => [x.id, x]));
  const birthday = new Date(now);
  birthday.setMonth(birthday.getMonth() - 8, 1);
  let keep = {};
  const change = f => { f(); onChange(); };
  return {
    info: {
      name: 'Mia', who: PEOPLE,
      cfg: { born: birthday, gap: [[120, 210, 165], [180, 270, 220], [210, 300, 250]], nap: [45, 90] },
    },
    get keep() { return keep; },
    all: () => [...rows.values()].sort((a, b) => a.t - b.t),
    get: id => rows.get(id),
    put: x => change(() => rows.set(x.id, { ...x })),
    drop: id => change(() => rows.delete(id)),
    setKeep: k => change(() => { keep = k; }),
  };
}
