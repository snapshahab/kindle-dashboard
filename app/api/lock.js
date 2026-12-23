import { timingSafeEqual } from 'node:crypto';
import { store } from '../store.js';
import { lockPicture } from '../lock.js';

// Wrong links are counted, so nobody can guess at them or use up the storage quota.
const bad = new Map();
let sample;
export default async function (req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const k = String(req.query?.k || ''), ip = req.headers['x-real-ip'] || '?', now = Date.now();
  const tries = (bad.get(ip) || []).filter((t) => now - t < 36e5);
  // A made-up sample with nobody's data in it, drawn once per server start, to check that drawing works.
  if (k === 'sample') { sample ||= lockPicture({ mm: { m: 'loved', at: now }, mh: { m: 'happy', at: now }, reply: 'Sample note ❤️ \u0634\u06a9\u0631\u06cc\u06c1' }); res.setHeader('Content-Type', 'image/png'); return res.status(200).send(sample); }
  if (!/^[a-f0-9]{32}$/.test(k) || tries.length > 5) return res.status(404).end();
  try {
    const cur = await store.read(), want = cur && cur.state.lock;
    if (!want || !timingSafeEqual(Buffer.from(k), Buffer.from(want))) { tries.push(now); if (bad.size > 2000) bad.clear(); bad.set(ip, tries); return res.status(404).end(); }
    const png = lockPicture(cur.state.love || {});
    res.setHeader('Content-Type', 'image/png');
    res.status(200).send(png);
  } catch (e) { console.error('lock picture', e); res.status(500).end(); }
}
