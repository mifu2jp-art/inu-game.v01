/* ===== 7. 操作 ===== */
function choose(list,end=['やめる',null]){
  document.body.classList.toggle('ask',!!list);$('#acts').hidden=!!list||gameOn;const c=$('#choice');c.hidden=!list;c.replaceChildren();
  if(!list){if(!gameOn)$('#acts button').focus({preventScroll:true});return}
  c.classList.toggle('many',!gameOn&&list.length>3);
  for(const [t,f] of [...list,end]){const b=document.createElement('button'),[h,s]=t.split('|');b.append(h);if(s){const e=document.createElement('small');e.textContent=s;b.append(e)}b.onclick=()=>{choose(null);busy?f():f?care(f):say('')};c.append(b)}
  c.firstChild.focus({preventScroll:true});
}
const stars=v=>v>=100?'完ぺき':'●'.repeat(Math.floor(v/25))+'○'.repeat(4-Math.floor(v/25));
$('#acts').onclick=e=>{
  const d=e.target.closest('button')?.dataset;if(!d||busy)return;const a=d.a,g=d.g;
  if(g&&(g!=='treat'||!isNight())){care(GAME(g));return}
  if(isNight()){say('もう眠っています。朝7時に起きます');choose([['昼にして試す',async()=>{S.mode='day';save();say('2匹が目を覚ましました')}]]);return}
  if(a==='food'){say('何をあげますか？');choose([['ドライフード',CARE.eat('kibble')],['ささみ',CARE.eat('meat')]])}
  if(a==='groom'){say('どちらにしますか？');choose([['シャンプー',CARE.bath],['ブラッシング',CARE.brush]])}
  if(a==='play'){say('何をして遊びますか？');choose([['ボール投げ',CARE.ball],['引っぱりっこ',CARE.tug]])}
  if(a==='trick'){say('どの芸を教えますか？ くり返すと覚えます');choose(Object.keys(TRICK).map(t=>[`${TRICK[t]}|${stars((S.dogs.papi.trick[t]+S.dogs.corgi.trick[t])/2)}`,CARE.trick(t)]))}
};
// --- 遊ぶ ---
const ask=(list,end)=>new Promise(ok=>choose(list.map(([t,v])=>[t,()=>ok(v)]),[end,()=>ok(null)]));
// 庭へ戻るとき、2匹を元の場所に置き直す
function home(t){for(const a of ACT2){const l=a.k==='papi';a.move=null;a.calm();a.b.want.yaw=a.b.p.yaw=0;a.b.pos.set(l?-.6:.7,0,l?1.1:.8);a.b.old.copy(a.b.pos);a.b.root.visible=true;a.b.zoom(1)}homeSun();view.fixed=null;say(t)}
const fade=()=>{const e=$('#veil');e.classList.remove('on');void e.offsetWidth;e.classList.add('on')};
/* --- ミニゲームの出入り ---
   庭は縦画面、ミニゲームは横画面。スマートフォンを縦に持っている間は、画面ごと90度回して横向きに見せる
   （iPhoneはWebから画面の向きを固定できず、「画面の向きのロック」中は本体を倒しても回らないため） */
let turned=false;
// 画面の大きさは、画面いっぱいに敷いた見えない板で測る。innerWidth はiPhoneで拡大されると小さく変わるため使わない
const board=document.documentElement.appendChild(document.createElement('div'));board.id='vp';let boxW=1,boxK='';
function orient(force){const b=document.body,W=board.offsetWidth,H=board.offsetHeight,t=gameOn&&matchMedia('(pointer:coarse)').matches&&H>W;boxW=W;b.style.setProperty('--W',W+'px');b.style.setProperty('--H',H+'px');if(t!==turned){turned=t;b.classList.toggle('turn',t)}
  if(scrollX||scrollY)scrollTo(0,0);const m=$('main'),k=[m.clientWidth,m.clientHeight].join();if(k!==boxK||force===true){boxK=k;size()}}
// iPhoneは回転の合図の後で大きさが決まることがあるため、少し後にも測り直す
const settle=()=>{orient();for(const t of [120,400,900])setTimeout(orient,t)};
addEventListener('resize',settle);addEventListener('orientationchange',settle);addEventListener('pageshow',settle);new ResizeObserver(()=>orient()).observe($('main'));
/* --- 画面の拡大を防ぐ ---
   iPhoneのSafariは、CSSの touch-action:none を付けても、重ねて置いた部品の上ではダブルタップで拡大する（WebKitの不具合 218015）。
   そこでゲーム中は指の動きをすべて自分で受け取り、ボタンも自分で押す。スティックを押さえながら別の指でボタンを押せる利点もある */
{const own=t=>gameOn&&!t.closest?.('#prep'),edit='input,select,textarea,label,a',act='#wpad,#bpad,canvas',tap=new Map();let last=-1e9;
 const stop=e=>{if(e.cancelable)e.preventDefault()},on=(n,f)=>document.addEventListener(n,f,{passive:false});
 on('touchstart',e=>{for(const t of e.changedTouches)tap.set(t.identifier,{b:t.target.closest?.('button'),x:t.clientX,y:t.clientY});if(own(e.target)||e.touches.length>1)stop(e)});
 on('touchmove',e=>{if(own(e.target)||e.touches.length>1)stop(e)});
 on('touchend',e=>{const now=performance.now(),quick=now-last<500,multi=e.touches.length>0;last=now;const mine=own(e.target)||quick||multi;if(!mine||e.target.closest?.(edit)&&!multi){tap.clear();return}
   if(!e.cancelable){tap.clear();return}stop(e);for(const t of e.changedTouches){const o=tap.get(t.identifier);tap.delete(t.identifier);if(o?.b&&!o.b.closest(act)&&Math.hypot(t.clientX-o.x,t.clientY-o.y)<24)o.b.click()}});
 on('touchcancel',()=>tap.clear());for(const n of ['gesturestart','gesturechange','gestureend','dblclick'])on(n,stop);
}
// 何かの拍子に拡大されたら、表示の設定を入れ直して等倍に戻す
const zoomed=()=>(window.visualViewport?.scale||1)>1.01;
function unzoom(){if(!zoomed())return;const m=document.querySelector('meta[name=viewport]'),t='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';m.content=t.replace('maximum-scale=1,user-scalable=no','maximum-scale=9');requestAnimationFrame(()=>requestAnimationFrame(()=>{m.content=t;settle()}))}
{let t;visualViewport?.addEventListener('resize',()=>{clearTimeout(t);if(zoomed())t=setTimeout(unzoom,200)})}
function gameMode(on){gameOn=on;document.body.classList.toggle('game',on);$('#acts').hidden=on;orient(true);settle();unzoom()}
// 指の位置を、回した後の画面の座標に直す
const loc=e=>turned?{x:e.clientY,y:boxW-e.clientX}:{x:e.clientX,y:e.clientY};
// ゲーム中の案内は、しばらくすると消えて画面を広く使える
function gameMsg(){if(gameOn)$('#msg').classList.toggle('dim',clock-lastSay>4.5&&$('#choice').hidden)}
const mouse=()=>matchMedia('(pointer:fine)').matches;
const GAMES={
  walk:{name:'夢のさんぽ道',about:'跳んで、しっぽを回して浮かんで、犬小屋を目指すジャンプアクションです。',dogs:['足が速い','体力が1多い'],levels:()=>STAGES.map((q,i)=>({t:q.name,s:`メダル ${[1,2,4].filter(b=>S.road.got[i]&b).length}/3`,off:i>S.road.clear})),best:()=>S.best.walk?`最高 ${S.best.walk}点`:'',how:o=>`「${STAGES[o.lv].name}」${o.from?'の途中から':''}。${mouse()?'矢印キーで歩き、スペースで跳びます。':''}空中でもう一度押すと、しっぽを回して浮かびます`,
    stage:walkStage,play:o=>playWalk(o.who,o.lv,o.from),key:'walk',end:(r,o)=>r.win?`「${STAGES[o.lv].name}」を歩ききりました。肉球メダル ${r.got.length}/3`:'目が覚めました',
    won:(r,o)=>{S.road.clear=Math.max(S.road.clear,o.lv+1);for(const i of r.got)S.road.got[o.lv]|=1<<i}},
  treat:{name:'おやつキャッチ',about:'落ちてくるおやつを、2匹で受け止めます。玉ねぎ、ぶどう、チョコは犬に毒なので、よけましょう。',levels:()=>TREAT.stage.map((q,i)=>({t:q.name,s:q.t?'★'.repeat(S.treat.star[i])+'☆'.repeat(3-S.treat.star[i]):S.treat.best[3]?`最高 ${S.treat.best[3]}`:'終わりなし',off:i>S.treat.clear})),best:()=>S.best.treat?`最高 ${S.best.treat}点`:'',
    how:()=>mouse()?`${nm('papi')}はAとD、Wで跳びます。${nm('corgi')}は左右の矢印、上で跳びます`:`左半分で${nm('papi')}、右半分で${nm('corgi')}を動かします。軽くたたくか、上へはらうと跳びます`,
    stage:treatStage,play:o=>playTreat(o.lv),key:'treat',end:(r,o)=>o.lv===3?`${r.time}秒間、受け止め続けました（最大${r.chain}回つづけて）`:r.win?`ごちそうさまでした ${'★'.repeat(r.star)+'☆'.repeat(3-r.star)}（最大${r.chain}回つづけて）`:'2匹とも、ひと休みです',
    done:(r,o)=>{S.treat.best[o.lv]=Math.max(S.treat.best[o.lv],r.score);if(r.win){S.treat.clear=Math.max(S.treat.clear,o.lv+1);S.treat.star[o.lv]=Math.max(S.treat.star[o.lv],r.star)}}}
};
// 前に選んだ犬と難しさは端末ごとに覚えておき、次からはすぐ始められるようにする
const LAST='wanwan-niwa-last';let last0={};try{last0=JSON.parse(localStorage.getItem(LAST))||{}}catch{}
function prep(id){return new Promise(ok=>{const G=GAMES[id],m=last0[id]||{},lv=G.levels?.()||[],o={who:m.who==='corgi'?'corgi':'papi',lv:lv[m.lv]&&!lv[m.lv].off?m.lv:0};
  $('#pT').textContent=G.name;$('#pA').textContent=G.about;$('#pR').textContent=G.best();$('#pH').hidden=!turned;
  const row=(el,list,k)=>{const e=$(el);e.hidden=!list.length;const w=e.querySelector('div');w.replaceChildren();for(const q of list){const b=document.createElement('button');b.type='button';b.disabled=!!q.off;const s=document.createElement('small');s.textContent=q.off?'前をクリアすると選べます':q.s||'';b.append(q.t,...(s.textContent?[s]:[]));b.setAttribute('aria-pressed',o[k]===q.v);b.onclick=()=>{o[k]=q.v;for(const x of w.children)x.setAttribute('aria-pressed',x===b)};w.append(b)}};
  row('#pB',G.dogs?KS.map((k,i)=>({t:nm(k),s:G.dogs[i],v:k})):[],'who');row('#pL',lv.map((q,i)=>({...q,v:i})),'lv');
  const end=v=>{$('#prep').hidden=true;$('#pGo').onclick=$('#pX').onclick=null;if(v){last0[id]={who:o.who,lv:o.lv};try{localStorage.setItem(LAST,JSON.stringify(last0))}catch{}}ok(v)};$('#pGo').onclick=()=>end(o);$('#pX').onclick=()=>end(null);$('#prep').hidden=false;$('#pGo').focus({preventScroll:true})})}
const GAME=id=>async()=>{const G=GAMES[id];let staged=false;for(const a of ACT2)a.move=null;
  try{say('');gameMode(true);let o=await prep(id);if(!o)return;
    for(;;){fade();if(!staged){G.stage(true);staged=true}say(G.how(o));const r=await G.play(o);if(!r)break;
      for(const k in B)give(k,{mood:r.effect.mood,run:r.effect.run});const up=grow('pair',r.effect.pair),best=r.score>S.best[G.key];if(best)S.best[G.key]=r.score;if(r.win)G.won?.(r,o);G.done?.(r,o);save();
      say(`${G.end(r,o)}。${r.score}点${best?'（最高記録）':''}。${up?`2匹の仲 +${up}`:S.pair>=100?'2匹の仲は最高です':'今日の2匹の仲は、もう十分に深まりました'}`);
      const next=r.win&&o.lv+1<G.levels().length,n=await ask([...(next?[['次へ','next']]:[]),...(r.save&&!r.win?[['途中から','save']]:[]),[r.save&&!r.win?'最初から':'もう一度','again'],['選びなおす','prep']],'庭にもどる');
      if(!n)break;if(n==='next')o={...o,lv:o.lv+1,from:null};if(n==='again')o={...o,from:null};if(n==='save')o={...o,from:r.save};if(n==='prep'){say('');const q=await prep(id);if(!q)break;o=q}}}
  finally{fade();walk=treat=null;if(staged)G.stage(false);gameMode(false);if(staged)home(id==='treat'?'庭にもどりました':'2匹が目を覚ましました');else say('2匹が庭で過ごしています');sky(1);camera(-1)}};
$('#dream').onclick=()=>{if(!busy)care(GAME('walk'))};
$('#wQ').onclick=()=>walk&&!walk.stop&&walk.quit();
// 夢のさんぽ道の操作。指をすべらせても左右が切り替わり、2本の指で同時に押せる
const walkKeys=(()=>{const hold=new Map(),W=()=>walk&&!walk.stop?walk.rule:null,KK={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',' ':'j',ArrowUp:'j',w:'j',z:'j'};
  const f=()=>{const v=[...hold.values()],u=W();for(const b of document.querySelectorAll('#wpad button'))b.classList.toggle('on',v.includes(b.dataset.w));if(!u)return;u.key.x=(v.includes('r')?1:0)-(v.includes('l')?1:0);if(!v.includes('j')&&u.key.j)u.release()};
  const set=(id,k)=>{const o=hold.get(id);if(o===k)return;if(k)hold.set(id,k);else hold.delete(id);f();if(k==='j')W()?.press()},at=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest?.('#wpad button')?.dataset.w;
  const p=$('#wpad');p.onpointerdown=e=>{const k=at(e);if(!k)return;e.preventDefault();try{p.setPointerCapture(e.pointerId)}catch{}set(e.pointerId,k)};p.onpointermove=e=>{if(!hold.has(e.pointerId))return;const k=at(e),o=hold.get(e.pointerId);if(k&&k!==o&&o!=='j'&&k!=='j')set(e.pointerId,k)};
  p.onpointerup=p.onpointercancel=e=>set(e.pointerId,null);p.oncontextmenu=e=>e.preventDefault();
  addEventListener('keydown',e=>{if(!W())return;const k=KK[e.key.length===1?e.key.toLowerCase():e.key];if(k){e.preventDefault();if(!e.repeat)set('k'+e.key.toLowerCase(),k)}});addEventListener('keyup',e=>{if(KK[e.key.length===1?e.key.toLowerCase():e.key]){if(walk)e.preventDefault();set('k'+e.key.toLowerCase(),null)}});
  addEventListener('blur',()=>{hold.clear();f()});return f})();
// おやつキャッチの操作。画面の左半分がパピヨン、右半分がコーギー。指の動きに合わせて動き、軽くたたくか上へはらうと跳ぶ
{const U=()=>treat&&!treat.stop&&!treat.rule.end?treat.rule:null,P=$('#bpad'),hold=new Map(),down=new Set(),KY={a:['papi',-1],d:['papi',1],ArrowLeft:['corgi',-1],ArrowRight:['corgi',1]},JP={w:'papi',ArrowUp:'corgi'},id=e=>e.key.length===1?e.key.toLowerCase():e.key,light=()=>{for(const k in B)$(`#bpad [data-b=${k}]`).classList.toggle('on',[...hold.values()].some(o=>o.k===k))};
 P.onpointerdown=e=>{e.preventDefault();const p=loc(e),k=p.x<$('main').clientWidth/2?'papi':'corgi';hold.set(e.pointerId,{k,x:p.x,y:p.y,x0:p.x,y0:p.y,t:performance.now(),m:0,up:false});try{P.setPointerCapture(e.pointerId)}catch{}light()};
 P.onpointermove=e=>{const o=hold.get(e.pointerId);if(!o)return;const p=loc(e),u=U(),dx=p.x-o.x,dy=p.y-o.y;o.m=Math.max(o.m,Math.hypot(p.x-o.x0,p.y-o.y0));o.x=p.x;o.y=p.y;if(!u)return;
   u.move(o.k,dx*Math.max(.034,8.2/($('main').clientWidth*.33)));o.v=(o.v||0)*.6+dy;if(o.v<-24&&!o.up){o.up=true;u.hop(o.k)}if(o.v>-4)o.up=false};
 P.onpointerup=P.onpointercancel=e=>{const o=hold.get(e.pointerId);hold.delete(e.pointerId);light();if(o&&e.type==='pointerup'&&o.m<12&&performance.now()-o.t<260)U()?.hop(o.k)};P.oncontextmenu=e=>e.preventDefault();
 addEventListener('keydown',e=>{if(!treat||treat.stop)return;const k=id(e);if(JP[k]){e.preventDefault();if(!e.repeat)U()?.hop(JP[k])}else if(KY[k]){e.preventDefault();down.add(k)}});addEventListener('keyup',e=>down.delete(id(e)));addEventListener('blur',()=>down.clear());
 window.treatKeys=dt=>{if(dt<0){down.clear();hold.clear();light();return}const u=U();if(u)for(const k in B){let v=0,any=false;for(const q of down)if(KY[q]?.[0]===k){v+=KY[q][1];any=true}if(any)u.b[k].tx=clamp(u.b[k].x+v*u.p[k].run*.075,-TREAT.w,TREAT.w)}};$('#eQ').onclick=()=>treat&&!treat.stop&&treat.quit()}
// 画面上で触った犬を探す
function hit(e){if(gameOn)return;const r=$('#stage').getBoundingClientRect();let best=null;for(const k in B){const b=B[k],v=b.bone[1].localToWorld(V(0,.08,0)),[x,y]=screen(v),[,y2]=screen(v.clone().add(V(0,.5,0))),rad=Math.max(34,Math.abs(y-y2)*1.15),d=Math.hypot(e.clientX-r.left-x,e.clientY-r.top-y)/rad;if(d<1&&(!best||d<best.d))best={k,d}}return best?.k}
{const c=$('#stage');let d=null;
  c.onpointerdown=e=>{if(gameOn)return;const k=hit(e);if(!k)return;d={k,x:e.clientX,y:e.clientY,m:0,t:setTimeout(()=>{d=null;status()},550)};c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{if(!d){c.style.cursor=hit(e)?'pointer':'';return}d.m+=Math.hypot(e.clientX-d.x,e.clientY-d.y);d.x=e.clientX;d.y=e.clientY;if(d.m>12)clearTimeout(d.t);if(d.m>90){const k=d.k;d=null;stroke(k)}};
  c.onpointerup=()=>{if(!d)return;clearTimeout(d.t);const {m,k}=d;d=null;if(m<=12)touch(k)};
  c.onpointercancel=()=>{if(d)clearTimeout(d.t);d=null};c.oncontextmenu=e=>e.preventDefault()}
for(const b of document.querySelectorAll('[data-touch]'))b.onclick=()=>touch(b.dataset.touch);
const viewName=()=>{const n=view.mode==='all'?'庭':view.mode==='kame'?'カメ':nm(view.mode),i=document.createElement('i');i.textContent='視点: ';$('#bView').replaceChildren(i,n);$('#bView').setAttribute('aria-label','視点: '+n)};
// --- 音 ---
function soundUI(){$('#bSound').textContent=!snd.on?'音 オフ':awake()?'音 オン':'音を出す';$('#bSound').setAttribute('aria-pressed',snd.on);$('#sOn').checked=snd.on;$('#sSe').value=snd.se;$('#sBgm').value=snd.bgm}
function soundSet(on){snd.on=on;soundWake();soundSave();soundUI();if(on)setTimeout(()=>sfx('wan','papi'),120)}
// 音が止まっているときに押したら、オフにせず鳴らし直す
let woke=false;$('#bSound').addEventListener('pointerdown',()=>{woke=snd.on&&!awake()});
$('#bSound').onclick=()=>{if(woke){woke=false;soundWake();soundUI();setTimeout(()=>sfx('wan','papi'),150);return}soundSet(!snd.on)};$('#sOn').onchange=e=>soundSet(e.target.checked);
for(const [id,k] of [['#sSe','se'],['#sBgm','bgm']]){$(id).oninput=e=>{snd[k]=+e.target.value;soundSave()};if(k==='se')$(id).onchange=()=>sfx('wan','papi')}
addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!b.closest('#wpad')&&!b.closest('#bpad')&&b.id!=='bSound'&&!b.dataset.touch)sfx('tap')});soundUI();
$('#bView').onclick=()=>{view.mode={all:'papi',papi:'corgi',corgi:'kame',kame:'all'}[view.mode];viewName()};
function status(){
  catchUp();const box=$('#stat');box.replaceChildren();const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;box.append(e);return e};
  for(const b of Object.values(S.dogs)){el('h3','',b.name);for(const s in LABEL)el('div','row').innerHTML=`<span>${LABEL[s]}</span><div class="bar"><i style="width:${Math.round(b[s])}%"></i></div><span>${Math.round(b[s])}</span>`;const p=el('div','tricks');for(const t in TRICK){const q=document.createElement('span'),v=b.trick[t];q.textContent=`${TRICK[t]} ${stars(v)}`;if(v>=100)q.className='ok';p.append(q)}}
  const line=(t,k,v)=>{el('h3','',t);el('div','row bond').innerHTML=`<div class="bar"><i style="width:${v}%"></i></div><span>${v}</span>`;const n=GROW[k].find(q=>q[0]>v);el('p','note',n?`${n[0]}で増えるしぐさ「${n[1]}」`:'すべてのしぐさが見られます')};
  el('h2','sub','絆');line('2匹の仲','pair',S.pair);for(const b of Object.values(S.dogs))line(`${b.name}とあなた`,'own',b.bond);
  if(!$('#dStatus').open){$('#dStatus').showModal();$('#dStatus').scrollTop=0}
}
$('#bStatus').onclick=status;
function fillSet(){$('#nPapi').value=nm('papi');$('#nCorgi').value=nm('corgi');$('#mode').value=S.mode}
$('#bSet').onclick=()=>{fillSet();$('#dSet').showModal()};
for(const [id,k] of [['#nPapi','papi'],['#nCorgi','corgi']])$(id).onchange=e=>{const v=e.target.value.trim();if(v)S.dogs[k].name=v.slice(0,12);e.target.value=nm(k);save();refresh()};
$('#mode').onchange=e=>{S.mode=e.target.value;save();refresh();if(!busy){resume();say(isNight()?'2匹は眠っています':'2匹が目を覚ましました')}};
// --- セーブ ---
const when=t=>t?new Date(t).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'まだありません';
let slotArm='';
function fillSave(keep){if(!keep){$('#data').value='';$('#dataMsg').textContent='';$('#slotMsg').textContent='';slotArm=''}resetArm(false);where();
  $('#auto').textContent=saveOK?`お世話やゲームのたびに、自動でも保存しています。最後の自動保存: ${when(S.savedAt)}`:'この端末では保存できませんでした。空き容量か、プライベートブラウズの設定を確かめてください';
  const box=$('#slots');box.replaceChildren();for(const n of [1,2,3]){const d=readSlot(n),r=document.createElement('div'),t=document.createElement('span'),b=document.createElement('b'),m=document.createElement('small');r.className='slot';b.textContent=`セーブ${n}`;
    for(const x of d?[when(d.savedAt),`2匹の仲 ${Math.round(d.pair)}`,`さんぽ道 ${d.road.clear}/3`,`おやつ ${d.treat.clear}/3`]:['空き']){const s=document.createElement('span');s.textContent=x;m.append(s)}t.append(b);
    const bt=(w,on,f)=>{const e=document.createElement('button'),id=w+n;e.textContent=slotArm===id?`本当に${w}`:w;e.disabled=!on;e.dataset.slot=id;e.setAttribute('aria-label',`セーブ${n}に${w}`.replace('にロード','をロード'));e.onclick=()=>f(id);return e};
    const ask=(id,q,go)=>{if(slotArm!==id){slotArm=id;$('#slotMsg').textContent=q;fillSave(true);$(`[data-slot=${id}]`)?.focus();return}slotArm='';$('#slotMsg').textContent=go();fillSave(true)};
    const put=()=>writeSlot(n)?`セーブ${n}に保存しました`:'保存できませんでした。端末の空き容量を確かめてください';
    r.append(t,bt('セーブ',true,id=>d?ask(id,`セーブ${n}に上書きします。よければもう一度押してください`,put):(slotArm=id,ask(id,'',put))),
      bt('ロード',!!d,id=>busy?$('#slotMsg').textContent='お世話が終わってから、もう一度押してください':ask(id,`セーブ${n}の状態に戻します。今の続きを残すなら、先に別の場所へセーブしてください。よければもう一度押してください`,()=>{if(!loadSlot(n))return '読み込めませんでした';resume();return `セーブ${n}から再開しました`})),m);box.append(r)}}
$('#bSave').onclick=()=>{save();fillSave();$('#move').open=false;$('#dSave').showModal();$('#dSave').scrollTop=0};
$('#bFile').onclick=async()=>{save();const d=new Date(),p=v=>String(v).padStart(2,'0'),name=`wanwan-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}.json`,f=new File([JSON.stringify(S)],name,{type:'application/json'});
  try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});$('#dataMsg').textContent='控えを渡しました';return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);$('#dataMsg').textContent=`${name} を保存します。できないときは「文字で書き出す」を使ってください`};
$('#bOpen').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>1e5){$('#dataMsg').textContent='セーブデータのファイルではありません';return}$('#data').value=await f.text();$('#dataMsg').textContent=`${f.name} を開きました。よければ「読み込む」を押してください`};
$('#bOut').onclick=async()=>{const t=$('#data');t.value=JSON.stringify(S);t.select();try{await navigator.clipboard.writeText(t.value);$('#dataMsg').textContent='コピーしました'}catch{$('#dataMsg').textContent='上の文字をコピーして保管してください'}};
$('#bPaste').onclick=async()=>{try{$('#data').value=await navigator.clipboard.readText();$('#dataMsg').textContent='貼り付けました。よければ「読み込む」を押してください'}catch{$('#data').focus();$('#dataMsg').textContent='上の欄を長押しして、貼り付けてください'}};
$('#bIn').onclick=()=>{if(busy){$('#dataMsg').textContent='お世話が終わってから、もう一度押してください';return}let d=null;try{d=clean(JSON.parse($('#data').value))}catch{}
  if(!d){$('#dataMsg').textContent='読み込めないデータです。今のデータはそのままです';return}
  adopt(d);save();fillSave();$('#dataMsg').textContent='読み込みました';if(!busy)resume()};
let armed=false;const resetArm=v=>{armed=v;$('#bReset').textContent=v?'本当に最初から':'最初から'};
$('#bReset').onclick=()=>{if(!armed){resetArm(true);$('#slotMsg').textContent='今の続きは消えます。セーブ1から3は残ります。よければもう一度押してください';return}
  S=fresh();save();refresh();fillSave();$('#slotMsg').textContent='最初からにしました';if(!busy)resume()};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();

/* ===== 8. 開始 ===== */
function refresh(){for(const k in B)$(`[data-touch=${k}]`).textContent=`${nm(k)}に触る`;bubble()}
let wasNight=null;
function tick(){catchUp();refresh();if(wasNight!==null&&wasNight!==isNight()&&!busy)resume();wasNight=isNight()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const h=catchUp();refresh();if(!busy&&h>.5)say(awayText(h))});
const h0=hadLocal?catchUp():0;where();
for(const [k,x,z] of [['papi',-.7,.9],['corgi',.8,.5]]){const b=B[k];if(isNight()){const [a,c]=k==='papi'?hutAt(0,.36):hutAt(1.15,1.15);b.pos.set(a,k==='papi'?.15:0,c);b.p.lie=b.p.shut=1}else b.pos.set(x,0,z);b.old.copy(b.pos)}
refresh();sky(1);size();for(const a of ACT2)isNight()?a.sleep():a.live(S.dogs[a.k].bond>=20?'greet':undefined);viewName();say(hadLocal?awayText(h0):isNight()?awayText(0):'2匹が庭で過ごしています。眺めても、触っても楽しめます');
wasNight=isNight();setInterval(tick,6e4);if(!window.__still)requestAnimationFrame(frame);
