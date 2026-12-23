import { get, head, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';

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
export const store = storeAt(PATH);
