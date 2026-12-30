/* ===== 1. 調整用の数値（ここだけ変えれば釣り合いを変えられる） ===== */
const CFG={
  day:[7,20],                               // 起きている時間
  decay:{food:6,clean:3,mood:4,run:5},      // 1時間あたりの減り
  floor:20, full:90, low:40,                // 下限、断る基準、吹き出しを出す基準
  effect:{kibble:{food:45},meat:{food:20,mood:12},bath:{clean:65,mood:4},brush:{clean:22,mood:12},ball:{run:35,mood:18},tug:{run:22,mood:22},trick:{mood:9,food:3},stroke:{mood:8}},
  // 自由行動の選ばれやすさ（数が大きいほど多い）と、行動の間に休む秒数
  life:{papi:{explore:7,pester:3,pop:2.4,flit:2.4,walk:1,look:.5,lie:.25,spin:1.8,sniff:.8,shake:.4,drink:.6,bark:1,visit:.5,fly:3,roll:.3,hut:.3,scratch:.3,zoom:3.6,romp:3.4},
        corgi:{walk:3.6,look:1.8,sit:1.5,lie:.8,sploot:1.7,sniff:1.9,shake:.7,drink:.8,bark:.8,visit:1.2,fly:1.5,roll:1.2,hut:.5,scratch:.6,zoom:3.6,romp:4}},
  rest:{papi:[.08,.45],corgi:[.4,1.7]},
  speed:{papi:{walk:1.25,run:3.7},corgi:{walk:.95,run:3.9}},
  // 絆：1日に増える上限と、お世話ごとの増え方。pair=2匹の仲、own=その子とあなた
  bond:{cap:6, eat:{own:1,pair:1}, bath:{own:1}, brush:{own:1}, ball:{own:1,pair:1}, tug:{pair:2}, trick:{own:1}, stroke:{own:1}},
  // しつけ：覚える早さ。得意な芸は早い
  learn:{ok:9,ng:5,papi:{spin:1.7,paw:1.2,sit:1,down:.8,roll:.9},corgi:{sit:1.6,down:1.4,paw:1,spin:.8,roll:1.1}}
};
const LABEL={food:'おなか',clean:'毛なみ',mood:'きぶん',run:'うんどう'};
const WANT={food:'おなかがすいた',clean:'さっぱりしたい',mood:'かまってほしい',run:'走りたい'};
const TRICK={sit:'おすわり',paw:'おて',down:'ふせ',spin:'まわれ',roll:'ごろん'};
// 絆が届くと増えるしぐさ
const GROW={
  pair:[[20,'鼻と鼻であいさつする'],[45,'2匹で追いかけっこをする'],[75,'遊びに誘うおじぎをする'],[100,'ぴったりくっついて眠る']],
  own:[[20,'庭を開くと駆け寄ってくる'],[45,'なでると、おなかを見せる'],[75,'ボールをくわえて遊びに誘う'],[100,'あなたの前から離れず、見つめ続ける']]};
const KEY='wanwan-niwa-v1',KS=['papi','corgi'];
const $=s=>document.querySelector(s), rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const calm=matchMedia('(prefers-reduced-motion:reduce)');
/* ===== 2. 状態と保存 ===== */
const newDog=(name,o)=>({name,...o,bond:0,trick:{sit:0,paw:0,down:0,spin:0,roll:0}});
const OLDNAME={papi:'パピヨン',corgi:'コーギー'};                              // 前の版の初期の名前。変えていなければ、今の初期の名前になる
const fresh=()=>({version:1,savedAt:0,lastSeen:Date.now(),mode:'auto',pair:0,best:{walk:0,treat:0},road:{clear:0,got:[0,0,0]},treat:{clear:0,star:[0,0,0],best:[0,0,0,0]},today:{date:'',gain:{},stroke:{}},
  dogs:{papi:newDog('チャッピー',{food:45,clean:55,mood:55,run:50}),corgi:newDog('シェリー',{food:38,clean:50,mood:60,run:45})}});
// 外から来たデータは必ずここを通し、型と範囲を確かめる
function clean(d){
  if(!d||d.version!==1||!d.dogs)return null;const o=fresh(),num=(v,m)=>Number.isFinite(v)?Math.max(0,Math.min(m,v)):0,int=(v,m)=>Math.floor(num(v,m));
  for(const k of KS){const b=d.dogs[k],q=o.dogs[k];if(!b)return null;if(typeof b.name==='string'&&b.name.trim()&&b.name!==OLDNAME[k])q.name=b.name.trim().slice(0,12);
    for(const s in LABEL){if(!Number.isFinite(b[s]))return null;q[s]=num(b[s],100)}q.bond=num(b.bond,100);for(const t in TRICK)q.trick[t]=num(b.trick?.[t],100)}
  o.pair=num(d.pair,100);for(const k in o.best)o.best[k]=int(d.best?.[k],999999);
  o.road.clear=int(d.road?.clear,3);o.road.got=o.road.got.map((_,i)=>int(d.road?.got?.[i],7));   // 進んだステージと、見つけたメダル（ステージごとに3枚を2進数で）
  o.treat.clear=int(d.treat?.clear,3);for(const [k,m] of [['star',3],['best',999999]])o.treat[k]=o.treat[k].map((_,i)=>int(d.treat?.[k]?.[i],m));
  if(typeof d.today?.date==='string'){o.today.date=d.today.date.slice(0,12);for(const k of ['pair',...KS]){o.today.gain[k]=num(d.today.gain?.[k],CFG.bond.cap);o.today.stroke[k]=!!d.today.stroke?.[k]}}
  if(['auto','day','night'].includes(d.mode))o.mode=d.mode;if(Number.isFinite(d.lastSeen))o.lastSeen=Math.min(d.lastSeen,Date.now());if(Number.isFinite(d.savedAt))o.savedAt=d.savedAt;return o}
let S=null,hadLocal=false;
const readSave=k=>{try{return clean(JSON.parse(localStorage.getItem(k)))}catch{return null}};
S=readSave(KEY)||readSave(KEY+'-spare');   // いつものデータが壊れていたら、ひとつ前の控えから始める
hadLocal=!!S; S=S||fresh();
let spareAt=0,saveOK=true;
function save(){const now=S.savedAt=S.lastSeen=Date.now();try{const old=localStorage.getItem(KEY);localStorage.setItem(KEY,JSON.stringify(S));saveOK=true;if(old&&now-spareAt>6e4){spareAt=now;localStorage.setItem(KEY+'-spare',old)}}catch{saveOK=false}return saveOK}
// 自分で残すセーブ。3か所あり、押したときの状態をそのまま取っておく
const slotKey=n=>`${KEY}-slot${n}`,readSlot=n=>readSave(slotKey(n));
function writeSlot(n){save();try{localStorage.setItem(slotKey(n),JSON.stringify(S));return true}catch{return false}}
function loadSlot(n){const d=readSlot(n);if(!d)return false;d.lastSeen=Date.now();adopt(d);save();return true}   // 取っておいた間は、おなかなどが減らない
function adopt(d){S=d;const h=catchUp();refresh();return h}
const where=()=>$('#where').textContent='保存先: '+(window.APP?'このアプリの中だけ（この端末）':'このブラウザの中だけ');
/* ===== 3. 時間の経過 ===== */
const nightAt=t=>{const h=new Date(t).getHours();return h<CFG.day[0]||h>=CFG.day[1]};
const isNight=()=>S.mode==='night'||(S.mode==='auto'&&nightAt(Date.now()));
function dayHours(a,b){b=Math.min(b,a+14*864e5);let sum=0;for(let t=a;t<b;t+=6e5)if(!nightAt(t))sum+=Math.min(6e5,b-t);return sum/36e5}   // a〜bのうち、起きていた時間だけを数える
function catchUp(){const now=Date.now(),away=Math.max(0,now-S.lastSeen)/36e5,h=away?dayHours(S.lastSeen,now):0;
  for(const b of Object.values(S.dogs))for(const k in LABEL)if(b[k]>CFG.floor)b[k]=Math.max(CFG.floor,b[k]-CFG.decay[k]*h);S.lastSeen=now;return away}
const awayText=h=>isNight()?'2匹は眠っています':h<.5?'2匹がこちらに気づきました':h<4?'日なたでくっついて寝ていました':h<14?'庭を何周も走り回っていたようです':'2匹でずっと門のほうを見ていました';

/* ===== 4. 立体の舞台 ===== */
const R=new THREE.WebGLRenderer({canvas:$('#stage'),antialias:true,powerPreference:'high-performance'});
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.5,90);
// まわりから届く光：上は空、下は芝の照り返し
{const e=new THREE.Scene(),gr=canvasTex(8,64,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);for(const [t,k] of [[0,'#8fbbe0'],[.42,'#d5e2e4'],[.52,'#a3b58d'],[1,'#5f7848']])q.addColorStop(t,k);c.fillStyle=q;c.fillRect(0,0,w,h)});e.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({map:gr,side:THREE.BackSide})));
 for(const [x,y,z,w,h,i] of [[-4,3.4,2.5,3.4,3.4,5],[4,3,3,2,2,1.4]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i*.94),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)}scene.environment=new THREE.PMREMGenerator(R).fromScene(e,.03).texture}
const sun=new THREE.DirectionalLight(0xffffff,1.5);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.03;sun.shadow.bias=-.0004;sun.shadow.radius=3;
function homeSun(){sun.position.set(-5.5,10,6.2);sun.target.position.set(0,.6,-1.2);Object.assign(sun.shadow.camera,{left:-6.4,right:6.4,top:6.2,bottom:-5.4,near:1,far:26});sun.shadow.camera.updateProjectionMatrix()}homeSun();
const C=buildGarden(scene),B={papi:new Dog('papi',scene),corgi:new Dog('corgi',scene)};
const SKY={day:{sun:'#fff0d6',i:1.9,ex:.98,env:.82},eve:{sun:'#ffb070',i:1.75,ex:.95,env:.6},night:{sun:'#9db4f0',i:.55,ex:1,env:.2}};
const mood={i:1.9,ex:1,env:1,sun:lin('#fff0dc')};
const skyName=()=>{const h=new Date().getHours();return isNight()?'night':S.mode==='auto'&&h>=16?'eve':'day'};
function sky(k){const n=treat?'t'+treat.look:walk?walk.sky:skyName(),s=SKY[n];for(const q of ['i','ex','env'])mood[q]=mixN(mood[q],s[q],k);mood.sun.lerp(lin(s.sun),k);sun.intensity=mood.i;sun.color.copy(mood.sun);R.toneMappingExposure=mood.ex;if(!gameOn)gardenSky(k,n);
  if(Math.abs(envNow-mood.env)>.004){envNow=mood.env;for(const m of mats)m.envMapIntensity=m.userData.e*envNow}}
const mats=new Set();let envNow=-1;const enlist=o=>{o.traverse(q=>{const m=q.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1};enlist(scene);
// カメラ：庭全体、または1匹に寄る
const view={mode:'all',care:null,c:V(0,1,0),d:12,up:.16};
function camera(dt){
  const a=cam.aspect,t=Math.tan(cam.fov*Math.PI/360),fit=(w,h)=>Math.max(w/2/(t*a),h/2/t);
  if(view.fixed){const f=view.fixed,d=fit(f.w,f.h)+.6;cam.position.set(f.c.x,f.c.y+(f.up||0)*d,d);cam.lookAt(f.c);return}
  const wide=a>1.1;let c=V(wide?.3:0,wide?.75:1.6,wide?-.4:-1.1),d=fit(6.5,wide?7:7.6)+1,up=wide?.33:.29;const kame=!view.care&&view.mode==='kame',near=view.care||(view.mode!=='all'&&!kame?{b:[view.mode]}:null);
  if(near){c=V(0,0,0);for(const k of near.b)c.add(B[k].pos);c.divideScalar(near.b.length);c.y+=(near.y??.5)+(a<1?.32:.05);const sx=near.b.length>1?Math.abs(B.papi.pos.x-B.corgi.pos.x)+2.05:0;d=fit(Math.max(near.w||2.1,sx),near.h||1.9)+Math.max(.4,c.z);c.x=clamp(c.x,-3,3);up=near.up??.15}
  if(kame){c=V(mixN(POND.x+.1,C.kame.x,.75),.12,mixN(POND.z,C.kame.z,.6));d=fit(1.75,1.35)+c.z*.6;up=.24}
  const k=dt<0||calm.matches?1:1-Math.exp(-2.6*dt);view.c.lerp(c,k);view.d=mixN(view.d,d,k);view.up=mixN(view.up,up,k);
  cam.position.set(view.c.x*.86,view.c.y+view.d*view.up,view.d+view.c.z*.4);cam.lookAt(view.c.x,view.c.y,view.c.z)}
let ratio=Math.min(devicePixelRatio||1,2.5);
function size(){const m=$('main'),w=m.clientWidth,h=m.clientHeight;R.setPixelRatio(ratio);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();camera(-1)}

/* ===== 5. 動きの進行：1匹ずつ独立した筋書きを持ち、新しい筋書きが始まると前のものは止まる ===== */
const STOP=Symbol(),timers=[];let clock=0,walk=null,treat=null,gameOn=false,busy=false;
class Actor{
  constructor(k){this.k=k;this.b=B[k];this.turn=0;this.free=false;this.move=null}
  get o(){return A[this.k==='papi'?'corgi':'papi']}
  // 筋書きの中で使う待ち時間。途中で別の筋書きに変わっていたら中断する
  tools(){const me=++this.turn;this.free=false;this.move=null;const a=this;return s=>new Promise((ok,no)=>timers.push({t:clock+s,f:()=>me===a.turn?ok():no(STOP)}))}
  set(o){Object.assign(this.b.want,o)}
  calm(){const y=this.b.want.yaw,wet=this.b.want.wet;Object.assign(this.b.want,POSE,{yaw:y,wet,gape:.55});this.b.nib=this.b.shake=this.b.whirl=0;this.b.spin=0;this.b.air=0}
  // 芝の上を歩く、走る。向きを変えてから進む
  async go(w,x,z,{run=false,face=null,sp}={}){const b=this.b,p0=b.pos.clone(),p1=V(x,0,z),d=p0.distanceTo(p1);if(d>.06){const y=Math.atan2(p1.x-p0.x,p1.z-p0.z);let dy=(y-b.p.yaw)%6.283;if(dy>3.1416)dy-=6.283;if(dy<-3.1416)dy+=6.283;this.set({yaw:y,hy:clamp(dy,-.7,.7),nk:0,sit:0,lie:0,sploot:0});await w(run?.1:.12+Math.min(.45,Math.abs(dy)*.2));this.set({hy:0,gape:run?1:.6,ear:run?.8:0,wag:run?.5:.45});
      const T=d/(sp||CFG.speed[this.k][run?'run':'walk'])+(run?.12:.08);this.move={p0,p1,T,t:0,run};if(run)for(let i=0;i<T/.21;i++)timers.push({t:clock+i*.21,f:()=>this.move&&sfx('step')});await w(T);this.move=null;b.pos.copy(p1);b.air=b.vy=0;this.set({ear:0})}
    if(face!==null){this.set({yaw:face});await w(.35)}}
  // 弧を描いて跳ぶ
  async leap(w,to,h=.35){const b=this.b,p0=b.pos.clone(),d=p0.distanceTo(to),T=.32+.14*d;if(Math.hypot(to.x-p0.x,to.z-p0.z)>.2)this.set({yaw:Math.atan2(to.x-p0.x,to.z-p0.z)});this.set({crouch:1});await w(.16);sfx('leap',this.k);this.set({crouch:0,gape:1});this.move={p0,p1:to.clone(),T,t:0,h,jump:true};await w(T);this.move=null;b.pos.copy(to);b.air=0;b.vy=0;sfx('land');this.set({crouch:.7});await w(.12);this.set({crouch:0})}
}
const A={papi:new Actor('papi'),corgi:new Actor('corgi')},ACT2=[A.papi,A.corgi];
const SPOTS=[[-2.7,1.6],[-1.5,1.9],[-.4,1.5],[.8,2.0],[2.2,1.2],[2.9,0],[2.8,-2.1],[1.0,-2.4],[.2,-1.2],[-.9,-.5],[-2.8,-1.2],[.9,-.3],[-1.2,.7],[.3,.4]];
const away=(a,n=.95)=>SPOTS.filter(([x,z])=>{const o=a.o,q=o.move?o.move.p1:o.b.pos;return Math.hypot(x-q.x,z-q.z)>n&&Math.hypot(x-a.b.pos.x,z-a.b.pos.z)>.4});
const nm=k=>S.dogs[k].name;
let lastSay=-99;// 句読点の後ろだけで折り返せるように、区切りを入れて表示する
const say=t=>{$('#msg').replaceChildren(...(t.match(/[^。、]+[。、]*|[。、]+/g)||[]).flatMap(q=>[q,document.createElement('wbr')]));lastSay=clock}, murmur=t=>{if(!busy&&clock-lastSay>6)say(t)};
const bark=(a,n=1,v='wan')=>{for(let i=0;i<n;i++)timers.push({t:clock+.01+i*.34,f:()=>{sfx(v,a.k);const w=a.b.want,g=w.gape;w.gape=1.1;w.hp-=.16;timers.push({t:clock+.13,f:()=>{w.gape=g>1?.55:g;w.hp+=.16}})}})};
const face=()=>rnd(-.45,.45),inX=x=>clamp(x,-FIELD.x,FIELD.x),inZ=z=>clamp(z,FIELD.z0,FIELD.z1);
const nearHut=p=>Math.hypot(p.x-HUT.x,p.z-HUT.z)<1.3;           // 犬小屋の中か、入り口の段の上
// 庭を大きく回る走り道。ハードルのそばを通ると、ひとりでに跳びこえる
const LOOPS=[[[2.7,1.5],[2.9,-1.0],[.6,-1.7],[-1.2,-.4],[-2.9,.6],[-1.4,1.9],[.9,1.2]],[[-2.8,1.3],[-1.4,.1],[.9,-1.1],[2.7,-1.7],[2.9,.7],[.4,2.0]],[[.2,-2.2],[2.8,-1.0],[1.6,1.6],[-1.1,1.0],[-2.9,-.2],[-1.0,-1.2],[.6,.6]]];

// --- 自由行動 ---
const LIFE={
  async walk(a,w){const s=pick(away(a));if(s)await a.go(w,s[0],s[1],{run:Math.random()<.45,face:Math.random()<.6?face():null})},
  async look(a,w){for(let i=0;i<3;i++){a.set({hy:rnd(-.9,.9),hp:rnd(-.2,.15)});await w(rnd(.5,1.2))}a.set({yaw:0,hy:0,hp:0});await w(.4);a.set({hr:pick([-.4,.4]),ear:-.3});murmur(`${nm(a.k)}が首をかしげてこちらを見ています`);await w(1.7)},
  async sit(a,w){a.set({yaw:face(),sit:1});murmur(`${nm(a.k)}がちょこんと座りました`);await w(1.6);for(let i=0;i<2;i++){a.set({hy:rnd(-.7,.7)});await w(rnd(.9,1.8))}a.set({hy:0,wag:.9});await w(1.4)},
  async lie(a,w){a.set({yaw:rnd(-1,1),lie:1});murmur(`${nm(a.k)}が芝の上でひと休みしています`);await w(2.4);a.set({hp:.28,shut:1,gape:0,wag:0});await w(rnd(5,9))},
  async sploot(a,w){a.set({yaw:pick([-1,1])*rnd(1.2,2.3),sploot:1});murmur(`${nm(a.k)}が後ろ足をのばして、ぺたんと伏せました`);await w(1.6);a.set({hy:-a.b.want.yaw*.35,wag:1});await w(2.6);a.set({hp:.3,hy:0,shut:1,gape:0,wag:.2});await w(rnd(3,6))},
  async spin(a,w){murmur(`${nm(a.k)}がしっぽを追いかけて回っています`);await turnAround(a,w,2);a.set({yaw:0});bark(a);await w(.9)},
  async sniff(a,w){const s=pick(away(a));if(s)await a.go(w,s[0],s[1]);murmur(`${nm(a.k)}が草花のにおいをかいでいます`);a.set({nk:.95,hp:.25,gape:0});await w(.5);for(let i=0;i<3;i++){a.b.nib=.5;sfx('sniff');a.set({hy:rnd(-.4,.4)});await w(rnd(.6,1.1))}a.b.nib=0;a.set({nk:0,hp:0,hy:0});await w(.4);if(Math.random()<.3){sfx('sneeze',a.k);a.set({hp:.5});await w(.15);a.set({hp:0});await w(.5)}},
  async shake(a,w){a.b.shake=1;sfx('shake');await w(.8);a.b.shake=0;await w(.3)},
  async scratch(a,w){a.set({sit:1,yaw:face(),hr:.35,hy:.3});await w(.6);a.b.shake=.18;a.set({shut:.6});for(let i=0;i<5;i++){sfx('sniff');await w(.2)}a.b.shake=0;a.set({hr:0,hy:0,shut:0});await w(.7)},
  async drink(a,w){const [x,z]=C.waterAt;if(Math.hypot(a.o.b.pos.x-x+.55,a.o.b.pos.z-z-.2)<.8)return LIFE.look(a,w);await a.go(w,x-.62,z+.18);a.set({yaw:Math.PI/2+.25,nk:.8,hp:.12});murmur(`${nm(a.k)}が水を飲んでいます`);await w(.6);a.b.nib=.7;for(let i=0;i<6;i++){sfx('lap');await w(.3)}a.b.nib=0;a.set({nk:0,hp:-.05,gape:.8});await w(.8)},
  async bark(a,w){a.set({yaw:0,wag:1});await w(.4);bark(a,2);murmur(`${nm(a.k)}が「${a.k==='papi'?'キャンキャン':'ワンワン'}」と呼んでいます`);await w(1.1);const o=a.o;if(o.free&&Math.random()<.5){bark(o)}await w(.5)},
  async roll(a,w){a.set({yaw:rnd(.8,2.2)*pick([-1,1]),lie:1});await w(.7);a.set({belly:1,lie:0,gape:1,wag:.8});murmur(`${nm(a.k)}がごろんと、おなかを見せています`);await w(.7);for(let i=0;i<5;i++){a.set({roll:i%2?.22:-.22,hy:i%2?.3:-.3});await w(.42)}a.set({roll:0,hy:0});await w(1.6);a.set({belly:0,lie:1});await w(.8)},
  // 蝶を見上げて、跳びつく
  async fly(a,w){if((C.nightK||0)>.4)return LIFE.look(a,w);const f=C.fly[a.k==='papi'?0:1];murmur(`${nm(a.k)}が蝶を追いかけています`);for(let i=0;i<3;i++){const x=inX(f.position.x),z=inZ(f.position.z);if(Math.hypot(a.o.b.pos.x-x,a.o.b.pos.z-z)>.7)await a.go(w,x,z,{run:true,sp:3});a.set({hp:-.5});await w(.35);const p=a.b.pos.clone();p.x=inX(p.x+rnd(-.2,.2));await a.leap(w,p,.3)}a.set({hp:-.35,gape:1});await w(1)},
  async zoom(a,w){murmur(pick([`${nm(a.k)}が庭を全力で走っています`,`${nm(a.k)}が風を切って走っています`]));const L=pick(LOOPS),s=(Math.random()*L.length)|0,d=pick([1,-1]);for(let i=0;i<L.length;i++){const [x,z]=L[(s+d*i+L.length*2)%L.length];await a.go(w,x+rnd(-.2,.2),z+rnd(-.2,.2),{run:true})}a.set({bow:1,yaw:face(),wag:1.2,gape:1.1});await w(1.1)},
  // 2匹でならんで庭を走り回る
  async romp(a,w){if(!ready(a))return LIFE.zoom(a,w);await duo(a,w,async(o,wo,w)=>{murmur(pick(['2匹で庭を走り回っています','2匹が競争しています','2匹がじゃれ合いながら走っています']));bark(a);const L=pick(LOOPS),s=(Math.random()*L.length)|0,d=pick([1,-1]),P=[...L,...L.slice(0,2)].map((_,i)=>L[(s+d*i+L.length*2)%L.length]),run=async(q,t,wait)=>{await t(wait);const s=q.k==='papi'?.42:-.42;for(const [x,z] of P)await q.go(t,inX(x-s*.4),inZ(z+s),{run:true})};await both(run(a,w,.01),run(o,wo,.24));for(const q of [a,o])q.set({yaw:face(),gape:1.2,wag:1.2});await w(1.2)})},
  // 犬小屋に入って、顔だけ出す
  async hut(a,w){if(a.o.inHut)return LIFE.lie(a,w);a.inHut=true;try{const [ix,iz]=hutAt(0,.0),[dx,dz]=hutAt(0,1.45);await a.go(w,dx,dz);await a.go(w,ix,iz);a.b.pos.y=.13;await turnAround(a,w,1);a.set({yaw:HUT.ry});await w(.4);const [fx,fz]=hutAt(0,.36);a.move={p0:a.b.pos.clone(),p1:V(fx,.15,fz),T:.6,t:0};await w(.6);a.move=null;a.set({lie:1,hy:-.1});murmur(`${nm(a.k)}が犬小屋から顔を出しています`);await w(3);a.set({hp:.25,shut:1,gape:0,wag:0});await w(rnd(4,8));a.set({shut:0,lie:0,hp:0});await w(.7);await a.go(w,dx,dz)}finally{a.inHut=false}},
  // もう1匹のそばへ行く。相手も休んでいれば、くっつく
  async visit(a,w){const o=a.o;if(!o.free||o.inHut)return LIFE.walk(a,w);const s=a.b.pos.x<o.b.pos.x?-1:1,x=inX(o.b.pos.x+s*.72);await a.go(w,x,o.b.pos.z+.02);if(!o.free||Math.abs(o.b.pos.x-x)>.95)return;
    await duo(a,w,async(o,wo,w)=>{const L=a.b.pos.x<o.b.pos.x?a:o,Q=L===a?o:a;L.set({yaw:.35,hy:.5});Q.set({yaw:-.35,hy:-.5});murmur(`${nm(a.k)}が${nm(o.k)}に寄り添いました`);sfx('kuun',a.k);await w(1.2);if(Math.random()<.5+S.pair/250){a.set({hp:.1,gape:.2});a.b.nib=.7;o.set({shut:1,hr:a===L?-.2:.2});for(let i=0;i<4;i++){sfx('lap');await w(.35)}a.b.nib=0}
      for(const q of [a,o])q.set({lie:1,hp:.26,shut:1,gape:0,wag:.25});L.set({hy:.25,hr:.12,yaw:.18});Q.set({hy:-.25,hr:-.12,yaw:-.18});await w(rnd(7,11))})}
};
const hutAt=(x,z)=>{const c=Math.cos(HUT.ry),s=Math.sin(HUT.ry);return[HUT.x+x*c+z*s,HUT.z-x*s+z*c]};
async function turnAround(a,w,n){const y=a.b.p.yaw;for(let i=1;i<=n*4;i++){a.set({yaw:y+i*Math.PI/2,hy:.5,wag:1});a.b.p.yaw=a.b.p.yaw;await w(.17)}a.set({hy:0});a.b.want.yaw=y;}
// 2匹で行う動き。どちらかが呼ばれたら、残りの1匹は自由行動に戻る
async function duo(a,w,fn){const o=a.o,wo=o.tools(),to=o.turn,ta=a.turn;o.calm();
  try{await fn(o,wo,s=>w(s).then(()=>{if(o.turn!==to)throw STOP}))}catch(e){if(e===STOP&&a.turn===ta&&!busy&&!isNight())a.live();throw e}
  finally{if(o.turn===to&&!busy&&!isNight())o.live()}}
const ready=a=>a.o.free&&!a.o.inHut;
// --- パピヨンの性格：好奇心旺盛で、落ち着きがない ---
// 気になる物 [名前, x, z, 向き]。近くまで走って行って、ちょっと調べて、すぐ次へ移る
const CURIO=[['ランタン',-.75,-2.25,3.1],['水入れ',.35,-2.2,-1.75],['ハードル',1.55,-.75,2.9],['ハードル',-1.9,.95,-2.8],['犬小屋',HUT.x+.75,HUT.z+1.45,-2.7],['植え込み',1.1,-2.6,3.1],['木の根もと',2.95,-2.6,2.95],['飛び石',.45,.05,2.6],['たんぽぽ',-2.6,1.7,-.7],['たんぽぽ',2.5,1.5,.8],['虫',-.6,1.7,.2],['虫',1.9,.4,1.4],['落ち葉',2.9,-1.7,1.7],['池のカメ',-.7,2.3,.05],['池のカメ',.25,2.3,-.15],['池',-1.5,2.35,.45]];
const freeAt=(a,x,z)=>{const q=a.o.move?a.o.move.p1:a.o.b.pos;return Math.hypot(x-q.x,z-q.z)>.8};
Object.assign(LIFE,{
  async explore(a,w){const n=3+(Math.random()*3|0),seen=new Set();for(let i=0;i<n;i++){const c=CURIO.filter(c=>!seen.has(c)&&freeAt(a,c[1],c[2])&&Math.hypot(c[1]-a.b.pos.x,c[2]-a.b.pos.z)>.8);if(!c.length)break;const s=pick(c);seen.add(s);
      await a.go(w,s[1],s[2],{run:true,sp:rnd(2.6,3.7)});murmur(pick([`${nm(a.k)}が${s[0]}を調べています`,`${nm(a.k)}は${s[0]}が気になるようです`,`${nm(a.k)}が${s[0]}を見つけました`]));a.set({yaw:s[3],ear:-.35,wag:1.2,hp:.1});await w(.22);
      if(Math.random()<.65){a.set({nk:.8,hp:.2,gape:0});a.b.nib=.6;sfx('sniff');await w(rnd(.3,.6));if(Math.random()<.4){sfx('sniff');await w(.3)}a.b.nib=0;a.set({nk:0,hp:-.1})}else{a.set({hr:pick([-.4,.4])});await w(rnd(.3,.55));a.set({hr:0})}
      if(Math.random()<.25){bark(a);await a.leap(w,a.b.pos.clone(),.2)}a.set({hy:pick([-.9,.9]),hp:-.1});await w(rnd(.12,.3))}a.set({hy:0,hp:0,ear:0})},
  // その場で跳ねながら、背のびして遠くを見る
  async pop(a,w){a.set({yaw:face(),wag:1.4});murmur(pick([`${nm(a.k)}がぴょんぴょん跳ねて、遠くを見ています`,`${nm(a.k)}は、じっとしていられません`]));for(let i=0;i<3+(Math.random()*2|0);i++){a.set({hy:pick([-.6,.6]),hp:-.15});await a.leap(w,a.b.pos.clone(),rnd(.2,.36))}if(Math.random()<.6){a.set({beg:1,hp:-.05});for(const y of [-.6,.6]){a.set({hy:y});await w(.45)}a.set({beg:0,hy:0});await w(.2)}},
  // 座ったと思ったら、すぐ別の物に気を取られて走り出す
  async flit(a,w){a.set({yaw:face(),sit:1,wag:1.2});await w(rnd(.6,1.1));a.set({hy:pick([-1,1]),ear:-.4});await w(.35);murmur(`${nm(a.k)}が、何かに気づいて飛び出しました`);a.set({sit:0});await w(.12);const s=pick(away(a));if(s)await a.go(w,s[0],s[1],{run:true});a.set({hy:-.9});await w(.3);a.set({hy:.9});await w(.35);a.set({hy:0})},
  // コーギーのまわりをぐるぐる回って、遊びにさそう。コーギーは落ち着いて目で追う
  async pester(a,w){const o=a.o,still=()=>!o.inHut&&!o.move;if(!still())return LIFE.explore(a,w);murmur(`${nm(a.k)}が${nm(o.k)}のまわりをぐるぐる回っています`);const c=o.b.pos.clone(),d=pick([1,-1]);let g=Math.atan2(a.b.pos.x-c.x,a.b.pos.z-c.z);for(let i=0;i<8;i++){if(!still()||o.b.pos.distanceTo(c)>.3)break;const x=c.x+Math.sin(g)*1.1,z=c.z+Math.cos(g)*.95;await a.go(w,inX(x),inZ(z),{run:true,sp:2.8});if(o.free&&!o.move&&!o.b.want.shut){let y=(g-o.b.want.yaw)%6.283;if(y>3.1416)y-=6.283;if(y<-3.1416)y+=6.283;o.set({hy:clamp(y,-.8,.8)})}g+=d*.8}
    if(still()){a.set({yaw:Math.atan2(o.b.pos.x-a.b.pos.x,o.b.pos.z-a.b.pos.z),bow:1,wag:1.4});bark(a,2);await w(.8);a.set({bow:0});o.free&&o.set({hy:0})}await a.leap(w,a.b.pos.clone(),.24)}
});
Object.assign(LIFE,{
  async greet(a,w){const x=a.k==='papi'?-.55:.6;await a.go(w,x,2.1,{run:true,face:0});murmur(`${nm(a.k)}が駆け寄ってきました`);a.set({wag:1.2,gape:1});bark(a,2);await w(1.2);a.set({sit:1,hr:.25});await w(2)},
  async nose(a,w){if(!ready(a))return LIFE.look(a,w);await duo(a,w,async(o,wo,w)=>{const s=a.b.pos.x<o.b.pos.x?-1:1,cx=clamp((a.b.pos.x+o.b.pos.x)/2,-2,2),z=inZ((a.b.pos.z+o.b.pos.z)/2);await both(a.go(w,cx+s*.66,z),o.go(wo,cx-s*.66,z+.01));a.set({yaw:-s*1.5});o.set({yaw:s*1.5});await w(.6);murmur('鼻と鼻をくっつけて、あいさつしています');for(const q of [a,o]){q.set({hp:.1,wag:1.2,gape:.2});q.b.nib=.35}sfx('sniff');await w(.7);sfx('sniff');await w(.9);for(const q of [a,o])q.b.nib=0;sfx('kuun',a.k);await w(.8)})},
  async chase(a,w){if(!ready(a))return LIFE.zoom(a,w);await duo(a,w,async(o,wo,w)=>{murmur('2匹で追いかけっこをしています');bark(a);const L=pick(LOOPS),run=async(q,t,d,l)=>{await t(d);for(const [x,z] of l)await q.go(t,x,z+(q.k==='papi'?.35:-.3),{run:true})};await both(run(a,w,.01,L),run(o,wo,.42,L.map(([x,z])=>[x,z]).slice(0,-1)));for(const q of [a,o])q.set({yaw:0,gape:1.1,wag:1});await w(1.4)})},
  async bow(a,w){if(!ready(a))return LIFE.look(a,w);await duo(a,w,async(o,wo,w)=>{const s=a.b.pos.x<o.b.pos.x?-1:1;await both(a.go(w,s*.75,.55),o.go(wo,-s*.75,.55));a.set({yaw:-s*1.4,bow:1,wag:1.4,hp:-.1});o.set({yaw:s*1.4});murmur(`${nm(a.k)}が「遊ぼう」とおじぎをしました`);bark(a);await w(1.3);o.set({bow:1,wag:1.4});bark(o);await w(1);a.set({bow:0});await a.leap(w,a.b.pos.clone(),.22);o.set({bow:0});await o.leap(wo,o.b.pos.clone(),.25);await w(.5)})},
  async cuddle(a,w){if(!ready(a))return LIFE.lie(a,w);await duo(a,w,async(o,wo,w)=>{await both(...[a,o].map((q,i)=>cuddle(q,i?wo:w)));murmur('ぴったりくっついて眠っています');await w(11)})},
  async invite(a,w){const p=C.ball,x=a.k==='papi'?-.4:.45;await a.go(w,x+.5,-.4,{run:true});a.b.carry=p;p.userData.k=1;show(p,true);await a.go(w,x,2.1,{run:true,sp:2.2,face:0});murmur(`${nm(a.k)}がボールをくわえて、こちらを見ています`);a.set({wag:1.4,sit:1});await w(3.4);a.b.carry=null;show(p,false)},
  async gaze(a,w){await a.go(w,a.k==='papi'?-.4:.5,2.1,{face:0});a.set({sit:1,wag:.9,gape:.7});murmur(`${nm(a.k)}があなたを見つめています`);await w(2);a.set({hr:.3});await w(1.6);a.set({hr:-.3});await w(1.6);a.set({hr:0,hp:-.15});sfx('kuun',a.k);await w(1.5)}
});
async function cuddle(q,t){const l=q.k==='papi';await q.go(t,l?-.36:.4,l?.52:.42);q.set({yaw:l?.5:-.42});await t(.4);q.set({lie:1});await t(.6);q.set({hy:l?.35:-.3,hp:.4,hr:l?.2:-.2,shut:1,gape:0,fluff:.4,wag:0})}
// --- 絆 ---
const ups=[];                                   // 届いたばかりのしぐさ
function today(){const d=new Date(),t=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');if(S.today.date!==t)S.today={date:t,gain:{},stroke:{}};return S.today}
function grow(k,n){const t=today(),got=t.gain[k]||0,add=Math.min(n,CFG.bond.cap-got),was=k==='pair'?S.pair:S.dogs[k].bond,now=Math.min(100,was+add);if(add<=0||now===was)return 0;
  t.gain[k]=got+now-was;if(k==='pair')S.pair=now;else S.dogs[k].bond=now;for(const [v,x] of GROW[k==='pair'?'pair':'own'])if(was<v&&now>=v)ups.push({k,v,x});return now-was}
// 新しいしぐさを知らせ、2匹のしぐさはその場で見せる
function reveal(){if(!ups.length||isNight()||busy)return;const u=ups.splice(0),p=u.find(q=>q.k==='pair'),q=p||u[0];sfx('bond');say(`${q.k==='pair'?'2匹の仲':nm(q.k)+'との絆'}が深まりました。新しいしぐさ「${q.x}」`);
  if(p){const a=A.papi,w=a.tools();A.corgi.tools();a.calm();A.corgi.calm();A.corgi.free=true;guard((async()=>{await w(1.2);await LIFE[{20:'nose',45:'chase',75:'bow',100:'cuddle'}[p.v]](a,w);a.live()})())}}
const guard=p=>p.catch(e=>{if(e!==STOP)console.error(e)});
Actor.prototype.live=function(first){const w=this.tools(),a=this;if(a.b.carry){show(a.b.carry,false);a.b.carry=null}a.inHut=false;a.calm();guard((async()=>{
  if(nearHut(a.b.pos)){const p=a.b.pos,[x,z]=hutAt(0,1.5);a.move={p0:p.clone(),p1:V(x,0,z),T:.8,t:0};await w(.8);a.move=null}
  await w(rnd(.2,1.2));if(first){await LIFE[first](a,w);a.calm()}
  for(;;){a.free=true;await w(rnd(...CFG.rest[a.k])*(calm.matches?2:1));a.free=false;
    const g={...CFG.life[a.k]},s=S.dogs[a.k];if(s.run<CFG.low)g.zoom*=2.5;if(s.clean<CFG.low){g.shake*=2;g.scratch*=3}if(new Date().getHours()>=16){g.lie*=1.6;g.visit*=1.5}
    g.visit*=1+S.pair/70;for(const [n,b] of [['nose',20],['chase',45],['bow',75],['cuddle',100]])if(S.pair>=b)g[n]=1.3;if(s.bond>=75&&!C.ball.userData.on)g.invite=1.1;if(s.bond>=100)g.gaze=2;
    let r=Math.random()*Object.values(g).reduce((x,y)=>x+y),k;for(k in g)if((r-=g[k])<0)break;a.calm();await LIFE[k](a,w);a.calm();a.free=true;await w(.1)}})())};
// 夜：仲がよければくっついて、そうでなければ犬小屋とその前で眠る
Actor.prototype.sleep=function(){const w=this.tools(),a=this,l=a.k==='papi';a.calm();guard((async()=>{await w(l?.2:.6);if(S.pair>=100){await cuddle(a,w);return}
  if(l){const [dx,dz]=hutAt(0,1.45),[x,z]=hutAt(0,.36);await a.go(w,dx,dz);await a.go(w,x,z);a.b.pos.y=.15;a.set({yaw:HUT.ry})}else{const [x,z]=hutAt(1.15,1.15);await a.go(w,x,z);a.set({yaw:-.1})}
  await w(.5);a.set({lie:1});await w(.8);a.set({hp:.42,hy:l?.2:-.2,hr:.12,shut:1,gape:0,wag:0,fluff:.3})})())};
function resume(){for(const a of ACT2)isNight()?a.sleep():a.live()}
function show(p,on){if(on&&!p.userData.on)sfx('put');p.userData.on=on;if(on)p.visible=true}
function clear(){for(const p of C.props)show(p,false);for(const k in B){B[k].want.wet=0;B[k].carry=null}suds.length=0;view.care=null}
// お世話は2匹を同時に動かす筋書き
async function care(fn){if(busy)return;busy=true;lock();const w=A.papi.tools(),w2=A.corgi.tools();for(const a of ACT2){if(a.b.carry){show(a.b.carry,false);a.b.carry=null}a.inHut=false;a.calm()}
  await guard(fn(w,w2));busy=false;clear();lock();refresh();resume();reveal()}
const give=(k,e)=>{for(const s in e)S.dogs[k][s]=Math.min(100,S.dogs[k][s]+e[s])};
const both=(...f)=>Promise.all(f);
// 犬小屋の中や段の上にいるときは、芝へ下りてから始める
const down=async(k,t)=>{const b=B[k];if(nearHut(b.pos)){const [x,z]=hutAt(0,1.5);A[k].move={p0:b.pos.clone(),p1:V(x,0,z),T:.7,t:0};await t(.7);A[k].move=null}};
const sideX=k=>k==='papi'?-.62:.62;
const CARE={
  eat:kind=>async(w,w2)=>{const dry=kind==='kibble',W={papi:w,corgi:w2},hungry=KS.filter(k=>S.dogs[k].food<CFG.full);show(dry?C.dish:C.meat,true);view.care={b:KS,w:2.75,h:2.4,up:.24,y:.42};say(dry?'ドライフードを用意しました':'ささみを用意しました');
    const at=async(k,d)=>{const a=A[k],t=W[k];await t(d);await down(k,t);await a.go(t,sideX(k)*1.08,.02,{run:true,face:0});if(!hungry.includes(k)){a.set({hy:k==='papi'?-.8:.8,sit:1});sfx('kuun',k);return}
      a.set({sit:1,wag:1.4});await t(.9);a.set({sit:0,nk:.8,hp:.12,wag:1});say(`${nm(k)}が夢中で食べています`);await t(.45);for(let i=0;i<(k==='corgi'?9:7);i++){a.b.nib=.7;sfx('crunch');await t(.36)}a.b.nib=0;a.set({nk:0,hp:0});await t(.4);a.b.nib=.4;sfx('lap');await t(.4);a.b.nib=0};
    await both(at('corgi',.4),at('papi',.7));for(const k of hungry){give(k,CFG.effect[kind]);grow(k,CFG.bond.eat.own)}if(hungry.length===2)grow('pair',CFG.bond.eat.pair);save();
    say(!hungry.length?'2匹ともおなかがいっぱいです':hungry.length===2?'2匹ともきれいに食べました':`${nm(hungry[0])}は満足そうです。${nm(A[hungry[0]].o.k)}はもういらないようです`);for(const k of hungry){A[k].set({sit:1,gape:1,wag:1.3})}await w(2)},
  bath:async(w,w2)=>{const W={papi:w,corgi:w2},who=KS.filter(k=>S.dogs[k].clean<CFG.full);show(C.tub,true);view.care={b:KS,w:2.8,h:2.4,up:.24,y:.5};say('シャンプーの用意ができました');
    await both(...KS.map(async k=>{await W[k](.2);await down(k,W[k]);await A[k].go(W[k],sideX(k)*1.95,.45,{face:k==='papi'?1.1:-1.1});A[k].set({sit:1})}));
    if(!who.length){say('2匹とも、毛なみはもうぴかぴかです');await w(2.2);return}
    for(const k of who){const a=A[k],t=W[k];view.care={b:[k],w:2.3,h:2.2,up:.22,y:.45};a.set({sit:0});say(k==='papi'?`${nm(k)}は少しためらっています`:`${nm(k)}が勢いよく飛び込みます`);await t(k==='papi'?1:.4);await a.leap(t,V(0,.08,.25),.42);splash(a.b.pos,30);a.set({yaw:.55,wet:.7,ear:.6});await t(.6);
      show(C.shower,true);C.shower.userData.on=true;say('ぬるま湯をかけています');for(let i=0;i<7;i++){splash(V(rnd(-.15,.15),.75,.25),5,true);sfx('spray');a.set({wet:1,shut:.8,hr:i%2?.1:-.1});await t(.26)}show(C.shower,false);say('泡でやさしく洗っています');
      for(let i=0;i<14;i++){lather(a,7);sfx('foam');a.set({hr:.12*Math.sin(i),shut:1,gape:.4,hp:-.1});await t(.24)}await t(.5);if(k==='papi')say('泡をかぶって、雪だるまのようです');await t(1.3);
      show(C.shower,true);say('泡を流します');for(let i=0;i<8;i++){splash(V(rnd(-.15,.15),.75,.25),5,true);sfx('spray');suds.splice(0,Math.ceil(suds.length/3));await t(.24)}suds.length=0;show(C.shower,false);a.calm();a.set({wet:1});
      await a.leap(t,V(sideX(k)*1.75,0,.75),.4);a.set({yaw:0});say(`${nm(k)}が体をふるって、水をとばしました`);a.b.shake=1;sfx('shake');splash(a.b.pos,40);await t(.55);splash(a.b.pos,24);await t(.6);a.b.shake=0;a.set({wet:0,fluff:1.3,gape:1,wag:1.3});await t(.9);give(k,CFG.effect.bath);grow(k,CFG.bond.bath.own)}
    save();show(C.tub,false);view.care={b:KS,w:2.8,h:2.2,y:.5};say('ふわふわ、さっぱりしました');for(const k of who)A[k].set({fluff:1.2,sit:1});await w(2.2)},
  brush:async(w,w2)=>{const W={papi:w,corgi:w2};view.care={b:KS,w:2.6,h:2.1,y:.5};say('ブラシを持ってきました');await both(...KS.map(async k=>{await W[k](.1);await down(k,W[k]);await A[k].go(W[k],sideX(k),.5,{face:k==='papi'?1.05:-1.05});A[k].set({sit:1})}));
    for(const k of KS){const a=A[k],t=W[k],s=k==='papi'?-1:1;view.care={b:[k],w:1.9,h:1.8,y:.5};show(C.brush,true);say(`${nm(k)}の毛をとかしています`);a.set({shut:.9,gape:.5,hp:-.1,fluff:.5});C.brush.userData.follow={k,s,t:0};for(let i=0;i<5;i++){sfx('brush');a.set({hr:i%2?.12:-.05});await t(.62)}a.set({shut:0,fluff:1.1,wag:1.3,hr:0,gape:1});sfx('kuun',k);C.brush.userData.follow=null;show(C.brush,false);await t(.8);give(k,CFG.effect.brush);grow(k,CFG.bond.brush.own)}
    save();say('つやつやの毛なみになりました');view.care={b:KS,w:2.6,h:2.1,y:.5};await w(1.6)},
  // ボール投げ。追いかけて、くわえて、持ち帰る
  ball:async(w,w2)=>{const W={papi:w,corgi:w2},wins={papi:0,corgi:0};say('ボールを投げますよ');await both(...KS.map(async k=>{await W[k](.05);await down(k,W[k]);await A[k].go(W[k],sideX(k)*.75,1.5,{run:true,face:0});A[k].set({bow:1,wag:1.5,gape:1})}));bark(A.papi);await w(.6);
    for(let n=0;n<3;n++){const tx=rnd(-2.6,2.7),tz=rnd(-2.3,-.9),b=C.ball;b.userData.fly={p0:V(0,.9,4.4),p1:V(tx,.085,tz),t:0,T:1.15};b.position.set(0,.9,4.4);b.userData.k=1;show(b,true);sfx('throw');for(const k of KS)A[k].set({bow:0,hp:-.2});await w(.3);
      const first=Math.random()<.5+.1*(wins.corgi-wins.papi)?'papi':'corgi',o=A[first].o.k;say(n?'もう1回':'走れ、走れ');
      await both((async()=>{await A[first].go(W[first],tx,tz+.28,{run:true});A[first].set({nk:.85,hp:.15,yaw:Math.PI});await W[first](.28);B[first].carry=b;b.userData.fly=null;sfx('catch');A[first].set({nk:0,hp:0,gape:.42,wag:1.5});say(`${nm(first)}がつかまえました`);await W[first](.25);await A[first].go(W[first],sideX(first)*.75,1.55,{run:true,sp:3.2,face:0});A[first].set({sit:1,hp:.1});await W[first](.5);B[first].carry=null;b.userData.drop=true;sfx('plop');bark(A[first])})(),
        (async()=>{await W[o](.18);await A[o].go(W[o],inX(tx+(o==='papi'?-.8:.8)),tz+.3,{run:true});await W[o](.25);await A[o].go(W[o],sideX(o)*.75,1.5,{run:true,sp:3.2,face:0});A[o].set({wag:1.2,hp:-.1})})());
      wins[first]++;await w(.55);show(b,false);b.userData.drop=false;await w(.25);for(const k of KS)A[k].set({sit:0,bow:n<2?1:0})}
    for(const k of KS){give(k,CFG.effect.ball);grow(k,CFG.bond.ball.own)}grow('pair',CFG.bond.ball.pair);save();say(`${nm('papi')}が${wins.papi}回、${nm('corgi')}が${wins.corgi}回とりました`);for(const k of KS)A[k].set({sit:1,gape:1.2,wag:1.2,yaw:0});await w(2.2)},
  tug:async(w,w2)=>{const W={papi:w,corgi:w2},r=C.rope;say('ロープのおもちゃを出しました');view.care={b:KS,w:2.9,h:2.1,y:.45};await both(...KS.map(async k=>{await W[k](.05);await down(k,W[k]);await A[k].go(W[k],sideX(k)*1.6,.55,{run:true});A[k].set({yaw:k==='papi'?Math.PI/2:-Math.PI/2})}));
    show(r,true);r.userData.tug=true;for(const k of KS)A[k].set({nk:.38,hp:.02,gape:.3,wag:1.3,crouch:.5});await w(.6);say('引っぱり合いです');let x=0;for(let i=0;i<9;i++){const s=pick([-1,1]);x=clamp(x+s*rnd(.08,.2),-.38,.38);r.userData.x=x;const who=s<0?'papi':'corgi';A[who].set({crouch:.9,hp:-.12});A[A[who].o.k].set({crouch:.35,hp:.1});sfx('growl',who);await w(.5)}
    const win=x<0?'papi':'corgi';r.userData.tug=false;B[win].carry=r;say(`${nm(win)}の勝ちです。うれしそうに見せに来ました`);sfx('good');A[win].set({nk:0,crouch:0});await A[win].go(W[win],0,1,{run:true,sp:1.6,face:0});A[win].set({wag:1.6,sit:1,gape:.4});await w(1.6);B[win].carry=null;show(r,false);
    for(const k of KS)give(k,CFG.effect.tug);grow('pair',CFG.bond.tug.pair);save();await w(.4)},
  // しつけ。できてもできなくても少しずつ覚え、くり返すと必ずできるようになる
  trick:id=>async(w,w2)=>{const W={papi:w,corgi:w2};view.care={b:KS,w:2.5,h:2.1,y:.5,up:.12};say('おやつを見せて、集まってもらいます');C.hand.position.set(.15,.62,1.75);show(C.hand,true);show(C.treat,true);C.treat.position.set(.12,.68,1.8);await both(...KS.map(async k=>{await W[k](.05);await down(k,W[k]);await A[k].go(W[k],sideX(k)*.86,.42,{run:true,face:k==='papi'?.15:-.15});A[k].set({hp:-.12,wag:1.2})}));await w(.4);
    say(`「${TRICK[id]}」`);sfx('call');await w(.45);const res={};
    await both(...KS.map(async(k,i)=>{const a=A[k],t=W[k],q=S.dogs[k],lv=q.trick[id],ok=res[k]=lv>=100||Math.random()<.3+lv/140;await t(i*.12+(ok?.1+.6*(1-lv/100):.7));if(ok)await DO[id](a,t);else{a.set({hr:.4,ear:-.4});await t(.9);const x=pick(Object.keys(TRICK).filter(e=>e!==id));if(Math.random()<.45){res[k+'x']=x;await DO[x](a,t)}else{bark(a);a.set({hr:-.35});await t(1)}}
      q.trick[id]=Math.min(100,lv+(ok?CFG.learn.ok:CFG.learn.ng)*CFG.learn[k][id]);if(lv<100&&q.trick[id]>=100)res.new=(res.new||[]).concat(k)}));
    const ok=KS.filter(k=>res[k]),odd=KS.find(k=>res[k+'x']);say(res.new?`${res.new.map(nm).join('と')}が「${TRICK[id]}」を完ぺきに覚えました`:ok.length===2?'2匹そろって、よくできました':ok.length?`${nm(ok[0])}はよくできました。${odd?`${nm(odd)}は「${TRICK[res[odd+'x']]}」をしています`:`${nm(A[ok[0]].o.k)}は、もう少しです`}`:odd?`${nm(odd)}は、なぜか「${TRICK[res[odd+'x']]}」をしています`:'2匹とも、きょとんとしています');sfx(res.new?'bond':ok.length?'good':'kuun','corgi');await w(1.3);
    for(const k of KS){A[k].set({sit:0,lie:0,belly:0,paw:0,hp:-.1,hr:0,ear:0,wag:1.5,gape:1});give(k,CFG.effect.trick);if(res[k])grow(k,CFG.bond.trick.own)}show(C.treat,false);show(C.hand,false);sfx('crunch');for(const k of KS)B[k].nib=.7;await w(.8);for(const k of KS)B[k].nib=0;save();
    if(ok.length===2){for(const k of KS)A[k].leap(W[k],B[k].pos.clone(),.2).catch(()=>{});await w(.8)}await w(.5)}
};
const DO={
  async sit(a,t){a.set({sit:1,nk:0,hp:-.18});await t(1.2)},
  async paw(a,t){a.set({sit:1});await t(.5);a.set({paw:1,hr:.12});sfx('pat');await t(1.5);a.set({paw:0})},
  async down(a,t){a.set({lie:1,hp:-.15});await t(1.3)},
  async spin(a,t){await turnAround(a,t,1);a.set({yaw:a.k==='papi'?.15:-.15});await t(.4)},
  async roll(a,t){const y=a.b.want.yaw;a.set({lie:1,yaw:a.k==='papi'?1.1:-1.1});await t(.6);a.set({belly:1,lie:0,gape:1});await t(1.2);a.set({belly:0,lie:1,yaw:y});await t(.6)}
};
// --- 触ったとき ---
function touch(k){if(busy||gameOn)return;if(isNight()){say(`${nm(k)}はぐっすり眠っています`);sfx('kuun',k);return}
  const a=A[k];if(a.inHut||a.move){say(`${nm(k)}がこちらを見ました`);a.set({hy:0});bark(a);return}const w=a.tools();a.calm();view.care={b:[k]};guard((async()=>{a.set({yaw:0,hy:0,wag:1.4});await w(.35);const r=Math.random();if(r<.4){bark(a,2);say(`${nm(k)}が「${k==='papi'?'キャン':'ワン'}」とこたえました`);await w(1.3)}else if(r<.7){a.set({hr:.4,ear:-.4});say(`${nm(k)}が首をかしげています`);await w(1.8)}else{say(`${nm(k)}がうれしくて跳ねました`);await a.leap(w,a.b.pos.clone(),.28);bark(a);await w(.8)}view.care=null;a.live()})())}
function stroke(k){const a=A[k];if(busy||isNight()||a.move||a.inHut)return;const w=a.tools(),belly=S.dogs[k].bond>=45;a.calm();view.care={b:[k]};
  guard((async()=>{a.set({yaw:0,shut:1,ear:.8,hp:-.12,hr:.12,wag:1.2,gape:.6});say(`${nm(k)}は気持ちよさそうに目を細めました`);sfx('kuun',k);if(!today().stroke[k]){S.today.stroke[k]=true;grow(k,CFG.bond.stroke.own);give(k,CFG.effect.stroke);save()}await w(1.8);if(belly){a.set({lie:1,yaw:1.4});await w(.6);a.set({belly:1,lie:0});say(`${nm(k)}がおなかを見せました`);await w(2.8);a.set({belly:0,lie:1});await w(.6)}else await w(1);view.care=null;a.live();reveal()})())}
function splash(p,n,rain){if(!rain)sfx('splash');if(calm.matches)n=Math.ceil(n/3);for(const d of C.dl){if(n<=0)break;if(d.l>0)continue;n--;d.l=rnd(.5,1);if(rain){d.p.set(p.x+rnd(-.1,.1),p.y+.38,p.z+rnd(-.08,.08));d.v.set(rnd(-.5,.5),rnd(-2.6,-1.6),rnd(-.4,.4))}else{d.p.set(p.x+rnd(-.25,.25),p.y+rnd(.3,.6),p.z+rnd(-.2,.3));d.v.set(rnd(-2,2),rnd(1.2,3.2),rnd(-1,1.6))}}}
// 泡。体の表面にくっつく
const suds=[];function lather(a,n){const p=DOGG[a.k].base.attributes,N=p.position.count;for(let i=0;i<n&&suds.length<130;i++){const j=(Math.random()*N)|0;if(p.position.getY(j)<.2||p.position.getZ(j)>.42)continue;suds.push({a,j,s:rnd(.025,.075),t:0,w:Math.random()*6})}}
function sudsTick(dt){const v=V(0,0,0),q=V(0,0,0);suds.forEach((s,i)=>{const b=s.a.b,p=b.D&&DOGG[s.a.k].base.attributes,I=(p.aI.getX(s.j)+.5)|0;s.t=Math.min(1,s.t+dt*3);v.fromBufferAttribute(p.position,s.j).addScaledVector(q.fromBufferAttribute(p.normal,s.j),s.a.k==='papi'?.06:.035).applyMatrix4(b.U.uB.value[I]).applyMatrix4(b.root.matrixWorld);O.position.copy(v);O.rotation.set(0,0,0);O.scale.setScalar(s.s*s.t*(1+.08*Math.sin(clock*4+s.w)));O.updateMatrix();C.foam.setMatrixAt(i,O.matrix)});C.foam.count=suds.length;C.foam.instanceMatrix.needsUpdate=true}

/* ===== 6. 毎フレームの更新 ===== */
const O=new THREE.Object3D();
function step(dt){
  clock+=dt;for(let i=timers.length-1;i>=0;i--)if(timers[i]?.t<=clock){const t=timers.splice(i,1)[0];t.f()}
  if(walk)walkTick(dt);if(treat)treatTick(dt);gameMsg();
  for(const a of ACT2){const b=a.b,m=a.move;if(m){m.t=Math.min(m.T,m.t+dt);const t=m.t/m.T,e=m.jump?t:t<.12?t*t/.24*1.06:Math.min(1,(t-.06)*1.0638);b.pos.lerpVectors(m.p0,m.p1,e);if(m.jump){b.pos.y+=Math.sin(Math.PI*t)*m.h;b.air=Math.min(1,Math.sin(Math.PI*t)*3);b.vy=Math.cos(Math.PI*t)*m.h*8}}}
  // ハードルのそばを走ると、跳びこえる
  if(!gameOn)for(const a of ACT2){const m=a.move;if(!m?.run||m.jump)continue;for(const [x,z,ry] of BARS){const dx=a.b.pos.x-x,dz=a.b.pos.z-z,u=dx*Math.cos(ry)-dz*Math.sin(ry),v=dx*Math.sin(ry)+dz*Math.cos(ry);if(Math.abs(v)<.75&&Math.abs(u)<.78){const c=Math.cos(u/.78*Math.PI/2);a.b.pos.y=.52*c;a.b.air=Math.min(1,c*2);const s=(m.p1.x-m.p0.x)*Math.cos(ry)-(m.p1.z-m.p0.z)*Math.sin(ry);a.b.vy=-Math.sign(u*s)*(1-c)*4;m.over=true}else if(m.over&&Math.abs(u)<1.1){a.b.air*=1-Math.min(1,dt*12)}}if(m.over&&a.b.pos.y<.01)a.b.air*=1-Math.min(1,dt*12)}
  // 庭では、2匹が重ならないように少しよける
  if(!gameOn&&!busy){const p=A.papi.b.pos,q=A.corgi.b.pos,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||.01;if(d<.5&&!A.papi.inHut&&!A.corgi.inHut&&S.pair<100){const k=(.5-d)*dt*2.4;p.x-=dx/d*k;p.z-=dz/d*k;q.x+=dx/d*k;q.z+=dz/d*k}}
  for(const a of ACT2)a.b.update(dt);
  if(!gameOn){gardenTick(dt);sudsTick(dt);propTick(dt)}
  sky(1-Math.exp(-(walk||treat?9:1.6)*dt));camera(dt);placeBubble();soundTick()}
function propTick(dt){for(const p of C.props){const u=p.userData;u.k=clamp(u.k+(u.on?dt*3:-dt*4));const e=1-Math.pow(1-u.k,3);p.visible=u.k>0;p.scale.setScalar(Math.max(.001,e))}
  C.hand.position.x=.15+(1-C.hand.userData.k)*2;C.shower.position.set(.05+Math.sin(clock*3)*.1,1.32,.28);C.tubW.position.y=.24+Math.sin(clock*8)*.004;C.treat.rotation.set(.2,Math.sin(clock*2)*.3,.3);
  const b=C.ball,u=b.userData,f=u.fly;if(f){f.t=Math.min(f.T+1,f.t+dt);const t=Math.min(1,f.t/f.T),h=t<.62?Math.sin(t/.62*Math.PI)*1.7+(1-t/.62)*.5:Math.abs(Math.sin((t-.62)/.38*Math.PI))*.28;b.position.lerpVectors(f.p0,f.p1,t);b.position.y=.085+h;b.rotation.x-=dt*12*(1-t*.8)}else if(u.drop&&b.position.y>.085){b.position.y=Math.max(.085,b.position.y-dt*2.2);b.position.z+=dt*.5}
  const r=C.rope,ru=r.userData;if(ru.tug){ru.sx=mixN(ru.sx||0,ru.x||0,1-Math.exp(-7*dt));const L=B.papi.mouthPoint(),Q=B.corgi.mouthPoint();A.papi.b.pos.x=-.99+ru.sx;A.corgi.b.pos.x=.99+ru.sx;r.position.set((L.x+Q.x)/2,(L.y+Q.y)/2+Math.sin(clock*38)*.006,(L.z+Q.z)/2);r.scale.set((Q.x-L.x)/.86,1,1);r.rotation.set(0,0,Math.atan2(Q.y-L.y,Q.x-L.x))}else ru.sx=ru.x=0;
  const w=C.brush.userData.follow;if(w){w.t+=dt;const d=B[w.k],c=Math.min(1,(w.t%.62)/.46),up=Math.sin((w.t%.62)/.62*Math.PI*2-Math.PI/2)*.5+.5,m=d.bone[1],R0=w.k==='papi'?.31:.4;
    // 手前の脇腹を、肩から腰へなでる。毛先（-y）を体に、柄（+x）を手前の下に向ける
    C.brush.position.copy(m.localToWorld(V(w.s*(R0+(1-up)*.03),...(w.k==='papi'?[.08-c*.06,.17-c*.2]:[.12-c*.13,.16-c*.36]))));const n=V(w.s,.22,0).transformDirection(m.matrixWorld),x=V(0,-1,-.35).transformDirection(m.matrixWorld);x.addScaledVector(n,-x.dot(n)).normalize();C.brush.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,n,x.clone().cross(n)))}
  C.dl.forEach((d,i)=>{if(d.l>0){d.l-=dt;d.v.y-=9*dt;d.p.addScaledVector(d.v,dt);if(d.p.y<0)d.l=0}O.position.copy(d.p);O.rotation.set(0,0,0);O.scale.setScalar(d.l>0?1:0);O.updateMatrix();C.drops.setMatrixAt(i,O.matrix)});C.drops.instanceMatrix.needsUpdate=true}
const draw=()=>R.render(scene,cam);
// 重い端末では、解像度、毛の層、芝の本数を減らして滑らかさを保つ
let last=0,slow=0,seen=0;
function frame(t){requestAnimationFrame(frame);if(document.hidden){last=0;return}
  const dt=last?Math.min(.05,(t-last)/1000):.016,raw=last?t-last:16;last=t;step(dt);draw();if(raw<400){seen++;if(raw>27)slow++}
  if(seen>=90){if(slow>50){if(ratio>1.1){ratio=Math.max(1,ratio*.75);size()}else{for(const k in B)for(const s of B[k].shells)s.count=Math.max(9,s.count-3);C.grass.count=Math.max(16000,C.grass.count-9000)}}seen=slow=0}}
const P3=V(0,0,0);
function screen(v){P3.copy(v).project(cam);const m=$('main');return[(P3.x+1)/2*m.clientWidth,(1-P3.y)/2*m.clientHeight]}
let want=null;
function placeBubble(){const e=$('#bubble');placeDream();if(!want||gameOn){e.hidden=true;return}const [x,y]=screen(B[want.k].headPoint()),m=$('main').clientWidth;e.hidden=busy||!$('#dream').hidden;e.style.transform=`translate(${clamp(x,76,m-76)}px,${Math.max(100,y-8)}px) translate(-50%,-100%)`}
function bubble(){want=null;if(!isNight())for(const k in S.dogs)for(const s in LABEL){const v=S.dogs[k][s];if(v<CFG.low&&(!want||v<want.v))want={k,s,v}}if(want)$('#bubble').textContent=WANT[want.s]}
function lock(){for(const b of document.querySelectorAll('#acts button'))b.disabled=busy}
// 2匹とも眠っている間は、夢の入り口を出す
let nap=0;
function placeDream(){const e=$('#dream'),[a,b]=ACT2,on=!busy&&!gameOn&&$('#choice').hidden&&a.b.p.shut>.9&&b.b.p.shut>.9&&a.b.p.lie>.8&&b.b.p.lie>.8;nap=on?nap+.016:0;e.hidden=nap<1;if(e.hidden)return;const [x,y]=screen(V((a.b.pos.x+b.b.pos.x)/2,1.2,(a.b.pos.z+b.b.pos.z)/2)),m=$('main').clientWidth;e.style.transform=`translate(${clamp(x,96,m-96)}px,${Math.max(118,y-14)}px) translate(-50%,-100%)`}
// 数の多い小物をまとめて描く道具と、表示の書きかえ
class Swarm{constructor(geo,mat,n,to){this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.n=n;this.i=0;to.add(this.m)}
  begin(){this.i=0}
  put(x,y,z=0,s=1,rz=0,sx=1,ry=0){if(this.i>=this.n)return;O.position.set(x,y,z);O.rotation.set(0,ry,rz);O.scale.set(s*sx,s,s);O.updateMatrix();this.m.setMatrixAt(this.i++,O.matrix)}
  at(x,y,z,k,rx=0,ry=0,rz=0,sy=1){if(this.i>=this.n)return;O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.set(k,k*sy,k);O.updateMatrix();this.m.setMatrixAt(this.i++,O.matrix)}
  end(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true}}
function put(sel,v,attr){const e=$(sel);if(attr){if(e.style[attr]!==v)e.style[attr]=v}else if(e.textContent!==v)e.textContent=v}
PLUMAGE.crow={cap:'#23222b',cheek:'#2b2a35',breast:'#2a2934',belly:'#302f3b',back:'#1e1d26',vent:'#302f3b',flight:'#262530',tail:'#1b1a22',beak:'#3b3a44',ring:'#4b4a58',leg:'#2a2a32'};
const makeCrow=to=>{const b=new Bird('crow',to);b.root.scale.setScalar(.92);b.root.visible=false;for(const s of b.shells)s.count=5;b.head.children[0].scale.set(1,1,1.7);return b};
