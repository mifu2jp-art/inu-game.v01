# GLB → ゲーム用の小さな形式（位置16bit、法線8bit、UV16bit）に変換する
import json,struct,base64,io,sys
import numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[20+n+8:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);c={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
    return np.frombuffer(b,{5126:'<f4',5125:'<u4'}[a['componentType']],a['count']*c,o).reshape(-1,c)
P,N,U,I=acc(0).copy(),acc(1),acc(2),acc(3).ravel()
P[:,1]-=P[:,1].min();P*=1.25/P[:,1].max()   # 足もとを0、耳の先を1.25にそろえる
np.savez('corgi.npz',P=P,N=N,U=U,I=I);print(P.min(0),P.max(0),U.min(0),U.max(0))
lo,hi=P.min(0),P.max(0)
q=np.round((P-lo)/(hi-lo)*65535).astype('<u2');n8=np.round(N*127).astype('i1');uv=np.round(U*65535).astype('<u2')
im=Image.open('corgi_0.jpeg').resize((1024,1024),Image.LANCZOS);o=io.BytesIO();im.save(o,'JPEG',quality=88)
e=lambda x:base64.b64encode(x).decode()
open('/home/claude/inu/js/dog-mesh.js','w').write('/* コーギーの形と絵柄。Mint（https://mint.gg/free-3d-models/corgi-dog）のCC0素材を、ゲーム用に小さく変換したもの */\nconst MESH='+json.dumps({'n':len(P),'lo':lo.tolist(),'hi':hi.tolist(),'p':e(q.tobytes()),'nr':e(n8.tobytes()),'uv':e(uv.tobytes()),'i':e(I.astype('<u2').tobytes()),'tex':'data:image/jpeg;base64,'+e(o.getvalue())})+';\n')
