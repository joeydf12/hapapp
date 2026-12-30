'use strict';
/* uitbreidingen deel 2: doel, lichaam, gevoel en inzicht */
const avgOf=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const weights=()=>doc('weights').list||[];
const days=(a,b)=>Math.round((date(b)-date(a))/864e5);

/* 39, 40 ander doel in het weekend en op sportdagen */
const goalsBase=goals;
goals=()=>{
  const g=goalsBase();if(g.example)return g;const p=pref(),we=p.weekend||0,sp=p.sportExtra||0;let k=g.kcal;
  if(we)k+=[0,6].includes(date(cur).getDay())?we:-Math.round(we*2/5/10)*10;
  if(sp&&day(cur).sport>0)k+=sp;
  return k===g.kcal?g:{...g,kcal:Math.max(k,floorFor(g.sex))};
};
/* 80 rustdag spaart je reeks */
const streakBase=streak;
streak=()=>{
  if(!pref().restday)return streakBase();
  let n=0,k=day(today()).entries.length?today():shift(today(),-1),last=99;
  for(let i=0;i<2000;i++,k=shift(k,-1),last++){if(day(k).entries.length)n++;else if(last>=6&&day(shift(k,-1)).entries.length)last=0;else break}
  return n;
};

/* 35-37, 41-43 trend */
function trend(){
  const w=weights().filter(x=>days(x.d,today())<=28);if(w.length<3||days(w[0].d,w.at(-1).d)<14)return null;
  const xs=w.map(x=>days(w[0].d,x.d)),ys=w.map(x=>x.kg),mx=avgOf(xs),my=avgOf(ys);
  const slope=xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0)/xs.reduce((s,x)=>s+(x-mx)**2,0);
  const intake=[...Array(28)].map((_,i)=>total(day(shift(today(),-i-1)).entries).kcal).filter(k=>k>=800);
  return{slope,intake:intake.length>=10?avgOf(intake):0,n:intake.length,span:days(w[0].d,w.at(-1).d),change:ys.at(-1)-ys[0]};
}
function advice(){
  const g=doc('profile'),t=trend();if(!g.kcal||!t||!t.intake)return null;
  const use=t.intake-t.slope*7700,want=use+(g.aim||0);
  const kcal=Math.max(R(Math.min(Math.max(want,g.kcal-200),g.kcal+200)/10)*10,floorFor(g.sex));
  const low=g.cm&&weights().at(-1).kg/(g.cm/100)**2<18.5;
  return{t,use:R(use/10)*10,kcal:low&&kcal<g.kcal?g.kcal:kcal};
}
function goalExtras(){
  const g=doc('profile'),w=weights();if(!w.length||!g.kcal)return'';
  const last=w.at(-1).kg,first=w[0].kg,a=advice(),t=trend();let h='';
  h+=`<section class="card"><h2>Doel bijstellen op je trend</h2>${a?`<p>Je at gemiddeld ${nl(a.t.intake)} kcal (${a.t.n} dagen) en je gewicht veranderde ${nl(a.t.slope*7,2)} kg per week. Dan verbruik je ongeveer <b>${nl(a.use)} kcal</b> per dag.</p>${a.kcal!==g.kcal?`<p>Voorstel: van ${nl(g.kcal)} naar <b>${nl(a.kcal)} kcal</b>. Hap verandert hooguit 200 kcal per keer en blijft boven ${nl(floorFor(g.sex))}.</p>${go1('applytrend','Neem over')}`:'<p>Je doel past bij je trend. Niets veranderen.</p>'}<p class="dim">Klopt alleen als je ook alles invult.</p>`:'<p class="dim">Nodig: 3 wegingen over 2 weken en 10 ingevulde dagen.</p>'}</section>`;
  if(g.target&&last>g.target){const rate=t&&t.slope<-.01?-t.slope*7:g.aim<0?-g.aim*7/7700:0;
    if(rate){const weeks=(last-g.target)/rate;h+=`<section class="card"><h2>Verwachte datum</h2><p>${weeks>104?'Meer dan 2 jaar bij dit tempo.':`Rond <b>${date(shift(today(),R(weeks*7))).toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'})}</b>`}</p><p class="dim">Bij ${nl(rate,2)} kg per week (${t&&t.slope<-.01?'jouw trend':'je gekozen tempo'}). Een schatting, geen belofte.</p></section>`}}
  if(g.target&&last<=g.target&&g.aim<0)h+=`<section class="card note"><h2>🎉 Doel bereikt</h2><p>Schakel naar onderhoud: je doel gaat omhoog en je houdt dit gewicht vast.</p>${go1('maintain','Start onderhoud')}</section>`;
  if(g.aim<0&&t&&t.span>=18&&Math.abs(t.change)<.3)h+='<section class="card"><h2>Plateau?</h2><p>Je gewicht staat ongeveer 3 weken stil. Dat hoort erbij. Kijk eerst of olie, saus, drinken en weekenden volledig ingevuld zijn. Iets meer wandelen helpt vaak. Ga niet onder je minimum eten.</p></section>';
  const steps=[...Array(Math.max(0,Math.floor((first-Math.min(...w.map(x=>x.kg)))/2.5)))].map((_,i)=>(i+1)*2.5);
  const next=(steps.length+1)*2.5;
  if(g.aim<0)h+=`<section class="card"><h2>Tussendoelen</h2><div class="row wrap">${steps.map(s=>`<span class="pill">✓ −${nl(s,1)} kg</span>`).join('')}</div>${!g.target||first-next>=g.target?`<p class="dim">Volgende: ${nl(first-next,1)} kg</p>`:''}</section>`;
  return h;
}

/* 46, 47 maten en voortgangsfoto's */
function bodyCards(){
  let h='';
  if(has('body')){const l=doc('body').list||[];h+=`<section class="card"><div class="row"><h2 class="grow">📏 Maten</h2><button data-act="measure">Meten</button></div>${l.length?`<table>${[...l].reverse().slice(0,8).map(x=>`<tr><td>${label(x.d)}</td><td>${x.waist?'taille '+nl(x.waist,1):''} ${x.hip?'· heup '+nl(x.hip,1):''} cm</td></tr>`).join('')}</table>`:'<p class="dim">Meet op hetzelfde moment van de dag.</p>'}</section>`}
  if(has('pics')){const l=lget('progress',[]);h+=`<section class="card"><div class="row"><h2 class="grow">📸 Voortgangsfoto's</h2><button data-act="progadd">Foto</button></div><div class="photos">${l.map((p,i)=>`<figure><img src="${p.u}" alt="Foto van ${label(p.d)}"><figcaption>${label(p.d)} <button class="quiet" data-act="progdel" data-i="${i}" aria-label="Verwijder foto">✕</button></figcaption></figure>`).join('')}</div><p class="dim">Alleen op dit apparaat bewaard, niet in je account. Maximaal 12.</p></section>`}
  return h;
}
const weightBase=viewWeight;
viewWeight=()=>weightBase()+goalExtras()+bodyCards();

/* 48-57 hoe was je dag */
const WHY=['Honger','Verveling','Stress','Gezellig','Lekkere trek','Gewoonte'],MOODS=['😄','🙂','😐','😕','😞'],SYMPTOMS=['Opgeblazen','Buikpijn','Misselijk','Hoofdpijn','Moe','Brandend maagzuur','Verstopping'];
const MODS={sleep:'Slaap',mood:'Stemming en waarom je at',full:'Verzadiging na het eten',symptoms:'Klachten',period:'Cyclus',meds:'Medicatie en supplementen',appetite:'Weinig eetlust: eiwit voorop',glucose:'Bloedsuiker noteren',body:'Taille en heup',pics:'Voortgangsfoto’s'};
const DAYMODS=['sleep','mood','full','symptoms','period','meds','glucose'];
function daySheet(){
  show('Hoe was je dag?',()=>{const d=day(),chip=(act,on,t,x)=>`<button class="${on?'on':''}" data-act="${act}"${x}>${t}</button>`;let h='';
    if(has('sleep'))h+=field('slp','Uren geslapen','decimal',d.sleep||'')+go1('sleepsave','Bewaar slaap');
    if(has('mood')||has('full'))MEALS.forEach((m,i)=>{if(!d.entries.some(e=>e.meal===i&&!e.plan))return;h+=`<h3>${m}</h3>`;
      if(has('mood'))h+=`<div class="chips">${MOODS.map((x,j)=>chip('mealmark',d.mood?.[i]===j,x,` data-k="mood" data-i="${i}" data-g="${j}" aria-label="Stemming ${j+1}"`)).join('')}</div><div class="chips">${WHY.map((x,j)=>chip('mealmark',d.why?.[i]===j,x,` data-k="why" data-i="${i}" data-g="${j}"`)).join('')}</div>`;
      if(has('full'))h+=`<div class="chips">${['Nog trek','Precies goed','Te vol'].map((x,j)=>chip('mealmark',d.full?.[i]===j,x,` data-k="full" data-i="${i}" data-g="${j}"`)).join('')}</div>`});
    if(has('symptoms'))h+=`<h3>Klachten</h3><div class="wrapchips">${SYMPTOMS.map(x=>chip('symptom',d.symptoms?.includes(x),x,` data-k="${x}"`)).join('')}</div><p class="dim">Houden klachten aan? Ga naar de huisarts.</p>`;
    if(has('period'))h+=`<h3>Cyclus</h3><div class="chips">${chip('period1',d.period,'Ongesteld vandaag','')}</div>${periodText()}`;
    if(has('meds'))h+=`<h3>Ingenomen</h3><div class="wrapchips">${(pref().meds||[]).map((x,i)=>chip('took',d.taken?.includes(x),esc(x),` data-i="${i}"`)).join('')||'<span class="dim">Nog geen lijst.</span>'}</div><button class="quiet" data-act="medlist">Lijst aanpassen</button>`;
    if(has('glucose'))h+=`<h3>Bloedsuiker (mmol/l)</h3>${(d.glucose||[]).map(x=>`<p class="dim">${x.t}: ${nl(x.v,1)}</p>`).join('')}<div class="row"><input id="glu" class="grow" inputmode="decimal" aria-label="Bloedsuiker"><button data-act="glusave">Noteer</button></div><p class="dim">Hap noteert alleen en geeft hier geen advies.</p>`;
    return h||'<p class="dim">Zet bij Ik → Extra bijhouden aan wat je wilt volgen.</p>'});
}
function periodText(){
  const starts=dayKeys().filter(k=>day(k).period&&!day(shift(k,-1)).period);if(starts.length<2)return'<p class="dim">Na twee cycli zie je een verwachting.</p>';
  const gaps=starts.slice(1).map((k,i)=>days(starts[i],k)).filter(n=>n>15&&n<60);if(!gaps.length)return'';
  return`<p class="dim">Gemiddeld ${R(avgOf(gaps))} dagen. Volgende rond ${label(shift(starts.at(-1),R(avgOf(gaps)))).toLowerCase()}. Vlak ervoor weeg je vaak iets meer door vocht.</p>`;
}
const setDay=fn=>{const d=day();fn(d);save('day-'+cur,d);if(sheetOpen())redraw()};

/* 45 eiwit verdeeld, 67 gekozen voedingsstoffen, 56 */
const NUTS={fib:['Vezels','g'],sug:['Suikers','g'],sat:['Verzadigd vet','g'],salt:['Zout','g'],veg:['Groente','g'],fruit:['Fruit','g'],ca:['Calcium','mg'],fe:['IJzer','mg'],vd:['Vitamine D','µg'],b12:['B12','µg'],vc:['Vitamine C','mg']};
function nutCard(d){
  const sel=pref().nutr||[];if(!sel.length)return'';const x=extras(d.entries);
  return`<section class="card"><h2>Mijn voedingsstoffen</h2><table>${sel.map(k=>`<tr><td>${NUTS[k][0]}</td><td>${nl(x[k],1)} ${NUTS[k][1]}</td></tr>`).join('')}</table></section>`;
}
function proteinCard(d,g){
  const per=MEALS.map((m,i)=>total(d.entries.filter(e=>e.meal===i)).p),low=has('appetite');
  if(!pref().protsplit&&!low)return'';
  return`<section class="card"><h2>💪 Eiwit over de dag</h2>${MEALS.map((m,i)=>`<div class="row"><span class="grow">${m}</span><b>${R(per[i])} g</b></div><div class="bar"><i style="width:${Math.min(per[i]/(g.p/3)*100,100)}%;background:var(--leaf)"></i></div>`).join('')}<p class="dim">Verdeel het over de dag, ongeveer ${R(g.p/3)} g per hoofdmaaltijd.</p>${low?'<p>Weinig trek? Begin met het eiwit. Klein en makkelijk: kwark, skyr, een gekookt ei, kipfilet of een glas melk. Lukt eten dagenlang niet, bel je arts.</p>':''}</section>`;
}

/* 53, 58-61, 63-66 inzichten */
const filled=()=>dayKeys().filter(k=>k<=today()&&day(k).entries.some(e=>!e.plan));
function top3(){
  const keys=[...Array(14)].map((_,i)=>shift(today(),-i-1)).filter(k=>day(k).entries.some(e=>!e.plan));if(keys.length<3)return[];
  const g=goalsBase(),x=keys.map(k=>({...extras(day(k).entries),t:total(day(k).entries),w:day(k).water})),a=f=>avgOf(x.map(f));
  return[[a(y=>y.t.p)/g.p,'Meer eiwit',`gemiddeld ${R(a(y=>y.t.p))} van ${g.p} g. Voeg kwark, ei of kip toe.`],[a(y=>y.veg)/250,'Meer groente',`gemiddeld ${R(a(y=>y.veg))} van 250 g.`],[a(y=>y.fruit)/200,'Meer fruit',`gemiddeld ${R(a(y=>y.fruit))} van 200 g.`],[a(y=>y.w)/(g.water||8),'Meer water',`gemiddeld ${nl(a(y=>y.w),1)} glazen.`],[g.kcal/Math.max(a(y=>y.t.kcal),1),'Dichter bij je caloriedoel',`gemiddeld ${nl(a(y=>y.t.kcal))} kcal, doel ${nl(g.kcal)}.`],[a(y=>y.all)*.12/Math.max(a(y=>y.drink),1),'Minder calorieën uit drinken',`${nl(a(y=>y.drink))} kcal per dag komt uit drinken.`]].filter(r=>r[0]<.9).sort((p,q)=>p[0]-q[0]).slice(0,3);
}
function complaintFoods(){
  const all=filled().slice(-90),bad=all.filter(k=>day(k).symptoms?.length),good=all.filter(k=>!day(k).symptoms?.length);if(bad.length<3||good.length<3)return[];
  const rate=list=>{const m=new Map();list.forEach(k=>new Set(day(k).entries.map(e=>e.name)).forEach(n=>m.set(n,(m.get(n)||0)+1/list.length)));return m};
  const a=rate(bad),b=rate(good);return[...a].map(([n,v])=>[n,v-(b.get(n)||0),v]).filter(r=>r[1]>.25&&r[2]*bad.length>=2).sort((p,q)=>q[1]-p[1]).slice(0,5);
}
let calMonth='';
function calendarSheet(){
  calMonth=cur.slice(0,7);
  show('Kalender',()=>{const first=date(calMonth+'-01'),n=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),pad=(first.getDay()+6)%7,g=goalsBase();
    return`<div class="row"><button data-act="calstep" data-g="-1" aria-label="Vorige maand">‹</button><b class="grow center">${first.toLocaleDateString('nl-NL',{month:'long',year:'numeric'})}</b><button data-act="calstep" data-g="1" aria-label="Volgende maand">›</button></div><div class="calgrid">${'ma di wo do vr za zo'.split(' ').map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat(pad)}${[...Array(n)].map((_,i)=>{const k=calMonth+'-'+String(i+1).padStart(2,'0'),k2=total(day(k).entries).kcal;return`<button data-act="opendagc" data-k="${k}">${i+1}<i class="${!k2?'':k2<=g.kcal*1.05?'good':'hi'}"></i></button>`}).join('')}</div><p class="dim">Groen: rond of onder je doel. Geel: erboven.</p>`});
}
function periodStats(prefix){
  const keys=filled().filter(k=>k.startsWith(prefix)),w=weights().filter(x=>x.d.startsWith(prefix));
  if(!keys.length)return null;const t=keys.map(k=>total(day(k).entries));
  const m=new Map();keys.forEach(k=>day(k).entries.forEach(e=>m.set(e.name,(m.get(e.name)||0)+1)));
  return{n:keys.length,kcal:avgOf(t.map(x=>x.kcal)),p:avgOf(t.map(x=>x.p)),good:t.filter(x=>x.kcal<=goalsBase().kcal*1.05).length,kg:w.length>1?w.at(-1).kg-w[0].kg:null,top:[...m].sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0])};
}
function reportsSheet(){
  const months=[...new Set(filled().map(k=>k.slice(0,7)))].reverse().slice(0,12),years=[...new Set(filled().map(k=>k.slice(0,4)))].reverse();
  const card=(t,s)=>`<section class="card"><h2>${t}</h2><p>${s.n} dagen ingevuld · gemiddeld ${nl(s.kcal)} kcal en ${nl(s.p)} g eiwit<br>${s.good}× rond of onder je doel${s.kg!==null?`<br>Gewicht: ${s.kg>0?'+':''}${nl(s.kg,1)} kg`:''}<br><span class="dim">Meest gegeten: ${esc(s.top.join(', '))}</span></p></section>`;
  show('Maand en jaar',years.map(y=>card('Jaar '+y,periodStats(y))).join('')+months.map(m=>card(date(m+'-15').toLocaleDateString('nl-NL',{month:'long',year:'numeric'}),periodStats(m))).join('')||'<p class="dim">Nog niets ingevuld.</p>');
}
async function doctorReport(){
  const dl=window.claude?.use&&await claude.use('downloads');if(!dl)return toast('Downloaden kan hier niet.');
  const keys=filled().filter(k=>days(k,today())<30),g=goalsBase(),x=keys.map(k=>({...extras(day(k).entries),t:total(day(k).entries)})),a=f=>nl(avgOf(x.map(f)),1);
  const lines=['RAPPORT HAP, laatste 30 dagen, gemaakt op '+today(),'',`Ingevulde dagen: ${keys.length}`,`Doel: ${g.kcal} kcal, ${g.p} g eiwit`,`Gemiddeld: ${a(y=>y.t.kcal)} kcal, ${a(y=>y.t.p)} g eiwit, ${a(y=>y.t.c)} g koolhydraten, ${a(y=>y.t.f)} g vet`,`Vezels ${a(y=>y.fib)} g, zout ${a(y=>y.salt)} g, groente ${a(y=>y.veg)} g, fruit ${a(y=>y.fruit)} g (alleen waar bekend)`,'','Gewicht:',...weights().slice(-12).map(w=>`  ${w.d}: ${w.kg} kg`),'','Per dag:',...keys.map(k=>`  ${k}: ${R(total(day(k).entries).kcal)} kcal${day(k).symptoms?.length?' · klachten: '+day(k).symptoms.join(', '):''}`),'','Zelf ingevuld, deels geschat. Geen medisch onderzoek.'];
  try{await dl.save({filename:'hap-rapport.txt',data:lines.join('\n')})}catch(e){toast('Download niet gelukt.')}
}
function searchDiary(){
  show('Zoek in dagboek','<input id="dq" type="search" placeholder="bv. pizza" aria-label="Zoek in je dagboek"><div id="dres"></div>','',()=>{$('dq').oninput=e=>{const q=norm(e.target.value.trim()),out=[];if(q.length>1)for(const k of dayKeys().reverse()){for(const x of day(k).entries)if(norm(x.name).includes(q))out.push([k,x]);if(out.length>60)break}
    $('dres').innerHTML=(q.length>1?`<p class="dim">${out.length} gevonden</p>`:'')+out.slice(0,60).map(([k,x])=>`<button class="suggest" data-act="opendagc" data-k="${k}">${label(k)} · ${esc(x.name)} · ${nl(x.kcal*x.q)} kcal</button>`).join('')};$('dq').focus()});
}
const timeline=()=>show('Eettijden',()=>{const es=day().entries.filter(e=>!e.plan).sort((a,b)=>(a.t||'99').localeCompare(b.t||'99'));const late=filled().slice(-14).flatMap(k=>{const t=day(k).entries.map(e=>e.t).filter(Boolean).sort();return t.length?[[t[0],t.at(-1)]]:[]});
  const mean=i=>{const m=R(avgOf(late.map(x=>+x[i].slice(0,2)*60+ +x[i].slice(3))));return`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`};
  return`<p class="dim">${label(cur)}</p>${es.map(e=>`<div class="row item"><b style="width:52px">${e.t||'–'}</b><span class="grow">${esc(e.name)}</span><span class="dim">${nl(e.kcal*e.q)}</span></div>`).join('')||'<p class="dim">Nog leeg.</p>'}${late.length>2?`<p>Laatste 2 weken: eerste hap rond ${mean(0)}, laatste rond ${mean(1)}.</p>`:''}<p class="dim">De tijd is het moment van invullen.</p>`});

const insightBase=viewInsight;
viewInsight=()=>{
  const t=top3(),c=has('symptoms')?complaintFoods():[];
  const by=[...Array(7)].map((_,i)=>{const k=filled().filter(k=>days(k,today())<90&&date(k).getDay()===(i+1)%7);return{i,n:k.length,v:avgOf(k.map(k=>total(day(k).entries).kcal))}}).filter(x=>x.n>=2).map(x=>({...x,off:Math.abs(x.v-goalsBase().kcal),name:['maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag','zondag'][x.i]})).sort((a,b)=>a.off-b.off);
  let h='';
  if(t.length)h+=`<section class="card"><h2>Je ${t.length===1?'grootste verbeterpunt':t.length+' grootste verbeterpunten'}</h2><ol>${t.map(r=>`<li><b>${r[1]}</b><br><span class="dim">${r[2]}</span></li>`).join('')}</ol></section>`;
  if(by.length>2)h+=`<section class="card"><h2>Beste en lastigste dag</h2><p>Het dichtst bij je doel: <b>${by[0].name}</b> (${nl(by[0].v)} kcal)<br>Het lastigst: <b>${by.at(-1).name}</b> (${nl(by.at(-1).v)} kcal)</p></section>`;
  if(c.length)h+=`<section class="card"><h2>Eten en klachten</h2><p class="dim">Vaker gegeten op dagen met klachten. Dit bewijst niets; bespreek het met je huisarts of diëtist.</p><table>${c.map(r=>`<tr><td>${esc(r[0])}</td><td>${R(r[2]*100)}% van de klachtdagen</td></tr>`).join('')}</table></section>`;
  h+=`<section class="card"><h2>Vraag het je dagboek</h2><div class="row"><input id="askd" class="grow" placeholder="bv. wanneer at ik het meest?" aria-label="Vraag aan je dagboek"><button data-act="askdiary">Vraag</button></div></section>
  <div class="lines">${lrow('calendar','🗓️','Kalender')}${lrow('reports','📅','Maand- en jaaroverzicht')}${lrow('timeline','⏰','Eettijden')}${lrow('mealpics','🖼️','Fototijdlijn')}${lrow('dsearch','🔎','Zoeken in dagboek')}${lrow('nutpick','🧪','Voedingsstoffen kiezen')}${lrow('doctor','🩺','Rapport voor diëtist of huisarts')}</div>`;
  const base=insightBase(),at='<section class="card"><h2>Per maaltijd</h2>';
  return base.includes(at)?base.replace(at,()=>h+at):base+h;
};

/* 66 maaltijdfoto's */
const askBase=ask;let lastShot=null;
ask=(text,img)=>{lastShot=img&&(askKind==='meal')?[].concat(img)[0]:null;return askBase(text,img)};
const confirmBase=A.confirm;
A.confirm=b=>{const shot=lastShot,name=draft.map(x=>x.name).join(', '),kcal=total(draft).kcal;confirmBase(b);if(shot&&!sheetOpen()){lastShot=null;small(shot,220).then(u=>lset('mealpics',[{d:cur,u,name:name.slice(0,80),kcal:R(kcal)},...lget('mealpics',[])].slice(0,30)))}};

Object.assign(A,{
  applytrend:()=>{const a=advice(),g=doc('profile');if(!a)return;const f=R(a.kcal*.3/9);if(save('profile',{...g,kcal:a.kcal,f,c:Math.max(R((a.kcal-g.p*4-f*9)/4),0)}))toast(`Nieuw doel: ${nl(a.kcal)} kcal`,()=>save('profile',g))},
  maintain:()=>{const g=doc('profile'),kg=weights().at(-1).kg,kcal=Math.max(R(((10*kg+6.25*g.cm-5*g.age+(g.sex==='m'?5:-161))*g.act)/10)*10,floorFor(g.sex)),p=R(Math.min(kg,100)*1.2),f=R(kcal*.3/9);if(save('profile',{...g,kg,aim:0,kcal,p,f,c:R((kcal-p*4-f*9)/4)}))toast('Onderhoud gestart',()=>save('profile',g))},
  measure:()=>show('Meten',field('mw','Taille (cm)')+field('mh','Heup (cm)'),go1('msave','Bewaar')),
  msave:()=>{const w=num($('mw').value,300),h=num($('mh').value,300);if(!w&&!h)return toast('Vul een maat in.');if(save('body',{list:[...(doc('body').list||[]).filter(x=>x.d!==today()),{d:today(),waist:w,hip:h}].slice(-500)}))closeAll()},
  progadd:()=>pickImage(async f=>{const u=await small(f,360),l=lget('progress',[]);if(l.length>=12)return toast('Maximaal 12. Verwijder eerst een oude foto.');if(lset('progress',[...l,{d:today(),u}]))render()}),
  progdel:(b,i)=>{const l=lget('progress',[]);l.splice(i,1);lset('progress',l);render()},
  daymood:daySheet,
  sleepsave:()=>{setDay(d=>d.sleep=num($('slp').value,24));toast('Bewaard')},
  mealmark:(b,i)=>setDay(d=>{const k=b.dataset.k,v=+b.dataset.g;d[k]={...d[k]};d[k][i]=d[k][i]===v?null:v}),
  symptom:b=>setDay(d=>{const k=b.dataset.k,s=d.symptoms||[];d.symptoms=s.includes(k)?s.filter(x=>x!==k):[...s,k]}),
  period1:()=>setDay(d=>d.period=!d.period),
  took:(b,i)=>setDay(d=>{const n=pref().meds[i],s=d.taken||[];d.taken=s.includes(n)?s.filter(x=>x!==n):[...s,n]}),
  medlist:()=>show('Mijn lijst','<label for="meds">Eén per regel</label><textarea id="meds" rows="6">'+esc((pref().meds||[]).join('\n'))+'</textarea>',go1('medsave','Bewaar')),
  medsave:()=>{setPref({meds:$('meds').value.split('\n').map(x=>x.trim().slice(0,40)).filter(Boolean).slice(0,15)});back()},
  glusave:()=>{const v=num($('glu').value,60);if(!v)return;setDay(d=>d.glucose=[...(d.glucose||[]),{t:new Date().toTimeString().slice(0,5),v}])},
  calendar:calendarSheet,calstep:b=>{const d=date(calMonth+'-15');d.setMonth(d.getMonth()+ +b.dataset.g);calMonth=iso(d).slice(0,7);redraw()},
  opendagc:b=>{cur=b.dataset.k;stack=[];paint();go('vandaag')},
  reports:reportsSheet,doctor:doctorReport,dsearch:searchDiary,timeline,
  mealpics:()=>show('Fototijdlijn',()=>`<div class="photos">${lget('mealpics',[]).map(p=>`<figure><img src="${p.u}" alt="${esc(p.name)}"><figcaption>${label(p.d)} · ${nl(p.kcal)} kcal<br>${esc(p.name)}</figcaption></figure>`).join('')}</div><p class="dim">Foto's van maaltijden die je via Foto toevoegt. Alleen op dit apparaat, de laatste 30.</p>`),
  nutpick:()=>show('Voedingsstoffen op je dagboek',()=>Object.entries(NUTS).map(([k,v])=>lsw('nuttoggle','🧪',v[0],(pref().nutr||[]).includes(k),` data-k="${k}"`)).join('')),
  nuttoggle:b=>{const k=b.dataset.k,l=pref().nutr||[];setPref({nutr:l.includes(k)?l.filter(x=>x!==k):[...l,k]});redraw()},
  askdiary:()=>{const q=$('askd').value.trim();if(!q)return toast('Typ eerst je vraag.');coachSheet();send(q)},
});
