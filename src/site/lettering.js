// My name in a width that fills the box it is given, as outlines
import { lerp } from './kit.js';
import ELASTIC from './data/elastic.js';

export function lettering([X, Y, w, h]) {
  const { cap, g } = ELASTIC,
    GAP = 0.02,
    SPACE = [0.12, 0.22, 0.3],
    MAX = 2.65,
    three = (a, u) => (u < 1 ? lerp(a[0], a[1], u) : lerp(a[1], a[2], u - 1)),
    wide = (l, u) => (three(l === ' ' ? SPACE : g[l].w, u) + GAP) / cap,
    gap = h * 0.075,
    room = (h - gap * 2) / 3,
    letters = [],
    parts = [],
    path = new Path2D();
  let foot = Y - gap,
    dot;
  ['Antonio', 'B. Garcia', 'Jr.'].forEach((s, n) => {
    const row = [...s],
      sum = (u) => row.reduce((q, l) => q + wide(l, u), 0),
      k = Math.min(room, w / sum(0)),
      y = (foot += gap + k),
      aim = Math.min(w, sum(MAX) * k);
    let lo = 0,
      hi = MAX,
      x = X;
    for (let i = 0; i < 18; i++) {
      const u = (lo + hi) / 2;
      if (sum(u) * k < aim) lo = u;
      else hi = u;
    }
    row.forEach((l) => {
      const q = wide(l, lo) * k;
      if (l === '.' && n === 2) {
        dot = [x + k * 0.17, y - k * 0.125, k * 0.125];
        letters.push([dot[0], dot[1], dot[2]]);
        const o = new Path2D();
        o.arc(...dot, 0, 7);
        parts.push([o, y, k, true]);
      } else if (l !== ' ') {
        const m = g[l].m,
          o = new Path2D(),
          a = m[lo < 1 ? 0 : 1],
          b = m[lo < 1 ? 1 : 2],
          f = lo < 1 ? lo : lo - 1;
        letters.push([x + q / 2, y - k * (l === '.' ? 0.1 : 0.45), q / 2]);
        a.forEach((p, i) => {
          for (let j = 0; j < p.length; j += 2)
            o[j ? 'lineTo' : 'moveTo'](x + (lerp(p[j], b[i][j], f) / cap) * k, y - (lerp(p[j + 1], b[i][j + 1], f) / cap) * k);
          o.closePath();
        });
        path.addPath(o);
        parts.push([o, y, k]);
      }
      x += q;
    });
  });
  const draw = (c, ink, red = ink) => {
    c.fillStyle = ink;
    c.fill(path);
    c.fillStyle = red;
    c.beginPath();
    c.arc(...dot, 0, 7);
    c.fill();
  };
  return {
    letters,
    parts,
    draw,
    dot,
    box: [X, Y, w, foot - Y],
    canvas(W, H, s) {
      const v = document.createElement('canvas');
      v.width = Math.round(W * s);
      v.height = Math.round(H * s);
      const c = v.getContext('2d', { willReadFrequently: true });
      c.scale(v.width / W, v.height / H);
      draw(c, '#000');
      return v;
    },
  };
}
