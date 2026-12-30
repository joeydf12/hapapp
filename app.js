'use strict';
const MEALS=['Ontbijt','Lunch','Avondeten','Tussendoor'],MICON=['🌅','🥪','🍲','🍏'];
const $=s=>document.getElementById(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
const num=(v,max=20000)=>{v=parseFloat(String(v??'').replace(',','.'));return isFinite(v)&&v>0?Math.min(v,max):0};
const R=Math.round,nl=(v,d=0)=>Number(v).toLocaleString('nl-NL',{maximumFractionDigits:d});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=k=>new Date(k+'T12:00'),shift=(k,n)=>{const d=date(k);d.setDate(d.getDate()+n);return iso(d)};
const today=()=>iso(new Date()),nowMeal=()=>{const h=new Date().getHours();return h<11?0:h<15?1:h>=17&&h<21?2:3};
const copy=o=>JSON.parse(JSON.stringify(o));
const label=k=>k===today()?'Vandaag':k===shift(today(),-1)?'Gisteren':k===shift(today(),1)?'Morgen':date(k).toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'short'});
const HOST_THEME=document.documentElement.dataset.theme||'';
let cur=today(),meal=nowMeal(),tab='vandaag',S={},ready=false,col=null,period=7,NEVO=[],GROUPS=[],PORT=[];

/* ---------- opslag ---------- */
const pending={},chain={};
const doc=id=>S[id]||{};
function save(id,data){
  if(!ready){toast('Nog aan het laden, probeer zo nog eens.');return false}
  S[id]=data;
  if(col){pending[id]=(pending[id]||0)+1;const c=copy(data);
    chain[id]=(chain[id]||Promise.resolve()).then(()=>col.doc(id).set(c)).catch(()=>toast('Opslaan is niet gelukt. Controleer je verbinding.')).finally(()=>pending[id]--);
  }else{try{localStorage.setItem('hap',JSON.stringify(S))}catch(e){}}
  render();return true;
}
function local(msg){try{S=JSON.parse(localStorage.getItem('hap'))||{}}catch(e){}ready=true;$('status').textContent=msg;start()}
let started=false;
function start(){render();if(!started){started=true;if(!doc('profile').kcal&&!doc('prefs').skipped&&!sheetOpen())onboarding()}}
async function boot(){
  render();
  if(!window.claude?.use)return local('Voorbeeldweergave: alles blijft alleen in deze browser.');
  const timer=setTimeout(()=>{if(!ready)$('status').textContent='Laden duurt lang. Sluit de app en open hem opnieuw.'},10000);
  const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
  const id=user&&await user.id();
  if(!db||!id){clearTimeout(timer);return local('Niet ingelogd: alles blijft alleen op dit apparaat.')}
  col=db.collection('data/users/'+id);
  col.onSnapshot(s=>{
    if(!ready&&s.metadata?.fromCache&&!s.docs.length)return;
    s.docs.forEach(d=>{if(!pending[d.id])S[d.id]=copy(d.data())});
    ready=true;clearTimeout(timer);$('status').textContent='';start();
  },()=>{$('status').textContent='Je dagboek kon niet geladen worden. Open de app opnieuw.'});
}
async function loadFoods(){
  try{
    const text=u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.text()});
    const[j,p,x]=await Promise.all([text('nevo.json').then(JSON.parse),text('porties.txt'),text('extra.txt')]);
    GROUPS=j.groups;
    const lines=(t,src)=>t.trim().split('\n').map(l=>{const[n,u,g,k,pr,c,f]=l.split('|');return{key:'p:'+n,name:n,unit:u,ug:+g,per:{kcal:+k,p:+pr,c:+c,f:+f},src}});
    PORT=[...lines(p,'Portielijst (richtwaarde)'),...lines(x,'Schatting')];
    NEVO=j.items.map(([code,raw,g,syn,ml,kcal,pr,c,f,fib,sug,na,sat,ca,fe,mg,k,zn,vd,b12,vc,fol])=>({key:'n:'+code,name:plain(raw),raw,group:g,syn:(syn||'')+' '+raw,ml,per:{kcal,p:pr,c,f,fib,sug,salt:na==null?null:na*2.5/1000,sat,ca,fe,mg,k,zn,vd,b12,vc,fol},src:'NEVO',...portionFor(raw,GROUPS[g],ml)}));
    if($('res'))drawResults();
  }catch(e){toast('De productlijst kon niet laden. Open de app opnieuw.')}
}
/* gebruikelijke portie: eigen schatting, altijd aan te passen */
function portionFor(name,group,ml){
  const n=name.toLowerCase();
  const rules=[[/^(brood|bol|bruinbrood|volkorenbrood)/,'snee',35],[/beschuit|cracker|knäckebröd|rijstwafel/,'stuk',10],[/^(boter|halvarine|margarine)/,'voor 1 snee',6],[/^olie|olie$/,'eetlepel',10],[/^kaas/,'plak',20],[/^ei /,'stuk',55],[/^(melk|karnemelk|sap|frisdrank|drink)|drank|sap /,'glas',200],[/^(koffie|thee)/,'kop',150],[/^bier/,'flesje',300],[/^wijn/,'glas',100],[/^(yoghurt|kwark|vla|skyr)/,'schaaltje',150],[/^appel(?!moes|stroop|sap|taart|flap)/,'stuk',150],[/^banaan/,'stuk',120],[/^soep/,'kom',250]];
  for(const[re,u,g]of rules)if(re.test(n))return{unit:u,ug:g};
  const by={'Aardappelen en knolgewassen':['opscheplepel',70],'Groente':['opscheplepel',60],'Fruit':['stuk/portie',125],'Vlees en gevogelte':['stuk',100],'Vis, schaal- en schelpdieren':['stuk',120],'Peulvruchten':['opscheplepel',60],'Hartige snacks en zoutjes':['handje',25],'Kruiden en specerijen':['theelepel',3],'Noten en zaden':['handje',25],'Brood':['snee',35],'Gebak en koek':['stuk',40],'Melk en melkproducten':ml?['glas',200]:['schaaltje',150],'Vetten en oliën':['eetlepel',12],'Vleeswaren':['plak',15],'Samengestelde gerechten':['portie',350],'Suiker, snoep, zoet beleg en zoete sauzen':['portie',20],'Alcoholische dranken':['glas',ml?100:35],'Niet-alcoholische dranken':['glas',200],'Hartige sauzen':['eetlepel',15],'Hartig broodbeleg':['voor 1 snee',20],'Soepen':['kom',250]}[group];
  return by?{unit:by[0],ug:by[1]}:{unit:'portie',ug:100};
}

/* ---------- gegevens ---------- */
const day=(k=cur)=>({entries:[],water:0,steps:0,sport:0,...doc('day-'+k)});
const dayKeys=()=>Object.keys(S).filter(k=>k.startsWith('day-')).map(k=>k.slice(4)).sort();
const total=es=>es.filter(e=>!e.plan).reduce((t,e)=>{for(const k of['kcal','p','c','f'])t[k]+=(e[k]||0)*e.q;return t},{kcal:0,p:0,c:0,f:0});
let goals=()=>{const g=doc('profile');return g.kcal?g:{kcal:2000,p:100,c:230,f:70,water:8,example:true}};
const clean=x=>{const o={name:String(x.name||'Onbekend').slice(0,100),portion:String(x.portion||'1 portie').slice(0,60),kcal:num(x.kcal,6000),p:num(x.p??x.protein,600),c:num(x.c??x.carbs,900),f:num(x.f??x.fat,600)};if(x.ref)o.ref=String(x.ref);if(x.g)o.g=num(x.g,5000);if(x.t)o.t=String(x.t).slice(0,5);if(x.brand)o.brand=String(x.brand).slice(0,40);return o};
/* een product (per 100 g) omzetten naar een dagboekregel */
const make=(food,grams)=>{const x=grams/100,u=food.ml?'ml':'g';return{name:food.name,portion:`${nl(grams)} ${u}`,g:grams,ref:food.key,kcal:food.per.kcal*x,p:food.per.p*x,c:food.per.c*x,f:food.per.f*x}};
const myGrams=food=>{for(const k of dayKeys().reverse()){const e=[...day(k).entries].reverse().find(e=>e.ref===food.key&&e.g);if(e)return e.g}return 0};
const findFood=ref=>ref&&[...PORT,...NEVO].find(f=>f.key===ref);
/* eerder gegeten: nieuwste eerst, met aantal keren */
function history(){
  const m=new Map();
  dayKeys().reverse().forEach(k=>[...day(k).entries].reverse().forEach(e=>{const id=e.name.toLowerCase(),h=m.get(id);if(h){h.n++;if(e.meal===meal)h.here++}else m.set(id,{item:{...clean(e),q:e.q},n:1,here:e.meal===meal?1:0})}));
  return[...m.values()];
}
const favs=()=>doc('favs').list||[];
const isFav=name=>favs().some(f=>f.name===name);
function toggleFav(item){
  const on=isFav(item.name);
  save('favs',{list:on?favs().filter(f=>f.name!==item.name):[{name:item.name,items:[{...clean(item),q:item.q||1}]},...favs()].slice(0,60)});
  toast(on?'Uit je favorieten':'Bij je favorieten gezet');return!on;
}
function add(items,opts={}){
  const k=opts.day||cur,m=opts.meal??meal,d=day(k),before=copy(d);
  const rows=items.map(x=>({...clean(x),q:x.q||1,meal:m,id:uid(),...(k>today()?{plan:true}:{}),...(k===today()?{t:new Date().toTimeString().slice(0,5)}:{})}));
  d.entries=[...d.entries,...rows];
  if(!save('day-'+k,d))return false;
  if(!opts.stay)closeAll();
  toast(`${rows.length>1?rows.length+' dingen':rows[0].name} bij ${MEALS[m].toLowerCase()}`,()=>save('day-'+k,before));
  return true;
}
function removeEntry(id){const d=day(),before=copy(d),k=cur,x=d.entries.find(e=>e.id===id);if(!x)return;d.entries=d.entries.filter(e=>e.id!==id);if(save('day-'+k,d))toast(x.name+' verwijderd',()=>save('day-'+k,before))}
function streak(){let n=0,k=day(today()).entries.length?today():shift(today(),-1);while(day(k).entries.length){n++;k=shift(k,-1)}return n}

/* ---------- schermen ---------- */
function render(){
  if(!ready){$('view').innerHTML='<div class="skel" style="height:220px"></div><div class="skel"></div><div class="skel"></div>';return}
  if(doc('prefs').theme)document.documentElement.dataset.theme=doc('prefs').theme;
  document.querySelectorAll('.tabs [data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const y=scrollY;
  $('view').innerHTML={vandaag:viewDay,inzicht:viewInsight,gewicht:viewWeight,ik:viewMe}[tab]();
  scrollTo(0,y);
}
/* ---------- panelen ---------- */
let stack=[];
const sheetOpen=()=>$('sheet').classList.contains('open');
function show(title,body,foot='',after){stack.push({title,body,foot,after});paint()}
function replace(title,body,foot='',after){stack.pop();show(title,body,foot,after)}
function paint(){
  const s=stack.at(-1);if(!s){$('sheet').classList.remove('open');document.body.classList.remove('locked');render();return}
  $('stitle').textContent=s.title;$('sback').textContent=stack.length>1?'‹':'✕';$('sback').setAttribute('aria-label',stack.length>1?'Terug':'Sluiten');
  $('sbody').innerHTML=typeof s.body==='function'?s.body():s.body;$('sfoot').innerHTML=typeof s.foot==='function'?s.foot():s.foot;
  $('sheet').classList.add('open');document.body.classList.add('locked');$('sbody').scrollTop=0;s.after?.();
}
function back(){abort();stopMic();const s=stack.pop();if(s?.onClose)s.onClose();paint()}
function closeAll(){abort();stopMic();stack=[];paint()}
const field=(id,l,mode='decimal',v='')=>`<label for="${id}">${l}</label><input id="${id}" inputmode="${mode}" value="${esc(v)}" autocomplete="off">`;
const opt=(v,l,s)=>`<option value="${v}"${String(s)===String(v)?' selected':''}>${l}</option>`;
const mealChips=()=>`<div class="chips" role="group" aria-label="Maaltijd">${MEALS.map((m,i)=>`<button class="${i===meal?'on':''}" data-act="meal" data-i="${i}">${m}</button>`).join('')}</div>`;

/* toevoegen */
let addTab='recent',query='',rows=[],added=0,limit=40;
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const near=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))};
const stem=w=>w.length>4?w.replace(/(en|s|'s)$/,'').replace(/(.)\1$/,'$1').replace(/([aou])([^aeiou])$/,'$1$1$2'):w;
function search(q){
  const res=find(q,(a,w)=>a.includes(w)||a.includes(stem(w)));
  if(res.length)return res;
  return find(q,(a,w)=>w.length>3&&a.split(/[^a-z0-9]+/).some(x=>near(w,x)));
}
function find(q,match){
  const words=norm(q).split(/\s+/).filter(Boolean),stems=words.map(stem),own=(doc('own').list||[]).map(o=>({item:o,src:o.brand||'Mijn product'}));
  const score=(name,extra)=>{const n=norm(name),a=n+' '+norm(extra||'');if(!words.every(w=>match(a,w)))return-1;const first=n.split(/[^a-z0-9]+/)[0];return 100+(n===words.join(' ')||n===stems.join(' ')?100:0)+(first===words[0]||first===stems[0]?60:0)+(n.startsWith(words[0])?50:0)+(words.every(w=>(' '+n).includes(' '+w))?20:0)-n.length/10};
  const out=[];
  own.forEach(o=>{const s=score(o.item.name,o.item.brand);if(s>=0)out.push({s:s+40,item:o.item,src:o.src})});
  PORT.forEach(f=>{const s=score(f.name);if(s>=0)out.push({s:s+15,food:f})});
  NEVO.forEach(f=>{const s=score(f.name,f.syn);if(s>=0)out.push({s,food:f})});
  return out.sort((a,b)=>b.s-a.s);
}
const rowItems=r=>r.food?[make(r.food,myGrams(r.food)||r.food.ug)]:r.fav?r.fav.items:[r.item];

/* portiescherm */
let sel=null;
/* aanpassen van een regel zonder productkoppeling */
function entrySheet(e){
  sel={entry:e,day:cur};
  show('Aanpassen',`<h2>${esc(e.name)}</h2><p class="dim">${esc(e.portion)}</p>
  <label for="eq">Aantal porties</label><div class="row"><button data-act="qstep" data-g="-0.25" aria-label="Minder">−</button><input class="grow center" id="eq" inputmode="decimal" value="${e.q}"><button data-act="qstep" data-g="0.25" aria-label="Meer">+</button></div>
  ${field('en','Naam','text',e.name)}<div class="grid2"><div>${field('ek','kcal per portie','decimal',R(e.kcal))}</div><div>${field('ep','Eiwit (g)','decimal',R(e.p))}</div><div>${field('ec','Koolhydraten (g)','decimal',R(e.c))}</div><div>${field('ef','Vet (g)','decimal',R(e.f))}</div></div>
  <label for="em">Maaltijd</label><select id="em">${MEALS.map((m,i)=>opt(i,m,e.meal)).join('')}</select><label for="ed">Datum</label><input id="ed" type="date" value="${cur}">
  <button class="full" data-act="favsel">${isFav(e.name)?'★ Favoriet':'☆ Maak favoriet'}</button><div class="grid2" style="margin-top:8px"><button data-act="dup">Nog een keer</button><button class="danger" data-act="delsel">Verwijder</button></div>`,
  '<button class="go" style="width:100%" data-act="savesel">Bewaar</button>');
}
function moveEntry(updated){
  const k=sel.day,nk=$('ed')?.value||k,a=day(k),before=copy(a);
  if(nk>today()||(nk===k&&sel.entry.plan))updated.plan=true;
  if(nk===k){a.entries=a.entries.map(e=>e.id===updated.id?updated:e);return save('day-'+k,a)}
  const b=day(nk);b.entries=[...b.entries,updated];a.entries=a.entries.filter(e=>e.id!==updated.id);
  const ok=save('day-'+nk,b)&&save('day-'+k,a);if(ok)toast('Verplaatst naar '+label(nk).toLowerCase(),()=>{const c=day(nk);c.entries=c.entries.filter(e=>e.id!==updated.id);save('day-'+nk,c);save('day-'+k,before)});return ok;
}

/* ---------- Claude: foto en tekst ---------- */
let ctl=null;
const abort=()=>{ctl?.abort();ctl=null};
const FORMAT=`Antwoord alleen met JSON: {"items":[{"name":"Nederlandse naam","portion":"hoeveelheid in gewone taal met gram, bv. 2 opscheplepels (110 g)","kcal":0,"protein":0,"carbs":0,"fat":0}],"note":"korte zin over waar je onzeker over bent","questions":[{"q":"korte vraag","options":["antwoord","antwoord"]}]}. Stel hoogstens 2 vragen en alleen als het antwoord de calorieën flink verandert, zoals olie, saus, soort of hoeveelheid; anders een lege lijst. De getallen gelden voor de genoemde hoeveelheid als geheel.`;
let draft=[],codeToSave=null,lastAsk=null;
async function ask(text,img){
  lastAsk=[text,img];
  show('Even rekenen…','<p>Claude schat je maaltijd. Dat duurt meestal een paar tellen.</p><div class="skel"></div><div class="skel"></div>','<button style="width:100%" data-act="back">Annuleer</button>');
  const at=stack.at(-1),ai=window.claude?.use?await claude.use('sample'):null;
  if(stack.at(-1)!==at)return;
  if(!ai)return replace('Schatten lukt hier niet','<p>Open Hap via Claude voor foto en tekst. Zoeken werkt altijd.</p>');
  ctl=new AbortController();const mine=ctl;
  try{
    const o={signal:mine.signal,cache:false};if(img){const lim=(await ai.limits?.())?.images;o.images=[].concat(img).slice(0,lim?.maxCount||4)}
    const r=await ai.json(text+'\n'+FORMAT,o);
    if(mine!==ctl)return;
    draft=(Array.isArray(r?.items)?r.items:[]).map(x=>({...clean(x),q:1}));
    askTitle=String(r?.title||'').slice(0,80);
    if(draft.length&&askKind==='menu'){stack.pop();return menuList()}
    if(!draft.length)return replace('Geen eten herkend',`<p>${esc(r?.note||'Probeer een scherpere foto of typ wat je at.')}</p>`,'<button class="go" style="width:100%" data-act="back">Terug</button>');
    review(String(r.note||''),true,Array.isArray(r.questions)?r.questions.slice(0,2):[]);
  }catch(e){
    if(mine!==ctl)return;
    replace('Schatten is niet gelukt',`<p>${e?.code==='rate_limited'?'Even te veel vragen achter elkaar. Wacht een minuutje.':e?.code==='not_granted'?'Je hebt Hap geen toestemming gegeven om Claude te vragen.':'Er ging iets mis bij het schatten.'}</p>`,'<div class="grid2"><button data-act="retry">Opnieuw</button><button class="go" data-act="back">Terug</button></div>');
  }
}
let questions=[],answers={};
function review(note,swap,qs=[]){
  questions=qs.filter(q=>q&&q.q&&Array.isArray(q.options));answers={};
  (swap?replace:show)('Klopt dit?',`${note?`<p class="dim">${esc(note)}</p>`:''}<div id="draft"></div>${askKind==='recipe'?`<label for="recname">Bewaar als recept</label><div class="row"><input id="recname" class="grow" value="${esc(askTitle)}" placeholder="Naam"><button data-act="saverec">Bewaar</button></div>`:''}${questions.map((q,i)=>`<h3>${esc(q.q)}</h3><div class="chips">${q.options.slice(0,4).map(o=>`<button data-act="answer" data-i="${i}" data-k="${esc(o)}">${esc(o)}</button>`).join('')}</div>`).join('')}${questions.length?'<button class="full" data-act="recalc">Reken opnieuw met mijn antwoorden</button>':''}
  <h3>Vergeten? Vet en saus zie je slecht op een foto</h3><div class="chips">${['Olijfolie','Margarine bakken','Mayonaise','Slasaus/dressing','Suiker'].map(n=>`<button data-act="extra" data-k="${n}">+ ${n.split(' ')[0].split('/')[0].toLowerCase()}</button>`).join('')}</div>
  <label for="em2">Maaltijd</label><select id="em2">${MEALS.map((m,i)=>opt(i,m,meal)).join('')}</select>`,'<button class="go" style="width:100%" data-act="confirm" id="confirm"></button>',drawDraft);
}
function drawDraft(){
  if(!$('draft'))return;
  $('draft').innerHTML=draft.map((e,i)=>`<div class="item"><div class="grow" style="padding:8px 0"><input data-dn="${i}" aria-label="Naam" value="${esc(e.name)}"><span class="dim">${esc(e.portion)}</span><div class="row" style="margin-top:6px"><button data-act="q" data-i="${i}" data-g="-0.25" aria-label="Minder">−</button><b>${nl(e.q,2)} ×</b><button data-act="q" data-i="${i}" data-g="0.25" aria-label="Meer">+</button></div></div><div style="width:76px"><input data-dk="${i}" inputmode="decimal" aria-label="kcal" value="${R(e.kcal*e.q)}"><span class="dim">kcal</span></div><button class="quiet" data-act="drop" data-i="${i}" aria-label="Haal weg">✕</button></div>`).join('');
  $('confirm').textContent=`Voeg toe · ${nl(total(draft).kcal)} kcal`;
}

/* ---------- foto, barcode, spraak ---------- */
let fileMode='photo';
function pick(mode,id='file'){fileMode=mode;$(id).value='';$(id).click()}
const shrink=file=>new Promise((res,rej)=>{const i=new Image,u=URL.createObjectURL(file);i.onload=()=>{const s=Math.min(1,1280/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?res(b):rej(),'image/jpeg',.85)};i.onerror=rej;i.src=u});
async function readCode(file){
  const u=URL.createObjectURL(file);
  try{
    if('BarcodeDetector'in window){const b=await createImageBitmap(file),r=await new BarcodeDetector().detect(b);if(r[0])return r[0].rawValue}
    if(!window.ZXing)await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';s.onload=res;s.onerror=rej;document.head.append(s)});
    return(await new ZXing.BrowserMultiFormatReader().decodeFromImageUrl(u)).getText();
  }catch(e){return''}finally{URL.revokeObjectURL(u)}
}
async function onFile(e){
  const input=e?.target||$('file'),f=input.files[0];if(!f)return;
  if(fileMode==='meal'||fileMode==='menu'||fileMode==='recipe')return addPhotos([...input.files]);
  if(fileMode==='code'){show('Barcode lezen…','<div class="skel"></div>');const at=stack.at(-1),c=await readCode(f);if(stack.at(-1)!==at)return;stack.pop();return found(c)}
  let img;try{img=await shrink(f)}catch(e){return show('Foto niet leesbaar','<p>Kies een andere foto.</p>')}
  if(fileMode==='label'){codeToSave=fileCode;askKind='';return ask('Dit is een foto van een verpakking of voedingswaarde-etiket. Geef één item: de gebruikelijke portie van dit product (noem het aantal gram), gerekend vanuit de waarden per 100 g op het etiket. Is het etiket niet leesbaar, zeg dat in note en geef geen items.',img)}
  }
let fileCode='';
function found(c){
  if(!c)return show('Geen barcode gelezen',`<p>Houd de streepjes recht en scherp in beeld, of typ de cijfers.</p>${field('codein','Cijfers onder de barcode','numeric')}<button class="go full" data-act="codego">Zoek</button><button class="full" data-act="scan">Nieuwe foto</button>`);
  fileCode=c;const hit=(doc('codes').map||{})[c];
  if(hit){codeToSave=null;askKind='';draft=[{...hit,q:1}];return review('Herkend uit je eigen producten.')}
  show('Nieuw product',`<p>Barcode ${esc(c)} ken ik nog niet. Fotografeer één keer het etiket, dan herkent Hap dit product daarna meteen.</p><button class="go full" data-act="label">Fotografeer het etiket</button>`);
}
let mic=null,dict=null,said='';
const stopMic=()=>{mic?.stop?.();mic=null};
function typeSheet(){
  codeToSave=null;askKind='';
  show('Wat heb je gegeten?',()=>`<textarea id="said" rows="4" aria-label="Wat heb je gegeten" placeholder="bv. 2 bruine boterhammen met kaas, een appel en een cappuccino">${esc(said)}</textarea><p class="dim">Op gevoel is prima: “een klein bordje”, “een flinke schep”. De microfoon van je toetsenbord werkt ook.</p><button id="mic" data-act="mic" class="full" hidden>🎤 Spreek in</button>`,
  '<button class="go" style="width:100%" data-act="estimate">Reken uit</button>',
  async()=>{$('said').focus();dict=window.claude?.use?await claude.use('dictation'):null;if(dict&&$('mic'))$('mic').hidden=false});
}

/* ---------- formulieren ---------- */
function quickSheet(){show('Snel toevoegen',mealChips()+field('xk','kcal')+field('xn','Omschrijving (mag leeg)','text')+'<div class="grid3">'+[['xp','Eiwit (g)'],['xc','Koolh. (g)'],['xf','Vet (g)']].map(([i,l])=>`<div>${field(i,l)}</div>`).join('')+'</div>','<button class="go" style="width:100%" data-act="quicksave">Voeg toe</button>',()=>$('xk').focus())}
function ownForm(name='',pre={}){show('Eigen product',field('on','Naam','text',name)+field('ob','Merk (mag leeg)','text',pre.brand||'')+field('op','Portie, bv. 1 stuk (40 g)','text',pre.portion||'')+field('ok','kcal per portie','decimal',pre.kcal?R(pre.kcal):'')+'<div class="grid3">'+[['oe','Eiwit (g)','p'],['oc','Koolh. (g)','c'],['of','Vet (g)','f']].map(([i,l,k])=>`<div>${field(i,l,'decimal',pre[k]?R(pre[k]*10)/10:'')}</div>`).join('')+'</div>','<button class="go" style="width:100%" data-act="ownsave">Bewaar en voeg toe</button>')}
const keepOwn=item=>save('own',{list:[clean(item),...(doc('own').list||[]).filter(o=>o.name!==item.name)].slice(0,500)});
let rec={name:'',portions:4,items:[]},recQ='';
function recipeSheet(){
  show('Nieuw recept',()=>`${field('rn','Naam van het gerecht','text',rec.name)}${field('rp','Aantal porties','numeric',rec.portions)}
  <label for="rq">Ingrediënt zoeken</label><input id="rq" type="search" placeholder="bv. pasta, gehakt, tomaat" value="${esc(recQ)}" autocomplete="off"><div id="rres"></div><h3>In dit recept</h3><div id="ritems"></div>`,
  '<button class="go" style="width:100%" data-act="recsave" id="recsave"></button>',drawRecipe);
}
let rhits=[];
function drawRecipe(){
  if(!$('ritems'))return;
  rhits=recQ.trim()?search(recQ).filter(r=>r.food).slice(0,6):[];
  $('rres').innerHTML=rhits.map((r,i)=>`<div class="item"><button class="name" data-act="recadd" data-i="${i}"><span>${esc(r.food.name)}</span><span class="dim">${nl(r.food.per.kcal)} kcal per 100 ${r.food.ml?'ml':'g'}</span></button><span aria-hidden="true">+</span></div>`).join('');
  $('ritems').innerHTML=rec.items.map((x,i)=>`<div class="item"><span class="grow">${esc(x.food.name)}</span><input style="width:84px" inputmode="decimal" data-rec="${i}" aria-label="Gram" value="${x.grams}"><span class="dim">g</span><button class="quiet" data-act="recdel" data-i="${i}" aria-label="Haal weg">✕</button></div>`).join('')||'<p class="dim">Nog geen ingrediënten.</p>';
  recTotal();
}
const recSum=()=>total(rec.items.map(x=>({...make(x.food,x.grams),q:1/Math.max(rec.portions,1)})));
function recTotal(){if($('recsave'))$('recsave').textContent=`Bewaar · ${nl(recSum().kcal)} kcal per portie`}
function onboarding(){
  const g=doc('profile');
  show('Jouw doel',`<p>Vijf vragen, dan rekent Hap een richtdoel voor je uit. Dit blijft in je eigen dagboek.</p>
  <label for="sex">Formule voor</label><select id="sex">${opt('v','Vrouw',g.sex)}${opt('m','Man',g.sex)}</select>
  <div class="grid3">${[['age','Leeftijd'],['cm','Lengte (cm)'],['kg','Gewicht (kg)']].map(([i,l])=>`<div>${field(i,l,'decimal',g[i]??'')}</div>`).join('')}</div>
  <label for="act">Hoe actief ben je?</label><select id="act">${opt(1.2,'Vooral zitten',g.act)}${opt(1.375,'Licht actief, 1 tot 3× sport',g.act||1.375)}${opt(1.55,'Actief, 3 tot 5× sport',g.act)}${opt(1.725,'Zeer actief',g.act)}</select>
  <label for="aim">Doel</label><select id="aim">${opt(0,'Op gewicht blijven of inzicht',g.aim)}${opt(-300,'Rustig afvallen',g.aim??-300)}${opt(-500,'Afvallen, ongeveer 0,5 kg per week',g.aim)}</select>
  <label for="water">Glazen water per dag</label><select id="water">${[6,7,8,9,10,12].map(n=>opt(n,n,g.water||8)).join('')}</select>
  <label for="sp">Sportcalorieën bij je dagbudget optellen?</label><select id="sp">${opt('','Nee (aanrader, anders telt het vaak dubbel)',g.addSport?'1':'')}${opt('1','Ja',g.addSport?'1':'')}</select>
  <p id="perr" class="danger" role="alert"></p>`,'<button class="go" style="width:100%" data-act="calc">Bereken mijn doel</button><button class="quiet" style="width:100%" data-act="skip">Later</button>');
}
const floorFor=s=>s==='m'?1500:1200;
function calc(){
  const sex=$('sex').value,age=num($('age').value,120),cm=num($('cm').value,250),kg=num($('kg').value,400),act=+$('act').value;let aim=+$('aim').value;
  if(!age||cm<120||kg<30){$('perr').textContent='Vul leeftijd, lengte in cm en gewicht in kg in.';return}
  if(age<18){$('perr').textContent='Onder de 18 rekent Hap geen caloriedoel uit. Bespreek dit met je huisarts of een diëtist.';return}
  let note='';if(kg/(cm/100)**2<18.5&&aim<0){aim=0;note='Je gewicht is al laag, daarom geen doel om af te vallen. '}
  const kcal=Math.max(R(((10*kg+6.25*cm-5*age+(sex==='m'?5:-161))*act+aim)/10)*10,floorFor(sex));
  const p=R(Math.min(kg,100)*(aim<0?1.4:1.2)),f=R(kcal*.3/9),c=R((kcal-p*4-f*9)/4);
  if(save('profile',{target:doc('profile').target||0,sex,age,cm,kg,act,aim,addSport:!!$('sp').value,water:+$('water').value,kcal,p,f,c})){
    if(!(doc('weights').list||[]).length)save('weights',{list:[{d:today(),kg}]});
    closeAll();toast(note+`Je doel: ${nl(kcal)} kcal per dag`);
  }
}

/* ---------- melding ---------- */
let undo=null,tt;
function toast(msg,fn){const t=$('toast');undo=fn||null;t.innerHTML=`<span>${esc(msg)}</span>${fn?'<button data-act="undo">Ongedaan maken</button>':''}`;t.style.display='flex';clearTimeout(tt);tt=setTimeout(()=>t.style.display='none',fn?6000:3500)}

/* ---------- acties ---------- */
function go(t){tab=t;try{window.history.replaceState(null,'','#'+t)}catch(e){}scrollTo(0,0);render();scrollTo(0,0)}
const A={
  tab:b=>go(b.dataset.tab),back,done:closeAll,
  addnow:()=>openAdd(),addto:(b,i)=>openAdd(i),
  day:b=>{cur=b.dataset.k;render()},prevday:()=>{cur=shift(cur,-1);render()},nextday:()=>{cur=shift(cur,1);render()},totoday:()=>{cur=today();render()},
  pickday:()=>show('Kies een dag',`<label for="pd">Datum</label><input id="pd" type="date" value="${cur}">`,'<button class="go" style="width:100%" data-act="gotoday">Ga naar deze dag</button>'),
  gotoday:()=>{if($('pd').value)cur=$('pd').value;closeAll()},
  meal:(b,i)=>{meal=i;document.querySelectorAll('[data-act=meal]').forEach(x=>x.classList.toggle('on',+x.dataset.i===i));if(addTab==='often')drawResults()},
  more:()=>{limit+=40;drawResults()},
  addtab:b=>{addTab=b.dataset.k;query='';$('q').value='';document.querySelectorAll('[data-act=addtab]').forEach(x=>x.classList.toggle('on',x===b));drawResults()},
  plus:(b,i)=>{const r=rows[i];if(r&&add(rowItems(r),{stay:true})){added+=1;$('sfoot').innerHTML=stack.at(-1).foot();b.textContent='✓';b.classList.add('go');setTimeout(()=>{b.textContent='+';b.classList.remove('go')},900)}},
  open:(b,i)=>{const r=rows[i];if(r.food)return foodSheet(r.food);if(r.item){const f=findFood(r.item.ref);if(f)return foodSheet(f,{grams:r.item.g*(r.item.q||1)})}draft=copy(rowItems(r)).map(x=>({...x,q:x.q||1}));codeToSave=null;askKind='';review('')},
  edit:b=>{const e=day().entries.find(x=>x.id===b.dataset.id);if(!e)return;stack=[];const f=findFood(e.ref);f&&e.g?foodSheet(f,{grams:R(e.g*e.q*10)/10,entry:e}):entrySheet(e)},
  grams:b=>{sel.grams=+b.dataset.g;$('gr').value=sel.grams;drawLive()},
  step:b=>{sel.grams=Math.max(0,R((sel.grams+ +b.dataset.g)*10)/10);$('gr').value=sel.grams;drawLive()},
  qstep:b=>{$('eq').value=Math.max(.25,num($('eq').value,100)+ +b.dataset.g)},
  favsel:b=>{const item=sel.food?make(sel.food,sel.grams):sel.entry;b.textContent=toggleFav(item)?'★ Favoriet':'☆ Maak favoriet'},
  savesel:()=>{
    const m=+$('em').value;
    if(sel.food){
      if(!sel.grams)return toast('Vul een hoeveelheid in.');
      if(sel.entry){if(moveEntry({...clean(make(sel.food,sel.grams)),q:1,meal:m,id:sel.entry.id}))closeAll()}
      else{const inAdd=stack.length>1;if(add([make(sel.food,sel.grams)],{meal:m,stay:true})){meal=m;if(inAdd){added++;back()}else closeAll()}}
    }else{
      const e=sel.entry,n={...clean({...e,name:$('en').value.trim()||e.name,kcal:$('ek').value,p:$('ep').value,c:$('ec').value,f:$('ef').value}),q:num($('eq').value,100)||1,meal:m,id:e.id};
      if(moveEntry(n))closeAll();
    }
  },
  dup:()=>{const e=sel.entry;add([{...e}],{meal:e.meal})},
  delsel:()=>{const id=sel.entry.id;closeAll();removeEntry(id)},
  del:b=>removeEntry(b.dataset.id),
  copyprev:(b,i)=>add(day(shift(cur,-1)).entries.filter(e=>e.meal===i),{meal:i}),
  copyday:()=>show('Welke dag?',dayKeys().reverse().filter(k=>k!==cur&&day(k).entries.length).slice(0,14).map(k=>`<div class="item"><button class="name" data-act="useday" data-k="${k}"><span>${label(k)}</span><span class="dim">${esc(day(k).entries.map(e=>e.name).join(', '))}</span></button><b>${nl(total(day(k).entries).kcal)}</b></div>`).join('')),
  useday:b=>{const k=cur,d=day(k),before=copy(d);d.entries=[...d.entries,...day(b.dataset.k).entries.map(({plan,...e})=>({...e,id:uid(),...(k>today()?{plan:true}:{})}))];if(save('day-'+k,d)){closeAll();toast('Dag gekopieerd',()=>save('day-'+k,before))}},
  savemeal:(b,i)=>show('Vaste maaltijd',field('mn','Naam','text',`Mijn ${MEALS[i].toLowerCase()}`),`<button class="go" style="width:100%" data-act="mealsave" data-i="${i}">Bewaar</button>`),
  mealsave:(b,i)=>{const es=day().entries.filter(e=>e.meal===i),name=$('mn').value.trim()||MEALS[i];if(save('favs',{list:[{name,items:es.map(e=>({...clean(e),q:e.q}))},...favs().filter(f=>f.name!==name)].slice(0,60)})){closeAll();toast('Staat bij je favorieten')}},
  water:(b,i)=>{const d=day();d.water=Math.max(0,d.water+i);save('day-'+cur,d)},
  move:()=>{const d=day();show('Beweging',field('st','Stappen','numeric',d.steps||'')+field('sk','Verbrand met sport (kcal)','numeric',d.sport||''),'<button class="go" style="width:100%" data-act="movesave">Bewaar</button>')},
  movesave:()=>{const d=day();d.steps=R(num($('st').value,200000));d.sport=R(num($('sk').value,6000));if(save('day-'+cur,d))closeAll()},
  weigh:()=>show('Wegen',field('wk','Gewicht in kg')+`<label for="wd">Datum</label><input id="wd" type="date" value="${today()}" max="${today()}">`,'<button class="go" style="width:100%" data-act="wsave">Bewaar</button>',()=>$('wk').focus()),
  wsave:()=>{const kg=num($('wk').value,400),d=$('wd').value||today();if(kg<30)return toast('Vul je gewicht in kg in.');if(save('weights',{list:[...(doc('weights').list||[]).filter(v=>v.d!==d),{d,kg}].sort((a,b)=>a.d.localeCompare(b.d)).slice(-1000)}))closeAll()},
  target:()=>show('Doelgewicht',field('gw','Doelgewicht in kg','decimal',doc('profile').target||'')+'<p id="perr" class="danger" role="alert"></p>','<button class="go" style="width:100%" data-act="targetsave">Bewaar</button>'),
  targetsave:()=>{const g=doc('profile'),t=num($('gw').value,400);if(!g.cm)return $('perr').textContent='Stel eerst je doel in bij Ik, dan ken ik je lengte.';if(t/(g.cm/100)**2<18.5)return $('perr').textContent='Dat gewicht is te laag voor je lengte. Kies een hoger doel of overleg met je huisarts.';if(save('profile',{...g,target:t}))closeAll()},
  delweight:b=>{const before=copy(doc('weights'));if(save('weights',{list:before.list.filter(v=>v.d!==b.dataset.k)}))toast('Meting verwijderd',()=>save('weights',before))},
  opendag:b=>{cur=b.dataset.k;go('vandaag')},
  period:(b,i)=>{period=i;render()},
  theme:b=>{const v=b.dataset.k;document.documentElement.dataset.theme=v||HOST_THEME;save('prefs',{...doc('prefs'),theme:v})},
  onboard:onboarding,goal:onboarding,calc,
  skip:()=>{save('prefs',{...doc('prefs'),skipped:true});closeAll()},
  targets:()=>{const g={...goals(),...doc('profile')};show('Kcal en macro’s',field('tk','kcal per dag','numeric',g.kcal)+field('tp','Eiwit (g)','numeric',g.p)+field('tc','Koolhydraten (g)','numeric',g.c)+field('tf','Vet (g)','numeric',g.f),'<button class="go" style="width:100%" data-act="tsave">Bewaar</button>')},
  tsave:()=>{const g={...goals(),...doc('profile')},min=floorFor(g.sex),k=num($('tk').value,6000),kcal=Math.max(R(k),min);const o={...doc('profile'),kcal,p:R(num($('tp').value,400))||g.p,c:R(num($('tc').value,900))||g.c,f:R(num($('tf').value,300))||g.f,water:g.water||8};if(save('profile',o)){closeAll();toast(k<min?`Lager dan ${min} kcal stel ik niet in.`:'Doel bewaard')}},
  favlist:()=>show('Favorieten',()=>favs().map((f,i)=>`<div class="item"><span class="grow" style="padding:10px 0">${esc(f.name)}<br><span class="dim">${f.items.length} onderdeel(en) · ${nl(total(f.items).kcal)} kcal</span></span><button class="quiet" data-act="favdel" data-i="${i}" aria-label="Verwijder">✕</button></div>`).join('')||'<p class="dim">Nog geen favorieten.</p>'),
  favdel:(b,i)=>{const before=copy(doc('favs'));if(save('favs',{list:favs().filter((_,j)=>j!==i)})){paint();toast('Favoriet verwijderd',()=>{save('favs',before);paint()})}},
  ownlist:()=>show('Mijn producten',()=>(doc('own').list||[]).map((o,i)=>`<div class="item"><span class="grow" style="padding:10px 0">${esc(o.name)}<br><span class="dim">${esc(o.portion)} · ${nl(o.kcal)} kcal</span></span><button class="quiet" data-act="owndel" data-i="${i}" aria-label="Verwijder">✕</button></div>`).join('')||'<p class="dim">Nog niets. Maak een recept of voeg zelf een product toe.</p>'),
  owndel:(b,i)=>{const before=copy(doc('own'));if(save('own',{list:before.list.filter((_,j)=>j!==i)})){paint();toast('Product verwijderd',()=>{save('own',before);paint()})}},
  newrecipe:()=>{rec={name:'',portions:4,items:[]};recQ='';recipeSheet()},
  recadd:(b,i)=>{const f=rhits[i].food;rec.items.push({food:f,grams:f.ug});recQ='';$('rq').value='';drawRecipe()},
  recdel:(b,i)=>{rec.items.splice(i,1);drawRecipe()},
  recsave:()=>{if(!rec.name.trim())return toast('Geef je recept een naam.');if(!rec.items.length)return toast('Voeg minstens één ingrediënt toe.');const t=recSum();if(keepOwn({name:rec.name.trim(),portion:`1 portie van ${rec.portions}`,...t})){closeAll();toast('Recept bewaard bij Mijn producten')}},
  quick:quickSheet,
  quicksave:()=>{const k=num($('xk').value,6000);if(!k)return toast('Vul het aantal kcal in.');add([{name:$('xn').value.trim()||'Snel toegevoegd',portion:'1 keer',kcal:k,p:$('xp').value,c:$('xc').value,f:$('xf').value}])},
  ownform:()=>ownForm(query),
  ownsave:()=>{const name=$('on').value.trim();if(!name)return toast('Geef het product een naam.');const n=clean({name,brand:$('ob').value.trim(),portion:$('op').value,kcal:$('ok').value,p:$('oe').value,c:$('oc').value,f:$('of').value});if(keepOwn(n))add([n])},
  photo:()=>photoSheet('meal'),scan:()=>pick('code'),label:()=>pick('label'),
  codego:()=>{const c=$('codein').value.replace(/\D/g,'');if(c){stack.pop();found(c)}},
  type:typeSheet,
  estimate:()=>{said=$('said').value.trim();if(!said)return toast('Typ eerst wat je at.');stopMic();ask('De gebruiker at of dronk dit. Splits het in onderdelen en schat per onderdeel. Bij vage hoeveelheden neem je een gebruikelijke Nederlandse portie en noem je die. Invoer: '+JSON.stringify(said))},
  askq:()=>{codeToSave=null;askKind='';ask('Schat de voedingswaarde van één gebruikelijke portie van dit product (Nederland): '+JSON.stringify(query))},
  retry:()=>{const a=lastAsk;stack.pop();ask(...a)},
  mic:b=>{
    if(mic){stopMic();b.textContent='🎤 Spreek in';return}
    mic=dict;const off=[dict.onFinal(({text})=>{const s=$('said');if(s){s.value=(s.value+' '+text).trim();said=s.value}}),dict.onState(({state})=>{if(state==='idle'){b.textContent='🎤 Spreek in';mic=null;off.forEach(f=>typeof f==='function'&&f())}})];
    b.textContent='■ Stop';dict.start().catch(()=>{b.textContent='🎤 Spreek in';mic=null;toast('Inspreken lukt hier niet. Gebruik je toetsenbord.')});
  },
  q:(b,i)=>{draft[i].q=Math.max(.25,draft[i].q+ +b.dataset.g);drawDraft()},
  drop:(b,i)=>{draft.splice(i,1);draft.length?drawDraft():back()},
  extra:b=>{const f=PORT.find(v=>v.name===b.dataset.k);if(f){draft.push({...make(f,f.ug),q:1});drawDraft()}},
  confirm:()=>{
    const m=+$('em2').value;if(codeToSave&&draft[0]){save('codes',{map:{...(doc('codes').map||{}),[codeToSave]:clean(draft[0])}});keepOwn(draft[0]);codeToSave=null}
    if(add(draft,{meal:m}))said='';
  },
  undo:()=>{undo?.();undo=null;$('toast').style.display='none'},
  export:async()=>{
    const dl=window.claude?.use&&await claude.use('downloads');if(!dl)return toast('Downloaden kan hier niet.');
    const txt=s=>'"'+String(s).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"',out=['datum;maaltijd;naam;portie;aantal;kcal;eiwit;koolhydraten;vet'];
    dayKeys().forEach(k=>day(k).entries.forEach(e=>out.push([k,MEALS[e.meal],txt(e.name),txt(e.portion),e.q,R(e.kcal*e.q),R(e.p*e.q),R(e.c*e.q),R(e.f*e.q)].join(';'))));
    try{await dl.save({filename:'hap-dagboek.csv',data:'\ufeff'+out.join('\n')})}catch(e){toast('Download niet gelukt.')}
  },
  about:()=>show('Over Hap',`<h3>Productgegevens</h3><p>Nederlands Voedingsstoffenbestand, NEVO-online versie 2025/9.0, Rijksinstituut voor Volksgezondheid en Milieu (RIVM). Licentie: CC BY 4.0. De waarden per 100 g zijn niet aangepast. Afkortingen in namen zijn uitgeschreven; de oorspronkelijke naam staat bij het product. Het RIVM beveelt Hap niet aan en is niet aansprakelijk voor het gebruik.</p><h3>Afbeeldingen</h3><p>De productafbeeldingen komen uit Ingredient Atlas (CC0). Ze zijn met AI gemaakt en laten een soortgelijk product zien, niet per se precies dit product of merk.</p><h3>Eigen schattingen</h3><p>De portiegroottes, de korte portielijst en de schattingen van foto’s en tekst komen niet uit NEVO.</p><h3>Doel</h3><p>Het caloriedoel volgt de Mifflin-St Jeor-formule. Kijk naar je gewichtstrend over 2 à 3 weken en stel daarop bij. Hap is geen medisch advies.</p>`),
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  if(swiped){swiped=false;return}
  A[b.dataset.act]?.(b,+b.dataset.i);
});
let deb;
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='q'){query=t.value;limit=40;clearTimeout(deb);deb=setTimeout(drawResults,100)}
  else if(t.id==='gr'){sel.grams=num(t.value,5000);drawLive()}
  else if(t.id==='said')said=t.value;
  else if(t.dataset.dn!==undefined)draft[+t.dataset.dn].name=t.value;
  else if(t.dataset.dk!==undefined){const d=draft[+t.dataset.dk],v=num(t.value,6000),old=d.kcal*d.q;if(old&&v){for(const k of['p','c','f'])d[k]*=v/old}d.kcal=v/d.q;$('confirm').textContent=`Voeg toe · ${nl(total(draft).kcal)} kcal`}
  else if(t.id==='rn')rec.name=t.value;
  else if(t.id==='rp'){rec.portions=num(t.value,100)||1;recTotal()}
  else if(t.id==='rq'){recQ=t.value;drawRecipe()}
  else if(t.dataset.rec!==undefined){rec.items[+t.dataset.rec].grams=num(t.value,5000);recTotal()}
});
document.addEventListener('focusin',e=>{if(e.target.matches('input[inputmode]'))e.target.select()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetOpen())back();if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()});
/* veeg naar links om te verwijderen */
let sx=0,sy=0,row=null,swiped=false;
document.addEventListener('touchstart',e=>{swiped=false;row=e.target.closest('[data-swipe]');sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
document.addEventListener('touchmove',e=>{if(!row)return;const dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;if(Math.abs(dy)>Math.abs(dx))return;row.style.transform=`translateX(${Math.min(0,dx)}px)`},{passive:true});
let wx=null;
document.addEventListener('touchstart',e=>{wx=e.target.closest('.week')?e.touches[0].clientX:null},{passive:true});
document.addEventListener('touchend',e=>{if(wx===null)return;const dx=e.changedTouches[0].clientX-wx;wx=null;if(Math.abs(dx)>60){swiped=true;cur=shift(cur,dx<0?7:-7);render()}},{passive:true});
document.addEventListener('touchend',e=>{if(!row)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;row.style.transform='';if(dx<-110&&Math.abs(dy)<60){swiped=true;removeEntry(row.dataset.swipe)}row=null},{passive:true});
/* nieuwe dag als de app open blijft staan */
let seen=today();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==seen){if(cur===seen)cur=today();seen=today();if(!sheetOpen())render()}});

$('file').onchange=onFile;$('cam').onchange=onFile;$('csv').onchange=()=>importCsv($('csv').files[0]);
const h=location.hash.slice(1);if(['vandaag','inzicht','gewicht','ik'].includes(h))tab=h;
window.claude?.hot?.snapshot?.(()=>({said,cur,tab}));
const was=window.claude?.hot?.data;if(was){said=was.said||'';cur=was.cur||cur;tab=was.tab||tab}
