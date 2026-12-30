'use strict';
// Scherm: dagboek

/* ---------- dagboek ---------- */
const TILES = [
  ['pot', 't0'],
  ['fork', 't1'],
  ['dome', 't2'],
  ['apple', 't3'],
];
function viewDay() {
  const d = day(),
    g = goals(),
    t = total(d.entries),
    vac = doc('prefs').vacation,
    budget = g.kcal + (g.addSport ? d.sport : 0),
    left = R(budget - t.kcal),
    frac = Math.min(t.kcal / budget, 1);
  const monday = shift(cur, -((date(cur).getDay() + 6) % 7));
  const title = cur === today() ? 'Vandaag, ' : '';
  const nice =
    title +
    date(cur).toLocaleDateString('nl-NL', { weekday: title ? undefined : 'short', day: 'numeric', month: 'short' });
  const macro = (n, v, goal, c) =>
    `<div class="macro"><span><b>${n}</b><small>${R(v)} / ${goal} g</small></span><div class="bar"><i style="width:${Math.min((v / goal) * 100, 100)}%;background:var(${c})"></i></div><em>${R((v / goal) * 100)}%</em></div>`;
  let h = `<h1>Dagboek</h1><div class="datenav"><button class="quiet" data-act="prevday" aria-label="Vorige dag">${ic('left')}</button><button class="quiet grow" data-act="pickday">${esc(nice.charAt(0).toUpperCase() + nice.slice(1))}</button><button class="quiet" data-act="nextday" aria-label="Volgende dag">${ic('right')}</button></div>
  <div class="week">${[...Array(7)]
    .map((_, i) => {
      const k = shift(monday, i),
        dt = date(k),
        n = dt.toLocaleDateString('nl-NL', { weekday: 'short' });
      return `<button class="${k === cur ? 'on' : ''}" data-act="day" data-k="${k}" aria-label="${label(k)}">${n.charAt(0).toUpperCase() + n.slice(1)}<b>${dt.getDate()}</b><i class="${day(k).entries.length ? 'has' : ''}"></i></button>`;
    })
    .join('')}</div>
  ${cur !== today() ? '<button class="full" data-act="totoday">Terug naar vandaag</button>' : ''}
  ${g.example ? '<button class="go full" data-act="onboard">Stel je eigen doel in (1 minuut)</button>' : ''}
  <div class="ringrow"><div class="plate"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="50" cy="50" r="45" fill="none" stroke="var(${left < 0 ? '--yolk' : '--ring'})" stroke-width="7" stroke-linecap="round" stroke-dasharray="${frac * 282.7} 282.7" opacity="${frac ? 1 : 0}"/></svg><div><span class="big">${nl(vac ? R(t.kcal) : Math.abs(left))}</span><span>${vac ? 'kcal · vakantie' : left < 0 ? 'kcal boven doel' : 'kcal over'}</span></div></div>
  <dl><dt>Eten</dt><dd>${nl(t.kcal)} kcal</dd><dt>Doel${g.example ? ' (voorbeeld)' : ''}</dt><dd>${vac ? '–' : nl(budget) + ' kcal'}</dd></dl></div>
  ${macro('Eiwit', t.p, g.p, '--leaf')}${macro('Koolhydraten', t.c, g.c, '--sea')}${macro('Vet', t.f, g.f, '--yolk')}
  <div class="row ask"><input id="homesaid" class="grow" aria-label="Wat heb je gegeten?" placeholder="${cur > today() ? 'Wat ga je eten?' : 'Wat heb je gegeten?'}" value="${esc(homeSaid)}" enterkeyhint="go"><button class="go" data-act="homego">${hasAi ? 'Schatten' : 'Voeg toe'}</button></div>
  ${quickRow()}`;
  h += shortcuts(d) + dayTools(d, g) + routineBlock();
  h += `<div class="meals">${MEALS.map((m, i) => `<button class="${TILES[i][1]}" data-act="addto" data-i="${i}" aria-label="Voeg toe aan ${m}">${ic(TILES[i][0], 30)}<span>${m}</span><b>+</b></button>`).join('')}</div>`;
  h += extraTop(d, g);
  MEALS.forEach((m, i) => {
    const es = d.entries.filter(e => e.meal === i);
    if (!es.length) return;
    h += `<section class="card"><div class="row"><h2 class="grow">${m}</h2><b>${nl(total(es).kcal)} kcal</b></div>
    ${es.map(e => `<div class="item" data-swipe="${esc(e.id)}">${e.plan ? `<button data-act="eaten" data-id="${esc(e.id)}" aria-label="Gegeten">○</button>` : pic(e.name, e.ref)}<button class="name" data-act="edit" data-id="${esc(e.id)}"><span>${esc(e.name)}</span><span class="dim">${e.plan ? 'Gepland · ' : ''}${e.q !== 1 ? nl(e.q, 2) + ' × ' : ''}${esc(e.portion)}</span></button><b>${nl(e.kcal * e.q)}</b><button class="quiet" data-act="del" data-id="${esc(e.id)}" aria-label="Verwijder ${esc(e.name)}">✕</button></div>`).join('')}
    ${es.length > 1 ? `<button class="quiet dim" data-act="savemeal" data-i="${i}">★ Bewaar als vaste maaltijd</button>` : ''}</section>`;
  });
  if (!d.entries.length)
    h += `<section class="card center empty"><div class="star">⭐</div><h2>Nog geen eten ingevoerd</h2><p>Voeg je eerste maaltijd toe om te starten!</p><button class="go" data-act="addnow">Eten toevoegen</button>${dayKeys().some(k => k !== cur && day(k).entries.length) ? '<br><button class="quiet dim" data-act="copyday">Kopieer een hele dag</button>' : ''}</section>`;
  h += `<div class="grid3 quick more1"><button data-act="tools">🧰 Meer</button><button data-act="multi">☑️ Selecteren</button><button data-act="daymood">📝 Mijn dag</button></div>`;
  h += extraBottom(d);
  const w = g.water || 8;
  h += `<section class="card"><div class="row"><h2 class="grow">💧 Water</h2><button data-act="water" data-i="-1" aria-label="Glas minder"${d.water ? '' : ' disabled'}>−</button><b>${d.water} / ${w}</b><button data-act="water" data-i="1" aria-label="Glas erbij">+</button></div><div class="bar"><i style="width:${Math.min((d.water / w) * 100, 100)}%;background:var(--sea)"></i></div></section>
  <section class="card"><div class="row"><div class="grow"><h2>👟 Beweging</h2><span class="dim">${nl(d.steps)} stappen · ${nl(d.sport)} kcal sport${g.addSport ? ' (telt mee)' : ''}</span></div><button data-act="move">Invullen</button></div></section>`;
  return h + proteinCard(d, g) + nutCard(d) + dayExtras(d);
}
/* drie snelste manieren van invoeren */
function quickRow() {
  const button = (act, icon, text) => `<button data-act="${act}">${ic(icon, 20)} ${text}</button>`;
  const three = hasAi
    ? button('photo', 'camera', 'Foto') + button('ideas', 'bulb', 'Ideeën') + button('coach', 'chat', 'Coach')
    : button('addnow', 'search', 'Zoeken') + button('scan', 'code', 'Barcode') + button('quick', 'bolt', 'Snel kcal');
  return `<div class="grid3 quick">${three}</div>`;
}
function shortcuts(d) {
  const rows = [],
    line = (act, t, extra = '') => `<button data-act="${act}"${extra}><span>${t}</span>${ic('arrow', 18)}</button>`;
  if (cur === today()) {
    const u = usual();
    if (u.items.length && !d.entries.some(e => e.meal === u.m))
      rows.push(
        line(
          'usual',
          `Je gebruikelijke ${MEALS[u.m].toLowerCase()}?<small>${esc(u.items.map(e => e.name).join(', '))} · ${nl(total(u.items).kcal)} kcal</small>`,
        ),
      );
  }
  const y = day(shift(cur, -1)).entries;
  if (y.length && !d.entries.length)
    rows.push(
      line(
        'yesterday',
        `Alles van de dag ervoor<small>${nl(total(y.map(e => ({ ...e, plan: false }))).kcal)} kcal</small>`,
      ),
    );
  else
    MEALS.forEach((m, i) => {
      const p = y.filter(e => e.meal === i);
      /* vandaag alleen maaltijden die al aan de beurt zijn */
      if (cur === today() && i < 3 && i > nowMeal() && nowMeal() < 3) return;
      if (p.length && !d.entries.some(e => e.meal === i))
        rows.push(
          line(
            'copyprev',
            `${m} zoals de dag ervoor<small>${nl(total(p.map(e => ({ ...e, plan: false }))).kcal)} kcal</small>`,
            ` data-i="${i}"`,
          ),
        );
    });
  return rows.length ? `<div class="links">${rows.join('')}</div>` : '';
}

/* knoppen en kaartjes boven de maaltijdtegels */
function dayTools(d, g) {
  const p = pref(),
    now = cur === today();
  let top = '';
  if (now) {
    const t = together();
    if (t)
      top += `<div class="chips"><span class="dim">Vaak bij ${esc(t.last.name)}:</span>${t.items.map((e, i) => `<button data-act="together" data-i="${i}">+ ${esc(e.name)}</button>`).join('')}</div>`;
  }
  if ((p.quick || []).length)
    top += `<div class="chips">${p.quick.map((n, i) => `<button data-act="quickfav" data-i="${i}">⭐ ${esc(n)}</button>`).join('')}</div>`;
  if (p.weekBudget && !g.example) {
    const ks = weekKeys(),
      done = ks.filter(k => k <= cur && day(k).entries.length),
      used = done.reduce((a, k) => a + total(day(k).entries).kcal, 0),
      budget = baseGoals().kcal * 7;
    top += `<section class="card"><h2>Weekbudget</h2><p>Nog <b>${nl(Math.max(budget - used, 0))}</b> van ${nl(budget)} kcal voor ${7 - done.length} volgende dag(en).${used > budget ? ` ${nl(used - budget)} kcal eroverheen, volgende week nieuwe ronde.` : ''}</p><p class="dim">Niet ingevulde dagen tellen niet als gegeten. Compenseren met heel weinig eten hoeft niet.</p></section>`;
  }
  return top;
}
/* kaartjes onderaan, de meeste zet je zelf aan */
function dayExtras(d) {
  const p = pref(),
    now = cur === today();
  let low = '';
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
  return low;
}
