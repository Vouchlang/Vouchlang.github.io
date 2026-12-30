// Modern only: the classes as three standing books, after ThreeUI's "Bestsellers
// Book Showcase" (idea only). Point at one and it rises; click it and it turns
// aside with its cover ajar, and its lessons show next to it. The covers are our
// own pictures (images/books), not the real ones. Names, terms and lessons come from .courses in
// index.html; without this script that list shows as plain lines.
// To add a class, add it there and a cover to COVERS, in the same order.
(() => {
  const root = document.documentElement;
  const list = document.querySelector('.courses');
  if (root.dataset.look === 'minimal' || !list) return;
  const items = [...list.children];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lang = () => (root.lang === 'km' ? 'km' : 'en');

  // ---------- Covers ----------
  // Each is a picture (720 by 1013) of a small 3D model of what the class is about:
  // a keyboard with English and Khmer keys, a web page taken apart into its blocks,
  // and one app on two kinds of phone. The top is left empty for the name.
  // paper: the colour round the picture. ink: the words. edge: the back cover.
  const COVERS = [
    { art: 'admin', paper: '#efe9dc', ink: '#1c1915', edge: '#cfc3b0' },
    { art: 'web', paper: '#54442f', ink: '#f6efe2', edge: '#3a2f20' },
    { art: 'hybrid', paper: '#e0ad5c', ink: '#1c1915', edge: '#a9742c' },
  ];

  const stage = document.createElement('div');
  stage.className = 'books';
  stage.innerHTML =
    '<p class="bk-word" aria-hidden="true"><span></span></p><div class="bk-row"></div>' +
    '<div class="bk-side" hidden><button type="button" class="row-btn bk-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
  const word = stage.querySelector('.bk-word span');
  const row = stage.querySelector('.bk-row');
  const side = stage.querySelector('.bk-side');
  const shut = stage.querySelector('.bk-x');

  const books = items.map((li, i) => {
    const c = COVERS[i % COVERS.length];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bk';
    b.style.setProperty('--i', i - (items.length - 1) / 2);
    b.style.setProperty('--paper', c.paper);
    b.style.setProperty('--on', c.ink);
    b.style.setProperty('--edge', c.edge);
    b.innerHTML =
      '<span class="bk-3d"><i class="bk-back"></i><i class="bk-leaf"></i><i class="bk-leaf"></i><i class="bk-leaf"></i><i class="bk-leaf"></i>' +
      `<span class="bk-cover"><img src="images/books/${c.art}.webp" alt="" width="720" height="1013" loading="lazy" decoding="async" /><b lang="en"></b><small></small></span></span>`;
    b.querySelector('b').textContent = li.querySelector('h3').textContent.trim();
    row.append(b);
    // What shows beside the open book: the name, the term and the lessons.
    const page = document.createElement('div');
    page.className = 'bk-page';
    page.hidden = true;
    page.append(li.querySelector('h3'), li.querySelector('.term'), ...li.querySelectorAll('.lessons-h, .lessons'));
    page.querySelector('h3').tabIndex = -1;
    page.querySelectorAll('.lessons li').forEach((x, k) => x.style.setProperty('--k', k));
    side.append(page);
    return { b, page, id: li.id, term: page.querySelector('.term'), small: b.querySelector('small') };
  });

  let open = -1, point = Math.floor(items.length / 2);
  // The large word behind: the year of the book you point at ("Year 1").
  const year = (k) => {
    const t = books[k].term.textContent.trim();
    return t.split(lang() === 'km' ? ' ' : ',')[0];
  };
  function say(k) {
    point = k;
    const t = year(k);
    if (word.textContent === t) return;
    word.textContent = t;
    if (!reduce && word.animate) word.animate([{ opacity: 0, transform: 'translateY(.18em)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  function words() {
    books.forEach((o) => {
      o.small.textContent = o.term.textContent.trim();
      o.b.setAttribute('aria-label', o.page.querySelector('h3').textContent.trim() + ', ' + o.small.textContent);
    });
    shut.setAttribute('aria-label', lang() === 'km' ? KM['hd.close'] : 'Close');
    word.textContent = year(point);
  }
  function show(k) {
    open = k;
    nvHash(books[k].id);
    side.hidden = false;
    stage.classList.add('is-open');
    books.forEach((o, i) => {
      o.b.classList.toggle('chosen', i === k);
      o.b.setAttribute('aria-expanded', i === k);
      o.b.tabIndex = i === k ? 0 : -1;
      o.page.hidden = i !== k;
    });
    books[k].page.querySelector('h3').focus({ preventScroll: true });
    // On a phone the lessons sit under the book: bring both into view.
    const r = stage.getBoundingClientRect();
    if (r.top < 70 || r.top > innerHeight * 0.4) scrollBy({ top: r.top - 90, behavior: reduce ? 'auto' : 'smooth' });
  }
  function hide() {
    const k = open;
    if (k < 0) return;
    open = -1;
    side.hidden = true;
    stage.classList.remove('is-open');
    books.forEach((o) => {
      o.b.classList.remove('chosen');
      o.b.setAttribute('aria-expanded', 'false');
      o.b.tabIndex = 0;
    });
    books[k].b.focus({ preventScroll: true });
    nvHash('teaching');
  }
  books.forEach((o, i) => {
    o.b.setAttribute('aria-expanded', 'false');
    o.b.onclick = () => (open === i ? hide() : show(i));
    o.b.addEventListener('pointerenter', () => open < 0 && say(i));
    o.b.addEventListener('focus', () => open < 0 && say(i));
  });
  shut.onclick = hide;
  stage.addEventListener('keydown', (e) => e.key === 'Escape' && hide());

  list.before(stage);
  list.classList.add('has-books');
  words();
  // A link to one class (#web-app-development) opens its book.
  function visit() {
    const k = books.findIndex((o) => o.id === location.hash.slice(1));
    if (k < 0 || k === open) return;
    document.getElementById('teaching').scrollIntoView({ behavior: 'instant' });
    show(k);
  }
  addEventListener('hashchange', visit);
  if (document.readyState === 'complete') visit();
  else addEventListener('load', visit, { once: true });
  new MutationObserver(words).observe(root, { attributeFilter: ['lang'] });
})();
