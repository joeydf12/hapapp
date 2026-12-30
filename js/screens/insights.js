'use strict';
// Scherm: inzichten

/* ---------- inzichten ---------- */
function viewInsight() {
  const g = goals(),
    keys = [...Array(period)].map((_, i) => shift(today(), i - period + 1)),
    days = keys.map(k => ({
      k,
      t: total(day(k).entries),
      n: day(k).entries.filter(e => !e.plan).length,
      w: day(k).water,
      s: day(k).steps,
    }));
  /* gemiddelden over afgeronde dagen; vandaag telt alleen mee als er nog niets anders is */
  const filledDays = days.filter(x => x.n),
    finished = filledDays.filter(x => x.k !== today()),
    used = finished.length ? finished : filledDays,
    avg = (a, f) => (a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0),
    max = Math.max(g.kcal * 1.2, ...days.map(x => x.t.kcal));
  const prev = [...Array(period)]
    .map((_, i) => day(shift(today(), i - period * 2 + 1)))
    .filter(d => d.entries.length)
    .map(d => total(d.entries).kcal);
  const now = avg(used, x => x.t.kcal),
    before = avg(prev, x => x),
    change = before ? R(((now - before) / before) * 100) : null;
  const top = new Map();
  keys.forEach(k =>
    day(k).entries.forEach(e => {
      const v = top.get(e.name) || { k: 0, n: 0 };
      v.k += e.kcal * e.q;
      v.n++;
      top.set(e.name, v);
    }),
  );
  const list = [...top].sort((a, b) => b[1].k - a[1].k).slice(0, 8);
  const meals = MEALS.map((m, i) => avg(used, x => total(day(x.k).entries.filter(e => e.meal === i)).kcal));
  const good = used.filter(x => x.t.kcal <= g.kcal).length;
  const share = (n, key, goal, c) => {
    const v = avg(used, x => x.t[key]);
    return `<div class="macro"><span><b>${n}</b><small>${nl(v)} g per dag</small></span><div class="bar"><i style="width:${Math.min((v / goal) * 100, 100)}%;background:var(${c})"></i></div><em>${R((v / goal) * 100)}%</em></div>`;
  };
  const dayName = x =>
    period === 7
      ? date(x.k)
          .toLocaleDateString('nl-NL', { weekday: 'short' })
          .replace(/^./, c => c.toUpperCase())
      : '';
  const cards = insightCards();
  return `<h1 class="center">Inzichten</h1><div class="seg">${[7, 30, 90].map(p => `<button class="${p === period ? 'on' : ''}" data-act="period" data-i="${p}">${p} dagen</button>`).join('')}</div>
  ${
    used.length
      ? `<div class="row top"><div class="grow"><h2>Calorieën</h2><div class="huge">${nl(now)}</div><span class="dim">gemiddeld per dag${finished.length && filledDays.length > finished.length ? ', vandaag telt nog niet mee' : ''}</span></div>${change === null ? '' : pill(`${change > 0 ? '↗ +' : '↘ '}${change}%`)}</div>
  <div class="cols">${days.map(x => `<div data-act="opendag" data-k="${x.k}" class="${x.t.kcal > g.kcal ? 'over' : ''}" style="height:${(x.t.kcal / max) * 100}%" title="${label(x.k)}: ${R(x.t.kcal)}"></div>`).join('')}<hr style="bottom:${(g.kcal / max) * 100}%"></div>
  <div class="axis">${period === 7 ? days.map(x => `<span>${dayName(x)}</span>`).join('') : `<span>${label(keys[0])}</span><span>Vandaag</span>`}</div><p class="dim">Stippellijn is je doel. Tik op een staaf om die dag te openen.</p>
  <h2>Voedingsstoffen</h2>${share('Eiwit', 'p', g.p, '--leaf')}${share('Koolhydraten', 'c', g.c, '--sea')}${share('Vet', 'f', g.f, '--yolk')}
  <div class="trophy"><span aria-hidden="true">🏆</span><p>Over ${used.length} ingevulde ${used.length === 1 ? 'dag' : 'dagen'} zat je <b>${good}×</b> op of onder je doel.</p></div>
  <div class="grid3"><div class="stat"><b>${streak()}</b><span class="dim">dagen op rij</span></div><div class="stat"><b>${nl(
    avg(used, x => x.w),
    1,
  )}</b><span class="dim">glazen water</span></div><div class="stat"><b>${nl(avg(used, x => x.s))}</b><span class="dim">stappen</span></div></div>
  ${cards}<section class="card"><h2>Per maaltijd</h2><table>${MEALS.map((m, i) => `<tr><td>${m}</td><td>${nl(meals[i])} kcal</td></tr>`).join('')}</table></section>
  ${extraInsight(days, used, g)}
  <section class="card"><h2>Grootste calorieposten</h2><table>${list.map(([n, v]) => `<tr><td><span class="row">${pic(n, '', '', 34)}<span>${esc(n)} <span class="dim">${v.n}×</span></span></span></td><td>${nl(v.k)} kcal</td></tr>`).join('')}</table></section>`
      : '<section class="card center empty"><div class="star">⭐</div><p>Hier zie je je patronen zodra je iets hebt ingevuld.</p><button class="go" data-act="addnow">Eten toevoegen</button></section>' +
        cards
  }`;
}
