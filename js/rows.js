// Modern without WebGL (js/stones.js draws the research stones otherwise): the
// research cards sit in one flat row that slides sideways
// (the browser's own scrolling, with snap points), with arrows and a count at
// the top right. Swipe or use a
// trackpad as usual; the Tab key scrolls a focused card into view. The arrows
// hide when every card already fits. Without this script the cards are a grid.
(() => {
  const root = document.documentElement;
  if (root.dataset.look === 'minimal') return;
  // With 3D the stones take this place; if the 3D gives up, the row starts then.
  if (root.classList.contains('has-scene')) {
    const wait = new MutationObserver(() => {
      if (root.classList.contains('has-scene')) return;
      wait.disconnect();
      start();
    });
    return void wait.observe(root, { attributeFilter: ['class'] });
  }
  start();

  function start() {
    const WORDS = {
      en: { prev: 'Previous', next: 'Next' },
      km: { prev: 'មុន', next: 'បន្ទាប់' },
    };
    const lang = () => (root.lang === 'km' ? 'km' : 'en');
    const two = (n) => {
      const s = String(n).padStart(2, '0');
      return lang() === 'km' && typeof km === 'function' ? km(s) : s;
    };
    const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
    const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    const rows = [];

    // The card the row starts at now: the last one when scrolled to the end.
    function current(r) {
      const { list, cards } = r;
      const max = list.scrollWidth - list.clientWidth;
      if (list.scrollLeft >= max - 2) return cards.length - 1;
      const pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
      let best = 0;
      cards.forEach((c, k) => {
        if (Math.abs(c.offsetLeft - pad - list.scrollLeft) < Math.abs(cards[best].offsetLeft - pad - list.scrollLeft)) best = k;
      });
      return best;
    }
    function paint(r) {
      const { list, cards, ctl, prev, next, count } = r;
      // Snap cards to where the headings start, not to the window's edge.
      const pad = getComputedStyle(list).paddingLeft;
      if (list.style.scrollPaddingInline !== pad) list.style.scrollPaddingInline = pad;
      const t = WORDS[lang()];
      prev.setAttribute('aria-label', t.prev);
      next.setAttribute('aria-label', t.next);
      const fits = list.scrollWidth <= list.clientWidth + 2;
      ctl.hidden = fits;
      if (fits) return;
      const i = current(r);
      const max = list.scrollWidth - list.clientWidth;
      count.innerHTML = `<b>${two(i + 1)}</b> / ${two(cards.length)}`;
      prev.disabled = list.scrollLeft <= 2;
      next.disabled = list.scrollLeft >= max - 2;
    }
    function go(r, k) {
      const { list, cards } = r;
      k = Math.max(0, Math.min(cards.length - 1, k));
      const pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
      list.scrollTo({ left: cards[k].offsetLeft - pad, behavior: smooth() });
    }

    document
      .querySelectorAll('.studies')
      .forEach((list) => {
        const cards = [...list.children];
        if (cards.length < 2) return;
        list.classList.add('slide');
        list.classList.toggle('pair', cards.length === 2);
        // The scroll-in fade moves cards with transform; in a row they show at once.
        cards.forEach((c) => c.classList.remove('rv'));
        const ctl = document.createElement('div');
        ctl.className = 'row-ctl';
        ctl.innerHTML =
          `<p class="row-n" aria-live="polite"></p>` +
          `<button type="button" class="row-btn">${arrow('M15 5l-7 7 7 7')}</button>` +
          `<button type="button" class="row-btn">${arrow('M9 5l7 7-7 7')}</button>`;
        list.before(ctl);
        const [prev, next] = ctl.querySelectorAll('button');
        const r = { list, cards, ctl, prev, next, count: ctl.querySelector('.row-n') };
        rows.push(r);
        prev.onclick = () => go(r, current(r) - 1);
        next.onclick = () => go(r, current(r) + 1);
        let queued = false;
        list.addEventListener(
          'scroll',
          () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => {
              queued = false;
              paint(r);
            });
          },
          { passive: true },
        );
        paint(r);
      });

    if (!rows.length) return;
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => rows.forEach(paint));
      rows.forEach((r) => ro.observe(r.list));
    }
    new MutationObserver(() => rows.forEach(paint)).observe(root, {
      attributes: true,
      attributeFilter: ['lang'],
    });
  }
})();
