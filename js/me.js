// Modern only: Vouchlang as a robot software engineer in the opening, sitting on a
// stone of the orrery and typing. He keeps what people know Vouchlang by: the full
// black hair swept to one side, strong brows, thin moustache, ear stud, blue shirt,
// navy tie and white lanyard. Everything is drawn here from simple shapes.
//
// images/me-robot.webp is a picture of this same model. It shows until the 3D is
// ready, and stays when there is no WebGL. After changing the model, take it again.
(function () {
  const root = document.documentElement;
  const link = document.querySelector('.hc-me'), fig = document.querySelector('.me-fig');
  if (!fig || root.dataset.look !== 'modern' || !root.classList.contains('has-scene')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pause = (ms = 24) => new Promise((r) => setTimeout(r, ms));
  let off = false, canvas = null;

  function giveUp() {
    off = true;
    canvas?.remove();
    fig.classList.remove('live');
  }
  let tries = 0;
  (function go() {
    if (window.THREE) return void build(THREE).catch(giveUp);
    if (++tries < 100) setTimeout(go, 120);
  })();

  async function build(T) {
    canvas = document.createElement('canvas');
    canvas.className = 'me-cv';
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.debug.checkShaderErrors = false; // the check makes the page wait for the graphics card
    renderer.setClearColor(0, 0);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    await pause();

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(20, 1, 1, 40);
    const hex = (h) => new T.Color(h).convertSRGBToLinear();
    const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

    // Soft panels of light, only for reflections.
    const room = new T.Scene();
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: hex('#5a5146'), side: T.BackSide })));
    for (const [x, y, z, w, h, c, k] of [[-7, 6, 6, 6, 5, '#fff1dc', 4.5], [8, 3, 3, 2, 8, '#ffcf94', 4], [0, 9, -3, 9, 4, '#e8eeff', 2.6]]) {
      const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: hex(c).multiplyScalar(k), side: T.DoubleSide }));
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      room.add(p);
    }
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, 0.04).texture;
    pm.dispose();
    await pause();

    const M = (c, rough, metal = 0, o) => new T.MeshStandardMaterial({ color: hex(c), roughness: rough, metalness: metal, ...o });
    const face = M('#e6b189', 0.56);
    const shell = M('#e9dfcd', 0.36, 0.02);
    const dark = M('#2a2621', 0.5, 0.35);
    const gold = M('#c98d38', 0.28, 1);
    const hair = M('#17161a', 0.52, 0, { side: T.DoubleSide });
    const brow = M('#1b1614', 0.75);
    const tache = M('#5a4033', 0.85);
    const shirt = M('#5f9ccb', 0.82, 0, { side: T.DoubleSide });
    const navy = M('#1c2540', 0.62, 0, { side: T.DoubleSide });
    const white = M('#f1eee8', 0.7, 0, { side: T.DoubleSide });
    const slacks = M('#2b2c36', 0.86);
    const leather = M('#30231b', 0.42);
    const lid = M('#4b443b', 0.42, 0.35);
    const eyeM = M('#0d0a08', 0.06, 0.1);
    const glow = new T.MeshBasicMaterial({ color: hex('#ffc765'), toneMapped: false });
    const iris = new T.MeshBasicMaterial({ color: hex('#b9803a'), toneMapped: false });
    const spark = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

    const key = new T.DirectionalLight(hex('#fff0da'), 2);
    key.position.set(-3, 6, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.8, bottom: -2, near: 1, far: 16 });
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 5;
    const rim = new T.DirectionalLight(hex('#ffb35c'), 1.4);
    rim.position.set(4, 3, -4);
    const screen = new T.PointLight(hex('#ffe2b0'), 0.5, 1.6, 1.6); // light of the laptop
    scene.add(key, rim, screen, new T.HemisphereLight(hex('#fff3e0'), hex('#8c7a62'), 0.35));

    const body = new T.Group();
    scene.add(body);
    const add = (geo, mat, x = 0, y = 0, z = 0, to = body) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = !mat.isMeshBasicMaterial;
      to.add(m);
      return m;
    };
    const ball = (r) => new T.SphereGeometry(r, 28, 20);
    const ring = (r, t) => new T.TorusGeometry(r, t, 12, 48);
    // A soft box: a ball pushed towards a cube.
    const soft = (w, h, d, k = 0.7) => {
      const g = new T.SphereGeometry(1, 40, 28), p = g.attributes.position;
      const q = (n) => Math.sign(n) * Math.pow(Math.abs(n), k);
      for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i)) * w, q(p.getY(i)) * h, q(p.getZ(i)) * d);
      g.computeVertexNormals();
      return g;
    };
    const lathe = (prof, seg = 48) => {
      const c = new T.CatmullRomCurve3(prof.map(([x, y]) => v3(x, y)));
      return new T.LatheGeometry(c.getPoints(40).map((p) => new T.Vector2(Math.max(0.001, p.x), p.y)), seg);
    };
    // A strip swept along points: w wide, t thick, tapered by shape(0..1); "out" says which way is up.
    function strip(pts, w, t, shape, out) {
      const c = new T.CatmullRomCurve3(pts), n = 18, m = 10, pos = [], idx = [];
      const a = v3(), tan = v3(), up = v3(), side = v3();
      for (let i = 0; i <= n; i++) {
        const s = i / n, k = Math.max(0.02, shape(s));
        c.getPoint(s, a);
        c.getTangent(s, tan);
        out(a, up);
        side.crossVectors(tan, up).normalize();
        up.crossVectors(side, tan).normalize();
        for (let j = 0; j < m; j++) {
          const q = (j / m) * Math.PI * 2, x = Math.cos(q) * w * k, y = Math.sin(q) * t * Math.sqrt(k);
          pos.push(a.x + side.x * x + up.x * y, a.y + side.y * x + up.y * y, a.z + side.z * x + up.z * y);
          if (i < n) {
            const b = i * m + j, d = i * m + ((j + 1) % m);
            idx.push(b, b + m, d, d, b + m, d + m);
          }
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    const front = (p, o) => o.set(0, 0, 1);

    // ---------- Head ----------
    const head = new T.Group();
    head.position.set(0, 1.75, 0.03);
    body.add(head);
    const FX = 0.485, FY = 0.56, FZ = 0.47;
    // The shape of the head: round above, softly narrower at the chin.
    const skull = (d, o) => {
      const low = clamp(-d.y, 0, 1);
      return o.set(d.x * FX * (1 - 0.06 * low * low + 0.13 * Math.exp(-Math.pow((d.y + 0.62) / 0.3, 2))), d.y * FY, d.z * FZ * (1 - 0.12 * low * low) + 0.03 * low * Math.max(0, d.z));
    };
    const hg = new T.SphereGeometry(1, 64, 48);
    {
      const p = hg.attributes.position, d = v3(), o = v3();
      for (let i = 0; i < p.count; i++) {
        skull(d.fromBufferAttribute(p, i).normalize(), o);
        p.setXYZ(i, o.x, o.y, o.z);
      }
      hg.computeVertexNormals();
    }
    const headMesh = add(hg, face, 0, 0, 0, head);
    const ray = new T.Raycaster(), probe = new T.Mesh(hg, new T.MeshBasicMaterial());
    const on = (x, y, lift = 0) => {
      ray.set(v3(x, y, 2), v3(0, 0, -1));
      const h = ray.intersectObject(probe)[0];
      return v3(x, y, (h ? h.point.z : 0) + lift);
    };
    const line = (pts, w, t, shape, mat, lift = 0.004) => add(strip(pts.map(([x, y]) => on(x, y, lift)), w, t, shape, front), mat, 0, 0, 0, head);

    const eyes = [-1, 1].map((s) => {
      const g = new T.Group();
      g.position.copy(on(s * 0.185, -0.06, -0.012));
      g.rotation.y = s * 0.3;
      head.add(g);
      const e = add(ball(1), eyeM, 0, 0, 0, g);
      e.scale.set(0.076, 0.073, 0.034);
      const look = new T.Group();
      g.add(look);
      const ir = add(ring(0.041, 0.0042), iris, 0, -0.004, 0.0285, look);
      ir.scale.y = 1.06;
      add(ball(0.0165), spark, -0.024, 0.026, 0.0325, look).scale.z = 0.4;
      add(ball(0.007), spark, 0.024, -0.03, 0.033, look).scale.z = 0.4;
      return { g, look };
    });
    // Upper lids, brows, moustache, mouth
    for (const s of [-1, 1]) {
      line([[s * 0.104, -0.036], [s * 0.145, 0.004], [s * 0.21, 0.014], [s * 0.274, -0.018]], 0.0125, 0.013, (t) => 0.5 + 0.5 * Math.sin(Math.min(1, t * 1.15) * Math.PI), brow, 0.016);
      line([[s * 0.088, 0.083], [s * 0.15, 0.1], [s * 0.225, 0.103], [s * 0.305, 0.068]], 0.0235, 0.014, (t) => (t < 0.2 ? 0.7 + t * 1.5 : 1 - Math.pow((t - 0.2) / 0.8, 2) * 0.85), brow, 0.002);
      line([[s * 0.008, -0.264], [s * 0.045, -0.257], [s * 0.085, -0.26], [s * 0.122, -0.271]], 0.0115, 0.0045, (t) => 0.55 + 0.45 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5) - Math.pow(t, 3) * 0.85, tache, 0);
    }
    line([[-0.122, -0.296], [-0.068, -0.331], [0, -0.343], [0.068, -0.329], [0.126, -0.289]], 0.0088, 0.006, (t) => 0.35 + 0.65 * Math.sin(t * Math.PI), M('#a2594a', 0.6), 0.001);
    const nose = add(ball(1), face, 0, -0.178, on(0, -0.178).z - 0.008, head);
    nose.scale.set(0.054, 0.034, 0.036);
    // The robot's ears, made of discs
    for (const s of [-1, 1]) {
      const ear = add(new T.CylinderGeometry(0.112, 0.125, 0.09, 36), face, s * 0.49, -0.09, -0.01, head);
      ear.rotation.z = -s * Math.PI / 2;
      const er = add(ring(0.082, 0.016), gold, s * 0.537, -0.09, -0.01, head);
      er.rotation.y = Math.PI / 2;
      const ei = add(new T.CylinderGeometry(0.07, 0.07, 0.02, 28), dark, s * 0.534, -0.09, -0.01, head);
      ei.rotation.z = Math.PI / 2;
      add(ball(0.03), glow, s * 0.545, -0.09, -0.01, head).scale.x = 0.4;
    }
    add(ball(0.028), M('#23246b', 0.12, 0.3), 0.515, -0.222, 0.03, head); // his ear stud
    await pause();

    // ---------- Hair ----------
    // One full shape over the head, then broad locks laid over it, all swept the same way.
    const crown = v3(0.1, 1, -0.22).normalize();
    const cap = new T.SphereGeometry(1, 56, 40);
    {
      const p = cap.attributes.position, d = v3(), o = v3();
      for (let i = 0; i < p.count; i++) {
        skull(d.fromBufferAttribute(p, i).normalize(), o);
        const up = clamp((d.y + 0.15) / 0.5, 0, 1), fr = clamp(d.z, 0, 1);
        // Full on top, close at the sides and neck, and tucked under the skin at the face.
        let k = 1.035 + 0.16 * up * up * (3 - 2 * up);
        const edge = 0.42 + 0.12 * d.x;
        if (fr > 0.18 && d.y < edge + 0.12) k = Math.min(k, 1.19 - clamp((edge + 0.12 - d.y) / 0.2, 0, 1) * 0.3);
        if (d.y < -0.32) k = Math.min(k, 1.035 - clamp((-0.32 - d.y) * 3, 0, 1) * 0.12);
        if (Math.abs(d.x) > 0.6 && d.y < 0.1 && d.z > -0.3) k = Math.min(k, 1.0 + clamp((d.y + 0.22) * 0.2, -0.06, 0.05));
        p.setXYZ(i, o.x * k, o.y * k, o.z * k);
      }
      cap.computeVertexNormals();
    }
    add(cap, hair, 0, 0, 0, head);
    const outward = (p, o) => o.copy(p).normalize();
    // A lock runs over the head from near the crown to an end point given in degrees round the head.
    const lock = (from, to, w, t, lift, bend = 0) => {
      const a = v3(...from).normalize(), b = v3(...to).normalize(), pts = [], o = v3(), d = v3(), side = v3().crossVectors(a, b).normalize();
      for (let i = 0; i <= 6; i++) {
        const s = i / 6;
        d.copy(a).multiplyScalar(1 - s).addScaledVector(b, s).addScaledVector(side, Math.sin(s * Math.PI) * bend).normalize();
        skull(d, o);
        const h = 1.1 + lift * Math.sin(Math.PI * (0.18 + s * 0.68)) - 0.06 * Math.pow(s, 4);
        pts.push(o.clone().multiplyScalar(h));
      }
      return add(strip(pts, w, t, (s) => (s < 0.3 ? 0.55 + s * 1.5 : 1) * Math.sqrt(1 - Math.pow(clamp((s - 0.72) / 0.28, 0, 1), 3) * 0.93), outward), hair, 0, 0, 0, head);
    };
    // Fringe: from the part at his left, over the forehead to his right, low then rising
    const F = [
      [[0.62, 0.8, 0.05], [0.9, 0.24, 0.4], 0.12, 0.1],
      [[0.58, 0.82, 0.12], [0.74, 0.35, 0.6], 0.13, 0.12],
      [[0.52, 0.85, 0.16], [0.54, 0.33, 0.8], 0.14, 0.13],
      [[0.46, 0.88, 0.18], [0.31, 0.28, 0.93], 0.15, 0.14],
      [[0.38, 0.9, 0.2], [0.08, 0.235, 0.99], 0.155, 0.145],
      [[0.28, 0.93, 0.2], [-0.15, 0.205, 0.99], 0.155, 0.145],
      [[0.17, 0.95, 0.18], [-0.38, 0.19, 0.92], 0.15, 0.14],
      [[0.05, 0.95, 0.15], [-0.6, 0.18, 0.78], 0.145, 0.13],
      [[-0.06, 0.95, 0.1], [-0.8, 0.17, 0.56], 0.135, 0.12],
    ];
    F.forEach(([a, b, w, l], i) => lock(a, b, w, 0.05, l, -0.13 - (i % 2) * 0.015));
    // Shorter locks on top of the fringe, so it does not look like one piece
    [[[0.5, 0.86, 0.2], [0.4, 0.42, 0.85]], [[0.36, 0.9, 0.22], [0.14, 0.34, 0.95]], [[0.2, 0.94, 0.22], [-0.14, 0.31, 0.95]], [[0.04, 0.95, 0.18], [-0.42, 0.3, 0.86]]].forEach(([a, b], i) => lock(a, b, 0.085, 0.032, 0.185, -0.15 + (i % 2) * 0.03));
    // A few thin ends below the fringe
    [[[0.3, 0.9, 0.22], [0.03, 0.17, 0.99]], [[0.12, 0.95, 0.2], [-0.33, 0.125, 0.95]], [[0.48, 0.88, 0.2], [0.38, 0.23, 0.9]]].forEach(([a, b]) => lock(a, b, 0.05, 0.03, 0.15, -0.19));
    // Sides and back
    for (let i = 0; i < 13; i++) {
      const q = 0.42 + (i / 12) * (Math.PI * 2 - 0.84 - 0.5); // from his left ear round the back to his right
      const x = Math.cos(q * 1 - 0.0), z = -Math.sin(q);
      if (z > 0.35) continue;
      lock([0.1 + x * 0.3, 0.95, -0.15 + z * 0.3], [x, 0.12 - (z < -0.4 ? 0.3 : 0), z], 0.14, 0.05, 0.12, i % 2 ? 0.07 : -0.05);
    }
    [[[0.3, 0.95, -0.05], [0.86, 0.3, 0.42]], [[-0.15, 0.95, 0.02], [-0.93, 0.24, 0.32]], [[0.3, 0.95, -0.15], [0.98, 0.2, 0.05]], [[-0.2, 0.95, -0.1], [-0.99, 0.18, 0]]].forEach(([a, b], i) => lock(a, b, 0.13, 0.05, 0.12, i % 2 ? -0.06 : 0.04));
    await pause();

    // ---------- Neck, shirt, tie, lanyard ----------
    add(new T.CylinderGeometry(0.125, 0.14, 0.24, 28), dark, 0, 1.18, 0);
    for (const y of [1.13, 1.18]) add(ring(0.137, 0.013), gold, 0, y).rotation.x = Math.PI / 2;
    const prof = [[0.33, 0.06], [0.36, 0.14], [0.365, 0.3], [0.39, 0.55], [0.43, 0.78], [0.42, 0.93], [0.33, 1.03], [0.2, 1.08], [0.15, 1.1]];
    const chest = add(lathe(prof), shirt);
    chest.scale.z = 0.74;
    const cp = new T.Mesh(chest.geometry, probe.material);
    cp.scale.z = 0.74;
    cp.updateMatrixWorld();
    const onChest = (x, y, lift = 0) => {
      ray.set(v3(x, y, 2), v3(0, 0, -1));
      const h = ray.intersectObject(cp)[0];
      return v3(x, y, (h ? h.point.z : 0.1) + lift);
    };
    const cloth = (pts, w, t, shape, mat, lift) => add(strip(pts.map(([x, y]) => onChest(x, y, lift)), w, t, shape, front), mat);
    // Collar: a band round the neck and two points
    const band = add(new T.CylinderGeometry(0.158, 0.2, 0.13, 40, 1, true, 0.35, Math.PI * 2 - 0.7), shirt, 0, 1.1, 0);
    band.scale.z = 0.95;
    for (const s of [-1, 1]) {
      const sh = new T.Shape([[0, 0], [0.19, 0.045], [0.215, -0.02], [0.115, -0.2]].map(([x, y]) => new T.Vector2(x * s, y)));
      const f = add(new T.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 }), shirt, s * 0.012, 1.135, 0.17);
      f.rotation.set(-0.62, s * 0.5, 0);
    }
    cloth([[0, 1.02], [0, 0.85], [0, 0.65], [0, 0.42]], 0.075, 0.018, (t) => 0.5 + 0.55 * t, navy, 0.022);
    const knot = add(soft(0.055, 0.05, 0.035, 0.75), navy, 0, 1.055, 0.232);
    knot.rotation.x = -0.4;
    for (const s of [-1, 1]) cloth([[s * 0.19, 1.05], [s * 0.2, 0.9], [s * 0.15, 0.7], [s * 0.05, 0.45]], 0.0165, 0.008, () => 1, white, 0.022);
    add(soft(0.36, 0.17, 0.27, 0.8), slacks, 0, 0.12, 0);

    // ---------- Arms (two bones), legs ----------
    const Y = v3(0, 1, 0), Z = v3(0, 0, 1), dir = v3();
    const span = (m, a, b) => {
      dir.subVectors(b, a);
      const len = dir.length();
      m.position.copy(a).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(Y, dir.divideScalar(len));
      return m;
    };
    const limb = (r1, r2, len, mat) => {
      const pts = [];
      for (let k = 0; k <= 8; k++) pts.push(new T.Vector2(r1 * Math.sin((k / 8) * Math.PI / 2), -len / 2 - r1 * Math.cos((k / 8) * Math.PI / 2)));
      for (let k = 0; k <= 8; k++) pts.push(new T.Vector2(r2 * Math.cos((k / 8) * Math.PI / 2), len / 2 + r2 * Math.sin((k / 8) * Math.PI / 2)));
      return add(new T.LatheGeometry(pts, 26), mat);
    };
    const UP = 0.4, FORE = 0.4;
    const arms = [-1, 1].map((s) => {
      const sh = v3(s * 0.4, 0.9, 0);
      add(ball(0.135), shirt, sh.x, sh.y, sh.z);
      const a = {
        s, sh, el: v3(), hand: v3(s * 0.17, 0.42, 0.5), goal: v3(),
        upper: limb(0.13, 0.105, UP * 0.6, shirt), // short sleeve
        hem: add(ring(0.103, 0.014), shirt),
        elbow: add(ball(0.078), gold),
        fore: limb(0.07, 0.082, FORE * 0.62, shell),
        cuff: add(ring(0.074, 0.016), gold),
        palm: new T.Group(),
        fingers: [],
      };
      add(soft(0.075, 0.08, 0.04, 0.85), dark, 0, 0.06, 0, a.palm);
      for (let k = 0; k < 4; k++) {
        const x = (k - 1.5) * 0.039;
        const f = add(new T.CapsuleGeometry(0.0175, 0.07, 4, 10), shell, x * 1.2, 0.165 - Math.abs(k - 1.4) * 0.012, 0.01, a.palm);
        f.rotation.z = -x * 2;
        a.fingers.push(f);
      }
      const th = add(new T.CapsuleGeometry(0.019, 0.05, 4, 10), shell, -s * 0.09, 0.08, 0.02, a.palm);
      th.rotation.z = s * 0.8;
      body.add(a.palm);
      return a;
    });
    const pole = v3(), mid = v3(), to = v3();
    function bend(a, out = 0.9) {
      to.subVectors(a.hand, a.sh);
      if (to.length() > UP + FORE - 0.02) {
        to.setLength(UP + FORE - 0.02);
        a.hand.copy(a.sh).add(to);
      }
      const d = to.length(), along = (UP * UP - FORE * FORE + d * d) / (2 * d), side = Math.sqrt(Math.max(0, UP * UP - along * along));
      to.divideScalar(d);
      pole.set(a.s * out, -0.7, -0.35);
      pole.addScaledVector(to, -pole.dot(to)).normalize();
      a.el.copy(a.sh).addScaledVector(to, along).addScaledVector(pole, side);
      span(a.upper, a.sh, a.el);
      mid.subVectors(a.el, a.sh).normalize();
      a.hem.position.copy(a.el).addScaledVector(mid, -0.055);
      a.hem.quaternion.setFromUnitVectors(Z, mid);
      a.elbow.position.copy(a.el);
      span(a.fore, a.el, a.hand);
      a.cuff.position.copy(a.hand);
      mid.subVectors(a.hand, a.el).normalize();
      a.cuff.quaternion.setFromUnitVectors(Z, mid);
      a.palm.position.copy(a.hand);
    }
    const shins = [-1, 1].map((s) => {
      const hip = v3(s * 0.18, 0.15, 0.06), knee = v3(s * 0.235, 0.17, 0.6);
      span(limb(0.165, 0.145, hip.distanceTo(knee) * 0.86, slacks), hip, knee);
      const g = new T.Group();
      g.position.copy(knee);
      body.add(g);
      const leg = limb(0.145, 0.105, 0.34, slacks);
      g.add(leg);
      leg.position.set(0, -0.2, 0);
      leg.rotation.z = Math.PI;
      g.add(add(new T.CylinderGeometry(0.06, 0.06, 0.12, 20), dark, 0, -0.45, 0));
      g.add(add(soft(0.105, 0.075, 0.19, 0.78), leather, 0, -0.54, 0.075));
      g.add(add(soft(0.11, 0.022, 0.2, 0.7), shell, 0, -0.605, 0.075));
      g.rotation.set(0.1, s * 0.12, s * 0.03);
      return g;
    });
    await pause();

    // ---------- Laptop ----------
    const lap = new T.Group();
    lap.position.set(0, 0.335, 0.52);
    body.add(lap);
    const slab = (w, h, d, r) => {
      const s = new T.Shape(), x = w / 2, y = h / 2;
      s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
      const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 10 });
      g.translate(0, 0, -d / 2);
      return g;
    };
    const base = add(slab(0.74, 0.46, 0.018, 0.04), lid, 0, 0, 0, lap);
    base.rotation.x = -Math.PI / 2;
    const top = new T.Group();
    top.position.set(0, 0.012, 0.225);
    top.rotation.x = 0.42;
    lap.add(top);
    add(slab(0.74, 0.46, 0.014, 0.04), lid, 0, 0.235, 0, top);
    const pane = add(new T.PlaneGeometry(0.68, 0.4), new T.MeshBasicMaterial({ color: hex('#ffdca0') }), 0, 0.235, -0.0145, top);
    pane.rotation.y = Math.PI;
    pane.castShadow = false;
    // The mark on the lid: </>
    const bar = (x, y, len, q) => (add(new T.CapsuleGeometry(0.0105, len, 4, 10), glow, x, 0.24 + y, 0.014, top).rotation.z = q);
    for (const s of [-1, 1]) {
      bar(s * 0.105, 0.03, 0.072, s * 0.85);
      bar(s * 0.105, -0.03, 0.072, -s * 0.85);
    }
    bar(0, 0, 0.13, -0.28);
    screen.position.set(0, 0.75, 0.55);
    body.add(screen);

    // ---------- The stone he sits on ----------
    const rnd = (x, y, z) => {
      const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const noise = (x, y, z) => {
      const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
      const l = (a, b, t) => a + (b - a) * t;
      return l(l(l(rnd(i, j, k), rnd(i + 1, j, k), u), l(rnd(i, j + 1, k), rnd(i + 1, j + 1, k), u), v), l(l(rnd(i, j, k + 1), rnd(i + 1, j, k + 1), u), l(rnd(i, j + 1, k + 1), rnd(i + 1, j + 1, k + 1), u), v), w);
    };
    const rg = new T.SphereGeometry(1, 110, 80);
    {
      const p = rg.attributes.position, d = v3(), shade = [];
      for (let i = 0; i < p.count; i++) {
        d.fromBufferAttribute(p, i).normalize();
        const seam = Math.abs(d.x) < 1e-6 && d.z > 0;
        const big = noise(d.x * 1.5 + 4, d.y * 1.5 + 2, d.z * 1.5 + 9), some = noise(d.x * 4 + 8, d.y * 4, d.z * 4 + 3), grit = noise(d.x * 17 + 5, d.y * 17, d.z * 17);
        const r = 1 + (big - 0.5) * 0.42 + (some - 0.5) * 0.16 + (grit - 0.5) * 0.035;
        let x = d.x * r * 0.86, y = d.y * r * 0.66, z = d.z * r * 0.62;
        if (y > 0.3) y = 0.3 + (y - 0.3) * 0.1; // a flat seat
        if (z > 0.42) z = 0.42 + (z - 0.42) * 0.5;
        p.setXYZ(i, x, y, z);
        const k = 0.62 + 0.38 * clamp(big * 0.6 + some * 0.5 + (grit - 0.5) * 0.5, 0, 1);
        shade.push(k, k, k);
      }
      rg.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
      rg.computeVertexNormals();
    }
    const stoneM = M('#d6c19a', 0.95, 0, { vertexColors: true });
    const stone = add(rg, stoneM, 0, -0.33, -0.02);
    // One thin bronze orbit round the stone, with a small moon
    const orbit = new T.Group();
    orbit.position.y = -0.36;
    orbit.rotation.set(0.24, 0, -0.14);
    body.add(orbit);
    const track = add(new T.TorusGeometry(1.06, 0.008, 8, 120), gold, 0, 0, 0, orbit);
    track.rotation.x = Math.PI / 2;
    const moon = add(ball(0.045), stoneM.clone(), 0, 0, 0, orbit);
    moon.material.vertexColors = false;
    await pause();

    // ---------- Light and place ----------
    function theme() {
      const night = root.dataset.theme === 'dark';
      renderer.toneMappingExposure = night ? 0.86 : 1.02;
      key.intensity = night ? 1.7 : 1.9;
      rim.intensity = night ? 2.6 : 1.1;
      screen.intensity = night ? 0.8 : 0.35;
      scene.traverse((m) => m.material && 'envMapIntensity' in m.material && (m.material.envMapIntensity = night ? 0.55 : 0.8));
    }
    theme();
    let W = 0, H = 0, scale = 1, seen = true, raf = 0, last = 0, time = 0, slow = 0, count = 0;
    let mx = 0, my = 0, lx = 0, ly = 0, yaw = 0, pitch = 0, blink = 2.4, wave = 0, waving = 0, moved = -9;
    function resize() {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      if (!W || !H) return;
      camera.aspect = W / H;
      camera.position.set(0, 1.5, 10.6);
      camera.lookAt(0, 0.67, 0);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * scale);
      renderer.setSize(W, H, false);
      if (reduce) draw(0);
    }
    function draw(dt) {
      const f = reduce ? 1 : 1 - Math.exp(-dt * 5);
      time += dt;
      // He watches the pointer for a while after it moves, then goes back to his work.
      const watch = fine && time - moved < 2.6 && !reduce;
      const glance = !watch && Math.sin(time * 0.5) > -0.35;
      lx += ((watch ? mx : glance ? 0 : 0.05) - lx) * f;
      ly += ((watch ? my : glance ? 0 : 0.34) - ly) * f;
      yaw += (lx * 0.55 - yaw) * f * 0.8;
      pitch += (ly * 0.42 - pitch) * f * 0.8;
      const breath = Math.sin(time * 1.5);
      body.position.y = Math.sin(time * 0.9) * 0.022;
      body.rotation.y = -0.3 + yaw * 0.12;
      chest.scale.x = 1 + breath * 0.006;
      head.position.y = 1.75 + breath * 0.004;
      head.rotation.set(0.05 + pitch, 0.16 + yaw, 0.045 - yaw * 0.08 + Math.sin(time * 0.7) * 0.015);
      blink -= dt;
      if (blink < -0.13) blink = 1.9 + Math.random() * 3.4;
      eyes.forEach((e) => {
        e.g.scale.y += ((blink < 0 && !reduce ? 0.1 : 1) - e.g.scale.y) * (reduce ? 1 : 0.55);
        e.look.position.set(clamp(lx * 0.03, -0.016, 0.016), clamp(-ly * 0.035, -0.02, 0.016), 0);
      });
      waving = Math.max(0, waving - dt);
      wave += ((waving > 0 ? 1 : 0) - wave) * f;
      arms.forEach((a, n) => {
        const type = reduce ? 0 : (1 - wave) * (Math.sin(time * 0.8) > -0.75 ? 1 : 0);
        const beat = Math.sin(time * 9 + n * 2.1) * Math.sin(time * 2.3 + n * 4);
        a.goal.set(a.s * (0.17 + Math.sin(time * 1.7 + n * 3) * 0.018 * type), 0.45 + beat * 0.012 * type, 0.4);
        if (n === 0 && wave > 0.001) a.goal.lerp(mid.set(-0.72, 1.32 + Math.sin(time * 9) * 0.015, 0.34), wave);
        a.hand.lerp(a.goal, reduce ? 1 : Math.min(1, f * 2.4));
        bend(a);
        // Hands lie flat over the keys, or stand up to wave.
        const w = n === 0 ? wave : 0;
        a.palm.rotation.set(-0 + 1.42 * (1 - w), 0, w * (0.1 + Math.sin(time * 9) * 0.32) + (1 - w) * a.s * 0.22);
        a.fingers.forEach((g, k) => (g.rotation.x = 0.35 * (1 - w) + Math.max(0, Math.sin(time * 11 + k * 1.9 + n * 2.7)) * 0.34 * type));
      });
      shins.forEach((g, n) => (g.rotation.x = 0.1 + Math.sin(time * 1.1 + n * 2.4) * 0.05));
      const q = time * 0.35 + 0.9;
      moon.position.set(Math.cos(q) * 1.06, 0, Math.sin(q) * 1.06);
      renderer.render(scene, camera);
    }
    function tick(t) {
      raf = 0;
      if (!seen || off) return;
      const gap = last ? t - last : 16;
      last = t;
      raf = requestAnimationFrame(tick);
      if (window.nvStill) return; // the page is changing colour or language
      draw(Math.min(0.05, gap / 1000));
      // Too slow? Draw fewer pixels.
      if (gap < 400 && scale > 0.55) {
        slow += gap;
        if (++count === 60) {
          if (slow / count > 26) {
            scale *= 0.8;
            resize();
          }
          slow = count = 0;
        }
      }
    }
    const kick = () => {
      if (reduce) return draw(0);
      if (raf || !seen) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const hello = () => (waving = 1.9);

    renderer.compile(scene, camera);
    await pause(260);
    if (off) return;
    fig.append(canvas);
    resize();
    draw(0);
    fig.classList.add('live');
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      kick();
    }).observe(fig);
    new MutationObserver(() => {
      if (!root.classList.contains('has-scene')) return giveUp();
      theme();
      if (reduce) draw(0);
    }).observe(root, { attributeFilter: ['data-theme', 'class'] });
    canvas.addEventListener('webglcontextlost', giveUp);
    if (reduce) return;
    setTimeout(hello, 1300);
    link.addEventListener('pointerenter', hello);
    link.addEventListener('focus', () => link.matches(':focus-visible') && hello());
    if (fine)
      addEventListener(
        'pointermove',
        (e) => {
          const b = fig.getBoundingClientRect();
          mx = clamp((e.clientX - b.left - b.width / 2) / 520, -1, 1);
          my = clamp((e.clientY - b.top - b.height * 0.3) / 420, -0.8, 1);
          moved = time;
        },
        { passive: true },
      );
  }
})();
