'use strict';
// Productnamen, dieet, score en eigen foto

/* 29 gewone productnamen */
const plainBase = plain;
plain = raw => {
  let s = plainBase(raw);
  s = s.replace(
    /^(.*?) (rauwe?|gekookte?|gebakken|gegrild|gebraden|gestoofd|geroosterd|gefrituurd|gestoomd|bereid)(?= |$)/i,
    (m, a, b) => (/\b(met|zonder|in|van|op)$/.test(a) ? m : `${a}, ${b}`),
  );
  return s
    .replace(/ gemiddeld(?=[ ,]|$)/g, '')
    .replace(/\s+,/g, ',')
    .trim();
};

/* 27, 28, 44 dieet en vermijden (op naam) */
const AVOID = {
  gluten: [
    'Gluten',
    /brood|tarwe|pasta|macaroni|spaghetti|koek|cracker|beschuit|bier|couscous|pizza|gebak|paneer|wrap|croissant/i,
  ],
  lactose: ['Lactose', /melk(?!vrij)|yoghurt|kwark|kaas|vla\b|room|ijs\b|boter\b|pudding/i],
  noten: ['Noten en pinda', /noot|noten|pinda|amandel|cashew|hazel|walnoot|pistache|pesto|marsepein/i],
  ei: ['Ei', /\bei\b|eieren|omelet|mayonaise|uitsmijter|advocaat/i],
  vis: [
    'Vis en schaaldieren',
    /vis\b|vis |zalm|tonijn|haring|makreel|kabeljauw|garnaal|mossel|kibbeling|sardien|ansjovis/i,
  ],
  varken: ['Varkensvlees', /varken|spek|\bham|bacon|worst|salami|chorizo/i],
};
const MEATRE =
    /vlees|kip|kalkoen|rund|varken|gehakt|\bham|spek|worst|salami|biefstuk|bacon|shoarma|döner|frikandel|kroket|hamburger|big mac|whopper|nugget|saté|lams/i,
  ANIMALRE =
    /melk|yoghurt|kwark|kaas|vla\b|room|boter\b|\bei\b|eieren|honing|mayonaise|vis\b|zalm|tonijn|haring|garnaal/i;
const PATTERNS = { '': 'Alles', med: 'Mediterraan', veg: 'Vegetarisch', vegan: 'Veganistisch' };
function warnings(name) {
  const p = pref(),
    out = [],
    n = String(name),
    plant = /vega|plantaardig|soja|haver|amandel|kokos/i.test(n);
  for (const k of p.avoid || []) if (AVOID[k]?.[1].test(n) && !(k === 'lactose' && plant)) out.push(AVOID[k][0]);
  for (const w of p.words || []) if (norm(n).includes(norm(w))) out.push(w);
  if ((p.pattern === 'veg' || p.pattern === 'vegan') && MEATRE.test(n) && !/vega|plantaardig|vegan|kaas|soja/i.test(n))
    out.push('vlees');
  if (p.pattern === 'vegan' && ANIMALRE.test(n) && !plant && !/vegan|pindakaas/i.test(n)) out.push('dierlijk');
  return out;
}
/* 25, 26 eigen score en bewerking */
function score(f) {
  const p = f.per;
  if (p.kcal == null) return '';
  let s = 0;
  const sug = p.sug ?? p.c * 0.4,
    sat = p.sat ?? p.f * 0.35,
    salt = p.salt ?? 0.3;
  s +=
    Math.min(p.kcal / 80, 6) +
    Math.min(sug / 6, 7) +
    Math.min(sat / 1.5, 7) +
    Math.min(salt / 0.3, 6) -
    Math.min((p.fib || 0) / 1.2, 5) -
    Math.min(p.p / 2.5, 5);
  return s <= 0 ? 'A' : s <= 3 ? 'B' : s <= 8 ? 'C' : s <= 13 ? 'D' : 'E';
}
const ultra = f =>
  /frisdrank|cola|chips|snoep|drop\b|koek|gebak|chocola|worst|frikandel|kroket|nugget|kant-en-klaar|diepvries|instant|limonade|sportdrank|energiedrank|ijs\b|saus|mayonaise|ketchup|margarine|reep|pizza|big mac|whopper|proteïne/i.test(
    f.name + ' ' + (f.raw || ''),
  );
/* 23 lichter alternatief */
function lighter(f) {
  const head = norm(f.name).split(/[^a-z]+/)[0];
  if (head.length < 3) return [];
  return [...PORT, ...NEVO]
    .filter(
      x =>
        x.key !== f.key &&
        norm(x.name).includes(head) &&
        !!x.ml === !!f.ml &&
        x.per.kcal <= f.per.kcal * 0.8 &&
        x.per.kcal > f.per.kcal * 0.2 &&
        (f.group == null || x.group == null || x.group === f.group),
    )
    .sort((a, b) => a.per.kcal - b.per.kcal)
    .slice(0, 3);
}
/* 30 dubbele resultaten samenvoegen */
const findBare = find;
find = (q, m) => {
  const seen = new Set();
  return findBare(q, m).filter(r => {
    const x = r.food || r.item,
      k = norm(x.name).replace(/[^a-z0-9]/g, '') + '|' + R(r.food ? x.per.kcal : -x.kcal);
    return seen.has(k) ? false : seen.add(k);
  });
};

/* 32 eigen foto */
let ownPics = lget('pics', {});
const picBase = pic;
pic = (name, ref, cls = '', size = 0) => {
  const u = ownPics[name];
  return u
    ? `<span class="thumb photo ${cls}" style="${size ? `width:${size}px;height:${size}px;` : ''}background-image:url(${u});background-size:cover;background-position:center" aria-hidden="true"></span>`
    : picBase(name, ref, cls, size);
};
