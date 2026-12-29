# 座った姿勢のパピヨンを立ち姿に作り替え、頭身をコーギーにそろえる
import numpy as np
z=np.load('papi.npz');P,N,U,I=z['P'].astype(float),z['N'].astype(float),z['U'],z['I'].reshape(-1,3)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
X,Y,Z=0,1,2
def rot(P,y0,z0,ang,w):   # ang>0 で前(+z)が下がり、後ろが上がる
    a=np.radians(ang)*w;c,s=np.cos(a),np.sin(a);y,zz=P[:,Y]-y0,P[:,Z]-z0;Q=P.copy();Q[:,Y]=y0+y*c-zz*s;Q[:,Z]=z0+y*s+zz*c;return Q
O=P.copy()
legF=(O[:,Z]>.27)&(O[:,Y]<.31)&(np.abs(O[:,X])>.045)
tail=ss(-.2,-.3,O[:,Z])*(O[:,Y]>.13)
a=np.array([.6,.8]);q=np.stack([np.abs(P[:,X])-.2,P[:,Y]-1.085],1);u=q@a;v=q@np.array([.8,-.6]);r=np.hypot(u/.215,v/.112)
m=(np.abs(P[:,X])>.15)&(P[:,Z]<.57)&(P[:,Y]>.78)&(r>1);f=1/r[m]*(1+.02*(r[m]-1).clip(0,1));u,v=u[m]*f,v[m]*f
P[m,X]=np.sign(P[m,X])*(.2+u*.6+v*.8);P[m,Y]=1.085+u*.8-v*.6
k0=np.unique(np.round(O,5),axis=0,return_inverse=True)[1].ravel();n0=k0.max()+1;cn=np.bincount(k0,minlength=n0);Ed=np.unique(np.sort(np.vstack([k0[I[:,[0,1]]],k0[I[:,[1,2]]],k0[I[:,[2,0]]]]),1),axis=0)
C=np.stack([np.bincount(k0,P[:,c],n0)/cn for c in range(3)],1);wr=np.bincount(k0,ss(.62,.86,r)*(np.abs(P[:,X])>.155)*(P[:,Z]<.57)*(P[:,Y]>.8),n0)/cn;dg=np.bincount(Ed.ravel(),minlength=n0)
for _ in range(40):
    A=np.stack([np.bincount(Ed[:,0],C[Ed[:,1],c],n0)+np.bincount(Ed[:,1],C[Ed[:,0],c],n0) for c in range(3)],1)/dg[:,None];C+=(A-C)*wr[:,None]*.6
P=C[k0]
# 1 後ろ足の先を、お尻の下にたたみ込む
m=(O[:,Z]>-.16)&(O[:,Z]<.2)&(O[:,Y]<.13);P[m,Y]=np.maximum(P[m,Y],.115);P[m,Z]=np.minimum(P[m,Z],.06)
m=(O[:,Z]<=-.16)&(O[:,Y]<.13)&(O[:,Z]>-.34);P[m,Y]=np.maximum(P[m,Y],.09)
m=(O[:,Z]<-.17)&(O[:,Y]<.17);P[m,Z]=-.17+(P[m,Z]+.17)*.45;P[m,Y]=.17+(P[m,Y]-.17)*.5
# 2 前足をまっすぐ立てる
w=ss(.44,.26,O[:,Y])*ss(.25,.31,O[:,Z]);P=rot(P,.38,.34,24,w)
w=ss(.115,.06,O[:,Y])*ss(.25,.31,O[:,Z])
# 足首を水平へ戻す
ank=P[(O[:,Y]>.06)&(O[:,Y]<.11)&legF].mean(0);P=rot(P,ank[Y],ank[Z],-24,w)
# 3 腰を持ち上げて、背中を水平にする
w=ss(.33,.0,O[:,Z]);P=rot(P,.44,.33,35,w)
# 4 尾を背中のほうへ巻く
b=P[(O[:,Z]>-.27)&(O[:,Z]<-.23)&(O[:,Y]>.15)].mean(0)
tw=ss(-.24,-.38,O[:,Z]);T=b+(P-b)*np.array([.95,.8,.8]);P=P*(1-tail[:,None])+T*tail[:,None]
P=rot(P,b[Y]+.0,b[Z],-0,tail)
b2=P[(O[:,Z]>-.5)&(O[:,Z]<-.44)].mean(0);P=rot(P,b2[Y],b2[Z],38,ss(-.42,-.62,O[:,Z]));P=rot(P,b[Y],b[Z],14,ss(-.24,-.34,O[:,Z]))
# 5 後ろ足は、同じモデルの前足を写して使う
F=I[np.all(legF[I],1)];u=np.unique(F);mp=-np.ones(len(P),int);mp[u]=np.arange(len(u))+len(P)
L=P[u].copy();top=P[u][:,Y].max();hz=-.13
L[:,Z]+=hz-P[u][O[u][:,Y]>.24][:,Z].mean();yy=L[:,Y].copy();L[:,X]*=1.0
k=1.16*(1+.25*ss(.12,.3,yy));cx=np.sign(L[:,X])*np.abs(L[:,X]).mean();L[:,X]=cx+(L[:,X]-cx)*k-np.sign(cx)*.035*ss(.16,.3,yy)
zc=hz;L[:,Z]=zc+(L[:,Z]-zc)*k
# かかとを後ろへ「く」の字に
L[:,Z]+=-.055*np.exp(-((yy-.12)/.06)**2)+.0
L[:,Y]=yy*(1.28+.32*ss(.16,.3,yy))
P=np.vstack([P,L]);N=np.vstack([N,N[u]]);U=np.vstack([U,U[u]]);I=np.vstack([I,mp[F]]);O=np.vstack([O,O[u]+[0,0,-9]])
part=np.zeros(len(P),int);part[-len(u):]=1
# 6 頭身：頭を大きく、足を短く、胴を少しふっくら
h=ss(.70,.86,O[:,Y])*ss(.22,.34,O[:,Z])*(O[:,Z]>-1);pv=np.array([0,.80,.45]);s=1+.42*h[:,None];P=pv+(P-pv)*s;P[:,Y]-=.05*h;P[:,Z]-=.05*h
body=1-h;P[:,X]*=1+.2*body*ss(.1,.3,P[:,Y])
y=P[:,Y];P[:,Y]=np.where(y<.36,y*.70,y-.36*.30)
P[:,Z]*=.94;P[:,Y]-=np.percentile(P[:,Y],.05);P[:,Z]-=(P[:,Z][(P[:,Y]<.05)&(P[:,Z]>.1)].mean()+P[:,Z][(P[:,Y]<.05)&(P[:,Z]<.0)].mean())/2
sc=.975/P[(np.abs(P[:,X])<.03)&(P[:,Z]>.1),Y].max();P*=sc
# 法線を作り直す
key=np.unique(np.round(np.hstack([O,part[:,None]*1.0]),5),axis=0,return_inverse=True)[1].ravel()
fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);A=np.zeros((key.max()+1,3))
for c in range(3):np.add.at(A,key[I[:,c]],fn)
N=A[key];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
np.savez('papi2.npz',P=P,N=N,U=U,I=I.ravel(),O=O);print(P.min(0),P.max(0),len(P),len(I),'ankle',ank)
