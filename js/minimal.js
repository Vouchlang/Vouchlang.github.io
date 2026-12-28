// The Minimal theme's project gallery. Each project is a quiet tile with its name
// and picture; choosing one opens the whole card in the window (#pjDlg).
// The Modern theme does not use this file (js/orbit.js does the same job there).

{
  const dialog = document.getElementById('pjDlg');
  const list = document.querySelector('.pj-list');

  if (document.documentElement.dataset.look === 'minimal' && dialog.showModal) {
    const cards = [...list.children];
    const body = dialog.querySelector('.pj-dlg-body');
    let now = -1,
      stand = null; // a still copy that keeps the tile's place while its card is in the window

    cards.forEach((card, i) => {
      const title = card.querySelector('h3');
      title.id = 'pjTitle' + i;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pj-open';
      b.setAttribute('aria-labelledby', title.id);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
      b.onclick = () => open(i);
      card.append(b);
      card.querySelector('.art').inert = true;
    });
    body.append(document.querySelector('#projects .note'));

    function putBack() {
      if (now < 0) return;
      cards[now].querySelector('.art').inert = true;
      stand.replaceWith(cards[now]);
      now = -1;
    }
    function open(i) {
      putBack();
      now = i;
      const card = cards[i];
      card.classList.add('on');
      stand = card.cloneNode(true);
      stand.inert = true;
      stand.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      card.replaceWith(stand);
      card.querySelector('.art').inert = false;
      body.prepend(card);
      dialog.setAttribute('aria-labelledby', 'pjTitle' + i);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    }
    const step = (d) => open((now + d + cards.length) % cards.length);
    document.getElementById('pjPrev').onclick = () => step(-1);
    document.getElementById('pjNext').onclick = () => step(1);
    document.getElementById('pjClose').onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
    dialog.addEventListener('close', () => {
      // Already open again with another project, or nothing to put back.
      if (dialog.open || now < 0) return;
      const card = cards[now];
      putBack();
      card.querySelector('.pj-open').focus({ preventScroll: true });
    });

    // The Helpdesk tile shows the dashboard, which says more than the sign-in screen.
    document.querySelector('.shot-tabs button:nth-child(2)').click();
  }
}
