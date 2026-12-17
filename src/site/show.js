// The pictures of an opened project: one big, and a row of small ones to pick from. The last one is the drawing of the idea.
// Nothing is downloaded before its project, or the one next to it, is opened. Swipes are left alone: sideways they change the project (see kit.js)
import { $, $$, CALM, picture } from './kit.js';
import { P } from './facts.js';
const panels = $$('.panel');

// look(n): how the drawing of project n is drawn. redraw(): draws the big drawing again from nothing
export function gallery(look, redraw) {
  const load = (n) => {
    const e = panels[n];
    if (!e) return;
    $$('[data-src]', e).forEach((v) => {
      if (v.dataset.poster) v.poster = v.dataset.poster;
      v.src = v.dataset.src;
      v.removeAttribute('data-src');
    });
    const mini = $('.pick canvas', e);
    if (!mini || mini.width === 160) return;
    mini.width = 160;
    mini.height = 100;
    picture(mini.getContext('2d'), P[n].id, 14, 12, 132, 76, 1, { ...look(n), bare: true });
  };
  const label = (box, v) => {
    const b = $('.play', box);
    b.hidden = !v;
    if (v) b.textContent = v.paused ? 'Play' : 'Pause';
  };
  const turn = (box, i, quiet) => {
    const slides = $$('.slide', box);
    i = (i + slides.length) % slides.length;
    box.dataset.at = i;
    $('.track', box).style.transform = `translateX(${-100 * i}%)`;
    slides.forEach((s, k) => {
      s.ariaHidden = k === i ? null : 'true';
      const v = $('video', s);
      if (!v) return;
      if (k === i && !CALM) v.play().catch(() => label(box, v));
      else v.pause();
    });
    $$('.pick button', box).forEach((b, k) =>
      k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'),
    );
    $('.says', box).textContent = slides[i].dataset.says;
    label(box, $('video', slides[i]));
    if (!quiet && $('canvas', slides[i])) redraw();
  };
  panels.forEach((e) => {
    const box = $('.show', e);
    if (!box) return;
    $$('.pick button', box).forEach((b, k) => b.addEventListener('click', () => turn(box, k)));
    $('.stage', box).addEventListener('click', () => turn(box, +box.dataset.at + 1));
    $('.play', box).addEventListener('click', () => {
      const v = $$('.slide', box)[box.dataset.at].querySelector('video');
      v.paused ? v.play() : v.pause();
    });
    $$('video', box).forEach((v) =>
      ['play', 'pause'].forEach((t) =>
        v.addEventListener(t, () => $$('.slide', box)[box.dataset.at].contains(v) && label(box, v)),
      ),
    );
  });
  // project n was opened (-1: closed)
  return (n) => {
    panels.forEach((e, k) => k !== n && $$('video', e).forEach((v) => v.pause()));
    if (n < 0) return;
    load(n);
    const box = $('.show', panels[n]);
    if (box) turn(box, 0, true);
    for (const k of [n - 1, n + 1]) if (P[k]?.in === P[n].in) load(k);
  };
}
