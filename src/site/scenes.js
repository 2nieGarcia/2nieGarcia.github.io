// The 3D behind the first screens of three fields. One renderer draws all of them, and each picture is copied into the page, so it can slide, zoom and be cut off like everything else
import { T } from './three.js';
import { CALM, small, clamp, lerp, ease, random, mouse, picture } from './kit.js';
const out = (t) => 1 - (1 - clamp(t)) ** 4,
  MONO = '"JetBrains Mono", monospace';
const cv = document.createElement('canvas'),
  r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
r.setClearColor(0, 0);
r.outputColorSpace = T.LinearSRGBColorSpace;
let W = 1,
  H = 1,
  max = 1.5,
  slow = 0;
export const fitScenes = () => {
  W = innerWidth;
  H = innerHeight;
  r.setPixelRatio(Math.min(devicePixelRatio, max));
  r.setSize(W, H, false);
};
export const watch = (dt) => {
  slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 8 && max > 0.75) {
    slow = 0;
    max = max > 1 ? 1 : 0.7;
    fitScenes();
  }
};
const shoot = (c, scene, cam) => {
  r.setRenderTarget(null);
  r.render(scene, cam);
  c.drawImage(cv, 0, 0, W, H);
};

/* ---------- machine learning: nothing, then points settle into the title from left to right. The same points then become a hundred patients ---------- */
export function cloud(dot) {
  const u = {
      size: { value: new T.Vector2() },
      turn: { value: 0 },
      tilt: { value: 0 },
      mixed: { value: 0 },
      dpr: { value: 1 },
      deep: { value: 300 },
      s: { value: new T.Vector2(3, 5) },
      hot: { value: new T.Color(dot) },
      t: { value: 0 },
      born: { value: 0 },
    },
    scene = new T.Scene(),
    cam = new T.Camera();
  let pts = null;
  const mat = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: u,
    vertexShader: `in vec2 grid;in vec4 seed;in float red;out vec4 col;out float soft;uniform vec2 size,s;uniform float turn,tilt,mixed,dpr,deep,t,born;uniform vec3 hot;
  void main(){vec2 c=size*.5;float d=size.y*1.9,z=seed.z*deep,e=clamp(mixed*1.55-seed.x*.55,0.,1.);e=e*e*(3.-2.*e);vec3 a=vec3((position.xy-c)*(d-z)/d,z),b=vec3(grid-c,0.),p=mix(a,b,e);float n=clamp((born-position.x/size.x*.5-seed.y*.22)/.38,0.,1.),y=1.-n;y=y*y*y;p+=y*size.y*.16*vec3(seed.x-1.,seed.w*1.6-.5,seed.z*2.);p+=vec3(sin(seed.w*6.3),cos(seed.w*9.1),seed.z)*sin(e*3.1416)*size.y*.12;
  float off=min(1.,abs(sin(turn))*1.4);p+=vec3(sin(t*.5+seed.w*30.),cos(t*.4+seed.x*30.),0.)*off*size.y*.02;float q=cos(turn),w=sin(turn);p=vec3(p.x*q+p.z*w,p.y,p.z*q-p.x*w);q=cos(tilt);w=sin(tilt);p=vec3(p.x,p.y*q-p.z*w,p.z*q+p.y*w);
  float k=d/max(d-p.z,d*.12);vec2 f=p.xy*k+c;float blur=abs(p.z)/size.y*off*7.;float g=mix(s.x*(.75+.5*seed.x),s.y,e);gl_PointSize=(g*k+blur)*dpr*min(1.,n*3.);soft=clamp(blur/(g+blur)*1.3,0.08,1.);float light=mix(1.,g*g/((g+blur*.75)*(g+blur*.75)),off);col=vec4(mix(vec3(.94,.965,1.),hot,red),max(light,.1)*mix(1.,.88,off)*n);gl_Position=vec4(f.x/size.x*2.-1.,1.-f.y/size.y*2.,0.,1.);}`,
    fragmentShader:
      'precision highp float;in vec4 col;in float soft;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.,a=(1.-smoothstep(1.-max(soft,fwidth(d)*1.3),1.,d))*col.a;if(a<.004)discard;o=vec4(col.rgb,a);}',
  });
  return {
    // ink: the title drawn in a canvas. discs: where the hundred patients go, [x, y]. R: how big they are. hot: the one that is red
    size(ink, discs, R, hot) {
      const d = ink.getContext('2d').getImageData(0, 0, ink.width, ink.height).data,
        q = random(31),
        at = [];
      for (let y = 0; y < ink.height; y++)
        for (let x = 0; x < ink.width; x++) if (d[(y * ink.width + x) * 4 + 3] > 140) at.push([x, y]);
      const n = small() ? 9000 : 24000,
        pos = [],
        grid = [],
        seed = [],
        red = [];
      for (let i = 0; i < n; i++) {
        const p = at[Math.floor(q() * at.length)] || [0, 0],
          m = i % 100,
          a = q() * 6.283,
          l = Math.sqrt(q()) * R * 0.94,
          g = (q() + q() + q() - 1.5) / 1.5;
        pos.push(p[0] + q(), p[1] + q(), 0);
        grid.push(discs[m][0] + Math.cos(a) * l, discs[m][1] + Math.sin(a) * l);
        seed.push(q(), q(), g, q());
        red.push(m === hot ? 1 : 0);
      }
      if (pts) {
        scene.remove(pts);
        pts.geometry.dispose();
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('grid', new T.Float32BufferAttribute(grid, 2));
      g.setAttribute('seed', new T.Float32BufferAttribute(seed, 4));
      g.setAttribute('red', new T.Float32BufferAttribute(red, 1));
      pts = new T.Points(g, mat);
      pts.frustumCulled = false;
      scene.add(pts);
      u.size.value.set(W, H);
      u.deep.value = Math.min(W, H) * 0.95;
      u.s.value.set(clamp(Math.sqrt(at.length / n) * 1.5, 1.5, 5.5), Math.max(2, R * 0.3));
    },
    draw(c, age, f, now) {
      u.dpr.value = r.getPixelRatio();
      u.t.value = now;
      u.born.value = age - 0.15;
      u.turn.value = mouse.x * 0.07 * (1 - f) - Math.sin(ease(f) * Math.PI) * 0.75;
      u.tilt.value = mouse.y * 0.05 * (1 - f);
      u.mixed.value = f;
      shoot(c, scene, cam);
    },
  };
}

/* ---------- software: one app taken apart, layer by layer. Two of the layers then turn to face you and become the projects ---------- */
export function layers(look) {
  const scene = new T.Scene(),
    FOV = 24,
    cam = new T.PerspectiveCamera(FOV, 1, 10, 20000),
    U = 660,
    V = 440,
    D = 20,
    iso = new T.Quaternion(),
    flat = new T.Quaternion(),
    e0 = new T.Euler(),
    slabs = [];
  const round = (w, h, q) => {
    const s = new T.Shape(),
      x = -w / 2,
      y = -h / 2;
    s.moveTo(x + q, y);
    s.lineTo(x + w - q, y);
    s.absarc(x + w - q, y + q, q, -Math.PI / 2, 0);
    s.lineTo(x + w, y + h - q);
    s.absarc(x + w - q, y + h - q, q, 0, Math.PI / 2);
    s.lineTo(x + q, y + h);
    s.absarc(x + q, y + h - q, q, Math.PI / 2, Math.PI);
    s.lineTo(x, y + q);
    s.absarc(x + q, y + q, q, Math.PI, Math.PI * 1.5);
    return s;
  };
  const face = (bg, draw) => {
    const v = document.createElement('canvas'),
      c = v.getContext('2d');
    v.width = U * 2;
    v.height = V * 2;
    c.scale(2, 2);
    c.beginPath();
    c.roundRect(0, 0, U, V, 26);
    c.fillStyle = bg;
    c.fill();
    c.clip();
    draw(c);
    const t = new T.CanvasTexture(v);
    t.anisotropy = 8;
    return t;
  };
  const shade = (() => {
    const v = document.createElement('canvas'),
      c = v.getContext('2d');
    v.width = 330;
    v.height = 250;
    for (let i = 0; i < 26; i++) {
      c.fillStyle = 'rgba(0,0,0,.062)';
      c.beginPath();
      c.roundRect(i * 1.7, i * 1.7, 330 - i * 3.4, 250 - i * 3.4, 44 - i);
      c.fill();
    }
    return new T.CanvasTexture(v);
  })();
  const write = (c, font, x, y, gap, rows) => {
    c.font = font;
    c.textBaseline = 'alphabetic';
    rows.forEach(([s, col], i) => {
      c.fillStyle = col;
      c.fillText(s, x, y + i * gap);
    });
  };
  // from the bottom up. What is written on them is how Narai and Bantay-Dagitab work
  const LIST = [
    [
      'What it measures',
      '#171c28',
      '#0c0f17',
      (c) => {
        write(c, '600 30px Onest', 40, 66, 0, [['Power, every 15 minutes', '#ffffff']]);
        picture(c, 'bantay', 40, 96, U - 80, V - 136, 1, look('#8ea2c8'));
      },
    ],
    [
      'What it keeps',
      '#b9c6dc',
      '#8292b0',
      (c) =>
        write(c, `500 27px ${MONO}`, 42, 76, 50, [
          ['# Today', '#12151c'],
          ['- [x] Read for 20 minutes', '#33405c'],
          ['- [x] Stretch', '#33405c'],
          ['- [ ] Sleep before midnight', '#33405c'],
          ['', ''],
          ['Plain files, in a folder you pick', '#12151c'],
        ]),
    ],
    [
      'What it decides',
      '#2340e8',
      '#152aa6',
      (c) =>
        write(c, `500 27px ${MONO}`, 42, 76, 50, [
          ['if last_three > forecast:', '#ffffff'],
          ['    warn(family)', '#ff9d8c'],
          ['', ''],
          ['if drifting:', '#ffffff'],
          ['    timer.pause()', '#ff9d8c'],
        ]),
    ],
    [
      'What you see',
      '#ffffff',
      '#a9b4c8',
      (c) => {
        write(c, '600 30px Onest', 40, 66, 0, [['Habits', '#12151c']]);
        c.fillStyle = '#ff4a35';
        c.beginPath();
        c.arc(U - 56, 55, 13, 0, 7);
        c.fill();
        picture(c, 'narai', 40, 96, U - 80, V - 136, 1, look('#2340e8'));
      },
    ],
  ];
  LIST.forEach(([name, top, side, draw]) => {
    const g = new T.Group(),
      body = new T.Mesh(
        new T.ExtrudeGeometry(round(U, V, 26), {
          depth: D,
          bevelEnabled: true,
          bevelSize: 2,
          bevelThickness: 2,
          bevelSegments: 2,
          curveSegments: 10,
        }).translate(0, 0, -D),
        [new T.MeshBasicMaterial({ color: top }), new T.MeshBasicMaterial({ color: side })],
      ),
      lid = new T.Mesh(new T.PlaneGeometry(U, V), new T.MeshBasicMaterial({ map: face(top, draw), transparent: true }));
    lid.position.z = 2.6;
    const dark = new T.Mesh(
      new T.PlaneGeometry(U, V),
      new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    );
    dark.position.z = 3.2;
    dark.renderOrder = 2;
    g.add(body, lid, dark);
    scene.add(g);
    slabs.push({ g, dark, name, from: new T.Vector3() });
  });
  const floor = new T.Mesh(
    new T.PlaneGeometry(U * 1.2, V * 1.25),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
  );
  scene.add(floor);
  let S, mid, gap, tiles;
  const n = new T.Vector3(),
    v = new T.Vector3();
  return {
    size(to) {
      tiles = to;
      cam.aspect = W / H;
      cam.position.z = H / 2 / Math.tan((FOV * Math.PI) / 360);
      cam.far = cam.position.z * 4;
      cam.updateProjectionMatrix();
      S = small() ? (W * 0.66) / U : Math.min((W * 0.34) / U, (H * 0.6) / U);
      mid = small() ? [0, -H * 0.13] : [W * 0.135, -H * 0.015];
      gap = small() ? H * 0.105 : H * 0.145;
    },
    // age opens it up, f turns two of the layers into tiles. Returns where the labels go
    draw(c, age, f) {
      e0.set(-0.98 + mouse.y * 0.14, 0, 0.66 + mouse.x * 0.22, 'XYZ');
      iso.setFromEuler(e0);
      n.set(0, 0, 1).applyQuaternion(iso);
      const marks = [];
      slabs.forEach((s, i) => {
        const a = out((age - 0.35 - (3 - i) * 0.09) / 1.5),
          open = (i - 1.5) * lerp(0.17, 1, a) * gap,
          tile = i === 3 ? tiles[0] : i === 0 ? tiles[1] : null,
          e = ease(clamp((f - (tile ? 0.04 : 0)) / (tile ? 0.74 : 0.6)));
        s.from.set(mid[0], mid[1], 0).addScaledVector(n, open / Math.max(0.3, n.y));
        if (tile) {
          v.set(tile[0] + tile[2] / 2 - W / 2, H / 2 - tile[1] - tile[3] / 2, 0);
          s.g.position.lerpVectors(s.from, v, e);
          s.g.position.z += Math.sin(e * Math.PI) * H * (i ? 0.5 : 0.25);
          s.g.quaternion.copy(iso).slerp(flat, e);
          s.g.scale.set(lerp(S, tile[2] / U, e), lerp(S, tile[3] / V, e), lerp(S, 0.05, e));
        } else {
          s.g.position.copy(s.from);
          s.g.position.y -= e * H * 1.5;
          s.g.quaternion.copy(iso);
          s.g.scale.setScalar(S);
        }
        s.dark.visible = i < 3 && f < 0.5;
        s.dark.material.opacity = lerp(0.75, 0.3, a) * (1 - f * 2);
        if (f < 0.12 && !small()) {
          v.set(U / 2, V * 0.1, 0)
            .applyMatrix4(s.g.matrixWorld.compose(s.g.position, s.g.quaternion, s.g.scale))
            .project(cam);
          marks.push([s.name, ((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2]);
        }
      });
      floor.position.copy(slabs[0].from).addScaledVector(n, -S * 70);
      floor.quaternion.copy(iso);
      floor.scale.setScalar(S);
      floor.material.opacity = 0.34 * clamp(1 - f * 4);
      shoot(c, scene, cam);
      return marks;
    },
  };
}

/* ---------- a page of characters. cells: one pixel per character [which one, how strong, red or not]. atlas: all characters in a row ---------- */
export function print(ink, red) {
  const u = {
      cells: { value: null },
      atlas: { value: null },
      size: { value: new T.Vector2() },
      high: { value: 1 },
      n: { value: 1 },
    },
    tone = (h) => new T.Color(h),
    scene = new T.Scene(),
    cam = new T.Camera();
  scene.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: { ...u, ink: { value: tone(ink) }, red: { value: tone(red) } },
        transparent: true,
        blending: T.NoBlending,
        depthTest: false,
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `precision highp float;uniform sampler2D cells,atlas;uniform vec2 size;uniform float high,n;uniform vec3 ink,red;out vec4 o;
  void main(){vec2 p=vec2(gl_FragCoord.x,high-gl_FragCoord.y)/size;ivec2 at=ivec2(p);if(at.x>=textureSize(cells,0).x||at.y>=textureSize(cells,0).y){o=vec4(0.);return;}
  vec4 k=texelFetch(cells,at,0);vec2 q=fract(p);float a=k.r==0.?0.:textureLod(atlas,vec2((floor(k.r*255.+.5)+q.x)/n,q.y),0.).a*k.g;o=vec4(mix(ink,red,k.b)*a,a);}`,
      }),
    ),
  );
  scene.children[0].frustumCulled = false;
  return {
    // gx, gy: the size of one character on the page
    size(data, cols, rows, atlas, n, gx, gy) {
      u.cells.value?.dispose();
      u.atlas.value?.dispose();
      u.cells.value = new T.DataTexture(data, cols, rows);
      u.atlas.value = Object.assign(new T.CanvasTexture(atlas), {
        flipY: false,
        generateMipmaps: false,
        minFilter: T.LinearFilter,
      });
      u.n.value = n;
      this.cell = [gx, gy];
    },
    draw(c) {
      const d = r.getPixelRatio();
      u.cells.value.needsUpdate = true;
      u.size.value.set(this.cell[0] * d, this.cell[1] * d);
      u.high.value = cv.height;
      shoot(c, scene, cam);
    },
  };
}

/* ---------- capture the flag: a closed folder, and the same folder with the flag inside it. Both are only looked at as brightness ---------- */
export function folder() {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, -20, 20),
    shut = new T.Scene(),
    inside = new T.Scene(),
    g = new T.Group(),
    h = new T.Group();
  shut.add(g);
  inside.add(h);
  const plate = (pts, depth, tone, z, tilt) => {
    const s = new T.Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), tone);
    m.position.set(0, -0.72, z);
    m.rotation.x = tilt;
    g.add(m);
    return m;
  };
  const paint = (a, b, stripe = 0) =>
    new T.ShaderMaterial({
      uniforms: { a: { value: a }, b: { value: b }, stripe: { value: stripe } },
      vertexShader:
        'varying vec3 n;varying vec3 q;void main(){n=normalize(normalMatrix*normal);q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 n;varying vec3 q;uniform float a,b,stripe;void main(){float l=abs(n.z)>.6?mix(a,b,clamp(q.y/1.45+.12*q.x,0.,1.)):.95;if(stripe>.5&&q.y>.1&&abs(n.z)>.6)l=mod(q.y*9.,1.)<.42&&abs(q.x)<.78?.3:.96;gl_FragColor=vec4(l,0.,0.,1.);}',
      side: T.DoubleSide,
    });
  const back = [
      [-1.06, 0],
      [1.06, 0],
      [1.06, 1.34],
      [0.02, 1.34],
      [-0.14, 1.52],
      [-0.92, 1.52],
      [-1.06, 1.38],
    ],
    front = [
      [-1.06, 0],
      [1.06, 0],
      [1.13, 1.14],
      [-1.13, 1.14],
    ],
    sheet = (w, y) => [
      [-w, 0.06],
      [w, 0.06],
      [w, y],
      [-w, y],
    ];
  plate(back, 0.04, paint(0.2, 0.42), -0.16, -0.04);
  plate(sheet(0.95, 1.43), 0.01, paint(0.9, 0.9, 1), -0.08, 0);
  plate(sheet(0.95, 1.31), 0.01, paint(0.9, 0.9, 1), -0.02, 0.05).position.x = 0.04;
  const lid = plate(front, 0.04, paint(0.34, 0.74), 0.05, 0.2);
  // the x-ray: only the outline of the folder is left
  const wire = (pts, z, tilt) => {
    const l = new T.LineLoop(
      new T.BufferGeometry().setFromPoints(pts.map(([x, y]) => new T.Vector3(x, y, 0))),
      new T.LineBasicMaterial({ color: new T.Color(0.55, 0, 0), depthWrite: false }),
    );
    l.position.set(0, -0.72, z);
    l.rotation.x = tilt;
    l.renderOrder = -1;
    h.add(l);
    return l;
  };
  wire(back, -0.16, -0.04);
  const lid2 = wire(front, 0.05, 0.2);
  const pole = new T.Mesh(
    new T.CylinderGeometry(0.026, 0.026, 1.3, 12),
    new T.MeshBasicMaterial({ color: new T.Color(1, 0, 0) }),
  );
  pole.position.set(-0.5, -0.02, 0);
  const ball = new T.Mesh(new T.SphereGeometry(0.055, 14, 10), pole.material);
  ball.position.set(-0.5, 0.66, 0);
  h.add(pole, ball);
  const wind = { value: 0 },
    flag = new T.Mesh(
      new T.PlaneGeometry(1.08, 0.66, 40, 16).translate(0.54, 0, 0),
      new T.ShaderMaterial({
        uniforms: { t: wind },
        side: T.DoubleSide,
        vertexShader:
          'uniform float t;varying float l;void main(){vec3 p=position;float k=p.x/1.08,a=p.x*7.5-t*5.+p.y*1.2;p.z+=sin(a)*.14*k;p.y+=sin(a*.85+.6)*.085*k-k*k*.06;l=.6+.4*cos(a)*min(1.,k*2.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: 'varying float l;void main(){gl_FragColor=vec4(l,1.,0.,1.);}',
      }),
    );
  flag.position.set(-0.48, 0.29, 0);
  h.add(flag);
  let w = 0,
    ht = 0,
    A,
    B,
    rt = [],
    last = '',
    turn = true;
  const spot = new T.Vector3(),
    busy = [false, false];
  return {
    // cols and rows of characters, the middle of the folder in pixels, and how many pixels one world unit is
    size(cols, rows, gx, gy, x, y, unit) {
      w = cols * 2;
      ht = rows * 3;
      rt.forEach((k) => k.dispose());
      rt = [0, 1].map(() => new T.WebGLRenderTarget(w, ht, { samples: 4 }));
      A = new Uint8Array(w * ht * 4);
      B = new Uint8Array(w * ht * 4);
      cam.left = -x / unit;
      cam.right = (cols * gx - x) / unit;
      cam.top = y / unit;
      cam.bottom = (y - rows * gy) / unit;
      cam.updateProjectionMatrix();
      last = '';
      turn = true;
    },
    render(t, open, mx, my) {
      wind.value = t;
      for (const k of [g, h]) k.rotation.set(0.12 + my * 0.25, -0.34 + mx * 0.5, 0);
      lid.rotation.x = lid2.rotation.x = 0.2 + open * 1.1;
      const key = [open, mx, my].map((v) => v.toFixed(3)).join(); // the closed folder only changes when it turns, and the flag is read back every second frame
      [
        [shut, A],
        [inside, B],
      ].forEach(([s, o], i) => {
        if (busy[i] || (i ? (turn = !turn) : key === last)) return;
        r.setRenderTarget(rt[i]);
        r.render(s, cam);
        if (!i) last = key;
        if (CALM) return r.readRenderTargetPixels(rt[i], 0, 0, w, ht, o);
        // the pixels arrive a moment later: waiting for them here held up the page for 13 ms
        busy[i] = true;
        const done = () => (busy[i] = false);
        r.readRenderTargetPixelsAsync(rt[i], 0, 0, w, ht, o).then(done, done);
      });
      r.setRenderTarget(null);
      spot.set(0.06, 0.27, 0).applyMatrix4(h.matrixWorld);
      return { A, B, w, h: ht, flag: [spot.x, spot.y] };
    },
  };
}
