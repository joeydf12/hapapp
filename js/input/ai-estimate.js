'use strict';
// Schatten met Claude

/* ---------- Claude: foto en tekst ---------- */
let ctl = null;
const abort = () => {
  ctl?.abort();
  ctl = null;
};
const FORMAT = `Antwoord alleen met JSON: {"items":[{"name":"Nederlandse naam","portion":"hoeveelheid in gewone taal met gram, bv. 2 opscheplepels (110 g)","kcal":0,"protein":0,"carbs":0,"fat":0}],"note":"korte zin over waar je onzeker over bent","questions":[{"q":"korte vraag","options":["antwoord","antwoord"]}]}. Stel hoogstens 2 vragen en alleen als het antwoord de calorieën flink verandert, zoals olie, saus, soort of hoeveelheid; anders een lege lijst. De getallen gelden voor de genoemde hoeveelheid als geheel.`;
let draft = [],
  codeToSave = null,
  lastAsk = null,
  lastShot = null;
async function ask(text, img) {
  lastAsk = [text, img];
  lastShot = img && askKind === 'meal' ? [].concat(img)[0] : null;
  show(
    'Even rekenen…',
    '<p>Claude schat je maaltijd. Dat duurt meestal een paar tellen.</p><div class="skel"></div><div class="skel"></div>',
    '<button style="width:100%" data-act="back">Annuleer</button>',
  );
  const at = stack.at(-1),
    ai = await aiClient();
  if (stack.at(-1) !== at) return;
  if (!ai)
    return replace('Schatten lukt hier niet', `<p>${esc(aiMessage())} Zoeken, typen en barcodes werken altijd.</p>`);
  ctl = new AbortController();
  const mine = ctl;
  try {
    const o = { signal: mine.signal, cache: false };
    if (img) {
      const lim = (await ai.limits?.())?.images;
      o.images = [].concat(img).slice(0, lim?.maxCount || 4);
    }
    const r = await ai.json(text + '\n' + FORMAT, o);
    if (mine !== ctl) return;
    draft = (Array.isArray(r?.items) ? r.items : []).map(x => ({ ...clean(x), q: 1 }));
    askTitle = String(r?.title || '').slice(0, 80);
    if (draft.length && askKind === 'menu') {
      stack.pop();
      return menuList();
    }
    if (!draft.length)
      return replace(
        'Geen eten herkend',
        `<p>${esc(r?.note || 'Probeer een scherpere foto of typ wat je at.')}</p>`,
        '<button class="go" style="width:100%" data-act="back">Terug</button>',
      );
    review(String(r.note || ''), true, Array.isArray(r.questions) ? r.questions.slice(0, 2) : []);
  } catch (e) {
    if (mine !== ctl) return;
    replace(
      'Schatten is niet gelukt',
      `<p>${e?.code === 'rate_limited' ? 'Even te veel vragen achter elkaar. Wacht een minuutje.' : e?.code === 'not_granted' ? 'Je hebt Hap geen toestemming gegeven om Claude te vragen.' : AI_TEXT[e?.code] || 'Er ging iets mis bij het schatten.'}</p>`,
      '<div class="grid2"><button data-act="retry">Opnieuw</button><button class="go" data-act="back">Terug</button></div>',
    );
  }
}
/* marge en een regel om de schatting in gewone taal te verbeteren */
const correctionBox = (precise, kcal) =>
  `${precise ? '' : `<p class="dim">Reken op een marge van ongeveer 25%: ${nl(kcal * 0.75)} tot ${nl(kcal * 1.25)} kcal.</p>`}<label class="ai" for="fix">Klopt iets niet? Zeg het in gewone taal</label><div class="row ai"><input id="fix" class="grow" placeholder="bv. het was volle kwark, en 2 scheppen"><button data-act="fixgo">Pas aan</button></div>`;
let questions = [],
  answers = {};
function review(note, swap, qs = []) {
  questions = qs.filter(q => q && q.q && Array.isArray(q.options));
  answers = {};
  const precise = exact,
    kcal = total(draft).kcal;
  exact = false;
  (swap ? replace : show)(
    'Klopt dit?',
    `${note ? `<p class="dim">${esc(note)}</p>` : ''}<div id="draft"></div>${askKind === 'recipe' ? `<label for="recname">Bewaar als recept</label><div class="row"><input id="recname" class="grow" value="${esc(askTitle)}" placeholder="Naam"><button data-act="saverec">Bewaar</button></div>` : ''}${questions
      .map(
        (q, i) =>
          `<h3>${esc(q.q)}</h3><div class="chips">${q.options
            .slice(0, 4)
            .map(o => `<button data-act="answer" data-i="${i}" data-k="${esc(o)}">${esc(o)}</button>`)
            .join('')}</div>`,
      )
      .join(
        '',
      )}${questions.length ? '<button class="full" data-act="recalc">Reken opnieuw met mijn antwoorden</button>' : ''}
  <h3>Vergeten? Vet en saus zie je slecht op een foto</h3><div class="chips">${['Olijfolie', 'Margarine bakken', 'Mayonaise', 'Slasaus/dressing', 'Suiker'].map(n => `<button data-act="extra" data-k="${n}">+ ${n.split(' ')[0].split('/')[0].toLowerCase()}</button>`).join('')}</div>
  <label for="em2">Maaltijd</label><select id="em2">${MEALS.map((m, i) => opt(i, m, meal)).join('')}</select>` +
      correctionBox(precise, kcal),
    '<button class="go" style="width:100%" data-act="confirm" id="confirm"></button>',
    drawDraft,
  );
}
function drawDraft() {
  if (!$('draft')) return;
  $('draft').innerHTML = draft
    .map(
      (e, i) =>
        `<div class="item"><div class="grow" style="padding:8px 0"><input data-dn="${i}" aria-label="Naam" value="${esc(e.name)}"><span class="dim">${esc(e.portion)}</span><div class="row" style="margin-top:6px"><button data-act="q" data-i="${i}" data-g="-0.25" aria-label="Minder">−</button><b>${nl(e.q, 2)} ×</b><button data-act="q" data-i="${i}" data-g="0.25" aria-label="Meer">+</button></div></div><div style="width:76px"><input data-dk="${i}" inputmode="decimal" aria-label="kcal" value="${R(e.kcal * e.q)}"><span class="dim">kcal</span></div><button class="quiet" data-act="drop" data-i="${i}" aria-label="Haal weg">✕</button></div>`,
    )
    .join('');
  $('confirm').textContent = `Voeg toe · ${nl(total(draft).kcal)} kcal`;
}
