// Sand grain over every page, in the ink of that page
import { random } from './kit.js';
const N = 256,
  made = new Map(),
  hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
// The fill for a page: its colour with the grain already in it. Laying grain over every surface on its own cost three quarters of a frame.
// Without a colour it is only the grain, see-through. D: pixels per unit of the canvas
export function paper(c, [bg, ink], D) {
  const key = bg + ink;
  let p = made.get(key);
  if (!p) {
    const v = document.createElement('canvas'),
      q = v.getContext('2d'),
      r = random(3),
      to = hex(ink),
      from = bg && hex(bg);
    v.width = v.height = N;
    const d = q.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const a = r() ** 3 * 0.22;
      d.data.set(from ? [...from.map((k, j) => k + (to[j] - k) * a), 255] : [...to, a * 255], i * 4);
    }
    q.putImageData(d, 0, 0);
    made.set(key, (p = c.createPattern(v, 'repeat')));
  }
  // the grain slides with a page but never zooms with it, or a page seen through a small opening would look flat until you are in it
  const t = c.getTransform(),
    m = t.inverse();
  p.setTransform(Math.abs(t.a - D) < 1e-6 ? m.translate(t.e, t.f) : m);
  c.fillStyle = p;
}
