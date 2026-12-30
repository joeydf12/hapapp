'use strict';
// Foto, recept en menukaart

/* ---------- foto, recept, menukaart ---------- */
const PHOTO = {
  meal: [
    'Foto van je eten',
    'bv. kip gebakken in olie, saus zit onder de rijst',
    'Schat wat op deze foto’s van een maaltijd of product staat. Alle foto’s horen bij dezelfde maaltijd, tel niets dubbel. Benoem elk onderdeel apart met een realistische Nederlandse portie. Let op bestek, bord en handen voor de schaal. Onderschat niet: reken gebruikelijk bakvet, olie en saus mee en noem dat.',
  ],
  menu: [
    'Menukaart',
    'bv. ik twijfel tussen de salade en de pasta',
    'Dit is een menukaart. Kies maximaal 6 gerechten die de moeite waard zijn om te vergelijken en geef elk als apart item met geschatte waarden voor één restaurantportie.',
  ],
  recipe: [
    'Recept uit kookboek',
    'bv. ik maak het voor 4 personen',
    'Dit is een recept. Geef elk ingrediënt als item, omgerekend naar ÉÉN portie. Zet in een extra JSON-veld "title" de naam van het gerecht en noem in note voor hoeveel porties je rekende.',
  ],
};
async function addPhotos(files) {
  for (const f of files) {
    if (photos.length >= 4) {
      toast('Maximaal 4 foto’s.');
      break;
    }
    try {
      const blob = await shrink(f);
      photos.push({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      toast('Een foto kon niet gelezen worden.');
    }
  }
  if (sheetOpen()) paint();
}
function photoGo() {
  if (!photos.length) return;
  askKind = photoMode;
  const imgs = photos.map(p => p.blob);
  ask(
    PHOTO[photoMode][2] + (photoNote.trim() ? ' Uitleg van de gebruiker: ' + JSON.stringify(photoNote.trim()) : ''),
    imgs,
  );
}
function recipeText() {
  show(
    'Recept plakken',
    field('rtp', 'Voor hoeveel porties', 'numeric', 4) +
      '<label for="rtx">Plak hier het recept</label><textarea id="rtx" rows="8" placeholder="400 g pasta, 300 g gehakt, 1 pot saus..."></textarea>',
    '<button class="go" style="width:100%" data-act="rtgo">Reken uit</button>',
  );
}
function menuList() {
  show(
    'Wat koos je?',
    draft
      .map(
        (e, i) =>
          `<div class="item"><button class="name" data-act="menupick" data-i="${i}"><span>${esc(e.name)}</span><span class="dim">${esc(e.portion)} · ${nl(e.p)} g eiwit</span></button><b>${nl(e.kcal)}</b></div>`,
      )
      .join('') + '<p class="dim">Dit zijn schattingen. Tik op je keuze.</p>',
  );
}
