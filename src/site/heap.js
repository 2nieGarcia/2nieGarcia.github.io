// Games: fat cartoon letters. The title drops in and bounces, then the names of what I am making rain down on it and everything ends in a heap you can throw around
import * as C from 'cannon-es';
import { T, shapes } from './three.js';
import { small, clamp, lerp, CALM, random, text, mouse, wake, relief } from './kit.js';
import FONT from './data/chunky.js';
const VH = 10,
  FOV = 30,
  DEEP = 0.42,
  G = 44,
  COLOR = ['#ffffff', '#e5341a', '#2454ff', '#ffffff', '#ff8cc6', '#1fae6a'],
  LINE = '#1a1400',
  rand = random(29);
export function heap() {
  const cv = document.createElement('canvas');
  cv.className = 'gl heap';
  cv.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(cv, document.querySelector('.step'));
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(FOV, 1, 1, 100),
    load = relief(r, scene),
    world = new C.World({ gravity: new C.Vec3(0, -G, 0), allowSleep: true });
  r.setClearColor(0, 0);
  r.outputColorSpace = T.LinearSRGBColorSpace;
  world.solver.iterations = 8;
  world.defaultContactMaterial.friction = 0.4;
  world.defaultContactMaterial.restitution = 0.42;
  const toy = new C.Material('toy'),
    glass = new C.Material('glass');
  world.addContactMaterial(new C.ContactMaterial(toy, glass, { friction: 0, restitution: 0.2 })); // the sides are slippery, or a letter gets wedged in mid-air
  const black = new T.MeshBasicMaterial({ color: LINE, side: T.BackSide }),
    geo = {},
    letters = [],
    dark = (h) => new T.Color(h).multiplyScalar(0.66);
  [
    ['Games', 0],
    ['Ghost', 1],
    ['Payroll', 1],
    ['Godot', 1],
    ['Games', 1],
  ].forEach(([str, kind], w) => {
    const t = text(FONT, str, 0, 0.03);
    t.glyphs.forEach((k, i) => {
      const xs = k.cs.flatMap((q) => q.filter((_, j) => j % 2 === 0)),
        ys = k.cs.flatMap((q) => q.filter((_, j) => j % 2)),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys),
        at = [(x0 + x1) / 2, (y0 + y1) / 2];
      geo[k.c] ||= [0, 0.045].map((o) =>
        new T.ExtrudeGeometry(shapes(k, at), {
          depth: DEEP,
          bevelEnabled: true,
          bevelThickness: 0.02 + o,
          bevelSize: 0.012 + o,
          bevelSegments: 1,
          curveSegments: 1,
        }).translate(0, 0, -DEEP / 2),
      );
      const color = COLOR[(letters.length * 5 + w) % COLOR.length],
        box = new T.Group(),
        spin = new T.Group();
      spin.add(
        new T.Mesh(geo[k.c][0], [new T.MeshBasicMaterial({ color }), new T.MeshBasicMaterial({ color: dark(color) })]),
        new T.Mesh(geo[k.c][1], black),
      );
      box.add(spin);
      scene.add(box);
      box.visible = false;
      letters.push({
        box,
        spin,
        kind,
        i,
        id: letters.length,
        x: at[0] - t.l,
        y: at[1],
        sx: x1 - x0,
        sy: y1 - y0,
        rowW: t.w,
        rise: at[1],
        body: null,
        size: 1,
        q: 0,
        qv: 0,
        v: 0,
        py: 0,
        wait: 0,
        hits: 0,
        a: rand(),
        b: rand(),
        c: rand(),
        mode: 'off',
      });
    });
  });
  let W,
    H,
    vw,
    big,
    loose,
    floor,
    mode = 0,
    walls = [];
  const rest = (l) => [(-l.rowW / 2 + l.x) * big, floor + l.rise * big];
  const face = (x, y, z) => {
    const q = new C.Quaternion();
    q.setFromVectors(new C.Vec3(0, 0, 1), new C.Vec3(x, y, z).unit());
    return q;
  };
  const free = (l, up) => {
    const s = l.size,
      b = (l.body = new C.Body({
        mass: 1,
        material: toy,
        shape: new C.Box(new C.Vec3((l.sx * loose) / 2, (l.sy * loose) / 2, (DEEP * loose) / 2 + 0.03)),
        sleepSpeedLimit: 0.45,
        sleepTimeLimit: 0.35,
        linearDamping: 0.03,
        angularDamping: 0.16,
      })),
      p = l.box.position;
    l.mode = 'free';
    l.size = s;
    b.position.set(clamp(p.x, -vw / 2 + 0.7, vw / 2 - 0.7), p.y + (up ? 0.1 : 0), (l.c - 0.5) * 0.7);
    b.quaternion.copy(l.spin.quaternion);
    b.velocity.set((l.a - 0.5) * (up ? 9 : 4), up ? 7 + l.b * 6 : -6, 0);
    b.angularVelocity.set((l.a - 0.5) * 7, (l.b - 0.5) * 7, (l.c - 0.5) * 10);
    b.addEventListener('collide', (e) => {
      const n = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (n > 5) l.qv -= Math.min(n, 22) * 0.34;
    });
    world.addBody(b);
  };
  const drop = (l) => {
    if (l.body) {
      world.removeBody(l.body);
      l.body = null;
    }
  };
  const api = {
    canvas: cv,
    size() {
      W = innerWidth;
      H = innerHeight;
      r.setPixelRatio(Math.min(devicePixelRatio, load.max));
      r.setSize(W, H, false);
      vw = (VH * W) / H;
      cam.aspect = W / H;
      cam.position.set(0, 0, VH / 2 / Math.tan((FOV * Math.PI) / 360));
      cam.updateProjectionMatrix();
      floor = -VH / 2 + (api.strip() * VH) / H;
      const t = letters[0].rowW;
      big = Math.min((vw - (small() ? 36 : 128) * (VH / H)) / t, VH * 0.46);
      loose = small() ? 0.82 : clamp(vw / 12.5, 0.9, 1.5);
      walls.forEach((b) => world.removeBody(b));
      walls = [
        [0, floor, 0, 0, 1, 0],
        [-vw / 2 + 0.2, 0, 0, 1, 0, 0],
        [vw / 2 - 0.2, 0, 0, -1, 0, 0],
        [0, 0, -1, 0, 0, 1],
        [0, 0, 1, 0, 0, -1],
      ].map(([x, y, z, ...n], i) => {
        const b = new C.Body({ mass: 0, shape: new C.Plane(), ...(i && { material: glass }) });
        b.position.set(x, y, z);
        b.quaternion.copy(face(...n));
        world.addBody(b);
        return b;
      });
      world.bodies.forEach((b) => b.mass && b.wakeUp());
    },
    strip: () => (small() ? 58 : 56), // pixels of floor below the letters
    off() {
      if (!mode) return;
      mode = 0;
      letters.forEach((l) => {
        drop(l);
        l.mode = 'off';
        l.box.visible = false;
      });
    },
    // 1: the title. 2: the heap
    to(n) {
      if (n === mode) return;
      const was = mode;
      mode = n;
      letters.forEach((l) => {
        if (n === 1 && l.kind) {
          drop(l);
          l.mode = was === 2 ? 'away' : 'off';
          l.v = 0;
          return;
        }
        if (n === 1) {
          drop(l);
          const [x, y] = rest(l);
          if (was === 2) {
            l.mode = 'home';
            return;
          }
          l.mode = 'fall';
          l.size = big;
          l.v = 0;
          l.hits = 0;
          l.wait = l.i * 0.11;
          l.spin.rotation.set(0, 0, (l.a - 0.5) * 0.9);
          l.box.position.set(x, CALM ? y : VH * 0.85 + l.b, 0);
          if (CALM) {
            l.mode = 'home';
            l.spin.rotation.set(0, 0, 0);
          }
          return;
        }
        if (l.kind) {
          l.mode = 'queue';
          l.wait = CALM ? 0 : 0.15 + (l.id - 5) * 0.075;
          l.size = loose;
        } else {
          if (l.mode === 'off') {
            l.size = loose;
            l.box.position.set((l.a - 0.5) * vw * 0.7, VH * 0.7, 0);
          }
          l.box.visible = true;
          free(l, was === 1);
        }
      });
    },
    // shift and cut follow the page this belongs to: pixels down, and the height at which the next page covers it
    draw(dt, shift, cut, dim) {
      load.watch(dt);
      let live = false;
      if (grab?.l.body) {
        const b = grab.l.body;
        b.wakeUp();
        b.velocity.set((grab.x - b.position.x) * 15, (grab.y - b.position.y) * 15, -b.position.z * 8);
        b.angularVelocity.scale(0.9, b.angularVelocity);
        live = true;
      }
      for (const l of letters)
        if (l.mode === 'queue') {
          live = true;
          l.wait -= dt;
          if (l.wait <= 0) {
            l.box.position.set(((small() ? 0 : 0.22) + (l.a - 0.5) * (small() ? 0.8 : 0.42)) * vw, VH * 0.62 + l.b * 2, 0);
            l.spin.rotation.set(l.a * 2 - 1, l.b * 2 - 1, l.c * 6);
            l.box.visible = true;
            free(l, false);
          }
        }
      if (world.bodies.some((b) => b.mass && b.sleepState !== C.Body.SLEEPING)) {
        live = true;
        acc = CALM && !grab ? 4 : Math.min(acc + dt, 0.05);
        while (acc >= 1 / 120) {
          world.step(1 / 120);
          acc -= 1 / 120;
        }
      }
      for (const l of letters) {
        const p = l.box.position;
        if (l.mode === 'fall') {
          live = true;
          l.box.visible = true;
          l.wait -= dt;
          if (l.wait > 0) {
            l.box.visible = false;
            continue;
          }
          const y = rest(l)[1];
          l.v -= G * 1.15 * dt;
          p.y += l.v * dt;
          l.spin.rotation.z *= Math.exp(-dt * (l.hits ? 12 : 2));
          if (p.y < y) {
            p.y = y;
            l.qv -= Math.min(9, -l.v * 0.4);
            l.v *= l.hits < 2 ? -0.36 : 0;
            if (++l.hits > 2) {
              l.mode = 'home';
              l.v = 0;
            }
          }
        } else if (l.mode === 'home') {
          const [x, y] = rest(l),
            e = CALM ? 1 : 1 - Math.exp(-dt * 8);
          p.x += (x - p.x) * e;
          p.y += (y - p.y) * e;
          p.z += -p.z * e;
          l.size += (big - l.size) * e;
          l.spin.quaternion.slerp(ZERO, e);
          l.box.visible = true;
          if (Math.abs(x - p.x) + Math.abs(y - p.y) + Math.abs(big - l.size) > 0.004) live = true;
        } else if (l.mode === 'away') {
          l.v += 60 * dt;
          p.y += l.v * dt;
          live = true;
          if (p.y > VH || CALM) {
            l.mode = 'off';
            l.box.visible = false;
          }
        } else if (l.mode === 'free') {
          p.copy(l.body.position);
          l.spin.quaternion.copy(l.body.quaternion);
          if (Math.abs(loose - l.size) > 0.003) {
            l.size += (loose - l.size) * (1 - Math.exp(-dt * 9));
            live = true;
          }
        }
        // squash and stretch: a soft spring that every hard landing pushes
        if (!CALM && (Math.abs(l.q) > 0.002 || Math.abs(l.qv) > 0.02)) {
          l.qv += (-l.q * 420 - l.qv * 15) * dt;
          l.q = clamp(l.q + l.qv * dt, -0.38, 0.3);
          live = true;
        } else l.q = l.qv = 0;
        const foot = l.mode === 'fall' || l.mode === 'home' ? (l.sy * l.size * l.q) / 2 : 0;
        l.box.scale.set(l.size * (1 - l.q * 0.55), l.size * (1 + l.q), l.size);
        l.spin.position.y = foot / Math.max(0.01, l.size);
      }
      cam.position.x = mouse.x * 0.9;
      cam.lookAt(mouse.x * 0.15, 0, 0);
      cv.style.visibility = 'visible';
      cv.style.transform = shift ? `translateY(${shift}px)` : '';
      cv.style.clipPath = cut < H ? `inset(0 0 ${Math.max(0, H - cut + shift)}px 0)` : '';
      cv.style.filter = dim ? `brightness(${1 - dim})` : '';
      r.render(scene, cam);
      return live;
    },
    where: () =>
      letters.map((l) => [l.spin.children.length && l.mode, +l.box.position.x.toFixed(2), +l.box.position.y.toFixed(2)]),
    hide() {
      cv.style.visibility = 'hidden';
    },
    find: (e) => {
      if (mode !== 2 || cv.style.visibility === 'hidden') return null;
      pt.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
      ray.setFromCamera(pt, cam);
      const x = ray.intersectObjects(letters.filter((l) => l.body).map((l) => l.spin))[0];
      return x ? letters.find((l) => l.spin === x.object.parent) : null;
    },
  };
  let grab = null,
    acc = 0;
  const ZERO = new T.Quaternion(),
    ray = new T.Raycaster(),
    pt = new T.Vector2(),
    at = (e) => ({ x: (e.clientX / W - 0.5) * vw, y: (0.5 - e.clientY / H) * VH });
  // a mouse throws the letters. A finger taps them, so that a swipe always moves the page
  let tap = null;
  cv.addEventListener('pointerdown', (e) => {
    const l = api.find(e);
    tap = null;
    if (!l) return;
    if (e.pointerType !== 'mouse') {
      tap = { x: e.clientX, y: e.clientY };
      return;
    }
    grab = { l, ...at(e) };
    cv.setPointerCapture(e.pointerId);
    wake();
  });
  cv.addEventListener('pointermove', (e) => {
    if (grab) {
      Object.assign(grab, at(e));
      wake();
    } else if (e.pointerType === 'mouse') cv.style.cursor = api.find(e) ? 'grab' : '';
  });
  cv.addEventListener('pointerup', (e) => {
    if (!tap || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) return;
    const p = at(e);
    letters.forEach((l) => {
      const near = l.body ? 1 - Math.hypot(l.body.position.x - p.x, l.body.position.y - p.y) / 2.4 : 0;
      if (near <= 0) return;
      l.body.wakeUp();
      l.body.velocity.set((l.body.position.x - p.x) * 5 + l.a - 0.5, 8 + near * 14, 0);
      l.body.angularVelocity.set(l.a * 8 - 4, l.b * 8 - 4, l.c * 14 - 7);
    });
  });
  for (const t of ['pointerup', 'pointercancel'])
    cv.addEventListener(t, () => {
      grab = null;
      wake();
    });
  return api;
}
