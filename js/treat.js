/* ミニゲーム「おやつキャッチ」の規則。画面とは切り離してあり、単独で試せる（見た目は treat-view.js）
   約束はほかのミニゲームと同じで、終了時に {score, effect} を育成側へ返す。
   高さは犬1匹をおよそ1とし、床が0。左の親指がパピヨン、右の親指がコーギーを動かす。 */
const TREAT={
  w:4.1, mouth:.74, top:5.2, grav:15, jump:5.5,                      // 動ける幅（半分）、口の高さ、物が現れる高さ、重さ、跳ぶ速さ
  dog:{papi:{run:9.6,reach:.5,stun:1},corgi:{run:7.4,reach:.64,stun:.7}},   // パピヨンは速く、コーギーは受け止める幅が広く、立ち直りも早い
  hp:5, inv:1.5, lay:1.5, chain:10, max:5,                          // 体力、当たった後の無敵、床に残る秒数、倍率が上がる連続数、倍率の上限
  fever:6.5, big:[.35,1.25],                                      // おやつまつりの秒数、大きな骨を2匹で支えられる距離
  // 落ちてくる物。v=落ちる速さ、pt=点、f=まつりのたまり方、bad=食べてはいけない物
  kind:{bone:{v:1.9,pt:10,f:.019},jerky:{v:1.35,pt:20,f:.03,sway:1.25},potato:{v:3.1,pt:30,f:.045},ball:{v:2.1,pt:10,f:.02},big:{v:1.05,pt:100,f:.12},gold:{v:0,pt:100,f:.3},
    onion:{v:2,bad:1},grape:{v:2.3,bad:1},choco:{v:2.7,bad:1}},
  pass:[10,20,40,80],                                                // ボールの受け渡し。1回ごとの点。4回目でくわえる
  // ステージ。t=秒、v=速さ、gap=次の組までの間、bad=苦手な物の多さ、ev=途中で起きること [秒, 種類]、star=星の点
  stage:[
    {name:'朝の庭',look:'day',t:70,v:.92,gap:[1.95,1.3],bad:.16,ev:[[14,'ball'],[26,'big'],[38,'gold'],[48,'ball'],[57,'big']],star:[2500,5500,9000]},
    {name:'昼の台所',look:'noon',t:80,v:1.12,gap:[1.7,1.08],bad:.3,ev:[[9,'ball'],[18,'wind'],[28,'big'],[36,'gold'],[43,'wind'],[52,'ball'],[60,'big'],[68,'wind']],star:[3500,7000,12000]},
    {name:'夜のキャンプ',look:'night',t:90,v:1.27,gap:[1.52,.94],bad:.36,ev:[[8,'log'],[17,'ball'],[25,'crow'],[34,'big'],[42,'log'],[48,'gold'],[55,'wind'],[62,'crow'],[70,'ball'],[76,'log'],[82,'big']],star:[4000,8500,14000]},
    {name:'おかわり',look:'day',t:0,v:1,gap:[1.8,.72],bad:.22,ev:[],star:[]}]
};
const BADS=['onion','grape','choco'];
// お世話の状態から強さを決める
function treatPower(s,pair){const o={};for(const k of ['papi','corgi']){const b=TREAT.dog[k];o[k]={run:b.run*(.94+s[k].clean/100*.12),reach:b.reach,stun:b.stun}}
  return{...o,hp:TREAT.hp+(s.papi.food>=70&&s.corgi.food>=70?1:0),fever:TREAT.fever*(.85+(s.papi.mood+s.corgi.mood)/200*.3),pass:1+pair/100*.5,rescue:s.papi.bond>=20||s.corgi.bond>=20}}
class TreatRule{
  constructor(o){Object.assign(this,{n:0,rnd:Math.random},o);const p=this.p=o.power;this.L=TREAT.stage[this.n];this.t=0;this.hp=this.max=p.hp;this.score=0;this.chain=0;this.best=0;this.got=0;this.miss=0;this.gauge=0;this.fever=0;this.wind=null;
    this.b={};for(const [k,x] of [['papi',-1.7],['corgi',1.7]])this.b[k]={k,x,tx:x,y:0,vx:0,vy:0,on:true,stun:0,inv:0,eat:0,sq:0};
    this.items=[];this.wait=[];this.next=1;this.ev=[];this.logs=[];this.crow=null;this.id=0;this.evi=0;this.nextEv=this.L.t?0:11;this.last=0;this.end=0;this.over=false;this.saved=!p.rescue}
  r(a=0,b=1){return a+this.rnd()*(b-a)}
  pick(a){return a[this.rnd()*a.length|0]}
  // 難しさの進み具合。おかわりは時間とともに際限なく上がる
  get k(){return this.L.t?clamp(this.t/this.L.t):Math.min(3.4,this.t/85)}
  get speed(){return this.L.v*(1+(this.L.t?.14:.3)*this.k)}
  get mult(){return Math.min(TREAT.max,1+Math.floor(this.chain/TREAT.chain))*(this.fever>0?2:1)}
  // ---- 操作 ----
  move(k,dx){const b=this.b[k];b.tx=clamp(b.tx+dx,-TREAT.w,TREAT.w);const d=1.1;b.tx=clamp(b.tx,b.x-d*2.4,b.x+d*2.4)}   // 指を大きく動かしすぎても、行き過ぎないようにする
  hop(k){const b=this.b[k];if(!b.on||b.stun>0||this.end)return;b.on=false;b.vy=TREAT.jump;this.ev.push(['jump',k])}
  // ---- 出す ----
  drop(k,x,o={}){const q=TREAT.kind[k];const i={id:++this.id,k,x:clamp(x,-TREAT.w+.1,TREAT.w-.1),y:TREAT.top+(o.up||0),vx:0,vy:-q.v*(q.bad?.96:1)*(k==='big'?1:this.speed),t:this.r(0,6),bad:!!q.bad,st:'fall',n:0,...o};i.x0=i.x;this.items.push(i);return i}
  later(t,k,x){this.wait.push({t,k,x})}
  good(){const r=this.rnd();return r<.62?'bone':r<.84?'jerky':'potato'}
  // 落ち方の型。左右の親指に、たえず別々の仕事が来るように組む
  pattern(){const W=TREAT.w-.3,L=this.L,k=this.k,s=this.rnd()<.5?-1:1,g=()=>this.good(),bad=()=>this.pick(BADS),hard=Math.min(.6,L.bad*(.7+.6*k)),x=this.r(.6,W);let len=1;
    const type=this.rnd()<hard?this.pick(['gate','split','twin','veil']):this.pick(k<.25?['pair','one','pair','cross']:['pair','stair','cross','rain','far','one']);
    if(type==='one')this.later(0,g(),this.r(-W,W));
    if(type==='pair'){this.later(0,g(),-x);this.later(.05,g(),this.r(.6,W))}
    if(type==='cross'){this.later(0,g(),-x*s);this.later(.55,g(),x*s);this.later(1.1,'bone',-x*s*.5);len=1.35}
    if(type==='stair'){for(let i=0;i<4;i++)this.later(i*.42,i===3?'potato':'bone',s*(-W*.8+i*W*.5));len=1.7}
    if(type==='rain'){for(let i=0;i<5;i++)this.later(i*.3,'bone',this.r(-W,W));len=1.7}
    if(type==='far'){this.later(0,'potato',-W*.95);this.later(0,'potato',W*.95);len=1.1}
    if(type==='gate'){const c=this.r(-W*.6,W*.6);this.later(0,bad(),c-1.15);this.later(0,g(),c);this.later(0,bad(),c+1.15);len=1.35}
    if(type==='split'){this.later(0,bad(),-x);this.later(.1,g(),x);this.later(.7,g(),-x*.6);len=1.2}
    if(type==='twin'){this.later(0,g(),-x);this.later(.45,bad(),-x+.2);this.later(0,g(),x);this.later(.45,bad(),x-.2);len=1.45}
    if(type==='veil'){for(let i=0;i<3;i++)this.later(i*.34,i===1?'potato':bad(),s*(-1.6+i*1.6));len=1.4}
    return len}
  happen(k){const s=this.rnd()<.5?-1:1;
    if(k==='ball')this.drop('ball',s*this.r(1,3));if(k==='big')this.drop('big',this.r(-1.9,1.9));
    if(k==='gold')this.items.push({id:++this.id,k:'gold',x:-s*(TREAT.w+1.1),y:2.05,vx:s*1.55,vy:0,t:0,st:'fly',n:0});
    if(k==='wind')this.wind={d:s,t:0};if(k==='log')this.logs.push({x:-s*(TREAT.w+1.6),d:s,t:0});if(k==='crow')this.crow={x:-s*(TREAT.w+2),d:s,t:0,n:0};
    this.ev.push(['event',k,s])}
  // ---- 受け止める ----
  gain(pt,x,y,k,who,plain){const v=Math.round(pt*(plain?1:this.mult));this.score+=v;this.ev.push(['pt',v,x,y,k,who]);return v}
  link(){const was=this.mult;this.chain++;this.best=Math.max(this.best,this.chain);if(this.mult>was)this.ev.push(['mult',this.mult/(this.fever>0?2:1)])}
  fill(f){if(this.fever>0)return;this.gauge=Math.min(1,this.gauge+f);if(this.gauge>=1&&!this.end)this.party()}
  party(){this.fever=this.p.fever;this.gauge=0;this.wait=[];if(this.L.t||this.t<120)this.hp=Math.min(this.max,this.hp+1);for(const i of this.items)if(i.bad&&i.st==='fall'){i.k='bone';i.bad=false;i.turn=1}this.ev.push(['fever'])}
  snap(){if(this.chain>=5)this.ev.push(['snap',this.chain]);this.chain=0}
  hurt(b,why){if(b.inv>0||this.end)return false;b.inv=TREAT.inv+this.p[b.k].stun;b.stun=this.p[b.k].stun;b.tx=b.x;this.hp--;this.snap();this.ev.push(['hurt',b.k,why]);
    if(this.hp<=0){if(!this.saved){this.saved=true;this.hp=2;this.ev.push(['rescue'])}else{this.end=2.3;this.ev.push(['faint'])}}return true}
  take(i,b){const q=TREAT.kind[i.k];
    if(i.bad){if(this.hurt(b,i.k))i.st='gone';return}
    b.eat=.34;
    if(i.k==='ball'&&i.st!=='lie'&&i.from!==b.k&&i.n<TREAT.pass.length-1){this.link();this.fill(q.f);this.gain(TREAT.pass[i.n]*this.p.pass,i.x,i.y,'ball',b.k);i.n++;i.from=b.k;const o=this.b[b.k==='papi'?'corgi':'papi'],T=1.32-.05*i.n,to=clamp(o.x+this.r(-1,1)*(1.3+.35*i.n),-TREAT.w+.3,TREAT.w-.3);i.vx=(to-i.x)/T;i.g=9;i.vy=i.g*T/2;i.to=to;b.sq=1;this.ev.push(['pass',i.n,b.k,i.x,i.y]);return}
    const low=i.st==='lie';this.got++;this.link();this.fill(q.f*(low?.5:1));this.gain((i.k==='ball'?TREAT.pass[Math.min(i.n,3)]*this.p.pass:q.pt)*(low?.5:1),i.x,i.y,i.k,b.k);i.st='gone';this.ev.push(['eat',i.k,b.k,i.x,i.y,i.n])}
  step(dt){this.t+=dt;if(this.end>0){this.end-=dt;if(this.end<=0&&!this.over){this.over=true;this.ev.push(['end'])}}
    const L=this.L,live=!this.end;
    // 2匹。目標の場所へ、それぞれの足の速さで向かう
    for(const k in this.b){const b=this.b[k],p=this.p[k];b.stun=Math.max(0,b.stun-dt);b.inv=Math.max(0,b.inv-dt);b.eat=Math.max(0,b.eat-dt);b.sq=Math.max(0,b.sq-dt*4);
      const d=b.tx-b.x,v=b.stun>0?0:clamp(d*17,-p.run,p.run);b.vx=v;b.x=Math.abs(d)<Math.abs(v*dt)?b.tx:b.x+v*dt;
      if(!b.on){b.vy-=TREAT.grav*dt;b.y+=b.vy*dt;if(b.y<=0){b.y=0;b.on=true;b.vy=0;this.ev.push(['land',k])}}}
    // 出来事と、落ちてくる組
    if(live){if(L.t){while(this.evi<L.ev.length&&L.ev[this.evi][0]<=this.t)this.happen(L.ev[this.evi++][1]);if(this.t>=L.t&&!this.items.some(i=>i.st!=='gone')||this.t>=L.t+7){this.win=true;this.end=2.6;this.ev.push(['win'])}}
      else if((this.nextEv-=dt)<=0){const l=['ball','big','gold','wind',...(this.t>30?['log','crow']:[])].filter(q=>q!==this.lastEv);this.happen(this.lastEv=this.pick(l));this.nextEv=this.r(6.5,10)-2*Math.min(1,this.k)}
      const open=!L.t||this.t<L.t-1.5;
      if(this.fever>0){this.fever-=dt;if(this.fever<=0){this.fever=0;this.next=1.1;this.ev.push(['calm'])}else if((this.next-=dt)<=0&&open){this.next=.17;this.drop(this.pick(['bone','bone','jerky','potato']),this.r(-TREAT.w,TREAT.w)*(.55+.45*Math.abs(Math.sin(this.t*1.7))))}}
      else if((this.next-=dt)<=0&&open){const busy=this.items.some(i=>i.k==='big'&&i.st==='fall');this.next=busy?1.2:Math.max(this.pattern(),1)*mixN(L.gap[0],L.gap[1],Math.min(1,this.k))/1.25/(1+.14*Math.max(0,this.k-1));if(busy)this.later(0,'bone',this.r(-3.5,3.5))}
      for(const w of this.wait)w.t-=dt;for(const w of this.wait.filter(w=>w.t<=0))this.drop(w.k,w.x);this.wait=this.wait.filter(w=>w.t>0)}
    // 風
    let ax=0;const w=this.wind;if(w){w.t+=dt;if(w.t>1.2)ax=w.d*1.15*Math.min(1,(w.t-1.2)*2);if(w.t>5.2)this.wind=null}
    // 丸太。地面を転がるので、跳んでよける。上に着地すると跳ね返る
    for(const r of this.logs){r.t+=dt;if(r.t<1.4)continue;r.x+=r.d*2.7*dt;if(!live)continue;for(const k in this.b){const b=this.b[k];const d=Math.abs(b.x-r.x);if(d<.8){if(b.y>.18&&b.vy<0&&b.y<.5){b.vy=TREAT.jump*1.08;b.y=.5;this.gain(50,b.x,.8,'ride',k,true);this.ev.push(['ride',k])}else if(d<.6&&b.y<.34&&this.hurt(b,'log'))b.tx=clamp(b.x+(b.x>r.x?1:-1)*1.1,-TREAT.w,TREAT.w)}}}
    this.logs=this.logs.filter(r=>Math.abs(r.x)<TREAT.w+2.4);
    const c=this.crow;if(c){c.t+=dt;if(c.t>1){c.x+=c.d*3.1*dt;if(live&&c.n<3&&c.x*c.d>-2.6+c.n*2.4){c.n++;if(this.fever<=0)this.drop(this.pick(BADS),c.x,{y:3.25})}if(Math.abs(c.x)>TREAT.w+2.2)this.crow=null}}
    // 落ちてくる物
    for(const i of this.items){const q=TREAT.kind[i.k];if(i.st==='gone')continue;i.t+=dt;
      if(i.st==='lie'){i.lie-=dt;if(i.lie<=0){i.st='gone';if(live&&this.fever<=0&&i.k!=='gold'){this.miss++;this.snap()}this.ev.push(['fade',i.x]);continue}}
      else if(i.st==='roll'){i.lie-=dt;i.x+=i.vx*dt;if(i.lie<=0)i.st='gone';continue}
      else{if(i.g){i.vy-=i.g*dt}if(i.k!=='gold')i.x0+=(i.vx+(i.k==='big'?ax*.35:i.g?0:ax*(q.sway?1.25:1)))*dt;else i.x0+=i.vx*dt;i.y+=i.vy*dt;i.x0=i.k==='gold'?i.x0:clamp(i.x0,-TREAT.w,TREAT.w);i.x=i.x0+(q.sway&&!i.g?Math.sin(i.t*2.3)*q.sway*.55:0);if(i.k!=='gold')i.x=clamp(i.x,-TREAT.w,TREAT.w);
        if(i.k==='gold'){i.y=2.05+Math.sin(i.t*2.6)*.09;if(Math.abs(i.x)>TREAT.w+1.3)i.st='gone'}}
      if(i.k==='big'&&i.st==='fall'){const S=this.b.papi,G=this.b.corgi,[a,z]=TREAT.big,ok=(b,s)=>{const d=(b.x-i.x)*s;return d>a*.4&&d<z&&b.stun<=0},l=S.x<G.x?S:G,r=l===S?G:S;i.ready=[ok(l,-1)?l.k:'',ok(r,1)?r.k:''];
        if(live&&i.y<1.28&&i.y>.7&&i.ready[0]&&i.ready[1]){i.st='gone';this.got+=3;this.link();this.link();this.link();this.fill(q.f);this.gain(q.pt*this.p.pass,i.x,1.5,'big');S.eat=G.eat=.6;this.ev.push(['big',i.x])}
        else if(i.y<=.42){i.st='gone';this.ev.push(['burst',i.x]);for(let n=0;n<4;n++)this.items.push({id:++this.id,k:'bone',x:clamp(i.x+(n-1.5)*.62,-TREAT.w,TREAT.w),y:.16,vx:0,vy:0,t:n,st:'lie',lie:2+n*.12,n:0})}
        continue}
      if(live)for(const k of ['papi','corgi']){const b=this.b[k];if(b.stun>0||i.k==='ball'&&i.from===k&&i.vy>0||i.st==='gone')continue;const p=this.p[k],my=b.y+TREAT.mouth,dx=Math.abs(b.x-i.x),dy=i.y-my;
          if(i.bad?dx<.36&&dy<.2&&dy>-.62:i.st==='lie'?dx<p.reach*.9&&b.y<.25:dx<p.reach&&dy<.26&&dy>-.72)this.take(i,b)}
      if(i.st==='fall'&&i.y<=(i.bad?.24:.16)){i.y=i.bad?.24:.16;if(i.bad){i.st='roll';i.lie=.5;i.vx=(i.x<0?-1:1)*.7;this.ev.push(['thud',i.x])}else{i.st='lie';i.lie=TREAT.lay;i.g=0;i.vy=i.vx=0;this.ev.push(['drop',i.x])}}}
    this.items=this.items.filter(i=>i.st!=='gone')}
  get stars(){return this.L.star.filter(s=>this.score>=s).length}
}
