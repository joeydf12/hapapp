'use strict';
// Portie kiezen en regels aanpassen

/* portiescherm */
let sel = null;
/* aanpassen van een regel zonder productkoppeling */
function entrySheet(e) {
  sel = { entry: e, day: cur };
  show(
    'Aanpassen',
    `<h2>${esc(e.name)}</h2><p class="dim">${esc(e.portion)}</p>
  <label for="eq">Aantal porties</label><div class="row"><button data-act="qstep" data-g="-0.25" aria-label="Minder">−</button><input class="grow center" id="eq" inputmode="decimal" value="${e.q}"><button data-act="qstep" data-g="0.25" aria-label="Meer">+</button></div>
  ${field('en', 'Naam', 'text', e.name)}<div class="grid2"><div>${field('ek', 'kcal per portie', 'decimal', R(e.kcal))}</div><div>${field('ep', 'Eiwit (g)', 'decimal', R(e.p))}</div><div>${field('ec', 'Koolhydraten (g)', 'decimal', R(e.c))}</div><div>${field('ef', 'Vet (g)', 'decimal', R(e.f))}</div></div>
  <label for="em">Maaltijd</label><select id="em">${MEALS.map((m, i) => opt(i, m, e.meal)).join('')}</select><label for="ed">Datum</label><input id="ed" type="date" value="${cur}">
  <button class="full" data-act="favsel">${isFav(e.name) ? '★ Favoriet' : '☆ Maak favoriet'}</button><div class="grid2" style="margin-top:8px"><button data-act="dup">Nog een keer</button><button class="danger" data-act="delsel">Verwijder</button></div>`,
    '<button class="go" style="width:100%" data-act="savesel">Bewaar</button>',
  );
}
function moveEntry(updated) {
  const k = sel.day,
    nk = $('ed')?.value || k,
    a = day(k),
    before = copy(a);
  if (nk > today() || (nk === k && sel.entry.plan)) updated.plan = true;
  if (nk === k) {
    a.entries = a.entries.map(e => (e.id === updated.id ? updated : e));
    return save('day-' + k, a);
  }
  const b = day(nk);
  b.entries = [...b.entries, updated];
  a.entries = a.entries.filter(e => e.id !== updated.id);
  const ok = save('day-' + nk, b) && save('day-' + k, a);
  if (ok)
    toast('Verplaatst naar ' + label(nk).toLowerCase(), () => {
      const c = day(nk);
      c.entries = c.entries.filter(e => e.id !== updated.id);
      save('day-' + nk, c);
      save('day-' + k, before);
    });
  return ok;
}
