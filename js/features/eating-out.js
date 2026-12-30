'use strict';
// Uit eten, bord, ketens, seizoen en snelknoppen

/* 15 uit eten, 19 bordverdeling, 17 servies */
function outSheet() {
  show(
    'Uit eten',
    () =>
      `<p class="dim">Geen zin om alles uit te zoeken? Kies een ruwe schatting. De marge is groot, reken op plus of min 40%.</p>${[
        ['Licht: salade of soep met iets erbij', 600],
        ['Gewoon: hoofdgerecht', 900],
        ['Uitgebreid: meerdere gangen', 1500],
      ]
        .map(
          ([n, k]) =>
            `<button class="suggest" data-act="outadd" data-g="${k}" data-k="${n.split(':')[0]}">${n} · ongeveer ${nl(k)} kcal</button>`,
        )
        .join('')}`,
  );
}
let plate = { veg: 50, carb: 25, prot: 25, size: 100 };
const plateKcal = () => {
  const g = (450 * plate.size) / 100,
    t = plate.veg + plate.carb + plate.prot || 1;
  return {
    kcal: (g * (plate.veg * 0.45 + plate.carb * 1.4 + plate.prot * 1.9)) / t,
    p: (g * (plate.veg * 0.02 + plate.carb * 0.04 + plate.prot * 0.24)) / t,
    c: (g * (plate.veg * 0.06 + plate.carb * 0.27 + plate.prot * 0.01)) / t,
    f: (g * (plate.veg * 0.01 + plate.carb * 0.02 + plate.prot * 0.09)) / t,
  };
};
function plateSheet() {
  show(
    'Mijn bord',
    () =>
      `${[
        ['veg', 'Groente'],
        ['carb', 'Aardappel, rijst, pasta'],
        ['prot', 'Vlees, vis of vega'],
        ['size', 'Grootte van het bord (%)'],
      ]
        .map(
          ([k, n]) =>
            `<label for="pl-${k}">${n}: <b id="v-${k}">${plate[k]}</b></label><input type="range" id="pl-${k}" data-plate="${k}" min="${k === 'size' ? 50 : 0}" max="${k === 'size' ? 150 : 100}" step="5" value="${plate[k]}">`,
        )
        .join('')}<p class="center" id="plsum"></p><p class="dim">Saus en bakvet voeg je apart toe.</p>`,
    go1('plateadd', 'Voeg toe'),
    drawPlate,
  );
}
const drawPlate = () => {
  if ($('plsum')) $('plsum').innerHTML = `<span class="huge sm">${nl(plateKcal().kcal)} kcal</span>`;
};
function wareSheet() {
  const w = doc('portions').tableware || {};
  show(
    'Mijn servies',
    () =>
      `<p>Vul je glas en kom met water en giet het in een maatbeker. Daarna kun je ze bij elk product kiezen.</p>${field('wg', 'Mijn glas (ml)', 'numeric', w.glass || '')}${field('wb', 'Mijn kom (ml)', 'numeric', w.bowl || '')}${field('wp', 'Doorsnede van mijn bord (cm)', 'numeric', w.plate || '')}`,
    go1('waresave', 'Bewaar'),
  );
}

/* 33 ketens, 34 seizoen */
function chainSheet() {
  const groups = {
    Snackbar:
      /friet|patat|berenklauw|mexicano|kipcorn|bamischijf|nasischijf|gehaktstaaf|shoarma|döner|kebab|frikandel|kroket/i,
    Ketens: /\((McDonald|Burger King|KFC|Subway)|McNuggets|McFlurry|McChicken|McDonald|Quarter Pounder/i,
    'Afhaal en restaurant':
      /babi|foe yong|tjap|saté|ramen|pad thai|tikka|naan|falafel|burrito|taco|nacho|pizza|uitsmijter|sandwich|carpaccio|tonijnsalade|soep met/i,
    Supermarkt: /supermarkt|kant-en-klaar|diepvries|proteïne|overnight/i,
  };
  show(
    'Menu’s',
    Object.entries(groups)
      .map(
        ([g, re]) =>
          `<h3>${g}</h3>${PORT.filter(f => f.src === 'Schatting' && re.test(f.name))
            .map(
              f =>
                `<button class="suggest" data-act="altfood" data-k="${esc(f.key)}">${esc(f.name)} · ${nl((f.per.kcal * f.ug) / 100)} kcal</button>`,
            )
            .join('')}`,
      )
      .join('') + '<p class="dim">Schattingen van mij, geen officiële cijfers van de ketens.</p>',
  );
}
const SEASON = [
  'boerenkool, spruiten, witlof, prei, pastinaak, appel, peer',
  'boerenkool, witlof, prei, rode kool, appel, peer',
  'prei, witlof, spinazie, rabarber, appel',
  'rabarber, spinazie, asperges, radijs, raapstelen',
  'asperges, sla, radijs, spinazie, rabarber, aardbei',
  'aardbei, kers, doperwt, tuinboon, courgette, sla',
  'kers, framboos, blauwe bes, sperzieboon, courgette, tomaat',
  'pruim, braam, tomaat, paprika, komkommer, mais',
  'appel, peer, pruim, pompoen, bloemkool, broccoli',
  'appel, peer, pompoen, biet, paddenstoelen, knolselderij',
  'boerenkool, spruiten, pompoen, witlof, appel',
  'boerenkool, spruiten, rode kool, witlof, pastinaak, peer',
];
const seasonSheet = () =>
  show(
    'Nu in het seizoen',
    `<p class="dim">Nederland, globaal.</p>${SEASON[date(cur).getMonth()]
      .split(', ')
      .map(n => `<button class="suggest" data-act="seasonfind" data-k="${n}">${n}</button>`)
      .join('')}`,
  );

/* 13 eigen knoppen, 14 koffie en thee */
const HOT = {
  koffie: ['Koffie zwart', 'kop (150 ml)', 3, 0],
  melk: ['Koffie met melk', 'kop (150 ml)', 20, 1],
  capp: ['Cappuccino', 'kop (180 ml)', 75, 4],
  latte: ['Latte macchiato', 'glas (240 ml)', 130, 7],
  thee: ['Thee zonder suiker', 'kop (200 ml)', 2, 0],
  suiker: ['Suikerklontje', '1 stuk (4 g)', 16, 0],
};

Object.assign(A, {
  chatadd: () => {
    const items = chatItems;
    chatItems = [];
    add(items, { meal: nowMeal(), day: today(), stay: true });
    redraw();
  },
  fixgo: () => {
    const t = $('fix').value.trim();
    if (!t) return toast('Typ eerst wat er anders is.');
    const [q, img] = lastAsk || ['Pas deze lijst aan.'],
      list = JSON.stringify(draft.map(e => ({ name: e.name, portion: e.portion, kcal: R(e.kcal * e.q) })));
    stack.pop();
    ask(
      `${q}\nEerdere schatting: ${list}. Correctie van de gebruiker: ${JSON.stringify(t)}. Geef de volledige verbeterde lijst en stel geen vragen.`,
      img,
    );
  },
  pname: () => {
    const g = sel.grams,
      f = sel.food;
    if (!g) return toast('Kies eerst een hoeveelheid.');
    show(
      'Eigen portie',
      field('pnm', `Naam voor ${g} ${f.ml ? 'ml' : 'g'}`, 'text', 'Mijn kom'),
      go1('pnsave', 'Bewaar'),
    );
  },
  pnsave: () => {
    const k = sel.food.key,
      m = doc('portions').map || {},
      n = $('pnm').value.trim() || 'Mijn portie';
    if (
      save('portions', {
        ...doc('portions'),
        map: { ...m, [k]: [{ n: n.slice(0, 30), g: sel.grams }, ...(m[k] || []).filter(x => x.n !== n)].slice(0, 6) },
      })
    )
      back();
  },
  rawgo: b => {
    const g = num($('rawg').value, 3000);
    if (!g) return;
    sel.grams = R(g * +b.dataset.g);
    $('gr').value = sel.grams;
    drawLive();
    toast(`${g} g rauw is ongeveer ${sel.grams} g bereid`);
  },
  part: b => {
    const w = num($('whole').value, 20000);
    if (!w) return toast('Vul eerst het totaal in.');
    sel.grams = R(w / +b.dataset.g);
    $('gr').value = sel.grams;
    drawLive();
  },
  altfood: b => {
    const f = findFood(b.dataset.k);
    if (f) foodSheet(f);
  },
  comparefood: () => compareSheet(sel.food),
  tofolder: () =>
    show(
      'In welke map?',
      () =>
        `${folders()
          .map((f, i) => `<button class="suggest" data-act="folderadd" data-i="${i}">📁 ${esc(f.name)}</button>`)
          .join('')}${field('fname', 'Nieuwe map', 'text')}`,
      go1('foldernew', 'Maak map'),
    ),
  folderadd: (b, i) => {
    const l = copy(folders());
    if (!l[i].keys.includes(sel.food.key)) l[i].keys.push(sel.food.key);
    if (save('folders', { list: l })) {
      back();
      toast('In de map gezet');
    }
  },
  foldernew: () => {
    const n = $('fname').value.trim();
    if (!n) return toast('Geef de map een naam.');
    if (save('folders', { list: [...folders(), { name: n.slice(0, 30), keys: [sel.food.key] }] })) {
      back();
      toast('Map gemaakt');
    }
  },
  folders: folderList,
  folderdel: (b, i) => {
    const before = copy(doc('folders'));
    if (save('folders', { list: folders().filter((_, j) => j !== i) })) {
      redraw();
      toast('Map verwijderd', () => {
        save('folders', before);
        redraw();
      });
    }
  },
  foodpic: () => {
    const n = sel.food.name;
    if (ownPics[n]) {
      delete ownPics[n];
      lset('pics', ownPics);
      return redraw();
    }
    pickImage(async f => {
      const u = await small(f, 128);
      ownPics[n] = u;
      if (lset('pics', ownPics)) redraw();
      else delete ownPics[n];
    });
  },
  /* etiket uit het menu: geen barcode */
  labelonly: () => {
    fileCode = '';
    pick('label');
  },
  /* etiket na een onbekende barcode: onthouden */
  label: () => pick('label'),
  ingredients,
  multi: multiSheet,
  pickall: () => {
    day().entries.forEach(e => picked.add(e.id));
    redraw();
  },
  cday: b => {
    const k = b.dataset.k;
    copyDays.has(k) ? copyDays.delete(k) : copyDays.add(k);
    redraw();
  },
  mdel: () => {
    if (chosen()) {
      removeEntries(picked);
      closeAll();
    }
  },
  mmove: (b, i) => {
    if (!chosen()) return;
    const k = cur,
      d = day(k),
      before = copy(d);
    d.entries = d.entries.map(e => (picked.has(e.id) ? { ...e, meal: i } : e));
    if (save('day-' + k, d)) {
      closeAll();
      toast('Verplaatst naar ' + MEALS[i].toLowerCase(), () => save('day-' + k, before));
    }
  },
  mcopy: () => {
    if (!chosen()) return;
    const targets = [...copyDays].filter(k => k !== cur);
    if (!targets.length) return toast('Kies een of meer dagen.');
    const es = day().entries.filter(e => picked.has(e.id)),
      befores = targets.map(k => [k, copy(day(k))]);
    for (const k of targets) {
      const d = day(k);
      d.entries = [
        ...d.entries,
        ...es.map(({ plan, t, ...e }) => ({ ...e, id: uid(), ...(k > today() ? { plan: true } : {}) })),
      ];
      save('day-' + k, d);
    }
    closeAll();
    toast(`Gekopieerd naar ${targets.length} dag(en)`, () => befores.forEach(([k, d]) => save('day-' + k, d)));
  },
  trash: () =>
    show(
      'Prullenbak',
      () =>
        (doc('trash').list || [])
          .map(
            (x, i) =>
              `<div class="item"><span class="grow" style="padding:10px 0">${esc(x.e.name)}<br><span class="dim">${label(x.d)} · ${nl(x.e.kcal * x.e.q)} kcal</span></span><button data-act="restore" data-i="${i}">Terugzetten</button></div>`,
          )
          .join('') || '<p class="dim">De prullenbak is leeg.</p>',
    ),
  restore: (b, i) => {
    const l = [...doc('trash').list],
      [x] = l.splice(i, 1),
      d = day(x.d);
    if (!d.entries.some(e => e.id === x.e.id)) d.entries = [...d.entries, x.e];
    if (save('day-' + x.d, d) && save('trash', { list: l })) redraw();
  },
  together: (b, i) => {
    const t = together();
    if (t) add([{ ...t.items[i] }], { meal: t.last.meal });
  },
  out: outSheet,
  outadd: b =>
    add(
      [
        {
          name: 'Uit eten (' + b.dataset.k.toLowerCase() + ')',
          portion: 'ruwe schatting ±40%',
          kcal: +b.dataset.g,
          p: +b.dataset.g * 0.05,
          c: +b.dataset.g * 0.1,
          f: +b.dataset.g * 0.045,
        },
      ],
      { meal: nowMeal() },
    ),
  plate: plateSheet,
  plateadd: () =>
    add([{ name: 'Bord eten', portion: `${plate.veg}/${plate.carb}/${plate.prot} verdeling`, ...plateKcal() }], {
      meal: nowMeal(),
    }),
  ware: wareSheet,
  waresave: () => {
    if (
      save('portions', {
        ...doc('portions'),
        tableware: {
          glass: R(num($('wg').value, 1000)),
          bowl: R(num($('wb').value, 2000)),
          plate: R(num($('wp').value, 50)),
        },
      })
    )
      closeAll();
  },
  chains: chainSheet,
  season: seasonSheet,
  seasonfind: b => {
    stack = [];
    openAdd();
    query = b.dataset.k;
    paint();
  },
  hot: b => {
    const [name, portion, kcal, c] = HOT[b.dataset.k];
    add([{ name, portion, kcal, c, ref: 'k:' + b.dataset.k }], { meal: nowMeal(), stay: true });
  },
  quickfav: (b, i) => {
    const f = favs().find(f => f.name === pref().quick?.[i]);
    if (f) add(f.items, { meal: nowMeal() });
  },
  quickset: () =>
    show(
      'Eigen snelknoppen',
      () =>
        `<p class="dim">Kies tot 4 favorieten voor het beginscherm.</p>${
          favs()
            .map((f, i) =>
              lsw('quicktoggle', '⭐', esc(f.name), (pref().quick || []).includes(f.name), ` data-i="${i}"`),
            )
            .join('') || '<p class="dim">Maak eerst een favoriet met ☆ bij een product.</p>'
        }`,
    ),
  quicktoggle: (b, i) => {
    const n = favs()[i].name,
      q = pref().quick || [];
    setPref({ quick: q.includes(n) ? q.filter(x => x !== n) : [...q, n].slice(-4) });
    redraw();
  },
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'gr' && sel) {
    const v = calcExpr(t.value);
    if (v !== null) {
      sel.grams = Math.min(Math.max(R(v), 0), 5000);
      drawLive();
    }
  } else if (t.dataset.plate) {
    plate[t.dataset.plate] = +t.value;
    $('v-' + t.dataset.plate).textContent = t.value;
    drawPlate();
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.pick !== undefined) t.checked ? picked.add(t.dataset.pick) : picked.delete(t.dataset.pick);
});
