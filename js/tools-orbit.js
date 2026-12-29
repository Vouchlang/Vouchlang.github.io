// Modern only: the tools ride three gold rings around a small sun, like the
// orrery behind the page. Each tool is coloured by its group, and pointing at a
// group in the key lights its tools. The real list (.sk) stays in the page,
// hidden from view, so screen readers read it as before; the orbit itself is
// hidden from them. With reduced motion the rings stand still. Without this
// script the tools show as the usual card.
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
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML =
    '<div class="orbit-sky"><i class="orbit-ring"></i><i class="orbit-ring"></i><i class="orbit-ring"></i><span class="orbit-core"></span></div><ul class="orbit-key"></ul>';
  const sky = box.querySelector('.orbit-sky');
  const rings = [...box.querySelectorAll('.orbit-ring')];
  const key = box.querySelector('.orbit-key');

  const chips = [];
  groups.forEach((g, gi) => {
    const li = document.createElement('li');
    li.style.setProperty('--c', `var(--g${gi})`);
    li.innerHTML = '<i></i><span></span>';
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
  function words() {
    groups.forEach((g, gi) => (key.children[gi].querySelector('span').textContent = g.querySelector('h3').textContent.trim()));
    chips.forEach((c) => (c.el.querySelector('span').textContent = c.src.textContent.trim()));
    measure();
  }

  // Spread each ring's tools evenly, keeping a group's tools next to each other.
  [0, 1, 2].forEach((r) => {
    const on = chips.filter((c) => c.ring === r);
    on.forEach((c, k) => (c.a = (k / on.length) * Math.PI * 2 + r * 0.9));
  });

  let W = 0, H = 0, RX = [], RY = [];
  function measure() {
    W = sky.clientWidth;
    const phone = W < 620;
    H = Math.round(phone ? W * 1.05 : Math.min(520, W * 0.5));
    sky.style.setProperty('--h', H + 'px');
    const fx = phone ? [0.2, 0.32, 0.43] : [0.17, 0.3, 0.44];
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
    place(0);
  }

  let spin = 0;
  function place(dt) {
    spin += dt;
    const cx = W / 2, cy = H / 2;
    chips.forEach((c) => {
      const a = c.a + spin * SPEED[c.ring] * Math.PI * 2;
      const d = Math.sin(a); // -1 at the back, 1 at the front
      let x = cx + RX[c.ring] * Math.cos(a) - c.w / 2;
      const y = cy + RY[c.ring] * d - c.h / 2;
      x = Math.max(0, Math.min(W - c.w, x));
      const s = 0.84 + 0.16 * (d + 1) / 2;
      c.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      c.el.style.opacity = (0.6 + 0.4 * (d + 1) / 2).toFixed(2);
      c.el.style.zIndex = String(Math.round(50 + d * 40));
    });
  }

  // Turn only while the orbit is on screen.
  let seen = false, last = 0, raf = 0;
  function tick(t) {
    raf = 0;
    if (!seen || still.matches) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (!window.nvStill) place(dt);
    raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (!raf && seen && !still.matches) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver((es) => {
      seen = es[0].isIntersecting;
      wake();
    }).observe(sky);
  } else {
    seen = true;
    wake();
  }
  still.addEventListener?.('change', wake);

  // The key lights one group's tools.
  function light(g) {
    if (g == null) box.removeAttribute('data-on');
    else box.dataset.on = g;
    [...key.children].forEach((li) => li.classList.toggle('lit', li.dataset.g === String(g)));
    chips.forEach((c) => c.el.classList.toggle('lit', String(c.g) === String(g)));
  }
  key.addEventListener('pointerover', (e) => {
    const li = e.target.closest('li');
    if (li) light(li.dataset.g);
  });
  key.addEventListener('pointerleave', () => light(null));
  // On touch, a tap lights a group and a second tap clears it.
  key.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    light(box.dataset.on === li.dataset.g ? null : li.dataset.g);
  });

  words();
  if (window.ResizeObserver) new ResizeObserver(measure).observe(sky);
  if (document.fonts) document.fonts.ready.then(measure);
  new MutationObserver(words).observe(root, { attributes: true, attributeFilter: ['lang'] });
})();
