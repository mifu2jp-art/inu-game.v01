/* 音。録音素材は使わず、すべてWeb Audioでその場で合成する。曲も新しく作ったもの。
   使い方: sfx('名前') で効果音、sfx(鳴き方, 鳥) で鳴き声。曲と、続けて鳴る音（風、掃除機）は soundTick() が場面から決める。 */
const f0=m=>440*Math.pow(2,(m-69)/12);
class Synth{
  constructor(ctx){this.c=ctx;const c=ctx,g=v=>{const q=c.createGain();q.gain.value=v;return q};
    const lim=c.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.18;
    this.master=g(2);this.se=g(.7);this.bgm=g(.4);this.se.connect(this.master);this.bgm.connect(this.master);this.master.connect(lim);const soft=c.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;cv[i]=Math.tanh(x*1.25)*.9}soft.curve=cv;lim.connect(soft);soft.connect(c.destination);
    // 部屋の響き
    const n=c.sampleRate*1.1|0,ir=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}
    this.room=c.createConvolver();this.room.buffer=ir;const wet=g(.16);this.wetIn=g(1);this.wetIn.connect(this.room);this.room.connect(wet);wet.connect(this.master);
    const m=c.sampleRate*2,nb=this.noiseBuf=c.createBuffer(1,m,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<m;i++)d[i]=Math.random()*2-1;
    this.last={};this.loops={}}
  env(t,a,peak,d,to=this.se,wet=0){const g=this.c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(to);if(wet){const w=this.c.createGain();w.gain.value=wet*(to.gain?.value??1);g.connect(w);w.connect(this.wetIn)}return g}
  // 高さが動く音。fs=[[秒,Hz],…]
  tone(t,fs,peak,{type='sine',a=.005,d=.1,to,wet=0,vib=0,vr=0}={}){const o=this.c.createOscillator();o.type=type;o.frequency.setValueAtTime(fs[0][1],t);for(const [s,f] of fs.slice(1))o.frequency.exponentialRampToValueAtTime(f,t+s);
    if(vib){const l=this.c.createOscillator(),q=this.c.createGain();l.frequency.value=vr;q.gain.value=vib;l.connect(q);q.connect(o.frequency);l.start(t);l.stop(t+a+d+.05)}
    o.connect(this.env(t,a,peak,d,to,wet));o.start(t);o.stop(t+a+d+.05)}
  noise(t,f,q,peak,{a=.004,d=.08,type='bandpass',f2,wet=0,to=this.se}={}){const s=this.c.createBufferSource(),b=this.c.createBiquadFilter();s.buffer=this.noiseBuf;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+d);b.Q.value=q;s.connect(b);b.connect(this.env(t,a,peak,d,to,wet));s.start(t,Math.random()*1.5);s.stop(t+a+d+.05)}
  // 犬の声1声。ざらついた元の音を、口の形にあたる共鳴に通す。fs=[[秒,Hz],…]
  cry(t,k,fs,d,v=1,{breath=.35,a=.008,vib=0,vr=0}={}){const c=this.c,p=(k==='corgi'?.66:1)*(.96+Math.random()*.08),o=c.createOscillator(),m=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(fs[0][1]*p,t);for(const [s,f] of fs.slice(1))o.frequency.exponentialRampToValueAtTime(f*p,t+s);
    if(vib){const l=c.createOscillator(),q=c.createGain();l.frequency.value=vr;q.gain.value=vib;l.connect(q);q.connect(o.frequency);l.start(t);l.stop(t+a+d+.05)}
    for(const [f,q,g] of k==='corgi'?[[620,3.5,1],[1250,5,.55],[2500,6,.16]]:[[980,3.5,1],[1900,5,.6],[3300,6,.2]]){const b=c.createBiquadFilter(),h=c.createGain();b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f*.72,t);b.frequency.linearRampToValueAtTime(f*1.12,t+d*.3);b.frequency.linearRampToValueAtTime(f*.75,t+d);h.gain.value=g;o.connect(b);b.connect(h);h.connect(m)}
    m.gain.value=1;m.connect(this.env(t,a,.5*v,d,this.se,.35));o.start(t);o.stop(t+a+d+.05);if(breath)this.noise(t,k==='corgi'?900:1500,1.2,.16*v*breath,{a,d:d*.7})}
  play(n,k,t=this.c.currentTime+.01){const F=FX[n];if(!F||t-(this.last[n+k]??-9)<(F.gap??.03))return;this.last[n+k]=t;F(this,t,k)}
  // 曲の1音。オルゴール、つまびき、低音、和音
  note(t,m,inst,v=1){const f=f0(m),to=this.bgm;
    if(inst==='box'){this.tone(t,[[0,f]],.2*v,{d:1.5,to,wet:.6});this.tone(t,[[0,f*4.02]],.035*v,{d:.35,to})}
    if(inst==='pluck'){this.tone(t,[[0,f]],.2*v,{type:'triangle',d:.28,to,wet:.3});this.tone(t,[[0,f*2]],.05*v,{d:.12,to})}
    if(inst==='flute'){this.tone(t,[[0,f]],.17*v,{type:'triangle',a:.03,d:.42,to,wet:.5,vib:f*.006,vr:5.5})}
    if(inst==='bass')this.tone(t,[[0,f]],.3*v,{type:'triangle',d:.3,to});
    if(inst==='pad'){this.tone(t,[[0,f]],.055*v,{a:.35,d:2.2,to,wet:.6});this.tone(t,[[0,f*1.004]],.04*v,{type:'triangle',a:.35,d:2,to})}}
  // 鳴り続ける音。強さ0で止まる
  loop(n,v){let l=this.loops[n];if(!l){if(!v)return;const c=this.c,g=c.createGain();g.gain.value=0;g.connect(this.se);const s=c.createBufferSource(),b=c.createBiquadFilter();s.buffer=this.noiseBuf;s.loop=true;s.connect(b);b.connect(g);s.start();
      if(n==='wind'){b.type='bandpass';b.frequency.value=520;b.Q.value=.9;const o=c.createOscillator(),q=c.createGain();o.frequency.value=.7;q.gain.value=220;o.connect(q);q.connect(b.frequency);o.start()}
      else if(HISS[n]){[b.type,b.frequency.value,b.Q.value]=HISS[n];const o=c.createOscillator(),q=c.createGain();o.frequency.value=HISS[n][3];q.gain.value=b.frequency.value*.35;o.connect(q);q.connect(b.frequency);o.start()}
      else{b.type='lowpass';b.frequency.value=n==='vac'?700:2400;b.Q.value=n==='vac'?1:3;if(n==='vac')for(const [f,a] of [[92,.35],[184.6,.16],[371,.06]]){const o=c.createOscillator(),q=c.createGain();o.type='sawtooth';o.frequency.value=f;q.gain.value=a;o.connect(q);q.connect(b);o.start()}}
      l=this.loops[n]={g,v:0}}
    if(l.v!==v){l.v=v;l.g.gain.setTargetAtTime(v,this.c.currentTime,.18)}}
}
const mel=(s,t,ns,st,v=.16)=>ns.forEach((m,i)=>m&&s.tone(t+i*st,[[0,f0(m)]],v,{type:'triangle',d:.34,wet:.6}));
const HISS={pant:['bandpass',1500,1.1,2.6]};
const FX={
  // --- 犬の声（k=どちらの犬か）
  wan:(s,t,k)=>{s.cry(t,k,[[0,430],[.03,760],[.13,360]],.13,1);if(k!=='corgi')s.cry(t+.005,k,[[0,860],[.03,1300],[.1,700]],.08,.25)},   // ワン、キャン
  kuun:(s,t,k)=>s.cry(t,k,[[0,620],[.12,900],[.5,520]],.5,.26,{breath:.1,a:.06,vib:9,vr:7}),                                         // クーン
  growl:(s,t,k)=>s.cry(t,k,[[0,150],[.3,175],[.45,135]],.45,.45,{breath:.8,a:.05,vib:34,vr:29}),
  yip:(s,t,k)=>s.cry(t,k,[[0,900],[.04,1350],[.18,560]],.2,.85,{breath:.2}),
  huff:(s,t,k)=>s.noise(t,k==='corgi'?900:1400,1,.16,{a:.02,d:.09}),
  sneeze:(s,t)=>{s.noise(t,2600,.8,.3,{a:.03,d:.12,f2:900})},
  // --- 動き
  step:Object.assign((s,t)=>{s.noise(t,1100+Math.random()*500,1.2,.07,{a:.004,d:.035});s.noise(t+.07,900,1.2,.05,{d:.03})},{gap:.08}),
  sniff:(s,t)=>{for(let i=0;i<3;i++)s.noise(t+i*.1,2700,1.6,.09,{a:.02,d:.045})},
  lap:(s,t)=>{s.noise(t,1300,2.4,.11,{d:.04});s.tone(t,[[0,420],[.05,760]],.05,{d:.05})},
  crunch:(s,t)=>{for(let i=0;i<3;i++)s.noise(t+i*.05+Math.random()*.02,1700+Math.random()*1200,1.6,.17,{a:.002,d:.022})},
  brush:(s,t)=>s.noise(t,3300,.8,.13,{a:.12,d:.34,f2:2200}),
  foam:(s,t)=>{for(let i=0;i<4;i++)s.tone(t+Math.random()*.18,[[0,700+Math.random()*900],[.03,1500+Math.random()*700]],.025,{d:.03});s.noise(t,2400,1,.05,{a:.05,d:.14})},
  throw:(s,t)=>s.noise(t,600,1,.2,{a:.05,d:.2,f2:1800}),
  catch:(s,t)=>{s.noise(t,900,1.4,.2,{d:.05});mel(s,t+.03,[84,91],.05,.09)},
  pat:(s,t)=>s.tone(t,[[0,260],[.05,170]],.14,{d:.07}),
  call:(s,t)=>mel(s,t,[79,84],.1,.1),
  leap:(s,t)=>s.noise(t,800,.9,.17,{a:.01,d:.07}),
  whirl:(s,t)=>{for(let i=0;i<6;i++)s.noise(t+i*.05,700+i*70,1,.2*(1-i*.1),{a:.015,d:.035})},
  hurt:(s,t,k)=>{FX.yip(s,t,k);s.tone(t,[[0,260],[.22,80]],.2,{type:'triangle',d:.24});s.noise(t,800,.8,.13,{d:.12})},
  fallin:(s,t,k)=>{s.tone(t,[[0,900],[.5,240]],.1,{type:'triangle',d:.5});FX.yip(s,t,k)},
  home:(s,t)=>{mel(s,t,[69,73,76,81,0,78,81,85,0,83,81,0,88],.13,.15);for(let i=0;i<4;i++)FX.wan(s,t+1.75+i*.22,i%2?'corgi':'papi')},
  land:(s,t)=>{s.noise(t,900,1.5,.13,{d:.035});s.tone(t,[[0,230],[.05,150]],.11,{d:.06})},
  splash:(s,t)=>{s.noise(t,1700,.6,.2,{a:.01,d:.24,f2:700,wet:.2});for(let i=0;i<4;i++){const f=600+Math.random()*900;s.tone(t+.04+Math.random()*.2,[[0,f],[.05,f*1.7]],.05,{d:.05})}},
  shake:(s,t)=>{for(let i=0;i<13;i++)s.noise(t+i*.055,1200+(i%2)*300,.7,.22*(1-i*.05),{a:.01,d:.035})},
  spray:(s,t)=>s.noise(t,4600,.6,.13,{a:.05,d:.3}),
  put:(s,t)=>{s.tone(t,[[0,520],[.06,390]],.12,{d:.12,wet:.3});s.noise(t,2500,1.5,.06,{d:.04})},
  tap:(s,t)=>s.tone(t,[[0,880],[.03,700]],.07,{d:.05}),
  plop:(s,t)=>{s.noise(t,1300,1.6,.08,{d:.03});s.tone(t,[[0,310],[.03,190]],.04,{d:.035})},
  shine:(s,t)=>mel(s,t,[91,96,100],.07,.08),
  bond:(s,t)=>mel(s,t,[72,76,79,84],.11,.13),
  warn:(s,t)=>{for(let i=0;i<2;i++)s.tone(t+i*.14,[[0,1050]],.08,{type:'triangle',d:.09})},
  thud:(s,t)=>{s.tone(t,[[0,190],[.09,85]],.26,{d:.13});s.noise(t,700,1,.12,{d:.05})},
  clear:(s,t)=>mel(s,t,[72,76,79,0,77,81,84,0,88],.095),
  over:(s,t)=>mel(s,t,[79,76,72,0,67],.17,.13),
  shield:(s,t)=>{s.noise(t,3000,1.2,.14,{d:.12,f2:1200});mel(s,t,[88,83],.05,.09)},
  seed:(s,t)=>mel(s,t,[84,91],.06,.12),
  power:(s,t)=>mel(s,t,[72,79,84,88,91],.055,.13),
  caw:(s,t)=>{for(let i=0;i<2;i++){s.tone(t+i*.3,[[0,560],[.06,690],[.24,430]],.1,{type:'sawtooth',a:.02,d:.22,vib:70,vr:62});s.noise(t+i*.3,1300,2,.1,{a:.02,d:.2})}},
  rescue:(s,t)=>mel(s,t,[67,72,76,79,84,88],.09,.15),
  alarm:(s,t)=>{for(let i=0;i<3;i++)s.tone(t+i*.42,[[0,220],[.3,330]],.12,{type:'sawtooth',a:.05,d:.3})},
  boing:(s,t)=>{s.tone(t,[[0,170],[.1,420],[.3,300]],.2,{type:'triangle',d:.32,vib:30,vr:17});s.noise(t,500,1,.1,{d:.08})},
  stomp:(s,t)=>{s.noise(t,620,.8,.3,{d:.13,f2:240});s.tone(t,[[0,250],[.05,130],[.14,360]],.16,{type:'triangle',d:.14})},
  nib:Object.assign((s,t)=>{s.noise(t,3600,3,.1,{d:.02});s.tone(t,[[0,f0(86+[0,2,4,7,9][s.nib=((s.nib??-1)+1)%5])]],.07,{type:'triangle',d:.12,wet:.4})},{gap:.045}),
  heal:(s,t)=>mel(s,t,[76,81,84],.07,.13),
  plume:(s,t)=>mel(s,t,[81,85,88,93,97],.075,.12),
  leafy:(s,t)=>{s.noise(t,3400,1,.12,{a:.02,d:.14});mel(s,t+.05,[79,86],.07,.1)},
  dish:(s,t)=>{FX.splash(s,t);mel(s,t+.12,[74,78,81],.09,.11)},
  rideon:(s,t)=>mel(s,t,[88,0,88,93],.055,.08),
  good:(s,t)=>mel(s,t,[84,88],.07,.12),
};
/* 曲。1つの数字が8分音符1つの音の高さ（MIDI番号）、0は休み。c=1小節ごとの和音（低音, 和音…）、rest=くり返しの間の静けさ（秒） */
const SONGS={
  garden:{bpm:96,v:.72,lead:'pluck',rest:9,m:[79,0,76,79,84,0,79,0, 81,0,77,0,72,0,0,0, 74,0,77,81,79,0,77,0, 76,0,0,0,0,0,0,0, 79,0,76,79,84,0,88,0, 86,0,81,0,77,0,81,0, 79,0,77,74,71,0,74,0, 72,0,0,0,0,0,0,0, 81,0,0,84,81,0,77,0, 79,0,0,84,79,0,76,0, 77,0,76,74,76,0,72,0, 74,0,0,0,0,0,0,0, 81,0,0,84,89,0,86,0, 88,0,84,0,79,0,76,0, 77,0,81,79,74,0,71,0, 72,0,0,0,0,0,0,0],
    c:[[48,60,64],[53,60,65],[50,57,65],[48,60,64],[48,60,64],[53,57,65],[43,59,65],[48,60,64],[53,60,65],[48,60,64],[50,57,65],[43,59,62],[53,60,65],[48,60,64],[43,59,65],[48,60,64]]},
  night:{bpm:54,v:.55,lead:'box',rest:20,m:[72,0,0,0,69,0,0,0, 65,0,67,0,69,0,0,0, 70,0,0,0,67,0,0,0, 65,0,0,0,0,0,0,0],c:[[53,60,69],[50,57,65],[46,58,67],[53,60,65]]},
  walk:{bpm:126,v:.8,lead:'pluck',m:[81,0,0,76,78,0,81,0, 83,0,81,78,76,0,0,0, 74,0,0,78,81,0,78,0, 76,0,0,0,0,0,73,74, 76,0,0,73,69,0,73,0, 74,0,78,0,83,0,81,0, 80,0,76,0,78,0,80,0, 81,0,0,0,0,0,0,0, 85,0,0,83,81,0,78,0, 81,0,78,0,74,0,0,0, 76,0,78,76,73,0,69,0, 71,0,0,0,76,0,0,0, 85,0,83,81,78,0,81,0, 83,0,0,81,78,0,74,0, 76,0,80,0,83,0,80,0, 81,0,0,0,69,0,0,0],
    c:[[45,61,64],[50,62,66],[47,62,66],[52,59,64],[45,61,64],[50,62,66],[52,59,64],[45,61,64],[42,61,66],[50,62,66],[45,61,64],[52,59,68],[42,61,66],[50,62,66],[52,59,68],[45,61,64]]},
  treat:{bpm:132,v:.8,lead:'pluck',m:[79,0,84,0,83,81,79,0, 76,0,79,0,72,0,0,0, 77,0,81,0,79,77,76,0, 74,0,0,0,0,0,74,76, 77,0,76,77,81,0,77,0, 79,0,84,0,88,0,84,0, 86,0,83,0,79,0,81,83, 84,0,0,0,79,0,0,0, 81,0,84,81,77,0,81,0, 79,0,84,79,76,0,79,0, 78,0,81,0,86,0,84,81, 83,0,79,0,0,0,79,81, 82,0,81,79,77,0,74,0, 81,0,79,77,76,0,72,0, 74,0,77,0,81,0,83,0, 84,0,79,0,84,0,0,0],
    c:[[48,64,67],[48,60,64],[53,60,65],[43,59,62],[53,57,60],[48,60,64],[43,59,65],[48,60,64],[53,60,65],[48,60,64],[50,60,66],[43,59,62],[46,58,62],[45,57,60],[43,59,65],[48,60,64]]},
  fever:{bpm:168,v:.8,lead:'flute',arp:true,m:[84,0,88,91,0,88,84,0, 86,0,89,93,0,89,86,0, 88,0,91,96,0,91,88,0, 86,83,79,83,86,0,91,0, 89,0,93,89,84,0,89,0, 88,0,91,88,84,0,88,0, 86,0,89,86,83,0,86,0, 84,0,88,0,96,0,0,0],
    c:[[48,60,64],[53,60,65],[48,64,67],[43,59,62],[53,57,60],[48,60,64],[43,59,65],[48,60,64]]},
  boss:{bpm:152,v:.8,lead:'flute',arp:true,m:[76,0,76,79,0,76,82,81, 79,0,76,0,74,0,75,0, 76,0,76,79,0,83,82,0, 81,0,79,0,78,0,75,0, 84,0,84,83,0,79,81,0, 83,0,79,0,76,0,0,0, 81,0,79,78,0,75,78,0, 76,0,0,0,71,0,75,0],
    c:[[40,59,64],[40,59,67],[43,59,67],[47,57,63],[36,60,67],[40,59,64],[45,60,64],[47,57,63]]}
};
class Player{
  constructor(s){this.s=s;this.n=null}
  set(n){if(n===this.n)return;this.n=n;this.i=0;this.t=this.s.c.currentTime+(n==='boss'?.3:.7)}
  tick(ahead=.35){const g=SONGS[this.n];if(!g)return;const now=this.s.c.currentTime,st=30/g.bpm;if(this.t<now-.5)this.t=now+.05;
    while(this.t<now+ahead){const i=this.i,b=i%8,c=g.c[(i>>3)%g.c.length],m=g.m[i],t=this.t,s=this.s;if(m)s.note(t,m,g.lead,g.v);
      if(g.lead==='box'){if(b===0)for(const q of c)s.note(t,q,'pad',g.v)}
      else if(g.arp){s.note(t,[c[0]+12,c[1],c[2],c[1]+12,c[2],c[1],c[2],c[1]+12][b],'pluck',.32*g.v);if(b===0||b===3||b===6)s.note(t,c[0],'bass',.75*g.v)}
      else{if(b===0||b===4)s.note(t,c[0]+(b?7:0),'bass',.7*g.v);if(b===2||b===6)for(const q of c.slice(1))s.note(t,q,'pluck',.3*g.v)}
      this.t+=st;if(++this.i>=g.m.length){this.i=0;this.t+=g.rest||0}}}
}
/* ---- ゲームとのつなぎ ---- */
const SKEY='wanwan-niwa-sound',snd={on:true,se:70,bgm:40,s:null,p:null};       // 端末ごとの好みなので、セーブデータとは分けて残す
try{const d=JSON.parse(localStorage.getItem(SKEY));if(d){snd.on=d.on!==false;for(const k of ['se','bgm'])if(Number.isFinite(d[k]))snd[k]=clamp(d[k],0,100)}}catch{}
function soundLevel(){if(snd.s){const t=snd.s.c.currentTime;snd.s.master.gain.setTargetAtTime(snd.on?2:0,t,.03);snd.s.se.gain.setTargetAtTime(Math.pow(snd.se/100,1.5)*1.2,t,.03);snd.s.bgm.gain.setTargetAtTime(Math.pow(snd.bgm/100,1.5)*1.2,t,.03)}}
function soundSave(){try{localStorage.setItem(SKEY,JSON.stringify({on:snd.on,se:snd.se,bgm:snd.bgm}))}catch{}soundLevel()}
// ブラウザは、画面を操作するまで音を出せない。さらにiPhoneでは、ほかの画面から戻ると音の装置が止まったままになることがある。
// 止まった装置を再開させようとせず、画面を離れたら捨てて、戻って触ったときに作り直す
const awake=()=>!!snd.s&&snd.s.c.state==='running'&&!snd.stuck;
function soundDrop(){const s=snd.s;snd.s=snd.p=null;snd.stuck=false;if(s)try{s.c.close().catch(()=>{})}catch{}}
function soundWake(){if(!snd.on||document.hidden)return;const now=performance.now();
  try{if(awake())return;
    if(snd.s&&(snd.stuck||snd.s.c.state==='closed'||now-snd.tried>600))soundDrop();       // 前の操作で再開できなかった装置は捨てる
    if(!snd.s){const X=window.AudioContext||window.webkitAudioContext;if(!X)return;const c=new X();c.onstatechange=()=>window.soundUI?.();snd.s=new Synth(c);snd.p=new Player(snd.s);snd.tried=now;snd.ct=-1;snd.at=now;soundLevel()}
    if(snd.s.c.state!=='running')snd.s.c.resume().catch(()=>{})}
  catch(e){console.warn('音を使えません',e)}}
for(const e of ['pointerup','touchend','keydown','click'])addEventListener(e,soundWake,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)soundDrop();else soundBack()});
addEventListener('pagehide',soundDrop);addEventListener('pageshow',e=>{if(e.persisted)soundBack()});
// 戻った直後に鳴らせるブラウザなら、触らなくても続きが鳴る
function soundBack(){if(snd.tried)soundWake();window.soundUI?.()}
function sfx(n,k){if(snd.on&&awake())snd.s.play(n,k)}
function soundTick(){const s=snd.s;if(!s||!snd.on||s.c.state!=='running')return;
  // 「動作中」のはずなのに時計が進まないときは、固まったとみなす
  const now=performance.now();if(s.c.currentTime!==snd.ct){snd.ct=s.c.currentTime;snd.at=now;if(snd.stuck){snd.stuck=false;window.soundUI?.()}}else if(now-snd.at>1500&&!snd.stuck){snd.stuck=true;window.soundUI?.()}if(snd.stuck)return;
  const wk=walk&&!walk.stop?walk.rule:null,tr=treat&&!treat.stop?treat.rule:null;
  snd.p.set(treat?!tr||tr.end>0?null:tr.fever>0?'fever':'treat':walk?!wk||wk.end>0?null:wk.vac?'boss':'walk':isNight()?'night':'garden');snd.p.tick();
  s.loop('vac',wk?.vac&&!wk.vac.stop?.16:0);s.loop('wind',wk?.me.open?.12:0)}
