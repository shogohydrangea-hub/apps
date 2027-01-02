import numpy as np,json
d=np.load('fit.npz');R=d['R'];T=d['T'];wh=d['wh'];ZC=665.
def nrm(P,T):
 f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
 for k in range(3):np.add.at(n,T[:,k],f)
 return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
HT=T[(wh[T]>.5).all(1)];hc=np.array([0,158,-2.])
a=R[HT[:,0]]-hc;e1=R[HT[:,1]]-R[HT[:,0]];e2=R[HT[:,2]]-R[HT[:,0]]
def cast(D):
 p=np.cross(D,e2);det=(e1*p).sum(1);inv=1/np.where(np.abs(det)<1e-9,1e-9,det);tv=-a;u=(tv*p).sum(1)*inv;q=np.cross(tv,e1);w=(q@D)*inv;t=(e2*q).sum(1)*inv
 ok=(u>=-1e-4)&(w>=-1e-4)&(u+w<=1+1e-4)&(t>0);return t[ok].max() if ok.any() else np.nan
ax=np.array([0,42,-108.]);ax/=np.linalg.norm(ax);ux=np.array([1.,0,0]);uy=np.cross(ax,ux);uy*=-np.sign(uy[1]) # up (y px negative)
# hairline height(px) by azimuth from front (deg)
hl=lambda az:np.interp(az,[0,18,35,50,64,78,95,110,125,145,180],[106,108,117,138,168,186,184,208,238,258,265])
NP,NT=192,44;rows=[]
def skull(D):
 t=cast(D);return t
for i in range(NP):
 ph=2*np.pi*i/NP;side=np.cos(ph)*ux+np.sin(ph)*uy
 pts=[];hit=None
 for th in np.linspace(.0,2.9,88):
  D=np.cos(th)*ax+np.sin(th)*side;t=skull(D)
  if np.isnan(t):break
  p=hc+D*t;az=np.degrees(np.arctan2(abs(p[0]),p[2]-hc[2]+1e-6))
  if p[1]>hl(az) and th>.25:break
  pts.append((th,t))
 pts=np.array(pts);tm=pts[-1,0];g=np.linspace(0,tm,NT);r=np.interp(g,pts[:,0],pts[:,1]);rows.append((ph,g,r,tm))
from scipy.ndimage import gaussian_filter
Rr=np.array([r[2] for r in rows]);Rr=gaussian_filter(Rr,(2.5,1.5),mode=('wrap','nearest'));TM=np.array([r[3] for r in rows]);from scipy.ndimage import gaussian_filter1d as G;TM=G(TM,3.,mode='wrap')
V=[];uv=[]
rng=np.random.default_rng(3);CL=34;cw=np.sort((np.arange(CL)+rng.uniform(-.25,.25,CL))/CL)
for i in range(NP):
 ph=2*np.pi*i/NP;side=np.cos(ph)*ux+np.sin(ph)*uy;f=i/NP
 ds=np.abs((f-cw+.5)%1-.5).min()*CL # 0 at groove .. .5
 for j in range(NT):
  s=j/(NT-1);th=s*TM[i];D=np.cos(th)*ax+np.sin(th)*side
  thick=20*np.sin(np.pi*min(1,(1-s)*1.5)/2)**.6+1.5
  groove=-3.4*np.exp(-(ds/.11)**2)*np.clip(s*3,0,1)
  V.append(hc+D*(Rr[i,j]+thick+groove));uv.append((f*CL,s,ds))
V=np.array(V);uv=np.array(uv);t=[]
for i in range(NP):
 for j in range(NT-1):
  A,B=i*NT+j,((i+1)%NP)*NT+j;t+=[(A,B,A+1),(B,B+1,A+1)]
# bun: squashed sphere with spiral grooves
bc=np.array([0,200,ZC-772.]);n0=len(V);bu,bw=72,40;bv=[];buv=[]
for i in range(bu+1):
 for j in range(bw+1):
  ph=2*np.pi*i/bu;th=np.pi*j/bw;sw=(ph/(2*np.pi)*11+1.5*th/np.pi)%1;ds=min(sw,1-sw)
  r=1-.075*np.exp(-(ds/.13)**2)*np.sin(th)**.5-.22*np.exp(-(th/.30)**2)
  D=np.cos(th)*ax*40+np.sin(th)*(np.cos(ph)*ux+np.sin(ph)*uy)*48;bv.append(bc+D*r);buv.append((ph/(2*np.pi)*11+1.5*th/np.pi+40,.35+.5*np.sin(th),ds))
V=np.r_[V,bv];uv=np.r_[uv,buv]
for i in range(bu):
 for j in range(bw):
  A=n0+i*(bw+1)+j;B=A+bw+1;t+=[(A,B,A+1),(B,B+1,A+1)]
t=np.array(t)
def conv(P):return np.stack([P[:,0],1979-P[:,1],P[:,2]],1)/1165. # ->m, 1.67m tall
VV=conv(V);n=nrm(VV,t)
c=conv(np.array([hc]))[0]
if ((VV[:NP*NT]-c)*n[:NP*NT]).sum()<0:t[:NP*(NT-1)*2]=t[:NP*(NT-1)*2][:,::-1]
bcc=conv(bc[None])[0]
if ((VV[n0:]-bcc)*n[n0:]).sum()<0:t[NP*(NT-1)*2:]=t[NP*(NT-1)*2:][:,::-1]
n=nrm(VV,t)
# weld normals at bun seam
sd=n[n0:].reshape(bu+1,bw+1,3);sd[0]=sd[-1]=(sd[0]+sd[-1])/2;n[n0:]=sd.reshape(-1,3)
# one curved (PN) subdivision outside head/hands so that outlines stay round
hand=d['W'][:,[i for i,n in enumerate(json.load(open('joints.json'))['names']) if n.startswith(('hand','thumb','index','middle','ring','pinky'))]].sum(1)
sel=(wh<.35)&(hand<.4)&(R[:,1]<1900);bn0=nrm(R,T);ed={};P2=list(R);W2=list(d['W']);a2=list(d['wa']);h2=list(wh);V0=R
def mid(a,b):
 if not(sel[a] and sel[b]):return None
 k=(min(a,b),max(a,b))
 if k not in ed:
  a,b=k;e=R[b]-R[a];s=1 if True else 0
  p=(R[a]+R[b])/2-(e@bn0[a])*bn0[a]/8+(e@bn0[b])*bn0[b]/8
  ed[k]=len(P2);P2.append(p);W2.append((d['W'][a]+d['W'][b])/2);a2.append((d['wa'][a]+d['wa'][b])/2);h2.append((wh[a]+wh[b])/2)
 return ed[k]
T2=[]
for a,b,c in T:
 x,y,z=mid(a,b),mid(b,c),mid(c,a);k=sum(q is not None for q in(x,y,z))
 if k==3:T2+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
 elif k==0:T2.append((a,b,c))
 elif k==1:
  if x is not None:T2+=[(a,x,c),(x,b,c)]
  elif y is not None:T2+=[(a,b,y),(a,y,c)]
  else:T2+=[(a,b,z),(z,b,c)]
 else:
  raise SystemExit('k2')
R=np.array(P2);T=np.array(T2);WW=np.array(W2);wa2=np.clip(np.array(a2),0,1);wh=np.clip(np.array(h2),0,1)
B=conv(R);bn=nrm(B,T)
print('body outward',((B-B.mean(0))*bn).sum())
W=WW;I=np.argsort(-W,1)[:,:4];A=np.take_along_axis(W,I,1);A/=A.sum(1)[:,None]
i8=lambda n:np.round(n*127).astype('i1')
blob=b''.join([np.round(B*16000).astype('<i2').tobytes(),np.round(wa2*255).astype('u1').tobytes(),np.round(wh*255).astype('u1').tobytes(),I.astype('u1').tobytes(),np.round(A*255).astype('u1').tobytes(),T.astype('<u2').tobytes(),np.round(VV*16000).astype('<i2').tobytes(),uv.astype('<f4').tobytes() if len(VV)%2==0 else b'\0\0'+uv.astype('<f4').tobytes(),t.astype('<u2').tobytes()])
import os;O=os.path.dirname(os.path.abspath(__file__))+'/..';open(O+'/body.bin','wb').write(blob)
j=json.load(open('joints.json'));JJ=conv(np.array(list(j['J'].values())))
json.dump({'n':len(B),'t':len(T),'hn':len(VV),'ht':len(t),'joints':dict(zip(j['J'],JJ.round(4).tolist()))},open(O+'/body.json','w'),separators=(',',':'))
print(len(blob),len(B),len(T),len(VV),len(t))
