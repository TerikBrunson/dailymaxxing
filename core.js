// Data rules, no page access. Tested by test/core.test.mjs.
// state.days["2026-12-21"] = { d: [exercise ids done], s: "ok" | "rest" | "fail", or no s until she calls the day,
//   g: how many exercises were on her list that day }
export const pad = n => String(n).padStart(2, '0');
export const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const todayKey = (now = new Date()) => keyOf(now.getFullYear(), now.getMonth(), now.getDate());
export const parts = key => { const [y, m, d] = key.split('-').map(Number); return [y, m - 1, d]; };
export const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
export const shift = (key, n) => { const [y, m, d] = parts(key); return todayKey(new Date(y, m, d + n)); };
export const lead = (y, m, weekStart) => (new Date(y, m, 1).getDay() - weekStart + 7) % 7;

export const fresh = () => ({ v: 2, picks: [], hidden: [], custom: [], days: {}, accent: 'green', fail: 'red', weekStart: 0 });

export function toggle(s, key, id) {
  const day = s.days[key] || (s.days[key] = { d: [] });
  day.g ||= listed(s, key);
  const on = !day.d.includes(id);
  day.d = on ? [...day.d, id] : day.d.filter(x => x !== id);
  if (!day.d.length && !day.s) delete s.days[key];
  return on;
}
// The daily list is the progress bar: every exercise on it is one equal step.
const listed = (s, key) => new Set([...s.picks, ...(s.days[key]?.d || [])]).size;
export const steps = (s, key, today) => key === today ? listed(s, key) : Math.max(s.days[key]?.g || s.picks.length, done(s, key));
export const progress = (s, key, today) => done(s, key) / Math.max(1, steps(s, key, today));
// Today follows changes to her list. Earlier days keep the length they had.
export function syncToday(s, today) { if (s.days[today]?.d.length) s.days[today].g = listed(s, today); }
export const status = (s, key) => s.days[key]?.s;
// Choosing the same verdict again takes it back.
export function judge(s, key, verdict) {
  const day = s.days[key] || (s.days[key] = { d: [] });
  if (day.s === verdict) delete day.s; else day.s = verdict;
  if (!day.d.length && !day.s) delete s.days[key];
  return status(s, key);
}

export function setPick(s, id, on) {
  s.picks = on ? [...s.picks.filter(x => x !== id), id] : s.picks.filter(x => x !== id);
  if (on) s.hidden = s.hidden.filter(x => x !== id);
}
// Hidden exercises leave the Exercises screen and the daily list. Days they were done on keep them.
export function setHidden(s, id, on) {
  s.hidden = s.hidden.filter(x => x !== id);
  if (on) { s.hidden.push(id); setPick(s, id, false); }
}

export const TOP = 6;
export const done = (s, key) => s.days[key]?.d.length || 0;
// Success days get brighter with more exercises, up to TOP.
export const shade = (s, key) => Math.max(1, Math.min(TOP, done(s, key)));
// A day counts when she called it a success, or did something and has not called it yet.
// With a filter, only that exercise matters.
export const counts = (s, key, filter) => filter ? !!s.days[key]?.d.includes(filter)
  : status(s, key) === 'ok' || (!status(s, key) && done(s, key) > 0);
// Most exercises in one day, leaving out one day so it can be compared with the rest.
export const most = (s, prefix = '', except) => Math.max(0, ...Object.keys(s.days).filter(k => k !== except && k.startsWith(prefix)).map(k => done(s, k)));

// Rest days hold a streak together without adding to it. Failed and empty days end it.
export function stats(s, today, filter) {
  let best = 0, run = 0, prev = null;
  for (const k of Object.keys(s.days).sort()) {
    const yes = counts(s, k, filter);
    if (!yes && status(s, k) !== 'rest') continue;
    if (prev && shift(prev, 1) !== k) run = 0;
    if (yes) run++;
    best = Math.max(best, run); prev = k;
  }
  let streak = 0;
  for (let k = today; ; k = shift(k, -1)) {
    if (counts(s, k, filter)) streak++;
    // An unfinished today does not end the streak yet.
    else if (status(s, k) !== 'rest' && !(k === today && status(s, k) !== 'fail')) break;
  }
  return { streak, best };
}
export function count(s, prefix, filter) {
  const out = { days: 0, total: 0, ok: 0, rest: 0, fail: 0 };
  for (const k in s.days) if (k.startsWith(prefix)) {
    if (counts(s, k, filter)) out.days++;
    if (status(s, k)) out[status(s, k)]++;
    out.total += done(s, k);
  }
  return out;
}

const validKey = k => /^\d{4}-\d\d-\d\d$/.test(k) && shift(k, 0) === k;
const strings = a => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && x))] : [];
export function clean(raw) {
  if (!raw || typeof raw !== 'object' || !raw.days || typeof raw.days !== 'object') throw new Error('not a DailyMaxxing file');
  const s = fresh();
  s.picks = strings(raw.picks);
  s.hidden = strings(raw.hidden).filter(x => !s.picks.includes(x));
  s.custom = (Array.isArray(raw.custom) ? raw.custom : [])
    .filter(c => c && typeof c.id === 'string' && typeof c.name === 'string')
    .map(c => ({ id: c.id, name: c.name.slice(0, 30) }));
  if (typeof raw.accent === 'string' && raw.v >= 2) s.accent = raw.accent;
  if (typeof raw.fail === 'string') s.fail = raw.fail;
  s.weekStart = raw.weekStart === 1 ? 1 : 0;
  for (const [k, v] of Object.entries(raw.days)) {
    const d = strings(v?.d);
    const verdict = ['ok', 'rest', 'fail'].includes(v?.s) && v.s;
    if (validKey(k) && (d.length || verdict)) {
      s.days[k] = verdict ? { d, s: verdict } : { d };
      if (raw.v >= 2 && d.length && v.g >= 1) s.days[k].g = Math.floor(v.g);
    }
  }
  return s;
}
// Restoring a backup only ever adds. Nothing already on the phone is removed.
export function merge(mine, theirs) {
  const out = structuredClone(mine);
  const wasEmpty = !mine.picks.length && !Object.keys(mine.days).length;
  if (wasEmpty) { out.accent = theirs.accent; out.fail = theirs.fail; out.weekStart = theirs.weekStart; }
  out.picks = [...new Set([...mine.picks, ...theirs.picks])];
  out.hidden = (wasEmpty ? theirs : mine).hidden.filter(x => !out.picks.includes(x));
  for (const c of theirs.custom) if (!out.custom.some(x => x.id === c.id)) out.custom.push(c);
  for (const [k, v] of Object.entries(theirs.days)) {
    const m = out.days[k];
    if (!m) { out.days[k] = structuredClone(v); continue; }
    m.d = [...new Set([...m.d, ...v.d])];
    if (!m.s && v.s) m.s = v.s;
  }
  return out;
}
