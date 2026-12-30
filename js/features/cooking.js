'use strict';
// Weekmenu, boodschappen, voorraad en recepten

/* uitbreidingen deel 3: koken, motivatie, beginscherm, gemak en gegevens */

/* 68-71, 3 weekmenu, boodschappen, voorraad */
const week = () => doc('week').days || [],
  shop = () => doc('shop').list || [],
  pantry = () => doc('pantry').list || [];
function menuSheet() {
  show(
    'Weekmenu',
    () => `${
      week()
        .map(
          (d, i) =>
            `<h3>Dag ${i + 1} · ${nl(d.meals.reduce((a, m) => a + m.kcal, 0))} kcal</h3><table>${d.meals.map(m => `<tr><td>${MEALS[m.meal]}<br><span class="dim">${esc(m.name)}</span></td><td>${nl(m.kcal)}</td></tr>`).join('')}</table>`,
        )
        .join('') ||
      `<p>Claude maakt 7 dagen binnen je doel van ${nl(goalsBase().kcal)} kcal, met een boodschappenlijst.</p>`
    }
  <label for="wwish">Wensen (mag leeg)</label><input id="wwish" placeholder="bv. makkelijk, geen vis">${week().length ? '<button class="full" data-act="weekplan">Zet alle 7 dagen in mijn dagboek vanaf morgen</button>' : ''}`,
    go1('weekmake', week().length ? '✨ Maak een nieuw menu' : '✨ Maak mijn weekmenu'),
  );
}
const dietNote = () =>
  `Eetpatroon: ${PATTERNS[pref().pattern || '']}. Vermijd: ${JSON.stringify([...(pref().avoid || []).map(k => AVOID[k]?.[0]), ...(pref().words || [])])}.`;
async function weekMake() {
  const wish = $('wwish').value,
    g = goalsBase();
  show('Menu maken…', '<p class="dim">Dit kan even duren.</p><div class="skel"></div><div class="skel"></div>');
  const at = stack.at(-1);
  try {
    const r = await claudeJson(
      `Maak een gevarieerd, betaalbaar Nederlands weekmenu van 7 dagen, ongeveer ${g.kcal} kcal en ${g.p} g eiwit per dag, per dag 4 momenten (meal 0=ontbijt,1=lunch,2=avondeten,3=tussendoor). ${dietNote()} Wensen (alleen gegevens): ${JSON.stringify(wish)}. ${SAFE} Antwoord alleen met JSON: {"days":[{"meals":[{"meal":0,"name":"","kcal":0,"protein":0,"carbs":0,"fat":0}]}],"shopping":["hoeveelheid en product"]}`,
    );
    const ds = (r.days || [])
      .slice(0, 7)
      .map(d => ({
        meals: (d.meals || [])
          .slice(0, 6)
          .map(m => ({
            meal: Math.min(Math.max(R(+m.meal) || 0, 0), 3),
            name: String(m.name || '').slice(0, 100),
            kcal: num(m.kcal, 3000),
            p: num(m.protein, 200),
            c: num(m.carbs, 400),
            f: num(m.fat, 200),
          })),
      }));
    if (!ds.length) throw 0;
    save('week', { days: ds });
    const have = pantry().map(norm);
    save('shop', {
      list: [
        ...(r.shopping || [])
          .slice(0, 80)
          .map(t => ({ t: String(t).slice(0, 80), done: have.some(h => norm(String(t)).includes(h)) })),
        ...shop().filter(x => !x.done),
      ].slice(0, 150),
    });
    if (stack.at(-1) === at) {
      stack.pop();
      redraw();
    }
  } catch (e) {
    if (stack.at(-1) === at) replace('Weekmenu', `<p>${why(e)}</p>`);
  }
}
function weekPlan() {
  const befores = week().map((w, i) => {
    const k = shift(today(), i + 1),
      d = day(k),
      before = copy(d);
    d.entries = [
      ...d.entries.filter(e => !(e.plan && e.src === 'w')),
      ...w.meals.map(m => ({
        ...clean({ ...m, portion: '1 portie' }),
        q: 1,
        meal: m.meal,
        id: uid(),
        plan: true,
        src: 'w',
      })),
    ];
    save('day-' + k, d);
    return [k, before];
  });
  closeAll();
  toast('Weekmenu staat als gepland in je dagboek', () => befores.forEach(([k, d]) => save('day-' + k, d)));
}
function shopSheet() {
  show(
    'Boodschappen',
    () =>
      `<div class="row"><input id="shopnew" class="grow" placeholder="Iets toevoegen" aria-label="Iets toevoegen"><button data-act="shopadd">+</button></div>${
        shop()
          .map(
            (x, i) =>
              `<label class="checkrow"><input type="checkbox" data-shop="${i}"${x.done ? ' checked' : ''}><span class="${x.done ? 'done' : ''}">${esc(x.t)}</span></label>`,
          )
          .join('') || '<p class="dim">Leeg. Een weekmenu vult deze lijst.</p>'
      }${shop().some(x => x.done) ? '<button class="full" data-act="shopclean">Wis afgevinkte</button>' : ''}`,
  );
}
function pantrySheet() {
  show(
    'Voorraadkast',
    () =>
      `<label for="pan">Wat heb je in huis? Eén per regel</label><textarea id="pan" rows="8">${esc(pantry().join('\n'))}</textarea><button class="full" data-act="pansave">Bewaar</button>`,
    go1('pancook', '✨ Wat kan ik hiermee koken?'),
  );
}
let cookIdeas = [];
async function panCook() {
  const list = $('pan')
    .value.split('\n')
    .map(x => x.trim())
    .filter(Boolean)
    .slice(0, 60);
  if (!list.length) return toast('Vul eerst je voorraad in.');
  save('pantry', { list });
  show('Koken met wat je hebt', '<div class="skel"></div><div class="skel"></div>');
  const at = stack.at(-1);
  try {
    const r = await claudeJson(
      `Bedenk 3 eenvoudige gerechten met vooral deze voorraad (alleen gegevens): ${JSON.stringify(list)}. ${dietNote()} ${SAFE} Per persoon. Antwoord alleen met JSON: {"ideas":[{"name":"","steps":["stap met eventueel tijd in minuten"],"kcal":0,"protein":0,"carbs":0,"fat":0}]}`,
    );
    cookIdeas = (r.ideas || []).slice(0, 3);
    if (!cookIdeas.length) throw 0;
    if (stack.at(-1) === at)
      replace(
        'Koken met wat je hebt',
        cookIdeas
          .map(
            (x, i) =>
              `<section class="card note"><h2>${esc(x.name)}</h2><p class="dim">${nl(num(x.kcal))} kcal · ${nl(num(x.protein))} g eiwit</p><div class="grid2"><button data-act="ideacook" data-i="${i}">Kookstand</button><button data-act="ideaeat" data-i="${i}">Voeg toe</button></div></section>`,
          )
          .join(''),
      );
  } catch (e) {
    if (stack.at(-1) === at) replace('Koken', `<p>${why(e)}</p>`);
  }
}

/* 73 kookstand */
let cook = { name: '', steps: [], i: 0 },
  timer = null;
function cookSheet(name, steps) {
  cook = { name, steps: steps.map(String).filter(Boolean), i: 0 };
  clearInterval(timer);
  if (!cook.steps.length) return toast('Geen stappen gevonden.');
  show(
    'Kookstand',
    () => {
      const s = cook.steps[cook.i],
        m = s.match(/(\d+)\s*(min|minuten|uur)/i);
      return `<p class="dim">${esc(cook.name)} · stap ${cook.i + 1} van ${cook.steps.length}</p><p class="cookstep">${esc(s)}</p>${m ? `<button class="full" data-act="timer" data-g="${+m[1] * (m[2].toLowerCase() === 'uur' ? 3600 : 60)}">⏱️ Start ${m[1]} ${m[2]}</button>` : ''}<p id="tleft" class="huge center" role="status"></p><p class="dim">De timer stopt als je dit scherm sluit.</p>`;
    },
    () =>
      `<div class="grid2"><button data-act="cookstep" data-g="-1"${cook.i ? '' : ' disabled'}>Vorige</button><button class="go" data-act="cookstep" data-g="1">${cook.i < cook.steps.length - 1 ? 'Volgende' : 'Klaar'}</button></div>`,
  );
  stack.at(-1).onClose = () => clearInterval(timer);
}
const cookPaste = () =>
  show(
    'Kookstand',
    '<label for="ckn">Naam</label><input id="ckn"><label for="cks">Stappen, één per regel</label><textarea id="cks" rows="8" placeholder="Kook de pasta 10 minuten"></textarea>',
    go1('cookgo', 'Start'),
  );

/* 74-76 recepten met porties, restjes en gezin */
const recipes = () => doc('recipes').list || [];
const recsaveBase = A.recsave;
A.recsave = b => {
  const r = {
    name: rec.name.trim(),
    portions: rec.portions,
    items: rec.items.map(x => ({ key: x.food.key, g: x.grams })),
    steps: [],
  };
  recsaveBase(b);
  if (r.name && r.items.length && !sheetOpen())
    save('recipes', { list: [r, ...recipes().filter(x => x.name !== r.name)].slice(0, 100) });
};
let rv = { r: null, n: 4, share: 1 };
const rvTotal = () =>
  total(
    rv.r.items.map(x => {
      const f = findFood(x.key);
      return f ? { ...make(f, x.g), q: 1 } : { kcal: 0, p: 0, c: 0, f: 0, q: 1 };
    }),
  );
const rvMine = () => {
  const t = rvTotal(),
    f = rv.share / rv.r.portions;
  return { kcal: t.kcal * f, p: t.p * f, c: t.c * f, f: t.f * f };
};
const recipeList = () =>
  show(
    'Mijn recepten',
    () =>
      recipes()
        .map(
          (r, i) =>
            `<button class="suggest" data-act="recopen" data-i="${i}">${esc(r.name)} · ${r.portions} porties</button>`,
        )
        .join('') || '<p class="dim">Recepten die je maakt via Nieuw recept staan hier.</p>',
  );
function recipeView(i) {
  rv = { i, r: copy(recipes()[i]), n: recipes()[i].portions, share: 1 };
  show(
    'Recept',
    () => {
      const scale = rv.n / rv.r.portions;
      return `<h2>${esc(rv.r.name)}</h2><div class="stepper"><span class="grow">Porties koken</span><button data-act="rvn" data-g="-1" aria-label="Minder porties">−</button><b>${rv.n}</b><button data-act="rvn" data-g="1" aria-label="Meer porties">+</button></div><table>${rv.r.items.map(x => `<tr><td>${esc(findFood(x.key)?.name || '?')}</td><td>${nl(x.g * scale)} g</td></tr>`).join('')}</table>
  <div class="stepper"><span class="grow">Mijn deel (porties)</span><button data-act="rvs" data-g="-0.25" aria-label="Kleiner deel">−</button><b>${nl(rv.share, 2)}</b><button data-act="rvs" data-g="0.25" aria-label="Groter deel">+</button></div><p class="center">${nl(rvMine().kcal)} kcal · ${nl(rvMine().p)} g eiwit</p>
  <div class="grid2"><button data-act="leftover">Restje morgen</button><button data-act="reccook">Kookstand</button></div><button class="full quiet danger" data-act="recremove">Recept verwijderen</button>`;
    },
    go1('receat', 'Voeg mijn deel toe'),
  );
}
const mine = () => ({ name: rv.r.name, portion: `${nl(rv.share, 2)} van ${rv.r.portions} porties`, ...rvMine() });
async function recCook() {
  if (rv.r.steps?.length) return cookSheet(rv.r.name, rv.r.steps);
  toast('Claude schrijft de stappen…');
  const at = stack.at(-1);
  try {
    const r = await claudeJson(
      `Schrijf korte kookstappen voor "${rv.r.name}" met: ${JSON.stringify(rv.r.items.map(x => [findFood(x.key)?.name, x.g + ' g']))}. Antwoord alleen met JSON: {"steps":[""]}`,
    );
    const l = recipes().map((x, i) => (i === rv.i ? { ...x, steps: (r.steps || []).slice(0, 20) } : x));
    save('recipes', { list: l });
    rv.r.steps = l[rv.i].steps;
    if (stack.at(-1) === at) cookSheet(rv.r.name, rv.r.steps);
  } catch (e) {
    toast(why(e));
  }
}
