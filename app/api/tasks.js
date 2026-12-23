import { get, head, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';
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
// get() returns a weak version tag (W/"...") once the file is big enough to be compressed, and
// a save with a weak tag is always refused. So the tag for saving comes from head() instead.
const bare = (e) => String(e || '').replace(/^W\//, '').replace(/"/g, '');
const storeAt = (PATH) => ({
  async read(forWrite) {
    let tag = '';
    if (forWrite) {
      try { tag = (await head(PATH)).etag; } catch (e) { if (e instanceof BlobNotFoundError) return null; throw e; }
    }
    const r = await get(PATH, { access: 'private', useCache: false });
    if (!r) return null;
    const state = JSON.parse(await new Response(r.stream).text());
    if (forWrite && bare(tag) !== bare(r.blob.etag)) console.warn('version tags differ', tag, r.blob.etag);
    return { state, etag: tag || r.blob.etag };
  },
  async write(state, etag) {
    const opts = { access: 'private', addRandomSuffix: false, contentType: 'application/json' };
    // Without an etag this is first-time setup: never overwrite an existing file.
    if (etag) { opts.allowOverwrite = true; opts.ifMatch = etag; }
    try { await put(PATH, JSON.stringify(state), opts); }
    catch (e) {
      if (e instanceof BlobPreconditionFailedError || /already exists/i.test(e.message)) { console.warn('save refused', e.message); throw { conflict: true }; }
      throw e;
    }
  },
});
const store = storeAt(PATH);

// TEMPORARY: proves that repeated saves of a large file work on the real storage.
let probe;
const tryProbe = () => (probe ||= (async () => {
  const s = storeAt('probe.json'), out = [];
  for (let i = 0; i < 3; i++) {
    const cur = await s.read(true);
    await s.write({ i, at: Date.now(), pad: 'some words to compress '.repeat(200) }, cur ? cur.etag : null);
    out.push((await s.read()).state.i === i);
  }
  return out;
})().catch((e) => 'failed: ' + (e.conflict ? 'conflict' : e.message)));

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
    if (req.method === 'GET' && req.query?.check === 'save') return res.status(200).json({ saves: await tryProbe() });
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
