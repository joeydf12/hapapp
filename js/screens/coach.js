'use strict';
// Schermen: foto en coach

/* ---------- foto en coach ---------- */
function photoSheet(mode) {
  photos = [];
  photoMode = mode;
  photoNote = '';
  codeToSave = null;
  const [title, ph] = PHOTO[mode];
  show(
    mode === 'meal' ? 'Foto en schatting' : title,
    () => `<div class="preview">${photos.length ? `<img src="${photos.at(-1).url}" alt="Laatste foto">${pill(photos.length + '/4', 'count')}` : `<div>${ic('camera', 48)}<p>${title}</p></div>`}</div>
  <div class="thumbs">${photos.length > 1 ? photos.map((p, i) => `<button data-act="unphoto" data-i="${i}" aria-label="Haal foto ${i + 1} weg"><img src="${p.url}" alt="Foto ${i + 1}">✕</button>`).join('') : photos.length ? '<button class="quiet dim" data-act="unphoto" data-i="0">Foto weghalen</button>' : ''}</div>
  <div class="grid2 tiles"><button data-act="cam">${ic('camera', 26)}Camera</button><button data-act="album">${ic('album', 26)}Album</button></div>
  <label for="pnote">Korte uitleg (maakt de schatting beter)</label><textarea id="pnote" rows="2" placeholder="${esc(ph)}">${esc(photoNote)}</textarea>
  ${mode === 'meal' ? '<button class="quiet" data-act="menu">📋 Menukaart fotograferen</button>' : ''}`,
    () =>
      `<button class="go" style="width:100%" data-act="photogo"${photos.length ? '' : ' disabled'}>Reken uit</button>`,
  );
}
function coachSheet() {
  show(
    'Coach-chat',
    () =>
      `<p class="msg hello"><b>Hoi! 👋</b><br>Waar wil je vandaag hulp bij?</p>${chat.length ? '' : ['Waar kan ik het makkelijkst op besparen?', 'Hoe krijg ik meer eiwit binnen?', 'Hoe ging mijn week?'].map(q => `<button class="suggest" data-act="suggest" data-k="${q}">${q}</button>`).join('')}${chat.map(m => `<p class="msg ${m.me ? 'me' : ''}">${esc(m.t)}</p>`).join('')}<p class="dim">Claude kijkt naar je laatste 14 dagen. Dit is geen medisch advies.</p>` +
      chatAddButton(),
    `<div class="row"><input id="cq" class="grow" aria-label="Typ een bericht" placeholder="Typ een bericht…" enterkeyhint="send"><button class="go round" data-act="send" aria-label="Verstuur">${ic('send', 20)}</button></div>`,
  );
  stack.at(-1).dark = true;
  paint();
}
function chatAddButton() {
  return chat.at(-1)?.add && chatItems.length
    ? `<button class="go full" data-act="chatadd">Zet in mijn dagboek: ${esc(chatItems.map(x => x.name).join(', '))} (${nl(total(chatItems).kcal)} kcal)</button>`
    : '';
}
