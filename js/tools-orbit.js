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
    '<div class="orbit-sky" aria-hidden="true"><i class="orbit-ring"></i><i class="orbit-ring"></i><i class="orbit-ring"></i><span class="orbit-core"></span><i class="orbit-moon"></i></div><ul class="orbit-key"></ul>';
  const sky = box.querySelector('.orbit-sky');
  const rings = [...box.querySelectorAll('.orbit-ring')];
  const moon = box.querySelector('.orbit-moon');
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
      c.translate = !t.closest('[translate="no"]');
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
  // a ring spread evenly. A phone is too narrow for that, so there the short
  // names ride an inner ring, the long ones the outer ring the other way round,
  // and a small stone goes round the sun.
  let phone = false;
  function even() {
    chips.forEach((c) => (c.ring = RING[c.g] ?? 2));
    [0, 1, 2].forEach((r) => {
      const on = chips.filter((c) => c.ring === r);
      on.forEach((c, k) => (c.a = (k / on.length) * Math.PI * 2 + r * 0.9));
    });
  }
  // Phones: share the tools between the two rings. On a ring, long and short
  // names take turns, so two long ones never meet at the top or bottom.
  function share() {
    const small = [...chips].sort((a, b) => a.w * a.h - b.w * b.h);
    const inside = small.splice(0, W < 340 ? 3 : W < 400 ? 5 : 6);
    [inside, small].forEach((on, i) => {
      const many = on.length;
      on.sort((a, b) => b.w - a.w);
      for (let k = 0; on.length; k++) {
        const c = k % 2 ? on.pop() : on.shift();
        c.ring = i + 1;
        c.a = (k / many) * Math.PI * 2;
      }
    });
    // The outer tools sit on their ring right at the edge, and the inner ring
    // stays clear of them, so the two can turn freely.
    const most = (r, d) => Math.max(...chips.filter((c) => c.ring === r).map((c) => c[d]));
    const wide = most(2, 'w');
    RX[2] = (W - wide) / 2;
    RY[2] = (H - most(2, 'h')) / 2 - 2;
    RX[1] = Math.min(W / 2 - wide - (W < 340 ? 6 : 9) - most(1, 'w') / 2, W * 0.24);
    RY[1] = H * 0.205;
    RX[0] = Math.max(20, RX[1] * 0.5);
    RY[0] = RY[1] * 0.46;
  }
  const LAP = [9, -34, 48]; // seconds for one lap on a phone, per ring
  // Quicker across the top and bottom, slower down the sides. With these numbers
  // no two tools touch at any point, from 320 px, in both languages.
  const pace = (a, r) => (r === 1 ? a + 0.45 * Math.sin(2 * a) + 0.05 * Math.sin(4 * a) : a + 0.2 * Math.sin(2 * a));

  let W = 0, H = 0, RX = [], RY = [], dirty = true;
  function measure() {
    // Reading chip sizes costs a layout; do it only once the orbit is near.
    if (!seen) return void (dirty = true);
    dirty = false;
    W = sky.clientWidth;
    phone = W < 620;
    // On a phone the rings stand taller than wide, so the names have room
    // above and below each other.
    H = Math.round(phone ? Math.max(470, Math.min(560, W * 1.4)) : Math.min(520, W * 0.5));
    sky.style.setProperty('--h', H + 'px');
    RX = [0.17, 0.3, 0.44].map((f) => W * f);
    RY = [0.4, 0.7, 1].map((f) => (H / 2 - 24) * f);
    chips.forEach((c) => (c.el.style.width = ''));
    if (phone) {
      // A name on two lines leaves empty space beside it: make its tool as narrow as its words.
      const fit = chips.map((c) => {
        const t = c.el.lastChild, r = document.createRange();
        r.selectNodeContents(t);
        return Math.ceil(c.el.offsetWidth - t.offsetWidth + r.getBoundingClientRect().width) + 1;
      });
      chips.forEach((c, k) => fit[k] < c.el.offsetWidth - 2 && (c.el.style.width = fit[k] + 'px'));
    }
    chips.forEach((c) => {
      c.w = c.el.offsetWidth;
      c.h = c.el.offsetHeight;
    });
    if (phone) share();
    else even();
    rings.forEach((el, i) => {
      el.style.width = RX[i] * 2 + 'px';
      el.style.height = RY[i] * 2 + 'px';
    });
    place(0);
    wake();
  }

  let spin = 0;
  function place(dt) {
    spin += dt;
    const cx = W / 2, cy = H / 2;
    if (phone) {
      const ride = (el, r, a, w, h) =>
        (el.style.transform = `translate(${(cx + RX[r] * Math.sin(a) - w / 2).toFixed(1)}px, ${(cy - RY[r] * Math.cos(a) - h / 2).toFixed(1)}px)`);
      const turn = (r) => (spin / LAP[r]) * Math.PI * 2;
      chips.forEach((c) => {
        ride(c.el, c.ring, pace(c.a + turn(c.ring), c.ring), c.w, c.h);
        c.el.style.opacity = '';
        c.el.style.zIndex = '60';
      });
      ride(moon, 0, turn(0), 10, 10);
      return;
    }
    chips.forEach((c) => {
      const a = c.a + spin * SPEED[c.ring] * Math.PI * 2;
      const d = Math.sin(a); // -1 at the back, 1 at the front
      let x = cx + RX[c.ring] * Math.cos(a) - c.w / 2;
      const y = cy + RY[c.ring] * d - c.h / 2;
      x = Math.max(0, Math.min(W - c.w, x));
      const f = (d + 1) / 2; // depth: smaller and fainter at the back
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
  still.addEventListener?.('change', () => (measure(), wake()));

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
