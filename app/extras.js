// Prayer times, calendar and news. Each part fails on its own without breaking the page.
import * as adhanNS from 'adhan';
import ical from 'node-ical';
const adhan = adhanNS.default?.PrayerTimes ? adhanNS.default : adhanNS;

const PLACE = [17.385, 78.4867]; // Hyderabad city centre
const IST = 5.5 * 3600e3, DAY = 86400e3;
const dayStart = (now) => Math.floor((now + IST) / DAY) * DAY - IST;

export function prayers(now, asr) {
  const p = adhan.CalculationMethod.Karachi();
  p.madhab = asr === 'early' ? adhan.Madhab.Shafi : adhan.Madhab.Hanafi;
  const at = (ms) => {
    const d = new Date(ms + IST);
    return new adhan.PrayerTimes(new adhan.Coordinates(...PLACE), new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), p);
  };
  const t = at(now);
  const list = [['Fajr', t.fajr], ['Sunrise', t.sunrise], ['Zuhr', t.dhuhr], ['Asr', t.asr], ['Maghrib', t.maghrib], ['Isha', t.isha]];
  return { list: list.map(([n, x]) => ({ n, t: +x })), tomorrowFajr: +at(now + DAY).fajr };
}

const HOSTS = [/^calendar\.google\.com$/, /^outlook\.(office365|office|live)\.com$/, /^p\d+-caldav\.icloud\.com$/];
export function calendarUrl(v) {
  try {
    const u = new URL(String(v).trim().replace(/^webcal:/i, 'https:'));
    return u.protocol === 'https:' && !u.port && !u.username && HOSTS.some((h) => h.test(u.hostname)) ? u.href : null;
  } catch { return null; }
}

const text = (v) => String((v && v.val) ?? v ?? '');
export function meetingsFrom(ics, now) {
  const from = dayStart(now), to = from + DAY, out = [];
  for (const ev of Object.values(ical.sync.parseICS(ics))) {
    if (!ev || ev.type !== 'VEVENT' || !ev.start || ev.status === 'CANCELLED') continue;
    let list;
    if (ev.rrule) {
      try { list = ical.expandRecurringEvent(ev, { from: new Date(from - DAY), to: new Date(to + DAY) }); } catch { continue; }
    } else list = [{ start: ev.start, end: ev.end || ev.start, summary: ev.summary, isFullDay: ev.datetype === 'date' }];
    for (const i of list) {
      const free = ev.transparency === 'TRANSPARENT';
      const title = text(i.summary || ev.summary).slice(0, 120) || 'Busy';
      if ((i.event && i.event.status === 'CANCELLED') || /^cancell?ed:/i.test(title)) continue;
      if (i.isFullDay) {
        // All-day events carry a calendar date, not a moment in time.
        const s = new Date(i.start), e = new Date(i.end || i.start), k = new Date(from + IST);
        const n = (d) => d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
        const today = k.getUTCFullYear() * 10000 + k.getUTCMonth() * 100 + k.getUTCDate();
        if (n(s) === today || (n(s) < today && today < n(e))) out.push({ s: from, e: to, t: title, all: true });
        continue;
      }
      const s = +i.start, e = +(i.end || i.start);
      if (s < to && (e > from || s >= from)) out.push(free ? { s, e, t: title, free } : { s, e, t: title });
    }
  }
  return out.sort((a, b) => a.s - b.s).slice(0, 14);
}

async function grab(url, max, whole, ms = 7000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), redirect: whole ? 'error' : 'follow', headers: { 'User-Agent': 'kindle-dashboard (personal reader)' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const dec = new TextDecoder(); let s = '', n = 0;
  for await (const c of r.body) {
    n += c.length; s += dec.decode(c, { stream: true });
    if (n > max) { if (whole) throw new Error('Calendar too large'); break; }
  }
  return s;
}

const memo = new Map();
async function cached(key, ms, fn) {
  const c = memo.get(key);
  if (c && Date.now() - c.at < ms) return c.v;
  try { const v = await fn(); memo.set(key, { v, at: Date.now() }); return v; }
  catch (e) { console.error(key.slice(0, 5), e.message); if (c) return c.v; throw e; }
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, k) => ENT[k]);
export const titles = (xml) => [...xml.matchAll(/<item[\s>][\s\S]*?<title>([\s\S]*?)<\/title>/g)]
  .map((m) => decode(m[1].replace(/<!\[CDATA\[|\]\]>/g, '')).trim()).filter(Boolean).slice(0, 4);

const FEEDS = [
  ['Hyderabad', 'https://telanganatoday.com/hyderabad/feed'],
  ['India', 'https://telanganatoday.com/india/feed'],
  ['Tech', 'https://news.ycombinator.com/rss'],
];
const news = async () => (await Promise.all(FEEDS.map(async ([name, url]) => {
  try { return { name, items: await cached('news ' + url, 30 * 60e3, async () => titles(await grab(url, 200000))) }; }
  catch { return { name, items: [] }; }
}))).filter((x) => x.items.length);

// India usually follows the Saudi calendar by a day; the person can nudge it in Settings.
const HM = ['Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Jumada I', 'Jumada II', 'Rajab', 'Shaban', 'Ramzan', 'Shawwal', 'Zilqad', 'Zilhaj'];
export function hijri(now, adj = 0) {
  const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const p = Object.fromEntries(f.formatToParts(new Date(now + (adj - 1) * DAY)).map((x) => [x.type, x.value]));
  return `${p.day} ${HM[p.month - 1]} ${parseInt(p.year, 10)}`;
}

// For her page: busy or free, and until when. Meeting names never leave this function.
export function busyUntil(meetings, now) {
  const m = meetings.filter((x) => !x.all && !x.free && x.e > x.s);
  let end = 0;
  for (const x of m) if (x.s <= (end || now) + 5 * 60e3 && x.e > now && (end || x.s <= now)) end = Math.max(end, x.e);
  if (end) return { busy: true, until: end };
  const next = m.find((x) => x.s > now);
  return { busy: false, until: next ? next.s : 0 };
}
// Work calendars can be megabytes and take 10 seconds or more to arrive. So three days of meetings are kept
// with the rest of the private data, shown at once, and refreshed in the background when they get old.
const CAL_OLD = 45 * 60e3, jobs = new Map(), failed = new Map();
export const calDays = (ics, now) => Object.fromEntries([0, 1, 2].map((d) => [dayStart(now + d * DAY), meetingsFrom(ics, now + d * DAY)]));
function refreshCal(url, now, keep) {
  if (jobs.has(url)) return jobs.get(url);
  const job = (async () => {
    const cache = { at: now, days: calDays(await grab(url, 15e6, true, 40000), now) };
    memo.set('cal ' + url, cache); failed.delete(url);
    if (keep) await keep(url, cache).catch((e) => console.warn('calendar copy not kept', e.message || 'busy'));
    return cache;
  })().catch((e) => { failed.set(url, Date.now()); console.error('calendar', e.message); throw e; }).finally(() => jobs.delete(url));
  jobs.set(url, job);
  return job;
}
async function meetingsNow(state, now, ctx = {}) {
  const url = state.cal, today = dayStart(now), mem = memo.get('cal ' + url), kept = state.calCache;
  const c = mem && (!kept || mem.at >= kept.at) ? mem : kept, has = c && c.days && c.days[today];
  const rest = now - (failed.get(url) || 0) < 5 * 60e3;
  if (has) {
    if (now - c.at > CAL_OLD && !rest) { const j = refreshCal(url, now, ctx.keep).catch(() => {}); if (ctx.later) ctx.later(j); }
    return has;
  }
  if (rest) throw new Error('Calendar not loading');
  const job = refreshCal(url, now, ctx.keep);
  if (ctx.later) ctx.later(job.catch(() => {}));
  const slow = new Promise((r) => setTimeout(r, 18000, null).unref?.());
  const got = await Promise.race([job, slow]);
  if (!got) throw Object.assign(new Error('Still loading'), { loading: true });
  return got.days[today] || [];
}
export async function freeFor(state, ctx, now = Date.now()) {
  // A status set by hand wins over the calendar, and shows even if calendar sharing is off.
  const m = state.busy;
  if (m && m.until > now) return { busy: true, until: m.open ? 0 : m.until, what: m.what };
  if (!state.cal || state.share === false) return null;
  try { return busyUntil(await meetingsNow(state, now, ctx), now); } catch { return null; }
}

export async function extras(state, ctx, now = Date.now()) {
  const cal = async () => {
    if (!state.cal) return { meetings: [], cal: 'none' };
    try { return { meetings: await meetingsNow(state, now, ctx), cal: 'ok' }; }
    catch (e) { return { meetings: [], cal: e.loading ? 'loading' : 'error' }; }
  };
  const [c, n] = await Promise.all([cal(), news()]);
  return { day: dayStart(now), prayers: prayers(now, state.asr), hijri: hijri(now, state.hj), news: n, ...c };
}
