// Modern only: the tools ride three gold rings around a small sun, like the
// orrery behind the page. Each tool is coloured by its group, and pointing at a
// group in the key (or tabbing to it) lights its tools; a click or Enter keeps
// it lit. The real list (.sk) stays in the page, hidden from view, so screen
// readers read it as before; the moving rings are hidden from them. With
// reduced motion the rings stand still. Without this script the tools show as
// the usual card. Nothing is measured until the orbit comes near the screen.
(() => {
  const root = document.documentElement;
  const list = document.querySelector('.sk');
  if (root.dataset.look === 'minimal' || !list) return;
  const groups = [...list.querySelectorAll('.sk-row')];
  if (groups.length < 3) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // Which ring each group rides: inner, middle, outer.
  const RING = [0, 1, 1, 2, 0];
  const SPEED = [0.075, -0.05, 0.034]; // turns a second's share, per ring

  const box = document.createElement('div');
  box.className = 'orbit';
  box.innerHTML =
    '<div class="orbit-sky" aria-hidden="true"><i class="orbit-ring"></i><i class="orbit-ring"></i><i class="orbit-ring"></i><span class="orbit-core"></span></div><ul class="orbit-key"></ul>';
  const sky = box.querySelector('.orbit-sky');
  const rings = [...box.querySelectorAll('.orbit-ring')];
  const key = box.querySelector('.orbit-key');

  const chips = [];
  groups.forEach((g, gi) => {
    const li = document.createElement('li');
    li.style.setProperty('--c', `var(--g${gi})`);
    li.innerHTML = '<button type="button" aria-pressed="false"><i></i><span></span></button>';
    li.dataset.g = gi;
    key.append(li);
    g.querySelectorAll('.chips li').forEach((t) => {
      const c = document.createElement('span');
      c.className = 'o-chip';
      c.dataset.g = gi;
      c.style.setProperty('--c', `var(--g${gi})`);
      c.innerHTML = '<i></i><span></span>';
      sky.append(c);
      chips.push({ el: c, src: t, g: gi, ring: RING[gi] ?? 2, a: 0, w: 0, h: 0 });
    });
  });
  list.after(box);
  list.classList.add('has-orbit');

  // Words come from the real list, so they follow the language switch.
  const LABEL = { en: 'Light up one group of tools', km: 'បង្ហាញឧបករណ៍តាមក្រុម' };
  function words() {
    key.setAttribute('aria-label', LABEL[root.lang === 'km' ? 'km' : 'en']);
    groups.forEach((g, gi) => (key.children[gi].querySelector('span').textContent = g.querySelector('h3').textContent.trim()));
    chips.forEach((c) => (c.el.querySelector('span').textContent = c.src.textContent.trim()));
    measure();
  }

  // Wide screens: each group rides its own ring at its own speed, the tools of
  // a ring spread evenly. Phones have too little room for moving rings that
  // pass each other, so there the tools stand still, each on the first spot
  // along a ring where it touches no other tool.
  let phone = false;
  function even() {
    chips.forEach((c) => (c.ring = RING[c.g] ?? 2));
    [0, 1, 2].forEach((r) => {
      const on = chips.filter((c) => c.ring === r);
      on.forEach((c, k) => (c.a = (k / on.length) * Math.PI * 2 + r * 0.9));
    });
  }
  function settle() {
    const cx = W / 2, cy = H / 2, gap = 6, put = [];
    const at = (c, r, a) => {
      const w = c.w, h = c.h;
      const x = Math.max(0, Math.min(W - w, cx + RX[r] * Math.cos(a) - w / 2));
      return { x, y: cy + RY[r] * Math.sin(a) - h / 2, w, h };
    };
    const hits = (b) => put.some((o) => b.x < o.x + o.w + gap && o.x < b.x + b.w + gap && b.y < o.y + o.h + gap && o.y < b.y + b.h + gap);
    chips.forEach((c, k) => {
      const start = (k / chips.length) * Math.PI * 2 - Math.PI / 2;
      let best = null;
      for (let t = 0; t < 72 && !best; t++) {
        for (const r of [k % 3, (k + 1) % 3, (k + 2) % 3]) {
          const b = at(c, r, start + (t * Math.PI) / 36);
          if (!hits(b)) {
            best = { r, a: start + (t * Math.PI) / 36, b };
            break;
          }
        }
      }
      best ??= { r: k % 3, a: start, b: at(c, k % 3, start) };
      c.ring = best.r;
      c.a = best.a;
      put.push(best.b);
    });
  }
  const speed = (c) => (phone ? 0 : SPEED[c.ring]);

  let W = 0, H = 0, RX = [], RY = [], dirty = true;
  function measure() {
    // Reading chip sizes costs a layout; do it only once the orbit is near.
    if (!seen) return void (dirty = true);
    dirty = false;
    W = sky.clientWidth;
    phone = W < 620;
    // On a phone the rings stand taller than wide, so the wide word chips
    // pass above and below each other instead of piling up at the sides.
    H = Math.round(phone ? Math.min(560, W * 1.5) : Math.min(520, W * 0.5));
    sky.style.setProperty('--h', H + 'px');
    const fx = phone ? [0.16, 0.25, 0.33] : [0.17, 0.3, 0.44];
    RX = fx.map((f) => W * f);
    RY = [0.4, 0.7, 1].map((f) => (H / 2 - 24) * f);
    rings.forEach((el, i) => {
      el.style.width = RX[i] * 2 + 'px';
      el.style.height = RY[i] * 2 + 'px';
    });
    chips.forEach((c) => {
      c.w = c.el.offsetWidth;
      c.h = c.el.offsetHeight;
    });
    if (phone) {
      spin = 0;
      settle();
    } else even();
    place(0);
    wake();
  }

  let spin = 0;
  function place(dt) {
    spin += dt;
    const cx = W / 2, cy = H / 2;
    chips.forEach((c) => {
      const a = c.a + spin * speed(c) * Math.PI * 2;
      const d = Math.sin(a); // -1 at the back, 1 at the front
      let x = cx + RX[c.ring] * Math.cos(a) - c.w / 2;
      const y = cy + RY[c.ring] * d - c.h / 2;
      x = Math.max(0, Math.min(W - c.w, x));
      // Depth (smaller and fainter at the back) only while the rings turn.
      const f = phone ? 1 : (d + 1) / 2;
      const s = 0.84 + 0.16 * f;
      c.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      c.el.style.opacity = (0.6 + 0.4 * f).toFixed(2);
      c.el.style.zIndex = String(Math.round(50 + d * 40));
    });
  }

  // Turn only while the orbit is on screen.
  let seen = false, last = 0, raf = 0;
  function tick(t) {
    raf = 0;
    if (!seen || still.matches || phone) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (!window.nvStill) place(dt);
    raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (!raf && seen && !still.matches && !phone) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(
      (es) => {
        seen = es[0].isIntersecting;
        if (seen && dirty) measure();
        wake();
      },
      { rootMargin: '300px 0px' },
    ).observe(sky);
  } else {
    seen = true;
    wake();
  }
  still.addEventListener?.('change', wake);

  // The key lights one group's tools: while pointed at or focused, and kept
  // lit after a click (or Enter / Space). A second click or Escape clears it.
  let kept = null;
  function light(g) {
    g = g == null ? null : String(g);
    if (g == null) box.removeAttribute('data-on');
    else box.dataset.on = g;
    [...key.children].forEach((li) => {
      li.classList.toggle('lit', li.dataset.g === g);
      li.firstChild.setAttribute('aria-pressed', String(li.dataset.g === kept));
    });
    chips.forEach((c) => c.el.classList.toggle('lit', String(c.g) === g));
  }
  const group = (e) => e.target.closest('li')?.dataset.g;
  key.addEventListener('pointerover', (e) => group(e) != null && light(group(e)));
  // Keyboard focus counts as pointing; a tap's focus does not.
  const typed = () => {
    const f = document.activeElement;
    return key.contains(f) && f.matches(':focus-visible') ? f.parentNode.dataset.g : null;
  };
  key.addEventListener('pointerleave', () => light(typed() ?? kept));
  key.addEventListener('focusin', (e) => e.target.matches(':focus-visible') && light(group(e)));
  key.addEventListener('focusout', (e) => {
    if (!key.contains(e.relatedTarget)) light(kept);
  });
  key.addEventListener('click', (e) => {
    const g = group(e);
    if (g == null) return;
    kept = kept === g ? null : g;
    light(kept ?? (e.detail ? null : g));
  });
  key.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || kept == null) return;
    kept = null;
    light(null);
  });

  words();
  if (window.ResizeObserver) new ResizeObserver(() => measure()).observe(sky);
  if (document.fonts) document.fonts.ready.then(() => measure());
  new MutationObserver(words).observe(root, { attributes: true, attributeFilter: ['lang'] });
})();
