// The home page. The curtain brings you in, you go in through my glasses, and every field then has its own idea:
// a cloud of points for machine learning, an app taken apart for software, a folder to look into for capture the flag, a heap of letters for games.
// The text is HTML from src/pages/index.astro. Everything drawn goes on one canvas behind it
import {
  $,
  $$,
  small,
  clamp,
  lerp,
  ease,
  mix,
  CALM,
  stepper,
  picture,
  onSize,
  fonts,
  text,
  holesOf,
  random,
  mouse,
  wake,
  steps,
} from './kit.js';
import { P, FIELDS, SOON, of } from './facts.js';
import { alphabet, write, photo, face, FACE } from './ascii.js';
import { lettering } from './lettering.js';
import { vault } from './vault.js';
import { paper } from './grain.js';
import { ways, drawer } from './ways.js';
import { READY, WAIT, AGAIN, paint } from './curtain.js';
import { chat } from './chat.js';
import { gallery } from './show.js';
import FONT from './data/onest.js';
/* ---------- pages: 0 me, 1 the list, then two per field (its title, then what is in it), then the end. A phone only passes the titles ---------- */
const END = 2 + FIELDS.length * 2,
  DOT = '#ff4a35';
// [background, ink] of every page (software has two, light first), the floor of the games page, the red letters, the curtain, and what the red patient and the capture the flag pages open into
const STEEL = {
  page: ['#a3b2c1', '#0d151e'],
  list: ['#861a30', '#ffffff'],
  ml: ['#233c68', '#ffffff'],
  soft: ['#8298ad', '#0d151e'],
  soft2: ['#1c2937', '#ffffff'],
  ctf: ['#111820', '#e2eaf0'],
  games: ['#5b8f99', '#0a1a1e'],
  floor: '#0c181c',
  red: '#b30d2a',
  curtain: ['#0d151e', '#ffffff', '#ffffff'],
  hot: '#d05045',
  pale: '#b4c3d0',
};
const PAL = [
    STEEL.page,
    STEEL.list,
    ...FIELDS.flatMap(([id]) => [STEEL[id], STEEL[`${id}2`] || STEEL[id]]),
    STEEL.page,
  ],
  FIELD = FIELDS.map((f) => [...f, ...STEEL[f[0]]]);
let [PAGE, INK] = STEEL.page,
  RED = STEEL.red;
// on a dark page the characters stand for light, on a light page for shadow. Without this my face would turn into a negative
const night = (bg) => {
  const n = parseInt(bg.slice(1), 16);
  return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 110;
};
const heaped = (p) => p > 7 && p < END, // the pages with the heap of letters
  fld = (p) => (p - 2) >> 1,
  first = (k) => 2 + k * 2,
  MONO = '"JetBrains Mono", monospace',
  PRE = [0];
const html = $$('.step'),
  cv = $('.gl'),
  head = $('header'),
  tabs = $$('header nav button'),
  swap = $('.swap'),
  note = $('.note');
// the 3D is heavy, so it loads behind the curtain
let deep = null,
  points,
  games;
const been = (() => {
    try {
      const b = sessionStorage.getItem('been');
      sessionStorage.setItem('been', '1');
      return !!b;
    } catch {
      return false;
    }
  })(),
  hold = been ? AGAIN : WAIT;
let scene,
  c = cv.getContext('2d', { alpha: false }),
  W,
  H,
  D,
  m,
  low,
  words,
  btns,
  doors,
  gate,
  end,
  art,
  abc,
  img,
  me,
  name,
  sheet,
  app,
  film = been ? AGAIN : 0,
  clock = 0,
  delta = 0,
  ages = { 2: 0, 4: 0, 6: 0 },
  off = false,
  labs = 0,
  room = 0; // how far my face has moved out of the way of the chat, on a phone
/* ---------- type as outlines, and straight zooms into a shape ---------- */
const setIn = (str, x, y, cap) => {
  const t = text(FONT, str, 0, -0.018),
    path = new Path2D(),
    glyphs = t.glyphs.map((g) => ({ c: g.c, all: g.cs, holes: holesOf(g) })),
    px = (k) => k.map((v, i) => (i % 2 ? y - v * cap : x + (v - t.l) * cap));
  glyphs.forEach((g) => {
    g.all = g.all.map(px);
    g.holes = g.holes.map(px);
    g.all.forEach((k) => {
      for (let i = 0; i < k.length; i += 2) path[i ? 'lineTo' : 'moveTo'](k[i], k[i + 1]);
      path.closePath();
    });
  });
  return { path, glyphs, x, y, cap, w: t.w * cap };
};
const fit = (list, cap, w = W - m * 2) => Math.min(cap, w / Math.max(...list.map((s) => text(FONT, s, 0, -0.018).w)));
// no turning: the picture only comes closer, which is what keeps it easy on the stomach
function way(shape) {
  let l = 1e9,
    r = -1e9,
    t = 1e9,
    b = -1e9;
  for (let i = 0; i < shape.length; i += 2) {
    l = Math.min(l, shape[i]);
    r = Math.max(r, shape[i]);
    t = Math.min(t, shape[i + 1]);
    b = Math.max(b, shape[i + 1]);
  }
  const inside = (x, y) => {
    let q = false;
    for (let i = 0, n = shape.length, j = n - 2; i < n; j = i, i += 2)
      if (
        shape[i + 1] > y !== shape[j + 1] > y &&
        x < ((shape[j] - shape[i]) * (y - shape[i + 1])) / (shape[j + 1] - shape[i + 1]) + shape[i]
      )
        q = !q;
    return q;
  };
  const rim = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ].map(([x, y]) => [(x * W) / 2, (y * H) / 2]);
  let best = 0,
    at = [(l + r) / 2, (t + b) / 2];
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const x = (l + r) / 2 + ((r - l) * i) / 14,
        y = (t + b) / 2 + ((b - t) * j) / 14,
        ok = (q) => rim.every((p) => inside(x + p[0] * q, y + p[1] * q));
      if (!inside(x, y) || !ok(best)) continue;
      let a = best,
        z = 1;
      for (let n = 0; n < 18; n++) {
        const q = (a + z) / 2;
        if (ok(q)) a = q;
        else z = q;
      }
      if (a > best) {
        best = a;
        at = [x, y];
      }
    }
  const path = new Path2D();
  for (let i = 0; i < shape.length; i += 2) path[i ? 'lineTo' : 'moveTo'](shape[i], shape[i + 1]);
  path.closePath();
  const s = 1.03 / (best || 0.001),
    pin = [(W / 2 - s * at[0]) / (1 - s), (H / 2 - s * at[1]) / (1 - s)];
  return {
    path,
    s,
    seat: [1 / s, at[0] - W / 2 / s, at[1] - H / 2 / s],
    view: (f) => {
      const k = s ** f;
      return [k, pin[0] * (1 - k), pin[1] * (1 - k)];
    },
  };
}
const door = (word) =>
  word.glyphs
    .flatMap((g) => g.holes)
    .map(way)
    .sort((a, b) => a.s - b.s)[0];
// shadows are a few stacked shapes, never canvas shadowBlur: that one filter cost 66 ms a frame
const shade = (x, y, w, h, r, size, drop, a, rgb) => {
  c.fillStyle = `rgba(${rgb},${a / 4})`;
  for (let i = 4; i; i--) {
    const g = (size * i) / 4;
    c.beginPath();
    c.roundRect(x - g * 0.6, y - g * 0.4 + drop, w + g * 1.2, h + g * 0.9, r + g * 0.6);
    c.fill();
  }
};
/* ---------- me, in characters ---------- */
const rnd = random(5),
  noise = Array.from({ length: 4096 }, rnd);
function portrait() {
  const text = $('.open .low'),
    top = text.offsetTop + text.offsetHeight + 14, // on a phone it stands below the text, and what does not fit goes off the bottom
    h = small()
      ? Math.max(120, Math.min(H * 0.48, (H - top) * 1.5, (W * 0.8 * FACE.h) / FACE.w))
      : Math.min(H * 0.88, (W * 0.44 * FACE.h) / FACE.w),
    w = (h * FACE.w) / FACE.h,
    x = small() ? (W - w) / 2 : -w * 0.07,
    y = small() ? Math.max(Math.min(top, H - h * 0.6), H - h) : H - h + H * 0.005,
    cols = Math.round(clamp(w / (small() ? 3.2 : 4.3), 70, 190)),
    gx = w / cols,
    gy = gx * 1.72,
    rows = Math.floor(h / gy),
    Q = Math.min(D * 2, 2600 / h);
  me = { x, y, w, h, gx, gy, cols, rows, Q, lens: FACE.lens.map((k) => even(k.map((v, i) => (i % 2 ? y + v * h : x + v * w)))) };
  const path = spectacles(),
    n2 = cols * 2,
    rim = [],
    on = onFrame(path, n2, rows * 3, me.w * 0.0135);
  me.hot = new Uint8Array(cols * rows);
  for (let i = 0; i < n2 * rows * 3; i++)
    if (on(i)) {
      rim.push(i);
      me.hot[Math.floor(i / n2 / 3) * cols + ((i % n2) >> 1)] = 1;
    } // the frame is written in the heaviest characters, so the red reads as red
  me.both = [false, true].map((dark) => {
    const dots = face(img, cols, rows, { dark });
    rim.forEach((i) => {
      dots[i] = 1;
    });
    return write(abc, dots, cols, rows);
  });
  me.ch = me.both[+night(PAGE)];
  const v = (me.shot = document.createElement('canvas')),
    q = v.getContext('2d');
  v.width = w * Q;
  v.height = h * Q;
  q.scale(Q, Q);
  q.translate(-x, -y);
  type(q, 0, 0, cols, rows);
}
// a lens as 120 points at even angles, smoothed, so that a circle can turn into it and no bump of the tracing is left
function even(k) {
  const xs = k.filter((_, i) => i % 2 === 0),
    ys = k.filter((_, i) => i % 2),
    x = (Math.min(...xs) + Math.max(...xs)) / 2,
    y = (Math.min(...ys) + Math.max(...ys)) / 2,
    n = k.length / 2;
  let r = Array.from({ length: 120 }, (_, j) => {
    const a = (j / 120) * Math.PI * 2,
      dx = Math.cos(a),
      dy = Math.sin(a);
    let best = 0;
    for (let q = 0; q < n; q++) {
      const b = (q + 1) % n,
        ax = xs[q] - x,
        ay = ys[q] - y,
        ex = xs[b] - x - ax,
        ey = ys[b] - y - ay,
        det = ex * dy - ey * dx;
      if (Math.abs(det) < 1e-9) continue;
      const s = (ex * ay - ey * ax) / det,
        u = (dx * ay - dy * ax) / det;
      if (u >= 0 && u <= 1 && s > best) best = s;
    }
    return best;
  });
  for (let i = 0; i < 2; i++)
    r = r.map((v, j) => (r[(j + 118) % 120] + r[(j + 119) % 120] + v + r[(j + 1) % 120] + r[(j + 2) % 120]) / 5);
  return r.flatMap((v, j) => {
    const a = (j / 120) * Math.PI * 2;
    return [x + Math.cos(a) * v, y + Math.sin(a) * v];
  });
}
// my glasses, traced from the same photo. The characters that lie on them are the red ones
const BARS = [
  [
    [0.277, 0.398],
    [0.35, 0.4085],
    [0.42, 0.4185],
    [0.4965, 0.432],
  ],
  [
    [0.654, 0.4345],
    [0.677, 0.431],
    [0.7, 0.4355],
  ],
  [
    [0.772, 0.401],
    [0.81, 0.418],
    [0.8445, 0.4355],
  ],
];
// which cells of a grid over my portrait lie on the glasses. The shape is drawn once and read back: asking about every cell by itself froze the page for four seconds
function onFrame(path, n, k, wide) {
  const v = document.createElement('canvas'),
    q = v.getContext('2d', { willReadFrequently: true });
  v.width = n;
  v.height = k;
  q.scale(n / me.w, k / me.h);
  q.translate(-me.x, -me.y);
  q.lineWidth = wide;
  q.stroke(path);
  const d = q.getImageData(0, 0, n, k).data;
  return (i) => d[i * 4 + 3] > 127;
}
function spectacles() {
  const all = new Path2D();
  me.lens.forEach((k) => {
    for (let i = 0; i < k.length; i += 2) all[i ? 'lineTo' : 'moveTo'](k[i], k[i + 1]);
    all.closePath();
  });
  BARS.forEach((b) => b.forEach(([x, y], i) => all[i ? 'lineTo' : 'moveTo'](me.x + x * me.w, me.y + y * me.h)));
  return all;
}
// my face and my name as a few big characters, then more and more small ones. The last picture is the finished one
let grids = [],
  shots = new Map(),
  NW = 0;
function coarse() {
  shots.clear();
  heat = null;
  const path = spectacles(),
    [X, Y, w, h] = name.box,
    v = name.canvas(W, H, 1),
    d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data;
  const word = (n) => {
    const gx = w / n,
      gy = gx * 1.72,
      y0 = Y - gy * 0.2,
      k = Math.ceil((h * 1.04) / gy) + 1,
      o = new Float32Array(n * 2 * k * 3),
      sx = gx / 2,
      sy = gy / 3;
    for (let j = 0; j < k * 3; j++)
      for (let i = 0; i < n * 2; i++) {
        let a = 0;
        for (let q = 0; q < 9; q++) {
          const x = Math.round(X + (i + ((q % 3) + 0.5) / 3) * sx),
            y = Math.round(y0 + (j + (Math.floor(q / 3) + 0.5) / 3) * sy);
          if (x >= 0 && y >= 0 && x < v.width && y < v.height) a += d[(y * v.width + x) * 4 + 3];
        }
        o[j * n * 2 + i] = a / 2295;
      }
    const ch = write(abc, o, n, k),
      dot = name.dot;
    return {
      n,
      gx,
      gy,
      x: X,
      y: y0,
      ch,
      full: Uint8Array.from(ch, (_, i) => {
        const x = (i % n) * 2,
          y = Math.floor(i / n) * 3;
        let m = 1;
        for (let b = 0; b < 3; b++) m = Math.min(m, o[(y + b) * n * 2 + x], o[(y + b) * n * 2 + x + 1]);
        return m > 0.98 ? 1 : 0;
      }),
      hot: Uint8Array.from(
        ch,
        (_, i) => +(Math.hypot(X + ((i % n) + 0.5) * gx - dot[0], y0 + (Math.floor(i / n) + 0.5) * gy - dot[1]) < dot[2] + gx),
      ),
    };
  };
  const look = (n, dark) => {
    const gx = me.w / n,
      gy = gx * 1.72,
      k = Math.max(1, Math.round(me.h / gy)),
      ch = write(abc, face(img, n, k, { dark }), n, k);
    const on = onFrame(path, n, k, me.w * 0.011 + gx * 0.8);
    return { n, gx, gy, x: me.x, y: me.y, ch, hot: Uint8Array.from(ch, (_, i) => +(n > 20 && on(i))) };
  };
  grids = [
    [8, 14],
    [16, 28],
    [32, 56],
    [62, 104],
  ].map(([a, b]) => [[look(a, false), look(a, true)], word(small() ? Math.round(b * 0.6) : b)]);
  NW = word(small() ? 50 : 88);
}
const put = (q, g, ink, red) => {
  q.font = `700 ${g.gy * 0.98}px ${MONO}`;
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  for (const k of [0, 1]) {
    q.fillStyle = k ? red : ink;
    g.ch.forEach(
      (v, i) =>
        v && g.hot[i] === k && q.fillText(abc.set[v], g.x + ((i % g.n) + 0.5) * g.gx, g.y + (Math.floor(i / g.n) + 0.5) * g.gy),
    );
  }
};
function level(q, i, [bg, ink, red], what) {
  const dark = +night(bg),
    key = i + bg + ink + red + what;
  let v = shots.get(key);
  if (!v) {
    v = document.createElement('canvas');
    v.width = W * D;
    v.height = H * D;
    const p = v.getContext('2d');
    p.scale(D, D);
    if (i < 4) {
      put(p, grids[i][0][dark], ink, red);
      if (what === 'all') put(p, grids[i][1], ink, red);
    } else {
      const keep = [INK, RED, me.ch];
      INK = ink;
      RED = red;
      me.ch = me.both[dark];
      type(p, 0, 0, me.cols, me.rows);
      [INK, RED, me.ch] = keep;
      if (what === 'all') name.draw(p, ink, red);
    }
    shots.set(key, v);
  }
  q.drawImage(v, 0, 0, W, H);
}
// under the mouse my name shows what it is made of: the job, written over and over
let heat = null,
  warm = 0;
const JOB = 'machine learning and data engineering ';
function under(dt, on) {
  const g = NW;
  heat ||= { v: new Float32Array(g.ch.length), shot: null };
  if (!heat.shot) {
    const v = (heat.shot = document.createElement('canvas')),
      p = v.getContext('2d');
    v.width = W * D;
    v.height = H * D;
    p.scale(D, D);
    p.font = `700 ${g.gy * 0.86}px ${MONO}`;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    let n = 0;
    g.ch.forEach((ch, i) => {
      if (!ch) return;
      const s = g.full[i] ? JOB[n++ % JOB.length] : abc.set[ch];
      p.fillStyle = g.hot[i] ? RED : INK;
      p.fillText(s, g.x + ((i % g.n) + 0.5) * g.gx, g.y + (Math.floor(i / g.n) + 0.5) * g.gy);
    });
  }
  const r = name.box[3] * 0.24;
  let any = 0;
  heat.path = new Path2D();
  heat.v.forEach((v, i) => {
    const x = g.x + (i % g.n) * g.gx,
      y = g.y + Math.floor(i / g.n) * g.gy;
    if (on && Math.hypot(x + g.gx / 2 - mouse.px, y + g.gy / 2 - mouse.py) < r * (0.72 + 0.4 * noise[(i * 13) & 4095])) v = 1;
    else v = Math.max(0, v - dt * (0.9 + noise[(i * 7) & 4095]));
    heat.v[i] = v;
    if (v > 0.05) {
      any++;
      heat.path.rect(x, y, g.gx + 0.5, g.gy + 0.5);
    }
  });
  return any;
}
const reveal = () => {
  c.save();
  c.clip(heat.path);
  fills(0);
  c.drawImage(heat.shot, 0, 0, W, H);
  c.restore();
};
const glyph = (q, i, j, ch, bold) => {
  if (!ch) return;
  const x = me.x + (i + 0.5) * me.gx,
    y = me.y + (j + 0.5) * me.gy;
  q.fillText(abc.set[ch], x, y);
  if (bold) q.strokeText(abc.set[ch], x, y);
};
const heavy = (q) => {
  q.strokeStyle = RED;
  q.lineWidth = me.gy * 0.085 * (q === c ? Math.min(1, (2.6 * D) / c.getTransform().a) : 1);
}; // the red letters are a little heavier while they are small
const pen = (q, col = PAL[0][1]) => {
  q.fillStyle = col;
  q.font = `${col === RED ? 700 : 500} ${me.gy * 0.98}px ${MONO}`;
  q.textAlign = 'center';
  q.textBaseline = 'middle';
};
function type(q, i0, j0, i1, j1) {
  for (const k of [0, 1]) {
    pen(q, k ? RED : INK);
    heavy(q);
    for (let j = Math.max(0, j0); j < Math.min(me.rows, j1); j++)
      for (let i = Math.max(0, i0); i < Math.min(me.cols, i1); i++) {
        const n = j * me.cols + i;
        if (me.hot[n] === k) glyph(q, i, j, me.ch[n], k);
      }
  }
}
function drawMe(intro) {
  if (intro <= 0) return;
  const t = c.getTransform(),
    k = t.a / D;
  if (intro < 1) {
    // the characters are still looking for their place
    pen(c);
    heavy(c);
    for (let j = 0; j < me.rows; j++)
      for (let i = 0; i < me.cols; i++) {
        const n = j * me.cols + i,
          ch = me.ch[n];
        if (!ch) continue;
        const at = clamp(intro * 1.9 - 0.55 * (j / me.rows) - noise[n & 4095] * 0.35);
        if (at <= 0) continue;
        c.globalAlpha = Math.min(1, at * 2);
        c.fillStyle = me.hot[n] ? RED : INK;
        glyph(c, i, j, at < 0.9 ? 1 + Math.floor((noise[(n * 7) & 4095] * 94 + at * 40) % 94) : ch, me.hot[n]);
      }
    c.globalAlpha = 1;
    return;
  }
  const n = me.near;
  if (k >= n.k) c.drawImage(n.shot, n.x, n.y, W / n.k, H / n.k);
  else c.drawImage(me.shot, me.x, me.y, me.w, me.h);
}
// the part of my face around the lens, sharp enough for the way in. Typing it again at every size on the way took 100 ms a frame
function closeup() {
  const goal = (me.Q / D) * 2;
  let a = 0,
    b = 1;
  for (let i = 0; i < 20; i++) gate.view((a + b) / 2)[0] < goal ? (a = (a + b) / 2) : (b = (a + b) / 2);
  const [k, e, f] = gate.view(b),
    shot = document.createElement('canvas'),
    q = shot.getContext('2d'),
    i0 = Math.floor((-e / k - me.x) / me.gx) - 1,
    j0 = Math.floor((-f / k - me.y) / me.gy) - 1;
  shot.width = W * D;
  shot.height = H * D;
  q.setTransform(k * D, 0, 0, k * D, e * D, f * D);
  type(q, i0, j0, i0 + Math.ceil(W / k / me.gx) + 3, j0 + Math.ceil(H / k / me.gy) + 3);
  me.near = { k, x: -e / k, y: -f / k, shot };
}
/* ---------- the ways down. f runs from 0, the title, to 1, what is in the field ---------- */
const title = (k, f, speed = 1.35) => {
  c.save();
  c.translate(0, -f * H * speed);
  c.fillStyle = FIELD[k][3];
  art.title[k].forEach((w) => c.fill(w.path));
  c.restore();
};
const MISSED = 63,
  WRONG = (() => {
    const r = random(77),
      s = new Set([MISSED]);
    while (s.size < 27) s.add(Math.floor(r() * 100));
    return s;
  })();
const WAY = {
  // an empty page, then the points settle into the title. On the way down they become a hundred patients. The red one is the patient the model missed
  ml(f) {
    const a = art.ml,
      flat = ease((f - 0.86) / 0.14);
    if (f < 1) {
      c.globalAlpha = Math.min(1, 2 - flat * 2);
      points.draw(c, ages[2], f, clock);
      c.globalAlpha = 1;
    }
    if (flat > 0)
      a.pts.forEach((p, i) => {
        const hot = i === MISSED,
          t = hot ? 1 : WRONG.has(i) ? ease(labs * 1.6 - p.late * 0.6) : 0;
        c.globalAlpha = Math.min(1, flat * 2);
        c.fillStyle = hot ? DOT : mix('#ffffff', DOT, t);
        c.beginPath();
        c.arc(p.ex, p.ey, a.r * (1 + Math.sin(t * Math.PI) * (hot ? 0 : 0.35)), 0, 7);
        c.fill();
      });
    c.globalAlpha = 1;
  },
  // an app taken apart. What you see and what it measures turn to face you as the two projects, the rest drops away
  soft(f) {
    const dark = ease((f - 0.2) / 0.5),
      done = ease((f - 0.74) / 0.12);
    fills(dark < 1 ? 4 : 5);
    if (dark > 0 && dark < 1) {
      c.globalAlpha = dark;
      fills(5);
      c.globalAlpha = 1;
    }
    title(1, ease(f * 1.2), 0.9);
    if (done < 1) {
      const marks = app.draw(c, ages[4], f);
      c.font = `500 ${W >= 1700 ? 21 : low ? 15 : 17}px Onest`;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.lineWidth = 1;
      const X = W - m - c.measureText('What it measures').width;
      marks.forEach(([s, x, y], i) => {
        const k = ease((ages[4] - 1.1 - (3 - i) * 0.12) / 0.5) * clamp(1 - f * 9);
        if (k <= 0) return;
        c.globalAlpha = k;
        c.strokeStyle = c.fillStyle = PAL[4][1];
        c.beginPath();
        c.moveTo(x + 10, y);
        c.lineTo(lerp(x + 10, X - 14, k), y);
        c.stroke();
        c.fillText(s, X, y);
      });
      c.globalAlpha = 1;
    }
    if (done > 0) {
      c.globalAlpha = done;
      shown('soft').forEach((n, i) => {
        c.fillStyle = i % 2 ? '#2a3347' : '#33405c';
        c.beginPath();
        c.roundRect(...art.tiles[i], 9);
        c.fill();
      });
      c.globalAlpha = 1;
      const u = ease((f - 0.84) / 0.16);
      if (u > 0) shown('soft').forEach((n, i) => mini(n, i, u));
    }
  },
  ctf(f) {
    if (sheet.draw(c, ages[6], f, clock, delta)) restless = true;
  },
  games() {
    c.fillStyle = STEEL.floor;
    c.fillRect(0, H - games.strip(), W, games.strip());
  }, // the letters have their own canvas on top
};
/* ---------- four ways to open a project: the thing you picked becomes the page ---------- */
const tile = (n) => art.tiles[of('soft').indexOf(n) % deal.soft.size];
const mini = (n, i, u) => {
  const [x, y, w, h] = art.tiles[i],
    t = W >= 1700 ? 110 : low ? 76 : 92;
  if (h - t - 22 > 50) picture(c, P[n].id, x + 24, y + t, w - 48, h - t - 22, u, MINI);
};
const OPEN = {
  ml(n, o) {
    const { ex: x, ey: y } = art.ml.pts[MISSED];
    c.fillStyle = mix(DOT, STEEL.hot, o);
    c.beginPath();
    c.arc(x, y, lerp(art.ml.r, Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 4, ease(o)), 0, 7);
    c.fill();
  },
  soft(n, o) {
    const g = tile(n).map((v, k) => lerp(v, [0, 0, W, H][k], ease(o)));
    shade(g[0], g[1], g[2], g[3], 9, 30 * o, 10, 0.4, '4,6,12');
    c.fillStyle = mix('#33405c', '#232d44', o);
    c.beginPath();
    c.roundRect(...g, 9 * (1 - o));
    c.fill();
    if (o < 0.25) mini(n, of('soft').indexOf(n) % deal.soft.size, ease(1 - o * 4));
  },
  ctf(n, o) {
    const k = small() ? 18 : 15,
      h = H / k;
    for (let i = 0; i < k; i++) {
      const t = ease((o - (((i * 7) % k) / k) * 0.45) / 0.55);
      if (t > 0) {
        c.fillStyle = STEEL.pale;
        i % 2 ? c.fillRect(W * (1 - t), i * h, W * t + 1, h + 1) : c.fillRect(0, i * h, W * t, h + 1);
      }
    }
  },
  games(n, o) {
    c.fillStyle = STEEL.floor;
    c.fillRect(0, H * (1 - ease(o)), W, H);
  }, // under the floor
};
const box = (ink, mark, r, font = 'Onest') => ({
  ink,
  font,
  cell(c, x, y, w, h, k, t) {
    if (t <= 0 || w <= 0 || h <= 0) return; // a very small window leaves no room for a cell
    const e = 1 - (1 - t) ** 3;
    c.globalAlpha = k === 2 ? 0.2 * e : 1;
    c.fillStyle = k === 1 ? mark : ink;
    c.beginPath();
    c.roundRect(x + (w * (1 - e)) / 2, y + (h * (1 - e)) / 2, w * e, h * e, Math.min(w, h) * r * e);
    c.fill();
    c.globalAlpha = 1;
  },
  point(c, x, y, s, u) {
    c.strokeStyle = mark;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, Math.max(11, s * 2.6) * (2 - u), 0, 7);
    c.stroke();
  },
});
const MINI = { ...box('#c9d4ea', DOT, 0), bare: true },
  LOOK = {
    ml: box('#0b0b0d', '#ffffff', 0.5),
    soft: box('#c9d6f0', '#ff8466', 0.12),
    ctf: box('#0c0d10', '#e0231c', 0, 'JetBrains Mono'),
    games: box('#ffffff', '#ff8cc6', 0.2),
  };
/* ---------- the buttons of the list page ---------- */
let over = -1, // the one under the mouse or the finger
  pressed = -1;
const items = $$('.way li'),
  lift = items.map(() => 0);
function choose() {
  btns = ways({
    W,
    H,
    D,
    m,
    low,
    top: small() ? 84 : low ? 84 : 118,
    names: FIELD.map((f) => f[1]),
    tones: FIELD.map((_, k) => PAL[first(k)]),
    setIn,
    wide: (t) => text(FONT, t, 0, -0.018).w,
  });
  words = btns.map((b) => b.word);
  doors = words.map(door);
  items.forEach((e, k) => {
    const [x, y, w, h] = btns[k].li;
    e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;color:${FIELD[k][3]};--to:${FIELD[k][2]};${btns[k].css}`;
  });
}
// how far folder k has risen. Pressed or on the way in (f), it is down
const shift = (k, f) => (pressed === k ? 0 : btns[k].up * lift[k] * Math.max(0, 1 - f * 8));
items.forEach((e, k) => {
  const set = (o, p) => () => {
    over = o;
    pressed = p;
    wake();
  };
  e.addEventListener('pointerenter', set(k, -1));
  e.addEventListener('pointerdown', set(k, k));
  for (const t of ['pointerleave', 'pointerup', 'pointercancel']) e.addEventListener(t, set(-1, -1));
  e.addEventListener('focusin', set(k, -1));
  e.addEventListener('focusout', set(-1, -1));
});
/* ---------- layout ---------- */
function build() {
  W = innerWidth;
  H = innerHeight;
  D = Math.max(1, Math.min(devicePixelRatio, 2, Math.sqrt(4e6 / (W * H)))); // more pixels than this only costs time
  cv.width = W * D;
  cv.height = H * D;
  m = small() ? 18 : 64;
  low = H < 660;
  const top = small() ? 84 : low ? 84 : 118,
    r = random(8);
  const lines = (list, cap, y, gap, w, x = m) => {
    const q = fit(list, cap, w);
    return list.map((s, i) => setIn(s, x, y + q + i * q * gap, q));
  };
  portrait();
  gate = way(me.lens[0]);
  closeup();
  const X = small() ? m : me.x + me.w + 18,
    area = small()
      ? [m, 78, W - m * 2, H * 0.28]
      : [X, low ? 78 : 108, W - m - X, H - (low ? 78 + 214 : 108 + (W >= 1700 ? 350 : 292))];
  document.body.style.setProperty('--x', `${X}px`);
  name = lettering(area);
  const names = FIELD.map((f) => f[1]);
  choose();
  end = small() ? lines(['Contact me'], 64, 84, 1, (W - m * 2) * 0.94) : lines(['Contact me'], H * 0.17, top, 1, W - m - X - 50, X);
  document.body.style.setProperty('--y', `${end[0].y + (small() ? 16 : low ? 18 : 34)}px`);
  art = {
    title: names.map((s) =>
      lines(
        small() && s.includes(' ') ? [s.slice(0, s.indexOf(' ')), s.slice(s.indexOf(' ') + 1)] : [s],
        small() ? 56 : H * 0.2,
        top,
        1.4,
      ),
    ),
  };
  if (!small()) art.title[1] = lines(['Software'], H * 0.2, H * 0.43, 1, W * 0.36);
  {
    const beside = small() && H < 800, // a short phone has the words next to the patients, not above and below them
      side = small() ? Math.min(W * (beside ? 0.42 : 0.7), H * (beside ? 0.22 : 0.3)) : Math.min(H - (low ? 190 : 270), W * 0.34),
      x0 = small() ? (beside ? m : (W - side) / 2) : W - m - side,
      y0 = small() ? (beside ? 122 : 166) : (H - side) / 2 + (low ? 22 : 14),
      q = side / 10;
    art.ml = {
      r: q * 0.34,
      pts: Array.from({ length: 100 }, (_, i) => {
        const n = i === MISSED ? 3 : 1 + (i % 3);
        return {
          x: i === MISSED ? W * 0.64 : r() * W,
          y: i === MISSED ? H * 0.66 : H * (small() ? 0.34 : 0.42) + r() * H * 0.6,
          n,
          r: (small() ? [2, 4, 7] : [3, 6, 12])[n - 1],
          late: r(),
          ex: x0 + ((i % 10) + 0.5) * q,
          ey: y0 + (Math.floor(i / 10) + 0.5) * q,
        };
      }),
    };
    const v = document.createElement('canvas'),
      q2 = v.getContext('2d', { willReadFrequently: true }),
      big = small()
        ? lines(['Machine', 'learning'], 90, H * 0.3, 1.35)
        : lines(['Machine', 'learning'], Math.min(H * 0.31, (H - top - 36) / 2.68), top + H * 0.02, 1.36);
    v.width = W;
    v.height = H;
    big.forEach((w) => q2.fill(w.path));
    art.cloud = [v, art.ml.pts.map((p) => [p.ex, p.ey]), art.ml.r, MISSED];
    art.ml.low = y0 + side + (beside ? 20 : small() ? 62 : 70);
    note.style.cssText = beside
      ? `left:${x0 + side + 16}px;right:${m}px;top:${y0}px`
      : `left:${x0}px;top:${y0 - (small() ? 44 : W >= 1700 ? 74 : 58)}px`;
    swap.style.cssText = beside
      ? `left:${x0 + side + 16}px;right:${m}px;top:${y0 + side - 44}px`
      : `left:${x0}px;top:${y0 + side + (small() ? 6 : 14)}px`;
  }
  deals();
  scene = {
    W,
    H,
    D,
    m,
    name,
    get page() {
      return [PAGE, INK, RED];
    },
    curtain: STEEL.curtain,
    levels: 5,
    fill: (q, tone) => {
      paper(q, tone, D);
      q.fillRect(0, 0, W, H);
    },
    level,
  };
  coarse();
  if (deep) build3d();
}
function build3d() {
  deep.fitScenes();
  points.size(...art.cloud);
  app.size(art.tiles);
  sheet.size();
  games.size();
}
/* ---------- a field shows as many projects as fit, and a button deals the next ones ---------- */
const FOOT = 54; // what the arrow below takes on a phone
const deal = Object.fromEntries(FIELDS.map(([id]) => [id, { size: 99, at: 0 }])),
  shown = (id) => of(id).slice(deal[id].at * deal[id].size, (deal[id].at + 1) * deal[id].size);
function deals() {
  for (const [id] of FIELDS) {
    if (SOON.includes(id)) continue;
    const box = $(`.step.${id}`),
      items = $$('.jobs li', box),
      big = $('.big', box).offsetHeight,
      n = items.length,
      d = deal[id];
    items.forEach((e) => (e.hidden = false));
    if (id === 'soft') {
      const top = H * (small() || n > 3 ? 0.4 : 0.46),
        h = H - (small() ? FOOT : m) - top,
        most = small() ? Math.max(2, Math.floor(h / 92)) : h < 300 ? 4 : 6;
      d.size = n > most ? (small() ? Math.max(1, Math.floor((h - 48) / 92)) : most) : n;
      const cols = small() ? 1 : d.size < 4 ? d.size : d.size === 4 && h >= 300 ? 2 : Math.ceil(d.size / (h < 300 ? 1 : 2)),
        rows = Math.ceil(d.size / cols),
        g = small() ? 8 : 14,
        tall = h - (n > most ? 52 : 0);
      art.tiles = Array.from({ length: d.size }, (_, i) => [
        m + ((i % cols) * (W - m * 2 + g)) / cols,
        top + (Math.floor(i / cols) * (tall + g)) / rows,
        (W - m * 2 + g) / cols - g,
        (tall + g) / rows - g,
      ]);
      items.forEach((e, i) => {
        const [x, y, w, t] = art.tiles[i % d.size];
        e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${t}px`;
      });
    } else {
      // the text above the list, and whatever the field draws, keep their place
      const row = items[0].offsetHeight,
        from = { ml: art.ml.low, ctf: small() ? H * 0.4 + 84 : 100, games: small() ? 122 : 116 }[id],
        to = id === 'games' ? H * (small() ? 0.56 : 0.66) : H - (small() ? FOOT : low ? 26 : 56),
        room = to - (small() || id === 'games' ? from : low ? 76 : 100) - big - (small() || low ? 14 : 28);
      d.size = n * row <= room ? n : Math.max(1, Math.floor((room - 52) / row));
    }
    d.at = Math.min(d.at, Math.ceil(n / d.size) - 1);
    show(id);
  }
}
function show(id) {
  const box = $(`.step.${id}`),
    { size, at } = deal[id],
    items = $$('.jobs li', box),
    n = items.length,
    more = $('.more', box),
    left = n - (at + 1) * size;
  items.forEach((e, i) => (e.hidden = Math.floor(i / size) !== at));
  more.hidden = n <= size;
  more.textContent = left > 0 ? `Show ${Math.min(left, size)} more` : `Back to the first ${size}`;
}
// the page of the list that holds project n
const turnTo = (n) => {
  const id = P[n].in,
    at = Math.floor(of(id).indexOf(n) / deal[id].size);
  if (at === deal[id].at) return;
  deal[id].at = at;
  show(id);
};
$$('.more').forEach((e) =>
  e.addEventListener('click', () => {
    const d = deal[e.dataset.more];
    d.at = (d.at + 1) % Math.ceil(of(e.dataset.more).length / d.size);
    show(e.dataset.more);
    wake();
  }),
);
/* ---------- on a phone: a small arrow that points on. A tap on it does what a swipe does ---------- */
const next = $('.next');
let told = null;
const aside = $('.aside');
function guide(i) {
  const here = route[i],
    to = route[i + 1],
    text =
      to === undefined || i < 0
        ? ''
        : here === 0
          ? 'See what I do'
          : here === 1
            ? 'See them one by one'
            : to === END
              ? 'Next: Contact'
              : to === here + 1 && here % 2 === 0
                ? 'See the projects'
                : `Next: ${FIELD[fld(to)][1]}`;
  if (text === told) return;
  told = text;
  next.classList.toggle('off', !text);
  next.inert = !text;
  const inside = text && here > 1 && here < END && !SOON.includes(FIELD[fld(here)][0]);
  aside.classList.toggle('off', !inside);
  aside.inert = !inside;
  if (!text) return;
  next.setAttribute('aria-label', text);
  const [bg, ink] = heaped(here) ? [STEEL.floor, STEEL.ctf[1]] : PAL[here]; // the floor of the games page is dark
  next.style.cssText = `background:${here ? 'none' : bg};color:${ink}${here ? '' : ';left:auto;right:12px'}`; // on the first page it stays out of my face
  aside.style.color = ink;
}
next.addEventListener('click', () => site.by(1));
// sideways from a field: from its title to its projects, from its projects into the first one that is shown
const side = (i) => {
  const p = route[i];
  if (p < 2 || p === END || SOON.includes(FIELDS[fld(p)][0])) return;
  p % 2 ? site.open(shown(FIELDS[fld(p)][0])[0]) : site.go(i + 1);
};
aside.addEventListener('click', () => side(site.to));
// a tap on a page that is only a title goes on as well
addEventListener('click', (e) => {
  const p = route[site?.to];
  if (
    small() &&
    site?.ready &&
    p < END &&
    p % 2 === 0 &&
    Math.abs(site.x - site.to) < 0.05 &&
    site.opened < 0 &&
    !e.target.closest('a,button')
  )
    site.by(1);
});
/* ---------- a page at rest, and the steps between pages ---------- */
const fills = (p) => {
  paper(c, PAL[p], D);
  c.fillRect(0, 0, W, H);
};
let restless = false;
function page(p, f = p % 2, settled = false) {
  if (p === 0) {
    if (film < READY && !settled) {
      paint(c, film, scene);
    } else {
      fills(0);
      name.draw(c, INK, RED);
      if (warm && !settled) reveal();
      drawMe(1);
    }
  } else if (p === 1) {
    fills(1);
    menu(f === 1 ? 0 : f);
  } else if (p === END) {
    fills(END);
    c.fillStyle = INK;
    end.forEach((w) => c.fill(w.path));
    const k = end[end.length - 1];
    c.fillStyle = RED;
    c.beginPath();
    c.arc(k.x + k.w + k.cap * 0.19, k.y - k.cap * 0.115, k.cap * 0.115, 0, 7);
    c.fill();
    c.save();
    if (small()) c.translate(0, H * lerp(0.3, 0.5, ease(room)));
    drawMe(1);
    c.restore();
  } else {
    fills(p);
    WAY[FIELD[fld(p)][0]](f);
  }
}
function menu(f = 0) {
  // the opening in a letter shows the button behind it, and that is the page it leads to
  btns.forEach((b, k) => {
    const y = shift(k, f);
    c.save();
    c.translate(0, y);
    b.paint(c);
    c.fillStyle = PAL[first(k)][1];
    c.fill(b.word.path);
    c.restore();
    items[k].style.translate = y ? `0 ${y.toFixed(1)}px` : '';
  });
  const [, y, , h] = btns.at(-1).li;
  drawer(c, { W, H, D, y: y + h, list: PAL[1] });
}
function hole(w, to, a = 1) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = a;
  paper(c, PAL[to], D);
  c.fill(w.path);
  c.clip(w.path);
  c.transform(w.seat[0], 0, 0, w.seat[0], w.seat[1], w.seat[2]);
  if (to === 1) menu();
  else page(to);
  c.restore();
}
// through opening w of page p into page q. A lens stays clear until you are on your way in
function into(w, p, q, e) {
  if (e > 0.9999) return page(q);
  const v = w.view(e);
  c.save();
  c.transform(v[0], 0, 0, v[0], v[1], v[2]);
  page(p, e, !site.ready);
  if (p) c.translate(0, shift(fld(q), e));
  hole(w, q, p ? 1 : ease((e - 0.25) / 0.45));
  c.restore();
}
swap.addEventListener('click', () => {
  off = !off;
  swap.textContent = off ? 'Put the lab tests back' : 'Remove the lab tests';
  swap.setAttribute('aria-pressed', off);
  say();
  wake();
});
const say = () => {
  note.innerHTML = off
    ? 'Without the lab tests<br>73 of 100 right'
    : 'With the lab tests in the data<br>99 of 100 right. It missed the red one';
};
say();
// Behind the curtain every page is drawn once where nobody sees it. The graphics card prepares its programs and pictures on first use, and that used to stall the first visit to each page
async function prepare() {
  const v = document.createElement('canvas'),
    q = v.getContext('2d'),
    began = performance.now(),
    once = (f) => {
      if (performance.now() - began > 1500) return; // a slow computer should not wait behind the curtain for this
      const keep = c;
      c = q;
      q.setTransform(D, 0, 0, D, 0, 0);
      f();
      c = keep;
      c.drawImage(v, 0, 0, 1, 1); // makes the browser really draw it. Reading a pixel would too, but moves the canvas off the graphics card
      return new Promise(requestAnimationFrame);
    };
  v.width = W * D;
  v.height = H * D;
  for (const p of [1, ...FIELDS.map((_, k) => first(k))])
    for (const f of p === 1 ? [0] : [0, 0.5, 1])
      await once(() => {
        if (ages[p] !== undefined) ages[p] = 99;
        if (heaped(p)) {
          games.to(f ? 2 : 1);
          games.draw(0.016, 0, H, 0);
        }
        page(f < 1 ? p : p + 1, f);
      });
  // the text of every page, and the letters of the games page while the last page slides over them
  document.body.classList.add('early');
  for (const cut of [H * 0.7, H * 0.4])
    await once(() => {
      games.draw(0.016, -40, cut, 0.2);
      page(END);
    });
  games.off();
  games.hide();
  document.body.classList.remove('early');
  for (const e of [0.4, 0.8, 0.97]) {
    await once(() => into(gate, 0, 1, e));
    await once(() => into(doors[0], 1, 2, e));
  }
}
// the route is the list of pages ahead of the visitor. Picking a field from the list puts that field right below it, so going in and going down always go forward
let route = [...PRE, ...Array.from({ length: END }, (_, i) => i + 1)],
  site;
const passed = (p) => small() && p > 1 && p < END && p % 2 === 0;
const start = () =>
  Promise.all([photo, fonts(`500 20px ${MONO}`, `600 20px ${MONO}`, '600 20px Onest')]).then(([i]) => {
    img = i;
    abc = alphabet(MONO);
    onSize(build);
    const rest = (p) => Array.from({ length: END - p }, (_, i) => p + 1 + i),
      L = PRE.length;
    site = stepper(
      (x, dt, now, o, shown) => {
        const was = clock || now;
        clock = now;
        delta = dt;
        restless = false;
        const n = Math.min(Math.floor(x), route.length - 2),
          f = x - n,
          p = route[n],
          q = route[n + 1],
          moving = mouse.step(dt);
        c.setTransform(D, 0, 0, D, 0, 0);
        let still = 1,
          pile = null;
        const seen = {},
          hint = clamp((film - READY) * 2);
        film = CALM
          ? 99
          : Math.min(site?.ready ? 1e9 : hold, film + Math.min(0.25, now - was) * (x > 0.02 || site?.to > 0 ? 5 : 1)); // moving on during the opening hurries it along
        for (const k of [2, 4, 6]) {
          if (p === k + 1 || (q === k + 1 && p !== k) || (passed(k) && (p === k || q === k))) ages[k] = 99; // a title that is only passed has no time to build up
          else if (p === k || (q === k && f > (k === 2 ? 0.9 : 0.6))) {
            ages[k] = CALM ? 99 : ages[k] + dt * (k === 2 ? 2 : 1.6);
            if (ages[k] < 3.2) restless = true;
          } else ages[k] = 0;
        }
        {
          // it belongs to the first page: it moves with my name and is gone before the glasses get close
          const on = p === 0 && f === 0 && !o && film >= READY && mouse.px > -1e3 && !small();
          warm = on || warm ? under(on ? dt : dt * 6, on) : 0;
          if (warm) restless = true;
        }
        if (p === 1 || q === 1)
          lift.forEach((v, k) => {
            const goal = over === k ? 1 : 0;
            if (v === goal) return;
            lift[k] = CALM || Math.abs(goal - v) < 0.01 ? goal : v + (goal - v) * (1 - Math.exp(-dt * 18));
            restless = true;
          });
        if (p > 1 && p < 8) deep.watch(dt);
        if (off !== labs > 0.999 || (labs > 0 && labs < 1)) {
          labs = CALM ? +off : clamp(labs + (off ? dt : -dt) * 1.5);
          restless = true;
        }
        if (room < 1 && chat.open) {
          room = CALM ? 1 : Math.min(1, room + dt * 2);
          restless = true;
        }
        if (q === 1 || (p === 1 && q < END)) {
          // going in
          const w = p === 1 ? doors[fld(q)] : gate,
            e = ease(f),
            v = w.view(e);
          still = Math.min(f, 1 - f) * 8;
          into(w, p, q, e);
          const u = [v[0] * w.seat[0], v[0] * w.seat[1] + v[1], v[0] * w.seat[2] + v[2]];
          seen[p] = [e ? `matrix(${v[0]},0,0,${v[0]},${v[1]},${v[2]})` : '', Math.min(1 - f * 3, p ? 1 : hint)];
          seen[q] = [e < 1 ? `matrix(${u[0]},0,0,${u[0]},${u[1]},${u[2]})` : '', f * 4 - 2.6];
        } else if (q === p + 1 && p % 2 === 0) {
          // down, the way this field does it
          page(p, f);
          still = 0;
          seen[p] = ['', 1];
          seen[q] = [f < 1 ? `translateY(${(1 - ease((f - 0.45) / 0.55)) * H * 0.5}px)` : '', (f - 0.74) * 4.5];
          if (heaped(p)) pile = [0, H, 0];
        } else {
          // down to the next field: the page ahead slides over this one, which moves off at half the speed
          const e = ease(f);
          still = Math.min(f, 1 - f) * 8;
          c.save();
          c.translate(0, -e * H * 0.45);
          page(p);
          if (e) {
            c.fillStyle = `rgba(0,0,0,${e * 0.35})`;
            c.fillRect(0, 0, W, H);
          }
          c.restore();
          if (e) {
            c.save();
            c.translate(0, (1 - e) * H);
            c.beginPath();
            c.rect(0, 0, W, H);
            c.clip();
            page(q);
            c.restore();
          }
          seen[p] = [e ? `translateY(${-e * H * 0.8}px)` : '', 1 - f * 2];
          seen[q] = [e < 1 ? `translateY(${(1 - e) * H * 1.25}px)` : '', f * 3 - 1.5];
          if (e && heaped(q)) pile = [(1 - e) * H, H, 0, e < 0.6];
          else if (heaped(p)) pile = [-e * H * 0.45, (1 - e) * H, e * 0.35];
        }
        if (o > 0 && shown >= 0 && !f) {
          // not while the page moves: the last of the folding would lie on top of the next page
          turnTo(shown);
          OPEN[P[shown].in](shown, o);
          c.globalAlpha = ease((o - 0.7) / 0.3);
          paper(c, ['', LOOK[P[shown].in].ink], D);
          c.fillRect(0, 0, W, H);
          c.globalAlpha = 1;
        }
        if (pile) {
          const goal = route[site ? site.to : 0];
          if (!pile[3]) games.to(goal === 9 || (goal !== 8 && p === 9) ? 2 : 1);
          if (games.draw(dt, pile[0] - ease(o) * H, pile[1], pile[2])) restless = true;
        } else if (games) {
          games.off();
          games.hide();
        }
        if (film < READY + 1) restless = true;
        else if (shots.size) shots.clear();
        steps(html, seen, o);
        const at = route[Math.round(x)];
        guide(site && Math.abs(x - site.to) < 0.05 && !o && film >= READY ? site.to : -1);
        head.style.color = o > 0.5 ? LOOK[P[shown].in].ink : PAL[at][1];
        document.body.style.color = PAL[at][1];
        head.style.opacity =
          (still <= 0 || Math.min(f, 1 - f) < 1e-3 ? 1 : clamp(1 - still)) *
          (p === 0 ? clamp((film - READY + 0.5) * 2) : 1) *
          (o > 0 && o < 1 ? clamp(Math.abs(o - 0.5) * 4 - 1) : 1);
        tabs.forEach((b) => {
          const g = +b.dataset.go;
          (g === END ? at === END : at > 1 && at < END && fld(at) === fld(g))
            ? b.setAttribute('aria-current', 'true')
            : b.removeAttribute('aria-current');
        });
        return restless || moving;
      },
      {
        speed: 6.2,
        fold: 6.5,
        last: () => (site.ready ? route.length - 1 : 0),
        pass: (i) => passed(route[i]),
        look: (n) => LOOK[P[n].in],
        side,
        opened: gallery(
          (n) => LOOK[P[n].in],
          () => site.redraw(),
        ),
        jump(i) {
          if (!site.ready) return;
          const at = Math.round(site.x),
            here = route[at];
          if (here === i) {
            site.go(at);
            return;
          }
          if (i < 2) {
            if (at > L) {
              const k = first(fld(here));
              route = here === END ? [...PRE, 1, END] : [...PRE, 1, ...(here === k ? [] : [k]), here, ...rest(here)];
              site.at(route.indexOf(here));
            }
            site.go(i ? L : 0);
            return;
          }
          if (at <= L) {
            route = [...PRE, 1, i, ...rest(i)];
            site.go(L + 1 + passed(i));
            return;
          }
          // from inside a field: the page you picked comes next, below this one
          route = [...PRE, 1, here, i, ...rest(i)];
          site.at(L + 1);
          site.go(L + 2 + passed(i));
        },
      },
    );
    // links from the other pages come straight to a field: /#ml
    const id = location.hash.slice(1),
      k = FIELD.findIndex((f) => f[0] === id);
    if (k >= 0) film = hold;
    return Promise.all([import('./scenes.js'), import('./heap.js')]).then(async ([scenes, { heap }]) => {
      points = scenes.cloud(DOT);
      sheet = vault(abc, scenes.folder(), scenes.print(PAL[6][1], '#ff3b2f'), '#ff3b2f');
      app = scenes.layers((ink) => ({ ...box(ink, DOT, 0), bare: true }));
      games = heap();
      deep = scenes;
      build3d();
      await prepare();
      if (k >= 0) {
        film = 99;
        site.at(route.indexOf(first(k) + 1));
      }
      site.ready = true;
      wake();
    });
  });
// without WebGL, or when a file does not arrive, the same text reads as a plain page (see the head of index.astro)
const root = document.documentElement;
if (!root.classList.contains('plain'))
  start().catch((e) => {
    console.error(e);
    try {
      sessionStorage.setItem('plain', '1');
      location.reload();
    } catch {
      root.classList.add('plain');
    }
  });
