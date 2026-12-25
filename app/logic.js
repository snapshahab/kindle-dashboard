// Core logic, kept separate from storage so it can be tested locally.
import { calendarUrl } from './extras.js';
import { mark } from './learn.js';
import { moodOf, moodSays, pairSays } from './draw.js';
import * as webpush from 'web-push';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// Only the real push services: the server must never be talked into calling other addresses.
const pushOk = (v) => {
  try {
    const u = new URL(v.endpoint), k = v.keys;
    return u.protocol === 'https:' && !u.port && v.endpoint.length < 1000 && /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(u.hostname) && /^[\w-]{80,100}={0,2}$/.test(k.p256dh) && /^[\w-]{20,30}={0,2}$/.test(k.auth);
  } catch { return false; }
};
const YEAR = 31536000, MAX_FAILS = 10, LOCK_MS = 15 * 60 * 1000;
const hash = (code, salt) => scryptSync(code, salt, 32).toString('hex');
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const cookieOf = (h) => ((h || '').match(/(?:^|; ?)kd=([a-f0-9]{64})/) || [])[1] || '';
const setCookie = (s) =>
  `kd=${s}; Path=/; Max-Age=${YEAR}; Expires=${new Date(Date.now() + YEAR * 1000).toUTCString()}; HttpOnly; Secure; SameSite=Lax`;
const IST = () => new Date(Date.now() + 198e5).toISOString().slice(0, 10);
const MOODS = ['happy', 'excited', 'loved', 'missing', 'hug', 'call', 'silly', 'sleepy', 'tired', 'busy', 'hungry', 'sad', 'grumpy', 'sick'];
const love = (s) => {
  const l = s.love || {}, n = (h) => (h && h.d === IST() ? h.n : 0);
  return { name: l.name || '', note: l.note || '', reply: l.reply || '', items: l.items || [], fresh: !!l.fresh, her: n(l.her), him: n(l.him),
    met: l.met || '', next: l.next || '', dh: l.dh || '', dm: l.dm || '', mh: l.mh || null, mm: l.mm || null };
};
const DOING = ['busy', 'work', 'drive', 'pray', 'family', 'eat', 'gym', 'sleep'];
// A status set by hand. An open-ended one hides its end time, but still runs out after 12 hours.
export const busyNow = (s) => (s.busy && s.busy.until > Date.now() ? { what: s.busy.what, until: s.busy.open ? 0 : s.busy.until } : null);
// The calendar link is a secret, so only say whether one is set.
const view = (s) => ({ tasks: s.tasks, habits: s.habits, count: s.count, asr: s.asr, hj: s.hj || 0, hasCal: !!s.cal,
  list: s.list || [], hasFamily: !!s.fcode, hasLove: !!s.lcode, share: s.share !== false, love: love(s), busy: busyNow(s), pushKey: (s.push && s.push.pub) || '', role: 'owner' });
const loveView = (s) => ({ role: 'love', love: love(s), pushKey: (s.push && s.push.pub) || '', lock: s.lock || '', lockNote: s.love?.lockNote !== false });
const familyView = (s) => ({ role: 'family', list: s.list || [] });
const roleOf = (cookies, s) => { const c = cookieOf(cookies); return !c ? '' : same(c, s.session) ? 'owner' : s.fsession && same(c, s.fsession) ? 'family' : s.lsession && same(c, s.lsession) ? 'love' : ''; };
const ok = (state, cookie, role) => ({ status: 200, body: role === 'family' ? familyView(state) : role === 'love' ? loveView(state) : view(state), cookie });
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));
const line = (v, n) => String(v).replace(/\s+/g, ' ').trim().slice(0, n);

// store.read() -> {state, etag} | null ; store.write(state, etag|null) throws {conflict:true}
// Saves the small calendar copy, unless the link was changed meanwhile.
export async function keepCalendar(store, url, cache) {
  for (let i = 0; i < 3; i++) {
    const cur = await store.read(true);
    if (!cur || cur.state.cal !== url) return;
    try { return await store.write({ ...cur.state, calCache: cache }, cur.etag); } catch (e) { if (!e.conflict) throw e; }
  }
}

export async function handle(store, { method, cookies, csrf, body }) {
  if (method === 'GET') {
    // Strangers are turned away before storage is touched, so they cannot use up the free quota.
    if (!cookieOf(cookies)) return { status: 401, body: { need: 'login' } };
    const cur = await store.read();
    if (!cur) return { status: 401, body: { need: 'setup' } };
    const role = roleOf(cookies, cur.state);
    if (role === 'family') return ok(cur.state, undefined, role);
    if (role === 'love') return { ...ok(cur.state, undefined, role), loveState: cur.state };
    return role ? { ...ok(cur.state), state: cur.state } : { status: 401, body: { need: 'login' } };
  }
  if (method !== 'POST') return { status: 405, body: {} };
  if (!csrf) return { status: 403, body: { error: 'Refused' } };
  if (body?.action !== 'setup' && body?.action !== 'login' && !cookieOf(cookies)) return { status: 401, body: { need: 'login' } };
  for (let i = 0; i < 4; i++) {
    const cur = await store.read(true);
    const r = step(cur, cookies, body || {});
    if (r.learn) { r.learnState = r.save || cur.state; delete r.learn; }
    if (!r.save) return r;
    try { await store.write(r.save, cur ? cur.etag : null); if (r.notify) r.push = r.save.push; delete r.save; return r; }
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
    const guest = !code || code.length > 100 ? '' : s.fcode && same(hash(code, s.fsalt), s.fcode) ? 'family' : s.lcode && same(hash(code, s.lsalt), s.lcode) ? 'love' : '';
    if (guest) {
      const r = ok(s, setCookie(guest === 'love' ? s.lsession : s.fsession), guest);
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
  if (b.action === 'list' && role !== 'love') {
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
  // Alerts and the lock screen link are set up from the phone that wants them.
  if (b.action === 'push' && role !== 'family') {
    const P = (s.push = s.push || {});
    if (!P.pub) { const k = webpush.generateVAPIDKeys(); P.pub = k.publicKey; P.priv = k.privateKey; }
    P.subs = P.subs || [];
    if (b.off) P.subs = P.subs.filter((x) => x.sub.endpoint !== b.off);
    if (b.sub) {
      if (!pushOk(b.sub)) return { status: 400, body: { error: 'This browser cannot get alerts' } };
      const sub = { endpoint: b.sub.endpoint, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } };
      P.subs = P.subs.filter((x) => x.sub.endpoint !== sub.endpoint).concat({ role, sub }).slice(-8);
      return { ...ok(s, undefined, role), save: s, notify: { only: sub.endpoint, title: 'Alerts are on', body: 'You will see little things from each other here.', tag: 'setup' } };
    }
    return { ...ok(s, undefined, role), save: s };
  }
  if (b.action === 'lock' && role === 'love') {
    s.love = s.love || {};
    if (typeof b.note === 'boolean') s.love.lockNote = b.note;
    if (b.make === true) s.lock = randomBytes(16).toString('hex');
    if (b.off === true) s.lock = '';
    return { ...ok(s, undefined, role), save: s };
  }
  // Notes between the two of them. She adds reminders; either can tick them off.
  if (b.action === 'love' && role !== 'family') {
    const l = (s.love = s.love || {}), her = role === 'love', nm = line(l.name || 'Your person', 20), who = her ? nm.charAt(0).toUpperCase() + nm.slice(1) : 'He';
    let say = null;
    l.items = l.items || [];
    if (typeof b.add === 'string') {
      const t = line(b.add, 100);
      if (!t) return { status: 400, body: { error: 'Write something first' } };
      if (b.due && !isDate(b.due)) return { status: 400, body: { error: 'Write the date like 31-01-2027' } };
      if (l.items.length >= 30) return { status: 400, body: { error: 'That is a lot to remember! Clear the finished ones first.' } };
      l.id = (l.id || 0) + 1;
      l.items.push({ id: l.id, t, due: b.due || '', d: false });
      if (her) say = { title: `${who} wants you to remember`, body: t, tag: 'add' + l.id };
      if (her) l.fresh = true;
    } else if (typeof b.note === 'string') {
      l[her ? 'note' : 'reply'] = line(b.note, 120);
      if (her && l.note) l.fresh = true;
      if (b.note.trim()) say = { title: her ? `A note from ${who}` : 'He left you a note', body: line(b.note, 120), tag: 'note' };
    } else if (typeof b.mood === 'string') {
      if (!MOODS.includes(b.mood)) return { status: 400, body: { error: 'Unknown mood' } };
      const now = { m: b.mood, at: Date.now() };
      l[her ? 'mh' : 'mm'] = now;
      say = { title: `${who} ${moodSays(now)}`, body: pairSays(moodOf(l.mm), moodOf(l.mh)), tag: 'mood' };
    } else if (typeof b.doodle === 'string') {
      // Strokes only: a pen size, then base-36 points. Nothing here can carry markup.
      if (b.doodle.length > 12000 || !/^(?:[12](?:[0-9a-z]{4})+(?:;|$))*$/.test(b.doodle)) return { status: 400, body: { error: 'That drawing is too detailed. Undo a few lines.' } };
      l[her ? 'dh' : 'dm'] = b.doodle;
      if (her && b.doodle) l.fresh = true;
      if (b.doodle) say = { title: `${who} drew you something`, body: 'Tap to see it', tag: 'doodle' };
    } else if (typeof b.met === 'string' && typeof b.next === 'string') {
      if ((b.met && !isDate(b.met)) || (b.next && !isDate(b.next))) return { status: 400, body: { error: 'Write the date like 31-01-2027' } };
      l.met = b.met; l.next = b.next;
    } else if (b.heart === true) {
      const k = her ? 'her' : 'him', h = l[k] && l[k].d === IST() ? l[k] : { d: IST(), n: 0 };
      if (h.n >= 99) return ok(s, undefined, role);
      h.n += 1;
      // One buzz for a burst of hearts, not one for each.
      if (Date.now() - (h.at || 0) > 6e4) { h.at = Date.now(); say = { title: `${who} sent you a heart`, body: h.n > 1 ? `That is ${h.n} today` : 'Send one back?', tag: 'heart' }; }
      l[k] = h;
    } else if (b.clear === true) l.items = l.items.filter((x) => !x.d);
    else if (b.seen === true) { if (her || !l.fresh) return ok(s, undefined, role); l.fresh = false; }
    else { const x = l.items.find((y) => y.id === b.id); if (!x) return ok(s, undefined, role); x.d = !!b.d; }
    return { ...ok(s, undefined, role), save: s, notify: say && { to: her ? 'owner' : 'love', ...say } };
  }
  if (role !== 'owner') return { status: 403, body: { error: 'Only the owner can change that' } };
  if (b.action === 'task' && [0, 1, 2].includes(b.i)) {
    if (typeof b.t === 'string') s.tasks[b.i].t = b.t.trim().slice(0, 120);
    if (typeof b.d === 'boolean') s.tasks[b.i].d = b.d;
    return { ...ok(s), save: s };
  }
  if (b.action === 'learn') {
    const done = mark(s, b.k, b.id, b.know === true);
    if (done === null) return { status: 400, body: { error: 'Bad request' } };
    return done ? { ...ok(s), save: s, learn: true } : { ...ok(s), learn: true };
  }
  if (b.action === 'busy') {
    const n = Number(b.mins);
    if (![0, 30, 60, 120, 240, -1].includes(n) || !DOING.includes(b.what || 'busy')) return { status: 400, body: { error: 'Pick one of the choices' } };
    s.busy = n ? { what: b.what || 'busy', until: Date.now() + (n < 0 ? 720 : n) * 6e4, open: n < 0 } : null;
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
      if (u !== s.cal) delete s.calCache;
      s.cal = u;
    }
    if (b.countDate && !isDate(b.countDate)) return { status: 400, body: { error: 'Write the date like 31-01-2027' } };
    const taken = (c, skip) => same(hash(c, s.salt), s.code) || (skip !== 'f' && s.fcode && same(hash(c, s.fsalt), s.fcode)) || (skip !== 'l' && s.lcode && same(hash(c, s.lsalt), s.lcode));
    const hers = typeof b.loveCode === 'string' ? b.loveCode.trim().toLowerCase() : '';
    if (hers === 'remove') { s.lcode = s.lsalt = s.lsession = s.lock = ''; if (s.push) s.push.subs = (s.push.subs || []).filter((x) => x.role !== 'love'); } else if (hers) {
      if (hers.length < 8 || hers.length > 100) return { status: 400, body: { error: 'Her code needs at least 8 characters' } };
      if (taken(hers, 'l')) return { status: 400, body: { error: 'Her code must be different from the other codes' } };
      s.lsalt = randomBytes(16).toString('hex'); s.lcode = hash(hers, s.lsalt); s.lsession = randomBytes(32).toString('hex');
    }
    if (typeof b.loveName === 'string') (s.love = s.love || {}).name = line(b.loveName, 20);
    const fam = typeof b.family === 'string' ? b.family.trim().toLowerCase() : '';
    if (fam === 'remove') { s.fcode = s.fsalt = s.fsession = ''; } else if (fam) {
      if (fam.length < 8 || fam.length > 100) return { status: 400, body: { error: 'The family code needs at least 8 characters' } };
      if (taken(fam, 'f')) return { status: 400, body: { error: 'The family code must be different from the other codes' } };
      s.fsalt = randomBytes(16).toString('hex'); s.fcode = hash(fam, s.fsalt); s.fsession = randomBytes(32).toString('hex');
    }
    s.count = { t: line(b.countName || '', 40), d: b.countDate || '' };
    s.asr = b.asr === 'early' ? 'early' : 'late';
    if (typeof b.share === 'boolean') s.share = b.share;
    s.hj = [-1, 1].includes(b.hj) ? b.hj : 0;
    if (Array.isArray(b.habits)) s.habits.forEach((h, i) => {
      const n = line(b.habits[i] || '', 24);
      if (n !== h.n) { if (!n || !h.n) h.days = []; h.n = n; }
    });
    return { ...ok(s), save: s };
  }
  return { status: 400, body: { error: 'Bad request' } };
}
