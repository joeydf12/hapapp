'use strict';
// Ideeën, coach en weekoverzicht

/* ---------- ideeën en coach ---------- */
let ideas = [],
  chat = [];
async function mealIdeas() {
  const d = day(today()),
    g = goals(),
    t = total(d.entries),
    left = R(g.kcal + (g.addSport ? d.sport : 0) - t.kcal);
  show('Wat kan ik nog eten?', '<div class="skel"></div><div class="skel"></div><div class="skel"></div>');
  const at = stack.at(-1);
  try {
    const r = await claudeJson(
      `Bedenk 3 makkelijke Nederlandse ideeën voor ${MEALS[nowMeal()].toLowerCase()}. Nog ongeveer ${Math.max(left, 200)} kcal over en nog ${Math.max(R(g.p - t.p), 0)} g eiwit te gaan. ${SAFE} Antwoord alleen met JSON: {"ideas":[{"name":"","how":"één zin","kcal":0,"protein":0,"carbs":0,"fat":0}]}`,
    );
    if (stack.at(-1) !== at) return;
    ideas = (r.ideas || []).slice(0, 3);
    if (!ideas.length) throw 0;
    replace(
      'Wat kan ik nog eten?',
      `<p class="dim">${left > 0 ? `Je hebt nog ${nl(left)} kcal over.` : 'Je zit op je doel. Trek in iets? Dit is licht.'}</p>${ideas.map((x, i) => `<section class="card note"><h2>${esc(x.name)}</h2><p>${esc(x.how)}</p><div class="row"><span class="grow dim">${nl(num(x.kcal))} kcal · ${nl(num(x.protein))} g eiwit</span><button data-act="ideaadd" data-i="${i}">Voeg toe</button></div></section>`).join('')}`,
    );
  } catch (e) {
    if (stack.at(-1) === at) replace('Ideeën', `<p>${why(e)}</p>`);
  }
}
async function weekSummary(b) {
  if (!dayKeys().some(k => k > shift(today(), -7) && day(k).entries.length))
    return toast('Vul eerst een paar dagen in.');
  b.disabled = true;
  b.textContent = 'Claude schrijft…';
  try {
    const r = await claudeJson(
      `Schrijf een weekoverzicht van hooguit 5 zinnen: wat ging goed, wat viel op, en één kleine tip. ${SAFE} Gegevens: ${summary(7)}\nAntwoord alleen met JSON: {"text":""}`,
    );
    save('prefs', { ...doc('prefs'), summary: { text: String(r.text || '').slice(0, 1200), d: today() } });
  } catch (e) {
    toast(why(e));
    b.disabled = false;
    b.textContent = '✨ Maak overzicht';
  }
}
