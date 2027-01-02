# hands and bare feet of the CC0 VRoid sample, posed, rounded and stitched to the wrist / ankle
import numpy as np,os
from scipy.sparse import csr_matrix,diags,identity
from scipy.sparse.linalg import splu
from vrm import V
from subdiv import loop
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
NM={'Hand':'hand_l','Foot':'foot_l','ToeBase':'ball_l','LowerLeg':'calf_l','LowerArm':'lowerarm_l'}
for a,b in(('Index','index'),('Middle','middle'),('Ring','ring'),('Little','pinky'),('Thumb','thumb')):
 for k in(1,2,3):NM[a+str(k)]=f'{b}_0{k}_l'
def src():
 v=V(os.environ.get('VRM','HairSample_Female.vrm'));N=v.j['nodes'];par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
 def w(i):
  p=np.zeros(3)
  while i is not None:p=p+np.array(N[i].get('translation',[0,0,0]));i=par.get(i)
  return p*[-1000,1000,-1000]
 J={n['name'][8:]:w(i) for i,n in enumerate(N) if n['name'].startswith('J_Bip_L_')}
 me=[m for m in v.j['meshes'] if m['name'].startswith('Body')][0];at=me['primitives'][0]['attributes'];x=v.acc(at['POSITION'])*[-1000.,1000,-1000];jn=v.acc(at['JOINTS_0']).astype(int);wt=v.acc(at['WEIGHTS_0']).astype(float)
 sk=v.j['skins'][[n['skin'] for n in N if n.get('name')=='Body'][0]]['joints'];nm=[N[i]['name'] for i in sk]
 def part(k):
  t=v.acc(me['primitives'][k]['indices']).reshape(-1,3).astype(int);t=t[(x[t][:,:,0]>0).all(1)];u,f,i=np.unique(np.round(x[t.ravel()],2),axis=0,return_index=True,return_inverse=True);f=t.ravel()[f];i=i.ravel().reshape(-1,3);i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]
  W={}
  for c in range(4):
   for a,(j,q) in enumerate(zip(jn[f,c],wt[f,c])):
    if q>0:
     k_=NM.get(nm[j].replace('J_Bip_L_','')) or 'hand_l';W.setdefault(k_,np.zeros(len(u)))[a]+=q
  return u,i,W
 return J,part(2),part(1)
def rot(ax,deg):
 a=np.asarray(ax,float);a/=np.linalg.norm(a);r=np.radians(deg);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(r)*K+(1-np.cos(r))*K@K
def pose(x,W,J):
 # relaxed hand: light curl growing towards the little finger, thumb resting nearer
 M={'hand_l':(np.eye(3),np.zeros(3))};J=dict(J)
 cur={'Index':(9,15,9),'Middle':(13,19,11),'Ring':(17,23,13),'Little':(20,25,14),'Thumb':(0,10,12)};out={}
 for f,c in cur.items():
  R,t=np.eye(3),np.zeros(3)
  for k in(1,2,3):
   p=J[f'{f}{k}'];e=J[f'{f}{k+1}'] if k<3 else J[f'{f}3_end'];d=e-p
   if f=='Thumb':L=rot([0,1,0],17)@rot([1,0,0],16) if k==1 else rot(np.cross(d,[.35,-.55,-.75]),c[k-1])
   else:L=rot(np.cross(d,[0,-1,0]),c[k-1]);L=L@rot([0,1,0],{'Index':3.5,'Middle':1,'Ring':-2,'Little':-5}[f]) if k==1 else L
   t=R@(p-L@p)+t;R=R@L;M[NM[f'{f}{k}']]=(R,t);out[NM[f'{f}{k}']]=(R,t,p)
 y=np.zeros_like(x);s=np.zeros(len(x))
 for k,w in W.items():
  R,t=M.get(k,M['hand_l']);y+=w[:,None]*(x@R.T+t);s+=w
 return y/s[:,None],{k:R@p+t for k,(R,t,p) in out.items()}
def rim(T):
 E=np.r_[T[:,:2],T[:,1:],T[:,[2,0]]];S=set(map(tuple,E));nx={}
 for a,b in S:
  if (b,a) not in S:nx[a]=b
 L=[]
 while nx:
  s=next(iter(nx));c=[s];q=nx.pop(s)
  while q!=s and q in nx:c.append(q);q=nx.pop(q)
  L.append(c)
 return max(L,key=len)
def zipper(X,La,Lb,o,e1,e2,e3):
 # La: rim of the body part (directed), Lb: rim of the limb part (directed the other way round)
 an=lambda L:np.arctan2((X[L]-o)@e3,(X[L]-o)@e2);La=list(La);Lb=list(Lb)[::-1]
 a=np.unwrap(an(La));b=np.unwrap(an(Lb));sg=np.sign(a[-1]-a[0]) 
 if np.sign(b[-1]-b[0])!=sg:raise RuntimeError('rim direction')
 k=np.argmin(np.abs((b-a[0]+np.pi)%(2*np.pi)-np.pi));Lb=Lb[k:]+Lb[:k];b=np.unwrap(an(Lb));b+=2*np.pi*np.round((a[0]-b[0])/(2*np.pi));a=np.r_[a,a[0]+sg*2*np.pi]*sg;b=np.r_[b,b[0]+sg*2*np.pi]*sg;i=j=0;n,m=len(La),len(Lb);t=[]
 while i<n or j<m:
  if j>=m or (i<n and a[i+1]<=b[j+1]):t.append((La[(i+1)%n],La[i],Lb[j%m]));i+=1
  else:t.append((La[i%n],Lb[j%m],Lb[(j+1)%m]));j+=1
 return np.array(t)
def attach(X,T,W,names,at,part,x,arm,o,e1,cut,blend,S=None):
 # arm: candidate mask of body vertices; the limb replaces everything beyond `cut` along e1
 h=np.array([0,0,1.]) if abs(e1[2])<.8 else np.array([1.,0,0]);e2=h-e1*(h@e1);e2/=np.linalg.norm(e2);e3=np.cross(e1,e2)
 s=(X-o)@e1;kill=arm&(s>cut);keep=~kill[T].any(1);B=T[keep];La=rim_near(B,X,arm,o)
 # cross-section of the body just before the cut, as radius over angle
 p=X[La]-o;ab=np.arctan2(p@e3,p@e2);cB=np.array([np.mean((p@e2)),np.mean((p@e3))]);ab=np.arctan2(p@e3-cB[1],p@e2-cB[0]);rb=np.hypot(p@e2-cB[0],p@e3-cB[1]);k=np.argsort(ab);ab,rb=ab[k],rb[k]
 u,t,ww=part;Lb=rim(t);q=x-o;sq=q@e1;s0=sq[Lb].mean();w=1-sm((sq-s0)/blend);w=np.where(sq<s0,1,w)
 pr=x[Lb]-o;cL=np.array([(pr@e2).mean(),(pr@e3).mean()]);y2,y3=q@e2-cL[0],q@e3-cL[1];al=np.arctan2(y3,y2);r=np.hypot(y2,y3);pl=pr@e2-cL[0],pr@e3-cL[1];aL=np.arctan2(pl[1],pl[0]);rL=np.hypot(*pl);kk=np.argsort(aL);f=np.interp(al,ab,rb,period=2*np.pi)*.985/np.interp(al,aL[kk],rL[kk],period=2*np.pi);f=1+(f-1)*w
 c=cL+(cB-cL)*w[:,None];x=o+np.outer(sq,e1)+np.outer(c[:,0]+y2*f,e2)+np.outer(c[:,1]+y3*f,e3)
 x,t2=loop(x,t);at2={k_:loop(np.repeat(v_[:,None],3,1),t)[0][:,0] for k_,v_ in ww.items()}
 n0=len(X);X=np.r_[X,x];T=np.r_[B,t2+n0];La=rim_near(B,X[:n0],arm,o);Lb=[n0+i for i in rim(t2)];Z=zipper(X,La,Lb,o+e2*0+(e2*cB[0]+e3*cB[1]),e1,e2,e3);T=np.r_[T,Z]
 W2=np.zeros((len(x),W.shape[1]))
 for k_,v_ in at2.items():W2[:,names.index(k_)]+=v_
 W=np.r_[W,W2/np.maximum(W2.sum(1),1e-9)[:,None]];at={k_:np.r_[v_,np.full(len(x),d)] for k_,(v_,d) in at.items()}
 return X,T,W,at,np.r_[La,Lb],(o,e1,s0)
def rim_near(B,X,arm,o):
 E=np.r_[B[:,:2],B[:,1:],B[:,[2,0]]];S=set(map(tuple,E));nx={a:b for a,b in S if (b,a) not in S and arm[a] and arm[b]};best=[];
 while nx:
  s=next(iter(nx));c=[s];q=nx.pop(s)
  while q!=s and q in nx:c.append(q);q=nx.pop(q)
  if len(c)>len(best):best=c
 return best
def go(X,T,W,wa,wh,wl,hand,names,JJ):
 J,Hp,Fp=src();Jn={}
 # ---- hand (left = +x); the right one is its mirror
 u,t,ww=Hp;xh,jp=pose(u,ww,J);p=lambda k:np.array(JJ[k])*1165.;o=p('hand_l');e1=p('middle_01_l')-o;e1/=np.linalg.norm(e1);z=p('index_01_l')-p('pinky_01_l');z-=e1*(z@e1);z/=np.linalg.norm(z);y=np.cross(z,e1)
 R=np.stack([e1,y,z],1);SC=1.26;f=lambda q:o+((q-J['Hand'])*SC)@R.T;xh=f(xh)
 # ---- foot: heel of the in-shoe pose lowered, slight arch, turned out a little
 uf,tf,wf=Fp;zz=uf[:,2];g=36+30*(1-sm((zz+34)/84));q=uf.copy();q[:,1]-=g;SF=1.27;q=(q-[47,0,0])*SF;q[:,0]*=1.13;q[:,1]*=1+.22*sm((q[:,2]-55)/45);inn=np.clip(-q[:,0]/30,0,1);q[:,1]+=5*np.exp(-((q[:,2]-8)/40)**2)*inn*np.clip(1-q[:,1]/45,0,1);q[:,1]=np.where(q[:,1]<2.5,2.5*np.exp(np.minimum(q[:,1]-2.5,0)/6),q[:,1]);q=q@rot([0,1,0],2.).T+[136,0,22.];xf=q
 fj=lambda a:((np.array([a[0]-47,a[1]-(36+30*(1-sm((a[2]+34)/84))),a[2]]))*SF)@rot([0,1,0],2.).T+[136,0,22.]
 for g_ in(1,-1):
  G=np.array([g_,1,1.]);fl=(lambda a:a) if g_>0 else (lambda a:a[:,::-1]);nn=lambda d:{(k if g_>0 else k[:-1]+'r'):v for k,v in d.items()};side=X[:,0]*g_>0
  at={'wa':(wa,1.),'wh':(wh,0.),'wl':(wl,0.),'hand':(hand,1.)}
  X,T,W,at,sm1,_=attach(X,T,W,names,at,(u,fl(t),nn(ww)),xh*G,side&(wa>.5),o*G,e1*G,-34.,40.);wa,wh,wl,hand=at['wa'],at['wh'],at['wl'],at['hand']
  side=X[:,0]*g_>0;at={'wa':(wa,0.),'wh':(wh,0.),'wl':(wl,1.),'hand':(hand,0.)}
  X,T,W,at,sm2,_=attach(X,T,W,names,at,(uf,fl(tf),nn(wf)),xf*G,side&(wl>.5),np.array([128*g_,118.,-10.]),np.array([0,-1.,0]),-26.,44.);wa,wh,wl,hand=at['wa'],at['wh'],at['wl'],at['hand']
  for s_,nr in((sm1,7),(sm2,11)):
   N=len(X);e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);e=e[e[:,0]!=e[:,1]];A=csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N));A=(diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A).tocsr()
   m=np.zeros(N);m[s_]=1;A01=(A>0).astype(float)
   for k in range(nr):m=np.maximum(m,np.where((A01@(m>0).astype(float))>0,np.maximum(m,1-(k+1)/(nr+1)),0))
   I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);L=(identity(N)-A).tocsr();L2=(L.T@L).tocsr();w=3e-4+.04*(1-m[I])**2;X[I]=splu((L2[I][:,I]+diags(w)).tocsc()).solve(w[:,None]*X[I]-L2[I][:,O]@X[O])
   W=W.copy();
   for _ in range(6):W[I]=(1-.5*m[I])[:,None]*W[I]+(.5*m[I])[:,None]*(A@W)[I]
  for k,v_ in list({**{k:f(v) for k,v in jp.items()},'foot_l':fj(J['Foot']),'ball_l':fj(J['ToeBase'])}.items()):Jn[k if g_>0 else k[:-1]+'r']=v_*G
 # ankle bones, hollow beside the tendon, slimmer heel
 f_=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]);n=np.zeros_like(X)
 for k in range(3):np.add.at(n,T[:,k],f_)
 n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None];a=np.abs(X[:,0]);h=X[:,1];nx=n[:,0]*np.sign(X[:,0]);G_=lambda y0,z0,r:np.exp(-(((h-y0)/r)**2+((X[:,2]-z0)/r)**2))*(wl>.5)
 D=4.5*G_(94,-16,14)*sm(nx*1.5)+3.5*G_(108,-4,15)*sm(-nx*1.5)-3.5*G_(88,-44,17)*sm(np.abs(nx)*1.6);X=X+n*D[:,None]
 he=(wl>.5)*sm((70-h)/40)*sm((-20-X[:,2])/35);X[:,0]-=np.sign(X[:,0])*(a-136)*.05*he;rd=(wl>.5)*sm((26-h)/14)*sm((-15-X[:,2])/30)
 for _ in range(6):X=X+(A@X-X)*(rd*.5)[:,None]
 rd=0
 us=np.unique(T);rm=np.full(len(X),-1);rm[us]=np.arange(len(us));X,T,W=X[us],rm[T],W[us];wa,wh,wl,hand=[q[us] for q in(wa,wh,wl,hand)];N=len(X)
 X[:,1]=np.maximum(X[:,1],0);e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);A=csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N));A=(diags(1/np.asarray(A.sum(1)).ravel())@A).tocsr()
 return X,T,W,wa,wh,wl,hand,A,e,Jn
