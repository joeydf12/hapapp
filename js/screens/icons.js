'use strict';
// Iconen en productafbeeldingen

/* schermen volgens het ontwerp van de gebruiker */
const P = {
  back: 'M19 12H5M11 6l-6 6 6 6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  x: 'M6 6l12 12M18 6L6 18',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  album: 'M8 4h12v12H8zM4 8v12h12M8 13l3-3 4 4 2-2 3 3',
  mic: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4',
  code: 'M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12',
  bolt: 'M13 2L5 14h6l-1 8 9-12h-6z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.500c1 1 1 1.500 1 2.500h6c0-1 0-1.500 1-2.500A6 6 0 0012 3z',
  chat: 'M4 5h16v11H11l-5 4v-4H4zM8 10.500h.01M12 10.500h.01M16 10.500h.01',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  book: 'M6 5h12v16H6zM9 3h6v4H9zM9 12h6M9 16h4',
  bars: 'M5 20v-6M10 20V9M15 20v-8M20 20V4',
  scale: 'M4 5h16v15H4zM8 10a5 5 0 018 0M12 11l1.500-2',
  user: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1-5 15-5 16 0',
  send: 'M4 4l17 8-17 8 3-8zM7 12h14',
  pot: 'M5 10h14v6a4 4 0 01-4 4H9a4 4 0 01-4-4zM3 11h2M19 11h2M8 7h8M12 4v3',
  fork: 'M7 3v7M5 3v4a2 2 0 004 0V3M7 10v11M17 3c-3 2-3 8 0 9v9',
  dome: 'M3 17h18M5 17a7 7 0 0114 0M12 8V6M4 20h16',
  apple: 'M12 8c-2-2-7-1-7 4s3 9 5 9 1-1 2-1 0 1 2 1 5-4 5-9-5-6-7-4zM12 8c0-3 1-4 3-5',
};
const ic = (n, s = 22) =>
  `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
/* productafbeeldingen: 100 per blad, 10 bij 10 (verpakkingsfoto's: Open Food Facts, CC BY-SA; ingrediënten: Ingredient Atlas, CC0, met AI gemaakt) */
let FOTO = null;
// elk product uit de lijsten heeft een vaste foto (data/fotos.json); een eigen product krijgt de foto
// van het product met de meeste overeenkomende woorden, en anders de eerste letter
let byName = null;
const baseName = n => String(n).toLowerCase().split(/[,(]/)[0].trim();
function picIndex(name, ref) {
  if (!FOTO) return;
  if (ref && FOTO.map[ref] !== undefined) return FOTO.map[ref];
  if (!byName) {
    const all = [...PORT, ...NEVO];
    if (!NEVO.length) return;
    byName = new Map();
    for (const f of all)
      for (const n of [f.name, f.raw])
        if (n && !byName.has(n.toLowerCase())) byName.set(n.toLowerCase(), FOTO.map[f.key]);
  }
  return byName.get(String(name).toLowerCase()) ?? byName.get(baseName(name)) ?? likeName(name);
}
const likeSeen = new Map();
function likeName(name) {
  const q = String(name).toLowerCase();
  if (likeSeen.has(q)) return likeSeen.get(q);
  const words = t =>
      t.split(/[^a-zà-ÿ]+/).filter(w => w.length > 2 && !['met', 'van', 'zonder', 'een', 'het'].includes(w)),
    want = words(q);
  let best,
    top = 0;
  for (const [n, i] of byName) {
    const have = words(n),
      score = want.reduce((s, w) => s + (have.includes(w) ? w.length : 0), 0) - n.length / 1000;
    if (score > top) {
      top = score;
      best = i;
    }
  }
  likeSeen.set(q, best);
  return best;
}
/* eigen foto's van producten, alleen op dit apparaat */
let ownPics = {};
try {
  ownPics = JSON.parse(localStorage.getItem('hap-pics')) ?? {};
} catch (e) {}
function pic(name, ref, cls = '', size = 0) {
  const st = size ? `width:${size}px;height:${size}px;` : '';
  if (ownPics[name])
    return `<span class="thumb photo ${cls}" style="${st}background-image:url(${ownPics[name]});background-size:cover;background-position:center" aria-hidden="true"></span>`;
  const i = picIndex(name, ref);
  if (typeof i !== 'number')
    return `<span class="thumb ${cls}" style="${st}" aria-hidden="true">${esc(String(name).trim().charAt(0).toUpperCase())}</span>`;
  return `<span class="thumb photo ${cls}" style="${st}background-image:url(img/foto${Math.floor(i / 100)}.webp);background-position:${((i % 10) * 100) / 9}% ${(Math.floor((i % 100) / 10) * 100) / 9}%" aria-hidden="true"></span>`;
}
fetch('data/fotos.json')
  .then(r => {
    if (!r.ok) throw 0;
    return r.json();
  })
  .then(j => {
    FOTO = j;
    if (!sheetOpen()) render();
    else if ($('res')) drawResults();
  })
  .catch(() => {});
const pill = (t, cls = '') => `<span class="pill ${cls}">${t}</span>`;
const LOGO = '<div class="logo" aria-label="Hap">H<span>a</span>p</div>';
