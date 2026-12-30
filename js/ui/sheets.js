'use strict';
// Schermen, panelen en zoeken

/* ---------- schermen ---------- */
function render() {
  if (ready)
    try {
      autoBreakfast();
    } catch (e) {}
  if (!ready) {
    $('view').innerHTML =
      '<div class="skel" style="height:220px"></div><div class="skel"></div><div class="skel"></div>';
    return;
  }
  if (doc('prefs').theme) document.documentElement.dataset.theme = doc('prefs').theme;
  document
    .querySelectorAll('.tabs [data-tab]')
    .forEach(b => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  const y = scrollY;
  $('view').innerHTML = { vandaag: viewDay, inzicht: viewInsight, gewicht: viewWeight, ik: viewMe }[tab]();
  scrollTo(0, y);
  applyPrefs();
}
/* weergavekeuzes, ingedeelde blokken en taal */
function applyPrefs() {
  const p = pref(),
    c = document.body.classList;
  c.toggle('simple', !!p.simple);
  c.toggle('nonum', !!p.nonum);
  document.documentElement.classList.toggle('big', !!p.big);
  if (tab === 'vandaag')
    for (const k of p.hide || []) {
      const b = BLOCKS[k];
      if (!b) continue;
      if (b[1].startsWith('.'))
        $('view')
          .querySelectorAll(b[1])
          .forEach(x => (x.hidden = true));
      else
        $('view')
          .querySelectorAll('section.card h2')
          .forEach(h => {
            if (h.textContent.includes(b[1])) h.closest('section').hidden = true;
          });
    }
  english($('view'));
  english(document.querySelector('.tabs'));
}
/* ---------- panelen ---------- */
let stack = [];
const sheetOpen = () => $('sheet').classList.contains('open');
function show(title, body, foot = '', after) {
  stack.push({ title, body, foot, after });
  paint();
}
function replace(title, body, foot = '', after) {
  stack.pop();
  show(title, body, foot, after);
}
function paint() {
  const s = stack.at(-1);
  if (!s) {
    $('sheet').classList.remove('open');
    document.body.classList.remove('locked');
    $('sheet').classList.remove('night');
    render();
    return;
  }
  $('stitle').textContent = s.title;
  $('sback').innerHTML = ic(stack.length > 1 ? 'back' : 'x');
  $('sback').setAttribute('aria-label', stack.length > 1 ? 'Terug' : 'Sluiten');
  $('sbody').classList.remove('searching');
  $('sbody').innerHTML = typeof s.body === 'function' ? s.body() : s.body;
  $('sfoot').innerHTML = typeof s.foot === 'function' ? s.foot() : s.foot;
  $('sheet').classList.add('open');
  document.body.classList.add('locked');
  $('sbody').scrollTop = 0;
  s.after?.();
  $('sheet').classList.toggle('night', !!s.dark);
  english($('sheet'));
}
function back() {
  abort();
  stopMic();
  const s = stack.pop();
  if (s?.onClose) s.onClose();
  paint();
}
function closeAll() {
  abort();
  stopMic();
  stack = [];
  paint();
}
const field = (id, l, mode = 'decimal', v = '') =>
  `<label for="${id}">${l}</label><input id="${id}" inputmode="${mode}" value="${esc(v)}" autocomplete="off">`;
const opt = (v, l, s) => `<option value="${v}"${String(s) === String(v) ? ' selected' : ''}>${l}</option>`;
const mealChips = () =>
  `<div class="chips" role="group" aria-label="Maaltijd">${MEALS.map((m, i) => `<button class="${i === meal ? 'on' : ''}" data-act="meal" data-i="${i}">${m}</button>`).join('')}</div>`;

/* toevoegen */
let addTab = 'recent',
  query = '',
  rows = [],
  added = 0,
  limit = 40;
const norm = s =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const near = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
};
const stem = w =>
  w.length > 4
    ? w
        .replace(/(en|s|'s)$/, '')
        .replace(/(.)\1$/, '$1')
        .replace(/([aou])([^aeiou])$/, '$1$1$2')
    : w;
function search(q) {
  const res = find(q, (a, w) => a.includes(w) || a.includes(stem(w)));
  if (res.length) return res;
  return find(q, (a, w) => w.length > 3 && a.split(/[^a-z0-9]+/).some(x => near(w, x)));
}
function find(q, match) {
  const words = norm(q).split(/\s+/).filter(Boolean),
    stems = words.map(stem),
    own = (doc('own').list || []).map(o => ({ item: o, src: o.brand || 'Mijn product' }));
  const score = (name, extra) => {
    const n = norm(name),
      a = n + ' ' + norm(extra || '');
    if (!words.every(w => match(a, w))) return -1;
    const first = n.split(/[^a-z0-9]+/)[0];
    return (
      100 +
      (n === words.join(' ') || n === stems.join(' ') ? 100 : 0) +
      (first === words[0] || first === stems[0] ? 60 : 0) +
      (n.startsWith(words[0]) ? 50 : 0) +
      (words.every(w => (' ' + n).includes(' ' + w)) ? 20 : 0) -
      n.length / 10
    );
  };
  const out = [];
  own.forEach(o => {
    const s = score(o.item.name, o.item.brand);
    if (s >= 0) out.push({ s: s + 40, item: o.item, src: o.src });
  });
  PORT.forEach(f => {
    const s = score(f.name);
    if (s >= 0) out.push({ s: s + 15, food: f });
  });
  NEVO.forEach(f => {
    const s = score(f.name, f.syn);
    if (s >= 0) out.push({ s, food: f });
  });
  return dedupe(out.sort((a, b) => b.s - a.s));
}
/* dezelfde naam met dezelfde kcal maar één keer tonen */
function dedupe(results) {
  const seen = new Set();
  return results.filter(r => {
    const x = r.food || r.item,
      k = norm(x.name).replace(/[^a-z0-9]/g, '') + '|' + R(r.food ? x.per.kcal : -x.kcal);
    return seen.has(k) ? false : seen.add(k);
  });
}
const rowItems = r => (r.food ? [make(r.food, myGrams(r.food) || r.food.ug)] : r.fav ? r.fav.items : [r.item]);
