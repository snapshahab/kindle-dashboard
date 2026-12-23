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
const view = (s) => ({ tasks: s.tasks, habits: s.habits, count: s.count, asr: s.asr, hj: s.hj || 0, hasCal: !!s.cal,
  book: s.book || null, shelf: s.shelf || [], list: s.list || [], hasFamily: !!s.fcode, role: 'owner' });
const familyView = (s) => ({ role: 'family', list: s.list || [] });
const roleOf = (cookies, s) => { const c = cookieOf(cookies); return !c ? '' : same(c, s.session) ? 'owner' : s.fsession && same(c, s.fsession) ? 'family' : ''; };
const today = () => new Date(Date.now() + 198e5).toISOString().slice(0, 10);
const int = (v, lo, hi) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : lo);
const ok = (state, cookie, role) => ({ status: 200, body: role === 'family' ? familyView(state) : view(state), cookie });
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));
const line = (v, n) => String(v).replace(/\s+/g, ' ').trim().slice(0, n);

// store.read() -> {state, etag} | null ; store.write(state, etag|null) throws {conflict:true}
export async function handle(store, { method, cookies, csrf, body }) {
  if (method === 'GET') {
    // Strangers are turned away before storage is touched, so they cannot use up the free quota.
    if (!cookieOf(cookies)) return { status: 401, body: { need: 'login' } };
    const cur = await store.read();
    if (!cur) return { status: 401, body: { need: 'setup' } };
    const role = roleOf(cookies, cur.state);
    if (role === 'family') return ok(cur.state, undefined, role);
    return role ? { ...ok(cur.state), state: cur.state } : { status: 401, body: { need: 'login' } };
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
    if (code && code.length <= 100 && s.fcode && same(hash(code, s.fsalt), s.fcode)) {
      const r = ok(s, setCookie(s.fsession), 'family');
      if (s.fails) { s.fails = 0; r.save = s; }
      return r;
    }
    s.fails += 1;
    if (s.fails >= MAX_FAILS) { s.fails = 0; s.lockedUntil = Date.now() + LOCK_MS; }
    return { status: 401, body: { error: 'Wrong code' }, save: s };
  }
  const role = roleOf(cookies, s);
  if (!role) return { status: 401, body: { need: 'login' } };
  // The shared list is the only thing a family login may touch.
  if (b.action === 'list') {
    s.list = s.list || [];
    if (typeof b.add === 'string') {
      const t = line(b.add, 80);
      if (!t) return { status: 400, body: { error: 'Write something first' } };
      if (s.list.length >= 40) return { status: 400, body: { error: 'The list is full. Clear ticked items first.' } };
      s.lid = (s.lid || 0) + 1;
      s.list.push({ id: s.lid, t, k: b.k === 'chore' ? 'chore' : 'shop', d: false });
    } else if (b.clear === true) s.list = s.list.filter((x) => !x.d);
    else {
      const x = s.list.find((y) => y.id === b.id);
      if (x) x.d = !!b.d;
    }
    return { ...ok(s, undefined, role), save: s };
  }
  if (role !== 'owner') return { status: 403, body: { error: 'Only the owner can change that' } };
  if (b.action === 'book') {
    const t = line(b.t || '', 60), n = int(b.n, 0, 9999);
    if (!t || !n) return { status: 400, body: { error: 'Add a title and how many pages it has' } };
    const old = s.book && s.book.t === t ? s.book : null;
    s.book = { t, n, p: int(b.p, 0, n), g: int(b.g, 1, 500), log: (s.book && s.book.log) || {}, from: old ? old.from : today() };
    return { ...ok(s), save: s };
  }
  if (b.action === 'read' && s.book) {
    const k = today(), p = int(b.p, 0, s.book.n);
    const done = Math.max(0, (s.book.log[k] || 0) + p - s.book.p);
    if (done) s.book.log[k] = done; else delete s.book.log[k];
    s.book.log = Object.fromEntries(Object.entries(s.book.log).sort().slice(-120));
    s.book.p = p;
    return { ...ok(s), save: s };
  }
  if (b.action === 'finish' && s.book) {
    s.shelf = [{ t: s.book.t, n: s.book.n, d: today() }, ...(s.shelf || [])].slice(0, 60);
    s.book = { t: '', n: 0, p: 0, g: s.book.g, log: s.book.log, from: '' };
    return { ...ok(s), save: s };
  }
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
    const fam = typeof b.family === 'string' ? b.family.trim().toLowerCase() : '';
    if (fam === 'remove') { s.fcode = s.fsalt = s.fsession = ''; } else if (fam) {
      if (fam.length < 8 || fam.length > 100) return { status: 400, body: { error: 'The family code needs at least 8 characters' } };
      if (same(hash(fam, s.salt), s.code)) return { status: 400, body: { error: 'Pick a family code that is different from yours' } };
      s.fsalt = randomBytes(16).toString('hex'); s.fcode = hash(fam, s.fsalt); s.fsession = randomBytes(32).toString('hex');
    }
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
