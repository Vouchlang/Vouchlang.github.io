// Classes as books on a shelf. The chosen book stands in front and opens on its
// contents; the list next to it chooses a book too. The idea comes from
// "Bookshelf" and "Bestsellers Book Showcase" on ThreeUI (https://threeui.com);
// the code and the cover drawings are our own.
//
// The books and the list are normal HTML in index.html, in the same order, and
// without this file the contents simply show under each cover. The Minimal theme does not use it. The turning and
// opening is CSS (see "Teaching" in css/style.css): this file only sets classes.

if (document.documentElement.dataset.look !== 'minimal') {
  const shelf = document.getElementById('shelf');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const books = [...shelf.querySelectorAll('.tome')];
  const covers = books.map((b) => b.querySelector('.cover'));
  const words = [...shelf.querySelectorAll('.words span')];
  const rows = [...document.querySelectorAll('.courses > li')];
  const PLACE = ['front', 'right', 'left'];
  let front = 0,
    timer = 0,
    used = false;

  function open(yes) {
    shelf.classList.toggle('open', yes);
    books.forEach((b, i) => b.classList.toggle('open', yes && i === front));
    covers.forEach((c, i) => c.setAttribute('aria-expanded', yes && i === front));
  }
  function choose(i) {
    front = i;
    books.forEach((b, k) => (b.dataset.at = PLACE[(k - i + books.length) % books.length]));
    words.forEach((w, k) => w.classList.toggle('on', k === i));
    rows.forEach((r, k) => {
      r.classList.toggle('on', k === i);
      r.querySelector('button').setAttribute('aria-pressed', k === i);
    });
  }
  // A book from the side comes to the front first, then opens.
  function pick(i) {
    used = true;
    clearTimeout(timer);
    if (i === front) return open(true);
    open(false);
    choose(i);
    if (reduce) open(true);
    else timer = setTimeout(open, 620, true);
  }

  books.forEach((b, i) => {
    covers[i].addEventListener('click', () => {
      if (b.classList.contains('open')) {
        used = true;
        clearTimeout(timer);
        open(false);
      } else pick(i);
    });
  });
  rows.forEach((r, i) =>
    r.addEventListener('click', () => {
      if (String(getSelection())) return;
      pick(i);
      // On a phone the books are above the list, so bring them back into view.
      if (shelf.getBoundingClientRect().top < 0)
        shelf.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }),
  );

  document.querySelector('.classes').classList.add('has-shelf');
  document.getElementById('shelfHint').hidden = false;
  choose(0);
  open(false);

  // The first book opens by itself once, to show that the books can open.
  if (window.IntersectionObserver) {
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        if (!used) timer = setTimeout(() => used || open(true), reduce ? 0 : 1100);
      },
      { threshold: 0.6 },
    );
    io.observe(shelf);
  }

  // The shelf turns a little with the mouse.
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    shelf.addEventListener('pointermove', (e) => {
      const r = shelf.getBoundingClientRect();
      shelf.style.setProperty('--sy', (((e.clientX - r.left) / r.width - 0.5) * 9).toFixed(2) + 'deg');
      shelf.style.setProperty('--sx', ((0.5 - (e.clientY - r.top) / r.height) * 5).toFixed(2) + 'deg');
    });
    shelf.addEventListener('pointerleave', () => {
      shelf.style.removeProperty('--sy');
      shelf.style.removeProperty('--sx');
    });
  }
}
