// Research as a field of small lights that gathers into a scene for each study:
// graduates and employers with a survey, lecturers round a table, and a training
// session. The idea comes from "Structure Flow" and "3D Paper" on ThreeUI
// (https://threeui.com); the code and the scenes are our own.
//
// The lights are decoration. The three studies are normal text in index.html and
// work without this file. The people are made up and stand for no numbers.
// Everything is drawn on a 2D canvas, so it needs no WebGL.

{
  const root = document.documentElement;
  const stage = document.getElementById('lights');
  const cards = [...document.querySelectorAll('.studies > li')];
  const canvas = document.createElement('canvas');
  const x = canvas.getContext('2d');

  if (x && window.ResizeObserver && window.IntersectionObserver) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TURN = Math.PI * 2;
    const { sin, cos, sqrt, abs, min, max } = Math;
    // 0 = people and paper, 1 = gold, 2 and 3 = clothes, 4 = hair.
    const INK = {
      dark: ['255,240,214', '247,181,69', '118,162,248', '248,122,84', '122,96,92'],
      light: ['74,52,48', '181,64,15', '38,78,150', '24,96,70', '38,26,28'],
    };
    const HOLD = 7; // seconds on each study while it plays by itself

    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const mix = (a, b, t) => a + (b - a) * t;

    // ---------- Shapes: each gives points on its surface, with the direction they face ----------
    function kit() {
      const parts = [];
      const add = (area, ink, at) => parts.push({ area, ink, at });
      const k = {
        parts,
        ball(cx, cy, cz, r, ink, from = -1) {
          add(TURN * r * r * (1 - from), ink, () => {
            const v = mix(from, 1, rnd()),
              a = rnd() * TURN,
              q = sqrt(1 - v * v);
            return [cx + r * q * cos(a), cy + r * v, cz + r * q * sin(a), q * cos(a), v, q * sin(a)];
          });
        },
        // A flat sheet: centre, half width, half height, turned about y (ry) and tipped back (rx).
        sheet(c, w, h, ry, rx, ink, dense = 1) {
          add(w * h * 4 * dense, ink, () => {
            const u = (rnd() * 2 - 1) * w,
              v = (rnd() * 2 - 1) * h;
            return k.place(c, u, v, ry, rx);
          });
        },
        place(c, u, v, ry, rx) {
          const y = v * cos(rx),
            d = -v * sin(rx),
            ny = sin(rx),
            nd = cos(rx);
          return [c[0] + u * cos(ry) + d * sin(ry), c[1] + y, c[2] - u * sin(ry) + d * cos(ry), nd * sin(ry), ny, nd * cos(ry)];
        },
        // A line with some thickness; it always faces the visitor.
        line(pts, r, ink, dense = 3) {
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1],
              b = pts[i];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            add(len * r * 4 * dense, ink, () => {
              const t = rnd();
              return [0, 1, 2].map((n) => mix(a[n], b[n], t) + (rnd() - 0.5) * 2 * r).concat(0, 0, 0);
            });
          }
        },
        // A line drawn on a sheet, from its own coordinates.
        mark(c, ry, rx, uv, r, ink, dense) {
          k.line(uv.map(([u, v]) => k.place([c[0] + sin(ry) * 0.03, c[1], c[2] + cos(ry) * 0.03], u, v, ry, rx).slice(0, 3)), r, ink, dense);
        },
        disk(y, r0, r1, ink, dense = 1) {
          add(Math.PI * (r1 * r1 - r0 * r0) * dense, ink, () => {
            const r = sqrt(mix(r0 * r0, r1 * r1, rnd())),
              a = rnd() * TURN;
            return [r * cos(a), y, r * sin(a), 0, 1, 0];
          });
        },
        drum(y0, y1, r, ink) {
          add(TURN * r * (y1 - y0), ink, () => {
            const a = rnd() * TURN;
            return [r * cos(a), mix(y0, y1, rnd()), r * sin(a), cos(a), 0, sin(a)];
          });
        },
        // An arm or a pointer: a round bar between two points.
        bar(a, b, r, ink, dense = 1) {
          const d = [0, 1, 2].map((n) => b[n] - a[n]),
            len = Math.hypot(...d) || 1;
          const w = d.map((v) => v / len);
          const s = abs(w[1]) < 0.9 ? [w[2], 0, -w[0]] : [1, 0, 0];
          const sl = Math.hypot(...s);
          const u = s.map((v) => v / sl);
          const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
          add(TURN * r * len * dense, ink, () => {
            const t = rnd(),
              q = rnd() * TURN;
            const n = [0, 1, 2].map((i) => u[i] * cos(q) + v[i] * sin(q));
            return [0, 1, 2].map((i) => a[i] + d[i] * t + n[i] * r).concat(n);
          });
        },
        // Someone standing (or sitting, with a smaller y) and looking along "face".
        person(px, py, pz, face, s, cloth, o = {}) {
          const f = [sin(face), cos(face)];
          // Body: a turned shape, flatter from front to back.
          add(2.6 * s * s, cloth, () => {
            const t = rnd(),
              a = rnd() * TURN;
            const r = (t < 0.72 ? mix(0.27, 0.31, t / 0.72) : 0.27 * sqrt(max(0, 1 - ((t - 0.72) / 0.28) ** 2)) + 0.05) * s;
            const u = cos(a) * r,
              d = sin(a) * r * 0.62,
              up = t < 0.72 ? 0 : (t - 0.72) / 0.28;
            const n = sqrt(1 - up * up * 0.8);
            return [px + u * f[1] + d * f[0], py + t * 0.8 * s, pz - u * f[0] + d * f[1], (cos(a) * f[1] + sin(a) * f[0]) * n, up * 0.9, (-cos(a) * f[0] + sin(a) * f[1]) * n];
          });
          const hy = py + 1.02 * s;
          const from = (out, y, on) => [px + f[1] * out * s + f[0] * on * s, py + y * s, pz - f[0] * out * s + f[1] * on * s];
          for (const e of [-1, 1]) {
            const up = o.point && e === o.point.side;
            const hand = up ? o.point.at : from(e * 0.24, 0.42, 0.34);
            const elbow = up ? from(e * 0.42, 0.6, 0.16) : from(e * 0.4, 0.4, 0.04);
            k.bar(from(e * 0.31, 0.68, 0), elbow, 0.075 * s, cloth, 1.5);
            k.bar(elbow, hand, 0.062 * s, cloth, 1.5);
            k.ball(...hand, 0.075 * s, 0);
          }
          k.ball(px, hy, pz, 0.21 * s, 0, -0.8);
          k.ball(px, hy, pz, 0.21 * s, 0, 0.1);
          k.ball(px - f[0] * 0.02 * s, hy + 0.03 * s, pz - f[1] * 0.02 * s, 0.23 * s, 4, 0.3);
          if (o.cap) {
            const c = [px, hy + 0.23 * s, pz];
            const h = 0.3 * s;
            add(h * h * 16, 1, () => {
              const u = (rnd() * 2 - 1) * h,
                v = (rnd() * 2 - 1) * h;
              // Tipped towards the visitor, so that the top can be seen.
              return [c[0] + (u + v) * 0.72, c[1] - (u - v) * 0.3, c[2] + (u - v) * 0.66, 0, 0.8, 0.6];
            });
            k.line([[c[0] + 0.4 * s, c[1], c[2] + 0.04], [c[0] + 0.42 * s, c[1] - 0.3 * s, c[2] + 0.04]], 0.016, 1, 9);
          }
          if (o.tie) {
            const at = (y, d) => [px + f[0] * d * s, py + y * s, pz + f[1] * d * s];
            k.line([at(0.72, 0.2), at(0.34, 0.24)], 0.032 * s, 1, 9);
          }
        },
        // A speech bubble facing the visitor, with lines of "text".
        bubble(bx, by, bz, w, h, tail, ink, rows) {
          const e = 0.09,
            p = [];
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * TURN + Math.PI / 4;
            const q = [Math.sign(cos(a)) * min(1, abs(cos(a)) * 1.42), Math.sign(sin(a)) * min(1, abs(sin(a)) * 1.42)];
            p.push([bx + q[0] * w - Math.sign(q[0]) * (abs(q[1]) > 0.98 && abs(q[0]) > 0.98 ? e : 0), by + q[1] * h, bz]);
          }
          k.line(p, 0.014, ink, 6);
          k.line([[bx + tail * w * 0.3, by - h, bz], [bx + tail * w * 0.75, by - h - 0.2, bz], [bx + tail * w * 0.62, by - h, bz]], 0.014, ink, 6);
          rows.forEach((r, i) => {
            const y = by + h * (rows.length > 1 ? 0.42 - (i * 0.84) / (rows.length - 1) : 0);
            k.line([[bx - w * 0.72, y, bz], [bx - w * 0.72 + w * 1.44 * r, y, bz]], 0.022, 0, 4);
          });
        },
      };
      return k;
    }

    // The floor is the same in every scene: rings with a row of petals.
    function floor(k) {
      const ring = (r, wave) => {
        const p = [];
        for (let i = 0; i <= 192; i++) {
          const a = (i / 192) * TURN,
            q = r + wave * abs(sin(a * 16));
          p.push([q * cos(a), 0, q * sin(a)]);
        }
        k.line(p, 0.008, 1, 7);
      };
      ring(2.5, 0);
      ring(2.56, 0.15);
      ring(2.78, 0);
    }

    const SCENES = [
      // 1. Graduates and employers, with a survey between them.
      (k) => {
        k.person(-2.02, 0, 0.35, 0.75, 1, 2, { cap: true });
        k.person(-1.32, 0, -0.55, 0.55, 1, 3, { cap: true });
        k.person(2.02, 0, 0.35, -0.75, 1, 3, { tie: true });
        k.person(1.32, 0, -0.55, -0.55, 1, 2, { tie: true });
        const c = [0, 0.78, 0.35];
        k.sheet(c, 0.46, 0.62, 0, 0.16, 0, 0.9);
        k.mark(c, 0, 0.16, [[-0.46, -0.62], [-0.46, 0.62], [0.46, 0.62], [0.46, -0.62], [-0.46, -0.62]], 0.018, 1, 5);
        k.mark(c, 0, 0.16, [[-0.14, 0.66], [0.14, 0.66]], 0.05, 1, 4);
        [0.34, 0.02, -0.3].forEach((v, i) => {
          k.mark(c, 0, 0.16, [[-0.33, v], [-0.26, v - 0.08], [-0.12, v + 0.1]], 0.02, i === 2 ? 1 : 3, 9);
          k.mark(c, 0, 0.16, [[0.02, v], [i === 1 ? 0.24 : 0.34, v]], 0.022, 2, 9);
        });
        k.bubble(-1.06, 1.72, 0, 0.44, 0.24, -1, 1, [1, 0.6]);
        k.bubble(1.06, 1.72, 0, 0.44, 0.24, 1, 1, [0.7, 1]);
      },
      // 2. A focus group: lecturers round a table.
      (k) => {
        for (let i = 0; i < 6; i++) {
          const a = ((i + 0.5) / 6) * TURN;
          k.person(1.72 * sin(a), 0, 1.72 * cos(a), a + Math.PI, 0.94, i % 2 ? 2 : 3);
          const c = [0.72 * sin(a), 0.6, 0.72 * cos(a)];
          k.sheet(c, 0.13, 0.17, a, Math.PI / 2, 0, 3);
        }
        k.disk(0.58, 0, 1.06, 1, 0.5);
        k.drum(0.5, 0.58, 1.06, 1);
        k.drum(0, 0.5, 0.16, 1);
        k.bubble(0, 1.62, 0, 0.56, 0.27, 0.6, 1, [1, 0.8, 0.5]);
      },
      // 3. A training session on quality: a board with a tick, a speaker, a class.
      (k) => {
        const c = [0.42, 1.22, -1.15];
        k.sheet(c, 1.3, 0.78, 0, 0, 2, 0.34);
        k.mark(c, 0, 0, [[-1.3, -0.78], [-1.3, 0.78], [1.3, 0.78], [1.3, -0.78], [-1.3, -0.78]], 0.022, 1, 6);
        k.line([[-0.4, 0.44, -1.15], [-0.6, 0, -1]], 0.02, 1, 5);
        k.line([[1.24, 0.44, -1.15], [1.44, 0, -1]], 0.02, 1, 5);
        const s = [];
        for (let i = 0; i <= 20; i++) {
          const t = i / 10 - 1; // a shield, from one top corner round to the other
          s.push([-0.56 + 0.42 * Math.sign(t) * (1 - (1 - abs(t)) ** 2.4), 0.5 - 1.02 * (1 - abs(t) ** 1.7)]);
        }
        k.mark(c, 0, 0, [...s, [-0.56, 0.6], s[0]], 0.026, 1, 7);
        k.mark(c, 0, 0, [[-0.76, 0.1], [-0.61, -0.09], [-0.34, 0.29]], 0.048, 3, 9);
        [0.42, 0.12, -0.18, -0.46].forEach((v, i) => k.mark(c, 0, 0, [[0.16, v], [[1.05, 0.8, 0.98, 0.62][i], v]], 0.026, 0, 7));
        k.person(-1.72, 0, -0.55, 0.45, 1.12, 3, { tie: true, point: { side: 1, at: [-1.12, 1, -0.5] } });
        k.bar([-1.12, 1, -0.5], [-0.56, 1.36, -1.02], 0.022, 1, 3);
        for (const [z, n] of [[0.55, 4], [1.45, 3]])
          for (let i = 0; i < n; i++) k.person((i - (n - 1) / 2) * 0.86 + 0.3, -0.12, z, Math.PI, 0.74, (i + n) % 2 ? 2 : 3);
      },
    ];
    // How each scene is looked at: tip of the camera, and whether it goes all the way round.
    const VIEW = [
      { pitch: 0.17, zoom: 1, spin: 0 },
      { pitch: 0.28, zoom: 0.86, spin: 1 },
      { pitch: 0.2, zoom: 0.96, spin: 0 },
    ];

    // ---------- The lights ----------
    const small = innerWidth < 700;
    const BASE = small ? 800 : 1300; // lights that stay in the floor
    const N = BASE + (small ? 6400 : 13000);
    function sample(build, n, out, from) {
      const k = kit();
      build(k);
      const all = k.parts.reduce((s, p) => s + p.area, 0);
      let sum = 0,
        done = 0;
      const pts = [];
      k.parts.forEach((p) => {
        sum += p.area;
        const till = Math.round((sum / all) * n);
        for (; done < till; done++) pts.push([...p.at(), p.ink]);
      });
      // Mixed up, so that the lights cross over when the scene changes.
      for (let i = pts.length - 1; i > 0; i--) {
        const j = (rnd() * (i + 1)) | 0;
        [pts[i], pts[j]] = [pts[j], pts[i]];
      }
      pts.forEach((p, i) => out.set(p, (from + i) * 7));
    }
    const ground = new Float32Array(BASE * 7);
    sample(floor, BASE, ground, 0);
    const shapes = SCENES.map((build) => {
      const a = new Float32Array(N * 7);
      a.set(ground);
      sample(build, N - BASE, a, BASE);
      return a;
    });
    const lag = Float32Array.from({ length: N }, rnd);
    const bend = Float32Array.from({ length: N }, () => rnd() * TURN);
    const flies = Array.from({ length: small ? 24 : 46 }, () => [rnd() * 6.4 - 3.2, rnd() * 2.6, rnd() * 4 - 2, rnd() * TURN]);

    stage.append(canvas);
    stage.hidden = false;
    const box = stage.parentElement;
    box.classList.add('has-lights');

    let W = 0,
      H = 0,
      dpr = 1,
      now = 0,
      was = 0,
      flow = 1,
      time = 0,
      held = 0,
      auto = reduce ? 0 : 3, // plays through the studies once, then rests
      round = 0,
      yaw = 0,
      push = 0,
      pushTo = 0,
      grab = null,
      turned = 0,
      speed = 0,
      seen = false,
      frame = 0,
      last = 0;
    const hand = { x: 0, y: 0 };
    const SHADES = 5;
    const CELL = 7;
    const spots = new Float32Array(N * 7);
    let near = new Float32Array(1);
    const pile = Array.from({ length: 5 * SHADES }, () => []);

    function draw() {
      const dark = root.dataset.theme !== 'light';
      const ink = INK[dark ? 'dark' : 'light'];
      const a = shapes[was],
        b = shapes[now];
      const pitch = mix(VIEW[was].pitch, VIEW[now].pitch, min(1, flow)) + 0.02 * sin(time * 0.5);
      const spinA = VIEW[was].spin ? round : 0.3 * sin(time * 0.32),
        spinB = VIEW[now].spin ? round : 0.3 * sin(time * 0.32);
      const S = min(W / 6.1, H / 2.95) * mix(VIEW[was].zoom, VIEW[now].zoom, min(1, flow));
      const cp = cos(pitch),
        sp = sin(pitch);
      // The front of the floor just touches the bottom of the stage.
      const cx = W / 2,
        cy = H - 8 - ((2.8 * sp * 9) / (9 - 2.8 * cp)) * S;
      const ya = spinA + yaw,
        yb = spinB + yaw;
      const ca = cos(ya),
        sa = sin(ya),
        cb = cos(yb),
        sb = sin(yb);
      const reach = small ? 46 : 84;
      const dot = max(1.1, S / 66) * dpr;
      const moving = flow < 1;
      const cols = Math.ceil(W / CELL) + 1;
      near.fill(-99);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, canvas.width, canvas.height);
      x.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      pile.forEach((p) => (p.length = 0));

      for (let i = 0, j = 0, k = 0; i < N; i++, j += 7, k += 7) {
        let px = b[j] * cb + b[j + 2] * sb,
          py = b[j + 1],
          pz = b[j + 2] * cb - b[j] * sb,
          nx = b[j + 3] * cb + b[j + 5] * sb,
          ny = b[j + 4],
          nz = b[j + 5] * cb - b[j + 3] * sb,
          c = b[j + 6],
          loose = 0;
        if (moving) {
          // Each light leaves at its own moment and swings out on the way.
          let t = min(1, max(0, (flow * 1.55 - lag[i] * 0.55) / 1));
          t = t * t * (3 - 2 * t);
          if (t < 1) {
            loose = sin(t * Math.PI);
            const ox = a[j] * ca + a[j + 2] * sa,
              oz = a[j + 2] * ca - a[j] * sa;
            const q = i < BASE ? 0 : loose * (0.35 + lag[i] * 0.7);
            px = mix(ox, px, t) + cos(bend[i] + t * 3) * q;
            pz = mix(oz, pz, t) + sin(bend[i] + t * 3) * q;
            py = mix(a[j + 1], py, t) + q * 0.35;
            if (t < 0.5) {
              nx = a[j + 3] * ca + a[j + 5] * sa;
              ny = a[j + 4];
              nz = a[j + 5] * ca - a[j + 3] * sa;
              c = a[j + 6];
            }
          }
        }
        const vy = py * cp - pz * sp,
          vz = pz * cp + py * sp;
        const f = 9 / (9 - vz);
        let sx = cx + px * S * f,
          sy = cy - vy * S * f;
        // Light from the upper left; what faces away is nearly gone, so shapes look solid.
        let l;
        if (!nx && !ny && !nz) l = i < BASE ? 0.62 : 1;
        else {
          const face = nz * cp + ny * sp;
          l = face <= 0 ? 0.04 : 0.42 + 0.66 * max(0, nx * -0.45 + ny * 0.6 + nz * 0.62) * min(1, face * 3);
        }
        l = max(l, loose * 0.8) * (0.72 + vz * 0.12);
        if (push > 0.01) {
          const dx = sx - hand.x,
            dy = sy - hand.y,
            d = sqrt(dx * dx + dy * dy) || 1;
          if (d < reach) {
            const e = (1 - d / reach) ** 2 * push;
            sx += (dx / d) * e * reach * 0.55;
            sy += (dy / d) * e * reach * 0.55;
            l += e * 0.5;
          }
        }
        // What stands in front hides what is behind it.
        const cell = sx < 0 || sy < 0 || sx >= W || sy >= H ? -1 : ((sy / CELL) | 0) * cols + ((sx / CELL) | 0);
        if (cell >= 0 && loose < 0.05 && i >= BASE && vz > near[cell]) near[cell] = vz;
        spots[k] = sx;
        spots[k + 1] = sy;
        spots[k + 2] = f;
        spots[k + 3] = l;
        spots[k + 4] = c;
        spots[k + 5] = loose > 0.05 ? 99 : vz;
        spots[k + 6] = cell;
      }
      for (let k = 0; k < N * 7; k += 7) {
        const l = spots[k + 3],
          cell = spots[k + 6];
        if (l < 0.07 || cell < 0 || spots[k + 5] < near[cell] - 0.2) continue;
        pile[spots[k + 4] * SHADES + min(SHADES - 1, (l * SHADES) | 0)].push(spots[k] * dpr, spots[k + 1] * dpr, dot * spots[k + 2]);
      }
      pile.forEach((p, n) => {
        if (!p.length) return;
        const shade = ((n % SHADES) + 1) / SHADES;
        x.fillStyle = `rgba(${ink[(n / SHADES) | 0]},${(dark ? shade * 0.95 : 0.34 + shade * 0.62).toFixed(2)})`;
        for (let i = 0; i < p.length; i += 3) x.fillRect(p[i], p[i + 1], p[i + 2], p[i + 2]);
      });
      // A few loose fireflies.
      for (const [fx, fy, fz, p] of flies) {
        const f = 9 / (9 - fz),
          g = 0.5 + 0.5 * sin(time * 1.3 + p * 3);
        const sx = (cx + (fx + 0.25 * sin(time * 0.3 + p)) * S * f) * dpr,
          sy = (cy - (fy + 0.2 * sin(time * 0.4 + p * 2)) * S * f) * dpr,
          r = 1.5 * dot * f;
        x.fillStyle = `rgba(${ink[1]},${(g * 0.16).toFixed(3)})`;
        x.beginPath();
        x.arc(sx, sy, r * 3.2, 0, TURN);
        x.fill();
        x.fillStyle = `rgba(${ink[1]},${(0.2 + g * 0.6).toFixed(3)})`;
        x.beginPath();
        x.arc(sx, sy, r * 0.8, 0, TURN);
        x.fill();
      }
    }

    function show(i) {
      cards.forEach((c, k) => {
        c.classList.toggle('lit', k === i);
        c.querySelector('button').setAttribute('aria-pressed', k === i);
      });
      held = 0;
      if (i === now) return;
      was = now;
      now = i;
      flow = reduce ? 1 : 0;
      if (reduce) draw();
    }
    const wait = (v) => cards[now].style.setProperty('--wait', v);

    function step(t) {
      const dt = min((t - last) / 1000, 0.05);
      last = t;
      time += dt;
      flow = min(1, flow + dt / 1.9);
      round += dt * 0.16;
      if (grab === null) {
        yaw += speed * dt;
        speed *= Math.exp(-dt * 2.4);
        if (abs(speed) < 0.1) yaw *= Math.exp(-dt * 0.5);
      }
      push += (pushTo - push) * (1 - Math.exp(-dt * 7));
      if (auto) {
        if (grab === null && !pushTo) held += dt;
        wait(min(1, held / HOLD).toFixed(3));
        if (held > HOLD) {
          wait(0);
          auto--;
          show((now + 1) % cards.length);
        }
      }
      draw();
      frame = seen ? requestAnimationFrame(step) : 0;
    }

    cards.forEach((c, i) =>
      c.addEventListener('click', () => {
        if (String(getSelection())) return;
        wait(0);
        auto = 0;
        show(i);
        // On a phone the lights are above the list, so bring them back into view.
        if (stage.getBoundingClientRect().top < 0)
          stage.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      }),
    );

    // Drag to turn; the lights move away from the pointer.
    const spot = (e) => {
      const r = stage.getBoundingClientRect();
      hand.x = e.clientX - r.left;
      hand.y = e.clientY - r.top;
    };
    if (!reduce) {
      stage.addEventListener('pointerdown', (e) => {
        grab = e.clientX;
        turned = performance.now();
        speed = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', (e) => {
        spot(e);
        if (e.pointerType === 'mouse') pushTo = 1;
        if (grab === null) return;
        const d = ((e.clientX - grab) / W) * 3.4,
          t = performance.now();
        yaw += d;
        speed = mix(speed, (d * 1000) / max(8, t - turned), 0.4);
        grab = e.clientX;
        turned = t;
      });
      const drop = () => {
        if (performance.now() - turned > 90) speed = 0;
        grab = null;
      };
      stage.addEventListener('pointerup', drop);
      stage.addEventListener('pointercancel', drop);
      stage.addEventListener('pointerleave', () => (pushTo = 0));
    }

    new ResizeObserver(() => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      dpr = min(devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      near = new Float32Array((Math.ceil(W / CELL) + 1) * (Math.ceil(H / CELL) + 1));
      if (W) draw();
    }).observe(stage);
    new MutationObserver(draw).observe(root, { attributeFilter: ['data-theme'] });
    new IntersectionObserver((es) => {
      seen = es[es.length - 1].isIntersecting && !reduce;
      if (seen && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    }).observe(stage);
    show(0);
  }
}
