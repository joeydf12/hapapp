'use strict';
// Formulieren, recepten en kennismaking

/* ---------- formulieren ---------- */
function quickSheet() {
  show(
    'Snel toevoegen',
    mealChips() +
      field('xk', 'kcal') +
      field('xn', 'Omschrijving (mag leeg)', 'text') +
      '<div class="grid3">' +
      [
        ['xp', 'Eiwit (g)'],
        ['xc', 'Koolh. (g)'],
        ['xf', 'Vet (g)'],
      ]
        .map(([i, l]) => `<div>${field(i, l)}</div>`)
        .join('') +
      '</div>',
    '<button class="go" style="width:100%" data-act="quicksave">Voeg toe</button>',
    () => $('xk').focus(),
  );
}
function ownForm(name = '', pre = {}) {
  show(
    'Eigen product',
    field('on', 'Naam', 'text', name) +
      field('ob', 'Merk (mag leeg)', 'text', pre.brand || '') +
      field('op', 'Portie, bv. 1 stuk (40 g)', 'text', pre.portion || '') +
      field('ok', 'kcal per portie', 'decimal', pre.kcal ? R(pre.kcal) : '') +
      '<div class="grid3">' +
      [
        ['oe', 'Eiwit (g)', 'p'],
        ['oc', 'Koolh. (g)', 'c'],
        ['of', 'Vet (g)', 'f'],
      ]
        .map(([i, l, k]) => `<div>${field(i, l, 'decimal', pre[k] ? R(pre[k] * 10) / 10 : '')}</div>`)
        .join('') +
      '</div>',
    '<button class="go" style="width:100%" data-act="ownsave">Bewaar en voeg toe</button>',
  );
}
const keepOwn = item =>
  save('own', { list: [clean(item), ...(doc('own').list || []).filter(o => o.name !== item.name)].slice(0, 500) });
let rec = { name: '', portions: 4, items: [] },
  recQ = '';
function recipeSheet() {
  show(
    'Nieuw recept',
    () => `${field('rn', 'Naam van het gerecht', 'text', rec.name)}${field('rp', 'Aantal porties', 'numeric', rec.portions)}
  <label for="rq">Ingrediënt zoeken</label><input id="rq" type="search" placeholder="bv. pasta, gehakt, tomaat" value="${esc(recQ)}" autocomplete="off"><div id="rres"></div><h3>In dit recept</h3><div id="ritems"></div>`,
    '<button class="go" style="width:100%" data-act="recsave" id="recsave"></button>',
    drawRecipe,
  );
}
let rhits = [];
function drawRecipe() {
  if (!$('ritems')) return;
  rhits = recQ.trim()
    ? search(recQ)
        .filter(r => r.food)
        .slice(0, 6)
    : [];
  $('rres').innerHTML = rhits
    .map(
      (r, i) =>
        `<div class="item"><button class="name" data-act="recadd" data-i="${i}"><span>${esc(r.food.name)}</span><span class="dim">${nl(r.food.per.kcal)} kcal per 100 ${r.food.ml ? 'ml' : 'g'}</span></button><span aria-hidden="true">+</span></div>`,
    )
    .join('');
  $('ritems').innerHTML =
    rec.items
      .map(
        (x, i) =>
          `<div class="item"><span class="grow">${esc(x.food.name)}</span><input style="width:84px" inputmode="decimal" data-rec="${i}" aria-label="Gram" value="${x.grams}"><span class="dim">g</span><button class="quiet" data-act="recdel" data-i="${i}" aria-label="Haal weg">✕</button></div>`,
      )
      .join('') || '<p class="dim">Nog geen ingrediënten.</p>';
  recTotal();
}
const recSum = () => total(rec.items.map(x => ({ ...make(x.food, x.grams), q: 1 / Math.max(rec.portions, 1) })));
function recTotal() {
  if ($('recsave')) $('recsave').textContent = `Bewaar · ${nl(recSum().kcal)} kcal per portie`;
}
function onboarding() {
  const g = doc('profile');
  show(
    'Jouw doel',
    `${cloudOn() && !cloudUid ? '<button class="full" data-act="account">☁️ Al een account? Log in en haal je gegevens op</button>' : ''}<p>Vijf vragen, dan rekent Hap een richtdoel voor je uit. Dit blijft in je eigen dagboek.</p>
  <label for="sex">Formule voor</label><select id="sex">${opt('v', 'Vrouw', g.sex)}${opt('m', 'Man', g.sex)}</select>
  <div class="grid3">${[
    ['age', 'Leeftijd'],
    ['cm', 'Lengte (cm)'],
    ['kg', 'Gewicht (kg)'],
  ]
    .map(([i, l]) => `<div>${field(i, l, 'decimal', g[i] ?? '')}</div>`)
    .join('')}</div>
  <label for="act">Hoe actief ben je?</label><select id="act">${opt(1.2, 'Vooral zitten', g.act)}${opt(1.375, 'Licht actief, 1 tot 3× sport', g.act || 1.375)}${opt(1.55, 'Actief, 3 tot 5× sport', g.act)}${opt(1.725, 'Zeer actief', g.act)}</select>
  <label for="aim">Doel</label><select id="aim">${opt(0, 'Op gewicht blijven of inzicht', g.aim)}${opt(-300, 'Rustig afvallen', g.aim ?? -300)}${opt(-500, 'Afvallen, ongeveer 0,5 kg per week', g.aim)}</select>
  <label for="water">Glazen water per dag</label><select id="water">${[6, 7, 8, 9, 10, 12].map(n => opt(n, n, g.water || 8)).join('')}</select>
  <label for="sp">Sportcalorieën bij je dagbudget optellen?</label><select id="sp">${opt('', 'Nee (aanrader, anders telt het vaak dubbel)', g.addSport ? '1' : '')}${opt('1', 'Ja', g.addSport ? '1' : '')}</select>
  <p id="perr" class="danger" role="alert"></p>`,
    '<button class="go" style="width:100%" data-act="calc">Bereken mijn doel</button><button class="quiet" style="width:100%" data-act="skip">Later</button>',
  );
}
const floorFor = s => (s === 'm' ? 1500 : 1200);
function calc() {
  const sex = $('sex').value,
    age = num($('age').value, 120),
    cm = num($('cm').value, 250),
    kg = num($('kg').value, 400),
    act = +$('act').value;
  let aim = +$('aim').value;
  if (!age || cm < 120 || kg < 30) {
    $('perr').textContent = 'Vul leeftijd, lengte in cm en gewicht in kg in.';
    return;
  }
  if (age < 18) {
    $('perr').textContent = 'Onder de 18 rekent Hap geen caloriedoel uit. Bespreek dit met je huisarts of een diëtist.';
    return;
  }
  let note = '';
  if (kg / (cm / 100) ** 2 < 18.5 && aim < 0) {
    aim = 0;
    note = 'Je gewicht is al laag, daarom geen doel om af te vallen. ';
  }
  const kcal = Math.max(
    R(((10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161)) * act + aim) / 10) * 10,
    floorFor(sex),
  );
  const p = R(Math.min(kg, 100) * (aim < 0 ? 1.4 : 1.2)),
    f = R((kcal * 0.3) / 9),
    c = R((kcal - p * 4 - f * 9) / 4);
  if (
    save('profile', {
      target: doc('profile').target || 0,
      sex,
      age,
      cm,
      kg,
      act,
      aim,
      addSport: !!$('sp').value,
      water: +$('water').value,
      kcal,
      p,
      f,
      c,
    })
  ) {
    if (!(doc('weights').list || []).length) save('weights', { list: [{ d: today(), kg }] });
    closeAll();
    // zonder inloggen staat dit alleen op dit apparaat: meteen aanbieden om het te bewaren
    if (cloudOn() && !cloudUid && sb)
      accountSheet('Log in of maak een account, dan hoef je deze gegevens niet nog eens in te vullen.');
    toast(note + `Je doel: ${nl(kcal)} kcal per dag`);
  }
}
