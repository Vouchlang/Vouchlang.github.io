// Modern only: 3D asteroids with gold letters cut into them, floating like the rocks
// of the opening (js/orrery.js). Experience and studies carry their year, research
// its topic, and the contact cards each hold a small one. The ones of today ("Now")
// wear gold rings.
//
// The page's own text is the source: the carved words are read from index.html,
// so they follow the language switch, and screen readers read the page, not the
// stones. Needs js/vendor/three.min.js. Without WebGL the lists show as timelines
// and cards, and the contact links as a plain list.
(() => {
  const root = document.documentElement;
  if (root.dataset.look === 'minimal' || !root.classList.contains('has-scene')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const narrow = () => innerWidth <= 620; // words stand beside the rocks there
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v));

  // ---------- Noise, the same kind as in js/orrery.js ----------
  const hash = (x, y, z) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    const f = (t) => t * t * (3 - 2 * t), l = (a, b, t) => a + (b - a) * t;
    const u = f(x - X), v = f(y - Y), w = f(z - Z), c = (i, j, k) => hash(X + i, Y + j, Z + k);
    return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
  };

  // The stone's own surface: how light and how high each point is. One tile for all.
  const TILE = 896; // larger than any stone's face, so the pattern never repeats on one
  let tile = null;
  async function makeTile() {
    const tone = new Float32Array(TILE * TILE), high = new Float32Array(TILE * TILE);
    for (let y = 0; y < TILE; y++) {
      // A few rows at a time, so scrolling stays smooth meanwhile.
      if (y % 24 === 23) await new Promise((r) => setTimeout(r, 0));
      for (let x = 0; x < TILE; x++) {
        // Each layer is turned by its own angle and bent by the one above, so no grid shows.
        const a = noise((x * 0.8 + y * 0.6) / 110, (y * 0.8 - x * 0.6) / 110, 3), w = (a - 0.5) * 60;
        const b = noise((x * 0.6 - y * 0.8 + w) / 31, (y * 0.6 + x * 0.8 + w) / 31, 9);
        const c = noise((x * 0.92 + y * 0.39 + b * 14) / 9, (y * 0.92 - x * 0.39 - b * 14) / 9, 17);
        const e = noise((x * 0.45 - y * 0.89) / 3.1, (y * 0.45 + x * 0.89) / 3.1, 23), d = hash(x, y, 5);
        const bed = noise((x + w) / 160, (y + w * 0.6) / 15, 31); // faint level beds, as in sandstone
        const pit = smooth(0.79, 0.93, c) * smooth(0.45, 0.62, b);
        tone[y * TILE + x] = 0.78 + (a - 0.5) * 0.2 + (b - 0.5) * 0.12 + (bed - 0.5) * 0.12 + (e - 0.5) * 0.1 + (d - 0.5) * 0.05 - pit * 0.25;
        high[y * TILE + x] = (b - 0.5) * 1.3 + (bed - 0.5) * 0.8 + (c - 0.5) * 0.7 + (e - 0.5) * 0.45 + (d - 0.5) * 0.1 - pit * 1.6;
      }
    }
    return { tone, high };
  }

  const three = (T) => {
    const hex = (h) => new T.Color(h).convertSRGBToLinear();
    const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

    // ---------- One field: a canvas laid over some empty places (slots) in the page ----------
    // One unit is one pixel at z = 0, so each stone stands exactly in its slot.
    // Built in steps with a short rest after each, so scrolling never stops for long.
    const rest = (ms = 30) => new Promise((r) => setTimeout(r, ms));
    // Long work in short pieces: after 7 ms the page gets a turn, and all of it waits
    // while the page is changing colour or language.
    let since = 0;
    const breathe = async () => {
      if (performance.now() - since < 7) return;
      do await rest(window.nvMelt ? 50 : 0);
      while (window.nvMelt);
      since = performance.now();
    };
    return async function field(o) {
      let D = 1500;
      const canvas = document.createElement('canvas');
      canvas.className = 'st-cv';
      canvas.setAttribute('aria-hidden', 'true');
      const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.debug.checkShaderErrors = false; // the check makes the page wait for the graphics card
      renderer.outputEncoding = T.sRGBEncoding;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      o.box.append(canvas);
      await rest();
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(30, 1, 300, 3200);
      camera.position.z = D;

      const room = new T.Scene();
      room.add(new T.Mesh(new T.SphereGeometry(20, 20, 12), new T.MeshBasicMaterial({ color: hex('#1d1913'), side: T.BackSide })));
      for (const [x, y, z, w, h, c, k] of [[-8, 5, 6, 5, 9, '#ffe2b4', 6], [7, 7, 5, 7, 3, '#ffc77a', 4], [2, -6, 9, 12, 2, '#ffad52', 2]]) {
        const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: hex(c).multiplyScalar(k), side: T.DoubleSide }));
        p.position.set(x, y, z);
        p.lookAt(0, 0, 0);
        room.add(p);
      }
      const pm = new T.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(room, 0.02).texture;
      pm.dispose();
      await rest();

      const key = new T.DirectionalLight(0xffffff, 2);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.radius = 5;
      key.shadow.bias = -0.0006;
      key.shadow.normalBias = 2;
      const lamp = new T.PointLight(0xffffff, 1, 900, 1.3); // follows the pointer
      const sky = new T.HemisphereLight(0xffffff, 0x000000, 0.4);
      scene.add(key, key.target, lamp, sky);
      const ringMat = new T.LineBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
      const ringSoft = ringMat.clone();

      await rest();
      // ---------- An asteroid: a ball pushed in and out, with craters ----------
      // It is made from a cube blown up to a ball. The side towards the reader has its own
      // surface (the letters); big craters keep clear of the middle of it.
      function rock(w, h, d, seed) {
        const n = clamp(Math.round(Math.max(w, h) / 3.4), 24, 64);
        const g = new T.BoxGeometry(2, 2, 2, n, n, n), p = g.attributes.position, uv = g.attributes.uv;
        const pits = [];
        for (let k = 0; k < 160 && pits.length < 26; k++) {
          const q = (m) => hash(Math.round(seed * 100), k, m), front = pits.length < 8, z = front ? 0.1 + q(1) * 0.75 : q(1) * 2 - 1, a = q(2) * Math.PI * 2, r = Math.sqrt(1 - z * z);
          const c = [Math.cos(a) * r, Math.sin(a) * r, z], R = pits.length < 3 ? 0.27 + q(3) * 0.13 : front ? 0.13 + q(3) * 0.09 : 0.1 + q(3) * q(3) * 0.36;
          if (z > 0 && Math.abs(c[0]) < 0.62 + R * 0.8 && Math.abs(c[1]) < 0.25 + R * 0.95) continue;
          if (pits.some((o) => Math.acos(clamp(o.c[0] * c[0] + o.c[1] * c[1] + o.c[2] * c[2], -1, 1)) < (o.R + R) * 0.95)) continue;
          pits.push({ c, R, far: Math.cos(R * 1.7) });
        }
        const tint = new Float32Array(p.count * 3), edge = new Map(), cell = new Float32Array(p.array);
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = x * x, Y = y * y, Z = z * z;
          const a = x * Math.sqrt(1 - Y / 2 - Z / 2 + (Y * Z) / 3), b = y * Math.sqrt(1 - X / 2 - Z / 2 + (X * Z) / 3), c = z * Math.sqrt(1 - X / 2 - Y / 2 + (X * Y) / 3);
          const big = noise(a * 1.25 + seed, b * 1.25 - seed, c * 1.25 + seed) - 0.5, mid = noise(a * 2.9 - seed, b * 2.9 + seed, c * 2.9) - 0.5;
          // Breaks: flat planes with sharp edges between them
          const br = noise(a * 2.2 + seed * 2, b * 2.2, c * 2.2 - seed) * 5, chip = (Math.floor(br) + smooth(0.6, 1, br % 1)) / 5 - 0.5;
          const grit = noise(a * 13 + seed, b * 13, c * 13 - seed) - 0.5;
          const calm = 1 - 0.65 * smooth(0.55, 0.9, c); // quieter under the letters
          let r = 1 + big * 0.36 + (mid * 0.12 + chip * 0.08 + grit * 0.035) * calm, dark = 1;
          for (const o of pits) {
            const dot = o.c[0] * a + o.c[1] * b + o.c[2] * c;
            if (dot < o.far) continue;
            const t = Math.acos(Math.min(1, dot)) / o.R;
            const deep = o.R * 0.4;
            if (t < 1) {
              r -= (1 - t * t * t) * deep; // a bowl with a flat floor
              dark -= (1 - t * t) * 0.34;
            }
            r += Math.exp(-Math.pow((t - 1.04) / 0.17, 2)) * deep * 0.42; // the raised rim
          }
          const px = (a * r * w) / 2, py = (b * r * h) / 2, pz = (c * r * d) / 2;
          p.setXYZ(i, px, py, pz);
          tint.fill(dark, i * 3, i * 3 + 3);
          if ((Math.abs(x) > 0.999) + (Math.abs(y) > 0.999) + (Math.abs(z) > 0.999) > 1) {
            const k = [x, y, z].map((v) => Math.round(v * 500)).join();
            (edge.get(k) || edge.set(k, []).get(k)).push(i);
          }
        }
        // BoxGeometry keeps its six sides one after the other; the fifth looks at the reader.
        for (let i = 0; i < p.count; i++) {
          const side = Math.floor(i / ((n + 1) * (n + 1))), x = cell[i * 3] * w, y = cell[i * 3 + 1] * h, z = cell[i * 3 + 2] * d;
          if (side === 4) uv.setXY(i, clamp(p.getX(i) / w + 0.5, 0, 1), clamp(p.getY(i) / h + 0.5, 0, 1));
          else uv.setXY(i, ((side < 2 ? z : x) * 0.42 + seed * 40) / 400, ((side === 2 || side === 3 ? z : y) * 0.42 + seed * 70) / 400);
        }
        g.setAttribute('color', new T.BufferAttribute(tint, 3));
        g.computeVertexNormals();
        // Where two sides of the cube meet they share one normal, so no seam shows.
        const nor = g.attributes.normal, sum = v3(), one = v3();
        for (const list of edge.values()) {
          sum.set(0, 0, 0);
          list.forEach((i) => sum.add(one.fromBufferAttribute(nor, i)));
          sum.normalize();
          list.forEach((i) => nor.setXYZ(i, sum.x, sum.y, sum.z));
        }
        return g;
      }
      // Small rocks that drift round the big ones: three shapes, used again and again
      const bits = [1, 2, 3].map((k) => {
        const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 + (noise(x * 1.4 + k * 7, y * 1.4, z * 1.4) - 0.5) * 0.9 + (noise(x * 4 + k, y * 4, z * 4) - 0.5) * 0.22;
          p.setXYZ(i, x * r, y * r * 0.8, z * r);
        }
        g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
        g.computeVertexNormals();
        return g;
      });

      // ---------- The dressed face: stone with letters cut in and filled with gold ----------
      const blur = (src, W, H, r) => {
        const out = new Float32Array(src.length), n = r * 2 + 1;
        for (let y = 0; y < H; y++) {
          let s = 0;
          for (let x = -r; x < W; x++) {
            if (x + r < W) s += src[y * W + x + r];
            if (x - r - 1 >= 0) s -= src[y * W + x - r - 1];
            if (x >= 0) out[y * W + x] = s / n;
          }
        }
        const o2 = new Float32Array(src.length);
        for (let x = 0; x < W; x++) {
          let s = 0;
          for (let y = -r; y < H; y++) {
            if (y + r < H) s += out[(y + r) * W + x];
            if (y - r - 1 >= 0) s -= out[(y - r - 1) * W + x];
            if (y >= 0) o2[y * W + x] = s / n;
          }
        }
        return o2;
      };
      const texture = (data, W, H, srgb) => {
        const t = new T.DataTexture(data, W, H, T.RGBAFormat);
        t.flipY = false;
        t.magFilter = T.LinearFilter;
        t.minFilter = T.LinearMipmapLinearFilter;
        t.generateMipmaps = true;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (srgb) t.encoding = T.sRGBEncoding;
        t.needsUpdate = true;
        return t;
      };
      function letters(W, H, s) {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.fillStyle = '#fff';
        if (s.path) {
          const k = (Math.min(W, H) * 0.52) / 24;
          x.translate(W / 2 - 12 * k, H / 2 - 12 * k);
          x.scale(k, k);
          x.lineWidth = 2;
          x.lineJoin = x.lineCap = 'round';
          x.strokeStyle = '#fff';
          const p = new Path2D(s.path);
          s.fill ? x.fill(p) : x.stroke(p);
          return x.getImageData(0, 0, W, H).data;
        }
        const khmer = /[\u1780-\u17ff]/.test(s.text);
        const font = (n) => `${n}px ${khmer ? 'Siemreap' : '"Instrument Serif"'}, Georgia, serif`;
        const maxW = W * (s.fitW || 0.76), maxH = H * (s.fitH || 0.62), lead = s.lines ? (khmer ? 1.12 : s.lead) : khmer ? 1.5 : s.lead || 0.92;
        // The largest size at which the words fit, over as many lines as they need.
        let lines = [], n = Math.round(maxH);
        const at100 = new Map(); // each piece is measured once, at 100 px
        x.font = font(100);
        const long = (t) => ((at100.has(t) || at100.set(t, x.measureText(t).width)) && at100.get(t) * n) / 100;
        for (; n > 8; n = Math.floor(n * 0.955)) {
          lines = [];
          for (const part of s.lines || [s.text]) {
            let row = '';
            for (const word of part.split(' ')) {
              const t = row ? row + ' ' + word : word;
              if (row && long(t) > maxW) {
                lines.push(row);
                row = word;
              } else row = t;
            }
            lines.push(row);
          }
          if (lines.length * n * lead <= maxH && lines.every((l) => long(l) <= maxW) && (!s.max || n <= s.max * (W / s.w))) break;
        }
        x.font = font(n);
        x.textBaseline = 'alphabetic';
        x.textAlign = s.left ? 'left' : 'center';
        const m = x.measureText(khmer ? 'ក' : '0'), cap = m.actualBoundingBoxAscent;
        const top = H * (s.at || 0.47) - ((lines.length - 1) * n * lead) / 2 + cap / 2;
        lines.forEach((l, i) => x.fillText(l, s.left ? W * 0.12 : W / 2, top + i * n * lead));
        return x.getImageData(0, 0, W, H).data;
      }
      async function dress(w, h, s, seed) {
        const q = Math.min(2.2, (TILE - 2) / Math.max(w, h)), W = Math.round(w * q), H = Math.round(h * q);
        await breathe();
        const px = letters(W, H, { ...s, w }), mask = new Float32Array(W * H);
        // The canvas counts rows from the top, a texture from the bottom.
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mask[(H - 1 - y) * W + x] = px[(y * W + x) * 4 + 3] / 255;
        await breathe();
        const near = blur(mask, W, H, Math.max(1, Math.round(q * 0.7)));
        await breathe();
        let wide = blur(mask, W, H, Math.round(q * 1.8));
        await breathe();
        wide = blur(wide, W, H, Math.round(q * 1.8));
        await breathe();
        const high = new Float32Array(W * H), col = new Uint8Array(W * H * 4), nor = new Uint8Array(W * H * 4), rgh = new Uint8Array(W * H * 4);
        const ox = Math.floor(seed * 97) % (TILE - W), oy = Math.floor(seed * 53) % (TILE - H);
        const lit = new Uint8Array(W * H * 4);
        for (let y = 0; y < H; y++) {
          if (y % 24 === 23) await breathe();
          for (let x = 0; x < W; x++) {
            const i = y * W + x, t = (y + oy) * TILE + x + ox, g = mask[i], e = 4 * i;
            high[i] = tile.high[t] * (1 - g) * 0.8 - (near[i] * 1.5 + wide[i] * 4) * q;
            const lip = 1 - clamp((wide[i] - 0.1) * 1.5, 0, 0.42) * (1 - g); // the stone darkens at the cut
            const v = tile.tone[t] * lip * 255;
            col[e] = col[e + 1] = col[e + 2] = v;
            lit[e] = lit[e + 1] = lit[e + 2] = g * 255;
            lit[e + 3] = 255;
            col[e + 3] = 255;
            rgh[e + 1] = 240 * (1 - g) + 92 * g; // roughness
            rgh[e + 2] = 190 * g; // metal
            rgh[e + 3] = 255;
          }
        }
        for (let y = 0; y < H; y++) {
          if (y % 24 === 23) await breathe();
          for (let x = 0; x < W; x++) {
            const i = y * W + x, e = 4 * i;
            const dx = high[y * W + Math.min(W - 1, x + 1)] - high[y * W + Math.max(0, x - 1)], dy = high[Math.min(H - 1, y + 1) * W + x] - high[Math.max(0, y - 1) * W + x];
            const n = 1 / Math.hypot(dx * 0.5, dy * 0.5, 1);
            nor[e] = (-dx * 0.5 * n * 0.5 + 0.5) * 255;
            nor[e + 1] = (-dy * 0.5 * n * 0.5 + 0.5) * 255;
            nor[e + 2] = (n * 0.5 + 0.5) * 255;
            nor[e + 3] = 255;
          }
        }
        // emissiveMap: only the letters shine
        const maps = { map: texture(col, W, H, true), normalMap: texture(nor, W, H), roughnessMap: texture(rgh, W, H), emissiveMap: texture(lit, W, H) };
        for (const k in maps) {
          await breathe();
          renderer.initTexture(maps[k]); // to the graphics card, one at a time
        }
        return maps;
      }
      const drop = (maps) => maps && Object.values(maps).forEach((t) => t.dispose());
      function wear(st, maps) {
        const first = !st.maps;
        drop(st.maps);
        st.maps = maps;
        Object.assign(st.face, maps, { metalnessMap: maps.roughnessMap });
        if (first) st.face.needsUpdate = true;
      }

      // Rough stone for the sides and the foot
      const rough = new T.MeshStandardMaterial({ roughness: 0.96, vertexColors: true });
      // The letters' gold: one colour in the shader, so light / dark never cuts them again.
      const gold = { value: new T.Color() };
      const gild = (sh) => {
        sh.uniforms.uGold = gold;
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uGold;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, uGold, texture2D(emissiveMap, vUv).r);');
      };
      {
        const n = TILE, col = new Uint8Array(n * n * 4), nor = new Uint8Array(n * n * 4), h = tile.high;
        for (let y = 0; y < n; y++) {
          if (y % 24 === 23) await breathe();
          for (let x = 0; x < n; x++) {
            const i = y * n + x, e = i * 4;
            const dx = (h[y * n + Math.min(n - 1, x + 1)] - h[y * n + Math.max(0, x - 1)]) * 0.9, dy = (h[Math.min(n - 1, y + 1) * n + x] - h[Math.max(0, y - 1) * n + x]) * 0.9, k = 0.5 / Math.hypot(dx, dy, 1);
            col[e] = col[e + 1] = col[e + 2] = tile.tone[i] * 255;
            nor.set([(0.5 - dx * k) * 255, (0.5 - dy * k) * 255, (0.5 + k) * 255, 255], e);
            col[e + 3] = 255;
          }
        }
        rough.map = texture(col, n, n, true);
        rough.normalMap = texture(nor, n, n);
        for (const t of [rough.map, rough.normalMap]) t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
      }
      const stones = o.items.map((s, i) => {
        const face = new T.MeshStandardMaterial({ roughness: 1, metalness: 1, vertexColors: true, emissive: hex('#f2a540'), emissiveIntensity: 0 });
        face.onBeforeCompile = gild;
        const g = new T.Group(), turn = new T.Group();
        g.add(turn);
        scene.add(g);
        return { s, i, face, g, turn, seed: 3.7 + i * 5.3 + (o.seed || 0), key: '', a: s.angle || 0, y: 0, come: reduce ? 1 : 0, meshes: [] };
      });

      async function build(st) {
        const r = st.s.slot.getBoundingClientRect();
        if (!r.width) return;
        const size = st.s.size(r.width, r.height), text = st.s.words();
        const k = [size.w, size.h, text.text || text.path].join();
        if (st.key === k) return;
        const run = cutting, maps = await dress(size.w, size.h, text, st.seed);
        if (run !== cutting || dead) return drop(maps);
        const shape = !st.key.startsWith([size.w, size.h].join() + ',');
        st.key = k;
        st.size = size;
        if (shape) {
          st.meshes.forEach((m) => (m.geometry.dispose(), st.turn.remove(m)));
          st.meshes = [];
          const put = (geo, mats, y) => {
            const m = new T.Mesh(geo, mats);
            m.position.y = y;
            m.castShadow = m.receiveShadow = true;
            st.turn.add(m);
            st.meshes.push(m);
          };
          const { w, h, d } = size;
          put(rock(w, h, d, st.seed), [rough, rough, rough, rough, st.face, rough], 0);
          st.bits?.forEach((b) => st.g.remove(b.m));
          st.bits = []; // they pass below the letters and above the words under the rock
          for (let n = 0; n < (st.s.bits ?? 6); n++) {
            const q = (m) => hash(Math.round(st.seed * 10), n, m), m = new T.Mesh(bits[n % 3], rough), k = w * (0.018 + q(1) * q(1) * 0.05);
            m.scale.set(k, k * (0.7 + q(2) * 0.5), k);
            m.receiveShadow = true;
            st.g.add(m);
            st.bits.push({ m, a: q(3) * 6.28, r: w * (0.52 + q(4) * 0.12), y: (-0.22 - q(5) * 0.13) * h, v: 0.1 + q(6) * 0.12, s: q(7) * 6 });
          }
          st.rings?.forEach((l) => (l.geometry.dispose(), st.g.remove(l)));
          st.rings = [];
          if (st.s.ring) {
            // Threads of light round the stones of "Now", like the rings in the opening
            for (let n = 0; n < 6; n++) {
              const pts = [], R = w * ((narrow() ? 0.57 : 0.66) + n * 0.012);
              for (let q = 0; q <= 220; q++) {
                const a = (q / 220) * Math.PI * 2, wob = (noise(Math.cos(a) * 1.6 + n * 9, Math.sin(a) * 1.6, n) - 0.5) * w * 0.07;
                pts.push(v3(Math.cos(a) * (R + wob), wob * 0.8, Math.sin(a) * (R + wob)));
              }
              const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), n < 2 ? ringMat : ringSoft);
              l.position.y = -h * 0.12;
              l.rotation.set(0.32, 0, st.i % 2 ? -0.2 : 0.24);
              st.g.add(l);
              st.rings.push(l);
            }
          }
        }
        if (st.next !== st.maps) drop(st.next);
        st.next = null;
        // New words: the rock turns round once and comes back with them.
        if (!shape && !reduce && seen && st.come > 0) {
          st.next = maps;
          st.spin = 0;
        } else wear(st, maps);
      }

      function theme() {
        const night = root.dataset.theme === 'dark';
        const stone = hex(night ? '#75706a' : '#b9ad98');
        rough.color.copy(stone);
        // Gold leaf at night, darker bronze by day, so the letters always stand out.
        gold.value.copy(hex(night ? '#ffcd78' : '#965c18')).multiply(stone);
        stones.forEach((s) => s.face.color.copy(stone).multiplyScalar(1));
        key.color.copy(hex(night ? '#ffeedb' : '#fff6e8'));
        key.intensity = night ? 1.35 : 2.1;
        lamp.color.copy(hex(night ? '#ffc480' : '#fff0d6'));
        lamp.userData.k = night ? 1.1 : 0.4;
        sky.color.copy(hex(night ? '#6a5c4a' : '#fff8ec'));
        sky.groundColor.copy(hex(night ? '#120d08' : '#b59f7c'));
        sky.intensity = night ? 0.3 : 0.5;
        stones.forEach((s) => ((s.face.envMapIntensity = night ? 0.5 : 0.42), (s.glow = night ? (s.s.ring ? 0.8 : 0.5) : 0)));
        rough.envMapIntensity = night ? 0.5 : 0.42;
        ringMat.color.copy(hex(night ? '#ffe2a8' : '#8a5a1c'));
        ringSoft.color.copy(hex(night ? '#f2a840' : '#a9782f'));
        ringMat.opacity = night ? 0.95 : 0.85;
        ringSoft.opacity = night ? 0.4 : 0.45;
        for (const m of [ringMat, ringSoft]) {
          m.blending = night ? T.AdditiveBlending : T.NormalBlending;
        }
        renderer.toneMappingExposure = night ? 1 : 1.05;
      }

      // ---------- Place, light, draw ----------
      let W = 0, H = 0, ready = false, dirty = false, seen = false, raf = 0, last = 0, time = 0, mx = 0, my = 0, tx = 0.32, ty = 0.2, dead = false;
      function area() {
        const b = o.box.getBoundingClientRect(), rs = o.items.map((s) => s.slot.getBoundingClientRect());
        const pad = o.pad ?? 70;
        const l = Math.max(-b.left, Math.min(...rs.map((r) => r.left)) - pad - b.left), t = Math.min(...rs.map((r) => r.top)) - pad - b.top;
        const w = Math.min(root.clientWidth - b.left, Math.max(...rs.map((r) => r.right)) + pad - b.left) - l, h = Math.max(...rs.map((r) => r.bottom)) + pad - b.top - t;
        return [l, t, w, h].map(Math.round);
      }
      let cutting = 0;
      async function lay() {
        const [l, t, w, h] = area();
        if (w < 10 || h < 10) return;
        canvas.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px`;
        if (w !== W || h !== H) {
          W = w;
          H = h;
          // A tall column of stones on a phone is seen from further off, so each one faces the reader.
          D = H > W * 1.1 ? 5200 : 1500;
          camera.position.z = D;
          camera.near = D - 1200;
          camera.far = D + 1600;
          camera.fov = (2 * Math.atan(H / 2 / D) * 180) / Math.PI;
          camera.aspect = W / H;
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))));
          renderer.setSize(W, H, false);
          key.position.set(-W * 0.3 - 260, H * 0.5 + 420, 760);
          Object.assign(key.shadow.camera, { left: -W / 2 - 80, right: W / 2 + 80, top: H / 2 + 80, bottom: -H / 2 - 80, near: 100, far: 2600 });
          key.shadow.camera.updateProjectionMatrix();
        }
        // One stone at a time, so the page stays quick while they are made.
        const run = ++cutting;
        for (const st of stones) {
          await build(st);
          await breathe();
          if (run !== cutting || dead) return;
        }
        if (!canvas.classList.contains('on')) {
          // Let the graphics card prepare in the background before the first picture.
          renderer.compile(scene, camera);
          await rest(300);
          if (run !== cutting || dead) return;
          ready = true;
          // One stone more in each picture, while the canvas is still hidden.
          for (const st of stones) st.g.visible = false;
          renderer.render(scene, camera);
          await rest();
          canvas.classList.add('on');
        }
        wake();
        draw(0);
      }
      function draw(dt) {
        if (dead || !W || !ready) return;
        const cr = canvas.getBoundingClientRect(), f = reduce ? 1 : 1 - Math.exp(-dt * 4);
        if (!reduce) time += dt;
        mx += (tx - mx) * f;
        my += (ty - my) * f;
        lamp.position.set((mx - 0.5) * W, (0.5 - my) * H, 210);
        lamp.intensity = lamp.userData.k;
        for (const st of stones) {
          if (!st.size) continue;
          const r = st.s.slot.getBoundingClientRect();
          const x = r.left + r.width / 2 - cr.left - W / 2, y = H / 2 - (r.top + r.height / 2 - cr.top);
          if (st.go && st.come < 1) st.come = Math.min(1, st.come + dt / 1.5);
          const e = 1 - Math.pow(1 - st.come, 4);
          // It drifts in from the side, turning, and then floats in its place.
          st.g.position.set(x + (1 - e) * 150, y + (st.s.lift || 0) + (1 - e) * 60 + Math.sin(time * 0.62 + st.i * 1.9) * (st.s.float ?? 5), 0);
          const see = clamp(((mx - 0.5) * W - x) / 700, -0.4, 0.4);
          if (st.next) {
            st.spin = Math.min(1, st.spin + dt / 1.1);
            if (st.spin >= 0.5 && st.maps !== st.next) wear(st, st.next); // while its back is to the reader
            if (st.spin === 1) st.next = null;
          }
          const spin = st.next ? smooth(0, 1, st.spin) * Math.PI * 2 : 0;
          st.turn.rotation.set(0.04 + Math.sin(time * 0.41 + st.i) * 0.045, spin + st.a + see * 0.45 - (1 - e) * 2.6 + Math.sin(time * 0.5 + st.i * 2) * 0.12, st.s.roll || 0);
          st.g.visible = st.come > 0;
          st.face.emissiveIntensity = st.glow * e;
          st.rings?.forEach((l, n) => (l.rotation.y = time * (0.22 + n * 0.015)));
          st.bits?.forEach((b) => {
            const q = b.a + time * b.v;
            b.m.position.set(Math.cos(q) * b.r, b.y + Math.sin(q) * b.r * -0.16, Math.sin(q) * b.r);
            b.m.rotation.set(time * 0.3 + b.s, time * 0.2 + b.s, b.s);
          });
        }
        renderer.render(scene, camera);
      }
      function tick(t) {
        raf = 0;
        if (!seen || dead) return;
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
        last = t;
        if (!window.nvStill) draw(dt);
        raf = requestAnimationFrame(tick);
      }
      const wake = () => {
        if (!raf && seen && !dead && !reduce) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      };
      const again = () => {
        if (dirty) return;
        dirty = true;
        requestAnimationFrame(() => {
          dirty = false;
          o.refresh?.();
          lay();
        });
      };
      new IntersectionObserver(([e]) => ((seen = e.isIntersecting), wake())).observe(canvas);
      const come = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        come.unobserve(e.target);
        const st = stones.find((q) => q.s.slot === e.target);
        if (st) setTimeout(() => (st.go = true), (st.i % 3) * 130);
      }), { threshold: 0.35 });
      const watch = () => stones.forEach((s) => s.come < 1 && come.observe(s.s.slot));
      watch();
      const ro = new ResizeObserver(again);
      ro.observe(o.box);
      new MutationObserver((ms) => {
        theme();
        // Khmer letters need the Khmer font, fetched only when first asked for.
        if (ms.some((m) => m.attributeName === 'lang'))
          (root.lang === 'km' ? document.fonts.load('80px Siemreap', 'បច្ចុប្បន្ន') : Promise.resolve()).then(again, again);
        if (reduce) draw(0);
      }).observe(root, { attributeFilter: ['lang', 'data-theme'] });
      if (fine && !reduce)
        o.box.addEventListener('pointermove', (e) => {
          const r = canvas.getBoundingClientRect();
          tx = (e.clientX - r.left) / r.width;
          ty = (e.clientY - r.top) / r.height;
        });
      canvas.addEventListener('webglcontextlost', () => giveUp());
      theme();
      lay();
      return {
        again, watch,
        stop() {
          dead = true;
          ro.disconnect();
          canvas.remove();
          renderer.dispose();
        },
      };
    };
  };

  // ---------- The three places ----------
  const about = document.querySelector('.about'), studies = document.querySelector('.studies'), links = document.getElementById('links');
  const slotIn = (li) => {
    const s = document.createElement('span');
    s.className = 'slot';
    s.setAttribute('aria-hidden', 'true');
    li.prepend(s);
    return s;
  };
  const say = (el) => el.textContent.trim().replace(/\s+/g, ' ');
  const places = [];

  // Experience and studies: the year on an asteroid, the newest the largest
  const lists = [document.querySelector('.roles'), document.querySelector('.stairs')];
  const uprights = lists.flatMap((ul, u) =>
    [...ul.children].map((li, i) => {
      const yr = li.querySelector('.yr, .year');
      return {
        slot: slotIn(li),
        ring: li.classList.contains('now'),
        angle: [[0.2, -0.16], [0.16, -0.12, -0.22]][u][i] || 0,
        roll: [[-0.06, 0.08], [0.05, -0.07, 0.09]][u][i] || 0,
        size: (w, h) => {
          const n = Math.min(w * (narrow() ? 0.88 : 0.94), h * 0.8, 204) * (1 - i * 0.09);
          return { w: Math.round(n), h: Math.round(n * [0.94, 0.86, 0.98][(i + u) % 3]), d: Math.round(n * 0.86) };
        },
        words: () => {
          return { text: say(yr), fitW: 0.62, fitH: 0.44, at: 0.5 };
        },
      };
    }),
  );
  about.classList.add('has-stones');
  lists.forEach((l) => l.classList.add('stones'));
  places.push({ box: about, items: uprights, seed: 1 });

  // Research: the topic on a long asteroid, what was done under it
  const wide = [...studies.children].map((li, i) => {
    li.classList.remove('rv');
    return {
      slot: slotIn(li),
      angle: [0.14, -0.04, -0.16][i % 3],
      roll: [0.05, -0.05, 0.04][i % 3],
      bits: 8,
      size: (w, h) => ({ w: Math.round(Math.min(w * 0.9, 330)), h: Math.round((h - 22) * [1, 0.92, 0.97][i % 3]), d: Math.round(h * 0.82) }),
      words: () => ({ text: say(li.querySelector('h3')), fitW: 0.66, fitH: 0.5, at: 0.5, lead: 1, max: 36 }),
    };
  });
  studies.classList.add('wide-stones');
  places.push({ box: studies, items: wide, seed: 40 });

  // Contact: a small stone in each card. js/main.js writes the links again when
  // the language changes, so the slots are made again too.
  const MARK = {
    mail: { text: '@', fitH: 0.6, fitW: 0.62, at: 0.46 },
    't.me': { path: 'M21.5 3.2 2.6 10.6c-.8.3-.8 1.4 0 1.7l4.6 1.5 1.8 5.5c.2.7 1.1.9 1.6.3l2.6-2.6 4.6 3.4c.6.4 1.4.1 1.6-.6L22.9 4.3c.2-.8-.6-1.4-1.4-1.1zM8.6 13.3l9.6-6.4-7.6 7.7-.5 3z', fill: true },
    github: { path: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16' },
  };
  const cards = [];
  const cardSlots = () => {
    [...links.children].forEach((li, i) => {
      const slot = li.querySelector('.slot') || slotIn(li);
      const v = li.querySelector('.v');
      if (!v.querySelector('wbr')) v.innerHTML = v.innerHTML.replace('/', '/<wbr>'); // a long address may break after its /
      const href = li.querySelector('a').href;
      li.classList.add('l-' + (href.startsWith('mailto') ? 'mail' : 'web'));
      const mark = MARK[Object.keys(MARK).find((k) => href.includes(k))] || MARK.github;
      cards[i] ||= {
        angle: [-0.24, 0.22, -0.2][i % 3], bits: 3, float: 3,
        size: (w, h) => {
          const n = Math.round(Math.min(h * 0.8, w * 0.62));
          return { w: Math.round(n * 1.14), h: n, d: n };
        },
      };
      cards[i].slot = slot;
      cards[i].words = () => mark;
    });
    return cards;
  };
  const post = document.getElementById('post');
  post.classList.add('orrery-end');
  if (fine && !reduce)
    post.addEventListener('pointermove', (e) => {
      const b = post.getBoundingClientRect();
      post.style.setProperty('--mx', (0.5 - (e.clientX - b.left) / b.width).toFixed(3));
      post.style.setProperty('--my', (0.5 - (e.clientY - b.top) / b.height).toFixed(3));
    });
  places.push({ box: post, items: cardSlots(), seed: 80, pad: 10, refresh: cardSlots });

  // ---------- Start each place when it comes near ----------
  const live = [];
  let off = false, make = null, cutting = null, queue = Promise.resolve();
  function giveUp() {
    if (off) return;
    off = true;
    live.forEach((f) => f.stop());
    document.querySelectorAll('.slot').forEach((s) => s.remove());
    about.classList.remove('has-stones');
    lists.forEach((l) => l.classList.remove('stones'));
    studies.classList.remove('wide-stones');
    post.classList.remove('orrery-end');
  }
  new MutationObserver(() => root.classList.contains('has-scene') || giveUp()).observe(root, { attributeFilter: ['class'] });
  const settled = new Promise((ok) => {
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(() => ok(), { timeout: 600 }) : setTimeout(ok, 0));
    if (document.readyState === 'complete') idle();
    else addEventListener('load', idle, { once: true });
  });
  const near = new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      near.unobserve(e.target);
      const p = places.find((q) => q.box === e.target);
      let tries = 0;
      (async function go() {
        if (off) return;
        if (!window.THREE) return ++tries > 100 ? giveUp() : setTimeout(go, 120);
        // Carving is heavy: wait until the page has finished loading and the
        // browser is idle, so the text and buttons are ready first.
        await settled;
        // The letters are cut in the page's own fonts, so wait for them
        // (the Khmer one only when the page is in Khmer).
        const text = p.items.map((s) => s.words().text || '').join('');
        try {
          await Promise.race([
            Promise.all([
              document.fonts.load('80px "Instrument Serif"', text),
              root.lang === 'km' ? document.fonts.load('80px Siemreap', 'បច្ចុប្បន្ន') : null,
            ]),
            new Promise((r) => setTimeout(r, 2500)),
          ]);
        } catch (e) {}
        try {
          tile = await (cutting ||= makeTile());
          await new Promise((r) => setTimeout(r, 0));
          if (off) return;
          make ||= three(THREE);
          // One place at a time
          await (queue = queue.then(async () => off || live.push(await make(p))));
        } catch (e) {
          giveUp();
        }
      })();
    }),
    { rootMargin: '700px 0px' },
  );
  places.forEach((p) => near.observe(p.box));
})();
