import json,numpy as np
from lib import *
import hair
try:import clothes
except ImportError:clothes=None
bb=NB;br=NB+hair.NC;bs=br+2*hair.NR;N=bs+2*hair.ND+1;blob=b'';mp={};info={}
pad=lambda b:b+b'\0'*(-len(b)%4)
def put(k,x):
 global blob;mp[k]=[len(blob),int(x.size)];blob+=pad(x.tobytes())
def pack(M,pre):
 P,T,C,U,K,R=[np.concatenate(getattr(M,k)) for k in 'PTCUKR'];W=np.concatenate([np.pad(w,((0,0),(0,N-w.shape[1]))) for w in M.W])
 I=np.argsort(-W,1)[:,:5];A=np.take_along_axis(W,I,1);A=np.maximum(A-A[:,4:],0)[:,:4];I=I[:,:4];A/=A.sum(1)[:,None];assert np.isfinite(P).all()
 for n,x in(('pos',np.round(P*16000).astype('<i2')),('bone',I.astype('u1')),('wt',np.round(A*255).astype('u1')),('col',np.round(np.clip(C,0,1)*255).astype('u1')),('uv',np.round(np.clip(U,-7.99,7.99)/8*32767).astype('<i2')),('kind',K.astype('u1')),('ref',np.where(R<0,65535,R).astype('<u2')),('idx',T.astype('<u4'))):put(pre+n,x)
 print(pre,'verts',len(P),'tris',len(T))
M=Mesh();JB,JT,JS=hair.build(M,N,bb,br,bs);pack(M,'h_')
if clothes:
 M=Mesh();info=clothes.build(M,N);[put(k,v) for k,v in info.pop('arrays').items()];pack(M,'c_')
if clothes:
 M=Mesh();put('cob',clothes.briefs(M,N));pack(M,'b_')
open('travel.bin','wb').write(blob);json.dump({'parts':mp,'braid':np.round(JB,4).tolist(),'ribbon':np.round(JT,4).tolist(),'side':np.round(JS,4).tolist(),**info},open('travel.json','w'),separators=(',',':'));print(len(blob))
