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
  ${meSections()}<h2 class="top">Instellingen</h2><p class="dim">Thema</p><div class="seg">${[
    ['', 'Auto'],
    ['light', '☀️ Licht'],
    ['dark', '🌙 Donker'],
  ]
    .map(([v, n]) => `<button class="${theme === v ? 'on' : ''}" data-act="theme" data-k="${v}">${n}</button>`)
    .join('')}</div>
  <div class="lines">${row('import', '⬆️', 'Importeren (CSV)')}${row('export', '⬇️', 'Download mijn dagboek')}${row('about', 'ℹ️', 'Over Hap en de cijfers')}</div>
  <div class="center top">${LOGO}<p class="dim">Gezond genieten, op jouw manier.</p></div>`;
}

/* de onderdelen tussen weekdoelen en instellingen */
function meSections() {
  const p = pref();
  const pref1 = (k, i, t) => lsw('flag', i, t, !!p[k], ` data-k="${k}"`);
  return `<h2 class="top">Eten en koken</h2><div class="lines">${lrow('tools', '🧰', 'Meer manieren van invoeren')}${lrow('menuweek', '🗓️', 'Weekmenu')}${lrow('shop', '🛒', 'Boodschappen')}${lrow('pantry', '🥫', 'Voorraadkast')}${lrow('recipes', '📚', 'Mijn recepten')}${lrow('diet', '🚫', 'Dieet, allergie en eetpatroon', PATTERNS[p.pattern || ''])}${lrow('ware', '🥛', 'Mijn glas, kom en bord')}${lrow('quickset', '⚡', 'Eigen snelknoppen')}${pref1('autoBreakfast', '🌅', 'Vast ontbijt klaarzetten')}</div>
  <h2 class="top">Doel</h2><div class="lines">${pref1('weekBudget', '📆', 'Weekbudget tonen')}${lrow('extragoal', '🎚️', 'Weekend en sportdagen', `weekend +${p.weekend || 0} · sport +${p.sportExtra || 0} kcal`)}${pref1('protsplit', '💪', 'Eiwit per maaltijd tonen')}</div>
  <h2 class="top">Extra bijhouden</h2><p class="dim">Alles staat uit tot je het zelf aanzet.</p><div class="lines">${Object.entries(
    MODS,
  )
    .map(([k, v]) => lsw('mod', '➕', v, has(k), ` data-k="${k}"`))
    .join('')}</div>
  <h2 class="top">Motivatie en samen</h2><div class="lines">${pref1('lessons', '💡', 'Korte dagelijkse les')}${pref1('challenge', '🏁', 'Uitdaging per week')}${lsw('mod', '🌱', 'Groeiend plantje', has('pet'), ' data-k="pet"')}${pref1('restday', '🛌', 'Rustdag spaart je reeks')}${lrow('together2', '🤝', 'Samen: maaltijd en weekdoel delen')}${lrow('shareimg', '🖼️', 'Voortgang delen als plaatje')}</div>
  <h2 class="top">Weergave</h2><div class="lines">${pref1('simple', '✨', 'Eenvoudige stand (alleen kcal)')}${pref1('nonum', '🙈', 'Stand zonder cijfers')}${pref1('big', '🔠', 'Grotere tekst')}${pref1('coffee', '☕', 'Koffie- en theeteller')}${lrow('arrange', '🧩', 'Beginscherm indelen')}${lsw('lang', '🇬🇧', 'English (menu’s en knoppen)', p.lang === 'en')}${lrow('tour', '🧭', 'Rondleiding')}</div>
  ${accountRow()}<h2 class="top">Gegevens</h2><div class="lines">${lrow('backup', '💾', 'Back-up maken')}${lrow('restoreb', '♻️', 'Back-up terugzetten')}${lrow('trash', '🗑️', 'Prullenbak')}${lrow('erase', '⚠️', 'Alles wissen')}</div>`;
}
const accountRow = () =>
  cloudOn()
    ? `<h2 class="top">Account</h2><div class="lines">${lrow('account', '☁️', 'Synchroniseren', cloudUid ? esc(cloudMail) : 'niet ingelogd')}</div>`
    : '';
