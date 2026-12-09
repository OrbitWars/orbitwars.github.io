// OrbitWars – Arcade: 100 Level in 10 Kapiteln + tägliche Herausforderung
const NAMES=['Zorax','Nyra','Kalon','Mira','Drax','Sola','Tyr','Orin','Vela','Rhea'];

export const CHAPTERS=[
 {n:'Erste Schritte',d:'Lerne die Grundlagen gegen schwache Gegner.',col:'#62d2ff',
  maps:[0,7,1,5,17,6,15,8,10,0],bots:[1,1,1,1,2,1,2,2,2,1],pl:[10,12,14,14,16,16,18,18,20,18],diff:[0,0,0,0,0,0,0,1,1,1],hold:60,
  types:{rock:50,gas:30,crystal:20},
  boss:{name:'Kommandant Krell',ab:['wave'],wave:30,start:22,d:'Schickt alle 30 Sekunden eine Angriffswelle auf deinen stärksten Planeten.'}},
 {n:'Feuer und Eis',d:'Feuer trifft doppelt, Eis hält doppelt und bremst Gegner.',col:'#ff8f4d',
  maps:[12,13,3,0,9,12,13,2,5,3],bots:[2,2,2,3,1,2,3,3,3,1],pl:[16,18,18,20,20,22,22,24,24,22],diff:[0,0,1,0,1,1,1,1,1,1],hold:60,
  types:{fire:40,ice:40,rock:20},intro:['fire','ice'],
  boss:{name:'Pyra',ab:['pyro'],start:24,home:'fire',d:'Alle ihre Truppen schießen Feuerbälle.'}},
 {n:'Kristallfieber',d:'Kristalle zählen doppelt – wer sie hält, gewinnt.',col:'#a8fff0',
  maps:[11,16,1,11,4,19,11,14,16,11],bots:[2,2,3,3,2,3,3,4,4,2],pl:[20,22,22,24,24,26,26,28,28,26],diff:[1,1,1,1,1,1,1,1,2,1],hold:60,
  types:{crystal:45,rock:25,gas:30},intro:['crystal'],
  boss:{name:'Kristallwächter',ab:['shield'],start:26,home:'crystal',d:'Seine Planeten erleiden zeitweise nur halben Schaden.'}},
 {n:'Im Nebel',d:'Du siehst nur, was in der Nähe deiner Planeten liegt.',col:'#a07bff',fog:1,
  maps:[0,6,10,17,2,15,8,6,0,10],bots:[2,2,3,3,1,3,4,4,4,2],pl:[20,22,24,24,26,26,28,28,30,28],diff:[1,1,1,1,1,1,2,1,2,1],hold:60,
  intro:['fog'],
  boss:{name:'Schattenfürst',ab:['swarm'],start:26,d:'Produziert fast doppelt so schnell – versteckt im Nebel.'}},
 {n:'Schwarze Löcher',d:'Schwarze Löcher verschlingen alles, was zu nah vorbeifliegt.',col:'#b48cff',holes:[1,1,2,1,2,2,2,3,3,2],
  maps:[0,1,16,5,3,19,10,0,16,1],bots:[2,3,3,3,1,3,4,4,5,2],pl:[22,24,24,26,26,28,28,30,30,30],diff:[1,1,1,1,1,1,2,2,2,1],hold:60,
  intro:['hole'],
  boss:{name:'Gravitor',ab:['titan'],start:26,d:'Seine Truppen halten doppelt so viel aus.'}},
 {n:'Festungen',d:'Gepanzerte Planeten – nur halber Schaden bei Angriffen.',col:'#d4dbe6',forts:[3,3,4,4,5,5,6,6,7,6],
  maps:[7,15,5,18,7,9,15,18,6,7],bots:[3,3,3,4,2,4,4,4,5,2],pl:[24,26,26,28,28,30,30,32,32,30],diff:[1,1,1,2,1,1,2,2,2,1],hold:60,
  intro:['fort'],
  boss:{name:'Bastion',ab:['shield','titan'],start:28,home:'fort',d:'Gepanzerte Festung, zähe Truppen, zeitweise Schutzschild.'}},
 {n:'Wurmlöcher',d:'Wurmlöcher verbinden zwei Orte – nutze die Abkürzung.',col:'#7cf2ff',worms:[1,1,1,2,2,2,2,3,3,2],
  maps:[17,0,4,3,17,19,6,0,4,17],bots:[3,3,3,4,2,4,4,5,5,2],pl:[26,28,28,30,30,32,32,34,34,32],diff:[1,1,2,1,1,2,2,2,2,1],hold:60,
  intro:['worm'],
  boss:{name:'Warp-Hexe',ab:['wave','swarm'],wave:22,start:28,d:'Schnelle Produktion und Angriffswellen alle 22 Sekunden.'}},
 {n:'Meteoritensturm',d:'Meteoriten rasen über die Karte – roter Streifen heißt: weg da!',col:'#ff5d73',met:[14,13,12,12,11,10,10,9,8,10],
  maps:[4,9,0,8,4,12,13,9,0,4],bots:[3,3,4,4,2,4,5,5,5,2],pl:[26,28,28,30,30,32,32,34,36,32],diff:[1,1,1,2,1,2,2,2,2,1],hold:60,
  intro:['meteor'],
  boss:{name:'Sturmkönig',ab:['frost','wave'],wave:26,start:28,home:'ice',d:'Bremst deine Truppen an allen seinen Planeten und greift in Wellen an.'}},
 {n:'Gegen die Uhr',d:'Gewinne, bevor die Zeit abläuft.',col:'#ffb547',limit:[360,340,330,320,310,300,280,270,260,300],
  maps:[0,2,14,11,5,16,19,2,14,0],bots:[2,3,3,3,1,4,4,4,5,2],pl:[22,24,26,26,26,28,28,30,30,28],diff:[1,1,1,2,1,2,2,2,2,1],hold:60,
  intro:['limit'],
  boss:{name:'Chronos',ab:['swarm','pyro'],start:30,home:'sun',d:'Produziert rasend schnell und schießt mit Feuer – und die Uhr tickt.'}},
 {n:'Galaxiekrieg',d:'Alles auf einmal. Nur die Besten erobern die Galaxie.',col:'#ffc94d',
  maps:[19,3,0,16,10,17,4,9,19,0],bots:[4,5,5,6,3,6,7,7,8,3],pl:[36,40,42,44,46,48,52,56,60,50],diff:[2,2,2,2,2,2,2,2,2,2],hold:60,mix:1,
  boss:{name:'Imperator Vex',ab:['wave','titan','swarm','shield'],wave:25,start:34,home:'sun',d:'Der Herrscher der Galaxie. Alle Fähigkeiten auf einmal.'}}
];

export const INTRO={
 fire:['Feuerplaneten','Truppen von Feuerplaneten schießen Feuerbälle und treffen doppelt.'],
 ice:['Eisplaneten','Eis-Truppen halten doppelt aus. Gegner werden in der Nähe langsamer.'],
 crystal:['Kristalle','Kristallplaneten zählen doppelt für den Sieg.'],
 fog:['Nebel','Du siehst nur Planeten in der Nähe deines Gebiets. Fliegende Truppen erkunden.'],
 hole:['Schwarzes Loch','Zieht fliegende Truppen an und verschlingt sie. Plane deine Wege drumherum.'],
 fort:['Festung','Angriffe richten nur halben Schaden an. Erobert ist sie fast unknackbar.'],
 worm:['Wurmloch','Fliegt eine Truppe hinein, kommt sie am Partner-Wurmloch wieder heraus.'],
 meteor:['Meteoriten','Ein roter Streifen warnt vor einem Meteoriten. Er zerstört alle Truppen auf seinem Weg.'],
 limit:['Zeitlimit','Du musst gewinnen, bevor die Uhr abläuft.'],
 boost:['Booster: Boost','Neu! Deine Planeten produzieren 8 Sekunden lang dreifach.'],
 shield:['Booster: Schild','Neu! Deine Planeten sind 8 Sekunden lang unverwundbar.'],
 rocket:['Booster: Rakete','Neu! Tippe auf den Button und dann auf einen Gegner-Planeten. Die Rakete vernichtet die meisten Truppen dort.']
};
export const ABIL_AT={boost:6,shield:16,rocket:26};
export const abilFor=n=>Object.keys(ABIL_AT).filter(k=>n>=ABIL_AT[k]);

function mul(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// Level n (1..100) → Spiel-Definition
export function level(n){
  const c=Math.floor((n-1)/10),i=(n-1)%10,C=CHAPTERS[c],boss=i===9,r=mul(n*131+7);
  const arc={abil:abilFor(n)};
  if(C.fog)arc.fog=1;if(C.holes)arc.holes=C.holes[i];if(C.forts)arc.forts=C.forts[i];if(C.worms)arc.worms=C.worms[i];if(C.met)arc.meteors=C.met[i];if(C.limit)arc.limit=C.limit[i];
  if(C.types&&(c>0||i<6))arc.types=C.types;
  if(C.mix){const all=[['fog',1],['holes',2],['forts',4],['worms',2],['meteors',11]],k=[0,1,2,3,4].sort(()=>r()-.5).slice(0,1+i%3);for(const j of k)arc[all[j][0]]=all[j][1];if(i===9)arc.meteors=12}
  const ally=!boss&&i===4&&c>0;
  const nb=C.bots[i];
  const bots=[];
  for(let k=0;k<nb;k++)bots.push({name:NAMES[(n+k*3)%NAMES.length],team:ally?(k===0?0:1):(boss?1:k+1)});
  if(boss)bots.unshift({name:C.boss.name,team:1,boss:{...C.boss}});
  const intro=[];
  if(i===0&&C.intro)intro.push(...C.intro);
  for(const k in ABIL_AT)if(ABIL_AT[k]===n)intro.push(k);
  let goal=boss?'Besiege den Boss: '+C.boss.name:ally?'Mit einem Verbündeten gegen die anderen':nb===1?'1 gegen 1':'Jeder gegen jeden';
  return{n,c,i,boss,ally,chapter:C,map:C.maps[i],planets:C.pl[i]+(boss?4:0),hold:C.hold,diff:C.diff[i],bots,teams:ally||boss,arc,seed:n,intro,goal};
}

// Tägliche Herausforderung: für alle gleich, ändert sich jeden Tag (deutsche Zeit)
export function dayKey(d=new Date()){const s=d.toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});return s}
export function daily(key=dayKey()){
  const num=+key.replace(/-/g,''),r=mul(num);
  const pick=a=>a[Math.floor(r()*a.length)];
  const rules=[['fog',1],['holes',2],['forts',5],['worms',2],['meteors',10],['limit',300]].sort(()=>r()-.5).slice(0,2);
  const arc={abil:['boost','shield','rocket'],types:pick([{fire:40,ice:40,rock:20},{crystal:45,gas:30,rock:25},{gas:50,fire:30,ice:20},null])||undefined};
  for(const [k,v] of rules)arc[k]=v;
  const nb=3+Math.floor(r()*3),bots=[];for(let k=0;k<nb;k++)bots.push({name:NAMES[(num+k)%NAMES.length],team:k+1});
  const bossDay=r()<.35;
  if(bossDay){const B=CHAPTERS[Math.floor(r()*10)].boss;bots.unshift({name:B.name,team:nb+1,boss:{...B}})}
  return{daily:key,map:Math.floor(r()*20),planets:28+Math.floor(r()*12),hold:60,diff:2,bots,teams:false,arc,seed:num%100000,intro:[],
    goal:(bossDay?'Boss-Tag! ':'')+rules.map(([k])=>INTRO[k==='meteors'?'meteor':k==='holes'?'hole':k==='forts'?'fort':k==='worms'?'worm':k][0]).join(' + ')};
}
