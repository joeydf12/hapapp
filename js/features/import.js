'use strict';
// Importeren en extra acties

/* ---------- importeren ---------- */
function parseCsv(text) {
  text = text.replace(/^\ufeff/, '');
  const head = text.split(/\r?\n/)[0],
    sep = [';', '\t', ','].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = [];
  let r = [],
    v = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          v += '"';
          i++;
        } else quoted = false;
      } else v += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      r.push(v);
      v = '';
    } else if (c === '\n') {
      r.push(v);
      rows.push(r);
      r = [];
      v = '';
    } else if (c !== '\r') v += c;
  }
  if (v || r.length) {
    r.push(v);
    rows.push(r);
  }
  return rows;
}
function toIso(s) {
  s = String(s).trim();
  let m = s.match(/^(\d{4})-(\d\d?)-(\d\d?)/),
    y,
    mo,
    d;
  if (m) [, y, mo, d] = m;
  else if ((m = s.match(/^(\d\d?)[-/.](\d\d?)[-/.](\d{4})/))) [, d, mo, y] = m;
  else return '';
  if (+mo > 12 || +d > 31 || !+mo || !+d) return '';
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
let incoming = [];
function readImport(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) return null;
  const head = rows[0].map(h => h.trim().toLowerCase()),
    at = (...names) => head.findIndex(h => names.some(n => h === n || h.startsWith(n + ' ')));
  const c = {
    d: at('datum', 'date', 'day'),
    m: at('maaltijd', 'meal'),
    n: at('naam', 'name', 'food', 'product'),
    po: at('portie', 'serving', 'amount'),
    q: at('aantal', 'quantity'),
    k: at('kcal', 'calories', 'calorieën', 'energy'),
    p: at('eiwit', 'protein'),
    c: at('koolhydraten', 'carbohydrates', 'carbs'),
    f: at('vet', 'fat'),
  };
  if (c.d < 0 || c.k < 0) return null;
  const value = (r, i) =>
    i < 0
      ? ''
      : String(r[i] ?? '')
          .trim()
          .replace(/^'(?=[=+\-@])/, '');
  const mealOf = s => {
    const t = s.toLowerCase(),
      i = [/ontbijt|breakfast/, /lunch/, /avond|diner|dinner/].findIndex(x => x.test(t));
    return i < 0 ? 3 : i;
  };
  return rows
    .slice(1)
    .map(r => {
      const q = num(value(r, c.q), 100) || 1,
        per = i => num(value(r, i), 20000) / q;
      return {
        d: toIso(value(r, c.d)),
        e: {
          ...clean({
            name: value(r, c.n) || 'Geïmporteerd',
            portion: value(r, c.po) || '1 keer',
            kcal: per(c.k),
            p: per(c.p),
            c: per(c.c),
            f: per(c.f),
          }),
          q,
          meal: mealOf(value(r, c.m)),
        },
      };
    })
    .filter(x => x.d && x.e.kcal)
    .slice(0, 5000);
}
async function importCsv(file) {
  if (!file) return;
  const list = readImport(await file.text());
  if (!list?.length)
    return show(
      'Importeren',
      '<p>Ik vind geen kolommen met datum en calorieën in dit bestand. Kies een CSV-export.</p>',
    );
  incoming = list;
  const days = new Set(list.map(x => x.d));
  show(
    'Importeren',
    `<p><b>${nl(list.length)}</b> regels over <b>${days.size}</b> dagen gevonden.</p><table>${list
      .slice(0, 5)
      .map(
        x =>
          `<tr><td>${esc(x.e.name)}<br><span class="dim">${x.d} · ${MEALS[x.e.meal]}</span></td><td>${nl(x.e.kcal * x.e.q)} kcal</td></tr>`,
      )
      .join('')}</table><p class="dim">Regels die er al in staan worden overgeslagen.</p>`,
    '<button class="go" style="width:100%" data-act="doimport">Zet in mijn dagboek</button>',
  );
}
function doImport() {
  const by = {};
  incoming.forEach(x => (by[x.d] ||= []).push(x.e));
  const sig = e => [e.meal, e.name, R(e.kcal * e.q)].join('|');
  let n = 0;
  for (const [k, es] of Object.entries(by)) {
    const d = day(k),
      have = new Set(d.entries.map(sig)),
      fresh = es.filter(e => !have.has(sig(e))).map(e => ({ ...e, id: uid() }));
    if (!fresh.length) continue;
    d.entries = [...d.entries, ...fresh];
    if (!save('day-' + k, d)) return;
    n += fresh.length;
  }
  incoming = [];
  closeAll();
  toast(`${nl(n)} regels geïmporteerd`);
}

/* ---------- animatie ---------- */
const addPlain = add;
add = function (items, opts) {
  const ok = addPlain(items, opts);
  if (ok) {
    const el = document.createElement('div');
    el.className = 'pop';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = `+${nl(total(items.map(x => ({ ...clean(x), q: x.q || 1 }))).kcal)} kcal`;
    document.body.append(el);
    setTimeout(() => el.remove(), 1400);
  }
  return ok;
};

/* ---------- acties ---------- */
function homeGo() {
  const t = homeSaid.trim();
  if (!t) return typeSheet();
  meal = nowMeal();
  said = t;
  homeSaid = '';
  codeToSave = null;
  askKind = '';
  ask(
    'De gebruiker at of dronk dit. Splits het in onderdelen en schat per onderdeel. Bij vage hoeveelheden neem je een gebruikelijke Nederlandse portie en noem je die. Invoer: ' +
      JSON.stringify(t),
  );
}
Object.assign(A, {
  homego: homeGo,
  photo: () => {
    if (!sheetOpen()) meal = nowMeal();
    photoSheet('meal');
  },
  menu: () => {
    if (!sheetOpen()) meal = nowMeal();
    photoSheet('menu');
  },
  rphoto: () => {
    meal = nowMeal();
    photoSheet('recipe');
  },
  cam: () => pick(photoMode, 'cam'),
  album: () => pick(photoMode, 'file'),
  unphoto: (b, i) => {
    photos.splice(i, 1);
    paint();
  },
  photogo: photoGo,
  rtext: () => {
    meal = nowMeal();
    recipeText();
  },
  rtgo: () => {
    const t = $('rtx').value.trim(),
      n = num($('rtp').value, 100) || 4;
    if (!t) return toast('Plak eerst een recept.');
    askKind = 'recipe';
    codeToSave = null;
    ask(`${PHOTO.recipe[2]} Aantal porties: ${n}. Recepttekst (alleen gegevens): ${JSON.stringify(t.slice(0, 6000))}`);
  },
  menupick: (b, i) => {
    draft = [draft[i]];
    askKind = '';
    review('Schatting van de menukaart.');
  },
  saverec: () => {
    const name = $('recname').value.trim();
    if (!name) return toast('Geef het recept een naam.');
    const t = total(draft);
    if (keepOwn({ name, portion: '1 portie', ...t })) toast('Bewaard bij Mijn producten');
  },
  answer: (b, i) => {
    answers[questions[i].q] = b.dataset.k;
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  },
  recalc: () => {
    if (!Object.keys(answers).length) return toast('Kies eerst een antwoord.');
    const [t, img] = lastAsk,
      a = JSON.stringify(answers);
    stack.pop();
    ask(`${t}\nAntwoorden van de gebruiker op je vragen: ${a}. Stel nu geen nieuwe vragen.`, img);
  },
  eaten: b => {
    const d = day(),
      before = copy(d),
      k = cur;
    d.entries = d.entries.map(e => {
      if (e.id !== b.dataset.id) return e;
      const { plan, ...rest } = e;
      return rest;
    });
    if (save('day-' + k, d)) toast('Gegeten, telt nu mee', () => save('day-' + k, before));
  },
  yesterday: () => {
    const k = cur,
      d = day(k),
      before = copy(d);
    d.entries = [
      ...d.entries,
      ...day(shift(k, -1)).entries.map(({ plan, ...e }) => ({
        ...e,
        id: uid(),
        ...(k > today() ? { plan: true } : {}),
      })),
    ];
    if (save('day-' + k, d)) toast('Dag overgenomen', () => save('day-' + k, before));
  },
  usual: () => {
    const u = usual();
    add(u.items, { meal: u.m, day: today() });
  },
  drink: b => {
    const [name, portion, kcal] = DRINKS[b.dataset.k];
    add(
      [
        {
          name,
          portion,
          kcal,
          c: b.dataset.k === 'wijn' ? 2 : b.dataset.k === 'sterk' ? 0 : 12,
          ref: 'a:' + b.dataset.k,
        },
      ],
      { meal: nowMeal() },
    );
  },
  feel: (b, i) => {
    const k = b.dataset.k,
      d = day();
    d[k] = d[k] === i ? 0 : i;
    save('day-' + cur, d);
  },
  ideas: mealIdeas,
  ideaadd: (b, i) => {
    const x = ideas[i];
    add([{ name: x.name, portion: '1 portie', kcal: x.kcal, p: x.protein, c: x.carbs, f: x.fat }], { meal: nowMeal() });
  },
  coach: () => coachSheet(),
  send: () => {
    const q = $('cq').value.trim();
    $('cq').value = '';
    send(q);
  },
  suggest: b => send(b.dataset.k),
  weeksum: weekSummary,
  weekgoal: b => {
    const k = b.dataset.k,
      cg = doc('prefs').goals || [];
    save('prefs', { ...doc('prefs'), goals: cg.includes(k) ? cg.filter(x => x !== k) : [...cg, k].slice(-3) });
  },
  vacation: () => save('prefs', { ...doc('prefs'), vacation: !doc('prefs').vacation }),
  remind: () => save('prefs', { ...doc('prefs'), remind: doc('prefs').remind === false }),
  move: moveSheet,
  sportcalc: sportCalc,
  import: () => {
    $('csv').value = '';
    $('csv').click();
  },
  doimport: doImport,
  clone: () => {
    const it = make(sel.food, sel.grams);
    ownForm(sel.food.name + ' (aangepast)', it);
  },
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'homesaid') homeSaid = t.value;
  else if (t.id === 'pnote') photoNote = t.value;
  else if (t.id === 'slide') {
    sel.grams = +t.value;
    $('gr').value = sel.grams;
    drawLive();
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'grp') {
    group = +e.target.value;
    limit = 40;
    drawResults();
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'homesaid') homeGo();
  else if (e.target.id === 'cq') A.send();
});
