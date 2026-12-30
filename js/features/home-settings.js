'use strict';
// Beginscherm en instellingen

/* 77-79, 81, 85-87 en beginscherm */
const BLOCKS = {
  ask: ['Typveld en snelknoppen', '.ask,.quick,.more1'],
  tiles: ['Maaltijdtegels', '.meals'],
  links: ['Snelkoppelingen van eerder', '.links'],
  alcohol: ['Alcohol', 'Alcohol'],
  feel: ['Honger en energie', 'Hoe voelde'],
  water: ['Water', 'Water'],
  move: ['Beweging', 'Beweging'],
};
const dayBase = viewDay;
viewDay = () => {
  const d = day(),
    g = goals(),
    p = pref(),
    now = cur === today();
  let top = '',
    low = '';
  if (now) {
    const t = together();
    if (t)
      top += `<div class="chips"><span class="dim">Vaak bij ${esc(t.last.name)}:</span>${t.items.map((e, i) => `<button data-act="together" data-i="${i}">+ ${esc(e.name)}</button>`).join('')}</div>`;
  }
  if ((p.quick || []).length)
    top += `<div class="chips">${p.quick.map((n, i) => `<button data-act="quickfav" data-i="${i}">⭐ ${esc(n)}</button>`).join('')}</div>`;
  top += `<div class="grid3 quick more1"><button data-act="tools">🧰 Meer</button><button data-act="multi">☑️ Selecteren</button><button data-act="daymood">📝 Mijn dag</button></div>`;
  if (p.weekBudget && !g.example) {
    const ks = weekKeys(),
      done = ks.filter(k => k <= cur && day(k).entries.length),
      used = done.reduce((a, k) => a + total(day(k).entries).kcal, 0),
      budget = goalsBase().kcal * 7;
    top += `<section class="card"><h2>Weekbudget</h2><p>Nog <b>${nl(Math.max(budget - used, 0))}</b> van ${nl(budget)} kcal voor ${7 - done.length} volgende dag(en).${used > budget ? ` ${nl(used - budget)} kcal eroverheen, volgende week nieuwe ronde.` : ''}</p><p class="dim">Niet ingevulde dagen tellen niet als gegeten. Compenseren met heel weinig eten hoeft niet.</p></section>`;
  }
  const gap = filled()
    .filter(k => k < today())
    .at(-1);
  if (now && gap && days(gap, today()) > 3 && !d.entries.length)
    low += `<section class="card note"><h2>Fijn dat je er weer bent</h2><p>Je hoeft niets in te halen. Begin gewoon met je volgende maaltijd.</p></section>`;
  if (has('pet')) {
    const [n, s] = petStage();
    low += `<section class="card center"><div class="star">${PETS[s]}</div><p>Jouw plantje groeit met elke ingevulde dag (${n}). Het gaat nooit achteruit.</p></section>`;
  }
  if (p.lessons)
    low += `<section class="card"><h2>💡 Vandaag</h2><p>${LESSONS[dayNo() % LESSONS.length]}</p></section>`;
  if (p.challenge) {
    const w = Math.floor((dayNo() + 3) / 7),
      done = p.chDone === w;
    low += `<section class="card"><h2>🏁 Uitdaging van de week</h2><p>${CHALLENGES[w % CHALLENGES.length]}</p><button data-act="chdone" data-g="${w}">${done ? '✓ Gelukt' : 'Markeer als gelukt'}</button></section>`;
  }
  if (p.coffee)
    low += `<section class="card"><h2>☕ Koffie en thee</h2><span class="dim">Vandaag ${nl(d.entries.filter(e => e.ref?.startsWith('k:') && e.ref !== 'k:suiker').reduce((a, e) => a + e.q, 0))} koppen</span><div class="chips">${Object.entries(
      HOT,
    )
      .map(([k, v]) => `<button data-act="hot" data-k="${k}">+ ${v[0]}</button>`)
      .join('')}</div></section>`;
  return dayBase().replace('<div class="meals">', top + '<div class="meals">') + proteinCard(d, g) + nutCard(d) + low;
};
const toolsSheet = () =>
  show(
    'Meer manieren',
    '<div class="lines">' +
      lrow('out', '🍽️', 'Uit eten', 'snelle schatting') +
      lrow('plate', '🥗', 'Mijn bord verdelen') +
      lrow('label', '🏷️', 'Etiket fotograferen', 'zonder barcode') +
      lrow('ingredients', '🔬', 'Ingrediënten lezen') +
      lrow('chains', '🍟', 'Snackbar en ketens') +
      lrow('season', '🍓', 'Seizoensgroente en -fruit') +
      lrow('folders', '📁', 'Mijn mappen') +
      lrow('recipes', '📚', 'Mijn recepten') +
      lrow('menuweek', '🗓️', 'Weekmenu') +
      lrow('shop', '🛒', 'Boodschappen') +
      lrow('pantry', '🥫', 'Voorraadkast') +
      lrow('cookpaste', '👩‍🍳', 'Kookstand') +
      lrow('trash', '🗑️', 'Prullenbak') +
      '</div>',
  );

const meBase = viewMe;
viewMe = () => {
  const p = pref(),
    g = goalsBase();
  const pref1 = (k, i, t) => lsw('flag', i, t, !!p[k], ` data-k="${k}"`);
  const extra = `<h2 class="top">Eten en koken</h2><div class="lines">${lrow('tools', '🧰', 'Meer manieren van invoeren')}${lrow('menuweek', '🗓️', 'Weekmenu')}${lrow('shop', '🛒', 'Boodschappen')}${lrow('pantry', '🥫', 'Voorraadkast')}${lrow('recipes', '📚', 'Mijn recepten')}${lrow('diet', '🚫', 'Dieet, allergie en eetpatroon', PATTERNS[p.pattern || ''])}${lrow('ware', '🥛', 'Mijn glas, kom en bord')}${lrow('quickset', '⚡', 'Eigen snelknoppen')}${pref1('autoBreakfast', '🌅', 'Vast ontbijt klaarzetten')}</div>
  <h2 class="top">Doel</h2><div class="lines">${pref1('weekBudget', '📆', 'Weekbudget tonen')}${lrow('extragoal', '🎚️', 'Weekend en sportdagen', `weekend +${p.weekend || 0} · sport +${p.sportExtra || 0} kcal`)}${pref1('protsplit', '💪', 'Eiwit per maaltijd tonen')}</div>
  <h2 class="top">Extra bijhouden</h2><p class="dim">Alles staat uit tot je het zelf aanzet.</p><div class="lines">${Object.entries(
    MODS,
  )
    .map(([k, v]) => lsw('mod', '➕', v, has(k), ` data-k="${k}"`))
    .join('')}</div>
  <h2 class="top">Motivatie en samen</h2><div class="lines">${pref1('lessons', '💡', 'Korte dagelijkse les')}${pref1('challenge', '🏁', 'Uitdaging per week')}${lsw('mod', '🌱', 'Groeiend plantje', has('pet'), ' data-k="pet"')}${pref1('restday', '🛌', 'Rustdag spaart je reeks')}${lrow('together2', '🤝', 'Samen: maaltijd en weekdoel delen')}${lrow('shareimg', '🖼️', 'Voortgang delen als plaatje')}</div>
  <h2 class="top">Weergave</h2><div class="lines">${pref1('simple', '✨', 'Eenvoudige stand (alleen kcal)')}${pref1('nonum', '🙈', 'Stand zonder cijfers')}${pref1('big', '🔠', 'Grotere tekst')}${pref1('coffee', '☕', 'Koffie- en theeteller')}${lrow('arrange', '🧩', 'Beginscherm indelen')}${lsw('lang', '🇬🇧', 'English (menu’s en knoppen)', p.lang === 'en')}${lrow('tour', '🧭', 'Rondleiding')}</div>
  <h2 class="top">Gegevens</h2><div class="lines">${lrow('backup', '💾', 'Back-up maken')}${lrow('restoreb', '♻️', 'Back-up terugzetten')}${lrow('trash', '🗑️', 'Prullenbak')}${lrow('erase', '⚠️', 'Alles wissen')}</div>`;
  return meBase().replace('<h2 class="top">Instellingen</h2>', extra + '<h2 class="top">Instellingen</h2>');
};

/* na elk scherm: stand, indeling en taal */
const renderBase = render;
render = () => {
  if (ready)
    try {
      autoBreakfast();
    } catch (e) {}
  renderBase();
  const p = pref(),
    c = document.body.classList;
  c.toggle('simple', !!p.simple);
  c.toggle('nonum', !!p.nonum);
  document.documentElement.classList.toggle('big', !!p.big);
  if (tab === 'vandaag')
    for (const k of p.hide || []) {
      const b = BLOCKS[k];
      if (!b) continue;
      if (b[1].startsWith('.'))
        $('view')
          .querySelectorAll(b[1])
          .forEach(x => (x.hidden = true));
      else
        $('view')
          .querySelectorAll('section.card h2')
          .forEach(h => {
            if (h.textContent.includes(b[1])) h.closest('section').hidden = true;
          });
    }
  english($('view'));
  english(document.querySelector('.tabs'));
};
const paintBase = paint;
paint = () => {
  paintBase();
  if (sheetOpen()) english($('sheet'));
};

const TOUR = [
  [
    '🍽️',
    'Invullen',
    'Typ wat je at, maak een foto, scan een barcode of zoek een product. Met + voeg je met één tik toe.',
  ],
  [
    '🤏',
    'Zonder weegschaal',
    'Gebruik Klein, Middel, Groot, handmaten of je eigen glas en kom. Schatten is goed genoeg.',
  ],
  ['📊', 'Terugkijken', 'Bij Inzichten zie je patronen, bij Gewicht je trend.'],
  ['⚙️', 'Jouw stijl', 'Bij Ik zet je extra onderdelen aan of uit.'],
];
function tour(i = 0) {
  const [e, t, x] = TOUR[i];
  (i ? replace : show)(
    'Rondleiding',
    `<div class="center"><div class="star">${e}</div><h2>${t}</h2><p>${x}</p><p class="dim">${i + 1} van ${TOUR.length}</p></div>`,
    go1('tournext', i < TOUR.length - 1 ? 'Volgende' : 'Klaar', ` data-i="${i + 1}"`),
  );
}

Object.assign(A, {
  menuweek: menuSheet,
  weekmake: weekMake,
  weekplan: weekPlan,
  shop: shopSheet,
  pantry: pantrySheet,
  pancook: panCook,
  shopadd: () => {
    const t = $('shopnew').value.trim();
    if (t && save('shop', { list: [{ t: t.slice(0, 80) }, ...shop()] })) redraw();
  },
  shopclean: () => {
    if (save('shop', { list: shop().filter(x => !x.done) })) redraw();
  },
  pansave: () => {
    if (
      save('pantry', {
        list: $('pan')
          .value.split('\n')
          .map(x => x.trim())
          .filter(Boolean)
          .slice(0, 200),
      })
    )
      toast('Voorraad bewaard');
  },
  ideacook: (b, i) => cookSheet(cookIdeas[i].name, cookIdeas[i].steps || []),
  ideaeat: (b, i) => {
    const x = cookIdeas[i];
    add([{ name: x.name, portion: '1 portie', kcal: x.kcal, p: x.protein, c: x.carbs, f: x.fat }], { meal: nowMeal() });
  },
  cookpaste: cookPaste,
  cookgo: () => cookSheet($('ckn').value || 'Recept', $('cks').value.split('\n')),
  cookstep: b => {
    const n = cook.i + +b.dataset.g;
    clearInterval(timer);
    if (n >= cook.steps.length) return back();
    cook.i = Math.max(n, 0);
    redraw();
  },
  timer: b => {
    clearInterval(timer);
    const end = Date.now() + +b.dataset.g * 1000,
      tick = () => {
        const s = Math.max(0, R((end - Date.now()) / 1000)),
          el = $('tleft');
        if (!el) return clearInterval(timer);
        el.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Klaar! ⏰';
        if (!s) {
          clearInterval(timer);
          navigator.vibrate?.([300, 150, 300]);
        }
      };
    timer = setInterval(tick, 500);
    tick();
  },
  recipes: recipeList,
  recopen: (b, i) => recipeView(i),
  rvn: b => {
    rv.n = Math.min(Math.max(rv.n + +b.dataset.g, 1), 50);
    redraw();
  },
  rvs: b => {
    rv.share = Math.min(Math.max(rv.share + +b.dataset.g, 0.25), 20);
    redraw();
  },
  receat: () => add([mine()], { meal: nowMeal() }),
  leftover: () => {
    if (add([mine()], { day: shift(today(), 1), meal: 2, stay: true })) toast('Gepland voor morgenavond');
  },
  reccook: recCook,
  recremove: () => {
    const before = copy(doc('recipes'));
    if (save('recipes', { list: recipes().filter((_, i) => i !== rv.i) })) {
      back();
      redraw();
      toast('Recept verwijderd', () => save('recipes', before));
    }
  },
  diet: () =>
    show(
      'Dieet en allergie',
      () =>
        `<h3>Eetpatroon</h3><div class="wrapchips">${Object.entries(PATTERNS)
          .map(
            ([k, v]) =>
              `<button class="${(pref().pattern || '') === k ? 'on' : ''}" data-act="pattern" data-k="${k}">${v}</button>`,
          )
          .join('')}</div><h3>Waarschuw bij</h3><div class="wrapchips">${Object.entries(AVOID)
          .map(
            ([k, v]) =>
              `<button class="${(pref().avoid || []).includes(k) ? 'on' : ''}" data-act="avoid" data-k="${k}">${v[0]}</button>`,
          )
          .join(
            '',
          )}</div><label for="words">Zelf ook vermijden (komma ertussen)</label><input id="words" value="${esc((pref().words || []).join(', '))}"><button class="full" data-act="wordsave">Bewaar</button><p class="warn">Hap kijkt alleen naar de naam van een product. Vertrouw bij een allergie altijd op het etiket.</p>`,
    ),
  pattern: b => {
    setPref({ pattern: b.dataset.k });
    redraw();
  },
  avoid: b => {
    const k = b.dataset.k,
      l = pref().avoid || [];
    setPref({ avoid: l.includes(k) ? l.filter(x => x !== k) : [...l, k] });
    redraw();
  },
  wordsave: () => {
    setPref({
      words: $('words')
        .value.split(',')
        .map(x => x.trim().slice(0, 30))
        .filter(x => x.length > 1)
        .slice(0, 20),
    });
    toast('Bewaard');
  },
  flag: b => setPref({ [b.dataset.k]: !pref()[b.dataset.k] }),
  mod: b => {
    const k = b.dataset.k;
    setPref({ mod: { ...pref().mod, [k]: !has(k) } });
  },
  extragoal: () =>
    show(
      'Weekend en sportdagen',
      field('gwe', 'Extra kcal op zaterdag en zondag', 'numeric', pref().weekend || '') +
        field('gsp', 'Extra kcal op sportdagen', 'numeric', pref().sportExtra || '') +
        '<p class="dim">Bij weekend-extra gaan werkdagen iets omlaag, zodat je week gelijk blijft. Nooit onder je minimum.</p>',
      go1('extrasave', 'Bewaar'),
    ),
  extrasave: () => {
    setPref({
      weekend: Math.min(R(num($('gwe').value, 600) / 10) * 10, 500),
      sportExtra: Math.min(R(num($('gsp').value, 800) / 10) * 10, 600),
    });
    closeAll();
  },
  chdone: b => setPref({ chDone: pref().chDone === +b.dataset.g ? 0 : +b.dataset.g }),
  together2: shareSheet,
  codecopy: async () => {
    try {
      await navigator.clipboard.writeText($('mycode').value);
      toast('Gekopieerd');
    } catch (e) {
      $('mycode').select();
      toast('Houd de code ingedrukt om te kopiëren.');
    }
  },
  codeuse: codeUse,
  codeadd: () => add(theirs, { meal: nowMeal(), day: today() }),
  shareimg: shareImage,
  arrange: () =>
    show('Beginscherm indelen', () =>
      Object.entries(BLOCKS)
        .map(([k, v]) => lsw('hideblk', '🧩', v[0], !(pref().hide || []).includes(k), ` data-k="${k}"`))
        .join(''),
    ),
  hideblk: b => {
    const k = b.dataset.k,
      l = pref().hide || [];
    setPref({ hide: l.includes(k) ? l.filter(x => x !== k) : [...l, k] });
    redraw();
  },
  lang: () => {
    setPref({ lang: pref().lang === 'en' ? '' : 'en' });
    if (pref().lang !== 'en') location.reload();
  },
  tour: () => tour(0),
  tournext: (b, i) => (i < TOUR.length ? tour(i) : closeAll()),
  backup,
  restoreb: restoreBackup,
  dorestore: doRestore,
  erase: () =>
    show(
      'Alles wissen',
      '<p>Dit wist je hele dagboek, gewicht, recepten en instellingen voorgoed. Maak eerst een back-up als je twijfelt.</p><label for="sure">Typ WIS om te bevestigen</label><input id="sure" autocomplete="off">',
      go1('doerase', 'Alles wissen'),
    ),
  doerase: () => ($('sure').value.trim().toUpperCase() === 'WIS' ? eraseAll() : toast('Typ WIS om te bevestigen.')),
  tools: toolsSheet,
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.shop !== undefined) {
    const l = copy(shop());
    l[+t.dataset.shop].done = t.checked;
    save('shop', { list: l });
    redraw();
  }
});
