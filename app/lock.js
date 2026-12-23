// Her lock screen picture: 1080 x 2400, with the busy parts of the screen (clock on top, fingerprint spot below) left clear.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { fileURLToPath } from 'node:url';
import { scene, heart, disc, rnd, moodOf, moodSays, pairSays } from './draw.js';

const font = (f, n) => GlobalFonts.registerFromPath(fileURLToPath(new URL(`./fonts/${f}.ttf`, import.meta.url)), n);
let ready;
const fonts = () => (ready ||= [font('Baloo-500', 'Baloo'), font('Baloo-700', 'BalooB'), font('Nastaliq', 'Nastaliq'), font('Emoji', 'Emoji')]);
const F = (px, bold) => `${px}px ${bold ? 'BalooB' : 'Baloo'}, Nastaliq, Emoji`;

function wrap(g, text, width, max) {
  const out = []; let cur = '';
  for (let w of text.split(' ')) {
    while (g.measureText(w).width > width) { let k = w.length; while (k > 1 && g.measureText(w.slice(0, k)).width > width) k--; if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, k)); w = w.slice(k); }
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > width) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '...'; }
  return out;
}
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

export function lockPicture(l, now = Date.now()) {
  fonts();
  const W = 1080, H = 2400, c = createCanvas(W, H), g = c.getContext('2d'), t = new Date(now + 198e5);
  const hour = t.getUTCHours(), day = Math.floor((now + 198e5) / 864e5), night = hour >= 19 || hour < 6, R = rnd(day);
  const him = moodOf(l.mm), her = moodOf(l.mh), rose = '#d6336c';
  const sky = g.createLinearGradient(0, 0, 0, H);
  (night ? [[0, '#1b1230'], [0.55, '#3a1d4a'], [1, '#6b2b56']] : hour < 11 ? [[0, '#ffe3cf'], [0.5, '#ffd0d8'], [1, '#ffb9cb']] : [[0, '#ffd6e2'], [0.5, '#ffc4d4'], [1, '#f7a6bf']]).forEach(([a, b]) => sky.addColorStop(a, b));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.globalAlpha = night ? 0.85 : 0.4;
  for (let i = 0; i < 46; i++) { const x = R() * W, y = R() * H; if (night) disc(g, x, y, 1.5 + R() * 3.5, '#fff'); else heart(g, x, y, 7 + R() * 15, '#ff8fb0'); }
  g.globalAlpha = 1;
  // The cats sit in front of the moon, or the sun by day.
  const cy = 1130; g.globalAlpha = 0.22; disc(g, W / 2, cy, 432, '#fff'); g.globalAlpha = 1; disc(g, W / 2, cy, 398, '#fff');
  g.save(); g.translate(W / 2 - 370, cy - 262); g.lineCap = 'round'; g.lineJoin = 'round'; scene(g, 740, 500, him, her, rose); g.restore();
  const ink = night ? '#ffeef4' : '#6a1f3b'; g.textAlign = 'center'; g.fillStyle = ink;
  const n = (d) => (d ? Math.round(Date.parse(d) / 864e5) - day : null), next = n(l.next), met = n(l.met);
  const days = next === 0 ? 'We meet today!' : next > 0 ? `${next} ${next === 1 ? 'day' : 'days'} until we meet` : met === 0 ? 'Together today' : met < 0 && met !== null ? `${-met} ${met === -1 ? 'day' : 'days'} since we met` : '';
  if (days) { g.font = F(56, true); g.fillText(days, W / 2, 645); }
  const cap = pairSays(him, her);
  if (cap) { g.font = F(42); wrap(g, cap, 860, 2).forEach((x, i) => g.fillText(x, W / 2, 1610 + i * 52)); }
  const says = moodSays(l.mm), note = l.lockNote === false ? '' : l.reply || '';
  if (says || note) {
    g.font = F(44); const lines = note ? wrap(g, note, 780, 3) : [], h = 62 + (says ? 48 : 0) + lines.length * 74, y = cap ? 1690 : 1610;
    // Kept above the bottom shortcuts; the fingerprint spot may light up over it, which is fine.
    round(g, 110, y, 860, h, 48); g.fillStyle = night ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.72)'; g.fill();
    let ty = y + 58; g.fillStyle = ink;
    if (says) { g.font = F(36, true); g.fillText('He ' + says, W / 2, ty); ty += 66; } else ty += 14;
    g.font = F(44); lines.forEach((x) => { g.direction = /[\u0600-\u06ff]/.test(x) ? 'rtl' : 'ltr'; g.fillText(x, W / 2, ty); ty += 74; }); g.direction = 'ltr';
  }
  return c.toBuffer('image/png');
}
