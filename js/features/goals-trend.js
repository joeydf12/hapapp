'use strict';
// Doelen, reeks en trend

/* uitbreidingen deel 2: doel, lichaam, gevoel en inzicht */
const avgOf = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const weights = () => doc('weights').list || [];
const days = (a, b) => Math.round((date(b) - date(a)) / 864e5);

/* 39, 40 ander doel in het weekend en op sportdagen */
const goalsBase = goals;
goals = () => {
  const g = goalsBase();
  if (g.example) return g;
  const p = pref(),
    we = p.weekend || 0,
    sp = p.sportExtra || 0;
  let k = g.kcal;
  if (we) k += [0, 6].includes(date(cur).getDay()) ? we : -Math.round((we * 2) / 5 / 10) * 10;
  if (sp && day(cur).sport > 0) k += sp;
  return k === g.kcal ? g : { ...g, kcal: Math.max(k, floorFor(g.sex)) };
};
/* 80 rustdag spaart je reeks */
const streakBase = streak;
streak = () => {
  if (!pref().restday) return streakBase();
  let n = 0,
    k = day(today()).entries.length ? today() : shift(today(), -1),
    last = 99;
  for (let i = 0; i < 2000; i++, k = shift(k, -1), last++) {
    if (day(k).entries.length) n++;
    else if (last >= 6 && day(shift(k, -1)).entries.length) last = 0;
    else break;
  }
  return n;
};

/* 35-37, 41-43 trend */
function trend() {
  const w = weights().filter(x => days(x.d, today()) <= 28);
  if (w.length < 3 || days(w[0].d, w.at(-1).d) < 14) return null;
  const xs = w.map(x => days(w[0].d, x.d)),
    ys = w.map(x => x.kg),
    mx = avgOf(xs),
    my = avgOf(ys);
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const intake = [...Array(28)].map((_, i) => total(day(shift(today(), -i - 1)).entries).kcal).filter(k => k >= 800);
  return {
    slope,
    intake: intake.length >= 10 ? avgOf(intake) : 0,
    n: intake.length,
    span: days(w[0].d, w.at(-1).d),
    change: ys.at(-1) - ys[0],
  };
}
function advice() {
  const g = doc('profile'),
    t = trend();
  if (!g.kcal || !t || !t.intake) return null;
  const use = t.intake - t.slope * 7700,
    want = use + (g.aim || 0);
  const kcal = Math.max(R(Math.min(Math.max(want, g.kcal - 200), g.kcal + 200) / 10) * 10, floorFor(g.sex));
  const low = g.cm && weights().at(-1).kg / (g.cm / 100) ** 2 < 18.5;
  return { t, use: R(use / 10) * 10, kcal: low && kcal < g.kcal ? g.kcal : kcal };
}
function goalExtras() {
  const g = doc('profile'),
    w = weights();
  if (!w.length || !g.kcal) return '';
  const last = w.at(-1).kg,
    first = w[0].kg,
    a = advice(),
    t = trend();
  let h = '';
  h += `<section class="card"><h2>Doel bijstellen op je trend</h2>${a ? `<p>Je at gemiddeld ${nl(a.t.intake)} kcal (${a.t.n} dagen) en je gewicht veranderde ${nl(a.t.slope * 7, 2)} kg per week. Dan verbruik je ongeveer <b>${nl(a.use)} kcal</b> per dag.</p>${a.kcal !== g.kcal ? `<p>Voorstel: van ${nl(g.kcal)} naar <b>${nl(a.kcal)} kcal</b>. Hap verandert hooguit 200 kcal per keer en blijft boven ${nl(floorFor(g.sex))}.</p>${go1('applytrend', 'Neem over')}` : '<p>Je doel past bij je trend. Niets veranderen.</p>'}<p class="dim">Klopt alleen als je ook alles invult.</p>` : '<p class="dim">Nodig: 3 wegingen over 2 weken en 10 ingevulde dagen.</p>'}</section>`;
  if (g.target && last > g.target) {
    const rate = t && t.slope < -0.01 ? -t.slope * 7 : g.aim < 0 ? (-g.aim * 7) / 7700 : 0;
    if (rate) {
      const weeks = (last - g.target) / rate;
      h += `<section class="card"><h2>Verwachte datum</h2><p>${weeks > 104 ? 'Meer dan 2 jaar bij dit tempo.' : `Rond <b>${date(shift(today(), R(weeks * 7))).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}</b>`}</p><p class="dim">Bij ${nl(rate, 2)} kg per week (${t && t.slope < -0.01 ? 'jouw trend' : 'je gekozen tempo'}). Een schatting, geen belofte.</p></section>`;
    }
  }
  if (g.target && last <= g.target && g.aim < 0)
    h += `<section class="card note"><h2>🎉 Doel bereikt</h2><p>Schakel naar onderhoud: je doel gaat omhoog en je houdt dit gewicht vast.</p>${go1('maintain', 'Start onderhoud')}</section>`;
  if (g.aim < 0 && t && t.span >= 18 && Math.abs(t.change) < 0.3)
    h +=
      '<section class="card"><h2>Plateau?</h2><p>Je gewicht staat ongeveer 3 weken stil. Dat hoort erbij. Kijk eerst of olie, saus, drinken en weekenden volledig ingevuld zijn. Iets meer wandelen helpt vaak. Ga niet onder je minimum eten.</p></section>';
  const steps = [...Array(Math.max(0, Math.floor((first - Math.min(...w.map(x => x.kg))) / 2.5)))].map(
    (_, i) => (i + 1) * 2.5,
  );
  const next = (steps.length + 1) * 2.5;
  if (g.aim < 0)
    h += `<section class="card"><h2>Tussendoelen</h2><div class="row wrap">${steps.map(s => `<span class="pill">✓ −${nl(s, 1)} kg</span>`).join('')}</div>${!g.target || first - next >= g.target ? `<p class="dim">Volgende: ${nl(first - next, 1)} kg</p>` : ''}</section>`;
  return h;
}
