'use strict';
// Weekdoelen en badges

/* ---------- weekdoelen en badges ---------- */
const WEEKGOALS = {
  log: ['4 dagen iets invullen', 4, k => day(k).entries.some(e => !e.plan)],
  protein: ['4 dagen je eiwit halen', 4, k => total(day(k).entries).p >= goals().p * 0.9],
  water: ['4 dagen genoeg water', 4, k => day(k).water >= (goals().water || 8)],
  veg: ['4 dagen 250 g groente', 4, k => extras(day(k).entries).veg >= 250],
  fruit: ['4 dagen 200 g fruit', 4, k => extras(day(k).entries).fruit >= 200],
  dry: ['3 dagen zonder alcohol', 3, k => k <= today() && day(k).entries.length > 0 && !alcCount(k)],
};
function goalCard() {
  const chosen = (doc('prefs').goals || []).filter(k => WEEKGOALS[k]);
  if (!chosen.length) return '';
  return `<section class="card"><h2>🎯 Weekdoelen</h2>${chosen
    .map(k => {
      const [t, n, f] = WEEKGOALS[k],
        v = weekKeys().filter(f).length;
      return `<div style="margin-top:10px"><div class="row"><span class="grow">${t}</span><b>${v >= n ? '✓' : `${v} / ${n}`}</b></div><div class="bar"><i style="width:${Math.min((v / n) * 100, 100)}%;background:var(--leaf)"></i></div></div>`;
    })
    .join('')}</section>`;
}
function badgeList() {
  const keys = dayKeys().filter(k => day(k).entries.some(e => !e.plan)),
    days = keys.length;
  let best = 0,
    run = 0,
    prev = '';
  for (const k of keys) {
    run = prev && shift(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  const count = f => keys.filter(f).length;
  return [
    ['🌱', 'Eerste dag', days, 1],
    ['📅', '7 dagen ingevuld', days, 7],
    ['🏅', '30 dagen ingevuld', days, 30],
    ['🔥', '7 dagen op rij', best, 7],
    ['💧', '10× genoeg water', count(k => day(k).water >= (goals().water || 8)), 10],
    ['💪', '10× eiwit gehaald', count(WEEKGOALS.protein[2]), 10],
    ['🥦', '10× 250 g groente', count(WEEKGOALS.veg[2]), 10],
    ['⚖️', '5 keer gewogen', (doc('weights').list || []).length, 5],
  ];
}
