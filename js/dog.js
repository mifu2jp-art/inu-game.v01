/* 犬の立体モデル。形と絵柄は dog-mesh.js（CC0素材を改造した物）。それに骨（関節）を入れて曲げ、表面に短い毛の層と飾り毛を重ねる。
   足もとが原点、正面が +z。sculpt や ell などの道具は bird.js の物を使う。

   骨の番号 0腰 1胸 2首 3頭 4下あご 5,6耳(左右) 7,8尾 9-11前足(左) 12-14前足(右) 15-17後ろ足(左) 18-20後ろ足(右) */
const NB=21,BP=[-1,0,1,2,3,3,3,0,7,1,9,10,1,12,13,0,15,16,0,18,19];
/* 部品1つ = {b:骨, e:だ円体 または c:棒 または f:平たい棒, l:毛の長さ, s:飾り毛の長さ, w:毛の流れ}。
   頂点ごとに近い部品を調べ、どの骨にどれだけついて動くかと、毛の長さを決める。 */
const BACK=[0,-.35,-1],DOWN=[0,-1,-.15],OUT=[0,-.8,-.4];
const pair=(f)=>[...f(1,0),...f(-1,1)];
const BREED={
  corgi:{size:1.14,
    joint:{pelvis:[0,.45,-.36],mid:[0,.45,-.06],neck:[0,.6,.2],head:[0,.74,.26],jaw:[0,.745,.5],ear:[.17,1.0,.33],tail:[0,.66,-.48],tail2:[0,.76,-.55],F:[[.19,.35,.27],[.19,.2,.235],[.19,.07,.265]],H:[[.19,.34,-.38],[.195,.2,-.33],[.195,.07,-.42]]},
    low:{sit:.27,lie:.29,lieF:.3},eye:[.106,.868,.527,.5,.12],er:.044,layers:10,iris:['#6b3a1c','#2a140a'],
    parts:[{b:0,e:[0,.42,-.42,.31,.27,.2],l:.026,w:BACK},{b:0,e:[0,.42,-.2,.29,.26,.15],l:.024,w:BACK},{b:1,e:[0,.42,.08,.29,.27,.18],l:.024,w:BACK},{b:1,e:[0,.42,.33,.3,.25,.2],l:.034,s:.035,w:OUT},
      {b:2,e:[0,.63,.27,.27,.11,.2],l:.034,s:.035,w:OUT},{b:3,e:[0,.88,.34,.29,.17,.22],l:.013,w:[0,.2,-1]},{b:3,c:[0,.8,.5,0,.79,.67,.12,.08],l:.004,w:[0,.1,-1]},
      ...pair((s,i)=>[{b:5+i,f:[s*.21,1.03,.32,s*.26,1.2,.32,.1,.05,2],l:.008,w:[0,1,-.2]},{b:9+i*3,e:[s*.21,.33,.26,.1,.12,.12],l:.024,w:DOWN},{b:10+i*3,c:[s*.19,.2,.235,s*.19,.1,.25,.085,.08],l:.012,w:DOWN},{b:11+i*3,e:[s*.19,.045,.29,.085,.05,.1],l:.006,w:[0,-.3,1]},
        {b:15+i*3,e:[s*.21,.32,-.38,.11,.13,.13],l:.026,w:DOWN},{b:16+i*3,c:[s*.195,.2,-.37,s*.195,.1,-.41,.09,.08],l:.012,w:DOWN},{b:17+i*3,e:[s*.195,.045,-.4,.085,.05,.1],l:.006,w:[0,-.3,1]}]),
      {b:7,e:[0,.65,-.5,.11,.07,.09],l:.045,s:.05,w:[0,.5,-1]},{b:8,e:[0,.79,-.57,.16,.12,.14],l:.05,s:.05,w:[0,.8,-.7]}],
    lip:[.685,.718,.5,.115]},
  papi:{size:.86,
    joint:{pelvis:[0,.43,-.26],mid:[0,.45,-.05],neck:[0,.52,.17],head:[0,.61,.22],jaw:[0,.645,.42],ear:[.13,.93,.27],tail:[0,.46,-.36],tail2:[0,.68,-.45],F:[[.11,.31,.14],[.112,.17,.12],[.112,.06,.15]],H:[[.115,.33,-.25],[.115,.19,-.2],[.115,.07,-.29]]},
    low:{sit:.21,lie:.24,lieF:.25},eye:[.098,.758,.478,.5,.05],er:.047,layers:12,iris:['#5b3015','#200f07'],
    parts:[{b:0,e:[0,.45,-.28,.2,.17,.16],l:.034,s:.035,w:BACK},{b:0,e:[0,.46,-.12,.21,.17,.13],l:.03,w:BACK},{b:1,e:[0,.45,.04,.22,.18,.14],l:.032,w:BACK},{b:1,e:[0,.42,.22,.21,.19,.15],l:.05,s:.085,w:DOWN},
      {b:2,e:[0,.56,.24,.2,.07,.14],l:.045,s:.075,w:OUT},{b:3,e:[0,.78,.3,.21,.17,.2],l:.014,w:[0,.2,-1]},{b:3,c:[0,.69,.46,0,.68,.58,.09,.055],l:.004,w:[0,.1,-1]},
      ...pair((s,i)=>[{b:5+i,f:[s*.2,.96,.29,s*.33,1.08,.25,.1,.12,2],l:.012,w:[s*.5,.6,-.2]},{b:5+i,f:[s*.24,.8,.27,s*.42,1.0,.23,.07,.06,2],l:.014,w:[s*.55,-.4,-.1]},{b:9+i*3,e:[s*.12,.31,.14,.08,.1,.1],l:.034,s:.045,w:DOWN},{b:10+i*3,c:[s*.112,.17,.13,s*.112,.08,.14,.055,.05],l:.016,s:.035,w:[0,-1,-.6]},{b:11+i*3,e:[s*.112,.03,.18,.06,.04,.07],l:.006,w:[0,-.3,1]},
        {b:15+i*3,e:[s*.13,.34,-.24,.09,.12,.12],l:.036,s:.05,w:DOWN},{b:16+i*3,c:[s*.115,.19,-.21,s*.115,.1,-.29,.06,.05],l:.018,s:.045,w:[0,-1,-.6]},{b:17+i*3,e:[s*.115,.03,-.21,.06,.04,.09],l:.006,w:[0,-.3,1]}]),
      {b:7,c:[0,.46,-.37,0,.62,-.44,.05,.08],l:.045,s:.09,w:[0,.6,-1]},{b:8,c:[0,.7,-.44,0,.78,-.22,.1,.05],l:.06,s:.14,w:[0,.5,-.9]}],
    lip:[.6,.63,.5,.05]}};
for(const k in BREED)BREED[k].key=k;

/* ---- 形を作る ---- */
const flat=(x,y,z,q)=>{const s=q[8];return cap(x,y,(z-q[2])*s,[q[0],q[1],0],[q[3],q[4],(q[5]-q[2])*s],q[6],q[7])/Math.sqrt(s)};
const partD=(q,x,y,z)=>q.e?ell(x,y,z,q.e,q.e.r):q.c?cap(x,y,z,q.c,q.c.b,q.c[6],q.c[7]):flat(x,y,z,q.f);
for(const b of Object.values(BREED))for(const q of b.parts){if(q.e)q.e.r=q.e.slice(3);if(q.c)q.c.b=q.c.slice(3,6)}
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
function buildDogGeo(key){const D=BREED[key],M=MESH[key],n=M.n,G=new THREE.BufferGeometry(),q=b64(M.p,Uint16Array),nr=b64(M.nr,Int8Array),uv=b64(M.uv,Uint16Array),P=new Float32Array(n*3),N=new Float32Array(n*3),T=new Float32Array(n*2);
  for(let i=0;i<n*3;i++){P[i]=M.lo[i%3]+q[i]/65535*(M.hi[i%3]-M.lo[i%3]);N[i]=nr[i]/127}for(let i=0;i<n*2;i++)T[i]=uv[i]/65535;
  const I=new Float32Array(n*4),W=new Float32Array(n*4),len=new Float32Array(n),fl=new Float32Array(n*3),st=new Float32Array(n),[l0,l1,lz,lx]=D.lip,E=D.eye,cx=V(E[0],E[1],E[2]),v=V(0,0,0);
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],w=new Float32Array(NB);let sum=0,l=0,s=0,f=[0,0,0];
    for(const p of D.parts){const d=partD(p,x,y,z),e=Math.exp(-d/.028);w[p.b]+=e;sum+=e;l+=e*p.l;s+=e*(p.s||0);for(let a=0;a<3;a++)f[a]+=e*p.w[a]}
    const jw=sstep(l1+.012,l1-.012,y)*sstep(l0-.05,l0-.02,y)*sstep(lz,lz+.05,z)*sstep(lx+.05,lx,Math.abs(x));if(jw>0){for(let a=0;a<NB;a++)w[a]*=1-jw;w[4]+=sum*jw}
    const o=[...w.keys()].sort((a,b)=>w[b]-w[a]).slice(0,4),t=o.reduce((a,b)=>a+w[b],0);o.forEach((b,a)=>{I[i*4+a]=b;W[i*4+a]=w[b]/t});
    v.set(Math.abs(x),y,z);const face=sstep(.035,.075,v.distanceTo(cx))*(1-sstep(lz-.02,lz+.03,z)*sstep(l1+.24,l1+.18,y));len[i]=l/sum*(.12+.88*face);st[i]=s/sum*face;
    const dt=(f[0]*N[i*3]+f[1]*N[i*3+1]+f[2]*N[i*3+2])/sum,g=f.map((r,a)=>r/sum-N[i*3+a]*dt),h=Math.hypot(...g)||1;fl.set(g.map(r=>r/h),i*3)}
  for(const [k,a,c] of [['position',P,3],['normal',N,3],['aT',T,2],['aI',I,4],['aW',W,4],['aL',len,1],['aF',fl,3]])G.setAttribute(k,new THREE.BufferAttribute(a,c));G.setIndex(new THREE.BufferAttribute(b64(M.i,Uint16Array),1));
  // 毛の層と、輪かくをやわらかく見せる飾り毛
  const base=G.clone();base.setAttribute('aH',new THREE.BufferAttribute(new Float32Array(n),1));const sh=G.clone();sh.setAttribute('aH',new THREE.InstancedBufferAttribute(Float32Array.from({length:D.layers},(_,i)=>(i+1)/D.layers),1));
  const A={position:[],normal:[],aT:[],aI:[],aW:[],aL:[],aF:[],aH:[],aS:[]},X=[];let sd=17;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,SEG=4;
  const tri=new Int32Array(n).fill(-1),ix=G.index.array;for(let i=0;i<ix.length;i++)tri[ix[i]]=i-i%3;
  for(let i=0;i<n;i++){const l=st[i];if(l<.018||tri[i]<0)continue;const tu=[0,1].map(r=>(T[ix[tri[i]]*2+r]+T[ix[tri[i]+1]*2+r]+T[ix[tri[i]+2]*2+r])/3);let c=l*(l>.07?15:20);c=(c|0)+(rn()<c%1?1:0);
    for(let u=0;u<c;u++){const o=A.position.length/3,k=.6+rn()*.55,j=[0,1,2].map(()=>(rn()-.5)*.02),f=[(rn()-.5)*.5,(rn()-.5)*.35,(rn()-.5)*.5],a=rn()*6.28;
      for(let e=0;e<=SEG;e++)for(const g of [-1,1]){for(let r=0;r<3;r++){A.position.push(P[i*3+r]+j[r]);A.normal.push(N[i*3+r]);A.aF.push(fl[i*3+r]+f[r])}A.aT.push(tu[0],tu[1]);for(let r=0;r<4;r++){A.aI.push(I[i*4+r]);A.aW.push(W[i*4+r])}A.aL.push(l*k);A.aH.push(e/SEG);A.aS.push(g,a)}
      for(let e=0;e<SEG;e++){const a=o+e*2;X.push(a,a+1,a+2,a+1,a+3,a+2)}}}
  const hair=new THREE.BufferGeometry();for(const k in A)hair.setAttribute(k,new THREE.Float32BufferAttribute(A[k],{aI:4,aW:4,aL:1,aH:1,aS:2,aT:2}[k]||3));hair.setIndex(X);
  const im=new Image(),tex=new THREE.Texture(im);tex.encoding=THREE.sRGBEncoding;tex.flipY=false;tex.anisotropy=8;im.onload=()=>{tex.needsUpdate=true};im.src=M.tex;
  return{D,base,sh,hair,tex,ready:im.decode?.().catch(()=>{})}}
const DOGG={};

/* ---- 毛の材質 ---- */
function coat(mat,U,D,kind){
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);const hair=kind==='hair';
    s.vertexShader=`attribute vec4 aI,aW;attribute vec2 aT;varying vec2 vT;attribute float aL,aH;attribute vec3 aF;${hair?'attribute vec2 aS;':''}uniform mat4 uB[${NB}];uniform float uFluff,uWet,uBreath,uT;varying vec3 vR,nR;varying float vH,vL;
    mat4 sk(){return aW.x*uB[int(aI.x+.5)]+aW.y*uB[int(aI.y+.5)]+aW.z*uB[int(aI.z+.5)]+aW.w*uB[int(aI.w+.5)];}\n`+s.vertexShader
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(mat3(sk())*normal);')
    .replace('#include <begin_vertex>',`mat4 dS=sk();vT=aT;vR=position;nR=normal;vH=aH;vL=aL;vec3 q=(dS*vec4(position,1.)).xyz,dN=normalize(mat3(dS)*normal),fw=mat3(dS)*aF;float ln=aL*(1.+uFluff*.3)*(1.-uWet*.55);
    float sway=sin(uT*1.7+position.x*5.+position.y*4.)*.5+sin(uT*2.9+position.z*6.)*.3;
    q+=dN*uBreath*.004;q+=dN*aH*ln*(${hair?'.62-.2*aH':'1.-.3*aH'})+fw*aH*aH*ln*${hair?'1.05':'.75'};q.y-=aH*aH*ln*(${hair?'smoothstep(.1,.25,aL)*.6+.25':'.16'}+uWet*.6);q.x+=sway*aH*aH*ln*.09;
    ${hair?`vec3 sd=normalize(cross(dN+fw*.3,vec3(sin(aS.y),cos(aS.y),.4)));q+=sd*aS.x*mix(.0034,.0005,aH);`:''}vec3 transformed=q;`);
    if(!s.fragmentShader.includes('#include <color_fragment>'))return;
    s.fragmentShader=`varying vec3 vR,nR;varying float vH,vL;uniform float uWet,uRim;uniform sampler2D uD;varying vec2 vT;${NOISE}\n`+s.fragmentShader
    .replace('#include <color_fragment>',`vec3 p=vR;float cl=n3(p*30.);
    ${hair?'':`{float fs=vL+(h3(floor(p*150.))-.5)*.012<.026?1.75:1.;vec3 g=p*vec3(135.,112.,135.)*fs+(cl-.5)*2.4*vH;vec3 ce=floor(g),f=fract(g)-.5;float r=h3(ce),d=length(f-(vec3(h3(ce+3.),h3(ce+7.),h3(ce+11.))-.5)*.4);if(vH>.01&&(d>.78*(1.-pow(vH,1.6))*(.5+.5*r)+.06||vH>.45+.62*mix(r,cl,.35)))discard;}`}
    vec3 c=texture2D(uD,vT).rgb;float lu=dot(c,vec3(.3,.6,.1));c=mix(vec3(lu),c,1.12)*vec3(1.0,.95,.9);
    float tone=n3(p*vec3(60.,26.,60.))-.5;c*=1.+(tone*.16+(cl-.5)*.1)*smoothstep(.004,.02,vL);c*=mix(${hair?'.86':'mix(1.,.72,smoothstep(.012,.04,vL))'},1.05,smoothstep(0.,.75,vH+${hair?'.25':'.0'}));c=mix(c,c*c*.75+c*.12,uWet*.75);diffuseColor.rgb=c;`)
    .replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
    .replace('#include <emissivemap_fragment>',`float rm=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.6);totalEmissiveRadiance+=diffuseColor.rgb*rm*uRim*(.35+.65*vH);`)};
  mat.customProgramCacheKey=()=>'coat-'+kind+D.key+mat.type;return mat}
/* ---- 犬 ---- */
const POSE={yaw:0,roll:0,crouch:0,sit:0,lie:0,sploot:0,bow:0,belly:0,paw:0,beg:0,nk:0,hy:0,hp:0,hr:0,ear:0,gape:.7,shut:0,fluff:0,wet:0,wag:.35,dig:0};
class Dog{
  constructor(key,scene){this.key=key;this.size=BREED[key].size;const G=DOGG[key]||=buildDogGeo(key),D=this.D=G.D,J=D.joint,root=this.root=new THREE.Group(),lean=this.lean=new THREE.Group();root.add(lean);root.scale.setScalar(this.size);scene.add(root);
    const v=a=>V(...a),m=(a,s)=>V(a[0]*s,a[1],a[2]);
    this.bind=[v(J.pelvis),v(J.mid),v(J.neck),v(J.head),v(J.jaw),m(J.ear,1),m(J.ear,-1),v(J.tail),v(J.tail2),...J.F.map(a=>m(a,1)),...J.F.map(a=>m(a,-1)),...J.H.map(a=>m(a,1)),...J.H.map(a=>m(a,-1))];
    this.bone=this.bind.map((p,i)=>{const b=new THREE.Group();b.rotation.order='YXZ';(BP[i]<0?lean:this.bone0[BP[i]]).add(b);(this.bone0||=[])[i]=b;b.position.copy(p);if(BP[i]>=0)b.position.sub(this.bind[BP[i]]);return b},this.bone0=[]);
    this.inv=this.bind.map(p=>new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
    const U=this.U={uB:{value:this.bind.map(()=>new THREE.Matrix4())},uFluff:{value:0},uWet:{value:0},uBreath:{value:0},uT:{value:0},uRim:{value:.5},uD:{value:G.tex}},UH=U;
    this.shells=[];const add=(q,sh=true)=>{q.frustumCulled=false;q.castShadow=sh;q.receiveShadow=true;root.add(q);return q},mk=(k,u,o={})=>coat(new THREE.MeshStandardMaterial({roughness:.86,envMapIntensity:.8,...o}),u,D,k),dm=(k)=>coat(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),U,D,k);
    add(new THREE.Mesh(G.base,mk('skin',U))).customDepthMaterial=dm('skin');
    const s=new THREE.InstancedMesh(G.sh,mk('skin',U),D.layers);for(let i=0;i<D.layers;i++)s.setMatrixAt(i,new THREE.Matrix4());add(s,false);this.shells.push(s);
    this.hair=add(new THREE.Mesh(G.hair,mk('hair',UH,{side:THREE.DoubleSide})),true);this.hair.customDepthMaterial=dm('hair');
    // 目。閉じたときは、にっこりした線に替わる。パピヨンには舌も付ける
    const phys=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.5,...o}),mesh=(g,m,to,x=0,y=0,z=0)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.receiveShadow=true;to.add(q);return q},H=this.bone[3],hp=this.bind[3],r=D.er,[ex,ey,ez,nx,ny]=D.eye;this.eyes=[];this.arcs=[];const white=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
    for(const sd of [1,-1]){const h=new THREE.Group(),n=V(sd*nx,ny,.86).normalize();h.position.set(sd*ex,ey,ez).sub(hp);h.lookAt(h.position.clone().add(n));H.add(h);const e=new THREE.Group();h.add(e);this.eyes.push(e);
      const rim=mesh(new THREE.SphereGeometry(r*1.1,28,18),phys('#1c0f0a',{roughness:.6}),e,0,0,-r*.3);rim.scale.set(1,1.14,.62);
      const ball=mesh(new THREE.SphereGeometry(r,32,24),phys('#ffffff',{map:EYET[key]||=eyeTex(D),roughness:.06,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:.5}),e,0,0,-r*.12);ball.rotation.x=Math.PI/2;ball.scale.set(1,.6,1.14);
      mesh(new THREE.SphereGeometry(r*.27,16,12),white,e,-r*.3,r*.42,r*.36).scale.z=.4;mesh(new THREE.SphereGeometry(r*.12,10,8),white,e,r*.34,-r*.38,r*.42).scale.z=.4;
      if(key==='papi'){const a=mesh(new THREE.TorusGeometry(r*.86,r*.1,8,24,2.3),phys('#2a140b',{roughness:.7}),h,0,-r*.45,-r*.02);a.rotation.z=.42;a.scale.z=1.4;this.arcs.push(a)}}
    if(key==='papi'){const g=sculpt((x,y,z)=>Math.max(ell(x,y,z,[0,0,0],[.026,.036,.012]),-ell(x,y,z,[0,.0,.017],[.0022,.03,.008])),[-.035,-.045,-.02],[.035,.045,.02],.004);this.tongue=mesh(g,phys('#ea7d86',{roughness:.35,clearcoat:.5,emissive:lin('#a02838'),emissiveIntensity:.15}),H);this.tongue.position.set(0,.602,.575).sub(hp)}
    // 足の骨の長さと、立っているときの角度
    const ang=(a,b)=>Math.atan2(b.z-a.z,-(b.y-a.y));this.legs=[[9,1,-1,'F'],[12,-1,-1,'F'],[15,1,1,'H'],[18,-1,1,'H']].map(([i,sx,bend,k])=>{const [A,K,F]=[0,1,2].map(q=>this.bind[i+q]);return{i,sx,bend,k,A,K,F,l1:Math.hypot(K.y-A.y,K.z-A.z),l2:Math.hypot(F.y-K.y,F.z-K.z),r1:ang(A,K),r2:ang(K,F)}});
    this.want={...POSE};this.p={...POSE};this.pos=V(0,0,0);this.old=V(0,0,0);this.sp=0;this.stride=0;this.air=0;this.vy=0;this.shake=0;this.nib=0;this.spin=0;this.t=Math.random()*9;this.blink=2;this.wagT=0;this.carry=null}
  // ゲームの場面に合わせた拡大率。体格の差は保つ
  zoom(k){this.root.scale.setScalar(k*this.size)}
  headPoint(){return this.bone[3].localToWorld(V(0,this.key==='corgi'?.6:.66,.05))}
  mouthPoint(){return this.bone[4].localToWorld(V(0,-.03,.17))}
  update(dt){const p=this.p,w=this.want,rate={yaw:8,crouch:14,sit:6,lie:5,sploot:5,bow:9,belly:4.5,paw:9,beg:6,nk:8,hy:9,hp:10,hr:8,gape:13,shut:11,fluff:3,wet:3,wag:5,ear:9,roll:8,dig:9};this.t+=dt;
    let dy=(w.yaw-p.yaw)%(Math.PI*2);if(dy>Math.PI)dy-=Math.PI*2;if(dy<-Math.PI)dy+=Math.PI*2;p.yaw+=dy*(1-Math.exp(-rate.yaw*dt));for(const k in w)if(k!=='yaw')p[k]+=(w[k]-p[k])*(1-Math.exp(-rate[k]*dt));
    // 動いた距離から歩幅を決める。だから足がすべらない
    const sc=this.root.scale.x||1,dx=this.pos.x-this.old.x,dz=this.pos.z-this.old.z,v=dt>0?Math.min(9,Math.hypot(dx,dz)/dt/sc):0;this.old.copy(this.pos);this.sp+=((v>8.9?0:v)-this.sp)*(1-Math.exp(-14*dt));const sp=this.sp,gal=sstep(2.6,4,sp),mv=sstep(.05,.5,sp)*(1-this.air),turn=Math.abs(dy)>.3?sstep(.3,1,Math.abs(dy)):0,go=Math.max(mv,turn*.45*(1-this.air)*(1-p.sit)*(1-p.lie));
    const sl=mixN(.34,.78,sstep(.6,4,sp));this.stride+=dt*(sp/sl*Math.PI*2*.62+turn*7);const ph=this.stride,J=this.D.joint,Lw=this.D.low,S0=J.F[0],P0=J.pelvis,A0=J.H[0];
    this.blink-=dt;if(this.blink<-.14)this.blink=1.5+Math.random()*4;const shut=Math.max(p.shut,this.blink<0?1:0),sh=this.shake?Math.sin(this.t*46)*this.shake:0,nib=this.nib?Math.sin(this.t*19)*this.nib:0;
    this.root.position.copy(this.pos);this.root.rotation.set(0,p.yaw+this.spin,0);
    // 体。腰と肩の高さを決め、背骨の傾きを求める
    const lie=clamp(p.lie+p.sploot),st=clamp(1-p.sit-lie-p.bow),bob=go*(gal*Math.sin(ph*1)*.045+(1-gal)*Math.abs(Math.sin(ph))*.014),cr=p.crouch*.24*A0[1];
    let hh=P0[1]*(1-0)-cr,hs=S0[1]-cr-p.nk*.05;hh=mixN(hh,Lw.sit,p.sit);hs=mixN(hs,S0[1]+.03,p.sit);hh=mixN(hh,Lw.lie,lie);hs=mixN(hs,Lw.lieF,lie);hs=mixN(hs,Lw.lieF+.02,p.bow);hh+=bob+p.beg*.0;hs+=bob;
    const L=S0[2]-P0[2],rest=Math.asin((S0[1]-P0[1])/L);let pit=-(Math.asin(clamp((hs-hh)/L,-.95,.95))-rest)+go*gal*Math.sin(ph+.6)*.13-p.beg*.95;if(this.air)pit+=clamp(-this.vy*.045,-.38,.42)*this.air;
    const b=this.bone,pz=mixN(P0[2],S0[2]-L*Math.cos(pit),clamp(p.sit+p.bow+lie*.3));b[0].position.set(0,hh+this.air*.02,pz);const sway=go*(1-gal)*Math.sin(ph)*.045,wg=Math.sin(this.wagT)*p.wag;this.wagT+=dt*(7+13*p.wag);
    b[0].rotation.set(pit,wg*(this.key==='corgi'?.09:.04)*(1-p.lie*.6),sway+wg*.035+sh*.2);const gx=go*gal*Math.sin(ph+2)*.16;b[1].rotation.set(gx+p.sit*.1,-wg*.05,-sway*1.6-sh*.34);
    // 首と頭
    const hy0=this.bind[3].y,ph2=p.hp+nib*.1,cp=-pit*.86-gx*.8;b[2].rotation.set(cp*.55+p.nk*1.02+ph2*.35+lie*(-.05),p.hy*.45,p.hr*.3+sh*.25);b[3].rotation.set(cp*.45+p.nk*.12+ph2*.65-go*gal*Math.sin(ph+.6)*.05,p.hy*.55+sh*.12,p.hr*.7+sh*.4);
    const pant=p.gape>.2&&!this.nib?Math.sin(this.t*(sp>1?17:9))*.05*p.gape:0;b[4].rotation.x=clamp((p.gape-.45)*(this.key==='corgi'?.34:.3)+pant+Math.max(0,nib)*.2,-.06,.42);if(this.tongue){const tv=sstep(.45,.9,p.gape)*(this.carry?0:1);this.tongue.visible=tv>.03;this.tongue.scale.set(1,.3+.7*tv,1);this.tongue.position.y=.602-hy0-.02*tv+pant*.12;this.tongue.rotation.x=-.25}
    for(const s of [0,1]){const q=s?-1:1,fl=Math.sin(ph*2+s)*.1*go+(this.air?clamp(this.vy*.05,-.5,.5):0);if(this.key==='corgi')b[5+s].rotation.set(-p.ear*.75-fl*.4-p.shut*.08,-q*p.ear*.5,-q*(p.ear*.38)+sh*.35+p.hr*.06);else b[5+s].rotation.set(-p.ear*.3,-q*p.ear*.5,-q*(p.ear*.35+fl*1.2+.03*Math.sin(this.t*1.3+s))+sh*.6)}
    if(this.key==='papi'){b[7].rotation.set(-.05+p.lie*.12-p.shut*.05,wg*.32,-wg*.62+sh*.4);b[8].rotation.set(0,wg*.38,-wg*.3)}else{b[7].rotation.set(0,wg*1.1,0);b[8].rotation.set(0,wg*.8,0)}
    if(this.whirl){b[7].rotation.z+=Math.sin(this.t*30)*1.1*this.whirl;b[7].rotation.x+=Math.cos(this.t*30)*.5*this.whirl;}
    // 足。つま先の行き先から、ひざとひじの角度を逆算する
    const cs=Math.cos(pit),sn=Math.sin(pit),bl=p.belly;
    for(const g of this.legs){const F=g.k==='F',par=F?pit+b[1].rotation.x:pit;let ax,ay;
      {const oy=g.A.y-P0[1],oz=g.A.z-P0[2];if(F){const my=J.mid[1]-P0[1],mz=J.mid[2]-P0[2],ry=g.A.y-J.mid[1],rz=g.A.z-J.mid[2],c=Math.cos(par),s=Math.sin(par);ay=b[0].position.y+my*cs-mz*sn+ry*c-rz*s;ax=pz+my*sn+mz*cs+ry*s+rz*c}else{ay=b[0].position.y+oy*cs-oz*sn;ax=pz+oy*sn+oz*cs}}
      const o=gal>.5?(F?(g.sx>0?0:.55):(g.sx>0?2.9:3.4)):((g.sx>0)===F?0:Math.PI),c=Math.cos(ph+o),s=Math.sin(ph+o);
      let ty=g.F.y+Math.max(0,s)*go*mixN(.075,.12,gal),tz=g.F.z+c*go*sl*.36,pr=Math.max(0,s)*go*.7;
      if(F){tz=mixN(tz,ax+.015,p.sit);tz=mixN(tz,ax+(g.l1+g.l2)*.86,clamp(lie+p.bow));const up=g.sx<0?p.paw:0;ty=mixN(ty,ay-.03,up);tz=mixN(tz,ax+(g.l1+g.l2)*.9,up);if(p.dig){ty+=Math.max(0,Math.sin(this.t*17+g.sx))*.1*p.dig;tz+=(.05+Math.cos(this.t*17+g.sx)*.1)*p.dig}
        if(p.beg){ty=mixN(ty,ay-.09,p.beg);tz=mixN(tz,ax+.12,p.beg);pr+=p.beg*.9}}
      else{tz=mixN(tz,pz+(g.l1+g.l2)*.62,p.sit);tz=mixN(tz,pz+(g.l1+g.l2)*.5,p.lie);tz=mixN(tz,pz-(g.l1+g.l2)*.92,p.sploot);pr+=p.sploot*1.9}
      if(this.air){const a=this.air,k=clamp(.5+this.vy*.05,0,1);ty=mixN(ty,ay-(g.l1+g.l2)*(F?.66:.74),a);tz=mixN(tz,ax+(F?.2:-.24)*mixN(1.1,.7,1-k),a);pr=mixN(pr,F?-.2:.7,a)}
      if(bl>.02){ty=mixN(ty,ay-(g.l1+g.l2)*.62+Math.sin(this.t*3+g.i)*.012,bl);tz=mixN(tz,ax+(F?.09:.05),bl);pr=mixN(pr,.8,bl)}
      const zz=tz-ax,yy=ty-ay,d=clamp(Math.hypot(yy,zz),Math.abs(g.l1-g.l2)+.012,g.l1+g.l2-.002),ad=Math.atan2(zz,-yy),al=Math.acos(clamp((g.l1*g.l1+d*d-g.l2*g.l2)/(2*g.l1*d),-1,1)),a1=ad+g.bend*al,ky=-Math.cos(a1)*g.l1,kz=Math.sin(a1)*g.l1,ey=-Math.cos(ad)*d,ez=Math.sin(ad)*d,a2=Math.atan2(ez-kz,-(ey-ky)),t1=-(a1-g.r1),t2=-(a2-g.r2);
      b[g.i].rotation.set(t1-par,0,g.sx*(p.sit*(F?0:.16)+lie*(F?.06:.2)+bl*.3+p.bow*.05));b[g.i+1].rotation.x=t2-t1;b[g.i+2].rotation.x=pr-t2}
    this.lean.position.set(0,bl*((this.key==='corgi'?.84:.86)+Math.sin(bl*Math.PI)*.05)-lie*0,0);this.lean.rotation.set(0,0,p.roll+bl*Math.PI);
    this.root.updateMatrixWorld(true);const inv=MI.copy(this.root.matrixWorld).invert();for(let i=0;i<NB;i++)this.U.uB.value[i].multiplyMatrices(inv,b[i].matrixWorld).multiply(this.inv[i]);
    const U=this.U;U.uBreath.value=Math.sin(this.t*(p.shut>.5?1.7:3));U.uFluff.value=p.fluff+(this.shake?.5:0);U.uWet.value=p.wet;U.uT.value=this.t+sp*this.t*0;
    for(const e of this.eyes){e.scale.y=Math.max(.05,1-shut*1.05);e.visible=shut<.9}for(const a of this.arcs)a.visible=shut>=.75;
    if(this.carry){const q=this.mouthPoint();this.carry.position.copy(q);this.carry.rotation.y=p.yaw+Math.PI/2}}
}
const MI=new THREE.Matrix4(),EYET={};
function eyeTex(D){return canvasTex(64,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);for(const [t,c] of [[0,'#050303'],[.2,'#070404'],[.24,D.iris[1]],[.36,D.iris[0]],[.42,D.iris[1]],[.47,'#120905'],[1,'#120905']])q.addColorStop(t,c);g.fillStyle=q;g.fillRect(0,0,w,h)})}
