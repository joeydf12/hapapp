'use strict';
// Mappen, etiket en ingrediënten

/* 31 mappen */
const folders = () => doc('folders').list || [];
function folderList() {
  show(
    'Mijn mappen',
    () =>
      folders()
        .map(
          (f, i) =>
            `<h3>${esc(f.name)} <button class="quiet dim" data-act="folderdel" data-i="${i}">verwijder map</button></h3>${f.keys
              .map(k => {
                const x = findFood(k);
                return x ? `<button class="suggest" data-act="altfood" data-k="${esc(k)}">${esc(x.name)}</button>` : '';
              })
              .join('')}`,
        )
        .join('') ||
      '<p class="dim">Zet een product in een map via “Lichter, mappen, foto en vergelijken” bij een product.</p>',
  );
}

/* 9, 10 etiket en ingrediënten */
function ingredients() {
  pickImage(async file => {
    show('Ingrediënten lezen…', '<div class="skel"></div><div class="skel"></div>');
    const at = stack.at(-1);
    try {
      const ai = await aiClient();
      if (!ai) throw { code: 'unavailable' };
      const r = await ai.json(
        `Lees de ingrediëntenlijst op de foto. Antwoord alleen met JSON: {"ingredients":"","allergens":[""],"note":"2 korte zinnen: hoe bewerkt is het en wat valt op"}. Is het niet leesbaar, zeg dat in note. De gebruiker vermijdt: ${JSON.stringify([...(pref().avoid || []), ...(pref().words || [])])}.`,
        { images: [await shrink(file)], cache: false },
      );
      if (stack.at(-1) === at)
        replace(
          'Ingrediënten',
          `<p>${esc(r.note || '')}</p>${r.allergens?.length ? `<p class="warn">Allergenen: ${esc([].concat(r.allergens).join(', '))}</p>` : ''}<p class="dim">${esc(r.ingredients || '')}</p><p class="dim">Controleer bij een allergie altijd zelf het etiket.</p>`,
        );
    } catch (e) {
      if (stack.at(-1) === at) replace('Ingrediënten', `<p>${why(e)}</p>`);
    }
  });
}
