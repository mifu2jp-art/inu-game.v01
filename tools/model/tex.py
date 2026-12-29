# 絵柄の手直し：最初の写真の色味に合わせる。絵の1点ごとに体のどこかを求め、位置で塗り分ける
import numpy as np,json,base64
from PIL import Image
from scipy import ndimage
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def where(U,I,O,W=1024):
    M=np.full((W,W,3),np.nan,np.float32)
    for t in I:
        a=U[t]*W-.5;x0,y0=np.floor(a.min(0)-1).astype(int).clip(0,W-1);x1,y1=np.ceil(a.max(0)+1).astype(int).clip(0,W-1)
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
        if abs(d)<1e-9:continue
        u=((a[1,1]-a[2,1])*(X-a[2,0])+(a[2,0]-a[1,0])*(Y-a[2,1]))/d;v=((a[2,1]-a[0,1])*(X-a[2,0])+(a[0,0]-a[2,0])*(Y-a[2,1]))/d;w=1-u-v
        m=(u>=-.02)&(v>=-.02)&(w>=-.02);M[Y[m],X[m]]=(u[...,None]*O[t[0]]+v[...,None]*O[t[1]]+w[...,None]*O[t[2]])[m]
    bad=np.isnan(M[...,0]);i=ndimage.distance_transform_edt(bad,return_distances=False,return_indices=True);return M[tuple(i)]
mix=lambda im,c,w:im*(1-w[...,None])+np.asarray(c,np.float32)*w[...,None]
def orange(im):
    mx,mn=im.max(2),im.min(2);h=(im[...,1]-im[...,2])/np.maximum(im[...,0]-im[...,2],1);return ss(.3,.55,(mx-mn)/(mx+1))*ss(.12,.25,h)*ss(40,90,mx)*(im[...,0]>=im[...,1])
def recolor(im,c,pw=.8):   # 濃淡を残して色相を置き換える
    w=orange(im);l=im@np.array([.3,.59,.11]);m=(l*w).sum()/w.sum();return im*(1-w[...,None])+np.asarray(c)*((l/m)**pw)[...,None]*w[...,None]
load=lambda f:np.asarray(Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32)
# ---- コーギー ----
z=np.load('corgi2.npz');im=load('corgi_0.jpeg');M=where(z['U'],z['I'].reshape(-1,3),z['P']);x,y,zz=np.abs(M[...,0]),M[...,1],M[...,2]
im=recolor(im,(186,111,58));o=orange(im)
n=ndimage.gaussian_filter(np.random.default_rng(3).standard_normal((1024,1024)),9);n/=n.std()
im=mix(im,(208,146,92),o*(ss(.42,.2,y)*.55+ss(.14,.02,np.hypot((x-.2)*1.0,y-.8))*.3)*(1+.1*n).clip(0,1))      # 足と頬は明るめ
im=mix(im,(160,86,40),o*ss(.55,.7,y)*(zz<.2)*.35)                                                              # 背中は濃いめ
wh=ss(195,225,im.min(2))*(1-ss(.0,.09,(im.max(2)-im.min(2))/255));im=mix(im,(246,232,208),wh*ss(.72,.6,y)*ss(.2,.3,zz)*.75)   # 胸はクリーム
# お尻：外したしっぽの白い所を、まわりと同じ茶で塗り直す。小さなしっぽは先だけ明るく
rp=ss(.02,.25,where(z['U'],z['I'].reshape(-1,3),np.repeat(z['S'][:,None],3,1))[...,0]);q=ndimage.gaussian_filter((orange(im)>.6)*(rp<.01)*1.,1)*(zz<-.2)*(y>.45)*(y<.68);col=np.median(im[q>.8],0)
near=ss(.56,.6,y)*0+ss(.62,.46,y)*.12;im=mix(im,col,rp);im=im*(1+(near*rp+.04*n*rp)[...,None])
im=mix(im,(240,214,176),rp*ss(.055,.085,(y-.612)*.8-(zz+.557)*.6)*.75)
# お腹は胸から続く白。お尻は、下の方（しっぽの下から内もも）だけ、ほんのり白い
e=n*.012;bel=ss(.36,.25,y+e)*ss(-.60,-.40,zz)*ss(.36,.24,zz)*(y>.1)
butt=ss(1.12,.55,np.hypot(x/.17,(y-.17)/.2)+e*4)*ss(-.40,-.52,zz)*(y>.1)
im=mix(im,(252,246,234),np.maximum(bel*.97,butt*.88)*(1+.03*n).clip(0,1))
Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save('corgi_t.jpg',quality=88)
# ---- パピヨン ----
z=np.load('papi2.npz');im=load('papi_0.jpeg');M=where(z['U'],z['I'].reshape(-1,3),z['O']);x,y,zz=np.abs(M[...,0]),M[...,1],M[...,2]
BR=(150,74,28);im=mix(im,BR,ss(.078,.05,np.hypot(x-.072,y-.918))*(zz>.55))
im=mix(im,BR,ss(.0,.012,x-.012-.02*ss(.99,.93,y)-.006*ss(1.0,1.06,y))*ss(.955,.985,y)*(zz>.5)*(y<1.09)*(x<.12))                # 流星を細くする
im=mix(im,BR,ss(.004,.012,x-.012)*ss(.93,.965,y)*ss(1.0,.97,y)*(zz>.6)*(x<.1))
im=recolor(im,(176,104,54))
ear=ss(.13,.25,x+.35*(y-1.0).clip(-.1,.1))*ss(.8,.9,y)*(zz<.6);im=mix(im,(74,42,27),ear*(ss(.16,.28,x)*.85+.05))                # 耳はこげ茶、つけ根は茶
im=mix(im,(150,78,54),ear*(zz>.45)*ss(.075,.03,np.hypot(x-.19,y-1.05))*.8)
im=mix(im,(98,54,32),ss(.1,.15,x)*ss(1.0,.9,y)*(y>.8)*(zz>.3)*.55*(1-ear))                       # 頬の外側に濃い茶
im=mix(im,(206,150,92),ss(.86,.81,y)*(y>.77)*(x>.06)*(zz>.5)*.6)
tail=ss(-.2,-.28,zz)*(zz>-2)*(y>.12);body=ss(.80,.755,y)*(1-tail)
sh=(im.mean(2)/235).clip(.86,1);W=np.stack([sh*246,sh*241,sh*232],2);im=im*(1-body[...,None])+W*body[...,None]
# 背中の線に沿った位置 t（肩から尾へ）と、背中からの深さ d で、鞍のような茶色の模様とお尻の茶色を描く
L=np.array([[.30,.69],[.12,.655],[0,.61],[-.09,.545],[-.16,.45],[-.21,.34],[-.24,.2]]);bt=np.full(y.shape,9.);bd=np.full(y.shape,9.);acc=0
for p,q in zip(L[:-1],L[1:]):
    v=q-p;l=np.hypot(*v);k=(((zz-p[0])*v[0]+(y-p[1])*v[1])/l**2).clip(0,1);d=np.hypot(zz-p[0]-k*v[0],y-p[1]-k*v[1]);m=d<bd;bd=np.where(m,d,bd);bt=np.where(m,acc+k*l,bt);acc+=l
rg=np.random.default_rng(8);G=lambda f,o:(lambda g:(lambda h:ndimage.map_coordinates(h/h.std(),[(zz*f[0]+3)*20%63,(y*f[1]+x*f[1]+3)*20%63],order=1,mode='wrap'))(ndimage.gaussian_filter(g,1.1,mode='wrap')))(rg.standard_normal((64,64)))
n1,n2=G((1.6,1.6),0),G((5,1.1),0);dd=bd+n1*.012;tt=bt+n1*.012
saddle=ss(.10,.14,tt)*ss(.425,.385,tt)*ss(.28,.22,dd+.5*np.abs(tt-.27)**1.4);rump=ss(.46,.5,tt)*ss(.17,.27,y)*ss(.17,.11,dd-.05*ss(.5,.65,tt));pt=np.maximum(saddle,rump)*(zz>-1)*(1-tail)*(zz<.3)
br=np.array([158,92,48])*(1-(.5+.5*np.tanh(n2*1.1))[...,None]*.42)+np.array([12,4,0])*0;br=br*(1-.35*ss(.1,.0,bd))[...,None]*1.08+np.array([205,140,84])*0
im=im*(1-pt[...,None])+br*pt[...,None]
# 尾：付け根は茶、途中にこげ茶、先は白い長い毛
u=-zz;tc=np.array([160,96,52])*np.ones(y.shape+(3,));dk=ss(.29,.36,u)*ss(.47,.41,u+n1*.01);tc=tc*(1-dk[...,None])+np.array([74,48,34])*dk[...,None];wt=ss(.42,.52,u+n1*.012);tc=tc*(1-wt[...,None])+np.array([250,245,236])*wt[...,None]
im=im*(1-tail[...,None])+tc*tail[...,None]
Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save('papi_t.jpg',quality=88)
e=lambda x:base64.b64encode(x).decode();out={}
for k,f,t in(('corgi','corgi2.npz','corgi_t.jpg'),('papi','papi2.npz','papi_t.jpg')):
    z=np.load(f);P,N,U,I=(z[q].astype(float) for q in'PNUI');lo,hi=P.min(0),P.max(0)
    out[k]={'n':len(P),'lo':lo.tolist(),'hi':hi.tolist(),'p':e(np.round((P-lo)/(hi-lo)*65535).astype('<u2').tobytes()),'nr':e(np.round(N*127).astype('i1').tobytes()),'uv':e(np.round(U.clip(0,1)*65535).astype('<u2').tobytes()),'i':e(I.astype('<u2').tobytes()),'tex':'data:image/jpeg;base64,'+e(open(t,'rb').read())}
open('/home/claude/inu/js/dog-mesh.js','w').write('/* 2匹の形と絵柄。Mint（https://mint.gg/free-3d-models/）の corgi-dog と papillon-dog（どちらもCC0）を、ゲーム用に改造したもの。\n   パピヨンは座った姿勢の素材を立ち姿に組み替え、頭身をコーギーにそろえてある。 */\nconst MESH='+json.dumps(out)+';\n')
