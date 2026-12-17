// Small helpers, type outlines, project pictures, and the stepper that turns one gesture into one step
import { pictureOf } from './pics.js';
import { P } from './facts.js';

/* ---------- small helpers ---------- */
export const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches,
  small = () => innerWidth <= 1000;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  },
  out = (t) => 1 - Math.pow(1 - clamp(t), 4);
export const mix = (a, b, t) => {
  const p = (h, i) => parseInt(h.slice(i, i + 2), 16);
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(lerp(p(a, i), p(b, i), clamp(t)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
export const random = (s) => () => {
  s = (s * 16807) % 2147483647;
  return s / 2147483647;
};
export const fonts = (...f) =>
  Promise.race([
    Promise.all(f.map((x) => document.fonts.load(x))).then(() => document.fonts.ready),
    new Promise((r) => setTimeout(r, 4000)),
  ]);

/* ---------- glyph outlines ---------- */
// a line of text as contours, one unit = cap height. The width axis brings the line as close as it can to the wanted width
export function text(font, str, want = 0, track = 0.02) {
  const { cap, g } = font,
    vary = g[Object.keys(g)[0]].w.length > 1,
    sp = (m) => (vary ? [0.14, 0.26, 0.4][m] : 0.24),
    sum = (m) => [...str].reduce((s, c) => s + (c === ' ' ? sp(m) : g[c].w[m]) + track, -track) / cap;
  let lo = 0,
    t = 0;
  if (vary) {
    const w = [0, 1, 2].map(sum);
    lo = want > w[1] ? 1 : 0;
    t = clamp((want - w[lo]) / (w[lo + 1] - w[lo]));
  }
  const hi = vary ? lo + 1 : 0,
    out = [];
  let x = 0;
  for (const c of str) {
    if (c === ' ') {
      x += (lerp(sp(lo), sp(hi), t) + track) / cap;
      continue;
    }
    const A = g[c].m[lo],
      B = g[c].m[hi],
      w = lerp(g[c].w[lo], g[c].w[hi], t) / cap;
    out.push({ c, x, w, cs: A.map((k, i) => k.map((v, j) => (j % 2 ? 0 : x) + lerp(v, B[i][j], t) / cap)) });
    x += w + track / cap;
  }
  let l = Infinity,
    r = -Infinity;
  for (const o of out)
    for (const k of o.cs)
      for (let i = 0; i < k.length; i += 2) {
        l = Math.min(l, k[i]);
        r = Math.max(r, k[i]);
      }
  return { glyphs: out, l, r, w: r - l };
}
export const signed = (k) => {
  let s = 0;
  for (let i = 0, n = k.length; i < n; i += 2) s += k[i] * k[(i + 3) % n] - k[(i + 2) % n] * k[i + 1];
  return s / 2;
};
export const within = (x, y, k) => {
  let r = false;
  for (let i = 0, n = k.length, j = n - 2; i < n; j = i, i += 2)
    if (k[i + 1] > y !== k[j + 1] > y && x < ((k[j] - k[i]) * (y - k[i + 1])) / (k[j + 1] - k[i + 1]) + k[i]) r = !r;
  return r;
};
export const turn = (gl) => Math.sign(gl.cs.map(signed).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)));
export const holesOf = (gl) => {
  const m = turn(gl);
  return gl.cs.filter((k) => Math.sign(signed(k)) !== m);
};

/* ---------- project pictures. look: { ink, mark, font, cell(c, x, y, w, h, kind, t, i) } ---------- */
const parts = {},
  cellsOf = (id) =>
    (parts[id] ||= (() => {
      const a = [];
      pictureOf(id).draw((x, y, w, h, k) => a.push([x, y, w, h, k]));
      return a;
    })());
export function picture(c, id, x, y, w, h, t, look) {
  // fits the picture in a box and returns its scale
  const q = pictureOf(id),
    cells = cellsOf(id),
    px = look.px || clamp(w / 34, 12, 21),
    above = look.bare ? 0 : Math.max(0, ...q.notes.filter((k) => k[3] && k[2] < 0).map((k) => k[0].length)) * px * 1.3 + 4,
    below = look.bare ? 0 : Math.max(0, ...q.notes.filter((k) => !k[3] && k[2] >= q.h).map((k) => k[0].length)) * px * 1.3 + 10,
    s = Math.min(w / q.w, (h - above - below) / q.h),
    X = x + (look.bare ? (w - q.w * s) / 2 : 0),
    Y = y + above + (h - above - below - q.h * s) / 2,
    n = cells.length;
  cells.forEach(([a, b, cw, ch, k], i) =>
    look.cell(c, X + a * s, Y + b * s, cw * s, ch * s, k, clamp(t * 1.9 - (i / n) * 0.9), i),
  );
  if (look.bare) return s;
  const u = clamp(t * 2.4 - 1.4);
  if (u > 0) {
    c.globalAlpha = u;
    look.point?.(c, X + q.mark[0] * s, Y + q.mark[1] * s, s, u);
    c.fillStyle = look.ink;
    c.font = `${look.weight || 600} ${px}px ${look.font}`;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    q.notes.forEach(([ls, a, b, up]) =>
      ls.forEach((l, i) =>
        c.fillText(l, X + a * s, Y + b * s + (up ? -(ls.length - 1 - i) * px * 1.3 - (b < 0 ? 0 : 4) : px + i * px * 1.3)),
      ),
    );
    c.globalAlpha = 1;
  }
  return s;
}

/* ---------- the stepper: one gesture moves one step, however big or small the gesture is ---------- */
let dirty = true;
export const wake = () => {
  dirty = true;
};
// draw(x, dt, now, o, shown): x is the step you are at, with fractions on the way; o is how far project number shown is opened. Return true to keep drawing while at rest
// last(): the last step. pass(i): whether step i is only passed on the way to the next one. side(i): a sideways swipe at step i, when no project is open. opened(n): project n was opened, or -1. jump(i): what a menu button does, when it is not simply "go to step i". look(n): how the picture of project n is drawn
export function stepper(draw, { speed = 4, fold = 5, last, pass, jump, look, side, opened }) {
  let x = 0,
    v = 0,
    to = 0,
    then = 0,
    busy = -1e4,
    open = -1,
    shown = -1,
    o = 0,
    ov = 0,
    born = 0,
    aim = null;
  const panels = $$('.panel');
  const show = (n) => {
    if (n === open) return;
    const was = open;
    open = n;
    busy = performance.now();
    dirty = true;
    if (n >= 0) {
      shown = n;
      born = was >= 0 ? performance.now() : 0;
      panels[n].scrollTop = 0;
      panels[n].classList.remove('in');
      // the next project comes in from its own side
      panels[n].style.setProperty('--from', `${Math.sign(n - was) * 70}px`);
      if (was >= 0) requestAnimationFrame(() => panels[n].classList.add('in'));
    }
    opened?.(n);
    // the button to focus may still be hidden, so this is tried again on every frame until it shows
    aim = () => {
      const b = n >= 0 ? panels[n].querySelector('[data-shut]') : $$(`[data-open="${was}"]`).find((e) => !e.closest('.panel'));
      if (b && (b.closest('[inert]') || getComputedStyle(b).visibility !== 'visible')) return;
      b?.focus({ preventScroll: true, focusVisible: false });
      aim = null;
    };
  };
  const go = (i) => {
      i = clamp(i, 0, last());
      show(-1);
      if (i === to) return;
      aim = null;
      to = i;
      busy = performance.now();
      dirty = true;
    },
    pick = (i) => {
      show(-1);
      aim = null;
      jump ? jump(i) : go(i);
    };
  const on = (d) => go(to + d + (pass?.(to + d) ? d : 0));
  const by = (d) => {
    const q = open + d;
    if (open >= 0 && P[q]?.in === P[open].in) show(q);
    else if (open >= 0 && d < 0) show(-1);
    else on(d);
  };
  // sideways: the projects of one field. Before the first one is the field itself, after the last one there is nothing
  const across = (d) => {
    const q = open + d;
    if (open < 0) {
      if (d > 0) side?.(to);
    } else if (P[q]?.in === P[open].in) show(q);
    else if (d < 0) show(-1);
  };
  // up and down with a finger: the fields, whatever project is open
  const along = (d) => (open >= 0 && d < 0 ? show(-1) : on(d));
  // an opened project or the chat may be longer than its place: it scrolls first, and only a new gesture at its end moves on
  const inPanel = (d, at) => {
    const e = panels[open] ?? at?.closest('.log');
    return e && (d > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 2 : e.scrollTop > 1);
  };
  // a trackpad keeps sending events after the fingers lift. They shrink, so only a pause or a push harder than the last event counts as a new gesture
  let sum = 0,
    used = false,
    size = 0,
    when = 0;
  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        return;
      }
      const now = performance.now(),
        flat = open >= 0 && Math.abs(e.deltaX) > Math.abs(e.deltaY),
        d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 30 : 1),
        a = Math.abs(d),
        gap = now - when,
        notch = a >= 80 && Math.abs(a - size) < 1;
      if (!flat && inPanel(d, e.target)) {
        when = now;
        size = a;
        used = true;
        busy = now;
        if (open >= 0 && !panels[open].contains(e.target)) panels[open].scrollTop += d;
        return;
      }
      e.preventDefault();
      if (gap > 140 || notch || a > size * 1.25 + 3) {
        if (now - busy > 260) used = false;
        if (gap > 140) sum = 0;
      }
      when = now;
      size = a;
      if (used) return;
      sum += d;
      if (Math.abs(sum) > 6) {
        (flat ? across : by)(Math.sign(sum));
        sum = 0;
        used = true;
      }
    },
    { passive: false },
  );
  let y0 = null,
    x0 = 0;
  addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      y0 = t.clientY;
      x0 = t.clientX;
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    (e) => {
      const t = e.touches[0],
        d = y0 === null ? 0 : y0 - t.clientY,
        s = y0 === null ? 0 : x0 - t.clientX;
      if (Math.abs(s) > 34 && Math.abs(s) > Math.abs(d) * 1.4) {
        if (e.cancelable) e.preventDefault();
        y0 = null;
        across(Math.sign(s));
        return;
      }
      if ((open >= 0 && y0 === null) || inPanel(d, e.target)) {
        if (Math.abs(d) > 8 && Math.abs(d) > Math.abs(s)) y0 = null;
        return;
      }
      if (e.cancelable) e.preventDefault();
      if (y0 !== null && Math.abs(d) > 22 && Math.abs(d) > Math.abs(s)) {
        along(Math.sign(d));
        y0 = null;
      }
    },
    { passive: false },
  );
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input,.log')) return;
    if (e.key === 'Escape') {
      show(-1);
      return;
    }
    const onControl = e.target.closest?.('button,a');
    const k =
      { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key] ??
      (e.key === ' ' && !onControl ? (e.shiftKey ? -1 : 1) : 0);
    if (k) {
      e.preventDefault();
      if (open >= 0 && /Left|Right/.test(e.key)) across(k);
      else if (open >= 0 && inPanel(k)) panels[open].scrollTop += k * 90;
      else by(k);
    } else if (e.key === 'Home') pick(0);
    else if (e.key === 'End') go(last());
  });
  addEventListener('click', (e) => {
    const b = e.target.closest('[data-go],[data-open],[data-shut]');
    if (b) b.dataset.go ? pick(+b.dataset.go) : show(b.dataset.open ? +b.dataset.open : -1);
  });
  // critically damped springs: no overshoot, and a new gesture midway keeps the speed it already had
  const spring = (p, q, s, w, dt) => {
    if (CALM) return [q, 0];
    const d = p - q,
      t = (s + w * d) * dt,
      k = Math.exp(-w * dt),
      n = [q + (d + t) * k, (s - w * t) * k];
    return Math.abs(n[0] - q) < 4e-4 && Math.abs(n[1]) < 0.004 ? [q, 0] : n;
  };
  const front = (now) => {
    // the opened project's page and picture
    panels.forEach((e, n) => {
      const a = n === shown ? clamp(o * 3 - 2) : 0;
      e.style.visibility = a > 0.01 ? 'visible' : 'hidden';
      e.style.opacity = a < 1 ? a.toFixed(3) : '';
      e.inert = n !== open || a < 0.9;
    });
    if (shown < 0 || o < 0.6) {
      if (o < 0.6) born = 0;
      return false;
    }
    born ||= now;
    const e = panels[shown].querySelector('canvas'),
      w = e.clientWidth,
      h = e.clientHeight,
      D = Math.min(devicePixelRatio, 2),
      t = CALM ? 1 : clamp((now - born) / 1500);
    if (!w) return false;
    if (e.width !== Math.round(w * D) || e.height !== Math.round(h * D)) {
      e.width = Math.round(w * D);
      e.height = Math.round(h * D);
      e.done = 0;
    }
    if (e.done === born) return false;
    const c = e.getContext('2d');
    c.setTransform(D, 0, 0, D, 0, 0);
    c.clearRect(0, 0, w, h);
    picture(c, P[shown].id, 14, 0, w - 28, h, t, look(shown));
    if (t >= 1) e.done = born;
    return t < 1;
  };
  const tick = (now) => {
    const dt = Math.min(0.05, (now - then) / 1000),
      goal = open >= 0 ? 1 : 0;
    then = now;
    if (x !== to && (open >= 0 || o < 0.04)) {
      [x, v] = spring(x, to, v, speed / Math.max(1, Math.abs(to - x)) ** 0.22, dt);
      dirty = true;
    } // an open project folds away before the page moves on
    if (o !== goal) {
      [o, ov] = spring(o, goal, ov, fold, dt);
      dirty = true;
    }
    if (dirty) {
      dirty = false;
      const more = draw(x, dt, now / 1000, o, shown);
      if (front(now) || more) dirty = true;
      aim?.();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame((t) => {
    then = t;
    tick(t);
  });
  // at(i): be at step i at once, used when the route is rewritten around the visitor
  const api = {
    go,
    by,
    pick,
    open: show,
    // the drawing of the opened project starts again from nothing
    redraw() {
      born = performance.now();
      dirty = true;
    },
    at(i) {
      x = to = i;
      v = 0;
      dirty = true;
    },
    get to() {
      return to;
    },
    get x() {
      return x;
    },
    get o() {
      return o;
    },
    get opened() {
      return open;
    },
  };
  window.site = api;
  return api;
}
// for the 3D concepts: on a machine that cannot keep up, shadows go first, then sharpness
export function relief(r, scene) {
  let slow = 0,
    k = 0;
  const q = {
    max: 1.75,
    watch(dt) {
      slow = dt > 0.03 ? slow + dt / 0.03 : Math.max(0, slow - 1);
      if (slow < 10 || k > 2) return;
      slow = 0;
      k++;
      if (k === 1) {
        r.shadowMap.enabled = false;
        scene.traverse((e) => {
          if (e.isLight) e.castShadow = false;
          if (e.material)
            [].concat(e.material).forEach((m) => {
              m.needsUpdate = true;
            });
        });
      }
      q.max = [1.75, 1, 0.66, 0.5][k];
      r.setPixelRatio(Math.min(devicePixelRatio, q.max));
      r.setSize(innerWidth, innerHeight, false);
    },
  };
  return q;
}
export function onSize(f) {
  f();
  addEventListener('resize', () => {
    f();
    $$('.panel canvas').forEach((e) => {
      e.done = 0;
    });
    wake();
  });
}
// where the mouse is: from -0.5 to 0.5 and eased, and in pixels as it is
export const mouse = {
  x: 0,
  y: 0,
  tx: 0,
  ty: 0,
  px: -1e4,
  py: -1e4,
  step(dt) {
    const e = 1 - Math.exp(-dt * 7);
    this.x += (this.tx - this.x) * e;
    this.y += (this.ty - this.y) * e;
    return Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 0.002;
  },
};
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !CALM) {
    mouse.px = e.clientX;
    mouse.py = e.clientY;
    mouse.tx = e.clientX / innerWidth - 0.5;
    mouse.ty = e.clientY / innerHeight - 0.5;
    wake();
  }
});
document.documentElement.addEventListener('pointerleave', () => {
  mouse.px = mouse.py = -1e4;
  wake();
});
// shows the steps in seen, { step: [transform, opacity] }, and hides the rest
export const steps = (html, seen, shut = 0) =>
  html.forEach((e) => {
    const s = seen[+e.dataset.p],
      a = s ? clamp(s[1]) * clamp(1 - shut * 3) : 0;
    e.style.visibility = a > 0.01 ? 'visible' : 'hidden';
    e.inert = a < 0.9;
    if (s) {
      e.style.transform = s[0];
      e.style.opacity = a >= 1 ? '' : a.toFixed(3);
    }
  });
