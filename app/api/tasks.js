import { store } from '../store.js';
import { waitUntil } from '@vercel/functions';
import { handle, keepCalendar } from '../logic.js';
import { extras, freeFor } from '../extras.js';
import { announce } from '../push.js';
import { learnNow } from '../learn.js';

// Rough per-visitor limit on requests without a login cookie.
const hits = new Map();
const flood = (ip) => {
  const now = Date.now(), h = (hits.get(ip) || []).filter((t) => now - t < 6e5);
  h.push(now); if (hits.size > 5000) hits.clear(); hits.set(ip, h);
  return h.length > 20;
};

// Setup check: says only whether storage works. One read per server start, so it cannot use up the quota.
let health, cards;
const check = () => (health ||= store.read().then(() => 'ok', (e) => {
  console.error('storage check', e.name, e.message);
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? 'error' : 'not connected';
}));

const ctx = { later: waitUntil, keep: (url, cache) => keepCalendar(store, url, cache) };

export default async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (req.method === 'GET' && req.query?.check) return res.status(200).json({ storage: await check(), cards: (await (cards ||= learnNow({}))) ? 'ok' : 'error' });
    if (req.method === 'POST' && !/(?:^|; ?)kd=/.test(req.headers.cookie || '') && flood(req.headers['x-real-ip'] || '?')) return res.status(429).json({ error: 'Too many tries. Wait 10 minutes.' });
    const r = await handle(store, { method: req.method, cookies: req.headers.cookie, csrf: req.headers['x-kd'] === '1', body: req.body });
    if (r.cookie) res.setHeader('Set-Cookie', r.cookie);
    if (r.notify && r.push) await announce(r.push, r.notify);
    if (r.state) { const [x, l] = await Promise.all([extras(r.state, ctx), learnNow(r.state)]); Object.assign(r.body, x, { learn: l }); }
    if (r.learnState) r.body.learn = await learnNow(r.learnState);
    if (r.loveState) r.body.free = await freeFor(r.loveState, ctx);
    res.status(r.status).json(r.body);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Storage problem' });
  }
}
