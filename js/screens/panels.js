'use strict';
// Panelen en meldingen

/* ---------- panelen en melding ---------- */
const paintPlain = paint;
paint = function () {
  paintPlain();
  const s = stack.at(-1);
  $('sheet').classList.toggle('night', !!s?.dark);
  if (s) $('sback').innerHTML = ic(stack.length > 1 ? 'back' : 'x');
};
const addBare = add;
add = function (items, opts) {
  const ok = addBare(items, opts);
  const p = document.querySelector('.pop');
  if (ok && p) p.innerHTML = `<b>${esc(p.textContent)}</b><small>Goed bezig!</small>`;
  return ok;
};

document
  .querySelectorAll('.tabs [data-tab]')
  .forEach(
    b =>
      (b.querySelector('span').innerHTML = ic(
        { vandaag: 'book', inzicht: 'bars', gewicht: 'scale', ik: 'user' }[b.dataset.tab],
      )),
  );
