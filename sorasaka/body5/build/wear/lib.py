# 服と髪を作る共通の道具。長さは m、足裏 y=0、前 +Z
import json,numpy as np
from scipy.spatial import cKDTree as KD
ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
j=json.load(open('../base.json'));_b=open('../base.bin','rb').read();_p=j['parts']
g=lambda k,t:np.frombuffer(_b,t,_p[k][1],_p[k][0])
BX=g('pos','<i2').reshape(-1,3)/16000;BT=g('idx','<u2').reshape(-1,3).astype(int);BI=g('bone','u1').reshape(-1,4).astype(int);BW=g('wt','u1').reshape(-1,4)/255.;BW/=BW.sum(1)[:,None]
FX=g('fpos','<i2').reshape(-1,3)/16000;FT=g('fidx','<u2').reshape(-1,3).astype(int);FK=g('fkind','u1');HX=g('hpos','<i2').reshape(-1,3)/16000
names=list(j['bones']);J={k:np.array(v) for k,v in j['joints'].items()};NB=len(names)
def nrm(V,T):
 f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);o=np.zeros_like(V)
 for k in range(3):np.add.at(o,T[:,k],f)
 return o/np.maximum(np.linalg.norm(o,axis=1),1e-12)[:,None]
_u,_iv=np.unique(np.round(BX,5),axis=0,return_inverse=True);_iv=_iv.ravel();BN=nrm(_u,_iv[BT])[_iv]
DW=np.zeros((len(BX),NB));np.add.at(DW,(np.repeat(np.arange(len(BX)),4),BI.ravel()),BW.ravel())
tree=KD(BX)
un=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def weights(P,k=12,sig=.012,mask=None):
 """near body points, blurred: garments follow the skin under them"""
 if mask is None:d,i=tree.query(P,k)
 else:
  ii=np.flatnonzero(mask);d,i=KD(BX[ii]).query(P,k);i=ii[i]
 w=np.exp(-((d-d[:,:1])/sig)**2)+1e-9;w/=w.sum(1)[:,None];return (DW[i]*w[...,None]).sum(1)
def grid(n,m,closed=True,flip=False):
 t=[]
 for a in range(n if closed else n-1):
  for b in range(m-1):
   A=a*m+b;B=((a+1)%n)*m+b;t+=[(A,B,A+1),(B,B+1,A+1)]
 t=np.array(t);return t[:,::-1] if flip else t
class Mesh:
 """pos, tri, weights(dense over all bones), colour, uv, kind (0 cloth 1 hair 2 leather 3 metal), ref: body point whose shoulder/elbow correction it borrows (-1 none)"""
 def __init__(s):s.P=[];s.T=[];s.W=[];s.C=[];s.U=[];s.K=[];s.R=[];s.n=0
 def add(s,P,T,W,col,uv=None,kind=0,ref=None):
  P=np.asarray(P,float);n=len(P);W=np.asarray(W,float);
  if W.ndim==1:W=np.repeat(W[None],n,0)
  s.P.append(P);s.T.append(np.asarray(T,int)+s.n);s.W.append(W);c=np.asarray(col,float);s.C.append(np.repeat(c[None],n,0) if c.ndim==1 else c);s.U.append(np.zeros((n,3)) if uv is None else np.asarray(uv,float));s.K.append(np.full(n,kind));s.R.append(np.full(n,-1) if ref is None else ref);s.n+=n
def hexc(h):return np.array([h>>16&255,h>>8&255,h&255])/255.
def one(i,N):
 w=np.zeros(N);w[i]=1;return w
