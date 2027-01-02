import numpy as np,json,sys,os
from fit2 import normals,sm
from scipy.sparse import csr_matrix,diags
BX,BY=67.,521.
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
 I_=np.flatnonzero(rg);O_=np.flatnonzero(~rg);Lg=(identity(N)-A).tocsr();L2=(Lg.T@Lg).tocsr();X[I_]=splu(L2[I_][:,I_].tocsc()).solve(-(L2[I_][:,O_]@X[O_]));print('rib z',[(int(q),round(float(np.median(X[(ab<12)&(np.abs(yy-q)<8)&(X[:,2]>40),2])),1)) for q in(440,480,520,560,600)])
 ab=np.abs(X[:,0]);yy=1979-X[:,1]
 X[:,2]-=19*rg*np.sin(np.pi*np.clip((yy-436)/164,0,1))**2*np.cos(np.pi/2*np.clip(ab/122,0,1))**1.2
 u=(ab-BX)/np.where(ab>BX,66.,68.);w=(yy-BY)/np.where(yy>BY,54.,98.);r=np.hypot(u,w);fm=np.clip(1-r**2.0,0,1)**1.15*np.where(yy<BY,1-.10*np.clip(-w,0,1),1.)
 ax_=f_=rg*fm;k=np.argmin(np.hypot(ab-BX,yy-BY));hz=163.5-X[k,2];X[:,2]+=hz*ax_;X[:,0]+=np.sign(X[:,0])*5*ax_;X[:,1]-=5*ax_*sm((yy-BY+55)/70)
 X=relax(X,rg*.8,10,.5);mz=X[rg,2].max();X[:,2]+=(163.5-mz)*rg*np.clip(1-r,0,1)**.5*sm((1-r)*2);X=relax(X,rg*.8,5,.5)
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
 q,t,_=line([(20,373),(55,366),(92,357),(122,356)]);f=fr*(wa<.8)*(z>10);D+=4.2*g(q,6)*f;q2,_,_=line([(30,357),(70,350),(100,343)]);D-=3.2*g(q2,9)*f*(wh<.4);D-=3*g(np.hypot(ax/9,(y-366)/9),1)*fr
 # neck: sternomastoid
 q,t,_=line([(40,268),(28,315),(12,362)]);D+=.7*g(q,9)*fr*(y>285)*(wh<.7)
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
 hol=sm((y-1715)/60)*sm((1893-y)/25)*(z<-12)*(z>-62);D-=7.5*hol*g(z+40,13)*sm(np.abs(nx)*1.8)*(wl>.5)
 D+=7.5*g(np.hypot(y-1874,z+14),15)*out*(wl>.5);D+=7.5*g(np.hypot(y-1860,z+4),15)*inn*(wl>.5);D-=2.5*g(np.hypot(y-1899,z+12),10)*(out+inn)*(wl>.5)
 # elbow
 f=bk*(wa>.5);D+=5.2*g(np.hypot(ax-284,y-627),11)*f;D-=4.2*g(np.hypot((ax-268),(y-643)),11)*f;D-=3*g(np.hypot(ax-302,y-620),10)*f
 q,_,_=line([(270,652),(300,628)]);D-=2.6*g(q,7)*fr*(wa>.5)
 # wrist: ulna head, tendon hollow
 D+=3.4*g(np.hypot(ax-436,y-826),9)*bk*(wa>.5)
 D*=1-.75*np.exp(-(ax/24)**2-((y-925)/32)**2)*(fr>.2)
 X=X+n*D[:,None];X=relax(X,(np.abs(D)>.3)*.7*(hand<.5),4,.45);X[:,1]=np.maximum(X[:,1],0)
 cr=np.exp(-(np.abs(X[:,0])/30)**2-((1979-X[:,1]-912)/34)**2)*(X[:,2]>20);X=relax(X,cr,40,.5)
 # cavity for shading
 n=normals(X,T);el=np.zeros(N);cn=np.zeros(N);l=np.linalg.norm(X[e[:,0]]-X[e[:,1]],axis=1);np.add.at(el,e[:,0],l);np.add.at(el,e[:,1],l);np.add.at(cn,e[:,0],1);np.add.at(cn,e[:,1],1);el/=cn
 C=((A@X-X)*n).sum(1)/np.maximum(el,1)**2*60
 for _ in range(6):C=.5*C+.5*(A@C)
 C=C*(1-.8*np.exp(-(np.abs(X[:,0])/26)**2-((1979-X[:,1]-545)/45)**2)*(X[:,2]>60))
 return X,T,W,np.clip(C,-1,1),dict(wa=wa,wh=wh,hand=hand)
if __name__=='__main__':
 X,T,W,C,_=run();np.savez('sculpt.npz',X=X,T=T,W=W,C=C,**_);print(len(X),len(T))
