import numpy as np,json,os,joints
from scipy.ndimage import gaussian_filter,gaussian_filter1d as G
d=np.load('sculpt.npz');R=d['X'].copy();T=d['T'];wh=d['wh'];W0=d['W'];C0=d['C'];hand=d['hand'];wa=d['wa'];R[:,1]=1979-R[:,1];T=T[:,::1];ZC=665.
def top4(W): # four bones per point without a jump where the fifth drops out
 I=np.argsort(-W,1)[:,:5];A=np.take_along_axis(W,I,1);A=np.maximum(A-A[:,4:],0)[:,:4];return I[:,:4],A/A.sum(1)[:,None]
def nrm(P,T):
 f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
 for k in range(3):np.add.at(n,T[:,k],f)
 return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
BY=np.load('one.npz');R=BY['BX'].copy();T=T[~((R[T][:,:,1]<321).all(1)&(wa[T]<.1).all(1)&(np.abs(R[T][:,:,0])<116).all(1))];FC=np.load('face.npz');Fp=FC['P'].copy();Fp[:,1]=1979-Fp[:,1];Ft=FC['T'];Fk=FC['K']
skin=(Fk[Ft[:,0]]==0);R0=np.r_[R,Fp];noear=FC['E'][Ft[:,0]]==0;HT=Ft[skin]+len(R);HT=HT[(R0[HT][:,:,1]<300).all(1)];R_=R;R=R0;hc=np.array([0,158,2.])
a=R[HT[:,0]]-hc;e1=R[HT[:,1]]-R[HT[:,0]];e2=R[HT[:,2]]-R[HT[:,0]]
ear=(np.abs(R[HT].mean(1)[:,0])>77.5)&(R[HT].mean(1)[:,1]>160);a,e1,e2=a[~ear],e1[~ear],e2[~ear]
def skull(D):
 p=np.cross(D,e2);det=(e1*p).sum(1);inv=1/np.where(np.abs(det)<1e-9,1e-9,det);tv=-a;u=(tv*p).sum(1)*inv;q=np.cross(tv,e1);w=(q@D)*inv;t=(e2*q).sum(1)*inv
 ok=(u>=-1e-3)&(w>=-1e-3)&(u+w<=1+1e-3)&(t>0);return t[ok].max() if ok.any() else np.nan
ax=np.array([0,42,-108.]);ax/=np.linalg.norm(ax);ux=np.array([1.,0,0]);uy=np.cross(ax,ux);uy*=-np.sign(uy[1])
HA,HY=[0,10,22,34,46,57,66,74,80,87,99,107,118,135,160,180],[113, 111, 122, 143, 156, 165, 168, 167, 166, 168, 177, 205, 232, 252, 264, 268]
hl=lambda az:np.interp(az,HA,HY)
NP,NT=240,44;rows=[]
for i in range(NP):
 ph=2*np.pi*i/NP;side=np.cos(ph)*ux+np.sin(ph)*uy
 pts=[];hit=None
 for th in np.linspace(.0,3.13,140):
  D=np.cos(th)*ax+np.sin(th)*side;t=skull(D)
  if np.isnan(t):continue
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
  az_=np.degrees(np.arctan2(abs(D[0]),D[2]));vol=np.interp(az_,[0,40,80,120,180],[12,12.5,12,13,13]);e_=1-s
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
# even out the bone weights (uneven ones make hems and folds ripple when bent); fingers and toes stay as they are
from scipy.sparse import csr_matrix as CM,diags as DG
eb=np.unique(np.sort(np.r_[d['T'][:,:2],d['T'][:,1:],d['T'][:,[2,0]]],1),axis=0);uw,iw=np.unique(np.round(d['X'],2),axis=0,return_inverse=True);iw=iw.ravel();eb=iw[eb];eb=eb[eb[:,0]!=eb[:,1]];ll=1/np.maximum(np.linalg.norm(uw[eb[:,0]]-uw[eb[:,1]],axis=1),.5);MB=CM((np.r_[ll,ll],(np.r_[eb[:,0],eb[:,1]],np.r_[eb[:,1],eb[:,0]])),shape=(len(uw),)*2);MB=(DG(1/np.maximum(np.asarray(MB.sum(1)).ravel(),1e-9))@MB).tocsr()
WB=np.zeros((len(uw),W0.shape[1]));WB[iw]=W0;yb=1979-uw[:,1];hx=np.zeros(len(uw));hx[iw]=hand;f1=np.clip((1900-yb)/40,0,1)*np.clip(1-hx*2,0,1);trunk=np.clip((yb-560)/80,0,1)*np.clip((1080-yb)/80,0,1)*(np.abs(uw[:,0])<215)
for i in range(70):WB=WB+(MB@WB-WB)*(f1*(np.where(i<14,.6,0)+trunk*(i>=14)*.6))[:,None]
# hips and waist: a round Gaussian blur over the surface itself (independent of the mesh lines)
nu=np.zeros((len(uw),3));tq=iw[d['T']];fq=np.cross(uw[tq[:,1]]-uw[tq[:,0]],uw[tq[:,2]]-uw[tq[:,0]]);ar=np.zeros(len(uw))
for k_ in range(3):np.add.at(nu,tq[:,k_],fq);np.add.at(ar,tq[:,k_],np.linalg.norm(fq,axis=1))
nu/=np.maximum(np.linalg.norm(nu,axis=1),1e-9)[:,None];from scipy.spatial import cKDTree as KD_
zi=np.flatnonzero((yb>640)&(yb<1120)&(np.abs(uw[:,0])<215)&(hx<.1));kt=KD_(uw[zi])
for rep in range(2):
 WN_=WB.copy()
 for sg_ in (0,):
  nb=kt.query_ball_point(uw[zi],62)
  for i_,l_ in zip(zi,nb):
   j_=zi[l_];w_=ar[j_]*np.exp(-((uw[j_]-uw[i_])**2).sum(1)/(2*24.**2))*np.clip(nu[j_]@nu[i_]+.1,0,1);s_=uw[i_,0]*uw[j_,0];w_=w_*np.where((yb[i_]>905)&(s_<0),0,1);WN_[i_]=(WB[j_]*w_[:,None]).sum(0)/w_.sum()
 m_=np.clip((yb-660)/70,0,1)*np.clip((1100-yb)/80,0,1)*(hx<.1)*(np.abs(uw[:,0])<215);WB=WB+(WN_-WB)*m_[:,None]
W0=WB[iw];W0/=W0.sum(1)[:,None]
# neck: one weight field that depends on the position only, used by the body and by the one-piece head alike, so the joint between them never opens
bn_=json.load(open('rig0.json'))['names'];hi=bn_.index('head')
nz=np.flatnonzero((R_[:,1]<470)&(wa<.35));kn=KD_(R_[nz]);WN0=W0.copy()
def field(P):
 o=np.zeros((len(P),W0.shape[1]))
 for s_ in range(0,len(P),4000):
  dk,ik=kn.query(P[s_:s_+4000],60);w_=np.exp(-dk**2/(2*12.**2))+1e-9;w_/=w_.sum(1)[:,None];o[s_:s_+4000]=(WN0[nz[ik]]*w_[...,None]).sum(1)
 ln=np.interp(P[:,2],[-60,-20,10,30,52,66,90],[222,232,244,256,272,290,304]);q=np.clip((ln+38-P[:,1])/38,0,1);q=q*q*(3-2*q);o*=(1-q)[:,None];o[:,hi]+=q;return o/o.sum(1)[:,None]
FW=field(Fp);rg_=Fk>0;FW[rg_]=0;FW[rg_,hi]=1;FI,FA=top4(FW)
i_=np.flatnonzero((R_[:,1]<420)&(wa<.1)&(np.abs(R_[:,0])<125));t_=np.clip((420-R_[i_,1])/50,0,1)*np.clip((125-np.abs(R_[i_,0]))/25,0,1);W0[i_]=W0[i_]*(1-t_)[:,None]+field(R_[i_])*t_[:,None]
R=R_.copy()
_t=np.clip((R[:,1]-328)/50,0,1);C0=C0*np.where((wa<.1)&(np.abs(R[:,0])<115),_t*_t*(3-2*_t),1)
tri=T;wm=np.clip((wh-.25)/.6,0,1);wm=wm*wm*(3-2*wm);ab=np.abs(R[:,0]);z=R[:,2]
earm=(ab>70)&(R[:,1]>125)&(R[:,1]<222)&(z>-30)&(z<45);pass
fr_=np.clip((z+38)/50,0,1);k=1-wm*0;C_0=np.array([0,178.,2.]);R=C_0+(R-C_0)*k[:,None]
def hp(P):
 az=np.degrees(np.arctan2(np.abs(P[:,0]),P[:,2]-hc[2]));return np.clip((hl(az)+9-P[:,1])/14,0,1)*(P[:,1]<275)
tint=hp(R)*(wh>.15);ftint=(Fk==0)*(1.-FC['E'])
# ---- arms: weights laid out from the anatomy instead of the stock rig. The torso side stays with the ribs right up to the armpit; twist is spread along the upper arm and forearm
bn_=bn_+['upperarm_tw_l','upperarm_tw_r','lowerarm_tw_l','lowerarm_tw_r'];JR=joints.fit();W0=np.c_[W0,np.zeros((len(W0),4))]
M_=conv(R_);ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
for sd_,sg_ in(('_l',1),('_r',-1)):
 ix=lambda k:bn_.index(k+sd_);S_,E_,H_=[np.array(JR[k+sd_]) for k in('upperarm','lowerarm','hand')];x=M_[:,0]*sg_;y=M_[:,1];z=M_[:,2];on=x>0
 L1_=np.linalg.norm(E_-S_);L2_=np.linalg.norm(H_-E_);ax_=(H_-S_)/np.linalg.norm(H_-S_);s_=(M_-S_)@ax_
 xb=np.where(y<1.265,.127+(1.265-y)*.55,np.interp(y,[1.265,1.385],[.127,.106]));wd=np.interp(y,[1.24,1.265,1.30,1.345,1.40],[.007,.009,.019,.032,.040])+.008*ss((np.abs(z-.005)-.035)/.03)
 aw=ss((x-xb+wd)/(2.4*wd))*on;aw=np.where(s_>.085,np.where(x>xb,1,aw),aw)
 arm_=['upperarm','lowerarm','hand']+[f+'_0%d'%q for f in('index','middle','ring','pinky','thumb') for q in(1,2,3)];ai=[ix(k) for k in arm_];hi_=ai[2:]
 hw=W0[:,hi_].sum(1);tot=W0.sum(1);oth=[q for q in range(W0.shape[1]) if q not in ai];rest_=W0[:,oth].copy();rs=rest_.sum(1)
 fb=np.zeros(W0.shape[1]);fb[ix('clavicle')]=.5;fb[bn_.index('spine_03')]=.5;f_=ss((.12-rs)/.12)[:,None];rest_=rest_/np.maximum(rs,1e-6)[:,None]*(1-f_)+fb[oth]*f_
 fa_=(H_-E_)/np.linalg.norm(H_-E_);ff_=np.array([.12*sg_,0,1.]);ff_-=ff_@fa_*fa_;ff_/=np.linalg.norm(ff_);pb_=ss((-((M_-E_)@ff_)-.002)/.020);ww_=.050-.020*pb_;el=ss((s_-(L1_+.001-.021*pb_)+ww_/2)/ww_);tu=ss((s_-.045)/(L1_-.065));tl=ss((s_-L1_-.025)/(L2_-.045));A_=np.zeros_like(W0);hk=np.clip(hw/np.maximum(tot,1e-6),0,1)
 A_[:,ix('upperarm')]=(1-el)*(1-tu);A_[:,ix('upperarm_tw')]=(1-el)*tu;A_[:,ix('lowerarm')]=el*(1-tl);A_[:,ix('lowerarm_tw')]=el*tl;A_*=(1-hk)[:,None];A_[:,hi_]=W0[:,hi_]/np.maximum(hw,1e-6)[:,None]*hk[:,None]
 N_=A_*aw[:,None];N_[:,oth]+=rest_*(1-aw)[:,None];W0=np.where(on[:,None],N_,W0)
W0/=W0.sum(1)[:,None];JX={'upperarm_tw_l':JR['upperarm_l'],'upperarm_tw_r':JR['upperarm_r'],'lowerarm_tw_l':JR['lowerarm_l'],'lowerarm_tw_r':JR['lowerarm_r']}
# upper chest: calm the small ridges between neck and bust (normals showed them as sinews)
mc=np.clip((R[:,1]-335)/30,0,1)*np.clip((500-R[:,1])/50,0,1)*np.clip((R[:,2]-0)/25,0,1)*np.clip((115-np.abs(R[:,0]))/30,0,1)*(wa<.3)
uc,ic=np.unique(np.round(R,2),axis=0,return_inverse=True);ic=ic.ravel();ec=np.unique(np.sort(ic[np.r_[T[:,:2],T[:,1:],T[:,[2,0]]]],1),axis=0);ec=ec[ec[:,0]!=ec[:,1]];MC=CM((np.ones(2*len(ec)),(np.r_[ec[:,0],ec[:,1]],np.r_[ec[:,1],ec[:,0]])),shape=(len(uc),)*2);MC=(DG(1/np.maximum(np.asarray(MC.sum(1)).ravel(),1))@MC).tocsr();mu=np.zeros(len(uc));mu[ic]=mc
for _ in range(45):uc=uc+(MC@uc-uc)*mu[:,None]*.6;uc=uc-(MC@uc-uc)*mu[:,None]*.52
R=np.where(mc[:,None]>0,uc[ic],R);C0=C0*(1-.8*mc)
# elbow relief: tip of the ulna at the back, the small bone on the inner side, a fainter one outside, a shallow dip either side of the tip
ny=nrm(R,T);M_=conv(R)
for sd_,sg_ in(('_l',1),('_r',-1)):
 E_,H_,S_=[np.array(JR[k+sd_]) for k in('lowerarm','hand','upperarm')];fa_=(H_-E_)/np.linalg.norm(H_-E_);ff_=np.array([.12*sg_,0,1.]);ff_-=ff_@fa_*fa_;ff_/=np.linalg.norm(ff_);ll_=np.cross(fa_,ff_)*sg_;q_=M_-E_;u_=np.stack([q_@fa_,q_@ff_,q_@ll_],1)
 b_=lambda c,r,h:h*np.exp(-(((u_-np.array(c))/np.array(r))**2).sum(1))
 dz=b_((-.012,-.026,.004),(.013,.016,.0095),.0030)+b_((-.016,-.006,.031),(.012,.012,.012),.0026)+b_((-.010,-.004,-.024),(.012,.012,.012),.0012)-b_((-.010,-.020,.020),(.014,.012,.007),.0016)-b_((-.008,-.022,-.012),(.014,.012,.007),.0014)
 R=R+np.array([1,-1,1])*0+ny*(dz*1165)[:,None]
ELB=[np.array(JR['lowerarm'+k]) for k in('_l','_r')]
# finer, rounded triangles where hems run and joints fold (waist to hip, bust, knees): edges split at the middle, pushed out to the curve
ny=nrm(R,T);rg=((((R[:,1]>452)&(R[:,1]<622))|((R[:,1]>768)&(R[:,1]<992)))&(hand<.1)&((wa<.25)|(R[:,1]<560))).astype(bool)|(np.minimum(*[np.linalg.norm(conv(R)-e_,axis=1) for e_ in ELB])<.060)
es=np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1);eu,ei=np.unique(es,axis=0,return_inverse=True);ei=ei.ravel().reshape(3,-1).T;sp=rg[eu].all(1);nid=np.full(len(eu),-1);nid[sp]=len(R)+np.arange(sp.sum());e0,e1=eu[sp].T
mp_=(R[e0]+R[e1])/2;pj=lambda p,a:p-((p-R[a])*ny[a]).sum(1)[:,None]*ny[a];mp_=mp_*.25+(pj(mp_,e0)+pj(mp_,e1))/2*.75
av=lambda q:np.concatenate([q,(q[e0]+q[e1])/2]);R=np.r_[R,mp_];W0,tint,wa,wh,C0=[av(q) for q in(W0,tint,wa,wh,C0)]
NT_=[]
for (a_,b_,c_),e_ in zip(T,nid[ei]):
 ab_,bc_,ca_=e_;n_=(e_>=0).sum()
 if n_==0:NT_.append((a_,b_,c_));continue
 if n_==3:NT_+=[(a_,ab_,ca_),(ab_,b_,bc_),(ca_,bc_,c_),(ab_,bc_,ca_)];continue
 v_=[a_,b_,c_];m_=[ab_,bc_,ca_]
 if n_==1:
  k_=int(np.argmax(e_>=0));v_=v_[k_:]+v_[:k_];NT_+=[(v_[0],m_[k_],v_[2]),(m_[k_],v_[1],v_[2])]
 else:
  k_=int(np.argmin(e_));v_=v_[k_:]+v_[:k_];m_=m_[k_:]+m_[:k_];NT_+=[(m_[1],v_[2],m_[2]),(v_[0],v_[1],m_[1]),(v_[0],m_[1],m_[2])]
T=np.array(NT_)
B=conv(R);I,A=top4(W0)
hv=np.zeros(len(VV))
O=os.environ.get('OUT',os.path.dirname(os.path.abspath(__file__))+'/..');os.makedirs(O,exist_ok=True)
pad=lambda b:b+b'\0'*(-len(b)%4)
fV=conv(Fp);op=Fk[Ft[:,0]]<3;parts=[('fpos',np.round(fV*16000).astype('<i2')),('fuv',np.round(FC['U']*65535).astype('<u2')),('fkind',Fk.astype('u1')),('ftint',np.round(ftint*255).astype('u1')),('fcav',np.round(FC['C']*127).astype('i1')),('fbone',FI.astype('u1')),('fwt',np.round(FA*255).astype('u1')),('fidx',Ft[op].astype('<u2')),('fidx2',Ft[~op].astype('<u2')),('tint',np.round(tint*255).astype('u1')),('pos',np.round(B*16000).astype('<i2')),('wa',np.round(np.clip(wa,0,1)*255).astype('u1')),('wh',np.round(np.clip(wh,0,1)*255).astype('u1')),('cav',np.round(C0*127).astype('i1')),('bone',I.astype('u1')),('wt',np.round(A*255).astype('u1')),('idx',T.astype('<u2')),('hpos',np.round(VV*16000).astype('<i2')),('huv',uv.astype('<f4')),('hidx',t.astype('<u2'))]
blob=b'';mp={}
for n_,x in parts:mp[n_]=[len(blob),int(x.size)];blob+=pad(x.tobytes())
open(O+'/body.bin','wb').write(blob)
# joints follow the deformed surface
import joints
JJ=joints.fit();JJ.update(JX);JJ.update({str(k):[round(float(c)/1165,4) for c in v_] for k,v_ in zip(d['Jk'],d['Jv'])})
json.dump({'parts':mp,'bones':bn_,'joints':JJ},open(O+'/body.json','w'),separators=(',',':'));print(len(blob),'body',len(B),len(T),'hair',len(VV),len(t),'face',len(Ft));import shutil;shutil.copy('face.png',O+'/face.png')
