"""コーギーの大きなしっぽを外し、丸いお尻と、ごく小さなしっぽに作り替える（corgi.npz -> corgi2.npz）"""
import numpy as np
from scipy.sparse import coo_matrix,csr_matrix,diags
from scipy.sparse.linalg import spsolve
from scipy.sparse.csgraph import connected_components
z=np.load('corgi.npz');P,N,U,I=z['P'].astype(float),z['N'].astype(float),z['U'],z['I'].reshape(-1,3)
_,first,w=np.unique(np.round(P,4),axis=0,return_index=True,return_inverse=True);w=w.ravel();Q=P[first].copy();F=w[I];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
C=np.array([0,.43,-.39]);R=np.array([.335,.25,.245]);r=np.linalg.norm((Q-C)/R,axis=1)
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);n=len(Q);A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();A.data[:]=1
S=(Q[:,1]>.47)&(Q[:,2]<-.375)&(np.abs(Q[:,0])<.2)&(r>1.03)
nc,lab=connected_components(A[S][:,S]);ids=np.where(S)[0];S[:]=False;S[ids[lab==np.bincount(lab).argmax()]]=True
for _ in range(2):S|=(A@S.astype(float))>0          # 境目を少し広げて、なだらかにつなぐ
print('patch',S.sum(),Q[S].min(0),Q[S].max(0))
Lp=diags(np.asarray(A.sum(1)).ravel())-A;Lp=Lp.tocsr();i,b=np.where(S)[0],np.where(~S)[0]
H=np.column_stack([spsolve(Lp[i][:,i].tocsc(),-(Lp[i][:,b]@Q[b][:,k])) for k in range(3)])
d=(H-C)/R;d/=np.linalg.norm(d,axis=1)[:,None];X=C+d*R
root=np.array([0,.612,-.557]);q=np.linalg.norm(X-root,axis=1);up=np.array([0,.8,-.6]);h=np.exp(-(q/.062)**4);X+=up*(h*.07)[:,None];Q[S]=X
# 境目だけ軽くならす
ring=S&((A@(~S).astype(float))>0);D=np.asarray(A.sum(1)).ravel()
for _ in range(3):ring|=((A@ring.astype(float))>0)
near=np.linalg.norm(Q-root,axis=1)<.1;ring&=~near
for _ in range(6):Q[ring]=(.5*Q+.5*(A@Q)/D[:,None])[ring]
fn=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]);vn=np.zeros_like(Q)
for k in range(3):np.add.at(vn,F[:,k],fn)
vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-12;ch=(S|ring)[w];P=np.where(ch[:,None],Q[w],P);N=np.where(ch[:,None],vn[w],N)
np.savez('corgi2.npz',P=P,N=N,U=U,I=z['I'],S=S[w].astype(float))
