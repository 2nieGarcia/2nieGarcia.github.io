// Pictures written in characters. Every cell picks the character whose shape is closest to the picture under it, so edges stay sharp
import FACE from './data/face.js';
const A = 2,
  B = 3,
  LEVEL = 5; // each character is compared on a grid of 2 by 3
export function alphabet(font, weight = 500, set = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')) {
  const w = 24,
    h = 40,
    v = document.createElement('canvas'),
    c = v.getContext('2d', { willReadFrequently: true });
  v.width = w;
  v.height = h;
  c.font = `${weight} 38px ${font}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#000';
  let top = 0;
  const ink = [...set].map((ch) => {
    c.clearRect(0, 0, w, h);
    c.fillText(ch, w / 2, h / 2 + 2);
    const d = c.getImageData(0, 0, w, h).data,
      o = new Float32Array(A * B);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        o[Math.floor((y * B) / h) * A + Math.floor((x * A) / w)] += d[(y * w + x) * 4 + 3] / 255 / ((w * h) / (A * B));
    top = Math.max(top, ...o);
    return o;
  });
  ink.forEach((o) =>
    o.forEach((q, i) => {
      o[i] = q / top;
    }),
  );
  const table = new Uint8Array(LEVEL ** (A * B)),
    q = new Float32Array(A * B);
  for (let n = 0; n < table.length; n++) {
    let m = n;
    for (let i = 0; i < A * B; i++) {
      q[i] = (m % LEVEL) / (LEVEL - 1);
      m = Math.floor(m / LEVEL);
    }
    let best = 0,
      d0 = 1e9;
    for (let k = 0; k < ink.length; k++) {
      let d = 0;
      for (let i = 0; i < A * B && d < d0; i++) d += (ink[k][i] - q[i]) ** 2;
      if (d < d0) {
        d0 = d;
        best = k;
      }
    }
    table[n] = best;
  }
  return { set, table };
}
// ink(x, y) from 0 to 1 over cols * 2 by rows * 3 samples, to one character number per cell
export function write(abc, ink, cols, rows, out = new Uint8Array(cols * rows)) {
  const W = cols * A;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      let n = 0,
        m = 1;
      for (let j = 0; j < B; j++)
        for (let i = 0; i < A; i++) {
          n += Math.round(Math.max(0, Math.min(1, ink[(y * B + j) * W + x * A + i])) * (LEVEL - 1)) * m;
          m *= LEVEL;
        }
      out[y * cols + x] = abc.table[n];
    }
  return out;
}
// the face as ink samples. dark: the page is dark, so light parts get the ink
export const photo = new Promise((ok) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.src = FACE.src;
});
const step = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function face(img, cols, rows, { dark = false, box = [0, 0, 1, 1] } = {}) {
  const w = cols * A,
    h = rows * B,
    v = document.createElement('canvas'),
    c = v.getContext('2d', { willReadFrequently: true }),
    o = new Float32Array(w * h);
  v.width = w;
  v.height = h;
  c.imageSmoothingQuality = 'high';
  const bx = box[0] * w,
    by = box[1] * h,
    bw = box[2] * w,
    bh = box[3] * h;
  c.drawImage(img, bx, by, bw, bh);
  const d = c.getImageData(0, 0, w, h).data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        a = d[i + 3] / 255;
      if (a < 0.02) continue;
      const l = d[i] / 255;
      o[y * w + x] = (dark ? 0.2 + step(0.38, 0.97, l) * 0.8 : 1 - l) * a;
    }
  return o;
}
export { FACE };
