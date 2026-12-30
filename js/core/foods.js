'use strict';
// Gebruikelijke porties

/* gebruikelijke portie: eigen schatting, altijd aan te passen */
function portionFor(name, group, ml) {
  const n = name.toLowerCase();
  const rules = [
    [/^(brood|bol|bruinbrood|volkorenbrood)/, 'snee', 35],
    [/beschuit|cracker|knäckebröd|rijstwafel/, 'stuk', 10],
    [/^(boter|halvarine|margarine)/, 'voor 1 snee', 6],
    [/^olie|olie$/, 'eetlepel', 10],
    [/^kaas/, 'plak', 20],
    [/^ei /, 'stuk', 55],
    [/^(melk|karnemelk|sap|frisdrank|drink)|drank|sap /, 'glas', 200],
    [/^(koffie|thee)/, 'kop', 150],
    [/^bier/, 'flesje', 300],
    [/^wijn/, 'glas', 100],
    [/^(yoghurt|kwark|vla|skyr)/, 'schaaltje', 150],
    [/^appel(?!moes|stroop|sap|taart|flap)/, 'stuk', 150],
    [/^banaan/, 'stuk', 120],
    [/^soep/, 'kom', 250],
  ];
  for (const [re, u, g] of rules) if (re.test(n)) return { unit: u, ug: g };
  const by = {
    'Aardappelen en knolgewassen': ['opscheplepel', 70],
    Groente: ['opscheplepel', 60],
    Fruit: ['stuk/portie', 125],
    'Vlees en gevogelte': ['stuk', 100],
    'Vis, schaal- en schelpdieren': ['stuk', 120],
    Peulvruchten: ['opscheplepel', 60],
    'Hartige snacks en zoutjes': ['handje', 25],
    'Kruiden en specerijen': ['theelepel', 3],
    'Noten en zaden': ['handje', 25],
    Brood: ['snee', 35],
    'Gebak en koek': ['stuk', 40],
    'Melk en melkproducten': ml ? ['glas', 200] : ['schaaltje', 150],
    'Vetten en oliën': ['eetlepel', 12],
    Vleeswaren: ['plak', 15],
    'Samengestelde gerechten': ['portie', 350],
    'Suiker, snoep, zoet beleg en zoete sauzen': ['portie', 20],
    'Alcoholische dranken': ['glas', ml ? 100 : 35],
    'Niet-alcoholische dranken': ['glas', 200],
    'Hartige sauzen': ['eetlepel', 15],
    'Hartig broodbeleg': ['voor 1 snee', 20],
    Soepen: ['kom', 250],
  }[group];
  return by ? { unit: by[0], ug: by[1] } : { unit: 'portie', ug: 100 };
}
