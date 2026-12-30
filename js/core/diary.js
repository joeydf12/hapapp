'use strict';
// Dagboekregels, totalen en geschiedenis

/* ---------- gegevens ---------- */
const day = (k = cur) => ({ entries: [], water: 0, steps: 0, sport: 0, ...doc('day-' + k) });
const dayKeys = () =>
  Object.keys(S)
    .filter(k => k.startsWith('day-'))
    .map(k => k.slice(4))
    .sort();
const total = es =>
  es
    .filter(e => !e.plan)
    .reduce(
      (t, e) => {
        for (const k of ['kcal', 'p', 'c', 'f']) t[k] += (e[k] || 0) * e.q;
        return t;
      },
      { kcal: 0, p: 0, c: 0, f: 0 },
    );
/* het ingestelde doel, zonder aanpassingen voor weekend of sport */
const baseGoals = () => {
  const g = doc('profile');
  return g.kcal ? g : { kcal: 2000, p: 100, c: 230, f: 70, water: 8, example: true };
};
/* het doel van de gekozen dag */
const goals = () => {
  const g = baseGoals();
  if (g.example) return g;
  const p = pref(),
    we = p.weekend || 0,
    sp = p.sportExtra || 0;
  let k = g.kcal;
  if (we) k += [0, 6].includes(date(cur).getDay()) ? we : -Math.round((we * 2) / 5 / 10) * 10;
  if (sp && day(cur).sport > 0) k += sp;
  return k === g.kcal ? g : { ...g, kcal: Math.max(k, floorFor(g.sex)) };
};
const clean = x => {
  const o = {
    name: String(x.name || 'Onbekend').slice(0, 100),
    portion: String(x.portion || '1 portie').slice(0, 60),
    kcal: num(x.kcal, 6000),
    p: num(x.p ?? x.protein, 600),
    c: num(x.c ?? x.carbs, 900),
    f: num(x.f ?? x.fat, 600),
  };
  if (x.ref) o.ref = String(x.ref);
  if (x.g) o.g = num(x.g, 5000);
  if (x.t) o.t = String(x.t).slice(0, 5);
  if (x.brand) o.brand = String(x.brand).slice(0, 40);
  return o;
};
/* een product (per 100 g) omzetten naar een dagboekregel */
const make = (food, grams) => {
  const x = grams / 100,
    u = food.ml ? 'ml' : 'g';
  return {
    name: food.name,
    portion: `${nl(grams)} ${u}`,
    g: grams,
    ref: food.key,
    kcal: food.per.kcal * x,
    p: food.per.p * x,
    c: food.per.c * x,
    f: food.per.f * x,
  };
};
const myGrams = food => {
  for (const k of dayKeys().reverse()) {
    const e = [...day(k).entries].reverse().find(e => e.ref === food.key && e.g);
    if (e) return e.g;
  }
  return 0;
};
const findFood = ref => ref && [...PORT, ...NEVO].find(f => f.key === ref);
/* eerder gegeten: nieuwste eerst, met aantal keren */
function history() {
  const m = new Map();
  dayKeys()
    .reverse()
    .forEach(k =>
      [...day(k).entries].reverse().forEach(e => {
        const id = e.name.toLowerCase(),
          h = m.get(id);
        if (h) {
          h.n++;
          if (e.meal === meal) h.here++;
        } else m.set(id, { item: { ...clean(e), q: e.q }, n: 1, here: e.meal === meal ? 1 : 0 });
      }),
    );
  return [...m.values()];
}
const favs = () => doc('favs').list || [];
const isFav = name => favs().some(f => f.name === name);
function toggleFav(item) {
  const on = isFav(item.name);
  save('favs', {
    list: on
      ? favs().filter(f => f.name !== item.name)
      : [{ name: item.name, items: [{ ...clean(item), q: item.q || 1 }] }, ...favs()].slice(0, 60),
  });
  toast(on ? 'Uit je favorieten' : 'Bij je favorieten gezet');
  return !on;
}
function add(items, opts = {}) {
  const k = opts.day || cur,
    m = opts.meal ?? meal,
    d = day(k);
  const rows = items.map(x => ({
    ...clean(x),
    q: x.q || 1,
    meal: m,
    id: uid(),
    ...(k > today() ? { plan: true } : {}),
    ...(k === today() ? { t: new Date().toTimeString().slice(0, 5) } : {}),
  }));
  d.entries = [...d.entries, ...rows];
  if (!save('day-' + k, d)) return false;
  if (!opts.stay) closeAll();
  /* alleen weghalen wat er net bij kwam: water of andere regels van daarna blijven staan */
  const ids = new Set(rows.map(r => r.id));
  toast(`${rows.length > 1 ? rows.length + ' dingen' : rows[0].name} bij ${MEALS[m].toLowerCase()}`, () => {
    const now = day(k);
    now.entries = now.entries.filter(e => !ids.has(e.id));
    save('day-' + k, now);
  });
  celebrate(items);
  return true;
}
/* even laten zien wat erbij kwam */
function celebrate(items) {
  const el = document.createElement('div');
  el.className = 'pop';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<b>+${nl(total(items.map(x => ({ ...clean(x), q: x.q || 1 }))).kcal)} kcal</b><small>Goed bezig!</small>`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1400);
}
function removeEntry(id) {
  const d = day(),
    before = copy(d),
    k = cur,
    x = d.entries.find(e => e.id === id);
  if (!x) return;
  d.entries = d.entries.filter(e => e.id !== id);
  if (save('day-' + k, d)) toast(x.name + ' verwijderd', () => save('day-' + k, before));
  bin([x], k);
}
/* dagen op rij; met "rustdag" mag er één dag per week ontbreken */
function streak() {
  let n = 0,
    k = day(today()).entries.length ? today() : shift(today(), -1);
  if (!pref().restday) {
    for (; day(k).entries.length; k = shift(k, -1)) n++;
    return n;
  }
  for (let i = 0, last = 99; i < 2000; i++, k = shift(k, -1), last++) {
    if (day(k).entries.length) n++;
    else if (last >= 6 && day(shift(k, -1)).entries.length) last = 0;
    else break;
  }
  return n;
}
