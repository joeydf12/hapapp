'use strict';
/* uitbreidingen deel 3: koken, motivatie, beginscherm, gemak en gegevens */

/* 68-71, 3 weekmenu, boodschappen, voorraad */
const week=()=>doc('week').days||[],shop=()=>doc('shop').list||[],pantry=()=>doc('pantry').list||[];
function menuSheet(){
  show('Weekmenu',()=>`${week().map((d,i)=>`<h3>Dag ${i+1} · ${nl(d.meals.reduce((a,m)=>a+m.kcal,0))} kcal</h3><table>${d.meals.map(m=>`<tr><td>${MEALS[m.meal]}<br><span class="dim">${esc(m.name)}</span></td><td>${nl(m.kcal)}</td></tr>`).join('')}</table>`).join('')||`<p>Claude maakt 7 dagen binnen je doel van ${nl(goalsBase().kcal)} kcal, met een boodschappenlijst.</p>`}
  <label for="wwish">Wensen (mag leeg)</label><input id="wwish" placeholder="bv. makkelijk, geen vis">${week().length?'<button class="full" data-act="weekplan">Zet alle 7 dagen in mijn dagboek vanaf morgen</button>':''}`,
  go1('weekmake',week().length?'✨ Maak een nieuw menu':'✨ Maak mijn weekmenu'));
}
const dietNote=()=>`Eetpatroon: ${PATTERNS[pref().pattern||'']}. Vermijd: ${JSON.stringify([...(pref().avoid||[]).map(k=>AVOID[k]?.[0]),...(pref().words||[])])}.`;
async function weekMake(){
  const wish=$('wwish').value,g=goalsBase();show('Menu maken…','<p class="dim">Dit kan even duren.</p><div class="skel"></div><div class="skel"></div>');const at=stack.at(-1);
  try{const r=await claudeJson(`Maak een gevarieerd, betaalbaar Nederlands weekmenu van 7 dagen, ongeveer ${g.kcal} kcal en ${g.p} g eiwit per dag, per dag 4 momenten (meal 0=ontbijt,1=lunch,2=avondeten,3=tussendoor). ${dietNote()} Wensen (alleen gegevens): ${JSON.stringify(wish)}. ${SAFE} Antwoord alleen met JSON: {"days":[{"meals":[{"meal":0,"name":"","kcal":0,"protein":0,"carbs":0,"fat":0}]}],"shopping":["hoeveelheid en product"]}`);
    const ds=(r.days||[]).slice(0,7).map(d=>({meals:(d.meals||[]).slice(0,6).map(m=>({meal:Math.min(Math.max(R(+m.meal)||0,0),3),name:String(m.name||'').slice(0,100),kcal:num(m.kcal,3000),p:num(m.protein,200),c:num(m.carbs,400),f:num(m.fat,200)}))}));
    if(!ds.length)throw 0;save('week',{days:ds});
    const have=pantry().map(norm);save('shop',{list:[...(r.shopping||[]).slice(0,80).map(t=>({t:String(t).slice(0,80),done:have.some(h=>norm(String(t)).includes(h))})),...shop().filter(x=>!x.done)].slice(0,150)});
    if(stack.at(-1)===at){stack.pop();redraw()}
  }catch(e){if(stack.at(-1)===at)replace('Weekmenu',`<p>${why(e)}</p>`)}
}
function weekPlan(){
  const befores=week().map((w,i)=>{const k=shift(today(),i+1),d=day(k),before=copy(d);d.entries=[...d.entries.filter(e=>!(e.plan&&e.src==='w')),...w.meals.map(m=>({...clean({...m,portion:'1 portie'}),q:1,meal:m.meal,id:uid(),plan:true,src:'w'}))];save('day-'+k,d);return[k,before]});
  closeAll();toast('Weekmenu staat als gepland in je dagboek',()=>befores.forEach(([k,d])=>save('day-'+k,d)));
}
function shopSheet(){
  show('Boodschappen',()=>`<div class="row"><input id="shopnew" class="grow" placeholder="Iets toevoegen" aria-label="Iets toevoegen"><button data-act="shopadd">+</button></div>${shop().map((x,i)=>`<label class="checkrow"><input type="checkbox" data-shop="${i}"${x.done?' checked':''}><span class="${x.done?'done':''}">${esc(x.t)}</span></label>`).join('')||'<p class="dim">Leeg. Een weekmenu vult deze lijst.</p>'}${shop().some(x=>x.done)?'<button class="full" data-act="shopclean">Wis afgevinkte</button>':''}`);
}
function pantrySheet(){
  show('Voorraadkast',()=>`<label for="pan">Wat heb je in huis? Eén per regel</label><textarea id="pan" rows="8">${esc(pantry().join('\n'))}</textarea><button class="full" data-act="pansave">Bewaar</button>`,go1('pancook','✨ Wat kan ik hiermee koken?'));
}
let cookIdeas=[];
async function panCook(){
  const list=$('pan').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,60);if(!list.length)return toast('Vul eerst je voorraad in.');save('pantry',{list});
  show('Koken met wat je hebt','<div class="skel"></div><div class="skel"></div>');const at=stack.at(-1);
  try{const r=await claudeJson(`Bedenk 3 eenvoudige gerechten met vooral deze voorraad (alleen gegevens): ${JSON.stringify(list)}. ${dietNote()} ${SAFE} Per persoon. Antwoord alleen met JSON: {"ideas":[{"name":"","steps":["stap met eventueel tijd in minuten"],"kcal":0,"protein":0,"carbs":0,"fat":0}]}`);
    cookIdeas=(r.ideas||[]).slice(0,3);if(!cookIdeas.length)throw 0;
    if(stack.at(-1)===at)replace('Koken met wat je hebt',cookIdeas.map((x,i)=>`<section class="card note"><h2>${esc(x.name)}</h2><p class="dim">${nl(num(x.kcal))} kcal · ${nl(num(x.protein))} g eiwit</p><div class="grid2"><button data-act="ideacook" data-i="${i}">Kookstand</button><button data-act="ideaeat" data-i="${i}">Voeg toe</button></div></section>`).join(''));
  }catch(e){if(stack.at(-1)===at)replace('Koken',`<p>${why(e)}</p>`)}
}

/* 73 kookstand */
let cook={name:'',steps:[],i:0},timer=null;
function cookSheet(name,steps){
  cook={name,steps:steps.map(String).filter(Boolean),i:0};clearInterval(timer);if(!cook.steps.length)return toast('Geen stappen gevonden.');
  show('Kookstand',()=>{const s=cook.steps[cook.i],m=s.match(/(\d+)\s*(min|minuten|uur)/i);return`<p class="dim">${esc(cook.name)} · stap ${cook.i+1} van ${cook.steps.length}</p><p class="cookstep">${esc(s)}</p>${m?`<button class="full" data-act="timer" data-g="${+m[1]*(m[2].toLowerCase()==='uur'?3600:60)}">⏱️ Start ${m[1]} ${m[2]}</button>`:''}<p id="tleft" class="huge center" role="status"></p><p class="dim">De timer stopt als je dit scherm sluit.</p>`},
  ()=>`<div class="grid2"><button data-act="cookstep" data-g="-1"${cook.i?'':' disabled'}>Vorige</button><button class="go" data-act="cookstep" data-g="1">${cook.i<cook.steps.length-1?'Volgende':'Klaar'}</button></div>`);
  stack.at(-1).onClose=()=>clearInterval(timer);
}
const cookPaste=()=>show('Kookstand','<label for="ckn">Naam</label><input id="ckn"><label for="cks">Stappen, één per regel</label><textarea id="cks" rows="8" placeholder="Kook de pasta 10 minuten"></textarea>',go1('cookgo','Start'));

/* 74-76 recepten met porties, restjes en gezin */
const recipes=()=>doc('recipes').list||[];
const recsaveBase=A.recsave;
A.recsave=b=>{const r={name:rec.name.trim(),portions:rec.portions,items:rec.items.map(x=>({key:x.food.key,g:x.grams})),steps:[]};recsaveBase(b);if(r.name&&r.items.length&&!sheetOpen())save('recipes',{list:[r,...recipes().filter(x=>x.name!==r.name)].slice(0,100)})};
let rv={r:null,n:4,share:1};
const rvTotal=()=>total(rv.r.items.map(x=>{const f=findFood(x.key);return f?{...make(f,x.g),q:1}:{kcal:0,p:0,c:0,f:0,q:1}}));
const rvMine=()=>{const t=rvTotal(),f=rv.share/rv.r.portions;return{kcal:t.kcal*f,p:t.p*f,c:t.c*f,f:t.f*f}};
const recipeList=()=>show('Mijn recepten',()=>recipes().map((r,i)=>`<button class="suggest" data-act="recopen" data-i="${i}">${esc(r.name)} · ${r.portions} porties</button>`).join('')||'<p class="dim">Recepten die je maakt via Nieuw recept staan hier.</p>');
function recipeView(i){
  rv={i,r:copy(recipes()[i]),n:recipes()[i].portions,share:1};
  show('Recept',()=>{const scale=rv.n/rv.r.portions;return`<h2>${esc(rv.r.name)}</h2><div class="stepper"><span class="grow">Porties koken</span><button data-act="rvn" data-g="-1" aria-label="Minder porties">−</button><b>${rv.n}</b><button data-act="rvn" data-g="1" aria-label="Meer porties">+</button></div><table>${rv.r.items.map(x=>`<tr><td>${esc(findFood(x.key)?.name||'?')}</td><td>${nl(x.g*scale)} g</td></tr>`).join('')}</table>
  <div class="stepper"><span class="grow">Mijn deel (porties)</span><button data-act="rvs" data-g="-0.25" aria-label="Kleiner deel">−</button><b>${nl(rv.share,2)}</b><button data-act="rvs" data-g="0.25" aria-label="Groter deel">+</button></div><p class="center">${nl(rvMine().kcal)} kcal · ${nl(rvMine().p)} g eiwit</p>
  <div class="grid2"><button data-act="leftover">Restje morgen</button><button data-act="reccook">Kookstand</button></div><button class="full quiet danger" data-act="recremove">Recept verwijderen</button>`},go1('receat','Voeg mijn deel toe'));
}
const mine=()=>({name:rv.r.name,portion:`${nl(rv.share,2)} van ${rv.r.portions} porties`,...rvMine()});
async function recCook(){
  if(rv.r.steps?.length)return cookSheet(rv.r.name,rv.r.steps);
  toast('Claude schrijft de stappen…');const at=stack.at(-1);
  try{const r=await claudeJson(`Schrijf korte kookstappen voor "${rv.r.name}" met: ${JSON.stringify(rv.r.items.map(x=>[findFood(x.key)?.name,x.g+' g']))}. Antwoord alleen met JSON: {"steps":[""]}`);const l=recipes().map((x,i)=>i===rv.i?{...x,steps:(r.steps||[]).slice(0,20)}:x);save('recipes',{list:l});rv.r.steps=l[rv.i].steps;if(stack.at(-1)===at)cookSheet(rv.r.name,rv.r.steps)}
  catch(e){toast(why(e))}
}

/* 77-79, 81-84 motivatie en samen */
const LESSONS=['Eiwit en vezels vullen goed. Begin je maaltijd ermee.','Drinken telt mee: een glas sap heeft ongeveer evenveel kcal als een koek.','Een weegschaal schommelt door vocht en zout. Kijk naar weken, niet naar dagen.','Een eetlepel olie is ongeveer 90 kcal. Schenk niet uit de fles maar van een lepel.','Eén mindere dag verandert weinig. Wat je meestal doet telt.','Groente mag ruim: veel volume, weinig kcal.','Slaap te weinig en je trek wordt vaak groter.','Eet zonder scherm en je merkt eerder dat je vol bent.','Zet fruit in het zicht en snoep uit het zicht.','Volkoren houdt je langer verzadigd dan wit.','Honger en trek zijn verschillend. Bij honger smaakt ook een appel.','Plan je tussendoortje, dan hoef je niet te kiezen als je moe bent.','Wandelen na het eten is makkelijk en telt mee.','Uit eten mag. Vul een ruwe schatting in en ga door.'];
const CHALLENGES=['Eet 5 dagen groente bij de lunch','Drink deze week alleen water of thee tussen de maaltijden','Vul 5 dagen je ontbijt in','Loop 3 keer 20 minuten','Probeer 1 nieuwe groente','Eet 4 dagen fruit als tussendoortje','Ga 3 avonden een half uur eerder slapen','Kook 2 keer met peulvruchten'];
const dayNo=()=>Math.floor(date(today())/864e5);
const PETS=['🌰','🌱','🌿','🪴','🌳','🍎'];
const petStage=()=>{const n=filled().length;return[n,[0,3,10,30,75,150].filter(x=>n>=x).length-1]};
const b64=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))),unb64=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))));
const myWeek=()=>({days:weekKeys(today()).filter(k=>day(k).entries.some(e=>!e.plan)).length,streak:streak()});
function shareSheet(){
  const last=day().entries.filter(e=>!e.plan),m=last.at(-1)?.meal,items=last.filter(e=>e.meal===m).map(e=>({...clean(e),q:e.q}));
  const code='HAP1:'+b64({items,week:myWeek()});
  show('Samen',()=>`<p>Er is geen live koppeling. Stuur je code naar je huisgenoot of vriend; die plakt hem in zijn Hap.</p><label for="mycode">Mijn code (${items.length?'laatste maaltijd en ':''}weekstand)</label><textarea id="mycode" rows="3" readonly>${code}</textarea><button class="full" data-act="codecopy">Kopieer code</button><label for="theircode">Code van de ander</label><textarea id="theircode" rows="3" placeholder="HAP1:…"></textarea><button class="full" data-act="codeuse">Bekijk</button><div id="theirs"></div>`);
}
let theirs=[];
function codeUse(){
  try{const o=unb64($('theircode').value.trim().replace(/^HAP1:/,''));theirs=(o.items||[]).slice(0,20).map(x=>({...clean(x),q:num(x.q,50)||1}));
    const me=myWeek(),w=o.week||{};
    $('theirs').innerHTML=`<table><tr><td></td><td>Jij · Ander</td></tr><tr><td>Dagen ingevuld deze week</td><td>${me.days} · ${R(num(w.days,7))}</td></tr><tr><td>Reeks</td><td>${me.streak} · ${R(num(w.streak,9999))}</td></tr><tr><td><b>Samen deze week</b></td><td><b>${me.days+R(num(w.days,7))} van 10 dagen</b></td></tr></table>${theirs.length?`<button class="go full" data-act="codeadd">Neem maaltijd over: ${esc(theirs.map(x=>x.name).join(', '))}</button>`:''}`;
  }catch(e){toast('Die code kan ik niet lezen.')}
}
async function shareImage(){
  const dl=window.claude?.use&&await claude.use('downloads');if(!dl)return toast('Downloaden kan hier niet.');
  const c=document.createElement('canvas');c.width=c.height=1080;const x=c.getContext('2d');
  x.fillStyle='#1f6b45';x.fillRect(0,0,1080,1080);x.fillStyle='#fff';x.textAlign='center';
  const [n,s]=petStage();x.font='220px system-ui';x.fillText(PETS[s],540,340);x.font='800 90px system-ui';x.fillText('Mijn Hap',540,500);
  x.font='600 60px system-ui';[`${n} dagen ingevuld`,`${streak()} dagen op rij`,`${myWeek().days} dagen deze week`].forEach((t,i)=>x.fillText(t,540,650+i*100));
  c.toBlob(async b=>{try{await dl.save({filename:'hap-voortgang.png',data:b})}catch(e){toast('Download niet gelukt.')}},'image/png');
}

/* 90, 93 back-up en alles wissen */
const DOCS=/^(day-\d{4}-\d\d-\d\d|profile|favs|own|codes|weights|prefs|portions|folders|trash|body|recipes|week|shop|pantry)$/;
async function backup(){
  const dl=window.claude?.use&&await claude.use('downloads');if(!dl)return toast('Downloaden kan hier niet.');
  try{await dl.save({filename:'hap-backup.json',data:JSON.stringify({app:'hap',v:1,docs:S})})}catch(e){toast('Download niet gelukt.')}
}
let restoring=null;
function restoreBackup(){
  const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.id='bfile';i.hidden=true;document.body.append(i);
  i.onchange=async()=>{const f=i.files[0];i.remove();try{const o=JSON.parse(await f.text());if(o.app!=='hap')throw 0;restoring=Object.entries(o.docs).filter(([k,v])=>DOCS.test(k)&&v&&typeof v==='object');
    show('Back-up terugzetten',`<p>${restoring.length} onderdelen gevonden, waarvan ${restoring.filter(r=>r[0].startsWith('day-')).length} dagen. Wat in de back-up staat vervangt wat er nu staat.</p>`,go1('dorestore','Zet terug'))}catch(e){show('Back-up','<p>Dit is geen back-up van Hap.</p>')}};
  i.click();
}
function doRestore(){
  for(const[k,v]of restoring||[]){const d=copy(v);if(k.startsWith('day-'))d.entries=(Array.isArray(d.entries)?d.entries:[]).map(e=>({...clean(e),q:num(e.q,100)||1,meal:[0,1,2,3].includes(e.meal)?e.meal:3,id:String(e.id||uid()),...(e.plan?{plan:true}:{})}));
    if(k==='weights')d.list=(d.list||[]).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x.d)&&num(x.kg,400));if(!save(k,d))return}
  restoring=null;closeAll();toast('Back-up teruggezet');
}
async function eraseAll(){
  const keys=Object.keys(S);
  try{if(col)for(const k of keys){await chain[k];await col.doc(k).delete()}}catch(e){return toast('Niet alles kon gewist worden. Probeer het nog eens.')}
  S={};for(const k of ['hap','hap-pics','hap-progress','hap-mealpics','hap-auto'])try{localStorage.removeItem(k)}catch(e){}
  ownPics={};chat=[];closeAll();toast('Alles is gewist');
}

/* 92 Engels (menu's en knoppen) */
const EN={'Dagboek':'Diary','Inzichten':'Insights','Gewicht':'Weight','Ik':'Me','Vandaag':'Today','Gisteren':'Yesterday','Morgen':'Tomorrow','Ontbijt':'Breakfast','Lunch':'Lunch','Avondeten':'Dinner','Tussendoor':'Snack','Eiwit':'Protein','Koolhydraten':'Carbs','Vet':'Fat','Eten':'Food','Doel':'Goal','Foto':'Photo','Ideeën':'Ideas','Coach':'Coach','Schatten':'Estimate','Toevoegen':'Add','Barcode':'Barcode','Typ/zeg':'Type/speak','Snel kcal':'Quick kcal','Recent':'Recent','Vaak':'Often','Favorieten':'Favourites','Mijn producten':'My foods','Klaar':'Done','Bewaar':'Save','Voeg toe':'Add','Annuleer':'Cancel','Terug':'Back','Verwijder':'Delete','Water':'Water','Beweging':'Activity','Invullen':'Fill in','Instellingen':'Settings','Weekdoelen':'Weekly goals','Mijn doel':'My goal','Eigen producten':'Own foods','Nieuw recept':'New recipe','Vakantiestand':'Holiday mode','Kalender':'Calendar','Boodschappen':'Shopping list','Weekmenu':'Week menu','Voorraadkast':'Pantry','Prullenbak':'Trash','Instellen':'Set','Calorieën':'Calories','Maten':'Measurements','Wegen':'Weigh','Weeg vandaag':'Weigh today','kcal over':'kcal left','kcal boven doel':'kcal over goal','Portie kiezen':'Choose portion','Aanpassen':'Edit','Meer':'More','Meerdere regels':'Multiple entries','Recepten':'Recipes','Nog geen eten ingevoerd':'No food logged yet','Eten toevoegen':'Add food'};
function english(root){
  if(pref().lang!=='en')return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const t=n.nodeValue.trim();if(EN[t])n.nodeValue=n.nodeValue.replace(t,EN[t])}
}

/* 77-79, 81, 85-87 en beginscherm */
const BLOCKS={ask:['Typveld en snelknoppen','.ask,.quick,.more1'],tiles:['Maaltijdtegels','.meals'],links:['Snelkoppelingen van eerder','.links'],alcohol:['Alcohol','Alcohol'],feel:['Honger en energie','Hoe voelde'],water:['Water','Water'],move:['Beweging','Beweging']};
const dayBase=viewDay;
viewDay=()=>{
  const d=day(),g=goals(),p=pref(),now=cur===today();let top='',low='';
  if(now){const t=together();if(t)top+=`<div class="chips"><span class="dim">Vaak bij ${esc(t.last.name)}:</span>${t.items.map((e,i)=>`<button data-act="together" data-i="${i}">+ ${esc(e.name)}</button>`).join('')}</div>`}
  if((p.quick||[]).length)top+=`<div class="chips">${p.quick.map((n,i)=>`<button data-act="quickfav" data-i="${i}">⭐ ${esc(n)}</button>`).join('')}</div>`;
  top+=`<div class="grid3 quick more1"><button data-act="tools">🧰 Meer</button><button data-act="multi">☑️ Selecteren</button><button data-act="daymood">📝 Mijn dag</button></div>`;
  if(p.weekBudget&&!g.example){const ks=weekKeys(),done=ks.filter(k=>k<=cur&&day(k).entries.length),used=done.reduce((a,k)=>a+total(day(k).entries).kcal,0),budget=goalsBase().kcal*7;
    top+=`<section class="card"><h2>Weekbudget</h2><p>Nog <b>${nl(Math.max(budget-used,0))}</b> van ${nl(budget)} kcal voor ${7-done.length} volgende dag(en).${used>budget?` ${nl(used-budget)} kcal eroverheen, volgende week nieuwe ronde.`:''}</p><p class="dim">Niet ingevulde dagen tellen niet als gegeten. Compenseren met heel weinig eten hoeft niet.</p></section>`}
  const gap=filled().filter(k=>k<today()).at(-1);
  if(now&&gap&&days(gap,today())>3&&!d.entries.length)low+=`<section class="card note"><h2>Fijn dat je er weer bent</h2><p>Je hoeft niets in te halen. Begin gewoon met je volgende maaltijd.</p></section>`;
  if(has('pet')){const[n,s]=petStage();low+=`<section class="card center"><div class="star">${PETS[s]}</div><p>Jouw plantje groeit met elke ingevulde dag (${n}). Het gaat nooit achteruit.</p></section>`}
  if(p.lessons)low+=`<section class="card"><h2>💡 Vandaag</h2><p>${LESSONS[dayNo()%LESSONS.length]}</p></section>`;
  if(p.challenge){const w=Math.floor((dayNo()+3)/7),done=p.chDone===w;low+=`<section class="card"><h2>🏁 Uitdaging van de week</h2><p>${CHALLENGES[w%CHALLENGES.length]}</p><button data-act="chdone" data-g="${w}">${done?'✓ Gelukt':'Markeer als gelukt'}</button></section>`}
  if(p.coffee)low+=`<section class="card"><h2>☕ Koffie en thee</h2><span class="dim">Vandaag ${nl(d.entries.filter(e=>e.ref?.startsWith('k:')&&e.ref!=='k:suiker').reduce((a,e)=>a+e.q,0))} koppen</span><div class="chips">${Object.entries(HOT).map(([k,v])=>`<button data-act="hot" data-k="${k}">+ ${v[0]}</button>`).join('')}</div></section>`;
  return dayBase().replace('<div class="meals">',top+'<div class="meals">')+proteinCard(d,g)+nutCard(d)+low;
};
const toolsSheet=()=>show('Meer manieren','<div class="lines">'+lrow('out','🍽️','Uit eten','snelle schatting')+lrow('plate','🥗','Mijn bord verdelen')+lrow('label','🏷️','Etiket fotograferen','zonder barcode')+lrow('ingredients','🔬','Ingrediënten lezen')+lrow('chains','🍟','Snackbar en ketens')+lrow('season','🍓','Seizoensgroente en -fruit')+lrow('folders','📁','Mijn mappen')+lrow('recipes','📚','Mijn recepten')+lrow('menuweek','🗓️','Weekmenu')+lrow('shop','🛒','Boodschappen')+lrow('pantry','🥫','Voorraadkast')+lrow('cookpaste','👩‍🍳','Kookstand')+lrow('trash','🗑️','Prullenbak')+'</div>');

const meBase=viewMe;
viewMe=()=>{
  const p=pref(),g=goalsBase();
  const pref1=(k,i,t)=>lsw('flag',i,t,!!p[k],` data-k="${k}"`);
  const extra=`<h2 class="top">Eten en koken</h2><div class="lines">${lrow('tools','🧰','Meer manieren van invoeren')}${lrow('menuweek','🗓️','Weekmenu')}${lrow('shop','🛒','Boodschappen')}${lrow('pantry','🥫','Voorraadkast')}${lrow('recipes','📚','Mijn recepten')}${lrow('diet','🚫','Dieet, allergie en eetpatroon',PATTERNS[p.pattern||''])}${lrow('ware','🥛','Mijn glas, kom en bord')}${lrow('quickset','⚡','Eigen snelknoppen')}${pref1('autoBreakfast','🌅','Vast ontbijt klaarzetten')}</div>
  <h2 class="top">Doel</h2><div class="lines">${pref1('weekBudget','📆','Weekbudget tonen')}${lrow('extragoal','🎚️','Weekend en sportdagen',`weekend +${p.weekend||0} · sport +${p.sportExtra||0} kcal`)}${pref1('protsplit','💪','Eiwit per maaltijd tonen')}</div>
  <h2 class="top">Extra bijhouden</h2><p class="dim">Alles staat uit tot je het zelf aanzet.</p><div class="lines">${Object.entries(MODS).map(([k,v])=>lsw('mod','➕',v,has(k),` data-k="${k}"`)).join('')}</div>
  <h2 class="top">Motivatie en samen</h2><div class="lines">${pref1('lessons','💡','Korte dagelijkse les')}${pref1('challenge','🏁','Uitdaging per week')}${lsw('mod','🌱','Groeiend plantje',has('pet'),' data-k="pet"')}${pref1('restday','🛌','Rustdag spaart je reeks')}${lrow('together2','🤝','Samen: maaltijd en weekdoel delen')}${lrow('shareimg','🖼️','Voortgang delen als plaatje')}</div>
  <h2 class="top">Weergave</h2><div class="lines">${pref1('simple','✨','Eenvoudige stand (alleen kcal)')}${pref1('nonum','🙈','Stand zonder cijfers')}${pref1('big','🔠','Grotere tekst')}${pref1('coffee','☕','Koffie- en theeteller')}${lrow('arrange','🧩','Beginscherm indelen')}${lsw('lang','🇬🇧','English (menu’s en knoppen)',p.lang==='en')}${lrow('tour','🧭','Rondleiding')}</div>
  <h2 class="top">Gegevens</h2><div class="lines">${lrow('backup','💾','Back-up maken')}${lrow('restoreb','♻️','Back-up terugzetten')}${lrow('trash','🗑️','Prullenbak')}${lrow('erase','⚠️','Alles wissen')}</div>`;
  return meBase().replace('<h2 class="top">Instellingen</h2>',extra+'<h2 class="top">Instellingen</h2>');
};

/* na elk scherm: stand, indeling en taal */
const renderBase=render;
render=()=>{
  if(ready)try{autoBreakfast()}catch(e){}
  renderBase();const p=pref(),c=document.body.classList;
  c.toggle('simple',!!p.simple);c.toggle('nonum',!!p.nonum);document.documentElement.classList.toggle('big',!!p.big);
  if(tab==='vandaag')for(const k of p.hide||[]){const b=BLOCKS[k];if(!b)continue;
    if(b[1].startsWith('.'))$('view').querySelectorAll(b[1]).forEach(x=>x.hidden=true);
    else $('view').querySelectorAll('section.card h2').forEach(h=>{if(h.textContent.includes(b[1]))h.closest('section').hidden=true})}
  english($('view'));english(document.querySelector('.tabs'));
};
const paintBase=paint;
paint=()=>{paintBase();if(sheetOpen())english($('sheet'))};

const TOUR=[['🍽️','Invullen','Typ wat je at, maak een foto, scan een barcode of zoek een product. Met + voeg je met één tik toe.'],['🤏','Zonder weegschaal','Gebruik Klein, Middel, Groot, handmaten of je eigen glas en kom. Schatten is goed genoeg.'],['📊','Terugkijken','Bij Inzichten zie je patronen, bij Gewicht je trend.'],['⚙️','Jouw stijl','Bij Ik zet je extra onderdelen aan of uit.']];
function tour(i=0){const[e,t,x]=TOUR[i];(i?replace:show)('Rondleiding',`<div class="center"><div class="star">${e}</div><h2>${t}</h2><p>${x}</p><p class="dim">${i+1} van ${TOUR.length}</p></div>`,go1('tournext',i<TOUR.length-1?'Volgende':'Klaar',` data-i="${i+1}"`))}

Object.assign(A,{
  menuweek:menuSheet,weekmake:weekMake,weekplan:weekPlan,shop:shopSheet,pantry:pantrySheet,pancook:panCook,
  shopadd:()=>{const t=$('shopnew').value.trim();if(t&&save('shop',{list:[{t:t.slice(0,80)},...shop()]}))redraw()},
  shopclean:()=>{if(save('shop',{list:shop().filter(x=>!x.done)}))redraw()},
  pansave:()=>{if(save('pantry',{list:$('pan').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,200)}))toast('Voorraad bewaard')},
  ideacook:(b,i)=>cookSheet(cookIdeas[i].name,cookIdeas[i].steps||[]),
  ideaeat:(b,i)=>{const x=cookIdeas[i];add([{name:x.name,portion:'1 portie',kcal:x.kcal,p:x.protein,c:x.carbs,f:x.fat}],{meal:nowMeal()})},
  cookpaste:cookPaste,cookgo:()=>cookSheet($('ckn').value||'Recept',$('cks').value.split('\n')),
  cookstep:b=>{const n=cook.i+ +b.dataset.g;clearInterval(timer);if(n>=cook.steps.length)return back();cook.i=Math.max(n,0);redraw()},
  timer:b=>{clearInterval(timer);const end=Date.now()+ +b.dataset.g*1000,tick=()=>{const s=Math.max(0,R((end-Date.now())/1000)),el=$('tleft');if(!el)return clearInterval(timer);el.textContent=s?`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:'Klaar! ⏰';if(!s){clearInterval(timer);navigator.vibrate?.([300,150,300])}};timer=setInterval(tick,500);tick()},
  recipes:recipeList,recopen:(b,i)=>recipeView(i),rvn:b=>{rv.n=Math.min(Math.max(rv.n+ +b.dataset.g,1),50);redraw()},rvs:b=>{rv.share=Math.min(Math.max(rv.share+ +b.dataset.g,.25),20);redraw()},
  receat:()=>add([mine()],{meal:nowMeal()}),
  leftover:()=>{if(add([mine()],{day:shift(today(),1),meal:2,stay:true}))toast('Gepland voor morgenavond')},
  reccook:recCook,recremove:()=>{const before=copy(doc('recipes'));if(save('recipes',{list:recipes().filter((_,i)=>i!==rv.i)})){back();redraw();toast('Recept verwijderd',()=>save('recipes',before))}},
  diet:()=>show('Dieet en allergie',()=>`<h3>Eetpatroon</h3><div class="wrapchips">${Object.entries(PATTERNS).map(([k,v])=>`<button class="${(pref().pattern||'')===k?'on':''}" data-act="pattern" data-k="${k}">${v}</button>`).join('')}</div><h3>Waarschuw bij</h3><div class="wrapchips">${Object.entries(AVOID).map(([k,v])=>`<button class="${(pref().avoid||[]).includes(k)?'on':''}" data-act="avoid" data-k="${k}">${v[0]}</button>`).join('')}</div><label for="words">Zelf ook vermijden (komma ertussen)</label><input id="words" value="${esc((pref().words||[]).join(', '))}"><button class="full" data-act="wordsave">Bewaar</button><p class="warn">Hap kijkt alleen naar de naam van een product. Vertrouw bij een allergie altijd op het etiket.</p>`),
  pattern:b=>{setPref({pattern:b.dataset.k});redraw()},avoid:b=>{const k=b.dataset.k,l=pref().avoid||[];setPref({avoid:l.includes(k)?l.filter(x=>x!==k):[...l,k]});redraw()},
  wordsave:()=>{setPref({words:$('words').value.split(',').map(x=>x.trim().slice(0,30)).filter(x=>x.length>1).slice(0,20)});toast('Bewaard')},
  flag:b=>setPref({[b.dataset.k]:!pref()[b.dataset.k]}),
  mod:b=>{const k=b.dataset.k;setPref({mod:{...pref().mod,[k]:!has(k)}})},
  extragoal:()=>show('Weekend en sportdagen',field('gwe','Extra kcal op zaterdag en zondag','numeric',pref().weekend||'')+field('gsp','Extra kcal op sportdagen','numeric',pref().sportExtra||'')+'<p class="dim">Bij weekend-extra gaan werkdagen iets omlaag, zodat je week gelijk blijft. Nooit onder je minimum.</p>',go1('extrasave','Bewaar')),
  extrasave:()=>{setPref({weekend:Math.min(R(num($('gwe').value,600)/10)*10,500),sportExtra:Math.min(R(num($('gsp').value,800)/10)*10,600)});closeAll()},
  chdone:b=>setPref({chDone:pref().chDone===+b.dataset.g?0:+b.dataset.g}),
  together2:shareSheet,codecopy:async()=>{try{await navigator.clipboard.writeText($('mycode').value);toast('Gekopieerd')}catch(e){$('mycode').select();toast('Houd de code ingedrukt om te kopiëren.')}},
  codeuse:codeUse,codeadd:()=>add(theirs,{meal:nowMeal(),day:today()}),shareimg:shareImage,
  arrange:()=>show('Beginscherm indelen',()=>Object.entries(BLOCKS).map(([k,v])=>lsw('hideblk','🧩',v[0],!(pref().hide||[]).includes(k),` data-k="${k}"`)).join('')),
  hideblk:b=>{const k=b.dataset.k,l=pref().hide||[];setPref({hide:l.includes(k)?l.filter(x=>x!==k):[...l,k]});redraw()},
  lang:()=>{setPref({lang:pref().lang==='en'?'':'en'});if(pref().lang!=='en')location.reload()},
  tour:()=>tour(0),tournext:(b,i)=>i<TOUR.length?tour(i):closeAll(),
  backup,restoreb:restoreBackup,dorestore:doRestore,
  erase:()=>show('Alles wissen','<p>Dit wist je hele dagboek, gewicht, recepten en instellingen voorgoed. Maak eerst een back-up als je twijfelt.</p><label for="sure">Typ WIS om te bevestigen</label><input id="sure" autocomplete="off">',go1('doerase','Alles wissen')),
  doerase:()=>$('sure').value.trim().toUpperCase()==='WIS'?eraseAll():toast('Typ WIS om te bevestigen.'),
  tools:toolsSheet,
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.shop!==undefined){const l=copy(shop());l[+t.dataset.shop].done=t.checked;save('shop',{list:l});redraw()}});
/* 96 zonder internet */
addEventListener('offline',()=>toast('Geen internet. Zoeken werkt nog, maar opslaan en Claude mogelijk niet.'));
boot();loadFoods();
