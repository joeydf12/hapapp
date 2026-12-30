'use strict';
// Voedingsstoffen

/* ---------- inzichten ---------- */
const VEG =
    /\b(sla|tomaat|komkommer|paprika|wortel|broccoli|bloemkool|spinazie|sperziebonen|courgette|ui|prei|champignon|groente|spruit|boerenkool|andijvie|witlof|rauwkost|mais|doperwt)/i,
  FRUIT =
    /^(appel|peer|banaan|sinaasappel|mandarijn|kiwi|aardbei|druif|druiven|mango|ananas|meloen|framboos|blauwe bes|perzik|nectarine|pruim|kers|fruit)(?!moes|sap|taart|stroop|flap)/i;
const DRINK =
  /koffie|thee\b|cappuccino|latte|espresso|sap\b|cola|frisdrank|limonade|melk\b|chocomel|smoothie|bier|pils|wijn|drink|ice tea|cocktail|borrel/i;
const NUT = ['fib', 'sug', 'sat', 'salt', 'ca', 'fe', 'mg', 'k', 'zn', 'vd', 'b12', 'vc', 'fol'];
let byKey = null,
  byCount = 0;
const foodByKey = ref => {
  if (!byKey || byCount !== NEVO.length + PORT.length) {
    byKey = new Map([...PORT, ...NEVO].map(f => [f.key, f]));
    byCount = NEVO.length + PORT.length;
  }
  return byKey.get(ref);
};
function extras(entries) {
  const o = { veg: 0, fruit: 0, drink: 0, all: 0, known: 0 };
  NUT.forEach(k => (o[k] = 0));
  for (const e of entries) {
    if (e.plan) continue;
    const kcal = e.kcal * e.q,
      f = foodByKey(e.ref),
      grams = (e.g || 0) * e.q,
      group = f?.group != null ? GROUPS[f.group] : '';
    o.all += kcal;
    if (group.includes('dranken') || / ml\)?$/.test(e.portion) || DRINK.test(e.name)) o.drink += kcal;
    if (grams) {
      if (group === 'Groente' || (!group && VEG.test(e.name))) o.veg += grams;
      else if (group === 'Fruit' || (!group && FRUIT.test(e.name))) o.fruit += grams;
    }
    if (f?.src === 'NEVO' && grams) {
      o.known += kcal;
      for (const k of NUT) o[k] += ((f.per[k] || 0) * grams) / 100;
    }
  }
  return o;
}
function extraInsight(days, used, g) {
  const avg = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0),
    list = used.map(x => extras(day(x.k).entries)),
    av = k => avg(list.map(x => x[k]));
  const we = used.filter(x => [0, 6].includes(date(x.k).getDay())),
    wd = used.filter(x => ![0, 6].includes(date(x.k).getDay()));
  const col = (a, f) => (a.length ? nl(avg(a.map(f))) : '–');
  const pmax = Math.max(g.p * 1.2, ...days.map(x => x.t.p), 1);
  const cover = av('all') ? R((av('known') / av('all')) * 100) : 0;
  const row = (n, v, ref, unit, d = 0) =>
    `<tr><td>${n}<br><span class="dim">${ref}</span></td><td>${nl(v, d)} ${unit}</td></tr>`;
  const sumTxt = doc('prefs').summary;
  return `<section class="card ai"><h2>Weekoverzicht in gewone taal</h2>${sumTxt ? `<p>${esc(sumTxt.text)}</p><p class="dim">Gemaakt ${label(sumTxt.d).toLowerCase()}</p>` : '<p class="dim">Claude kijkt naar je laatste 7 dagen.</p>'}<button class="full" data-act="weeksum" id="weeksum">✨ ${sumTxt ? 'Opnieuw maken' : 'Maak overzicht'}</button></section>
  <section class="card"><h2>Werkdag en weekend</h2><table><tr><td></td><td>Werkdag · Weekend</td></tr><tr><td>kcal</td><td>${col(wd, x => x.t.kcal)} · ${col(we, x => x.t.kcal)}</td></tr><tr><td>eiwit (g)</td><td>${col(wd, x => x.t.p)} · ${col(we, x => x.t.p)}</td></tr><tr><td>vet (g)</td><td>${col(wd, x => x.t.f)} · ${col(we, x => x.t.f)}</td></tr></table></section>
  <section class="card"><h2>Eiwit per dag</h2><div class="cols">${days.map(x => `<div data-act="opendag" data-k="${x.k}" style="height:${(x.t.p / pmax) * 100}%" title="${label(x.k)}: ${R(x.t.p)} g"></div>`).join('')}<hr style="bottom:${(g.p / pmax) * 100}%"></div><p class="dim">Stippellijn: ${g.p} g per dag.</p></section>
  <section class="card"><h2>Voeding per dag</h2><table>${row('Vezels', av('fib'), 'richtlijn 30 g of meer', 'g')}${row('Suikers', av('sug'), 'alle suikers, ook uit fruit en melk', 'g')}${row('Verzadigd vet', av('sat'), `liefst onder ${R((g.kcal * 0.1) / 9)} g`, 'g')}${row('Zout', av('salt'), 'liefst onder 6 g', 'g', 1)}${row('Groente', av('veg'), 'advies 250 g', 'g')}${row('Fruit', av('fruit'), 'advies 200 g', 'g')}${row('Uit drinken', av('drink'), 'deel van je kcal', 'kcal')}</table>
  <details><summary>Vitamines en mineralen</summary><table>${[
    ['Calcium', 'ca', 800, 'mg'],
    ['IJzer', 'fe', 14, 'mg'],
    ['Magnesium', 'mg', 375, 'mg'],
    ['Kalium', 'k', 2000, 'mg'],
    ['Zink', 'zn', 10, 'mg'],
    ['Vitamine D', 'vd', 5, 'µg'],
    ['Vitamine B12', 'b12', 2.5, 'µg'],
    ['Vitamine C', 'vc', 80, 'mg'],
    ['Foliumzuur', 'fol', 200, 'µg'],
  ]
    .map(([n, k, r, u]) => row(n, av(k), `${R((av(k) / r) * 100)}% van de EU-referentie`, u, 1))
    .join('')}</table></details>
  <p class="dim">Vezels, suikers, vet, zout en vitamines komen alleen van NEVO-producten die je met grammen invulde: nu ${cover}% van je kcal. De echte waarden liggen dus meestal hoger.</p></section>
  <section class="card"><h2>Badges</h2><div class="grid4" style="margin-top:8px">${badgeList()
    .map(
      ([i, n, v, need]) =>
        `<div class="stat badge${v >= need ? '' : ' off'}"><b>${i}</b><span class="dim">${n}<br>${v >= need ? 'gehaald' : `${v}/${need}`}</span></div>`,
    )
    .join('')}</div></section>`;
}
