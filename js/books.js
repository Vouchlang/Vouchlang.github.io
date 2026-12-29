// Modern only: the classes as three standing books, after ThreeUI's "Bestsellers
// Book Showcase" (idea only). Point at one and it rises; click it and it turns
// aside with its cover ajar, and its lessons show next to it. The covers are our
// own drawings, not the real ones. Names, terms and lessons come from .courses in
// index.html; without this script that list shows as plain lines.
// To add a class, add it there and a cover to COVERS, in the same order.
(() => {
  const root = document.documentElement;
  const list = document.querySelector('.courses');
  if (root.dataset.look === 'minimal' || !list) return;
  const items = [...list.children];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lang = () => (root.lang === 'km' ? 'km' : 'en');

  // ---------- Covers: 270 by 380 ----------
  const times = (n, f) => [...Array(n)].map((_, k) => f(k)).join('');
  const ray = (cx, cy, r1, r2, a) => `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`;
  // A border with a lotus-petal corner, turned into all four corners.
  const frame = (ink, fill) => {
    const c = `<path d="M14 14h52c-4 14-14 20-26 20 2 5 1 10-6 6-1 13-7 23-20 26z" fill="${fill}"/><path d="M20 20c14 1 22 5 26 12M20 20c1 14 5 22 12 26M20 20l18 18" fill="none" stroke="${ink}" stroke-width="1.2"/><circle cx="41" cy="41" r="2.6" fill="${fill}"/>`;
    return `<rect x="9" y="9" width="252" height="362" rx="3" fill="none" stroke="${fill}" stroke-width="2"/><rect x="14" y="14" width="242" height="352" rx="2" fill="none" stroke="${fill}" stroke-width=".8"/>${c}<g transform="translate(270 0) scale(-1 1)">${c}</g><g transform="translate(0 380) scale(1 -1)">${c}</g><g transform="translate(270 380) scale(-1 -1)">${c}</g>`;
  };
  const COVERS = [
    // Computer for Administration: a screen with a page of writing, a table and a chart, over a keyboard
    {
      paper: '#ecdfc4', ink: '#43240f', edge: '#a5502a',
      art: `<g stroke="#a5502a" stroke-width="1" opacity=".5">${times(33, (k) => `<path d="${ray(135, 236, 88, k % 2 ? 128 : 142, Math.PI + (k / 32) * Math.PI)}"/>`)}</g>
      <path d="M62 262v-52a73 73 0 0 1 146 0v52z" fill="#a5502a"/><path d="M70 256v-46a65 65 0 0 1 130 0v46z" fill="#2c1a10"/><path d="M70 256v-46a65 65 0 0 1 130 0v46z" fill="none" stroke="#e7b565" stroke-width="1.2"/>
      <g fill="#ecdfc4"><rect x="84" y="196" width="44" height="54" rx="2"/><rect x="135" y="184" width="52" height="30" rx="2"/><rect x="135" y="220" width="52" height="30" rx="2"/></g>
      <path d="M90 205h24M90 212h32M90 219h32M90 226h28M90 233h32M90 240h18" stroke="#43240f" stroke-width="2"/>
      <path d="M135 194h52M135 204h52M152 184v30M170 184v30" stroke="#a5502a" stroke-width="1.2"/>
      <path d="M142 246v-8M151 246v-14M160 246v-10M169 246v-19M178 246v-23" stroke="#a5502a" stroke-width="5"/>
      <circle cx="135" cy="168" r="7" fill="#e7b565"/><path d="M135 164v8M131 168h8" stroke="#43240f" stroke-width="1.6"/>
      <path d="M124 262h22l4 12h-30z" fill="#43240f"/>
      <path d="M58 278h154l20 58H38z" fill="#43240f"/>
      <g fill="#ecdfc4">${times(4, (r) => times(11, (k) => {
        const y = 284 + r * 10.5, w = (154 + (y - 278) * 0.69 - 12) / 11, x = 135 - (w * 11) / 2 + k * w;
        return `<rect x="${(x + 1).toFixed(1)}" y="${y}" width="${(w - 2).toFixed(1)}" height="8" rx="1.6" fill="${(r * 5 + k) % 13 === 4 ? '#e7b565' : '#ecdfc4'}"/>`;
      }))}<rect x="98" y="326" width="74" height="7" rx="2"/></g>`,
    },
    // Web App Development I: a globe held between the brackets of a tag
    {
      paper: '#1f332b', ink: '#efe3c6', edge: '#cfa055', light: 1,
      art: `<g stroke="#cfa055" stroke-width="1" opacity=".55" fill="none">${times(7, (k) => `<path d="M${26 + k * 6} ${330 - k * 13}h${34 + k * 9}l14-14M${244 - k * 6} ${330 - k * 13}h-${34 + k * 9}l-14-14"/><circle cx="${26 + k * 6}" cy="${330 - k * 13}" r="2" fill="#cfa055"/><circle cx="${244 - k * 6}" cy="${330 - k * 13}" r="2" fill="#cfa055"/>`)}</g>
      <circle cx="135" cy="242" r="80" fill="#1f332b"/><circle cx="135" cy="242" r="76" fill="none" stroke="#cfa055" stroke-width="1.4"/><circle cx="135" cy="242" r="70" fill="none" stroke="#cfa055" stroke-width="5" stroke-dasharray="1.5 5.83"/>
      <circle cx="135" cy="242" r="58" fill="#efe3c6"/>
      <g fill="none" stroke="#1f332b" stroke-width="1.5"><circle cx="135" cy="242" r="58"/><ellipse cx="135" cy="242" rx="40" ry="58"/><ellipse cx="135" cy="242" rx="18" ry="58"/><path d="M77 242h116M84 214h102M84 270h102M101 194h68M101 290h68"/></g>
      <g stroke="#b5522c" stroke-width="9" fill="none" stroke-linecap="square" stroke-linejoin="miter"><path d="M112 218l-25 24 25 24M158 218l25 24-25 24"/><path d="M146 208l-22 68"/></g>
      <g fill="#cfa055">${times(4, (k) => `<path transform="rotate(${k * 90} 135 242)" d="M135 154l6 11-6 7-6-7z"/>`)}</g>`,
    },
    // Hybrid App Development: one sun and one palm, seen through two different phones
    {
      paper: '#b9532c', ink: '#fbefd6', edge: '#f3c778', light: 1,
      art: `<path d="M16 258c50-16 90 10 130-2s70-12 108-2v110H16z" fill="#8c3a1e"/><path d="M16 296c60-14 100 12 150 0s60-8 88-3v71H16z" fill="#6c2a16"/>
      ${times(6, (k) => `<path d="M16 ${308 + k * 10}c60-14 100 12 150 0s60-8 88-3" fill="none" stroke="#f3c778" stroke-opacity=".28"/>`)}
      <g id="bkp"><rect x="62" y="172" width="70" height="146" rx="13" fill="#23130c"/><rect x="138" y="172" width="70" height="146" rx="6" fill="#23130c"/></g>
      <clipPath id="bkc"><rect x="67" y="177" width="60" height="136" rx="9"/><rect x="143" y="177" width="60" height="136" rx="3"/></clipPath>
      <g clip-path="url(#bkc)"><rect x="60" y="170" width="150" height="150" fill="#fbe3b4"/><circle cx="135" cy="232" r="40" fill="#e98a3c"/><circle cx="135" cy="232" r="52" fill="none" stroke="#e98a3c" stroke-opacity=".5"/><circle cx="135" cy="232" r="64" fill="none" stroke="#e98a3c" stroke-opacity=".3"/>
      <path d="M60 272c40-8 60 6 90 0s40-4 60-2v60H60z" fill="#2f5b46"/><path d="M60 290c40-8 60 6 90 0s40-4 60-2v40H60z" fill="#1d3d30"/>
      <path d="M99 292c2-30 1-50-1-66M171 290c-1-24 0-34 1-44" stroke="#23130c" stroke-width="3.4" fill="none"/>
      <g stroke="#1d3d30" stroke-width="3" stroke-linecap="round">${times(13, (k) => `<path d="${ray(98, 226, 3, 23, Math.PI * 0.92 + (k / 12) * Math.PI * 1.16)}"/>`)}${times(11, (k) => `<path d="${ray(172, 246, 2, 16, Math.PI * 0.92 + (k / 10) * Math.PI * 1.16)}"/>`)}</g></g>
      <rect x="85" y="181" width="24" height="5" rx="2.5" fill="#23130c"/><circle cx="173" cy="184" r="2.6" fill="#23130c"/>
      <g fill="none" stroke="#fbefd6" stroke-width="1.8" stroke-linecap="round"><path d="M36 196c4-5 8-5 10 0 3-5 7-5 11 0M214 178c3-4 6-4 8 0 2-4 5-4 8 0M222 206c3-4 6-4 8 0 2-4 5-4 8 0"/></g>`,
    },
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
      `<span class="bk-cover"><svg viewBox="0 0 270 380" aria-hidden="true">${frame(c.light ? c.paper : c.ink, c.edge)}${c.art}</svg><b lang="en"></b><small></small></span></span>`;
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
    return { b, page, term: page.querySelector('.term'), small: b.querySelector('small') };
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
  new MutationObserver(words).observe(root, { attributeFilter: ['lang'] });
})();
