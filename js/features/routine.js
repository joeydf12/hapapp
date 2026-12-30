'use strict';
// Vaste momenten, snelkoppelingen op het app-icoon en steun bij tegenvallend gewicht

/* wat je rond dit tijdstip vaak eet: op minstens 3 van de laatste 30 dagen, binnen 75 minuten */
const minutes = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
function aroundNow(now = new Date()) {
  const at = now.getHours() * 60 + now.getMinutes(),
    m = new Map(),
    have = new Set(day(today()).entries.map(e => e.name));
  for (let i = 1; i <= 30; i++)
    for (const e of day(shift(today(), -i)).entries) {
      if (!e.t || e.plan || have.has(e.name)) continue;
      const gap = Math.abs(minutes(e.t) - at);
      if (Math.min(gap, 1440 - gap) > 75) continue;
      const v = m.get(e.name) || { e, days: new Set() };
      v.days.add(i);
      m.set(e.name, v);
    }
  return [...m.values()]
    .filter(v => v.days.size >= 3)
    .sort((a, b) => b.days.size - a.days.size)
    .slice(0, 3)
    .map(v => v.e);
}

/* afvallen: het gewicht is in ongeveer een week niet gedaald */
function weightSetback() {
  const g = doc('profile'),
    w = weights(),
    last = w.at(-1);
  if (!(g.aim < 0) || !last || days(last.d, today()) > 6 || pref().setbackSeen === last.d || pref().vacation)
    return null;
  if (g.cm && last.kg / (g.cm / 100) ** 2 < 18.5) return null;
  const before = w
    .filter(x => {
      const n = days(x.d, last.d);
      return n >= 5 && n <= 16;
    })
    .at(-1);
  return before && last.kg - before.kg > -0.1 ? last : null;
}
function setbackCard() {
  if (!weightSetback()) return '';
  const n = [...Array(7)].filter((_, i) => day(shift(today(), -i)).entries.length).length;
  return `<section class="card note setback"><h2>Even geen daling, dat hoort erbij</h2><p>Vocht, zout, slaap en je darmen kunnen zomaar een kilo schelen. Eén week zegt nog weinig; kijk over 2 à 3 weken weer.</p><p>${n > 1 ? `Je hebt ${n} van de laatste 7 dagen ingevuld. Dat is wat telt. ` : ''}Niet extra weinig eten om het in te halen.</p><button data-act="setbackok">Oké</button></section>`;
}

const routineDay = viewDay;
viewDay = () => {
  let h = routineDay();
  if (cur !== today()) return h;
  const often = aroundNow();
  const chips = often.length
    ? `<div class="chips around"><span class="dim">Rond deze tijd eet je vaak:</span>${often.map(e => `<button data-act="around" data-k="${esc(e.name)}">+ ${esc(e.name)}</button>`).join('')}</div>`
    : '';
  return h.replace('<div class="meals">', () => setbackCard() + chips + '<div class="meals">');
};
const routineWeight = viewWeight;
viewWeight = () =>
  routineWeight().replace('<svg viewBox="0 0 300 152"', () => setbackCard() + '<svg viewBox="0 0 300 152"');

Object.assign(A, {
  around: b => {
    const e = aroundNow().find(e => e.name === b.dataset.k);
    if (e) add([{ ...e }], { meal: nowMeal(), day: today() });
  },
  setbackok: () => {
    const last = weights().at(-1);
    if (last && setPref({ setbackSeen: last.d })) render();
  },
});

/* snelkoppelingen uit manifest.webmanifest (?doe=...) */
const SHORTCUT = {
  toevoegen: () => openAdd(),
  typen: () => {
    meal = nowMeal();
    typeSheet();
  },
  /* de camera mag alleen na een tik open, dus eerst een knop */
  barcode: () => {
    meal = nowMeal();
    show(
      'Barcode',
      () => `<button class="go full big-btn" data-act="scan">${ic('code', 24)} Fotografeer de barcode</button>`,
    );
  },
  wegen: () => {
    go('gewicht');
    A.weigh();
  },
};
function runShortcut() {
  const what = new URLSearchParams(location.search).get('doe');
  if (!SHORTCUT[what]) return;
  browserHistory.replaceState(null, '', location.pathname + location.hash);
  const wait = setInterval(() => {
    if (!ready) return;
    clearInterval(wait);
    if (!sheetOpen()) SHORTCUT[what]();
  }, 100);
}
