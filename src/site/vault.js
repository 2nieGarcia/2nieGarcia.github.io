// Capture the flag as one sheet of characters. Raw bytes settle into a closed folder. Wherever the mouse goes you see through it, and there is a flag inside. Then the sheet becomes a hex dump that the mouse decodes
import { write } from './ascii.js';
import { small, clamp, lerp, ease, random, CALM, text, mouse } from './kit.js';
import { SAY, BAIT } from './facts.js';
import FONT from './data/onest.js';
const MONO = '"JetBrains Mono", monospace',
  noise = Float32Array.from({ length: 8192 }, random(23)),
  code = (s) => s.charCodeAt(0) - 32,
  HEX = [...'0123456789abcdef'].map(code),
  PRIZE = BAIT;
export function vault(abc, box, sheet, red) {
  let W,
    H,
    D,
    gx,
    gy,
    cols,
    rows,
    cells,
    cw,
    ch,
    RAW,
    TITLE,
    DUMP,
    dump,
    cx,
    cy,
    unit,
    shot = null,
    beat = -1,
    found = 0,
    lens = null,
    A,
    B,
    Ac,
    Bc,
    flagAt = [0, 0];
  const blank = () => ({ ch: new Uint8Array(cols * rows), al: new Uint8Array(cols * rows).fill(255) }),
    put = (p, x, y, s, al) => {
      for (let i = 0; i < s.length; i++)
        if (x + i >= 0 && x + i < cols && y >= 0 && y < rows) {
          p.ch[y * cols + x + i] = code(s[i]);
          p.al[y * cols + x + i] = al;
        }
    };
  const wide = (s) => text(FONT, s, 0, 0.05).w;
  function words(list) {
    const p = blank(),
      v = document.createElement('canvas'),
      s = small(),
      c = v.getContext('2d', { willReadFrequently: true }),
      x0 = s ? 18 : 64,
      cap = Math.min(s ? 62 : H * 0.19, (s ? W - 36 : W * 0.42) / Math.max(...list.map(wide))),
      top = s ? 78 : (H - cap * (1 + (list.length - 1) * 1.45)) / 2 + 6;
    v.width = cols * 2;
    v.height = rows * 3;
    c.scale(2 / gx, 3 / gy);
    flagAt = [x0 + (wide('the flag') - wide('flag')) * cap - gx, top + cap * 1.4];
    list.forEach((str, n) => {
      const t = text(FONT, str, 0, 0.05),
        y = top + cap + n * cap * 1.45;
      c.beginPath();
      t.glyphs.forEach((k) =>
        k.cs.forEach((q) => {
          for (let i = 0; i < q.length; i += 2) c[i ? 'lineTo' : 'moveTo'](x0 + (q[i] - t.l) * cap, y - q[i + 1] * cap);
          c.closePath();
        }),
      );
      c.fill();
    });
    const d = c.getImageData(0, 0, v.width, v.height).data,
      o = new Float32Array(v.width * v.height);
    for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] / 255;
    write(abc, o, cols, rows, p.ch);
    return p;
  }
  // all characters in a row, each in a cell of cw by ch pixels
  const stamps = () => {
    const v = document.createElement('canvas'),
      c = v.getContext('2d');
    v.width = cw * 95;
    v.height = ch;
    c.font = `600 ${gx * D * 1.64}px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 1; i < 95; i++) c.fillText(String.fromCharCode(32 + i), (i + 0.5) * cw, ch * 0.53);
    return v;
  };
  function size() {
    W = innerWidth;
    H = innerHeight;
    D = Math.min(devicePixelRatio, 1.5); // as sharp as scenes.js draws
    const s = small();
    cw = Math.round((s ? 4.1 : clamp(W / 205, 6.4, 9.5)) * D); // whole pixels, so that a character can be copied as it is
    ch = Math.round(cw * 1.75);
    gx = cw / D;
    gy = ch / D;
    cols = Math.ceil(W / gx);
    rows = Math.ceil(H / gy);
    cells = new Uint8Array(cols * rows * 4);
    sheet.size(cells, cols, rows, stamps(), 95, gx, gy);
    const name = 'Antonio B. Garcia Jr. ';
    RAW = blank();
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const k = Math.floor(x / 3) + y * Math.ceil(cols / 3),
          b = name.charCodeAt(k % name.length),
          n = y * cols + x;
        RAW.ch[n] = x % 3 === 2 || y * gy < (s ? 60 : 80) ? 0 : HEX[x % 3 ? b & 15 : b >> 4];
        RAW.al[n] = 70;
      }
    TITLE = words(['Capture', 'the flag']);
    DUMP = blank();
    cx = s ? W / 2 : W * 0.74;
    cy = s ? H * 0.62 : H * 0.53;
    unit = s ? W * 0.36 : Math.min(W * 0.182, H * 0.36);
    box.size(cols, rows, gx, gy, cx, cy, unit);
    A = new Float32Array(cols * rows * 6);
    B = new Float32Array(cols * rows * 6);
    Ac = new Uint8Array(cols * rows);
    Bc = new Uint8Array(cols * rows);
    look(0, 0);
    beat = -1;
    lens = null;
    const x0 = Math.round((s ? 16 : W * 0.5) / gx),
      w = Math.floor((s ? W - 32 : W * 0.5 - 64) / gx),
      y0 = Math.ceil((s ? 122 : 100) / gy),
      h = Math.floor((s ? H * 0.4 - 46 : H - 160) / gy),
      per = Math.max(4, Math.floor((w - 6) / 4)),
      msg = `${SAY.ctf} `.repeat(90);
    dump = { x0: x0 + 6, y0, h, per, msg };
    for (let j = 0; j < h; j++) {
      put(DUMP, x0, y0 + j, (j * per).toString(16).padStart(4, '0'), 130);
      for (let i = 0; i < per; i++) {
        const l = msg[(j * per + i) % msg.length];
        put(DUMP, x0 + 6 + i * 3, y0 + j, l.charCodeAt(0).toString(16).padStart(2, '0'), 235);
        put(DUMP, x0 + 6 + per * 3 + i, y0 + j, l, 140);
      }
    }
  }
  function look(now, f) {
    // the folder and what is in it, as characters, 24 times a second
    const k = Math.floor(now * 24);
    if (k === beat) return;
    beat = k;
    shot = box.render(CALM ? 1 : now, ease(f * 2.4), mouse.x, mouse.y);
    for (let y = 0; y < shot.h; y++) {
      const q = (shot.h - 1 - y) * shot.w;
      for (let x = 0, i = y * shot.w; x < shot.w; x++, i++) {
        A[i] = shot.A[(q + x) * 4] / 255;
        B[i] = shot.B[(q + x) * 4] / 255;
      }
    }
    write(abc, A, cols, rows, Ac);
    write(abc, B, cols, rows, Bc);
  }
  // even parts of the folder are written in bytes, its edges in whatever character fits
  const even = (o, x, y) => {
    let a = 1,
      b = 0;
    for (let k = 0; k < 6; k++) {
      const v = o[(y * 3 + (k >> 1)) * cols * 2 + x * 2 + (k & 1)];
      a = Math.min(a, v);
      b = Math.max(b, v);
    }
    return a > 0.12 && b < 0.82 && b - a < 0.14;
  };
  const tone = (o, x, y) => {
    let m = 0;
    for (let k = 0; k < 6; k++) m = Math.max(m, o[(y * 3 + (k >> 1)) * cols * 2 + x * 2 + (k & 1)]);
    return m;
  };
  return {
    size,
    // age: seconds since you arrived. f: 0 the folder, 1 the hex dump. Returns true while anything is moving
    draw(c, age, f, now, dt) {
      const t1 = CALM ? 2 : clamp((age - 0.15) / 1.5) * 1.5,
        t3 = f * 1.5,
        tick = Math.floor(now * 22),
        near = f > 0.98 && !small(),
        s = small(),
        see = f < 0.95;
      if (see) {
        look(now, f);
        const F = [cx + shot.flag[0] * unit, cy - shot.flag[1] * unit],
          own = !s && mouse.px > -1e3,
          idle = [cx + Math.sin(now * 0.75) * unit * 0.95, cy + Math.sin(now * 1.17 + 0.8) * unit * 0.42 - unit * 0.1],
          to = CALM ? F : own ? [mouse.px, mouse.py] : idle;
        lens ||= [...to];
        const e = CALM ? 1 : 1 - Math.exp(-dt * (own ? 16 : 5));
        lens[0] += (to[0] - lens[0]) * e;
        lens[1] += (to[1] - lens[1]) * e;
        const on = age > 1.6 && Math.hypot(lens[0] - F[0], lens[1] - F[1]) < unit * 0.5;
        found = CALM ? 1 : clamp(found + (on ? dt : -dt) * 1.4);
        if (age < 0.1) found = 0;
      }
      const g = ease(clamp((age - 1.3) / 0.7)),
        R = unit * lerp(0.52, 0.95, ease(found)) * g + f * Math.max(W, H) * 0.9,
        say = Math.round(PRIZE.length * clamp(found * 1.5 - 0.5));
      cells.fill(0);
      for (let y = 0, n = 0; y < rows; y++)
        for (let x = 0; x < cols; x++, n++) {
          const o = noise[(n * 31) & 8191] * 0.5;
          let k = RAW.ch[n],
            a = RAW.al[n],
            hot = 0,
            goal = k,
            col = 0;
          // what belongs here once it has settled: the title, or the folder, or what is in it
          let w = TITLE.ch[n],
            wa = 255,
            wc = w && found > 0.5 && y * gy > flagAt[1] && x * gx > flagAt[0] ? 1 : 0;
          if (see && !w) {
            const l = Math.hypot((x + 0.5) * gx - lens[0], (y + 0.5) * gy - lens[1]) + (noise[(n * 13) & 8191] - 0.5) * gx * 3;
            if (l < R) {
              w = Bc[n];
              if (w) {
                const r = ((shot.h - 2 - y * 3) * shot.w + x * 2) * 4;
                wc = shot.B[r + 1] > 100 || shot.B[r + 5] > 100 ? 1 : 0;
                wa = wc ? 150 + 105 * tone(B, x, y) : 90 + 130 * tone(B, x, y);
              }
              if (l > R - gx * 2.2 && Ac[n]) {
                w = 1 + Math.floor(noise[(n * 7 + tick * 131) & 8191] * 93.9);
                wa = 255;
                wc = 0;
              }
            } else {
              w = Ac[n];
              if (w) {
                wa = 50 + 205 * tone(A, x, y);
                if (even(A, x, y)) {
                  w = HEX[Math.floor(noise[(n * 17) & 8191] * 15.99)];
                  wa += 25;
                }
              }
            }
          }
          if (t1 - o >= 1) {
            k = goal = w;
            a = wa;
            col = wc;
          } else if (t1 > o) {
            hot = t1 - o;
            goal = w;
          }
          if (t3 > 0) {
            const q = t3 - o;
            if (q >= 1) {
              k = goal = DUMP.ch[n];
              a = DUMP.al[n];
              col = hot = 0;
            } else if (q > 0) {
              hot = q;
              goal = DUMP.ch[n];
            }
          }
          if (hot) {
            if (!goal && !k) continue;
            k = 1 + Math.floor(noise[(n * 7 + tick * 131) & 8191] * 93.9);
            a = goal ? 200 : 200 * (1 - hot);
          }
          if (near && k && y >= dump.y0 && y < dump.y0 + dump.h && x >= dump.x0 && x < dump.x0 + dump.per * 3) {
            const i = Math.floor((x - dump.x0) / 3),
              d = Math.hypot((dump.x0 + i * 3 + 1) * gx - mouse.px, (y + 0.5) * gy - mouse.py);
            if (d < 84) {
              k = (x - dump.x0) % 3 === 0 ? code(dump.msg[((y - dump.y0) * dump.per + i) % dump.msg.length]) : 0;
              a = 255;
              col = 1;
            } else if (a === 235) a = 190;
          }
          if (!k) continue;
          cells[n * 4] = k;
          cells[n * 4 + 1] = a;
          cells[n * 4 + 2] = col * 255;
        }
      sheet.draw(c);
      c.globalAlpha = clamp(1 - f * 5);
      if (say && f < 0.2) {
        c.fillStyle = red;
        c.font = `600 ${s ? 15 : clamp(W / 72, 17, 28)}px ${MONO}`;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.fillText(PRIZE.slice(0, say).padEnd(PRIZE.length, '\u00a0'), cx, cy + unit * 1.16);
      }
      c.globalAlpha = 1;
      return !CALM && see;
    },
  };
}
