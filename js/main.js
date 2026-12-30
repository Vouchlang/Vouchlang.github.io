// Page behaviour: contact links, demo, scroll effects, screenshots, language switch.
// Loaded after js/contact.js and js/i18n.js, which define contact, KM, UI, DEMO and km().

{
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const minimal = root.dataset.look === 'minimal';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let L = 'en';
  const num = (n) => (L === 'km' ? km(n) : String(n));
  const arrow =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  // One small drawing for each kind of contact link.
  const ICON = {
    email: 'M3 6h18v12H3zM3 7l9 7 9-7',
    telegram: 'M21 4L3 11l6 2.5L18 7l-6.5 8 6 4.5zM9 13.5V20l3-4',
    github: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  };
  const anyLink = 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1';
  UI.en.alt = $('photo').alt;
  // Pause and play, for the Helpdesk pictures.
  window.nvPause = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pa" d="M9 6v12M15 6v12"/><path class="pl" d="M8.5 5.5v13l10-6.5z"/></svg>';
  // The address of one project or class (#helpdesk), so it can be shared. js/portals.js and js/books.js use it.
  window.nvHash = (id) => {
    try {
      const u = new URL(location.href);
      u.hash = id;
      history.replaceState(history.state, '', u);
    } catch (e) {}
  };

  // Contact links
  function renderLinks() {
    const ul = $('links'),
      u = UI[L];
    ul.replaceChildren();
    for (const [k, v] of Object.entries(contact))
      if (v) {
        const li = document.createElement('li'),
          a = document.createElement('a');
        const shown =
          k === 'email'
            ? v
            : k === 'telegram'
              ? '@' + v.replace(/\/+$/, '').split('/').pop()
              : v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
        a.href = k === 'email' ? 'mailto:' + v : v;
        if (k !== 'email') {
          a.target = '_blank';
          a.rel = 'noopener';
        }
        a.innerHTML =
          `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || anyLink}"/></svg></i>` +
          '<span class="k"></span><span class="v" lang="en"></span>' +
          arrow;
        a.querySelector('.k').textContent = u[k];
        // A long address may only break before its @.
        const [name, ...rest] = shown.split(/(?=@)/);
        a.querySelector('.v').translate = false;
        a.querySelector('.v').append(name, ...rest.flatMap((s) => [document.createElement('wbr'), s]));
        li.append(a);
        if (k === 'email' && navigator.clipboard) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'copy';
          b.textContent = u.copy;
          b.setAttribute('aria-label', u.copyEmail);
          // Say what happened on the button, and to screen readers in #said.
          let back = 0;
          const tell = (short, long) => {
            b.textContent = UI[L][short];
            b.setAttribute('aria-label', UI[L][short]);
            $('said').textContent = '';
            setTimeout(() => ($('said').textContent = UI[L][long]), 60);
            clearTimeout(back);
            back = setTimeout(() => {
              b.textContent = UI[L].copy;
              b.setAttribute('aria-label', UI[L].copyEmail);
            }, 2400);
          };
          b.onclick = () =>
            navigator.clipboard.writeText(v).then(
              () => tell('copied', 'copiedEmail'),
              () => {
                // The browser said no: select the address, ready to copy by hand.
                getSelection().selectAllChildren(a.querySelector('.v'));
                tell('picked', 'pickedEmail');
              },
            );
          li.append(b);
        }
        ul.append(li);
      }
  }

  // Self-evaluation demo
  let qi = 0,
    total = 0;
  function show(focus) {
    const d = DEMO[L],
      done = qi === d.q.length;
    $('dq').textContent = done ? d.total(total) : d.step(qi + 1);
    $('dt').textContent = done
      ? d.lv.find((l) => total >= l[0])[1]
      : d.q[qi];
    $('de').hidden = done;
    $('dm').hidden = !done;
    [...$('ds').children].forEach((s, k) =>
      s.classList.toggle('on', done || k <= qi),
    );
    const bar = $('dm').firstElementChild;
    bar.style.width = '0';
    if (done)
      requestAnimationFrame(() =>
        requestAnimationFrame(
          () => (bar.style.width = (total / 15) * 100 + '%'),
        ),
      );
    $('dr').replaceChildren(
      ...(done ? [d.again] : [1, 2, 3, 4, 5]).map((n) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = typeof n === 'number' ? num(n) : n;
        // "1 of 5, Not yet": the ends of the scale have a meaning.
        if (!done) b.setAttribute('aria-label', UI[L].rate(n) + (n === 1 ? ', ' + $('de').firstElementChild.textContent : n === 5 ? ', ' + $('de').lastElementChild.textContent : ''));
        b.onclick = () => {
          if (done) {
            qi = total = 0;
          } else {
            total += n;
            qi++;
          }
          show(true);
        };
        return b;
      }),
    );
    if (focus) {
      $('dr').firstChild.focus({ preventScroll: true });
      if (!reduce)
        $('dt').animate(
          [
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 400, easing: 'cubic-bezier(.2,.7,.2,1)' },
        );
    }
  }

  // Count-up numbers
  const counters = [...document.querySelectorAll('[data-count]')];
  const hasIO = 'IntersectionObserver' in window;
  counters.forEach((el) => {
    el._v = hasIO && !reduce ? 0 : +el.dataset.count;
    el.textContent = num(el._v);
  });
  function countUp(el) {
    const end = +el.dataset.count,
      t0 = performance.now(),
      dur = 1400;
    if (reduce) {
      el._v = end;
      el.textContent = num(end);
      return;
    }
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el._v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = num(el._v);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Reveal on scroll
  const watched = document.querySelectorAll(
    '.rv,.flow,[data-count]',
  );
  if (hasIO) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('on');
          if (e.target.dataset.count != null) countUp(e.target);
          io.unobserve(e.target);
        }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    watched.forEach((el) => io.observe(el));
  } else watched.forEach((el) => el.classList.add('on'));

  // Top bar: progress, border, active link, mobile menu
  const top = $('topbar'),
    prog = $('progress'),
    menuBtn = $('menuBtn');
  const links = [...document.querySelectorAll('#menu a')];
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const h = root.scrollHeight - innerHeight;
    prog.style.transform =
      'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
    top.classList.toggle('scrolled', scrollY > 8);
  };
  addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true },
  );
  // On the next frame, when the page is laid out anyway: reading its height now would force that work early.
  requestAnimationFrame(onScroll);
  // The menu link of the section in the middle of the screen; none at the opening.
  const current = () => links.filter((a) => document.querySelector(a.hash).getBoundingClientRect().top < innerHeight / 2).pop();
  if (hasIO) {
    const nio = new IntersectionObserver(
      () => {
        const now = current();
        links.forEach((a) => {
          a.classList.toggle('active', a === now);
          if (a === now) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    links.forEach((a) => {
      const s = document.querySelector(a.hash);
      if (s) nio.observe(s);
    });
    nio.observe($('top')); // back at the hero: no link is marked
  }
  const setMenu = (open) => {
    top.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', UI[L][open ? 'close' : 'open']);
  };
  menuBtn.onclick = () => setMenu(!top.classList.contains('open'));
  links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && top.classList.contains('open')) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!top.contains(e.target)) setMenu(false);
  });

  // Pointer effects (mouse only, and not when reduced motion is on)
  if (fine && !reduce) {
    const hero = $('about'),
      pf = $('portrait');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      pf.style.setProperty(
        '--mx',
        ((e.clientX - r.left) / r.width - 0.5) * 2,
      );
      pf.style.setProperty(
        '--my',
        ((e.clientY - r.top) / r.height - 0.5) * 2,
      );
    });
    hero.addEventListener('pointerleave', () => {
      pf.style.setProperty('--mx', 0);
      pf.style.setProperty('--my', 0);
    });
  }

  // Helpdesk screenshots: tabs, autoplay while visible, larger view
  const shotBox = $('hd'),
    shotImgs = [...shotBox.querySelectorAll('.shot-view img')],
    shotBtns = [...shotBox.querySelectorAll('.shot-tabs button')];
  let si = 0,
    shotTimer = null,
    picked = false; // true once the visitor picks a picture
  const showShot = (k) => {
    si = k;
    shotImgs.forEach((im, j) => im.classList.toggle('on', j === k));
    shotBtns.forEach((b, j) => b.setAttribute('aria-pressed', j === k));
  };
  // A pause button on the window's bar. Without autoplay (reduced motion) there is nothing to pause.
  const shotPlay = document.createElement('button');
  shotPlay.type = 'button';
  shotPlay.className = 'shot-play';
  shotPlay.innerHTML = window.nvPause;
  const sayShots = () => {
    shotPlay.classList.toggle('off', picked);
    shotPlay.setAttribute('aria-label', UI[L][picked ? 'playShots' : 'stopShots']);
  };
  if (!reduce && hasIO) shotBox.append(shotPlay);
  const stopShots = () => {
    clearInterval(shotTimer);
    shotTimer = null;
    shotBox.classList.remove('playing');
    sayShots();
  };
  const playShots = () => {
    if (reduce || picked || shotTimer) return;
    shotBox.classList.add('playing');
    shotTimer = setInterval(() => showShot((si + 1) % shotImgs.length), 4000);
  };
  shotBtns.forEach((b, j) => (b.onclick = () => { picked = true; stopShots(); showShot(j); }));
  shotPlay.onclick = () => {
    picked = !picked;
    stopShots();
    playShots();
  };
  if (hasIO)
    new IntersectionObserver(([e]) => (e.isIntersecting ? playShots() : stopShots()), { threshold: 0.4 }).observe(shotBox);
  const dlg = $('shotDlg');
  let zoomFrom = null;
  const openZoom = (im, cap, from) => {
    if (!dlg.showModal) { window.open(im.src, '_blank', 'noopener'); return; }
    $('shotBig').src = im.src;
    $('shotBig').alt = im.alt;
    $('shotCap').textContent = cap;
    zoomFrom = from;
    dlg.showModal();
  };
  $('shotOpen').onclick = () => {
    picked = true;
    stopShots();
    openZoom(shotImgs[si], shotBtns[si].textContent, $('shotOpen'));
  };
  document.querySelectorAll('.thumb').forEach((b) => (b.onclick = () => openZoom(b.querySelector('img'), b.querySelector('span').textContent, b)));
  $('shotClose').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  // The page behind stays still. Pinching to zoom the picture still works.
  dlg.addEventListener('wheel', (e) => e.ctrlKey || e.preventDefault(), { passive: false });
  dlg.addEventListener('touchmove', (e) => {
    if (e.cancelable && e.touches.length === 1 && (window.visualViewport?.scale ?? 1) <= 1.01) e.preventDefault();
  }, { passive: false });
  dlg.addEventListener('close', () => (zoomFrom || $('shotOpen')).focus({ preventScroll: true }));
  const altImgs = [...document.querySelectorAll('img[data-alt-km]')];
  altImgs.forEach((im) => (im.dataset.altEn = im.alt));

  // Road: a road behind the page, built from where the sections are. It runs
  // straight down the side margins and makes rounded bends to cross over only in
  // the gaps between sections, so it never sits behind text. A small car drives
  // along it as the visitor scrolls, easing after the scroll position so the
  // motion stays smooth; milestones fill in as it passes each section heading.
  const road = $('road');
  const roadMain = road.parentElement;
  const roadSecs = [...roadMain.querySelectorAll(':scope > .sec')];
  const [roadEdge, roadBase, roadLane, roadDone] = road.querySelectorAll('path');
  const roadStones = road.querySelector('.road-stones');
  const roadCar = road.querySelector('.road-car');
  const roadCarShape = road.querySelector('.car');
  let roadTable = [],
    roadLen = 0,
    roadMarks = [],
    roadH = 0,
    roadBand = 0,
    roadTukW = 0, // tuk-tuk width in px
    roadTukOff = 0, // how far right of the centre line it drives
    roadAt = 0, // length the car is at now
    roadGoal = 0, // length the scroll position asks for
    roadAnim = 0;
  if (reduce) road.classList.add('still');
  // Position inside main, ignoring the slide-in transforms of revealed elements.
  const offY = (el) => {
    let y = 0;
    for (; el && el !== roadMain; el = el.offsetParent) y += el.offsetTop;
    return y;
  };
  let roadSegs = [],
    roadKey = '';
  // The point at length l along the road.
  function pointAt(l) {
    for (const g of roadSegs) {
      if (l <= g.len || g === roadSegs[roadSegs.length - 1]) {
        const t = g.len ? Math.min(Math.max(l / g.len, 0), 1) : 0;
        if (g.f) {
          const [x, y] = g.f(g.cx, g.cy, g.R, t);
          return { x, y };
        }
        return { x: g.x + g.dx * t, y: g.y + g.dy * t };
      }
      l -= g.len;
    }
    return { x: 0, y: 0 };
  }
  function lenAtY(y) {
    // y only grows along the road, so binary search the samples by y.
    let lo = 0,
      hi = roadTable.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (roadTable[mid].y < y) lo = mid + 1;
      else hi = mid;
    }
    const b = roadTable[lo],
      a = roadTable[lo - 1];
    if (!a || b.y === a.y) return b.l;
    return a.l + ((y - a.y) / (b.y - a.y)) * (b.l - a.l);
  }
  // Minimal: the 3D scene (js/scene.js) has its own road; this flat one is the stand-in.
  const flatRoad = () => minimal && !root.classList.contains('has-scene');
  function buildRoad() {
    if (!flatRoad()) return;
    const W = roadMain.clientWidth;
    roadH = roadMain.offsetHeight;
    if (!W || !roadH) return;
    const firstWrap = roadSecs[0].querySelector('.wrap');
    const gutter = firstWrap.offsetLeft + parseFloat(getComputedStyle(firstWrap).paddingLeft);
    const wide = gutter >= 48;
    roadBand = wide ? Math.min(38, gutter * 0.5) : Math.max(7, Math.min(18, gutter * 0.5));
    // The tuk-tuk: big enough to read, never wider than the margin allows.
    roadTukW = wide ? Math.max(roadBand * 0.72, Math.min(24, gutter * 0.48)) : Math.min(gutter * 0.62, 16);
    roadTukOff = Math.max(0, (roadBand - roadTukW) / 2) * 0.9;
    const xs = [gutter / 2, W - gutter / 2];
    let side = 0,
      d = 'M' + xs[0] + ' 0',
      px = xs[0],
      py = 0;
    // The same road as straight lines and quarter circles, to measure it here:
    // asking the browser for points along the path is slow on a long page.
    roadSegs = [];
    const line = (x, y) => {
      roadSegs.push({ x: px, y: py, dx: x - px, dy: y - py, len: Math.hypot(x - px, y - py) });
      px = x;
      py = y;
    };
    const arc = (cx, cy, R, f) => {
      roadSegs.push({ cx, cy, R, f, len: (Math.PI * R) / 2 });
      [px, py] = f(cx, cy, R, 1);
    };
    for (let i = 0; wide && i < roadSecs.length - 1; i++) {
      const a = roadSecs[i].querySelector('.wrap'),
        b = roadSecs[i + 1].querySelector('.wrap');
      const g0 = offY(a) + a.offsetHeight,
        g1 = offY(b),
        gap = g1 - g0;
      if (gap < 80) continue;
      // A rounded Z: quarter bend, straight across, quarter bend.
      const R = Math.min(90, gap * 0.4),
        top = (g0 + g1) / 2 - R;
      const from = xs[side],
        to = xs[1 - side],
        dir = to > from ? 1 : -1;
      d += 'L' + from + ' ' + top;
      d += 'A' + R + ' ' + R + ' 0 0 ' + (dir > 0 ? 0 : 1) + ' ' + (from + dir * R) + ' ' + (top + R);
      d += 'L' + (to - dir * R) + ' ' + (top + R);
      d += 'A' + R + ' ' + R + ' 0 0 ' + (dir > 0 ? 1 : 0) + ' ' + to + ' ' + (top + 2 * R);
      line(from, top);
      // Down, then turning across; t runs 0..1 along the bend.
      arc(from + dir * R, top, R, (cx, cy, r, t) => [cx - dir * r * Math.cos((t * Math.PI) / 2), cy + r * Math.sin((t * Math.PI) / 2)]);
      line(to - dir * R, top + R);
      // Across, then turning down.
      arc(to - dir * R, top + 2 * R, R, (cx, cy, r, t) => [cx + dir * r * Math.sin((t * Math.PI) / 2), cy - r * Math.cos((t * Math.PI) / 2)]);
      side = 1 - side;
    }
    d += 'L' + xs[side] + ' ' + roadH;
    line(xs[side], roadH);
    const r = wide ? Math.min(6.5, roadBand * 0.26) : 3.5;
    const ys = roadSecs
      .map((s) => s.querySelector('h2'))
      .filter(Boolean)
      .map((e) => offY(e) + e.offsetHeight / 2);
    ys.push(roadH - r - 6);
    // Nothing moved since last time: keep the road as it is.
    const key = d + '|' + ys.join() + '|' + roadTukW;
    if (key === roadKey) return;
    roadKey = key;
    road.setAttribute('viewBox', '0 0 ' + W + ' ' + roadH);
    [roadEdge, roadBase, roadLane, roadDone].forEach((p) => p.setAttribute('d', d));
    roadEdge.setAttribute('stroke-width', roadBand);
    roadBase.setAttribute('stroke-width', Math.max(roadBand - 3, 3));
    roadLen = roadSegs.reduce((a, g) => a + g.len, 0);
    roadDone.style.strokeDasharray = roadLen + ' ' + roadLen;
    roadTable = [];
    for (let l = 0; l < roadLen; l += 4) {
      roadTable.push({ l, y: pointAt(l).y });
    }
    roadTable.push({ l: roadLen, y: roadH });
    // Milestones: one beside each section heading (ys, worked out above), and one where the road ends.
    roadStones.replaceChildren();
    roadMarks = ys.map((my) => {
      const l = lenAtY(my),
        p = pointAt(l);
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', p.x.toFixed(1));
      c.setAttribute('cy', p.y.toFixed(1));
      c.setAttribute('r', r);
      roadStones.append(c);
      return { l, el: c };
    });
    // The drawing is 15 units wide, wheels included.
    roadCarShape.setAttribute('transform', 'scale(' + (roadTukW / 15).toFixed(3) + ')');
    road.classList.add('ready');
    roadGoal = goalLen();
    roadAt = roadGoal; // after a rebuild, no long drive from the top
    drawRoad();
  }
  function goalLen() {
    // Follow a line just below the middle of the screen; near the bottom of the
    // page the line slides down, so the car reaches the end when the page does.
    const max = root.scrollHeight - innerHeight,
      t = max > 0 ? Math.min(scrollY / max, 1) : 1;
    const y = innerHeight * (0.55 + 0.45 * t ** 4) - roadMain.getBoundingClientRect().top;
    return lenAtY(Math.min(Math.max(y, 0), roadH));
  }
  function drawRoad() {
    const l = Math.min(Math.max(roadAt, 0), roadLen);
    roadDone.style.strokeDashoffset = roadLen - l;
    const p = pointAt(l),
      q = pointAt(Math.min(l + 3, roadLen)),
      o = pointAt(Math.max(l - 3, 0));
    const ang = Math.atan2(q.y - o.y, q.x - o.x);
    // Keep to the right-hand side of the road, as in Cambodia.
    const off = roadTukOff,
      x = p.x - Math.sin(ang) * off,
      y = p.y + Math.cos(ang) * off;
    roadCar.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ((ang * 180) / Math.PI).toFixed(1) + ')');
    roadMarks.forEach((m) => m.el.classList.toggle('on', !reduce && m.l <= l + 1));
  }
  function stepRoad() {
    const diff = roadGoal - roadAt;
    // Ease towards the scroll position, with a speed limit so long jumps still read as driving.
    const move = Math.sign(diff) * Math.min(Math.abs(diff) * 0.1, 90);
    roadAt = Math.abs(diff) < 0.4 ? roadGoal : roadAt + move;
    drawRoad();
    roadAnim = roadAt === roadGoal ? 0 : requestAnimationFrame(stepRoad);
  }
  addEventListener(
    'scroll',
    () => {
      if (!roadTable.length || reduce || !flatRoad()) return;
      roadGoal = goalLen();
      if (!roadAnim) roadAnim = requestAnimationFrame(stepRoad);
    },
    { passive: true },
  );
  let roadQueued = false;
  const queueRoad = () => {
    if (roadQueued) return;
    roadQueued = true;
    requestAnimationFrame(() => {
      roadQueued = false;
      buildRoad();
    });
  };
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(queueRoad);
    ro.observe(roadMain);
    roadSecs.forEach((s) => ro.observe(s));
  }
  // Also on window resize: js/scene.js sends one when the 3D scene gives up.
  addEventListener('resize', queueRoad);
  if (document.fonts) document.fonts.ready.then(queueRoad);
  queueRoad();

  // Theme switch (light / dark). The choice is saved in the visitor's own browser
  // (localStorage 'nv-theme') and never sent anywhere. The head script in
  // index.html reads it and sets the first theme before the page is drawn.
  const themeBtn = $('themeBtn');
  const themeMetas = [...document.querySelectorAll('meta[name="theme-color"]')];
  const PAGE = {
    modern: { light: '#E9E3D8', dark: '#0D0C0A' },
    minimal: { light: '#FDF1E2', dark: '#0B1424' },
  };
  let themeChosen = 'themeChosen' in root.dataset;
  // One smooth change for light / dark and for the language: the page as it was stays
  // up while everything is changed behind it, and then melts into the new one. The 3D
  // parts hold still for that half second (window.nvStill), so nothing stutters.
  let melting = null;
  // Given a ring (js/shift.js, Modern's light / dark), the new page comes through that instead.
  function melt(change, ms, ring) {
    if (reduce || !document.startViewTransition || document.hidden) return change();
    root.style.setProperty('--melt', ms + 'ms');
    window.nvMelt = true; // heavy work waits until this is over
    window.nvShift?.end();
    const toLight = root.dataset.theme === 'dark';
    const vt = (melting = document.startViewTransition(() => {
      root.dataset.swap = ''; // no colour change of its own on any button or link meanwhile (CSS)
      change();
      ring?.mount(toLight);
      void document.body.offsetWidth;
      delete root.dataset.swap;
    }));
    if (ring) vt.ready.then(() => ring.play(toLight), () => {});
    // Two pictures first, so each 3D part has drawn itself in the new colours.
    vt.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => melting === vt && (window.nvStill = true))), () => {});
    const done = () => {
      if (melting !== vt) return;
      melting = null;
      ring?.end();
      window.nvStill = window.nvMelt = false;
    };
    vt.finished.then(done, done);
  }
  function paintTheme(t) {
    if (root.dataset.theme !== t) root.dataset.theme = t; // the 3D parts listen for this
    themeMetas.forEach((m) => (m.content = PAGE[root.dataset.look][t]));
    themeBtn.setAttribute('aria-label', UI[L][t === 'dark' ? 'toLight' : 'toDark']);
  }
  themeBtn.onclick = () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    themeChosen = true;
    try {
      localStorage.setItem('nv-theme', t);
    } catch (e) {}
    // An old ?theme= link would override the saved choice on the next visit.
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('theme')) {
        u.searchParams.delete('theme');
        history.replaceState(null, '', u);
      }
    } catch (e) {}
    const ring = window.nvShift?.ready() ? window.nvShift : null;
    melt(() => paintTheme(t), ring ? ring.time : 560, ring);
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!themeChosen) melt(() => paintTheme(e.matches ? 'dark' : 'light'), 560);
  });

  // Modern or Minimal. The choice is saved in the visitor's own browser
  // (localStorage 'nv-look') and never sent anywhere. The two have different
  // stylesheets and scripts, so the page loads again, at the same section.
  const lookBtn = $('lookBtn');
  const nextLook = minimal ? 'modern' : 'minimal';
  function paintLook() {
    const name = lookBtn.querySelector('span');
    name.textContent = UI[L].look[nextLook];
    name.dataset.full = UI[L].toLook[nextLook]; // shown in the phone menu (CSS)
    lookBtn.title = UI[L].toLook[nextLook];
    lookBtn.setAttribute('aria-label', UI[L].toLook[nextLook]);
  }
  lookBtn.onclick = () => {
    const u = new URL(location.href);
    u.searchParams.delete('look');
    try {
      localStorage.setItem('nv-look', nextLook);
    } catch (e) {
      u.searchParams.set('look', nextLook);
    }
    const here = current();
    u.hash = here ? here.hash : '';
    history.replaceState({ switched: true }, '', u);
    if (reduce) return location.reload();
    // The page melts into the next look's page colour, loads behind it, and appears again.
    const f = document.createElement('div');
    f.className = 'lookfade';
    f.style.background = PAGE[nextLook][root.dataset.theme];
    root.append(f);
    window.nvStill = true;
    f.animate({ opacity: [0, 1] }, { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(() => location.reload(), 320);
  };
  // Fetch the other look's files as soon as the pointer is on the button.
  lookBtn.addEventListener('pointerenter', () => {
    for (const h of nextLook === 'minimal' ? ['css/minimal.css', 'js/scene.js'] : ['css/style.css', 'js/orrery.js']) {
      const p = document.createElement('link');
      p.rel = 'prefetch';
      p.href = h;
      document.head.append(p);
    }
  }, { once: true });
  // After a switch: go to the same section once everything has its final height.
  // The browser may only keep the place itself again when the page is left, or it
  // would jump back to the old place now.
  if (history.state?.switched) {
    history.scrollRestoration = 'manual';
    history.replaceState(null, '', location.href);
    addEventListener('pagehide', () => (history.scrollRestoration = 'auto'));
    const go = () => (document.getElementById(location.hash.slice(1)) || document.body).scrollIntoView({ behavior: 'instant' });
    addEventListener('load', () => {
      go();
      if (document.fonts) document.fonts.ready.then(go);
      // Show the page once its 3D scene is there, or soon without it (the scene fades in by itself).
      const scene = $('scene'), t0 = performance.now();
      (function show() {
        if (scene && root.classList.contains('has-scene') && !scene.classList.contains('on') && performance.now() - t0 < 160) return setTimeout(show, 40);
        root.dataset.arrive = 'go';
        setTimeout(() => delete root.dataset.arrive, 800);
      })();
    });
  }

  // USEA app illustration: switch between the guest and student home screens.
  const ua = $('ua');
  const uaBtns = [...ua.querySelectorAll('.ph-seg button')];
  const uaGrids = [...ua.querySelectorAll('.ph-grid')];
  uaBtns.forEach(
    (b) =>
      (b.onclick = () => {
        const v = b.dataset.v;
        if (ua.dataset.view === v) return;
        ua.dataset.view = v;
        uaBtns.forEach((x) => x.setAttribute('aria-pressed', x === b));
        uaGrids.forEach((g) => {
          const on = g.dataset.for === v;
          g.hidden = !on;
          g.classList.toggle('in', on);
        });
      }),
  );

  // Language switch (English / Khmer). The choice is saved in the visitor's own
  // browser (localStorage 'nv-lang') and never sent anywhere. A ?lang=km link
  // still opens in Khmer, and the address keeps ?lang=km so links can be shared.
  const nodes = [...document.querySelectorAll('[data-t]')];
  const EN = new Map(nodes.map((n) => [n, n.innerHTML]));
  const langBtns = [...document.querySelectorAll('.lang button')];
  let textLang = 'en'; // the language the texts are in now; the page is written in English
  function setLang(l, byUser) {
    L = l;
    root.lang = l;
    // Rewriting every text with what it already says only makes the browser lay the page out again.
    if (l !== textLang)
      nodes.forEach((n) => {
        const v = l === 'km' ? KM[n.dataset.t] : null;
        n.innerHTML = v ?? EN.get(n);
      });
    textLang = l;
    // Sliding buttons: the second copy of the label comes from data-label (CSS).
    document.querySelectorAll('.sl > span').forEach((n) => (n.dataset.label = n.textContent.trim()));
    document.title = UI[l].title;
    $('photo').alt = UI[l].alt;
    altImgs.forEach((im) => (im.alt = l === 'km' ? im.dataset.altKm : im.dataset.altEn));
    $('shotOpen').setAttribute('aria-label', UI[l].zoom);
    shotBox.querySelector('.shot-tabs').setAttribute('aria-label', UI[l].screens);
    ua.querySelector('.ph-seg').setAttribute('aria-label', UI[l].who);
    sayShots();
    paintTheme(root.dataset.theme);
    paintLook();
    document
      .querySelector('.lang')
      .setAttribute('aria-label', UI[l].lang);
    langBtns.forEach((b) =>
      b.setAttribute('aria-pressed', b.dataset.lang === l),
    );
    counters.forEach((el) => (el.textContent = num(el._v)));
    renderLinks();
    show(false);
    setMenu(top.classList.contains('open'));
    if (byUser) {
      try {
        localStorage.setItem('nv-lang', l);
      } catch (e) {}
      try {
        const u = new URL(location.href);
        l === 'km'
          ? u.searchParams.set('lang', 'km')
          : u.searchParams.delete('lang');
        history.replaceState(null, '', u);
      } catch (e) {}
    }
  }
  langBtns.forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.lang === L) return;
        langBtns.forEach((x) => x.setAttribute('aria-pressed', x === b)); // the button answers at once
        // Khmer lines are taller: keep what the visitor is reading at the same height.
        const mark = scrollY > 200 && nodes.find((n) => n.offsetHeight && n.closest('.sects') && n.getBoundingClientRect().top > 90);
        melt(() => {
          const y = mark && mark.getBoundingClientRect().top;
          setLang(b.dataset.lang, true);
          if (mark) scrollBy({ top: mark.getBoundingClientRect().top - y, behavior: 'instant' });
        }, 360);
      }),
  );
  const asked = new URLSearchParams(location.search).get('lang');
  const prefersKm = (navigator.languages || [navigator.language]).some(
    (x) => /^km/i.test(x || ''),
  );
  let saved = null;
  try {
    saved = localStorage.getItem('nv-lang');
  } catch (e) {}
  // A ?lang= link wins, then the saved choice, then the browser's languages.
  const first = asked
    ? asked === 'km'
      ? 'km'
      : 'en'
    : saved === 'km' || saved === 'en'
      ? saved
      : prefersKm
        ? 'km'
        : 'en';
  setLang(first, false);
}
