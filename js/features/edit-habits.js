'use strict';
// Meerdere regels bewerken, prullenbak en gewoontes

/* 3-6 meerdere regels kopiëren, verplaatsen en verwijderen */
let picked = new Set(),
  copyDays = new Set();
function multiSheet() {
  picked = new Set();
  copyDays = new Set();
  show(
    'Meerdere regels',
    () => {
      const es = day().entries;
      return `<button class="quiet" data-act="pickall">Alles kiezen</button>${es.map(e => `<label class="checkrow"><input type="checkbox" data-pick="${esc(e.id)}"${picked.has(e.id) ? ' checked' : ''}><span>${esc(e.name)}<br><small class="dim">${MEALS[e.meal]} · ${nl(e.kcal * e.q)} kcal</small></span></label>`).join('') || '<p class="dim">Deze dag is nog leeg.</p>'}
  <h3>Verplaatsen naar maaltijd</h3><div class="chips">${MEALS.map((m, i) => `<button data-act="mmove" data-i="${i}">${m}</button>`).join('')}</div>
  <h3>Kopiëren naar dagen</h3><div class="chips">${[...Array(8)]
    .map((_, i) => {
      const k = shift(today(), i);
      return `<button class="${copyDays.has(k) ? 'on' : ''}" data-act="cday" data-k="${k}">${label(k)}</button>`;
    })
    .join('')}</div>`;
    },
    `<div class="grid2"><button class="danger" data-act="mdel">Verwijder</button><button class="go" data-act="mcopy">Kopieer</button></div>`,
  );
}
const chosen = () => (picked.size ? true : (toast('Vink eerst iets aan.'), false));
function removeEntries(ids) {
  const k = cur,
    d = day(k),
    before = copy(d),
    gone = d.entries.filter(e => ids.has(e.id));
  d.entries = d.entries.filter(e => !ids.has(e.id));
  if (save('day-' + k, d)) {
    bin(gone, k);
    toast(gone.length + ' verwijderd', () => save('day-' + k, before));
  }
}
/* 94 prullenbak */
const bin = (es, k) => {
  if (es.length) save('trash', { list: [...es.map(e => ({ d: k, e })), ...(doc('trash').list || [])].slice(0, 50) });
};
const removeBase = removeEntry;
removeEntry = id => {
  const x = day().entries.find(e => e.id === id),
    k = cur;
  removeBase(id);
  if (x) bin([x], k);
};

/* 7, 8 gewoontes */
function together() {
  const d = day(),
    m = new Map(),
    names = new Set(d.entries.map(e => e.name)),
    last = d.entries.at(-1);
  if (!last || cur !== today()) return null;
  for (const k of dayKeys()
    .filter(k => k !== cur)
    .slice(-60)) {
    const es = day(k).entries;
    for (const a of es)
      if (a.name === last.name)
        for (const b of es)
          if (b.meal === a.meal && !names.has(b.name)) {
            const v = m.get(b.name) || { e: b, n: 0 };
            v.n++;
            m.set(b.name, v);
          }
  }
  const best = [...m.values()]
    .filter(v => v.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  return best.length ? { last, items: best.map(v => v.e) } : null;
}
function autoBreakfast() {
  if (!pref().autoBreakfast || lget('auto', '') === today()) return;
  const d = day(today());
  if (d.entries.some(e => e.meal === 0)) return;
  const seen = new Map();
  for (let i = 1; i <= 14; i++)
    for (const e of day(shift(today(), -i)).entries)
      if (e.meal === 0 && !e.plan) {
        const v = seen.get(e.name) || { e, n: 0 };
        v.n++;
        seen.set(e.name, v);
      }
  const items = [...seen.values()]
    .filter(v => v.n >= 3)
    .map(v => v.e)
    .slice(0, 4);
  if (!items.length) return;
  lset('auto', today());
  d.entries = [...d.entries, ...items.map(e => ({ ...clean(e), q: e.q, meal: 0, id: uid(), plan: true }))];
  save('day-' + today(), d);
}
