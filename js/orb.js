// Tools as a turning globe: small lit plates, with the tools floating round it
// and joined by gold lines, one group of stars for each kind of tool. The idea
// comes from "Orb Gallery" and "Constellation Field" on ThreeUI
// (https://threeui.com); the code here is our own.
//
// The globe is decoration. The list next to it has every tool as normal text,
// and works without this file. Choosing a row turns the globe to its tools.

{
  const root = document.documentElement;
  const list = document.querySelector('.sk');
  const orb = document.getElementById('orb');
  const canvas = document.createElement('canvas');
  const x = canvas.getContext('2d');

  if (root.dataset.look !== 'minimal' && x && window.ResizeObserver && window.IntersectionObserver) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TURN = Math.PI * 2;
    const rows = [...list.children];
    const LOOK = {
      dark: { plate: [44, 66, 112], edge: [120, 146, 200], lit: [247, 181, 69], line: '247,181,69', glow: 'rgba(255,180,84,.2)', core: '#0d1830', dim: 0.72 },
      light: { plate: [255, 246, 230], edge: [196, 146, 96], lit: [226, 112, 40], line: '181,64,15', glow: 'rgba(255,214,150,.55)', core: '#efcfa4', dim: 0.88 },
    };
    let look = LOOK.dark;
    orb.append(canvas);
    orb.hidden = false;
    list.parentElement.classList.add('has-orb');

    // ---------- Where the tools are: each group has its own side of the globe ----------
    const SPOTS = {
      1: [[0, 0.05]],
      2: [[-0.2, 0.3], [0.2, -0.24]],
      4: [[0.24, 0.62], [-0.27, 0.23], [0.27, -0.16], [-0.2, -0.56]],
    };
    const groups = rows.map((row, g) => {
      const lon = (g / rows.length) * TURN;
      const items = [...row.querySelectorAll('.chips li')];
      return {
        row,
        lon,
        tools: items.map((li, i) => {
          const [a, lat] = (SPOTS[items.length] || items.map((_, k) => [k % 2 ? 0.25 : -0.25, 0.6 - (k * 1.2) / (items.length - 1)]))[i];
          const tag = document.createElement('span');
          tag.className = 'orb-tag';
          orb.append(tag);
          return { li, tag, g, lon: lon + a, lat, w: 0, h: 0 };
        }),
      };
    });
    const tools = groups.flatMap((g) => g.tools);

    // Small plates in rings from top to bottom.
    const plates = [];
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const RINGS = 11;
    for (let r = 0; r < RINGS; r++) {
      const lat = ((r + 0.5) / RINGS - 0.5) * Math.PI * 0.94;
      const n = Math.max(4, Math.round(Math.cos(lat) * 24));
      for (let i = 0; i < n; i++)
        plates.push({
          lat,
          lon: ((i + (r % 2) / 2) / n) * TURN,
          dx: (Math.PI / n) * 0.84,
          dy: ((Math.PI * 0.94) / RINGS / 2) * 0.82,
          lamp: rnd() < 0.13 ? 0.65 + rnd() * 0.35 : 0,
          beat: rnd() * TURN,
          lift: 0,
        });
    }

    // ---------- Drawing ----------
    let W = 0,
      H = 0,
      R = 0,
      yaw = 0,
      pitch = 0.16,
      time = 0,
      active = -1,
      px = -999,
      py = -999;
    let sy, cy, sp, cp;
    const wrap = (a) => ((((a + Math.PI) % TURN) + TURN) % TURN) - Math.PI;
    // A place on the globe, turned to how it is seen now: x, y in pixels, z to the visitor.
    function at(lon, lat, k = 1) {
      const c = Math.cos(lat),
        X = c * Math.sin(lon),
        Y = Math.sin(lat),
        Z = c * Math.cos(lon);
      const x1 = X * cy + Z * sy,
        z1 = Z * cy - X * sy;
      const y2 = Y * cp - z1 * sp,
        z2 = Y * sp + z1 * cp;
      const f = (k * R * 4.2) / (4.2 - z2 * k);
      return [W / 2 + x1 * f, H / 2 - y2 * f, z2];
    }
    function plate(p, front, dt) {
      const [mx, my, z] = at(p.lon, p.lat);
      if (z > 0 !== front) return;
      const near = front ? Math.max(0, 1 - Math.hypot(mx - px, my - py) / (R * 0.42)) : 0;
      p.lift += (near - p.lift) * (dt ? 1 - Math.exp(-dt * 9) : 1);
      const k = 1 + p.lift * 0.09;
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(p.lon + a * p.dx, p.lat + b * p.dy, k));
      // Warm where the chosen group is, and a few lamps that breathe.
      const g = active < 0 ? 0 : Math.exp(-(wrap(p.lon - groups[active].lon) ** 2 * 2.6 + p.lat ** 2 * 1.1));
      const lamp = p.lamp * (0.85 + 0.15 * Math.sin(time * 1.3 + p.beat));
      const warm = Math.min(1, lamp + p.lift * 0.6);
      const sun = 0.5 + 0.5 * ((-(mx - W / 2) - (my - H / 2) * 1.3) / (R * 1.6));
      const m = look.plate.map((v, i) => Math.round((v + (look.lit[i] - v) * warm) * (look.dim + (1.06 - look.dim) * sun + g * 0.3)));
      const e = look.edge.map((v, i) => Math.round(v + (look.lit[i] - v) * Math.min(1, warm * 1.4 + g * 0.7)));
      x.beginPath();
      q.forEach((c, i) => (i ? x.lineTo(c[0], c[1]) : x.moveTo(c[0], c[1])));
      x.closePath();
      x.fillStyle = `rgba(${m},${front ? 0.93 : 0.3})`;
      x.fill();
      x.strokeStyle = `rgba(${e},${front ? 0.32 + Math.min(1, warm + g * 0.8) * 0.5 : 0.14})`;
      x.stroke();
    }
    function draw(dt) {
      sy = Math.sin(yaw);
      cy = Math.cos(yaw);
      sp = Math.sin(pitch);
      cp = Math.cos(pitch);
      x.clearRect(0, 0, W, H);
      const halo = x.createRadialGradient(W / 2, H / 2, R * 0.7, W / 2, H / 2, R * 1.18);
      halo.addColorStop(0, look.glow);
      halo.addColorStop(1, look.glow.replace(/[\d.]+\)$/, '0)'));
      x.fillStyle = halo;
      x.fillRect(0, 0, W, H);
      x.lineWidth = 1;
      x.lineJoin = 'round';
      plates.forEach((p) => plate(p, false, dt));
      x.globalAlpha = 0.74;
      x.fillStyle = look.core;
      x.beginPath();
      x.arc(W / 2, H / 2, R * 0.985, 0, TURN);
      x.fill();
      x.globalAlpha = 1;
      plates.forEach((p) => plate(p, true, dt));

      // Two thin orbits.
      for (const [k, tilt, turn] of [[1.12, 0.42, 0.5], [1.2, -0.3, -0.35]]) {
        x.save();
        x.translate(W / 2, H / 2);
        x.rotate(-tilt);
        x.strokeStyle = `rgba(${look.line},.3)`;
        x.beginPath();
        x.ellipse(0, 0, R * k, R * k * 0.24, 0, 0, Math.PI);
        x.stroke();
        const s = (((time * 0.16 * turn + tilt) % 1) + 1) % 1; // a spark on the front half
        x.fillStyle = `rgba(${look.line},${Math.sin(s * Math.PI)})`;
        x.beginPath();
        x.arc(Math.cos(s * Math.PI) * R * k, Math.sin(s * Math.PI) * R * k * 0.24, 3, 0, TURN);
        x.fill();
        x.restore();
      }

      // Lines between the tools of one group, then the names.
      const seen = (z) => Math.min(1, Math.max(0, (z - 0.3) / 0.28));
      for (const g of groups) {
        const pts = g.tools.map((t) => (t.p = at(t.lon, t.lat, 1.1)));
        const on = groups[active] === g;
        for (let i = 1; i < pts.length; i++) {
          x.strokeStyle = `rgba(${look.line},${Math.min(seen(pts[i - 1][2]), seen(pts[i][2])) * (on ? 1 : 0.4)})`;
          x.lineWidth = on ? 2 : 1;
          x.beginPath();
          x.moveTo(pts[i - 1][0], pts[i - 1][1]);
          x.lineTo(pts[i][0], pts[i][1]);
          x.stroke();
        }
      }
      const kept = [];
      const order = [...tools].sort((a, b) => (b.g === active) - (a.g === active) || b.p[2] - a.p[2]);
      for (const t of order) {
        const [side, b, z] = t.p;
        // Keep the whole name inside the picture.
        const a = (t.a = Math.min(W - t.w / 2 - 2, Math.max(t.w / 2 + 2, side)));
        const hit = kept.some((k) => Math.abs(k.a - a) < (k.w + t.w) / 2 + 6 && Math.abs(k.p[1] - b) < (k.h + t.h) / 2 + 4);
        const show = hit ? 0 : seen(z);
        if (show > 0.05) kept.push(t);
        t.tag.style.transform = `translate(-50%, -50%) translate(${a.toFixed(1)}px, ${b.toFixed(1)}px) scale(${(0.8 + 0.2 * Math.max(0, z)).toFixed(3)})`;
        t.tag.style.opacity = show.toFixed(2);
        t.tag.style.zIndex = Math.round(z * 10) + 10;
        t.tag.classList.toggle('on', t.g === active);
      }
    }
    function choose(i) {
      if (i === active) return;
      active = i;
      rows.forEach((r, k) => {
        r.classList.toggle('on', k === i);
        r.querySelector('button').setAttribute('aria-pressed', k === i);
      });
    }

    // ---------- Movement ----------
    let goal = null,
      spin = 0,
      rest = 0,
      drag = null,
      frame = 0,
      last = 0,
      seenNow = false;
    const front = () => {
      let best = 0;
      groups.forEach((g, i) => {
        if (Math.abs(wrap(g.lon + yaw)) < Math.abs(wrap(groups[best].lon + yaw))) best = i;
      });
      return best;
    };
    function turnTo(i) {
      choose(i);
      goal = yaw + wrap(-groups[i].lon - yaw);
      spin = 0;
      if (reduce) {
        yaw = goal;
        goal = null;
        draw(0);
      }
    }
    function step(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;
      if (goal !== null) {
        yaw += (goal - yaw) * (1 - Math.exp(-dt * 4.5));
        if (Math.abs(goal - yaw) < 0.003) {
          goal = null;
          rest = 6;
        }
      } else if (!drag) {
        rest = Math.max(0, rest - dt);
        yaw += spin * dt;
        spin *= Math.exp(-dt * 2);
        // Slower while a group faces the visitor, so its names can be read.
        const off = wrap(groups[front()].lon + yaw) / (Math.PI / rows.length);
        if (!rest) yaw -= dt * (0.08 + 0.3 * off * off);
        if (Math.abs(spin) < 0.4) choose(front());
      }
      if (!drag) pitch += (0.16 - pitch) * (1 - Math.exp(-dt * 1.5));
      draw(dt);
      frame = seenNow ? requestAnimationFrame(step) : 0;
    }
    rows.forEach((row, i) => row.addEventListener('click', () => !String(getSelection()) && turnTo(i)));

    orb.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, at: performance.now() };
      goal = null;
      spin = 0;
      orb.setPointerCapture(e.pointerId);
    });
    orb.addEventListener('pointermove', (e) => {
      const b = orb.getBoundingClientRect();
      if (e.pointerType === 'mouse') {
        px = e.clientX - b.left;
        py = e.clientY - b.top;
      }
      if (!drag) return;
      const now = performance.now(),
        d = (e.clientX - drag.x) / R;
      yaw += d;
      if (e.pointerType === 'mouse') pitch = Math.max(-0.5, Math.min(0.7, pitch + (e.clientY - drag.y) / R));
      if (!reduce) spin = Math.max(-5, Math.min(5, d / Math.max(0.008, (now - drag.at) / 1000)));
      drag = { x: e.clientX, y: e.clientY, at: now };
      choose(front());
      if (reduce) draw(0);
    });
    const drop = () => {
      if (drag && performance.now() - drag.at > 90) spin = 0;
      drag = null;
    };
    orb.addEventListener('pointerup', drop);
    orb.addEventListener('pointercancel', drop);
    orb.addEventListener('pointerleave', () => (px = py = -999));

    // ---------- Size, language and theme ----------
    function names() {
      for (const t of tools) {
        t.tag.textContent = t.li.textContent.trim();
        t.w = t.tag.offsetWidth;
        t.h = t.tag.offsetHeight;
      }
    }
    function resize() {
      W = orb.clientWidth;
      H = orb.clientHeight;
      R = Math.min(W * 0.405, H * 0.42);
      const d = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * d;
      canvas.height = H * d;
      x.setTransform(d, 0, 0, d, 0, 0);
      names();
      draw(0);
    }
    const theme = () => (look = LOOK[root.dataset.theme === 'dark' ? 'dark' : 'light']);
    new MutationObserver(() => {
      theme();
      names();
      draw(0);
    }).observe(root, { attributeFilter: ['lang', 'data-theme'] });
    theme();
    choose(0);
    new ResizeObserver(resize).observe(orb);
    if (document.fonts) document.fonts.ready.then(resize);
    if (!reduce)
      new IntersectionObserver(([e]) => {
        seenNow = e.isIntersecting;
        if (seenNow && !frame) {
          last = performance.now();
          frame = requestAnimationFrame(step);
        }
      }).observe(orb);
  }
}
