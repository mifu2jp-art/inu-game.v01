/* 庭の手前の小さな池と、そこで暮らすミシシッピアカミミガメ。
   カメは、泳ぐ → 岩に登る → 甲羅干し → 水に戻る、を自分で繰り返す。夜は岩の上で眠る。 */
const POND={x:-.45,z:4.12,rx:1.62,rz:1.2,water:-.045,deep:.46};
const ROCK={x:POND.x+.62,z:POND.z-.3};                                   // カメが登る岩。左側がゆるい坂
const pondEdge=a=>1+.055*Math.sin(2*a+.5)+.04*Math.sin(3*a+2);
const pondS=(x,z)=>{const u=(x-POND.x)/POND.rx,v=(z-POND.z)/POND.rz;return Math.hypot(u,v)/pondEdge(Math.atan2(v,u))};   // 0が中心、1が岸
const rockF=(x,y,z)=>smin(smin(ell(x,y,z,[.02,-.21,0],[.43,.29,.3]),ell(x,y,z,[-.46,-.3,.04],[.42,.26,.25]),.2),ell(x,y,z,[.2,-.3,.16],[.36,.26,.27]),.1)+Math.sin(x*9+z*4+y*6)*Math.sin(z*11-x*3)*.016+Math.sin(x*21+z*5)*Math.sin(z*23+y*17)*.007+Math.sin(x*43+y*29)*Math.sin(z*47+y*31)*.003;
const ROCKH=(()=>{const n=57,m=41,h=new Float32Array(n*m);for(let j=0;j<m;j++)for(let i=0;i<n;i++){let y=.3;for(let k=0;k<34&&y>-.6;k++){const d=rockF(-.95+i*.027,y,-.54+j*.027);if(d<.002)break;y-=d*.8}h[j*n+i]=y}
  return(x,z)=>{const u=(x-ROCK.x+.95)/.027,v=(z-ROCK.z+.54)/.027;if(u<0||v<0||u>=n-1||v>=m-1)return -.6;const i=u|0,j=v|0,a=u-i,b=v-j;return mixN(mixN(h[j*n+i],h[j*n+i+1],a),mixN(h[j*n+n+i],h[j*n+n+i+1],a),b)}})();

function buildPond(out,add,many){
  const pg=out.pond=new THREE.Group();out.g.add(pg);
  // 中心から岸へ広がる円い網目。f(s,x,z) が高さ
  const disc=(R,S,k,f,col)=>{const P=[],K=[],I=[],c=new THREE.Color();for(let i=0;i<=R;i++)for(let j=0;j<S;j++){const s=i/R*k,a=j/S*6.2832,e=pondEdge(a)*s,x=POND.x+Math.cos(a)*e*POND.rx,z=POND.z+Math.sin(a)*e*POND.rz;P.push(x,f(s,x,z),z);if(col){col(c,s,x,z);K.push(c.r,c.g,c.b)}}
    for(let i=0;i<R;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S;I.push(a,b,a+S,b,b+S,a+S)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g};
  // ---- 底。砂と小石、水面のゆらぎが映る光 ----
  const sand=lin('#4fbdf0'),mud=lin('#1767c4');
  const bedM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});bedM.onBeforeCompile=s=>{s.uniforms.uT=WIND;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
    s.fragmentShader='uniform float uT;varying vec3 vW;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 cp=vW.xz*5.;float ca=0.;for(int i=0;i<3;i++){float t=uT*.5+float(i)*2.1;cp+=vec2(sin(cp.y*1.1+t),cos(cp.x*1.2-t))*.55;ca+=abs(sin(cp.x+t)*cos(cp.y-t*.7));}
      diffuseColor.rgb*=1.+.75*pow(1.-ca/3.,3.)*smoothstep(-.03,-.12,vW.y);`)};bedM.customProgramCacheKey=()=>'pondbed';
  add(disc(20,72,1.05,s=>.012-POND.deep*Math.pow(Math.max(0,1-Math.pow(s/1.05,2.6)),.8),(c,s,x,z)=>c.copy(mud).lerp(sand,sstep(.35,1,s)).multiplyScalar(.85+.3*Math.abs(Math.sin(x*37+z*11)*Math.sin(z*43-x*7)))),bedM,0,0,0,pg,false);
  const peb=sculpt((x,y,z)=>ell(x,y,z,[0,0,0],[.5,.3,.4])+Math.sin(x*9+1)*Math.sin(z*8+y*6)*.03,[-.6,-.42,-.55],[.6,.42,.55],.09),PC=['#a9a294','#8f8a80','#c4b9a2','#7d7a74','#b5aa92'].map(lin),pc=()=>new THREE.Color().copy(PC[(rand()*5)|0]).multiplyScalar(rr(.8,1.12)),stoneM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9});
  many(peb,stoneM,Array.from({length:90},()=>{const a=rr(0,6.28),s=Math.sqrt(rand())*.9,e=pondEdge(a)*s;return q=>{q.position.set(POND.x+Math.cos(a)*e*POND.rx,.015-POND.deep*Math.pow(1-Math.pow(s/1.05,2.6),.8),POND.z+Math.sin(a)*e*POND.rz);q.rotation.set(0,rr(0,6),0);q.scale.setScalar(rr(.04,.1));return pc().lerp(lin('#3f9fe0'),.55)}}),false,pg);
  // ---- 岸の石。手前は低くして、水の中が見えるようにする ----
  const rim=[];for(let i=0;i<46;i++){const a=i/46*6.2832+rr(-.03,.03),f=Math.sin(a)>.35?.72:1,k=rr(.2,.33)*f;rim.push([a,1.04+rr(-.015,.02),k,f])}for(let i=0;i<22;i++)rim.push([rr(0,6.28),1.14+rr(-.02,.05),rr(.07,.14),.8]);
  many(peb,stoneM,rim.map(([a,s,k,f])=>q=>{const e=pondEdge(a)*s;q.position.set(POND.x+Math.cos(a)*e*POND.rx,.005,POND.z+Math.sin(a)*e*POND.rz);q.rotation.set(rr(-.12,.12),rr(0,6),rr(-.12,.12));q.scale.set(k,k*.75*f,k);return pc()}),true,pg);
  // ---- カメが登る岩。水ぎわは濡れて暗く、低い所にこけ ----
  const rk=sculpt(rockF,[-1,-.62,-.5],[.7,.2,.6],.022);{const p=rk.attributes.position,n=rk.attributes.normal,K=[],A=lin('#a2927a'),W=lin('#6b7480'),G=lin('#5a7a34'),D=lin('#1c62b4'),B=lin('#6f675a'),c=new THREE.Color();for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=Math.sin(x*23+z*9)*Math.sin(z*27-x*5+y*20);const v=Math.sin(x*61+y*40)*Math.sin(z*57-y*33);c.copy(A).lerp(B,clamp(.35+.35*q+.3*v+.35*(1-n.getY(i)))).multiplyScalar(1+.1*v);c.lerp(G,.6*sstep(.04,-.03,y+q*.015)*sstep(.1,.7,n.getY(i)));c.lerp(W,.75*sstep(.0,-.045,y+q*.006));c.lerp(D,.85*sstep(-.05,-.3,y));K.push(c.r,c.g,c.b)}rk.setAttribute('color',new THREE.Float32BufferAttribute(K,3))}
  add(rk,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88}),ROCK.x,0,ROCK.z,pg);
  // ---- 水面。アニメ風に、岸は明るい水色、中央は濃い青。淡い水色の網目の光がゆれる ----
  const wm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:0,transparent:true,depthWrite:false,envMapIntensity:.3});wm.onBeforeCompile=s=>{s.uniforms.uT=WIND;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
    s.fragmentShader=`uniform float uT;varying vec3 vW;
      vec2 hh(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
      float cell(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=.5+.42*sin(uT*.7+6.283*hh(n+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vW.xz,e=(q-vec2(${POND.x},${POND.z}))/vec2(${POND.rx},${POND.rz});float an=atan(e.y,e.x),sd=length(e)/(1.+.055*sin(2.*an+.5)+.04*sin(3.*an+2.))+.016*sin(an*13.+uT*1.3)+.012*sin(an*23.-uT*1.7);
      vec3 wc=mix(vec3(.012,.17,.68),vec3(.03,.42,.88),smoothstep(.25,.62,sd));wc=mix(wc,vec3(.05,.5,.93),smoothstep(.72,.8,sd));
      float net=1.-smoothstep(.035,.08,cell(q*3.1+.12*vec2(sin(q.y*7.+uT),cos(q.x*7.-uT*.8))));
      diffuseColor=vec4(mix(wc,vec3(.08,.56,.97),net*.42),.62);`).replace('#include <normal_fragment_maps>',`
      vec2 g=vec2(0.);for(int i=0;i<3;i++){float a=float(i)*1.9+.4,f=5.+float(i)*3.3;vec2 d=vec2(cos(a),sin(a));g+=d*cos(dot(vW.xz,d)*f+uT*(1.1+float(i)*.35))*.025;}
      normal=normalize((viewMatrix*vec4(-g.x,1.,-g.y,0.)).xyz);`)};wm.customProgramCacheKey=()=>'pondwater4';
  const wt=add(disc(10,72,1.03,()=>POND.water),wm,0,0,0,pg,false);wt.renderOrder=3;
  // ---- すいれんの葉と花、岸の草とがま ----
  const pad=(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.absarc(0,0,1,.22,6.06,false);s.lineTo(0,0);const g=new THREE.ShapeGeometry(s,22);g.rotateX(-Math.PI/2);return g})(),padT=canvasTex(128,128,(c,w)=>{c.fillStyle='#5f9a45';c.fillRect(0,0,w,w);c.strokeStyle='#9cc873';c.lineWidth=1.6;for(let i=0;i<16;i++){const a=i/16*6.283;c.beginPath();c.moveTo(64,64);c.lineTo(64+Math.cos(a)*64,64+Math.sin(a)*64);c.stroke()}});{const p=pad.attributes.position,u=pad.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.5+.5,p.getZ(i)*.5+.5)}
  out.pads=[[-1.08,.12,.2,.4],[-.82,-.38,.15,2.4],[-1.2,-.27,.13,4],[.98,.55,.16,1.2],[.72,.72,.11,3.2]].map(([x,z,r,a])=>{const m=add(pad,new THREE.MeshStandardMaterial({map:padT,roughness:.55,side:THREE.DoubleSide}),POND.x+x,POND.water+.008,POND.z+z,pg);m.rotation.y=a;m.scale.setScalar(r);m.renderOrder=4;return m});
  {const L=[],c=(a,b)=>{const f=lerpC(a,b);return(x,y)=>f(y)};for(const [n,t,z,o] of [[9,1.15,.13,0],[8,.75,.12,.35],[6,.35,.1,.1]])for(let i=0;i<n;i++)L.push([PETAL,at3(0,0,0,t,i/n*6.283+o,0,z),c('#fff2f5','#f29ab8')]);L.push([new THREE.SphereGeometry(.024,10,8),at3(0,.03,0),'#f3c13a']);const f=add(fuse(L),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide}),POND.x-.82,POND.water+.015,POND.z-.38,pg);out.lotus=f}
  const tall=[];for(const [cx,cz,n] of [[-1.72,-.42,34],[-1.5,-.72,24],[1.72,-.3,26]])for(let i=0;i<n;i++)tall.push([POND.x+cx+rr(-.17,.17),POND.z+cz+rr(-.13,.13)]);const gs=['#4f8f3a','#6cab48','#3d7a34'].map(lin);
  many(bladeGeo(.045,.5,.11),swayMat({color:0xffffff},.5,.03),tall.map(([x,z])=>q=>{q.position.set(x,0,z);q.rotation.set(rr(-.12,.12),rr(0,6.28),rr(-.15,.15));q.scale.set(1,rr(.6,1.25),1);return new THREE.Color().copy(gs[(rand()*3)|0]).multiplyScalar(rr(.85,1.15))}),true,pg);
  many(fuse([[new THREE.CylinderGeometry(.007,.01,.62,6),at3(0,.31,0),'#6c9a45'],[new THREE.CapsuleGeometry(.026,.12,4,10),at3(0,.6,0),'#7a4a26'],[new THREE.CylinderGeometry(.003,.005,.08,5),at3(0,.71,0),'#a98a4c']]),swayMat({color:0xffffff,vertexColors:true,roughness:.8},.6,.02),[[-1.74,-.5,1],[-1.6,-.62,.82],[-1.82,-.32,.72],[1.76,-.36,.8]].map(([x,z,s])=>q=>{q.position.set(POND.x+x,0,POND.z+z);q.rotation.z=rr(-.08,.08);q.scale.setScalar(s)}),true,pg);
  out.kame=new Turtle(pg)}

/* ===== カメ ===== 長さは甲羅の縦を1とし、+z が前、足の裏が y=0 */
function turtleParts(){
  const T=turtleParts.T;if(T)return T;
  // --- 甲羅の模様：中央に5枚、左右に4枚ずつ、ふちに小さな板 ---
  const X=x=>(x/.9+.5)*1024,Z=z=>(.5-z/1.1)*1024,SX=.41,SZ=.5,edge=(a,k)=>[Math.sin(a)*SX*k,Math.cos(a)*SZ*k];
  const vz=[.385,.235,.075,-.1,-.27,-.4],vw=[.085,.115,.125,.115,.08],scutes=[];
  for(let i=0;i<5;i++){const a=vz[i],b=vz[i+1],w=vw[i],w0=i?(vw[i-1]+w)/2*.8:w*.75,w1=i<4?(vw[i+1]+w)/2*.8:w*.6;scutes.push([[-w0,a],[w0,a],[w,(a+b)/2],[w1,b],[-w1,b],[-w,(a+b)/2]])}
  const ca=[.3,.92,1.57,2.18,2.82];for(const s of [1,-1])for(let i=0;i<4;i++){const inr=[];for(const [q,j] of [[0,i],[1,i],[0,i+1]])if(j<5){const z0=q?(vz[j]+vz[j+1])/2:vz[j]??vz[5],w=q?vw[j]:(j?(vw[j-1]+(vw[j]??.08))/2*.8:vw[0]*.75);inr.push([s*w,z0])}
    const o=[];for(let k=0;k<=6;k++){const [x,z]=edge(mixN(ca[i+1],ca[i],k/6),.83);o.push([s*x,z])}scutes.push([...inr,...o])}
  const path=(c,P)=>{c.beginPath();P.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.closePath()},mid=P=>P.reduce((a,p)=>[a[0]+p[0]/P.length,a[1]+p[1]/P.length],[0,0]),toMid=(P,k)=>{const m=mid(P);return P.map(p=>[mixN(p[0],m[0],k),mixN(p[1],m[1],k)])};
  const map=canvasTex(1024,1024,c=>{c.fillStyle='#4c5a2f';c.fillRect(0,0,1024,1024);c.lineJoin='round';
    scutes.forEach((P,n)=>{const m=mid(P);path(c,P);const g=c.createRadialGradient(X(m[0]),Z(m[1]),4,X(m[0]),Z(m[1]),130);g.addColorStop(0,'#7d8643');g.addColorStop(.65,'#5c6a35');g.addColorStop(1,'#3e4b28');c.fillStyle=g;c.fill();c.save();path(c,P);c.clip();
      if(n>4){c.strokeStyle='#d8cc5c';c.lineWidth=13;c.globalAlpha=.85;const [ox,oz]=P[P.length-4],[ix,iz]=P[1]||P[0];c.beginPath();c.moveTo(X(mixN(ix,m[0],.1)),Z(iz));c.quadraticCurveTo(X(m[0]),Z(m[1])-26,X(ox),Z(oz));c.stroke();c.lineWidth=4;c.globalAlpha=.55;for(const d of [-26,24]){c.beginPath();c.moveTo(X(ix),Z(iz)+d*.6);c.quadraticCurveTo(X(m[0]),Z(m[1])-26+d,X(ox),Z(oz)+d*1.5);c.stroke()}}
      else{c.strokeStyle='#cfc65a';c.globalAlpha=.6;c.lineWidth=7;c.beginPath();c.moveTo(X(0),Z(P[0][1]));c.lineTo(X(0),Z(P[3][1]));c.stroke();c.lineWidth=3;for(const s of [-1,1]){c.beginPath();c.moveTo(X(s*.03),Z(P[0][1]));c.quadraticCurveTo(X(s*.085),Z(m[1]),X(s*.03),Z(P[3][1]));c.stroke()}}
      c.globalAlpha=.3;c.strokeStyle='#2c361b';c.lineWidth=2.5;for(const k of [.16,.32,.5]){path(c,toMid(P,k));c.stroke()}c.restore();c.globalAlpha=1;path(c,P);c.strokeStyle='#28311a';c.lineWidth=7;c.stroke()});
    for(let i=0;i<25;i++){const a0=(i-.5)/25*6.2832,a1=(i+.5)/25*6.2832,P=[edge(a0,.83),edge((a0+a1)/2,.83),edge(a1,.83),edge(a1,1.08),edge((a0+a1)/2,1.1),edge(a0,1.08)];path(c,P);c.fillStyle='#56632f';c.fill();c.save();path(c,P);c.clip();const [x,z]=edge((a0+a1)/2,1.0);for(const [r,k] of [[42,'#d9c955'],[27,'#36421f'],[14,'#b9b04c']]){c.fillStyle=k;c.beginPath();c.arc(X(x),Z(z),r,0,7);c.fill()}c.restore();path(c,P);c.strokeStyle='#28311a';c.lineWidth=5;c.stroke()}});
  const bump=canvasTex(1024,1024,c=>{c.fillStyle='#bbb';c.fillRect(0,0,1024,1024);c.lineJoin='round';for(const P of scutes){for(const [k,v] of [[.08,'#c4c4c4'],[.3,'#d2d2d2'],[.55,'#e2e2e2']]){path(c,toMid(P,k));c.fillStyle=v;c.fill()}path(c,P);c.strokeStyle='#444';c.lineWidth=9;c.stroke()}for(let i=0;i<25;i++){const a=(i+.5)/25*6.2832,p=edge(a,.83),q=edge(a,1.1);c.strokeStyle='#666';c.lineWidth=6;c.beginPath();c.moveTo(X(p[0]),Z(p[1]));c.lineTo(X(q[0]),Z(q[1]));c.stroke()}});
  const dome=(k,f,flip)=>{const R=22,S=60,P=[],U=[],I=[];for(let i=0;i<=R;i++)for(let j=0;j<S;j++){const r=Math.pow(i/R,.8),a=j/S*6.2832,x=Math.sin(a)*SX*r*k*(1-.05*Math.cos(a)),z=Math.cos(a)*SZ*r*k;P.push(x,f(r,a),z);U.push(x/.9+.5,z/1.1+.5)}for(let i=0;i<R;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S;flip?I.push(a,b,a+S,b,b+S,a+S):I.push(a,a+S,b,b,a+S,b+S)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g};
  const shell=dome(1.03,r=>.115+.265*Math.pow(Math.max(0,1-Math.pow(r,2.3)),.72)),belly=dome(.97,r=>.115-.075*Math.pow(Math.max(0,1-Math.pow(r,5)),.6),true);
  // --- 皮ふ：濃い緑に黄色いすじ。頭は目の後ろに赤い帯 ---
  const skin=(k,code)=>{const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.5,clearcoat:.25,clearcoatRoughness:.4});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');s.fragmentShader='varying vec3 vO;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 G=vec3(.075,.135,.05),Y=vec3(.62,.62,.13),c=G;vec3 p=vO;\n'+code+'\ndiffuseColor.rgb=c;')};m.customProgramCacheKey=()=>'kame'+k;return m};
  const headM=skin('h',`float ax=abs(p.x),a=atan(p.y-.085,ax);float w=sin(a*8.5+.9+sin(p.z*16.)*.35);c=mix(c,Y,smoothstep(.62,.86,w)*.9);
    c=mix(c,vec3(.7,.68,.3),smoothstep(.055,.02,p.y+ax*.12)*smoothstep(.02,.2,p.z)*.75);
    float e=length(vec2((p.z-.155)/.105,(p.y-.128-.1*(p.z-.155))/.03));c=mix(c,Y,(1.-smoothstep(1.2,1.34,e))*step(.045,ax));c=mix(c,vec3(.62,.035,.015),(1.-smoothstep(.88,1.02,e))*step(.045,ax));
    float mo=p.y-(.068+.1*max(0.,.36-p.z)*step(p.z,.36));c*=1.-.75*(1.-smoothstep(.0025,.006,abs(mo)))*smoothstep(.235,.265,p.z);
    c*=1.-.9*(1.-smoothstep(.006,.011,length(vec3(ax-.02,p.y-.115,(p.z-.4)*.5))));`),
    limbM=skin('l','float w=sin((p.z+p.y*.6)*62.+sin(p.x*14.)*.7);c=mix(c,Y,smoothstep(.55,.85,w)*.85);c*=.92+.16*sin(p.x*150.)*sin(p.z*140.);');
  const head=sculpt((x,y,z)=>smin(smin(cap(x,y,z,[0,0,-.16],[0,.06,.16],.09,.08),ell(x,y,z,[0,.1,.235],[.128,.105,.135]),.06),ell(x,y,z,[0,.09,.335],[.086,.068,.082]),.05),[-.17,-.13,-.28],[.17,.24,.46],.0125);
  const leg=(L,w)=>sculpt((x,y,z)=>smin(cap(x,y,z,[-.06,0,0],[L*.62,-.028,.03],.082,.055),ell(x,y,z,[L,-.052,.045],[w,.026,w*.82]),.05),[-.17,-.12,-.13],[L+w+.04,.1,.19],.0125);
  const claws=(L,w)=>fuse(Array.from({length:5},(_,i)=>{const a=(i-2)*.38;return[new THREE.ConeGeometry(.009,.045,6),at3(L+Math.cos(a)*w*1.08,-.058,.045-Math.sin(a)*w*.92,0,a,-Math.PI/2-.2),'#3a3325']}));
  const mat=o=>new THREE.MeshStandardMaterial(o);
  return turtleParts.T={shell,belly,head,headM,limbM,shellM:new THREE.MeshPhysicalMaterial({map,bumpMap:bump,bumpScale:.012,color:lin('#c9cfae'),roughness:.5,clearcoat:.35,clearcoatRoughness:.3,envMapIntensity:.6}),bellyM:mat({color:lin('#d3b64e'),roughness:.7}),clawM:mat({vertexColors:true,roughness:.5}),
    fore:leg(.2,.082),foreC:claws(.2,.082),hind:leg(.185,.095),hindC:claws(.185,.095),tail:new THREE.ConeGeometry(.035,.17,10).rotateX(-Math.PI/2-.25).translate(0,0,-.07)}}

class Turtle{
  constructor(to){const T=turtleParts(),r=this.root=new THREE.Group();r.rotation.order='YXZ';r.scale.setScalar(.43);to.add(r);
    const mk=(g,m,p=r)=>{const e=new THREE.Mesh(g,m);e.castShadow=e.receiveShadow=true;p.add(e);return e},grp=(x,y,z,p=r)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
    this.sh=grp(0,0,0);mk(T.shell,T.shellM,this.sh);mk(T.belly,T.bellyM,this.sh);
    const h=this.head=grp(0,.135,.4);h.rotation.order='YXZ';mk(T.head,T.headM,h);
    const ball=new THREE.SphereGeometry(.041,24,18),iris=canvasTex(128,64,c=>{c.fillStyle='#11140c';c.fillRect(0,0,128,64)}),eyeM=new THREE.MeshPhysicalMaterial({map:iris,roughness:.08,clearcoat:1}),ring=new THREE.MeshStandardMaterial({color:lin('#b9c64a'),roughness:.4}),wh=new THREE.MeshBasicMaterial({color:0xffffff}),lidM=new THREE.MeshStandardMaterial({color:lin('#5d7a3c'),roughness:.6});
    this.lids=[];for(const s of [1,-1]){const e=grp(s*.103,.135,.272,h);e.rotation.y=s*.95;mk(new THREE.TorusGeometry(.035,.009,8,24),ring,e).position.z=.014;mk(ball,eyeM,e);const g=mk(new THREE.SphereGeometry(.0105,8,6),wh,e);g.position.set(-s*.012,.018,.036);g.castShadow=false;const l=mk(new THREE.SphereGeometry(.0445,20,12,0,6.2832,0,Math.PI/2),lidM,e);this.lids.push(l)}
    this.legs=[];for(const [z,g,c,f] of [[.29,T.fore,T.foreC,1],[-.31,T.hind,T.hindC,0]])for(const s of [1,-1]){const q=grp(s*.27,.105,z);q.scale.x=s;const j=grp(0,0,0,q);mk(g,T.limbM,j);mk(c,T.clawM,j);this.legs.push({j,s,f})}
    this.tail=grp(0,.1,-.47);mk(T.tail,T.limbM,this.tail);
    Object.assign(this,{st:'swim',t:0,yaw:1,x:POND.x-.8,z:POND.z+.35,y:-.16,ph:0,sp:0,hide:0,look:0,up:0,lookTo:0,shut:0,blink:2,wake:0,left:rnd(14,26),dive:0,path:null});this.pickSwim()}
  get wet(){return POND.water-.105}                                       // 泳いでいるときの高さ。甲羅の上だけ水から出る
  pickSwim(){for(let i=0;i<40;i++){const a=rnd(0,6.283),s=Math.sqrt(Math.random())*.7,x=POND.x+Math.cos(a)*s*POND.rx,z=POND.z+Math.sin(a)*s*POND.rz;if(this.off(x,z)>1.28&&Math.hypot(x-this.x,z-this.z)>.45){this.to=[x,z];break}}this.dive=Math.random()<.3?rnd(.06,.12):0}
  off(x,z){return Math.hypot((x-ROCK.x+.2)/.74,(z-ROCK.z-.02)/.42)}      // 岩からの離れぐあい。1より大きければ水の中
  go(st,left){this.st=st;this.t=0;this.left=left}
  tick(dt){const night=(C.nightK||0)>.6,near=Math.min(...ACT2.map(a=>Math.hypot(a.b.pos.x-this.x,a.b.pos.z-this.z)));this.t+=dt;
    let want=null,v=0,land=false;
    if(this.st==='swim'){want=this.to;v=this.t%7>5.4?.07:.27;if(Math.hypot(want[0]-this.x,want[1]-this.z)<.16)this.pickSwim();if(this.t>this.left||night&&this.t>4){this.dive=0;this.go('come')}}
    else if(this.st==='come'){want=[ROCK.x-1.0,ROCK.z+.1];v=.27;if(Math.hypot(want[0]-this.x,want[1]-this.z)<.14){this.path=[[ROCK.x-.6,ROCK.z+.05],[ROCK.x-.22,ROCK.z],[ROCK.x+.06,ROCK.z+.02]];this.go('climb')}if(this.t>25)this.go('swim',8)}
    else if(this.st==='climb'){land=true;want=this.path[0];v=.115*(.35+.65*Math.abs(Math.sin(this.t*2.1)));if(Math.hypot(want[0]-this.x,want[1]-this.z)<.05){this.path.shift();if(!this.path.length){this.go('bask',rnd(16,30));this.face=pick([.5,-.5,.9]);if(!night&&!gameOn)murmur(pick(['カメが岩に登って、甲羅干しを始めました','カメが岩の上で日なたぼっこをしています']))}}}
    else if(this.st==='bask'){land=true;let d=(this.face-this.yaw)%6.283;if(d>3.1416)d-=6.283;if(d<-3.1416)d+=6.283;if(Math.abs(d)>.04){this.yaw+=Math.sign(d)*Math.min(Math.abs(d),dt*.4);this.sp=.05}
      if(this.t>this.left&&!night){this.go('off');this.path=[[ROCK.x+.1,ROCK.z+.75]]}}
    else if(this.st==='off'){land=true;want=this.path[0];v=.16+.25*sstep(.12,.3,this.z-ROCK.z);if(this.z>ROCK.z+.44||this.t>9){this.go('swim',rnd(20,38));this.dive=.12;if(!gameOn){sfx('plop');murmur('カメが、ぽちゃんと池に戻りました')}this.to=[POND.x-.1,POND.z+.62]}}
    if(want){let dx=want[0]-this.x,dz=want[1]-this.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
      if(!land){const e=this.off(this.x,this.z);if(e<1.34&&this.st!=='come'||e<1.1){const ox=(this.x-ROCK.x+.2)/.55,oz=(this.z-ROCK.z)/.18,m=Math.hypot(ox,oz)||1,k=(1.4-e)*3.2;dx+=ox/m*k;dz+=oz/m*k}const s=pondS(this.x,this.z);if(s>.72){const k=(s-.72)*9;dx-=(this.x-POND.x)/POND.rx*k;dz-=(this.z-POND.z)/POND.rz*k}}
      let d=(Math.atan2(dx,dz)-this.yaw)%6.283;if(d>3.1416)d-=6.283;if(d<-3.1416)d+=6.283;this.yaw+=clamp(d,-1,1)*dt*(land?1.3:1.7);v*=clamp(1.15-Math.abs(d)*.6,.25,1);this.turn=mixN(this.turn||0,clamp(d,-.6,.6),1-Math.exp(-4*dt));
      this.sp=mixN(this.sp,v,1-Math.exp(-3*dt));this.x+=Math.sin(this.yaw)*this.sp*dt;this.z+=Math.cos(this.yaw)*this.sp*dt}else if(this.st!=='bask'||Math.abs(this.sp)<.01)this.sp=0;else this.sp*=Math.exp(-2*dt);
    // 高さと傾き。岩の上では岩の形に沿わせる
    const F=this.wet-(land?0:this.dive),bob=Math.sin(clock*1.7)*.006,h=(f,s)=>{const a=this.yaw,x=this.x+Math.sin(a)*f+Math.cos(a)*s,z=this.z+Math.cos(a)*f-Math.sin(a)*s;return land?Math.max(F,ROCKH(x,z)):F},c=h(0,0),f=h(.13,0),b=h(-.13,0),l=h(0,.1),r=h(0,-.1),y=land?Math.max(c,(f+b)/2-.01):F+bob;
    const q=1-Math.exp(-(land?9:2.2)*dt),y0=this.y;this.y=mixN(this.y,y,q);const slide=land?0:clamp((y0-this.y)*6,-.5,.5);
    this.px=mixN(this.px||0,land?-Math.atan2(f-b,.26)*.9:clamp((this.y-F)*1.8,-.35,.35)+slide,1-Math.exp(-6*dt));this.rz=mixN(this.rz||0,land?Math.atan2(l-r,.2)*.8:-this.turn*.18,1-Math.exp(-6*dt));
    this.root.position.set(this.x,this.y,this.z);this.root.rotation.set(this.px,this.yaw,this.rz);
    // 足。水の中では大きくかき、岩の上では交互にのそのそ出す
    this.ph+=dt*(land?this.sp*62:1.6+this.sp*15);const bask=this.st==='bask'&&this.sp<.03;
    for(const {j,s,f} of this.legs){const o=(s>0)===!!f?0:Math.PI,p=Math.sin(this.ph+o),u=Math.cos(this.ph+o),base=f?-.5:.62;j.rotation.order='YZX';
      const T=bask?[f?-.62:.85,-.02,0]:land?[base-p*.42,Math.max(0,u)*.22-.03,0]:[base-p*(f?.62:.72),u*.24,u*.6];['y','z','x'].forEach((k,i)=>j.rotation[k]=mixN(j.rotation[k],T[i],1-Math.exp(-9*dt)))}
    this.tail.rotation.y=Math.sin(this.ph*.6)*.3;
    // 首。犬が走って近づくと、少しだけ引っこめる
    const sleep=night&&this.st==='bask'&&this.t>5,scare=land&&near<1.7&&ACT2.some(a=>a.move?.run);this.hide=mixN(this.hide,sleep?.75:scare?.8:0,1-Math.exp(-(scare?9:1.6)*dt));
    if(this.t>=this.wake||this.wake-this.t>6){this.wake=this.t+rnd(1.6,4.2);this.lookTo=rnd(-.75,.75);this.upTo=rnd(-.28,.1)}
    const k=1-Math.exp(-2.4*dt),quiet=1-this.hide;this.look=mixN(this.look,(bask?this.lookTo:(this.turn||0)*.8)*quiet,k);this.up=mixN(this.up,bask?this.upTo-.12:land?-.12:this.dive?-.05:-.34,k);
    this.head.position.z=.4-this.hide*.2+(bask?.04:0);this.head.rotation.set(this.up*quiet-this.px*.45,this.look,0);
    this.blink-=dt;if(this.blink<-.16)this.blink=rnd(2,5);const sh=sleep?1:bask&&this.t>7&&Math.sin(this.t*.5)>.55?.62:this.blink<0?1:0;this.shut=mixN(this.shut,sh,1-Math.exp(-22*dt));for(const l of this.lids)l.rotation.x=mixN(-1.25,.72,this.shut);}}
function pondTick(dt){if(calm.matches)dt*=.6;C.kame.tick(dt);C.pads.forEach((p,i)=>{p.position.y=POND.water+.009+Math.sin(clock*1.3+i*1.7)*.004;p.rotation.z=Math.sin(clock*.9+i)*.02});C.lotus.position.y=C.pads[1].position.y+.008}
