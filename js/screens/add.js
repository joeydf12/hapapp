'use strict';
// Scherm: eten toevoegen

/* ---------- toevoegen ---------- */
function openAdd(m) {
  meal = m ?? nowMeal();
  addTab = 'recent';
  query = '';
  added = 0;
  group = -1;
  limit = 40;
  stack = [];
  show(
    'Toevoegen',
    () => `<div class="searchbox">${ic('search', 20)}<input id="q" type="search" placeholder="Zoek een product…" aria-label="Zoek een product" autocomplete="off" enterkeyhint="search" value="${esc(query)}"></div>
  <div class="tiles"><button data-act="photo">${ic('camera', 26)}Foto</button><button data-act="type">${ic('mic', 26)}Typ/zeg</button><button data-act="scan">${ic('code', 26)}Barcode</button><button data-act="quick">${ic('bolt', 26)}Snel kcal</button></div>
  ${mealChips()}<div class="utabs">${[
    ['recent', 'Recent'],
    ['often', 'Vaak'],
    ['fav', 'Favorieten'],
    ['own', 'Mijn producten'],
  ]
    .map(([k, n]) => `<button class="${addTab === k ? 'on' : ''}" data-act="addtab" data-k="${k}">${n}</button>`)
    .join('')}</div>
  <select id="grp" aria-label="Productgroep">${opt(-1, 'Alle productgroepen', group)}${GROUPS.map((g, i) => opt(i, g, group)).join('')}</select><div id="res"></div>`,
    () =>
      `<button class="go" style="width:100%" data-act="done">${added ? `Klaar · ${added} toegevoegd` : 'Klaar'}</button>`,
    drawResults,
  );
}
function drawResults() {
  if (!$('res')) return;
  /* tijdens het zoeken alle ruimte voor de resultaten */
  $('sbody').classList.toggle('searching', !!query.trim());
  let empty = '',
    more = false;
  if (group >= 0 && !query.trim()) {
    const all = NEVO.filter(f => f.group === group);
    rows = all.slice(0, limit).map(food => ({ food }));
    more = all.length > limit;
  } else if (query.trim()) {
    const q = norm(query.trim()),
      seen = history()
        .filter(h => norm(h.item.name).includes(q))
        .slice(0, 5),
      names = new Set(seen.map(h => h.item.name));
    const all = search(query).filter(
      x => !names.has((x.food || x.item).name) && (group < 0 || x.food?.group === group),
    );
    rows = [...seen.map(h => ({ item: h.item, note: 'eerder gegeten' })), ...all.slice(0, limit)];
    more = all.length > limit;
  } else if (addTab === 'recent') {
    rows = history()
      .slice(0, 30)
      .map(h => ({ item: h.item }));
    empty = 'Wat je invult verschijnt hier, zodat je het de volgende keer met één tik toevoegt.';
  } else if (addTab === 'often') {
    rows = history()
      .filter(h => h.n > 1)
      .sort((a, b) => b.here - a.here || b.n - a.n)
      .slice(0, 30)
      .map(h => ({ item: h.item, note: h.n + '× gegeten' }));
    empty = 'Producten die je vaker eet komen hier.';
  } else if (addTab === 'fav') {
    rows = favs().map(f => ({ fav: f }));
    empty = 'Tik op ★ bij een product of maaltijd om het hier te bewaren.';
  } else {
    rows = (doc('own').list || []).map(item => ({ item }));
    empty = 'Eigen producten, etiketten en recepten staan hier.';
  }
  $('res').innerHTML =
    rows
      .map((r, i) => {
        let name, sub, kcal;
        if (r.food) {
          name = r.food.name;
          const u = r.food.ml ? 'ml' : 'g',
            mine = myGrams(r.food);
          sub =
            (mine ? `jouw portie: ${nl(mine)} ${u}` : `1 ${r.food.unit} (${r.food.ug} ${u})`) +
            ` · ${r.food.src === 'NEVO' ? 'NEVO' : r.food.src === 'Schatting' ? 'schatting' : 'portielijst'}`;
          kcal = (r.food.per.kcal * (mine || r.food.ug)) / 100;
        } else if (r.fav) {
          name = r.fav.name;
          sub = r.fav.items.length > 1 ? r.fav.items.length + ' onderdelen' : r.fav.items[0].portion;
          kcal = total(r.fav.items).kcal;
        } else {
          name = r.item.name;
          sub =
            (r.item.q && r.item.q !== 1 ? nl(r.item.q, 2) + ' × ' : '') +
            r.item.portion +
            (r.note ? ' · ' + r.note : r.src ? ' · ' + r.src : '');
          kcal = r.item.kcal * (r.item.q || 1);
        }
        return `<div class="item res">${pic(name, r.food?.key || r.item?.ref || r.fav?.items[0]?.ref)}<button class="name" data-act="open" data-i="${i}"><span><b>${esc(name)}</b></span><span class="dim">${esc(sub)}</span><span>${nl(kcal)} kcal ${badges(r.food)}</span></button><button class="plus go" data-act="plus" data-i="${i}" aria-label="Voeg ${esc(name)} toe">+</button></div>`;
      })
      .join('') ||
    `<p class="dim center">${query.trim() ? 'Niets gevonden. Probeer een korter woord of voeg het zelf toe.' : empty}</p>`;
  if (more) $('res').innerHTML += '<button class="full" data-act="more">Toon meer resultaten</button>';
  if (query.trim())
    $('res').innerHTML +=
      `<div class="grid2" style="margin-top:12px"><button class="ai" data-act="askq">✨ Laat Claude schatten</button><button data-act="ownform">Zelf toevoegen</button></div>`;
}
