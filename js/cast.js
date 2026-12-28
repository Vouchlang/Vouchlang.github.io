// The projects as four 3D figures on a round stage that turns:
//   USEA app = a student with a giant phone, Helpdesk = a technician with a
//   wrench and a monitor, Self-evaluation = a student with a 1 to 5 board,
//   Homework = a robot drawn like a blueprint, because it is still in planning.
//
// Everything is modelled here from simple shapes; there are no model files.
// The screens are drawings, not screenshots. js/orbit.js decides where each
// figure stands and what a click does; this file only draws. Without WebGL it
// does nothing, and js/orbit.js shows its plain planets instead.

(() => {
  const root = document.documentElement;
  const orbit = document.getElementById('orbit');
  if (!window.THREE || !window.projectOrbit || !root.classList.contains('has-scene')) return;

  const T = THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'cast';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, failIfMajorPerformanceCaveat: true });
  } catch (e) {
    return;
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const TURN = Math.PI * 2;

  // ---------- Shapes ----------
  // A tube through some points, with its own thickness at each point and round
  // ends. Arms, legs, hair and straps are all tubes.
  function tube(pts, radii, { n = 14, seg = 12, sx = 1, sz = 1 } = {}) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    const fr = curve.computeFrenetFrames(n, false);
    const rings = [];
    const radius = (t) => {
      const u = t * (radii.length - 1),
        i = Math.min(radii.length - 2, Math.floor(u));
      return mix(radii[i], radii[i + 1], u - i);
    };
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      rings.push([curve.getPointAt(u), radius(curve.getUtoTmapping(u)), fr.normals[i], fr.binormals[i], fr.tangents[i]]);
    }
    const cap = (r, dir) =>
      [0.35, 0.7, 0.92, 0.999].map((k) => [r[0].clone().addScaledVector(r[4], dir * r[1] * k), r[1] * Math.sqrt(1 - k * k), r[2], r[3], r[4]]);
    const all = [...cap(rings[0], -1).reverse(), ...rings, ...cap(rings[n], 1)];
    const pos = [],
      index = [];
    all.forEach(([c, r, a, b], i) => {
      for (let j = 0; j < seg; j++) {
        const q = (j / seg) * TURN,
          ca = Math.cos(q) * r * sx,
          sb = Math.sin(q) * r * sz;
        pos.push(c.x + a.x * ca + b.x * sb, c.y + a.y * ca + b.y * sb, c.z + a.z * ca + b.z * sb);
        if (i) {
          const k = (j + 1) % seg,
            p = (i - 1) * seg,
            o = i * seg;
          index.push(p + j, p + k, o + j, p + k, o + k, o + j);
        }
      }
    });
    return shape(pos, index);
  }
  function shape(pos, index) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  // A body made of level ovals: [y, half width, half depth, x, z].
  function loft(rows, seg = 26) {
    const curve = [0, 1, 2, 3, 4].map((k) => rows.map((r) => r[k] || 0));
    const at = (list, t) => {
      const u = t * (list.length - 1),
        i = Math.min(list.length - 2, Math.floor(u)),
        f = u - i;
      const p = (k) => list[clamp(k, 0, list.length - 1)];
      return 0.5 * (2 * p(i) + (p(i + 1) - p(i - 1)) * f + (2 * p(i - 1) - 5 * p(i) + 4 * p(i + 1) - p(i + 2)) * f * f + (3 * p(i) - p(i - 1) - 3 * p(i + 1) + p(i + 2)) * f * f * f);
    };
    const n = (rows.length - 1) * 5,
      pos = [],
      index = [];
    for (let i = 0; i <= n; i++) {
      const [y, w, d, x, z] = curve.map((c) => at(c, i / n));
      for (let j = 0; j < seg; j++) {
        const q = (j / seg) * TURN;
        pos.push(x + Math.sin(q) * Math.max(0.001, w), y, z + Math.cos(q) * Math.max(0.001, d));
        if (i) {
          const k = (j + 1) % seg,
            p = (i - 1) * seg,
            o = i * seg;
          index.push(p + j, p + k, o + j, p + k, o + k, o + j);
        }
      }
    }
    // Close both ends.
    for (const [row, flip] of [[0, true], [n, false]]) {
      const [y, , , x, z] = curve.map((c) => at(c, row / n));
      const mid = pos.length / 3;
      pos.push(x, y, z);
      for (let j = 0; j < seg; j++) {
        const a = row * seg + j,
          b = row * seg + ((j + 1) % seg);
        index.push(mid, flip ? b : a, flip ? a : b);
      }
    }
    return shape(pos, index);
  }
  // A box with round edges.
  function rbox(w, h, d, r) {
    const s = 7,
      g = new T.BoxGeometry(1, 1, 1, s, s, s).toNonIndexed(),
      p = g.attributes.position,
      nn = g.attributes.normal,
      half = 0.5 / s,
      v = new T.Vector3(),
      m = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const sg = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
      m.set(v.x - sg[0] * half, v.y - sg[1] * half, v.z - sg[2] * half).normalize();
      p.setXYZ(i, sg[0] * (w / 2 - r) + m.x * r, sg[1] * (h / 2 - r) + m.y * r, sg[2] * (d / 2 - r) + m.z * r);
      nn.setXYZ(i, m.x, m.y, m.z);
    }
    return g;
  }
  // A flat device (phone, screen, board) with round corners.
  function slab(w, h, d, r) {
    const s = new T.Shape(),
      x = w / 2,
      y = h / 2;
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0);
    s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    const b = 0.03;
    return new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -d / 2 + b);
  }
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 20, 14).scale(sx, sy, sz).translate(x, y, z);

  // Collects coloured shapes and joins them into one mesh with an ink outline.
  class Kit {
    parts = [];
    add(color, ...list) {
      for (const g of list) this.parts.push([g.index ? g.toNonIndexed() : g, new T.Color(color)]);
      return this;
    }
    geometry() {
      const n = this.parts.reduce((k, [g]) => k + g.attributes.position.count, 0);
      const pos = new Float32Array(n * 3),
        nor = new Float32Array(n * 3),
        col = new Float32Array(n * 3),
        out = new Float32Array(n * 3);
      let at = 0;
      for (const [g, c] of this.parts) {
        const p = g.attributes.position,
          q = g.attributes.normal,
          sum = new Map(),
          key = (i) => `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
        pos.set(p.array, at * 3);
        nor.set(q.array, at * 3);
        // Average the normals at each corner, so the outline has no gaps.
        for (let i = 0; i < p.count; i++) {
          const k = key(i),
            s = sum.get(k) || [0, 0, 0];
          s[0] += q.getX(i);
          s[1] += q.getY(i);
          s[2] += q.getZ(i);
          sum.set(k, s);
        }
        for (let i = 0; i < p.count; i++) {
          const s = sum.get(key(i)),
            l = Math.hypot(...s) || 1;
          for (let k = 0; k < 3; k++) out[(at + i) * 3 + k] = s[k] / l;
          col.set([c.r, c.g, c.b], (at + i) * 3);
        }
        at += p.count;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor, 3));
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      g.setAttribute('out', new T.BufferAttribute(out, 3));
      return g;
    }
  }

  // ---------- Materials ----------
  const steps = new T.DataTexture(new Uint8Array([96, 96, 176, 176, 236, 255, 255, 255]), 8, 1, T.RedFormat);
  steps.minFilter = steps.magFilter = T.LinearFilter;
  steps.needsUpdate = true;
  const rim = { value: new T.Color() }; // light round the edges: moon or sun
  const lineColor = { value: new T.Color() };
  const planColor = { value: new T.Color() };
  const planFill = { value: new T.Color() };
  const time = { value: 0 };
  const toon = new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
  toon.onBeforeCompile = (s) => {
    s.uniforms.rim = rim;
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform vec3 rim;\nvoid main() {')
      .replace(
        '#include <output_fragment>',
        `float edge = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition)));
         outgoingLight += rim * smoothstep(0.62, 0.8, edge) * smoothstep(-0.25, 0.6, vNormal.y + abs(vNormal.x) * 0.5);
         #include <output_fragment>`,
      );
  };
  // Each figure has its own outline colour, which changes when it is chosen.
  const outline = (color) =>
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { c: color, w: { value: 0.022 } },
      vertexShader: 'attribute vec3 out_; uniform float w; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position + out_ * w, 1.0); }'.replace(/out_/g, 'edgeDir'),
      fragmentShader: 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.0); }',
    });
  const blueprint = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { c: planColor, fill: planFill, time },
    vertexShader: `varying vec3 n, v; varying float y;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; y = (modelMatrix * vec4(position, 1.0)).y; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 c, fill; uniform float time; varying vec3 n, v; varying float y;
      void main() {
        float e = pow(1.0 - abs(dot(normalize(n), normalize(v))), 1.8);
        float lines = 0.5 + 0.5 * sin(y * 46.0 - time * 1.6);
        float scan = smoothstep(0.12, 0.0, abs(fract(y * 0.2 - time * 0.12) - 0.5) * 5.0);
        gl_FragColor = vec4(mix(fill, c, min(1.0, 0.08 + 0.55 * e + 0.14 * lines + 0.3 * scan)), 0.86);
      }`,
  });
  const hidden = new T.MeshBasicMaterial({ colorWrite: false });

  function mesh(kit, line, plan) {
    const g = kit.geometry();
    g.setAttribute('edgeDir', g.attributes.out);
    g.deleteAttribute('out');
    const group = new T.Group();
    if (plan) {
      // Draw it invisibly first, so only the front of the robot shows.
      const first = new T.Mesh(g, hidden);
      first.renderOrder = 1;
      const skin = new T.Mesh(g, blueprint);
      skin.renderOrder = 3;
      group.add(first, skin);
    } else {
      const m = new T.Mesh(g, toon);
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    }
    const o = new T.Mesh(g, line);
    o.renderOrder = 2;
    group.add(o);
    return group;
  }

  // ---------- Drawings on the screens ----------
  const redraws = []; // run again once the page's font has loaded
  function drawn(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    x.rr = (a, b, ww, hh, r, fill) => {
      x.beginPath();
      x.moveTo(a + r, b);
      x.arcTo(a + ww, b, a + ww, b + hh, r);
      x.arcTo(a + ww, b + hh, a, b + hh, r);
      x.arcTo(a, b + hh, a, b, r);
      x.arcTo(a, b, a + ww, b, r);
      x.closePath();
      x.fillStyle = fill;
      x.fill();
    };
    x.dot = (a, b, r, fill) => {
      x.beginPath();
      x.arc(a, b, r, 0, TURN);
      x.fillStyle = fill;
      x.fill();
    };
    x.tick = (a, b, s, color, wide) => {
      x.beginPath();
      x.moveTo(a - s, b);
      x.lineTo(a - s * 0.25, b + s * 0.7);
      x.lineTo(a + s, b - s * 0.75);
      x.strokeStyle = color;
      x.lineWidth = wide;
      x.lineCap = x.lineJoin = 'round';
      x.stroke();
    };
    const t = new T.CanvasTexture(c);
    t.anisotropy = 8;
    const redraw = () => {
      x.clearRect(0, 0, w, h);
      paint(x, w, h);
      t.needsUpdate = true;
    };
    redraw();
    redraws.push(redraw);
    return t;
  }
  function screen(w, h, tex) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, alphaTest: 0.5 }));
    return m;
  }
  const phoneArt = () =>
    drawn(512, 1024, (x, w, h) => {
      x.rr(0, 0, w, h, 60, '#fff7ea');
      x.save();
      x.clip();
      x.fillStyle = '#10307c';
      x.fillRect(0, 0, w, 330);
      x.dot(430, 40, 190, 'rgba(255,255,255,.07)');
      x.restore();
      x.rr(186, 26, 140, 30, 15, '#0a1738');
      x.dot(92, 150, 46, '#f7b545');
      x.fillStyle = '#10307c';
      x.font = '700 54px Unbounded, sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('U', 92, 154);
      x.textAlign = 'left';
      x.fillStyle = '#fff';
      x.font = '700 64px Unbounded, sans-serif';
      x.fillText('USEA', 162, 152);
      x.rr(40, 250, 432, 150, 34, '#fff');
      x.rr(74, 284, 230, 24, 12, '#1b2440');
      x.rr(74, 328, 330, 18, 9, '#c9cedd');
      x.rr(74, 358, 260, 18, 9, '#c9cedd');
      const tones = ['#ef6b2d', '#2f7fd0', '#5f9b3c', '#d94a4a', '#8a5bc9', '#e0a020'];
      tones.forEach((c, i) => {
        const a = 40 + (i % 2) * 226,
          b = 432 + Math.floor(i / 2) * 156;
        x.rr(a, b, 206, 136, 30, '#fff');
        x.rr(a + 24, b + 26, 62, 62, 20, c);
        x.dot(a + 55, b + 57, 14, 'rgba(255,255,255,.92)');
        x.rr(a + 24, b + 102, 130, 14, 7, '#c9cedd');
        x.rr(a + 104, b + 42, 74, 14, 7, '#1b2440');
      });
      x.rr(40, 916, 432, 76, 38, '#10307c');
      [106, 206, 306, 406].forEach((a, i) => x.dot(a, 954, i ? 11 : 19, i ? '#8ea3d8' : '#f7b545'));
    });
  const monitorArt = () =>
    drawn(1024, 640, (x, w, h) => {
      x.rr(0, 0, w, h, 22, '#eef2fa');
      x.rr(0, 0, 210, h, 22, '#0b2470');
      x.dot(62, 64, 26, '#f7b545');
      x.rr(102, 54, 82, 20, 10, '#fff');
      for (let i = 0; i < 6; i++) {
        if (i === 1) x.rr(18, 134 + i * 66, 174, 50, 14, '#2f5fd6');
        x.dot(48, 159 + i * 66, 10, '#cbd7f6');
        x.rr(72, 151 + i * 66, 92 - (i % 3) * 14, 16, 8, '#cbd7f6');
      }
      ['#2f7fd0', '#ef8a2d', '#3f9b56'].forEach((c, i) => {
        const a = 240 + i * 256;
        x.rr(a, 34, 236, 128, 20, '#fff');
        x.rr(a + 22, 56, 52, 52, 16, c);
        x.rr(a + 92, 62, 112, 20, 10, '#1b2440');
        x.rr(a + 92, 94, 78, 14, 7, '#c3cbdd');
        x.rr(a + 22, 130, 190, 12, 6, '#e3e8f3');
        x.rr(a + 22, 130, 70 + i * 44, 12, 6, c);
      });
      x.rr(240, 188, 320, 418, 20, '#fff');
      x.rr(266, 214, 150, 20, 10, '#1b2440');
      [150, 230, 110, 270, 190].forEach((b, i) => x.rr(272 + i * 54, 576 - b, 34, b, 10, i === 3 ? '#ef8a2d' : '#2f5fd6'));
      x.rr(584, 188, 408, 418, 20, '#fff');
      x.rr(610, 214, 180, 20, 10, '#1b2440');
      ['#d94a4a', '#ef8a2d', '#3f9b56', '#2f7fd0', '#3f9b56'].forEach((c, i) => {
        const b = 258 + i * 68;
        x.dot(630, b + 22, 18, '#dfe6f5');
        x.rr(662, b + 6, 150, 15, 7, '#59627d');
        x.rr(662, b + 30, 100, 12, 6, '#c3cbdd');
        x.rr(876, b + 6, 90, 32, 16, c);
      });
    });
  const boardArt = () =>
    drawn(1024, 760, (x, w, h) => {
      x.rr(0, 0, w, h, 40, '#fffaf0');
      x.rr(56, 52, 420, 34, 17, '#2f4a24');
      x.rr(56, 104, 280, 20, 10, '#c5cdb4');
      [3, 4, 2].forEach((on, r) => {
        const b = 256 + r * 188;
        x.rr(56, b - 88, 520 - r * 90, 18, 9, '#8c987a');
        for (let i = 0; i < 5; i++) {
          const a = 136 + i * 188;
          x.dot(a, b, 56, i === on ? '#ef7a22' : '#e9eed9');
          x.fillStyle = i === on ? '#fff' : '#4c5a3a';
          x.font = '700 56px Unbounded, sans-serif';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText(i + 1, a, b + 4);
        }
      });
    });
  const paperArt = (ink) =>
    drawn(400, 540, (x, w, h) => {
      x.rr(0, 0, w, h, 24, 'rgba(255,250,240,.93)');
      x.rr(40, 44, 200, 26, 13, ink);
      for (let i = 0; i < 5; i++) {
        const b = 130 + i * 78;
        x.tick(66, b, 20, i < 4 ? '#c2540f' : '#c9c2b2', 11);
        x.rr(112, b - 18, 230 - (i % 3) * 34, 14, 7, '#8b8d99');
        x.rr(112, b + 8, 170 - (i % 2) * 40, 12, 6, '#c9c5bb');
      }
    });

  // ---------- People ----------
  const INK = '#1c1a26';
  function head(o) {
    const k = new Kit();
    const g = new T.SphereGeometry(0.46, 32, 24),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        t = Math.max(0, -y / 0.46);
      p.setXYZ(i, p.getX(i) * (0.93 - 0.26 * t * t), y * 1.06, p.getZ(i) * (0.95 - 0.1 * t * t) + 0.03 * t);
    }
    g.computeVertexNormals();
    k.add(o.skin, g, ball(0.09, -0.43, -0.04, 0, 0.6, 1.1, 0.9), ball(0.09, 0.43, -0.04, 0, 0.6, 1.1, 0.9), ball(0.035, 0, -0.1, 0.445));
    const group = new T.Group();
    group.add(mesh(k, o.line));
    // The face has no outline, so it is a mesh of its own.
    const f = new Kit();
    for (const s of [-1, 1]) {
      f.add('#fffdf8', ball(0.1, s * 0.165, -0.01, 0.385, 0.85, 1.05, 0.42));
      f.add(o.eye || '#3a2115', ball(0.074, s * 0.16, -0.012, 0.418, 0.86, 1.12, 0.35));
      f.add('#ffffff', ball(0.02, s * 0.16 - 0.022, 0.026, 0.446));
      f.add(o.hair, tube([[s * 0.07, 0.135, 0.425], [s * 0.17, 0.165, 0.4], [s * 0.27, 0.125, 0.345]], [0.016, 0.02, 0.01], { n: 6, seg: 6 }));
      f.add(INK, tube([[s * 0.075, 0.07, 0.43], [s * 0.165, 0.1, 0.415], [s * 0.255, 0.05, 0.36]], [0.01, 0.017, 0.01], { n: 6, seg: 6 }));
      f.add(o.blush, ball(0.07, s * 0.25, -0.145, 0.335, 1, 0.5, 0.35));
    }
    f.add('#7a2f28', tube([[-0.08, -0.215, 0.402], [0.01, -0.245, 0.41], [0.1, -0.2, 0.396]], [0.009, 0.016, 0.009], { n: 6, seg: 6 }));
    const fm = f.geometry();
    group.add(new T.Mesh(fm, toon));
    const h = new Kit();
    o.style(h, group, o);
    group.add(mesh(h, o.line));
    return group;
  }
  // The hair on the skull: covers the top and the back, leaves the face free.
  function skull(low = -0.12, fat = 0.515) {
    const g = new T.SphereGeometry(fat, 32, 24),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        face = z > 0.02 ? 0.2 + 0.1 * Math.cos(x * 6) : z > -0.12 ? -0.02 : low;
      const s = y < face ? 0.74 : 1;
      p.setXYZ(i, x * s, y * s + 0.03, z * s - 0.025);
    }
    g.computeVertexNormals();
    return g;
  }
  const lock = (a, b, c, r) => tube([a, b, c], [r, r * 0.95, 0.012], { n: 9, seg: 9, sx: 1, sz: 0.6 });

  function legs(k, trousers, shoe, sole, wide = 1, step = 0.05) {
    for (const s of [-1, 1]) {
      const x = s * 0.24,
        fx = s * 0.33,
        fz = s * step;
      k.add(trousers, tube([[x, 1.62, 0], [x + s * 0.05, 1.0, 0.05 + fz * 0.6], [fx, 0.34, fz]], [0.27 * wide, 0.27 * wide, 0.25 * wide], { n: 12, seg: 16 }));
      k.add(trousers, tube([[fx - 0.02, 0.3, fz], [fx + 0.02, 0.3, fz]], [0.2 * wide, 0.2 * wide], { n: 2, seg: 14 }));
      k.add(sole, rbox(0.36, 0.13, 0.78, 0.06).rotateY(s * 0.2).translate(fx + s * 0.03, 0.07, fz + 0.12));
      k.add(shoe, tube([[0, 0.2, -0.2], [0, 0.24, 0.02], [0, 0.15, 0.32]], [0.15, 0.17, 0.12], { n: 10, seg: 14 }).rotateY(s * 0.2).translate(fx + s * 0.03, 0.03, fz + 0.12));
      k.add('#fffaf0', rbox(0.17, 0.025, 0.05, 0.012).rotateX(0.5).translate(fx + s * 0.07, 0.36, fz + 0.27), rbox(0.17, 0.025, 0.05, 0.012).rotateX(0.5).translate(fx + s * 0.08, 0.3, fz + 0.35));
    }
  }
  const torso = (w = 1) => loft([[1.38, 0.47 * w, 0.33 * w], [1.5, 0.52 * w, 0.37 * w], [1.95, 0.5 * w, 0.36 * w], [2.4, 0.52 * w, 0.34 * w], [2.68, 0.47 * w, 0.29 * w], [2.83, 0.28, 0.21], [2.87, 0.16, 0.15]]);
  // An arm: sleeve down to "cut" of the way, then skin, then the hand.
  function arm(k, side, elbow, hand, { sleeve, skin, long = true, cuff }) {
    const sh = [side * 0.47, 2.58, 0];
    const mid = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
    if (long) {
      k.add(sleeve, tube([sh, elbow, mid(elbow, hand, 0.82)], [0.2, 0.19, 0.155], { n: 14, seg: 14 }));
      const a = mid(elbow, hand, 0.76),
        b = mid(elbow, hand, 0.86);
      k.add(cuff || sleeve, tube([a, b], [0.165, 0.165], { n: 3, seg: 14 }));
    } else {
      k.add(sleeve, tube([sh, mid(sh, elbow, 0.8)], [0.21, 0.225], { n: 7, seg: 16 }));
      k.add(skin, tube([mid(sh, elbow, 0.5), elbow, hand], [0.12, 0.115, 0.085], { n: 14, seg: 12 }));
    }
    k.add(skin, ball(0.13, ...hand, 0.95, 1.1, 0.85));
    k.add(skin, ball(0.055, hand[0] - side * 0.09, hand[1] + 0.07, hand[2] + 0.05, 1, 1.5, 1));
  }

  // Each figure: a group whose feet are at 0, with parts that can move.
  const figures = [];
  function figure(build) {
    const g = new T.Group(),
      line = outline({ value: lineColor.value.clone() });
    const f = { group: g, line, lift: 0, pop: 0, head: null, move: null };
    build(g, line, f);
    figures.push(f);
  }

  // 1. USEA app: a student in a white shirt, with a backpack and a giant phone.
  figure((g, line, f) => {
    const skin = '#c98a5e',
      k = new Kit();
    legs(k, '#1f2f5c', '#ef6b2d', '#fff6e8', 1.12, 0.06);
    k.add('#ef6b2d', loft([[2.5, 0.3, 0.3], [2.72, 0.27, 0.25], [2.9, 0.17, 0.165]]));
    k.add('#fbf6ec', torso(1.08));
    k.add('#dcd4c4', rbox(0.035, 1.2, 0.03, 0.012).translate(0.06, 2.05, 0.385));
    for (const y of [1.65, 1.95, 2.25, 2.55]) k.add('#1f2f5c', ball(0.026, 0, y, 0.39 - Math.max(0, y - 2.4) * 0.3, 1, 1, 0.5));
    k.add('#e3dccd', rbox(0.24, 0.2, 0.05, 0.02).translate(0.31, 2.32, 0.31));
    k.add(skin, tube([[0, 2.75, 0], [0, 3.02, 0.01]], [0.14, 0.14], { n: 3 }));
    // Backpack
    k.add('#d9531e', rbox(0.84, 1.1, 0.42, 0.16).translate(0, 2.12, -0.55));
    k.add('#f58a3c', rbox(0.6, 0.45, 0.16, 0.07).translate(0, 1.86, -0.79));
    for (const s of [-1, 1]) k.add('#b8431a', tube([[s * 0.3, 1.7, -0.36], [s * 0.36, 2.0, 0.36], [s * 0.33, 2.45, 0.39], [s * 0.31, 2.78, 0.08], [s * 0.3, 2.6, -0.36]], [0.055, 0.055, 0.055, 0.055, 0.055], { n: 24, seg: 8 }));
    arm(k, 1, [0.84, 2.16, 0.12], [1.0, 2.44, 0.2], { sleeve: '#fbf6ec', skin, long: false });
    g.add(mesh(k, line));
    // The other arm waves.
    const w = new Kit();
    arm(w, -1, [-0.9, 2.28, 0.1], [-1.06, 2.95, 0.22], { sleeve: '#fbf6ec', skin, long: false });
    for (let i = -1; i <= 1; i++) w.add(skin, tube([[-1.06 + i * 0.05, 3.02, 0.22], [-1.07 + i * 0.09, 3.17, 0.22]], [0.042, 0.036], { n: 3, seg: 8 }));
    w.add('#f7b545', new T.TorusGeometry(0.105, 0.028, 8, 18).rotateX(Math.PI / 2 - 0.2).translate(-1.035, 2.77, 0.2));
    const wave = new T.Group();
    wave.add(mesh(w, line));
    wave.children[0].position.set(0.47, -2.58, 0);
    wave.position.set(-0.47, 2.58, 0);
    g.add(wave);
    f.head = head({
      skin, line, hair: '#231a22', blush: '#d97f5c',
      style(h, group, o) {
        h.add(o.hair, skull(-0.2));
        for (const [a, b, c, r] of [
          [[0.1, 0.5, 0.1], [0.28, 0.45, 0.4], [0.33, 0.14, 0.44], 0.14],
          [[0.05, 0.52, 0.12], [0.08, 0.48, 0.46], [0.13, 0.2, 0.49], 0.15],
          [[0, 0.52, 0.1], [-0.13, 0.47, 0.43], [-0.1, 0.2, 0.49], 0.14],
          [[-0.05, 0.5, 0.1], [-0.31, 0.42, 0.36], [-0.35, 0.1, 0.38], 0.14],
          [[-0.1, 0.45, -0.1], [-0.3, 0.66, -0.05], [-0.42, 0.72, 0.08], 0.12],
          [[0.05, 0.48, -0.1], [0.06, 0.7, -0.02], [0.18, 0.84, 0.1], 0.13],
          [[0.15, 0.45, -0.15], [0.36, 0.62, -0.12], [0.52, 0.62, 0.02], 0.12],
          [[0, 0.4, -0.3], [-0.12, 0.6, -0.4], [-0.2, 0.68, -0.56], 0.13],
          [[0.15, 0.3, -0.35], [0.28, 0.42, -0.46], [0.42, 0.44, -0.56], 0.12],
          [[0, -0.05, -0.42], [0.05, -0.25, -0.5], [0.1, -0.44, -0.46], 0.14],
          [[-0.2, -0.05, -0.36], [-0.24, -0.25, -0.42], [-0.26, -0.42, -0.36], 0.12],
          [[0.42, 0.2, 0.05], [0.49, 0, 0.1], [0.45, -0.2, 0.12], 0.075],
          [[-0.42, 0.2, 0.05], [-0.49, 0, 0.1], [-0.45, -0.2, 0.12], 0.075],
        ])
          h.add(o.hair, lock(a, b, c, r));
      },
    });
    f.head.position.set(0, 3.4, 0.03);
    g.add(f.head);
    // The phone stands on the stage, as tall as a door.
    const phone = new T.Group();
    phone.add(mesh(new Kit().add('#18223f', slab(1.36, 2.62, 0.17, 0.2)).add('#f7b545', rbox(0.05, 0.34, 0.08, 0.02).translate(0.69, 0.45, 0)), line));
    const s = screen(1.24, 2.5, phoneArt());
    s.position.z = 0.092;
    phone.add(s);
    phone.position.set(1.66, 1.37, -0.04);
    phone.rotation.set(-0.07, -0.2, -0.05);
    g.add(phone);
    f.move = (t) => (wave.rotation.z = 0.05 + Math.sin(t * 3.1) * 0.1 * (0.5 + 0.5 * Math.sin(t * 0.7)));
  });

  // 2. Helpdesk: a technician in overalls, with a cap, headset, wrench and monitor.
  figure((g, line, f) => {
    const skin = '#b97a50',
      suit = '#2f6fb3',
      k = new Kit();
    legs(k, suit, '#3a2a22', '#e9b54a', 1.05, -0.07);
    k.add('#fff3dc', loft([[2.4, 0.3, 0.29], [2.72, 0.29, 0.27], [2.93, 0.18, 0.175]]));
    k.add(suit, torso(1.07));
    k.add('#e9f1fb', rbox(0.045, 1.2, 0.04, 0.018).translate(0, 2.05, 0.385)); // zip
    k.add('#204f86', rbox(0.27, 0.26, 0.05, 0.02).rotateX(-0.05).translate(-0.29, 2.32, 0.345), rbox(0.27, 0.26, 0.05, 0.02).rotateX(-0.05).translate(0.29, 2.32, 0.345));
    k.add('#f7b545', rbox(0.03, 0.2, 0.03, 0.012).translate(0.25, 2.45, 0.37), rbox(0.17, 0.06, 0.03, 0.012).translate(-0.29, 2.38, 0.375));
    // Tool belt
    k.add('#7a4a22', loft([[1.5, 0.585, 0.43], [1.6, 0.59, 0.435], [1.68, 0.58, 0.425]]));
    k.add('#f7b545', rbox(0.2, 0.18, 0.06, 0.03).translate(0, 1.59, 0.44));
    k.add('#8f5829', rbox(0.28, 0.36, 0.17, 0.05).rotateY(-0.7).translate(-0.45, 1.42, 0.31), rbox(0.28, 0.36, 0.17, 0.05).rotateY(0.7).translate(0.45, 1.42, 0.31));
    k.add('#d8433a', tube([[0.45, 1.55, 0.33], [0.47, 1.84, 0.37]], [0.05, 0.045], { n: 3, seg: 10 }));
    k.add('#f1c550', tube([[0.36, 1.55, 0.38], [0.35, 1.78, 0.42]], [0.042, 0.038], { n: 3, seg: 10 }));
    k.add(skin, tube([[0, 2.75, 0], [0, 3.02, 0.01]], [0.14, 0.14], { n: 3 }));
    // Right hand rests on the monitor.
    arm(k, 1, [0.93, 2.22, 0.02], [1.25, 2.08, 0.18], { sleeve: suit, skin, cuff: '#e9f1fb' });
    g.add(mesh(k, line));
    // Left arm holds a big wrench over the shoulder.
    const w = new Kit();
    arm(w, -1, [-0.92, 2.02, 0.18], [-0.78, 2.46, 0.5], { sleeve: suit, skin, cuff: '#e9f1fb' });
    const wr = [];
    wr.push(rbox(0.17, 1.75, 0.1, 0.045));
    const jaw = new T.Shape();
    jaw.absarc(0, 0, 0.31, Math.PI * 0.68, Math.PI * 2.32, false);
    jaw.lineTo(0.13, 0.02).lineTo(0.07, -0.1).lineTo(-0.07, -0.1).lineTo(-0.13, 0.02);
    wr.push(new T.ExtrudeGeometry(jaw, { depth: 0.09, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 18 }).rotateZ(0.25).translate(0, 1.02, -0.045));
    wr.push(new T.TorusGeometry(0.15, 0.07, 10, 24).translate(0, -0.96, 0));
    for (const q of wr) w.add('#cfd8e6', q.rotateX(-0.42).rotateZ(0.32).translate(-0.86, 2.76, 0.42));
    const swing = new T.Group();
    swing.add(mesh(w, line));
    swing.children[0].position.set(0.47, -2.58, 0);
    swing.position.set(-0.47, 2.58, 0);
    g.add(swing);
    f.head = head({
      skin, line, hair: '#1d1a20', blush: '#c86f4d',
      style(h, group, o) {
        h.add(o.hair, skull(-0.26, 0.5));
        h.add(o.hair, lock([0.42, 0.14, 0.12], [0.47, -0.02, 0.14], [0.44, -0.2, 0.15], 0.07), lock([-0.42, 0.14, 0.12], [-0.47, -0.02, 0.14], [-0.44, -0.2, 0.15], 0.07));
        // Cap
        h.add('#f0a62e', loft([[0.15, 0.525, 0.53, 0, -0.02], [0.3, 0.515, 0.52, 0, -0.02], [0.45, 0.42, 0.43, 0, -0.03], [0.56, 0.24, 0.25, 0, -0.03], [0.6, 0.02, 0.02, 0, -0.03]]).rotateX(-0.2).translate(0, 0.06, 0.02));
        h.add('#d9861a', loft([[0, 0.4, 0.34], [0.03, 0.42, 0.36], [0.06, 0.4, 0.34]]).rotateX(-0.22).translate(0, 0.3, 0.47));
        h.add('#fff3dc', ball(0.045, 0, 0.65, -0.13), rbox(0.24, 0.15, 0.05, 0.022).rotateX(-0.42).translate(0, 0.47, 0.41));
        // Headset
        h.add('#22304f', tube([[-0.53, -0.02, 0], [-0.5, 0.42, -0.02], [0, 0.74, -0.09], [0.5, 0.42, -0.02], [0.53, -0.02, 0]], [0.04, 0.045, 0.05, 0.045, 0.04], { n: 24, seg: 8 }));
        for (const s of [-1, 1]) h.add('#22304f', new T.CylinderGeometry(0.17, 0.17, 0.13, 20).rotateZ(Math.PI / 2).translate(s * 0.52, -0.04, 0)).add('#f0a62e', new T.CylinderGeometry(0.09, 0.09, 0.03, 16).rotateZ(Math.PI / 2).translate(s * 0.6, -0.04, 0));
        h.add('#22304f', tube([[-0.54, -0.14, 0.05], [-0.46, -0.34, 0.3], [-0.2, -0.33, 0.47]], [0.02, 0.02, 0.022], { n: 10, seg: 7 }), ball(0.05, -0.18, -0.33, 0.48, 1.3, 1, 1));
      },
    });
    f.head.position.set(0, 3.42, 0.03);
    g.add(f.head);
    const mon = new T.Group();
    mon.add(mesh(new Kit().add('#1b2746', slab(2.1, 1.4, 0.16, 0.1)).add('#93a3bf', rbox(0.22, 0.62, 0.12, 0.05).translate(0, -0.93, -0.08), rbox(0.95, 0.09, 0.55, 0.04).translate(0, -1.24, 0)), line));
    const s = screen(1.96, 1.225, monitorArt());
    s.position.set(0, 0.03, 0.086);
    mon.add(s);
    mon.position.set(1.55, 1.29, 0.1);
    mon.rotation.y = -0.2;
    g.add(mon);
    f.move = (t) => (swing.rotation.x = Math.sin(t * 1.3) * 0.035);
  });

  // 3. Self-evaluation: a student in a hoodie and a krama scarf, with a rating board.
  figure((g, line, f) => {
    const skin = '#d59a6d',
      hood = '#6d9440',
      k = new Kit();
    legs(k, '#e8dcc2', '#fff6e8', '#6d9440', 1.0, 0.07);
    k.add(hood, torso(1.12));
    k.add('#577a30', loft([[1.33, 0.52, 0.37], [1.42, 0.56, 0.41], [1.5, 0.55, 0.4]]));
    k.add('#577a30', tube([[-0.38, 2.7, -0.12], [-0.27, 2.66, -0.36], [0, 2.58, -0.46], [0.27, 2.66, -0.36], [0.38, 2.7, -0.12]], [0.13, 0.17, 0.2, 0.17, 0.13], { n: 16, seg: 12 }));
    // Krama: a red and white checked scarf.
    const ring = [[0.26, 2.84, 0.2], [0, 2.76, 0.33], [-0.27, 2.84, 0.2], [-0.33, 2.9, -0.05], [0, 2.95, -0.27], [0.33, 2.9, -0.05], [0.26, 2.84, 0.2]];
    const curve = new T.CatmullRomCurve3(ring.map((p) => new T.Vector3(...p)));
    for (let i = 0; i < 20; i++) {
      const a = curve.getPointAt(i / 20).toArray(),
        b = curve.getPointAt((i + 1) / 20).toArray();
      k.add(i % 2 ? '#fff4e2' : '#c8372d', tube([a, b], [0.115, 0.115], { n: 2, seg: 12 }));
    }
    for (let i = 0; i < 6; i++) k.add(i % 2 ? '#fff4e2' : '#c8372d', rbox(0.25, 0.135, 0.075, 0.03).rotateX(-0.06).rotateZ(-0.1).translate(-0.2 - i * 0.012, 2.68 - i * 0.12, 0.415));
    k.add(skin, tube([[0, 2.75, 0], [0, 3.02, 0.01]], [0.13, 0.13], { n: 3 }));
    arm(k, 1, [0.9, 2.12, 0.02], [1.12, 1.85, 0.32], { sleeve: hood, skin, cuff: '#577a30' });
    g.add(mesh(k, line));
    // The other hand points up: "I choose this one".
    const w = new Kit();
    arm(w, -1, [-0.86, 2.05, 0.16], [-0.8, 2.6, 0.44], { sleeve: hood, skin, cuff: '#577a30' });
    w.add(skin, tube([[-0.8, 2.66, 0.45], [-0.8, 2.88, 0.47]], [0.045, 0.036], { n: 4, seg: 8 }));
    const point = new T.Group();
    point.add(mesh(w, line));
    point.children[0].position.set(0.47, -2.58, 0);
    point.position.set(-0.47, 2.58, 0);
    g.add(point);
    f.head = head({
      skin, line, hair: '#3a2219', blush: '#e08a66', eye: '#4a2a16',
      style(h, group, o) {
        h.add(o.hair, skull(-0.3, 0.52));
        // Long at the back, with a bun on top.
        h.add(o.hair, loft([[-0.72, 0.2, 0.09, 0, -0.33], [-0.5, 0.42, 0.17, 0, -0.31], [-0.1, 0.5, 0.24, 0, -0.24], [0.2, 0.46, 0.24, 0, -0.2]]));
        h.add(o.hair, ball(0.25, 0.05, 0.66, -0.16, 1.05, 0.9, 1), lock([0.1, 0.8, -0.16], [0.26, 0.92, -0.16], [0.36, 0.86, -0.1], 0.06), lock([-0.05, 0.8, -0.2], [-0.18, 0.92, -0.24], [-0.3, 0.9, -0.2], 0.06));
        h.add('#c8372d', new T.TorusGeometry(0.17, 0.045, 8, 22).rotateX(Math.PI / 2 - 0.2).translate(0.04, 0.52, -0.13));
        for (const [a, b, c, r] of [
          [[-0.04, 0.5, 0.1], [0.24, 0.47, 0.4], [0.4, 0.12, 0.36], 0.14],
          [[-0.08, 0.5, 0.12], [0.06, 0.48, 0.47], [0.24, 0.2, 0.47], 0.14],
          [[-0.1, 0.5, 0.1], [-0.24, 0.44, 0.42], [-0.3, 0.16, 0.42], 0.13],
          [[0.4, 0.22, 0.12], [0.49, -0.12, 0.2], [0.41, -0.52, 0.2], 0.09],
          [[-0.38, 0.24, 0.14], [-0.49, -0.12, 0.2], [-0.41, -0.52, 0.2], 0.09],
        ])
          h.add(o.hair, lock(a, b, c, r));
        // Round glasses
        for (const s of [-1, 1]) h.add('#f7b545', new T.TorusGeometry(0.135, 0.014, 7, 26).rotateY(s * 0.24).translate(s * 0.17, -0.015, 0.445));
        h.add('#f7b545', tube([[-0.04, 0.01, 0.475], [0, 0.03, 0.485], [0.04, 0.01, 0.475]], [0.013, 0.013, 0.013], { n: 4, seg: 6 }));
      },
    });
    f.head.position.set(0, 3.4, 0.03);
    g.add(f.head);
    const board = new T.Group();
    board.add(mesh(new Kit().add('#3f5a28', slab(1.9, 1.44, 0.13, 0.12)).add('#f7b545', rbox(0.5, 0.14, 0.18, 0.05).translate(0, 0.72, 0)).add('#7a5a34', tube([[-0.55, -0.66, -0.05], [-0.72, -1.36, 0.12]], [0.045, 0.045], { n: 3, seg: 8 }), tube([[0.55, -0.66, -0.05], [0.72, -1.36, 0.12]], [0.045, 0.045], { n: 3, seg: 8 }), tube([[0, -0.4, -0.08], [0, -1.36, -0.62]], [0.045, 0.045], { n: 3, seg: 8 })), line));
    const s = screen(1.76, 1.306, boardArt());
    s.position.set(0, -0.02, 0.072);
    board.add(s);
    board.position.set(1.5, 1.41, 0.16);
    board.rotation.set(-0.1, -0.2, 0);
    g.add(board);
    f.move = (t) => (point.rotation.z = Math.sin(t * 1.7) * 0.05);
  });

  // 4. Homework auto-check: a floating robot with a page of ticks, as a blueprint.
  const papers = [];
  figure((g, line, f) => {
    f.plan = true;
    line.uniforms.c = planColor;
    line.uniforms.w.value = 0.017;
    const bot = new T.Group();
    const k = new Kit();
    k.add('#fff', rbox(1.12, 1.05, 0.78, 0.26).translate(0, 1.92, 0));
    k.add('#fff', rbox(0.62, 0.42, 0.06, 0.028).translate(0, 1.98, 0.4));
    k.add('#fff', tube([[0, 2.38, 0], [0, 2.66, 0]], [0.15, 0.15], { n: 3, seg: 14 }));
    k.add('#fff', loft([[0.62, 0.08, 0.08], [0.84, 0.26, 0.22], [1.12, 0.42, 0.32], [1.36, 0.34, 0.27]]));
    for (const s of [-1, 1]) k.add('#fff', ball(0.21, s * 0.68, 2.2, 0));
    k.add('#fff', tube([[0.7, 2.16, 0], [1.02, 1.86, 0.12], [1.2, 2.1, 0.4]], [0.1, 0.1, 0.1], { n: 12, seg: 12 }), ball(0.17, 1.22, 2.14, 0.42));
    k.add('#fff', tube([[-0.7, 2.16, 0], [-1.04, 1.94, 0.14], [-0.98, 2.4, 0.42]], [0.1, 0.1, 0.1], { n: 12, seg: 12 }), ball(0.17, -0.97, 2.46, 0.44));
    k.add('#fff', tube([[-1.12, 2.28, 0.5], [-0.72, 2.92, 0.5]], [0.055, 0.055], { n: 4, seg: 10 }), tube([[-1.12, 2.28, 0.5], [-1.2, 2.15, 0.5]], [0.05, 0.012], { n: 3, seg: 10 })); // pen
    bot.add(mesh(k, line, true));
    f.head = new T.Group();
    const h = new Kit();
    h.add('#fff', rbox(1.2, 0.92, 0.86, 0.3));
    h.add('#fff', rbox(0.94, 0.52, 0.08, 0.038).translate(0, 0.0, 0.43));
    for (const s of [-1, 1]) h.add('#fff', new T.CylinderGeometry(0.17, 0.17, 0.14, 20).rotateZ(Math.PI / 2).translate(s * 0.65, 0, 0));
    h.add('#fff', tube([[0, 0.45, 0], [0.02, 0.78, 0]], [0.035, 0.03], { n: 3, seg: 8 }), ball(0.1, 0.02, 0.86, 0));
    f.head.add(mesh(h, line, true));
    const eyes = new T.Group();
    const em = new T.MeshBasicMaterial();
    em.color = planColor.value;
    for (const s of [-1, 1]) eyes.add(new T.Mesh(tube([[s * 0.23 - 0.1, -0.03, 0.49], [s * 0.23, 0.08, 0.49], [s * 0.23 + 0.1, -0.03, 0.49]], [0.032, 0.036, 0.032], { n: 8, seg: 8 }), em));
    eyes.children.forEach((e) => (e.renderOrder = 5));
    f.head.add(eyes);
    f.head.position.set(0, 3.12, 0.02);
    bot.add(f.head);
    // The pages: one in its hand, more waiting in the air.
    const art = paperArt('#1b2440');
    for (const [x, y, z, rx, ry, rz, s] of [[1.34, 2.38, 0.62, -0.1, -0.2, -0.08, 0.86], [1.78, 1.28, 0.12, -0.12, -0.3, 0.16, 0.66], [2.0, 3.0, -0.15, 0.05, -0.35, -0.2, 0.56]]) {
      const p = screen(s, s * 1.35, art);
      p.material.side = T.DoubleSide;
      p.position.set(x, y, z);
      p.rotation.set(rx, ry, rz);
      p.userData.y = y;
      papers.push(p);
      bot.add(p);
    }
    g.add(bot);
    f.move = (t) => {
      bot.position.y = Math.sin(t * 1.5) * 0.09;
      papers.forEach((p, i) => i && (p.position.y = p.userData.y + Math.sin(t * 1.1 + i * 2) * 0.1));
    };
  });

  // ---------- The stage: a carved stone disc with a lotus in the middle ----------
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 1, 120);
  const world = new T.Group(); // everything that gets smaller on a phone
  const stage = new T.Group(); // everything that turns
  scene.add(world);
  world.add(stage);
  const R = 6; // edge of the disc
  let ring = 4.3; // where the figures stand; closer together on a phone
  const topCanvas = document.createElement('canvas');
  topCanvas.width = topCanvas.height = 2048;
  const topMap = new T.CanvasTexture(topCanvas);
  topMap.anisotropy = 8;
  function paintStage(c) {
    const x = topCanvas.getContext('2d'),
      M = 1024,
      u = M / R; // pixels per unit
    x.setTransform(1, 0, 0, 1, 0, 0);
    const g = x.createRadialGradient(M, M, 60, M, M, M);
    g.addColorStop(0, c.inner);
    g.addColorStop(0.5, c.top);
    g.addColorStop(1, c.top);
    x.fillStyle = g;
    x.fillRect(0, 0, 2048, 2048);
    x.translate(M, M);
    x.strokeStyle = x.fillStyle = c.carve;
    const circle = (r, w, dash = []) => {
      x.lineWidth = w;
      x.setLineDash(dash);
      x.beginPath();
      x.arc(0, 0, r * u, 0, TURN);
      x.stroke();
      x.setLineDash([]);
    };
    circle(R - 0.1, 10);
    circle(R - 0.24, 3);
    circle(ring, 4, [26, 20]);
    circle(R - 0.86, 4);
    // Petals of the lotus, in three rings.
    const petals = (n, r0, r1, wide, w, off = 0) => {
      x.lineWidth = w;
      for (let i = 0; i < n; i++) {
        x.save();
        x.rotate(((i + off) / n) * TURN);
        for (const k of [1, 0.62]) {
          const a = mix(r0, r1, (1 - k) * 0.35) * u,
            b = mix(r0, r1, 1 - (1 - k) * 0.5) * u,
            s = wide * u * k;
          x.beginPath();
          x.moveTo(0, a);
          x.bezierCurveTo(s, mix(a, b, 0.3), s * 0.9, mix(a, b, 0.72), 0, b);
          x.bezierCurveTo(-s * 0.9, mix(a, b, 0.72), -s, mix(a, b, 0.3), 0, a);
          x.stroke();
        }
        x.restore();
      }
    };
    petals(48, R - 0.82, R - 0.28, 0.32, 3.5);
    petals(12, 0.9, 2.5, 0.72, 5);
    petals(12, 1.5, 3.1, 0.6, 3, 0.5);
    for (let i = 0; i < 96; i++) {
      x.save();
      x.rotate((i / 96) * TURN);
      x.fillRect(-1.5, (R - 1.12) * u, 3, (i % 4 ? 0.12 : 0.22) * u);
      x.restore();
    }
    // A plate under each figure; the planned project's is dashed.
    for (let i = 0; i < 4; i++) {
      const a = (i * TURN) / 4;
      x.beginPath();
      x.arc(Math.cos(a) * ring * u, Math.sin(a) * ring * u, 1.0 * u, 0, TURN);
      x.fillStyle = c.plate;
      x.fill();
      x.lineWidth = 7;
      x.setLineDash(i === 3 ? [34, 24] : []);
      x.strokeStyle = c.glow;
      x.stroke();
      x.setLineDash([]);
    }
    topMap.needsUpdate = true;
  }
  const topMat = new T.MeshLambertMaterial({ map: topMap });
  const top = new T.Mesh(new T.CircleGeometry(R, 96).rotateX(-Math.PI / 2), topMat);
  top.receiveShadow = true;
  const stone = new T.MeshLambertMaterial();
  const side = new T.Mesh(
    new T.LatheGeometry([[0.01, -0.8], [5.4, -0.8], [5.75, -0.72], [5.8, -0.62], [5.58, -0.54], [5.58, -0.2], [5.86, -0.14], [R + 0.05, -0.08], [R + 0.05, -0.01], [R - 0.02, 0]].map((p) => new T.Vector2(...p)), 96),
    stone,
  );
  const N = 44,
    petal = new T.SphereGeometry(0.2, 10, 8).scale(1.65, 1.15, 0.5).translate(0, -0.36, 5.64);
  const petalsRound = new T.InstancedMesh(petal, stone, N);
  for (let i = 0; i < N; i++) petalsRound.setMatrixAt(i, new T.Matrix4().makeRotationY((i / N) * TURN));
  petalsRound.frustumCulled = false;
  const glowMat = new T.MeshBasicMaterial();
  const glowRing = new T.Mesh(new T.TorusGeometry(R + 0.04, 0.035, 8, 128).rotateX(Math.PI / 2).translate(0, -0.02, 0), glowMat);
  stage.add(top, side, petalsRound, glowRing);
  const lotusLine = outline(lineColor);
  const lotusLight = new T.PointLight(0xffb45a, 1, 7.5, 1.6);
  {
    const k = new Kit();
    const leaf = (len, wide, open, a, c) => {
      const g = loft([[0, 0.05, 0.05], [len * 0.35, wide, 0.07, 0, 0.1], [len * 0.7, wide * 0.8, 0.06, 0, 0.09], [len, 0.012, 0.012, 0, -0.03]], 12);
      k.add(c, g.rotateX(open).translate(0, 0.05, 0.2).rotateY(a));
    };
    for (let i = 0; i < 10; i++) leaf(1.12, 0.24, 1.15, (i / 10) * TURN, '#e8789a');
    for (let i = 0; i < 9; i++) leaf(1.08, 0.23, 0.72, ((i + 0.5) / 9) * TURN, '#f39ab1');
    for (let i = 0; i < 7; i++) leaf(0.95, 0.2, 0.34, (i / 7) * TURN, '#ffc4cd');
    k.add('#f7c34f', loft([[0.1, 0.12, 0.12], [0.45, 0.2, 0.2], [0.52, 0.18, 0.18]]));
    stage.add(mesh(k, lotusLine));
    lotusLight.position.set(0, 1.3, 0);
    world.add(lotusLight);
  }
  figures.forEach((f) => world.add(f.group));

  // ---------- Light ----------
  const hemi = new T.HemisphereLight();
  const key = new T.DirectionalLight();
  key.position.set(-6, 13, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -7, near: 2, far: 34 });
  const backLight = new T.DirectionalLight();
  backLight.position.set(5, 7, -10);
  scene.add(hemi, key, backLight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0, 0);

  const LOOK = {
    dark: {
      inner: '#5b4a4c', top: '#22345a', carve: 'rgba(247,181,69,.5)', plate: 'rgba(11,20,36,.5)', glow: '#f7b545', stone: '#2c4170',
      line: '#0a0f1c', plan: '#ffd48a', fill: '#1b2a4a', rim: '#7d6238', sky: '#a9bce6', low: '#5b4a55', hemi: 0.52, keyColor: '#ffe8c4', key: 0.58, backColor: '#ffc46b', back: 0.16, lotus: 0.75,
    },
    light: {
      inner: '#fff3d8', top: '#f6dcb6', carve: 'rgba(181,64,15,.42)', plate: 'rgba(255,250,243,.75)', glow: '#b5400f', stone: '#dba677',
      line: '#2a1d28', plan: '#b5400f', fill: '#fff1da', rim: '#3d2a14', sky: '#fff6e6', low: '#e2b48c', hemi: 0.52, keyColor: '#fff0d4', key: 0.46, backColor: '#ffd9a0', back: 0.06, lotus: 0.08,
    },
  };
  let accent = new T.Color();
  const look = () => LOOK[root.dataset.theme === 'dark' ? 'dark' : 'light'];
  function applyTheme() {
    const c = look();
    paintStage(c);
    stone.color.set(c.stone);
    glowMat.color.set(c.glow);
    accent.set(c.glow);
    lineColor.value.set(c.line);
    planColor.value.set(c.plan);
    planFill.value.set(c.fill);
    rim.value.set(c.rim);
    hemi.color.set(c.sky);
    hemi.groundColor.set(c.low);
    hemi.intensity = c.hemi;
    key.color.set(c.keyColor);
    key.intensity = c.key;
    backLight.color.set(c.backColor);
    backLight.intensity = c.back;
    lotusLight.intensity = c.lotus;
    figures.forEach((f) => !f.plan && f.line.uniforms.c.value.copy(lineColor.value));
  }

  // ---------- Camera: far enough away for the whole stage ----------
  let W = 1,
    H = 1,
    small = false,
    scale = 1;
  const v = new T.Vector3();
  const spots = () => {
    const list = [],
      s = world.scale.x;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TURN,
        c = Math.cos(a),
        d = Math.sin(a);
      // On a phone the edge of the stage may leave the picture, the figures not.
      const e = small ? 4.4 : R + 0.1;
      list.push([c * e * s, -0.8 * s, d * e * s]);
      for (const w of [-1.15, 1.9]) list.push([(c * ring + w) * s, 4.35 * s, d * ring * s]);
    }
    return list;
  };
  function resize() {
    W = orbit.clientWidth;
    H = orbit.clientHeight;
    small = W < 700;
    const want = small ? 3.5 : 4.3;
    if (want !== ring) {
      ring = want;
      paintStage(look());
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 2 : 1.75) * scale);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const pitch = small ? 0.46 : 0.24;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const list = spots();
    let lo = 8,
      hi = 90,
      mid = 0;
    for (let n = 0; n < 22; n++) {
      const d = (lo + hi) / 2;
      camera.position.set(0, 1.6 + Math.sin(pitch) * d, Math.cos(pitch) * d);
      camera.lookAt(0, 1.6, 0);
      camera.updateMatrixWorld();
      let x = 0,
        y0 = 9,
        y1 = -9;
      for (const p of list) {
        v.set(...p).project(camera);
        x = Math.max(x, Math.abs(v.x));
        y0 = Math.min(y0, v.y);
        y1 = Math.max(y1, v.y);
      }
      mid = (y0 + y1) / 2;
      if (x > 0.985 || y1 - y0 > 1.93) lo = d;
      else hi = d;
    }
    camera.setViewOffset(W, H, 0, (-mid * H) / 2, W, H);
    camera.updateMatrixWorld();
  }

  // ---------- Placing and drawing ----------
  let chosen = -1,
    lookX = 0,
    lookY = 0;
  // Turns the stage. Returns the box of each figure on the page, for its button.
  function place(phase) {
    stage.rotation.y = -phase;
    return figures.map((f, i) => {
      const a = phase + (i * TURN) / 4,
        x = Math.cos(a) * ring,
        z = Math.sin(a) * ring;
      f.group.position.set(x, 0, z);
      // Everyone mostly faces the visitor; the sides turn a little inwards.
      f.group.rotation.y = -0.05 + Math.cos(a) * -0.3;
      const s = world.scale.x;
      const at = (px, py, pz) => {
        v.set(px * s, py * s, pz * s).project(camera);
        return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
      };
      const feet = at(x + 0.55, 0, z + 0.4),
        head = at(x + 0.55, 4.15, z),
        left = at(x - 0.95, 1, z),
        right = at(x + 2.15, 1, z);
      return { x: left[0], y: head[1], w: right[0] - left[0], h: feet[1] - head[1], near: (Math.sin(a) + 1) / 2 };
    });
  }
  function render(dt) {
    time.value += dt;
    const t = time.value,
      soft = dt ? 1 - Math.exp(-dt * 9) : 1;
    figures.forEach((f, i) => {
      const on = i === chosen;
      f.lift += ((on ? 1 : 0) - f.lift) * soft;
      if (dt) f.pop = Math.min(1, f.pop + dt / (0.7 + i * 0.16));
      else f.pop = 1;
      const p = 1 - Math.pow(1 - f.pop, 3),
        spring = p + Math.sin(f.pop * Math.PI) * 0.1;
      f.group.scale.set(1 + (1 - p) * -0.5, Math.max(0.01, spring) * (1 + Math.sin(t * 1.9 + i) * 0.006), 1 + (1 - p) * -0.5).multiplyScalar(1 + f.lift * 0.055);
      f.group.position.y = f.lift * 0.12;
      if (!f.plan) f.line.uniforms.c.value.lerpColors(lineColor.value, accent, f.lift);
      f.line.uniforms.w.value = (f.plan ? 0.017 : 0.022) + f.lift * 0.03;
      f.move(reduce ? 0.4 : t + i * 1.7);
      // Heads follow the pointer.
      f.head.rotation.y += (clamp(lookX * 0.5 - f.group.rotation.y * 0.6, -0.6, 0.6) - f.head.rotation.y) * (dt ? 1 - Math.exp(-dt * 4) : 1);
      f.head.rotation.x += (clamp(lookY * 0.22, -0.2, 0.25) - f.head.rotation.x) * (dt ? 1 - Math.exp(-dt * 4) : 1);
      f.head.rotation.z = reduce ? 0 : Math.sin(t * 0.8 + i * 2) * 0.025;
    });
    renderer.render(scene, camera);
  }
  // Too slow? Draw fewer pixels.
  let sum = 0,
    count = 0;
  function speed(ms) {
    if (ms > 300) return;
    sum += ms;
    if (++count < 60) return;
    if (sum / count > 27 && scale > 0.6) {
      scale *= 0.8;
      resize();
    }
    sum = count = 0;
  }

  applyTheme();
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches)
    addEventListener('pointermove', (e) => {
      lookX = (e.clientX / innerWidth - 0.5) * 2;
      lookY = (e.clientY / innerHeight - 0.5) * 2;
    });
  orbit.prepend(canvas);
  const api = { place, render, resize, speed, choose: (i) => (chosen = i), lost: null };
  new MutationObserver(() => {
    applyTheme();
    render(0.0001);
  }).observe(root, { attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', () => {
    canvas.remove();
    if (api.lost) api.lost();
  });
  window.projectOrbit.use(api);
  if (document.fonts)
    document.fonts.load('700 64px Unbounded', 'USEA 12345').then(() => {
      redraws.forEach((f) => f());
      render(0.0001);
    }, () => {});
})();
