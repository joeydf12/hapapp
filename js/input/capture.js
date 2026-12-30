'use strict';
// Foto, barcode en spraak

/* ---------- foto, barcode, spraak ---------- */
let fileMode = 'photo';
function pick(mode, id = 'file') {
  fileMode = mode;
  $(id).value = '';
  $(id).click();
}
const shrink = file =>
  new Promise((res, rej) => {
    const i = new Image(),
      u = URL.createObjectURL(file);
    i.onload = () => {
      const s = Math.min(1, 1280 / Math.max(i.width, i.height)),
        c = document.createElement('canvas');
      c.width = i.width * s;
      c.height = i.height * s;
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob(b => (b ? res(b) : rej()), 'image/jpeg', 0.85);
    };
    i.onerror = rej;
    i.src = u;
  });
async function readCode(file) {
  const u = URL.createObjectURL(file);
  try {
    if ('BarcodeDetector' in window) {
      const b = await createImageBitmap(file),
        r = await new BarcodeDetector().detect(b);
      if (r[0]) return r[0].rawValue;
    }
    if (!window.ZXing)
      await new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
        s.onload = res;
        s.onerror = rej;
        document.head.append(s);
      });
    return (await new ZXing.BrowserMultiFormatReader().decodeFromImageUrl(u)).getText();
  } catch (e) {
    return '';
  } finally {
    URL.revokeObjectURL(u);
  }
}
async function onFile(e) {
  const input = e?.target || $('file'),
    f = input.files[0];
  if (!f) return;
  if (fileMode === 'meal' || fileMode === 'menu' || fileMode === 'recipe') return addPhotos([...input.files]);
  if (fileMode === 'code') {
    show('Barcode lezen…', '<div class="skel"></div>');
    const at = stack.at(-1),
      c = await readCode(f);
    if (stack.at(-1) !== at) return;
    stack.pop();
    return found(c);
  }
  let img;
  try {
    img = await shrink(f);
  } catch (e) {
    return show('Foto niet leesbaar', '<p>Kies een andere foto.</p>');
  }
  if (fileMode === 'label') {
    codeToSave = fileCode;
    askKind = '';
    return ask(
      'Dit is een foto van een verpakking of voedingswaarde-etiket. Geef één item: de gebruikelijke portie van dit product (noem het aantal gram), gerekend vanuit de waarden per 100 g op het etiket. Is het etiket niet leesbaar, zeg dat in note en geef geen items.',
      img,
    );
  }
}
let fileCode = '';
async function found(c) {
  if (!c)
    return show(
      'Geen barcode gelezen',
      `<p>Houd de streepjes recht en scherp in beeld, of typ de cijfers.</p>${field('codein', 'Cijfers onder de barcode', 'numeric')}<button class="go full" data-act="codego">Zoek</button><button class="full" data-act="scan">Nieuwe foto</button>`,
    );
  fileCode = c;
  const hit = (doc('codes').map || {})[c];
  if (hit) {
    codeToSave = null;
    askKind = '';
    draft = [{ ...hit, q: 1 }];
    return review('Herkend uit je eigen producten.');
  }
  show('Barcode opzoeken…', '<div class="skel"></div><div class="skel"></div>');
  const at = stack.at(-1),
    product = await offLookup(c);
  if (stack.at(-1) !== at) return;
  stack.pop();
  if (product === undefined)
    return show(
      'Geen verbinding',
      `<p>Barcode ${esc(c)} kon niet worden opgezocht. Controleer je internet en probeer het nog eens.</p><button class="go full" data-act="codeagain" data-k="${esc(c)}">Opnieuw proberen</button><button class="full" data-act="codeown">Zelf invullen</button>`,
    );
  if (!product)
    return show(
      'Nieuw product',
      `<p>Barcode ${esc(c)} staat niet in Open Food Facts. ${hasAi ? 'Fotografeer het etiket of vul het zelf in' : 'Vul het zelf in'}; daarna herkent Hap dit product meteen.</p><button class="go full ai" data-act="label">Fotografeer het etiket</button><button class="${hasAi ? '' : 'go '}full" data-act="codeown">Zelf invullen</button>`,
    );
  codeToSave = c;
  askKind = '';
  draft = [{ ...clean(product), q: 1 }];
  exact = true;
  review('Gegevens van Open Food Facts (ODbL), ingevuld door gebruikers. Controleer even met het etiket.');
}
let mic = null,
  dict = null,
  said = '';
const stopMic = () => {
  mic?.stop?.();
  mic = null;
};
function typeSheet() {
  codeToSave = null;
  askKind = '';
  show(
    'Wat heb je gegeten?',
    () =>
      `<textarea id="said" rows="4" aria-label="Wat heb je gegeten" placeholder="bv. 2 bruine boterhammen met kaas, een appel en een cappuccino">${esc(said)}</textarea><p class="dim">Op gevoel is prima: “een klein bordje”, “een flinke schep”. De microfoon van je toetsenbord werkt ook.</p><button id="mic" data-act="mic" class="full" hidden>🎤 Spreek in</button>`,
    '<button class="go" style="width:100%" data-act="estimate">Reken uit</button>',
    async () => {
      $('said').focus();
      dict = window.claude?.use ? await claude.use('dictation') : null;
      if (dict && $('mic')) $('mic').hidden = false;
    },
  );
}
