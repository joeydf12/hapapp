'use strict';
// Foto's bij maaltijden

/* 66 maaltijdfoto's */
const askBase = ask;
let lastShot = null;
ask = (text, img) => {
  lastShot = img && askKind === 'meal' ? [].concat(img)[0] : null;
  return askBase(text, img);
};
const confirmBase = A.confirm;
A.confirm = b => {
  const shot = lastShot,
    name = draft.map(x => x.name).join(', '),
    kcal = total(draft).kcal;
  confirmBase(b);
  if (shot && !sheetOpen()) {
    lastShot = null;
    small(shot, 220).then(u =>
      lset('mealpics', [{ d: cur, u, name: name.slice(0, 80), kcal: R(kcal) }, ...lget('mealpics', [])].slice(0, 30)),
    );
  }
};

Object.assign(A, {
  applytrend: () => {
    const a = advice(),
      g = doc('profile');
    if (!a) return;
    const f = R((a.kcal * 0.3) / 9);
    if (save('profile', { ...g, kcal: a.kcal, f, c: Math.max(R((a.kcal - g.p * 4 - f * 9) / 4), 0) }))
      toast(`Nieuw doel: ${nl(a.kcal)} kcal`, () => save('profile', g));
  },
  maintain: () => {
    const g = doc('profile'),
      kg = weights().at(-1).kg,
      kcal = Math.max(
        R(((10 * kg + 6.25 * g.cm - 5 * g.age + (g.sex === 'm' ? 5 : -161)) * g.act) / 10) * 10,
        floorFor(g.sex),
      ),
      p = R(Math.min(kg, 100) * 1.2),
      f = R((kcal * 0.3) / 9);
    if (save('profile', { ...g, kg, aim: 0, kcal, p, f, c: R((kcal - p * 4 - f * 9) / 4) }))
      toast('Onderhoud gestart', () => save('profile', g));
  },
  measure: () => show('Meten', field('mw', 'Taille (cm)') + field('mh', 'Heup (cm)'), go1('msave', 'Bewaar')),
  msave: () => {
    const w = num($('mw').value, 300),
      h = num($('mh').value, 300);
    if (!w && !h) return toast('Vul een maat in.');
    if (
      save('body', {
        list: [...(doc('body').list || []).filter(x => x.d !== today()), { d: today(), waist: w, hip: h }].slice(-500),
      })
    )
      closeAll();
  },
  progadd: () =>
    pickImage(async f => {
      const u = await small(f, 360),
        l = lget('progress', []);
      if (l.length >= 12) return toast('Maximaal 12. Verwijder eerst een oude foto.');
      if (lset('progress', [...l, { d: today(), u }])) render();
    }),
  progdel: (b, i) => {
    const l = lget('progress', []);
    l.splice(i, 1);
    lset('progress', l);
    render();
  },
  daymood: daySheet,
  sleepsave: () => {
    setDay(d => (d.sleep = num($('slp').value, 24)));
    toast('Bewaard');
  },
  mealmark: (b, i) =>
    setDay(d => {
      const k = b.dataset.k,
        v = +b.dataset.g;
      d[k] = { ...d[k] };
      d[k][i] = d[k][i] === v ? null : v;
    }),
  symptom: b =>
    setDay(d => {
      const k = b.dataset.k,
        s = d.symptoms || [];
      d.symptoms = s.includes(k) ? s.filter(x => x !== k) : [...s, k];
    }),
  period1: () => setDay(d => (d.period = !d.period)),
  took: (b, i) =>
    setDay(d => {
      const n = pref().meds[i],
        s = d.taken || [];
      d.taken = s.includes(n) ? s.filter(x => x !== n) : [...s, n];
    }),
  medlist: () =>
    show(
      'Mijn lijst',
      '<label for="meds">Eén per regel</label><textarea id="meds" rows="6">' +
        esc((pref().meds || []).join('\n')) +
        '</textarea>',
      go1('medsave', 'Bewaar'),
    ),
  medsave: () => {
    setPref({
      meds: $('meds')
        .value.split('\n')
        .map(x => x.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 15),
    });
    back();
  },
  glusave: () => {
    const v = num($('glu').value, 60);
    if (!v) return;
    setDay(d => (d.glucose = [...(d.glucose || []), { t: new Date().toTimeString().slice(0, 5), v }]));
  },
  calendar: calendarSheet,
  calstep: b => {
    const d = date(calMonth + '-15');
    d.setMonth(d.getMonth() + +b.dataset.g);
    calMonth = iso(d).slice(0, 7);
    redraw();
  },
  opendagc: b => {
    cur = b.dataset.k;
    stack = [];
    paint();
    go('vandaag');
  },
  reports: reportsSheet,
  doctor: doctorReport,
  dsearch: searchDiary,
  timeline,
  mealpics: () =>
    show(
      'Fototijdlijn',
      () =>
        `<div class="photos">${lget('mealpics', [])
          .map(
            p =>
              `<figure><img src="${p.u}" alt="${esc(p.name)}"><figcaption>${label(p.d)} · ${nl(p.kcal)} kcal<br>${esc(p.name)}</figcaption></figure>`,
          )
          .join(
            '',
          )}</div><p class="dim">Foto's van maaltijden die je via Foto toevoegt. Alleen op dit apparaat, de laatste 30.</p>`,
    ),
  nutpick: () =>
    show('Voedingsstoffen op je dagboek', () =>
      Object.entries(NUTS)
        .map(([k, v]) => lsw('nuttoggle', '🧪', v[0], (pref().nutr || []).includes(k), ` data-k="${k}"`))
        .join(''),
    ),
  nuttoggle: b => {
    const k = b.dataset.k,
      l = pref().nutr || [];
    setPref({ nutr: l.includes(k) ? l.filter(x => x !== k) : [...l, k] });
    redraw();
  },
  askdiary: () => {
    const q = $('askd').value.trim();
    if (!q) return toast('Typ eerst je vraag.');
    coachSheet();
    send(q);
  },
});
