import * as C from './core.js';
import { GROUPS, nameOf, icon } from './exercises.js';

const KEY = 'dailymaxxing', MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ACCENTS = { green: ['Green', '#43d367'], red: ['Red', '#f4483f'], orange: ['Orange', '#ff8a2a'], gold: ['Gold', '#f7c531'], lime: ['Lime', '#a8dc3a'], mint: ['Mint', '#5fe0d0'], sky: ['Sky', '#4fb8ff'], violet: ['Violet', '#ae90ff'], pink: ['Pink', '#ff78b4'], gray: ['Gray', '#aab4c2'] };
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const app = $('#app');
const esc = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const chev = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let s = load(), today = C.todayKey(), sel = today, filter = null, hiding = false;
let [year, month] = C.parts(today);
let view = s.picks.length ? 'month' : 'pick';

function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY) ?? localStorage.getItem('daylit'); // 'daylit' was the working name
     return raw ? C.clean(JSON.parse(raw)) : C.fresh(); }
  catch {
    // Unreadable data is set aside, never overwritten.
    try { if (raw) localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, raw); } catch {}
    return C.fresh();
  }
}
function save() {
  C.syncToday(s, today);
  try { localStorage.setItem(KEY, JSON.stringify(s)); }
  catch { say('Could not save on this phone. Free up space or leave private browsing.'); }
}
let sayTimer;
function say(text) {
  const el = $('#say'); el.textContent = text; el.classList.add('on');
  clearTimeout(sayTimer); sayTimer = setTimeout(() => el.classList.remove('on'), 2800);
}

function chips() {
  const used = [...new Set([...s.picks, ...(filter ? [filter] : [])])];
  if (used.length < 2) return '';
  const chip = (id, label) => `<button data-filter="${esc(id)}" aria-pressed="${(filter || '') === id}">${esc(label)}</button>`;
  return `<div class="chips" role="group" aria-label="Show on calendar">${chip('', 'All')}${used.map(id => chip(id, nameOf(id, s.custom))).join('')}</div>`;
}
const bar = (title, prev, next, off, prefix) => `<div class="bar"><button class="step" data-step="-1" aria-label="${prev}">${chev(-1)}</button><h1>${title}</h1><button class="step" data-step="1" aria-label="${next}" ${off ? 'disabled' : ''}>${chev(1)}</button><p data-count="${prefix}"></p></div>`;

const EYE = '<svg class="eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12q9.5-13 19 0-9.5 13-19 0z"/><circle cx="12" cy="12" r="2.5"/><path class="no" d="M4 20L20 4"/></svg>';
const swatches = (title, mine, other) => `<section><h2>${title}</h2><div class="sw" role="group" aria-label="${title}">${Object.entries(ACCENTS).map(([id, [n, c]]) => `<button data-${mine}="${id}" aria-label="${n}" aria-pressed="${s[mine] === id}" ${s[other] === id ? 'disabled' : ''} style="--k:${c}"><svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg></button>`).join('')}</div></section>`;
const views = {
  month() {
    const n = C.daysIn(year, month), [ty] = C.parts(today);
    const wk = [...Array(7)].map((_, i) => `<span>${DAYS[(i + s.weekStart) % 7].slice(0, 3)}</span>`).join('');
    const cells = [...Array(n)].map((_, i) => {
      const k = C.keyOf(year, month, i + 1);
      return `<button class="cell" data-day="${k}" ${k === today ? 'aria-current="date"' : ''} ${i ? '' : `style="grid-column-start:${C.lead(year, month, s.weekStart) + 1}"`}><i></i><b>${i + 1}</b><em aria-hidden="true"></em><u></u></button>`;
    }).join('');
    return bar(`${MONTHS[month]}${year === ty ? '' : ` <small>${year}</small>`}`, 'Previous month', 'Next month', year > ty && month === 11, C.keyOf(year, month, 1).slice(0, 7))
      + chips() + `<div class="wk" aria-hidden="true">${wk}</div><div class="grid">${cells}</div><div id="log"></div>`;
  },
  year() {
    const months = MONTHS.map((name, m) => {
      const n = C.daysIn(year, m), pre = C.keyOf(year, m, 1).slice(0, 7), lit = C.count(s, pre, filter).days, perfect = !filter && Array.from({ length: n }, (_, i) => C.keyOf(year, m, i + 1)).every(good);
      const cells = [...Array(n)].map((_, i) => {
        const k = C.keyOf(year, m, i + 1), look = lookOf(k);
        const cls = [k > today && 'fut', look, k === today && 'now'].filter(Boolean).join(' ');
        return `<i class="${cls}" style="${i ? '' : `grid-column-start:${C.lead(year, m, s.weekStart) + 1};`}${vars(k)}">${look === 'rest' ? 'R' : ''}</i>`;
      }).join('');
      return `<button class="mo ${perfect ? 'perfect' : ''}" data-month="${m}" aria-label="${name}, ${plural(lit, 'day')}"><header><span>${name.slice(0, 3)}</span><span>${lit || ''}</span></header><div class="mini">${cells}</div></button>`;
    }).join('');
    const st = C.stats(s, today, filter), c = C.count(s, String(year), filter);
    return bar(year, 'Previous year', 'Next year', year > C.parts(today)[0], year) + chips() + `<div class="yr">${months}</div>
      <dl class="sums">${filter ? '' : `<div><dt><i class="key ok"></i>Success days</dt><dd>${c.ok}</dd></div><div><dt><i class="key rest">R</i>Rest days</dt><dd>${c.rest}</dd></div><div><dt><i class="key fail"></i>Failed days</dt><dd>${c.fail}</dd></div>`}<div><dt>Streak right now</dt><dd>${plural(st.streak, 'day')}</dd></div><div><dt>Longest streak ever</dt><dd>${plural(st.best, 'day')}</dd></div>${filter ? '' : `<div><dt>Exercises done in ${year}</dt><dd>${c.total}</dd></div><div><dt>Most in one day in ${year}</dt><dd>${C.most(s, String(year))}</dd></div>`}</dl>`;
  },
  pick() {
    const all = [...GROUPS.flatMap(([, list]) => list.map(e => e[0])), ...s.custom.map(c => c.id)];
    const spare = all.some(id => !s.picks.includes(id) && !s.hidden.includes(id));
    const show = ids => ids.filter(id => !s.hidden.includes(id));
    const veil = id => `<button class="tile veil" data-veil="${esc(id)}" aria-pressed="${!s.hidden.includes(id)}">${icon(id)}<span>${esc(nameOf(id, s.custom))}</span>${EYE}</button>`;
    const tile = id => `<button class="tile" data-pick="${esc(id)}" aria-pressed="${s.picks.includes(id)}">${icon(id)}<span>${esc(nameOf(id, s.custom))}</span></button>`;
    const unused = s.custom.filter(c => !s.picks.includes(c.id) && !Object.values(s.days).some(d => d.d.includes(c.id)));
    if (hiding) return `<h1>Show or hide</h1><p class="lede">Tap an exercise to hide it or bring it back. Hiding also takes it off your daily list; past days keep it.</p>
      <div class="row"><button class="btn go" data-hiding="">Done</button><button class="btn" data-spare ${s.picks.length && spare ? '' : 'disabled'}>Hide all I haven’t picked</button></div>
      ${GROUPS.map(([g, list]) => `<section><h2>${g}</h2><div class="tiles">${list.map(e => veil(e[0])).join('')}</div></section>`).join('')}
      ${s.custom.length ? `<section><h2>Your own</h2><div class="tiles">${s.custom.map(c => veil(c.id)).join('')}</div></section>` : ''}`;
    const own = show(s.custom.map(c => c.id));
    return `<h1>${s.picks.length ? 'Your exercises' : 'Pick your exercises'}</h1><p class="lede">These are the ones you’ll mark off each day. Change them any time; past days stay as they are.</p>
      <button class="btn" data-hiding="1">Show or hide exercises${s.hidden.length ? ` (${s.hidden.length} hidden)` : ''}</button>
      ${GROUPS.map(([g, list]) => [g, show(list.map(e => e[0]))]).filter(([, ids]) => ids.length).map(([g, ids]) => `<section><h2>${g}</h2><div class="tiles">${ids.map(tile).join('')}</div></section>`).join('')}
      <section><h2>Your own</h2>${own.length ? `<div class="tiles" style="margin-bottom:10px">${own.map(tile).join('')}</div>` : ''}
      <form id="add"><input type="text" name="n" maxlength="30" placeholder="Name an exercise" aria-label="Name an exercise" autocomplete="off" enterkeyhint="done"><button class="btn">Add</button></form>
      ${unused.map(c => `<button class="drop" data-drop="${esc(c.id)}">Delete ${esc(c.name)}</button>`).join('')}</section>
      <button class="btn go wide" data-view="month">Start marking days</button>`;
  },
  settings() {
    return `<h1>Settings</h1>
      ${swatches('Success color', 'accent', 'fail')}${swatches('Failed color', 'fail', 'accent')}
      <section><h2>Week starts on</h2><div class="chips" style="margin-bottom:0">${[0, 1].map(d => `<button data-week="${d}" aria-pressed="${s.weekStart === d}">${DAYS[d]}</button>`).join('')}</div></section>
      <section><h2>Backup</h2><p>Your days are kept on this phone only. Save a backup file now and then, and before changing phones.</p><div class="row"><button class="btn" data-backup>Save a backup</button><button class="btn" data-restore>Restore a backup</button><input type="file" accept=".json,application/json" hidden></div></section>`;
  },
};
// What a square shows. Successes fill it; exercises alone fill it part way until the day is called.
function lookOf(k) {
  if (filter) return C.counts(s, k, filter) ? 'ok' : '';
  return C.status(s, k) || (C.done(s, k) ? 'part' : '');
}
const good = k => ['ok', 'rest'].includes(lookOf(k));
// Successes and rest days side by side in the same week join up.
function welds(k) {
  const next = C.shift(k, 1), [y, m, d] = C.parts(k);
  return next.slice(0, 7) === k.slice(0, 7) && new Date(y, m, d + 1).getDay() !== s.weekStart && good(k) && good(next);
}
const colorOf = k => ({ ok: `var(--s${filter ? 5 : C.shade(s, k)})`, rest: 'var(--rest)', fail: 'var(--f)', part: 'var(--part)' })[lookOf(k)] || 'var(--cell)';
const vars = k => `--c:${colorOf(k)};--n:${colorOf(C.shift(k, 1))};--l:${lookOf(k) === 'part' ? C.progress(s, k, today) : lookOf(k) ? 1 : 0};--g:${C.steps(s, k, today) || 1}`;
// The day to select when a month opens: today, else the day nearest to it.
function landOn() {
  const first = C.keyOf(year, month, 1);
  return today.startsWith(first.slice(0, 7)) ? today : first > today ? first : C.keyOf(year, month, C.daysIn(year, month));
}
function draw(top) {
  const scroll = $('.chips')?.scrollLeft;
  document.documentElement.style.setProperty('--a', (ACCENTS[s.accent] || ACCENTS.green)[1]);
  document.documentElement.style.setProperty('--f', (ACCENTS[s.fail] || ACCENTS.red)[1]);
  app.innerHTML = (view !== 'settings' ? installNote() : '') + views[view]();
  $$('#tabs button').forEach(b => b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (scroll && $('.chips')) $('.chips').scrollLeft = scroll;
  if (view === 'month') drawLog();
  paint();
  if (top) scrollTo(0, 0);
}
function drawLog() {
  const [y, m, d] = C.parts(sel), ids = [...new Set([...s.picks, ...(s.days[sel]?.d || [])])];
  $('#log').innerHTML = `<div class="day"><h2>${sel === today ? 'Today' : sel === C.shift(today, -1) ? 'Yesterday' : `${DAYS[new Date(y, m, d).getDay()].slice(0, 3)}, ${MONTHS[m].slice(0, 3)} ${d}`}</h2><p id="tally"></p></div>${sel > today ? '' : '<div id="prog" aria-hidden="true"></div>'}`
    + `<div class="calls" role="group" aria-label="How did the day go?">${sel > today ? '' : `<button data-judge="ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>Success</button>`}<button data-judge="rest"><b aria-hidden="true">R</b>Rest</button>${sel > today ? '' : `<button data-judge="fail"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>Failed</button>`}</div>`
    + (sel > today ? '<p class="ahead">This day is still ahead. You can plan it as a rest day.</p>' : ids.length ? `<div class="tiles">${ids.map(id => `<button class="tile" data-mark="${esc(id)}">${icon(id)}<span>${esc(nameOf(id, s.custom))}</span></button>`).join('')}</div>`
      : '<button class="btn go wide" data-view="pick" style="margin-top:4px">Pick your exercises</button>');
}
// Updates what is on screen in place, so fills can animate.
function paint() {
  for (const el of $$('[data-count]')) { const n = C.count(s, el.dataset.count, filter).days; el.innerHTML = `<span class="num">${n}</span> ${n === 1 ? 'day' : 'days'}`; }
  for (const el of $$('.cell')) {
    const k = el.dataset.day, look = lookOf(k), n = C.done(s, k), [y, m, d] = C.parts(k);
    for (const x of ['ok', 'rest', 'fail', 'part']) el.classList.toggle(x, look === x);
    el.classList.toggle('fut', k > today); el.classList.toggle('weld', welds(k));
    for (const v of vars(k).split(';')) { const i = v.indexOf(':'); el.style.setProperty(v.slice(0, i), v.slice(i + 1)); }
    $('em', el).textContent = look === 'rest' ? 'R' : '';
    $('u', el).style.width = filter || look === 'part' ? 0 : `${Math.min(n, 8) * 5 - (n ? 2 : 0)}px`;
    el.setAttribute('aria-pressed', k === sel);
    el.setAttribute('aria-label', `${DAYS[new Date(y, m, d).getDay()]}, ${MONTHS[m]} ${d}, ${[{ ok: 'success', rest: 'rest day', fail: 'failed' }[C.status(s, k)], n ? `${n} done` : ''].filter(Boolean).join(', ') || 'nothing marked'}`);
  }
  const day = s.days[sel], n = C.done(s, sel);
  for (const el of $$('[data-mark]')) el.setAttribute('aria-pressed', !!day?.d.includes(el.dataset.mark));
  for (const el of $$('[data-judge]')) el.setAttribute('aria-pressed', C.status(s, sel) === el.dataset.judge);
  if ($('#tally')) {
    const best = n > 2 && n > C.most(s, '', sel) && C.most(s, '', sel) > 0;
    const g = C.steps(s, sel, today), bar = $('#prog');
    $('#tally').textContent = sel > today || !g ? '' : `${n === g ? `All ${g}` : `${n} of ${g}`} done${best ? ', your best day' : ''}`;
    if (bar) {
      if (bar.children.length !== g) bar.innerHTML = '<i></i>'.repeat(g);
      [...bar.children].forEach((x, i) => x.classList.toggle('on', i < n));
    }
    const ready = n > 1 && n === g && !day?.s;
    $('[data-judge=ok]')?.classList.toggle('ready', ready);
    $('#tally').className = best ? 'done' : '';
  }
}

const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function burst(cell, n, reach) {
  if (!cell || calm.matches) return;
  const [cx, cy] = center(cell);
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span'), a = (i / n) * Math.PI * 2 + Math.random() * .4, r = reach * (.6 + Math.random() * .7);
    p.className = 'spark'; p.style.left = `${cx - 5}px`; p.style.top = `${cy - 5}px`; document.body.append(p);
    p.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${Math.random() * 300 - 150}deg) scale(.2)`, opacity: 0 }], { duration: 700 + Math.random() * 350, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => p.remove();
  }
}
const cellOf = k => $(`[data-day="${k}"]`);
function marked(k) {
  const n = C.done(s, k), before = C.most(s, '', k), all = n > 1 && n === C.steps(s, k, today), best = all || (n > 2 && before > 0 && n === before + 1);
  if (all) say(`All ${n} done!${C.status(s, k) ? '' : ' Tap Success to light it up.'}`);
  else if (best) say(`${n} in one day. Your best yet!`);
  navigator.vibrate?.(best ? [30, 50, 70] : 20);
  burst(cellOf(k), best ? 28 : 7, best ? 95 : 40);
}
// Calling the day a success is the big moment. It can also finish a week or a month.
function succeed(k) {
  const [y, m, d] = C.parts(k), n = C.daysIn(y, m), start = C.shift(k, -((new Date(y, m, d).getDay() - s.weekStart + 7) % 7));
  const called = x => ['ok', 'rest'].includes(C.status(s, x));
  const week = [...Array(7)].map((_, i) => C.shift(start, i)), wholeWeek = week.every(called);
  const wholeMonth = [...Array(n)].every((_, i) => called(C.keyOf(y, m, i + 1))), streak = C.stats(s, today).streak;
  say(wholeMonth ? `You completed ${MONTHS[m]}!` : wholeWeek ? 'Whole week complete!' : k === today && streak > 1 ? `Success! ${streak} in a row.` : 'Success!');
  navigator.vibrate?.(wholeMonth ? [40, 60, 40, 60, 120] : wholeWeek ? [30, 50, 70] : 40);
  const cell = cellOf(k);
  if (!cell || calm.matches) return;
  const [cx, cy] = center(cell);
  for (const el of wholeMonth ? $$('.cell') : wholeWeek ? $$('.cell').filter(c => week.includes(c.dataset.day)) : [cell]) {
    const [x, y2] = center(el);
    el.animate([{ transform: 'none' }, { transform: 'scale(1.22)', filter: 'brightness(1.35)', offset: .35 }, { transform: 'none' }], { duration: 620, delay: Math.hypot(x - cx, y2 - cy) * 1.6, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  burst(cell, wholeMonth ? 44 : wholeWeek ? 30 : 18, wholeMonth ? 130 : wholeWeek ? 95 : 70);
}
function slap(k) {
  navigator.vibrate?.(30);
  if (!calm.matches) $('em', cellOf(k))?.animate([{ transform: 'scale(2.6) rotate(-24deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.5,0,.2,1)' });
}

// iPhones keep home-screen apps' data separate from Safari's, so install comes first.
function installNote() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (!ios || standalone || sessionStorage.noInstall) return '';
  return `<div class="note">Add this to your Home Screen before you start: tap Share, then Add to Home Screen, and open it from there. Days marked here in Safari don’t carry over.<button data-hide>Hide this</button></div>`;
}

function step(n) {
  const last = C.parts(today)[0] + 1; // far enough ahead to plan rest days
  if (view === 'year') { if (year + n > last) return; year += n; }
  else {
    const d = new Date(year, month + n, 1);
    if (d.getFullYear() > last) return;
    year = d.getFullYear(); month = d.getMonth();
  }
  sel = landOn();
  draw();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const v = b.dataset;
  if (v.view) {
    if (v.view === 'month' && view === 'month') { [year, month] = C.parts(today); sel = today; }
    view = v.view; hiding = false; draw(true);
  } else if (v.step) step(+v.step);
  else if ('filter' in v) { filter = v.filter || null; if (view === 'year') draw(); else { $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); } }
  else if (v.day) { sel = v.day; drawLog(); paint(); }
  else if (v.month) { month = +v.month; sel = landOn(); view = 'month'; draw(true); }
  else if (v.mark) {
    const on = C.toggle(s, sel, v.mark); save();
    navigator.storage?.persist?.();
    if (s.picks.includes(v.mark) || s.days[sel]?.d.includes(v.mark)) paint(); else { drawLog(); paint(); }
    if (on) marked(sel);
  }
  else if (v.pick) { const on = !s.picks.includes(v.pick); C.setPick(s, v.pick, on); if (!on && filter === v.pick) filter = null; b.setAttribute('aria-pressed', on); save(); paint(); }
  else if ('hiding' in v) { hiding = !!v.hiding; draw(true); }
  else if (v.veil) { const hide = !s.hidden.includes(v.veil); C.setHidden(s, v.veil, hide); if (hide && filter === v.veil) filter = null; b.setAttribute('aria-pressed', !hide); $('[data-spare]').disabled = !s.picks.length; save(); }
  else if ('spare' in v) {
    const ids = $$('[data-veil]').map(x => x.dataset.veil).filter(id => !s.picks.includes(id) && !s.hidden.includes(id));
    ids.forEach(id => C.setHidden(s, id, true)); hiding = false; save(); draw(true); say(`${plural(ids.length, 'exercise')} hidden`);
  }
  else if (v.drop) { s.hidden = s.hidden.filter(x => x !== v.drop); s.custom = s.custom.filter(c => c.id !== v.drop); save(); draw(); }
  else if (v.judge) {
    const now = C.judge(s, sel, v.judge); save(); paint();
    $('#say').classList.remove('on');
    if (now === 'ok') succeed(sel);
    if (now === 'rest') { slap(sel); say(sel > today ? 'Rest day planned.' : 'Rest day. Your streak is safe.'); }
  }
  else if (v.fail) { s.fail = v.fail; save(); draw(); }
  else if (v.accent) { s.accent = v.accent; save(); draw(); }
  else if (v.week) { s.weekStart = +v.week; save(); draw(); }
  else if ('hide' in v) { sessionStorage.noInstall = 1; draw(); }
  else if ('backup' in v) backup();
  else if ('restore' in v) $('input[type=file]').click();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const name = e.target.n.value.trim(); if (!name) return e.target.n.focus();
  const id = `c-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  s.custom.push({ id, name }); C.setPick(s, id, true); save();
  const y = scrollY; draw(); scrollTo(0, y); say(`${name} added`);
});
document.addEventListener('change', async e => {
  if (e.target.type !== 'file' || !e.target.files[0]) return;
  try {
    const theirs = C.clean(JSON.parse(await e.target.files[0].text())), before = Object.keys(s.days).length;
    s = C.merge(s, theirs); save(); draw();
    say(`Backup restored. ${plural(Object.keys(s.days).length - before, 'day')} added.`);
  } catch { say('That file isn’t a DailyMaxxing backup. Choose the .json file you saved.'); e.target.value = ''; }
});
async function backup() {
  const file = new File([JSON.stringify(s)], `dailymaxxing-backup-${today}.json`, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

let touch = null;
app.addEventListener('touchstart', e => { touch = e.target.closest('.grid,.yr') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
app.addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1];
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) step(dx > 0 ? -1 : 1);
});
// Left open overnight: move on to the new day.
function rollover() {
  const now = C.todayKey(); if (now === today) return;
  if (sel === today) { sel = now; [year, month] = C.parts(now); }
  today = now; draw();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) rollover(); });
setInterval(rollover, 30000);
// Another open copy saved something: use the newer data instead of overwriting it.
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { s = load(); draw(); } });

draw();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
