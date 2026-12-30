'use strict';
// Hulpfuncties en algemene variabelen

const MEALS = ['Ontbijt', 'Lunch', 'Avondeten', 'Tussendoor'],
  MICON = ['🌅', '🥪', '🍲', '🍏'];
const $ = s => document.getElementById(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
const num = (v, max = 20000) => {
  v = parseFloat(String(v ?? '').replace(',', '.'));
  return isFinite(v) && v > 0 ? Math.min(v, max) : 0;
};
const R = Math.round,
  nl = (v, d = 0) => Number(v).toLocaleString('nl-NL', { maximumFractionDigits: d });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const iso = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const date = k => new Date(k + 'T12:00'),
  shift = (k, n) => {
    const d = date(k);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
/* bewaard voordat diary.js zijn eigen history() maakt */
const browserHistory = window.history;
const today = () => iso(new Date()),
  nowMeal = () => {
    const h = new Date().getHours();
    return h < 11 ? 0 : h < 15 ? 1 : h >= 17 && h < 21 ? 2 : 3;
  };
const copy = o => JSON.parse(JSON.stringify(o));
// downloaden: via Claude als dat kan, anders gewoon via de browser
async function downloader() {
  if (window.claude?.use) return claude.use('downloads');
  return {
    save: async ({ filename, data }) => {
      const a = document.createElement('a'),
        url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
  };
}
const label = k =>
  k === today()
    ? 'Vandaag'
    : k === shift(today(), -1)
      ? 'Gisteren'
      : k === shift(today(), 1)
        ? 'Morgen'
        : date(k).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
const HOST_THEME = document.documentElement.dataset.theme || '';
let cur = today(),
  meal = nowMeal(),
  tab = 'vandaag',
  S = {},
  ready = false,
  col = null,
  period = 7,
  NEVO = [],
  GROUPS = [],
  PORT = [];
