'use strict';
// Blokken in het dagboek

/* ---------- dagboekblokken ---------- */
const usual = () => {
  const m = nowMeal(),
    seen = new Map();
  for (let i = 1; i <= 14; i++)
    for (const e of day(shift(today(), -i)).entries)
      if (e.meal === m && !e.plan) {
        const v = seen.get(e.name) || { e, n: 0 };
        v.n++;
        seen.set(e.name, v);
      }
  return {
    m,
    items: [...seen.values()]
      .filter(v => v.n >= 3)
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map(v => v.e),
  };
};
function extraTop(d, g) {
  let h = '';
  const pr = doc('prefs'),
    w = doc('weights').list || [];
  if (pr.vacation)
    h += '<section class="card note">🏖️ Vakantiestand: je houdt bij zonder doel. Uitzetten kan bij Ik.</section>';
  if (cur === today()) {
    if (pr.remind !== false && w.length && (date(today()) - date(w.at(-1).d)) / 864e5 >= 7)
      h += '<button class="full" data-act="weigh">⚖️ Je woog je een week of langer niet. Wegen?</button>';
  }
  const planned = d.entries.filter(e => e.plan);
  if (planned.length)
    h += `<p class="dim center">Gepland: ${nl(total(planned.map(e => ({ ...e, plan: false }))).kcal)} kcal. Tik op ○ als je het hebt gegeten.</p>`;
  return h;
}
const DRINKS = {
  bier: ['Pils', 'flesje (330 ml)', 140],
  speciaal: ['Speciaalbier', 'flesje (330 ml)', 200],
  wijn: ['Wijn', 'glas (100 ml)', 80],
  sterk: ['Sterke drank', 'borrel (35 ml)', 80],
  cocktail: ['Cocktail', 'glas (200 ml)', 160],
};
const isAlc = e =>
  e.ref?.startsWith('a:') ||
  (/bier|pils|wijn|jenever|wodka|whisk|\brum\b|\bgin|likeur|prosecco|champagne|radler|mojito|spritz|cocktail/i.test(
    e.name,
  ) &&
    !/0[.,]0|alcoholvrij|azijn|saus|gist|worst/i.test(e.name));
const alcCount = k =>
  day(k)
    .entries.filter(e => !e.plan && isAlc(e))
    .reduce((a, e) => a + e.q, 0);
const weekKeys = (k = cur) => {
  const mon = shift(k, -((date(k).getDay() + 6) % 7));
  return [...Array(7)].map((_, i) => shift(mon, i));
};
function extraBottom(d) {
  const week = weekKeys().reduce((a, k) => a + alcCount(k), 0);
  const scale = (key, l, a, b) =>
    `<div class="row" style="margin-top:8px"><span style="width:58px">${l}</span>${[1, 2, 3, 4, 5].map(n => `<button class="grow${d[key] === n ? ' on' : ''}" data-act="feel" data-k="${key}" data-i="${n}" aria-label="${l} ${n} van 5">${n}</button>`).join('')}</div><div class="row dim"><span class="grow" style="padding-left:66px">${a}</span><span>${b}</span></div>`;
  let h = `<section class="card"><h2>🍺 Alcohol</h2><span class="dim">Vandaag ${nl(alcCount(cur), 1)} · deze week ${nl(week, 1)} glazen. Advies van de Gezondheidsraad: niet, of hooguit 1 per dag.</span><div class="chips" style="margin-top:8px">${Object.entries(
    DRINKS,
  )
    .map(([k, v]) => `<button data-act="drink" data-k="${k}">+ ${v[0]}</button>`)
    .join('')}</div></section>
  <section class="card"><h2>Hoe voelde je je?</h2>${scale('hunger', 'Honger', 'weinig', 'veel')}${scale('energy', 'Energie', 'laag', 'hoog')}</section>`;
  return h + goalCard();
}
