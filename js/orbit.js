// Projects as an orbit: each project is a figure on a turning stage, drawn by
// js/cast.js, and clicking one opens its details in a window. Without WebGL
// each project is a plain planet going round the moon instead. The details are the normal
// project cards from index.html, moved into the window here, so without
// JavaScript (or an old browser) the page simply shows the list of cards.
// The orbit stops while the pointer or keyboard is on a planet, can be turned
// by dragging, and stands still with reduced motion.

{
  const root = document.documentElement;
  const orbit = document.getElementById('orbit');
  const dialog = document.getElementById('pjDlg');
  const list = document.querySelector('.pj-list');

  // The Minimal theme shows the plain list of cards.
  if (root.dataset.look !== 'minimal' && dialog.showModal && window.IntersectionObserver) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const planets = [...orbit.querySelectorAll('.planet')];
    const rings = [...orbit.querySelectorAll('.ring')];
    const cards = [...list.children];
    const body = dialog.querySelector('.pj-dlg-body');
    const TURN = Math.PI * 2;

    cards.forEach((c) => c.classList.remove('rv'));
    body.append(list, document.querySelector('#projects .note'));
    orbit.hidden = document.getElementById('orbitHint').hidden = false;

    // ---------- Where everything is ----------
    // Wide screens: two rings with two planets each, a quarter turn apart.
    // Narrow screens: one tall ring for all four.
    let rx = [0, 0],
      ry = [0, 0],
      phase = -0.62,
      goal = null, // angle to turn to, after a project is chosen
      cast = null, // the 3D figures, once js/cast.js is ready
      front = Math.PI / 2, // where the chosen project stands
      first = -1; // project nearest to the front
    const angle = (i) => (i * TURN) / 4;
    const ringOf = (i) => i % 2;
    function measure() {
      const w = orbit.clientWidth,
        h = orbit.clientHeight;
      if (cast) {
        cast.resize();
        size();
        rx = [w * 0.4, w * 0.4];
        draw();
        if (!frame) cast.render(0);
        return;
      }
      if (w >= 700) {
        rx = [w * 0.42, w * 0.265];
        ry = [h * 0.34, h * 0.235];
      } else {
        rx = [w / 2 - 66, w / 2 - 66];
        ry = [h * 0.345, h * 0.345];
      }
      rings.forEach((r, k) => {
        r.style.width = rx[k] * 2 + 'px';
        r.style.height = ry[k] * 2 + 'px';
      });
      draw();
    }
    function draw() {
      if (cast) {
        const boxes = cast.place(phase);
        boxes.forEach((b, i) => {
          const s = planets[i].style;
          s.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px)`;
          s.width = b.w.toFixed(1) + 'px';
          s.height = b.h.toFixed(1) + 'px';
          s.zIndex = 1 + Math.round(b.near * 20);
          b.i = i;
        });
        name();
        tidy(boxes);
        return;
      }
      planets.forEach((p, i) => {
        const a = phase + angle(i),
          k = ringOf(i),
          near = (Math.sin(a) + 1) / 2; // 0 at the back, 1 at the front
        p.style.transform = `translate(-50%, calc(var(--ball) / -2)) translate(${(Math.cos(a) * rx[k]).toFixed(1)}px, ${(Math.sin(a) * ry[k]).toFixed(1)}px) scale(${(0.84 + near * 0.16).toFixed(3)})`;
        p.style.zIndex = 1 + Math.round(near * 20); // always over the moon, so names stay readable
        // The lit side of each planet faces the moon in the middle.
        p.style.setProperty('--lx', (50 - Math.cos(a) * 30).toFixed(1) + '%');
        p.style.setProperty('--ly', (50 - Math.sin(a) * 30).toFixed(1) + '%');
      });
    }

    // The name of the project at the front, in large letters under the stage.
    const bar = document.getElementById('castBar'),
      title = document.getElementById('castName'),
      number = document.getElementById('castNo');
    const nearest = () => ((Math.round(((front - phase) / TURN) * 4) % 4) + 4) % 4;
    function name(force) {
      const i = nearest();
      if (i === first && !force) return;
      first = i;
      title.textContent = planets[i].querySelector('.planet-name').textContent;
      number.textContent = cards[i].querySelector('.idx').textContent;
      planets.forEach((p, k) => p.classList.toggle('first', k === i));
      if (!reduce && !force)
        title.parentElement.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
    // Fade a name that would touch the name of someone nearer.
    const tags = planets.map((p) => p.querySelector('.planet-name'));
    let sizes = [];
    const size = () => (sizes = tags.map((t) => [t.offsetWidth / 2 + 6, t.offsetHeight + 6]));
    function tidy(boxes) {
      const kept = [];
      for (const b of boxes.sort((p, q) => q.near - p.near)) {
        const [w, h] = sizes[b.i] || [0, 0],
          x = b.x + b.w / 2;
        const touch = b.i !== first && kept.some((k) => Math.abs(k.x - x) < k.w + w && b.y > k.y - k.h && k.y > b.y - h);
        planets[b.i].classList.toggle('dim', touch);
        if (!touch && b.i !== first) kept.push({ x, y: b.y, w, h });
      }
    }
    // Turn project i to the front, the short way round.
    function bring(i) {
      const d = (front - angle(i) - phase) % TURN;
      const turn = d > Math.PI ? d - TURN : d < -Math.PI ? d + TURN : d;
      spin = 0;
      if (reduce) {
        phase += turn;
        draw();
        if (cast) cast.render(0);
      } else goal = phase + turn;
    }
    const mark = (i) => {
      if (!cast) return;
      cast.choose(i);
      if (!frame) cast.render(0);
    };

    // ---------- Movement ----------
    let visible = false,
      held = false, // pointer or keyboard is on a planet
      drag = null,
      spin = 0, // left over from a drag
      rest = 0, // seconds to wait before turning again
      frame = 0,
      last = 0;
    function step(now) {
      const gap = now - last,
        dt = Math.min(gap / 1000, 0.05);
      last = now;
      if (goal !== null) {
        const d = goal - phase;
        phase += d * (1 - Math.exp(-dt * 5));
        if (Math.abs(d) < 0.002) {
          goal = null;
          rest = cast ? 5 : 0;
        }
      } else if (!drag) {
        phase += spin * dt;
        spin *= Math.exp(-dt * 2.5);
        rest = Math.max(0, rest - dt);
        // Slower while someone stands at the front, so there is time to look.
        const pace = cast ? 1.3 - Math.cos((front - phase) * 4) : 1;
        if (!held && !rest && !dialog.open) phase += (TURN / 80) * pace * dt;
      }
      draw();
      if (cast && !dialog.open) {
        cast.render(dt);
        cast.speed(gap);
      }
      frame = visible ? requestAnimationFrame(step) : 0;
    }
    if (!reduce)
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !frame) {
          last = performance.now();
          frame = requestAnimationFrame(step);
        }
      }).observe(orbit);
    planets.forEach((p, i) => {
      const hold = (on) => {
        held = on;
        mark(on ? i : -1);
      };
      p.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && hold(true));
      p.addEventListener('pointerleave', () => hold(false));
      p.addEventListener('focus', () => hold(p.matches(':focus-visible')));
      p.addEventListener('blur', () => hold(false));
    });
    document.getElementById('castPrev').onclick = () => bring((nearest() + 3) % 4);
    document.getElementById('castNext').onclick = () => bring((nearest() + 1) % 4);
    title.onclick = () => open(nearest());

    // Drag sideways to turn the orbit. A drag does not count as a click.
    let dragged = false;
    orbit.addEventListener('pointerdown', (e) => {
      dragged = false;
      if (e.button === 0) drag = { x: e.clientX, from: phase, at: performance.now(), id: e.pointerId, on: false };
    });
    orbit.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.on) {
        if (Math.abs(dx) < 7) return;
        drag.on = dragged = true;
        goal = null;
        orbit.setPointerCapture(e.pointerId);
      }
      // The front of the orbit follows the hand.
      const next = drag.from - dx / rx[0],
        now = performance.now();
      if (!reduce) spin = Math.max(-2.5, Math.min(2.5, (next - phase) / Math.max(0.008, (now - drag.at) / 1000)));
      drag.at = now;
      phase = next;
      draw();
      if (cast && !frame) cast.render(0);
    });
    const drop = () => (drag = null);
    orbit.addEventListener('pointerup', drop);
    orbit.addEventListener('pointercancel', drop);
    orbit.addEventListener('dragstart', (e) => e.preventDefault());

    // ---------- Details window ----------
    let at = 0;
    function show(i) {
      at = (i + cards.length) % cards.length;
      cards.forEach((c, k) => (c.hidden = k !== at));
      planets.forEach((p, k) => p.classList.toggle('chosen', k === at));
      dialog.setAttribute('aria-labelledby', cards[at].querySelector('h3').id);
      body.scrollTop = 0;
      bring(at);
    }
    function slide(dir) {
      show(at + dir);
      if (!reduce)
        cards[at].animate([{ opacity: 0, transform: `translateX(${dir * 40}px)` }, { opacity: 1, transform: 'none' }], {
          duration: 380,
          easing: 'cubic-bezier(.2,.7,.2,1)',
        });
    }
    cards.forEach((c, i) => (c.querySelector('h3').id = 'pj-title-' + (i + 1)));
    function open(i) {
        const from = (cast ? planets[i] : planets[i].querySelector('.ball')).getBoundingClientRect();
        show(i);
        dialog.showModal();
        body.scrollTop = 0;
        if (reduce) return;
        // The window grows out of the planet.
        const to = dialog.getBoundingClientRect();
        const x = from.left + from.width / 2 - to.left - to.width / 2,
          y = from.top + from.height / 2 - to.top - to.height / 2;
        dialog.animate(
          [{ transform: `translate(${x}px, ${y}px) scale(.12)`, opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }],
          { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
    }
    planets.forEach((p, i) =>
      p.addEventListener('click', (e) => {
        if (dragged && e.detail) return; // detail is 0 for the keyboard
        open(i);
      }),
    );
    const prev = document.getElementById('pjPrev'),
      next = document.getElementById('pjNext');
    prev.onclick = () => slide(-1);
    next.onclick = () => slide(1);
    document.getElementById('pjClose').onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', (e) => {
      if (e.target.closest('.lightbox')) return;
      if (e.key === 'ArrowLeft') slide(-1);
      if (e.key === 'ArrowRight') slide(1);
    });
    dialog.addEventListener('close', () => {
      planets.forEach((p) => p.classList.remove('chosen'));
      planets[at].focus({ preventScroll: true });
      held = false;
      mark(-1);
    });

    // Button names follow the page language (UI is in js/i18n.js).
    const label = () => {
      const u = UI[root.lang] || UI.en;
      prev.setAttribute('aria-label', u.prevPj);
      next.setAttribute('aria-label', u.nextPj);
      document.getElementById('castPrev').setAttribute('aria-label', u.prevPj);
      document.getElementById('castNext').setAttribute('aria-label', u.nextPj);
      if (cast) {
        size();
        name(true);
      }
    };
    new MutationObserver(label).observe(root, { attributeFilter: ['lang'] });
    label();
    new ResizeObserver(measure).observe(orbit);
    measure();

    // js/cast.js calls this when its figures are ready.
    function use(c) {
      cast = c;
      orbit.classList.toggle('has-cast', !!c);
      bar.hidden = !c;
      planets.forEach((p) => (p.style.cssText = ''));
      // A little to the left, so nobody hides behind the one at the front.
      front = Math.PI / 2 + (c ? 0.32 : 0);
      if (c) {
        phase = front;
        c.lost = () => use(null);
      }
      first = -1;
      measure();
    }
    window.projectOrbit = { use };
  }
}
