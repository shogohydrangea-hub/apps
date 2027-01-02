import numpy as np,json,gzip,os,sys
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,gaussian_filter1d as G
from scipy.sparse import csr_matrix,diags,vstack,coo_matrix,identity,bmat
from scipy.sparse.linalg import splu
from scipy.interpolate import PchipInterpolator as PC
from scipy.spatial import cKDTree
from skimage import measure
HERE=os.path.dirname(os.path.abspath(__file__))
MP=os.environ['MPFB']+'/src/mpfb/data/';REF=os.environ.get('REF',HERE+'/../../art/body-ref/');SIDE=os.environ.get('SIDE',HERE+'/side-noarm.webp')
CX,ZC=682.,665.
# ---------- base + morphs (all CC0 MPFB2)
v=[];g={};f=None
for l in open(MP+'3dobjs/base.obj'):
 a=l.split()
 if not a:continue
 if a[0]=='v':v.append(list(map(float,a[1:4])))
 elif a[0]=='g':f=g.setdefault(a[1],[])
 elif a[0]=='f':f.append([int(x.split('/')[0])-1 for x in a[1:]])
v=np.array(v)
def morph(n,k):
 for l in gzip.open(MP+'targets/'+n+'.target.gz','rt'):
  if l[0]=='#' or not l.strip():continue
  i,*d=l.split();v[int(i)]+=k*np.array(d,float)
M_=[('macrodetails/asian-female-young',.5),('macrodetails/caucasian-female-young',.5),('macrodetails/universal-female-young-averagemuscle-averageweight',.65),('macrodetails/universal-female-young-averagemuscle-minweight',.35),
('breast/female-young-averagemuscle-averageweight-maxcup-maxfirmness',.42),('breast/female-young-averagemuscle-averageweight-averagecup-maxfirmness',.35),('breast/breast-point-decr',.8),
('nose/nose-scale-horiz-decr',.5),('nose/nose-nostrils-width-decr',.7),('nose/nose-flaring-decr',1.),('nose/nose-width1-decr',.5),('nose/nose-width2-decr',.5),('nose/nose-width3-decr',.8),('nose/nose-volume-decr',.6),('nose/nose-point-width-decr',.2),('nose/nose-base-up',.3),('nose/nose-hump-decr',.5),
('chin/chin-triangle',.7),('chin/chin-width-decr',.8),('chin/chin-bones-decr',.4),('chin/chin-jaw-drop-decr',.5),
('cheek/l-cheek-bones-decr',.5),('cheek/r-cheek-bones-decr',.5),('cheek/l-cheek-volume-incr',.2),('cheek/r-cheek-volume-incr',.2),
('mouth/mouth-scale-horiz-decr',.45),('mouth/mouth-upperlip-volume-decr',.5),('mouth/mouth-lowerlip-volume-decr',.4),
('neck/neck-double-decr',1.),('neck/neck-scale-horiz-decr',.3)]
for n,k in M_:morph(n,k)
r=json.load(open(MP+'rigs/standard/rig.game_engine.json'));w=json.load(open(MP+'rigs/standard/weights.game_engine.json'))['weights']
J={n:v[np.unique(g[b['head']['cube_name']])].mean(0) for n,b in r.items() if b['head'].get('cube_name') in g}
names=list(J);N=13380;W=np.zeros((N,len(names)))
for k,a in w.items():
 if not a:continue
 if k not in names:k='hand_'+k[-1]
 for i,t in a:
  if i<N:W[i,names.index(k)]+=t
W/=W.sum(1)[:,None];EYE=v[np.unique(g['helper-l-eye'])].copy();v=v[:N].copy();F=g['body']
T=np.array([[f[0],f[i],f[i+1]] for f in F for i in range(1,len(f)-1)])
E=np.unique(np.sort(np.array([(a,b) for f in F for a,b in zip(f,f[1:]+f[:1])]),1),axis=0)
A=csr_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,N));A=(diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A).tocsr();Lp=identity(N)-A
ix=lambda *k:[i for i,n in enumerate(names) if n.startswith(k)]
fing=('thumb','index','middle','ring','pinky');cat=lambda *k:W[:,ix(*k)].sum(1)
wa=cat('upperarm','lowerarm','hand',*fing);wh=cat('head');whand=cat('hand',*fing);wft=cat('foot','ball')
side=np.where(v[:,0]>=0,1,-1);sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def normals(P,T=T):
 n=np.zeros_like(P);c=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
 for k in range(3):np.add.at(n,T[:,k],c)
 return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
# ---------- initial placement: skeleton similarity, work in y-up px: (x, 1979-y, z)
P3=lambda x,y,zpx:np.array([x,1979-y,ZC-zpx])
TG={'thigh':P3(103,880,650),'calf':P3(104,1322,655),'foot':P3(122,1868,690),'ball':P3(132,1950,560),
 'ua':P3(137,402,671),'la':P3(301,640,676),'ha':P3(452,828,664),'mi':P3(563,962,650)}
def frame(a,b,ref):
 y=(b-a)/np.linalg.norm(b-a);z=ref-ref@y*y;z/=np.linalg.norm(z);return np.stack([np.cross(y,z),y,z],1)
def seg(p,s0,s1,t0,t1,rad,ref=np.array([0,0,1.])):
 R0=frame(s0,s1,ref);R1=frame(t0,t1,ref);L=(p-s0)@R0;k=np.linalg.norm(t1-t0)/np.linalg.norm(s1-s0);return np.stack([L[:,0]*rad,L[:,1]*k,L[:,2]*rad],1)@R1.T+t0
ML=np.abs(v)*0+v;ML[:,0]=np.abs(v[:,0]) # mirrored to left
j=lambda n:J[n+'_l'] 
legU=seg(ML,j('thigh'),j('calf'),TG['thigh'],TG['calf'],118);legL=seg(ML,j('calf'),j('foot'),TG['calf'],TG['foot'],112)
# foot: axis aligned
fs=wft>.9;z0,z1=v[fs,2].min(),v[fs,2].max();x0,x1=ML[fs,0].min(),ML[fs,0].max();fy=v[:,1].min()
FT=np.stack([86+(ML[:,0]-x0)/(x1-x0)*104,(v[:,1]-fy)*(111/(j('foot')[1]-fy)),-70+(v[:,2]-z0)/(z1-z0)*248],1)
ua=seg(ML,j('upperarm'),j('lowerarm'),TG['ua'],TG['la'],112);la=seg(ML,j('lowerarm'),j('hand'),TG['la'],TG['ha'],112);ha=seg(ML,j('hand'),j('middle_03'),TG['ha'],TG['mi'],104)
jt=lambda y:None
LM=np.array([(v[:,1].max(),1979-48),(4.95+.0,1979-322),(4.62,1979-358),(J['upperarm_l'][1],1979-402),(3.15,1979-520),(1.75,1979-645),(.9,1979-730),(J['thigh_l'][1],1979-880),(-1.05,1979-938),(-2,1979-1050)]);LM=LM[np.argsort(LM[:,0])];yw=PC(LM[:,0],LM[:,1],extrapolate=True)
TR=np.stack([ML[:,0]*104,yw(v[:,1]),(v[:,2]-.1)*112+8],1)
hj=J['head'];chin=v[(wh>.9)&(np.abs(v[:,0])<.1)&(v[:,2]>1.)][:,1].min();top=v[:,1].max();hs=(296-50)/(top-chin)
HD=np.stack([ML[:,0]*hs,1979-296+(v[:,1]-chin)*hs,(v[:,2])*hs],1);nose=HD[(wh>.9)][:,2].max();HOZ=(ZC-521)-nose;HD[:,2]+=HOZ;EC=np.array([EYE[:,0].mean()*hs,1979-296+(EYE[:,1].mean()-chin)*hs,EYE[:,2].mean()*hs+HOZ])
parts=[(TR,cat('pelvis','spine','neck','clavicle','Root')),(HD,wh),(legU,cat('thigh')),(legL,cat('calf')),(FT,wft),(ua,cat('upperarm')),(la,cat('lowerarm')),(ha,whand)]
X=sum(p*w_[:,None] for p,w_ in parts);X[:,0]*=side
def relax(R,s,n,k):
 for _ in range(n):R=R+(A@R-R)*(s*k)[:,None]
 return R
# ---------- contours
def mask(p):
 a=np.asarray(Image.open(p).convert('RGB')).astype(float);bg=np.median(a[:30].reshape(-1,3),0);return np.clip(np.abs(a-bg).sum(2)/60,0,1)
def contour(m,ax):
 P=[];Nn=[]
 for c in measure.find_contours(gaussian_filter(m,1.6),.5):
  if len(c)<300:continue
  c=c[:-1];c=np.stack([G(c[:,0],2.5,mode='wrap'),G(c[:,1],2.5,mode='wrap')],1);t=np.roll(c,-1,0)-np.roll(c,1,0);n=np.stack([t[:,1],-t[:,0]],1) # (row,col)
  n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None];y=1979-c[:,0];h=ax(c[:,1]);P.append(np.stack([h,y],1));Nn.append(n)
 P=np.concatenate(P);n=np.concatenate(Nn);return P,n
def orient(P,n,m,ax): # n as (row,col): point outward by sampling
 rc=np.stack([1979-P[:,1],ax(P[:,0])],1)+n*5;s=gaussian_filter(m,1)[np.clip(rc[:,0].astype(int),0,2047),np.clip(rc[:,1].astype(int),0,1364)];n=np.where((s>.5)[:,None],-n,n);return n
mF,mB,mS=mask(REF+'front.png'),mask(REF+'back.png'),mask(SIDE)
mF2=(mF+mF[:,np.clip(1364-np.arange(1365),0,1364)])/2
views=[]
for m,ax,iax,dirv in((mF,lambda c:c-CX,lambda h:h+CX,'f'),(mB,lambda c:CX-c,lambda h:CX-h,'b'),(mS,lambda c:ZC-c,lambda h:ZC-h,'s')):
 P,n=contour(m,ax);n=orient(P,n,m,iax);nh=n[:,1]*(1 if dirv=='f' else -1);views.append((P,np.stack([nh,-n[:,0]],1),dirv))
def keep(P,d):
 y=1979-P[:,1]
 if d=='s':
  k=(y>118)&~((P[:,0]<20)&(y<318)) # hair/bun excluded
  return k&~((y<165)&(P[:,0]>105)&(y<128))
 return (y>322)
V2=[]
for P,n,d in views:
 k=keep(P,d)
 if d!='s': # ignore hands (palm orientation differs)
  k&=~((np.abs(P[:,0])>455)&(1979-P[:,1]>815))
 V2.append((cKDTree(np.c_[P[k],n[k]*25]),P[k],n[k],d))
# jaw seen from the front (hand measured on the drawing)
JW=np.array([(98,205),(74,219),(68,236),(61.5,253),(53,264),(43.5,273),(31,283),(20,290),(9,294.5),(0,296)]);JW=np.c_[JW[:,0],1979-JW[:,1]];JW=JW[1:]
q=np.linspace(0,1,200);tt=np.r_[0,np.cumsum(np.linalg.norm(np.diff(JW,axis=0),axis=1))];tt/=tt[-1];JC=np.stack([PC(tt,JW[:,0])(q),PC(tt,JW[:,1])(q)],1);JC=np.r_[JC,JC[::-1]*[-1,1]];jt_=np.gradient(JC,axis=0);JN=np.stack([-jt_[:,1],jt_[:,0]],1);JN/=np.linalg.norm(JN,axis=1)[:,None];JN*=np.sign((JN*(JC-[0,1979-215])).sum(1))[:,None];JK=cKDTree(JC)
def rast(P2,tri,S=1):
 im=Image.new('L',(1500,2100));d=ImageDraw.Draw(im)
 for t in P2[tri]:d.polygon([tuple(p) for p in t],fill=1)
 return np.asarray(im)
from scipy.ndimage import distance_transform_edt as EDT
def sil(X,n,d,sel):
 """silhouette vertices for view"""
 h=X[:,0] if d!='s' else X[:,2];nz=n[:,2] if d!='s' else n[:,0]
 P2=np.stack([h+750,2050-X[:,1]],1);tri=T[sel[T].all(1)];m=rast(P2,tri);ds=EDT(m)
 e=E[(nz[E[:,0]]*nz[E[:,1]]<=0)&sel[E].all(1)];i=np.unique(e);p=P2[i].round().astype(int);near=ds[np.clip(p[:,1],0,2099),np.clip(p[:,0],0,1499)]<(1.3 if d=='s' else 2.6)
 return i[near]
def solve(X,rows,alpha,pin):
 # rows: list of (idx, dir3, r, w)
 I=np.concatenate([a[0] for a in rows]);D=np.concatenate([a[1] for a in rows]);rr=np.concatenate([a[2] for a in rows]);ww=np.concatenate([a[3] for a in rows]);m=len(I);k=np.arange(m)
 B=[coo_matrix((D[:,c]*ww,(k,I)),shape=(m,N)) for c in range(3)];B=bmat([B]).tocsr();LL=(Lp.T@Lp)*alpha+diags(1e-4+pin);H=bmat([[LL if a==b else None for b in range(3)] for a in range(3)])+B.T@B
 return splu(H.tocsc()).solve(B.T@(rr*ww)).reshape(3,N).T
X0=X.copy()
def iterate(X,its):
 for alpha,rmax,kind in its:
  n=normals(X);rows=[];body=np.ones(N,bool)
  for kd,P,Nn,d in V2:
   sel=body if d!='s' else (wa<.35)
   if d=='s':sel=sel
   i=sil(X,n,d,sel);h=X[i,0] if d!='s' else X[i,2];n2=np.stack([n[i,0] if d!='s' else n[i,2],n[i,1]],1);n2/=np.maximum(np.linalg.norm(n2,axis=1),1e-6)[:,None]
   toe=(1979-X[i,1]>1925)&(X[i,2]>70)
   if d!='s':
    k=(wh[i]<.35)&(whand[i]<.5)&~toe;i,h,n2=i[k],h[k],n2[k]
   else:
    y=1979-X[i,1];k=~((y<318)&(X[i,2]<20))&(y>302)&~toe;i,h,n2=i[k],h[k],n2[k]
   dist,jn=kd.query(np.c_[h,X[i,1],n2*25]);tp,tn=P[jn],Nn[jn];r=((tp-np.stack([h,X[i,1]],1))*tn).sum(1);ok=(np.abs(r)<rmax)&((tn*n2).sum(1)>.55)&(np.linalg.norm(tp-np.stack([h,X[i,1]],1),axis=1)<rmax*1.6)
   i,tn,r=i[ok],tn[ok],r[ok];D=np.zeros((len(i),3));D[:,1]=tn[:,1];D[:,0 if d!='s' else 2]=tn[:,0];wt=np.full(len(i),.7 if d!='s' else 1.)
   rows.append((i,D,r,wt))
  # arm depth measured on the side drawing
  am=(wa>.75)&(whand<.3);i=sil(X,n,'s',am);yi=1979-X[i,1];k=(yi>455)&(yi<815);i,yi=i[k],yi[k];Y_=[455,480,560,640,690,740,800];zb_=np.interp(yi,Y_,[-49,-48,-44,-41,-37,-32,-25]);zf_=np.interp(yi,Y_,[33,33,30,27,28,27,21]);tz=np.where(n[i,2]<0,zb_,zf_);D=np.zeros((len(i),3));D[:,2]=1;rows.append((i,D,tz-X[i,2],np.full(len(i),.6)))
  # sternum stays behind the apex (soft valley under cloth)
  y=1979-X[:,1];i=np.flatnonzero((np.abs(X[:,0])<14)&(X[:,2]>60)&(y>400)&(y<585)&(wa<.1));zt=np.interp(y[i],[400,450,500,530,560,585],[92,122,138,142,138,137]);D=np.zeros((len(i),3));D[:,2]=1;rows.append((i,D,zt-X[i,2],np.full(len(i),.5)))
  pin=(whand>.7)*.02+FACE*3.+((1979-X[:,1]>1925)&(X[:,2]>70))*.5
  d=solve(X,rows,alpha,pin);X=X+d;X[:,1]=np.maximum(X[:,1],0)
  # keep symmetric
  X=sym(X);print('it',alpha,'n',sum(len(a[0]) for a in rows),'rms',np.sqrt(np.mean(np.concatenate([a[2] for a in rows])**2)).round(2))
 return X
kd0=cKDTree(v);_,MI=kd0.query(v*[-1,1,1])
def sym(X):return (X+X[MI]*[-1,1,1])/2
LMK=[(237,136,130),(227,150,130.5),(169,166,128.5),(133,184,125.5),(135,190,125.5),(5063,198,128.5),(201,206,133),(5134,213,138.5),(294,218,142.5),(5054,222,144),(302,226.5,142),(307,230,137.5),(317,235,130.5),(343,238,127.5),(362,244,129.5),(455,247.5,131),(466,250.5,131),(509,253.5,129),(474,256,126.5),(523,256.6,126),(493,257.5,126.5),(513,260.5,127.6),(495,263.5,127),(496,266.5,125),(492,270,121),(491,275,117),(733,283,116),(5162,287.5,115.5),(5211,291.5,113.5),(5171,294.5,110.5),(5225,297,107),(5296,298.6,102),(732,299.5,97),(780,298.5,86),(791,300,57)]
FACE=np.zeros(N)
def headfit(X):
 global FACE
 K=np.array([(40,41,0,0),(60,61,0,4),(95,96,0,9),(121.8,122,0,11),(136,137,0,10),(157,160,0,8.5),(169,181,0,6.5),(189.5,199,0,2),(203,214,0,-1),(209,222,0,.4),(217,229,0,3),(222.5,237,0,3.2),(235.6,250,0,4.2),(244,256.4,0,7.5),(252,263,0,5.4),(264,275,0,2),(274,284,0,1),(287,292,0,1),(296,299.5,0,0),(310,311,0,0)],float)
 def warp(P):
  P=P.copy();y=1979-P[:,1];dy=PC(K[:,0],K[:,1]-K[:,0])(np.clip(y,40,310));dz=PC(K[:,0],K[:,3])(np.clip(y,40,310));fx=np.where(y<200,np.exp(-(P[:,0]/70)**2),np.exp(-(P[:,0]/np.interp(y,[200,222,240,262,280],[46,24,26,26,40]))**2));fz=sm((P[:,2]-20)/60)
  P[:,1]-=dy*sm((P[:,2]+30)/90);P[:,2]+=dz*fx*fz;return P
 hh=sm(wh*1.25-.15)[:,None];X=X*(1-hh)+warp(X)*hh;ec=warp(EC[None])[0]
 y=1979-X[:,1];rows=[]
 def pts(i,tgt,w,ax=(0,1,2)):
  i=np.asarray(i)
  for c in ax:
   D=np.zeros((len(i),3));D[:,c]=1;rows.append((i,D,tgt[:,c]-X[i,c],np.full(len(i),w)))
 hd_=wh>.55
 for sd in(1,-1):
  c=ec*[sd,1,1];r=np.hypot((X[:,0]-c[0])/19,(X[:,1]-c[1])/15);i=np.flatnonzero(hd_&(r<1.)&(X[:,2]>60));t=X[i].copy();t[:,0]=sd*40.5+(X[i,0]-c[0])*EW;t[:,1]=1979-190.5+(X[i,1]-c[1])*EH;t[:,2]=X[i,2]+EZ;pts(i,t,.5)
 # nose: thin bridge, tiny wings
 i=np.flatnonzero(hd_&(y>184)&(y<238)&(np.abs(X[:,0])<21)&(np.abs(X[:,0])>1)&(X[:,2]>104));k=np.interp(y[i],[184,206,224,238],[NW,NW,NW2,NW2]);t=X[i].copy();t[:,0]*=k;pts(i,t,.35,(0,))
 # mouth width
 i=np.flatnonzero(hd_&(y>246)&(y<268)&(np.abs(X[:,0])>3)&(np.abs(X[:,0])<30)&(X[:,2]>95));t=X[i].copy();t[:,0]*=MW;pts(i,t,.25,(0,))
 # jaw contour from the front drawing (face part only)
 n=normals(X);i=sil(X,n,'f',hd_);i=i[(y[i]>214)&(np.abs(X[i,0])>6)];p=X[i,:2]
 # arc matching by angle around the face centre
 c0=np.array([0,1979-205]);an=lambda q:np.arctan2(np.abs(q[:,0]),-(q[:,1]-c0[1]));o=np.argsort(an(JC[:200]));aj=an(JC[:200])[o]
 tx=np.interp(an(p),aj,JC[:200][o,0]);ty=np.interp(an(p),aj,JC[:200][o,1]);D=JN[JK.query(np.c_[tx*np.sign(p[:,0]),ty])[1]];r=((np.c_[tx*np.sign(p[:,0]),ty]-p)*D).sum(1);ok=(an(p)<1.45);DD=np.zeros((ok.sum(),3));DD[:,:2]=D[ok];rows.append((i[ok],DD,r[ok],np.full(ok.sum(),1.)))
 # ears slightly smaller/closer, skull stays
 pin=(wh<.15)*.5+((y<118)&hd_)*.05
 X=X+solve(X,rows,.35,pin);print('ec',ec);return X
EW,EH,EZ,MW,NW,NW2=1.25,1.5,2.,.95,1.15,1.0
if __name__=='__main__':
 X=sym(X);X1=X.copy();X=sym(headfit(X));X=sym(headfit_jaw(X)) if 0 else X;FACE=((wh>.6)&(1979-X[:,1]<300)).astype(float);XH=X.copy()
 X=iterate(X,[(60,45,0),(30,40,0),(15,30,0),(8,24,0),(4,18,0),(2,14,0),(1.,12,0),(.6,10,0),(.4,10,0)])
 y=1979-X[:,1];F_=(wh>.5)&(X[:,2]>70)
 re=np.minimum(*[np.hypot((X[:,0]-sd*40.5)/27,(y-191)/17) for sd in(1,-1)]);ring=F_*np.exp(-((re-1.7)/.7)**2)*(re>1.02);X=relax(X,ring,30,.5)
 ns=F_*np.exp(-((np.abs(X[:,0])-19)/8)**2)*((y>200)&(y<245));X=relax(X,ns,8,.5)
 # clothed bust: round, no point, soft bridge between the two sides
 bx=(wa<.3)&(y>450)&(y<570)&(X[:,2]>110)&(X[:,0]>20);ap=X[np.flatnonzero(bx)[np.argmax(X[bx,2])]]
 def dome(X,ap,q0=17,q1=46,rm=40):
  h=np.abs(X[:,0])-ap[0];k=X[:,1]-ap[1];rr=np.hypot(h,k);f=(wa<.3)&(X[:,2]>70)
  B=lambda h,k:np.stack([h*0+1,h,k,h*h,h*k,k*k,h**3,h*h*k,h*k*k,k**3],1)
  q=f&(rr>q0)&(rr<q1);C,*_=np.linalg.lstsq(B(h[q],k[q]),X[q,2],rcond=None);m=f&(rr<rm);t=1-sm((rr-rm/2)/(rm*.45));X=X.copy();X[m,2]+=t[m]*(B(h[m],k[m])@C-X[m,2]);return X
 for _ in range(3):
  X=dome(X,ap);X=iterate(X,[(20,16,0)])
 X=dome(X,ap,27,62,56);X[:,2]+=3.5*np.exp(-((np.abs(X[:,0])-ap[0])**2+(X[:,1]-ap[1]+6)**2)/38**2)*(wa<.3)*(X[:,2]>70);X=relax(X,(wa<.3)*(X[:,2]>50)*sm((y-430)/30)*sm((605-y)/20)*.6,5,.5)
 print('apex',ap)
 np.savez('fit2.npz',X=X,X1=X1,XH=XH,EC=EC,T=T,W=W,wa=wa,wh=wh,whand=whand,wft=wft,v0=v);json.dump({'names':names,'J':{k:p.tolist() for k,p in J.items()}},open('rig0.json','w'))
