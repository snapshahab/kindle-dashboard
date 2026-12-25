// The daily word, couplet and idea. Everything comes from files in data/, so no other website has to be up.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DAY = 864e5, IST = 198e5, START = 20813; // 26 December 2026
const load = (u) => JSON.parse(readFileSync(u, 'utf8'));
let data;
const all = () => (data ||= {
  w: load(new URL('./data/words.json', import.meta.url)),   // [word, roman, meaning, origin, couplet number]
  c: load(new URL('./data/ideas.json', import.meta.url)),   // [title, text, topic, question?]
  v: load(new URL('./data/verses.json', import.meta.url)),  // [line, line, poet]
});
const today = (now) => Math.floor((now + IST) / DAY);
const mine = (s, k) => { const x = (s.learn && s.learn[k]) || {}; return { skip: x.skip || 0, known: x.known || [], again: x.again || [] }; };

// Which card is up: one that was put off and is now due, or else the next new one.
export function pick(s, k, now = Date.now()) {
  const d = today(now), m = mine(s, k), N = all()[k].length;
  const due = m.again.find(([, on]) => on <= d && d <= on + 2);
  if (due) return { id: due[0], due: true };
  const n = Math.max(0, d - START) + m.skip;
  if (n < N) return { id: n };
  const left = all()[k].map((_, i) => i).filter((i) => !m.known.includes(i));
  return left.length ? { id: left[(n - N) % left.length] } : { id: n % N };
}

// Know it: never again. Otherwise: back in a week. Either way the next card comes up.
export function mark(s, k, id, know, now = Date.now()) {
  if (!['w', 'c'].includes(k) || !Number.isInteger(id)) return null;
  const p = pick(s, k, now);
  if (p.id !== id) return false; // an old page or a double tap
  const d = today(now), m = mine(s, k), fresh = Math.max(0, d - START) + m.skip < all()[k].length;
  m.again = m.again.filter(([i, on]) => i !== id && on + 2 >= d);
  if (know) { if (!m.known.includes(id)) m.known.push(id); } else m.again = m.again.concat([[id, d + 7]]).slice(-60);
  if (!p.due && (fresh || !know)) m.skip += 1;
  s.learn = { ...(s.learn || {}), [k]: m };
  return true;
}

// The Kindle has no Nastaliq font, so Urdu is sent as small pictures.
let canvas;
const pics = new Map();
async function urdu(lines, px, gap, W = 700) {
  const key = lines.join('|') + px;
  if (pics.has(key)) return pics.get(key);
  canvas ||= import('@napi-rs/canvas').then((m) => { m.GlobalFonts.registerFromPath(fileURLToPath(new URL('./fonts/Nastaliq.ttf', import.meta.url)), 'Nastaliq'); return m; });
  const { createCanvas } = await canvas, H = Math.round(gap * lines.length + px * 0.45), c = createCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; g.textAlign = 'center'; g.direction = 'rtl';
  g.font = `${px}px Nastaliq`;
  const wide = Math.max(...lines.map((l) => g.measureText(l).width));
  if (wide > W - 16) g.font = `${Math.floor(px * (W - 16) / wide)}px Nastaliq`;
  lines.forEach((l, i) => g.fillText(l, W / 2, gap * i + gap * 0.66 + px * 0.3));
  const v = 'data:image/png;base64,' + c.toBuffer('image/png').toString('base64');
  if (pics.size > 40) pics.clear();
  pics.set(key, v);
  return v;
}

export async function learnNow(s, now = Date.now()) {
  try {
    const { w, c, v } = all(), wi = pick(s, 'w', now).id, ci = pick(s, 'c', now).id, x = w[wi], i = c[ci];
    const day = v[Math.max(0, today(now) - START) % v.length], use = x[4] >= 0 ? v[x[4]] : null;
    const [verse, word, seen] = await Promise.all([urdu(day.slice(0, 2), 36, 84), urdu([x[0]], 66, 128, 330), use && urdu(use.slice(0, 2), 38, 86, 560)]);
    return { v: [verse, day[2]], w: { id: wi, img: word, r: x[1], m: x[2], o: x[3], use: seen, by: use ? use[2] : '' }, c: { id: ci, t: i[0], b: i[1], g: i[2], q: i[3] || '' } };
  } catch (e) { console.error('learn', e.message); return null; }
}
