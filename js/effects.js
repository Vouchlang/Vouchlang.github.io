// Menu dock: the links swell near the pointer. Adapted from "Animated Top Dock"
// in ThreeUI Community (https://threeui.com), rewritten in plain JavaScript.
// The sliding button labels in css/style.css follow its "Sliding Text CTA".
// Mouse only, and off with reduced motion; the menu works the same without it.
//
// ThreeUI Community is MIT licensed. Copyright (c) 2026 Meng To
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Menu dock: each link gets --m (0..1), how close the pointer is, on a spring.
  function dock(menu) {
    const items = [...menu.children].map((el) => ({ el, v: 0, speed: 0, to: 0 }));
    let frame = 0;
    const step = () => {
      let moving = false;
      for (const i of items) {
        i.speed = (i.speed + (i.to - i.v) * 0.14) * 0.72;
        i.v += i.speed;
        if (Math.abs(i.to - i.v) < 0.002 && Math.abs(i.speed) < 0.002) {
          i.v = i.to;
          i.speed = 0;
        } else moving = true;
        i.el.style.setProperty('--m', Math.max(0, i.v).toFixed(3));
      }
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    menu.addEventListener('pointermove', (e) => {
      for (const i of items) {
        const r = i.el.getBoundingClientRect();
        const near = Math.min(1, Math.max(0, 1 - Math.abs(e.clientX - r.left - r.width / 2) / 110));
        i.to = near * near * (3 - 2 * near);
      }
      wake();
    });
    menu.addEventListener('pointerleave', () => {
      items.forEach((i) => (i.to = 0));
      wake();
    });
  }

  // Experience cards: they tilt towards the pointer and the foil moves with it.
  // The idea is ThreeUI's "Holo Card"; without a mouse the foil drifts slowly (CSS).
  function tilt(card) {
    const set = (k, v) => card.style.setProperty(k, v);
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect(),
        a = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
        b = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      card.classList.add('held');
      set('--shine-x', (a * 100).toFixed(1) + '%');
      set('--shine-y', (b * 100).toFixed(1) + '%');
      set('--ry', ((a - 0.5) * 13).toFixed(2) + 'deg');
      set('--rx', ((0.5 - b) * 11).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('held');
      ['--shine-x', '--shine-y', '--rx', '--ry'].forEach((k) => card.style.removeProperty(k));
    });
  }

  if (fine && !reduce) {
    dock(document.getElementById('menu'));
    document.querySelectorAll('.role').forEach(tilt);
  }
}
