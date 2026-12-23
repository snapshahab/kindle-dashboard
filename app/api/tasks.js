import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { handle } from '../logic.js';
import { extras } from '../extras.js';

// Rough per-visitor limit on requests without a login cookie.
const hits = new Map();
const flood = (ip) => {
  const now = Date.now(), h = (hits.get(ip) || []).filter((t) => now - t < 6e5);
  h.push(now); if (hits.size > 5000) hits.clear(); hits.set(ip, h);
  return h.length > 20;
};

const PATH = 'state.json';
const store = {
  async read() {
    const r = await get(PATH, { access: 'private', useCache: false });
    if (!r) return null;
    return { state: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag };
  },
  async write(state, etag) {
    const opts = { access: 'private', addRandomSuffix: false, contentType: 'application/json' };
    // Without an etag this is first-time setup: never overwrite an existing file.
    if (etag) { opts.allowOverwrite = true; opts.ifMatch = etag; }
    try { await put(PATH, JSON.stringify(state), opts); }
    catch (e) {
      if (e instanceof BlobPreconditionFailedError || /already exists/i.test(e.message)) throw { conflict: true };
      throw e;
    }
  },
};

// Setup check: says only whether storage works. One read per server start, so it cannot use up the quota.
let health;
const check = () => (health ||= store.read().then(() => 'ok', (e) => {
  console.error('storage check', e.name, e.message);
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? 'error' : 'not connected';
}));

export default async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (req.method === 'GET' && req.query?.check) return res.status(200).json({ storage: await check() });
    if (req.method === 'POST' && !/(?:^|; ?)kd=/.test(req.headers.cookie || '') && flood(req.headers['x-real-ip'] || '?')) return res.status(429).json({ error: 'Too many tries. Wait 10 minutes.' });
    const r = await handle(store, { method: req.method, cookies: req.headers.cookie, csrf: req.headers['x-kd'] === '1', body: req.body });
    if (r.cookie) res.setHeader('Set-Cookie', r.cookie);
    if (r.state) Object.assign(r.body, await extras(r.state));
    res.status(r.status).json(r.body);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Storage problem' });
  }
}
