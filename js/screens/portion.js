'use strict';
// Scherm: portie kiezen

/* ---------- portie ---------- */
function foodSheet(food, opts = {}) {
  const mine = (sel = {
    food,
    grams: opts.grams || myGrams(food) || food.ug,
    entry: opts.entry || null,
    meal: opts.entry ? opts.entry.meal : meal,
    day: cur,
  });
  const u = food.ml ? 'ml' : 'g',
    g = food.group == null ? '' : GROUPS[food.group],
    n = (food.name + ' ' + g).toLowerCase();
  const sizes = [
    ['Klein', 0.7, 22],
    ['Middel', 1, 30],
    ['Groot', 1.4, 40],
  ]
    .map(([t, f, s]) => {
      const v = R(food.ug * f);
      return `<button data-act="grams" data-g="${v}"><span class="sz">${pic(food.name, food.key, '', Math.round(s * 1.45))}</span><b>${t}</b><small>~ ${v} ${u}</small><small>${nl((food.per.kcal * v) / 100)} kcal</small></button>`;
    })
    .join('');
  const all = [
    ['✊', 'Vuist', 150, /pasta|rijst|aardappel|groente|fruit|couscous|puree|macaroni|spaghetti|sla/],
    ['✋', 'Handpalm', 100, /vlees|vis|kip|zalm|biefstuk|gehakt|filet|burger|schnitzel|tofu/],
    ['👍', 'Duim', 15, /kaas|boter|margarine|pindakaas|olie|saus|mayonaise/],
    ['🤲', 'Handvol', 30, /noot|noten|pinda|chips|rozijn|snoep|drop|cracker|muesli|granola/],
  ];
  const fit = all.filter(h => h[3].test(n)),
    hands = food.ml ? [] : fit.length ? fit : all;
  const stepper = (label, act, d, val) =>
    `<div class="stepper"><span class="grow">${label}</span><button data-act="${act}" data-g="${-d}" aria-label="${label} minder">−</button>${val}<button data-act="${act}" data-g="${d}" aria-label="${label} meer">+</button></div>`;
  show(
    opts.entry ? 'Aanpassen' : 'Portie kiezen',
    () => `<div class="foodhead">${pic(food.name, food.key, 'xl')}<div><h2>${esc(food.name)}</h2><div id="kc" class="huge sm"></div></div></div><p class="dim center">${esc(food.src === 'NEVO' ? 'NEVO · ' + g : food.src)} ${badges(food)}${food.raw && food.raw !== food.name ? '<br>NEVO-naam: ' + esc(food.raw) : ''}</p><div id="live"></div>${warningLine(food.name)}
  <div class="grid3 sizes">${sizes}</div>
  ${hands.length ? `<h3>Handmaten</h3><div class="hands">${hands.map(h => `<button data-act="grams" data-g="${h[2]}"><i>${h[0]}</i>${h[1]}<small>${h[2]} g</small></button>`).join('')}</div>` : ''}
  ${stepper(`Aantal <small>(${esc(food.unit)})</small>`, 'count', 0.5, '<b id="cnt"></b>')}
  ${stepper(u === 'ml' ? 'Milliliter' : 'Gram', 'step', 10, `<input id="gr" inputmode="text" aria-label="Aantal ${u}" value="${sel.grams}">`)}
  <input type="range" id="slide" aria-label="Hoeveelheid schuiven" min="0" max="${Math.max(R(food.ug * 3), R(sel.grams), 100)}" step="5">
  <p id="after" class="after" role="status"></p>
  <div id="pextra">${portionExtra()}</div><div class="grid2"><button data-act="favsel">${isFav(food.name) ? '★ Favoriet' : '☆ Favoriet'}</button><button data-act="clone">Kopieer als eigen product</button></div>
  <label for="em">Maaltijd</label><select id="em">${MEALS.map((m, i) => opt(i, m, sel.meal)).join('')}</select>
  ${opts.entry ? `<label for="ed">Datum</label><input id="ed" type="date" value="${cur}"><div class="grid2" style="margin-top:8px"><button data-act="dup">Nog een keer</button><button class="danger" data-act="delsel">Verwijder</button></div>` : ''}
  <p class="dim">De portiegrootte is een schatting van mij, niet van NEVO.</p>`,
    `<button class="go" style="width:100%" data-act="savesel">${opts.entry ? 'Bewaar' : 'Voeg toe'}</button>`,
    () => {
      sel = mine; /* na "terug" uit een ander product weer over dít product */
      drawLive();
    },
  );
}
const warningLine = name => {
  const w = warnings(name);
  return w.length
    ? `<p class="warn">⚠️ Let op: ${esc(w.join(', '))} (op basis van de naam; controleer het etiket)</p>`
    : '';
};
function drawLive() {
  if (!sel || !$('live')) return;
  $('slide').value = sel.grams;
  const x = sel.grams / 100,
    p = sel.food.per,
    v = (k, d = 0) => (p[k] == null ? '–' : nl(p[k] * x, d));
  $('kc').textContent = v('kcal') + ' kcal';
  $('cnt').textContent = nl(sel.grams / sel.food.ug, 1);
  $('live').innerHTML =
    `<p class="macroline">Eiwit ${v('p', 1)} g · KH ${v('c', 1)} g · Vet ${v('f', 1)} g${p.fib !== undefined ? `<br>Vezels ${v('fib', 1)} g · Suikers ${v('sug', 1)} g · Zout ${v('salt', 2)} g` : ''}</p>`;
  const g = goals(),
    d = day(),
    old = sel.entry ? sel.entry.kcal * sel.entry.q : 0,
    left = R(g.kcal + (g.addSport ? d.sport : 0) - total(d.entries).kcal + old - p.kcal * x);
  $('after').innerHTML =
    left < 0 ? `Daarna<b>${nl(-left)} kcal boven je doel</b>` : `Daarna nog<b>${nl(left)} kcal over</b>`;
  document.querySelectorAll('[data-act=grams]').forEach(b => b.classList.toggle('on', +b.dataset.g === sel.grams));
  if ($('compare'))
    $('compare').textContent =
      '≈ ' + COMPARE.reduce((a, b) => (Math.abs(b[0] - sel.grams) < Math.abs(a[0] - sel.grams) ? b : a))[1];
}
