// Modern's 3D scene behind the page: an orrery. A worn stone plinth with rocks
// resting on it, three glowing orbit rings above it with small stones riding
// them, and dust and loose stones drifting through the air. The camera rises
// and turns a little as the visitor scrolls. The idea comes from ThreeUI's
// "Orrery" hero (https://threeui.com); nothing is copied from it, and the scene
// is drawn here from simple shapes.
//
// Decoration only. Needs js/vendor/three.min.js. If WebGL is missing or fails,
// the class "has-scene" is removed from <html> and the flat design shows.
// With reduced motion the scene is one still picture.

(async () => {
  const root = document.documentElement;
  const canvas = document.getElementById('scene');
  let renderer;
  const giveUp = () => {
    try {
      renderer.forceContextLoss();
    } catch (e) {}
    root.classList.remove('has-scene');
    canvas.remove();
    dispatchEvent(new Event('resize'));
  };
  if (!root.classList.contains('has-scene')) return canvas.remove();
  if (!window.THREE) return giveUp();

  // Build in steps with a pause after each; a computer far too slow gets the flat design.
  let busy = 0,
    steps = 0,
    from = performance.now();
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
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  } catch (e) {
    return giveUp();
  }
  from = performance.now();

  // ---------- Colours: night (gold light in the dark) and day (limestone and bronze) ----------
  // The page colours at the top of css/style.css belong to the same set.
  const PALETTE = {
    dark: { bg: '#0d0c0a', stone: '#a89d8d', ring: '#f2b45c', core: '#fff0cf', lamp: '#ffd9a0', dust: '#f6dcae', amb: '#4a443c' },
    light: { bg: '#e9e3d8', stone: '#bcae99', ring: '#8a5a1c', core: '#4a3010', lamp: '#fff6ea', dust: '#6e5f4b', amb: '#c9c0b2' },
  };
  const col = {};
  for (const k in PALETTE.dark) col[k] = new T.Color(PALETTE.dark[k]);

  // ---------- Helpers: a seeded random number and smooth noise ----------
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a, b) => a + (b - a) * rnd();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hash = (x, y, z) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const fade = (t) => t * t * (3 - 2 * t);
  function noise(x, y, z) {
    const X = Math.floor(x),
      Y = Math.floor(y),
      Z = Math.floor(z);
    const u = fade(x - X),
      v = fade(y - Y),
      w = fade(z - Z);
    const l = (a, b, t) => a + (b - a) * t;
    const c = (i, j, k) => hash(X + i, Y + j, Z + k);
    return l(
      l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
      l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
      w,
    );
  }
  const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.14;

  // A stone: a ball pushed in and out by noise, flattened where it rests.
  // The grey in its colour darkens the hollows; the stone colour itself comes from the theme.
  function rock(detail, s, sx = 1, sy = 1, sz = 1, base = -2, top = 2) {
    const g = new T.IcosahedronGeometry(1, detail);
    const p = g.attributes.position;
    const shade = new Float32Array(p.count * 3);
    const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const big = fbm(v.x * 1.3 + s, v.y * 1.3 + s * 0.7, v.z * 1.3);
      const fine = noise(v.x * 6 + s, v.y * 6, v.z * 6 - s);
      const grit = noise(v.x * 15 - s, v.y * 15 + s, v.z * 15);
      const d = 1 + (big - 0.5) * 0.62 + (fine - 0.5) * 0.2 + (grit - 0.5) * 0.06;
      let x = v.x * d * sx,
        y = v.y * d * sy,
        z = v.z * d * sz;
      if (y < base) y = base + (y - base) * 0.12;
      if (y > top) y = top + (y - top) * 0.1;
      p.setXYZ(i, x, y, z);
      const k = 0.55 + 0.45 * clamp(big * 1.25 - 0.1, 0, 1) - (fine > 0.72 ? 0.08 : 0);
      shade.set([k, k, k], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(shade, 3));
    g.computeVertexNormals();
    // Corners that share a place share one normal, so the stone looks worn, not cut.
    const n = g.attributes.normal,
      sum = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4);
      const a = sum.get(k) || [0, 0, 0];
      a[0] += n.getX(i);
      a[1] += n.getY(i);
      a[2] += n.getZ(i);
      sum.set(k, a);
    }
    for (let i = 0; i < p.count; i++) {
      const a = sum.get(p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4));
      v.set(a[0], a[1], a[2]).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }

  // A worn column drum: a cylinder with a chipped rim and an uneven face.
  function drumGeo(r, h, s) {
    const g = new T.CylinderGeometry(r * 0.96, r, h, small ? 48 : 72, 6);
    const p = g.attributes.position;
    const shade = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const a = Math.atan2(z, x),
        rr = Math.hypot(x, z),
        ny = y / h + 0.5;
      const wear = fbm(Math.cos(a) * 2 + s, ny * 2.5, Math.sin(a) * 2) - 0.5;
      const chip = Math.max(0, noise(Math.cos(a) * 3.2 - s, ny * 1.4, Math.sin(a) * 3.2) - 0.62) * 2.2;
      if (rr > 0.01) {
        const k = 1 + wear * 0.07 - chip * 0.12 * ny;
        x *= k;
        z *= k;
      }
      if (ny > 0.99) y += (fbm(x * 0.7 + s, 0, z * 0.7) - 0.5) * 0.18 - chip * 0.25;
      p.setXYZ(i, x, y, z);
      const c = 0.62 + 0.38 * clamp(fbm(x * 1.1 + s, y * 1.6, z * 1.1) * 1.3 - 0.15, 0, 1);
      shade.set([c, c, c], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(shade, 3));
    g.computeVertexNormals();
    return g;
  }

  const scene = new T.Scene();
  scene.fog = new T.Fog(col.bg, 20, 62);
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 140);
  const stoneMat = new T.MeshStandardMaterial({ color: col.stone, roughness: 0.96, metalness: 0, vertexColors: true });

  // ---------- The plinth and the stones on it ----------
  const plinth = new T.Group();
  plinth.position.set(0.8, -6.4, 0);
  scene.add(plinth);
  const lower = new T.Mesh(drumGeo(3.6, 1.3, 4.2), stoneMat);
  lower.position.y = -0.8;
  const drum = new T.Mesh(drumGeo(2.6, 1.0, 9.1), stoneMat);
  drum.position.set(0.35, 0.36, -0.2);
  drum.rotation.set(0.07, 0.4, -0.11);
  plinth.add(lower, drum);
  for (const [x, y, z, r, s] of [
    [-0.6, 1.25, 0.2, 0.62, 1.7],
    [3.3, -0.05, 1.6, 0.5, 7.2],
    [-3.9, -0.9, 1.9, 1.0, 2.6],
    [-2.6, -1.1, 3.2, 0.55, 3.9],
    [4.5, -1.0, 0.4, 1.15, 5.5],
    [2.2, -1.2, 3.4, 0.4, 6.4],
  ]) {
    const m = new T.Mesh(rock(3, s, r * 1.1, r * 0.86, r, -0.55), stoneMat);
    m.position.set(x, y, z);
    m.rotation.y = s;
    plinth.add(m);
  }
  if (await tooSlow()) return giveUp();

  // ---------- The rings: fine threads of light with a soft glow round them ----------
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  const lineMats = [0.95, 0.5, 0.24].map(
    (o, i) => new T.LineBasicMaterial({ color: i ? col.ring : col.core, transparent: true, opacity: o, depthWrite: false }),
  );
  const glowMat = new T.PointsMaterial({ color: col.ring, map: glowTex, size: 1.5, transparent: true, opacity: 0.13, depthWrite: false });
  const additive = [...lineMats, glowMat];

  const rings = new T.Group();
  rings.position.set(0, 1.4, 0);
  scene.add(rings);
  const spinners = [];
  const RINGS = [
    { r: 4.6, tilt: 0.42, roll: 0.14, speed: 0.05 },
    { r: 6.1, tilt: 0.62, roll: -0.2, speed: -0.034 },
    { r: 7.7, tilt: 0.3, roll: 0.26, speed: 0.022 },
  ];
  RINGS.forEach((o, n) => {
    const holder = new T.Group();
    holder.rotation.set(o.tilt, 0, o.roll);
    const spin = new T.Group();
    holder.add(spin);
    rings.add(holder);
    const strands = small ? 5 : 8;
    for (let s = 0; s < strands; s++) {
      const N = 420,
        pts = new Float32Array((N + 1) * 3),
        amp = between(0.04, 0.3),
        ph = between(0, 50);
      for (let k = 0; k <= N; k++) {
        const a = (k / N) * Math.PI * 2;
        const w = (noise(Math.cos(a) * 1.6 + ph, Math.sin(a) * 1.6, s + n * 7) - 0.5) * 2 * amp;
        const r = o.r + w;
        pts.set([Math.cos(a) * r, w * 0.7, Math.sin(a) * r], k * 3);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pts, 3));
      spin.add(new T.Line(g, lineMats[s === 0 ? 0 : s < 3 ? 1 : 2]));
    }
    const M = small ? 260 : 520,
      gp = new Float32Array(M * 3);
    for (let k = 0; k < M; k++) {
      const a = between(0, Math.PI * 2),
        r = o.r + between(-0.22, 0.22);
      gp.set([Math.cos(a) * r, between(-0.12, 0.12), Math.sin(a) * r], k * 3);
    }
    const gg = new T.BufferGeometry();
    gg.setAttribute('position', new T.BufferAttribute(gp, 3));
    spin.add(new T.Points(gg, glowMat));
    // Small stones riding the ring.
    for (let k = 0; k < (n === 1 ? 2 : 1); k++) {
      const sz = between(0.22, 0.42) + n * 0.06,
        a = n * 2.1 + k * 3.1;
      const m = new T.Mesh(rock(2, 20 + n * 3 + k, sz, sz * 0.9, sz), stoneMat);
      m.position.set(Math.cos(a) * o.r, 0, Math.sin(a) * o.r);
      spin.add(m);
    }
    spinners.push({ g: spin, speed: o.speed });
  });
  if (await tooSlow()) return giveUp();

  // ---------- Loose stones and dust in the air ----------
  const DEBRIS = small ? 70 : 150;
  const chip = rock(1, 31, 1, 0.8, 0.9);
  const debris = new T.InstancedMesh(chip, stoneMat, DEBRIS);
  const bits = [];
  for (let i = 0; i < DEBRIS; i++) {
    const near = rnd() < 0.55; // most of them stay round the orrery
    bits.push({
      p: new T.Vector3(near ? between(-12, 12) : between(-26, 26), near ? between(-6, 9) : between(-12, 16), near ? between(-9, 7) : between(-24, 10)),
      r: new T.Euler(between(0, 6), between(0, 6), between(0, 6)),
      spin: new T.Vector3(between(-0.4, 0.4), between(-0.4, 0.4), between(-0.3, 0.3)),
      drift: between(0.04, 0.16),
      s: Math.pow(rnd(), 2.2) * 0.34 + 0.04,
    });
  }
  scene.add(debris);
  const DUST = small ? 400 : 900,
    dp = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) dp.set([between(-30, 30), between(-14, 18), between(-26, 12)], i * 3);
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute('position', new T.BufferAttribute(dp, 3));
  const dustMat = new T.PointsMaterial({ color: col.dust, size: 0.06, transparent: true, opacity: 0.55, depthWrite: false });
  const dust = new T.Points(dustGeo, dustMat);
  scene.add(dust);
  additive.push(dustMat);

  // ---------- Light: the rings light the stones from above ----------
  const amb = new T.AmbientLight(col.amb, 1);
  const lamp = new T.PointLight(col.lamp, 2.4, 34, 1.4);
  lamp.position.set(0, 5, 2.5);
  const sun = new T.DirectionalLight(col.lamp, 0);
  sun.position.set(-8, 14, 10);
  const rim = new T.DirectionalLight(col.lamp, 0.35);
  rim.position.set(6, 4, -12);
  scene.add(amb, lamp, sun, rim);

  function applyTheme() {
    const dark = root.dataset.theme === 'dark';
    const p = PALETTE[dark ? 'dark' : 'light'];
    for (const k in p) col[k].set(p[k]);
    renderer.setClearColor(col.bg, 1);
    // Three.js copies a colour when a material is made, so each one is set again here.
    scene.fog.color.copy(col.bg);
    stoneMat.color.copy(col.stone);
    lineMats[0].color.copy(col.core);
    lineMats[1].color.copy(col.ring);
    lineMats[2].color.copy(col.ring);
    glowMat.color.copy(col.ring);
    dustMat.color.copy(col.dust);
    amb.color.copy(col.amb);
    for (const l of [lamp, sun, rim]) l.color.copy(col.lamp);
    for (const m of additive) {
      m.blending = dark ? T.AdditiveBlending : T.NormalBlending;
    }
    lineMats[0].opacity = dark ? 0.95 : 0.85;
    lineMats[1].opacity = dark ? 0.5 : 0.5;
    lineMats[2].opacity = dark ? 0.24 : 0.28;
    glowMat.opacity = dark ? 0.13 : 0.06;
    dustMat.opacity = dark ? 0.55 : 0.35;
    amb.intensity = dark ? 0.7 : 0.55;
    lamp.intensity = dark ? 1.5 : 0.25;
    sun.intensity = dark ? 0.12 : 1.25;
    rim.intensity = dark ? 0.3 : 0.2;
  }

  // ---------- Camera: one slow move from the opening to the end of the page ----------
  let W = 1,
    H = 1,
    scale = 1,
    goal = 0,
    prog = 0,
    mx = 0,
    my = 0,
    tmx = 0,
    tmy = 0,
    side = 0;
  const veil = document.getElementById('veil');
  const closing = document.getElementById('contact');
  let endGoal = 0,
    end = 0; // 1 when the contact section fills the window: the opening's view comes back
  let shade = -1;
  function readScroll() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    goal = clamp(scrollY / max, 0, 1);
    // The page colour comes over the scene once the opening has gone, so the text stays easy to read.
    endGoal = clamp((innerHeight * 0.9 - closing.getBoundingClientRect().top) / (innerHeight * 0.75), 0, 1);
    const v = +(0.62 * clamp(scrollY / (innerHeight * 0.8), 0, 1) * (1 - endGoal * (side ? 0.85 : 0.35))).toFixed(3);
    if (v !== shade) veil.style.opacity = shade = v;
  }
  const aim = new T.Vector3(),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    sc = new T.Vector3();
  function pose(dt, t) {
    const p = reduce ? 0 : prog;
    const turn = p * 1.1 + mx * 0.06;
    const e = reduce ? 0 : fade(end);
    const dist = 23 + p * 5 * (1 - e) + (W / H < 0.9 ? 12 : 0);
    camera.position.set(side + Math.sin(turn) * dist, 0.6 + p * 7 * (1 - e * 0.94) + my * 0.6, Math.cos(turn) * dist);
    aim.set(side, -0.6 + p * 1.5 * (1 - e), 0);
    // The camera looks from the side here, so its own right is used to keep the orrery beside the words.
    if (e && side) camera.position.x += side * (Math.cos(turn) - 1) * e, camera.position.z -= side * Math.sin(turn) * e, aim.x += side * (Math.cos(turn) - 1) * e, aim.z -= side * Math.sin(turn) * e;
    camera.lookAt(aim);
    if (!dt) return;
    for (const s of spinners) s.g.rotation.y += s.speed * dt;
    rings.rotation.y = p * 0.6;
    bits.forEach((b, i) => {
      b.r.x += b.spin.x * dt;
      b.r.y += b.spin.y * dt;
      b.r.z += b.spin.z * dt;
      b.p.y += b.drift * dt;
      if (b.p.y > 17) b.p.y = -13;
      q.setFromEuler(b.r);
      sc.setScalar(b.s);
      m.compose(b.p, q, sc);
      debris.setMatrixAt(i, m);
    });
    debris.instanceMatrix.needsUpdate = true;
    dust.rotation.y = t * 0.004;
  }
  // The stones start in place even before anything moves.
  bits.forEach((b, i) => {
    q.setFromEuler(b.r);
    sc.setScalar(b.s);
    debris.setMatrixAt(i, m.compose(b.p, q, sc));
  });

  function resize() {
    W = innerWidth;
    H = innerHeight;
    camera.aspect = W / H;
    // Wide screens: the orrery stands to the right of the opening text.
    side = W / H > 1.15 ? -4.6 : 0;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.4 : 1.6) * scale);
    renderer.setSize(W, H, false);
    readScroll();
    still();
  }
  function still() {
    pose(0, 0);
    renderer.render(scene, camera);
  }
  let burst = 0, // after light / dark the rings turn fast and slow down again
    last = 0,
    clock = 0,
    slow = 0,
    count = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = now - last;
    last = now;
    if (window.nvStill) return; // the page is changing colour or language
    const dt = Math.min(gap / 1000, 0.05);
    burst *= Math.exp(-dt * 1.5);
    clock += dt;
    prog += (goal - prog) * (1 - Math.exp(-dt * 4));
    end += (endGoal - end) * (1 - Math.exp(-dt * 4));
    mx += (tmx - mx) * (1 - Math.exp(-dt * 3));
    my += (tmy - my) * (1 - Math.exp(-dt * 3));
    pose(dt * (1 + burst * 9), clock);
    renderer.render(scene, camera);
    // Too slow? Draw fewer pixels.
    if (gap < 400 && scale > 0.55) {
      slow += gap;
      if (++count === 50) {
        if (slow / count > 26) {
          scale *= 0.78;
          resize();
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
  addEventListener('resize', resize);
  addEventListener('scroll', readScroll, { passive: true });
  new MutationObserver(() => {
    applyTheme();
    still();
    burst = 1;
  }).observe(root, { attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', giveUp);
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
