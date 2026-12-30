'use strict';
// Porties en vergelijken

/* 12 rekenen in het gramveld */
function calcExpr(v) {
  const s = String(v).replace(/,/g, '.').replace(/[x×*]/gi, '*').replace(/\s/g, '');
  if (!/^\d+(\.\d+)?([*+\-]\d+(\.\d+)?)+$/.test(s)) return null;
  return s.split(/(?=[+\-])/).reduce((a, t) => a + t.split('*').reduce((m, x) => m * parseFloat(x), 1), 0);
}

/* 16-22 porties */
const COMPARE = [
  [10, 'een duimtop'],
  [30, 'een golfbal'],
  [60, 'een ei'],
  [100, 'een pak speelkaarten'],
  [150, 'een tennisbal'],
  [250, 'een volle kom'],
  [400, 'een vol bord'],
];
const COOK = [
  [/pasta|macaroni|spaghetti|penne/i, 2.3],
  [/rijst/i, 2.8],
  [/couscous|bulgur|quinoa/i, 2.6],
  [/linzen|bonen|kikkererwt/i, 2.4],
  [/vlees|kip|biefstuk|gehakt|filet|varken|rund/i, 0.75],
];
const portionsOf = key => doc('portions').map?.[key] || [];
function portionExtra() {
  const f = sel.food,
    u = f.ml ? 'ml' : 'g',
    mine = portionsOf(f.key),
    pl = doc('portions').tableware || {};
  const cook = COOK.find(c => c[0].test(f.name)),
    cooked = /gekookt|bereid|gebakken|gegrild|gebraden/i.test(f.name + ' ' + (f.raw || ''));
  const alt = lighter(f),
    sc = score(f);
  return `<div class="row wrap tagsrow">${sc ? `<span class="score s${sc}" title="Eigen benadering, niet de officiële Nutri-Score">Hap-score ${sc}</span>` : ''}${ultra(f) ? '<span class="pill">waarschijnlijk sterk bewerkt</span>' : ''}<span class="pill" id="compare"></span></div>
  <div class="wrapchips">${mine.map((m, i) => `<button data-act="grams" data-g="${m.g}">${esc(m.n)} · ${m.g} ${u}</button>`).join('')}${f.ml && pl.glass ? `<button data-act="grams" data-g="${pl.glass}">Mijn glas · ${pl.glass} ml</button>` : ''}${pl.bowl && /yoghurt|kwark|vla|soep|muesli|granola|havermout|cornflakes/i.test(f.name) ? `<button data-act="grams" data-g="${pl.bowl}">Mijn kom · ${pl.bowl} ${u}</button>` : ''}<button data-act="pname">＋ Bewaar als eigen portie</button></div>
  <details><summary>Meer rekenhulp</summary>
  ${cook && cooked ? `<label for="rawg">Ik woog het rauw (gram)</label><div class="row"><input id="rawg" class="grow" inputmode="decimal"><button data-act="rawgo" data-g="${cook[1]}">Reken om</button></div>` : ''}
  <label for="whole">Deel van een pan, taart of schaal: totaal in ${u}</label><input id="whole" inputmode="decimal" placeholder="bv. 1200"><div class="chips">${[
    [2, '½'],
    [3, '⅓'],
    [4, '¼'],
    [6, '⅙'],
    [8, '⅛'],
  ]
    .map(([n, l]) => `<button data-act="part" data-g="${n}">${l}</button>`)
    .join('')}</div></details>
  <details><summary>Lichter, mappen, foto en vergelijken</summary>
  ${alt.length ? '<h3>Lichtere keuzes (per 100)</h3>' + alt.map(a => `<button class="suggest" data-act="altfood" data-k="${esc(a.key)}">${esc(a.name)} · ${nl(a.per.kcal)} in plaats van ${nl(f.per.kcal)} kcal</button>`).join('') : '<p class="dim">Geen duidelijk lichtere variant gevonden.</p>'}
  <div class="grid2"><button data-act="tofolder">📁 In een map</button><button data-act="foodpic">${ownPics[f.name] ? 'Foto wissen' : '📷 Eigen foto'}</button></div><button class="full" data-act="comparefood">⚖️ Vergelijk met…</button></details>`;
}
const drawLiveBase = drawLive;
drawLive = () => {
  drawLiveBase();
  if (!sel?.food || !$('compare')) return;
  const c = COMPARE.reduce((a, b) => (Math.abs(b[0] - sel.grams) < Math.abs(a[0] - sel.grams) ? b : a));
  $('compare').textContent = '≈ ' + c[1];
};
const foodSheetBase = foodSheet;
foodSheet = (food, opts = {}) => {
  foodSheetBase(food, opts);
  const s = stack.at(-1),
    body = s.body;
  s.body = () =>
    (typeof body === 'function' ? body() : body)
      .replace(
        '<div class="grid2"><button data-act="favsel">',
        '<div id="pextra">' + portionExtra() + '</div><div class="grid2"><button data-act="favsel">',
      )
      .replace(
        '<div id="live"></div>',
        '<div id="live"></div>' +
          (warnings(food.name).length
            ? `<p class="warn">⚠️ Let op: ${esc(warnings(food.name).join(', '))} (op basis van de naam; controleer het etiket)</p>`
            : ''),
      )
      .replace('id="gr" inputmode="decimal"', 'id="gr" inputmode="text"');
  paint();
};
const redraw = () => {
  const b = $('sbody'),
    y = b.scrollTop;
  paint();
  b.scrollTop = y;
};
function compareSheet(a) {
  let q = '',
    b = null,
    hits = [];
  const rows = [
    ['kcal', 'kcal'],
    ['p', 'Eiwit (g)'],
    ['c', 'Koolh. (g)'],
    ['f', 'Vet (g)'],
    ['sug', 'Suikers (g)'],
    ['fib', 'Vezels (g)'],
    ['salt', 'Zout (g)'],
  ];
  show(
    'Vergelijken',
    () =>
      `<p class="dim">Per 100 g of ml</p><table><tr><td></td><td><b>${esc(a.name)}</b></td><td><b>${b ? esc(b.name) : '?'}</b></td></tr>${rows.map(([k, n]) => `<tr><td>${n}</td><td>${a.per[k] == null ? '–' : nl(a.per[k], 1)}</td><td>${!b || b.per[k] == null ? '–' : nl(b.per[k], 1)}</td></tr>`).join('')}<tr><td>Hap-score</td><td>${score(a)}</td><td>${b ? score(b) : '–'}</td></tr></table><label for="cmpq">Zoek het andere product</label><input id="cmpq" type="search"><div id="cmpres"></div>`,
    '',
    () => {
      $('cmpq').oninput = e => {
        q = e.target.value;
        hits = search(q)
          .filter(r => r.food)
          .slice(0, 6);
        $('cmpres').innerHTML = hits
          .map((r, i) => `<button class="suggest" data-i="${i}">${esc(r.food.name)}</button>`)
          .join('');
        $('cmpres')
          .querySelectorAll('button')
          .forEach(
            x =>
              (x.onclick = () => {
                b = hits[+x.dataset.i].food;
                paint();
              }),
          );
      };
    },
  );
}
