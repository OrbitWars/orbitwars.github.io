// Orbit – App: Menü, Konten, Online-Lobbys, Freunde, Clans, Rangliste
import * as E from './engine.js';
import {sfx,setSound,unlock} from './sfx.js';
import {emb,avStyle,EMBLEMS,BASE_EMBLEMS,emblemUnlocked} from './emblems.js';
import {level as arcLevel,CHAPTERS,INTRO,daily,dayKey} from './arcade.js';

const SB_URL='https://vvclndyoemrmyfbjzoez.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2Y2xuZHlvZW1ybXlmYmp6b2V6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NTk3NjEsImV4cCI6MjExMjMzNTc2MX0.2WbcyevyMOeb4ml24yn3opFPauR2vSnz44NcnAWsl60';
let sb=null;

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d=null){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const settings=Object.assign({bots:3,diff:1,planets:30,hold:60,map:0,mode:'training'},store.get('orbit.settings',{}));
if(!settings.h60){settings.hold=60;settings.h60=1;store.set('orbit.settings',settings)}
const prefs=Object.assign({vib:true,fx:true},store.get('orbit.prefs',{}));
E.opts.vib=prefs.vib;E.opts.fx=prefs.fx;
const saveSet=()=>store.set('orbit.settings',settings);
const AVCOL=['#62d2ff','#ff6a6a','#f2c86b','#a58bff','#5fe0a0','#ff8fc8','#ff9a5c','#4fe0d0','#d4e26a','#c8d0e6'];
const LEAGUES=[[0,'Bronze','#d39a6a'],[400,'Silber','#c9d2dc'],[800,'Gold','#ffc94a'],[1200,'Platin','#7ff0e0'],[1600,'Diamant','#8ab8ff'],[2000,'Champion','#ff7ad9']];
const league=t=>{let l=LEAGUES[0];for(const x of LEAGUES)if(t>=x[0])l=x;return l};
const EMOTES=['👍','😂','😡','😱','GG','🔥','💪','😎'];
const TROPHY='<svg viewBox="0 0 20 20"><path d="M6 3h8v3a4 4 0 0 1-8 0zM6 4H3.5a2.5 2.5 0 0 0 3 3M14 4h2.5a2.5 2.5 0 0 1-3 3M10 10v3M7 17h6l-1-4H8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

let me=null,auth=store.get('orbit.auth'),onlineSet=new Set(),friends=[],net=null,inbox=null,onlineCh=null;

/* ---------- Helfer ---------- */
async function rpc(fn,args={}){
  const {data,error}=await sb.rpc(fn,Object.assign({p:auth.id,t:auth.token},args));
  if(error)throw new Error(error.message||'Fehler');
  return data;
}
let ntT=null;
function notify(html,btn,cb,ms=4200,btn2,cb2){
  const n=$('ntoast');n.innerHTML=`<span>${html}</span>`+(btn2?`<button class="pill ghost" data-b="2">${esc(btn2)}</button>`:'')+(btn?`<button class="pill" data-b="1">${esc(btn)}</button>`:'');
  n.querySelectorAll('button').forEach(b=>b.onclick=()=>{n.classList.remove('on');(b.dataset.b==='1'?cb:cb2)&&(b.dataset.b==='1'?cb:cb2)()});
  n.classList.add('on');clearTimeout(ntT);ntT=setTimeout(()=>n.classList.remove('on'),ms);
  if(btn)sfx.notify();
}
const ERR={name_taken:'Der Name ist schon vergeben.',not_found:'Spieler nicht gefunden.',self:'Das bist du selbst.',in_clan:'Du bist schon in einem Clan.',full:'Der Clan ist voll.',login_failed:'Name oder Passwort falsch.',pw_short:'Passwort mit mindestens 6 Zeichen.'};
const errMsg=e=>{const m=String(e.message||e);for(const k in ERR)if(m.includes(k))return ERR[k];if(m.includes('duplicate')||m.includes('unique'))return 'Der Name ist schon vergeben.';return 'Das hat nicht geklappt. Versuch es nochmal.'};
function avatarStyle(el,color,_n,e){el.style.setProperty('--c',avStyle(color));el.classList.add('avx');el.innerHTML=emb(e)}

/* ---------- Sheet ---------- */
function openSheet(html,setup){
  $('sheetBody').innerHTML=html;$('sheet').classList.add('on');$('scrim').classList.add('on');
  if(setup)setup($('sheetBody'));
}
function closeSheet(){$('sheet').classList.remove('on');$('scrim').classList.remove('on')}
$('scrim').onclick=()=>{if(!sheetLocked)closeSheet()};
let sheetLocked=false;

/* ---------- Konto ---------- */
async function ensureAuth(){
  if(auth&&auth.id){
    const {data}=await sb.from('players').select('*').eq('id',auth.id).maybeSingle();
    if(data){me=data;rpc('touch').catch(()=>{});return true}
  }
  return false;
}
async function registerGuest(name){
  const r=await sb.rpc('guest_register',{p_name:name||''});
  if(r.error)throw r.error;
  auth={id:r.data.id,token:r.data.token};store.set('orbit.auth',auth);
  const {data}=await sb.from('players').select('*').eq('id',auth.id).single();me=data;
}
let started=false;
function afterAuth(){
  if(started||!me)return;started=true;
  renderMe();startPresence();loadFriends();arcSync();
  rpc('refund_stale').then(n=>{if(n>0){refreshMe();notify('Ein abgebrochenes Spiel wurde erstattet – dein Einsatz ist zurück.',null,null,5000)}}).catch(()=>{});
  setInterval(()=>{rpc('touch').catch(()=>{})},60000);
  const code=new URLSearchParams(location.search).get('r');
  if(code)enterRoom(code);
}
async function refreshMe(){const {data}=await sb.from('players').select('*').eq('id',auth.id).single();if(data){me=data;renderMe()}}
function renderMe(){
  if(!me)return;
  avatarStyle($('avB'),me.avatar_color,me.username,me.emblem);avatarStyle($('bigAv'),me.avatar_color,me.username,me.emblem);
  $('pName').textContent=me.username;$('pLv').textContent='LV '+me.level;$('pXp').style.width=(me.xp%100)+'%';
  $('pTrN').textContent=me.trophies;renderGala();
  const L=league(me.trophies);$('league').textContent=L[1]+'-Liga';$('league').style.color=L[2];
  if(document.activeElement!==$('nameIn'))$('nameIn').value=me.username;
  $('colors').innerHTML=AVCOL.map(c=>`<button style="background:${c}" data-c="${c}" class="${c===me.avatar_color?'on':''}" aria-label="Farbe"></button>`).join('');
  $('statGrid').innerHTML=[[me.wins,'Siege'],[me.losses,'Niederlagen'],[me.games,'Spiele'],[me.trophies,'Trophäen'],[me.best_trophies,'Rekord'],[me.level,'Level']].map(([v,l])=>`<div><b>${v|0}</b><span>${l}</span></div>`).join('');
  renderAcct();
}
function renderAcct(){
  const c=$('acctCard');
  if(me.secured)c.innerHTML=`<h3>Konto</h3><div class="acct"><p>Dein Konto ist gesichert. Auf einem anderen Gerät meldest du dich mit <b>${esc(me.username)}</b> und deinem Passwort an.</p><button class="pill ghost" id="loginOther">Mit anderem Konto anmelden</button></div>`;
  else c.innerHTML=`<h3>Konto sichern</h3><div class="acct"><p>Du spielst als Gast. Leg ein Passwort fest, damit Trophäen, Freunde und Clan nicht verloren gehen und du dich auf anderen Geräten anmelden kannst.</p><input class="field" id="pwIn" type="password" placeholder="Passwort (mind. 6 Zeichen)" autocomplete="new-password"><button class="pill" id="secB">Konto sichern</button><button class="pill ghost" id="loginOther">Ich habe schon ein Konto</button></div>`;
  const sbn=$('secB');if(sbn)sbn.onclick=async()=>{try{await rpc('secure_account',{p_password:$('pwIn').value});notify('Konto gesichert ✓');refreshMe()}catch(e){notify(errMsg(e))}};
  $('loginOther').onclick=()=>openSheet(`<h2>Anmelden</h2><p class="lead">Melde dich mit Spielername und Passwort an. Dieses Gerät wechselt dann zu diesem Konto.</p><input class="field" id="lgN" placeholder="Spielername" autocomplete="username"><input class="field" id="lgP" type="password" placeholder="Passwort" autocomplete="current-password"><button class="big" id="lgB">Anmelden</button>`,b=>{
    b.querySelector('#lgB').onclick=async()=>{const r=await sb.rpc('login',{p_name:b.querySelector('#lgN').value,p_password:b.querySelector('#lgP').value});if(r.error)return notify(errMsg(r.error));store.set('orbit.auth',{id:r.data.id,token:r.data.token});location.reload()};
  });
}
$('colors').onclick=async e=>{const b=e.target.closest('button');if(!b)return;try{me=await rpc('set_avatar',{p_color:b.dataset.c,p_emblem:me.emblem|0});renderMe();trackOnline()}catch(err){notify(errMsg(err))}};
$('nameIn').onchange=async()=>{const v=$('nameIn').value.trim();if(v===me.username)return;if(v.length<3)return notify('Name mit mindestens 3 Zeichen.');try{me=await rpc('update_profile',{p_name:v,p_color:null});renderMe();notify('Name geändert ✓')}catch(e){notify(errMsg(e));$('nameIn').value=me.username}};
$('optVib').checked=prefs.vib;$('optFx').checked=prefs.fx;
$('optVib').onchange=e=>{prefs.vib=E.opts.vib=e.target.checked;store.set('orbit.prefs',prefs)};
$('optFx').onchange=e=>{prefs.fx=E.opts.fx=e.target.checked;store.set('orbit.prefs',prefs)};
$('avB').onclick=()=>goTab('profil');
$('bigAv').onclick=()=>{if(!me)return;openSheet(`<h2>Emblem wählen</h2><p class="lead">Wird überall neben deinem Namen angezeigt.</p><div class="oemb" id="pEmb">${EMBLEMS.map((_,i)=>{const lk=!emblemUnlocked(i,arcLvl());return `<button class="${i===(me.emblem|0)?'on':''}${lk?' lk':''}" data-e="${i}" style="--c:${avStyle(me.avatar_color)}">${emb(i)}${lk?`<small>K${i-BASE_EMBLEMS+1}</small>`:''}</button>`}).join('')}</div><p class="lead" style="margin-top:12px">Weitere Embleme schaltest du im Arcade-Modus frei – eins pro Kapitel.</p><button class="big" id="pOk">Fertig</button>`,b=>{
  b.querySelector('#pEmb').onclick=async e=>{const x=e.target.closest('button');if(!x)return;if(x.classList.contains('lk')){notify('Schließe Kapitel '+(+x.dataset.e-BASE_EMBLEMS+1)+' im Arcade-Modus ab, um dieses Emblem freizuschalten.',null,null,3500);return}try{me=await rpc('set_avatar',{p_color:null,p_emblem:+x.dataset.e});renderMe();trackOnline();b.querySelectorAll('#pEmb button').forEach(y=>y.classList.toggle('on',y===x))}catch(err){notify(errMsg(err))}};
  b.querySelector('#pOk').onclick=closeSheet;})};

/* ---------- Tabs ---------- */
const TABS=['karten','arcade','sozial','kampf','rang','profil'];let tab='kampf';
function goTab(t){
  tab=t;const i=TABS.indexOf(t);
  TABS.forEach((n,j)=>{const p=$('pg-'+n);p.classList.toggle('off-l',j<i);p.classList.toggle('off-r',j>i)});
  document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  if(t==='karten')renderMaps();if(t==='arcade')renderArcade();if(t==='sozial')renderSocial();if(t==='rang')renderRank();if(t==='profil')refreshMe();
}
$('tabbar').onclick=e=>{const b=e.target.closest('button');if(b)goTab(b.dataset.t)};
{let sx=0,sy=0,st=0;const pg=$('pages');
 pg.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY;st=Date.now()},{passive:true});
 pg.addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Date.now()-st<500&&Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6){const i=TABS.indexOf(tab)+(dx<0?1:-1);if(i>=1&&i<TABS.length)goTab(TABS[i])}},{passive:true});}

/* ---------- Kampf-Seite ---------- */
const MODEINFO={
  training:['gegen Bots','Gegen 1–9 Bots üben. Ab Bot-Stärke Mittel gibt es Gala für jeden Sieg.'],
  quick:['Schnelles Spiel','Jeder gegen jeden mit Spielern online. Leere Plätze füllen Bots.'],
  ranked:['um Trophäen','1 gegen 1 um Trophäen: +30 bei Sieg, −20 bei Niederlage.'],
  teams:['3 gegen 3','Zwei Teams – haltet gemeinsam die Mehrheit.'],
  private:['Raum erstellen','Eigener Raum mit Code und Link – lade deine Freunde ein.']
};
function renderMode(){
  document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('on',b.dataset.m===settings.mode));
  $('fightS').textContent=MODEINFO[settings.mode][0];$('modeHint').textContent=MODEINFO[settings.mode][1];
}
$('modes').onclick=e=>{const b=e.target.closest('button');if(!b)return;settings.mode=b.dataset.m;saveSet();renderMode()};
function renderMapCard(){
  const mi=settings.map;$('mapName').textContent=mi<0?'Zufällig':E.MAPS[mi].n;$('mapDesc').textContent=mi<0?'Jedes Spiel eine andere Karte':E.MAPS[mi].d;
  requestAnimationFrame(()=>E.drawPreview($('mapPrev'),mi,settings.bots+1,settings.planets));
}
$('mapCard').onclick=()=>goTab('karten');
$('kBack').onclick=()=>goTab('kampf');
$('fightB').onclick=()=>{
  const m=settings.mode;
  if(m==='training')return startTraining();
  if(!me)return notify('Verbinde …');
  if(m==='private')return createPrivate();
  quickMatch(m);
};
$('setB').onclick=()=>openSettingsSheet();
$('codeB').onclick=()=>openSheet(`<h2>Raum beitreten</h2><p class="lead">Gib den 5-stelligen Code deines Freundes ein.</p><input class="codein" id="codeIn" maxlength="5" autocomplete="off" autocapitalize="characters"><button class="big" id="codeGo">Beitreten</button>`,b=>{
  const i=b.querySelector('#codeIn');setTimeout(()=>i.focus(),300);
  b.querySelector('#codeGo').onclick=()=>{const c=i.value.trim().toUpperCase();if(c.length===5){closeSheet();enterRoom(c)}};
});
$('lobbiesB').onclick=openLobbies;

function segHTML(k,vals,labels,cur){return `<div class="seg" data-k="${k}">${vals.map((v,i)=>`<button data-v="${v}" class="${v===cur?'on':''}">${labels[i]}</button>`).join('')}</div>`}
function openSettingsSheet(){
  openSheet(`<h2>Einstellungen</h2><p class="lead">Gilt für Training und eigene Räume.</p>
   <div class="lset">
    <div class="opt"><span>Gegner (Bots)</span><div class="step"><button data-st="-1">−</button><output id="sBots">${settings.bots}</output><button data-st="1">+</button></div></div>
    <div class="opt"><span>Schwierigkeit</span>${segHTML('diff',[0,1,2],['Leicht','Mittel','Schwer'],settings.diff)}</div>
    <div class="opt"><span>Planeten</span>${segHTML('planets',[30,45,60,80],['30','45','60','80'],settings.planets)}</div>
    <div class="opt"><span>Haltezeit</span>${segHTML('hold',[15,30,60,90],['15 s','30 s','60 s','90 s'],settings.hold)}</div>
   </div><button class="big" id="sOk">Fertig</button>`,b=>{
    b.querySelectorAll('.seg').forEach(s=>s.onclick=e=>{const x=e.target.closest('button');if(!x)return;settings[s.dataset.k]=+x.dataset.v;s.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===x));saveSet();renderMapCard()});
    b.querySelectorAll('[data-st]').forEach(x=>x.onclick=()=>{settings.bots=Math.max(1,Math.min(9,settings.bots+ +x.dataset.st));b.querySelector('#sBots').textContent=settings.bots;saveSet();renderMapCard()});
    b.querySelector('#sOk').onclick=closeSheet;
  });
}

/* ---------- Karten & Planeten ---------- */
let mapsDirty=true;
function renderMaps(){
  if(!mapsDirty)return;mapsDirty=false;
  const np=settings.bots+1,want=settings.planets,g=$('mg');
  g.style.setProperty('--ar',String(E.previewAspect(np,want)));
  g.innerHTML=[-1].concat(E.MAPS.map((_,i)=>i)).map(i=>`<button class="mc2${i===settings.map?' on':''}" data-m="${i}"><canvas></canvas><div><b>${i<0?'Zufällig':(i+1)+'. '+E.MAPS[i].n}</b><span>${i<0?'Jedes Spiel eine andere der 20 Karten.':E.MAPS[i].d}</span></div></button>`).join('');
  requestAnimationFrame(()=>{for(const b of g.querySelectorAll('.mc2'))E.drawPreview(b.querySelector('canvas'),+b.dataset.m,np,want)});
}
$('mg').onclick=e=>{const b=e.target.closest('.mc2');if(!b)return;settings.map=+b.dataset.m;saveSet();$('mg').querySelectorAll('.mc2').forEach(x=>x.classList.toggle('on',x===b));renderMapCard();notify('Karte: '+(settings.map<0?'Zufällig':E.MAPS[settings.map].n),null,null,1600)};
$('kartSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('kartSeg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));$('kMaps').hidden=b.dataset.v!=='maps';$('kPlanets').hidden=b.dataset.v!=='planets'};
(function planetCards(){
  const mx={dmg:2,hp:2,spd:1.2,prod:1.75};
  $('pgrid').innerHTML=Object.keys(E.TYPE).map(k=>{const T=E.TYPE[k];const bar=(l,v,m)=>`<div>${l}<span><i style="width:${Math.round(v/m*100)}%;background:${T.c1}"></i></span></div>`;
    return `<div class="pc glass"><div class="hd"><canvas data-k="${k}" width="104" height="104"></canvas><div><h3>${T.n}</h3><small>${T.special?'Arcade · nicht eroberbar':T.pts>1?'zählt doppelt':(k==='fort'?'Arcade · 1 Punkt':'1 Punkt')}</small></div></div><p>${T.d}</p>${T.special?'':`<div class="bars">${bar('Angriff',T.dmg,mx.dmg)}${bar('Abwehr',T.hp,mx.hp)}${bar('Tempo',T.spd,mx.spd)}${bar('Produktion',T.prod,mx.prod)}</div>`}</div>`}).join('');
  for(const c of document.querySelectorAll('.pc canvas')){const x=c.getContext('2d');x.setTransform(2,0,0,2,0,0);E.drawBody(x,{type:c.dataset.k,x:26,y:26,r:19})}
  $('sizesB').innerHTML=['s','m','l','x'].map(k=>`<tr><td>${E.SIZE[k].n}</td><td>${E.SIZE[k].cap}</td><td>${E.SIZE[k].prod.toFixed(2).replace('.',',')} /s</td></tr>`).join('');
})();

/* ---------- Online-Status & Einladungen ---------- */
function trackOnline(){if(onlineCh&&me)onlineCh.track({id:me.id,n:me.username,c:me.avatar_color,e:me.emblem}).catch(()=>{})}
function startPresence(){
  onlineCh=sb.channel('online',{config:{presence:{key:me.id}}});
  onlineCh.on('presence',{event:'sync'},()=>{onlineSet=new Set(Object.keys(onlineCh.presenceState()));if(tab==='sozial')renderFriendList()});
  onlineCh.subscribe(s=>{if(s==='SUBSCRIBED')trackOnline()});
  inbox=sb.channel('inbox:'+me.id);
  inbox.on('broadcast',{event:'invite'},({payload})=>{
    if(!payload||typeof payload.code!=='string')return;
    if(net)return;
    notify(`<b>${esc(payload.from)}</b> lädt dich ein`,'Beitreten',()=>enterRoom(payload.code),12000,'Später',null);
  });
  inbox.on('broadcast',{event:'friend'},({payload})=>{notify(`<b>${esc(payload&&payload.from)}</b> möchte dein Freund sein`,'Ansehen',()=>goTab('sozial'),7000);loadFriends()});
  inbox.subscribe();
}
function sendInbox(uid,event,payload){
  const c=sb.channel('inbox:'+uid);
  c.subscribe(s=>{if(s==='SUBSCRIBED'){c.send({type:'broadcast',event,payload});setTimeout(()=>sb.removeChannel(c),1500)}});
}

/* ---------- Freunde ---------- */
async function loadFriends(){
  const {data}=await sb.from('friendships').select('*').or(`a.eq.${me.id},b.eq.${me.id}`);
  const rows=data||[],ids=rows.map(r=>r.a===me.id?r.b:r.a);
  let ps=[];if(ids.length){const r=await sb.from('players').select('id,username,avatar_color,emblem,trophies,level').in('id',ids);ps=r.data||[]}
  friends=rows.map(r=>{const id=r.a===me.id?r.b:r.a;return{...(ps.find(p=>p.id===id)||{id,username:'?'}),status:r.status,incoming:r.status==='pending'&&r.requested_by!==me.id}});
  const inc=friends.filter(f=>f.incoming).length;$('socBadge').hidden=!inc;$('socBadge').textContent=inc;
}
function renderSocial(){loadFriends().then(()=>{renderFriendList();renderRecent()});if(!$('sClan').hidden)renderClan()}
function renderFriendList(){
  const inc=friends.filter(f=>f.incoming),acc=friends.filter(f=>f.status==='accepted'),out=friends.filter(f=>f.status==='pending'&&!f.incoming);
  $('reqList').innerHTML=inc.length?`<div class="sub">Anfragen</div><div class="list">${inc.map(f=>`<div class="row"><div class="av" data-pid="${f.id}" style="--c:${avStyle(f.avatar_color)}">${emb(f.emblem)}</div><div class="nm"><b>${esc(f.username)}</b><small>möchte dein Freund sein</small></div><button class="pill" data-acc="${f.id}">Annehmen</button><button class="pill red" data-dec="${f.id}">✕</button></div>`).join('')}</div>`:'';
  acc.sort((a,b)=>(onlineSet.has(b.id)?1:0)-(onlineSet.has(a.id)?1:0));
  $('friendList').innerHTML=(acc.length?`<div class="sub">Freunde · ${acc.filter(f=>onlineSet.has(f.id)).length} online</div>`:'')+acc.map(f=>`<div class="row"><div class="av" data-pid="${f.id}" style="--c:${avStyle(f.avatar_color)}">${emb(f.emblem)}${onlineSet.has(f.id)?'<i class="on"></i>':''}</div><div class="nm"><b>${esc(f.username)}</b><small>Level ${f.level|0} · ${onlineSet.has(f.id)?'online':'offline'}</small></div><span class="trn">${TROPHY}${f.trophies|0}</span>${onlineSet.has(f.id)?`<button class="pill" data-inv="${f.id}">Einladen</button>`:''}</div>`).join('')
   +(out.length?`<div class="sub">Gesendet</div>`+out.map(f=>`<div class="row"><div class="av" data-pid="${f.id}" style="--c:${avStyle(f.avatar_color)}">${emb(f.emblem)}</div><div class="nm"><b>${esc(f.username)}</b><small>wartet auf Antwort</small></div><button class="pill red" data-dec="${f.id}">Zurückziehen</button></div>`).join(''):'')
   +(!acc.length&&!out.length?'<div class="empty">Noch keine Freunde. Gib oben einen Spielernamen ein – deinen eigenen findest du im Profil.</div>':'');
}
document.addEventListener('click',async e=>{
  const a=e.target.closest('[data-acc]'),d=e.target.closest('[data-dec]'),inv=e.target.closest('[data-inv]');
  try{
    if(a){await rpc('friend_respond',{p_other:a.dataset.acc,p_accept:true});notify('Freund hinzugefügt ✓');renderSocial()}
    if(d){await rpc('friend_respond',{p_other:d.dataset.dec,p_accept:false});renderSocial()}
    if(inv)inviteFriend(inv.dataset.inv);
  }catch(err){notify(errMsg(err))}
});
$('addFriend').onsubmit=async e=>{e.preventDefault();const n=$('friendName').value.trim();if(!n)return;
  try{const st=await rpc('friend_request',{p_name:n});$('friendName').value='';notify(st==='accepted'?'Ihr seid jetzt Freunde ✓':'Anfrage gesendet ✓');
    const {data}=await sb.from('players').select('id').ilike('username',n).maybeSingle();if(data&&st==='pending')sendInbox(data.id,'friend',{from:me.username});renderSocial()}catch(err){notify(errMsg(err))}};
$('socSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('socSeg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));$('sFriends').hidden=b.dataset.v!=='friends';$('sClan').hidden=b.dataset.v!=='clan';if(b.dataset.v==='clan')renderClan()};
async function inviteFriend(uid){
  if(!net){await createPrivate();}
  if(!net)return;
  sendInbox(uid,'invite',{from:me.username,code:net.code});notify('Einladung gesendet ✓');
}

/* ---------- Clans ---------- */
let clanCh=null;
async function renderClan(){
  const box=$('sClan');
  await refreshMe();
  if(!me.clan_id){
    if(clanCh){sb.removeChannel(clanCh);clanCh=null}
    const {data:clans}=await sb.from('clans').select('*').order('created_at',{ascending:false}).limit(40);
    const {data:mem}=await sb.from('players').select('clan_id,trophies').not('clan_id','is',null).limit(2000);
    const agg={};for(const m of mem||[]){agg[m.clan_id]=agg[m.clan_id]||{n:0,t:0};agg[m.clan_id].n++;agg[m.clan_id].t+=m.trophies}
    const list=(clans||[]).map(c=>({...c,n:(agg[c.id]||{}).n||0,t:(agg[c.id]||{}).t||0})).sort((a,b)=>b.t-a.t);
    box.innerHTML=`<div class="card glass"><h3>Clan gründen</h3><div class="lset"><input class="field" id="cName" placeholder="Clan-Name" maxlength="20"><input class="field" id="cTag" placeholder="Kürzel (2–5 Zeichen)" maxlength="5"><input class="field" id="cDesc" placeholder="Beschreibung (optional)" maxlength="140"><button class="pill" id="cCreate">Gründen</button></div></div>
      <div class="sub">Clans</div><div class="list">${list.map(c=>`<div class="row"><div class="av" style="background:${esc(c.badge_color)}">${esc(c.tag)}</div><div class="nm"><b>${esc(c.name)}</b><small>${c.n}/50 Mitglieder${c.description?' · '+esc(c.description):''}</small></div><span class="trn">${TROPHY}${c.t}</span><button class="pill" data-join="${c.id}">Beitreten</button></div>`).join('')||'<div class="empty">Noch keine Clans – gründe den ersten!</div>'}</div>`;
    box.querySelector('#cCreate').onclick=async()=>{try{await rpc('clan_create',{p_name:box.querySelector('#cName').value,p_tag:box.querySelector('#cTag').value,p_desc:box.querySelector('#cDesc').value,p_color:me.avatar_color});notify('Clan gegründet ✓');renderClan()}catch(e){notify(errMsg(e))}};
    box.querySelectorAll('[data-join]').forEach(b=>b.onclick=async()=>{try{await rpc('clan_join',{p_clan:b.dataset.join});notify('Willkommen im Clan ✓');renderClan()}catch(e){notify(errMsg(e))}});
    return;
  }
  const [{data:clan},{data:members},{data:msgs}]=await Promise.all([
    sb.from('clans').select('*').eq('id',me.clan_id).single(),
    sb.from('players').select('id,username,avatar_color,emblem,trophies,level').eq('clan_id',me.clan_id).order('trophies',{ascending:false}),
    sb.from('clan_messages').select('*').eq('clan_id',me.clan_id).order('created_at',{ascending:false}).limit(50)]);
  const total=(members||[]).reduce((s,m)=>s+m.trophies,0);
  box.innerHTML=`<div class="card glass"><div class="clanhd"><div class="cbadge" style="background:${esc(clan.badge_color)}">${esc(clan.tag)}</div><div style="flex:1"><b>${esc(clan.name)}</b><small>${(members||[]).length}/50 Mitglieder · ${total} Trophäen</small></div><button class="pill red" id="cLeave">Verlassen</button></div>${clan.description?`<p class="lead" style="margin:10px 0 0;color:var(--mut)">${esc(clan.description)}</p>`:''}</div>
    <div class="card glass chatbox"><h3>Clan-Chat</h3><div class="msgs" id="cMsgs"></div><form class="addrow" id="cChat" style="padding:0"><input id="cIn" placeholder="Nachricht an den Clan…" maxlength="300" autocomplete="off"><button class="pill">Senden</button></form></div>
    <div class="sub">Mitglieder</div><div class="list">${(members||[]).map((m,i)=>`<div class="row${m.id===me.id?' me':''}"><span class="rk">${i+1}</span><div class="av" data-pid="${m.id}" style="--c:${avStyle(m.avatar_color)}">${emb(m.emblem)}${onlineSet.has(m.id)?'<i class="on"></i>':''}</div><div class="nm"><b>${esc(m.username)}${m.id===clan.owner_id?' · Anführer':''}</b><small>Level ${m.level}</small></div><span class="trn">${TROPHY}${m.trophies}</span></div>`).join('')}</div>`;
  const cm=box.querySelector('#cMsgs');
  const add=m=>{const d=document.createElement('div');d.className='msg'+(m.player_id===me.id?' me':'');const b=document.createElement('b');b.textContent=m.username;d.append(b,document.createTextNode(m.body));cm.append(d);cm.scrollTop=cm.scrollHeight};
  (msgs||[]).reverse().forEach(add);
  if(!(msgs||[]).length)cm.innerHTML='<div class="msg sys">Noch keine Nachrichten – sag Hallo!</div>';
  box.querySelector('#cChat').onsubmit=async e=>{e.preventDefault();const i=box.querySelector('#cIn'),v=i.value.trim();if(!v)return;i.value='';try{await rpc('clan_post',{p_body:v})}catch(err){notify(errMsg(err))}};
  box.querySelector('#cLeave').onclick=async()=>{try{await rpc('clan_leave');renderClan()}catch(e){notify(errMsg(e))}};
  if(clanCh)sb.removeChannel(clanCh);
  clanCh=sb.channel('clan:'+me.clan_id).on('postgres_changes',{event:'INSERT',schema:'public',table:'clan_messages',filter:'clan_id=eq.'+me.clan_id},({new:m})=>{const s=cm.querySelector('.sys');if(s)s.remove();add(m)}).subscribe();
}
document.addEventListener('click',()=>{},true);

/* ---------- Rangliste ---------- */
async function renderRank(){
  const L=league(me?me.trophies:0);
  $('leagues').innerHTML=LEAGUES.map(l=>`<div class="lg${l===L?' cur':''}"><b style="color:${l[2]}">${l[1]}</b>ab ${l[0]}</div>`).join('');
  const [{data},{count}]=await Promise.all([sb.from('players').select('id,username,avatar_color,emblem,trophies,level').order('trophies',{ascending:false}).order('wins',{ascending:false}).limit(50),
    sb.from('players').select('id',{count:'exact',head:true}).gt('trophies',me.trophies)]);
  const rows=(data||[]).map((p,i)=>`<div class="row${p.id===me.id?' me':''}"><span class="rk">${i+1}</span><div class="av" data-pid="${p.id}" style="--c:${avStyle(p.avatar_color)}">${emb(p.emblem)}</div><div class="nm"><b>${esc(p.username)}</b><small>${league(p.trophies)[1]} · Level ${p.level}</small></div><span class="trn">${TROPHY}${p.trophies}</span></div>`);
  if(!(data||[]).some(p=>p.id===me.id))rows.push(`<div class="sub">Dein Platz</div><div class="row me"><span class="rk">${(count||0)+1}</span><div class="av" data-pid="${me.id}" style="--c:${avStyle(me.avatar_color)}">${emb(me.emblem)}</div><div class="nm"><b>${esc(me.username)}</b><small>${L[1]}</small></div><span class="trn">${TROPHY}${me.trophies}</span></div>`);
  $('rankList').innerHTML=rows.join('');
}

/* ---------- Spiel: Training & Demo ---------- */
let gameKind=null;// 'training' | 'online'
function demo(){
  if(net&&net.started)return;
  E.start({role:'local',demo:true,map:Math.floor(Math.random()*E.MAPS.length),planets:24,hold:8,diff:1,players:[0,1,2,3].map(i=>({name:E.PNAME[i],bot:true})),me:-1});
}
function showGame(){$('menu').classList.remove('on');$('lobby').classList.remove('on');$('hud').classList.add('on');closeSheet()}
function showMenu(){$('hud').classList.remove('on');$('lobby').classList.remove('on');$('menu').classList.add('on');gameKind=null;demo();renderMe()}
function startTraining(){
  gameKind='training';
  const mi=settings.map<0?Math.floor(Math.random()*E.MAPS.length):settings.map;
  const players=[{name:me?me.username:'Du',bot:false}];for(let i=1;i<=settings.bots;i++)players.push({name:'Bot '+E.PNAME[i],bot:true});
  showGame();
  E.start({role:'local',map:mi,planets:settings.planets,hold:settings.hold,diff:settings.diff,players,me:0,mode:'training'});
  hint(store.get('orbit.tut')?'Karte: '+E.MAPS[mi].n:'Tippe deinen Planeten an – er ist mit „Du“ markiert',store.get('orbit.tut')?2500:5000);
}

/* ---------- HUD ---------- */
let toastT=null;
function hint(m,ms){const t=$('toast');clearTimeout(toastT);if(!m){t.classList.remove('on');return}t.textContent=m;t.classList.add('on');if(ms)toastT=setTimeout(()=>t.classList.remove('on'),ms)}
function onHud(h){
  if(!h)return;
  const tr=$('track');tr.querySelectorAll('span').forEach(e=>e.remove());
  for(const tm of h.teams){const s=document.createElement('span');s.style.width=(tm.pts/h.total*100)+'%';s.style.background=tm.col;tr.insertBefore(s,tr.lastElementChild)}
  const ch=$('chips');ch.textContent='';
  const g=document.createElement('span');g.innerHTML=`Ziel <b>${h.target}</b>`;ch.append(g);
  for(const tm of [...h.teams].sort((a,b)=>b.pts-a.pts)){const s=document.createElement('span');if(!tm.alive)s.style.opacity='.35';const i=document.createElement('i');i.style.background=tm.col;const b=document.createElement('b');b.textContent=tm.pts;s.append(i,b);if(tm.mine)s.style.color='#fff';ch.append(s)}
  const tt=h.limit?Math.max(0,h.limit-h.t):h.t,m=Math.floor(tt/60),s=Math.floor(tt%60);$('clock').textContent=(h.limit?'⏱ ':'')+m+':'+String(s).padStart(2,'0');$('clock').classList.toggle('warn',!!h.limit&&tt<30);
  renderAbil(h);
  const ho=$('hold');
  if(h.holdBy>=0&&h.hold>0){
    const left=Math.max(0,h.hold-h.holdT);
    $('holdT').textContent=h.holdMine?(h.teams.length&&gameTeams()?'Dein Team hält die Mehrheit':'Du hältst die Mehrheit'):h.holdName+' hält die Mehrheit – stopp ihn!';
    $('holdN').textContent=Math.ceil(left);
    const c=$('holdC');c.setAttribute('stroke',h.holdCol);c.setAttribute('stroke-dashoffset',String(94.2*(1-left/h.hold)));
    ho.style.borderColor=h.holdCol+'88';ho.classList.add('on');
  }else ho.classList.remove('on');
  $('selinfo').innerHTML=h.sel?`<b>${h.sel}</b> ausgewählt · Ziel antippen`:(h.meAlive?'Planet antippen oder Kreis ziehen':'Du bist raus – schau zu');
  $('emoB').hidden=!h.online;
}
const gameTeams=()=>{const G=E.state();return G&&G.teams};
$('allB').onclick=()=>E.selectAll();
$('clrB').onclick=()=>E.clearSel();
$('emopick').innerHTML=EMOTES.map(e=>`<button>${e}</button>`).join('');
$('emoB').onclick=()=>$('emopick').classList.toggle('on');
$('emopick').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('emopick').classList.remove('on');sendEmote(b.textContent)};
$('pauseB').onclick=()=>{
  if(gameKind==='training'||gameKind==='arcade'){E.setPaused(true);openSheet(`<h2>Pause</h2><p class="lead">Die Galaxie wartet auf dich.</p><button class="big" id="pRes">Weiterspielen</button><button class="big sec" id="pRe">Neu starten</button><button class="big sec" id="pQuit">Hauptmenü</button>`,b=>{
    b.querySelector('#pRes').onclick=()=>{closeSheet();E.setPaused(false)};
    b.querySelector('#pRe').onclick=()=>{closeSheet();gameKind==='arcade'?startArcade(curArc):startTraining()};
    b.querySelector('#pQuit').onclick=()=>{closeSheet();const a=gameKind==='arcade';showMenu();if(a)goTab('arcade')};
  })}
  else openSheet(`<h2>Online-Spiel</h2><p class="lead">Online läuft das Spiel weiter. Wenn du gehst, übernimmt ein Bot deinen Platz.</p><button class="big" id="pRes">Weiterspielen</button><button class="big sec" id="pQuit">Spiel verlassen</button>`,b=>{
    b.querySelector('#pRes').onclick=closeSheet;
    b.querySelector('#pQuit').onclick=()=>{closeSheet();leaveRoom();showMenu()};
  });
};
$('scrim').addEventListener('click',()=>{if((gameKind==='training'||gameKind==='arcade')&&E.state()&&!E.state().over)E.setPaused(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(gameKind==='training'||gameKind==='arcade')&&E.state()&&!E.state().over){$('pauseB').click()}});
addEventListener('keydown',e=>{
  const G=E.state();if(!G||G.demo||e.target.tagName==='INPUT')return;
  if(e.key==='Escape')E.clearSel();else if(e.key==='a'||e.key==='A')E.selectAll();else if(e.key===' '){e.preventDefault();$('pauseB').click()}else if(e.key==='0')E.zoomFit();
});

async function onEnd(r){
  if(gameKind==='arcade')return arcEnd(r);
  const G=E.state();
  let delta=null;const before=me?{xp:me.xp,level:me.level}:null;
  const tDiff=G?G.diff|0:0,tBots=G?G.players.length-1:0;let tEarn=null,tCap=false;
  if(me&&G&&!G.demo&&G.me>=0){
    try{
      if(r.mode==='ranked'){const d=await rpc('record_ranked',{p_won:r.won,p_room:net?net.code:''});delta=d.delta}
      else await rpc('record_game',{p_won:r.won});
    }catch(e){}
    if(gameKind==='training'&&r.won&&tDiff>=1){try{const x=await rpc('training_win',{p_diff:tDiff,p_bots:tBots});tEarn=x.earned;tCap=x.earned<(tDiff===2?120:60)*tBots}catch(e){}}
    await refreshMe();
  }
  const after=me?{xp:me.xp,level:me.level}:null;
  const win=r.won,col=win?'#46c8ff':'#ff5d73';
  const m=Math.floor(r.t/60),s=Math.floor(r.t%60);
  const online=gameKind==='online';
  const potCfg=online&&net&&net.cfg&&net.cfg.pot,paid=!!(net&&net.paid),gB=net&&net.gBefore!=null?net.gBefore:(me?me.gala|0:0),isHost=!!(net&&net.isHost);
  const galaP=potCfg&&me?(async()=>{
    try{
      if(isHost){const w=G.players.filter(p=>p.team===r.winTeam&&p.uid&&!p.bot).map(p=>p.uid);await rpc('settle_pot',{p_pot:potCfg.id,p_winners:w});await refreshMe()}
      else{const mid=paid?gB-potCfg.stake:gB;for(let i=0;i<6;i++){await new Promise(z=>setTimeout(z,1500));await refreshMe();if((me.gala|0)!==mid)break}}
    }catch(e){}
    return{d:(me.gala|0)-gB,paid,pot:potCfg.stake*potCfg.n};
  })():null;
  setTimeout(()=>{
    sheetLocked=true;
    openSheet(`<div class="endt"><svg class="endbadge" viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" fill="${col}" opacity=".14"/><circle cx="42" cy="42" r="26" fill="${col}" opacity=".9"/><ellipse cx="42" cy="42" rx="40" ry="13" fill="none" stroke="${col}" stroke-width="2.5" transform="rotate(-20 42 42)"/>${win?'<path d="M30 43l8 8 16-17" fill="none" stroke="#06202c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>':'<path d="M33 33l18 18M51 33L33 51" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'}</svg>
      <h2>${win?'Sieg!':'Niederlage'}</h2><p>${win?(r.teams?'Dein Team hat die Galaxie erobert.':'Die Galaxie gehört dir.'):(r.winners.length?esc(r.winners.join(', '))+' '+(r.winners.length>1?'haben':'hat')+' gewonnen.':'Niemand hat überlebt.')}</p>
      ${delta!=null?`<div class="delta ${delta>0?'up':'dn'}">${TROPHY.replace('<svg','<svg width="18" height="18"')}${delta>0?'+':''}${delta}</div>`:''}
      ${galaP?`<div class="gdelta" id="eGala"><span class="spin"></span>Pott wird ausgezahlt …</div>`:''}
      ${tEarn!=null?(tEarn>0?`<div class="gdelta up">${GICO}<b>+${fmtG(tEarn)}</b><span>${tCap?'Tageslimit erreicht':'Gala verdient'}</span></div>`:`<div class="gdelta">${GICO}<span>Tageslimit für Gala erreicht – morgen geht's weiter</span></div>`):''}
      ${gameKind==='training'&&r.won&&tDiff===0&&me?`<div class="gdelta">${GICO}<span>Stell die Bots auf Mittel oder Schwer, um Gala zu verdienen</span></div>`:''}
      <div class="sg"><div><b>${m}:${String(s).padStart(2,'0')}</b><span>Spielzeit</span></div><div><b>${r.st.cap}</b><span>Eroberungen</span></div><div><b>${r.st.peak}</b><span>max. Flotte</span></div></div>
      ${after?`<div class="xpend"><div class="xph"><span>Level <b id="eLv">${before?before.level:after.level}</b></span><span>${win?'+20':'+5'} XP</span></div><div class="xpt"><i id="eXp" style="width:${before?before.xp%100:0}%"></i></div></div>`:''}</div>
      ${online&&net&&net.room&&net.room.mode==='private'?'<button class="big" id="eLobby">Zurück zur Lobby</button>':`<button class="big gold" id="eAgain">Nochmal</button>`}
      <button class="big sec" id="eMenu">Hauptmenü</button>`,b=>{
      const ag=b.querySelector('#eAgain'),lb=b.querySelector('#eLobby');
      if(ag)ag.onclick=()=>{sheetLocked=false;closeSheet();if(online){leaveRoom();quickMatch(r.mode)}else startTraining()};
      if(lb)lb.onclick=()=>{sheetLocked=false;closeSheet();backToLobby()};
      b.querySelector('#eMenu').onclick=()=>{sheetLocked=false;closeSheet();if(online)leaveRoom();showMenu()};
      if(galaP)galaP.then(g=>{const el=b.querySelector('#eGala');if(!el)return;
        if(!g.paid){el.innerHTML=`${GICO}<span>Ohne Einsatz gespielt</span>`;return}
        el.className='gdelta '+(g.d>0?'up':g.d<0?'dn':'');
        el.innerHTML=`${GICO}<b>${g.d>0?'+':''}${fmtG(g.d)}</b><span>${g.d>0?'Pott gewonnen!':g.d<0?'Einsatz verloren':'Einsatz zurück'}</span>`;
        if(g.d>0)sfx.levelup();});
      if(after&&before){setTimeout(()=>{const x=b.querySelector('#eXp');if(!x)return;
        if(after.level>before.level){x.style.width='100%';setTimeout(()=>{b.querySelector('#eLv').textContent=after.level;x.style.transition='none';x.style.width='0%';requestAnimationFrame(()=>{x.style.transition='';x.style.width=(after.xp%100)+'%'});sfx.levelup();notify('Level '+after.level+' erreicht! 🎖️',null,null,3000)},700)}
        else x.style.width=(after.xp%100)+'%'},450)}
    });
    win?sfx.win():sfx.lose();
  },700);
}

/* ---------- Gala Credits ---------- */
const fmtG=n=>Number(n||0).toLocaleString('de-DE');
const GICO='<svg viewBox="0 0 20 20" class="gico"><circle cx="10" cy="10" r="7" fill="url(#gg)"/><ellipse cx="10" cy="10" rx="9.4" ry="3" fill="none" stroke="#ffe39a" stroke-width="1.1" transform="rotate(-24 10 10)" opacity=".9"/><path d="M12.4 7.6a3.1 3.1 0 1 0 .3 3.4h-2.4" fill="none" stroke="#6b3f05" stroke-width="1.5" stroke-linecap="round"/></svg>';
const galaFree=()=>!!me&&(me.gala_day?String(me.gala_day).slice(0,10):null)!==dayKey();
const STAKE_PUBLIC=1000,STAKES=[0,100,500,1000,5000];
function renderGala(){if(!me)return;$('pGalaN').textContent=fmtG(me.gala);$('galaBadge').hidden=!galaFree()}
function galaSheet(){
  if(!me)return;
  openSheet(`<div class="gsh"><div class="gbig">${GICO}</div><small>Dein Guthaben</small><h2>${fmtG(me.gala)} <span>Gala</span></h2></div>
    <button class="big ${galaFree()?'gold2':'sec'}" id="gClaim" ${galaFree()?'':'disabled'}>${galaFree()?'Tägliche Belohnung: +1.000 abholen':'Belohnung abgeholt – morgen wieder'}</button>
    <div class="card glass gcard"><h3>So funktioniert's</h3><ol class="how">
      <li><b>Einsatz</b> – In Online-Spielen zahlt jeder Spieler den Einsatz in den Pott: 1.000 Gala im Schnellen Spiel, Team und Ranked, im eigenen Raum legt der Host den Einsatz fest.</li>
      <li><b>Gewinner bekommt alles</b> – Wer gewinnt, kassiert den kompletten Pott. Im Team wird er unter den Gewinnern geteilt.</li>
      <li><b>Bots zahlen nichts</b> – Gewinnt ein Bot, bekommt jeder seinen Einsatz zurück.</li>
      <li><b>Verdienen</b> – Arcade-Level beim ersten Mal: 110 bis 2.200 Gala (Bosse doppelt). Tägliche Herausforderung: 500. Training-Siege ab Bot-Stärke Mittel: 60 pro Bot, auf Schwer 120.</li>
      <li><b>Tageslimit</b> – Training und Arcade-Wiederholungen bringen bis zu 3.000 Gala pro Tag.</li>
      <li><b>Gratis</b> – Jeden Tag gibt es 1.000 Gala geschenkt.</li></ol>
      <p class="gnote">Gala Credits sind reines Spielgeld. Man kann sie nicht kaufen und nicht auszahlen.</p></div>`,b=>{
    b.querySelector('#gClaim').onclick=async e=>{if(!galaFree())return;e.target.disabled=true;try{me=await rpc('claim_gala');renderMe();sfx.levelup();notify('+1.000 Gala abgeholt!',null,null,2500);closeSheet()}catch(err){e.target.disabled=false;notify(errMsg(err))}};
  });
}
$('pGala').onclick=galaSheet;

/* ---------- Arcade ---------- */
const arc=Object.assign({lvl:0,daily:null,streak:0,seen:{}},store.get('orbit.arc',{}));
const saveArc=()=>store.set('orbit.arc',arc);
function arcLvl(){return Math.max(arc.lvl|0,me?me.arcade_level|0:0)}
let arcChap=null,curArc=null;
const DIFFN=['Leicht','Normal','Schwer'];
const LOCK='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/></svg>';
const CHECK='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 10.5 3.2 3.2L15 7"/></svg>';
const CROWN='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18 2 7l5.5 4.5L12 4l4.5 7.5L22 7l-1 11z"/><rect x="3" y="19.5" width="18" height="2" rx="1"/></svg>';
const ABI={boost:['Boost','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M5 10l7-7 7 7"/><path d="M5 16l7-7 7 7" opacity=".5"/></svg>'],
  shield:['Schild','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2.8 19.5 6v5.6c0 4.6-3.2 8.3-7.5 9.6-4.3-1.3-7.5-5-7.5-9.6V6z"/></svg>'],
  rocket:['Rakete','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5c3.2 2.4 4.5 6 4 10.5l-2 3h-4l-2-3C7.5 8.5 8.8 4.9 12 2.5z"/><circle cx="12" cy="9" r="1.6"/><path d="M10 19.5h4M11 22h2"/></svg>']};
function streakNow(){
  const today=dayKey(),yest=dayKey(new Date(Date.now()-864e5));
  const last=me&&me.daily_last?String(me.daily_last).slice(0,10):arc.daily,n=me&&me.daily_last?me.daily_streak|0:arc.streak|0;
  return {done:last===today,n:last===today||last===yest?n:0};
}
function renderArcBadge(){$('arcBadge').hidden=streakNow().done}
function renderArcade(){
  const L=arcLvl();
  $('aLvl').textContent=Math.min(100,L+1);
  if(arcChap==null)arcChap=Math.min(9,Math.floor(L/10));
  const st=streakNow(),D=daily();
  $('dailyCard').classList.toggle('done',st.done);
  $('dailyCard').innerHTML=`<span class="dic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>${st.done?'<path d="m9 15 2 2 4-4" stroke-width="2.2"/>':''}</svg></span><span class="dtx"><small>Tägliche Herausforderung</small><b>${esc(D.goal)}</b><em>${st.done?'Geschafft – morgen wartet eine neue':'+50 XP · Schwer · '+(D.bots.length)+' Gegner'}</em></span><span class="dstk"><b>${st.n}</b><small>Serie</small></span>`;
  $('chaps').innerHTML=CHAPTERS.map((C,c)=>{const lk=L<c*10,dn=L>=(c+1)*10;return `<button class="${c===arcChap?'on':''}${lk?' lk':''}${dn?' dn':''}" data-c="${c}" style="--cc:${C.col}">${lk?LOCK:dn?CHECK:c+1}</button>`}).join('');
  const C=CHAPTERS[arcChap],c=arcChap,done=Math.max(0,Math.min(10,L-c*10)),locked=L<c*10,eu=L>=(c+1)*10;
  $('cBan').style.setProperty('--cc',C.col);
  $('cBan').innerHTML=`<div class="cbt"><small>Kapitel ${c+1}</small><h3>${esc(C.n)}</h3><p>${esc(C.d)}</p><div class="cbp"><i style="width:${done*10}%"></i></div><span class="cbn">${locked?'Gesperrt – schließe Kapitel '+c+' ab':done+' / 10 Level'}</span></div><div class="crw${eu?' on':''}"><div class="av avx" style="--c:${eu?C.col:'#3a4152'}">${emb(BASE_EMBLEMS+c)}</div><small>${eu?'Freigeschaltet':'Belohnung'}</small></div>`;
  // Level-Pfad: unten Level 1, oben der Boss
  const P=$('aPath'),W=P.clientWidth||Math.min(488,innerWidth-32),step=96,Hh=step*10+40;
  const pos=[];for(let i=0;i<10;i++){const y=50+i*step,x=W/2+Math.sin(i*1.05+.4)*W*.27;pos.push([x,y])}
  let d='';pos.forEach(([x,y],i)=>{if(!i){d+=`M${x} ${y}`;return}const [px,py]=pos[i-1],my=(py+y)/2;d+=` C${px} ${my},${x} ${my},${x} ${y}`});
  let dd='';const k=Math.min(done,9);pos.slice(0,k+1).forEach(([x,y],i)=>{if(!i){dd+=`M${x} ${y}`;return}const [px,py]=pos[i-1],my=(py+y)/2;dd+=` C${px} ${my},${x} ${my},${x} ${y}`});
  P.style.height=Hh+'px';P.style.setProperty('--cc',C.col);
  P.innerHTML=`<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}"><path d="${d}" class="pl0"/>${done>0?`<path d="${dd}" class="pl1"/>`:''}</svg>`+pos.map(([x,y],i)=>{
    const n=c*10+i+1,st=n<=L?'dn':n===L+1?'cur':'lk',boss=i===9;
    return `<button class="nd ${st}${boss?' boss':''}" data-n="${n}" style="left:${x}px;top:${y}px">${boss?`<span class="bi">${CROWN}</span>`:''}<span class="nn">${st==='lk'?LOCK:st==='dn'&&!boss?CHECK:n}</span>${st==='cur'?'<em>Spielen</em>':''}</button>`}).join('');
  if(!locked&&done<10){const cur=P.querySelector('.nd.cur');if(cur&&tab==='arcade')requestAnimationFrame(()=>{const pg=$('pg-arcade'),t=cur.offsetTop+P.offsetTop-pg.clientHeight*.6;if(pg.scrollTop===0&&t>0)pg.scrollTo({top:t,behavior:'smooth'})})}
  renderArcBadge();
}
$('chaps').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('lk')){notify('Schließe zuerst Kapitel '+(+b.dataset.c)+' ab.',null,null,2200);return}arcChap=+b.dataset.c;renderArcade();$('pg-arcade').scrollTop=0};
$('aPath').onclick=e=>{const b=e.target.closest('.nd');if(!b)return;if(b.classList.contains('lk')){notify('Schaffe erst Level '+(+b.dataset.n-1)+'.',null,null,2000);return}openLevel(arcLevel(+b.dataset.n))};
$('dailyCard').onclick=()=>openLevel(daily());
function ruleChips(d){
  const a=d.arc,ch=[];
  ch.push(['Gegner',d.bots.length]);ch.push(['Planeten',d.planets]);ch.push(['Stufe',DIFFN[d.diff]]);
  if(a.fog)ch.push(['Nebel','an']);if(a.holes)ch.push(['Schwarze Löcher',a.holes]);if(a.forts)ch.push(['Festungen',a.forts]);if(a.worms)ch.push(['Wurmlöcher',a.worms*2]);
  if(a.meteors)ch.push(['Meteoriten','alle '+a.meteors+' s']);if(a.limit)ch.push(['Zeitlimit',Math.floor(a.limit/60)+':'+String(a.limit%60).padStart(2,'0')]);
  return ch.map(([k,v])=>`<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('');
}
const arcReward=d=>d.daily?500:(100+d.n*10)*(d.n%10===0?2:1);
function openLevel(d){
  const C=d.chapter,B=d.bots.find(b=>b.boss);
  const firstClear=d.daily?!streakNow().done:d.n>arcLvl(),rw=firstClear?arcReward(d):50;
  const title=d.daily?'Tägliche Herausforderung':B&&!d.daily?esc(B.name):'Level '+d.n;
  const sub=d.daily?new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}):'Kapitel '+(d.c+1)+' · '+esc(C.n)+(B?' · Boss':'');
  const intro=d.intro.map(k=>INTRO[k]?`<div class="lvnew"><span>Neu</span><b>${esc(INTRO[k][0])}</b><p>${esc(INTRO[k][1])}</p></div>`:'').join('');
  const ab=d.arc.abil.length?`<div class="lvab">${d.arc.abil.map(k=>`<span>${ABI[k][1]}${ABI[k][0]}</span>`).join('')}</div>`:'';
  openSheet(`<div class="lvh" style="--cc:${C?C.col:'#ffc94d'}"><small>${sub}</small><h2>${title}</h2><p class="lead">${esc(d.goal)}</p></div>
    ${B?`<div class="bossc"><span>${CROWN}</span><div><b>${esc(B.name)}</b><p>${esc(B.boss.d)}</p></div></div>`:''}
    <div class="lvch">${ruleChips(d)}</div><div class="gpot lvrw">${GICO}Belohnung <b>+${fmtG(d.daily&&!firstClear?0:rw)} Gala</b>${firstClear?'':d.daily?' · heute schon geholt':' · Wiederholung'}</div>${intro}${ab?'<div class="lbl" style="margin:14px 2px 8px">Deine Booster</div>'+ab:''}
    <button class="big" id="lvGo">${d.daily&&streakNow().done?'Nochmal spielen':'Spielen'}</button>`,b=>{b.querySelector('#lvGo').onclick=()=>{closeSheet();startArcade(d)}});
}
function startArcade(d){
  gameKind='arcade';curArc=d;
  const bots=[...d.bots].sort((a,b)=>(a.team===0)-(b.team===0));
  const players=[{name:me?me.username:'Du',bot:false,team:0}].concat(bots.map(b=>({name:b.name,bot:true,team:b.team,boss:b.boss||null})));
  showGame();
  E.start({role:'local',map:d.map,planets:d.planets,hold:d.hold,diff:d.diff,players,me:0,mode:'arcade',teams:d.teams,arc:d.arc,seed:d.seed});
  hint((d.daily?'Tägliche Herausforderung':'Level '+d.n)+' · '+d.goal,3200);
}
let abilSig='';
function renderAbil(h){
  const el=$('abil');if(!h.abil||!h.abil.length){if(abilSig){el.innerHTML='';abilSig=''}return}
  const sig=h.abil.map(a=>a.k).join();
  if(sig!==abilSig){abilSig=sig;el.innerHTML=h.abil.map(a=>`<button class="ab glass" data-k="${a.k}" aria-label="${ABI[a.k][0]}">${ABI[a.k][1]}<i></i><small></small></button>`).join('')}
  for(const a of h.abil){const b=el.querySelector(`[data-k="${a.k}"]`);if(!b)continue;
    const cd=a.cd>0,act=a.act>0||(a.k==='rocket'&&h.aim==='rocket');
    b.classList.toggle('cd',cd);b.classList.toggle('act',act);
    b.querySelector('i').style.setProperty('--p',cd?(a.cd/a.max*100)+'%':'0%');
    b.querySelector('small').textContent=a.act>0?Math.ceil(a.act):cd?Math.ceil(a.cd):ABI[a.k][0];}
}
$('abil').onclick=e=>{const b=e.target.closest('.ab');if(!b)return;const k=b.dataset.k;
  if(E.ability(k)){if(k==='rocket'){const G=E.state();hint(G&&G.aim?'Tippe auf einen gegnerischen Planeten':'Rakete abgebrochen',G&&G.aim?3000:1200)}else hint(k==='boost'?'Boost! 8 Sekunden dreifache Produktion':'Schild aktiv – 8 Sekunden unverwundbar',2200)}
  else sfx.tap()};
async function arcSync(){
  if(!me)return;let cur=me.arcade_level|0;
  while(cur<(arc.lvl|0)&&cur<100){try{me=await rpc('arcade_win',{p_level:cur+1});cur=me.arcade_level|0}catch(e){break}}
  if(cur>arc.lvl){arc.lvl=cur;saveArc()}
  renderMe();renderArcBadge();
}
async function arcEnd(r){
  const d=curArc,win=r.won,before=me?me.level:0,L0=arcLvl(),g0=me?me.gala|0:0;
  let first=false,chapDone=false,xp=0,streak=null;
  if(win){
    if(d.daily){
      const st=streakNow();
      if(!st.done){xp=50;arc.streak=st.n+1;arc.daily=d.daily;saveArc();streak=arc.streak;
        if(me){try{me=await rpc('daily_win');streak=me.daily_streak}catch(e){}}}
    }else{
      first=d.n>L0;xp=first?25:8;arc.lvl=Math.max(arc.lvl|0,d.n);saveArc();chapDone=first&&d.n%10===0;
      if(me){try{me=await rpc('arcade_win',{p_level:d.n})}catch(e){}}
    }
    if(me)renderMe();
  }
  const lvUp=me&&me.level>before,gEarn=me?(me.gala|0)-g0:0;
  const col=win?(d.chapter?d.chapter.col:'#ffc94d'):'#ff5d73';
  const m=Math.floor(r.t/60),s=Math.floor(r.t%60);
  const TIPS=['Erobere zuerst nahe, kleine Planeten – sie füllen sich schnell.','Halte Truppen auf deinen Planeten zur Verteidigung zurück.','Kristalle und Sonnen zählen doppelt – sie entscheiden das Spiel.','Greife an, wenn der Gegner gerade woanders kämpft.','Nutze deine Booster im richtigen Moment – z. B. Schild bei einer Angriffswelle.'];
  const title=win?(d.daily?'Herausforderung geschafft!':chapDone?'Kapitel geschafft!':d.boss?'Boss besiegt!':'Level geschafft!'):(r.reason==='time'?'Zeit abgelaufen':'Knapp daneben');
  if(!d.arc.abil.length)TIPS.pop();
  const lead=win?(d.daily?'Deine Serie: '+(streak??streakNow().n)+' '+((streak??0)===1?'Tag':'Tage')+' in Folge.':chapDone?'Du hast „'+esc(d.chapter.n)+'“ gemeistert.':first?'Weiter geht’s – das nächste Level wartet.':'Wiederholt – stark!'):esc(TIPS[Math.floor(Math.random()*TIPS.length)]);
  const next=!d.daily&&win&&d.n<100?arcLevel(d.n+1):null;
  setTimeout(()=>{
    sheetLocked=true;
    openSheet(`<div class="endt arcend" style="--cc:${col}">
      ${chapDone?`<div class="unl"><div class="bigav avx" style="--c:${d.chapter.col}">${emb(BASE_EMBLEMS+d.c)}</div><small>Neues Emblem freigeschaltet</small></div>`:`<svg class="endbadge" viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" fill="${col}" opacity=".14"/><circle cx="42" cy="42" r="26" fill="${col}" opacity=".9"/><ellipse cx="42" cy="42" rx="40" ry="13" fill="none" stroke="${col}" stroke-width="2.5" transform="rotate(-20 42 42)"/>${win?'<path d="M30 43l8 8 16-17" fill="none" stroke="#06202c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>':'<path d="M33 33l18 18M51 33L33 51" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'}</svg>`}
      <h2>${title}</h2><p>${lead}</p>
      ${win&&me?(gEarn>0?`<div class="gdelta up">${GICO}<b>+${fmtG(gEarn)}</b><span>Gala verdient</span></div>`:`<div class="gdelta">${GICO}<span>${d.daily?'Gala gibt es nur beim ersten Sieg am Tag':'Tageslimit für Gala erreicht'}</span></div>`):''}
      <div class="sg"><div><b>${d.daily?'Tag':d.n}</b><span>${d.daily?'Herausforderung':'Level'}</span></div><div><b>${m}:${String(s).padStart(2,'0')}</b><span>Spielzeit</span></div><div><b>${xp?'+'+xp:'–'}</b><span>XP</span></div></div></div>
      ${next?`<button class="big" id="aNext">Weiter: ${next.boss?'Boss':'Level '+next.n}</button>`:win?'':`<button class="big" id="aAgain">Nochmal</button>`}
      ${win&&!next?`<button class="big" id="aAgain">Nochmal spielen</button>`:''}
      <button class="big sec" id="aMap">Zur Kapitel-Karte</button>`,b=>{
      const n=b.querySelector('#aNext'),a=b.querySelector('#aAgain');
      if(n)n.onclick=()=>{sheetLocked=false;closeSheet();if(next.c!==d.c)arcChap=next.c;openLevelAfter(next)};
      if(a)a.onclick=()=>{sheetLocked=false;closeSheet();startArcade(d)};
      b.querySelector('#aMap').onclick=()=>{sheetLocked=false;closeSheet();showMenu();if(next&&next.c!==d.c)arcChap=next.c;goTab('arcade')};
    });
    win?sfx.win():sfx.lose();
    if(lvUp)setTimeout(()=>{sfx.levelup();notify('Level '+me.level+' erreicht! 🎖️',null,null,3000)},900);
    if(chapDone)setTimeout(()=>sfx.levelup(),500);
  },700);
}
function openLevelAfter(d){if(d.intro.length||d.boss){showMenu();goTab('arcade');setTimeout(()=>openLevel(d),350)}else startArcade(d)}

/* ---------- Online: Lobby ---------- */
const QUICK={quick:{max:6,wait:25,label:'Schnelles Spiel'},teams:{max:6,wait:30,label:'Team 3 gegen 3'},ranked:{max:2,wait:0,label:'Ranked 1 gegen 1'},private:{max:10,wait:0,label:'Privater Raum'}};
const defaultRoomSettings=mode=>mode==='private'?{map:settings.map,planets:settings.planets,hold:settings.hold,diff:settings.diff,bots:Math.min(settings.bots,9),stake:1000}:{map:-1,planets:30,hold:60,diff:1,bots:0};

async function quickMatch(mode){
  if(net)leaveRoom();
  if(me&&(me.gala|0)<STAKE_PUBLIC){notify('Du brauchst 1.000 Gala für ein Online-Spiel.'+(galaFree()?' Hol dir deine tägliche Belohnung!':' Morgen gibt es neue Gala gratis – bis dahin: Arcade oder eigener Raum ohne Einsatz.'),galaFree()?'Abholen':null,galaSheet,6000);return}
  notify('<span class="spin"></span>Suche Spiel …',null,null,3000);
  try{
    const since=new Date(Date.now()-90e3).toISOString();
    const {data}=await sb.from('rooms').select('*').eq('status','lobby').eq('is_public',true).eq('mode',mode).gt('updated_at',since).order('created_at').limit(20);
    let cand=(data||[]).filter(r=>r.player_count<r.max_players&&r.host_id!==me.id);
    if(mode==='ranked')cand.sort((a,b)=>Math.abs(a.avg_trophies-me.trophies)-Math.abs(b.avg_trophies-me.trophies));
    if(cand.length)return enterRoom(cand[0].code);
    const code=await rpc('create_room',{p_mode:mode,p_public:true,p_settings:defaultRoomSettings(mode),p_max:QUICK[mode].max});
    enterRoom(code);
  }catch(e){notify(errMsg(e))}
}
async function createPrivate(){
  if(net)leaveRoom();
  try{const code=await rpc('create_room',{p_mode:'private',p_public:false,p_settings:defaultRoomSettings('private'),p_max:10});await enterRoom(code)}catch(e){notify(errMsg(e))}
}
async function openLobbies(){
  openSheet(`<h2>Offene Lobbys</h2><p class="lead">Öffentliche Räume, die gerade auf Spieler warten.</p><div class="list" id="lbList"><div class="empty"><span class="spin"></span>Lade …</div></div><button class="big sec" id="lbNew">Eigenen Raum erstellen</button>`,async b=>{
    b.querySelector('#lbNew').onclick=()=>{closeSheet();createPrivate()};
    const since=new Date(Date.now()-90e3).toISOString();
    const {data}=await sb.from('rooms').select('*').eq('status','lobby').eq('is_public',true).gt('updated_at',since).order('created_at',{ascending:false}).limit(30);
    const list=(data||[]).filter(r=>r.player_count<r.max_players);
    const ML={quick:'Jeder gegen jeden',teams:'Team',ranked:'Ranked',private:'Raum'};
    b.querySelector('#lbList').innerHTML=list.map(r=>`<div class="row"><div class="av" style="background:#46c8ff">${esc(r.host_name[0])}</div><div class="nm"><b>${esc(r.host_name)}</b><small>${ML[r.mode]||r.mode} · ${r.player_count}/${r.max_players} Spieler</small></div><button class="pill" data-room="${esc(r.code)}">Beitreten</button></div>`).join('')||'<div class="empty">Gerade keine offenen Lobbys. Starte ein Schnelles Spiel oder erstelle einen Raum.</div>';
    b.querySelectorAll('[data-room]').forEach(x=>x.onclick=()=>{closeSheet();enterRoom(x.dataset.room)});
  });
}

async function enterRoom(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
  if(net)leaveRoom();
  const {data:room}=await sb.from('rooms').select('*').eq('code',code).maybeSingle();
  if(!room)return notify('Raum '+esc(code)+' nicht gefunden.');
  const isHost=room.host_id===me.id;
  net={code,room,isHost,members:[],started:false,cfg:null,settings:room.settings||{},countEnd:0,timers:[],hostSeen:Date.now(),chat:[]};
  const ch=sb.channel('room:'+code,{config:{presence:{key:me.id},broadcast:{self:false,ack:false}}});
  net.ch=ch;
  ch.on('presence',{event:'sync'},onPresence);
  ch.on('broadcast',{event:'chat'},({payload})=>addChat(payload));
  ch.on('broadcast',{event:'lset'},({payload})=>{if(!net.isHost&&payload&&typeof payload==='object'){net.settings=payload;renderLobby()}});
  ch.on('broadcast',{event:'count'},({payload})=>{if(!net.isHost){net.countEnd=payload&&payload.left>0?Date.now()+payload.left:0;renderLobby()}});
  ch.on('broadcast',{event:'start'},({payload})=>{if(!net.isHost)clientStart(payload)});
  ch.on('broadcast',{event:'cfg'},({payload})=>{if(!net.isHost&&payload&&payload.to===me.id)clientStart(payload)});
  ch.on('broadcast',{event:'snap'},({payload})=>{if(!net.isHost&&net.started){net.hostSeen=Date.now();E.applySnap(payload)}});
  ch.on('broadcast',{event:'cmd'},({payload})=>{if(net.isHost&&net.started&&payload&&net.cfg){const slot=net.cfg.players.findIndex(p=>p.uid===payload.uid);if(slot>=0)E.command(slot,payload.c)}});
  ch.on('broadcast',{event:'emote'},({payload})=>{if(payload&&EMOTES.includes(payload.e))E.showEmote(payload.slot,payload.e)});
  ch.on('broadcast',{event:'lobby'},()=>{if(!net.isHost)backToLobby(true)});
  ch.on('broadcast',{event:'close'},()=>{if(!net.isHost){notify('Der Host hat den Raum geschlossen.');leaveRoom();showMenu()}});
  ch.subscribe(st=>{if(st==='SUBSCRIBED')ch.track({id:me.id,n:me.username,c:me.avatar_color,e:me.emblem,tr:me.trophies,g:me.gala|0,at:Date.now()})});
  if(room.status==='playing'&&!isHost){notify('<span class="spin"></span>Spiel läuft – verbinde neu …',null,null,4000)}
  showLobby();
  if(isHost){
    net.timers.push(setInterval(()=>{if(net&&net.isHost&&!net.started)rpc('update_room',{p_code:code,p_status:null,p_count:net.members.length,p_settings:null,p_public:null}).catch(()=>{})},20000));
    const q=QUICK[room.mode];if(q&&q.wait&&room.status==='lobby'){net.countEnd=Date.now()+q.wait*1000;broadcastCount()}
  }
  net.timers.push(setInterval(lobbyTick,500));
  history.replaceState(null,'','?r='+code);
}
function leaveRoom(){
  if(!net)return;
  const n=net;net=null;
  n.timers.forEach(clearInterval);
  if(n.isHost){try{n.ch.send({type:'broadcast',event:'close',payload:{}})}catch(e){}rpc('close_room',{p_code:n.code}).catch(()=>{})}
  setTimeout(()=>sb.removeChannel(n.ch),300);
  history.replaceState(null,'',location.pathname);
}
function onPresence(){
  if(!net)return;
  const st=net.ch.presenceState(),prev=new Set(net.members.map(m=>m.id));
  net.members=Object.values(st).map(a=>a[0]).filter(m=>m&&m.id).sort((a,b)=>a.at-b.at);
  const now=new Set(net.members.map(m=>m.id));
  if(now.has(net.room.host_id))net.hostSeen=Date.now();
  if(net.isHost){
    rpc('update_room',{p_code:net.code,p_status:null,p_count:net.members.length,p_settings:null,p_public:null}).catch(()=>{});
    if(net.started&&net.cfg){
      net.cfg.players.forEach((p,i)=>{
        if(!p.uid||p.uid===me.id)return;
        if(prev.has(p.uid)&&!now.has(p.uid)){E.setBot(i,true);sysChat(p.name+' hat das Spiel verlassen – ein Bot übernimmt.')}
        if(!prev.has(p.uid)&&now.has(p.uid)){E.setBot(i,false);net.ch.send({type:'broadcast',event:'cfg',payload:{...net.cfg,to:p.uid}})}
      });
    }
    const q=QUICK[net.room.mode];
    if(!net.started&&net.countEnd)broadcastCount();
    if(!net.started&&q){
      if(net.members.length>=q.max){net.countEnd=Math.min(net.countEnd||Infinity,Date.now()+(net.room.mode==='ranked'?4000:3000));broadcastCount()}
    }
  }
  renderLobby();
}
function broadcastCount(){if(net&&net.isHost)net.ch.send({type:'broadcast',event:'count',payload:{left:net.countEnd?net.countEnd-Date.now():0}})}
function lobbyTick(){
  if(!net)return;
  if(!net.started){
    net.tick=(net.tick||0)+1;if(net.isHost&&net.countEnd&&net.tick%4===0)broadcastCount();
    if(net.isHost&&net.countEnd&&Date.now()>=net.countEnd){
      const minHumans=net.room.mode==='ranked'?2:1;
      if(net.members.length>=minHumans)hostStart();else net.countEnd=0;
    }
    renderLobbyStatus();
  }else if(!net.isHost&&Date.now()-net.hostSeen>8000&&E.state()&&!E.state().over){
    notify('Verbindung zum Host verloren.');leaveRoom();showMenu();
  }
}
function showLobby(){$('menu').classList.remove('on');$('hud').classList.remove('on');$('lobby').classList.add('on');renderLobby()}
function backToLobby(fromHost){
  if(!net)return showMenu();
  net.started=false;net.cfg=null;gameKind=null;
  if(net.isHost&&!fromHost){rpc('update_room',{p_code:net.code,p_status:'lobby',p_count:net.members.length,p_settings:null,p_public:null}).catch(()=>{});net.ch.send({type:'broadcast',event:'lobby',payload:{}})}
  demo();showLobby();
}
function renderLobby(){
  if(!net)return;
  const r=net.room,q=QUICK[r.mode],S=net.settings;
  $('lMode').textContent=r.mode==='private'?(r.is_public?'Öffentlicher Raum':'Privater Raum'):'Online';
  $('lTitle').textContent=q.label;
  $('lCode').textContent=net.code;
  const teams=r.mode==='teams';
  const slots=net.members.slice(0,q.max).map((m,i)=>`<div class="slot${teams?' t'+(i%2):''}" data-pid="${esc(m.id)}"><div class="av" style="--c:${avStyle(m.c)}">${emb(m.e)}</div><div class="nm"><b>${esc(m.n)}${m.id===me.id?' (du)':''}</b><small>${m.id===r.host_id?'Host · ':''}${TROPHY.replace('<svg','<svg width="11" height="11" style="vertical-align:-1px"')} ${m.tr|0} · <span class="${(m.g|0)<roomStake()?'glow':''}">${fmtG(m.g)} Gala</span></small></div></div>`);
  const free=Math.max(0,(r.mode==='private'?Math.min(10,net.members.length+ (S.bots|0)):q.max)-net.members.length);
  for(let i=0;i<Math.min(free,8);i++)slots.push(`<div class="slot emptys">${r.mode==='ranked'?'Warte auf Gegner …':r.mode==='private'?'Bot':'Frei – sonst Bot'}</div>`);
  $('slots').innerHTML=slots.join('');
  // Einstellungen
  const host=net.isHost&&r.mode==='private';
  const mapOpts=[-1].concat(E.MAPS.map((_,i)=>i)).map(i=>`<option value="${i}" ${i===S.map?'selected':''}>${i<0?'Zufällig':(i+1)+'. '+E.MAPS[i].n}</option>`).join('');
  $('lSet').innerHTML=r.mode==='private'?`<h3>Einstellungen${host?'':' <small style="color:var(--mut);font:500 12px Inter">(legt der Host fest)</small>'}</h3><div class="lset">
    <div class="opt"><span>Einsatz</span>${segHTML('stake',STAKES,['0','100','500','1.000','5.000'],roomStake()).replace('class="seg"',`class="seg" ${host?'':'aria-disabled="true"'}`)}</div>
    <div class="opt"><span>Karte</span><select class="selbox" id="lsMap" ${host?'':'disabled'}>${mapOpts}</select></div>
    <div class="opt"><span>Bots dazu</span><div class="step" ${host?'':'style="pointer-events:none;opacity:.8"'}><button data-ls="-1">−</button><output>${S.bots|0}</output><button data-ls="1">+</button></div></div>
    <div class="opt"><span>Planeten</span>${segHTML('planets',[30,45,60,80],['30','45','60','80'],S.planets).replace('class="seg"',`class="seg" ${host?'':'aria-disabled="true"'}`)}</div>
    <div class="opt"><span>Haltezeit</span>${segHTML('hold',[15,30,60,90],['15','30','60','90 s'],S.hold).replace('class="seg"',`class="seg" ${host?'':'aria-disabled="true"'}`)}</div>
    <div class="opt"><span>Bot-Stärke</span>${segHTML('diff',[0,1,2],['Leicht','Mittel','Schwer'],S.diff).replace('class="seg"',`class="seg" ${host?'':'aria-disabled="true"'}`)}</div>
    ${host?`<label class="tog"><span>In Lobby-Liste anzeigen</span><input type="checkbox" id="lsPub" ${r.is_public?'checked':''}><i></i></label>`:''}
  </div>`:`<h3>Regeln</h3><p class="gpot">${GICO}Einsatz <b>1.000 Gala</b> · Gewinner bekommt den Pott</p><p style="margin:0;color:var(--mut);font-size:14px">${r.mode==='ranked'?'1 gegen 1, zufällige Karte, 30 Planeten, 60 s Haltezeit. Sieg +30 🏆, Niederlage −20.':r.mode==='teams'?'3 gegen 3 auf einer zufälligen Karte. Freie Plätze übernehmen Bots. Ihr gewinnt gemeinsam.':'Bis zu 6 Spieler, zufällige Karte, 30 Planeten. Freie Plätze übernehmen Bots.'}</p>`;
  if(host){
    const push=()=>{saveRoomSettings();renderLobby()};
    $('lsMap').onchange=e=>{S.map=+e.target.value;push()};
    $('lSet').querySelectorAll('[data-ls]').forEach(b=>b.onclick=()=>{S.bots=Math.max(0,Math.min(10-net.members.length,(S.bots|0)+ +b.dataset.ls));push()});
    $('lSet').querySelectorAll('.seg').forEach(s=>s.onclick=e=>{const x=e.target.closest('button');if(!x)return;S[s.dataset.k]=+x.dataset.v;push()});
    const pub=$('lsPub');if(pub)pub.onchange=()=>{r.is_public=pub.checked;rpc('update_room',{p_code:net.code,p_status:null,p_count:null,p_settings:null,p_public:pub.checked}).catch(()=>{})};
  }
  $('startB').hidden=!(net.isHost&&r.mode==='private');
  $('inviteB').hidden=r.mode==='ranked';
  renderLobbyStatus();
}
function roomStake(){if(!net)return 0;if(net.room.mode!=='private')return STAKE_PUBLIC;const v=net.settings.stake;return STAKES.includes(v)?v:1000}
function saveRoomSettings(){if(!net||!net.isHost)return;net.ch.send({type:'broadcast',event:'lset',payload:net.settings});rpc('update_room',{p_code:net.code,p_status:null,p_count:null,p_settings:net.settings,p_public:null}).catch(()=>{})}
function renderLobbyStatus(){
  if(!net)return;
  const r=net.room,n=net.members.length,left=net.countEnd?Math.max(0,Math.ceil((net.countEnd-Date.now())/1000)):0,el=$('lStatus');
  if(r.status==='playing'&&!net.isHost&&!net.started){el.innerHTML='<span class="spin"></span>Spiel läuft gerade<small>Wenn du dabei warst, steigst du gleich wieder ein.</small>';return}
  const st=roomStake(),pot=st?` · Pott ${fmtG(st*n)} Gala`:'';
  if(r.mode==='private')el.innerHTML=net.isHost?`${n} Spieler im Raum${pot}<small>Teile den Code oder Link – dann „Starten“.</small>`:`<span class="spin"></span>Warte auf den Host<small>${esc(r.host_name)} startet das Spiel.</small>`;
  else if(r.mode==='ranked')el.innerHTML=n<2?'<span class="spin"></span>Suche Gegner …<small>Gegner mit ähnlich vielen Trophäen werden bevorzugt.</small>':`Gegner gefunden!<small>Start in ${left} s</small>`;
  else el.innerHTML=left?`Start in ${left} s<small>${n} von ${QUICK[r.mode].max} Spielern – freie Plätze übernehmen Bots.</small>`:`<span class="spin"></span>Gleich geht's los …`;
}
$('codeChip').onclick=async()=>{
  if(!net)return;const url=location.origin+location.pathname+'?r='+net.code;
  try{if(navigator.share){await navigator.share({title:'OrbitWars',text:'Spiel mit mir OrbitWars! Code: '+net.code,url});return}}catch(e){}
  try{await navigator.clipboard.writeText(url);notify('Link kopiert ✓ – schick ihn deinen Freunden.',null,null,2500)}catch(e){notify('Code: <b>'+net.code+'</b>')}
};
$('leaveB').onclick=()=>{leaveRoom();showMenu()};
$('startB').onclick=()=>{if(net&&net.isHost)hostStart()};
$('inviteB').onclick=async()=>{
  await loadFriends();
  const on=friends.filter(f=>f.status==='accepted'&&onlineSet.has(f.id));
  openSheet(`<h2>Freunde einladen</h2><p class="lead">Online-Freunde bekommen sofort eine Einladung. Allen anderen schickst du den Link.</p><div class="list">${on.map(f=>`<div class="row"><div class="av" data-pid="${f.id}" style="--c:${avStyle(f.avatar_color)}">${emb(f.emblem)}<i class="on"></i></div><div class="nm"><b>${esc(f.username)}</b><small>online</small></div><button class="pill" data-inv="${f.id}">Einladen</button></div>`).join('')||'<div class="empty">Gerade ist kein Freund online.</div>'}</div><button class="big sec" id="shareL">Link teilen</button>`,b=>{b.querySelector('#shareL').onclick=()=>{closeSheet();$('codeChip').click()}});
};
function addChat(p){
  if(!p||typeof p.text!=='string')return;
  const box=$('msgs'),d=document.createElement('div');d.className='msg'+(p.id===me.id?' me':'')+(p.sys?' sys':'');
  if(!p.sys){const b=document.createElement('b');b.textContent=p.n;d.append(b)}
  d.append(document.createTextNode(p.text.slice(0,160)));box.append(d);box.scrollTop=box.scrollHeight;
  while(box.children.length>60)box.firstChild.remove();
}
function sysChat(t){addChat({sys:1,text:t})}
$('chatF').onsubmit=e=>{e.preventDefault();const v=$('chatIn').value.trim();if(!v||!net)return;$('chatIn').value='';const p={id:me.id,n:me.username,text:v};addChat(p);net.ch.send({type:'broadcast',event:'chat',payload:p})};

/* ---------- Online: Spiel ---------- */
async function hostStart(){
  if(!net||net.started||net.starting)return;net.starting=true;
  let pot=null;const stake=roomStake();
  if(stake){const uids=net.members.slice(0,QUICK[net.room.mode].max).map(m=>m.id);try{const id=await rpc('create_pot',{p_code:net.code,p_stake:stake,p_players:uids});if(id)pot={id,stake,n:uids.length}}catch(e){console.warn('pot',e)}}
  if(!net){return}net.starting=false;
  const r=net.room,S=net.settings,q=QUICK[r.mode];
  const humans=net.members.slice(0,q.max);
  const players=humans.map((m,i)=>({name:m.n,bot:false,uid:m.id,team:i%2}));
  let total=players.length;
  if(r.mode==='private')total=Math.min(10,players.length+(S.bots|0));
  else if(r.mode==='quick')total=6;
  else if(r.mode==='teams')total=Math.max(4,Math.ceil(players.length/2)*2,6);
  let bi=1;while(players.length<total){players.push({name:'Bot '+E.PNAME[players.length%10],bot:true,team:players.length%2});bi++}
  if(players.length<2)players.push({name:'Bot Rot',bot:true,team:1});
  const mi=S.map>=0?S.map:Math.floor(Math.random()*E.MAPS.length);
  const {WW,WH}=E.worldDims(players.length,S.planets||30,cvW(),cvH(),false);
  const cfg={map:mi,planets:S.planets||30,hold:S.hold??60,diff:S.diff??1,teams:r.mode==='teams',mode:r.mode,WW,WH,players,pot};
  net.cfg=cfg;net.started=true;gameKind='online';rememberPlayers(players);
  net.ch.send({type:'broadcast',event:'start',payload:cfg});
  rpc('update_room',{p_code:net.code,p_status:'playing',p_count:humans.length,p_settings:null,p_public:null}).catch(()=>{});
  showGame();
  E.start({...cfg,role:'host',me:players.findIndex(p=>p.uid===me.id)});
  hint('Du spielst '+E.PNAME[Math.max(0,players.findIndex(p=>p.uid===me.id))]+' · Karte: '+E.MAPS[mi].n,3500);
  payPot(cfg);
}
async function payPot(cfg){
  if(!net)return;net.gBefore=me?me.gala|0:0;net.paid=false;
  if(!cfg.pot||!me)return;
  try{me=await rpc('pay_pot',{p_pot:cfg.pot.id});net.paid=true;renderGala();setTimeout(()=>hint(`Pott: ${fmtG(cfg.pot.stake*cfg.pot.n)} Gala – der Gewinner kassiert alles`,3000),3700)}
  catch(e){setTimeout(()=>hint(String(e.message).includes('gala_low')?'Nicht genug Gala – du spielst ohne Einsatz mit':'Einsatz konnte nicht gezahlt werden',3200),3700)}
}
function clientStart(cfg){
  if(!net||!cfg||!Array.isArray(cfg.players))return;
  const slot=cfg.players.findIndex(p=>p.uid===me.id);
  net.cfg=cfg;net.started=true;net.hostSeen=Date.now();gameKind='online';rememberPlayers(cfg.players);
  showGame();
  E.start({...cfg,role:'client',me:slot});
  hint(slot<0?'Du schaust zu':'Du spielst '+E.PNAME[slot]+' · Karte: '+E.MAPS[cfg.map].n,3500);
  if(slot>=0&&!(net.paid&&net.potId===(cfg.pot&&cfg.pot.id))){net.potId=cfg.pot&&cfg.pot.id;payPot(cfg)}
}
const cvW=()=>$('cv').clientWidth||390,cvH=()=>$('cv').clientHeight||760;
function sendEmote(e){
  const G=E.state();if(!G||!net||G.me<0)return;
  E.showEmote(G.me,e);net.ch.send({type:'broadcast',event:'emote',payload:{slot:G.me,e}});
}


/* ---------- Start & Anmeldung ---------- */
function bootDone(){const b=$('boot');if(!b||b.classList.contains('gone'))return;b.classList.add('gone');setTimeout(()=>b.remove(),900)}
let onbName='',onbColor=AVCOL[0],onbEmb=0,nameOk=true,nameT=null;
function showOnboarding(offline){
  const o=$('onb');o.classList.add('on');
  if(me){onbName=me.username;onbColor=me.avatar_color;onbEmb=me.emblem|0}
  onbStep('welcome',offline);
}
function onbStep(s,offline){
  const o=$('onbBody');
  if(s==='welcome'){
    o.innerHTML=`<div class="ow"><div class="omark"><svg viewBox="0 0 120 120"><defs><radialGradient id="og" cx=".32" cy=".3"><stop offset="0" stop-color="#e8f8ff"/><stop offset=".55" stop-color="#62d2ff"/><stop offset="1" stop-color="#0d3a5c"/></radialGradient></defs><ellipse cx="60" cy="60" rx="54" ry="17" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1.2" transform="rotate(-18 60 60)"/><circle cx="60" cy="60" r="27" fill="url(#og)"/><circle class="moon" cx="108" cy="44" r="4" fill="#fff"/></svg></div>
      <h1 class="owt">ORBIT<em>WARS</em></h1><p class="ows">Besiedle Planeten. Führe deine Flotte. Erobere die Galaxie.</p></div>
      <div class="oact"><button class="obig" id="oGo">Loslegen</button>${offline?'':'<button class="olink" id="oLogin">Ich habe schon ein Konto</button>'}</div>`;
    $('oGo').onclick=()=>{unlock();sfx.select();onbStep('profile',offline)};
    const l=$('oLogin');if(l)l.onclick=()=>{unlock();loginSheet()};
  }
  if(s==='profile'){
    o.innerHTML=`<div class="ohead"><span class="lbl">Schritt 1 von 2</span><h2>Wer bist du, Kommandant?</h2><p>Dein Name und Emblem sehen alle Mitspieler.</p></div>
      <div class="oprev"><div class="avx big" id="oAv"></div><b id="oNm"></b></div>
      <label class="ofield"><span class="lbl">Spielername</span><input id="oName" maxlength="16" autocomplete="off" placeholder="z. B. Nova"><small id="oHint"></small></label>
      <div><span class="lbl">Emblem</span><div class="oemb" id="oEmb"></div></div>
      <div><span class="lbl">Farbe</span><div class="colors" id="oCol"></div></div>
      <div class="oact"><button class="obig" id="oNext">Weiter</button></div>`;
    const paint=()=>{avatarStyle($('oAv'),onbColor,'',onbEmb);$('oNm').textContent=onbName||'Dein Name';
      $('oEmb').innerHTML=EMBLEMS.slice(0,BASE_EMBLEMS).map((_,i)=>`<button class="${i===onbEmb?'on':''}" data-e="${i}" style="--c:${onbColor}">${emb(i)}</button>`).join('');
      $('oCol').innerHTML=AVCOL.map(c=>`<button style="background:${c}" data-c="${c}" class="${c===onbColor?'on':''}" aria-label="Farbe"></button>`).join('')};
    $('oName').value=onbName;paint();
    $('oEmb').onclick=e=>{const b=e.target.closest('button');if(!b)return;onbEmb=+b.dataset.e;sfx.tap();paint()};
    $('oCol').onclick=e=>{const b=e.target.closest('button');if(!b)return;onbColor=b.dataset.c;sfx.tap();paint()};
    $('oName').oninput=()=>{onbName=$('oName').value.trim();$('oNm').textContent=onbName||'Dein Name';checkName()};
    checkName();
    $('oNext').onclick=finishProfile;
  }
  if(s==='tutorial'){
    const cards=[['Auswählen','Tippe deinen Planeten an – oder zieh mit einem Finger einen Kreis. Nur Truppen im Kreis leuchten auf.','<circle cx="60" cy="60" r="38" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 5"/>'+[...Array(9)].map((_,i)=>`<circle cx="${60+Math.cos(i*.7)*(10+i*2.4)}" cy="${60+Math.sin(i*.7)*(10+i*2.4)}" r="3" fill="#fff"/>`).join('')],
      ['Erobern','Tippe ein Ziel an. Deine Truppen füllen den Ring – ist er voll, gehört dir der Planet und er produziert.','<circle cx="60" cy="60" r="24" fill="#3a4766"/><circle cx="60" cy="60" r="31" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="3"/><path d="M60 29a31 31 0 1 1-29 20" fill="none" stroke="#62d2ff" stroke-width="3" stroke-linecap="round"/>'],
      ['Gewinnen','Halte die Hälfte aller Planeten-Punkte für die Haltezeit. Kristall und Sonne zählen doppelt.','<rect x="20" y="56" width="80" height="8" rx="4" fill="rgba(255,255,255,.12)"/><rect x="20" y="56" width="52" height="8" rx="4" fill="#62d2ff"/><rect x="59" y="50" width="2" height="20" fill="#fff"/>']];
    let i=0;
    const draw=()=>{const c=cards[i];o.innerHTML=`<div class="ohead"><span class="lbl">Schritt 2 von 2 · So spielst du</span></div>
      <div class="ocard"><svg viewBox="0 0 120 120">${c[2]}</svg><h2>${c[0]}</h2><p>${c[1]}</p></div>
      <div class="odots">${cards.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>
      <div class="oact">${i<cards.length-1?'<button class="obig" id="oN">Weiter</button><button class="olink" id="oSkip">Überspringen</button>':'<button class="obig" id="oTrain">Erstes Training starten</button><button class="olink" id="oMenu">Zum Hauptmenü</button>'}</div>`;
      const n=$('oN');if(n)n.onclick=()=>{i++;sfx.tap();draw()};
      const sk=$('oSkip');if(sk)sk.onclick=endOnb;
      const tr=$('oTrain');if(tr)tr.onclick=()=>{endOnb();settings.mode='training';settings.bots=Math.min(settings.bots,2);settings.diff=0;saveSet();renderMode();startTraining()};
      const mn=$('oMenu');if(mn)mn.onclick=endOnb;};
    draw();
  }
}
function endOnb(){store.set('orbit.onboarded',1);$('onb').classList.remove('on');afterAuth();renderMe()}
function checkName(){
  clearTimeout(nameT);const h=$('oHint'),v=onbName;
  if(v.length<3){nameOk=false;h.textContent='Mindestens 3 Zeichen';h.className='';return}
  if(!sb){nameOk=true;h.textContent='';return}
  h.textContent='Prüfe …';h.className='';
  nameT=setTimeout(async()=>{const {data}=await sb.from('players').select('id').ilike('username',v).limit(1);
    const taken=(data||[]).some(p=>!me||p.id!==me.id);nameOk=!taken;h.textContent=taken?'Der Name ist schon vergeben':'✓ Name ist frei';h.className=taken?'bad':'ok'},300);
}
async function finishProfile(){
  if(!nameOk||onbName.length<3){sfx.lost();$('oName').focus();return}
  const b=$('oNext');b.disabled=true;b.textContent='Einen Moment …';
  try{
    if(sb){
      if(!me)await registerGuest(onbName);
      if(me.username!==onbName)me=await rpc('update_profile',{p_name:onbName,p_color:null});
      me=await rpc('set_avatar',{p_color:onbColor,p_emblem:onbEmb});
    }
    sfx.select();onbStep('tutorial');
  }catch(e){notify(errMsg(e));b.disabled=false;b.textContent='Weiter'}
}
function loginSheet(){
  openSheet(`<h2>Anmelden</h2><p class="lead">Mit Spielername und Passwort deines gesicherten Kontos.</p><input class="field" id="lgN" placeholder="Spielername" autocomplete="username"><input class="field" id="lgP" type="password" placeholder="Passwort" autocomplete="current-password"><button class="big" id="lgB">Anmelden</button>`,b=>{
    b.querySelector('#lgB').onclick=async()=>{if(!sb)return;const r=await sb.rpc('login',{p_name:b.querySelector('#lgN').value,p_password:b.querySelector('#lgP').value});if(r.error){sfx.lost();return notify(errMsg(r.error))}store.set('orbit.auth',{id:r.data.id,token:r.data.token});store.set('orbit.onboarded',1);location.reload()};
  });
}

/* ---------- Spielerprofil ---------- */
async function openPlayer(id){
  if(!sb||!id)return;
  const {data:p}=await sb.from('players').select('id,username,avatar_color,emblem,trophies,best_trophies,level,xp,wins,losses,games,clan_id').eq('id',id).maybeSingle();
  if(!p)return;
  let clan=null;if(p.clan_id){const r=await sb.from('clans').select('name,tag').eq('id',p.clan_id).maybeSingle();clan=r.data}
  const L=league(p.trophies),f=friends.find(x=>x.id===p.id),self=p.id===me.id,online=onlineSet.has(p.id);
  const wr=p.games?Math.round(p.wins/p.games*100):0;
  let act='';
  if(!self){
    if(!f)act=`<button class="big" id="ppAdd">Als Freund hinzufügen</button>`;
    else if(f.status==='pending'&&f.incoming)act=`<button class="big" id="ppAcc">Anfrage annehmen</button>`;
    else if(f.status==='pending')act=`<button class="big sec" disabled>Anfrage gesendet</button>`;
    else act=(online?`<button class="big" id="ppInv">Ins Spiel einladen</button>`:'')+`<button class="big sec" id="ppDel">Freund entfernen</button>`;
  }
  sfx.tap();
  openSheet(`<div class="pp"><div class="avx big" style="--c:${avStyle(p.avatar_color)}">${emb(p.emblem)}</div>
    <h2>${esc(p.username)}</h2><p class="lead">${online?'<span class="dot"></span>Online · ':''}Level ${p.level}${clan?` · ${esc(clan.name)} [${esc(clan.tag)}]`:''}</p>
    <div class="ppl"><span style="color:${L[2]}">${L[1]}-Liga</span><b>${TROPHY}${p.trophies}</b></div></div>
    <div class="sg"><div><b>${p.wins}</b><span>Siege</span></div><div><b>${wr}%</b><span>Siegquote</span></div><div><b>${p.best_trophies}</b><span>Rekord</span></div></div>${act}`,b=>{
    const g=(s,fn)=>{const x=b.querySelector(s);if(x)x.onclick=fn};
    g('#ppAdd',async()=>{try{await rpc('friend_request',{p_name:p.username});sendInbox(p.id,'friend',{from:me.username});notify('Anfrage gesendet ✓');closeSheet();loadFriends()}catch(e){notify(errMsg(e))}});
    g('#ppAcc',async()=>{try{await rpc('friend_respond',{p_other:p.id,p_accept:true});notify('Ihr seid jetzt Freunde ✓');closeSheet();renderSocial()}catch(e){notify(errMsg(e))}});
    g('#ppInv',()=>{closeSheet();inviteFriend(p.id)});
    g('#ppDel',async()=>{try{await rpc('friend_respond',{p_other:p.id,p_accept:false});notify('Entfernt');closeSheet();renderSocial()}catch(e){notify(errMsg(e))}});
  });
}
document.addEventListener('click',e=>{
  if(e.target.closest('button,input,select,a'))return;
  const r=e.target.closest('.row,.slot');if(!r)return;
  const a=r.querySelector('[data-pid]')||(r.dataset.pid?r:null);if(a)openPlayer(a.dataset.pid);
});

/* ---------- Freundessuche & Zuletzt gespielt ---------- */
let sugT=null;
$('friendName').addEventListener('input',()=>{
  clearTimeout(sugT);const q=$('friendName').value.trim(),box=$('sugList');
  if(q.length<2||!sb){box.innerHTML='';return}
  sugT=setTimeout(async()=>{
    const {data}=await sb.from('players').select('id,username,avatar_color,emblem,trophies,level').ilike('username',q.replace(/[%_]/g,'')+'%').neq('id',me.id).order('trophies',{ascending:false}).limit(6);
    box.innerHTML=(data||[]).map(p=>`<div class="row"><div class="av" data-pid="${p.id}" style="--c:${avStyle(p.avatar_color)}">${emb(p.emblem)}</div><div class="nm"><b>${esc(p.username)}</b><small>Level ${p.level} · ${league(p.trophies)[1]}</small></div>${friends.some(f=>f.id===p.id)?'<span class="tagx">Freund</span>':`<button class="pill" data-addn="${esc(p.username)}">Hinzufügen</button>`}</div>`).join('')||'<div class="empty">Kein Spieler mit diesem Namen.</div>';
  },250);
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-addn]');if(!b)return;
  try{const st=await rpc('friend_request',{p_name:b.dataset.addn});notify(st==='accepted'?'Ihr seid jetzt Freunde ✓':'Anfrage gesendet ✓');b.outerHTML='<span class="tagx">Gesendet</span>';
    const {data}=await sb.from('players').select('id').ilike('username',b.dataset.addn).maybeSingle();if(data&&st==='pending')sendInbox(data.id,'friend',{from:me.username});loadFriends()}catch(err){notify(errMsg(err))}});
function rememberPlayers(players){
  const rec=store.get('orbit.recent',[]).filter(r=>r&&r.id);
  for(const p of players)if(p.uid&&p.uid!==me.id){const i=rec.findIndex(r=>r.id===p.uid);if(i>=0)rec.splice(i,1);rec.unshift({id:p.uid,n:p.name,t:Date.now()})}
  store.set('orbit.recent',rec.slice(0,12));
}
async function renderRecent(){
  const rec=store.get('orbit.recent',[]),box=$('recentList');if(!rec.length||!sb){box.innerHTML='';return}
  const {data}=await sb.from('players').select('id,username,avatar_color,emblem,trophies,level').in('id',rec.map(r=>r.id));
  const ps=rec.map(r=>(data||[]).find(p=>p.id===r.id)).filter(Boolean);
  box.innerHTML=ps.length?`<div class="sub">Zuletzt gespielt</div><div class="list">${ps.map(p=>`<div class="row"><div class="av" data-pid="${p.id}" style="--c:${avStyle(p.avatar_color)}">${emb(p.emblem)}</div><div class="nm"><b>${esc(p.username)}</b><small>Level ${p.level}</small></div>${friends.some(f=>f.id===p.id)?'<span class="tagx">Freund</span>':`<button class="pill ghost" data-addn="${esc(p.username)}">Hinzufügen</button>`}</div>`).join('')}</div>`:'';
}

/* ---------- Sound ---------- */
setSound(prefs.sound!==false);
$('optSnd').checked=prefs.sound!==false;
$('optSnd').onchange=e=>{prefs.sound=e.target.checked;setSound(prefs.sound);store.set('orbit.prefs',prefs);if(prefs.sound){unlock();sfx.select()}};
document.addEventListener('pointerdown',()=>unlock(),{once:true});
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#cv'))sfx.tap()},true);

/* ---------- Engine starten ---------- */
E.init($('cv'),{
  onHud,onEnd,
  onCmd:c=>{if(net)net.ch.send({type:'broadcast',event:'cmd',payload:{uid:me.id,c}})},
  onSnap:s=>{if(net&&net.isHost)net.ch.send({type:'broadcast',event:'snap',payload:s})},
  onHint:k=>{if(typeof k==='string'&&k.startsWith('wave:')){hint(k.slice(5)+' startet eine Angriffswelle!',2600);sfx.lost();return}if(k==='aimCancel'){hint('Rakete abgebrochen',1500);return}if(k==='tapPlanet'&&!store.get('orbit.tut'))hint('Jetzt ein Ziel antippen – z. B. einen grauen Planeten',4000);else if(k===null){if(!store.get('orbit.tut')){store.set('orbit.tut',1);hint('Stark! Ring voll = Planet erobert.',3000)}}},
  onSfx:k=>{if(sfx[k])sfx[k]()},
  onDemoEnd:()=>{if($('menu').classList.contains('on')||$('lobby').classList.contains('on'))demo()}
});
renderMode();renderMapCard();goTab('kampf');demo();renderArcBadge();
{const ap=$('app');ap.addEventListener('scroll',()=>{if(ap.scrollTop||ap.scrollLeft){ap.scrollTop=0;ap.scrollLeft=0}})}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

(async()=>{
  try{
    const mod=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');
    sb=mod.createClient(SB_URL,SB_KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:40}}});
    const ok=await ensureAuth();
    bootDone();
    if(ok&&store.get('orbit.onboarded'))afterAuth();
    else showOnboarding();
  }catch(e){
    console.error(e);bootDone();
    if(!store.get('orbit.onboarded'))showOnboarding(true);
    notify('Offline – Training geht trotzdem. Online-Funktionen sind gerade nicht erreichbar.',null,null,6000);
  }
})();
setTimeout(bootDone,6000);
if(location.hash==='#dbg')window.ODBG={E,startArcade,arcLevel,daily,openLevel};
