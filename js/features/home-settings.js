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
const toolsSheet = () =>
  show(
    'Meer manieren',
    '<div class="lines">' +
      lrow('out', '🍽️', 'Uit eten', 'snelle schatting') +
      lrow('plate', '🥗', 'Mijn bord verdelen') +
      lrow('labelonly', '🏷️', 'Etiket fotograferen', 'zonder barcode') +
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
