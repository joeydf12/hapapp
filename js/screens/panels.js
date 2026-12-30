'use strict';
// Panelen en meldingen

/* ---------- panelen en melding ---------- */
document
  .querySelectorAll('.tabs [data-tab]')
  .forEach(
    b =>
      (b.querySelector('span').innerHTML = ic(
        { vandaag: 'book', inzicht: 'bars', gewicht: 'scale', ik: 'user' }[b.dataset.tab],
      )),
  );
