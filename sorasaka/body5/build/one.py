# one continuous skin: v7's own face + its ear, moved onto the Gemini lines, and a neck/skull that flows out of them
import numpy as np,pymeshlab as ml,fast_simplification as fs
from scipy.interpolate import RBFInterpolator,PchipInterpolator as PC
from scipy.spatial import cKDTree as KD
from target import EYE_UP,EYE_LO
from matplotlib.path import Path
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
d=np.load('face_open.npz');P,K,T,E,U,C=[d[k] for k in 'PKTEUC'];P=P.copy();P[:,1]=1979-P[:,1] # y down
def nrm(P,T):
 f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
 for k in range(3):np.add.at(n,T[:,k],f)
 return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
# ---- where the lines have to go (x, y, z)
MV=[((0,273,115),(0,271.3,115)),((0,281,113.8),(0,277.3,113.6)),((0,288,112.6),(0,283.3,111.8)),((0,295,108),(0,289,107)),((0,297.4,102),(0,290.6,100.5)),((0,295,80),(0,287.5,80)),((0,290,58),(0,283,62)),
((14.5,286.3,108.5),(13.2,281,108)),((15.5,292.6,101),(13.6,286.2,101)),((25.5,286.5,78),(25,280.5,80)),((35,279,62),(35.5,273.3,68)),((45,270,49),(45,264,59)),((53.5,261,37.5),(52,254.5,50)),((61,250.5,28.5),(57,244.5,41)),((67.5,238,22),(61,233.5,32)),
((66,240,46),(68.3,236.5,53)),((58,254,54),(61.3,249.5,62)),((46.7,268,66),(49.8,263.5,72)),((36.7,276.5,79),(39.3,272.8,81)),((27.5,284,92),(27.8,279.8,92.5)),
((56,249,23),(50,239.5,37)),((49,258.5,31),(45,248.5,43)),((41.5,268,43),(39,258,52)),((32.5,277.5,56),(31,267.5,61)),
((69.5,233,46),(71.5,231,52)),((72.5,221,50),(74,220,54)),((75.6,200,48),(75,200,49)),((79.5,182,9),(74.5,182,15)),((77.5,201,11),(70,200.5,20)),((74.5,217,14),(65,216,26)),((67.5,231,16),(60.5,227.5,28))]
fix=[(0,132,130),(0,151,132.3),(0,181,126.8),(0,203,128),(0,223.5,142.6),(0,242,129),(0,253,128.8),(0,264,123.4),(39,172,112),(39,193,108),(62,190,90),(16,193,112),(39,212,105),(58,205,82),(27,255,110),(40,240,97),(20,238,115),(17,270.5,110),(55,165,92),(25,160,122)]
MV+=[((0,54,58),(0,57,52)),((0,85,105),(0,88,99.5))];S=[a for a,b in MV]+fix;D=[b for a,b in MV]+fix
fs_=(K==0)&(E==0);FP=P[fs_]
# forehead: the swell beside the brow goes back (the green line): nothing at the brow, most at the hairline
for y,dp in((158,0),(145,3.2),(132,6.5),(118,9.5),(100,11)):
 for az in(0,16,32,48,64):
  a=np.radians(az);q=FP[(np.abs(FP[:,1]-y)<3)&(np.abs(np.arctan2(FP[:,0],FP[:,2]-20)-a)<.05)]
  if len(q):c=q.mean(0);S.append(tuple(c));g=(dp*(1 if az>40 else .7 if az>20 else .4) if az>20 or y<125 else 0)*(.8 if az>60 else 1);D.append(tuple(c-np.array([np.sin(a),0,np.cos(a)])*g))
S=np.array(S,float);D=np.array(D,float);m=S[:,0]>0;S=np.r_[S,S[m]*[-1,1,1]];D=np.r_[D,D[m]*[-1,1,1]]
rb=RBFInterpolator(S,D-S,kernel='thin_plate_spline',smoothing=6.,degree=1)
Q=P.copy();nf=E==0;Q[nf]+=rb(P[nf])
eye=(K>=2)&(K<=5);Q[eye]=P[eye]+ (rb(P[eye]))
fT=T[fs_[T].all(1)];exec(open('sil.py').read())
e=E>0;sg=np.sign(P[:,0]);r=(P[e]*np.c_[sg[e],np.ones(e.sum()),np.ones(e.sum())]-[72,236,13])*1.07;rot=lambda w_:np.c_[r[:,0]*np.cos(w_)-r[:,2]*np.sin(w_),r[:,1],r[:,2]*np.cos(w_)+r[:,0]*np.sin(w_)];r0=rot(.20);r=rot(-.11);z0,z1=np.percentile(r0[:,2],[1,99]);q0,q1=np.percentile(r[:,2],[1,99]);r[:,2]=z0+(r[:,2]-q0)*(z1-z0)/(q1-q0);
hh=(r[:,1].max()-r[:,1])/(r[:,1].max()-r[:,1].min());zf=np.median(r[(hh<.2)&(hh>.08)&(np.abs(r[:,0])<6),2].max() if 1 else 0);hb=np.linspace(0,1,21);cur=np.array([zf-r[np.abs(hh-q)<.035,2].min() for q in hb]);tg=.77*np.interp(hb,[0,.05,.16,.29,.51,.73,.9,1],[12,18,28,37,40,42.4,38.6,27])-7*hb;print('ear rear cur',cur.round(1)[::3],'want',tg.round(1)[::3]);ff=np.clip(tg/np.maximum(cur,3),.8,1.7);ff=np.convolve(np.pad(ff,2,mode='edge'),np.ones(5)/5,'valid');r[:,2]=np.where(r[:,2]<zf,zf+(r[:,2]-zf)*np.interp(hh,hb,ff),r[:,2]);
h_=np.clip(-r[:,1]/62,-.1,1.15);r[:,2]-=2.5+7.*h_;r[:,1]-=2.5*(1-np.clip(h_,0,1));r[:,1]+=4*np.clip((r[:,2]+7*h_-2)/8,0,1)*sm((h_-.45)/.4);r+=[66.3,234.5,24];Q[e]=r*np.c_[sg[e],np.ones(e.sum()),np.ones(e.sum())]
eT0=T[e[T].all(1)];ee=np.unique(np.sort(np.r_[eT0[:,:2],eT0[:,1:],eT0[:,[2,0]]],1),axis=0);AE=csr_matrix((np.ones(2*len(ee)),(np.r_[ee[:,0],ee[:,1]],np.r_[ee[:,1],ee[:,0]])),shape=(len(Q),)*2);dE=np.asarray(AE.sum(1)).ravel();AE=(diags(1/np.maximum(dE,1))@AE).tocsr();wE=(e&(dE>3))[:,None]
for _ in range(45):Q=Q+(AE@Q-Q)*wE*.5;Q=Q-(AE@Q-Q)*wE*.52
Y0=[60,225,240,255,275,295,318,343,365];HW0=PC(Y0,[40,58,50.5,44.5,42.3,42.3,45.5,63,100]);BK0=PC(Y0,[-62,-50,-33,-23.5,-21.5,-25,-32.5,-42,-50]);FRT0=PC(Y0,[40,50,54,57,59,50,46.6,44.8,44])
NY=[225,250,278,300,320,343,365];from scipy.interpolate import CubicSpline as CS_;hwn=CS_(NY,[57,46.3,42.3,42.8,47.2,62.5,98]);bkn=CS_([225,250,275,300,330,365],[-46,-27,-21.3,-25.3,-37,-52])
mixn=lambda f,g:(lambda y:np.where(np.asarray(y)>235,g(np.clip(y,225,365)),f(np.minimum(y,240))))
# ---- oriented samples
rng=np.random.default_rng(1)
def samp(P,T,n):
 N=nrm(P,T);a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1);k=rng.choice(len(T),n,p=a/a.sum());r=np.sqrt(rng.random(n));s=rng.random(n);w=np.c_[1-r,r*(1-s),r*s];return (P[T[k]]*w[...,None]).sum(1),(N[T[k]]*w[...,None]).sum(1)
fT=T[fs_[T].all(1)];eT=T[e[T].all(1)]
n=nrm(Q,fT);flip=(n[fs_&(Q[:,2]>90),2].mean()<0)
if flip:fT=fT[:,::-1]
n=nrm(Q,eT);w=e&(np.abs(Q[:,0])>82)
if (n[w,0]*np.sign(Q[w,0])).mean()<0:eT=eT[:,::-1]
fp,fn=samp(Q,fT,160000);ep,en=samp(Q,eT,90000)
k=~((np.abs(fp[:,0])>56)&(fp[:,2]<np.interp(fp[:,1],[170,200,230,250],[20,26,35,36])+4)) # leave room round the ear root
fp,fn=fp[k],fn[k]
HW0=hwn2=lambda y:hwn(np.clip(y,225,365));BK0=lambda y:bkn(np.clip(y,225,365));zc_=(FRT0(fp[:,1])+BK0(fp[:,1]))/2;rn=np.hypot(fp[:,0]/HW0(fp[:,1]),(fp[:,2]-zc_)/((FRT0(fp[:,1])-BK0(fp[:,1]))/2));k=~((fp[:,1]>np.interp(np.abs(fp[:,0]),[0,40,60],[272,258,236]))&(rn<1.28));fp,fn=fp[k],fn[k]
base=np.interp(ep[:,1],[172,200,215,232],[75,70.5,67,62.5]);k=np.abs(ep[:,0])>base+np.where(ep[:,2]>16,1.5,2.5);ep,en=ep[k],en[k]
# neck and back of the skull as plain sections: half width, front z, back z over y
Y=[60,80,110,150,185,205,225,240,255,275,295,318,343,365];HW=PC(Y,[40,60,72.5,75.5,71,66,58,50.5,44.5,42.3,42.3,45.5,63,100]);BK=PC(Y,[-62,-80,-95,-98,-86,-72,-50,-33,-23.5,-21.5,-25,-32.5,-42,-50]);FRT=PC([60,205,225,255,275,284,288,292,297,304,318,343,365],[40,40,50,58,63,60,55,51.2,49,48,46.6,44.8,44])
HW=mixn(HW,hwn);BK=mixn(BK,bkn)
m=70000;y=rng.uniform(62,352,m);t=rng.uniform(-np.pi,np.pi,m)
def sec(y,t):
 zc=(FRT(y)+BK(y))/2;zc=np.where(y<240,np.interp(y,[60,240],[5,12]),zc);b=np.where(np.cos(t)>0,FRT(y)-zc,zc-BK(y));return np.stack([HW(y)*np.sin(t),y,zc+b*np.cos(t)],1)
np_=sec(y,t);h=1e-2;nn=np.cross(sec(y+h,t)-np_,sec(y,t+h)-np_);nn/=np.linalg.norm(nn,axis=1)[:,None];zc=np.where(y<240,12,18);out=(nn*np.stack([np_[:,0],0*y,np_[:,2]-zc],1)).sum(1)<0;nn[out]*=-1
lo=y>np.interp(np.abs(np_[:,0]),[0,28,45],[286.5,283,276]);k=np.where(y>240,(np_[:,2]<np.interp(y,[240,262,284,300],[2,14,24,80]))|lo,np_[:,2]<np.interp(y,[60,150,180,235,240],[20,10,-16,-6,2]));np_,nn=np_[k],nn[k]
# neck proper follows v7's own front/side surface below (shoulders, collar)
b=np.load('sculpt.npz');BX=b['X'].copy();BX[:,1]=1979-BX[:,1];BT=b['T'];back=sm((20-BX[:,2])/40)*sm((395-BX[:,1])/85)*(b['wa']<.1)*(np.abs(BX[:,0])<110)*sm((BX[:,1]-200)/20)
if __name__!='__main__':raise SystemExit
bn=nrm(BX,BT);zz=BX[(np.abs(BX[:,0])<8)&(BX[:,2]<0)&(np.abs(BX[:,1]-295)<4),2];print('v7 nape z',zz.mean(),'want',BK(295.))
BX2=BX.copy();BX2[:,2]+=back*(BK(295.)-zz.mean())
yq=np.arange(296,400,4.);fz=np.array([BX[(np.abs(BX[:,0])<9)&(BX[:,2]>15)&(np.abs(BX[:,1]-q)<3),2].mean() for q in yq]);print('throat z',list(zip(yq.astype(int).tolist(),fz.round(1).tolist())));want=np.interp(yq,[296,310,318,329,343,360,378,392],[49.2,47.4,46.6,45.6,44.9,47.5,56,66]);f_=(want-fz)*sm((396-yq)/24);f_=np.convolve(np.pad(f_,2,mode='edge'),np.ones(5)/5,'valid')
BX2[:,2]+=np.interp(BX[:,1],yq,f_,left=f_[0],right=0)*sm((BX[:,2]-5)/35)*sm((75-np.abs(BX[:,0]))/45)*(b['wa']<.1)*sm((BX[:,1]-280)/16)
yy_=BX2[:,1];hw_,fr_,bk_=HW(yy_),FRT(yy_),BK(yy_);zc_=(fr_+bk_)/2;b_=(fr_-bk_)/2;t_n=np.arctan2(BX2[:,0]/hw_,(BX2[:,2]-zc_)/b_);rr_=np.hypot(BX2[:,0]/hw_,(BX2[:,2]-zc_)/b_);wn=sm((344-yy_)/32)*(b['wa']<.1)*(yy_>285)*(rr_<1.5)*(rr_>.6);BX2[:,0]+=wn*(hw_*np.sin(t_n)-BX2[:,0]);BX2[:,2]+=wn*(zc_+b_*np.cos(t_n)-BX2[:,2])
bT=BT[(BX2[BT][:,:,1]>312).all(1)&(BX2[BT][:,:,1]<392).all(1)&(b['wa'][BT]<.6).all(1)&(np.abs(BX2[BT][:,:,0])<150).all(1)];bn=nrm(BX2,bT);w=(np.abs(BX2[:,1]-330)<8)&(np.abs(BX2[:,0])<50)&(BX2[:,2]>35)&np.isin(np.arange(len(BX2)),bT)
if bn[w,2].mean()<0:bT=bT[:,::-1]
bp,bn=samp(BX2,bT,70000)
k=np_[:,1]<306;np_,nn=np_[k],nn[k]
u=np.array([(x,y,z) for y,z in((287.3,84),(285.5,76),(283.6,68)) for x in np.linspace(-14,14,9)]);un=np.tile([0,.99,-.1],(len(u),1));u=np.repeat(u,12,0)+rng.normal(0,.6,(len(u)*12,3))*[1,0,1];un=np.repeat(un,12,0)
# ---- the crown: a real closed dome. Everything above DY is replaced by the ring measured at DY shrunk along an ellipse, so it is round from every side
DY,YT,YC,ZA=107.,47.5,126.,6.
o=np.r_[fp,np_];az_=np.arctan2(np.abs(o[:,0]),o[:,2]-ZA);rd_=np.hypot(o[:,0],o[:,2]-ZA);w=np.abs(o[:,1]-DY-2)<3;ga=np.linspace(0,np.pi,37);gr=np.array([np.median(rd_[w&(np.abs(az_-q)<.12)]) if (w&(np.abs(az_-q)<.12)).sum()>6 else np.nan for q in ga]);ok=~np.isnan(gr);gr=np.interp(ga,ga[ok],gr[ok]);gr=np.convolve(np.pad(gr,3,mode='reflect'),np.ones(7)/7,'valid');print('ring',gr.round(0)[::4])
ell=lambda y:np.sqrt(np.clip(1-((YC-y)/(YC-YT))**2,0,1));g0=ell(DY)
def dome(s,az):
 y=YT+(DY-YT)*s**2;r=np.interp(np.abs(az),ga,gr)*ell(y)/g0;return np.stack([r*np.sin(az),y,ZA-7*(1-s)**1.5*(s<1)+r*np.cos(az)],1)
m=60000;s_=np.sqrt(rng.random(m))*.999+1e-4;t_=rng.uniform(0,np.pi,m);dp_=dome(s_,t_);h=1e-3;dn_=np.cross(dome(s_+h,t_)-dp_,dome(s_,t_+h)-dp_);dn_/=np.maximum(np.linalg.norm(dn_,axis=1),1e-9)[:,None];o_=(dn_*(dp_-[0,130,ZA])).sum(1)<0;dn_[o_]*=-1
k=fp[:,1]>DY+1;fp,fn=fp[k],fn[k];k=np_[:,1]>DY+1;np_,nn=np_[k],nn[k];k=dp_[:,1]<DY-1;dp_,dn_=dp_[k],dn_[k]
A=np.r_[fp,ep,np_,bp,dp_];N=np.r_[fn,en,nn,bn,dn_];A[:,0]=A[:,0];A=np.r_[A,A*[-1,1,1]];N=np.r_[N,N*[-1,1,1]]
ms=ml.MeshSet();ms.add_mesh(ml.Mesh(vertex_matrix=A,v_normals_matrix=N));ms.generate_surface_reconstruction_screened_poisson(depth=9,pointweight=6,samplespernode=2.,preclean=False,threads=4)
g=ms.current_mesh();V,F=g.vertex_matrix(),g.face_matrix();print('poisson',V.shape,F.shape)
keep=(V[F][:,:,1]<326).all(1)&(np.abs(V[F][:,:,0])<110).all(1);F=F[keep]
from scipy.sparse.csgraph import connected_components as cc;from scipy.sparse import csr_matrix
L=cc(csr_matrix((np.ones(len(F)*3),(F.ravel(),np.roll(F,1,1).ravel())),shape=(len(V),)*2),directed=False)[1];F=F[L[F[:,0]]==np.bincount(L[F[:,0]]).argmax()];us=np.unique(F);rm=np.full(len(V),-1);rm[us]=np.arange(len(us));V,F=V[us],rm[F]
V=V-.0;V2,F2=fs.simplify(V.astype('f4'),F.astype('i4'),target_count=62000,agg=7);V,F=V2.astype(float),F2.astype(int);print('simplified',V.shape,F.shape)
# even out the scalp (seams between face / crown / back sections); nothing in front of the hairline or on the ear moves
ed=np.unique(np.sort(np.r_[F[:,:2],F[:,1:],F[:,[2,0]]],1),axis=0);AV=csr_matrix((np.ones(2*len(ed)),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),shape=(len(V),)*2);AV=(diags(1/np.maximum(np.asarray(AV.sum(1)).ravel(),1))@AV).tocsr()
az_=np.degrees(np.arctan2(np.abs(V[:,0]),V[:,2]-2));HL=np.interp(az_,[0,10,22,34,46,57,66,74,80,87,99,107,118,135,160,180],[113,111,122,143,156,165,168,167,166,168,172,190,225,275,285,285]);ms_=sm((HL-4-V[:,1])/10)*(np.abs(V[:,0])<80);ms_=(ms_*(V[:,1]<270))[:,None]
from scipy.sparse.linalg import splu as spl;from scipy.sparse import identity as eye_
ms_=ms_[:,0];LV=eye_(len(V))-AV;am=diags((ms_>0)*1.);da=diags(np.where(ms_>0,.015+.6*(1-ms_)**3,1e3)**2);V=spl((da+LV.T@am@LV).tocsc()).solve(da@V)
i_=np.flatnonzero(fs_);dk,ik=KD(Q[i_]).query(V,6);wk=1/(dk+.05)**2;wk/=wk.sum(1)[:,None];VO=V+((P-Q)[i_][ik]*wk[...,None]).sum(1)*(np.exp(-(dk[:,0]/6)**2))[:,None]
np.savez('one.npz',VO=VO,P=P,V=V,F=F,Q=Q,K=K,T=T,U=U,E=E,C=C,BX=BX2,back=back,A=A)
