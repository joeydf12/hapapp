'use strict';
// Productnamen en hulp voor Claude

/* uitbreidingen: invoeren, inzichten, motivatie, coach en import */
let group = -1,
  homeSaid = '',
  photos = [],
  photoMode = 'meal',
  photoNote = '',
  askKind = '',
  askTitle = '',
  exact = false;

/* ---------- producten ---------- */
function plain(raw) {
  let s = ' ' + raw + ' ';
  const rules = [
    [/ z toev /g, ' zonder toevoegingen '],
    [/ m toev /g, ' met toevoegingen '],
    [/ verz vetz /g, ' verzadigd vet '],
    [/ obv /g, ' op basis van '],
    [/ vloeib /g, ' vloeibaar '],
    [/ ongez /g, ' ongezouten '],
    [/ vit /g, ' vitamine '],
    [/ mnd /g, ' maanden '],
    [/ m /g, ' met '],
    [/ z /g, ' zonder '],
    [/ v /g, ' van '],
    [/ p /g, ' per '],
    [/ toev /g, ' toevoeging '],
    [/ gem /g, ' gemiddeld '],
  ];
  for (const [a, b] of rules) {
    s = s.replace(a, b);
    s = s.replace(a, b);
  }
  s = s
    .replace(/ gemiddeld $/, '')
    .replace(/\s+/g, ' ')
    .trim();
  /* "Tomaat rauw" leest beter als "Tomaat, rauw" */
  s = s.replace(
    /^(.*?) (rauwe?|gekookte?|gebakken|gegrild|gebraden|gestoofd|geroosterd|gefrituurd|gestoomd|bereid)(?= |$)/i,
    (m, a, b) => (/\b(met|zonder|in|van|op)$/.test(a) ? m : `${a}, ${b}`),
  );
  return s
    .replace(/ gemiddeld(?=[ ,]|$)/g, '')
    .replace(/\s+,/g, ',')
    .trim();
}
function badges(f) {
  if (!f) return '';
  const p = f.per,
    b = [];
  if (p.kcal > 30 && (p.p * 4) / p.kcal >= 0.2 && p.p >= 8) b.push('veel eiwit');
  if (p.fib >= 6) b.push('veel vezels');
  return b.map(t => `<em class="tag">${t}</em>`).join('');
}
/* ---------- Claude-hulp ---------- */
async function claudeJson(prompt) {
  const ai = await aiClient();
  if (!ai) throw { code: 'unavailable' };
  return ai.json(prompt, { cache: false });
}
const why = e =>
  e?.code === 'rate_limited'
    ? 'Even te veel vragen achter elkaar. Wacht een minuutje.'
    : e?.code === 'not_granted'
      ? 'Je hebt Hap geen toestemming gegeven om Claude te vragen.'
      : AI_TEXT[e?.code]
        ? AI_TEXT[e.code]
        : e?.code === 'unavailable'
          ? aiMessage()
          : 'Dat lukte niet. Probeer het nog eens.';
const SAFE =
  'Geef nooit advies om minder dan 1200 kcal (vrouw) of 1500 kcal (man) per dag te eten, geen crashdiëten, vasten of compenseren. Merk je zorgen over eten of gewicht, raad dan vriendelijk de huisarts of een diëtist aan. Schrijf kort, warm en in gewoon Nederlands, zonder oordeel en zonder markdown.';
function summary(n) {
  const keys = [...Array(n)].map((_, i) => shift(today(), i - n + 1)),
    g = goals();
  return JSON.stringify({
    doel: { kcal: g.kcal, eiwit: g.p },
    dagen: keys
      .map(k => {
        const d = day(k),
          t = total(d.entries);
        return d.entries.length
          ? {
              datum: k,
              kcal: R(t.kcal),
              eiwit: R(t.p),
              koolhydraten: R(t.c),
              vet: R(t.f),
              water: d.water,
              gegeten: d.entries
                .filter(e => !e.plan)
                .map(e => e.name)
                .slice(0, 30),
            }
          : null;
      })
      .filter(Boolean),
  });
}
