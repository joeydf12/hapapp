'use strict';
// Motivatie en delen

/* 77-79, 81-84 motivatie en samen */
const LESSONS = [
  'Eiwit en vezels vullen goed. Begin je maaltijd ermee.',
  'Drinken telt mee: een glas sap heeft ongeveer evenveel kcal als een koek.',
  'Een weegschaal schommelt door vocht en zout. Kijk naar weken, niet naar dagen.',
  'Een eetlepel olie is ongeveer 90 kcal. Schenk niet uit de fles maar van een lepel.',
  'Eén mindere dag verandert weinig. Wat je meestal doet telt.',
  'Groente mag ruim: veel volume, weinig kcal.',
  'Slaap te weinig en je trek wordt vaak groter.',
  'Eet zonder scherm en je merkt eerder dat je vol bent.',
  'Zet fruit in het zicht en snoep uit het zicht.',
  'Volkoren houdt je langer verzadigd dan wit.',
  'Honger en trek zijn verschillend. Bij honger smaakt ook een appel.',
  'Plan je tussendoortje, dan hoef je niet te kiezen als je moe bent.',
  'Wandelen na het eten is makkelijk en telt mee.',
  'Uit eten mag. Vul een ruwe schatting in en ga door.',
];
const CHALLENGES = [
  'Eet 5 dagen groente bij de lunch',
  'Drink deze week alleen water of thee tussen de maaltijden',
  'Vul 5 dagen je ontbijt in',
  'Loop 3 keer 20 minuten',
  'Probeer 1 nieuwe groente',
  'Eet 4 dagen fruit als tussendoortje',
  'Ga 3 avonden een half uur eerder slapen',
  'Kook 2 keer met peulvruchten',
];
const dayNo = () => Math.floor(date(today()) / 864e5);
const PETS = ['🌰', '🌱', '🌿', '🪴', '🌳', '🍎'];
const petStage = () => {
  const n = filled().length;
  return [n, [0, 3, 10, 30, 75, 150].filter(x => n >= x).length - 1];
};
const b64 = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))),
  unb64 = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))));
const myWeek = () => ({
  days: weekKeys(today()).filter(k => day(k).entries.some(e => !e.plan)).length,
  streak: streak(),
});
function shareSheet() {
  const last = day().entries.filter(e => !e.plan),
    m = last.at(-1)?.meal,
    items = last.filter(e => e.meal === m).map(e => ({ ...clean(e), q: e.q }));
  const code = 'HAP1:' + b64({ items, week: myWeek() });
  show(
    'Samen',
    () =>
      `<p>Er is geen live koppeling. Stuur je code naar je huisgenoot of vriend; die plakt hem in zijn Hap.</p><label for="mycode">Mijn code (${items.length ? 'laatste maaltijd en ' : ''}weekstand)</label><textarea id="mycode" rows="3" readonly>${code}</textarea><button class="full" data-act="codecopy">Kopieer code</button><label for="theircode">Code van de ander</label><textarea id="theircode" rows="3" placeholder="HAP1:…"></textarea><button class="full" data-act="codeuse">Bekijk</button><div id="theirs"></div>`,
  );
}
let theirs = [];
function codeUse() {
  try {
    const o = unb64(
      $('theircode')
        .value.trim()
        .replace(/^HAP1:/, ''),
    );
    theirs = (o.items || []).slice(0, 20).map(x => ({ ...clean(x), q: num(x.q, 50) || 1 }));
    const me = myWeek(),
      w = o.week || {};
    $('theirs').innerHTML =
      `<table><tr><td></td><td>Jij · Ander</td></tr><tr><td>Dagen ingevuld deze week</td><td>${me.days} · ${R(num(w.days, 7))}</td></tr><tr><td>Reeks</td><td>${me.streak} · ${R(num(w.streak, 9999))}</td></tr><tr><td><b>Samen deze week</b></td><td><b>${me.days + R(num(w.days, 7))} van 10 dagen</b></td></tr></table>${theirs.length ? `<button class="go full" data-act="codeadd">Neem maaltijd over: ${esc(theirs.map(x => x.name).join(', '))}</button>` : ''}`;
  } catch (e) {
    toast('Die code kan ik niet lezen.');
  }
}
async function shareImage() {
  const dl = await downloader();
  if (!dl) return toast('Downloaden kan hier niet.');
  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const x = c.getContext('2d');
  x.fillStyle = '#1f6b45';
  x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  const [n, s] = petStage();
  x.font = '220px system-ui';
  x.fillText(PETS[s], 540, 340);
  x.font = '800 90px system-ui';
  x.fillText('Mijn Hap', 540, 500);
  x.font = '600 60px system-ui';
  [`${n} dagen ingevuld`, `${streak()} dagen op rij`, `${myWeek().days} dagen deze week`].forEach((t, i) =>
    x.fillText(t, 540, 650 + i * 100),
  );
  c.toBlob(async b => {
    try {
      await dl.save({ filename: 'hap-voortgang.png', data: b });
    } catch (e) {
      toast('Download niet gelukt.');
    }
  }, 'image/png');
}
