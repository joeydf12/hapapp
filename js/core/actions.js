'use strict';
// Meldingen en knopacties

/* ---------- melding ---------- */
let undo = null,
  tt;
function toast(msg, fn) {
  const t = $('toast');
  undo = fn || null;
  t.innerHTML = `<span>${esc(msg)}</span>${fn ? '<button data-act="undo">Ongedaan maken</button>' : ''}`;
  t.style.display = 'flex';
  clearTimeout(tt);
  tt = setTimeout(() => (t.style.display = 'none'), fn ? 6000 : 3500);
}

/* ---------- acties ---------- */
function go(t) {
  tab = t;
  try {
    browserHistory.replaceState(null, '', '#' + t);
  } catch (e) {}
  scrollTo(0, 0);
  render();
  scrollTo(0, 0);
}
const A = {
  tab: b => go(b.dataset.tab),
  back,
  done: closeAll,
  addnow: () => openAdd(),
  addto: (b, i) => openAdd(i),
  day: b => {
    cur = b.dataset.k;
    render();
  },
  prevday: () => {
    cur = shift(cur, -1);
    render();
  },
  nextday: () => {
    cur = shift(cur, 1);
    render();
  },
  totoday: () => {
    cur = today();
    render();
  },
  pickday: () =>
    show(
      'Kies een dag',
      `<label for="pd">Datum</label><input id="pd" type="date" value="${cur}">`,
      '<button class="go" style="width:100%" data-act="gotoday">Ga naar deze dag</button>',
    ),
  gotoday: () => {
    if ($('pd').value) cur = $('pd').value;
    closeAll();
  },
  meal: (b, i) => {
    meal = i;
    document.querySelectorAll('[data-act=meal]').forEach(x => x.classList.toggle('on', +x.dataset.i === i));
    if (addTab === 'often') drawResults();
  },
  more: () => {
    limit += 40;
    drawResults();
  },
  addtab: b => {
    addTab = b.dataset.k;
    query = '';
    $('q').value = '';
    document.querySelectorAll('[data-act=addtab]').forEach(x => x.classList.toggle('on', x === b));
    drawResults();
  },
  plus: (b, i) => {
    const r = rows[i];
    if (r && add(rowItems(r), { stay: true })) {
      added += 1;
      $('sfoot').innerHTML = stack.at(-1).foot();
      b.textContent = '✓';
      b.classList.add('go');
      setTimeout(() => {
        b.textContent = '+';
        b.classList.remove('go');
      }, 900);
    }
  },
  open: (b, i) => {
    const r = rows[i];
    if (r.food) return foodSheet(r.food);
    if (r.item) {
      const f = findFood(r.item.ref);
      if (f) return foodSheet(f, { grams: r.item.g * (r.item.q || 1) });
    }
    draft = copy(rowItems(r)).map(x => ({ ...x, q: x.q || 1 }));
    codeToSave = null;
    askKind = '';
    review('');
  },
  edit: b => {
    const e = day().entries.find(x => x.id === b.dataset.id);
    if (!e) return;
    stack = [];
    const f = findFood(e.ref);
    f && e.g ? foodSheet(f, { grams: R(e.g * e.q * 10) / 10, entry: e }) : entrySheet(e);
  },
  grams: b => {
    sel.grams = +b.dataset.g;
    $('gr').value = sel.grams;
    drawLive();
  },
  step: b => {
    sel.grams = Math.max(0, R((sel.grams + +b.dataset.g) * 10) / 10);
    $('gr').value = sel.grams;
    drawLive();
  },
  qstep: b => {
    $('eq').value = Math.max(0.25, num($('eq').value, 100) + +b.dataset.g);
  },
  favsel: b => {
    const item = sel.food ? make(sel.food, sel.grams) : sel.entry;
    b.textContent = toggleFav(item) ? '★ Favoriet' : '☆ Maak favoriet';
  },
  savesel: () => {
    const m = +$('em').value;
    if (sel.food) {
      if (!sel.grams) return toast('Vul een hoeveelheid in.');
      if (sel.entry) {
        const t = sel.entry.t ? { t: sel.entry.t } : {};
        if (moveEntry({ ...clean(make(sel.food, sel.grams)), ...t, q: 1, meal: m, id: sel.entry.id })) closeAll();
      } else {
        const inAdd = stack.length > 1;
        if (add([make(sel.food, sel.grams)], { meal: m, stay: true })) {
          meal = m;
          if (inAdd) {
            added++;
            back();
          } else closeAll();
        }
      }
    } else {
      const e = sel.entry,
        n = {
          ...clean({
            ...e,
            name: $('en').value.trim() || e.name,
            kcal: $('ek').value,
            p: $('ep').value,
            c: $('ec').value,
            f: $('ef').value,
          }),
          q: num($('eq').value, 100) || 1,
          meal: m,
          id: e.id,
        };
      if (moveEntry(n)) closeAll();
    }
  },
  dup: () => {
    const e = sel.entry;
    add([{ ...e }], { meal: e.meal });
  },
  delsel: () => {
    const id = sel.entry.id;
    closeAll();
    removeEntry(id);
  },
  del: b => removeEntry(b.dataset.id),
  copyprev: (b, i) =>
    add(
      day(shift(cur, -1)).entries.filter(e => e.meal === i),
      { meal: i },
    ),
  copyday: () =>
    show(
      'Welke dag?',
      dayKeys()
        .reverse()
        .filter(k => k !== cur && day(k).entries.length)
        .slice(0, 14)
        .map(
          k =>
            `<div class="item"><button class="name" data-act="useday" data-k="${k}"><span>${label(k)}</span><span class="dim">${esc(
              day(k)
                .entries.map(e => e.name)
                .join(', '),
            )}</span></button><b>${nl(total(day(k).entries).kcal)}</b></div>`,
        )
        .join(''),
    ),
  useday: b => {
    const k = cur,
      d = day(k),
      before = copy(d);
    d.entries = [
      ...d.entries,
      ...day(b.dataset.k).entries.map(({ plan, ...e }) => ({
        ...e,
        id: uid(),
        ...(k > today() ? { plan: true } : {}),
      })),
    ];
    if (save('day-' + k, d)) {
      closeAll();
      toast('Dag gekopieerd', () => save('day-' + k, before));
    }
  },
  savemeal: (b, i) =>
    show(
      'Vaste maaltijd',
      field('mn', 'Naam', 'text', `Mijn ${MEALS[i].toLowerCase()}`),
      `<button class="go" style="width:100%" data-act="mealsave" data-i="${i}">Bewaar</button>`,
    ),
  mealsave: (b, i) => {
    const es = day().entries.filter(e => e.meal === i),
      name = $('mn').value.trim() || MEALS[i];
    if (
      save('favs', {
        list: [{ name, items: es.map(e => ({ ...clean(e), q: e.q })) }, ...favs().filter(f => f.name !== name)].slice(
          0,
          60,
        ),
      })
    ) {
      closeAll();
      toast('Staat bij je favorieten');
    }
  },
  water: (b, i) => {
    const d = day();
    d.water = Math.max(0, d.water + i);
    save('day-' + cur, d);
  },
  movesave: () => {
    const d = day();
    d.steps = R(num($('st').value, 200000));
    d.sport = R(num($('sk').value, 6000));
    if (save('day-' + cur, d)) closeAll();
  },
  weigh: () =>
    show(
      'Wegen',
      field('wk', 'Gewicht in kg') +
        `<label for="wd">Datum</label><input id="wd" type="date" value="${today()}" max="${today()}">`,
      '<button class="go" style="width:100%" data-act="wsave">Bewaar</button>',
      () => $('wk').focus(),
    ),
  wsave: () => {
    const kg = num($('wk').value, 400),
      d = $('wd').value || today();
    if (kg < 30) return toast('Vul je gewicht in kg in.');
    if (
      save('weights', {
        list: [...(doc('weights').list || []).filter(v => v.d !== d), { d, kg }]
          .sort((a, b) => a.d.localeCompare(b.d))
          .slice(-1000),
      })
    )
      closeAll();
  },
  target: () =>
    show(
      'Doelgewicht',
      field('gw', 'Doelgewicht in kg', 'decimal', doc('profile').target || '') +
        '<p id="perr" class="danger" role="alert"></p>',
      '<button class="go" style="width:100%" data-act="targetsave">Bewaar</button>',
    ),
  targetsave: () => {
    const g = doc('profile'),
      t = num($('gw').value, 400);
    if (!g.cm) return ($('perr').textContent = 'Stel eerst je doel in bij Ik, dan ken ik je lengte.');
    if (t / (g.cm / 100) ** 2 < 18.5)
      return ($('perr').textContent =
        'Dat gewicht is te laag voor je lengte. Kies een hoger doel of overleg met je huisarts.');
    if (save('profile', { ...g, target: t })) closeAll();
  },
  delweight: b => {
    const before = copy(doc('weights'));
    if (save('weights', { list: before.list.filter(v => v.d !== b.dataset.k) }))
      toast('Meting verwijderd', () => save('weights', before));
  },
  opendag: b => {
    cur = b.dataset.k;
    go('vandaag');
  },
  period: (b, i) => {
    period = i;
    render();
  },
  theme: b => {
    const v = b.dataset.k;
    document.documentElement.dataset.theme = v || HOST_THEME;
    save('prefs', { ...doc('prefs'), theme: v });
  },
  onboard: onboarding,
  goal: onboarding,
  calc,
  skip: () => {
    save('prefs', { ...doc('prefs'), skipped: true });
    closeAll();
  },
  targets: () => {
    const g = { ...goals(), ...doc('profile') };
    show(
      'Kcal en macro’s',
      field('tk', 'kcal per dag', 'numeric', g.kcal) +
        field('tp', 'Eiwit (g)', 'numeric', g.p) +
        field('tc', 'Koolhydraten (g)', 'numeric', g.c) +
        field('tf', 'Vet (g)', 'numeric', g.f),
      '<button class="go" style="width:100%" data-act="tsave">Bewaar</button>',
    );
  },
  tsave: () => {
    const g = { ...goals(), ...doc('profile') },
      min = floorFor(g.sex),
      k = num($('tk').value, 6000),
      kcal = Math.max(R(k), min);
    const o = {
      ...doc('profile'),
      kcal,
      p: R(num($('tp').value, 400)) || g.p,
      c: R(num($('tc').value, 900)) || g.c,
      f: R(num($('tf').value, 300)) || g.f,
      water: g.water || 8,
    };
    if (save('profile', o)) {
      closeAll();
      toast(k < min ? `Lager dan ${min} kcal stel ik niet in.` : 'Doel bewaard');
    }
  },
  favlist: () =>
    show(
      'Favorieten',
      () =>
        favs()
          .map(
            (f, i) =>
              `<div class="item"><span class="grow" style="padding:10px 0">${esc(f.name)}<br><span class="dim">${f.items.length} onderdeel(en) · ${nl(total(f.items).kcal)} kcal</span></span><button class="quiet" data-act="favdel" data-i="${i}" aria-label="Verwijder">✕</button></div>`,
          )
          .join('') || '<p class="dim">Nog geen favorieten.</p>',
    ),
  favdel: (b, i) => {
    const before = copy(doc('favs'));
    if (save('favs', { list: favs().filter((_, j) => j !== i) })) {
      paint();
      toast('Favoriet verwijderd', () => {
        save('favs', before);
        paint();
      });
    }
  },
  ownlist: () =>
    show(
      'Mijn producten',
      () =>
        (doc('own').list || [])
          .map(
            (o, i) =>
              `<div class="item"><span class="grow" style="padding:10px 0">${esc(o.name)}<br><span class="dim">${esc(o.portion)} · ${nl(o.kcal)} kcal</span></span><button class="quiet" data-act="owndel" data-i="${i}" aria-label="Verwijder">✕</button></div>`,
          )
          .join('') || '<p class="dim">Nog niets. Maak een recept of voeg zelf een product toe.</p>',
    ),
  owndel: (b, i) => {
    const before = copy(doc('own'));
    if (save('own', { list: before.list.filter((_, j) => j !== i) })) {
      paint();
      toast('Product verwijderd', () => {
        save('own', before);
        paint();
      });
    }
  },
  newrecipe: () => {
    rec = { name: '', portions: 4, items: [] };
    recQ = '';
    recipeSheet();
  },
  recadd: (b, i) => {
    const f = rhits[i].food;
    rec.items.push({ food: f, grams: f.ug });
    recQ = '';
    $('rq').value = '';
    drawRecipe();
  },
  recdel: (b, i) => {
    rec.items.splice(i, 1);
    drawRecipe();
  },
  recsave: () => {
    if (!rec.name.trim()) return toast('Geef je recept een naam.');
    if (!rec.items.length) return toast('Voeg minstens één ingrediënt toe.');
    const t = recSum();
    if (keepOwn({ name: rec.name.trim(), portion: `1 portie van ${rec.portions}`, ...t })) {
      keepRecipe();
      closeAll();
      toast('Recept bewaard bij Mijn producten');
    }
  },
  quick: quickSheet,
  ownsave: () => {
    const name = $('on').value.trim();
    if (!name) return toast('Geef het product een naam.');
    const n = clean({
      name,
      brand: $('ob').value.trim(),
      portion: $('op').value,
      kcal: $('ok').value,
      p: $('oe').value,
      c: $('oc').value,
      f: $('of').value,
    });
    /* kwam je hier via een onbekende barcode, dan onthouden we die */
    const code = stack.at(-1)?.code;
    if (code) save('codes', { map: { ...(doc('codes').map || {}), [code]: n } });
    if (keepOwn(n)) add([n]);
  },
  codeagain: b => {
    stack.pop();
    found(b.dataset.k);
  },
  codeown: () => {
    const c = fileCode;
    stack.pop();
    ownForm('');
    stack.at(-1).code = c;
  },
  estimate: () => {
    said = $('said').value.trim();
    if (!said) return toast('Typ eerst wat je at.');
    stopMic();
    estimateText(said);
  },
  homego: () => {
    const t = homeSaid.trim();
    if (!t) return typeSheet();
    meal = nowMeal();
    said = t;
    homeSaid = '';
    codeToSave = null;
    askKind = '';
    estimateText(t);
  },
  count: b => {
    sel.grams = Math.max(0, R((sel.grams + sel.food.ug * +b.dataset.g) * 10) / 10);
    $('gr').value = sel.grams;
    drawLive();
  },
  quicksave: () => {
    const k = num($('xk').value, 6000);
    if (!k) return toast('Vul het aantal kcal in.');
    add([
      {
        name: $('xn').value.trim() || 'Snel toegevoegd',
        portion: '1 keer',
        kcal: k,
        p: $('xp').value,
        c: $('xc').value,
        f: $('xf').value,
      },
    ]);
  },
  ownform: () => ownForm(query),
  scan: () => pick('code'),
  codego: () => {
    const c = $('codein').value.replace(/\D/g, '');
    if (c) {
      stack.pop();
      found(c);
    }
  },
  type: typeSheet,
  askq: () => {
    codeToSave = null;
    askKind = '';
    ask('Schat de voedingswaarde van één gebruikelijke portie van dit product (Nederland): ' + JSON.stringify(query));
  },
  retry: () => {
    const a = lastAsk;
    stack.pop();
    ask(...a);
  },
  mic: b => {
    if (mic) {
      stopMic();
      b.textContent = '🎤 Spreek in';
      return;
    }
    mic = dict;
    const off = [
      dict.onFinal(({ text }) => {
        const s = $('said');
        if (s) {
          s.value = (s.value + ' ' + text).trim();
          said = s.value;
        }
      }),
      dict.onState(({ state }) => {
        if (state === 'idle') {
          b.textContent = '🎤 Spreek in';
          mic = null;
          off.forEach(f => typeof f === 'function' && f());
        }
      }),
    ];
    b.textContent = '■ Stop';
    dict.start().catch(() => {
      b.textContent = '🎤 Spreek in';
      mic = null;
      toast('Inspreken lukt hier niet. Gebruik je toetsenbord.');
    });
  },
  q: (b, i) => {
    draft[i].q = Math.max(0.25, draft[i].q + +b.dataset.g);
    drawDraft();
  },
  drop: (b, i) => {
    draft.splice(i, 1);
    draft.length ? drawDraft() : back();
  },
  extra: b => {
    const f = PORT.find(v => v.name === b.dataset.k);
    if (f) {
      draft.push({ ...make(f, f.ug), q: 1 });
      drawDraft();
    }
  },
  confirm: () => {
    const m = +$('em2').value;
    if (codeToSave && draft[0]) {
      save('codes', { map: { ...(doc('codes').map || {}), [codeToSave]: clean(draft[0]) } });
      keepOwn(draft[0]);
      codeToSave = null;
    }
    const shot = lastShot,
      name = draft.map(x => x.name).join(', '),
      kcal = total(draft).kcal;
    if (add(draft, { meal: m })) said = '';
    if (shot && !sheetOpen()) {
      lastShot = null;
      small(shot, 220).then(u =>
        lset('mealpics', [{ d: cur, u, name: name.slice(0, 80), kcal: R(kcal) }, ...lget('mealpics', [])].slice(0, 30)),
      );
    }
  },
  undo: () => {
    undo?.();
    undo = null;
    $('toast').style.display = 'none';
  },
  export: async () => {
    const dl = await downloader();
    if (!dl) return toast('Downloaden kan hier niet.');
    const txt = s =>
        '"' +
        String(s)
          .replace(/^[=+\-@]/, "'$&")
          .replace(/"/g, '""') +
        '"',
      out = ['datum;maaltijd;naam;portie;aantal;kcal;eiwit;koolhydraten;vet'];
    dayKeys().forEach(k =>
      day(k).entries.forEach(e =>
        out.push(
          [
            k,
            MEALS[e.meal],
            txt(e.name),
            txt(e.portion),
            e.q,
            R(e.kcal * e.q),
            R(e.p * e.q),
            R(e.c * e.q),
            R(e.f * e.q),
          ].join(';'),
        ),
      ),
    );
    try {
      await dl.save({ filename: 'hap-dagboek.csv', data: '\ufeff' + out.join('\n') });
    } catch (e) {
      toast('Download niet gelukt.');
    }
  },
  about: () =>
    show(
      'Over Hap',
      `<h3>Productgegevens</h3><p>Nederlands Voedingsstoffenbestand, NEVO-online versie 2025/9.0, Rijksinstituut voor Volksgezondheid en Milieu (RIVM). Licentie: CC BY 4.0. De waarden per 100 g zijn niet aangepast. Afkortingen in namen zijn uitgeschreven; de oorspronkelijke naam staat bij het product. Het RIVM beveelt Hap niet aan en is niet aansprakelijk voor het gebruik.</p><h3>Afbeeldingen</h3><p>Verpakkingsfoto’s komen van Open Food Facts (CC BY-SA 3.0), gemaakt door vrijwilligers. Foto’s van losse ingrediënten komen uit Ingredient Atlas (CC0) en zijn met AI gemaakt. Een foto toont een soortgelijk product, niet per se precies jouw merk.</p><h3>Eigen schattingen</h3><p>De portiegroottes, de korte portielijst en de schattingen van foto’s en tekst komen niet uit NEVO.</p><h3>Doel</h3><p>Het caloriedoel volgt de Mifflin-St Jeor-formule. Kijk naar je gewichtstrend over 2 à 3 weken en stel daarop bij. Hap is geen medisch advies.</p>`,
    ),
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  if (swiped) {
    swiped = false;
    return;
  }
  A[b.dataset.act]?.(b, +b.dataset.i);
});
let deb;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') {
    query = t.value;
    limit = 40;
    clearTimeout(deb);
    deb = setTimeout(drawResults, 100);
  } else if (t.id === 'gr') {
    sel.grams = num(t.value, 5000);
    drawLive();
  } else if (t.id === 'said') said = t.value;
  else if (t.dataset.dn !== undefined) draft[+t.dataset.dn].name = t.value;
  else if (t.dataset.dk !== undefined) {
    const d = draft[+t.dataset.dk],
      v = num(t.value, 6000),
      old = d.kcal * d.q;
    if (old && v) {
      for (const k of ['p', 'c', 'f']) d[k] *= v / old;
    }
    d.kcal = v / d.q;
    $('confirm').textContent = `Voeg toe · ${nl(total(draft).kcal)} kcal`;
  } else if (t.id === 'rn') rec.name = t.value;
  else if (t.id === 'rp') {
    rec.portions = num(t.value, 100) || 1;
    recTotal();
  } else if (t.id === 'rq') {
    recQ = t.value;
    drawRecipe();
  } else if (t.dataset.rec !== undefined) {
    rec.items[+t.dataset.rec].grams = num(t.value, 5000);
    recTotal();
  }
});
document.addEventListener('focusin', e => {
  if (e.target.matches('input[inputmode]')) e.target.select();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sheetOpen()) back();
  if (e.key === 'Enter' && e.target.matches('input')) e.target.blur();
});
/* veeg naar links om te verwijderen */
let sx = 0,
  sy = 0,
  row = null,
  swiped = false;
document.addEventListener(
  'touchstart',
  e => {
    swiped = false;
    row = e.target.closest('[data-swipe]');
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  },
  { passive: true },
);
document.addEventListener(
  'touchmove',
  e => {
    if (!row) return;
    const dx = e.touches[0].clientX - sx,
      dy = e.touches[0].clientY - sy;
    if (Math.abs(dy) > Math.abs(dx)) return;
    row.style.transform = `translateX(${Math.min(0, dx)}px)`;
  },
  { passive: true },
);
let wx = null;
document.addEventListener(
  'touchstart',
  e => {
    wx = e.target.closest('.week') ? e.touches[0].clientX : null;
  },
  { passive: true },
);
document.addEventListener(
  'touchend',
  e => {
    if (wx === null) return;
    const dx = e.changedTouches[0].clientX - wx;
    wx = null;
    if (Math.abs(dx) > 60) {
      swiped = true;
      cur = shift(cur, dx < 0 ? 7 : -7);
      render();
    }
  },
  { passive: true },
);
document.addEventListener(
  'touchend',
  e => {
    if (!row) return;
    const dx = e.changedTouches[0].clientX - sx,
      dy = e.changedTouches[0].clientY - sy;
    row.style.transform = '';
    if (dx < -110 && Math.abs(dy) < 60) {
      swiped = true;
      removeEntry(row.dataset.swipe);
    }
    row = null;
  },
  { passive: true },
);
/* nieuwe dag als de app open blijft staan */
let seen = today();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && today() !== seen) {
    if (cur === seen) cur = today();
    seen = today();
    if (!sheetOpen()) render();
  }
});

$('file').onchange = onFile;
$('cam').onchange = onFile;
$('csv').onchange = () => importCsv($('csv').files[0]);
const h = location.hash.slice(1);
if (['vandaag', 'inzicht', 'gewicht', 'ik'].includes(h)) tab = h;
window.claude?.hot?.snapshot?.(() => ({ said, cur, tab }));
const was = window.claude?.hot?.data;
if (was) {
  said = was.said || '';
  cur = was.cur || cur;
  tab = was.tab || tab;
}
