// Orbit – kleine Sound-Effekte, live synthetisiert (keine Audiodateien nötig)
let ac=null,on=true,last={};
export function setSound(v){on=v}
export function unlock(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}}
function tone(f,d,type='sine',g=.06,slide=1,delay=0){
  if(!on||!ac)return;const t=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide!==1)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.01);v.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d+.03);
}
function whoosh(d=.25,g=.05){
  if(!on||!ac)return;const t=ac.currentTime,n=Math.floor(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);
  for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n);
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;f.type='bandpass';f.Q.value=1.2;
  f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(2600,t+d);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(f).connect(v).connect(ac.destination);s.start(t);
}
const gap=(k,ms)=>{const n=performance.now();if(last[k]&&n-last[k]<ms)return true;last[k]=n;return false};
export const sfx={
  tap(){if(gap('tap',40))return;tone(1046,.045,'sine',.035)},
  select(){if(gap('sel',60))return;tone(560,.08,'triangle',.045,1.5)},
  send(){if(gap('send',90))return;whoosh(.24,.045);tone(320,.16,'sine',.025,2)},
  capture(){if(gap('cap',120))return;tone(784,.12,'triangle',.05);tone(1175,.2,'triangle',.04,1,.08)},
  lost(){if(gap('lost',200))return;tone(392,.3,'sine',.05,.55)},
  notify(){tone(880,.09,'sine',.045);tone(1318,.14,'sine',.035,1,.08)},
  tick(){tone(1400,.03,'square',.012)},
  win(){[523,659,784,1046].forEach((f,i)=>tone(f,.32,'triangle',.055,1,i*.1))},
  lose(){[440,370,294].forEach((f,i)=>tone(f,.4,'sine',.05,1,i*.16))},
  levelup(){[659,784,988,1318].forEach((f,i)=>tone(f,.22,'triangle',.05,1,i*.07))}
};
