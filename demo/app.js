// The live page's screens and buttons, running on made-up data. See store.js.
import { forecast, word, unfinished, day0, MIN, HR } from '../src/forecast.js';
import { createDemoStore, PEOPLE } from './store.js';
const $ = (i) => document.getElementById(i),
  dg = $('dg');
let undo = null,
  tm,
  leave = null;
const store = createDemoStore({ onChange: () => draw() });
const { put, drop, all } = store;
const about = () => store.info;
const F = () => forecast({ rows: all(), n: Date.now(), cfg: about().cfg });
const every = all;
/* ---- Who is logging: picked once on each phone ---- */
let meName = PEOPLE[0][0];
const colour = (n) => about().who.find((w) => w[0] === n)?.[1] || '#e8e6ef';
const who = () => meName,
  av = (n) =>
    `<i class="av" style="font-style:normal;background:${esc(colour(n))}" aria-hidden="true">${esc(n.slice(0, 2) || '?')}</i>`;
function askWho(next, q) {
  pop('up', q || 'Who are you?');
  $('db').innerHTML =
    '<div class="ww">' +
    about()
      .who.map(([n]) => `<button type="button" data-w="${esc(n)}">${av(n)}${esc(n)}</button>`)
      .join('') +
    '</div>';
  $('db').onclick = (e) => {
    const n = e.target.closest('[data-w]')?.dataset.w;
    if (!n) return;
    dg.close();
    if (q) return next(n);
    meName = n;
    draw();
    if (next) next();
  };
  $('fm').onsubmit = (e) => e.preventDefault();
  if (!dg.open) dg.showModal();
}
const need = (f) => (who() ? f() : askWho(f));
/* ---- Small tools ---- */
const p2 = (n) => String(n).padStart(2, '0'),
  T = (t) => {
    const d = new Date(t);
    return p2(d.getHours()) + ':' + p2(d.getMinutes());
  },
  R = (t) => T(Math.round(t / 3e5) * 3e5);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// A typed time, on the day nearest to ref. null when it would be in the future.
const at = (v, ref) => {
  const [h, m] = v.split(':'),
    d = new Date(ref || Date.now());
  d.setHours(h, m, 0, 0);
  let t = +d;
  if (ref) {
    if (t - ref > 12 * HR) t -= 864e5;
    else if (ref - t > 12 * HR) t += 864e5;
  }
  const over = t - Date.now();
  return over <= MIN ? t : !ref && over > 3 * HR ? t - 864e5 : null;
};
const dur = (ms) => {
  const m = Math.max(0, Math.floor(ms / MIN));
  return m < 60 ? m + 'm' : ((m / 60) | 0) + 'h ' + p2(m % 60) + 'm';
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';');
/* ---- Drawing ---- */
const IC = {
  milk: '<svg class="i" viewBox="0 0 32 32" aria-hidden="true"><path d="M13 7V5a3 3 0 0 1 6 0v2z" fill="#ffb27a"/><rect x="10" y="7" width="12" height="4" rx="1.500" fill="#1677c9"/><path d="M11 11h10c0 2 2.500 3 2.500 6v9a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4v-9c0-3 2.500-4 2.500-6z" fill="#d9f0ff" stroke="#1677c9" stroke-width="1.800"/><path d="M9.500 19h13v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3z" fill="#fff"/></svg>',
  diaper:
    '<svg class="i" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 8h26v5c0 8-6 13-13 13S3 21 3 13z" fill="#ffe1ea" stroke="#e2476d" stroke-width="1.800" stroke-linejoin="round"/><path d="M3 14c5 0 8 4 8 10M29 14c-5 0-8 4-8 10" fill="none" stroke="#e2476d" stroke-width="1.800"/><path d="M16 18.500l-3-3a1.900 1.900 0 0 1 3-2.300 1.900 1.900 0 0 1 3 2.300z" fill="#e2476d"/></svg>',
  sleep:
    '<svg class="i" viewBox="0 0 32 32" aria-hidden="true"><path d="M27 20A12 12 0 0 1 12 5a12 12 0 1 0 15 15z" fill="#cfc5ff" stroke="#6547cf" stroke-width="1.800" stroke-linejoin="round"/></svg>',
};
const NAME = { milk: 'Milk', diaper: 'Diaper', sleep: 'Sleep' };
const label = (x) =>
  unfinished(x)
    ? NAME[x.k]
    : x.k === 'milk'
      ? x.ml + ' ml'
      : x.mark
        ? 'Woke up'
        : x.k === 'sleep'
          ? x.e
            ? 'Slept ' + dur(x.e - x.t)
            : 'Asleep'
          : [x.pee ? (x.pee === 100 ? 'Full pee' : `Pee ${x.pee}%`) : '', x.poo ? `${x.poo.toLowerCase()} poop` : '']
              .filter(Boolean)
              .join(', ')
              .replace(/^./, (c) => c.toUpperCase());
const dayRows = () =>
  all().filter((x) => NAME[x.k] && (x.t >= day0(Date.now()) || x.e >= day0(Date.now()) || (x.k === 'sleep' && !x.e)));
const span = (x) => (x.mark ? T(x.e) : x.k === 'sleep' && x.e ? T(x.t) + ' – ' + T(x.e) : T(x.t));
function tick(f = F()) {
  const l = f.sleepNow(),
    n = Date.now(),
    a = l && !l.e,
    w = !a && l?.e && n - l.e < 12 * HR,
    g = !a && !w && f.guess(),
    s = Math.max(0, Math.floor((n - (l?.t || n)) / 1e3)),
    name = about().name;
  $('st').textContent = f.tooLong(l) ? 'Still asleep?' : a ? name + ' is asleep' : name + ' is awake';
  $('tm').textContent = a
    ? (s >= 3600 ? ((s / 3600) | 0) + ':' : '') + p2(((s / 60) | 0) % 60) + ':' + p2(s % 60)
    : w
      ? dur(n - l.e)
      : g
        ? dur(n - g)
        : 'Hello!';
  $('sn').textContent = a ? 'since ' + T(l.t) : w ? 'since ' + T(l.e) : g ? 'since about ' + T(g) : '';
  return { a, w };
}
const ring = (p, c, big, small, t) =>
  `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51" class="tk"/><circle cx="60" cy="60" r="51" class="pr ${c}" pathLength="100" stroke-dasharray="${Math.min(100, Math.max(0, p * 100))} 100"/></svg><span><b>${big}</b><small>${small}</small></span><em class="${c}">${t}</em>`;
function next(id, name, w, t, a) {
  const n = Date.now(),
    q = w && (n > w[1] ? 'Now' : word(w, n)),
    c = w && T(Math.round((w[2] || (w[0] + w[1]) / 2) / 3e5) * 3e5);
  $(id).innerHTML =
    `<small>${name}</small><b class="${q && q !== 'Later' ? 'hot' : ''}">${!w ? t : q === 'Now' ? (a ? 'When she wakes' : 'Now') : q === 'Soon' ? 'Soon, ' + c : c}</b>`;
}
function draw() {
  const f = F(),
    { a } = tick(f),
    m = f.milkNext(),
    s = f.sleepNext(),
    S = f.stats(),
    k = S.milk,
    z = S.sleep,
    n = Date.now(),
    last = every()
      .filter((x) => x.k === 'milk')
      .at(-1),
    keep = store.keep,
    name = about().name;
  document.title = name + "'s day";
  document.body.classList.toggle('zz', !!a);
  $('star').dataset.f = a ? 'sleep' : s.w && word(s.w, n) !== 'Later' ? 'tired' : 'happy';
  $('r1').innerHTML = ring(k.now / k.goal, k.s[0], k.now, 'of ' + k.goal + ' ml', k.s[1]);
  $('r2').innerHTML = z.night
    ? ring(z.now / z.goal, z.s[0], dur(z.now * HR), 'of ' + z.goal + 'h', z.s[1])
    : ring(0, 'n', '+', 'last night', 'Add sleep');
  $('r1').setAttribute('aria-label', `Milk today ${k.now} ml. ${k.s[1]}. Details`);
  $('r2').setAttribute(
    'aria-label',
    z.night ? `Sleep today ${dur(z.now * HR)}. ${z.s[1]}. Details` : "Add last night's sleep",
  );
  next('n1', 'Milk expected', m, 'Log a milk', a && m && n > m[1]);
  $('l1').textContent = last && n - last.t < 864e5 ? `Last ${T(last.t)}` : '';
  next(
    'n2',
    { Nap: 'Nap expected', Bed: 'Bedtime expected', Wake: 'Wake-up expected', Sleep: 'Night', Night: 'Night' }[s.n],
    s.w,
    s.s || 'Not sure yet',
  );
  $('l2').textContent = s.w ? (s.n === 'Nap' ? 'Usually ' : '') + R(s.w[0]) + ' to ' + R(s.w[1]) : '';
  $('zb').textContent = a ? 'Awake' : 'Sleep';
  const u = who();
  $('me').innerHTML = u ? av(u) + esc(u) : '<i class="av" style="font-style:normal;background:#fff">?</i>Your name';
  const L = dayRows(),
    D = L.filter((x) => x.k === 'diaper');
  $('dn').textContent = D.length + ' today';
  $('dl').textContent = D.length ? 'Last at ' + T(D.at(-1).t) : '';
  const todo = all().filter(unfinished).reverse(),
    day = (t) =>
      t >= day0(n)
        ? ''
        : new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ';
  $('todo').hidden = !todo.length;
  $('tl').innerHTML = todo
    .map(
      (x) =>
        `<li><button data-id="${esc(x.id)}">${IC[x.k]}<b>${NAME[x.k]}<small>${day(x.t)}${T(x.t)}${x.by ? ' · ' + esc(x.by) : ''}</small></b><span class="fin">Finish</span></button></li>`,
    )
    .join('');
  $('log').innerHTML = L.length
    ? L.reverse()
        .map(
          (x) =>
            `<li><button data-id="${esc(x.id)}">${IC[x.k]}<b>${esc(label(x))}${unfinished(x) ? '<br><em>To finish</em>' : ''}</b><span>${span(x)}</span></button><button class="by" data-by="${esc(x.id)}" aria-label="${x.by ? 'Logged by ' + esc(x.by) + '. Change' : 'Add a name'}">${x.by ? `<i style="background:${esc(colour(x.by))}">${esc(x.by)}</i>` : '<i class="no">Add name</i>'}</button></li>`,
        )
        .join('')
    : '<li class="sub">Nothing yet</li>';
  for (const [q, id] of [
    ['milk', 'c1'],
    ['sleep', 'c2'],
    ['diaper', 'c3'],
  ])
    $(id).hidden = keep[q] === 'stop';
  const t = f.stopAsk(keep);
  $('tip').hidden = !t;
  if (t) {
    $('tq').textContent = `${name} is growing up! Stop logging ${t[2]}?`;
    $('tip').dataset.k = t[0];
  }
  $('bk').hidden = !Object.values(keep).includes('stop');
}
/* ---- Pop-ups ---- */
function pop(cls, title) {
  leave = null;
  dg.className = cls;
  $('dt').textContent = title;
  $('er').textContent = '';
  $('ok').hidden = $('del').hidden = true;
  $('db').onclick = $('db').oninput = null;
}
// Closing a sheet by the cross, the backdrop or Back
const quit = () => {
  const f = leave;
  leave = null;
  dg.close();
  f?.();
};
function info(k) {
  const q = F().stats()[k],
    f = k === 'milk' ? (v) => Math.round(v) + ' ml' : (v) => dur(v * HR);
  pop('', NAME[k]);
  $('db').innerHTML =
    '<dl>' +
    [
      ['Today', f(q.now)],
      ['Last 24 hours', f(q.day)],
      ...(q.u ? [['Her usual day', f(q.u)]] : []),
      ['Guide for a day', k === 'milk' ? `${q.g[0]} to ${q.g[1]} ml` : `${q.g[0]} to ${q.g[1]} hours`],
    ]
      .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
      .join('') +
    '</dl>' +
    (k === 'milk' && q.s[0] === 'r'
      ? '<p class="doc">Not drinking or few wet diapers? Call her doctor.</p>'
      : '<p class="sub">The colour follows the last 24 hours.</p>');
  $('fm').onsubmit = (e) => e.preventDefault();
  dg.showModal();
}
const sg = (n, o, v, c = '') =>
  `<div class="sg ${c}" data-n="${n}">${o.map(([x, t, e]) => `<button type="button" data-v="${x}" aria-pressed="${String(x) === String(v ?? '')}" ${c === 'pee' ? `style="--h:${x}"` : ''}>${e || ''}${t}</button>`).join('')}</div>`;
const dot = (c) => `<i style="background:${c}"></i>`;
// First tap: the time is saved before anything is asked. The sheet then only adds the details.
function first(k) {
  const x = { id: newId(), k, t: Date.now(), by: who(), ...(k === 'milk' ? { ml: 0 } : { pee: 0 }) };
  put(x);
  sheet(k, x, 'new');
}
// ask: 'new' was saved a moment ago by the first tap, 'wake' closes a forgotten timer, 'night' adds last night in one go
function sheet(k, old, ask) {
  const x = old ? { ...old } : { id: newId(), k, t: Date.now(), by: who() },
    isNew = ask === 'new',
    open = !!old && unfinished(old);
  let touched = ask === 'wake' || ask === 'night',
    sure = 0,
    fresh = true,
    ago = isNew || !old ? 0 : null,
    exact = null;
  const chips = !old || isNew || (k === 'sleep' && !x.e);
  pop('', ask === 'wake' ? 'When did she wake?' : ask === 'night' ? 'Last night' : k === 'wake' ? 'Woke up' : NAME[k]);
  const chk = () =>
    ($('ok').disabled = k === 'milk' ? !(x.ml >= 5 && x.ml <= 350) : k === 'diaper' && !x.pee && !x.poo);
  const body = () => {
    $('db').innerHTML =
      (isNew ? `<p class="sub kept">Saved at ${T(old.t)}. Add the rest now or later.</p>` : '') +
      (k === 'milk'
        ? `<div class="am"><output id="ml" class="${x.ml ? '' : 'no'}">${x.ml || 0}</output><b>ml</b></div>` +
          sg(
            'ml',
            [100, 130, 150, 170].map((v) => [v, v]),
            x.ml,
          ) +
          '<div class="kp">' +
          [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⌫']
            .map(
              (v) =>
                `<button type="button" data-p="${v}" ${v === '⌫' ? 'aria-label="Delete digit"' : v === 'C' ? 'aria-label="Clear"' : ''}>${v}</button>`,
            )
            .join('') +
          '</div>'
        : '') +
      (k === 'diaper'
        ? '<h3>Pee</h3>' +
          sg(
            'pee',
            [25, 50, 75, 100].map((v) => [v, v === 100 ? 'Full' : v + '%']),
            x.pee,
            'pee',
          ) +
          '<h3>Poop</h3>' +
          sg(
            'poo',
            [
              ['', 'None'],
              ['Small', 'Small'],
              ['Big', 'Big'],
            ],
            x.poo,
          ) +
          (x.poo
            ? '<h3>Colour</h3>' +
              sg(
                'col',
                [
                  ['Yellow', 'Yellow', dot('#f5c52c')],
                  ['Green', 'Green', dot('#6f9a3a')],
                  ['Brown', 'Brown', dot('#8a5a34')],
                  ['Other', 'Other', dot('#b9b3c9')],
                ],
                x.col,
              )
            : '')
        : '') +
      (chips
        ? sg(
            'ago',
            [
              [0, 'Now'],
              [5, '5 min ago'],
              [15, '15 min ago'],
            ],
            ago,
            'ago',
          )
        : '') +
      `<div class="tr"><label for="ft"><span>${k === 'sleep' ? 'From' : 'Time'}</span><input type="time" id="ft" required value="${T(x.t)}"></label>${k === 'sleep' && x.e ? `<label for="fe"><span>To</span><input type="time" id="fe" required value="${T(x.e)}"></label>` : ''}</div>`;
    chk();
  };
  $('ok').hidden = false;
  $('del').hidden = !old || ask === 'night';
  body();
  const press = (v) =>
    $('db')
      .querySelectorAll('[data-n=ago] button')
      .forEach((o) => o.setAttribute('aria-pressed', o.dataset.v === String(v)));
  $('db').oninput = () => {
    touched = true;
    exact = ago = null;
    press(null);
  };
  // The start time as it stands in the sheet, or null when it is in the future
  const when = () => exact ?? (touched ? at($('ft').value, isNew ? 0 : old && old.t) : old ? x.t : Date.now());
  const save = () => {
    const no = (t) => {
      $('er').textContent = t;
    };
    const t = when();
    if (t === null) return no('That time is in the future');
    if (touched && $('fe')) {
      const [h, m] = $('fe').value.split(':'),
        d = new Date(t);
      d.setHours(h, m, 0, 0);
      const e2 = +d <= t ? +d + 864e5 : +d;
      if (e2 > Date.now() + MIN || e2 - t > 16 * HR) return no('Check the two times');
      x.e = e2;
    }
    x.t = t;
    if (k === 'milk' && (x.ml < 30 || x.ml > 250) && sure !== x.ml) {
      sure = x.ml;
      return no(`${x.ml} ml? Tap Save again`);
    }
    leave = null;
    dg.close();
    if (k === 'wake') {
      put({ id: x.id, k: 'sleep', t: x.t - MIN, e: x.t, mark: 1, by: x.by || who() });
      undo = old ? null : () => drop(x.id);
      return toast('Saved', 1);
    }
    if (ask === 'wake')
      F()
        .openNaps()
        .forEach((o) => o.id !== x.id && drop(o.id));
    put(x);
    undo = !old || isNew || ask === 'night' ? () => drop(x.id) : () => put(ask ? { ...old, e: 0 } : old);
    toast('Saved', 1);
  };
  $('db').onclick = (e) => {
    const pk = e.target.closest('[data-p]');
    if (pk) {
      const v = pk.dataset.p,
        c = fresh && v !== '⌫' ? '' : String(x.ml || '');
      fresh = false;
      x.ml = v === 'C' ? 0 : v === '⌫' ? +c.slice(0, -1) : +(c + v).slice(0, 3);
      $('ml').textContent = x.ml;
      $('ml').className = x.ml ? '' : 'no';
      $('db')
        .querySelectorAll('[data-n=ml] button')
        .forEach((o) => o.setAttribute('aria-pressed', +o.dataset.v === x.ml));
      $('er').textContent = '';
      return chk();
    }
    const b = e.target.closest('.sg button');
    if (!b) return;
    const n = b.parentNode.dataset.n,
      v = b.dataset.v;
    if (n === 'ago') {
      ago = +v;
      exact = Date.now() - ago * MIN;
      $('ft').value = T(exact);
      $('er').textContent = '';
      return press(ago);
    }
    fresh = true;
    const ft = $('ft').value;
    x[n] = n === 'ml' || n === 'pee' ? (n === 'pee' && x.pee === +v ? 0 : +v) : v;
    if (!x.poo) delete x.col;
    body();
    $('ft').value = ft;
    $('db').querySelector(`[data-n=${n}] [data-v="${v}"]`)?.focus({ preventScroll: true });
    if (n === 'ml' && open) save();
  };
  $('fm').onsubmit = (e) => {
    e.preventDefault();
    save();
  };
  $('del').onclick = () => {
    leave = null;
    dg.close();
    drop(old.id);
    undo = () => put(old);
    toast('Deleted', 1);
  };
  // Closed without Save: the entry stays, with the time and any diaper details already picked. A half-typed amount is not kept.
  if (open)
    leave = () => {
      const t = when(),
        y = { ...x, t: t ?? old.t, ...(k === 'milk' ? { ml: 0 } : {}) };
      if (JSON.stringify(y) !== JSON.stringify(old)) put(y);
      if (isNew) {
        undo = () => drop(old.id);
        toast(unfinished(y) ? 'Saved. Finish it later' : 'Saved', 1);
      }
    };
  dg.showModal();
}
function toast(t, c) {
  $('tt').textContent = t;
  $('tu').hidden = !c || !undo;
  $('toast').hidden = false;
  clearTimeout(tm);
  tm = setTimeout(() => ($('toast').hidden = true), c ? 6000 : 2500);
}
/* ---- Buttons ---- */
$('no').onclick = quit;
dg.onclick = (e) => {
  if (e.target === dg) quit();
};
dg.addEventListener('cancel', (e) => {
  e.preventDefault();
  quit();
});
$('tu').onclick = () => {
  const f = undo;
  undo = null;
  f?.();
  toast('Undone');
};
$('me').onclick = () => askWho();
function sleepTap() {
  const f = F(),
    o = f.openNaps(),
    l = o[0],
    n = Date.now();
  if (f.tooLong(l)) return sheet('sleep', { ...l, e: n }, 'wake');
  if (l) {
    o.slice(1).forEach((x) => drop(x.id));
    put({ ...l, e: n });
    undo = () => put(l);
  } else {
    const id = newId();
    put({ id, k: 'sleep', t: n, e: 0, by: who() });
    undo = () => drop(id);
  }
  toast('Saved', 1);
}
const DO = {
  milk: () => need(() => first('milk')),
  diaper: () => need(() => first('diaper')),
  sleep: () => need(sleepTap),
};
$('zb').onclick = DO.sleep;
$('b1').onclick = DO.milk;
$('b3').onclick = DO.diaper;
$('nw').onclick = () =>
  need(() => {
    const l = F().sleepNow();
    l && (!l.e || Date.now() - l.e < 12 * HR)
      ? l.mark
        ? sheet('wake', { ...l, t: l.e })
        : sheet('sleep', l)
      : sheet('wake');
  });
$('r1').onclick = () => info('milk');
$('r2').onclick = () => {
  const f = F();
  f.stats().sleep.night
    ? info('sleep')
    : need(() => {
        const g = f.guess() || Math.min(Date.now(), day0(Date.now()) + 7 * HR);
        sheet('sleep', { id: newId(), k: 'sleep', t: day0(Date.now()) - 4 * HR, e: g, by: who() }, 'night');
      });
};
$('log').onclick = $('tl').onclick = (e) => {
  const p = e.target.closest('[data-by]'),
    b = e.target.closest('[data-id]');
  if (p) {
    const x = store.get(p.dataset.by);
    return x && askWho((n) => put({ ...(store.get(x.id) || x), by: n }), 'Who logged this?');
  }
  const x = b && store.get(b.dataset.id);
  if (x) x.mark ? sheet('wake', { ...x, t: x.e }) : sheet(x.k, x);
};
$('ty').onclick = () => store.setKeep({ ...store.keep, [$('tip').dataset.k]: 'stop' });
$('tn').onclick = () => store.setKeep({ ...store.keep, [$('tip').dataset.k]: 'keep' });
$('bk').onclick = () =>
  store.setKeep({ ...Object.fromEntries(Object.keys(store.keep).map((k) => [k, 'keep'])), sleep: 'keep' });
/* ---- Opening ---- */
draw();
setInterval(() => tick(), 1000);
setInterval(draw, 20000);
