// Core logic, kept separate from storage so it can be tested locally.
import { calendarUrl } from './extras.js';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const YEAR = 31536000, MAX_FAILS = 10, LOCK_MS = 15 * 60 * 1000;
const hash = (code, salt) => scryptSync(code, salt, 32).toString('hex');
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const cookieOf = (h) => ((h || '').match(/(?:^|; ?)kd=([a-f0-9]{64})/) || [])[1] || '';
const setCookie = (s) =>
  `kd=${s}; Path=/; Max-Age=${YEAR}; Expires=${new Date(Date.now() + YEAR * 1000).toUTCString()}; HttpOnly; Secure; SameSite=Lax`;
// The calendar link is a secret, so only say whether one is set.
const view = (s) => ({ tasks: s.tasks, habits: s.habits, count: s.count, asr: s.asr, hj: s.hj || 0, hasCal: !!s.cal });
const ok = (state, cookie) => ({ status: 200, body: view(state), cookie });
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));
const line = (v, n) => String(v).replace(/\s+/g, ' ').trim().slice(0, n);

// store.read() -> {state, etag} | null ; store.write(state, etag|null) throws {conflict:true}
export async function handle(store, { method, cookies, csrf, body }) {
  if (method === 'GET') {
    // Strangers are turned away before storage is touched, so they cannot use up the free quota.
    if (!cookieOf(cookies)) return { status: 401, body: { need: 'login' } };
    const cur = await store.read();
    if (!cur) return { status: 401, body: { need: 'setup' } };
    return same(cookieOf(cookies), cur.state.session) ? { ...ok(cur.state), state: cur.state } : { status: 401, body: { need: 'login' } };
  }
  if (method !== 'POST') return { status: 405, body: {} };
  if (!csrf) return { status: 403, body: { error: 'Refused' } };
  if (body?.action !== 'setup' && body?.action !== 'login' && !cookieOf(cookies)) return { status: 401, body: { need: 'login' } };
  for (let i = 0; i < 4; i++) {
    const cur = await store.read();
    const r = step(cur, cookies, body || {});
    if (!r.save) return r;
    try { await store.write(r.save, cur ? cur.etag : null); delete r.save; return r; }
    catch (e) { if (!e.conflict) throw e; }
  }
  return { status: 409, body: { error: 'Busy, please try again' } };
}

function step(cur, cookies, b) {
  const code = typeof b.code === 'string' ? b.code.trim().toLowerCase() : '';
  if (b.action === 'setup') {
    if (cur) return { status: 409, body: { need: 'login', error: 'Already set up' } };
    if (code.length < 8 || code.length > 100) return { status: 400, body: { error: 'Use at least 8 characters' } };
    const salt = randomBytes(16).toString('hex');
    const s = { salt, code: hash(code, salt), session: randomBytes(32).toString('hex'), fails: 0, lockedUntil: 0,
      asr: 'late', cal: '', count: { t: '', d: '' }, habits: [0, 1, 2, 3].map(() => ({ n: '', days: [] })),
      tasks: [0, 1, 2].map(() => ({ t: '', d: false })) };
    return { ...ok(s, setCookie(s.session)), save: s };
  }
  if (!cur) return { status: 401, body: { need: 'setup' } };
  const s = structuredClone(cur.state);
  if (b.action === 'login') {
    if (Date.now() < s.lockedUntil) return { status: 429, body: { error: 'Too many tries. Wait 15 minutes.' } };
    if (code && code.length <= 100 && same(hash(code, s.salt), s.code)) {
      const r = ok(s, setCookie(s.session));
      if (s.fails) { s.fails = 0; r.save = s; }
      return r;
    }
    s.fails += 1;
    if (s.fails >= MAX_FAILS) { s.fails = 0; s.lockedUntil = Date.now() + LOCK_MS; }
    return { status: 401, body: { error: 'Wrong code' }, save: s };
  }
  if (!same(cookieOf(cookies), s.session)) return { status: 401, body: { need: 'login' } };
  if (b.action === 'task' && [0, 1, 2].includes(b.i)) {
    if (typeof b.t === 'string') s.tasks[b.i].t = b.t.trim().slice(0, 120);
    if (typeof b.d === 'boolean') s.tasks[b.i].d = b.d;
    return { ...ok(s), save: s };
  }
  if (b.action === 'habit' && [0, 1, 2, 3].includes(b.i) && isDate(b.day) && Math.abs(Date.now() - Date.parse(b.day)) < 9 * 864e5) {
    const h = s.habits[b.i], days = h.days.filter((d) => d !== b.day);
    if (b.on) days.push(b.day);
    h.days = days.sort().slice(-400);
    return { ...ok(s), save: s };
  }
  if (b.action === 'settings') {
    if (typeof b.cal === 'string' && b.cal.trim()) {
      const u = b.cal.trim() === 'remove' ? '' : calendarUrl(b.cal);
      if (u === null) return { status: 400, body: { error: 'That is not a Google, Outlook or iCloud calendar link' } };
      s.cal = u;
    }
    if (b.countDate && !isDate(b.countDate)) return { status: 400, body: { error: 'Write the date like 2027-01-31' } };
    s.count = { t: line(b.countName || '', 40), d: b.countDate || '' };
    s.asr = b.asr === 'early' ? 'early' : 'late';
    s.hj = [-1, 1].includes(b.hj) ? b.hj : 0;
    if (Array.isArray(b.habits)) s.habits.forEach((h, i) => {
      const n = line(b.habits[i] || '', 24);
      if (n !== h.n) { if (!n || !h.n) h.days = []; h.n = n; }
    });
    return { ...ok(s), save: s };
  }
  return { status: 400, body: { error: 'Bad request' } };
}
