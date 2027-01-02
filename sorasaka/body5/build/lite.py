# ゲーム用に軽くする：面を間引き、残った点は元の点をそのまま使う（骨の重み・色・補正がそのまま効く）
import json,numpy as np,os,sys,fast_simplification as fs
from scipy.spatial import cKDTree as KD
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as CC
from PIL import Image
SRC,OUT=sys.argv[1],sys.argv[2];os.makedirs(OUT,exist_ok=True);pad=lambda b:b+b'\0'*(-len(b)%4)
def load(n):
 j=json.load(open(f'{SRC}/{n}.json'));b=open(f'{SRC}/{n}.bin','rb').read();return j,lambda k,t,w=1:(np.frombuffer(b,t,j['parts'][k][1],j['parts'][k][0]).reshape(-1,w) if w>1 else np.frombuffer(b,t,j['parts'][k][1],j['parts'][k][0]))
def thin(P,T,keep,minT=120,seam=False):
 """keep(component tri idx)->fraction. returns triangles on original indices"""
 P=P.astype(float);T=T.astype(int);_,iv=np.unique(np.round(P,5),axis=0,return_inverse=True);iv=iv.ravel()
 n=len(P);_,lab=CC(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),shape=(n,n)),False);tl=lab[T[:,0]];out=[]
 for l in np.unique(tl):
  t=T[tl==l];f=keep(t)
  if len(t)<minT or f>=1:out.append(t);continue
  u,ti=np.unique(t,return_inverse=True);ti=ti.reshape(-1,3);p2,t2=fs.simplify(P[u].astype('f4'),ti.astype('i4'),target_reduction=1-f,agg=5);k=u[KD(P[u]).query(p2)[1]];t2=k[t2];t2=t2[(t2[:,0]!=t2[:,1])&(t2[:,1]!=t2[:,2])&(t2[:,2]!=t2[:,0])];out.append(t2)
 return np.concatenate(out)
def write(name,j,parts):
 blob=b'';mp={k:v for k,v in j['parts'].items() if k.startswith('n_')}
 for k,x in parts:mp[k]=[len(blob),int(x.size)];blob+=pad(x.tobytes())
 j={**j,'parts':{**mp,**j.get('_n',{})}};j.pop('_n',None);open(f'{OUT}/{name}.bin','wb').write(blob);json.dump(j,open(f'{OUT}/{name}.json','w'),separators=(',',':'));print(name,len(blob))
# ---- body and face
j,g=load('body');jt,gt=load('travel');P=g('pos','<i2',3)/16000;T=g('idx','<u2',3);cov=gt('cov','u1')
covT=cov[T].min(1)>127;vis=T[~covT] # skin under the clothes is never drawn in the game
hand=lambda t:.42 if np.abs(P[t].mean(0).mean(0)[0])>.3 else .26
T2=thin(P,vis,lambda t:.30);use=np.unique(T2);ren=np.full(len(P),-1);ren[use]=np.arange(len(use));print('body',len(T),'->',len(T2),len(use))
parts=[(k,g(k,t,w)[use]) for k,t,w in(('pos','<i2',3),('bone','u1',4),('wt','u1',4),('tint','u1',1),('wa','u1',1),('wh','u1',1),('cav','i1',1))]+[('idx',ren[T2].astype('<u2'))];o=0;nn={};seg=[]
for s in('l','r','el','er'):
 m=j['parts']['n_'+s];sel=use[(use>=o)&(use<o+m)]-o;K=j['parts']['cd_'+s][1]//(m*3);parts+=[('cd_'+s,g('cd_'+s,'<i2').reshape(K,m,3)[:,sel].copy()),('cn_'+s,g('cn_'+s,'i1').reshape(K,m,3)[:,sel].copy())];nn['n_'+s]=len(sel);seg.append((o,m));o+=m
F=g('fpos','<i2',3)/16000;FT=g('fidx','<u2',3);fk=g('fkind','u1');F2=thin(F,FT,lambda t:.34 if (fk[t[:,0]]==0).mean()>.5 else 1);L=g('fidx2','<u2',3);fu=np.unique(np.r_[F2.ravel(),L.ravel()]);fr=np.full(len(F),-1);fr[fu]=np.arange(len(fu));print('face',len(FT),'->',len(F2))
parts+=[(k,g(k,t,w)[fu]) for k,t,w in(('fpos','<i2',3),('fuv','<u2',2),('fkind','u1',1),('ftint','u1',1),('fcav','i1',1),('fbone','u1',4),('fwt','u1',4))]+[('fidx',fr[F2].astype('<u2')),('fidx2',fr[L].astype('<u2'))]
H=g('hpos','<i2',3);parts+=[('hpos',H[:3]),('huv',g('huv','<f4',3)[:3]),('hidx',np.array([[0,1,2]],'<u2'))]
write('body',{**j,'_n':nn},parts)
# ---- hair and clothes
NS=o;parts=[('cov',cov[use]*0)];kb=KD(P[use[use<NS]]);ub=np.flatnonzero(use<NS)
for pre,f in(('h_',.34),('c_',.27)):
 X=gt(pre+'pos','<i2',3)/16000;I=gt(pre+'idx','<u4',3);kd=gt(pre+'kind','u1')
 if pre=='h_':I=I[kd[I[:,0]]!=6] if False else I
 I2=thin(X,I,lambda t:1 if kd[t[0,0]]==4 else (f if len(t)>260 else .5),minT=150);u=np.unique(I2);r=np.full(len(X),-1);r[u]=np.arange(len(u));print(pre,len(I),'->',len(I2),len(u))
 rf=gt(pre+'ref','<u2')[u].astype(int);nr=np.full(len(u),65535);m=rf<NS
 if m.any():nr[m]=ub[kb.query(P[rf[m]])[1]]
 parts+=[(pre+k,gt(pre+k,t,w)[u]) for k,t,w in(('pos','<i2',3),('bone','u1',4),('wt','u1',4),('col','u1',3),('uv','<i2',3),('kind','u1',1))]+[(pre+'ref',nr.astype('<u2')),(pre+'idx',r[I2].astype('<u4'))]
jt['parts']={};write('travel',jt,parts)
for a in('face','accent'):Image.open(f'{SRC}/{a}.png').save(f'{OUT}/{a}.webp',quality=90,method=6,exact=True);print(a,os.path.getsize(f'{OUT}/{a}.webp'))
