// The buttons of the list page: a drawer of folders, and every folder is made of its own field.
// Machine learning is the sheet of patients with the one the model missed, software a stack of layers with code on top, capture the flag a hex dump with the flag in it, games a heap of letters.
// All of it is printed in the folder's own ink, faintly, so that the names stay the loudest thing on the page. Red is only for the one thing to find
// li: where the HTML button goes [x, y, w, h]. word: the name on the tab. up: how far a folder rises under the mouse
import { mix, small, random } from './kit.js';
import { paper } from './grain.js';
import { SAY } from './facts.js';
const MONO = '"JetBrains Mono", monospace',
  RED = '#ff4a35';
export function ways({ W, H, D, m, low, top, names, tones, setIn, wide }) {
  const s = small(),
    last = names.length - 1,
    full = W - m * 2,
    h = (H - top - (s ? 112 : low ? 86 : 142)) / names.length,
    th = h * 0.56,
    pad = s ? 18 : 28,
    r = s ? 10 : 14,
    cap = Math.min(th * 0.5, (full - r * 2 - pad * 2 - 8) / Math.max(...names.map(wide)));
  return names.map((name, k) => {
    const tw = wide(name) * cap + pad * 2,
      tx = ((full - r * 2 - tw) * k) / last, // every tab a step further to the right
      y = top + k * h,
      path = new Path2D(),
      l = m,
      e = m + full,
      a = m + tx,
      [bg, ink] = tones[k],
      high = k < last ? h + 12 : h - th + 12, // what is seen of the front, and a little more for when the next folder rises
      front = cover(k, full, high, h - th, s ? 66 : 230, ink, D),
      layer = s ? 3 : 4;
    path.moveTo(l, H + 40);
    if (k) {
      path.arcTo(l, y + th, l + r, y + th, r);
      path.arcTo(a, y + th, a, y + th - r, r);
    }
    path.arcTo(a, y, a + r, y, r);
    path.arcTo(a + tw, y, a + tw, y + r, r);
    path.arcTo(a + tw, y + th, a + tw + r, y + th, r);
    path.arcTo(e, y + th, e, y + th + r, r);
    path.lineTo(e, H + 40);
    path.closePath();
    return {
      li: [m, y, full, k < last ? h + th : h],
      css: `--th:${th}px;clip-path:polygon(0 ${th}px,${tx}px ${th}px,${tx}px 0,${tx + tw}px 0,${tx + tw}px ${th}px,100% ${th}px,100% 100%,0 100%)`,
      word: setIn(name, a + pad, y + (th + cap) / 2 + 2, cap),
      up: s ? -5 : -10,
      paint(c) {
        // software: the other layers stick out behind the first one
        const back = k === 1 ? [0.3, 0.2, 0.1].map((v) => mix(bg, '#000000', v)) : [],
          line = 1.5;
        for (const [d, o] of [
          [7, 0.1],
          [3, 0.16],
        ]) {
          c.lineWidth = d * 2 + line;
          c.strokeStyle = `rgba(0,0,0,${o})`;
          c.save();
          c.translate(0, -back.length * layer);
          c.stroke(path);
          c.restore();
        }
        back.forEach((tone, i) => {
          c.save();
          c.translate(0, (i - back.length) * layer);
          c.fillStyle = tone;
          c.fill(path);
          c.restore();
        });
        paper(c, tones[k], D);
        c.fill(path);
        c.drawImage(front, m, y + th, full, high);
        c.lineWidth = line;
        c.strokeStyle = mix(bg, '#ffffff', 0.35);
        c.stroke(path);
      },
    };
  });
}
// the front of the drawer, over the last folder
export function drawer(c, { W, H, D, y, list }) {
  paper(c, list, D);
  c.fillRect(0, y, W, H);
  c.fillStyle = mix(list[0], '#000000', 0.4);
  c.fillRect(0, y, W, 3);
}

// the front of a folder, drawn once. The last pixels of its width (free) stay empty for the number of projects and the arrow. open: the height that no tab ever covers
function cover(k, w, h, open, free, ink, D) {
  const v = document.createElement('canvas'),
    c = v.getContext('2d'),
    s = small(),
    end = w - free,
    rand = random(11);
  v.width = Math.max(1, w * D);
  v.height = Math.max(1, h * D);
  c.scale(D, D);
  if (k === 0) {
    const q = s ? 15 : 21,
      cols = Math.floor((end - q * 0.6) / q),
      missed = [Math.floor(cols * 0.16), 1];
    for (let j = 0; j * q < h; j++)
      for (let i = 0; i < cols; i++) {
        const hit = i === missed[0] && j === missed[1];
        c.globalAlpha = hit ? 1 : 0.2;
        c.fillStyle = hit ? RED : ink;
        c.beginPath();
        c.arc((i + 1.1) * q, (j + 0.95) * q, q * 0.22, 0, 7);
        c.fill();
      }
  } else if (k === 1) {
    const size = Math.min(s ? 12 : 18, (open - 8) / 3.5);
    c.font = `500 ${size}px ${MONO}`;
    c.fillStyle = ink;
    c.globalAlpha = 0.5;
    const code = [
      ['if last_three > forecast:', '    warn(family)'],
      ['if drifting:', '    timer.pause()'],
      ['- [x] Read for 20 minutes', '- [ ] Sleep before midnight'],
    ];
    let x = s ? 16 : 28;
    for (const part of code) {
      const wide = Math.max(...part.map((t) => c.measureText(t).width));
      if (x + wide > end) break;
      part.forEach((t, i) => c.fillText(t, x, size * 1.75 + i * size * 1.5));
      x += wide + size * 3;
    }
  } else if (k === 2) {
    const size = s ? 11 : 14,
      gx = size * 0.62,
      gy = size * 1.35,
      cols = Math.floor((end - 14) / gx),
      bytes = [...SAY.ctf].map((t) => t.charCodeAt(0).toString(16).padStart(2, '0')).join(' ') + ' ',
      near = s ? 6 : 18,
      from = near + ((3 - ((near + cols) % 3)) % 3); // on the grid of the other bytes: the few bytes that spell flag
    c.font = `500 ${size}px ${MONO}`;
    for (let j = 0; (j + 1) * gy < h + gy; j++)
      for (let i = 0; i < cols; i++) {
        const red = j === 1 && i >= from && i < from + 11;
        c.fillStyle = red ? RED : ink;
        c.globalAlpha = red ? 1 : 0.24;
        c.fillText(red ? '66 6c 61 67'[i - from] : bytes[(i + j * cols) % bytes.length], 14 + i * gx, (j + 1.1) * gy);
      }
  } else {
    const size = s ? 34 : Math.min(54, h * 0.85);
    c.textAlign = 'center';
    c.font = `800 ${size}px Onest`;
    c.fillStyle = ink;
    const names = [...'GhostPayrollGodot'],
      step = (t) => c.measureText(t).width * 0.5 + size * 0.62,
      loose = Math.max(1, Math.min(1.5, (end - size) / names.reduce((a, t) => a + step(t), 0)));
    let x = size * 0.8;
    for (let i = 0; i < names.length && x < end - size * 0.4; i++) {
      const t = names[i];
      c.save();
      c.translate(x, h * 0.9 + (rand() - 0.5) * size * 0.2);
      c.rotate((rand() - 0.5) * 0.7);
      c.globalAlpha = 0.16;
      c.fillText(t, 0, 0);
      c.restore();
      x += step(t) * loose;
    }
  }
  // it thins out towards the number of projects
  const thin = c.createLinearGradient(end * 0.45, 0, end, 0);
  thin.addColorStop(0, '#000');
  thin.addColorStop(1, '#0000');
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = thin;
  c.fillRect(0, 0, w, h);
  return v;
}
