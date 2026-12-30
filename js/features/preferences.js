'use strict';
// Voorkeuren en kleine hulpfuncties

/* uitbreidingen deel 1: invoeren, porties en producten */
const pref = () => doc('prefs'),
  setPref = o => save('prefs', { ...pref(), ...o });
const has = k => !!pref().mod?.[k];
const lset = (k, v) => {
  try {
    localStorage.setItem('hap-' + k, JSON.stringify(v));
    return true;
  } catch (e) {
    toast('Geen ruimte meer op dit apparaat. Verwijder eerst een foto.');
    return false;
  }
};
const lget = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('hap-' + k)) ?? d;
  } catch (e) {
    return d;
  }
};
const small = (file, max = 200) =>
  new Promise((res, rej) => {
    const i = new Image(),
      u = URL.createObjectURL(file);
    i.onload = () => {
      const s = Math.min(1, max / Math.max(i.width, i.height)),
        c = document.createElement('canvas');
      c.width = i.width * s;
      c.height = i.height * s;
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      res(c.toDataURL('image/jpeg', 0.7));
    };
    i.onerror = rej;
    i.src = u;
  });
const pickImage = fn => {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = 'image/*';
  i.id = 'pimg';
  i.hidden = true;
  document.body.append(i);
  i.onchange = () => {
    const f = i.files[0];
    i.remove();
    if (f) fn(f);
  };
  i.click();
};
const go1 = (act, text, extra = '') =>
  `<button class="go" style="width:100%" data-act="${act}"${extra}>${text}</button>`;
const lrow = (a, i, t, s = '', x = '') =>
  `<button class="line" data-act="${a}"${x}><i aria-hidden="true">${i}</i><span>${t}${s ? `<small>${s}</small>` : ''}</span>${ic('right', 18)}</button>`;
const lsw = (a, i, t, on, x = '') =>
  `<button class="line" data-act="${a}" role="switch" aria-checked="${!!on}"${x}><i aria-hidden="true">${i}</i><span>${t}</span><u class="switch${on ? ' is' : ''}"></u></button>`;
