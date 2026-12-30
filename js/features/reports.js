'use strict';
// Extra inzichten en rapporten

/* 45 eiwit verdeeld, 67 gekozen voedingsstoffen, 56 */
const NUTS = {
  fib: ['Vezels', 'g'],
  sug: ['Suikers', 'g'],
  sat: ['Verzadigd vet', 'g'],
  salt: ['Zout', 'g'],
  veg: ['Groente', 'g'],
  fruit: ['Fruit', 'g'],
  ca: ['Calcium', 'mg'],
  fe: ['IJzer', 'mg'],
  vd: ['Vitamine D', 'µg'],
  b12: ['B12', 'µg'],
  vc: ['Vitamine C', 'mg'],
};
function nutCard(d) {
  const sel = pref().nutr || [];
  if (!sel.length) return '';
  const x = extras(d.entries);
  return `<section class="card"><h2>Mijn voedingsstoffen</h2><table>${sel.map(k => `<tr><td>${NUTS[k][0]}</td><td>${nl(x[k], 1)} ${NUTS[k][1]}</td></tr>`).join('')}</table></section>`;
}
function proteinCard(d, g) {
  const per = MEALS.map((m, i) => total(d.entries.filter(e => e.meal === i)).p),
    low = has('appetite');
  if (!pref().protsplit && !low) return '';
  return `<section class="card"><h2>💪 Eiwit over de dag</h2>${MEALS.map((m, i) => `<div class="row"><span class="grow">${m}</span><b>${R(per[i])} g</b></div><div class="bar"><i style="width:${Math.min((per[i] / (g.p / 3)) * 100, 100)}%;background:var(--leaf)"></i></div>`).join('')}<p class="dim">Verdeel het over de dag, ongeveer ${R(g.p / 3)} g per hoofdmaaltijd.</p>${low ? '<p>Weinig trek? Begin met het eiwit. Klein en makkelijk: kwark, skyr, een gekookt ei, kipfilet of een glas melk. Lukt eten dagenlang niet, bel je arts.</p>' : ''}</section>`;
}

/* 53, 58-61, 63-66 inzichten */
const filled = () => dayKeys().filter(k => k <= today() && day(k).entries.some(e => !e.plan));
function top3() {
  const keys = [...Array(14)].map((_, i) => shift(today(), -i - 1)).filter(k => day(k).entries.some(e => !e.plan));
  if (keys.length < 3) return [];
  const g = goalsBase(),
    x = keys.map(k => ({ ...extras(day(k).entries), t: total(day(k).entries), w: day(k).water })),
    a = f => avgOf(x.map(f));
  return [
    [a(y => y.t.p) / g.p, 'Meer eiwit', `gemiddeld ${R(a(y => y.t.p))} van ${g.p} g. Voeg kwark, ei of kip toe.`],
    [a(y => y.veg) / 250, 'Meer groente', `gemiddeld ${R(a(y => y.veg))} van 250 g.`],
    [a(y => y.fruit) / 200, 'Meer fruit', `gemiddeld ${R(a(y => y.fruit))} van 200 g.`],
    [
      a(y => y.w) / (g.water || 8),
      'Meer water',
      `gemiddeld ${nl(
        a(y => y.w),
        1,
      )} glazen.`,
    ],
    [
      g.kcal /
        Math.max(
          a(y => y.t.kcal),
          1,
        ),
      'Dichter bij je caloriedoel',
      `gemiddeld ${nl(a(y => y.t.kcal))} kcal, doel ${nl(g.kcal)}.`,
    ],
    [
      (a(y => y.all) * 0.12) /
        Math.max(
          a(y => y.drink),
          1,
        ),
      'Minder calorieën uit drinken',
      `${nl(a(y => y.drink))} kcal per dag komt uit drinken.`,
    ],
  ]
    .filter(r => r[0] < 0.9)
    .sort((p, q) => p[0] - q[0])
    .slice(0, 3);
}
function complaintFoods() {
  const all = filled().slice(-90),
    bad = all.filter(k => day(k).symptoms?.length),
    good = all.filter(k => !day(k).symptoms?.length);
  if (bad.length < 3 || good.length < 3) return [];
  const rate = list => {
    const m = new Map();
    list.forEach(k =>
      new Set(day(k).entries.map(e => e.name)).forEach(n => m.set(n, (m.get(n) || 0) + 1 / list.length)),
    );
    return m;
  };
  const a = rate(bad),
    b = rate(good);
  return [...a]
    .map(([n, v]) => [n, v - (b.get(n) || 0), v])
    .filter(r => r[1] > 0.25 && r[2] * bad.length >= 2)
    .sort((p, q) => q[1] - p[1])
    .slice(0, 5);
}
let calMonth = '';
function calendarSheet() {
  calMonth = cur.slice(0, 7);
  show('Kalender', () => {
    const first = date(calMonth + '-01'),
      n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(),
      pad = (first.getDay() + 6) % 7,
      g = goalsBase();
    return `<div class="row"><button data-act="calstep" data-g="-1" aria-label="Vorige maand">‹</button><b class="grow center">${first.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })}</b><button data-act="calstep" data-g="1" aria-label="Volgende maand">›</button></div><div class="calgrid">${'ma di wo do vr za zo'
      .split(' ')
      .map(d => `<small>${d}</small>`)
      .join('')}${'<span></span>'.repeat(pad)}${[...Array(n)]
      .map((_, i) => {
        const k = calMonth + '-' + String(i + 1).padStart(2, '0'),
          k2 = total(day(k).entries).kcal;
        return `<button data-act="opendagc" data-k="${k}">${i + 1}<i class="${!k2 ? '' : k2 <= g.kcal * 1.05 ? 'good' : 'hi'}"></i></button>`;
      })
      .join('')}</div><p class="dim">Groen: rond of onder je doel. Geel: erboven.</p>`;
  });
}
function periodStats(prefix) {
  const keys = filled().filter(k => k.startsWith(prefix)),
    w = weights().filter(x => x.d.startsWith(prefix));
  if (!keys.length) return null;
  const t = keys.map(k => total(day(k).entries));
  const m = new Map();
  keys.forEach(k => day(k).entries.forEach(e => m.set(e.name, (m.get(e.name) || 0) + 1)));
  return {
    n: keys.length,
    kcal: avgOf(t.map(x => x.kcal)),
    p: avgOf(t.map(x => x.p)),
    good: t.filter(x => x.kcal <= goalsBase().kcal * 1.05).length,
    kg: w.length > 1 ? w.at(-1).kg - w[0].kg : null,
    top: [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(x => x[0]),
  };
}
function reportsSheet() {
  const months = [...new Set(filled().map(k => k.slice(0, 7)))].reverse().slice(0, 12),
    years = [...new Set(filled().map(k => k.slice(0, 4)))].reverse();
  const card = (t, s) =>
    `<section class="card"><h2>${t}</h2><p>${s.n} dagen ingevuld · gemiddeld ${nl(s.kcal)} kcal en ${nl(s.p)} g eiwit<br>${s.good}× rond of onder je doel${s.kg !== null ? `<br>Gewicht: ${s.kg > 0 ? '+' : ''}${nl(s.kg, 1)} kg` : ''}<br><span class="dim">Meest gegeten: ${esc(s.top.join(', '))}</span></p></section>`;
  show(
    'Maand en jaar',
    years.map(y => card('Jaar ' + y, periodStats(y))).join('') +
      months
        .map(m => card(date(m + '-15').toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' }), periodStats(m)))
        .join('') || '<p class="dim">Nog niets ingevuld.</p>',
  );
}
async function doctorReport() {
  const dl = await downloader();
  if (!dl) return toast('Downloaden kan hier niet.');
  const keys = filled().filter(k => days(k, today()) < 30),
    g = goalsBase(),
    x = keys.map(k => ({ ...extras(day(k).entries), t: total(day(k).entries) })),
    a = f => nl(avgOf(x.map(f)), 1);
  const lines = [
    'RAPPORT HAP, laatste 30 dagen, gemaakt op ' + today(),
    '',
    `Ingevulde dagen: ${keys.length}`,
    `Doel: ${g.kcal} kcal, ${g.p} g eiwit`,
    `Gemiddeld: ${a(y => y.t.kcal)} kcal, ${a(y => y.t.p)} g eiwit, ${a(y => y.t.c)} g koolhydraten, ${a(y => y.t.f)} g vet`,
    `Vezels ${a(y => y.fib)} g, zout ${a(y => y.salt)} g, groente ${a(y => y.veg)} g, fruit ${a(y => y.fruit)} g (alleen waar bekend)`,
    '',
    'Gewicht:',
    ...weights()
      .slice(-12)
      .map(w => `  ${w.d}: ${w.kg} kg`),
    '',
    'Per dag:',
    ...keys.map(
      k =>
        `  ${k}: ${R(total(day(k).entries).kcal)} kcal${day(k).symptoms?.length ? ' · klachten: ' + day(k).symptoms.join(', ') : ''}`,
    ),
    '',
    'Zelf ingevuld, deels geschat. Geen medisch onderzoek.',
  ];
  try {
    await dl.save({ filename: 'hap-rapport.txt', data: lines.join('\n') });
  } catch (e) {
    toast('Download niet gelukt.');
  }
}
function searchDiary() {
  show(
    'Zoek in dagboek',
    '<input id="dq" type="search" placeholder="bv. pizza" aria-label="Zoek in je dagboek"><div id="dres"></div>',
    '',
    () => {
      $('dq').oninput = e => {
        const q = norm(e.target.value.trim()),
          out = [];
        if (q.length > 1)
          for (const k of dayKeys().reverse()) {
            for (const x of day(k).entries) if (norm(x.name).includes(q)) out.push([k, x]);
            if (out.length > 60) break;
          }
        $('dres').innerHTML =
          (q.length > 1 ? `<p class="dim">${out.length} gevonden</p>` : '') +
          out
            .slice(0, 60)
            .map(
              ([k, x]) =>
                `<button class="suggest" data-act="opendagc" data-k="${k}">${label(k)} · ${esc(x.name)} · ${nl(x.kcal * x.q)} kcal</button>`,
            )
            .join('');
      };
      $('dq').focus();
    },
  );
}
const timeline = () =>
  show('Eettijden', () => {
    const es = day()
      .entries.filter(e => !e.plan)
      .sort((a, b) => (a.t || '99').localeCompare(b.t || '99'));
    const late = filled()
      .slice(-14)
      .flatMap(k => {
        const t = day(k)
          .entries.map(e => e.t)
          .filter(Boolean)
          .sort();
        return t.length ? [[t[0], t.at(-1)]] : [];
      });
    const mean = i => {
      const m = R(avgOf(late.map(x => +x[i].slice(0, 2) * 60 + +x[i].slice(3))));
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    };
    return `<p class="dim">${label(cur)}</p>${es.map(e => `<div class="row item"><b style="width:52px">${e.t || '–'}</b><span class="grow">${esc(e.name)}</span><span class="dim">${nl(e.kcal * e.q)}</span></div>`).join('') || '<p class="dim">Nog leeg.</p>'}${late.length > 2 ? `<p>Laatste 2 weken: eerste hap rond ${mean(0)}, laatste rond ${mean(1)}.</p>` : ''}<p class="dim">De tijd is het moment van invullen.</p>`;
  });

const insightBase = viewInsight;
viewInsight = () => {
  const t = top3(),
    c = has('symptoms') ? complaintFoods() : [];
  const by = [...Array(7)]
    .map((_, i) => {
      const k = filled().filter(k => days(k, today()) < 90 && date(k).getDay() === (i + 1) % 7);
      return { i, n: k.length, v: avgOf(k.map(k => total(day(k).entries).kcal)) };
    })
    .filter(x => x.n >= 2)
    .map(x => ({
      ...x,
      off: Math.abs(x.v - goalsBase().kcal),
      name: ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'][x.i],
    }))
    .sort((a, b) => a.off - b.off);
  let h = '';
  if (t.length)
    h += `<section class="card"><h2>Je ${t.length === 1 ? 'grootste verbeterpunt' : t.length + ' grootste verbeterpunten'}</h2><ol>${t.map(r => `<li><b>${r[1]}</b><br><span class="dim">${r[2]}</span></li>`).join('')}</ol></section>`;
  if (by.length > 2)
    h += `<section class="card"><h2>Beste en lastigste dag</h2><p>Het dichtst bij je doel: <b>${by[0].name}</b> (${nl(by[0].v)} kcal)<br>Het lastigst: <b>${by.at(-1).name}</b> (${nl(by.at(-1).v)} kcal)</p></section>`;
  if (c.length)
    h += `<section class="card"><h2>Eten en klachten</h2><p class="dim">Vaker gegeten op dagen met klachten. Dit bewijst niets; bespreek het met je huisarts of diëtist.</p><table>${c.map(r => `<tr><td>${esc(r[0])}</td><td>${R(r[2] * 100)}% van de klachtdagen</td></tr>`).join('')}</table></section>`;
  h += `<section class="card"><h2>Vraag het je dagboek</h2><div class="row"><input id="askd" class="grow" placeholder="bv. wanneer at ik het meest?" aria-label="Vraag aan je dagboek"><button data-act="askdiary">Vraag</button></div></section>
  <div class="lines">${lrow('calendar', '🗓️', 'Kalender')}${lrow('reports', '📅', 'Maand- en jaaroverzicht')}${lrow('timeline', '⏰', 'Eettijden')}${lrow('mealpics', '🖼️', 'Fototijdlijn')}${lrow('dsearch', '🔎', 'Zoeken in dagboek')}${lrow('nutpick', '🧪', 'Voedingsstoffen kiezen')}${lrow('doctor', '🩺', 'Rapport voor diëtist of huisarts')}</div>`;
  const base = insightBase(),
    at = '<section class="card"><h2>Per maaltijd</h2>';
  return base.includes(at) ? base.replace(at, () => h + at) : base + h;
};
