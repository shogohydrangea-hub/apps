import sys,os;HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from base import *
from PIL import Image
from scipy.ndimage import gaussian_filter1d as G
from scipy.interpolate import PchipInterpolator as PC
from scipy.sparse import csr_matrix
REF=HERE+'/../../art/body-ref/'
v,F,J,W,names=load();N=len(v)
T=np.array([[f[0],f[i],f[i+1]] for f in F for i in range(1,len(f)-1)])
E=np.unique(np.sort(np.array([(a,b) for f in F for a,b in zip(f,f[1:]+f[:1])]),1),axis=0)
M=csr_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,N));M=M.multiply(1/np.maximum(M.sum(1),1)).tocsr()
ix=lambda *k:[i for i,n in enumerate(names) if n.startswith(k)]
fing=('thumb','index','middle','ring','pinky')
wa=W[:,ix('upperarm','lowerarm','hand',*fing)].sum(1);wh=W[:,ix('head')].sum(1)
def mask(p):
 a=np.asarray(Image.open(p).convert('RGB')).astype(int);bg=np.median(a[:30].reshape(-1,3),0);return np.abs(a-bg).sum(2)>60
mf,mb,ms=mask(REF+'front.png'),mask(REF+'back.png'),mask(HERE+'/side-noarm.webp')
CX=682.
Y=np.arange(0,2048)
def runs(r):
 e=np.flatnonzero(np.diff(np.r_[0,r.astype(int),0]));return [(a,b) for a,b in zip(e[::2],e[1::2]) if b-a>5]
half=np.full(2048,np.nan);li=half.copy();lo=half.copy();zf=half.copy();zb=half.copy()
for y in range(36,1979):
 h=[];l=[]
 for m in(mf,mb):
  R=runs(m[y])
  c=[r for r in R if r[0]<CX<r[1]]
  if c:h.append((c[0][1]-c[0][0])/2)
  if y>=935:
   L=[r for r in R if r[1]<CX+4 and r[0]>460];Q=[r for r in R if r[0]>CX-4 and r[1]<900]
   if L and Q:l.append(((Q[0][0]-L[-1][1])/2,(Q[-1][1]-L[0][0])/2))
 if h:half[y]=np.mean(h)
 if l:li[y],lo[y]=np.mean(l,0)
 q=np.flatnonzero(ms[y]);zf[y],zb[y]=q[0],q[-1]
ZC=665. # side px -> z(front +) = ZC-px
zf=ZC-zf;zb=ZC-zb
# painted-out arm edge is hand drawn: smooth it
s=slice(500,760);zb[s]=G(zb,9)[s] if False else zb[s]
k=np.arange(500,760);zz=zb.copy();zz[430:830]=G(zb[400:860],11)[30:-30];w=np.clip(np.minimum((Y-490)/40,(780-Y)/40),0,1);zb=np.where(np.isnan(zb),zb,w*zz+(1-w)*np.nan_to_num(zb))
fill=lambda a:np.interp(Y,Y[~np.isnan(a)],a[~np.isnan(a)])
# vertical landmarks (dm -> px)
LM=[(7.32,44),(5.30,295),(4.93,322),(4.62,361),(4.12,405),(3.55,478),(3.12,520),(1.75,648),(.9,735),(-.55,868),(-1.02,936),(-3.83,1322),(-4.95,1492),(-7.0,1795),(-7.5,1868),(-8.18,1979)]
LM=np.array(LM)[::-1];yw=PC(LM[:,0],LM[:,1],extrapolate=True)
py=yw(v[:,1]);jy={n:float(yw(p[1])) for n,p in J.items()}
def ext(p,yy,sel,ax,f):
 """extent per pixel row from edges between selected vertices"""
 o=np.full(2048,-1e9 if f is max else 1e9);e=E[sel[E[:,0]]&sel[E[:,1]]]
 for a,b in e:
  if yy[a]>yy[b]:a,b=b,a
  y0,y1=yy[a],yy[b];i=np.arange(int(np.ceil(y0)),int(np.floor(y1))+1)
  if len(i)==0:continue
  t=(i-y0)/max(y1-y0,1e-6);q=p[a,ax]+t*(p[b,ax]-p[a,ax]);ok=(i>=0)&(i<2048);i=i[ok];q=q[ok]
  (np.maximum if f is max else np.minimum).at(o,i,q)
 o[np.abs(o)>1e8]=np.nan;return fill(o)
S=124.
q=np.stack([v[:,0]*S,py,(v[:,2])*S],1)
body=(wa<.5)&(wh<.5)
side=np.where(v[:,0]>=0,1,-1)
I=lambda a,y:np.interp(y,Y,a)
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def fitbody(q,wid):
 yy=q[:,1];ax=np.abs(q[:,0])
 qa=np.stack([ax,yy,q[:,2]],1)
 b=body
 mw=ext(qa,yy,b,0,max);mi=ext(qa,yy,b&(yy>925),0,min);zF=ext(qa,yy,b,2,max);zB=ext(qa,yy,b,2,min)
 # trunk
 th=fill(half);kx=th/np.maximum(mw,1)
 ktop=np.interp(Y,[300,345,398,455,505],[kx[318],.80,.765,.80,kx[512]]) if wid else np.interp(Y,[300,335,345,505,510],[kx[318],1,1,1,kx[512]])
 kx=np.where(Y<508,np.where(Y>318,ktop,kx[318]),kx);kx=G(kx,5)
 tx=ax*I(kx,yy)
 # legs
 a,c=I(G(mi,4),yy),I(G(mw,4),yy);u,w=I(G(fill(li),4),yy),I(G(fill(lo),4),yy)
 lx=u+(ax-a)*(w-u)/np.maximum(c-a,1)
 t=sm((yy-905)/60)
 X=tx*(1-t)+lx*t
 # depth two sided around mid
 tf=zf.copy();tb=zb.copy()
 tf[:306]=tf[306]+ (Y[:306]-306)*-.25;tb[:302]=tb[302]-(Y[:302]-302)*.25
 tf=G(fill(tf),5);tb=G(fill(tb),5);zF=G(zF,5);zB=G(zB,5)
 mcf=(zF+zB)/2;tcf=(tf+tb)/2
 z=q[:,2];zc=I(mcf,yy);tc=I(tcf,yy)
 Z=np.where(z>zc,tc+(z-zc)*I(np.clip((tf-tcf)/np.maximum(zF-mcf,1),.5,1.9),yy),tc+(z-zc)*I(np.clip((tb-tcf)/np.minimum(zB-mcf,-1),.5,1.9),yy))
 return np.stack([X*side,yy,Z],1)
# head: uniform
def head(p,y):
 H=np.stack([p[...,0]*119,y,(p[...,2]-.41)*120+ (ZC-650)],-1);return H
def joints_body(jj):return jj
B=fitbody(q,True);B=fitbody(B,False)
# neck/head z offset: align to neck center
hd=head(v,py)
def relax(R,sel,n,k):
 for _ in range(n):
  d=M@R-R;R=R+d*(sel*k)[:,None]
 return R
# --- arms: piecewise similarity along image centreline
P=lambda x,y,z:np.array([x,y,ZC-z])
A0,A1,A2,A3=P(137,402,677),P(300,640,683),P(452,826,664),P(563,962,650)
def armmap(pts,w4):
 out=np.zeros_like(pts)
 return out
ai={s:[J[n+s] for n in('upperarm_','lowerarm_','hand_','middle_03_')] for s in 'lr'}
def frame(a,b,ref):
 y=(b-a)/np.linalg.norm(b-a);z=ref-ref@y*y;z/=np.linalg.norm(z);return np.stack([np.cross(y,z),y,z],1)
fl=np.array([1,-1,1]) # image y is down; work y-up then flip
segw=[W[:,ix('upperarm')].sum(1),W[:,ix('lowerarm')].sum(1),W[:,ix('hand',*fing)].sum(1)]
def arm_apply(p,ws,sd,rad=None):
 """p (n,3) in dm for side sd(+1/-1); mirrored to left"""
 p=p*np.array([sd,1,1]);a=ai['l'];tg=[A0,A1,A2,A3];out=0
 for i in range(3):
  s0,s1=a[i],a[i+1];t0,t1=tg[i]*fl,tg[i+1]*fl
  R0=frame(s0,s1,np.array([0,0,1.]));R1=frame(t0,t1,np.array([0,0,1.]))
  ls=np.linalg.norm(s1-s0);lt=np.linalg.norm(t1-t0);L=(p-s0)@R0
  al=L[:,1]/ls
  r=rad[i](al) if rad else 108.
  Q=np.stack([L[:,0]*r,L[:,1]*lt/ls,L[:,2]*r],1)@R1.T+t0
  out=out+ws[i][:,None]*Q*fl
 return out*np.array([sd,1,1])
# mesh arm radius profile -> target widths
def prof(i):
 a=ai['l'];s0,s1=a[i],a[i+1];R0=frame(s0,s1,np.array([0,0,1.]));sel=(segw[i]>.6)&(v[:,0]>0);L=(v[sel]-s0)@R0;al=L[:,1]/np.linalg.norm(s1-s0)
 g=np.linspace(-.1,1.1,25);o=[]
 for x in g:
  m=np.abs(al-x)<.06
  o.append(np.ptp(L[m,0]) if m.sum()>6 else np.nan)
 o=np.array(o);return g,np.interp(g,g[~np.isnan(o)],o[~np.isnan(o)])
def target(i):
 a,b=[A0,A1,A2,A3][i:i+2];d=(b-a)[:2];d=d/np.linalg.norm(d);n=np.array([-d[1],d[0]]);g=np.linspace(0,1,21);o=[]
 for x in g:
  c=a[:2]+x*(b-a)[:2];r=[]
  for m in(mf,mb):
   for s in(1,-1):
    w=0
    for sg in(1,-1):
     k=0
     while k<80 and m[int(round(c[1]+sg*n[1]*k)),int(round(CX+s*(c[0]+sg*n[0]*k)))]:k+=1
     w+=k
    r.append(w)
  o.append(np.median(r))
 return g,np.array(o)
rad=[]
for i in range(3):
 g,mw=prof(i);h,tw=target(i);print('arm',i,'mesh',mw[2:23:4].round(2),'target',tw[::4])
 if i==0:tw=np.where(h<.45,np.interp(.45,h,tw)*(1+.10*(.45-h)/.45),tw)
 if i==2:tw=np.interp(h,[0,1],[1,1])*0+108*.95*np.interp(h,g,mw) # hand keeps own anatomy
 r=G(np.interp(g,h,tw)/mw,1.5);rad.append(lambda x,g=g,r=r:np.interp(x,g,r))
# continuity wrist
ws=[x/np.maximum(wa,1e-6) for x in segw]
AR=np.where((side>0)[:,None],arm_apply(v,ws,1,rad),arm_apply(v,ws,-1,rad))
t=sm(wa)[:,None];h=sm(wh*1.0)[:,None]
# put head so that neck joins
R=B*(1-t)+AR*t
R=R*(1-h)+hd*h
# elbow/shoulder smoothing
el=np.exp(-((R[:,1]-640)/55)**2)*(wa>.9);sh=np.exp(-((R[:,1]-395)/50)**2)*((wa>.1)&(R[:,1]<520))
R=relax(R,np.clip(el+sh*.8,0,1),26,.5)
bust=((wa<.5)&(R[:,1]>450)&(R[:,1]<600)&(R[:,2]>60))*1.
R=relax(R,bust,45,.5)
# feet: whole-foot map (length/heel/width from the drawings)
wf=sm(W[:,ix('foot','ball')].sum(1)*1.0);fs=(wf>.9);ftz=v[:,2];fz0,fz1=ftz[fs].min(),ftz[fs].max();fx=np.abs(v[:,0]);fx0,fx1=fx[fs&(py>1900)].min(),fx[fs&(py>1900)].max()
ftx=(fx-fx0)/(fx1-fx0);FX=(85+ftx*(189-85));FZ=-70+(ftz-fz0)/(fz1-fz0)*248
FT=np.stack([FX*side,np.minimum(py,1979),FZ],1);wff=(wf*sm((py-1800)/90))[:,None];R=R*(1-wff)+FT*wff
# relax seams + trunk only
seam=np.clip(1-np.abs(wa-.5)*2,0,1)+np.clip(1-np.abs(wh-.5)*2,0,1)*.6
R=relax(R,np.clip(seam*1.5,0,1),10,.5)
yy=R[:,1]
cloth=(wa<.6)*(((yy>748)&(yy<972))|((yy>440)&(yy<650)))
R=relax(R,cloth*1.,6,.45)
# eye sockets/mouth flattened for painted face
face=(wh>.5)&(R[:,1]>150)&(R[:,1]<222)&(v[:,2]>.9)&(np.abs(R[:,0])>14)&(np.abs(R[:,0])<66)
R=relax(R,face*1.,40,.5)
# final silhouette correction
def corr(R):
 b2=(wa<.3)&(wh<.4);yy=R[:,1];qa=np.stack([np.abs(R[:,0]),yy,R[:,2]],1)
 mw=ext(qa,yy,b2,0,max);zF=ext(qa,yy,b2,2,max);zB=ext(qa,yy,b2,2,min)
 tw=np.where(Y<945,fill(half),fill(lo));r=np.where((Y>515)&(Y<1850),np.clip(tw/mw,.85,1.15),1);r=G(r,3);f=I(r,yy)
 lg=sm((yy-920)/40);c=lg*I(fill(li),yy)
 k=(1-t[:,0])*(1-h[:,0])
 x=np.abs(R[:,0]);ins=sm(x/np.maximum(I(mw,yy),1))
 R=R.copy();R[:,0]+=side*x*(f-1)*ins*k
 df=np.where(Y>308,fill(zf)-zF,0);db=np.where(Y>300,fill(zb)-zB,0);df=G(np.clip(df,-25,25),4)*np.clip((1830-Y)/60,0,1);db=G(np.clip(db,-25,25),4)*np.clip((1830-Y)/60,0,1)
 mid=(zF+zB)/2;u=(R[:,2]-I(mid,yy))/np.maximum(I((zF-zB)/2,yy),1)
 R[:,2]+=k*(I(df,yy)*np.clip(u,0,1)**1.3+I(db,yy)*np.clip(-u,0,1)**1.3);return R
ot=np.full(2048,np.nan)
for y in range(364,620):
 hh_=[]
 for m in(mf,mb):
  r=runs(m[y]);hh_.append((r[-1][1]-r[0][0])/2)
 ot[y]=np.mean(hh_)
ot=fill(ot)
def outer(R):
 qa=np.stack([np.abs(R[:,0]),R[:,1],R[:,2]],1);al=np.ones(N,bool)
 mo=ext(qa,R[:,1],al,0,max);d=np.where((Y>364)&(Y<620),ot-mo,0);d=G(np.clip(d,-30,30)*np.clip((615-Y)/40,0,1),6);x=qa[:,0]
 R=R.copy();R[:,0]+=side*I(d,R[:,1])*sm((x/np.maximum(I(mo,R[:,1]),1)-.45)/.45);return R
for _ in range(3):R=outer(R)
XS=np.arange(0,260)
def tops(m):
 o=[]
 for x in XS:
  q=[]
  for c in(int(CX+x),int(CX-x)):
   y=620
   while y>300 and m[y-0,c]==False:y-=1
   while y>290 and m[y,c]:y-=1
   q.append(y)
  o.append(np.mean(q))
 return np.array(o)
tt=(tops(mf)+tops(mb))/2
def topfit(R):
 x=np.abs(R[:,0]);mt=np.full(260,1e9)
 for a,b in E:
  if R[a,1]>620 or wh[a]>.5 or wh[b]>.5:continue
  if x[a]>x[b]:a,b=b,a
  i=np.arange(int(np.ceil(x[a])),int(x[b])+1);i=i[i<260]
  if len(i):np.minimum.at(mt,i,R[a,1]+(i-x[a])/max(x[b]-x[a],1e-6)*(R[b,1]-R[a,1]))
 d=np.clip(G(np.where(mt<1e8,tt-mt,0),5),-28,28)*np.clip((XS-50)/22,0,1)*np.clip((225-XS)/45,0,1)
 mt2=np.where(mt<1e8,mt,400);dep=(R[:,1]-np.interp(x,XS,mt2));R=R.copy();R[:,1]+=np.interp(x,XS,d,right=0)*sm(1-dep/95)*(1-sm(wh));return R
for _ in range(3):R=topfit(R)
for _ in range(3):R=outer(R)
for _ in range(4):R=corr(R)
R=relax(R,((wa<.5)&(wh<.3))*1.,2,.35);R=corr(R)
R=relax(R,np.clip(seam*1.2,0,1),8,.5)
# joints follow nearest surface barycentre: same maps through weights of surrounding vertices
JJ={}
cub=json.load(open(D+'rigs/standard/rig.game_engine.json'))
from scipy.spatial import cKDTree
kd=cKDTree(v)
for n,p in J.items():
 # local affine from 60 neighbours
 _,i=kd.query(p,80);X=np.c_[v[i],np.ones(80)];C,*_=np.linalg.lstsq(X,R[i],rcond=None);JJ[n]=np.r_[p,1]@C
np.savez('fit.npz',R=R,T=T,wa=wa,wh=wh,W=W,v0=v)
json.dump({'names':names,'J':{k:x.tolist() for k,x in JJ.items()}},open('joints.json','w'))
# report
b2=(wa<.3)&(wh<.4);yy=R[:,1];qa=np.stack([np.abs(R[:,0]),yy,R[:,2]],1);mw=ext(qa,yy,b2,0,max);zF=ext(qa,yy,b2,2,max);zB=ext(qa,yy,b2,2,min)
for y in range(520,1960,90):print(y,'w',round(mw[y]),round((half if y<945 else lo)[y]),'f',round(zF[y]),round(zf[y]),'b',round(zB[y]),round(zb[y]))
