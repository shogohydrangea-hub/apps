# cut the eye openings, lay v7's front painting on the one skin, keep v7's eyes/lashes
import numpy as np
from PIL import Image
from matplotlib.path import Path
from target import EYE_UP,EYE_LO
from scipy.sparse import csr_matrix,diags
d=np.load('one.npz');V,F,Q,K,T,U,E,VO=[d[k] for k in ('V','F','Q','K','T','U','E','VO')]
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def A_(F,N):
 e=np.unique(np.sort(np.r_[F[:,:2],F[:,1:],F[:,[2,0]]],1),axis=0);A=csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N));return (diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A).tocsr(),e
A,e=A_(F,len(V))
V0_=V.copy()
for _ in range(4):V=V+.5*(A@V-V);V=V-.52*(A@V-V)
VO=VO+(V-V0_)
# front of the chin: one even curved plane, no facet
from scipy.sparse.linalg import splu;from scipy.sparse import identity
m=sm((1-np.hypot(V[:,0]/30,(V[:,1]-281.5)/10.5))/.45)*(V[:,2]>82)*(np.abs(V[:,0])>1.3);I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);Lp=(identity(len(V))-A).tocsr();L2=(Lp.T@Lp).tocsr();w=6e-5+.03*(1-m[I])**2
V[I]=splu((L2[I][:,I]+diags(w)).tocsc()).solve(w[:,None]*V[I]-L2[I][:,O]@V[O])
from scipy.spatial import cKDTree as KD_
# neck: one even column, no ripples in the outline
from scipy.interpolate import CubicSpline as CS_,PchipInterpolator as PC
hw=CS_([225,250,278,300,320,343,365],[57,46.3,42.3,42.8,47.2,62.5,98]);bk=CS_([225,250,275,300,330,365],[-46,-27,-21.3,-25.3,-37,-52]);fr=PC([225,255,275,284,288,292,297,304,318,343,365],[50,58,63,60,55,51.2,49,48,46.6,44.8,44]);yc=np.clip(V[:,1],225,365);zc=(fr(yc)+bk(yc))/2;rn=np.hypot(V[:,0]/hw(yc),(V[:,2]-zc)/((fr(yc)-bk(yc))/2))
BX=d['BX'];BT=np.load('sculpt.npz')['T'];bn=np.zeros_like(BX);f_=np.cross(BX[BT[:,1]]-BX[BT[:,0]],BX[BT[:,2]]-BX[BT[:,0]])
for k in range(3):np.add.at(bn,BT[:,k],f_)
bn/=np.maximum(np.linalg.norm(bn,axis=1),1e-9)[:,None];lo_=np.flatnonzero((V[:,1]>308)&(rn<1.3));bs=np.flatnonzero((BX[:,1]>300)&(BX[:,1]<345)&(np.abs(BX[:,0])<100));dk,ik=KD_(BX[bs]).query(V[lo_],5);ik=bs[ik];wk=1/(dk+.3)**2;wk/=wk.sum(1)[:,None];of=(((BX[ik]-V[lo_][:,None])*bn[ik]).sum(2)*wk).sum(1);nb=(bn[ik]*wk[...,None]).sum(1);V[lo_]+=nb*(np.clip(of,-5,5)*sm((V[lo_][:,1]-308)/8))[:,None]
m=sm((V[:,1]-232)/16)*sm((319-V[:,1])/10)*sm((1.16-rn)/.08)*sm((rn-.7)/.1)*np.where(V[:,1]<292,sm((34-V[:,2])/10),1);I=np.flatnonzero(m>0);O=np.flatnonzero(m<=0);w=2e-5+.03*(1-m[I])**2
V[I]=splu((L2[I][:,I]+diags(w)).tocsc()).solve(w[:,None]*V[I]-L2[I][:,O]@V[O])
# eye opening
o=np.r_[EYE_UP,EYE_LO[1:-1]];t=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[o,o[:1]],axis=0).T))]
from scipy.interpolate import CubicSpline
c=CubicSpline(t,np.r_[o,o[:1]])(np.linspace(0,t[-1],400,endpoint=False));from scipy.spatial import cKDTree as KD
el=np.linalg.norm(V[F[:,0]]-V[F[:,1]],axis=1)
ok=(V[:,2]>75)&(np.abs(VO[:,1]-193)<25);a=np.c_[np.abs(VO[:,0]),VO[:,1]];di,ii=KD(c).query(a);near=ok&(di<1.15);nn_=np.c_[np.sign(VO[near,0])*c[ii[near],0],c[ii[near],1]]-VO[near,:2];V[near,:2]+=nn_;VO[near,:2]+=nn_
cen=VO[F].mean(1);cen[:,2]=V[F].mean(1)[:,2];ins=Path(c).contains_points(np.c_[np.abs(cen[:,0]),cen[:,1]])&(cen[:,2]>75);F=F[~ins]
n=np.zeros_like(V);f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
for k in range(3):np.add.at(n,F[:,k],f)
if n[(V[:,2]>100),2].sum()<0:F=F[:,::-1];n=-n
n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
# thin skin edge of the lids, going back to the eyeball
ed=np.r_[F[:,:2],F[:,1:],F[:,[2,0]]];s=set(map(tuple,ed));rim=[(a,b) for a,b in s if (b,a) not in s and V[a,2]>75 and V[b,2]>75];UP_=KD(CubicSpline(np.arange(len(EYE_UP)),EYE_UP)(np.linspace(0,len(EYE_UP)-1,120)));LO_=KD(CubicSpline(np.arange(len(EYE_LO)),EYE_LO)(np.linspace(0,len(EYE_LO)-1,120)));isup=lambda x:UP_.query(np.abs(VO[x,:2])*[1,1])[0]<LO_.query(np.abs(VO[x,:2]))[0];rimU=[(a,b) for a,b in rim if isup(a) and isup(b)];rim=[r for r in rim if r not in set(rimU)];uv_=sorted({x for r in rimU for x in r});LV=V[uv_]+[0,0,1.];LT_={x:i for i,x in enumerate(uv_)};rv=sorted({x for r in rim for x in r});nw={x:len(V)+i for i,x in enumerate(rv)};V=np.r_[V,V[rv]-[0,0,4.5]];VO=np.r_[VO,VO[rv]];n=np.r_[n,n[rv]];F=np.r_[F,[(b,a,nw[a]) for a,b in rim],[(b,nw[a],nw[b]) for a,b in rim]]
# shading: ear folds + the soft shadow under the jaw
A,e=A_(F,len(V));L=A@V
for _ in range(5):L=A@L
cav=((L-V)*n).sum(1);x,y,z=np.abs(V[:,0]),V[:,1],V[:,2];inear=sm((x-64)/8)*sm((y-164)/6)*sm((241-y)/8)*sm((44-z)/6)*sm((z+22)/12);cv=np.clip(np.where(cav>0,1.5,1.)*cav/1.5,-1,1)*inear
for _ in range(3):cv=.5*cv+.5*(A@cv)
jaw=np.interp(z,[22,28,32,41,50,59,68,80,101,106],[222,228,233.5,244.5,254.5,264,273.5,281,287,290.6]);ne=sm((y-jaw-1)/6)*sm((322-y)/34)*sm((z-2)/34);
for _ in range(4):ne=.5*ne+.5*(A@ne)
cv=np.maximum(cv,.74*ne)
paint=sm((z-50)/12)*(1-ne)
IM=np.asarray(Image.open('face_old.png')).copy();IM[:1400,:]=(246,198,162,0);IM[1400:1420]=(246,198,162,0);CW=1095;IM[:1400,:CW]=np.asarray(Image.open('paint.png').resize((CW,1400),Image.LANCZOS));Image.fromarray(IM).save('face.png')
bw_=sm((VO[:,1]-166)/12)[:,None];VO=np.c_[VO[:,:2]*bw_+V[:,:2]*(1-bw_),V[:,2]]
u=np.c_[np.clip((VO[:,0]+90)/180,0,1)*CW,np.clip((VO[:,1]-90)/230,0,1)*1400]/2048
ey_=(K==2)|(K==3);Q[ey_,2]-=.9;
for g_ in(1,-1):
 w_=np.flatnonzero((K==2)&(Q[:,0]*g_>0));i3=np.flatnonzero((K==3)&(Q[:,0]*g_>0));from scipy.interpolate import LinearNDInterpolator as LI
 Q[i3,2]=LI(Q[w_][:,:2],Q[w_,2])(Q[i3][:,:2])+.8
q2=np.c_[np.abs(d['P'][:,0]),d['P'][:,1]];dd,_=KD(c).query(q2);out=(K==2)&~Path(c).contains_points(q2);Q[out,2]-=np.minimum(dd[out],4)*1.6
ot=T[(K[T]>=1).all(1)];us=np.unique(ot);rm=np.full(len(Q),-1);rm[us]=np.arange(len(us))+len(V)
F=F[:,::-1];P=np.r_[V,Q[us]];P[:,1]=1979-P[:,1];nU=len(uv_);b0=len(P);PL=np.r_[LV,LV-[0,0,5.4]];PL[:,1]=1979-PL[:,1];TL=np.array([q for a_,b_ in rimU for q in((b0+LT_[a_],b0+LT_[b_],b0+nU+LT_[a_]),(b0+LT_[b_],b0+nU+LT_[b_],b0+nU+LT_[a_]))]);P=np.r_[P,PL]
np.savez('face.npz',P=P,U=np.r_[u,U[us],np.full((2*nU,2),.999)],K=np.r_[np.zeros(len(V),int),K[us],np.full(2*nU,5)],T=np.r_[F,rm[ot],TL],E=np.r_[1-paint,np.zeros(len(us)+2*nU)],C=np.r_[cv,np.zeros(len(us)+2*nU)]);print('pack',len(P))
