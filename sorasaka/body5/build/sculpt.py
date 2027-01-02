import numpy as np,json,sys,os
from fit2 import normals,sm
from scipy.sparse import csr_matrix,diags
BX,BY=66.,523.
def necktube(X,T,A,wa,wh):
 # neck as a plain tube: low-order cross-section, no cords
 X=X.copy();y=1979-X[:,1];zc=np.interp(y,[285,330,380],[16,4,-8]);th=np.arctan2(np.abs(X[:,0]),X[:,2]-zc);r=np.hypot(X[:,0],X[:,2]-zc);hi=np.interp(y,[285,330,350,380],[62,62,78,150])
 use=(y>284)&(y<392)&(wa<.1)&(r<hi)&(wh<.995);B=lambda t:np.stack([np.cos(k*t) for k in range(5)],1);W=sm((y-284)/9)*sm((376-y)/34)*use
 tr=r.copy();I=np.flatnonzero(W>0)
 for yy in range(284,393,4):
  q=use&(np.abs(y-yy)<14)
  if q.sum()<30:continue
  w=np.exp(-((y[q]-yy)/7)**2);M=np.c_[B(th[q]),B(th[q])[:,:3]*((y[q]-yy)/10)[:,None]];C=np.linalg.solve((M*w[:,None]).T@M+1e-3*np.eye(8),(M*w[:,None]).T@r[q])
  j=I[np.abs(y[I]-yy)<=2.01];tr[j]=np.c_[B(th[j]),B(th[j])[:,:3]*((y[j]-yy)/10)[:,None]]@C
 k=1+W*(tr/np.maximum(r,1)-1);X[:,0]*=k;X[:,2]=zc+(X[:,2]-zc)*k
 s=sm((y-284)/9)*sm((392-y)/24)*use
 for _ in range(10):X=X+(A@X-X)*(s*.5)[:,None]
 return X
def shoulder(X,T,A,wa,wh):
 from scipy.sparse.linalg import splu
 from scipy.sparse import identity,diags as dg
 N=len(X);a=np.abs(X[:,0]);y=1979-X[:,1]
 r=np.hypot((a-176)/92,(y-412)/108);m=sm((1.0-r)/.35)*(wh<.3)*np.where(X[:,2]>25,sm((a-112)/20),1)
 I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);L=(identity(N)-A).tocsr();L2=(L.T@L).tocsr()
 w=3e-5+.02*(1-m[I])**2
 Y=splu((L2[I][:,I]+dg(w)).tocsc()).solve(w[:,None]*X[I]-L2[I][:,O]@X[O]);X=X.copy();X[I]=Y
 # drawn outline of the shoulder from the front/back (px: ax -> y)
 from PIL import Image
 import os
 im=np.asarray(Image.open(os.environ['REF']+'back.png').convert('RGB')).astype(int);q=np.abs(im-im[5,5]).sum(2)>60
 xs=np.arange(70,300,3);top=np.array([np.mean([np.flatnonzero(q[300:,682+k*x])[0]+300 for k in(-1,1)]) for x in xs]);top=np.convolve(np.pad(top,2,mode='edge'),np.ones(5)/5,'valid')
 for _ in range(4):
  a=np.abs(X[:,0]);y=1979-X[:,1];f=(wh<.3)&(a<310);mt=np.array([y[f&(np.abs(a-x)<5)].min() for x in xs]);mt=np.convolve(np.pad(mt,2,mode='edge'),np.ones(5)/5,'valid')
  dy=np.interp(a,xs,mt-top);n=normals(X,T);W=sm((n[:,1]+.1)/.9)*sm((a-80)/25)*sm((285-a)/50)*sm((560-y)/60)*(wh<.3);X[:,1]+=dy*W*.8;X=X+(A@X-X)*(W*.5)[:,None]
 print('shoulder outline err',np.round((mt-top)[5:-8:6],1));return X
def neckround(X,A,wa,wh):
 # neck as one rounded column: smooth oval sections, no cords; runs up unchanged behind the jaw
 X=X.copy();y=1979-X[:,1];zc=np.interp(y,[250,300,340,390],[6,4,-3,-14]);th=np.arctan2(np.abs(X[:,0]),X[:,2]-zc);r=np.hypot(X[:,0],X[:,2]-zc);use=(y>296)&(y<392)&(wa<.1)&(r<np.interp(y,[296,340,365,392],[70,78,100,130]));ks=np.arange(4);Y=np.arange(300,386,6.);C=[]
 for q in Y:
  m=use&(np.abs(y-q)<9);w=np.exp(-((y[m]-q)/5)**2);B=np.cos(np.outer(th[m],ks));C.append(np.linalg.solve((B*w[:,None]).T@B+np.diag([0,.01,.01,3.]),(B*w[:,None]).T@r[m]))
 C=np.array(C);C=np.stack([np.convolve(np.pad(c,2,mode='edge'),[.1,.2,.4,.2,.1],'valid') for c in C.T],1)
 yc=np.clip(y,303,385);tr=sum(np.interp(yc,Y,C[:,k])*np.cos(k*th) for k in ks);back=sm((th-1.5)/.8);lo=(1-back)*sm((372-y)/32)+back*sm((352-y)/40)
 W=lo*sm((y-240)/14)*(wa<.1)*(r<150)*np.where(y<296,1,use);k=1+W*(tr/np.maximum(r,1)-1);X[:,0]*=k;X[:,2]=zc+(X[:,2]-zc)*k
 for _ in range(8):X=X+(A@X-X)*(W*.4)[:,None]
 # width read from the front drawing
 Yw=np.arange(280,366,6.);tw=np.interp(Yw,[280,300,310,320,330,340,350,366],[43.5,43.5,44.5,48.5,58.5,75.5,107,160])
 for _ in range(2):
  a=np.abs(X[:,0]);y=1979-X[:,1];cw=np.array([np.max(a[(np.abs(y-q)<4)&(wa<.1)&(np.hypot(X[:,0],X[:,2]-np.interp(q,[250,300,340,390],[6,4,-3,-14]))<(62 if q<322 else 66 if q<330 else 95 if q<340 else 125))]) for q in Yw]);rt=np.clip(tw/cw,1.,1.5);rt=np.convolve(np.pad(rt,1,mode='edge'),[.25,.5,.25],'valid');kw=np.interp(y,Yw,rt);ww=sm((y-240)/20)*sm((352-y)/26)*(wa<.1)*(r<150);X[:,0]*=1+(kw-1)*ww
 for _ in range(6):X=X+(A@X-X)*(sm((y-270)/20)*sm((372-y)/20)*(wa<.1)*(r<150)*.4)[:,None]
 print('neck width',list(zip(Yw[::2].astype(int).tolist(),(2*cw[::2]).round().tolist())))
 return X
def untangle(X,A,on):
 # even, fold-free net seen from front/back: harmonic x,y inside the patch, border kept (centre column stays on x=0)
 from scipy.sparse.linalg import splu
 from scipy.sparse import identity
 N=len(X);L=(identity(N)-A).tocsr();I=np.flatnonzero(on);O=np.flatnonzero(~on);M=splu(L[I][:,I].tocsc());X=X.copy();X[I,:2]=M.solve(-(L[I][:,O]@X[O,:2]));return X
def bust(X,T,A,wa):
 # side profile of the drawing x rounded cross-section reaching the side of the ribs; no separate nipple/apex detail
 from scipy.interpolate import PchipInterpolator as PC
 X=X.copy();Y=[420,435,450,465,480,495,510,525,540,555,570,585,600,615,640]
 z1=PC(Y,[97,112,128,142,153,160,163,162,157.5,150,143,140,139,136.5,131]);dz=PC(Y,[0,0,1,3,5.5,7.5,9,9,7,4,1,0,0,0,0])
 hw=PC(Y,[113,115.5,118.5,122.5,126.5,130,131.5,129.5,125,119.5,114.5,110,106,102,98]);zs=PC(Y,[80,77,71,58,40,24,15,14,16,20,24,28,31,34,38])
 def form(X):
  a=np.abs(X[:,0]);y=1979-X[:,1];q=np.clip(y,420,640);H=hw(q);S=zs(q);c=np.interp(q,[430,510,580,640],[48,58,50,36]);t=np.clip((a-c)/(H-c),0,1);p=np.interp(q,[430,510,560,620],[2.3,2.25,2.2,2.1])
  Z=np.where(a>c,S+(z1(q)-S)*np.clip(1-t**p,0,1)**(1/p),z1(q)-dz(q)*(1-sm(a/c)))
  return Z,sm((.62-wa)/.3)*(X[:,2]>S+3)*sm((y-424)/28)*sm((636-y)/30)*sm((1.0-t)/.2)*(a<140)
 x0=X[:,0].copy();X=untangle(X,A,form(X)[1]>.25);Z,m=form(X);X[:,2]+=m*(Z-X[:,2])
 for _ in range(80):
  m=form(X)[1];d=A@X-X;k=np.clip(m*1.5,0,1)*.5;X[:,0]+=d[:,0]*k*(np.abs(x0)>1);X[:,1]+=d[:,1]*k
  if _%8==7:Z,m=form(X);X[:,2]+=m*(Z-X[:,2])
 Z,m=form(X);X[:,2]+=m*(Z-X[:,2])
 a=np.abs(X[:,0]);y=1979-X[:,1];edge=(wa<.6)*(X[:,2]>0)*sm((y-430)/25)*sm((640-y)/25)*sm((a-85)/20)*(a<140)
 for _ in range(14):X=X+(A@X-X)*(np.clip(np.maximum(m*.5,edge),0,1)*.45)[:,None]
 return X
def refine(X,T,at,on):
 # split every edge whose two ends are in the patch (finer net only where the fold runs)
 ed={};P=list(X);AT=[list(v) for v in at]
 def mid(a,b):
  if not(on[a] and on[b]):return None
  k=(min(a,b),max(a,b))
  if k not in ed:
   ed[k]=len(P);P.append((X[a]+X[b])/2)
   for v in AT:v.append((v[a]+v[b])/2)
  return ed[k]
 O=[]
 for a,b,c in T:
  x,y,z=mid(a,b),mid(b,c),mid(c,a);k=sum(q is not None for q in(x,y,z))
  if k==3:O+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
  elif k==0:O.append((a,b,c))
  elif x is not None:O+=[(a,x,c),(x,b,c)]
  elif y is not None:O+=[(a,b,y),(a,y,c)]
  else:O+=[(a,b,z),(z,b,c)]
 T=np.array(O);e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);N=len(P);A=csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N));return np.array(P),T,[np.array(v) for v in AT],(diags(1/np.asarray(A.sum(1)).ravel())@A).tocsr(),e
def seat(X,T,A,wa,wl):
 # each cheek is one round form: side profile x rounded cross-section, tucking under into the thigh
 from scipy.interpolate import PchipInterpolator as PC
 X=X.copy();b=(wa<.3);a=np.abs(X[:,0]);y=1979-X[:,1]
 ys=np.arange(730,1030,10);hw=np.array([a[b&(np.abs(y-q)<6)].max() for q in ys]);zs=np.array([np.median(X[b&(np.abs(y-q)<8)&(a>h-5),2]) for q,h in zip(ys,hw)]);sm5=lambda v:np.convolve(np.pad(v,3,mode='edge'),np.ones(7)/7,'valid');hw,zs=sm5(hw),sm5(zs)
 def form(X):
  a=np.abs(X[:,0]);y=1979-X[:,1];HW=np.interp(y,ys,hw);ZS=np.interp(y,ys,zs)
  # fold line yf(a): a round arc under each cheek; the side profile is bent onto it
  e=CR-crease(a);yc=np.clip(y+e*np.exp(-((y-CR+e)/70.)**2),725,1045)
  # agreed shape: round all the way down, deepest at the fold, thigh swells again below it
  P=PC([725,740,760,780,800,820,840,863,880,892,906,920,932,942,949,CR,958,966,985,1010,1045],[-30,-40,-55,-70,-84,-96,-104,-108.5,-109.3,-108,-105,-99,-91.5,-82.5,-74.5,-67,-67,-69,-72.5,-74,-72])(yc)
  Q=PC([725,740,760,780,800,820,840,860,880,900,920,940,960,980,1000,1045],[-30,-40,-55,-70,-84,-95,-102,-105,-105,-101.5,-94.5,-86,-78,-73,-71,-70])(np.clip(y,725,1045))
  c=np.interp(y,[740,800,900,960,1000],[62,78,86,94,100]);k=sm((a-c-14)/56);prof=P*(1-k)+Q*k
  t=np.clip((a-c)/(HW-c),0,1);zo=ZS+(prof-ZS)*np.clip(1-t**2.15,0,1)**(1/2.15)
  dep=PC([725,760,800,840,880,905,925,945,CR,970,1045],[1,4,11,19,28,35,41,47,51,57,60])(yc);s=np.clip((c-a)/c,0,1);pw=np.interp(yc,[880,940,975],[2.6,2.6,2.]);zi=prof+dep*(1-np.sqrt(np.clip(1-s**pw*.97,0,1)))/(1-np.sqrt(.03))
  Z=np.where(a>c,zo,zi)
  m=b*(X[:,2]<ZS-4)*sm((y-728)/35)*sm((1045-y)/70)*sm((.99-t)/.22)*np.where(y>918,sm((a-4-np.clip(y-922,0,60)*.35)/10),1)*np.where(a<c,1-sm((y-962)/40)*sm((c-a)/40),1)
  return Z,m
 CR=953.;crease=PC([0,6,20,44,70,90,107,135,170,260],[922,929,940,948,951,949,945,935,925,915])
 # upper thigh first: one smooth tube (the form below is laid on top of it, nothing blurs the fold afterwards)
 from scipy.sparse.linalg import splu
 from scipy.sparse import identity,diags as dg
 m=b*sm((y-945)/22)*sm((1165-y)/40)*sm((75-X[:,2])/60);I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);N=len(X);L=(identity(N)-A).tocsr();L2=(L.T@L).tocsr();w=6e-4+.03*(1-m[I])**2
 X[I]=splu((L2[I][:,I]+dg(w)).tocsc()).solve(w[:,None]*X[I]-L2[I][:,O]@X[O])
 x0=X[:,0].copy();X=untangle(X,A,form(X)[1]>.35)
 for _ in range(60):
  m=form(X)[1];d=A@X-X;k=np.clip(m*1.5,0,1)*.5;X[:,0]+=d[:,0]*k*(np.abs(x0)>1);X[:,1]+=d[:,1]*k
 # a row of vertices sits exactly on the fold so it stays a clean line
 a=np.abs(X[:,0]);dy=crease(a)-(1979-X[:,1]);fo=b*(X[:,2]<0)*sm((a-10)/12)*sm((150-a)/30);X[:,1]-=dy*np.exp(-(dy/2.2)**2)*fo
 Z,m=form(X);X[:,2]+=m*(Z-X[:,2])
 a=np.abs(X[:,0]);dy=np.abs(crease(a)-(1979-X[:,1]));soft=np.clip(m*1.3,0,1)*(1-.8*np.exp(-(dy/5)**2)*sm((a-10)/12)*sm((150-a)/30))
 for _ in range(10):X=X+(A@X-X)*(soft*.45)[:,None]
 X=X+(A@X-X)*(np.clip(m*1.3,0,1)*.45)[:,None];X=X+(A@X-X)*(np.clip(m*1.3,0,1)*.45)[:,None]
 # blend the swell below the fold into the thigh, starting clear of the fold itself
 a=np.abs(X[:,0]);y=1979-X[:,1];m=b*sm((y-crease(a)-13)/22)*sm((1150-y)/50)*sm((75-X[:,2])/60)*sm((y-945)/15);I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);w=2e-3+.03*(1-m[I])**2
 X[I]=splu((L2[I][:,I]+dg(w)).tocsc()).solve(w[:,None]*X[I]-L2[I][:,O]@X[O])
 # where the two cheeks and the crotch meet: one smooth patch, no pinch
 a=np.abs(X[:,0]);y=1979-X[:,1];m=b*sm((26-a)/12)*sm((y-880)/18)*sm((960-y)/14)*sm((25-X[:,2])/20);I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);w=4e-4+.03*(1-m[I])**2
 X[I]=splu((L2[I][:,I]+dg(w)).tocsc()).solve(w[:,None]*X[I]-L2[I][:,O]@X[O])
 # outer hip/thigh line: one smooth curve through the hem (drawing, a touch slimmer)
 yt=[800,840,870,900,920,940,960,980,1000,1020,1040,1060,1080,1110,1140];tg=PC(yt,[160,175,185,191.5,193.8,195,195.3,195,194,192.5,190.5,188,185,180.5,175.5]);yb=np.arange(800,1141,6)
 for _ in range(4):
  a=np.abs(X[:,0]);y=1979-X[:,1];cur=np.array([a[b&(np.abs(y-q)<11)].max() for q in yb]);dx=(tg(yb)-cur);dx=np.convolve(np.pad(dx,5,mode='edge'),np.hanning(13)[1:-1]/np.hanning(13).sum(),'valid')*sm((yb-850)/70)*sm((1136-yb)/60)
  X[:,0]+=np.sign(X[:,0])*b*np.interp(y,yb,dx,left=0,right=0)*sm((a-90)/95)
 a=np.abs(X[:,0]);y=1979-X[:,1];cur=np.array([a[b&(np.abs(y-q)<5)].max() for q in yb]);print('hip line err',np.round((cur-tg(yb))[::6],1))
 return X
def run(src='fit2.npz'):
 d=np.load(src);R=d['X'];T=d['T'];W=d['W'];wa,wh,hand=d['wa'],d['wh'],d['whand']
 sel=(wh<.35)&(hand<.5)&(R[:,1]>75);n0=normals(R,T);ed={};P=list(R);WW=list(W);H=list(hand)
 def mid(a,b):
  if not(sel[a] and sel[b]):return None
  k=(min(a,b),max(a,b))
  if k not in ed:
   a,b=k;e=R[b]-R[a];ed[k]=len(P);P.append((R[a]+R[b])/2+(-(e@n0[a])*n0[a]+(e@n0[b])*n0[b])/8);WW.append((W[a]+W[b])/2)
  return ed[k]
 T2=[]
 for a,b,c in T:
  x,y,z=mid(a,b),mid(b,c),mid(c,a);k=sum(q is not None for q in(x,y,z))
  if k==3:T2+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
  elif k==0:T2.append((a,b,c))
  elif x is not None:T2+=[(a,x,c),(x,b,c)]
  elif y is not None:T2+=[(a,b,y),(a,y,c)]
  else:T2+=[(a,b,z),(z,b,c)]
 X=np.array(P);T=np.array(T2);W=np.array(WW);N=len(X)
 e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);A=csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N));A=(diags(1/np.asarray(A.sum(1)).ravel())@A).tocsr()
 def relax(X,s,n,k):
  for _ in range(n):X=X+(A@X-X)*(s*k)[:,None]
  return X
 names=json.load(open('rig0.json'))['names'];cat=lambda *k:W[:,[i for i,n in enumerate(names) if n.startswith(k)]].sum(1)
 wa=cat('upperarm','lowerarm','hand','thumb','index','middle','ring','pinky');wh=cat('head');wl=cat('thigh','calf','foot','ball');hand=cat('hand','thumb','index','middle','ring','pinky')
 limb=(wa<.5)&(wh<.3);X=relax(X,limb*.8*(X[:,1]>110),3,.5)
 yy=1979-X[:,1];ee=np.exp(-((np.abs(X[:,0])-284)**2+(yy-632)**2)/32**2)*(wa>.5);bb=(wa<.5)*(X[:,2]<0)*sm((yy-340)/40)*sm((740-yy)/40);X=relax(X,np.clip(ee+bb*.7,0,1),14,.5)
 ab=np.abs(X[:,0]);re=np.hypot((ab-40.5)/27,(yy-191)/17);hf=(wh>.45)*(X[:,2]>45)
 lo=hf*sm((yy-194)/10)*sm((re-1.06)/.25)*sm((2.9-re)/.7)*sm((ab-17)/9)*sm((68-ab)/12);X=relax(X,np.clip(lo,0,1),110,.55);nl=hf*np.exp(-((ab-27)/13)**2-((yy-226)/20)**2)*sm((ab-13)/6);X=relax(X,nl,30,.5)
 up=hf*sm((186-yy)/10)*sm((re-1.08)/.25)*sm((2.3-re)/.6);X=relax(X,np.clip(up,0,1),50,.5)
 nk=(wh<.9)*sm((yy-298)/10)*sm((372-yy)/20)*(X[:,2]>-20)*(ab<75);X=relax(X,nk*1.,22,.5)
 h_=hf*np.exp(-((ab-39)/21)**2-((yy-219)/17)**2);X[:,2]+=5.5*h_;X[:,0]+=np.sign(X[:,0])*1.5*h_;h_=hf*np.exp(-((ab-30)/16)**2-((yy-170)/9)**2);X[:,2]+=2.2*h_
 # bust: rib cage surface first (harmonic fill), then one rounded form per side
 from scipy.sparse.linalg import splu
 from scipy.sparse import identity
 n_=normals(X,T);rg=(wa<.35)&(X[:,2]>25)&(yy>432)&(yy<604)&(ab<127)&((n_[:,2]>.05)|((ab<112)&(X[:,2]>70)))
 I_=np.flatnonzero(rg);O_=np.flatnonzero(~rg);Lg=(identity(N)-A).tocsr();Xo=X.copy();L2=(Lg.T@Lg).tocsr();X[I_]=splu(L2[I_][:,I_].tocsc()).solve(-(L2[I_][:,O_]@X[O_]))
 P0=lambda a,y:np.stack([(a/110)**i*((y-525)/85)**j for i in(0,2,4) for j in range(5)],1)
 aa_,yy_=np.abs(X[:,0]),1979-X[:,1];q=(aa_<118)&(yy_>436)&(yy_<612)&(X[:,2]>50)&(wa<.4);C0_=np.linalg.lstsq(P0(aa_[q],yy_[q]),X[q,2],rcond=None)[0]
 X=Xo;t_=sm((124-ab)/18)*sm((yy-432)/22)*sm((606-yy)/20)*(X[:,2]>40)*(wa<.4);X[:,2]+=t_*(P0(ab,np.clip(yy,430,612))@C0_-X[:,2])
 print('rib z',[(int(q),round(float(np.median(X[(ab<12)&(np.abs(yy-q)<8)&(X[:,2]>40),2])),1)) for q in(440,480,520,560,600)])
 ab=np.abs(X[:,0]);yy=1979-X[:,1]
 gs=(wa<.5)*sm((133-ab)/18)*sm((X[:,2]-15)/40)
 X[:,2]-=19*gs*np.sin(np.pi*np.clip((yy-436)/164,0,1))**2*np.cos(np.pi/2*np.clip(ab/122,0,1))**1.2
 inn_=75+75*sm((yy-462)/40)*sm((590-yy)/30);u=(ab-BX)/np.where(ab>BX,68.,inn_);w=(yy-BY)/np.where(yy>BY,54.,98.);r=np.hypot(u,w);fm=np.clip(1-r**2.2,0,1)**1.25*np.where(yy<BY,1-.10*np.clip(-w,0,1),1.)
 ax_=f_=gs*fm;k=np.argmin(np.hypot(ab-BX,yy-BY));hz=163.5-X[k,2];X[:,2]+=hz*ax_;X[:,0]+=np.sign(X[:,0])*5*ax_;X[:,1]-=5*ax_*sm((yy-BY+55)/70)
 X=relax(X,np.clip(gs*1.2,0,1)*((yy>430)&(yy<610)),6,.5);mz=X[rg,2].max();X[:,2]+=(163.5-mz)*gs*np.clip(1-r*r,0,1);X=relax(X,np.clip(gs*1.3,0,1)*((yy>425)&(yy<612)),5,.5)
 am=(wa>.75)*(hand<.15);X=relax(X,am*1.,26,.5)
 X=necktube(X,T,A,wa,wh)
 n=normals(X,T);ax,y,z=np.abs(X[:,0]),1979-X[:,1],X[:,2];nx=n[:,0]*np.sign(X[:,0]+1e-9)
 g=lambda d,s:np.exp(-(d/s)**2);D=np.zeros(N)
 fr,bk=sm(n[:,2]*1.6+.1),sm(-n[:,2]*1.6+.1);out,inn=sm(nx*1.6),sm(-nx*1.6)
 def line(pts,u=ax,v=y):
  pts=np.array(pts,float);best=np.full(N,1e9);tt=np.zeros(N);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))];sg=np.zeros(N)
  for i in range(len(pts)-1):
   a,b=pts[i],pts[i+1];ab=b-a;t=np.clip(((u-a[0])*ab[0]+(v-a[1])*ab[1])/(ab@ab),0,1);dx=u-a[0]-t*ab[0];dy=v-a[1]-t*ab[1];q=np.hypot(dx,dy);m=q<best;best[m]=q[m];tt[m]=((L[i]+t*np.linalg.norm(ab))/L[-1])[m];sg[m]=np.sign(ab[0]*dy-ab[1]*dx)[m]
  return best,tt,sg
 body=(wa<.4)
 # groin: V valley between belly and thigh, thigh swells just outside it
 q,t,sg=line([(150,792),(118,832),(84,872),(52,906),(24,934)]);f=body*fr*sm(t*3+.15);D-=9*g(q,12)*f*(.45+.55*t);D+=3.2*g(q-25,15)*(sg<0)*f;D+=2.0*g(q-22,13)*(sg>0)*f*sm((t-.35)*3)
 # belly: linea + hip bone hint
 nv=g(np.hypot(ax,y-716)/1.,17)*(z>60);X=relax(X,nv,10,.5);D-=3*g(np.hypot(ax/5,(y-716)/9),1)*fr;D-=2.2*g(ax,9)*sm((y-560)/40)*sm((715-y)/30)*fr*body;q,_,_=line([(150,770),(165,800)]);D+=2.2*g(q,14)*fr*body
 # collar bones, notch
 q,t,_=line([(20,373),(55,366),(92,357),(122,356)]);f=fr*(wa<.8)*(z>10);D+=2.6*g(q,8)*f;q2,_,_=line([(30,357),(70,350),(100,343)]);D-=1.4*g(q2,10)*f*(wh<.4);D-=1.6*g(np.hypot(ax/10,(y-366)/10),1)*fr
 # neck: sternomastoid
 q,t,_=line([(40,268),(28,315),(12,362)]);D+=0*q
 # spine, shoulder blades, sacral dimples
 D-=5*g(ax,10)*sm((y-370)/50)*sm((760-y)/40)*bk*body;q,_,_=line([(62,400),(70,455),(88,500)]);D+=3*g(q,15)*bk*body;D-=2.5*g(np.hypot(ax-27,y-752),9)*bk*body
 # knee front (from the drawing)
 kx=104;u=ax-kx;f=fr*(wl>.5);D+=8*np.exp(-(np.abs(u/29)**3+np.abs((y-1298)/29)**3))*f;D+=3.6*g(np.hypot(u/17,(y-1343)/20),1)*f
 D-=4.2*g(np.hypot((u-33)/12,(y-1322)/22),1)*f;D-=4.2*g(np.hypot((u+32)/12,(y-1322)/22),1)*f;D-=2.6*g(np.hypot(u/24,(y-1262)/10),1)*f;D+=3*g(np.hypot((u+34)/17,(y-1262)/26),1)*f;D-=2*g(np.hypot(u/15,(y-1327)/6),1)*f
 # shin edge
 q,_,_=line([(100,1375),(106,1500),(112,1700)]);D+=2*g(q,10)*f
 # knee back
 u=ax-103;f=bk*(wl>.5);D-=4.5*g(np.hypot(u/17,(y-1312)/42),1)*f
 for s in(1,-1):q,_,_=line([(103+s*26,1225),(103+s*31,1330)]);D+=3.2*g(q,9)*f
 q,_,_=line([(103,1400),(108,1560)]);D-=3*g(q,8)*f;D-=1.6*g(np.hypot(u/30,(y-1343)/4.5),1)*f
 # achilles + malleoli
 cx=np.interp(y,[1600,1740,1870],[113,117,121]);u=ax-cx;low=sm((y-1640)/90)*sm((1905-y)/30);D+=4.5*g(u,8.5)*low*sm(-n[:,2]*2+.3)*(z<0)
 hol=sm((y-1715)/60)*sm((1893-y)/25)*(z<-12)*(z>-62);D-=5.5*hol*g(z+40,13)*sm(np.abs(nx)*1.8)*(wl>.5)
 D+=7.5*g(np.hypot(y-1874,z+14),15)*out*(wl>.5);D+=7.5*g(np.hypot(y-1860,z+4),15)*inn*(wl>.5);D-=2.5*g(np.hypot(y-1899,z+12),10)*(out+inn)*(wl>.5)
 # gluteal fold: round above, tucked line, thigh starts again
 pass
 D-=4.5*g(np.hypot((ax-103)/19,(y-1310)/40),1)*bk*(wl>.5)
 for s in(1,-1):q,_,_=line([(103+s*27,1235),(103+s*32,1340)]);D+=2.6*g(q,10)*bk*(wl>.5)
 # wrist not pinched
 D+=4.2*g(np.hypot(ax-449,y-829),30)*(wa>.5)
 # elbow
 f=bk*(wa>.5);D+=5.2*g(np.hypot(ax-284,y-627),11)*f;D-=4.2*g(np.hypot((ax-268),(y-643)),11)*f;D-=3*g(np.hypot(ax-302,y-620),10)*f
 q,_,_=line([(270,652),(300,628)]);D-=2.6*g(q,7)*fr*(wa>.5)
 # wrist: ulna head, tendon hollow
 D+=3.4*g(np.hypot(ax-436,y-826),9)*bk*(wa>.5)
 D*=1-.75*np.exp(-(ax/24)**2-((y-925)/32)**2)*(fr>.2)
 X=X+n*D[:,None];X=relax(X,(np.abs(D)>.3)*.7*(hand<.5),4,.45);X[:,1]=np.maximum(X[:,1],0)
 # arch of the foot (inner side lifts off the floor)
 Y_=X[:,1];lift=29*np.exp(-((X[:,2]-22)/44)**2)*sm((127-np.abs(X[:,0]))/26)*np.clip(1-Y_/62,0,1)*(wl>.5);X[:,1]+=lift;X[:,0]+=np.sign(X[:,0])*lift*.45
 rim=(X[:,1]<16)*(wl>.5)*(X[:,2]<95);X=relax(X,rim*.6,4,.5);X[:,1]-=X[:,1].min()
 cr=np.exp(-(np.abs(X[:,0])/30)**2-((1979-X[:,1]-912)/34)**2)*(X[:,2]>20);X=relax(X,cr,40,.5)
 y_=1979-X[:,1];a_=np.abs(X[:,0]);X=relax(X,np.exp(-(a_/24)**2)*sm((y_-325)/14)*sm((402-y_)/16)*(X[:,2]>20),45,.5);X=relax(X,sm((y_-1690)/40)*sm((1915-y_)/20)*(wl>.5)*(X[:,2]<20)*.8,7,.5)
 # neck: thin-plate surface between jaw and collar bones, no cords
 a_=np.abs(X[:,0]);y_=1979-X[:,1];m=sm((y_-286)/16)*sm((366-y_)/26)*sm((88-a_)/22)*(wa<.3);I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);L=(identity(N)-A).tocsr();L2=(L.T@L).tocsr();w=6e-4+.03*(1-m[I])**2
 X[I]=splu((L2[I][:,I]+diags(w)).tocsc()).solve(w[:,None]*X[I]-L2[I][:,O]@X[O])
 # cloth over the bust: one taut rounded sheet on an evened net
 X=bust(X,T,A,wa)
 # shoulder: one smooth cap (thin-plate surface, old bumps only weakly followed), then the drawn outline
 X=shoulder(X,T,A,wa,wh)
 y_=1979-X[:,1];X,T,(W,wa,wh,wl,hand),A,e=refine(X,T,(W,wa,wh,wl,hand),(wa<.3)&(X[:,2]<10)&(y_>895)&(y_<1000)&(np.abs(X[:,0])<185));N=len(X)
 X=seat(X,T,A,wa,wl)
 import limbs,joints
 X,T,W,wa,wh,wl,hand,A,e,JN=limbs.go(X,T,W,wa,wh,wl,hand,names,joints.fit());N=len(X)
 X=neckround(X,A,wa,wh)
 # cavity for shading
 n=normals(X,T);el=np.zeros(N);cn=np.zeros(N);l=np.linalg.norm(X[e[:,0]]-X[e[:,1]],axis=1);np.add.at(el,e[:,0],l);np.add.at(el,e[:,1],l);np.add.at(cn,e[:,0],1);np.add.at(cn,e[:,1],1);el/=cn
 C=((A@X-X)*n).sum(1)/np.maximum(el,1)**2*60
 for _ in range(6):C=.5*C+.5*(A@C)
 C=C*(1-.8*np.exp(-(np.abs(X[:,0])/26)**2-((1979-X[:,1]-545)/45)**2)*(X[:,2]>60))
 a_=np.abs(X[:,0]);y_=1979-X[:,1];sb=sm((y_-890)/20)*sm((1020-y_)/20)*(X[:,2]<0)*(wa<.3)
 for _ in range(30):C=C+(A@C-C)*sb*.6
 C=C*(1-sb);pass
 return X,T,W,np.clip(C,-1,1),dict(wa=wa,wh=wh,hand=hand,Jk=np.array(list(JN)),Jv=np.array(list(JN.values())))
if __name__=='__main__':
 X,T,W,C,_=run();np.savez('sculpt.npz',X=X,T=T,W=W,C=C,**_);print(len(X),len(T))
