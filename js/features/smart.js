'use strict';
// Slim invoeren buiten Claude: AI via Supabase, tekst zelf herkennen en barcodes via Open Food Facts

/* ---------- AI via de eigen Supabase-functie ---------- */
let aiState = '',
  aiUser = '';
const AI_TEXT = {
  login: 'Log in bij Ik → Synchroniseren om de AI te gebruiken.',
  setup: 'De AI staat nog niet aan. Zet je API-sleutel en e-mailadres in Supabase.',
  forbidden: 'Dit account mag de AI niet gebruiken.',
  offline: 'De AI is nu niet bereikbaar. Controleer je internet.',
  bad_key: 'De API-sleutel in Supabase wordt niet geaccepteerd.',
};
const aiMessage = () => AI_TEXT[aiState] || 'Open Hap via Claude om dit te gebruiken.';
async function aiCall(body, signal) {
  const { data } = await sb.auth.getSession(),
    token = data.session?.access_token;
  if (!token) throw { code: 'login' };
  const res = await fetch(HAP_CONFIG.supabaseUrl + '/functions/v1/hap-ai', {
    method: 'POST',
    signal,
    headers: { Authorization: 'Bearer ' + token, apikey: HAP_CONFIG.supabaseKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw { code: out.code || 'ai_error' };
  return out;
}
const base64 = blob =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
const cloudAi = {
  async json(prompt, o = {}) {
    const images = await Promise.all(
      (o.images || []).map(async b => ({ type: b.type || 'image/jpeg', data: await base64(b) })),
    );
    const { text } = await aiCall({ prompt, images }, o.signal),
      a = text.indexOf('{'),
      z = text.lastIndexOf('}');
    return JSON.parse(text.slice(a, z + 1));
  },
};
// geeft de AI van Claude, anders die van Supabase, anders niets (aiState zegt waarom)
async function aiClient() {
  if (window.claude?.use) return claude.use('sample');
  if (!sb || !cloudUid) {
    aiState = sb ? 'login' : 'offline';
    return null;
  }
  if (aiUser !== cloudUid) {
    try {
      await aiCall({ ping: true });
      aiUser = cloudUid;
      aiState = '';
    } catch (e) {
      aiState = AI_TEXT[e?.code] ? e.code : 'offline';
      return null;
    }
  }
  return cloudAi;
}

/* ---------- getypte tekst zelf herkennen ---------- */
const NUMBERS = {
  een: 1,
  één: 1,
  twee: 2,
  drie: 3,
  vier: 4,
  vijf: 5,
  zes: 6,
  zeven: 7,
  acht: 8,
  negen: 9,
  tien: 10,
  half: 0.5,
  halve: 0.5,
  anderhalf: 1.5,
  anderhalve: 1.5,
  paar: 2,
};
const UNITS = {
  g: 1,
  gr: 1,
  gram: 1,
  kg: 1000,
  ml: 1,
  cl: 10,
  liter: 1000,
  l: 1000,
  glas: 200,
  glazen: 200,
  kop: 150,
  kopje: 150,
  kopjes: 150,
  kom: 300,
  kommen: 300,
  mok: 250,
  beker: 250,
  bekers: 250,
  schaaltje: 150,
  schaaltjes: 150,
  bakje: 150,
  bakjes: 150,
  bord: 350,
  borden: 350,
  snee: 35,
  sneetje: 35,
  sneetjes: 35,
  sneden: 35,
  plak: 20,
  plakje: 20,
  plakjes: 20,
  plakken: 20,
  stuk: 0,
  stuks: 0,
  stukje: 0,
  stukjes: 0,
  portie: 0,
  porties: 0,
  eetlepel: 15,
  eetlepels: 15,
  el: 15,
  theelepel: 5,
  theelepels: 5,
  tl: 5,
  opscheplepel: 55,
  opscheplepels: 55,
  lepel: 15,
  lepels: 15,
  handje: 25,
  handjes: 25,
  hand: 25,
  blik: 330,
  blikje: 330,
  blikjes: 330,
  fles: 500,
  flesje: 330,
  flesjes: 330,
  schep: 30,
  scheppen: 30,
  reep: 45,
  repen: 45,
  bol: 50,
  bollen: 50,
};
const EXACT = ['g', 'gr', 'gram', 'kg', 'ml', 'cl', 'liter', 'l'];
const ALIAS = {
  boterham: 'Volkoren boterham',
  brood: 'Volkoren boterham',
  'bruin brood': 'Bruine boterham',
  'wit brood': 'Witte boterham',
  'volkoren brood': 'Volkoren boterham',
  kaas: 'Kaas 48+ Goudse',
  melk: 'Melk halfvol',
  yoghurt: 'Yoghurt halfvol',
  kwark: 'Magere kwark',
  koffie: 'Koffie zwart',
  thee: 'Thee zonder suiker',
  ei: 'Ei gekookt',
  eitje: 'Ei gekookt',
  rijst: 'Witte rijst gekookt',
  pasta: 'Pasta gekookt',
  spaghetti: 'Pasta gekookt',
  macaroni: 'Pasta gekookt',
  aardappel: 'Aardappels gekookt',
  aardappels: 'Aardappels gekookt',
  groente: 'Groente gekookt',
  groenten: 'Groente gekookt',
  pizza: 'Pizza margherita',
  friet: 'Friet (snackbar)',
  patat: 'Friet (snackbar)',
  frietje: 'Friet (snackbar)',
  soep: 'Groentesoep',
  wrap: 'Wrap tortilla',
  cola: 'Frisdrank',
  'cola zero': 'Frisdrank zero/light',
  'cola light': 'Frisdrank zero/light',
  kip: 'Kipfilet gebakken',
  kipfilet: 'Kipfilet gebakken',
  gehakt: 'Gehakt rul (half-om-half)',
  boter: 'Boter (op brood)',
  cracker: 'Cracker volkoren',
  noten: 'Gemengde noten',
  pinda: "Pinda's gezouten",
  chips: 'Chips',
  hagelslag: 'Hagelslag puur',
  zalm: 'Zalm gebakken',
  sla: 'Sla / rauwkost zonder dressing',
  sap: 'Sinaasappelsap',
  chocola: 'Chocolade melk',
  chocolade: 'Chocolade melk',
  ijsje: 'Magnum-type ijsje',
  koekje: 'Koekje roomboter',
  speculaas: 'Speculaasje',
  cappuccino: 'Cappuccino',
  biertje: 'Bier',
  wijntje: 'Wijn',
};
const singular = w =>
  ({ eieren: 'ei', boterhammen: 'boterham', appels: 'appel', glazen: 'glas' })[w] ||
  (ALIAS[w] && w) ||
  (w.length > 4 ? stem(w) : w);
const byPortName = n => PORT.find(f => norm(f.name) === norm(n));
function matchFood(name) {
  const words = norm(name).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const single = words.map(singular).join(' ');
  const own = (doc('own').list || []).find(o => norm(o.name) === norm(name));
  if (own) return { own };
  const direct = byPortName(name) || byPortName(single) || byPortName(ALIAS[norm(name)] || ALIAS[single] || '');
  if (direct) return { food: direct };
  // alleen overnemen als elk woord ook echt het begin van een woord in de productnaam is
  const fits = text => {
    const list = norm(text).split(/[^a-z0-9]+/);
    return words.every(w => list.some(x => x.startsWith(singular(w)) || x.startsWith(w)));
  };
  for (const r of search(single)) {
    const x = r.food || r.item;
    if (x && fits(x.name + ' ' + (x.syn || ''))) return r.food ? { food: r.food } : { own: r.item };
  }
  return null;
}
function parsePart(text) {
  let words = text
      .toLowerCase()
      .replace(/(\d)\s*(kg|gr|gram|g|ml|cl|liter|l)\b/g, '$1 $2')
      .replace(/[.!?]/g, ' ')
      .split(/\s+/)
      .filter(Boolean),
    count = null,
    unit = '';
  if (/^(ik|heb|had|at|dronk)$/.test(words[0]))
    words = words.filter(w => !/^(ik|heb|had|at|dronk|gegeten|gedronken)$/.test(w));
  const first = words[0] || '';
  if (/^\d+([.,]\d+)?$/.test(first) || /^\d+\/\d+$/.test(first)) {
    count = first.includes('/') ? first.split('/')[0] / first.split('/')[1] : num(first, 5000);
    words.shift();
  } else if (NUMBERS[first] !== undefined) {
    count = NUMBERS[first];
    words.shift();
    if (words[0] === 'een') words.shift();
    else if (/^halve?$/.test(words[0] || '')) {
      count *= 0.5;
      words.shift();
    }
  }
  if (words[0] === 'x') words.shift();
  if (words.length > 1 && UNITS[words[0]] !== undefined) {
    unit = words.shift();
    if (words[0] === 'van') words.shift();
  }
  return { count, unit, name: words.join(' ') };
}
function localParse(text) {
  const items = [],
    missed = [];
  let breads = 0;
  const whole = t => byPortName(parsePart(t).name);
  const split = (t, re) =>
    t
      .split(re)
      .map(s => s.trim())
      .filter(Boolean);
  const parts = split(text, /\s*(?:,(?!\d)|;|\+|\n)\s*/)
    .flatMap(a => (whole(a) ? [a] : split(a, /\s+(?:en|plus|daarna)\s+/)))
    .flatMap(a => (whole(a) ? [a] : split(a, /\s+met\s+/)));
  // "broodje pindakaas" is een broodje plus beleg
  const all = parts.flatMap(t => {
    const p = parsePart(t),
      m = p.name.match(/^broodjes? (.+)$/);
    return m && !byPortName(p.name) && matchFood(m[1]) ? [`${p.count ?? 1} pistolet wit`, m[1]] : [t];
  });
  for (const part of all) {
    const { count, unit, name } = parsePart(part),
      hit = name && matchFood(name);
    if (!hit) {
      missed.push(part);
      breads = 0;
      continue;
    }
    if (hit.own) {
      items.push({ ...clean(hit.own), q: count || 1 });
      continue;
    }
    const f = hit.food,
      spread = /plak|snee/.test(f.unit) && !/boterham|brood/i.test(f.name);
    let n = count ?? 1;
    if (count === null && !unit && breads && spread) n = breads;
    // "een halve avocado" is precies één portie als de portie al een halve is
    if (f.unit === 'halve' && n === 0.5 && !unit) n = 1;
    let grams = n * f.ug;
    if (EXACT.includes(unit)) grams = n * UNITS[unit];
    else if (unit && !unit.startsWith(String(f.unit).slice(0, 3)) && UNITS[unit]) grams = n * UNITS[unit];
    items.push({ ...make(f, R(grams)), q: 1 });
    breads = /boterham|cracker|beschuit|pistolet|knackebrod/i.test(norm(f.name)) ? n : 0;
  }
  return { items, missed };
}
function reviewLocal(text) {
  const { items, missed } = localParse(text);
  if (!items.length) {
    toast('Niet herkend. Zoek het product hieronder.');
    openAdd();
    const q = $('q');
    if (q) {
      q.value = text;
      q.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }
  draft = items;
  askKind = '';
  codeToSave = null;
  review(
    `Zelf herkend uit je productlijst, controleer de hoeveelheden.${missed.length ? ' Niet herkend: ' + missed.join(', ') + '. Voeg dat apart toe.' : ''}`,
  );
}
const ESTIMATE =
  'De gebruiker at of dronk dit. Splits het in onderdelen en schat per onderdeel. Bij vage hoeveelheden neem je een gebruikelijke Nederlandse portie en noem je die. Invoer: ';
async function estimateText(text) {
  if (await aiClient()) return ask(ESTIMATE + JSON.stringify(text));
  reviewLocal(text);
}
A.estimate = () => {
  said = $('said').value.trim();
  if (!said) return toast('Typ eerst wat je at.');
  stopMic();
  estimateText(said);
};
A.homego = () => {
  const t = homeSaid.trim();
  if (!t) return typeSheet();
  meal = nowMeal();
  said = t;
  homeSaid = '';
  codeToSave = null;
  askKind = '';
  estimateText(t);
};

/* ---------- barcode via Open Food Facts ---------- */
async function offLookup(code) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), 8000);
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_nl,brands,nutriments,serving_quantity,quantity`,
      { signal: c.signal },
    );
    const p = (await res.json()).product,
      n = p?.nutriments || {};
    const kcal = Number(n['energy-kcal_100g'] ?? (n['energy_100g'] !== undefined ? n['energy_100g'] / 4.184 : NaN));
    const name = p && (p.product_name_nl || p.product_name);
    if (!name || !isFinite(kcal)) return null;
    const g = num(p.serving_quantity, 2000) || 100,
      x = g / 100,
      v = k => (Number(n[k]) || 0) * x,
      brand = String(p.brands || '')
        .split(',')[0]
        .trim();
    return {
      name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name} (${brand})` : name,
      portion: `${nl(g)} g`,
      kcal: kcal * x,
      p: v('proteins_100g'),
      c: v('carbohydrates_100g'),
      f: v('fat_100g'),
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}
const foundBase = found;
found = async c => {
  if (!c || (doc('codes').map || {})[c]) return foundBase(c);
  fileCode = c;
  show('Barcode opzoeken…', '<div class="skel"></div><div class="skel"></div>');
  const at = stack.at(-1),
    hit = await offLookup(c);
  if (stack.at(-1) !== at) return;
  stack.pop();
  if (!hit)
    return show(
      'Nieuw product',
      `<p>Barcode ${esc(c)} staat niet in Open Food Facts. Fotografeer het etiket of vul het zelf in.</p><button class="go full" data-act="label">Fotografeer het etiket</button><button class="full" data-act="codeown">Zelf invullen</button>`,
    );
  codeToSave = c;
  askKind = '';
  draft = [{ ...clean(hit), q: 1 }];
  exact = true;
  review('Gegevens van Open Food Facts (ODbL), ingevuld door gebruikers. Controleer even met het etiket.');
};
A.codeown = () => {
  const c = fileCode;
  stack.pop();
  ownForm('');
  stack.at(-1).code = c;
};
const ownsaveBase = A.ownsave;
A.ownsave = (b, i) => {
  const code = stack.at(-1)?.code,
    name = $('on').value.trim();
  if (code && name)
    save('codes', {
      map: {
        ...(doc('codes').map || {}),
        [code]: clean({
          name,
          portion: $('op').value,
          kcal: $('ok').value,
          p: $('oe').value,
          c: $('oc').value,
          f: $('of').value,
        }),
      },
    });
  ownsaveBase(b, i);
};
