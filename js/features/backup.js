'use strict';
// Back-up en alles wissen

/* 90, 93 back-up en alles wissen */
const DOCS =
  /^(day-\d{4}-\d\d-\d\d|profile|favs|own|codes|weights|prefs|portions|folders|trash|body|recipes|week|shop|pantry)$/;
async function backup() {
  const dl = await downloader();
  if (!dl) return toast('Downloaden kan hier niet.');
  try {
    await dl.save({ filename: 'hap-backup.json', data: JSON.stringify({ app: 'hap', v: 1, docs: S }) });
  } catch (e) {
    toast('Download niet gelukt.');
  }
}
let restoring = null;
function restoreBackup() {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = '.json,application/json';
  i.id = 'bfile';
  i.hidden = true;
  document.body.append(i);
  i.onchange = async () => {
    const f = i.files[0];
    i.remove();
    try {
      const o = JSON.parse(await f.text());
      if (o.app !== 'hap') throw 0;
      restoring = Object.entries(o.docs).filter(([k, v]) => DOCS.test(k) && v && typeof v === 'object');
      show(
        'Back-up terugzetten',
        `<p>${restoring.length} onderdelen gevonden, waarvan ${restoring.filter(r => r[0].startsWith('day-')).length} dagen. Wat in de back-up staat vervangt wat er nu staat.</p>`,
        go1('dorestore', 'Zet terug'),
      );
    } catch (e) {
      show('Back-up', '<p>Dit is geen back-up van Hap.</p>');
    }
  };
  i.click();
}
function doRestore() {
  for (const [k, v] of restoring || []) {
    const d = copy(v);
    if (k.startsWith('day-'))
      d.entries = (Array.isArray(d.entries) ? d.entries : []).map(e => ({
        ...clean(e),
        q: num(e.q, 100) || 1,
        meal: [0, 1, 2, 3].includes(e.meal) ? e.meal : 3,
        id: String(e.id || uid()),
        ...(e.plan ? { plan: true } : {}),
      }));
    if (k === 'weights') d.list = (d.list || []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.d) && num(x.kg, 400));
    if (!save(k, d)) return;
  }
  restoring = null;
  closeAll();
  toast('Back-up teruggezet');
}
async function eraseAll() {
  const keys = Object.keys(S);
  try {
    if (col)
      for (const k of keys) {
        await chain[k];
        await col.doc(k).delete();
      }
  } catch (e) {
    return toast('Niet alles kon gewist worden. Probeer het nog eens.');
  }
  dirty = {};
  S = {};
  for (const k of ['hap', 'hap-dirty', 'hap-pics', 'hap-progress', 'hap-mealpics', 'hap-auto'])
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  ownPics = {};
  chat = [];
  closeAll();
  toast('Alles is gewist');
}
