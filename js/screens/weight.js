'use strict';
// Scherm: gewicht

/* ---------- gewicht ---------- */
function viewWeight() {
  const w = doc('weights').list || [],
    g = goals();
  let h = `<h1 class="center">Gewicht</h1><button class="go full big-btn" data-act="weigh">Weeg vandaag</button>`;
  if (!w.length)
    return (
      h +
      '<section class="card center empty"><div class="star">⚖️</div><p>Weeg 1 à 2 keer per week, op hetzelfde moment van de dag.</p></section>' +
      bodyCards()
    );
  const list = w.slice(-90),
    last = list.at(-1),
    diff = last.kg - list[0].kg,
    bmi = g.cm ? last.kg / (g.cm / 100) ** 2 : 0;
  const word = bmi < 18.5 ? 'Laag' : bmi < 25 ? 'Gezond' : 'Boven gezond';
  const vals = list.map(x => x.kg).concat(g.target ? [g.target] : []),
    lo = Math.floor(Math.min(...vals) - 1),
    hi = Math.ceil(Math.max(...vals) + 1),
    tm = x => date(x.d).getTime(),
    t0 = tm(list[0]),
    span = tm(last) - t0;
  const X = x => (span ? 30 + ((tm(x) - t0) / span) * 262 : 160),
    Y = k => 10 + ((hi - k) / (hi - lo)) * 120,
    short = x => date(x.d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
  h += `<div class="row top"><div class="grow"><span>Huidig gewicht</span><div class="huge">${nl(last.kg, 1)} kg</div>${bmi ? `<span>BMI ${nl(bmi, 1)} · <b class="leaf">${word}</b></span>` : ''}</div>${list.length > 1 ? pill(`${diff > 0 ? '↑ +' : '↓ '}${nl(diff, 1)} kg`) : ''}</div>
  ${setbackCard()}<svg viewBox="0 0 300 152" class="chart" role="img" aria-label="Gewichtsverloop">${[0, 1, 2, 3]
    .map(i => {
      const v = lo + ((hi - lo) * i) / 3;
      return `<line x1="26" x2="298" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v) + 3}">${nl(v)}</text>`;
    })
    .join('')}
  ${g.target ? `<line x1="26" x2="298" y1="${Y(g.target)}" y2="${Y(g.target)}" stroke="var(--leaf)" stroke-dasharray="4 4"/><text x="296" y="${Y(g.target) - 4}" text-anchor="end">Doel: ${nl(g.target, 1)} kg</text>` : ''}
  <polyline fill="none" stroke="var(--leaf)" stroke-width="2.5" points="${list.map(x => X(x) + ',' + Y(x.kg)).join(' ')}"/>${list.map(x => `<circle cx="${X(x)}" cy="${Y(x.kg)}" r="3.5" fill="var(--card)" stroke="var(--leaf)" stroke-width="2"/>`).join('')}
  <text x="26" y="148">${short(list[0])}</text><text x="298" y="148" text-anchor="end">${short(last)}</text></svg>
  <p class="dim">Dagelijkse schommelingen zijn vooral vocht.</p>
  <section class="card"><div class="row"><div class="grow"><h2>Doelgewicht</h2><span class="dim">${g.target ? `${nl(g.target, 1)} kg · ${Math.abs(last.kg - g.target) < 0.5 ? 'bereikt' : 'nog ' + nl(Math.abs(last.kg - g.target), 1) + ' kg'}` : 'Niet ingesteld'}</span></div><button data-act="target">Instellen</button></div></section>
  <h2 class="top">Laatste metingen</h2><table>${[...w]
    .reverse()
    .slice(0, 30)
    .map(
      x =>
        `<tr><td>${short(x)}</td><td>${nl(x.kg, 1)} kg <button class="quiet" data-act="delweight" data-k="${x.d}" aria-label="Verwijder meting">✕</button></td></tr>`,
    )
    .join('')}</table>`;
  return h + goalExtras() + bodyCards();
}
