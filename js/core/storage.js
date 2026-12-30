'use strict';
// Opslaan en laden van het dagboek

/* ---------- opslag ---------- */
const pending = {},
  chain = {};
const doc = id => S[id] || {};
/* kopie op dit apparaat; een vol geheugen mag niet stil misgaan */
function keepLocal() {
  try {
    localStorage.setItem('hap', JSON.stringify(S));
  } catch (e) {
    setTimeout(() => toast('Het geheugen van dit apparaat is vol. Maak een back-up bij Ik.'), 0);
  }
}
function save(id, data) {
  if (!ready) {
    toast('Nog aan het laden, probeer zo nog eens.');
    return false;
  }
  S[id] = data;
  if (col?.cloud) {
    keepLocal();
    col.mark(id);
  }
  if (col) {
    pending[id] = (pending[id] || 0) + 1;
    const c = copy(data);
    chain[id] = (chain[id] || Promise.resolve())
      .then(() => col.doc(id).set(c))
      .catch(() => toast('Opslaan is niet gelukt. Controleer je verbinding.'))
      .finally(() => pending[id]--);
  } else keepLocal();
  render();
  return true;
}
function local(msg) {
  try {
    S = JSON.parse(localStorage.getItem('hap')) || {};
  } catch (e) {}
  ready = true;
  $('status').textContent = msg;
  start();
}
let started = false;
function start() {
  render();
  if (!started) {
    started = true;
    if (!doc('profile').kcal && !doc('prefs').skipped && !sheetOpen()) onboarding();
  }
}
async function boot() {
  render();
  if (cloudOn()) return bootCloud();
  if (!window.claude?.use) return local('Je gegevens staan alleen op dit apparaat. Maak af en toe een back-up.');
  const timer = setTimeout(() => {
    if (!ready) $('status').textContent = 'Laden duurt lang. Sluit de app en open hem opnieuw.';
  }, 10000);
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  const id = user && (await user.id());
  if (!db || !id) {
    clearTimeout(timer);
    return local('Niet ingelogd: alles blijft alleen op dit apparaat.');
  }
  col = db.collection('data/users/' + id);
  col.onSnapshot(
    s => {
      if (!ready && s.metadata?.fromCache && !s.docs.length) return;
      s.docs.forEach(d => {
        if (!pending[d.id]) S[d.id] = copy(d.data());
      });
      ready = true;
      clearTimeout(timer);
      $('status').textContent = '';
      start();
    },
    () => {
      $('status').textContent = 'Je dagboek kon niet geladen worden. Open de app opnieuw.';
    },
  );
}
async function loadFoods() {
  try {
    const text = u =>
      fetch(u).then(r => {
        if (!r.ok) throw 0;
        return r.text();
      });
    const [j, p, x] = await Promise.all([
      text('data/nevo.json').then(JSON.parse),
      text('data/porties.txt'),
      text('data/extra.txt'),
    ]);
    GROUPS = j.groups;
    const lines = (t, src) =>
      t
        .trim()
        .split('\n')
        .map(l => {
          const [n, u, g, k, pr, c, f] = l.split('|');
          return { key: 'p:' + n, name: n, unit: u, ug: +g, per: { kcal: +k, p: +pr, c: +c, f: +f }, src };
        });
    PORT = [...lines(p, 'Portielijst (richtwaarde)'), ...lines(x, 'Schatting')];
    NEVO = j.items.map(
      ([code, raw, g, syn, ml, kcal, pr, c, f, fib, sug, na, sat, ca, fe, mg, k, zn, vd, b12, vc, fol]) => ({
        key: 'n:' + code,
        name: plain(raw),
        raw,
        group: g,
        syn: (syn || '') + ' ' + raw,
        ml,
        per: {
          kcal,
          p: pr,
          c,
          f,
          fib,
          sug,
          salt: na == null ? null : (na * 2.5) / 1000,
          sat,
          ca,
          fe,
          mg,
          k,
          zn,
          vd,
          b12,
          vc,
          fol,
        },
        src: 'NEVO',
        ...portionFor(raw, GROUPS[g], ml),
      }),
    );
    if ($('res')) drawResults();
  } catch (e) {
    toast('De productlijst kon niet laden. Open de app opnieuw.');
  }
}
