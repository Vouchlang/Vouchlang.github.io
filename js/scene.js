// The 3D landscape behind the page: a country road at night (or by day, in the
// light theme) that runs past rice fields and sugar palms to a temple. The
// camera travels along it as the visitor scrolls, one stop per section, and
// follows a tuk-tuk. The idea comes from ThreeUI's "Kage" landing page
// (https://threeui.com); the scene itself is drawn here from simple shapes.
//
// Decoration only. Needs js/vendor/three.min.js. If WebGL is missing or fails,
// the class "has-scene" is removed from <html> and the flat design shows.
// With reduced motion the scene is one still picture.
//
// It is built in steps, with a pause after each, so the page keeps answering.
// A computer far too slow for it (see tooSlow) gets the flat design instead.

(async () => {
  const root = document.documentElement;
  const canvas = document.getElementById('scene');
  const giveUp = () => {
    try {
      renderer.forceContextLoss(); // free the graphics memory, if it was taken
    } catch (e) {}
    root.classList.remove('has-scene');
    canvas.remove();
    dispatchEvent(new Event('resize'));
  };
  if (!root.classList.contains('has-scene')) return canvas.remove();
  if (!window.THREE) return giveUp();
  let busy = 0,
    steps = 0,
    from = performance.now();
  // Pause; true when the building is taking too long. Tested on a Mac slowed to
  // phone speed: the first two steps take about 17 ms and all of them about 110 ms.
  // A browser run through a translator (such as Rosetta) needs 20 to 100 times that.
  const tooSlow = async () => {
    busy += performance.now() - from;
    if ((++steps === 2 && busy > 250) || busy > 700) return true;
    await new Promise((r) => setTimeout(r, 0));
    from = performance.now();
    return false;
  };

  const T = THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(hover: none), (max-width: 760px)').matches;
  let renderer;
  // failIfMajorPerformanceCaveat: a computer without a graphics card gets the flat design.
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  } catch (e) {
    return giveUp();
  }
  from = performance.now(); // the timing starts here: making the drawing surface waits on the graphics chip, not the processor

  // ---------- Colours: a moonlit night and a sunrise ----------
  // The page colours at the top of css/style.css belong to the same set.
  const PALETTE = {
    dark: {
      skyTop: '#060c1a', skyLow: '#1d3154', fog: '#24395c', ground: '#0c1a24', road: '#3a2d2e', line: '#d9b678',
      stone: '#cf9f6c', lamp: '#ffb65e', window: '#ffa044', glow: '#f0843a', moon: '#ffe3a8', crater: '#dba964', tree: '#101f38',
      trunk: '#2b2a33', leaf: '#17392f', rice: '#10271f', riceTip: '#7f9c57', water: '#0c1b34', word: '#fff0d2',
      canopy: '#d9482b', body: '#b07a43', rider: '#182238', helmet: '#ffe3a8', tail: '#ff5a36', haze: '#ffb463', warm: '#ffc78f',
    },
    light: {
      skyTop: '#86b7cc', skyLow: '#ffe0b0', fog: '#fcd9b2', ground: '#a9b877', road: '#cf9468', line: '#fff0d6',
      stone: '#c09066', lamp: '#8a5a34', window: '#6b4336', glow: '#fff1d0', moon: '#fff6dc', crater: '#ffedc2', tree: '#7f9d8c',
      trunk: '#6a5244', leaf: '#3c6e49', rice: '#8fab5c', riceTip: '#dcb94c', water: '#9cc6cf', word: '#1b2440',
      canopy: '#cf4322', body: '#2f4a6e', rider: '#1b2440', helmet: '#f7b545', tail: '#ff5a36', haze: '#fff3cf', warm: '#ffe2bd',
    },
  };
  const col = {}; // shared THREE.Color objects, so a theme change only edits these
  for (const k in PALETTE.dark) col[k] = new T.Color(PALETTE.dark[k]);
  const night = { value: 1 }; // 1 at night, 0 by day

  // ---------- Small helpers ----------
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a, b) => a + (b - a) * rnd();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;

  // Join geometries into one, keeping positions only (all shading is flat).
  function merge(list) {
    const parts = list.map((g) => (g.index ? g.toNonIndexed() : g).attributes.position.array);
    const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(out, 3));
    return g;
  }
  const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
  const flat = (key, extra) => {
    const m = new T.MeshLambertMaterial({ flatShading: true, ...extra });
    m.color = col[key];
    return m;
  };
  const plain = (key, extra) => {
    const m = new T.MeshBasicMaterial(extra);
    m.color = col[key];
    return m;
  };
  const place = (() => {
    const o = new T.Object3D();
    return (mesh, i, x, y, z, ry, s) => {
      o.position.set(x, y, z);
      o.rotation.set(0, ry, 0);
      o.scale.setScalar(s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    };
  })();

  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0, 0.0042);
  scene.fog.color = col.fog;
  const camera = new T.PerspectiveCamera(42, 1, 0.2, 700);
  const time = { value: 0 };

  // Everything tall lives in "land"; a copy of it turned upside down, seen
  // through the water, makes the reflections.
  const land = new T.Group();

  // ---------- Light ----------
  const hemi = new T.HemisphereLight(0xffffff, 0x8899aa, 0.75);
  const back = new T.DirectionalLight(0xffffff, 0.7);
  back.position.set(60, 80, -160);
  const front = new T.DirectionalLight(0xffffff, 0.35);
  front.position.set(-40, 12, 90);
  front.color = col.warm; // lamplight on the temple front, low sun by day
  scene.add(hemi, back, front);

  if (await tooSlow()) return giveUp();
  // ---------- Sky, moon, stars ----------
  const sky = new T.Mesh(
    new T.SphereGeometry(600, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { top: { value: col.skyTop }, low: { value: col.skyLow }, fog: { value: col.fog } },
      vertexShader: 'varying float h; void main() { h = abs(normalize(position).y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top, low, fog; varying float h;
        void main() { vec3 c = mix(fog, low, smoothstep(0.0, 0.07, h)); gl_FragColor = vec4(mix(c, top, smoothstep(0.05, 0.5, h)), 1.0); }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  function drawn(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  const softDot = drawn(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.42)');
    g.addColorStop(0.6, 'rgba(255,255,255,.1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
  const MOON = [37, 74, -330];
  const halo = new T.Mesh(
    new T.PlaneGeometry(190, 190),
    plain('haze', { map: softDot, transparent: true, opacity: 0.5, depthWrite: false, fog: false }),
  );
  halo.position.set(MOON[0], MOON[1], MOON[2] - 2);
  const moon = new T.Mesh(new T.CircleGeometry(23, 64), plain('moon', { fog: false }));
  moon.position.set(...MOON);
  // Darker seas on the moon: a few soft overlapping patches.
  const seas = new T.Mesh(
    new T.CircleGeometry(23, 64),
    plain('crater', {
      transparent: true,
      depthWrite: false,
      fog: false,
      map: drawn(256, 256, (x) => {
        for (const [u, v, r] of [[92, 92, 40], [128, 74, 26], [156, 96, 30], [78, 138, 34], [170, 140, 22], [112, 178, 26], [186, 84, 14]]) {
          const g = x.createRadialGradient(u, v, r * 0.3, u, v, r);
          g.addColorStop(0, 'rgba(255,255,255,.85)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = g;
          x.fillRect(0, 0, 256, 256);
        }
      }),
    }),
  );
  seas.position.set(MOON[0], MOON[1], MOON[2] + 0.5);
  land.add(halo, moon, seas);

  {
    const p = [];
    for (let i = 0; i < 420; i++) {
      const a = between(-1.5, 1.5),
        h = between(0.1, 1.1);
      p.push(Math.sin(a) * 520 * Math.cos(h), Math.sin(h) * 520, -Math.cos(a) * 520 * Math.cos(h));
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const stars = new T.Points(g, new T.PointsMaterial({ size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.55, fog: false, depthWrite: false }));
    stars.material.color = col.moon;
    stars.name = 'stars';
    scene.add(stars);
  }

  if (await tooSlow()) return giveUp();
  // ---------- Ground, water, road ----------
  // The ground is laid in pieces around four pools, so the mirrored land shows there.
  const POOLS = [
    { z0: -20, z1: -50, x0: 4.6, x1: 46 },
    { z0: -100, z1: -152, x0: 5.5, x1: 44 },
  ];
  {
    const g = [];
    const slab = (x0, x1, z0, z1) =>
      g.push(new T.PlaneGeometry(x1 - x0, z0 - z1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2));
    let z = 60;
    for (const p of POOLS) {
      slab(-420, 420, z, p.z0);
      slab(-420, -p.x1, p.z0, p.z1);
      slab(-p.x0, p.x0, p.z0, p.z1);
      slab(p.x1, 420, p.z0, p.z1);
      z = p.z1;
    }
    slab(-420, 420, z, -420);
    scene.add(new T.Mesh(merge(g), plain('ground')));

    const w = POOLS.flatMap((p) =>
      [-1, 1].map((s) =>
        new T.PlaneGeometry(p.x1 - p.x0, p.z0 - p.z1).rotateX(-Math.PI / 2).translate((s * (p.x0 + p.x1)) / 2, -0.12, (p.z0 + p.z1) / 2),
      ),
    );
    const water = new T.Mesh(
      merge(w),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time, c: { value: col.water }, hi: { value: col.glow } },
        vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float time; uniform vec3 c, hi; varying vec3 p;
          void main() {
            float r = sin(p.z * 2.3 + sin(p.x * 0.35 + time * 0.5) * 1.6 + time * 0.8) * sin(p.z * 0.9 - p.x * 0.12 - time * 0.35);
            float s = smoothstep(0.86, 1.0, r);
            gl_FragColor = vec4(mix(c, hi, s * 0.35), 0.5 + s * 0.12);
          }`,
      }),
    );
    scene.add(water);

    const road = new T.Mesh(new T.PlaneGeometry(6.4, 210).rotateX(-Math.PI / 2).translate(0, 0.03, -52), plain('road'));
    const dashes = [];
    for (let d = 40; d > -96; d -= 5) dashes.push(new T.PlaneGeometry(0.16, 2.2).rotateX(-Math.PI / 2).translate(0, 0.06, d));
    scene.add(road, new T.Mesh(merge(dashes), plain('line')));
  }

  if (await tooSlow()) return giveUp();
  // ---------- Tree line and hills on the horizon ----------
  function ridge(z, height, rough, width) {
    const p = [];
    let last = null;
    for (let x = -width; x <= width; x += 5) {
      const y = height * (0.62 + 0.25 * Math.sin(x * 0.013 + z) + 0.13 * Math.sin(x * 0.041)) + rough * rnd();
      if (last) p.push(last[0], 0, z, x, 0, z, x, y, z, last[0], 0, z, x, y, z, last[0], last[1], z);
      last = [x, y];
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    return g;
  }
  land.add(new T.Mesh(merge([ridge(-262, 11, 5, 420), ridge(-320, 24, 2, 520)]), plain('tree')));

  if (await tooSlow()) return giveUp();
  // ---------- Temple ----------
  // A prasat tower: tiers that shrink along a lotus-bud curve, square in plan.
  const spikes = [];
  function tower(x, y, z, r, h) {
    const tiers = 8,
      pts = [];
    const curve = (t) => r * Math.pow(1 - Math.pow(t, 1.9), 0.72);
    for (let i = 0; i < tiers; i++) {
      const y0 = (i / tiers) * h * 0.9,
        y1 = ((i + 1) / tiers) * h * 0.9,
        a = curve(i / tiers);
      pts.push([a * 0.93, y0], [a * 0.93, mix(y0, y1, 0.62)], [a * 1.05, mix(y0, y1, 0.74)], [a * 1.05, mix(y0, y1, 0.9)]);
      if (i < tiers - 1)
        for (let k = 0; k < 12; k++) {
          const b = (k / 12) * Math.PI * 2;
          const q = a * 0.98 * (1 + 0.09 * Math.cos(4 * b));
          spikes.push([x + Math.cos(b) * q, y + mix(y0, y1, 0.9), z + Math.sin(b) * q, (h / tiers) * 0.55]);
        }
    }
    pts.push([r * 0.2, h * 0.9], [r * 0.24, h * 0.93], [r * 0.08, h * 0.96], [0.01, h * 1.06]);
    const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), 24);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const b = Math.atan2(a.getZ(i), a.getX(i)),
        f = 1 + 0.09 * Math.cos(4 * b);
      a.setX(i, a.getX(i) * f);
      a.setZ(i, a.getZ(i) * f);
    }
    return g.translate(x, y, z);
  }
  {
    const Z = -200,
      g = [],
      lit = [];
    // Three terraces, each with a lip.
    for (const [w, h, d, y] of [[104, 3, 66, 0], [68, 6, 46, 3], [40, 8, 30, 9]]) {
      g.push(box(w, h, d, 0, y + h / 2, Z), box(w + 1.4, 0.7, d + 1.4, 0, y + h - 0.35, Z), box(w + 1.4, 0.6, d + 1.4, 0, y + 0.3, Z));
    }
    // Galleries: lit openings behind a row of columns, under a rounded roof.
    const gallery = (w, h, x, y, z) => {
      g.push(new T.CylinderGeometry(2.3, 2.3, w, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(x, y + h, z));
      g.push(box(w, 0.6, 4.4, x, y + h, z));
      const n = Math.round(w / 2.2);
      for (let i = 0; i <= n; i++) g.push(box(0.75, h, 0.75, x - w / 2 + (w * i) / n, y + h / 2, z + 1.9));
      lit.push(new T.PlaneGeometry(w, h).translate(x, y + h / 2, z + 1));
      g.push(box(w, h, 1.4, x, y + h / 2, z - 0.2));
    };
    gallery(41, 3.4, -29, 3, Z + 29);
    gallery(41, 3.4, 29, 3, Z + 29);
    gallery(23, 3, -20, 9, Z + 20);
    gallery(23, 3, 20, 9, Z + 20);
    // Entrance halls: centre and both ends.
    const porch = (x, y, z, s) => {
      g.push(box(8 * s, 6 * s, 7 * s, x, y + 3 * s, z));
      g.push(new T.ConeGeometry(4.9 * s, 4.4 * s, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.9).translate(x, y + 8 * s, z));
      lit.push(new T.PlaneGeometry(2.6 * s, 4.4 * s).translate(x, y + 2.2 * s, z + 3.55 * s));
      g.push(box(0.8 * s, 5 * s, 0.8 * s, x - 2 * s, y + 2.5 * s, z + 3.8 * s), box(0.8 * s, 5 * s, 0.8 * s, x + 2 * s, y + 2.5 * s, z + 3.8 * s));
    };
    porch(0, 3, Z + 30, 1.25);
    porch(0, 9, Z + 21, 1.05);
    porch(0, 17, Z + 9, 1);
    g.push(tower(0, 9, Z + 29, 4.4, 14), tower(-49, 3, Z + 29, 3.6, 13), tower(49, 3, Z + 29, 3.6, 13));
    // Five main towers.
    g.push(tower(0, 17, Z, 8.6, 47));
    for (const [x, d] of [[-17, 12], [17, 12], [-17, -12], [17, -12]]) g.push(tower(x, 13, Z + d, 6, 32));
    // Stairs up the middle.
    for (let i = 0; i < 9; i++) g.push(box(9, 0.34, 1, 0, 0.17 + i * 0.34, Z + 41 - i * 0.9));
    for (let i = 0; i < 16; i++) g.push(box(6, 0.5, 0.7, 0, 9.2 + i * 0.5, Z + 24 - i * 0.55));
    const stone = flat('stone');
    land.add(new T.Mesh(merge(g), stone));
    land.add(new T.Mesh(merge(lit), plain('window')));
    const spike = new T.InstancedMesh(new T.ConeGeometry(0.34, 1, 4).translate(0, 0.4, 0), stone, spikes.length);
    spikes.forEach((s, i) => place(spike, i, s[0], s[1], s[2], 0, s[3]));
    land.add(spike);

    // Causeway between the big pools: stone path, low rails, and a fan of
    // naga heads where the rails begin.
    const c = [box(11, 0.5, 72, 0, 0.1, -131)];
    for (const s of [-1, 1]) {
      c.push(box(0.5, 0.45, 68, s * 5.1, 1.15, -131));
      for (let z = -99; z > -164; z -= 3.2) c.push(box(0.42, 0.9, 0.42, s * 5.1, 0.6, z));
      c.push(box(0.7, 2.2, 0.7, s * 5.1, 1.3, -96.6));
      for (let k = -3; k <= 3; k++)
        c.push(new T.ConeGeometry(0.42, 2.7 - Math.abs(k) * 0.28, 5).translate(0, 1.3, 0).rotateZ(-k * 0.33).translate(s * 5.1, 1.8, -96.6));
    }
    land.add(new T.Mesh(merge(c), stone));
  }

  if (await tooSlow()) return giveUp();
  // ---------- Glow of the lamps (night only) ----------
  const glows = new T.Group();
  {
    const p = [];
    for (let z = -101; z > -164; z -= 9.6) p.push(-5.1, 2, z, 5.1, 2, z);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const m = new T.PointsMaterial({ map: softDot, size: 4.6, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.85 });
    m.color = col.lamp;
    glows.add(new T.Points(g, m));
    const wash = new T.Mesh(new T.PlaneGeometry(130, 46), plain('glow', { map: softDot, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.4 }));
    wash.position.set(0, 8, -160);
    glows.add(wash);
    land.add(glows);
  }

  if (await tooSlow()) return giveUp();
  // ---------- Sugar palms ----------
  {
    const trunk = [],
      leaf = [];
    const t = new T.CylinderGeometry(0.2, 0.36, 11, 7, 6).translate(0, 5.5, 0);
    const a = t.attributes.position;
    for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + Math.sin((a.getY(i) / 11) * 1.7) * 0.5);
    trunk.push(t);
    // One fan leaf: a stalk and nine stiff rays.
    const fan = () => {
      const p = [-0.04, 0, 0, 0.04, 0, 0, 0, 1.3, 0];
      for (let k = -4; k <= 4; k++) {
        const b = k * 0.34,
          l = 1.45 - Math.abs(k) * 0.07;
        const at = (r, o) => [Math.sin(b + o) * r, 1.1 + Math.cos(b + o) * r, Math.abs(k) * 0.05];
        p.push(0, 1.1, 0, ...at(l * 0.72, -0.17), ...at(l, 0), 0, 1.1, 0, ...at(l, 0), ...at(l * 0.72, 0.17));
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      return g;
    };
    for (let i = 0; i < 40; i++) {
      const up = Math.acos(1 - 1.62 * ((i + 0.5) / 40)); // from straight up to hanging down
      leaf.push(fan().rotateY(between(-0.5, 0.5)).rotateX(up).rotateY(i * 2.4).translate(0.5, 11, 0));
    }
    const spots = [];
    const hand = [[-17.5, -14, 0.95], [36, -58, 1.15], [44, -64, 0.95], [-38, -56, 1.2], [-46, -66, 1], [11, -84, 0.8], [31, -14, 1.1], [38, -30, 1]];
    for (const [x, z, s] of hand) spots.push([x, z, s]);
    for (let i = 0; i < (small ? 26 : 46); i++) {
      const s = rnd() < 0.5 ? -1 : 1;
      spots.push([s * between(50, 130), between(-10, -215), between(0.8, 1.45)]);
    }
    const mt = new T.InstancedMesh(merge(trunk), flat('trunk'), spots.length);
    const ml = new T.InstancedMesh(merge(leaf), flat('leaf', { side: T.DoubleSide }), spots.length);
    spots.forEach(([x, z, s], i) => {
      const r = rnd() * 6.28;
      place(mt, i, x, 0, z, r, s);
      place(ml, i, x, 0, z, r, s);
    });
    mt.frustumCulled = ml.frustumCulled = false;
    land.add(mt, ml);
  }

  if (await tooSlow()) return giveUp();
  // ---------- "Hello" in Khmer, standing in the flooded field ----------
  const word = new T.Mesh(new T.PlaneGeometry(33, 16.5), plain('word', { transparent: true, side: T.DoubleSide, fog: false, depthWrite: false }));
  word.name = 'word';
  word.rotation.y = -0.12;
  function paintWord() {
    word.material.map = drawn(1024, 512, (x) => {
      x.font = '250px Siemreap, "Khmer OS", "Leelawadee UI", sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'alphabetic';
      x.fillStyle = x.strokeStyle = '#fff';
      x.lineWidth = 9;
      x.lineJoin = 'round';
      x.strokeText('សួស្តី', 512, 312, 980);
      x.fillText('សួស្តី', 512, 312, 980);
    });
    word.material.needsUpdate = true;
  }
  paintWord();
  land.add(word);

  if (await tooSlow()) return giveUp();
  // ---------- Rice ----------
  {
    const p = [],
      h = [];
    for (let b = 0; b < 6; b++) {
      const a = b * 1.05 + rnd(),
        lean = between(0.12, 0.42),
        H = between(0.65, 1.05),
        w = 0.022;
      const at = (t, side) => [
        Math.cos(a) * lean * t * t + -Math.sin(a) * w * side * (1 - t * 0.7),
        H * t,
        Math.sin(a) * lean * t * t + Math.cos(a) * w * side * (1 - t * 0.7),
      ];
      for (const [t0, t1] of [[0, 0.55], [0.55, 1]]) {
        p.push(...at(t0, -1), ...at(t0, 1), ...at(t1, 1), ...at(t0, -1), ...at(t1, 1), ...at(t1, -1));
        h.push(t0, t0, t1, t0, t1, t1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('h', new T.Float32BufferAttribute(h, 1));
    const count = small ? 3200 : 9000;
    const rice = new T.InstancedMesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { time, low: { value: col.rice }, tip: { value: col.riceTip }, fog: { value: col.fog } },
        vertexShader: `attribute float h; uniform float time; varying float k; varying float f;
          void main() {
            vec4 w = instanceMatrix * vec4(position, 1.0);
            float gust = sin(w.x * 0.16 + w.z * 0.11 + time * 1.1) + 0.5 * sin(w.x * 0.5 - time * 1.9 + w.z * 0.3);
            w.x += gust * 0.13 * h * h;
            w.z += gust * 0.06 * h * h;
            vec4 v = viewMatrix * w;
            k = h * (0.78 + 0.22 * gust);
            float d = 0.0042 * -v.z;
            f = 1.0 - exp(-d * d);
            gl_Position = projectionMatrix * v;
          }`,
        fragmentShader: `uniform vec3 low, tip, fog; varying float k; varying float f;
          void main() { gl_FragColor = vec4(mix(mix(low, tip, clamp(k * k, 0.0, 1.0)), fog, f), 1.0); }`,
      }),
      count,
    );
    const inPool = (x, z) => POOLS.some((q) => z < q.z0 + 0.6 && z > q.z1 - 0.6 && Math.abs(x) > q.x0 - 0.6 && Math.abs(x) < q.x1 + 0.6);
    let i = 0;
    while (i < count) {
      const near = rnd() < 0.62;
      const s = rnd() < 0.5 ? -1 : 1;
      const x = s * (near ? 3.7 + 13 * Math.pow(rnd(), 1.4) : between(4, 60));
      const z = near ? between(13, -100) : between(8, -165);
      // Leave the low paths between paddies empty.
      if (inPool(x, z) || Math.abs((z + 200) % 17) < 0.8 || Math.abs((Math.abs(x) + 2) % 15) < 0.5 || (Math.abs(x) < 52 && z < -152)) {
        continue;
      }
      place(rice, i++, x, 0, z, rnd() * 6.28, between(0.85, 1.35));
    }
    rice.frustumCulled = false;
    scene.add(rice);
  }

  if (await tooSlow()) return giveUp();
  // ---------- Fireflies ----------
  {
    const n = small ? 70 : 150,
      p = [],
      r = [];
    for (let i = 0; i < n; i++) {
      p.push(between(-26, 26), between(0.6, 5), between(8, -160));
      r.push(rnd() * 6.28);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('r', new T.Float32BufferAttribute(r, 1));
    const m = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time, c: { value: col.lamp }, night, px: { value: 1 } },
        vertexShader: `attribute float r; uniform float time, px; varying float a;
          void main() {
            vec3 p = position + vec3(sin(time * 0.3 + r) * 1.6, sin(time * 0.5 + r * 3.0) * 0.6, cos(time * 0.23 + r * 2.0) * 1.6);
            vec4 v = modelViewMatrix * vec4(p, 1.0);
            a = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * 1.4 + r * 5.0), 2.0)) * smoothstep(75.0, 20.0, -v.z);
            gl_PointSize = clamp(150.0 * px / -v.z, 2.0, 26.0 * px);
            gl_Position = projectionMatrix * v;
          }`,
        fragmentShader: `uniform vec3 c; uniform float night; varying float a;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            gl_FragColor = vec4(c, (smoothstep(0.3, 0.0, d) + 0.35 * smoothstep(1.0, 0.0, d)) * a * mix(0.3, 1.0, night));
          }`,
      }),
    );
    m.frustumCulled = false;
    m.name = 'flies';
    scene.add(m);
  }

  if (await tooSlow()) return giveUp();
  // ---------- Tuk-tuk: a motorbike pulling a covered carriage, facing the temple ----------
  const tuk = new T.Group();
  const wheels = [];
  {
    // The canopy is a low arch made of narrow strips, with a fringe at the back.
    const roof = [box(1.86, 0.08, 2.8, 0, 2.12, 1.2)];
    for (let i = 0; i < 9; i++) {
      const a = -0.62 + (i * 1.24) / 8;
      roof.push(new T.BoxGeometry(0.25, 0.07, 2.9).rotateZ(-a).translate(Math.sin(a) * 1.6, 0.86 + Math.cos(a) * 1.6, 1.2));
    }
    for (let i = 0; i < 9; i++) roof.push(box(0.15, 0.17, 0.03, -0.82 + i * 0.205, 1.99, 2.6));
    const body = [box(1.6, 0.12, 2.4, 0, 0.62, 1.2), box(1.6, 0.5, 0.08, 0, 0.9, 2.36), box(0.08, 0.36, 2.2, -0.78, 0.85, 1.25), box(0.08, 0.36, 2.2, 0.78, 0.85, 1.25), box(1.4, 0.16, 0.5, 0, 0.95, 1.95)];
    for (const x of [-0.76, 0.76]) for (const z of [0.12, 2.3]) body.push(box(0.06, 1.5, 0.06, x, 1.38, z));
    body.push(box(0.1, 0.1, 1.2, 0, 0.62, -0.4)); // tow bar
    body.push(box(0.26, 0.3, 1.1, 0, 0.72, -1.1), box(0.24, 0.12, 0.7, 0, 0.92, -0.85), box(0.7, 0.06, 0.06, 0, 1.12, -1.55), box(0.08, 0.6, 0.08, 0, 0.8, -1.65));
    const rider = [box(0.42, 0.62, 0.28, 0, 1.3, -0.95), box(0.1, 0.1, 0.55, -0.26, 1.35, -1.25), box(0.1, 0.1, 0.55, 0.26, 1.35, -1.25), box(0.12, 0.42, 0.16, -0.2, 0.85, -1.05), box(0.12, 0.42, 0.16, 0.2, 0.85, -1.05)];
    tuk.add(new T.Mesh(merge(roof), flat('canopy')), new T.Mesh(merge(body), flat('body')), new T.Mesh(merge(rider), flat('rider')));
    const helmet = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), flat('helmet'));
    helmet.position.set(0, 1.78, -0.98);
    tuk.add(helmet);
    const tyre = merge([new T.TorusGeometry(0.33, 0.07, 6, 16).rotateY(Math.PI / 2), box(0.04, 0.6, 0.05, 0, 0, 0), box(0.04, 0.05, 0.6, 0, 0, 0)]);
    for (const [x, z] of [[-0.88, 1.35], [0.88, 1.35], [0, -0.55], [0, -1.8]]) {
      const w = new T.Mesh(tyre, flat('rider'));
      w.position.set(x, 0.4, z);
      wheels.push(w);
      tuk.add(w);
    }
    const lights = new T.Group();
    const add = (w, h, x, y, z, o, lie, key = 'lamp') => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), plain(key, { map: softDot, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: o }));
      if (lie) m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      lights.add(m);
    };
    add(7, 15, 0, 0.12, -8, 0.5, true); // headlight on the road
    add(0.8, 0.8, -0.62, 0.86, 2.45, 1, false, 'tail');
    add(0.8, 0.8, 0.62, 0.86, 2.45, 1, false, 'tail');
    add(3.4, 2.6, 0, 1.4, 1.2, 0.35); // lamp under the canopy
    tuk.add(lights);
    tuk.userData.lights = lights;
    tuk.scale.setScalar(1.12);
    scene.add(tuk);
  }

  scene.add(land);
  const mirror = land.clone();
  mirror.scale.y = -1;
  mirror.position.y = -0.24;
  scene.add(mirror);

  if (await tooSlow()) return giveUp();
  // ---------- Theme ----------
  function applyTheme() {
    const dark = root.dataset.theme === 'dark';
    const p = PALETTE[dark ? 'dark' : 'light'];
    for (const k in p) col[k].set(p[k]);
    night.value = dark ? 1 : 0;
    scene.getObjectByName('stars').visible = dark;
    tuk.userData.lights.visible = dark;
    scene.traverse((o) => {
      if (o.material && o.material.blending === T.AdditiveBlending) o.visible = dark;
    });
    hemi.intensity = dark ? 0.62 : 0.85;
    back.intensity = dark ? 0.75 : 0.25;
    front.intensity = dark ? 0.42 : 0.2;
  }

  // ---------- Camera: one stop per section ----------
  // at = where it stands, to = what it looks at, x / y = how far the picture is
  // moved sideways / up on wide and tall screens, veil = how much the page
  // colour covers the scene while there is text on it.
  const STOPS = [
    { id: 'top', at: [1.5, 1.75, 12], to: [2, 15, -190], fov: 42, veil: 0 },
    { id: 'about', at: [6.6, 2.1, -8], to: [-3, 11, -150], fov: 44, veil: 0.74 },
    { id: 'projects', at: [-9, 8.5, -56], to: [5, 13, -200], fov: 44, veil: 0.5 },
    { id: 'teaching', at: [-15, 1.9, -92], to: [2, 17, -200], fov: 46, veil: 0.74 },
    { id: 'research', at: [16, 3.4, -100], to: [-4, 17, -200], fov: 46, veil: 0.66 },
    { id: 'skills', at: [9, 9, -112], to: [0, 24, -200], fov: 48, veil: 0.6 },
    { id: 'contact', at: [0, 2.6, -108], to: [0, 21, -200], fov: 46, veil: 0.62 },
  ].map((s) => ({ ...s, el: document.getElementById(s.id), at: new T.Vector3(...s.at), to: new T.Vector3(...s.to) }));
  const veil = document.getElementById('veil');
  let marks = [], // scroll position at which each stop is reached
    texts = [], // [top, bottom, veil] of each block of content, in page pixels
    W = 1,
    H = 1;
  function measure() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    const vh = innerHeight,
      end = root.scrollHeight - vh;
    const topOf = (el) => el.getBoundingClientRect().top + scrollY;
    marks = STOPS.map((s, i) => (i ? clamp(topOf(s.el), 1, end) : 0));
    marks[marks.length - 1] = end;
    // On phones the text spans the whole width, so the scene is covered more behind it.
    const narrow = W < 760;
    texts = STOPS.slice(1).map((s) => {
      const w = s.el.querySelector('.wrap'),
        t = topOf(w);
      return [t, t + w.offsetHeight, narrow ? s.veil + (1 - s.veil) * 0.55 : s.veil];
    });
  }
  const pos = new T.Vector3(),
    aim = new T.Vector3();
  let prog = 0,
    goal = 0,
    mx = 0,
    my = 0,
    tmx = 0,
    tmy = 0,
    tukZ = -9,
    shade = -1;
  function readScroll() {
    let i = 0;
    while (i < marks.length - 2 && scrollY > marks[i + 1]) i++;
    goal = i + clamp((scrollY - marks[i]) / Math.max(1, marks[i + 1] - marks[i]), 0, 1);
    // Cover the scene only where there is text: clear in the gaps between sections.
    const vh = innerHeight,
      a = scrollY + vh * 0.12,
      b = scrollY + vh * 0.88;
    let v = 0;
    for (const [t, e, k] of texts) v = Math.max(v, k * ease(clamp((Math.min(b, e) - Math.max(a, t)) / (vh * 0.22), 0, 1)));
    if (Math.abs(v - shade) > 0.004) veil.style.opacity = shade = v;
    // With reduced motion the picture is redrawn only when the greeting comes or goes.
    if (reduce && hello() !== shown) still();
  }
  // The greeting belongs to the opening: it fades out as the camera leaves it.
  // With reduced motion it simply goes once the opening has scrolled half away.
  let shown = -1;
  const mirrorWord = mirror.getObjectByName('word');
  const hello = () => (reduce ? +(scrollY < innerHeight * 0.45) : 1 - ease(clamp(prog / 0.5, 0, 1)));
  function pose(dt) {
    shown = hello();
    word.material.opacity = shown;
    word.visible = mirrorWord.visible = shown > 0.004;
    const i = Math.min(STOPS.length - 2, Math.floor(prog)),
      t = ease(prog - i),
      a = STOPS[i],
      b = STOPS[i + 1];
    pos.lerpVectors(a.at, b.at, t);
    aim.lerpVectors(a.to, b.to, t);
    const tall = clamp((1.25 - W / H) / 0.7, 0, 1);
    camera.aspect = W / H;
    const hero = 1 - clamp(prog * 1.4, 0, 1);
    camera.fov = mix(a.fov, b.fov, t) + tall * (16 + 9 * hero);
    camera.position.copy(pos);
    camera.position.x += mx * 0.7;
    camera.position.y += my * 0.3;
    camera.lookAt(aim);
    // At the first stop the words sit at the left (wide) or bottom (tall), so
    // the picture moves out of their way.
    camera.setViewOffset(W, H, -W * 0.17 * hero * (1 - tall), H * 0.2 * hero * tall, W, H);

    // The tuk-tuk drives ahead of the camera, then waits at the causeway.
    const want = clamp(pos.z - 21, -93, 10);
    const before = tukZ;
    tukZ += (want - tukZ) * (dt ? 1 - Math.exp(-dt * 2.2) : 1);
    const moved = tukZ - before;
    wheels.forEach((w) => (w.rotation.x += moved / 0.45));
    tuk.position.set(1.6, 0.03 + (reduce ? 0 : Math.abs(Math.sin(tukZ * 1.7)) * 0.03), tukZ);
  }

  // ---------- Drawing ----------
  let scale = 1,
    slow = 0,
    count = 0,
    lazy = false; // very slow computers: draw only while the picture changes
  function resize() {
    measure();
    const dpr = Math.min(devicePixelRatio || 1, small ? 1.4 : 1.6) * scale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    scene.getObjectByName('flies').material.uniforms.px.value = dpr;
    // On tall screens the greeting is smaller and up in the sky beside the main
    // tower, clear of the palms and the rice. On narrow wide screens it moves
    // left until its right edge is in view.
    const A = W / H,
      tall = A < 0.9,
      k = clamp((1.25 - A) / 0.7, 0, 1),
      edge = Math.tan(((21 + 12.5 * k) * Math.PI) / 180) * 64 * A * (1 - 0.34 * (1 - k));
    for (const g of [land, mirror]) {
      const w = g.getObjectByName('word');
      w.position.set(tall ? -9.5 : Math.min(17.5, edge - 9), tall ? 13.5 : 4.7, -52);
      w.scale.setScalar(tall ? 0.5 : 1);
    }
    readScroll();
    still();
  }
  function still() {
    if (reduce) prog = 0;
    pose(0);
    renderer.render(scene, camera);
  }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = now - last;
    last = now;
    if (window.nvStill) return; // the page is changing colour or language
    const dt = Math.min(gap / 1000, 0.05);
    const diff = goal - prog;
    const moving = Math.abs(diff) > 0.0004 || Math.abs(tmx - mx) + Math.abs(tmy - my) > 0.004;
    if (lazy && !moving) return;
    prog = Math.abs(diff) < 0.0004 ? goal : prog + diff * (1 - Math.exp(-dt * 4.5));
    mx += (tmx - mx) * (1 - Math.exp(-dt * 3));
    my += (tmy - my) * (1 - Math.exp(-dt * 3));
    time.value += dt;
    pose(dt);
    renderer.render(scene, camera);
    // Too slow? Draw fewer pixels first, then stop the idle movement.
    if (gap < 400 && !lazy) {
      slow += gap;
      if (++count === 50 || slow > 1500) {
        if (slow / count > 26) {
          if (scale > 0.6 && slow / count < 90) {
            scale *= 0.78;
            resize();
          } else lazy = true;
        }
        slow = count = 0;
      }
    }
  }

  applyTheme();
  resize();
  prog = reduce ? 0 : goal;
  still();
  canvas.classList.add('on');
  new ResizeObserver(resize).observe(document.body);
  addEventListener('resize', resize);
  addEventListener('scroll', readScroll, { passive: true });
  new MutationObserver(() => {
    applyTheme();
    still();
  }).observe(root, { attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', giveUp);
  if (document.fonts)
    document.fonts.load('250px Siemreap', 'សួស្តី').then(() => {
      paintWord();
      still();
    }, () => {});
  if (reduce) return;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches)
    addEventListener('pointermove', (e) => {
      tmx = (e.clientX / innerWidth - 0.5) * 2;
      tmy = -(e.clientY / innerHeight - 0.5) * 2;
    });
  requestAnimationFrame((t) => {
    last = t;
    requestAnimationFrame(frame);
  });
})();
