import numpy as np,json,os
from scipy.ndimage import gaussian_filter,gaussian_filter1d as G
d=np.load('sculpt.npz');R=d['X'].copy();T=d['T'];wh=d['wh'];W0=d['W'];C0=d['C'];hand=d['hand'];wa=d['wa'];R[:,1]=1979-R[:,1];T=T[:,::1];ZC=665.
def nrm(P,T):
 f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
 for k in range(3):np.add.at(n,T[:,k],f)
 return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
FC=np.load('face.npz');Fp=FC['P'].copy();Fp[:,1]=1979-Fp[:,1];Ft=FC['T'];Fk=FC['K']
skin=(Fk[Ft[:,0]]==0);R0=np.r_[R,Fp];noear=(np.abs(Fp[:,0])[Ft].max(1)<90)|(Fp[Ft][:,:,2].min(1)>24);HT=np.r_[T[(wh[T]>.4).all(1)],Ft[skin&noear]+len(R)];R_=R;R=R0;hc=np.array([0,158,2.])
a=R[HT[:,0]]-hc;e1=R[HT[:,1]]-R[HT[:,0]];e2=R[HT[:,2]]-R[HT[:,0]]
ear=(np.abs(R[HT].mean(1)[:,0])>86)&(R[HT].mean(1)[:,1]>150);a,e1,e2=a[~ear],e1[~ear],e2[~ear]
def skull(D):
 p=np.cross(D,e2);det=(e1*p).sum(1);inv=1/np.where(np.abs(det)<1e-9,1e-9,det);tv=-a;u=(tv*p).sum(1)*inv;q=np.cross(tv,e1);w=(q@D)*inv;t=(e2*q).sum(1)*inv
 ok=(u>=-1e-3)&(w>=-1e-3)&(u+w<=1+1e-3)&(t>0);return t[ok].max() if ok.any() else np.nan
ax=np.array([0,42,-108.]);ax/=np.linalg.norm(ax);ux=np.array([1.,0,0]);uy=np.cross(ax,ux);uy*=-np.sign(uy[1])
HA,HY=[0,10,22,34,46,57,66,74,80,87,99,107,118,135,160,180],[109,109,112,119,133,152,170,184,184,178,181,206,232,252,264,268]
hl=lambda az:np.interp(az,HA,HY)
NP,NT=240,44;rows=[]
for i in range(NP):
 ph=2*np.pi*i/NP;side=np.cos(ph)*ux+np.sin(ph)*uy
 pts=[];hit=None
 for th in np.linspace(.0,3.13,140):
  D=np.cos(th)*ax+np.sin(th)*side;t=skull(D)
  if np.isnan(t):break
  p=hc+D*t;az=np.degrees(np.arctan2(abs(p[0]),p[2]-hc[2]+1e-6))
  if p[1]>hl(az) and th>.25:break
  pts.append((th,t))
 pts=np.array(pts);tm=pts[-1,0];g=np.linspace(0,tm,NT);r=np.interp(g,pts[:,0],pts[:,1]);rows.append((ph,g,r,tm))
Rr=np.array([r[2] for r in rows]);Rr=gaussian_filter(Rr,(2.5,1.5),mode=('wrap','nearest'));TM=np.array([r[3] for r in rows]);TM=G(TM,2.2,mode='wrap')
V=[];uv=[]
rng=np.random.default_rng(3);CL=22;cw=np.sort((np.arange(CL)+rng.uniform(-.25,.25,CL))/CL)
for i in range(NP):
 ph=2*np.pi*i/NP;side=np.cos(ph)*ux+np.sin(ph)*uy;f=i/NP
 ds=np.abs((f-cw+.5)%1-.5).min()*CL # 0 at groove .. .5
 for j in range(NT):
  s=j/(NT-1);th=s*TM[i];D=np.cos(th)*ax+np.sin(th)*side
  az_=np.degrees(np.arctan2(abs(D[0]),D[2]));vol=np.interp(az_,[0,40,80,120,180],[15,15,13,14,15]);e_=1-s
  thick=vol*(1-np.exp(-e_*9))+.6
  puff=1.3*np.sin(np.pi*np.clip(ds*2,0,1))**.7*np.clip(s*3,0,1)*np.clip(e_*7,0,1);groove=puff-.7*np.exp(-(ds/.07)**2)*np.clip(s*3,0,1)*np.clip(e_*6,0,1)
  V.append(hc+D*(Rr[i,j]+thick+groove));uv.append((f*CL,s,ds+.5*np.clip((s-.70)/.2,0,1)*np.clip((48-az_)/20,0,1)))
V=np.array(V);uv=np.array(uv);t=[]
for i in range(NP):
 for j in range(NT-1):
  A,B=i*NT+j,((i+1)%NP)*NT+j;t+=[(A,B,A+1),(B,B+1,A+1)]
# bun: squashed sphere with spiral grooves
bc=np.array([0,200,ZC-772.]);n0=len(V);bu,bw=90,36;bv=[];buv=[]
for i in range(bu+1):
 for j in range(bw+1):
  ph=2*np.pi*i/bu;th=np.pi*j/bw;sw=(ph/(2*np.pi)*9+1.2*th/np.pi)%1;ds=min(sw,1-sw)
  r=1-.075*np.exp(-(ds/.13)**2)*np.sin(th)**.5-.22*np.exp(-(th/.30)**2)
  D=np.cos(th)*ax*40+np.sin(th)*(np.cos(ph)*ux+np.sin(ph)*uy)*48;bv.append(bc+D*r);buv.append((ph/(2*np.pi)*11+1.5*th/np.pi+40,.35+.5*np.sin(th),ds))
V=np.r_[V,bv];uv=np.r_[uv,buv]
for i in range(bu):
 for j in range(bw):
  A=n0+i*(bw+1)+j;B=A+bw+1;t+=[(A,B,A+1),(B,B+1,A+1)]
t=np.array(t)
# loose wisps: temples and nape (tapered ribbons)
def wisp(pts,w0,seed):
 global V,uv,t
 from scipy.interpolate import CubicSpline
 p=np.array(pts,float);q=CubicSpline(np.linspace(0,1,len(p)),p)(np.linspace(0,1,14));b=len(V);vv=[];uu=[]
 for i,c in enumerate(q):
  s=i/13;tg=q[min(i+1,13)]-q[max(i-1,0)];o=np.array([c[0],0,c[2]-hc[2]]);o/=max(np.linalg.norm(o),1e-6);sd=np.cross(tg,o);sd/=max(np.linalg.norm(sd),1e-6);w=w0*(1-s)**.8*min(1,.35+s*5)+.15
  for k,(a_,r_) in enumerate(((-1,0),(0,.55),(1,0),(0,-.3))):vv.append(c+sd*a_*w+o*r_*w);uu.append((seed+a_*.15,.45+.5*s,.3))
 V=np.r_[V,vv];uv=np.r_[uv,uu]
 for i in range(13):
  for k in range(4):A=b+i*4+k;B=b+i*4+(k+1)%4;t=np.r_[t,[(A,A+4,B),(B,A+4,B+4)]]
WN=len(V)
def conv(P):return np.stack([P[:,0],1979-P[:,1],P[:,2]],1)/1165. # ->m, 1.67m tall
VV=conv(V);n=nrm(VV,t)
c=conv(np.array([hc]))[0]
if ((VV[:NP*NT]-c)*n[:NP*NT]).sum()<0:t[:NP*(NT-1)*2]=t[:NP*(NT-1)*2][:,::-1]
bcc=conv(bc[None])[0]
if ((VV[n0:WN]-bcc)*n[n0:WN]).sum()<0:t[NP*(NT-1)*2:NP*(NT-1)*2+bu*bw*2]=t[NP*(NT-1)*2:NP*(NT-1)*2+bu*bw*2][:,::-1]
n=nrm(VV,t)
# weld normals at bun seam
sd=n[n0:WN].reshape(bu+1,bw+1,3);sd[0]=sd[-1]=(sd[0]+sd[-1])/2;n[n0:WN]=sd.reshape(-1,3)
R=R_.copy()
tri=T;wm=np.clip((wh-.25)/.6,0,1);wm=wm*wm*(3-2*wm);ab=np.abs(R[:,0]);z=R[:,2]
earm=(ab>70)&(R[:,1]>125)&(R[:,1]<222)&(z>-30)&(z<45);R[earm,0]=np.sign(R[earm,0])*(60+(ab[earm]-70)*.03)
fr_=np.clip((z+38)/50,0,1);k=1-wm*(.05+.17*fr_*fr_*(3-2*fr_));C_0=np.array([0,178.,2.]);R=C_0+(R-C_0)*k[:,None]
def hp(P):
 az=np.degrees(np.arctan2(np.abs(P[:,0]),P[:,2]-hc[2]));return np.clip((hl(az)+9-P[:,1])/14,0,1)*(P[:,1]<275)
tint=hp(R)*(wh>.15);ftint=hp(Fp)*(Fk==0)*(1-((np.abs(Fp[:,0])>74)&(Fp[:,1]>168)))
B=conv(R);I=np.argsort(-W0,1)[:,:4];A=np.take_along_axis(W0,I,1);A/=A.sum(1)[:,None]
hv=np.zeros(len(VV))
O=os.environ.get('OUT',os.path.dirname(os.path.abspath(__file__))+'/..');os.makedirs(O,exist_ok=True)
pad=lambda b:b+b'\0'*(-len(b)%4)
fV=conv(Fp);op=Fk[Ft[:,0]]<3;parts=[('fpos',np.round(fV*16000).astype('<i2')),('fuv',np.round(FC['U']*65535).astype('<u2')),('fkind',Fk.astype('u1')),('ftint',np.round(ftint*255).astype('u1')),('fidx',Ft[op].astype('<u2')),('fidx2',Ft[~op].astype('<u2')),('tint',np.round(tint*255).astype('u1')),('pos',np.round(B*16000).astype('<i2')),('wa',np.round(np.clip(wa,0,1)*255).astype('u1')),('wh',np.round(np.clip(wh,0,1)*255).astype('u1')),('cav',np.round(C0*127).astype('i1')),('bone',I.astype('u1')),('wt',np.round(A*255).astype('u1')),('idx',T.astype('<u2')),('hpos',np.round(VV*16000).astype('<i2')),('huv',uv.astype('<f4')),('hidx',t.astype('<u2'))]
blob=b'';mp={}
for n_,x in parts:mp[n_]=[len(blob),int(x.size)];blob+=pad(x.tobytes())
open(O+'/body.bin','wb').write(blob)
# joints follow the deformed surface
from scipy.spatial import cKDTree
f2=np.load('fit2.npz');rg=json.load(open('rig0.json'));kd=cKDTree(f2['v0']);JJ={}
for n_,p in rg['J'].items():
 _,i=kd.query(p,80);X_=np.c_[f2['v0'][i],np.ones(80)];C_,*_=np.linalg.lstsq(X_,f2['X'][i],rcond=None);q=np.r_[p,1]@C_;JJ[n_]=[round(float(c)/1165,4) for c in q]
json.dump({'parts':mp,'joints':JJ},open(O+'/body.json','w'),separators=(',',':'));print(len(blob),'body',len(B),len(T),'hair',len(VV),len(t),'face',len(Ft));import shutil;shutil.copy('face.png',O+'/face.png')
