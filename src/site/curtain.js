// The opening: a dark curtain with a counter, my face loading from coarse characters to fine ones, and my name.
// Nothing moves when it lifts: the colours change along its edge
import { small, clamp, ease } from './kit.js';
const span = (t, a, b) => clamp((t - a) / (b - a)),
  out = (t) => 1 - (1 - clamp(t)) ** 4,
  glide = (t) => {
    t = clamp(t);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
// loading never runs evenly: a quick start, a pause, then the rest
const load = (t, a, b) => {
  const u = span(t, a, b);
  return clamp(0.58 * ease(u / 0.42) + 0.42 * ease((u - 0.5) / 0.5));
};
const say = (c, s, x, y, size, col, weight = 500) => {
  c.font = `${weight} ${size}px Onest`;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = col;
  c.fillText(s, x, y);
};
const part = (c, x, y, w, h, f) => {
  if (w <= 0 || h <= 0) return;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  f();
  c.restore();
};
const rise = (c, e, k, [, ink, red]) => {
  const n = e.name.parts.length;
  e.name.parts.forEach(([path, y, cap, stop], i) => {
    const q = out(k * 1.7 - (i / n) * 0.7);
    if (q > 0)
      part(c, 0, y - cap * 1.04, e.W, cap * 1.07, () => {
        c.translate(0, (1 - q) * cap * 1.1);
        c.fillStyle = stop ? red : ink;
        c.fill(path);
      });
  });
};
// every finer picture comes down over the one before it
const slow = (c, e, u, tone, what) => {
  const at = clamp(u) * e.levels,
    i = Math.min(e.levels - 1, Math.floor(at)),
    f = clamp(u) >= 1 ? 1 : ease((at - i) / 0.62),
    y = e.H * f;
  if (f < 1 && i) part(c, 0, y, e.W, e.H - y, () => e.level(c, i - 1, tone, what));
  part(c, 0, 0, e.W, y, () => e.level(c, i, tone, what));
};
export const READY = 3.4; // seconds until the page is there
export const WAIT = 1.35; // the counter stops at 90 here until the rest of the site has loaded
export const AGAIN = 2.2; // returning visitors skip the counter and start here
export function paint(c, t, e) {
  const [X, Y, , h] = e.name.box,
    k = glide(span(t, 2.35, 3.35)),
    edge = (1 - k) * e.H,
    p = load(t, 0.1, 1.6),
    q = glide(span(t, 1.62, 2.02)),
    size = h * (small() ? 0.95 : 0.74);
  if (k < 1)
    part(c, 0, 0, e.W, edge, () => {
      const s = e.curtain;
      e.fill(c, s);
      slow(c, e, span(t, 0.05, 1.9), s, 'face');
      if (q < 1)
        part(c, 0, Y - 20, e.W, h + 40, () =>
          say(c, Math.round(p * 100), X - size * 0.05, Y + h * (small() ? 0.84 : 0.8) - q * (h + size), size, s[1], 600),
        );
      rise(c, e, span(t, 1.72, 2.4), s);
    });
  part(c, 0, edge, e.W, e.H - edge, () => {
    e.fill(c, e.page);
    e.level(c, e.levels - 1, e.page, 'all');
  });
}
