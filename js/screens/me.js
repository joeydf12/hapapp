'use strict';
// Scherm: ik

/* ---------- ik ---------- */
function viewMe() {
  const g = goals(),
    pr = doc('prefs'),
    theme = pr.theme || '',
    own = doc('own').list || [],
    kg = (doc('weights').list || []).at(-1)?.kg;
  const row = (a, i, t, s = '') =>
    `<button class="line" data-act="${a}"><i aria-hidden="true">${i}</i><span>${t}${s ? `<small>${s}</small>` : ''}</span>${ic('right', 18)}</button>`;
  const toggle = (a, i, t, on) =>
    `<button class="line" data-act="${a}" role="switch" aria-checked="${on}"><i aria-hidden="true">${i}</i><span>${t}</span><u class="switch${on ? ' is' : ''}"></u></button>`;
  return `<h1>Ik</h1><button class="goalcard" data-act="goal"><span><b>Mijn doel</b><strong>${g.target ? nl(g.target, 1) + ' kg' : g.example ? 'Nog niet ingesteld' : nl(g.kcal) + ' kcal'}</strong><small>${g.target && kg ? `nog ${nl(Math.abs(kg - g.target), 1)} kg · ` : ''}${g.example ? 'tik om in te stellen' : `${nl(g.kcal)} kcal per dag`}</small></span><i aria-hidden="true">🎯</i></button>
  <div class="lines">${row('targets', '⚖️', 'Macro’s aanpassen', g.example ? '' : `${g.p} g eiwit · ${g.c} g koolh. · ${g.f} g vet`)}${row('favlist', '⭐', 'Favorieten', favs().length + ' bewaard')}${row('ownlist', '📦', 'Eigen producten', own.length + ' bewaard')}${row('newrecipe', '🍴', 'Nieuw recept')}${row('rtext', '📝', 'Recept uit tekst')}${row('rphoto', '📖', 'Recept uit kookboek')}${row('menu', '📋', 'Menukaart')}${toggle('vacation', '🏖️', 'Vakantiestand', !!pr.vacation)}${toggle('remind', '🔔', 'Weegherinnering in de app', pr.remind !== false)}</div>
  <h2 class="top">Weekdoelen</h2><p class="dim">Kies er een of twee.</p><div class="wrapchips">${Object.entries(
    WEEKGOALS,
  )
    .map(
      ([k, v]) =>
        `<button class="${(pr.goals || []).includes(k) ? 'on' : ''}" data-act="weekgoal" data-k="${k}">${v[0]}</button>`,
    )
    .join('')}</div>
  <h2 class="top">Instellingen</h2><p class="dim">Thema</p><div class="seg">${[
    ['', 'Auto'],
    ['light', '☀️ Licht'],
    ['dark', '🌙 Donker'],
  ]
    .map(([v, n]) => `<button class="${theme === v ? 'on' : ''}" data-act="theme" data-k="${v}">${n}</button>`)
    .join('')}</div>
  <div class="lines">${row('import', '⬆️', 'Importeren (CSV)')}${row('export', '⬇️', 'Download mijn dagboek')}${row('about', 'ℹ️', 'Over Hap en de cijfers')}</div>
  <div class="center top">${LOGO}<p class="dim">Gezond genieten, op jouw manier.</p></div>`;
}
