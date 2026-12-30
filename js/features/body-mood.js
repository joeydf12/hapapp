'use strict';
// Lichaam en gevoel

/* 46, 47 maten en voortgangsfoto's */
function bodyCards() {
  let h = '';
  if (has('body')) {
    const l = doc('body').list || [];
    h += `<section class="card"><div class="row"><h2 class="grow">📏 Maten</h2><button data-act="measure">Meten</button></div>${
      l.length
        ? `<table>${[...l]
            .reverse()
            .slice(0, 8)
            .map(
              x =>
                `<tr><td>${label(x.d)}</td><td>${x.waist ? 'taille ' + nl(x.waist, 1) : ''} ${x.hip ? '· heup ' + nl(x.hip, 1) : ''} cm</td></tr>`,
            )
            .join('')}</table>`
        : '<p class="dim">Meet op hetzelfde moment van de dag.</p>'
    }</section>`;
  }
  if (has('pics')) {
    const l = lget('progress', []);
    h += `<section class="card"><div class="row"><h2 class="grow">📸 Voortgangsfoto's</h2><button data-act="progadd">Foto</button></div><div class="photos">${l.map((p, i) => `<figure><img src="${p.u}" alt="Foto van ${label(p.d)}"><figcaption>${label(p.d)} <button class="quiet" data-act="progdel" data-i="${i}" aria-label="Verwijder foto">✕</button></figcaption></figure>`).join('')}</div><p class="dim">Alleen op dit apparaat bewaard, niet in je account. Maximaal 12.</p></section>`;
  }
  return h;
}
const weightBase = viewWeight;
viewWeight = () => weightBase() + goalExtras() + bodyCards();

/* 48-57 hoe was je dag */
const WHY = ['Honger', 'Verveling', 'Stress', 'Gezellig', 'Lekkere trek', 'Gewoonte'],
  MOODS = ['😄', '🙂', '😐', '😕', '😞'],
  SYMPTOMS = ['Opgeblazen', 'Buikpijn', 'Misselijk', 'Hoofdpijn', 'Moe', 'Brandend maagzuur', 'Verstopping'];
const MODS = {
  sleep: 'Slaap',
  mood: 'Stemming en waarom je at',
  full: 'Verzadiging na het eten',
  symptoms: 'Klachten',
  period: 'Cyclus',
  meds: 'Medicatie en supplementen',
  appetite: 'Weinig eetlust: eiwit voorop',
  glucose: 'Bloedsuiker noteren',
  body: 'Taille en heup',
  pics: 'Voortgangsfoto’s',
};
const DAYMODS = ['sleep', 'mood', 'full', 'symptoms', 'period', 'meds', 'glucose'];
function daySheet() {
  show('Hoe was je dag?', () => {
    const d = day(),
      chip = (act, on, t, x) => `<button class="${on ? 'on' : ''}" data-act="${act}"${x}>${t}</button>`;
    let h = '';
    if (has('sleep')) h += field('slp', 'Uren geslapen', 'decimal', d.sleep || '') + go1('sleepsave', 'Bewaar slaap');
    if (has('mood') || has('full'))
      MEALS.forEach((m, i) => {
        if (!d.entries.some(e => e.meal === i && !e.plan)) return;
        h += `<h3>${m}</h3>`;
        if (has('mood'))
          h += `<div class="chips">${MOODS.map((x, j) => chip('mealmark', d.mood?.[i] === j, x, ` data-k="mood" data-i="${i}" data-g="${j}" aria-label="Stemming ${j + 1}"`)).join('')}</div><div class="chips">${WHY.map((x, j) => chip('mealmark', d.why?.[i] === j, x, ` data-k="why" data-i="${i}" data-g="${j}"`)).join('')}</div>`;
        if (has('full'))
          h += `<div class="chips">${['Nog trek', 'Precies goed', 'Te vol'].map((x, j) => chip('mealmark', d.full?.[i] === j, x, ` data-k="full" data-i="${i}" data-g="${j}"`)).join('')}</div>`;
      });
    if (has('symptoms'))
      h += `<h3>Klachten</h3><div class="wrapchips">${SYMPTOMS.map(x => chip('symptom', d.symptoms?.includes(x), x, ` data-k="${x}"`)).join('')}</div><p class="dim">Houden klachten aan? Ga naar de huisarts.</p>`;
    if (has('period'))
      h += `<h3>Cyclus</h3><div class="chips">${chip('period1', d.period, 'Ongesteld vandaag', '')}</div>${periodText()}`;
    if (has('meds'))
      h += `<h3>Ingenomen</h3><div class="wrapchips">${(pref().meds || []).map((x, i) => chip('took', d.taken?.includes(x), esc(x), ` data-i="${i}"`)).join('') || '<span class="dim">Nog geen lijst.</span>'}</div><button class="quiet" data-act="medlist">Lijst aanpassen</button>`;
    if (has('glucose'))
      h += `<h3>Bloedsuiker (mmol/l)</h3>${(d.glucose || []).map(x => `<p class="dim">${x.t}: ${nl(x.v, 1)}</p>`).join('')}<div class="row"><input id="glu" class="grow" inputmode="decimal" aria-label="Bloedsuiker"><button data-act="glusave">Noteer</button></div><p class="dim">Hap noteert alleen en geeft hier geen advies.</p>`;
    return h || '<p class="dim">Zet bij Ik → Extra bijhouden aan wat je wilt volgen.</p>';
  });
}
function periodText() {
  const starts = dayKeys().filter(k => day(k).period && !day(shift(k, -1)).period);
  if (starts.length < 2) return '<p class="dim">Na twee cycli zie je een verwachting.</p>';
  const gaps = starts
    .slice(1)
    .map((k, i) => days(starts[i], k))
    .filter(n => n > 15 && n < 60);
  if (!gaps.length) return '';
  return `<p class="dim">Gemiddeld ${R(avgOf(gaps))} dagen. Volgende rond ${label(shift(starts.at(-1), R(avgOf(gaps)))).toLowerCase()}. Vlak ervoor weeg je vaak iets meer door vocht.</p>`;
}
const setDay = fn => {
  const d = day();
  fn(d);
  save('day-' + cur, d);
  if (sheetOpen()) redraw();
};
