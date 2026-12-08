// Orbit – Spiel-Engine (Simulation, Bots, Darstellung, Eingabe, Netz-Snapshots)
export const PCOL=['#46c8ff','#ff5d73','#ffb547','#a07bff','#5ee38b','#ff7ad9','#ff8f4d','#3fe0d0','#d7e35a','#c08b6a'];
export const PNAME=['Blau','Rot','Gelb','Violett','Grün','Pink','Orange','Türkis','Limette','Kupfer'];
export const SIZE={s:{n:'Klein',r:20,cap:12,prod:.35,max:25},m:{n:'Mittel',r:28,cap:25,prod:.6,max:40},l:{n:'Groß',r:38,cap:45,prod:.9,max:60},x:{n:'Sonne',r:54,cap:90,prod:1.6,max:90}};
export const TYPE={
  rock:{n:'Gestein',d:'Solide Basis mit normalen Truppen.',hp:1,dmg:1,spd:1,prod:1,pts:1,c1:'#b3b0bf',c2:'#45424f'},
  fire:{n:'Feuer',d:'Truppen schießen Feuerbälle und treffen doppelt.',hp:1,dmg:2,spd:1,prod:.85,pts:1,c1:'#ffa75a',c2:'#a8291a'},
  ice:{n:'Eis',d:'Truppen halten doppelt aus, Gegner werden in der Nähe langsamer.',hp:2,dmg:1,spd:.72,prod:.85,pts:1,c1:'#eefaff',c2:'#4f97c0'},
  gas:{n:'Gas',d:'Produziert fast doppelt so schnell, aber schwache Truppen.',hp:.6,dmg:.6,spd:1.2,prod:1.75,pts:1,c1:'#c9a8ff',c2:'#23857e'},
  crystal:{n:'Kristall',d:'Produziert langsam, zählt aber doppelt für den Sieg.',hp:1,dmg:1,spd:1,prod:.6,pts:2,c1:'#a8fff0',c2:'#2a56c0'},
  sun:{n:'Sonne',d:'Riesig und stark umkämpft. Produziert extrem viel, zählt doppelt.',hp:1.5,dmg:1.5,spd:1,prod:1,pts:2,c1:'#fff8cf',c2:'#ff9410'}
};
const KEYS=['rock','fire','ice','gas','crystal','sun'],KIDX={rock:0,fire:1,ice:2,gas:3,crystal:4,sun:5};
const BASESPD=95,SNAPMS=125;
let UNITCAP=300;

/* ---------- Karten ---------- */
let RNG=Math.random;
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rnd(a,b){return a+RNG()*(b-a)}
function pick(w){let s=0;for(const k in w)s+=w[k];let r=RNG()*s;for(const k in w){r-=w[k];if(r<=0)return k}return Object.keys(w)[0]}
function mkPlanet(x,y,size,type){const S=SIZE[size],T=TYPE[type];return{id:0,x,y,size,type,r:S.r,cap:S.cap,prod:S.prod*T.prod,max:S.max,owner:-1,claimer:-1,fill:0,acc:0,orbit:0,list:[],rot:Math.random()*6.28}}
const gs=()=>(rnd(0,1)+rnd(0,1)+rnd(0,1)-1.5)/1.5;
const ring=(r,j)=>{const a=rnd(0,6.283),rr=r+gs()*j;return[.5+Math.cos(a)*rr,.5+Math.sin(a)*rr]};
const one=k=>Math.floor(rnd(0,k));
export const MAPS=[
 {n:'Klassisch',d:'Zufällig verteilt, die Sonne in der Mitte.',gen:()=>[[rnd(0,1),rnd(0,1)]]},
 {n:'Ringe',d:'Drei Planetenringe um die Sonne.',sp:12,sizes:{s:55,m:35,l:10},gen:()=>[ring([.17,.3,.43][one(3)],.004)]},
 {n:'Spirale',d:'Zwei Spiralarme wie eine Galaxie.',sp:10,sizes:{s:60,m:35,l:5},gen:()=>{const k=one(2),t=rnd(.05,1),a=k*Math.PI+t*2.3*Math.PI,r=.1+t*.4;return[[.5+Math.cos(a)*r+gs()*.006,.5+Math.sin(a)*r+gs()*.006]]}},
 {n:'Doppelstern',d:'Zwei Sonnen, zwei Schlachtfelder.',suns:[[.5,.27],[.5,.73]],gen:()=>[[.5+gs()*.5,(one(2)?.27:.73)+gs()*.22]]},
 {n:'Asteroidengürtel',d:'Ein dichter Gürtel kleiner Planeten quer durch die Mitte.',sp:16,sizes:{s:70,m:25,l:5},gen:()=>rnd(0,1)<.85?[[rnd(0,1),.5+gs()*.1]]:[[rnd(0,1),rnd(0,1)]]},
 {n:'Kreuz',d:'Vier Arme, die sich an der Sonne treffen.',sp:18,gen:()=>one(2)?[[.5+gs()*.13,rnd(0,1)]]:[[rnd(0,1),.5+gs()*.13]]},
 {n:'Inseln',d:'Fünf Planeten-Inseln mit leerem Raum dazwischen.',gen:()=>{const C=[[.2,.2],[.8,.2],[.5,.5],[.2,.8],[.8,.8]][one(5)];return[[C[0]+gs()*.14,C[1]+gs()*.11]]}},
 {n:'Gitter',d:'Planeten in ordentlichen Reihen und Spalten.',sp:6,gen:c=>{const n=Math.ceil(Math.sqrt(c.n*1.25));return[[(one(n)+.5)/n,(one(n)+.5)/n]]}},
 {n:'Sanduhr',d:'Eng in der Mitte, weit an den Enden.',gen:()=>{const v=rnd(0,1),w=.12+.88*Math.abs(v-.5)*2;return[[.5+(rnd(0,1)-.5)*w,v]]}},
 {n:'Schlange',d:'Ein gewundener Pfad quer über die Karte.',sp:14,gen:()=>{const t=rnd(0,1);return[[.5+.38*Math.sin(t*3*Math.PI)+gs()*.05,.03+t*.94]]}},
 {n:'Sonnensystem',d:'Große Planeten auf festen Umlaufbahnen.',sp:14,sizes:{s:25,m:40,l:35},gen:()=>[ring([.14,.22,.3,.38,.46][one(5)],.006)]},
 {n:'Kristallfeld',d:'Viele Kristalle – doppelte Punkte, harte Kämpfe.',types:{crystal:55,rock:20,ice:10,fire:10,gas:5},gen:()=>[[rnd(0,1),rnd(0,1)]]},
 {n:'Feuerring',d:'Ein Ring aus Feuerplaneten schützt die Sonne.',ty:(u,v)=>Math.abs(Math.hypot(u-.5,v-.5)-.22)<.02?'fire':null,sp:12,gen:()=>rnd(0,1)<.6?[ring(.22,.004)]:[[rnd(0,1),rnd(0,1)]]},
 {n:'Eiswüste',d:'Fast alles Eis – langsam, zäh und defensiv.',types:{ice:60,rock:20,crystal:10,gas:5,fire:5},gen:()=>[[rnd(0,1),rnd(0,1)]]},
 {n:'Gasriesen',d:'Große Gasplaneten produzieren wie verrückt.',sizes:{s:25,m:30,l:45},types:{gas:55,rock:20,fire:10,ice:10,crystal:5},gen:()=>[[rnd(0,1),rnd(0,1)]]},
 {n:'Wabe',d:'Ein Bienenwaben-Muster ohne Lücken.',sp:6,gen:c=>{const n=Math.ceil(Math.sqrt(c.n*1.25)),j=one(n);return[[(one(n)+.5+(j%2?.5:0))/(n+.5),(j+.5)/n]]}},
 {n:'Galaxiekern',d:'Dicht gedrängt um die Sonne, leer am Rand.',sp:12,sizes:{s:60,m:30,l:10},gen:()=>{const a=rnd(0,6.283),r=.08+Math.pow(rnd(0,1),2.6)*.44;return[[.5+Math.cos(a)*r,.5+Math.sin(a)*r]]}},
 {n:'Spiegel',d:'Perfekt gespiegelt – fair für Duelle.',gen:()=>{const u=rnd(0,1),v=rnd(0,1);return[[u,v],[1-u,1-v]]}},
 {n:'Labyrinth',d:'Planeten bilden Wände mit Durchgängen.',sp:8,sizes:{s:70,m:25,l:5},gen:()=>{const S=[[.03,.2,.68],[.32,.4,.97],[.03,.6,.68],[.32,.8,.97]][one(4)];return[[rnd(S[0],S[2]),S[1]+gs()*.006]]}},
 {n:'Drei Sonnen',d:'Drei Sonnen im Dreieck – wer zwei hält, führt.',suns:[[.5,.24],[.25,.68],[.75,.68]],gen:()=>[[rnd(0,1),rnd(0,1)]]}
];
export function worldDims(np,want,W,H,demo){
  const I=insetsFor(demo,W),aw=Math.max(200,W-I.l-I.r),ah=Math.max(200,H-I.t-I.b),short=640*Math.sqrt(Math.max(1,Math.max(want/30,np/5)));
  return aw<ah?{WW:short,WH:Math.min(short*ah/aw,short*2)}:{WH:short,WW:Math.min(short*aw/ah,short*2)};
}
export function buildMap(mi,WW,WH,np,want){
  const M=MAPS[mi],prev=RNG;RNG=mulberry(mi*7919+np*131+want*17+1);
  const land=WW>WH,m=44;
  const P=(u,v)=>{u=Math.max(0,Math.min(1,u));v=Math.max(0,Math.min(1,v));if(land){const t=u;u=v;v=t}return[m+u*(WW-2*m),m+v*(WH-2*m)]};
  const planets=[];
  for(const [u,v] of (M.suns||[[.5,.5]])){const [x,y]=P(u,v);planets.push(mkPlanet(x,y,'x','sun'))}
  for(let i=0;i<np;i++){
    const a=Math.PI/2+i*Math.PI*2/np,[x,y]=P(.5+Math.cos(a)*.46,.5+Math.sin(a)*.46),p=mkPlanet(x,y,'m','rock');
    p.owner=i;p.claimer=i;p.fill=p.cap;p.home=true;planets.push(p);
  }
  const sz=M.sizes||{s:45,m:35,l:20},ty=M.types||{rock:28,fire:18,ice:18,gas:18,crystal:14},c2={n:want};
  let tries=0;
  while(planets.length<want&&tries++<14000){
    const pts=M.gen(c2),group=[];
    for(const [u,v] of pts){
      const size=pick(sz),type=(M.ty&&M.ty(u,v))||pick(ty),r=SIZE[size].r,[x,y]=P(u,v);
      if(x<r+10||y<r+10||x>WW-r-10||y>WH-r-10)break;
      if(!planets.concat(group).every(q=>Math.hypot(q.x-x,q.y-y)>=q.r+r+(M.sp||34)))break;
      group.push(mkPlanet(x,y,size,type));
    }
    if(group.length===pts.length&&planets.length+group.length<=want+1)planets.push(...group);
  }
  RNG=prev;
  planets.forEach((p,i)=>p.id=i);
  return planets;
}

/* ---------- Zustand ---------- */
let G=null,cv=null,ctx=null,dpr=1,bgC=null,twinkle=[],view={s:1,ox:0,oy:0,s0:1,bx:0,by:0};
let H={onHud(){},onEnd(){},onCmd(){},onSnap(){},onHint(){}};
export const opts={vib:true,fx:true,diff:1};
function vib(ms){if(!opts.vib)return;try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
function insetsFor(demo,W){return demo?{t:24,b:24,l:W>=900?Math.min(520,W*.45):16,r:16}:{t:86,b:86,l:12,r:12}}
const ally=(a,b)=>a===b||(a>=0&&b>=0&&G.players[a]&&G.players[b]&&G.players[a].team===G.players[b].team);
export const state=()=>G;

export function init(canvas,handlers){
  cv=canvas;ctx=cv.getContext('2d');Object.assign(H,handlers||{});
  new ResizeObserver(fit).observe(cv);
  bindInput();
  requestAnimationFrame(frame);
}

/* cfg: {role:'local'|'host'|'client', demo, map, planets, hold, diff, players:[{name,bot,team}], me, WW, WH, teams, mode} */
export function start(cfg){
  const np=cfg.players.length,want=cfg.planets;
  UNITCAP=Math.max(110,Math.round(1800/np));
  let {WW,WH}=cfg;
  if(!WW){({WW,WH}=worldDims(np,want,cv.clientWidth||600,cv.clientHeight||600,cfg.demo))}
  const players=cfg.players.map((p,i)=>({id:i,col:PCOL[i],name:p.name||PNAME[i],bot:!!p.bot,alive:true,think:.5+Math.random()*1.5,team:cfg.teams?p.team:i,uid:p.uid||null,emote:null}));
  const planets=buildMap(cfg.map,WW,WH,np,want);
  const teams=[...new Set(players.map(p=>p.team))];
  let total=0;for(const p of planets)total+=TYPE[p.type].pts;
  G={role:cfg.role,demo:!!cfg.demo,mode:cfg.mode||'training',teams:!!cfg.teams,teamIds:teams,map:cfg.map,WW,WH,players,planets,troops:[],shots:[],fx:[],t:0,
     target:Math.ceil(total/2),total,hold:cfg.hold,diff:cfg.diff??opts.diff,me:cfg.me??-1,holdBy:-1,holdT:0,over:false,paused:false,lasso:null,line:null,
     nextId:1,st:{sent:0,cap:0,lost:0,prod:0,peak:0},snapAt:0,lastSnapT:0,tmap:new Map(),emotes:[]};
  if(G.role!=='client')for(const p of planets)if(p.home)for(let i=0;i<12;i++)spawn(p,p.owner);
  fit();
  if(!G.demo&&(want>30||np>5)){const h=planets.find(p=>p.home&&p.owner===G.me);if(h)centerOn(h.x,h.y-40,view.s0*2)}
  H.onHud(hudState());
  return G;
}
export function stop(){G=null}
export function setPaused(v){if(G&&G.role==='local')G.paused=v}
export function setBot(slot,v){if(G&&G.players[slot])G.players[slot].bot=v}

function spawn(p,o){
  const T=TYPE[p.type];
  const t={id:G.nextId,x:p.x,y:p.y,px:p.x,py:p.y,o,k:p.type,hp:T.hp,st:0,p:p.id,a:Math.random()*6.283,or:p.r+7+Math.random()*13,w:(.5+Math.random()*.4)*(40/(p.r+15)),tp:-1,tx:0,ty:0,cd:Math.random()*2,sel:false,dead:false,ph:Math.random()*6.28};
  G.nextId=(G.nextId+1)&0xffff||1;
  G.troops.push(t);G.tmap.set(t.id,t);
}

/* ---------- Simulation ---------- */
function fx(x,y,r,col,d){if(G.fx.length<120)G.fx.push({x,y,r,col,t:0,d})}
function captured(p,o){fx(p.x,p.y,p.r,PCOL[o],.8);if(o===G.me&&!G.demo){G.st.cap++;vib(12)}}
function joinOrbit(t,p){t.st=0;t.p=p.id;t.a=Math.atan2(t.y-p.y,t.x-p.x);t.or=p.r+7+Math.random()*13;t.w=(.5+Math.random()*.4)*(40/(p.r+15))}
function kill(t){t.dead=true;G.tmap.delete(t.id);if(t.o===G.me&&!G.demo)G.st.lost++}
function arrive(t,p){
  const T=TYPE[t.k];
  if(p.owner>=0&&ally(p.owner,t.o)){if(p.fill<p.cap){p.fill=Math.min(p.cap,p.fill+1);t.dead=true;G.tmap.delete(t.id)}else joinOrbit(t,p);return}
  if(p.owner===-1){
    if(p.claimer===-1||ally(p.claimer,t.o)){if(p.claimer===-1)p.claimer=t.o;p.fill+=1;if(p.fill>=p.cap){p.fill=p.cap;p.owner=p.claimer;p.acc=0;captured(p,p.owner)}}
    else{p.fill-=T.dmg;if(p.fill<=0){p.fill=0;p.claimer=-1}}
    t.dead=true;G.tmap.delete(t.id);return;
  }
  let hp=t.hp;
  for(const d of p.list){
    if(hp<=0)break;if(d.dead||d.st!==0||!ally(d.o,p.owner))continue;
    d.hp-=T.dmg;hp-=TYPE[d.k].dmg;if(d.hp<=0)kill(d);
  }
  if(hp>0){p.fill-=T.dmg;if(p.fill<=0){fx(p.x,p.y,p.r,'#ffffff',.5);p.owner=-1;p.claimer=-1;p.fill=0}}
  kill(t);
}
function send(list,target,pt){
  let n=0;
  for(const t of list){if(t.dead)continue;n++;t.sel=false;t.st=1;if(target)t.tp=target.id;else{t.tp=-1;t.tx=pt.x+(Math.random()-.5)*28;t.ty=pt.y+(Math.random()-.5)*28}}
  return n;
}
function step(dt){
  G.t+=dt;
  const P=G.planets,TR=G.troops,pc=new Array(G.players.length).fill(0);
  for(const p of P){p.orbit=0;p.list.length=0;p.rot+=dt*.05}
  for(const t of TR){if(t.dead)continue;pc[t.o]++;if(t.st===0){const p=P[t.p];p.orbit++;p.list.push(t)}}
  if(G.me>=0)G.st.peak=Math.max(G.st.peak,pc[G.me]||0);
  for(const p of P){
    if(p.owner<0)continue;
    if(p.fill<p.cap){p.fill=Math.min(p.cap,p.fill+dt*p.prod*.5);continue}
    p.acc+=dt*p.prod;
    while(p.acc>=1){p.acc-=1;if(p.orbit<p.max&&pc[p.owner]<UNITCAP){spawn(p,p.owner);p.orbit++;pc[p.owner]++;if(p.owner===G.me)G.st.prod++}}
  }
  for(let i=0;i<TR.length;i++){
    const t=TR[i];if(t.dead)continue;
    const T=TYPE[t.k];t.px=t.x;t.py=t.y;
    if(t.st===0){
      const p=P[t.p];t.a+=t.w*dt;
      const gx=p.x+Math.cos(t.a)*t.or,gy=p.y+Math.sin(t.a)*t.or,f=Math.min(1,dt*6);
      t.x+=(gx-t.x)*f;t.y+=(gy-t.y)*f;
    }else if(t.st===1){
      let gx,gy,stop;
      if(t.tp>=0){const p=P[t.tp];gx=p.x;gy=p.y;stop=p.r+2}else{gx=t.tx;gy=t.ty;stop=3}
      let sp=BASESPD*T.spd;
      for(const q of P)if(q.type==='ice'&&q.owner>=0&&!ally(q.owner,t.o)&&Math.abs(q.x-t.x)<q.r+70&&Math.hypot(q.x-t.x,q.y-t.y)<q.r+70){sp*=.55;break}
      const dx=gx-t.x,dy=gy-t.y,d=Math.hypot(dx,dy);
      if(d<=stop+sp*dt){if(t.tp>=0)arrive(t,P[t.tp]);else{t.st=2;t.x=gx;t.y=gy}}
      else{t.x+=dx/d*sp*dt;t.y+=dy/d*sp*dt}
    }else{t.x=t.tx+Math.sin(G.t*1.1+t.ph)*4;t.y=t.ty+Math.cos(G.t*.9+t.ph)*4}
    if(t.k==='fire'&&!t.dead){
      t.cd-=dt;
      if(t.cd<=0){
        let best=null,bd=95*95;
        for(const e of TR){if(e.dead||ally(e.o,t.o))continue;const dx=e.x-t.x,dy=e.y-t.y,dd=dx*dx+dy*dy;if(dd<bd){bd=dd;best=e}}
        if(best){G.shots.push({x:t.x,y:t.y,px:t.x,py:t.y,tg:best.id,life:1.2});t.cd=2.2}else t.cd=.5;
      }
    }
  }
  for(const s of G.shots){
    s.life-=dt;const e=G.tmap.get(s.tg);s.px=s.x;s.py=s.y;
    if(!e||e.dead){s.life=Math.min(s.life,.12);continue}
    const dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy),sp=300*dt;
    if(d<=sp+3){e.hp-=1;if(e.hp<=0)kill(e);fx(s.x,s.y,3,'#ff9a3a',.3);s.life=0}else{s.x+=dx/d*sp;s.y+=dy/d*sp}
  }
  G.shots=G.shots.filter(s=>s.life>0);
  if(TR.length>200&&Math.random()<.1)G.troops=TR.filter(t=>!t.dead);
  for(const b of G.players){if(!b.bot||!b.alive)continue;b.think-=dt;if(b.think<=0){botThink(b);b.think=(G.demo?1.6:[3.6,2.4,1.4][G.diff])*(.75+Math.random()*.5)}}
  checkWin(dt);
}
export function points(o){let s=0;for(const p of G.planets)if(p.owner===o)s+=TYPE[p.type].pts;return s}
function teamPoints(team){let s=0;for(const p of G.planets)if(p.owner>=0&&G.players[p.owner].team===team)s+=TYPE[p.type].pts;return s}
function checkWin(dt){
  const P=G.planets,alive=new Set();
  for(const pl of G.players){pl.alive=P.some(p=>p.owner===pl.id)||G.troops.some(t=>!t.dead&&t.o===pl.id);if(pl.alive)alive.add(pl.team)}
  if(G.role==='local'&&!G.demo&&G.me>=0&&!G.players[G.me].alive){
    let best=-1,bp=-1;for(const tm of alive){const s=teamPoints(tm);if(s>bp){bp=s;best=tm}}return end(best);
  }
  if(alive.size===1)return end([...alive][0]);
  if(alive.size===0)return end(-1);
  let lead=-1,lp=-1;
  for(const tm of alive){const s=teamPoints(tm);if(s>=G.target&&s>lp){lead=tm;lp=s}}
  const hold=G.demo?8:G.hold;
  if(lead>=0){if(G.holdBy!==lead){G.holdBy=lead;G.holdT=0}G.holdT+=dt;if(G.holdT>=hold)end(lead)}
  else{G.holdBy=-1;G.holdT=0}
}
function end(team){
  if(G.over)return;G.over=true;G.winTeam=team;
  if(G.demo){setTimeout(()=>H.onDemoEnd&&H.onDemoEnd(),1800);return}
  G.lasso=G.line=null;
  if(G.role==='host')H.onSnap(snapshot(true));
  H.onEnd(result());
}
export function result(){
  const me=G.me>=0?G.players[G.me]:null;
  return{winTeam:G.winTeam,won:!!me&&me.team===G.winTeam,winners:G.players.filter(p=>p.team===G.winTeam).map(p=>p.name),t:G.t,st:G.st,mode:G.mode,teams:G.teams};
}

/* ---------- Bots ---------- */
function botThink(b){
  const P=G.planets,diff=G.demo?1:G.diff,me=b.id,mine=P.filter(p=>p.owner===me),reserve=[.5,.3,.15][diff];
  const avail=[];
  for(const p of mine){const l=p.list.filter(t=>!t.dead&&t.st===0&&t.o===me);avail.push(...l.slice(Math.ceil(l.length*reserve)))}
  for(const t of G.troops)if(!t.dead&&t.o===me&&t.st===2)avail.push(t);
  if(!avail.length)return;
  let best=null,bs=-1,bneed=0;
  for(const p of P){
    if(p.owner===me&&p.fill>=p.cap)continue;
    if(p.owner>=0&&p.owner!==me&&ally(p.owner,me))continue;
    let need;
    if(p.owner===me)need=p.cap-p.fill;
    else if(p.owner===-1)need=(p.claimer===-1||ally(p.claimer,me))?p.cap-p.fill:p.cap+p.fill;
    else{need=p.fill;for(const d of p.list)if(!d.dead&&ally(d.o,p.owner))need+=d.hp*TYPE[d.k].dmg}
    let near=1e9;for(const q of mine)near=Math.min(near,Math.hypot(q.x-p.x,q.y-p.y));
    if(!mine.length)near=Math.hypot(avail[0].x-p.x,avail[0].y-p.y);
    const human=p.owner>=0&&!G.players[p.owner].bot;
    const value=p.prod*8+TYPE[p.type].pts*6+(p.owner>=0&&p.owner!==me?(human&&!G.demo?[0,2,4][diff]:1):0)+(p.owner===me?6:0);
    const sc=value/(need+3+near/60)*(1+Math.random()*[.9,.5,.25][diff]);
    if(sc>bs){bs=sc;best=p;bneed=need}
  }
  if(!best)return;
  const want=bneed*1.25+2;
  avail.sort((a,c)=>Math.hypot(a.x-best.x,a.y-best.y)-Math.hypot(c.x-best.x,c.y-best.y));
  const go=[];let pow=0;
  for(const t of avail){if(pow>=want)break;go.push(t);pow+=t.k==='fire'||t.k==='sun'?1.4:t.k==='gas'?.6:t.k==='ice'?1.2:1}
  if(pow<want&&diff>0&&Math.random()<.75)return;
  send(go,best);
}

/* ---------- Netz: Befehle & Snapshots ---------- */
// Befehl eines Spielers (vom Client oder lokal): {ids:[...], tp, x, y}
export function command(slot,c){
  if(!G||G.over||G.role==='client')return;
  if(!Array.isArray(c.ids)||c.ids.length>2000)return;
  const ids=new Set(c.ids.filter(n=>Number.isInteger(n)));
  const list=G.troops.filter(t=>!t.dead&&t.o===slot&&ids.has(t.id));
  const tp=Number.isInteger(c.tp)&&c.tp>=0&&c.tp<G.planets.length?G.planets[c.tp]:null;
  if(!tp&&!(Number.isFinite(c.x)&&Number.isFinite(c.y)))return;
  send(list,tp,{x:+c.x,y:+c.y});
}
function b64(u8){let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s)}
function unb64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
export function snapshot(final){
  const TR=G.troops.filter(t=>!t.dead),buf=new ArrayBuffer(TR.length*8),dv=new DataView(buf);
  TR.forEach((t,i)=>{const o=i*8;dv.setUint16(o,t.id);dv.setInt16(o+2,Math.round(t.x*10));dv.setInt16(o+4,Math.round(t.y*10));dv.setUint8(o+6,(t.o&15)|(KIDX[t.k]<<4)|((t.st===0?0:1)<<7));dv.setUint8(o+7,t.st===0?t.p:255)});
  const P=[];for(const p of G.planets)P.push(p.owner,p.claimer,Math.round(p.fill*10));
  const S=[];for(const s of G.shots)if(S.length<120)S.push(Math.round(s.x),Math.round(s.y));
  return{t:+G.t.toFixed(2),tr:b64(new Uint8Array(buf)),P,S,h:[G.holdBy,+G.holdT.toFixed(2)],b:G.players.map(p=>p.bot?1:0),o:final?1:0,w:final?G.winTeam:null};
}
export function applySnap(s){
  if(!G||G.role!=='client'||!s||typeof s.tr!=='string')return;
  const now=performance.now();
  G.t=+s.t||G.t;
  if(Array.isArray(s.P))G.planets.forEach((p,i)=>{
    const o=s.P[i*3],c=s.P[i*3+1],f=s.P[i*3+2];
    if(!Number.isInteger(o))return;
    if(o!==p.owner){if(o>=0)captured(p,o);else fx(p.x,p.y,p.r,'#ffffff',.5)}
    p.owner=o;p.claimer=c;p.fill=f/10;
  });
  if(Array.isArray(s.h)){G.holdBy=s.h[0];G.holdT=s.h[1]}
  if(Array.isArray(s.b))s.b.forEach((v,i)=>{if(G.players[i])G.players[i].bot=!!v});
  G.shots=[];if(Array.isArray(s.S))for(let i=0;i+1<s.S.length;i+=2)G.shots.push({x:s.S[i],y:s.S[i+1],px:s.S[i],py:s.S[i+1]});
  let u8;try{u8=unb64(s.tr)}catch(e){return}
  const dv=new DataView(u8.buffer),n=Math.floor(u8.length/8),seen=new Set();
  for(let i=0;i<n;i++){
    const o=i*8,id=dv.getUint16(o),x=dv.getInt16(o+2)/10,y=dv.getInt16(o+4)/10,m=dv.getUint8(o+6),pi=dv.getUint8(o+7);
    seen.add(id);
    let t=G.tmap.get(id);
    if(!t){t={id,x,y,px:x,py:y,fx0:x,fy0:y,nx:x,ny:y,o:m&15,k:KEYS[(m>>4)&7]||'rock',st:0,p:0,sel:false,dead:false};G.tmap.set(id,t)}
    else{t.fx0=t.x;t.fy0=t.y;t.nx=x;t.ny=y;t.o=m&15;t.k=KEYS[(m>>4)&7]||'rock'}
    t.st=m>>7?1:0;t.p=pi===255?-1:pi;
  }
  for(const [id,t] of G.tmap)if(!seen.has(id)){t.dead=true;G.tmap.delete(id)}
  G.troops=[...G.tmap.values()];
  G.lastSnapT=now;
  if(s.o){G.over=true;G.winTeam=s.w;G.lasso=G.line=null;H.onEnd(result())}
}
function clientInterp(now){
  const k=Math.min(1,(now-G.lastSnapT)/SNAPMS);
  const P=G.planets;for(const p of P){p.orbit=0;p.list.length=0;p.rot+=.0008}
  for(const t of G.troops){t.px=t.x;t.py=t.y;t.x=t.fx0+(t.nx-t.fx0)*k;t.y=t.fy0+(t.ny-t.fy0)*k;if(t.st===0&&t.p>=0&&P[t.p]){P[t.p].orbit++;P[t.p].list.push(t)}}
}

/* ---------- Emotes ---------- */
export function showEmote(slot,e){
  if(!G||!G.players[slot])return;
  const pl=G.players[slot];pl.emote={e,t:performance.now()};
  const home=G.planets.filter(p=>p.owner===slot).sort((a,b)=>b.r-a.r)[0];
  if(home)G.emotes.push({x:home.x,y:home.y-home.r-26,e,col:pl.col,t:performance.now()});
}

/* ---------- Darstellung ---------- */
function fit(){
  if(!cv)return;
  const W=cv.clientWidth,Hh=cv.clientHeight;dpr=Math.min(devicePixelRatio||1,2);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr)}
  if(G){const I=insetsFor(G.demo,W),s=Math.min((W-I.l-I.r)/G.WW,(Hh-I.t-I.b)/G.WH);view={s,ox:I.l+(W-I.l-I.r-G.WW*s)/2,oy:I.t+(Hh-I.t-I.b-G.WH*s)/2,s0:s,bx:0,by:0};view.bx=view.ox;view.by=view.oy}
  buildBg(W,Hh);
}
const OL='#0b1430';
function buildBg(W,Hh){
  bgC=document.createElement('canvas');bgC.width=Math.max(1,Math.round(W*dpr));bgC.height=Math.max(1,Math.round(Hh*dpr));
  const b=bgC.getContext('2d');b.scale(dpr,dpr);
  const g=b.createLinearGradient(0,0,0,Hh);g.addColorStop(0,'#1c3a80');g.addColorStop(1,'#0f2257');b.fillStyle=g;b.fillRect(0,0,W,Hh);
  b.fillStyle='rgba(255,255,255,.05)';for(let y=0;y<Hh;y+=26)for(let x=(y/26%2)*13;x<W;x+=26){b.beginPath();b.arc(x,y,1.3,0,6.283);b.fill()}
  const n=Math.round(W*Hh/9000);
  for(let i=0;i<n;i++){const x=Math.random()*W,y=Math.random()*Hh,r=Math.random()*1.4+.6;b.globalAlpha=.35+Math.random()*.5;b.fillStyle='#fff';b.beginPath();b.arc(x,y,r,0,6.283);b.fill()}
  for(let i=0;i<Math.round(n/6);i++){const x=Math.random()*W,y=Math.random()*Hh,r=3+Math.random()*3;b.globalAlpha=.55;b.fillStyle='#fff';b.beginPath();b.moveTo(x,y-r);b.quadraticCurveTo(x,y,x+r,y);b.quadraticCurveTo(x,y,x,y+r);b.quadraticCurveTo(x,y,x-r,y);b.quadraticCurveTo(x,y,x,y-r);b.fill()}
  b.globalAlpha=1;
  twinkle=Array.from({length:18},()=>({x:Math.random()*W,y:Math.random()*Hh,p:Math.random()*6.28,s:.6+Math.random()*1.4}));
}
export function drawBody(c,p){
  const T=TYPE[p.type],{x,y,r}=p,lw=Math.max(2.4,r*.11);
  if(p.type==='sun'){
    const n=14,rot=(p.rot||0)*2;c.beginPath();
    for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,rr=i%2?r*1.05:r*1.38;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}
    c.closePath();c.fillStyle='#ff9a1a';c.fill();c.lineWidth=lw;c.strokeStyle=OL;c.lineJoin='round';c.stroke();
  }
  c.save();c.beginPath();c.arc(x,y,r,0,6.283);c.clip();
  c.fillStyle=T.c2;c.fillRect(x-r,y-r,r*2,r*2);
  c.fillStyle=T.c1;c.beginPath();c.arc(x-r*.16,y-r*.16,r*.94,0,6.283);c.fill();
  const rot=p.rot||0;
  if(p.type==='gas'){c.fillStyle=T.c2;for(const k of[-.45,.05,.5]){c.beginPath();c.ellipse(x,y+k*r,r*1.3,r*.11,-.18,0,6.283);c.fill()}}
  if(p.type==='crystal'){c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=lw*.5;c.beginPath();for(let i=0;i<3;i++){const a=rot+i*2.094;c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.stroke()}
  if(p.type==='rock'){c.fillStyle=T.c2;c.strokeStyle='rgba(11,20,48,.35)';c.lineWidth=lw*.4;for(const [dx,dy,rr] of [[.32,.18,.22],[-.38,.36,.14],[-.1,-.42,.1]]){c.beginPath();c.arc(x+dx*r,y+dy*r,rr*r,0,6.283);c.fill();c.stroke()}}
  if(p.type==='ice'){c.fillStyle='#fff';c.beginPath();c.ellipse(x,y-r*.86,r*.75,r*.32,0,0,6.283);c.fill();c.beginPath();c.ellipse(x,y+r*.95,r*.6,r*.24,0,0,6.283);c.fill()}
  if(p.type==='fire'){c.strokeStyle='#ffe27a';c.lineWidth=lw*.7;c.lineCap='round';c.beginPath();c.moveTo(x-r*.7,y+r*.1);c.lineTo(x-r*.2,y-r*.05);c.lineTo(x+r*.1,y+r*.35);c.moveTo(x+r*.1,y-r*.5);c.lineTo(x+r*.4,y-r*.1);c.lineTo(x+r*.75,y-r*.2);c.stroke();c.lineCap='butt'}
  if(p.type==='sun'){c.fillStyle='#ffe066';c.beginPath();c.arc(x+r*.3,y+r*.25,r*.2,0,6.283);c.arc(x-r*.35,y+r*.4,r*.12,0,6.283);c.fill()}
  c.restore();
  c.fillStyle='rgba(255,255,255,.7)';c.beginPath();c.ellipse(x-r*.42,y-r*.45,r*.2,r*.12,-.7,0,6.283);c.fill();
  c.lineWidth=lw;c.strokeStyle=OL;c.beginPath();c.arc(x,y,r,0,6.283);c.stroke();
}
function strokeText(t,x,y,fs,fill){ctx.font=`400 ${fs}px 'Lilita One',Nunito,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=fs*.26;ctx.strokeStyle=OL;ctx.strokeText(t,x,y);ctx.fillStyle=fill||'#fff';ctx.fillText(t,x,y)}
function drawPlanet(p,selP,hot){
  const {x,y,r}=p,s=view.s;
  if(p.type==='ice'&&p.owner>=0){ctx.strokeStyle='rgba(220,245,255,.22)';ctx.setLineDash([3,7]);ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+70,0,6.283);ctx.stroke();ctx.setLineDash([])}
  ctx.fillStyle='rgba(5,10,30,.35)';ctx.beginPath();ctx.ellipse(x+3,y+r*.9,r*.95,r*.28,0,0,6.283);ctx.fill();
  drawBody(ctx,p);
  const rr=r+7;
  ctx.lineWidth=10;ctx.strokeStyle=OL;ctx.beginPath();ctx.arc(x,y,rr,0,6.283);ctx.stroke();
  ctx.lineWidth=5;ctx.strokeStyle='#22396e';ctx.beginPath();ctx.arc(x,y,rr,0,6.283);ctx.stroke();
  const who=p.owner>=0?p.owner:p.claimer;
  if(who>=0&&p.fill>0){ctx.strokeStyle=PCOL[who];ctx.beginPath();ctx.arc(x,y,rr,-1.5708,-1.5708+6.283*Math.min(1,p.fill/p.cap));ctx.stroke()}
  if(selP||hot){ctx.lineWidth=5;ctx.strokeStyle=OL;ctx.setLineDash([9,7]);ctx.lineDashOffset=-G.t*16;ctx.beginPath();ctx.arc(x,y,r+24,0,6.283);ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle='#fff';ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0}
  const txt=p.owner>=0?String(p.orbit):String(Math.ceil(p.cap-(p.claimer>=0?p.fill:0)));
  strokeText(txt,x,y+1,Math.max(r*.72,14/s),p.owner>=0?'#fff':'#e6ecff');
}
function drawTroop(t){
  const c=PCOL[t.o]||'#fff',{x,y}=t;
  if(t.st===1&&opts.fx){ctx.strokeStyle=c;ctx.globalAlpha=.45;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-(x-t.px)*4,y-(y-t.py)*4);ctx.stroke();ctx.globalAlpha=1}
  ctx.beginPath();
  switch(t.k){
    case'ice':ctx.moveTo(x,y-4.4);ctx.lineTo(x+3.7,y);ctx.lineTo(x,y+4.4);ctx.lineTo(x-3.7,y);ctx.closePath();break;
    case'crystal':ctx.moveTo(x,y-4.2);ctx.lineTo(x+3.8,y+2.8);ctx.lineTo(x-3.8,y+2.8);ctx.closePath();break;
    case'gas':ctx.arc(x,y,2.6,0,6.283);break;
    case'sun':ctx.arc(x,y,3.8,0,6.283);break;
    case'fire':ctx.arc(x,y,3.3,0,6.283);break;
    default:ctx.arc(x,y,3.1,0,6.283);
  }
  ctx.fillStyle=t.sel?'#fff':c;ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=OL;ctx.stroke();
  if(t.sel){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,1.5,0,6.283);ctx.fill()}
  else if(t.k==='fire'){ctx.fillStyle='#ffd24a';ctx.beginPath();ctx.arc(x,y,1.2,0,6.283);ctx.fill()}
  else if(t.k==='sun'){ctx.fillStyle='#fff3b0';ctx.beginPath();ctx.arc(x,y,1.4,0,6.283);ctx.fill()}
}
function draw(now){
  ctx.setTransform(1,0,0,1,0,0);
  if(bgC)ctx.drawImage(bgC,0,0);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  for(const tw of twinkle){ctx.globalAlpha=.2+.6*(.5+.5*Math.sin(now/1000*tw.s+tw.p));ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(tw.x,tw.y,1.6,0,6.283);ctx.fill()}
  ctx.globalAlpha=1;
  if(!G)return;
  const {s,ox,oy}=view;
  ctx.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
  const selP=new Set();for(const t of G.troops)if(t.sel&&!t.dead&&t.st===0)selP.add(t.p);
  const hot=G.line?planetAtXY(G.line.x,G.line.y):null;
  for(const p of G.planets)drawPlanet(p,selP.has(p.id),hot===p&&G.line&&hot!==G.line.p);
  for(const t of G.troops)if(!t.dead)drawTroop(t);
  ctx.lineCap='round';
  for(const sh of G.shots){ctx.strokeStyle='#ff7a1a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(sh.x,sh.y);ctx.lineTo(sh.x-(sh.x-sh.px)*3,sh.y-(sh.y-sh.py)*3);ctx.stroke();ctx.fillStyle='#ffcf3a';ctx.beginPath();ctx.arc(sh.x,sh.y,3.2,0,6.283);ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=OL;ctx.stroke()}
  ctx.lineCap='butt';
  if(opts.fx)for(const f of G.fx){const k=f.t/f.d,rr=f.r+8+k*24;ctx.globalAlpha=1-k;ctx.lineWidth=7*(1-k)+2;ctx.strokeStyle=OL;ctx.beginPath();ctx.arc(f.x,f.y,rr,0,6.283);ctx.stroke();ctx.lineWidth=4*(1-k)+1;ctx.strokeStyle=f.col;ctx.stroke()}
  ctx.globalAlpha=1;
  G.emotes=G.emotes.filter(e=>now-e.t<2600);
  for(const e of G.emotes){
    const k=(now-e.t)/2600,a=k<.1?k*10:k>.8?(1-k)*5:1,y=e.y-k*14,fs=Math.max(16,22/s*1.1);
    ctx.globalAlpha=a;ctx.font=`400 ${fs}px 'Lilita One',Nunito,sans-serif`;const w=ctx.measureText(e.e).width+fs*.9;
    ctx.fillStyle='#fff';ctx.strokeStyle=OL;ctx.lineWidth=3/s;
    rrect(e.x-w/2,y-fs*.8,w,fs*1.6,fs*.5);ctx.fill();ctx.stroke();
    ctx.fillStyle=e.col;ctx.fillRect(e.x-w/2+3/s,y+fs*.8-5/s,w-6/s,3/s);
    ctx.fillStyle=OL;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(e.e,e.x,y+fs*.05);
  }
  ctx.globalAlpha=1;
  if(G.me>=0&&G.t<8&&!G.over){const h=G.planets.find(p=>p.home&&p.owner===G.me);if(h){const a=Math.min(1,(8-G.t)/2),fs=Math.max(13,15/s),y=h.y-h.r-30-Math.sin(now/250)*3;ctx.globalAlpha=a;ctx.font=`400 ${fs}px 'Lilita One',Nunito,sans-serif`;const w=ctx.measureText('DU').width+fs*1.2;ctx.fillStyle=PCOL[G.me];rrect(h.x-w/2,y-fs*.75,w,fs*1.5,fs*.4);ctx.fill();ctx.lineWidth=3/s;ctx.strokeStyle=OL;ctx.stroke();strokeText('DU',h.x,y+fs*.04,fs);ctx.beginPath();ctx.moveTo(h.x-5/s,y+fs*.75);ctx.lineTo(h.x+5/s,y+fs*.75);ctx.lineTo(h.x,y+fs*.75+6/s);ctx.fillStyle=PCOL[G.me];ctx.fill();ctx.globalAlpha=1}}
  if(G.lasso){const L=G.lasso;ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(L.x,L.y,L.r,0,6.283);ctx.fill();ctx.setLineDash([10,8]);ctx.lineDashOffset=-now/40;ctx.lineWidth=6;ctx.strokeStyle=OL;ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0}
  if(G.line){const l=G.line,h=hot&&hot!==l.p?hot:null,tx=h?h.x:l.x,ty=h?h.y:l.y;ctx.setLineDash([12,9]);ctx.lineDashOffset=-now/30;ctx.beginPath();ctx.moveTo(l.p.x,l.p.y);ctx.lineTo(tx,ty);ctx.lineWidth=7;ctx.strokeStyle=OL;ctx.stroke();ctx.lineWidth=3.5;ctx.strokeStyle='#fff';ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;ctx.fillStyle=PCOL[G.me]||'#fff';ctx.beginPath();ctx.arc(tx,ty,6,0,6.283);ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=OL;ctx.stroke()}
}
function rrect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
export function drawPreview(c,mi,np,want){
  const W=c.clientWidth||150,Hh=c.clientHeight||Math.round(W*.75),d=Math.min(devicePixelRatio||1,2);c.width=W*d;c.height=Hh*d;
  const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.fillStyle='#14295e';x.fillRect(0,0,W,Hh);
  if(mi<0){x.fillStyle='rgba(255,255,255,.75)';x.font="400 38px 'Lilita One',sans-serif";x.textAlign='center';x.textBaseline='middle';x.fillText('?',W/2,Hh/2);return}
  const {WW,WH}=worldDims(np,want,390,760,false),P=buildMap(mi,WW,WH,np,want);
  const s=Math.min((W-10)/WW,(Hh-10)/WH),ox=(W-WW*s)/2,oy=(Hh-WH*s)/2;
  for(const p of P){x.fillStyle=p.home?PCOL[p.owner]:TYPE[p.type].c1;x.beginPath();x.arc(ox+p.x*s,oy+p.y*s,Math.max(1.8,p.r*s),0,6.283);x.fill();x.lineWidth=1.2;x.strokeStyle=OL;x.stroke()}
  x.globalAlpha=1;
}
export const previewAspect=(np,want)=>{const {WW,WH}=worldDims(np,want,390,760,false);return Math.max(.62,Math.min(1.6,WW/WH))};

/* ---------- HUD-Daten ---------- */
export function hudState(){
  if(!G)return null;
  const teams=G.teamIds.map(tm=>({team:tm,pts:teamPoints(tm),col:G.teams?(tm===0?'#46c8ff':'#ff5d73'):PCOL[tm],name:G.teams?'Team '+(tm===0?'Blau':'Rot'):G.players[tm].name,alive:G.players.some(p=>p.team===tm&&p.alive),mine:G.me>=0&&G.players[G.me].team===tm}));
  let sel=0;for(const t of G.troops)if(!t.dead&&t.sel)sel++;
  const hb=G.holdBy;
  return{t:G.t,target:G.target,total:G.total,teams,sel,hold:G.hold,holdBy:hb,holdT:G.holdT,holdMine:hb>=0&&G.me>=0&&G.players[G.me].team===hb,
    holdName:hb<0?'':(G.teams?'Team '+(hb===0?'Blau':'Rot'):G.players[hb]?G.players[hb].name:''),holdCol:hb<0?'#fff':(G.teams?(hb===0?'#46c8ff':'#ff5d73'):PCOL[hb]),
    online:G.role!=='local',meAlive:G.me>=0&&G.players[G.me].alive,map:MAPS[G.map].n,players:G.players.map(p=>({name:p.name,col:p.col,bot:p.bot,alive:p.alive,pts:points(p.id),team:p.team}))};
}

/* ---------- Eingabe ---------- */
function toWorld(cx,cy){const r=cv.getBoundingClientRect();return{x:(cx-r.left-view.ox)/view.s,y:(cy-r.top-view.oy)/view.s}}
function planetAtXY(x,y){if(!G)return null;let best=null,bd=1e9;for(const p of G.planets){const d=Math.hypot(p.x-x,p.y-y)-p.r;if(d<bd){bd=d;best=p}}return bd<18/view.s?best:null}
const planetAt=w=>planetAtXY(w.x,w.y);
const mine=t=>!t.dead&&t.o===G.me;
export function clearSel(){if(G)for(const t of G.troops)t.sel=false;hud()}
export function selectAll(){if(!live())return;for(const t of G.troops)if(mine(t))t.sel=true;vib(5);hud()}
function selectPlanet(p){clearSel();for(const t of G.troops)if(mine(t)&&t.st===0&&t.p===p.id)t.sel=true;vib(5)}
function lassoSelect(L){clearSel();for(const t of G.troops)if(mine(t)&&Math.hypot(t.x-L.x,t.y-L.y)<=L.r)t.sel=true;if(G.troops.some(t=>t.sel))vib(8)}
function issue(list,target,pt){
  const ids=list.filter(t=>!t.dead).map(t=>t.id);if(!ids.length)return;
  for(const t of list)t.sel=false;
  const c={ids,tp:target?target.id:-1,x:pt?Math.round(pt.x):0,y:pt?Math.round(pt.y):0};
  if(G.role==='client')H.onCmd(c);else command(G.me,c);
  G.st.sent+=ids.length;
  if(target)fx(target.x,target.y,target.r,'#ffffff',.45);else fx(pt.x,pt.y,6,'#ffffff',.4);
  vib(6);H.onHint(null);
}
const live=()=>G&&!G.demo&&!G.over&&!G.paused&&G.me>=0;
const ZMIN=.75,ZMAX=5;
function clampView(){
  const W=cv.clientWidth,Hh=cv.clientHeight,I=insetsFor(false,W),ww=G.WW*view.s,wh=G.WH*view.s,aw=W-I.l-I.r,ah=Hh-I.t-I.b;
  if(ww<=aw)view.ox=I.l+(aw-ww)/2;else view.ox=Math.min(I.l+60,Math.max(W-I.r-ww-60,view.ox));
  if(wh<=ah)view.oy=I.t+(ah-wh)/2;else view.oy=Math.min(I.t+60,Math.max(Hh-I.b-wh-60,view.oy));
}
function zoomAt(mx,my,ns,wm){ns=Math.max(view.s0*ZMIN,Math.min(view.s0*ZMAX,ns));view.s=ns;view.ox=mx-wm.x*ns;view.oy=my-wm.y*ns;clampView()}
function centerOn(wx,wy,ns){view.s=Math.max(view.s0*ZMIN,Math.min(view.s0*ZMAX,ns));view.ox=cv.clientWidth/2-wx*view.s;view.oy=cv.clientHeight/2-wy*view.s;clampView()}
export function zoomFit(){if(G){view.s=view.s0;view.ox=view.bx;view.oy=view.by}}
let lastTap={t:0,x:0,y:0},ptr=null,tapTimer=null,pinch=null;
const touches=new Map();
function bindInput(){
  const local=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
  cv.addEventListener('wheel',e=>{if(!live())return;e.preventDefault();const m=local(e);zoomAt(m.x,m.y,view.s*Math.exp(-e.deltaY*.0015),toWorld(e.clientX,e.clientY))},{passive:false});
  const startPinch=()=>{const [a,b]=[...touches.values()],r=cv.getBoundingClientRect();pinch={d0:Math.hypot(a.x-b.x,a.y-b.y)||1,s0:view.s,wm:toWorld((a.x+b.x)/2,(a.y+b.y)/2),r};ptr=null;if(tapTimer){clearTimeout(tapTimer);tapTimer=null}if(G){G.lasso=null;G.line=null}};
  cv.addEventListener('pointerdown',e=>{if(!live())return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2)startPinch()},true);
  cv.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&touches.size>=2){const [a,b]=[...touches.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoomAt((a.x+b.x)/2-pinch.r.left,(a.y+b.y)/2-pinch.r.top,pinch.s0*d/pinch.d0,pinch.wm);e.stopImmediatePropagation()}},true);
  const endTouch=e=>{touches.delete(e.pointerId);if(pinch){if(touches.size===0)pinch=null;ptr=null;e.stopImmediatePropagation()}};
  cv.addEventListener('pointerup',endTouch,true);cv.addEventListener('pointercancel',endTouch,true);
  cv.addEventListener('pointerdown',e=>{
    if(!live()||pinch)return;
    try{cv.setPointerCapture(e.pointerId)}catch(_){}
    const now=performance.now(),dbl=now-lastTap.t<330&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<44;
    if(dbl&&tapTimer){clearTimeout(tapTimer);tapTimer=null}
    const w=toWorld(e.clientX,e.clientY);
    ptr={id:e.pointerId,sx:e.clientX,sy:e.clientY,lx:e.clientX,ly:e.clientY,w0:w,w,p:planetAt(w),mode:dbl?'lasso':'pending'};
    if(e.pointerType==='mouse'&&e.button!==0){ptr.mode='pan';return}
    if(dbl)G.lasso={x:w.x,y:w.y,r:0};
  });
  cv.addEventListener('pointermove',e=>{
    if(!ptr||e.pointerId!==ptr.id||!G)return;
    const w=toWorld(e.clientX,e.clientY);ptr.w=w;
    const moved=Math.hypot(e.clientX-ptr.sx,e.clientY-ptr.sy);
    if(ptr.mode==='pending'&&moved>12){
      if(ptr.p&&ptr.p.owner===G.me&&Math.hypot(ptr.p.x-ptr.w0.x,ptr.p.y-ptr.w0.y)<=ptr.p.r+2){ptr.mode='line';G.line={p:ptr.p,x:w.x,y:w.y}}
      else{ptr.mode='lasso';G.lasso={x:ptr.w0.x,y:ptr.w0.y,r:0}}
    }
    if(ptr.mode==='pan'){view.ox+=e.clientX-ptr.lx;view.oy+=e.clientY-ptr.ly;ptr.lx=e.clientX;ptr.ly=e.clientY;clampView();return}
    if(ptr.mode==='lasso'&&G.lasso)G.lasso.r=Math.hypot(w.x-G.lasso.x,w.y-G.lasso.y);
    if(ptr.mode==='line'&&G.line){G.line.x=w.x;G.line.y=w.y}
  });
  cv.addEventListener('pointerup',e=>{
    if(!ptr||e.pointerId!==ptr.id||!G)return;
    const m=ptr.mode,P=ptr;ptr=null;
    if(!live()){G.lasso=G.line=null;return}
    if(m==='lasso'){
      const L=G.lasso;G.lasso=null;lastTap.t=0;if(!L)return;
      if(L.r<14/view.s){if(P.p&&P.p.owner===G.me)selectPlanet(P.p);else selectAll()}else lassoSelect(L);
    }else if(m==='line'){
      G.line=null;const tp=planetAt(P.w);
      if(tp&&tp!==P.p)issue(G.troops.filter(t=>mine(t)&&t.st===0&&t.p===P.p.id),tp);
    }else if(m==='pending'){
      lastTap={t:performance.now(),x:e.clientX,y:e.clientY};
      const sel=G.troops.filter(t=>mine(t)&&t.sel);
      if(P.p){if(sel.length)issue(sel,P.p);else if(P.p.owner===G.me){selectPlanet(P.p);H.onHint('tapPlanet')}}
      else if(sel.length){const w=P.w;tapTimer=setTimeout(()=>{tapTimer=null;if(live())issue(G.troops.filter(t=>mine(t)&&t.sel),null,w)},300)}
    }
    hud();
  });
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointercancel',()=>{ptr=null;if(G){G.lasso=null;G.line=null}});
}

/* ---------- Schleife ---------- */
let last=performance.now(),hudT=0;
function hud(){if(G&&!G.demo)H.onHud(hudState())}
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;
  if(G){
    if(G.role==='client'){clientInterp(t);for(const f of G.fx)f.t+=dt;G.fx=G.fx.filter(f=>f.t<f.d)}
    else if(!G.over&&!G.paused){step(dt);for(const f of G.fx)f.t+=dt;G.fx=G.fx.filter(f=>f.t<f.d)}
    if(G&&G.role==='host'&&!G.over&&t-G.snapAt>=SNAPMS){G.snapAt=t;H.onSnap(snapshot(false))}
  }
  draw(t);
  if(t-hudT>180){hudT=t;hud()}
  requestAnimationFrame(frame);
}
// Host-Simulation weiterlaufen lassen, wenn der Tab im Hintergrund ist (rAF pausiert dort)
setInterval(()=>{if(G&&G.role==='host'&&!G.over&&document.hidden){step(.25);H.onSnap(snapshot(false))}},250);
