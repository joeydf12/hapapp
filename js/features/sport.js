'use strict';
// Sport en beweging

/* ---------- sport typen ---------- */
function moveSheet() {
  const d = day();
  show(
    'Beweging',
    field('st', 'Stappen', 'numeric', d.steps || '') +
      '<label class="ai" for="spt">Welke sport deed je?</label><div class="row ai"><input id="spt" class="grow" placeholder="bv. 30 minuten rustig fietsen"><button data-act="sportcalc" id="sportcalc">✨ Schat</button></div><p id="sportnote" class="dim" role="status"></p>' +
      field('sk', 'Verbrand met sport (kcal)', 'numeric', d.sport || ''),
    '<button class="go" style="width:100%" data-act="movesave">Bewaar</button>',
  );
}
async function sportCalc(b) {
  const t = $('spt').value.trim();
  if (!t) return toast('Typ eerst je sport.');
  b.disabled = true;
  $('sportnote').textContent = 'Claude rekent…';
  try {
    const g = doc('profile'),
      kg = (doc('weights').list || []).at(-1)?.kg || g.kg || 75;
    const r = await claudeJson(
      `Schat de extra verbrande kcal (bovenop rust) van iemand van ${kg} kg. Activiteit: ${JSON.stringify(t)}. Schat eerder voorzichtig. Antwoord alleen met JSON: {"kcal":0,"note":"korte zin"}`,
    );
    if ($('sk')) {
      $('sk').value = R(num(r.kcal, 6000));
      $('sportnote').textContent = String(r.note || 'Schatting, pas gerust aan.');
    }
  } catch (e) {
    if ($('sportnote')) $('sportnote').textContent = why(e);
  }
  b.disabled = false;
}
