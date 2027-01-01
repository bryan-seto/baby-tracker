// Works out how today is going and when the next milk and nap are likely.
// Her own recent pattern comes first. Published ranges for her age keep it sensible, and fill in while there is little data.
// This is a guide for tired parents, not medical advice.

export const MIN = 60_000;
export const HR = 60 * MIN;
const DAY = 24 * HR;

// From this month of age: shortest and longest time awake (minutes), and the most naps in a day.
const AWAKE_BY_AGE = [
  [0, 30, 60, 5],
  [1, 60, 120, 4],
  [3, 75, 150, 4],
  [5, 120, 240, 3],
  [7, 150, 270, 2],
  [10, 180, 360, 2],
  [13, 150, 360, 2],
  [15, 180, 360, 1],
  [18, 240, 360, 1],
  [24, 300, 360, 1],
];

// When it is fair to ask "do you still need to log this?": what, from which month, and how to say it.
export const STOP = [
  ['diaper', 12, 'diapers'],
  ['milk', 13, 'milk'],
  ['sleep', 24, 'sleep'],
];

export const day0 = t => new Date(t).setHours(0, 0, 0, 0);
const minuteOfDay = t => (t - day0(t)) / MIN;
const sum = list => list.reduce((a, b) => a + b, 0);

// A sleep that starts between 8:00 and 17:30 is a nap. Anything else is the night.
export const isDay = t => minuteOfDay(t) >= 480 && minuteOfDay(t) < 1050;

// The first tap saves only the time. Until the details are added, the entry is "to finish".
export const unfinished = x => (x.k === 'milk' && !x.ml) || (x.k === 'diaper' && !x.pee && !x.poo);

export function quantile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const place = (sorted.length - 1) * p;
  const low = Math.floor(place);
  const high = Math.min(low + 1, sorted.length - 1);
  return sorted[low] + (sorted[high] - sorted[low]) * (place - low);
}

// One word for a time window [from, to, middle?]: simple enough to read while holding a baby.
export function word([from, to, middle], now) {
  const centre = middle || (from + to) / 2;
  if (now >= centre - 15 * MIN) return 'Now';
  if (now >= centre - 60 * MIN) return 'Soon';
  return 'Later';
}

const bottleSize = ml => (ml < 115 ? 0 : ml < 155 ? 1 : 2);

/**
 * rows: entries sorted by start time.
 *   { k: 'milk', t, ml }   { k: 'diaper', t, pee, poo, col }
 *   { k: 'sleep', t, e }   e is 0 while she is asleep; mark is 1 when only the wake-up is known
 * n: the time now.
 * cfg: starting guesses, used until there is enough data.
 *   born: Date
 *   gap: minutes to the next milk after a small, medium and large bottle, each [low, high, middle]
 *   nap: usual nap length in minutes, [low, high]
 */
export function forecast({ rows, n, cfg }) {
  const milks = rows.filter(x => x.k === 'milk');
  // Under 10 minutes is probably a mis-tap: it stays in the list but does not change the forecast.
  const sleeps = rows.filter(x => x.k === 'sleep' && (x.mark || !x.e || x.e - x.t >= 10 * MIN));
  const finished = sleeps.filter(x => x.e);

  function months() {
    const now = new Date(n);
    const whole = (now.getFullYear() - cfg.born.getFullYear()) * 12 + now.getMonth() - cfg.born.getMonth();
    return now.getDate() < cfg.born.getDate() ? whole - 1 : whole;
  }

  // Her usual bottle: the median of the last 10. It stands in for a milk with no amount yet.
  function usualMl() {
    const last = milks.filter(x => x.ml).slice(-10).map(x => x.ml);
    return last.length ? quantile(last, 0.5) : 150;
  }

  // Her usual day: the median of the last 14 days, counting only days that look fully logged.
  function usualMilk() {
    const days = new Map();
    for (const x of milks) {
      if (!x.ml || x.t >= day0(n) || x.t <= day0(n) - 15 * DAY) continue;
      const day = day0(x.t);
      days.set(day, [...(days.get(day) || []), x.ml]);
    }
    const totals = [...days.values()].filter(d => d.length >= 4).map(sum);
    return totals.length >= 5 ? quantile(totals, 0.5) : 0;
  }

  const openNaps = () => sleeps.filter(x => !x.e && !sleeps.some(y => y.e > x.t));
  const sleepNow = () => openNaps()[0] || [...finished].sort((a, b) => a.e - b.e).at(-1);
  // Nobody tapped "Awake", most likely. Ask instead of counting a six-hour nap.
  const tooLong = x => !!x && !x.e && n - x.t > (isDay(x.t) ? 3 : 12) * HR;
  // No wake-up logged: she has been up since at least the first thing logged after 6 am.
  const guess = () => rows.find(x => x.k !== 'sleep' && x.t >= day0(n) + 6 * HR)?.t;

  function stats() {
    const since = n - DAY;
    const milkFrom = from => sum(milks.filter(x => x.t >= from && x.t <= n).map(x => x.ml || 0));
    const sleepFrom = from =>
      sum(sleeps.filter(x => !x.mark).map(x => Math.max(0, (x.e || n) - Math.max(x.t, from)))) / HR;

    const age = months();
    const [milkRed, milkLow, milkHigh] = age < 12 ? [400, 500, 950] : [200, 300, 750];
    const [sleepRed, sleepLow, sleepHigh] = age < 12 ? [10, 12, 16] : age < 36 ? [9, 11, 14] : [8, 10, 13];
    const milk = milkFrom(since);
    const sleep = sleepFrom(since);
    const usual = usualMilk();

    const milkState =
      milk < milkRed ? ['r', 'Low']
      : milk < milkLow || milk < usual * 0.75 ? ['y', 'A bit low']
      : milk > milkHigh ? ['y', 'High']
      : ['g', 'Good'];
    const sleepState =
      sleep < sleepRed ? ['r', 'Low']
      : sleep < sleepLow ? ['y', 'A bit low']
      : sleep > sleepHigh ? ['y', 'High']
      : ['g', 'Good'];

    // Without last night, a sleep total would look alarming for no reason. The page asks for it instead.
    const night = sleeps.some(x => {
      const end = x.e || n;
      return !x.mark && !isDay(x.t) && end > since && end - x.t >= 3 * HR;
    });

    return {
      milk: {
        now: milkFrom(day0(n)), day: milk, goal: Math.round((usual || milkLow) / 10) * 10,
        u: usual, g: [milkLow, milkHigh], s: milkState,
      },
      sleep: { now: sleepFrom(day0(n)), day: sleep, goal: sleepLow, night, g: [sleepLow, sleepHigh], s: sleepState },
    };
  }

  // The next milk: how long she usually lasts after a bottle this size.
  function milkNext() {
    const last = milks.at(-1);
    if (!last || n - last.t > 12 * HR) return null;
    const usual = usualMl();
    const sizeOf = x => bottleSize(x.ml || usual);
    const recent = milks.slice(-60);
    const gaps = [];
    for (let i = 0; i < recent.length - 1; i++) {
      const gap = (recent[i + 1].t - recent[i].t) / MIN;
      if (sizeOf(recent[i]) === sizeOf(last) && gap > 60 && gap < 420) gaps.push(gap);
    }
    const [low, high, middle] =
      gaps.length >= 8 ? [quantile(gaps, 0.25), quantile(gaps, 0.75), quantile(gaps, 0.5)] : cfg.gap[sizeOf(last)];
    return [low, high, middle].map(m => last.t + m * MIN);
  }

  // The next sleep, or the next wake-up if she is asleep.
  function sleepNext() {
    const last = sleepNow();
    const clock = minuteOfDay(n);

    if (last && !last.e) {
      if (!isDay(last.t)) return { n: 'Sleep', s: 'Night night' };
      const lengths = finished.filter(x => !x.mark && isDay(x.t)).slice(-20)
        .map(x => (x.e - x.t) / MIN).filter(m => m < 240);
      const [low, high] = lengths.length >= 5 ? [quantile(lengths, 0.25), quantile(lengths, 0.75)] : cfg.nap;
      return { n: 'Wake', w: [last.t + low * MIN, last.t + high * MIN] };
    }
    if (clock < 360 || clock >= 1260) return { n: 'Night', s: 'Back to sleep' };

    const age = months();
    const [, shortest, longest, mostNaps] = AWAKE_BY_AGE.filter(a => a[0] <= age).at(-1);
    const napsToday = finished.filter(x => x.t >= day0(n) && !x.mark && isDay(x.t)).length;
    const name = napsToday < mostNaps && clock < 1020 ? 'Nap' : 'Bed';

    const wokeKnown = last && n - last.e < 9 * HR;
    const woke = wokeKnown ? last.e : guess();
    if (!woke) return { n: name, w: null };

    if (wokeKnown) {
      const recent = finished.slice(-30);
      const awake = [];
      for (let i = 0; i < recent.length - 1; i++) {
        const gap = (recent[i + 1].t - recent[i].e) / MIN;
        if (!recent[i + 1].mark && isDay(recent[i + 1].t) && gap > 45 && gap < 420) awake.push(gap);
      }
      if (awake.length >= 5) {
        const low = Math.max(shortest, quantile(awake, 0.25));
        const high = Math.min(longest, quantile(awake, 0.75));
        if (high - low >= 20) return { n: name, w: [woke + low * MIN, woke + high * MIN] };
      }
    }
    return { n: name, w: [woke + shortest * MIN, woke + longest * MIN] };
  }

  const stopAsk = keep => STOP.find(([kind, from]) => months() >= from && !keep[kind]);

  return { months, usualMl, usualMilk, stats, openNaps, sleepNow, tooLong, guess, milkNext, sleepNext, stopAsk };
}
