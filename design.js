'use strict';
/* schermen volgens het ontwerp van de gebruiker */
const P={back:'M19 12H5M11 6l-6 6 6 6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',arrow:'M5 12h14M13 6l6 6-6 6',x:'M6 6l12 12M18 6L6 18',
 camera:'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',album:'M8 4h12v12H8zM4 8v12h12M8 13l3-3 4 4 2-2 3 3',mic:'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4',
 code:'M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12',bolt:'M13 2L5 14h6l-1 8 9-12h-6z',bulb:'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.500c1 1 1 1.500 1 2.500h6c0-1 0-1.500 1-2.500A6 6 0 0012 3z',chat:'M4 5h16v11H11l-5 4v-4H4zM8 10.500h.01M12 10.500h.01M16 10.500h.01',
 search:'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',book:'M6 5h12v16H6zM9 3h6v4H9zM9 12h6M9 16h4',bars:'M5 20v-6M10 20V9M15 20v-8M20 20V4',scale:'M4 5h16v15H4zM8 10a5 5 0 018 0M12 11l1.500-2',user:'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1-5 15-5 16 0',send:'M4 4l17 8-17 8 3-8zM7 12h14',
 pot:'M5 10h14v6a4 4 0 01-4 4H9a4 4 0 01-4-4zM3 11h2M19 11h2M8 7h8M12 4v3',fork:'M7 3v7M5 3v4a2 2 0 004 0V3M7 10v11M17 3c-3 2-3 8 0 9v9',dome:'M3 17h18M5 17a7 7 0 0114 0M12 8V6M4 20h16',apple:'M12 8c-2-2-7-1-7 4s3 9 5 9 1-1 2-1 0 1 2 1 5-4 5-9-5-6-7-4zM12 8c0-3 1-4 3-5'};
const ic=(n,s=22)=>`<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const EMOJI=[[/banaan/,'🍌'],[/appel/,'🍎'],[/peer\b/,'🍐'],[/sinaasappel|mandarijn/,'🍊'],[/aardbei/,'🍓'],[/druif|druiven/,'🍇'],[/brood|boterham|bol\b|toast|tosti/,'🍞'],[/kaas/,'🧀'],[/\bei\b|omelet/,'🥚'],[/yoghurt|kwark|skyr|vla|havermout|muesli|granola/,'🥣'],[/melk/,'🥛'],[/koffie|cappuccino|latte|thee/,'☕'],[/bier|pils|radler/,'🍺'],[/wijn|prosecco/,'🍷'],[/cola|frisdrank|sap|drank|water|limonade/,'🥤'],[/pizza/,'🍕'],[/pasta|spaghetti|macaroni|lasagne/,'🍝'],[/rijst|nasi|bami/,'🍚'],[/friet|patat/,'🍟'],[/burger|mac\b/,'🍔'],[/soep/,'🍲'],[/sla\b|salade|groente|spinazie/,'🥗'],[/broccoli|bloemkool/,'🥦'],[/tomaat/,'🍅'],[/aardappel|puree/,'🥔'],[/kip|kalkoen/,'🍗'],[/vis|zalm|tonijn|haring|mossel/,'🐟'],[/vlees|biefstuk|gehakt|worst|ham\b|spek|frikandel|kroket/,'🥩'],[/noot|noten|pinda/,'🥜'],[/koek|biscuit|stroopwafel/,'🍪'],[/taart|gebak|cake/,'🍰'],[/chocola/,'🍫'],[/ijs\b|ijsje|mcflurry/,'🍨'],[/snoep|drop/,'🍬'],[/chips|zoutje/,'🍿'],[/boter|olie|saus|mayonaise|margarine/,'🧈']];
const emo=name=>(EMOJI.find(([r])=>r.test(String(name).toLowerCase()))||[0,'🍽️'])[1];
/* productafbeeldingen: 100 per blad, 10 bij 10 (Ingredient Atlas, CC0, met AI gemaakt) */
let FOTO=null;
function picIndex(name,ref){
  if(!FOTO)return;
  if(ref&&FOTO.map[ref]!==undefined)return FOTO.map[ref];
  const n=String(name).toLowerCase(),head=n.split(/ (?:met|zonder|in|op basis van|voor|op|van|obv|m|z|v|bereid) /)[0];
  for(const[text,pre]of[[head.split(' ')[0],''],[head,'(?<![a-zë])'],[head,''],[n,'(?<![a-zë])']])for(const[pat,i]of FOTO.rules)if(new RegExp(pre+'(?:'+pat+')').test(text))return i;
}
function pic(name,ref,cls='',size=0){
  const i=picIndex(name,ref),st=size?`width:${size}px;height:${size}px;`:'';
  if(i===undefined||i<0)return`<span class="thumb ${cls}" style="${st}" aria-hidden="true">${emo(name)}</span>`;
  return`<span class="thumb photo ${cls}" style="${st}background-image:url(foto${Math.floor(i/100)}.webp);background-position:${i%10*100/9}% ${Math.floor(i%100/10)*100/9}%" aria-hidden="true"></span>`;
}
fetch('fotos.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{FOTO=j;if(!sheetOpen())render();else if($('res'))drawResults()}).catch(()=>{});
const pill=(t,cls='')=>`<span class="pill ${cls}">${t}</span>`;
const LOGO='<div class="logo" aria-label="Hap">H<span>a</span>p</div>';

/* ---------- dagboek ---------- */
const TILES=[['pot','t0'],['fork','t1'],['dome','t2'],['apple','t3']];
function viewDay(){
  const d=day(),g=goals(),t=total(d.entries),vac=doc('prefs').vacation,budget=g.kcal+(g.addSport?d.sport:0),left=R(budget-t.kcal),frac=Math.min(t.kcal/budget,1);
  const monday=shift(cur,-((date(cur).getDay()+6)%7));
  const title=cur===today()?'Vandaag, ':'';
  const nice=title+date(cur).toLocaleDateString('nl-NL',{weekday:title?undefined:'short',day:'numeric',month:'short'});
  const macro=(n,v,goal,c)=>`<div class="macro"><span><b>${n}</b><small>${R(v)} / ${goal} g</small></span><div class="bar"><i style="width:${Math.min(v/goal*100,100)}%;background:var(${c})"></i></div><em>${R(v/goal*100)}%</em></div>`;
  let h=`<h1>Dagboek</h1><div class="datenav"><button class="quiet" data-act="prevday" aria-label="Vorige dag">${ic('left')}</button><button class="quiet grow" data-act="pickday">${esc(nice.charAt(0).toUpperCase()+nice.slice(1))}</button><button class="quiet" data-act="nextday" aria-label="Volgende dag">${ic('right')}</button></div>
  <div class="week">${[...Array(7)].map((_,i)=>{const k=shift(monday,i),dt=date(k),n=dt.toLocaleDateString('nl-NL',{weekday:'short'});return`<button class="${k===cur?'on':''}" data-act="day" data-k="${k}" aria-label="${label(k)}">${n.charAt(0).toUpperCase()+n.slice(1)}<b>${dt.getDate()}</b><i class="${day(k).entries.length?'has':''}"></i></button>`}).join('')}</div>
  ${cur!==today()?'<button class="full" data-act="totoday">Terug naar vandaag</button>':''}
  ${g.example?'<button class="go full" data-act="onboard">Stel je eigen doel in (1 minuut)</button>':''}
  <div class="ringrow"><div class="plate"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="50" cy="50" r="45" fill="none" stroke="var(${left<0?'--yolk':'--ring'})" stroke-width="7" stroke-linecap="round" stroke-dasharray="${frac*282.7} 282.7" opacity="${frac?1:0}"/></svg><div><span class="big">${nl(vac?R(t.kcal):Math.abs(left))}</span><span>${vac?'kcal · vakantie':left<0?'kcal boven doel':'kcal over'}</span></div></div>
  <dl><dt>Eten</dt><dd>${nl(t.kcal)} kcal</dd><dt>Doel${g.example?' (voorbeeld)':''}</dt><dd>${vac?'–':nl(budget)+' kcal'}</dd></dl></div>
  ${macro('Eiwit',t.p,g.p,'--leaf')}${macro('Koolhydraten',t.c,g.c,'--sea')}${macro('Vet',t.f,g.f,'--yolk')}
  <div class="row ask"><input id="homesaid" class="grow" aria-label="Wat heb je gegeten?" placeholder="${cur>today()?'Wat ga je eten?':'Wat heb je gegeten?'}" value="${esc(homeSaid)}" enterkeyhint="go"><button class="go" data-act="homego">Schatten</button></div>
  <div class="grid3 quick"><button data-act="photo">${ic('camera',20)} Foto</button><button data-act="ideas">${ic('bulb',20)} Ideeën</button><button data-act="coach">${ic('chat',20)} Coach</button></div>`;
  h+=shortcuts(d);
  h+=`<div class="meals">${MEALS.map((m,i)=>`<button class="${TILES[i][1]}" data-act="addto" data-i="${i}" aria-label="Voeg toe aan ${m}">${ic(TILES[i][0],30)}<span>${m}</span><b>+</b></button>`).join('')}</div>`;
  h+=extraTop(d,g);
  MEALS.forEach((m,i)=>{
    const es=d.entries.filter(e=>e.meal===i);if(!es.length)return;
    h+=`<section class="card"><div class="row"><h2 class="grow">${m}</h2><b>${nl(total(es).kcal)} kcal</b></div>
    ${es.map(e=>`<div class="item" data-swipe="${esc(e.id)}">${e.plan?`<button data-act="eaten" data-id="${esc(e.id)}" aria-label="Gegeten">○</button>`:pic(e.name,e.ref)}<button class="name" data-act="edit" data-id="${esc(e.id)}"><span>${esc(e.name)}</span><span class="dim">${e.plan?'Gepland · ':''}${e.q!==1?nl(e.q,2)+' × ':''}${esc(e.portion)}</span></button><b>${nl(e.kcal*e.q)}</b><button class="quiet" data-act="del" data-id="${esc(e.id)}" aria-label="Verwijder ${esc(e.name)}">✕</button></div>`).join('')}
    ${es.length>1?`<button class="quiet dim" data-act="savemeal" data-i="${i}">★ Bewaar als vaste maaltijd</button>`:''}</section>`;
  });
  if(!d.entries.length)h+=`<section class="card center empty"><div class="star">⭐</div><h2>Nog geen eten ingevoerd</h2><p>Voeg je eerste maaltijd toe om te starten!</p><button class="go" data-act="addnow">Eten toevoegen</button>${dayKeys().some(k=>k!==cur&&day(k).entries.length)?'<br><button class="quiet dim" data-act="copyday">Kopieer een hele dag</button>':''}</section>`;
  h+=extraBottom(d);
  const w=g.water||8;
  h+=`<section class="card"><div class="row"><h2 class="grow">💧 Water</h2><button data-act="water" data-i="-1" aria-label="Glas minder"${d.water?'':' disabled'}>−</button><b>${d.water} / ${w}</b><button data-act="water" data-i="1" aria-label="Glas erbij">+</button></div><div class="bar"><i style="width:${Math.min(d.water/w*100,100)}%;background:var(--sea)"></i></div></section>
  <section class="card"><div class="row"><div class="grow"><h2>👟 Beweging</h2><span class="dim">${nl(d.steps)} stappen · ${nl(d.sport)} kcal sport${g.addSport?' (telt mee)':''}</span></div><button data-act="move">Invullen</button></div></section>`;
  return h;
}
function shortcuts(d){
  const rows=[],line=(act,t,extra='')=>`<button data-act="${act}"${extra}><span>${t}</span>${ic('arrow',18)}</button>`;
  if(cur===today()){const u=usual();if(u.items.length&&!d.entries.some(e=>e.meal===u.m))rows.push(line('usual',`Je gebruikelijke ${MEALS[u.m].toLowerCase()}?<small>${esc(u.items.map(e=>e.name).join(', '))} · ${nl(total(u.items).kcal)} kcal</small>`))}
  const y=day(shift(cur,-1)).entries;
  if(y.length&&!d.entries.length)rows.push(line('yesterday',`Alles van de dag ervoor<small>${nl(total(y.map(e=>({...e,plan:false}))).kcal)} kcal</small>`));
  else MEALS.forEach((m,i)=>{const p=y.filter(e=>e.meal===i);if(p.length&&!d.entries.some(e=>e.meal===i))rows.push(line('copyprev',`${m} zoals de dag ervoor<small>${nl(total(p.map(e=>({...e,plan:false}))).kcal)} kcal</small>`,` data-i="${i}"`))});
  return rows.length?`<div class="links">${rows.join('')}</div>`:'';
}

/* ---------- inzichten ---------- */
function viewInsight(){
  const g=goals(),keys=[...Array(period)].map((_,i)=>shift(today(),i-period+1)),days=keys.map(k=>({k,t:total(day(k).entries),n:day(k).entries.length,w:day(k).water,s:day(k).steps}));
  const used=days.filter(x=>x.n),avg=(a,f)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:0,max=Math.max(g.kcal*1.2,...days.map(x=>x.t.kcal));
  const prev=[...Array(period)].map((_,i)=>day(shift(today(),i-period*2+1))).filter(d=>d.entries.length).map(d=>total(d.entries).kcal);
  const now=avg(used,x=>x.t.kcal),before=avg(prev,x=>x),change=before?R((now-before)/before*100):null;
  const top=new Map();keys.forEach(k=>day(k).entries.forEach(e=>{const v=top.get(e.name)||{k:0,n:0};v.k+=e.kcal*e.q;v.n++;top.set(e.name,v)}));
  const list=[...top].sort((a,b)=>b[1].k-a[1].k).slice(0,8);
  const meals=MEALS.map((m,i)=>used.length?keys.reduce((a,k)=>a+total(day(k).entries.filter(e=>e.meal===i)).kcal,0)/used.length:0);
  const good=used.filter(x=>x.t.kcal<=g.kcal).length;
  const share=(n,key,goal,c)=>{const v=avg(used,x=>x.t[key]);return`<div class="macro"><span><b>${n}</b><small>${nl(v)} g per dag</small></span><div class="bar"><i style="width:${Math.min(v/goal*100,100)}%;background:var(${c})"></i></div><em>${R(v/goal*100)}%</em></div>`};
  const dayName=x=>period===7?date(x.k).toLocaleDateString('nl-NL',{weekday:'short'}).replace(/^./,c=>c.toUpperCase()):'';
  return`<h1 class="center">Inzichten</h1><div class="seg">${[7,30,90].map(p=>`<button class="${p===period?'on':''}" data-act="period" data-i="${p}">${p} dagen</button>`).join('')}</div>
  ${used.length?`<div class="row top"><div class="grow"><h2>Calorieën</h2><div class="huge">${nl(now)}</div><span class="dim">gemiddeld per dag</span></div>${change===null?'':pill(`${change>0?'↗ +':'↘ '}${change}%`)}</div>
  <div class="cols">${days.map(x=>`<div data-act="opendag" data-k="${x.k}" class="${x.t.kcal>g.kcal?'over':''}" style="height:${x.t.kcal/max*100}%" title="${label(x.k)}: ${R(x.t.kcal)}"></div>`).join('')}<hr style="bottom:${g.kcal/max*100}%"></div>
  <div class="axis">${period===7?days.map(x=>`<span>${dayName(x)}</span>`).join(''):`<span>${label(keys[0])}</span><span>Vandaag</span>`}</div><p class="dim">Stippellijn is je doel. Tik op een staaf om die dag te openen.</p>
  <h2>Voedingsstoffen</h2>${share('Eiwit','p',g.p,'--leaf')}${share('Koolhydraten','c',g.c,'--sea')}${share('Vet','f',g.f,'--yolk')}
  <div class="trophy"><span aria-hidden="true">🏆</span><p>Over ${used.length} ingevulde ${used.length===1?'dag':'dagen'} zat je <b>${good}×</b> op of onder je doel.</p></div>
  <div class="grid3"><div class="stat"><b>${streak()}</b><span class="dim">dagen op rij</span></div><div class="stat"><b>${nl(avg(used,x=>x.w),1)}</b><span class="dim">glazen water</span></div><div class="stat"><b>${nl(avg(used,x=>x.s))}</b><span class="dim">stappen</span></div></div>
  <section class="card"><h2>Per maaltijd</h2><table>${MEALS.map((m,i)=>`<tr><td>${m}</td><td>${nl(meals[i])} kcal</td></tr>`).join('')}</table></section>
  ${extraInsight(days,used,g)}
  <section class="card"><h2>Grootste calorieposten</h2><table>${list.map(([n,v])=>`<tr><td><span class="row">${pic(n,'','',34)}<span>${esc(n)} <span class="dim">${v.n}×</span></span></span></td><td>${nl(v.k)} kcal</td></tr>`).join('')}</table></section>`
  :'<section class="card center empty"><div class="star">⭐</div><p>Hier zie je je patronen zodra je iets hebt ingevuld.</p><button class="go" data-act="addnow">Eten toevoegen</button></section>'}`;
}

/* ---------- gewicht ---------- */
function viewWeight(){
  const w=doc('weights').list||[],g=goals();
  let h=`<h1 class="center">Gewicht</h1><button class="go full big-btn" data-act="weigh">Weeg vandaag</button>`;
  if(!w.length)return h+'<section class="card center empty"><div class="star">⚖️</div><p>Weeg 1 à 2 keer per week, op hetzelfde moment van de dag.</p></section>';
  const list=w.slice(-90),last=list.at(-1),diff=last.kg-list[0].kg,bmi=g.cm?last.kg/(g.cm/100)**2:0;
  const word=bmi<18.5?'Laag':bmi<25?'Gezond':'Boven gezond';
  const vals=list.map(x=>x.kg).concat(g.target?[g.target]:[]),lo=Math.floor(Math.min(...vals)-1),hi=Math.ceil(Math.max(...vals)+1),tm=x=>date(x.d).getTime(),t0=tm(list[0]),span=tm(last)-t0;
  const X=x=>span?30+(tm(x)-t0)/span*262:160,Y=k=>10+(hi-k)/(hi-lo)*120,short=x=>date(x.d).toLocaleDateString('nl-NL',{day:'numeric',month:'short'});
  h+=`<div class="row top"><div class="grow"><span>Huidig gewicht</span><div class="huge">${nl(last.kg,1)} kg</div>${bmi?`<span>BMI ${nl(bmi,1)} · <b class="leaf">${word}</b></span>`:''}</div>${list.length>1?pill(`${diff>0?'↑ +':'↓ '}${nl(diff,1)} kg`):''}</div>
  <svg viewBox="0 0 300 152" class="chart" role="img" aria-label="Gewichtsverloop">${[0,1,2,3].map(i=>{const v=lo+(hi-lo)*i/3;return`<line x1="26" x2="298" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v)+3}">${nl(v)}</text>`}).join('')}
  ${g.target?`<line x1="26" x2="298" y1="${Y(g.target)}" y2="${Y(g.target)}" stroke="var(--leaf)" stroke-dasharray="4 4"/><text x="296" y="${Y(g.target)-4}" text-anchor="end">Doel: ${nl(g.target,1)} kg</text>`:''}
  <polyline fill="none" stroke="var(--leaf)" stroke-width="2.5" points="${list.map(x=>X(x)+','+Y(x.kg)).join(' ')}"/>${list.map(x=>`<circle cx="${X(x)}" cy="${Y(x.kg)}" r="3.5" fill="var(--card)" stroke="var(--leaf)" stroke-width="2"/>`).join('')}
  <text x="26" y="148">${short(list[0])}</text><text x="298" y="148" text-anchor="end">${short(last)}</text></svg>
  <p class="dim">Dagelijkse schommelingen zijn vooral vocht.</p>
  <section class="card"><div class="row"><div class="grow"><h2>Doelgewicht</h2><span class="dim">${g.target?`${nl(g.target,1)} kg · ${Math.abs(last.kg-g.target)<.5?'bereikt':'nog '+nl(Math.abs(last.kg-g.target),1)+' kg'}`:'Niet ingesteld'}</span></div><button data-act="target">Instellen</button></div></section>
  <h2 class="top">Laatste metingen</h2><table>${[...w].reverse().slice(0,30).map(x=>`<tr><td>${short(x)}</td><td>${nl(x.kg,1)} kg <button class="quiet" data-act="delweight" data-k="${x.d}" aria-label="Verwijder meting">✕</button></td></tr>`).join('')}</table>`;
  return h;
}

/* ---------- ik ---------- */
function viewMe(){
  const g=goals(),pr=doc('prefs'),theme=pr.theme||'',own=doc('own').list||[],kg=(doc('weights').list||[]).at(-1)?.kg;
  const row=(a,i,t,s='')=>`<button class="line" data-act="${a}"><i aria-hidden="true">${i}</i><span>${t}${s?`<small>${s}</small>`:''}</span>${ic('right',18)}</button>`;
  const toggle=(a,i,t,on)=>`<button class="line" data-act="${a}" role="switch" aria-checked="${on}"><i aria-hidden="true">${i}</i><span>${t}</span><u class="switch${on?' is':''}"></u></button>`;
  return`<h1>Ik</h1><button class="goalcard" data-act="goal"><span><b>Mijn doel</b><strong>${g.target?nl(g.target,1)+' kg':g.example?'Nog niet ingesteld':nl(g.kcal)+' kcal'}</strong><small>${g.target&&kg?`nog ${nl(Math.abs(kg-g.target),1)} kg · `:''}${g.example?'tik om in te stellen':`${nl(g.kcal)} kcal per dag`}</small></span><i aria-hidden="true">🎯</i></button>
  <div class="lines">${row('targets','⚖️','Macro’s aanpassen',g.example?'':`${g.p} g eiwit · ${g.c} g koolh. · ${g.f} g vet`)}${row('favlist','⭐','Favorieten',favs().length+' bewaard')}${row('ownlist','📦','Eigen producten',own.length+' bewaard')}${row('newrecipe','🍴','Nieuw recept')}${row('rtext','📝','Recept uit tekst')}${row('rphoto','📖','Recept uit kookboek')}${row('menu','📋','Menukaart')}${toggle('vacation','🏖️','Vakantiestand',!!pr.vacation)}${toggle('remind','🔔','Weegherinnering in de app',pr.remind!==false)}</div>
  <h2 class="top">Weekdoelen</h2><p class="dim">Kies er een of twee.</p><div class="wrapchips">${Object.entries(WEEKGOALS).map(([k,v])=>`<button class="${(pr.goals||[]).includes(k)?'on':''}" data-act="weekgoal" data-k="${k}">${v[0]}</button>`).join('')}</div>
  <h2 class="top">Instellingen</h2><p class="dim">Thema</p><div class="seg">${[['','Auto'],['light','☀️ Licht'],['dark','🌙 Donker']].map(([v,n])=>`<button class="${theme===v?'on':''}" data-act="theme" data-k="${v}">${n}</button>`).join('')}</div>
  <div class="lines">${row('import','⬆️','Importeren (CSV)')}${row('export','⬇️','Download mijn dagboek')}${row('about','ℹ️','Over Hap en de cijfers')}</div>
  <div class="center top">${LOGO}<p class="dim">Gezond genieten, op jouw manier.</p></div>`;
}

/* ---------- toevoegen ---------- */
function openAdd(m){
  meal=m??nowMeal();addTab='recent';query='';added=0;group=-1;limit=40;stack=[];
  show('Toevoegen',()=>`<div class="searchbox">${ic('search',20)}<input id="q" type="search" placeholder="Zoek een product…" aria-label="Zoek een product" autocomplete="off" enterkeyhint="search" value="${esc(query)}"></div>
  <div class="grid2 tiles"><button data-act="photo">${ic('camera',30)}Foto</button><button data-act="type">${ic('mic',30)}Typ/zeg</button><button data-act="scan">${ic('code',30)}Barcode</button><button data-act="quick">${ic('bolt',30)}Snel kcal</button></div>
  ${mealChips()}<div class="utabs">${[['recent','Recent'],['often','Vaak'],['fav','Favorieten'],['own','Mijn producten']].map(([k,n])=>`<button class="${addTab===k?'on':''}" data-act="addtab" data-k="${k}">${n}</button>`).join('')}</div>
  <select id="grp" aria-label="Productgroep">${opt(-1,'Alle productgroepen',group)}${GROUPS.map((g,i)=>opt(i,g,group)).join('')}</select><div id="res"></div>`,
  ()=>`<button class="go" style="width:100%" data-act="done">${added?`Klaar · ${added} toegevoegd`:'Klaar'}</button>`,drawResults);
}
function drawResults(){
  if(!$('res'))return;
  let empty='',more=false;
  if(group>=0&&!query.trim()){const all=NEVO.filter(f=>f.group===group);rows=all.slice(0,limit).map(food=>({food}));more=all.length>limit}
  else if(query.trim()){
    const q=norm(query.trim()),seen=history().filter(h=>norm(h.item.name).includes(q)).slice(0,5),names=new Set(seen.map(h=>h.item.name));
    const all=search(query).filter(x=>!names.has((x.food||x.item).name)&&(group<0||x.food?.group===group));
    rows=[...seen.map(h=>({item:h.item,note:'eerder gegeten'})),...all.slice(0,limit)];more=all.length>limit;
  }
  else if(addTab==='recent'){rows=history().slice(0,30).map(h=>({item:h.item}));empty='Wat je invult verschijnt hier, zodat je het de volgende keer met één tik toevoegt.'}
  else if(addTab==='often'){rows=history().filter(h=>h.n>1).sort((a,b)=>b.here-a.here||b.n-a.n).slice(0,30).map(h=>({item:h.item,note:h.n+'× gegeten'}));empty='Producten die je vaker eet komen hier.'}
  else if(addTab==='fav'){rows=favs().map(f=>({fav:f}));empty='Tik op ★ bij een product of maaltijd om het hier te bewaren.'}
  else{rows=(doc('own').list||[]).map(item=>({item}));empty='Eigen producten, etiketten en recepten staan hier.'}
  $('res').innerHTML=rows.map((r,i)=>{
    let name,sub,kcal;
    if(r.food){name=r.food.name;const u=r.food.ml?'ml':'g',mine=myGrams(r.food);sub=(mine?`jouw portie: ${nl(mine)} ${u}`:`1 ${r.food.unit} (${r.food.ug} ${u})`)+` · ${r.food.src==='NEVO'?'NEVO':r.food.src==='Schatting'?'schatting':'portielijst'}`;kcal=r.food.per.kcal*(mine||r.food.ug)/100}
    else if(r.fav){name=r.fav.name;sub=r.fav.items.length>1?r.fav.items.length+' onderdelen':r.fav.items[0].portion;kcal=total(r.fav.items).kcal}
    else{name=r.item.name;sub=(r.item.q&&r.item.q!==1?nl(r.item.q,2)+' × ':'')+r.item.portion+(r.note?' · '+r.note:r.src?' · '+r.src:'');kcal=r.item.kcal*(r.item.q||1)}
    return`<div class="item res">${pic(name,r.food?.key||r.item?.ref||r.fav?.items[0]?.ref)}<button class="name" data-act="open" data-i="${i}"><span><b>${esc(name)}</b></span><span class="dim">${esc(sub)}</span><span>${nl(kcal)} kcal ${badges(r.food)}</span></button><button class="plus go" data-act="plus" data-i="${i}" aria-label="Voeg ${esc(name)} toe">+</button></div>`;
  }).join('')||`<p class="dim center">${query.trim()?'Niets gevonden. Probeer een korter woord of laat Claude schatten.':empty}</p>`;
  if(more)$('res').innerHTML+='<button class="full" data-act="more">Toon meer resultaten</button>';
  if(query.trim())$('res').innerHTML+=`<div class="grid2" style="margin-top:12px"><button data-act="askq">✨ Laat Claude schatten</button><button data-act="ownform">Zelf toevoegen</button></div>`;
}

/* ---------- portie ---------- */
function foodSheet(food,opts={}){
  sel={food,grams:opts.grams||myGrams(food)||food.ug,entry:opts.entry||null,meal:opts.entry?opts.entry.meal:meal,day:cur};
  const u=food.ml?'ml':'g',g=food.group==null?'':GROUPS[food.group],n=(food.name+' '+g).toLowerCase();
  const sizes=[['Klein',.7,22],['Middel',1,30],['Groot',1.4,40]].map(([t,f,s])=>{const v=R(food.ug*f);return`<button data-act="grams" data-g="${v}"><span class="sz">${pic(food.name,food.key,'',Math.round(s*1.45))}</span><b>${t}</b><small>~ ${v} ${u}</small><small>${nl(food.per.kcal*v/100)} kcal</small></button>`}).join('');
  const all=[['✊','Vuist',150,/pasta|rijst|aardappel|groente|fruit|couscous|puree|macaroni|spaghetti|sla/],['✋','Handpalm',100,/vlees|vis|kip|zalm|biefstuk|gehakt|filet|burger|schnitzel|tofu/],['👍','Duim',15,/kaas|boter|margarine|pindakaas|olie|saus|mayonaise/],['🤲','Handvol',30,/noot|noten|pinda|chips|rozijn|snoep|drop|cracker|muesli|granola/]];
  const fit=all.filter(h=>h[3].test(n)),hands=food.ml?[]:fit.length?fit:all;
  const stepper=(label,act,d,val)=>`<div class="stepper"><span class="grow">${label}</span><button data-act="${act}" data-g="${-d}" aria-label="${label} minder">−</button>${val}<button data-act="${act}" data-g="${d}" aria-label="${label} meer">+</button></div>`;
  show(opts.entry?'Aanpassen':'Portie kiezen',`<div class="foodhead">${pic(food.name,food.key,'xl')}<div><h2>${esc(food.name)}</h2><div id="kc" class="huge sm"></div></div></div><p class="dim center">${esc(food.src==='NEVO'?'NEVO · '+g:food.src)} ${badges(food)}${food.raw&&food.raw!==food.name?'<br>NEVO-naam: '+esc(food.raw):''}</p><div id="live"></div>
  <div class="grid3 sizes">${sizes}</div>
  ${hands.length?`<h3>Handmaten</h3><div class="hands">${hands.map(h=>`<button data-act="grams" data-g="${h[2]}"><i>${h[0]}</i>${h[1]}<small>${h[2]} g</small></button>`).join('')}</div>`:''}
  ${stepper(`Aantal <small>(${esc(food.unit)})</small>`,'count',.5,'<b id="cnt"></b>')}
  ${stepper(u==='ml'?'Milliliter':'Gram','step',10,`<input id="gr" inputmode="decimal" aria-label="Aantal ${u}" value="${sel.grams}">`)}
  <input type="range" id="slide" aria-label="Hoeveelheid schuiven" min="0" max="${Math.max(R(food.ug*3),R(sel.grams),100)}" step="5">
  <p id="after" class="after" role="status"></p>
  <div class="grid2"><button data-act="favsel">${isFav(food.name)?'★ Favoriet':'☆ Favoriet'}</button><button data-act="clone">Kopieer als eigen product</button></div>
  <label for="em">Maaltijd</label><select id="em">${MEALS.map((m,i)=>opt(i,m,sel.meal)).join('')}</select>
  ${opts.entry?`<label for="ed">Datum</label><input id="ed" type="date" value="${cur}"><div class="grid2" style="margin-top:8px"><button data-act="dup">Nog een keer</button><button class="danger" data-act="delsel">Verwijder</button></div>`:''}
  <p class="dim">De portiegrootte is een schatting van mij, niet van NEVO.</p>`,
  `<button class="go" style="width:100%" data-act="savesel">${opts.entry?'Bewaar':'Voeg toe'}</button>`,drawLive);
}
function drawLive(){
  if(!sel||!$('live'))return;
  $('slide').value=sel.grams;
  const x=sel.grams/100,p=sel.food.per,v=(k,d=0)=>p[k]==null?'–':nl(p[k]*x,d);
  $('kc').textContent=v('kcal')+' kcal';$('cnt').textContent=nl(sel.grams/sel.food.ug,1);
  $('live').innerHTML=`<p class="macroline">Eiwit ${v('p',1)} g · KH ${v('c',1)} g · Vet ${v('f',1)} g${p.fib!==undefined?`<br>Vezels ${v('fib',1)} g · Suikers ${v('sug',1)} g · Zout ${v('salt',2)} g`:''}</p>`;
  const g=goals(),d=day(),old=sel.entry?sel.entry.kcal*sel.entry.q:0,left=R(g.kcal+(g.addSport?d.sport:0)-total(d.entries).kcal+old-p.kcal*x);
  $('after').innerHTML=left<0?`Daarna<b>${nl(-left)} kcal boven je doel</b>`:`Daarna nog<b>${nl(left)} kcal over</b>`;
  document.querySelectorAll('[data-act=grams]').forEach(b=>b.classList.toggle('on',+b.dataset.g===sel.grams));
}
A.count=b=>{sel.grams=Math.max(0,R((sel.grams+sel.food.ug*+b.dataset.g)*10)/10);$('gr').value=sel.grams;drawLive()};

/* ---------- foto en coach ---------- */
function photoSheet(mode){
  photos=[];photoMode=mode;photoNote='';codeToSave=null;
  const[title,ph]=PHOTO[mode];
  show(mode==='meal'?'Foto en schatting':title,()=>`<div class="preview">${photos.length?`<img src="${photos.at(-1).url}" alt="Laatste foto">${pill(photos.length+'/4','count')}`:`<div>${ic('camera',48)}<p>${title}</p></div>`}</div>
  <div class="thumbs">${photos.length>1?photos.map((p,i)=>`<button data-act="unphoto" data-i="${i}" aria-label="Haal foto ${i+1} weg"><img src="${p.url}" alt="Foto ${i+1}">✕</button>`).join(''):photos.length?'<button class="quiet dim" data-act="unphoto" data-i="0">Foto weghalen</button>':''}</div>
  <div class="grid2 tiles"><button data-act="cam">${ic('camera',26)}Camera</button><button data-act="album">${ic('album',26)}Album</button></div>
  <label for="pnote">Korte uitleg (maakt de schatting beter)</label><textarea id="pnote" rows="2" placeholder="${esc(ph)}">${esc(photoNote)}</textarea>
  ${mode==='meal'?'<button class="quiet" data-act="menu">📋 Menukaart fotograferen</button>':''}`,
  ()=>`<button class="go" style="width:100%" data-act="photogo"${photos.length?'':' disabled'}>Reken uit</button>`);
}
function coachSheet(){
  show('Coach-chat',()=>`<p class="msg hello"><b>Hoi! 👋</b><br>Waar wil je vandaag hulp bij?</p>${chat.length?'':['Waar kan ik het makkelijkst op besparen?','Hoe krijg ik meer eiwit binnen?','Hoe ging mijn week?'].map(q=>`<button class="suggest" data-act="suggest" data-k="${q}">${q}</button>`).join('')}${chat.map(m=>`<p class="msg ${m.me?'me':''}">${esc(m.t)}</p>`).join('')}<p class="dim">Claude kijkt naar je laatste 14 dagen. Dit is geen medisch advies.</p>`,
  `<div class="row"><input id="cq" class="grow" aria-label="Typ een bericht" placeholder="Typ een bericht…" enterkeyhint="send"><button class="go round" data-act="send" aria-label="Verstuur">${ic('send',20)}</button></div>`);
  stack.at(-1).dark=true;paint();
}

/* ---------- panelen en melding ---------- */
const paintPlain=paint;
paint=function(){
  paintPlain();const s=stack.at(-1);
  $('sheet').classList.toggle('night',!!s?.dark);
  if(s)$('sback').innerHTML=ic(stack.length>1?'back':'x');
};
const addBare=add;
add=function(items,opts){const ok=addBare(items,opts);const p=document.querySelector('.pop');if(ok&&p)p.innerHTML=`<b>${esc(p.textContent)}</b><small>Goed bezig!</small>`;return ok};

document.querySelectorAll('.tabs [data-tab]').forEach(b=>b.querySelector('span').innerHTML=ic({vandaag:'book',inzicht:'bars',gewicht:'scale',ik:'user'}[b.dataset.tab]));

