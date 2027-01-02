# 風織りの旅人の服。ぴったりした物は体の面を写して外へ浮かせ、輪（袖・裾・帯・靴）は断面を測って作る
import numpy as np
from lib import *
from scipy.ndimage import gaussian_filter1d as G1
from scipy.spatial import ConvexHull
from scipy.sparse import csr_matrix as CM,diags as DG
PINV=np.load('../perm_inv.npy')
armi=[i for i,n in enumerate(names) if any(k in n for k in('arm','hand','index','middle','ring','pinky','thumb'))];AWT=DW[:,armi].sum(1)
WHITE=hexc(0xf3eee6);VEST=hexc(0x5d5b41);VEDGE=hexc(0x41392a);TAN=hexc(0xb98f5f);TAN2=hexc(0xc29a69);BELT=hexc(0x5b3b2c);LEA=hexc(0x6e4433);BOOT=hexc(0x80503a);BOOT2=hexc(0x8c5a41);SOLE=hexc(0x9a7152);GOLD=hexc(0xd9aa55);GREEN=hexc(0x2f5a49);LACE=hexc(0xb07f58)
def subdiv(P,T):
 e=np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1);eu,ei=np.unique(e,axis=0,return_inverse=True);ei=ei.ravel().reshape(3,-1).T+len(P);m=(P[eu[:,0]]+P[eu[:,1]])/2
 a,b,c=T.T;x,y,z=ei.T;return np.r_[P,m],np.concatenate([np.stack(q,1) for q in((a,x,z),(x,b,y),(z,y,c),(x,y,z))]),eu
def shell(M,N,f,off,col,smooth=0,fine=False,smask=None,rim=None,kind=0,band=None,bcol=None,thick=.004,wsm=0,lim=None,arm=.45,over=None):
 global CUR
 CUR=(BX,AWT);F=f(BX);CUR=None;keep=(F<.05)&(AWT<arm+.3) if lim is None else lim&(F<.05);Tk=BT[keep[BT].all(1)];used=np.unique(Tk);mp=np.full(len(BX),-1)
 key=np.round(BX[used],5);_,fi,iv=np.unique(key,axis=0,return_index=True,return_inverse=True);iv=iv.ravel();src=used[fi];mp[used]=iv;T=mp[Tk];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,2]!=T[:,0])]
 B=BX[src];n=BN[src];o=off(B);P=B+n*o[:,None];W=DW[src].copy()
 e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);A=CM((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(B),)*2);A=(DG(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A).tocsr()
 ec=np.r_[T[:,:2],T[:,1:],T[:,[2,0]]];es,ct=np.unique(np.sort(ec,1),axis=0,return_counts=True);bd=np.zeros(len(B),bool);bd[es[ct==1].ravel()]=True
 kt=KD(B);sm=np.ones(len(B)) if smask is None else smask(B);sm=sm*~bd
 for it in range(smooth):
  P=P+(A@P-P)*(sm*.6)[:,None]
  if it%5==4 or it==smooth-1:
   d,i=kt.query(P,4);w=1/(d+1e-4);w/=w.sum(1)[:,None];h=((P[:,None]-B[i])*n[i]).sum(2);h=(h*w).sum(1);nn=un((n[i]*w[...,None]).sum(1));P=P+nn*np.maximum(o*.85-h,0)[:,None]
 for _ in range(wsm):W=W+(A@W-W)*(sm*.5)[:,None]
 aw=AWT[src];ref=src.copy()
 if fine:
  m0=len(P);P,T2,eu=subdiv(P,T);mid=lambda A:np.r_[A,(A[eu[:,0]]+A[eu[:,1]])/2];B=mid(B);n=un(mid(n));W=mid(W);aw=mid(aw);ref=np.r_[ref,ref[eu[:,0]]];T=T2
  e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);A=CM((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(B),)*2);A=(DG(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A).tocsr()
  for _ in range(4):P=P+(A@P-P)*.3
 if over is not None:
  q_,nq,_,_=SURF[over];kq=KD(q_)
  for _ in range(3):d,i=kq.query(P,6);w=1/(d+1e-4);w/=w.sum(1)[:,None];nn=un((nq[i]*w[...,None]).sum(1));h=(((P[:,None]-q_[i])*nq[i]).sum(2)*w).sum(1);near=np.clip((.02-d[:,0])/.01,0,1)*ss((P[:,1]-1.155)/.03);P=P+nn*(np.maximum(.0042-h,0)*near)[:,None];P=P+(A@P-P)*.25
 CUR=(B,aw);V=f(B);CUR=None
 if fine:
  for _ in range(9):V=V+(A@V-V)*.5
 C=np.repeat(np.asarray(col)[None],len(B),0)
 # clip along f=0
 ed={};P=list(P);W=list(W);ref=list(ref);V=list(V);B=list(B);n=list(n);TT=[]
 def cut(a,b):
  k=(a,b) if a<b else(b,a)
  if k not in ed:
   t=V[a]/(V[a]-V[b]);ed[k]=len(P);P.append(P[a]*(1-t)+P[b]*t);W.append(W[a]*(1-t)+W[b]*t);B.append(B[a]*(1-t)+B[b]*t);n.append(un(n[a]*(1-t)+n[b]*t));ref.append(ref[a] if t<.5 else ref[b]);V.append(0.)
  return ed[k]
 rimE=[]
 for a,b,c in T:
  q=[V[a]<0,V[b]<0,V[c]<0];s=sum(q)
  if s==0:continue
  if s==3:TT.append((a,b,c));continue
  if s==1:
   while not V[a]<0:a,b,c=b,c,a
   x,y=cut(a,b),cut(a,c);TT.append((a,x,y));rimE.append((x,y))
  else:
   while V[a]<0:a,b,c=b,c,a
   x,y=cut(a,b),cut(a,c);TT+=[(x,b,c),(x,c,y)];rimE.append((y,x))
 P=np.array(P);W=np.array(W);B=np.array(B);n=np.array(n);ref=np.array(ref);V=np.array(V);TT=np.array(TT);C=np.repeat(np.asarray(col,float)[None],len(P),0)
 UV=np.stack([np.clip(V*100,-7,7),0*V,np.full(len(V),.25 if band else 0.)],1)
 # turned edge: a visible thickness
 re=np.array(rimE);rv=np.unique(re);r0=np.full(len(P),-1);r0[rv]=len(P)+np.arange(len(rv));r1=np.full(len(P),-1);r1[rv]=len(P)+len(rv)+np.arange(len(rv));inn=B[rv]+n[rv]*.0004
 P=np.r_[P,P[rv],inn];W=np.r_[W,W[rv],W[rv]];C=np.r_[C,np.repeat((np.asarray(rim if rim is not None else col)*.72)[None],2*len(rv),0)];ref=np.r_[ref,ref[rv],ref[rv]];UV=np.r_[UV,np.zeros((2*len(rv),3))]
 a,b=re.T;TT=np.r_[TT,np.stack([r0[a],r1[a],r0[b]],1),np.stack([r0[b],r1[a],r1[b]],1)]
 u=np.unique(TT);m2=np.full(len(P),-1);m2[u]=np.arange(len(u));F=np.where(AWT<arm+.3,F,1) if lim is None else np.where(lim,F,1);M.add(P[u],m2[TT],W[u],C[u],UV[u],kind,PINV[ref[u]]);SURF.append((P[u],nrm(P[u],m2[TT]),W[u],PINV[ref[u]]));return F
SURF=[];CUR=None
def radial(mask,cen,sig=1.2):
 """r(theta,y) of part of the body around a vertical axis; theta 0 = front, + = her left"""
 from scipy.interpolate import LinearNDInterpolator as LI,NearestNDInterpolator as NI
 i=np.flatnonzero(mask);p=BX[i]-np.stack([cen(BX[i][:,1])[0],0*i,cen(BX[i][:,1])[1]],1);th=np.arctan2(p[:,0],p[:,2]);r=np.hypot(p[:,0],p[:,2]);K=.09
 X=np.concatenate([np.stack([(th+s)*K,p[:,1]],1) for s in(-2*np.pi,0,2*np.pi)]);R=np.tile(r,3);o=np.abs(X[:,0])<4.2*K;f=LI(X[o],R[o]);g_=NI(X[o],R[o])
 def fn(t,y):
  t=(np.asarray(t)+np.pi)%(2*np.pi)-np.pi;q=np.stack(np.broadcast_arrays(t*K,y),-1);v=f(q);return np.where(np.isnan(v),g_(q),v)
 return fn
torso=AWT<.35;tc=lambda y:(0*y,np.interp(y,[.84,.95,1.1,1.25,1.34,1.40,1.44],[.02,.012,.042,.035,.01,.004,.008]))
Rt=radial(torso&(BX[:,1]>.80)&(BX[:,1]<1.47),tc)
def ring(M,N,rows,cen,rad,col,n=72,kind=0,mask=None,sig=.014,uv=None,close=False,cols=None,smooth=2.,body=None,ref=False):
 """rows: list of (y(theta), extra(theta)) from one edge to the other; r = smoothed body radius + extra"""
 th=np.linspace(-np.pi,np.pi,n,endpoint=False);V=[]
 for y,e in rows:
  yy=y(th) if callable(y) else np.full(n,float(y));ee=e(th) if callable(e) else np.full(n,float(e));r0=rad(th,yy);r=np.maximum(G1(r0,smooth,mode='wrap'),G1(r0,.8,mode='wrap')-.001)+ee;cx,cz=cen(yy);V.append(np.stack([cx+r*np.sin(th),yy,cz+r*np.cos(th)],1))
 V=np.array(V);m=len(rows);P=V.transpose(1,0,2).reshape(-1,3);T=grid(n,m)
 if close:T=np.r_[T,[(a*m+m-1,((a+1)%n)*m+m-1,a*m) for a in range(n)],[(((a+1)%n)*m+m-1,((a+1)%n)*m,a*m) for a in range(n)]]
 c=P.mean(0);nn=nrm(P,T)
 if (nn*(P-np.stack([cen(P[:,1])[0]+0*P[:,1],P[:,1],cen(P[:,1])[1]+0*P[:,1]],1))).sum()<0:T=T[:,::-1]
 W=weights(P,16,sig,mask) if body is None else body(P);C=col if cols is None else np.tile(np.array(cols),(n,1));d,i=tree.query(P) if mask is None else (lambda ii:(0,ii[KD(BX[ii]).query(P)[1]]))(np.flatnonzero(mask));M.add(P,T,W,C,None,kind,PINV[i] if ref else None);SURF.append((P,nrm(P,T),W,PINV[i] if ref else np.full(len(P),-1)));return len(SURF)-1
def box(M,c,X,Y,Z,s,W,col,kind=0,rd=.25,nq=5):
 """rounded slab: centre, axes, half sizes"""
 a=np.linspace(0,2*np.pi,28,endpoint=False);k=2/rd if rd<1 else 2;cs=np.sign(np.cos(a))*abs(np.cos(a))**(2/k);sn=np.sign(np.sin(a))*abs(np.sin(a))**(2/k);V=[]
 for z,g_ in((-1,0),(-1,.86),(-.72,1),(.72,1),(1,.86),(1,0)):V.append(c+X*(cs*s[0]*g_)[:,None]+Y*(sn*s[1]*g_)[:,None]+Z*(z*s[2]))
 V=np.array(V).transpose(1,0,2).reshape(-1,3);T=grid(28,6);
 if (nrm(V,T)*(V-c)).sum()<0:T=T[:,::-1]
 M.add(V,T,W,col,None,kind)
def patch(M,surf,c,ux,uy,w,h,cell,lift=.0013,nu=10,nv=10,rot=0,skew=None):
 """a picture laid on a garment; cell: u0,v0,u1,v1 in the art sheet"""
 P,Nn,W,R=SURF[surf];k=KD(P);d,i=k.query(c);n0=un(Nn[k.query(c,12)[1]].mean(0));ux=un(ux-n0*(ux@n0));uy=un(uy-n0*(uy@n0)-ux*(uy@ux));ca,sa=np.cos(rot),np.sin(rot);ux,uy=ux*ca+uy*sa,uy*ca-ux*sa;c=P[i]+n0*((P[i]-P[i])@n0);V=[];U=[];WW=[];RR=[]
 for a in np.linspace(-1,1,nu):
  for b in np.linspace(-1,1,nv):
   q=c+ux*a*w/2+uy*b*h/2;tp=(P-q)-((P-q)@n0)[:,None]*n0;ok=np.flatnonzero((Nn@n0>.05));dd=np.linalg.norm(tp[ok],axis=1);o=np.argsort(dd)[:8];ii=ok[o];ww=np.exp(-(dd[o]/.006)**2)+1e-6;ww/=ww.sum();z=(((P[ii]-q)+0)@n0);tpn=(Nn[ii]@n0);tx=((q-P[ii])-((q-P[ii])@n0)[:,None]*n0);zz=z-(tx*Nn[ii]).sum(1)/np.maximum(tpn,.25)
   nq=un((Nn[ii]*ww[:,None]).sum(0));V.append(q+n0*(zz*ww).sum()+nq*lift);U.append((cell[0]+(a+1)/2*(cell[2]-cell[0]),cell[1]+(b+1)/2*(cell[3]-cell[1]),1));WW.append((W[ii]*ww[:,None]).sum(0));RR.append(R[ii[0]])
 T=grid(nu,nv,False);V=np.array(V)
 if (nrm(V,T)@n0).mean()<0:T=T[:,::-1]
 M.add(V,T,np.array(WW),(1,1,1),np.array(U),4,np.array(RR))
def tube(M,Q,r,W,col,cn=8,kind=0,flat=1.,nd=None):
 Q=np.asarray(Q,float);n=len(Q);Tn=un(np.gradient(Q,axis=0));nd=np.repeat([[0,0,1.]],n,0) if nd is None else nd;Nn=un(nd-(nd*Tn).sum(1)[:,None]*Tn);S=np.cross(Tn,Nn);r=np.broadcast_to(r,(n,));V=np.array([Q+S*(np.cos(a)*r)[:,None]+Nn*(np.sin(a)*r*flat)[:,None] for a in np.linspace(0,2*np.pi,cn,endpoint=False)]).reshape(-1,3);M.add(V,grid(cn,n),np.tile(W,(cn,1)) if np.ndim(W)==2 else W,col,None,kind)
def build(M,N):
 cov=np.zeros(len(BX));ax_=lambda B:np.abs(B[:,0])
 # ---- blouse: collarbones to under the bodice
 arm=lambda B,k=.94:(DWA(B)-k)*.06
 kA=KD(BX);DWA=lambda B:CUR[1] if CUR is not None and CUR[0] is B else AWT[kA.query(B)[1]]
 fb=lambda B:np.maximum.reduce([B[:,1]-(1.408+.012*ss((-.0-B[:,2])/.04)),1.135-B[:,1],arm(B)])
 bust=lambda B:np.exp(-((B[:,1]-1.235)/.06)**2)*ss((B[:,2]-.03)/.05)
 F=shell(M,N,fb,lambda B:.0045+.0036*bust(B),WHITE,smooth=26,smask=lambda B:.12+.88*ss((B[:,2]-.03)/.03)*ss((1.37-B[:,1])/.03),arm=.86,fine=False);cov=np.maximum(cov,-F)
 # ---- bodice: full back, low under the bust in front, wide straps
 def fv(B):
  x=ax_(B);y=B[:,1];z=B[:,2];bk=ss((.035-z)/.05)
  front=np.minimum(y-(1.178+.55*np.maximum(x-.045,0)),.0775+.10*np.maximum(1.30-y,0)*0-x)
  neck=np.maximum(y-(1.338+.9*np.maximum(x-.045,0)),-1)  # back neckline
  t=front*(1-bk)+neck*bk;t=np.where(y>1.345,np.maximum(.066-x,np.maximum(t,-1)*0-1)*1.,t)
  hole=np.where(y>1.245,x-np.interp(y,[1.245,1.262,1.285,1.33,1.40],[.150,.123,.1075,.0975,.0935]),-1);bot=(1.118-.016*np.exp(-(x/.03)**2)*(1-bk)-.006*np.exp(-(x/.035)**2)*bk)-y
  return np.maximum.reduce([t,hole,bot,arm(B,.42)-.005])
 F=shell(M,N,fv,lambda B:.0118+.0060*bust(B)+.0015*ss((B[:,1]-1.28)/.04),VEST,smooth=22,smask=lambda B:.15+.85*ss((B[:,2]-.03)/.03),rim=VEDGE,kind=2,band=.0055,bcol=VEDGE,arm=.47,fine=True,over=0);VS=len(SURF)-1;cov=np.maximum(cov,-F)
 # ---- collar: a stand with a soft frill
 wv=lambda a,n,p=0:(lambda t:a*np.sin(n*t+p)*(1+.3*np.sin(3*t+p)))
 ct=lambda t:1.408+.006*(-np.cos(t))
 add=lambda f,d:(lambda t:f(t)+d)
 ring(M,N,[(add(ct,-.012),.0035),(add(ct,.002),.0065),(add(ct,.014),.0075),(lambda t:ct(t)+.023+wv(.0018,19)(t),lambda t:.011+wv(.0028,19)(t)),(lambda t:ct(t)+.031+wv(.0028,19,.5)(t),lambda t:.0165+wv(.0050,19)(t)),(lambda t:ct(t)+.0300+wv(.0028,19,.5)(t),lambda t:.0150+wv(.0050,19)(t)),(add(ct,.014),.0050)],tc,Rt,WHITE,n=150,cols=[WHITE*.9,WHITE,WHITE*.95,WHITE,WHITE,WHITE*.8,WHITE*.8],smooth=3,mask=torso)
 # ---- puffed sleeves
 for sd,sg in(('_l',1),('_r',-1)):
  S,E=J['upperarm'+sd],J['lowerarm'+sd];a=un(E-S);f=un(np.array([.05*sg,0,1.])-a*(np.array([.05*sg,0,1.])@a));l=np.cross(a,f)*sg # l: outward/up side
  if l[0]*sg<0:l=-l
  n=120;th=np.linspace(0,2*np.pi,n,endpoint=False);rows=[(-.026,.026,.002,.001),(-.019,.036,.002,.0015),(-.007,.0445,.003,.0022),(.010,.0495,.003,.0026),(.028,.0530,.001,.0026),(.048,.0570,-.002,.0026),(.068,.0615,-.005,.0028),(.086,.0640,-.007,.0032),(.101,.0615,-.0065,.0040),(.112,.0530,-.004,.0040),(.119,.0420,-.001,.0028),(.124,.0390,0,.0024),(.131,.0430,-.001,.0036),(.141,.0480,-.002,.0050),(.149,.0520,-.003,.0062),(.148,.0505,-.003,.0062),(.132,.0405,0,.0032)]
  V=[];Cc=[]
  for i,(s,r,up,g_) in enumerate(rows):
   c=S+a*s+l*up*.8;bd=ss((s+.01)/.05)*ss((.118-s)/.03);rr=r+g_*np.sin(17*th+.9*np.sin(2*th+s*20))*(1-.45*bd)+bd*(.0030*np.sin(6*th+2.2*np.sin(th)+s*26)+.0016*np.sin(9*th-s*55+1.3));V.append(c+f*(np.cos(th)*rr*.94)[:,None]+l*(np.sin(th)*rr)[:,None]+(a*(.004*np.sin(17*th+1))[:,None] if i>12 else 0));Cc.append(WHITE*(.84 if i in(10,11) else .97 if i<10 else 1. if i<15 else .8))
  V=np.array(V).transpose(1,0,2).reshape(-1,3);T=grid(n,len(rows));ctr=S+a*((V-S)@a)[:,None]
  if (nrm(V,T)*(V-ctr)).sum()<0:T=T[:,::-1]
  sv=(V-S)@a;Wt=np.zeros((len(V),NB));k=ss((sv+.030)/.052);Wt[:,names.index('upperarm'+sd)]=k*.88;Wt[:,names.index('upperarm_tw'+sd)]=k*.12*ss(sv/.1);Wt[:,names.index('upperarm'+sd)]+=k-Wt.sum(1);Wt[:,names.index('clavicle'+sd)]=(1-k)*.65;Wt[:,names.index('spine_03')]=(1-k)*.35;M.add(V,T,Wt,np.tile(np.array(Cc),(n,1)),None,0);SURF.append((V,nrm(V,T),Wt,np.full(len(V),-1)))
 for sd in('_l','_r'):S_=J['upperarm'+sd];a_=un(J['lowerarm'+sd]-S_);q_=(BX-S_)@a_;cov=np.maximum(cov,np.where((AWT>.3)&(BX[:,0]*S_[0]>0),np.minimum(q_+.03,.100-q_),-1))
 # ---- shorts
 m0=len(M.P)
 tp=lambda B:np.interp(B[:,2],[-.08,.0,.10],[1.012,1.004,.984])
 def fs(B):return np.maximum(B[:,1]-tp(B),.822+.018*ss((ax_(B)-.06)/.09)-B[:,1])
 cleft=lambda B:np.exp(-(B[:,0]/.040)**2)*ss((-.01-B[:,2])/.03)*ss((B[:,1]-.875)/.02)
 inner=lambda B:np.exp(-(ax_(B)/.020)**2)*ss((.90-B[:,1])/.02)
 F=shell(M,N,fs,lambda B:.0070+.0015*ss((.93-B[:,1])/.06)-.0045*inner(B),TAN,smooth=60,smask=lambda B:np.clip(.22+1.0*cleft(B)+.5*ss((B[:,2]-.03)/.04)*ss((B[:,1]-.88)/.02),0,1),rim=TAN,arm=.3,lim=(BX[:,1]<1.06)&(BX[:,1]>.76)&(AWT<.2),wsm=6);SS=len(SURF)-1;cov=np.maximum(cov,np.minimum(-F,np.interp(BX[:,2],[-.02,.05],[.930,.955])-BX[:,1]))
 m1=len(M.P)
 # cuffs turned up round each thigh
 for sg,sd in((1,'_l'),(-1,'_r')):
  A,K=J['thigh'+sd],J['calf'+sd];cc=lambda y,A=A,K=K:(A[0]+(y-A[1])/(K[1]-A[1])*(K[0]-A[0]),A[2]+.016+(y-A[1])/(K[1]-A[1])*(K[2]-A[2]));mk=(BX[:,0]*sg>.004)&(BX[:,1]<.90)&(BX[:,1]>.74)&(AWT<.2);Rl=radial(mk,cc)
  out=lambda t,s=sg:ss((np.sin(t)*s+.75)/.6);bs=lambda t,s=sg:.818+.016*np.sin(t)*s-.004*np.cos(t)
  ring(M,N,[(add(bs,.006),lambda t:.002+0*t),(bs,lambda t:.004+.007*out(t)),(add(bs,.001),lambda t:.006+.0105*out(t)),(add(bs,.016),lambda t:.006+.0120*out(t)),(add(bs,.033),lambda t:.006+.0120*out(t)),(add(bs,.036),lambda t:.005+.0095*out(t)),(add(bs,.034),lambda t:.002+.0060*out(t))],cc,Rl,TAN2,n=64,mask=mk,cols=[TAN*.6,TAN*.8,TAN2,TAN2,TAN2,TAN*.85,TAN*.7],smooth=2)
 m2=len(M.P)
 # frill of the blouse above the waistband
 yt=lambda t:np.interp(-np.cos(t),[-1,0,1],[.984,1.004,1.012])
 ring(M,N,[(add(yt,-.010),.0085),(add(yt,.004),.0105),(lambda t:yt(t)+.016+wv(.0015,23)(t),lambda t:.0125+wv(.0030,23)(t)),(lambda t:yt(t)+.026+wv(.0025,23,.6)(t),lambda t:.0150+wv(.0045,23)(t)),(lambda t:yt(t)+.0250+wv(.0025,23,.6)(t),lambda t:.0135+wv(.0045,23)(t)),(add(yt,.004),.0060)],tc,Rt,WHITE,n=170,cols=[WHITE*.85,WHITE*.95,WHITE,WHITE,WHITE*.8,WHITE*.75],smooth=4,mask=torso)
 # belts
 def belt(y,h,e,col,sm=5,thk=.0035):return ring(M,N,[(add(y,-h/2),e),(add(y,-h/2+.001),e+thk),(add(y,0),e+thk+.0006),(add(y,h/2-.001),e+thk),(add(y,h/2),e)],tc,Rt,col,n=96,kind=2,cols=[col*.6,col,col*1.06,col,col*.6],smooth=sm,mask=torso)
 by=add(yt,-.017);B1=belt(by,.026,.0120,BELT)
 sy=lambda t:.972-.040*np.sin(t)+.004*np.cos(t);B2=belt(sy,.023,.0165,BELT*1.08,sm=7)
 def onring(s,t,y=None): # point, outward, along on a ring surface
  P,Nn,W,R=SURF[s];c=np.array([0,0,0.]);th=np.arctan2(P[:,0],P[:,2]-tc(P[:,1])[1]);dd=np.abs((th-t+np.pi)%(2*np.pi)-np.pi);yy=np.median(P[dd<.06][:,1]) if y is None else y;i=np.argmin(dd*.12+np.abs(P[:,1]-yy)+np.where((Nn*np.stack([np.sin(th),0*th,np.cos(th)],1)).sum(1)>.3,0,1));return P[i],un(Nn[i]*[1,.3,1]),W[i],R[i]
 for t in(-2.6,-1.95,-1.0,-.45,.45,1.0,1.95,2.6): # belt loops
  p,n_,w,_=onring(B1,t);up=un(np.array([0,1,0])-n_*n_[1]);box(M,p+n_*.0008,np.cross(up,n_),up,n_,(.0045,.0175,.0016),w,TAN*.94)
 def buckle(s,t,w_=.013,h_=.0165):
  p,n_,w,_=onring(s,t);up=un(np.array([0,1,0])-n_*n_[1]);sd_=np.cross(up,n_);p=p+n_*.0015;a_=np.linspace(0,2*np.pi,25);k=.45;q=p+sd_*(np.sign(np.cos(a_))*abs(np.cos(a_))**k*w_)[:,None]+up*(np.sign(np.sin(a_))*abs(np.sin(a_))**k*h_)[:,None];tube(M,q,.0017,w,GOLD,6,3,nd=np.repeat(n_[None],25,0));tube(M,np.array([p-sd_*w_,p,p+sd_*w_*.9])+n_*.001,.0012,w,GOLD,5,3,nd=np.repeat(n_[None],3,0))
 buckle(B1,.0);buckle(B2,2.72);buckle(B2,2.35,.006,.0125)
 m3=len(M.P)
 # ---- pouch on her left hip
 p,n_,w,_=onring(B2,1.92);wp=np.zeros(N);wp[N-1]=.52;wp[names.index('thigh_l')]=.48;up=un(np.array([0,1.,0])+n_*-.10);sd_=un(np.cross(up,n_));nn=np.cross(sd_,up);c=p+nn*.026-up*.071
 box(M,c,sd_,up,nn,(.052,.050,.020),wp,LEA,2,rd=.5);box(M,c+nn*.0205+up*.014,sd_,up,nn,(.0535,.0385,.0035),wp,LEA*1.10,2,rd=.62);box(M,c+nn*.004+up*.050,sd_,up,nn,(.0525,.0045,.0195),wp,LEA*1.06,2,rd=.5)
 sl=len(SURF);gq=np.array([c+nn*.0243+up*(.014+b*.036)+sd_*(a_*.050) for a_ in np.linspace(-1,1,12) for b in np.linspace(-1,1,12)]);SURF.append((gq,np.repeat(nn[None],144,0),np.repeat(wp[None],144,0),np.full(144,-1)));patch(M,sl,c+nn*.0243+up*.012,sd_,up,.046,.046,CELL['mark'],lift=.0008);patch(M,sl,c+nn*.0243+up*.014,sd_,up,.101,.072,CELL['flap'],lift=.0006)
 box(M,c+nn*.027-up*.026,sd_,up,nn,(.0042,.0130,.0022),wp,GOLD*.95,3,rd=.8)
 for s_ in(-1,1):box(M,c+sd_*s_*.045+up*.060,sd_,up,nn,(.0075,.022,.0040),wp,BELT,2);q=c+sd_*s_*.045+up*.046+nn*.008;a_=np.linspace(0,2*np.pi,17);tube(M,q+sd_*(np.cos(a_)*.0095)[:,None]+up*(np.sin(a_)*.0085)[:,None],.0016,wp,GOLD,6,3,nd=np.repeat(nn[None],17,0))
 # ---- laced bracer on her left forearm
 E,H=J['lowerarm_l'],J['hand_l'];a=un(H-E);L=np.linalg.norm(H-E);f=un(np.array([.1,0,1.])-a*(np.array([.1,0,1.])@a));l=np.cross(a,f);mk=(AWT>.9)&(BX[:,0]>0);Q=BX-E;s_=Q@a;rt=np.arctan2(Q@l,Q@f);rr=np.hypot(Q@l,Q@f);n=56;th=np.linspace(-np.pi,np.pi,n,endpoint=False);ii=np.flatnonzero(mk&(s_>.08)&(s_<L+.02));kt=KD(np.stack([np.cos(rt[ii])*.03,np.sin(rt[ii])*.03,s_[ii]],1));V=[];Cc=[]
 edge=.010*np.cos(th-2.2)
 for s0,e,cl in((.098,.0015,.6),(.096,.0075,.9),(.100,.0082,1.1),(.110,.0062,1.05),(.130,.0052,1),(.155,.0048,1),(.180,.0046,1),(.194,.0052,1.05),(.199,.0062,1.1),(.2005,.0050,.8),(.199,.0015,.6)):
  s=s0-(edge*ss((.13-s0)/.03))+(.004*np.cos(th-2.2)*ss((s0-.18)/.02));d,i=kt.query(np.stack([np.cos(th)*.03,np.sin(th)*.03,s],1),6);w_=1/(d+1e-3);w_/=w_.sum(1)[:,None];r=G1((rr[ii][i]*w_).sum(1),2,mode='wrap')+e;V.append(E+a*s[:,None]+f*(np.cos(th)*r)[:,None]+l*(np.sin(th)*r)[:,None]);Cc.append(LEA*cl)
 V=np.array(V).transpose(1,0,2).reshape(-1,3);T=grid(n,len(Cc));ctr=E+a*((V-E)@a)[:,None]
 if (nrm(V,T)*(V-ctr)).sum()<0:T=T[:,::-1]
 W_=weights(V,10,.01,mk);M.add(V,T,W_,np.tile(np.array(Cc),(n,1)),None,2);SURF.append((V,nrm(V,T),W_,np.full(len(V),-1)));BR=len(SURF)-1
 lo=un(np.array([.75,.2,-.62]));lo=un(lo-a*(lo@a));patch(M,BR,E+a*.150+lo*.032,np.cross(a,lo),-a,.030,.090,CELL['lace2'],nu=6,nv=12)
 cov=np.maximum(cov,np.where(mk,np.minimum(s_-.112,L*0+.188-s_),-1))
 # ---- boots
 for sg,sd in((1,'_l'),(-1,'_r')):
  mk=(BX[:,0]*sg>.0)&(BX[:,1]<.50)&(AWT<.2);B=BX[mk];n=56;ys=np.r_[.0,.006,.014,.024,.034,.045,.056,.068,.080,np.arange(.092,.33,.0105),.339,.366,.390,.402];V=[];Cs=[]
  def hull(y):
   h=.006 if y<.11 else .010;q=B[np.abs(B[:,1]-y)<h][:,[0,2]] if y>.03 else B[B[:,1]<.034][:,[0,2]];
   H_=q[ConvexHull(q).vertices];H_=np.r_[H_,H_[:1]];u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(H_,axis=0),axis=1))];c_=q.mean(0) if y>.1 else (q.max(0)+q.min(0))/2;m=np.linspace(0,u[-1],720,endpoint=False);pp=np.stack([np.interp(m,u,H_[:,0]),np.interp(m,u,H_[:,1])],1);k=np.argmin(pp[:,1]+.2*np.abs(pp[:,0]-c_[0]));pp=np.roll(pp,-k,0)
   x_,y_=pp[180]-pp[0],pp[540]-pp[0]
   if x_[0]*y_[1]-x_[1]*y_[0]<0:pp=np.roll(pp[::-1],1,0)
   return pp[::720//n][:n],c_
  H_=[hull(y) for y in ys];O=np.array([h[0] for h in H_]);O=np.stack([np.stack([G1(O[:,k_,q],.7) for q in(0,1)],1) for k_ in range(n)],1);O=(O+.0)
  for _ in range(2):O=(np.roll(O,1,1)+2*O+np.roll(O,-1,1))/4
  ph=np.linspace(0,2*np.pi,n,endpoint=False)
  for i,y in enumerate(ys):
   o=O[i];tg=np.roll(o,-1,0)-np.roll(o,1,0);nn_=un(np.stack([tg[:,1],-tg[:,0]],1));c_=o.mean(0)
   if ((o-c_)*nn_).sum()<0:nn_=-nn_
   e=np.interp(y,[0,.01,.05,.10,.14,.2,.3,.40],[.0075,.0085,.0075,.0085,.0110,.0115,.0095,.0100]);sl_=ss((y-.085)/.04)*ss((.33-y)/.08)
   am=.45+.75*np.exp(-((y-.125)/.045)**2)+.35*np.exp(-((y-.25)/.03)**2);e=e+sl_*am*(.0042*np.sin(y*118+1.7*np.cos(ph+sg*.6)+1.2*np.sin(2*ph+y*20))+.0024*np.sin(y*205-2.4*np.cos(ph-1.)+1.5*np.sin(3*ph)))
   q=o+nn_*np.broadcast_to(e,(n,))[:,None];yy=y+ss((q[:,1]-.055)/.06)*.012*ss((.07-y)/.05)*(y>.001)+sl_*.0025*np.cos(ph*2+y*60);V.append(np.stack([q[:,0],yy,q[:,1]],1));Cs.append(np.repeat(((BOOT2 if y<.075 else BOOT)*1.)[None],n,0))
  top=V[-1].copy();cen_=top.mean(0);dr=un((top-cen_)*[1,0,1]);back=np.cos(ph);cf=[]
  for dy,e,cl in((.006,.003,1.1),(.007,.009,1.16),(-.002,.0135,1.12),(-.025,.0170,1.06),(-.055,.0215,1.02),(-.080,.0265,1.04),(-.088,.0285,1.10),(-.0885,.0260,.8),(-.060,.0150,.6)):V.append(top+dr*(e+.0016*np.sin(3*ph+sg))[:,None]+np.array([0,1,0])*(dy+(.010*back+.004*np.sin(2*ph))*ss(-dy/.06))[:,None] if np.ndim(dy) else top+dr*(e+.0016*np.sin(3*ph+sg))[:,None]+np.stack([0*ph,dy+(.010*back+.004*np.sin(2*ph))*ss(-dy/.06),0*ph],1));Cs.append(np.repeat((BOOT2*cl)[None],n,0))
  V=np.array(V);m=len(V);P=V.transpose(1,0,2).reshape(-1,3);C=np.array(Cs).transpose(1,0,2).reshape(-1,3);T=grid(n,m);half=np.tile(np.arange(m)<len(ys),n);ctr=np.repeat([[0,0,0]],1,0)
  nv=nrm(P,T);cc=np.array([h.mean(0) for h in V]);d_=(nv*(P-np.tile(cc,(n,1))))[np.tile((np.arange(m)>14)&(np.arange(m)<28),n)].sum()
  if d_<0:T=T[:,::-1]
  W_=weights(P,20,.022,mk);ja=np.minimum.reduce([T[:,q]%m for q in range(3)]);T=np.where((ja>=len(ys)+1)[:,None],T[:,::-1],T);q1=ja<len(ys)+1
  for sel in(q1,~q1):u_,t_=np.unique(T[sel],return_inverse=True);M.add(P[u_],t_.reshape(-1,3),W_[u_],C[u_],None,2)
  SURF.append((P,nrm(P,T),W_,np.full(len(P),-1)));BS=len(SURF)-1;oi=np.tile((np.arange(m)>=len(ys)+2)&(np.arange(m)<len(ys)+6),n);SURF.append((P[oi],nrm(P,T)[oi],W_[oi],np.full(oi.sum(),-1)));BC=len(SURF)-1
  # sole and heel
  o=O[1];tg=np.roll(o,-1,0)-np.roll(o,1,0);nn_=un(np.stack([tg[:,1],-tg[:,0]],1))
  if ((o-o.mean(0))*nn_).sum()<0:nn_=-nn_
  def slab(pts,y0,y1,col):
   cx=pts.mean(0);R_=[];
   for y,g_ in((y1,.0),(y1,.97),(y1-.001,1.),(y0+.001,1.),(y0,.97),(y0,.0)):R_.append(np.stack([cx[0]+(pts[:,0]-cx[0])*g_,np.broadcast_to(y,(len(pts),)),cx[1]+(pts[:,1]-cx[1])*g_],1))
   R_=np.array(R_);P=R_.transpose(1,0,2).reshape(-1,3);T=grid(len(pts),6)
   if (nrm(P,T)*(P-P.mean(0))).sum()<0:T=T[:,::-1]
   M.add(P,T,weights(P+[0,.02,0],20,.03,mk),col,None,2)
  q=o+nn_*.0115;slab(q,-.012,.006,SOLE);zc=.012;hp=q.copy();hp[:,1]=np.minimum(hp[:,1],zc);slab(hp,-.0255,-.011,SOLE*.86);fp=q.copy();fp[:,1]=np.maximum(fp[:,1],.062);slab(fp,-.0185,-.011,SOLE*.92)
  cov=np.maximum(cov,np.where(mk,.372-BX[:,1],-1))
  # mark on the outer back of the cuff, a tie at the side
  cp=V[len(ys)+4];oc=un(np.array([.55*sg,0,-.84]));i=np.argmax((cp-cp.mean(0))@oc);patch(M,BC,cp[i],np.cross([0,1,0],oc),np.array([0,1.,0]),.048,.048,CELL['mark'],lift=.0016)
  oc=un(np.array([.98*sg,0,.2]));i=np.argmax((cp-cp.mean(0))@oc);b0=cp[i]+oc*.006;wl=W_.reshape(n,m,-1)[i,len(ys)+4]
  for k_,(dx,ln) in enumerate(((.010,.072),(-.008,.060))):t_=np.linspace(0,1,10);tube(M,b0+np.stack([oc[0]*.006*np.sin(t_*3),-t_*ln,dx*t_*1.6+.003*np.sin(t_*5+k_)],1),.0019,wl,BOOT*.8,5,2,flat=.5)
  for k_ in(-1,1):t_=np.linspace(0,2*np.pi,14);tube(M,b0+np.stack([0*t_,-.012*(1-np.cos(t_))*.9,k_*.011*np.sin(t_/2)+.004*np.sin(t_)*k_],1),.0017,wl,BOOT*.8,5,2)
 patch(M,0,np.array([0,1.325,.10]),np.array([1.,0,0]),np.array([0,1.,0]),.120,.110,CELL['gather'],nu=14,nv=12)
 # ---- pictures on the bodice and the shorts
 X=np.array([1.,0,0]);Y=np.array([0,1.,0])
 patch(M,VS,np.array([0,1.162,-.03]),-X,Y,.062,.088,CELL['lace'],nu=10,nv=14);patch(M,VS,np.array([.030,1.258,-.055]),-X,Y,.050,.050,CELL['mark'])
 patch(M,VS,np.array([0,1.145,.115]),X,Y,.030,.062,CELL['lace'],nu=8,nv=10)
 m4=len(M.P)
 patch(M,SS,np.array([.078,.905,-.08]),-X,Y,.088,.094,CELL['pocket'],nu=14,nv=14);patch(M,SS,np.array([-.078,.905,-.08]),-X,Y,.088,.094,CELL['pocket'],nu=14,nv=14);patch(M,SS,np.array([.072,.925,-.085]),-X,Y,.046,.046,CELL['mark'],lift=.002)
 patch(M,SS,np.array([0,.947,.115]),X,Y,.056,.066,CELL['fly'],nu=10,nv=12)
 WBD=lambda P:ss((P[:,1]-.905)/.065)
 for q_ in[*range(m0,m1),*range(m2,m3),*range(m4,len(M.P))]:P_=M.P[q_];k_=WBD(P_)[:,None];W_=np.pad(M.W[q_],((0,0),(0,N-M.W[q_].shape[1])))*(1-k_);W_[:,N-1]+=k_[:,0];M.W[q_]=W_
 # ---- mantle: a soft rolled collar round the shoulders; the cloth itself is simulated in the page
 key=np.array([[.066,1.338,-.060],[.030,1.368,-.058],[-.020,1.386,-.046],[-.062,1.390,-.026],[-.098,1.378,.006],[-.104,1.362,.040],[-.072,1.358,.068],[-.030,1.350,.083],[.020,1.350,.083],[.062,1.360,.066],[.094,1.372,.036],[.096,1.372,.0],[.088,1.358,-.034]])
 from scipy.interpolate import CubicSpline
 kk=np.r_[key,key[:1]];cs=CubicSpline(np.arange(len(kk)),kk,bc_type='periodic');t_=np.linspace(0,len(key),97)[:-1];Q=cs(t_);d,i=tree.query(Q,8);nb=un(BN[i].mean(1));pb=BX[i].mean(1);h=((Q-pb)*nb).sum(1);Q=Q+nb*(.0190-h)[:,None]
 for _ in range(4):Q=(np.roll(Q,1,0)+2*Q+np.roll(Q,-1,0))/4
 WQ=weights(Q,24,.03,torso|(AWT<.75));tt=np.arange(96)/96*2*np.pi;cn=14;V=[];Tn=un(np.roll(Q,-1,0)-np.roll(Q,1,0));Nn=un(nb-(nb*Tn).sum(1)[:,None]*Tn);S_=np.cross(Tn,Nn);rw=.0118+.0075*ss((Q[:,2]*-1+.0)/.05)+.002*np.sin(tt*5)
 for a_ in np.linspace(0,2*np.pi,cn,endpoint=False):r_=1+.13*np.sin(4*a_+tt*3+.5*np.sin(tt*7));V.append(Q+S_*(np.cos(a_)*rw*1.45*r_)[:,None]+Nn*(np.sin(a_)*rw*.80*r_)[:,None])
 V=np.array(V);P=V.transpose(1,0,2).reshape(-1,3);T=grid(96,cn);T=np.r_[T,[(a*cn+cn-1,((a+1)%96)*cn+cn-1,a*cn) for a in range(96)],[(((a+1)%96)*cn+cn-1,((a+1)%96)*cn,a*cn) for a in range(96)]]
 if (nrm(P,T)*(P-np.repeat(Q,cn,0))).sum()<0:T=T[:,::-1]
 M.add(P,T,np.repeat(WQ,cn,0),GREEN,None,0)
 # brooch
 bq=Q[1]+Nn[1]*.0175;wb_=WQ[1];nb_=Nn[1];u_=un(np.cross([0,1,0],nb_));v_=np.cross(nb_,u_)
 for r_,h_,cl in((.0190,.0030,GOLD*.92),(.0150,.0046,GOLD*.72),(.0085,.0062,GOLD*1.05)):
  a_=np.linspace(0,2*np.pi,28,endpoint=False);V=np.array([bq+(u_*np.cos(x)+v_*np.sin(x))*r_*g_+nb_*z for x in a_ for g_,z in((1,-.002),(1,h_*.6),(.86,h_),(0,h_))]);T=grid(28,4)
  if (nrm(V,T)@nb_).sum()<0:T=T[:,::-1]
  M.add(V,T,wb_,cl,None,3)
 # where the cloth hangs: from the brooch over the back and right shoulder to the front of that shoulder
 na=22;f_=np.linspace(.3,4.75,na)/len(key)*96;i0=np.floor(f_).astype(int);u=(f_-i0)[:,None];lp=lambda A:A[i0%96]*(1-u)+A[(i0+1)%96]*u;AP=lp(Q)+lp(Nn)*.002-np.array([0,.006,0]);AW=lp(WQ);I=np.argsort(-AW,1)[:,:4];A_=np.take_along_axis(AW,I,1);A_/=A_.sum(1)[:,None]
 c8=np.zeros(len(BX),'u1');c8[PINV]=np.round(np.clip(cov/.010*127+64,0,255)).astype('u1')
 return{'waist':[0,.985,.098],'arrays':{'cov':c8},'cape':{'p':np.round(AP,4).tolist(),'i':I.tolist(),'w':np.round(A_,4).tolist()},'cells':CELL}
def briefs(M,N):
 """underwear as a thin cloth: taut across the back, hung from the waist; the pattern and its height are drawn in the shader"""
 global SURF
 mix=lambda a,b,t:a+(b-a)*t
 def fb(B,rise=68.):
  x=np.abs(B[:,0])*1165;y=1979-B[:,1]*1165;z=B[:,2]*1165;bt=1-ss((z+80)/155);top=mix(868,850,bt)-26*ss((x-20)/165)-rise;bk=1-ss((z+14)/40);sx=np.clip((x-7)/185,0,1)
  leg=935-mix(53*sx**.72,53*sx**1.5,bk);leg=mix(leg,935+13*ss((x-14)/30)-66*np.clip((x-30)/162,0,1)**2.3,bk);return np.maximum.reduce([top-y,y-leg,x-262])/1165
 cl=lambda B:np.exp(-(B[:,0]/.052)**4)*ss((-.005-B[:,2])/.03)*ss((B[:,1]-.868)/.030)
 m0=len(M.P);F=shell(M,N,fb,lambda B:.0026+.0026*ss((np.abs(B[:,0])-.08)/.05),(1,1,1),smooth=140,smask=lambda B:np.clip(1.5*cl(B),0,1),arm=.3,lim=(BX[:,1]<1.08)&(BX[:,1]>.76)&(AWT<.2),thick=.001)
 for q_ in range(m0,len(M.P)):
  P_=M.P[q_];k_=(ss((P_[:,1]-.885)/.070)*(.90*ss((.055-P_[:,2])/.075)*(1-.42*ss((np.abs(P_[:,0])-.10)/.05))))[:,None];W_=np.pad(M.W[q_],((0,0),(0,N-M.W[q_].shape[1])))*(1-k_);W_[:,N-1]+=.5*k_[:,0];W_[:,names.index('pelvis')]+=.5*k_[:,0];M.W[q_]=W_
  M.U[q_]=np.stack([0*P_[:,0],0*P_[:,0],0*P_[:,0]],1)
 c8=np.zeros(len(BX),'u1');c8[PINV]=np.round(np.clip(np.minimum(-F,fb(BX,-26.)*-1)/.010*127+64,0,255)).astype('u1');return c8
CELL={'mark':(0,.75,.25,1),'lace':(.25,.75,.5,1),'pocket':(.5,.75,.75,1),'fly':(.75,.75,1,1),'flap':(0,.5,.25,.75),'lace2':(.25,.5,.5,.75),'gather':(0,.25,.25,.5),'cape':(.5,0,1,.5)}
