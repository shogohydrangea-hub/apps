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
def seat(X,T,A,wa,wl):
 # each cheek is one round form: side profile x rounded cross-section, tucking under into the thigh
 from scipy.interpolate import PchipInterpolator as PC
 X=X.copy();b=(wa<.3);a=np.abs(X[:,0]);y=1979-X[:,1]
 ys=np.arange(730,1030,10);hw=np.array([a[b&(np.abs(y-q)<6)].max() for q in ys]);zs=np.array([np.median(X[b&(np.abs(y-q)<8)&(a>h-5),2]) for q,h in zip(ys,hw)]);sm5=lambda v:np.convolve(np.pad(v,3,mode='edge'),np.ones(7)/7,'valid');hw,zs=sm5(hw),sm5(zs)
 def form(X):
  a=np.abs(X[:,0]);y=1979-X[:,1];HW=np.interp(y,ys,hw);ZS=np.interp(y,ys,zs)
  yc=np.clip(y,725,1030)
  P=PC([725,740,760,780,800,820,840,860,880,900,918,929,937,944,951,975,1030],[-30,-40,-55,-70,-84,-96,-104,-108.5,-109.5,-108.5,-105,-99,-91,-80,-71,-70,-70])(yc)
  Q=PC([725,740,760,780,800,820,840,860,880,900,920,940,960,980,1000,1030],[-30,-40,-55,-70,-84,-95,-102,-105,-105,-102,-96,-88,-80,-74,-71,-70])(yc)
  c=np.interp(y,[740,800,900,960,1000],[62,78,86,94,100]);k=sm((a-c)/62);prof=P*(1-k)+Q*k
  t=np.clip((a-c)/(HW-c),0,1);zo=ZS+(prof-ZS)*np.clip(1-t**2.15,0,1)**(1/2.15)
  dep=PC([725,760,800,840,880,905,922,932,942,953,975,1030],[1,5,15,28,42,56,68,78,98,112,118,118])(yc);s=np.clip((c-a)/c,0,1);zi=prof+dep*(1-np.sqrt(np.clip(1-s**2.5*.97,0,1)))/(1-np.sqrt(.03))
  Z=np.where(a>c,zo,zi);n=normals(X,T)
  m=b*(X[:,2]<ZS-4)*sm((y-728)/35)*sm((1035-y)/60)*sm((.99-t)/.22)*np.where(y>918,sm((a-4-np.clip(y-922,0,60)*.35)/10),1)*np.where(a<c,1-sm((y-950)/26)*sm((c-a)/30),1)
  return Z,m
 x0=X[:,0].copy()
 for _ in range(60):
  m=form(X)[1];d=A@X-X;k=np.clip(m*1.5,0,1)*.5;X[:,0]+=d[:,0]*k*(np.abs(x0)>1);X[:,1]+=d[:,1]*k
 Z,m=form(X);X[:,2]+=m*(Z-X[:,2])
 for _ in range(3):X=X+(A@X-X)*(np.clip(m*1.3,0,1)*.4)[:,None]
 a=np.abs(X[:,0]);y=1979-X[:,1];th=np.clip(b*sm((y-962)/18)*sm((1075-y)/40)+b*(X[:,2]<20)*sm((70-a)/25)*sm((y-900)/15)*sm((1010-y)/20),0,1)[:,None]
 for _ in range(60):X=X+(A@X-X)*(th*.6);X=X-(A@X-X)*(th*.58)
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
 # cloth over the bust: one taut sheet built directly from two profiles (peak line / centre line), two soft peaks joined by the fabric
 from scipy.interpolate import PchipInterpolator as PC
 a_=np.abs(X[:,0]);y_=1979-X[:,1];f_=(wa<.5)&(X[:,2]>25)&(y_>425)&(y_<625)&(a_<140)
 PX=67.;Yk=[420,440,460,480,500,523,545,560,580,600,625];Z1=PC(Yk,[103,122,139,151.5,160,163.8,161,154.5,144,138.5,136.5]);Z0=PC(Yk,[100,115,130,141.5,150,154,153,150,143,138,136])
 AS=lambda q:np.interp(q,[425,520,560,600,625],[121,121,111,97,93]);ys=np.arange(425,626,8);zs=np.array([np.median(X[f_&(np.abs(a_-AS(q))<8)&(np.abs(y_-q)<12),2]) for q in ys]);zs=np.interp(ys,ys[~np.isnan(zs)],zs[~np.isnan(zs)]);zs=np.convolve(np.pad(zs,2,mode='edge'),np.ones(5)/5,'valid');ZS=np.interp(y_,ys,zs)
 yc=np.clip(y_,425,622);t=np.clip((a_-PX)/np.maximum(AS(y_)-PX,10),0,1);tin=np.clip(a_/PX,0,1);Zt=np.where(a_<PX,Z0(yc)+(Z1(yc)-Z0(yc))*sm(tin),Z1(yc)-(Z1(yc)-ZS)*(1-np.sqrt(np.clip(1-t**2*.93,0,1)))/(1-np.sqrt(.07)))
 mk=f_*sm((AS(y_)+5-a_)/14)*sm((y_-428)/26)*sm((622-y_)/24);X[:,2]+=mk*(Zt-X[:,2]);X=relax(X,mk*.9,8,.5)
 # shoulder: one smooth cap (thin-plate surface, old bumps only weakly followed), then the drawn outline
 X=shoulder(X,T,A,wa,wh)
 X=seat(X,T,A,wa,wl)
 # cavity for shading
 n=normals(X,T);el=np.zeros(N);cn=np.zeros(N);l=np.linalg.norm(X[e[:,0]]-X[e[:,1]],axis=1);np.add.at(el,e[:,0],l);np.add.at(el,e[:,1],l);np.add.at(cn,e[:,0],1);np.add.at(cn,e[:,1],1);el/=cn
 C=((A@X-X)*n).sum(1)/np.maximum(el,1)**2*60
 for _ in range(6):C=.5*C+.5*(A@C)
 C=C*(1-.8*np.exp(-(np.abs(X[:,0])/26)**2-((1979-X[:,1]-545)/45)**2)*(X[:,2]>60))
 a_=np.abs(X[:,0]);y_=1979-X[:,1];C=C+1.0*np.exp(-((y_-942-5*np.sin(a_/45))/6)**2)*sm((a_-8)/14)*sm((150-a_)/70)*(X[:,2]<-20)*(wa<.3)
 return X,T,W,np.clip(C,-1,1),dict(wa=wa,wh=wh,hand=hand)
if __name__=='__main__':
 X,T,W,C,_=run();np.savez('sculpt.npz',X=X,T=T,W=W,C=C,**_);print(len(X),len(T))
