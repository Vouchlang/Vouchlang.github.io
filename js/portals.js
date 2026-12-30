// Modern only: the projects as a circle of portals up in space, with Vouchlang
// as a robot (the same look as in the opening, js/me.js) standing on a rock
// below on the left, in a red cloak with a high collar, looking up and
// choosing between them. Drag the circle, use the arrows
// (or the arrow keys) to go round it; a click on a portal opens the project's
// full card in a window. While the circle turns, the robot casts: one hand held
// up with two fingers bent, the other tracing a circle of sparks. Everything is
// drawn here from simple shapes; only the idea of a cloak and a casting sign is
// borrowed, so add no film or comic character's face, logo or art.
//
// The cards themselves stay in index.html (.pj). Without WebGL, or on a computer
// too slow for 3D, they show as the usual grid. To add a project, add a card
// there and a picture to WORLDS below, in the same order.
(() => {
  const root = document.documentElement;
  const list = document.querySelector('.pj-list');
  if (root.dataset.look === 'minimal' || !list || !root.classList.contains('has-scene')) return;
  const cards = [...list.querySelectorAll('.pj')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const N = cards.length;
  const TAU = Math.PI * 2;
  const STEP = TAU / N;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lang = () => (root.lang === 'km' ? 'km' : 'en');

  // ---------- What each portal looks into ----------
  // Only the page's own colours: they are set on .verse in css/style.css.
  const F = (v) => `style="fill:var(--${v})"`;
  const S = (v, w) => `style="fill:none;stroke:var(--${v});stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"`;
  const tile = (x, y, f) => `<rect x="${x}" y="${y}" width="19" height="19" rx="5" ${F(f)}/>`;
  const far = `<g class="far" ${S('mid', 1)} opacity=".45"><ellipse cx="100" cy="112" rx="104" ry="40" transform="rotate(-14 100 112)"/><ellipse cx="100" cy="112" rx="78" ry="27" transform="rotate(-14 100 112)"/></g>`;
  const WORLDS = [
    // USEA app: its menu, on a phone (the picture is of the card in index.html)
    `<g class="near"><g transform="rotate(-7 100 100)"><rect x="59" y="24" width="82" height="152" rx="14" ${F('deep')}/><svg x="62.5" y="27.5" width="75" height="145" viewBox="0 0 75 145"><clipPath id="vz-ph"><rect width="75" height="145" rx="11"/></clipPath><g clip-path="url(#vz-ph)"><rect width="75" height="145" style="fill:#e8e2d6"/><image href="images/projects/app-menu.webp" y="3.6" width="75" height="137.7"/></g></svg></g></g>`,
    // Helpdesk: a real screen (sample data) on a laptop
    `<g class="near"><rect x="32" y="60" width="136" height="90" rx="7" ${F('deep')}/><image href="images/helpdesk/dashboard.webp" x="37" y="65" width="126" height="80" preserveAspectRatio="xMidYMid slice"/><path d="M20 150h160l-7 9H27z" ${F('mid')}/><path d="M84 150h32l-3 4H87z" ${F('deep')} opacity=".5"/></g>`,
    // Self-evaluation: a real result page (sample data)
    `<g class="near"><g transform="rotate(5 100 100)"><rect x="44" y="25" width="112" height="150" rx="7" style="fill:#fff"/><image href="images/self-eval/result.webp" x="49" y="30" width="102" height="140" preserveAspectRatio="xMidYMin slice"/></g></g>`,
    // Homework checker: still a plan, so a sheet with its steps
    `<g class="near"><g transform="rotate(-4 100 100)"><rect x="41" y="24" width="118" height="152" rx="9" style="fill:#e6e0d3"/><image href="images/projects/homework-steps.webp" x="48" y="31" width="104" height="138" preserveAspectRatio="xMidYMin slice"/></g></g>`,
  ].map((art) => far + art);

  // ---------- The page parts ----------
  const verse = document.createElement('div');
  verse.className = 'verse';
  verse.innerHTML =
    '<div class="vz-stage"><i class="vz-path"></i><canvas class="vz-cv" aria-hidden="true"></canvas></div>' +
    '<div class="vz-bar"><button type="button" class="row-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><p class="vz-hint"></p><button type="button" class="row-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>';
  const stage = verse.querySelector('.vz-stage');
  const canvas = verse.querySelector('canvas');
  const path = verse.querySelector('.vz-path'); // the line the portals travel on
  const [prev, next] = verse.querySelectorAll('.vz-bar button');
  const hint = verse.querySelector('.vz-hint');
  const doors = cards.map((card, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vz-door';
    b.setAttribute('aria-haspopup', 'dialog');
    b.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true">${WORLDS[i % WORLDS.length]}</svg>`;
    const name = document.createElement('span');
    name.className = 'vz-name';
    name.setAttribute('aria-hidden', 'true');
    canvas.before(b);
    stage.append(name);
    return { b, name, card, title: card.querySelector('h3'), x: 0, y: 0, r: 1, d: 0, pow: 0.4 };
  });

  // The window that shows a project in full.
  const dlg = document.createElement('dialog');
  dlg.className = 'pj-dlg';
  dlg.innerHTML =
    '<button type="button" class="pj-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="pj-in"></div>';
  const inner = dlg.querySelector('.pj-in');
  const shut = dlg.querySelector('.pj-x');

  function words() {
    const l = lang();
    doors.forEach((d) => {
      const t = d.title.textContent.trim();
      d.name.textContent = t;
      d.b.setAttribute('aria-label', t);
    });
    hint.textContent = l === 'km' ? KM['pj.hint'] : 'Click a project to open it.';
    prev.setAttribute('aria-label', UI[l].prevPj);
    next.setAttribute('aria-label', UI[l].nextPj);
    shut.setAttribute('aria-label', l === 'km' ? KM['hd.close'] : 'Close');
  }

  // ---------- The circle ----------
  let W = 0, H = 0, cx = 0, cy = 0, Rx = 0, Ry = 0, R0 = 0, bx = 0, phone = false;
  let turn = 0, want = 0; // in steps: at 1, the second project is in front
  let hover = -1, flare = 0, touched = false, seen = false, busy = false;
  let off = false; // true once the 3D has given up
  let spell = 0; // 1 while the circle is moving, then fades: the robot casts
  const front = () => ((Math.round(want) % N) + N) % N;

  function measure() {
    W = stage.clientWidth;
    phone = W < 620;
    H = stage.clientHeight;
    // The robot stands on the ground at the lower left; the circle of
    // projects floats above, up in space, so he looks up at it.
    if (phone) {
      bx = W * 0.22;
      cx = W * 0.54;
      cy = H * 0.29;
      R0 = Math.min(58, W * 0.15);
      Rx = Math.min(W * 0.31, W - cx - R0 * 0.85 - 4);
      Ry = H * 0.155;
    } else {
      bx = W * 0.15;
      cx = W * 0.62;
      cy = H * 0.33;
      R0 = Math.min(100, W * 0.085);
      Rx = Math.min(W * 0.28, 340);
      Ry = H * 0.18;
    }
    path.style.cssText = `width:${Rx * 2}px;height:${Ry * 2}px;left:${cx - Rx}px;top:${cy - Ry}px`;
    place();
    draw3d?.resize();
  }
  function place() {
    const f = front();
    doors.forEach((d, i) => {
      const a = Math.PI / 2 - (i - turn) * STEP;
      const s = Math.sin(a); // 1 in front, -1 at the back
      d.d = s;
      d.x = cx + Rx * Math.cos(a);
      d.y = cy + Ry * s;
      d.r = R0 * (phone ? 0.8 + 0.2 * s - (1 - s * s) * 0.06 : 0.82 + 0.18 * s);
      d.b.style.transform = `translate(${(d.x - R0).toFixed(1)}px,${(d.y - R0).toFixed(1)}px) scale(${(d.r / R0).toFixed(4)})`;
      d.b.style.width = d.b.style.height = R0 * 2 + 'px';
      d.b.style.zIndex = Math.round(10 + s * 8);
      d.b.style.setProperty('--dim', (0.34 * (1 - s) * 0.5).toFixed(3));
      const half = d.name.offsetWidth / 2;
      const nx = clamp(d.x, half + 2, W - half - 2);
      // The name sits on the lower rim; at the back it moves to the upper rim, clear of the robot's head.
      const ny = d.y + d.r * 0.98 * clamp((s + 0.62) / 0.24, -1, 1);
      d.name.style.transform = `translate(${nx.toFixed(1)}px,${ny.toFixed(1)}px) translate(-50%,-50%)`;
      d.name.classList.toggle('front', i === f && hover < 0);
      d.name.classList.toggle('hot', i === hover);
    });
  }
  // Go to project i by the shorter way round.
  function face(i) {
    spell = 1;
    let k = i - want;
    k -= Math.round(k / N) * N;
    want = Math.round(want + k);
    kick();
  }
  function step(n) {
    touched = true;
    hover = -1;
    spell = 1;
    want = Math.round(want) + n;
    kick();
  }
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);

  // Drag to turn the circle; a short press is still a click.
  let drag = null, dragged = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    touched = true;
    dragged = false;
    drag = { x: e.clientX, from: want, id: e.pointerId, v: 0, t: e.timeStamp, lx: e.clientX };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 7) return;
    if (!dragged) {
      dragged = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('held');
    }
    const dt = Math.max(1, e.timeStamp - drag.t);
    drag.v = drag.v * 0.6 + ((e.clientX - drag.lx) / dt) * 0.4;
    drag.t = e.timeStamp;
    drag.lx = e.clientX;
    want = drag.from - dx / (phone ? 150 : Rx * 1.25);
    spell = 1;
    if (reduce) turn = want;
    kick();
  });
  const drop = () => {
    if (!drag) return;
    if (dragged) want = Math.round(want - clamp(drag.v * 0.45, -0.8, 0.8));
    drag = null;
    stage.classList.remove('held');
    kick();
  };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  stage.addEventListener('keydown', (e) => {
    const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!n) return;
    e.preventDefault();
    step(n);
    doors[front()].b.focus({ preventScroll: true });
  });
  doors.forEach((d, i) => {
    d.b.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      touched = true;
      hover = i;
      kick();
    });
    d.b.addEventListener('pointerleave', () => {
      if (hover === i) hover = -1;
      kick();
    });
    d.b.addEventListener('focus', () => {
      if (!d.b.matches(':focus-visible')) return;
      touched = true;
      face(i);
    });
    d.b.addEventListener('click', () => {
      if (dragged) return void (dragged = false);
      open(i);
    });
  });

  // ---------- Through a portal, and back ----------
  let now = -1;
  function open(i) {
    if (busy || dlg.open) return;
    nvHash(cards[i].id);
    touched = busy = true;
    hover = -1;
    const far = Math.abs(((i - turn) % N + N + N / 2) % N - N / 2);
    face(i);
    flare = 1;
    setTimeout(() => {
      busy = false;
      show(i);
    }, reduce ? 0 : 380 + far * 260);
  }
  function show(i) {
    now = i;
    const d = doors[i];
    d.card.classList.remove('rv');
    inner.replaceChildren(d.card);
    d.title.id = 'pjT' + i;
    dlg.setAttribute('aria-labelledby', d.title.id);
    dlg.showModal();
    inner.scrollTop = 0;
    if (reduce || !dlg.animate) return;
    const s = stage.getBoundingClientRect();
    const b = dlg.getBoundingClientRect();
    const at = `at ${s.left + d.x - b.left}px ${s.top + d.y - b.top}px`;
    const far = Math.hypot(Math.max(s.left + d.x - b.left, b.right - s.left - d.x), Math.max(s.top + d.y - b.top, b.bottom - s.top - d.y));
    dlg.animate([{ clipPath: `circle(${d.r}px ${at})`, opacity: 0.6 }, { clipPath: `circle(${far + 20}px ${at})`, opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)' });
  }
  dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
  // Beside the window, the page behind stays still.
  dlg.addEventListener('wheel', (e) => e.target === dlg && !e.ctrlKey && e.preventDefault(), { passive: false });
  shut.onclick = () => dlg.close();
  dlg.addEventListener('close', () => {
    if (dlg.open || now < 0) return;
    home();
    doors[now].b.focus({ preventScroll: true });
    now = -1;
    nvHash('projects');
  });
  // A link to one project (#helpdesk) goes to the circle and opens it.
  function visit() {
    const i = cards.findIndex((c) => c.id === location.hash.slice(1));
    if (off || i < 0 || i === now) return;
    if (dlg.open) {
      const id = cards[i].id;
      dlg.addEventListener('close', () => (nvHash(id), visit()), { once: true });
      return dlg.close();
    }
    document.getElementById('projects').scrollIntoView({ behavior: 'instant' });
    open(i);
  }
  addEventListener('hashchange', visit);
  if (document.readyState === 'complete') visit();
  else addEventListener('load', visit, { once: true });
  // Every card goes back to its place in the list.
  const home = () => cards.forEach((c, i) => c.parentNode !== list && list.insertBefore(c, cards.slice(i + 1).find((n) => n.parentNode === list) || null));
  addEventListener('beforeprint', () => dlg.open || home());

  // ---------- The clock ----------
  let raf = 0, last = 0, idle = 0, tour = 0, draw3d = null;
  function kick() {
    if (!raf && seen) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  function tick(t) {
    raf = 0;
    if (!seen) return;
    const gap = last ? t - last : 16;
    last = t;
    if (window.nvStill) return void (raf = requestAnimationFrame(tick)); // the page is changing colour or language
    const dt = Math.min(0.05, gap / 1000);
    if (reduce) turn = want;
    else {
      turn += (want - turn) * (1 - Math.exp(-dt * (drag ? 14 : 5)));
      // Until the visitor joins in, the robot looks at each project once.
      if (!touched && draw3d && tour < N && (idle += dt) > 3.2) {
        idle = 0;
        tour++;
        want = Math.round(want) + 1;
      }
    }
    flare *= Math.exp(-dt * 1.6);
    // Casting lasts while the circle turns, and a moment after.
    if (drag || Math.abs(want - turn) > 0.04) spell = 1;
    else spell = Math.max(0, spell - dt * 0.7);
    place();
    if (draw3d && !dlg.open) draw3d.frame(dt, gap, spell);
    if (!reduce) raf = requestAnimationFrame(tick);
  }

  list.before(verse);
  document.body.append(dlg);
  list.classList.add('has-verse');
  words();
  measure();
  new MutationObserver(() => (words(), place())).observe(root, { attributeFilter: ['lang'] });
  const sizer = new ResizeObserver(() => (measure(), kick()));
  sizer.observe(stage);
  document.fonts?.ready.then(place);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    kick();
  }).observe(stage);
  if (fine && !reduce)
    stage.addEventListener('pointermove', (e) => {
      const b = stage.getBoundingClientRect();
      const mx = (e.clientX - b.left) / b.width - 0.5, my = (e.clientY - b.top) / b.height - 0.5;
      stage.style.setProperty('--px', (mx * -9).toFixed(2));
      stage.style.setProperty('--py', (my * -9).toFixed(2));
      draw3d?.look(mx, my);
    });

  // Back to the plain grid of cards.
  function giveUp() {
    if (off) return;
    off = true;
    seen = false;
    sizer.disconnect();
    if (dlg.open) dlg.close();
    home();
    verse.remove();
    list.classList.remove('has-verse');
    cards.forEach((c) => c.classList.remove('rv'));
    dispatchEvent(new Event('resize'));
  }
  new MutationObserver(() => root.classList.contains('has-scene') || giveUp()).observe(root, { attributeFilter: ['class'] });

  // The 3D part waits until the section is near and Three.js has loaded.
  const near = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      let tries = 0;
      (async function go() {
        if (off) return;
        if (window.THREE) {
          let ready;
          try {
            ready = await robot(THREE);
          } catch (e) {
            return giveUp();
          }
          if (off) return;
          // Let the graphics card prepare in the background before the first picture.
          ready.warm();
          return setTimeout(() => {
            if (off) return;
            draw3d = ready;
            draw3d.resize();
            canvas.classList.add('on');
            kick();
          }, 260);
        }
        if (++tries > 100) return giveUp();
        setTimeout(go, 120);
      })();
    },
    { rootMargin: '900px 0px' },
  );
  near.observe(stage);

  // ---------- The robot, the sparks and the light ----------
  // One unit on the page is one pixel at z = 0, so the 3D lines up with the buttons.
  // It is built in steps with a short rest after each, so scrolling never stops for long.
  async function robot(T) {
    const pause = (ms = 30) => new Promise((r) => setTimeout(r, ms));
    const D = 1200; // camera distance in pixels
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.debug.checkShaderErrors = false; // the check makes the page wait for the graphics card
    renderer.setClearColor(0, 0);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    await pause();
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, 1, 200, 2600);
    camera.position.z = D;
    const hex = (h) => new T.Color(h).convertSRGBToLinear();
    const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

    // A small room of light panels, only for reflections on the robot.
    const room = new T.Scene();
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: hex('#2b2620'), side: T.BackSide })));
    for (const [x, y, z, w, h, c, k] of [[-7, 6, 5, 6, 5, '#ffe9c8', 5], [8, 3, 4, 2, 8, '#ffb764', 5], [0, -7, 5, 9, 2, '#ff9d3c', 3], [0, 9, -4, 9, 3, '#dfe8ff', 2.4]]) {
      const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: hex(c).multiplyScalar(k), side: T.DoubleSide }));
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      room.add(p);
    }
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, 0.03).texture;
    pm.dispose();
    await pause();

    const M = (c, rough, metal = 0, o) => new T.MeshStandardMaterial({ color: hex(c), roughness: rough, metalness: metal, ...o });
    const shell = M('#e9dfcd', 0.34, 0.02);
    const dark = M('#2a2621', 0.5, 0.35);
    const glass = M('#0c0a08', 0.08, 0.3);
    const gold = M('#d79a3c', 0.24, 1);
    const glow = new T.MeshBasicMaterial({ color: hex('#ffd68c'), toneMapped: false });

    const key = new T.DirectionalLight(hex('#fff0d8'), 1.5);
    key.position.set(-500, 700, 800);
    const warm = new T.PointLight(hex('#ff9a3a'), 1.6, 900, 1.2); // the light of the chosen portal
    scene.add(key, warm);

    const body = new T.Group();
    scene.add(body);
    const add = (geo, mat, x = 0, y = 0, z = 0, to = body) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      to.add(m);
      return m;
    };
    // A soft box: a ball pushed towards a cube.
    const soft = (w, h, d, k = 0.7) => {
      const g = new T.SphereGeometry(1, 48, 32), p = g.attributes.position;
      const q = (n) => Math.sign(n) * Math.pow(Math.abs(n), k);
      for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i)) * w, q(p.getY(i)) * h, q(p.getZ(i)) * d);
      g.computeVertexNormals();
      return g;
    };
    const ball = (r) => new T.SphereGeometry(r, 28, 20);
    const ring = (r, t) => new T.TorusGeometry(r, t, 12, 56);

    // He is Vouchlang, the same as the figure in the opening (js/me.js): black
    // hair swept to one side, strong brows, thin moustache, ear stud, blue
    // shirt, navy tie and white lanyard, with robot ears and arms.
    const skin = M('#e6b189', 0.56);
    const hair = M('#17161a', 0.52, 0, { side: T.DoubleSide });
    const brow = M('#1b1614', 0.75);
    const tache = M('#5a4033', 0.85);
    const shirt = M('#5f9ccb', 0.82, 0, { side: T.DoubleSide });
    const navy = M('#1c2540', 0.62, 0, { side: T.DoubleSide });
    const white = M('#f1eee8', 0.7, 0, { side: T.DoubleSide });
    const slacks = M('#2b2c36', 0.86);
    const leather = M('#30231b', 0.42);
    const eyeM = M('#0d0a08', 0.06, 0.1);
    const iris = new T.MeshBasicMaterial({ color: hex('#b9803a'), toneMapped: false });
    const spark = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const ray = new T.Raycaster(), seeThru = new T.MeshBasicMaterial();
    // A strip swept along points: w wide, t thick, tapered by shape(0..1); "out" says which way is up.
    function strip(pts, w, t, shape, out) {
      const c = new T.CatmullRomCurve3(pts), n = 18, m = 10, pos = [], idx = [];
      const a = v3(), tan = v3(), up = v3(), side = v3();
      for (let i = 0; i <= n; i++) {
        const q0 = i / n, k = Math.max(0.02, shape(q0));
        c.getPoint(q0, a);
        c.getTangent(q0, tan);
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
    const ahead = (p, o) => o.set(0, 0, 1);
    const outward = (p, o) => o.copy(p).normalize();
    // Where a point straight in front lands on a shape.
    const onto = (probe) => (x, y, lift = 0) => {
      ray.set(v3(x, y, 3), v3(0, 0, -1));
      const h = ray.intersectObject(probe)[0];
      return v3(x, y, (h ? h.point.z : 0.1) + lift);
    };

    // Body: the shirt, with the tie and lanyard laid on it
    const prof = [[0.001, -0.62], [0.2, -0.61], [0.31, -0.5], [0.36, -0.34], [0.46, -0.1], [0.55, 0.14], [0.555, 0.3], [0.47, 0.45], [0.3, 0.54], [0.17, 0.57], [0.001, 0.575]];
    const curve = new T.CatmullRomCurve3(prof.map(([x, y]) => v3(x, y)));
    const chest = add(new T.LatheGeometry(curve.getPoints(40).map((p) => new T.Vector2(Math.max(0.001, p.x), p.y)), 48), shirt);
    chest.scale.z = 0.8;
    const cp = new T.Mesh(chest.geometry, seeThru);
    cp.scale.z = 0.8;
    cp.updateMatrixWorld();
    const onChest = onto(cp);
    const cloth = (pts, w, t, shape, mat, lift) => add(strip(pts.map(([x, y]) => onChest(x, y, lift)), w, t, shape, ahead), mat);
    const belt = add(ring(0.365, 0.03), leather, 0, -0.33);
    belt.rotation.x = Math.PI / 2;
    belt.scale.y = 0.82;
    add(soft(0.36, 0.22, 0.3, 0.8), slacks, 0, -0.64);
    cloth([[0, 0.5], [0, 0.3], [0, 0.05], [0, -0.26]], 0.085, 0.02, (t) => 0.5 + 0.55 * t, navy, 0.02);
    const knot = add(soft(0.06, 0.055, 0.04, 0.75), navy, 0, 0.53, onChest(0, 0.53).z + 0.02);
    knot.rotation.x = -0.4;
    for (const s of [-1, 1]) cloth([[s * 0.22, 0.52], [s * 0.25, 0.32], [s * 0.18, 0.08], [s * 0.06, -0.16]], 0.019, 0.009, () => 1, white, 0.02);
    // Shirt collar: a band round the neck and two points
    const band = add(new T.CylinderGeometry(0.15, 0.2, 0.13, 40, 1, true, 0.35, Math.PI * 2 - 0.7), shirt, 0, 0.6, 0);
    band.scale.z = 0.95;
    for (const s of [-1, 1]) {
      const sh = new T.Shape([[0, 0], [0.19, 0.045], [0.215, -0.02], [0.115, -0.2]].map(([x, y]) => new T.Vector2(x * s, y)));
      const f = add(new T.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 }), shirt, s * 0.012, 0.62, 0.15);
      f.rotation.set(-0.62, s * 0.5, 0);
    }

    // Head
    add(new T.CylinderGeometry(0.12, 0.14, 0.24, 24), dark, 0, 0.68);
    const head = new T.Group();
    head.position.set(0, 1.2, 0.03);
    body.add(head);
    const FX = 0.485, FY = 0.56, FZ = 0.47;
    // Round above, softly narrower at the chin.
    const skull = (d, o) => {
      const low = clamp(-d.y, 0, 1);
      return o.set(d.x * FX * (1 - 0.06 * low * low + 0.13 * Math.exp(-Math.pow((d.y + 0.62) / 0.3, 2))), d.y * FY, d.z * FZ * (1 - 0.12 * low * low) + 0.03 * low * Math.max(0, d.z));
    };
    const shaped = (k = (d) => 1) => {
      const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position, d = v3(), o = v3();
      for (let i = 0; i < p.count; i++) {
        skull(d.fromBufferAttribute(p, i).normalize(), o);
        o.multiplyScalar(k(d));
        p.setXYZ(i, o.x, o.y, o.z);
      }
      g.computeVertexNormals();
      return g;
    };
    const hg = shaped();
    add(hg, skin, 0, 0, 0, head);
    const on = onto(new T.Mesh(hg, seeThru));
    const line = (pts, w, t, shape, mat, lift = 0.004) => add(strip(pts.map(([x, y]) => on(x, y, lift)), w, t, shape, ahead), mat, 0, 0, 0, head);
    const eyes = [-1, 1].map((s) => {
      const g = new T.Group();
      g.position.copy(on(s * 0.185, -0.06, -0.012));
      g.rotation.y = s * 0.3;
      head.add(g);
      add(ball(1), eyeM, 0, 0, 0, g).scale.set(0.076, 0.073, 0.034);
      const ir = add(ring(0.041, 0.0042), iris, 0, -0.004, 0.0285, g);
      ir.scale.y = 1.06;
      add(ball(0.0165), spark, -0.024, 0.026, 0.0325, g).scale.z = 0.4;
      add(ball(0.007), spark, 0.024, -0.03, 0.033, g).scale.z = 0.4;
      return g;
    });
    // Upper lids, brows, moustache, mouth, nose
    for (const s of [-1, 1]) {
      line([[s * 0.104, -0.036], [s * 0.145, 0.004], [s * 0.21, 0.014], [s * 0.274, -0.018]], 0.0125, 0.013, (t) => 0.5 + 0.5 * Math.sin(Math.min(1, t * 1.15) * Math.PI), brow, 0.016);
      line([[s * 0.088, 0.083], [s * 0.15, 0.1], [s * 0.225, 0.103], [s * 0.305, 0.068]], 0.0235, 0.014, (t) => (t < 0.2 ? 0.7 + t * 1.5 : 1 - Math.pow((t - 0.2) / 0.8, 2) * 0.85), brow, 0.002);
      line([[s * 0.008, -0.264], [s * 0.045, -0.257], [s * 0.085, -0.26], [s * 0.122, -0.271]], 0.0115, 0.0045, (t) => 0.55 + 0.45 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5) - Math.pow(t, 3) * 0.85, tache, 0);
    }
    line([[-0.122, -0.296], [-0.068, -0.331], [0, -0.343], [0.068, -0.329], [0.126, -0.289]], 0.0088, 0.006, (t) => 0.35 + 0.65 * Math.sin(t * Math.PI), M('#a2594a', 0.6), 0.001);
    add(ball(1), skin, 0, -0.178, on(0, -0.178).z - 0.008, head).scale.set(0.054, 0.034, 0.036);
    // Robot ears of discs, and his ear stud
    for (const s of [-1, 1]) {
      const ear = add(new T.CylinderGeometry(0.112, 0.125, 0.09, 36), skin, s * 0.49, -0.09, -0.01, head);
      ear.rotation.z = -s * Math.PI / 2;
      const er = add(ring(0.082, 0.016), gold, s * 0.537, -0.09, -0.01, head);
      er.rotation.y = Math.PI / 2;
      const ei = add(new T.CylinderGeometry(0.07, 0.07, 0.02, 28), dark, s * 0.534, -0.09, -0.01, head);
      ei.rotation.z = Math.PI / 2;
      add(ball(0.03), glow, s * 0.545, -0.09, -0.01, head).scale.x = 0.4;
    }
    add(ball(0.028), M('#23246b', 0.12, 0.3), 0.515, -0.222, 0.03, head);
    await pause();

    // Hair: one full shape over the head, then broad locks laid over it, swept the same way.
    add(
      shaped((d) => {
        const up = clamp((d.y + 0.15) / 0.5, 0, 1), fr = clamp(d.z, 0, 1);
        let k = 1.035 + 0.16 * up * up * (3 - 2 * up);
        const edge = 0.42 + 0.12 * d.x;
        if (fr > 0.18 && d.y < edge + 0.12) k = Math.min(k, 1.19 - clamp((edge + 0.12 - d.y) / 0.2, 0, 1) * 0.3);
        if (d.y < -0.32) k = Math.min(k, 1.035 - clamp((-0.32 - d.y) * 3, 0, 1) * 0.12);
        if (Math.abs(d.x) > 0.6 && d.y < 0.1 && d.z > -0.3) k = Math.min(k, 1.0 + clamp((d.y + 0.22) * 0.2, -0.06, 0.05));
        return k;
      }),
      hair, 0, 0, 0, head,
    );
    const lock = (from, to, w, t, lift, bend = 0) => {
      const a = v3(...from).normalize(), b = v3(...to).normalize(), pts = [], o = v3(), d = v3(), side = v3().crossVectors(a, b).normalize();
      for (let i = 0; i <= 6; i++) {
        const q = i / 6;
        d.copy(a).multiplyScalar(1 - q).addScaledVector(b, q).addScaledVector(side, Math.sin(q * Math.PI) * bend).normalize();
        skull(d, o);
        pts.push(o.clone().multiplyScalar(1.1 + lift * Math.sin(Math.PI * (0.18 + q * 0.68)) - 0.06 * Math.pow(q, 4)));
      }
      return add(strip(pts, w, t, (q) => (q < 0.3 ? 0.55 + q * 1.5 : 1) * Math.sqrt(1 - Math.pow(clamp((q - 0.72) / 0.28, 0, 1), 3) * 0.93), outward), hair, 0, 0, 0, head);
    };
    [
      [[0.62, 0.8, 0.05], [0.9, 0.24, 0.4], 0.12, 0.1],
      [[0.58, 0.82, 0.12], [0.74, 0.35, 0.6], 0.13, 0.12],
      [[0.52, 0.85, 0.16], [0.54, 0.33, 0.8], 0.14, 0.13],
      [[0.46, 0.88, 0.18], [0.31, 0.28, 0.93], 0.15, 0.14],
      [[0.38, 0.9, 0.2], [0.08, 0.235, 0.99], 0.155, 0.145],
      [[0.28, 0.93, 0.2], [-0.15, 0.205, 0.99], 0.155, 0.145],
      [[0.17, 0.95, 0.18], [-0.38, 0.19, 0.92], 0.15, 0.14],
      [[0.05, 0.95, 0.15], [-0.6, 0.18, 0.78], 0.145, 0.13],
      [[-0.06, 0.95, 0.1], [-0.8, 0.17, 0.56], 0.135, 0.12],
    ].forEach(([a, b, w, l], i) => lock(a, b, w, 0.05, l, -0.13 - (i % 2) * 0.015));
    [[[0.5, 0.86, 0.2], [0.4, 0.42, 0.85]], [[0.36, 0.9, 0.22], [0.14, 0.34, 0.95]], [[0.2, 0.94, 0.22], [-0.14, 0.31, 0.95]], [[0.04, 0.95, 0.18], [-0.42, 0.3, 0.86]]].forEach(([a, b], i) => lock(a, b, 0.085, 0.032, 0.185, -0.15 + (i % 2) * 0.03));
    for (let i = 0; i < 13; i++) {
      const q = 0.42 + (i / 12) * (Math.PI * 2 - 1.34);
      const x = Math.cos(q), z = -Math.sin(q);
      if (z > 0.35) continue;
      lock([0.1 + x * 0.3, 0.95, -0.15 + z * 0.3], [x, 0.12 - (z < -0.4 ? 0.3 : 0), z], 0.14, 0.05, 0.12, i % 2 ? 0.07 : -0.05);
    }
    await pause();

    // A tube between two points, moved every frame for the arms.
    const Y = v3(0, 1, 0), dir = v3();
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
      const m = new T.Mesh(new T.LatheGeometry(pts, 28), mat);
      body.add(m);
      return m;
    };

    // Legs: he stands, feet a little apart
    for (const s of [-1, 1]) {
      const hip = v3(s * 0.2, -0.66, 0.02), knee = v3(s * 0.24, -1.14, 0.06), foot = v3(s * 0.27, -1.6, 0.02);
      span(limb(0.15, 0.13, hip.distanceTo(knee) * 0.8, slacks), hip, knee);
      add(ball(0.13), slacks, knee.x, knee.y, knee.z);
      span(limb(0.12, 0.115, knee.distanceTo(foot) * 0.78, slacks), knee, foot);
      const f = add(soft(0.15, 0.085, 0.23, 0.8), leather, foot.x + s * 0.02, foot.y - 0.08, foot.z + 0.07);
      f.rotation.y = s * 0.14;
    }

    // The cloak: deep red, gold along its edges, hanging from the shoulders to
    // the ankles behind him, with a high collar standing round the back of his
    // head. It sways as he floats and flares out while he casts.
    const cloakMat = M('#ffffff', 0.62, 0.05, { vertexColors: true });
    const collarMat = M('#ffffff', 0.62, 0.05, { vertexColors: true, side: T.DoubleSide });
    const RED = hex('#a3261f'), HEM = hex('#d79a3c');
    // Part of a cone round his back, open at the front by `open` on each side.
    // gilt(d, e): gold or not, from how far down (0 to 1) and how far from a
    // front edge (in radians) a point is.
    const drape = (rTop, rBot, h, y, open, segs, mat, gilt) => {
      const g = new T.CylinderGeometry(rTop, rBot, h, segs, 18, true, Math.PI / 2 - open, Math.PI + open * 2);
      const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
      const base = Float32Array.from(p.array), down = new Float32Array(n), ang = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        down[i] = (h / 2 - p.getY(i)) / h;
        ang[i] = Math.atan2(p.getX(i), p.getZ(i));
        const c = gilt(down[i], Math.abs(ang[i]) - (Math.PI / 2 - open)) ? HEM : RED;
        col.set([c.r, c.g, c.b], i * 3);
      }
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      return { m: add(g, mat, 0, y, 0), g, base, down, ang };
    };
    // Gold on the hem and down the two front edges.
    const cape = drape(0.7, 1.02, 2.05, -0.56, 0.42, 40, cloakMat, (d, e) => d > 0.95 || e < 0.05);
    cape.m.scale.z = 0.72;
    // The collar: wide at the top, narrow at the neck, gold along its rim.
    const collar2 = drape(0.86, 0.3, 0.8, 1.06, 0.62, 32, collarMat, (d, e) => d < 0.08 || e < 0.05);
    collar2.m.scale.z = 0.8;
    collar2.m.rotation.x = -0.12; // leaning back a little, away from his face
    // A darker lining just inside the cape.
    const lining = new T.Mesh(cape.g, M('#3e0f0d', 0.8, 0, { side: T.BackSide }));
    lining.scale.set(0.985, 1, 0.985);
    cape.m.add(lining);
    let blow = 0;
    function sway(time, cast) {
      blow += (cast - blow) * 0.06;
      const p = cape.g.attributes.position, b = cape.base;
      for (let i = 0; i < p.count; i++) {
        const d = cape.down[i], a = cape.ang[i];
        const w = Math.pow(d, 1.3);
        const out = 1 + w * (0.05 * Math.sin(time * 1.7 + d * 4 + a * 2.2) + 0.32 * blow) + 0.03 * w * Math.sin(time * 3.1 - a * 5);
        p.setXYZ(i, b[i * 3] * out, b[i * 3 + 1] + w * blow * 0.16, b[i * 3 + 2] * out);
      }
      p.needsUpdate = true;
      cape.g.computeVertexNormals();
    }

    await pause();
    // Arms: shoulder, elbow and hand follow a point (two bones)
    const UP = 0.46, FORE = 0.44;
    const arms = [-1, 1].map((s) => {
      const sh = v3(s * 0.62, 0.3, 0.02);
      add(ball(0.185), shirt, sh.x, sh.y, sh.z);
      const a = {
        s, sh, el: v3(), hand: v3(s * 0.8, -0.1, 0.5), goal: v3(),
        upper: limb(0.115, 0.1, UP * 0.72, shirt),
        elbow: add(ball(0.105), gold),
        fore: limb(0.085, 0.11, FORE * 0.62, shell),
        cuff: add(ring(0.095, 0.022), gold),
        palm: new T.Group(),
      };
      add(soft(0.1, 0.115, 0.05, 0.85), dark, 0, 0.08, 0, a.palm);
      // Each finger turns at its knuckle, so it can bend for the casting sign.
      a.fingers = [];
      for (let k = 0; k < 4; k++) {
        const x = (k - 1.5) * 0.052;
        const knuckle = new T.Group();
        knuckle.position.set(x * 1.25, 0.17 - Math.abs(k - 1.4) * 0.018, 0.012);
        knuckle.rotation.z = -x * 2.2;
        knuckle.rotation.x = 0.22;
        add(new T.CapsuleGeometry(0.023, 0.09, 4, 10), shell, 0, 0.06, 0, knuckle);
        a.palm.add(knuckle);
        a.fingers.push(knuckle);
      }
      const th = add(new T.CapsuleGeometry(0.025, 0.07, 4, 10), shell, -s * 0.125, 0.11, 0.03, a.palm);
      th.rotation.z = s * 0.8;
      body.add(a.palm);
      return a;
    });
    const pole = v3(), mid = v3(), to = v3();
    function bend(a) {
      to.subVectors(a.hand, a.sh);
      const reach = UP + FORE - 0.03;
      if (to.length() > reach) {
        to.setLength(reach);
        a.hand.copy(a.sh).add(to);
      }
      const d = to.length(), along = (UP * UP - FORE * FORE + d * d) / (2 * d), out = Math.sqrt(Math.max(0, UP * UP - along * along));
      to.divideScalar(d);
      pole.set(a.s * 0.75, -0.7, -0.25);
      pole.addScaledVector(to, -pole.dot(to)).normalize();
      a.el.copy(a.sh).addScaledVector(to, along).addScaledVector(pole, out);
      span(a.upper, a.sh, a.el);
      a.elbow.position.copy(a.el);
      span(a.fore, a.el, a.hand);
      a.cuff.position.copy(a.hand);
      mid.subVectors(a.hand, a.el).normalize();
      a.cuff.quaternion.setFromUnitVectors(Z, mid);
      a.palm.position.copy(a.hand);
      a.palm.quaternion.copy(a.fore.quaternion);
    }
    const Z = v3(0, 0, 1);

    await pause();
    // ---------- Light: portal rims, sparks, and the thread from hand to portal ----------
    const HOT = { value: new T.Color() }, FIRE = { value: new T.Color() }, clock = { value: 0 };
    const lights = [];
    const light = (vs, fs, u) => {
      const m = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, uniforms: { uT: clock, uHot: HOT, uFire: FIRE, uPow: { value: 0.4 }, ...u } });
      lights.push(m);
      return m;
    };
    const rimMat = () =>
      light(
        'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        `varying vec2 p; uniform float uT,uPow; uniform vec3 uHot,uFire;
        void main(){ float r=length(p), a=atan(p.y,p.x);
          float w=.012*sin(a*7.+uT*2.6)+.009*sin(a*13.-uT*3.7)+.006*sin(a*29.+uT*6.);
          float d=abs(r-1.-w), d2=abs(r-1.02+w*1.6);
          float run=.62+.38*sin(a*3.-uT*3.1)*sin(a*2.+uT*1.3);
          float core=exp(-d*95.)+.6*exp(-d2*70.);
          float halo=exp(-d*(r<1.?16.:10.))*.42;
          float k=(core*(.65+.35*run)+halo*run)*(.55+.5*uPow);
          gl_FragColor=vec4(mix(uFire,uHot,clamp(core*run,0.,1.)),clamp(k,0.,1.)); }`,
      );
    const rimGeo = new T.RingGeometry(0.72, 1.5, 96, 3);
    const SPARKS = phone || !fine ? 260 : 520;
    const sparkGeo = new T.BufferGeometry();
    {
      const a = new Float32Array(SPARKS * 8), pos = new Float32Array(SPARKS * 6);
      for (let k = 0; k < SPARKS; k++) {
        const s = [Math.random() * TAU, Math.random(), Math.random()];
        a.set([...s, 0, ...s, 1], k * 8);
      }
      sparkGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
      sparkGeo.setAttribute('aS', new T.BufferAttribute(a, 4));
    }
    // Each spark leaves the turning rim along its edge, slows and falls a little.
    const sparkMat = () =>
      light(
        `attribute vec4 aS; uniform float uT,uPow; varying float vL; varying float vK;
        void main(){ float dur=.45+aS.z*.75; float t=uT/dur+aS.y; float life=fract(t); float n=floor(t);
          float age=max(0.,life*dur-aS.w*(.035+.05*aS.z));
          float th=aS.x+n*2.399-(uT-life*dur)*2.4;
          vec2 e=vec2(cos(th),sin(th)), g=vec2(e.y,-e.x);
          float go=(.35+.75*fract(aS.z*7.3+n*.37))*(.55+.75*uPow);
          float o=(fract(aS.y*9.1+n*.61)-.18)*.55*(.5+uPow);
          vec2 q=e*(1.+.02*sin(th*9.))+(g*go+e*o)*(age-.32*age*age); q.y-=.34*age*age;
          vL=life; vK=step(aS.y,.3+.7*uPow)*(1.-aS.w*.75);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,0.,1.); }`,
        `varying float vL,vK; uniform vec3 uHot,uFire; uniform float uPow;
        void main(){ float a=pow(1.-vL,1.4)*vK*(.75+.4*uPow); gl_FragColor=vec4(mix(uHot,uFire,smoothstep(0.,.45,vL)),a); }`,
      );
    doors.forEach((d) => {
      d.g = new T.Group();
      d.rim = new T.Mesh(rimGeo, rimMat());
      d.fly = new T.LineSegments(sparkGeo, sparkMat());
      d.fly.frustumCulled = false;
      d.fly.rotation.z = Math.random() * 6;
      d.g.add(d.rim, d.fly);
      scene.add(d.g);
    });
    // Small rings turning before his palms
    arms.forEach((a) => {
      a.disc = new T.Mesh(rimGeo, rimMat());
      a.disc2 = new T.Mesh(rimGeo, a.disc.material);
      a.disc2.scale.setScalar(0.62);
      a.disc.add(a.disc2);
      // Sparks fly off the ring while he casts.
      a.fly = new T.LineSegments(sparkGeo, sparkMat());
      a.fly.frustumCulled = false;
      a.disc.add(a.fly);
      body.add(a.disc);
    });
    // The thread of sparks: from a hand to the portal he has chosen
    const TH = phone ? 90 : 170;
    const thGeo = new T.BufferGeometry();
    {
      const a = new Float32Array(TH * 8);
      for (let k = 0; k < TH; k++) {
        const s = [Math.random(), Math.random(), Math.random()];
        a.set([...s, 0, ...s, 1], k * 8);
      }
      thGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(TH * 6), 3));
      thGeo.setAttribute('aS', new T.BufferAttribute(a, 4));
    }
    arms.forEach((a) => {
      a.thread = new T.LineSegments(
        thGeo,
        light(
          `attribute vec4 aS; uniform float uT; uniform vec3 uA,uB,uC; varying float vA;
          void main(){ float t=clamp(fract(aS.x+uT*(.35+.3*aS.y))-aS.w*.05,0.,1.); vec3 p=mix(mix(uA,uB,t),mix(uB,uC,t),t);
            float w=sin(t*3.14159); p.xy+=vec2(sin(t*9.+uT*3.+aS.z*40.),cos(t*8.-uT*2.6+aS.y*40.))*w*(3.+9.*aS.z);
            vA=w*(.25+.75*aS.z)*(1.-aS.w*.6); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
          'varying float vA; uniform vec3 uHot,uFire; uniform float uPow; void main(){ gl_FragColor=vec4(mix(uFire,uHot,vA*.7),vA*uPow); }',
          { uA: { value: v3() }, uB: { value: v3() }, uC: { value: v3() } },
        ),
      );
      a.thread.frustumCulled = false;
      scene.add(a.thread);
    });
    // The ground he stands on: a ledge of dark rock with a few loose stones.
    // It follows him on the page but does not turn with him.
    const ground = new T.Group();
    scene.add(ground);
    const rockMat = M('#6b5f50', 0.92, 0.02, { flatShading: true });
    const rock = (w, h, d, seed) => {
      const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 1 + 0.16 * Math.sin(x * 5.1 + seed) * Math.cos(z * 4.3 - seed) + 0.08 * Math.sin(y * 9 + x * 7 + seed * 2);
        // Flat on top, so the feet rest on it.
        p.setXYZ(i, x * w * k, (y > 0 ? y * 0.25 : y) * h * k, z * d * k);
      }
      g.computeVertexNormals();
      return new T.Mesh(g, rockMat);
    };
    const ledge = rock(1.7, 0.42, 0.95, 1.3);
    ledge.position.set(0.05, -1.86, -0.1);
    ground.add(ledge);
    for (const [x, y, z, r, seed] of [[1.55, -1.96, 0.35, 0.22, 4], [-1.45, -1.98, 0.3, 0.16, 7], [1.95, -2.1, -0.2, 0.12, 9]]) {
      const m = rock(r, r * 0.9, r, seed);
      m.position.set(x, y, z);
      ground.add(m);
    }

    function theme() {
      const night = root.dataset.theme === 'dark';
      HOT.value.set(night ? '#fff0c4' : '#e08a1e');
      FIRE.value.set(night ? '#ff8a24' : '#a8480c');
      for (const m of lights) {
        m.blending = night ? T.AdditiveBlending : T.NormalBlending;
      }
      renderer.toneMappingExposure = night ? 1 : 1.18;
      key.intensity = night ? 1.3 : 2;
    }
    theme();
    new MutationObserver(() => {
      theme();
      if (reduce) kick();
    }).observe(root, { attributeFilter: ['data-theme'] });
    canvas.addEventListener('webglcontextlost', giveUp);

    // ---------- Every frame ----------
    let S = 90, by = 0, sp = 0, scale = 1, slow = 0, count = 0, time = 3, lx = 0, ly = 0, mx = 0, my = 0, yaw = 0, pitch = 0, blink = 2, cast = 0;
    const local = v3(), rest = v3(), world = v3(), aim = v3(), side = v3(), loop = v3(), face3 = v3();
    function resize() {
      if (!W || !H) return;
      camera.fov = (2 * Math.atan(H / 2 / D) * 180) / Math.PI;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 2 : 1.75) * scale);
      renderer.setSize(W, H, false);
      S = phone ? Math.min(54, W * 0.14) : Math.min(84, H * 0.125, W * 0.07);
      // His feet on the rock near the foot of the stage.
      by = H / 2 - (H * (phone ? 0.93 : 0.9) - 1.78 * S);
      if (reduce) kick();
    }
    function frame(dt, gap, spell = 0) {
      const f = 1 - Math.exp(-dt * 5);
      if (!reduce) time += dt;
      const ease = reduce ? 1 : f;
      clock.value = time;
      const pick = hover >= 0 ? hover : front();
      cast += ((busy ? 1.5 : hover >= 0 ? 1 : 0.45) - cast) * ease;

      const bob = 0; // he stands still on the ground
      sp += (spell - sp) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
      const sign = sp * sp * (3 - 2 * sp);
      body.position.set(bx - W / 2, by + bob * S, 0);
      ground.position.copy(body.position);
      ground.scale.setScalar(S);
      body.scale.setScalar(S);
      lx += (mx - lx) * ease;
      ly += (my - ly) * ease;

      doors.forEach((d, i) => {
        const goal = i === pick ? 0.75 + flare * 0.9 : 0.32;
        d.pow += (goal - d.pow) * ease;
        d.rim.material.uniforms.uPow.value = d.fly.material.uniforms.uPow.value = d.pow;
        const z = d.d * 260, k = (D - z) / D;
        d.g.position.set((d.x - W / 2) * k, (H / 2 - d.y) * k, z);
        d.g.scale.setScalar(d.r * k);
      });
      const p = doors[pick];
      warm.position.set(p.g.position.x * 0.8, p.g.position.y * 0.8, p.g.position.z + 160);
      warm.intensity = 0.8 + p.pow * 1.1;

      // He looks at the project he is choosing, and now and then at the visitor.
      local.set((p.g.position.x - body.position.x) / S, (p.g.position.y - body.position.y) / S, p.g.position.z / S);
      const greet = hover < 0 && Math.sin(time * 0.55) > 0.8; // mostly he looks up at the projects
      const wy = greet ? lx * 0.8 : clamp(local.x * 0.2, -0.75, 0.75);
      const wp = greet ? ly * 0.5 : clamp(-(local.y - 1) * 0.12, -0.36, 0.42);
      yaw += (wy - yaw) * ease * 0.7;
      pitch += (wp - pitch) * ease * 0.7;
      head.rotation.set(pitch, yaw, -yaw * 0.12 + Math.sin(time * 0.8) * 0.025);
      body.rotation.set(0.04, yaw * 0.28, 0);
      blink -= dt;
      if (blink < -0.14) blink = 1.8 + Math.random() * 3.2;
      const lid = blink < 0 && !reduce ? 0.12 : 1;
      eyes.forEach((e) => (e.scale.y += (lid - e.scale.y) * (reduce ? 1 : 0.5)));

      arms.forEach((a) => {
        // The arm on the project's side reaches out; the other rests with a small ring over its palm.
        const w = clamp((a.s * local.x) / 1.4 + 0.72, 0, 1);
        const use = w * w * (3 - 2 * w);
        rest.set(a.s * 0.86, -0.02 + Math.sin(time * 1.1 + a.s) * 0.05, 0.5);
        world.copy(local);
        world.x += a.s * (0.9 - Math.min(0.9, Math.abs(local.x)));
        world.z = Math.max(world.z, 0) * 0.5 + 0.55;
        world.sub(a.sh).setLength(0.6 + 0.24 * clamp(cast, 0, 1)).add(a.sh);
        a.goal.lerpVectors(rest, world, use);
        // Casting: the hand towards the projects traces quick circles in the air
        // before it; the other is held up by the chest, palm out.
        aim.subVectors(world, a.sh).normalize();
        if (use > 0.5) {
          side.set(0, 1, 0);
          loop.set(-aim.y, aim.x, 0.35).normalize();
          const q = time * 7.5 * a.s;
          face3.copy(a.sh).addScaledVector(aim, 0.6).addScaledVector(side, 0.08 + Math.sin(q) * 0.15).addScaledVector(loop, Math.cos(q) * 0.15);
        } else face3.set(a.s * 0.52, 0.16, 0.6);
        a.goal.lerp(face3, sign);
        a.hand.lerp(a.goal, Math.min(1, ease * (0.9 + sign * 0.8)));
        bend(a);
        // The sign: middle and ring fingers bent, the others straight.
        a.fingers.forEach((k, n) => (k.rotation.x = 0.22 + (n === 1 || n === 2 ? 1.9 : 0.1) * sign));
        // The ring floats just past the fingers; while casting it turns to face
        // the visitor and the projects, grows, and throws sparks.
        mid.subVectors(a.hand, a.el).normalize();
        a.disc.position.copy(a.hand).addScaledVector(mid, 0.36 - 0.08 * sign);
        if (use > 0.5) a.disc.position.addScaledVector(aim, 0.12 * sign);
        face3.copy(mid).lerp(loop.set(aim.x * 0.6, aim.y * 0.6, 1).normalize(), sign).normalize();
        a.disc.quaternion.setFromUnitVectors(Z, face3);
        a.disc.rotateZ(time * (1.4 + 4 * sign) * a.s);
        a.disc.scale.setScalar(0.2 + 0.09 * use * cast + flare * 0.08 + sign * (use > 0.5 ? 0.6 : 0.12));
        a.disc.material.uniforms.uPow.value = 0.35 + use * cast * 0.6 + sign * 0.5;
        a.fly.material.uniforms.uPow.value = sign * (use > 0.5 ? 1 : 0.5);
        a.fly.visible = sign > 0.02;
        const u = a.thread.material.uniforms;
        body.updateMatrixWorld();
        body.localToWorld(u.uA.value.copy(a.disc.position));
        u.uC.value.copy(p.g.position);
        const edge = u.uC.value.distanceTo(u.uA.value);
        u.uC.value.lerp(u.uA.value, clamp((p.g.scale.x * 0.98) / edge, 0, 0.85));
        u.uB.value.lerpVectors(u.uA.value, u.uC.value, 0.5);
        u.uB.value.y += 26;
        u.uPow.value = use * clamp(cast, 0, 1.2) * 0.9;
      });
      sway(time, sign);
      renderer.render(scene, camera);

      // Too slow? Draw fewer pixels.
      if (!reduce && gap < 400 && scale > 0.55) {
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
    return { resize, frame, warm: () => renderer.compile(scene, camera), look: (x, y) => ((mx = x), (my = y)) };
  }
})();
