'use strict';
// Synchroniseren met Supabase (alleen buiten Claude). De telefoon houdt altijd een eigen kopie.
let sb = null,
  cloudUid = null,
  cloudMail = '';
const lsGet = k => {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
};
const lsSet = (k, v) => {
  try {
    v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  } catch (e) {}
};
// wijzigingen die nog niet in de database staan
let dirty = {};
try {
  dirty = JSON.parse(lsGet('hap-dirty')) || {};
} catch (e) {}
const saveDirty = () => lsSet('hap-dirty', JSON.stringify(dirty));
const cloudOn = () => !window.claude?.use && !!(HAP_CONFIG.supabaseUrl && HAP_CONFIG.supabaseKey);

const cloudCol = {
  cloud: true,
  mark(id) {
    dirty[id] = (dirty[id] || 0) + 1;
    saveDirty();
  },
  doc: id => ({
    async set(data) {
      if (!sb || !cloudUid) throw new Error('offline');
      const stamp = dirty[id];
      const { error } = await sb
        .from('hap_docs')
        .upsert({ user_id: cloudUid, id, data, updated_at: new Date().toISOString() });
      if (error) throw error;
      if (dirty[id] === stamp) {
        delete dirty[id];
        saveDirty();
      }
    },
    async delete() {
      if (!sb || !cloudUid) throw new Error('offline');
      const { error } = await sb.from('hap_docs').delete().eq('user_id', cloudUid).eq('id', id);
      if (error) throw error;
      delete dirty[id];
      saveDirty();
    },
  }),
};

async function fetchRows() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb
      .from('hap_docs')
      .select('id,data')
      .order('id')
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}
async function pushDirty() {
  for (const id of Object.keys(dirty)) {
    if (pending[id]) continue;
    if (S[id]) await cloudCol.doc(id).set(copy(S[id]));
    else {
      delete dirty[id];
      saveDirty();
    }
  }
}
// database en telefoon gelijk trekken; eigen nog niet verstuurde wijzigingen gaan voor
/* eerste keer inloggen op een telefoon die al gebruikt is: niets weggooien */
const rowKey = x => x?.id || x?.d || x?.name || x?.t || JSON.stringify(x);
function merge(id, remote, local) {
  const out = { ...local, ...remote };
  for (const k of ['entries', 'list'])
    if (Array.isArray(remote[k]) && Array.isArray(local[k])) {
      const have = new Set(remote[k].map(rowKey));
      out[k] = [...remote[k], ...local[k].filter(x => !have.has(rowKey(x)))];
    }
  if (remote.map && local.map) out.map = { ...local.map, ...remote.map };
  if (id.startsWith('day-'))
    for (const k of ['water', 'steps', 'sport']) out[k] = Math.max(remote[k] || 0, local[k] || 0);
  if (id === 'weights') out.list.sort((a, b) => a.d.localeCompare(b.d));
  return out;
}
async function syncNow() {
  if (!sb || !cloudUid) return;
  const rows = await fetchRows(),
    remote = new Set(rows.map(r => r.id)),
    first = !lsGet('hap-uid');
  for (const r of rows) {
    if (dirty[r.id] || pending[r.id]) continue;
    const mine = S[r.id];
    if (first && mine) {
      S[r.id] = merge(r.id, r.data, mine);
      cloudCol.mark(r.id);
    } else S[r.id] = r.data;
  }
  for (const id of Object.keys(S))
    if (!remote.has(id) && !dirty[id] && !pending[id]) {
      if (first) cloudCol.mark(id);
      else delete S[id];
    }
  lsSet('hap-uid', cloudUid);
  lsSet('hap', JSON.stringify(S));
  await pushDirty();
}

async function bootCloud() {
  try {
    S = JSON.parse(lsGet('hap')) || {};
  } catch (e) {}
  // vraag de browser de kopie op dit apparaat niet zomaar op te ruimen
  navigator.storage?.persist?.().catch(() => {});
  let msg = 'Niet ingelogd: alles staat alleen op dit apparaat.';
  try {
    const lib = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb = lib.createClient(HAP_CONFIG.supabaseUrl, HAP_CONFIG.supabaseKey, { auth: { storageKey: 'hap-auth' } });
    const { data } = await sb.auth.getSession(),
      user = data.session?.user;
    if (user) {
      const old = lsGet('hap-uid');
      if (old && old !== user.id) {
        S = {};
        dirty = {};
        saveDirty();
        lsSet('hap', null);
        lsSet('hap-uid', null);
      }
      cloudUid = user.id;
      cloudMail = user.email || '';
      col = cloudCol;
      await syncNow();
      msg = '';
    }
  } catch (e) {
    msg = 'Geen verbinding met de database. Wijzigingen worden later verstuurd.';
  }
  // eerder ingelogd: ook zonder verbinding bijhouden wat nog verstuurd moet worden
  if (!col && lsGet('hap-uid')) col = cloudCol;
  ready = true;
  $('status').textContent = msg;
  if (sb && !cloudUid)
    $('status').insertAdjacentHTML(
      'beforeend',
      ' <button class="full" data-act="account">☁️ Inloggen en bewaren</button>',
    );
  start();
  if (cloudUid) checkAi();
  if (cloudUid && ssGet('hap-welcome')) {
    ssSet('hap-welcome', null);
    toast('Ingelogd. Je gegevens worden nu in de database bewaard.');
  }
}
const ssGet = k => {
  try {
    return sessionStorage.getItem(k);
  } catch (e) {
    return null;
  }
};
const ssSet = (k, v) => {
  try {
    v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v);
  } catch (e) {}
};
const resync = () => {
  if (cloudUid && ready)
    syncNow()
      .then(() => {
        if (!sheetOpen()) render();
      })
      .catch(() => {});
};
addEventListener('online', resync);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) resync();
});

/* ---------- account ---------- */
function accountSheet(reason) {
  if (cloudUid)
    return show(
      'Synchroniseren',
      `<p>Ingelogd als <b>${esc(cloudMail)}</b>. Je dagboek wordt bewaard in Supabase.</p>`,
      '<button style="width:100%" data-act="cloudout">Uitloggen</button>',
    );
  if (!sb)
    return show(
      'Synchroniseren',
      '<p>De database is nu niet bereikbaar. Controleer je internet en open Hap opnieuw.</p>',
    );
  show(
    'Synchroniseren',
    `<p>${reason || 'Log in om je gegevens en dagboek in de database te bewaren.'}</p><label for="cmail">E-mailadres</label><input id="cmail" type="email" autocomplete="username" autocapitalize="off"><label for="cpass">Wachtwoord</label><input id="cpass" type="password" autocomplete="current-password"><p class="dim">Nog geen account? Vul hierboven je gegevens in en tik op de knop.</p><button style="width:100%" data-act="cloudup">Account maken</button>`,
    '<button class="go" style="width:100%" data-act="cloudin">Inloggen</button>',
  );
}
async function cloudLogin(signUp) {
  const email = $('cmail').value.trim(),
    password = $('cpass').value;
  if (!email || password.length < 6) return toast('Vul je e-mailadres en een wachtwoord van minstens 6 tekens in.');
  const { data, error } = signUp
    ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } })
    : await sb.auth.signInWithPassword({ email, password });
  if (error)
    return toast(
      !signUp
        ? 'Inloggen is niet gelukt. Controleer je wachtwoord, of tik op Account maken als je nog geen account hebt.'
        : /already/i.test(error.message)
          ? 'Dit e-mailadres heeft al een account. Tik op Inloggen.'
          : 'Account maken is niet gelukt: ' + error.message,
    );
  if (!data.session) return toast('Bevestig eerst je e-mailadres via de mail en log daarna in.');
  ssSet('hap-welcome', '1');
  location.reload();
}
async function cloudLogout() {
  try {
    await pushDirty();
  } catch (e) {}
  if (Object.keys(dirty).length && !confirm('Niet alles is verstuurd. Toch uitloggen? Die wijzigingen gaan verloren.'))
    return;
  await sb.auth.signOut({ scope: 'local' });
  for (const k of ['hap', 'hap-uid', 'hap-dirty']) lsSet(k, null);
  location.reload();
}
Object.assign(A, {
  account: () => accountSheet(),
  cloudin: () => cloudLogin(false),
  cloudup: () => cloudLogin(true),
  cloudout: cloudLogout,
});
