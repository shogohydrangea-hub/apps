# pull the surface so that its OUTLINE, seen from each drawn angle, falls on the agreed line (drawing + green lines)
c_,s_=np.cos(.6),np.sin(.6);cy=lambda y:np.where(y>255,255+(y-255)*.848,y)
sh=lambda L,ax,k0:np.array([(k0+(x-ax)*1.405,float(cy(193+(y-173)*1.405))) for x,y in L])
# front (x,y)
FR=np.array([(76.8,122),(77.9,136),(78,150),(77.3,165),(75.9,180),(74,195),(72.3,207),(70.4,217),(67.4,231),(62.4,244.5),(53.6,257.5),(40.8,270),(25.2,281),(14.5,287.3),(7,290.2),(0,290.8)],float)
# far outline at three quarters (x: to the left = -)
TQ=np.r_[[(-101.5,122),(-108,135),(-111.8,147),(-113,160),(-111.5,173),(-107.8,184),(-105,195),(-104.3,204),(-104.9,213),(-104.9,221),(-103,232)],sh([(270.3,210.5),(275.3,220),(282.3,230),(288.8,238),(293,242.3),(297.5,245.3)],299,-58.8)]
bp=lambda y,a,b:sm((y-a)/10)*sm((b-y)/10);FR[:,0]-=.4*bp(FR[:,1],232,284);TQ[:,0]+=3.*bp(TQ[:,1],234,286)
# profile (z,y): forehead, nose, lips, chin, underside
PR=np.array([(122.8,119),(126.2,127),(128.9,136),(130.5,145),(131.3,153),(131.4,161),(129.8,171),(126.6,182),(125.3,193),(127.5,202),(133,211),(140,218.5),(144.2,223.3),(143.8,227.2),(139.5,231),(132.8,235),(128.4,238.4),(127,241.6),(126.8,244.4),(127.5,247),(128.4,249.5),(128.5,252),(127.2,254.6),(122.6,257.3),(122,259.2),(122.5,261.8),(122.3,264.6),(120.6,267.2),(117.5,269.2),(114.5,272.8),(113.7,276.5),(113.7,281),(111.7,286.5),(106.5,290.4),(98,290.8),(84,288),(74,286)],float)
def panel(L,cx,cy_,ax,ay,yaw,t,ych,sg=1):
 L=np.array(L,float);L[:,1]=np.where(L[:,1]>cy_,cy_+(L[:,1]-cy_)*ych,L[:,1]);s0,c0=np.sin(yaw),np.cos(yaw)
 return np.stack([-104*s0+((L[:,0]-cx)/3.372+ax)*1.405,193*np.cos(t)+104*c0*np.sin(t)+((L[:,1]-cy_)/3.372+ay)*1.405],1)
L34=panel([(1196,310),(1193,340),(1196,370),(1205,400),(1215,430),(1230,460),(1250,500),(1268,525),(1290,537)],1382.5,276.5,25,0,.6,-.33,.845)
LOW=panel([(445,468),(431,500),(405,526),(363,540),(318,545)],276.5,276.5,0,0,0,-.38,.85)
H34=panel([(1755,80),(1737,130),(1732,170),(1738,210),(1743,262),(1747,310),(1754,345),(1766,372),(1790,410),(1810,440),(1830,470)],1935.5,276.5,25,0,.6,.42,.97)
def rs(L,h=3.):
 t=np.r_[0,np.cumsum(np.hypot(*np.diff(L,axis=0).T))];q=np.linspace(0,t[-1],int(t[-1]/h)+1);L=np.stack([PC(t,L[:,0])(q),PC(t,L[:,1])(q)],1);g=np.gradient(L,axis=0);g/=np.hypot(*g.T)[:,None];return L,np.stack([g[:,1],-g[:,0]],1)
VW=[]
for L,ex,ey,rg,flip,wt in((FR,[1,0,0],[0,1,0],'x',1,1.2),(TQ,[-c_,0,-s_],[0,1,0],'x',-1,1.),(PR,[0,0,1],[0,1,0],'m',1,.35)):
 p,n=rs(L,4. if rg=='x' else 2.);ce=np.array([60,200.]) if rg=='m' else np.array([0,L[:,1].mean()]) if flip>0 else np.array([-50,L[:,1].mean()])
 if (n*(p-ce)).sum()<0:n=-n
 VW.append((p,n,np.array(ex,float),np.array(ey,float),rg,wt))
AN=np.array([(39,183,109),(24,187,113),(39,164,112),(58,168,94),(10,233,121),(20,206,116),(0,60,60),(40,80,80),(75,182,20),(70,205,30),(64,222,32),(60,233,34),(45,264,58),(35.5,273.3,68),(52,254.5,50),(27,279,78),(45,248.5,43),(39,258,52),(31,267.5,61),(50,215,98),(45,232,92),(62,215,75)],float)
# the eye itself leans: lower lid and inner corner sit further back than the upper lid
LD=[((27,196,112),(0,0,-2.0)),((33,203,110),(0,0,-3.0)),((42,205,106),(0,0,-3.0)),((52,202,98),(0,0,-2.4)),((60,194,90),(0,0,-1.2)),((22,195,113),(0,0,-1.6))]
def snap(a):
 sk=Q[fs_];return np.array([sk[np.argmin(((sk-q)**2)@np.array([1,1,.15]))] for q in np.atleast_2d(a)])
lid0=snap([a for a,_ in LD]);done=False
e0=np.unique(np.sort(np.r_[fT[:,:2],fT[:,1:],fT[:,[2,0]]],1),axis=0);from scipy.sparse import csr_matrix,diags
Aj=csr_matrix((np.ones(2*len(e0)),(np.r_[e0[:,0],e0[:,1]],np.r_[e0[:,1],e0[:,0]])),shape=(len(Q),)*2);dgj=np.asarray(Aj.sum(1)).ravel();Aj=(diags(1/np.maximum(dgj,1))@Aj).tocsr();bde=np.bincount(np.r_[fT[:,:2],fT[:,1:],fT[:,[2,0]]].ravel(),minlength=len(Q))<0
Q0=Q.copy()
def calm(Q,k):
 # only the change is evened out, v7's own modelling stays
 a,y,z=np.abs(Q[:,0]),Q[:,1],Q[:,2];lip=sm(1.6-np.hypot(a/30,(y-254)/17));w=(1-lip)*(dgj>3)*sm((y-85)/20);D_=Q-Q0
 for _ in range(k):D_=D_+(Aj@D_-D_)*(w*.5)[:,None]
 return np.where((fs_&(w>0))[:,None],Q0+D_,Q)
for it in range(8):
 if 0<it:Q=calm(Q,60 if it<6 else 14)
 sk=Q[fs_];A_=[];B_=[];W_=[];er=[]
 for p,n,ex,ey,rg,wt in VW:
  R_=sk[(np.abs(sk[:,0])<5)&(sk[:,2]>55)] if rg=='m' else sk[(sk[:,0]>-1)&(sk[:,2]>20)]
  u=np.stack([R_@ex,R_@ey],1);oo=[]
  for a,m in zip(p,n):
   t_=np.array([-m[1],m[0]]);d_=u-a;q=np.abs(d_@t_)<2.2
   if rg=='m':q&=np.abs(d_@m)<11
   if not q.any():continue
   o=(d_@m)[q];k=np.flatnonzero(q)[np.argmax(o)];o=o.max();oo.append(o)
   if abs(o)>14:continue
   A_.append(R_[k]*([0,1,1] if rg=='m' else 1));lipz=rg=='m' and 236<a[1]<284;B_.append(np.array([0,0,-o/max(m[0],.55)]) if lipz else -o*(m[0]*ex+m[1]*ey));W_.append(wt)
   if rg=='m' and not 205<a[1]<238:
    for xo,f_x in((9.,.9),(17.,.5)) if a[1]<266 else ((6.,1.),(12.,.8),(18.,.45)):
     qq=np.argmin(((sk-(R_[k]*[0,1,1]+[xo,0,-.012*xo*xo]))**2)@np.array([1,1,.3]));A_.append(sk[qq]);B_.append(B_[-1 if xo in(9.,6.) else (-3 if xo==18. else -2)]*f_x);W_.append(wt*3)
  er.append(np.round([np.abs(oo).mean(),np.abs(oo).max()],1).tolist())
 print('outline gap',it,er)
 a=snap(AN);A_=np.r_[A_,a];B_=np.r_[B_,np.zeros_like(a)];W_=np.r_[W_,np.full(len(a),3.)]
 if it==0:A_=np.r_[A_,lid0];B_=np.r_[B_,[b for _,b in LD]];W_=np.r_[W_,np.full(len(lid0),.2)]
 else:
  l=snap(lid0+np.array([b for _,b in LD]));A_=np.r_[A_,l];B_=np.r_[B_,np.zeros_like(l)];W_=np.r_[W_,np.full(len(l),1.)]
 m_=A_[:,0]>.5;A2=np.r_[A_,A_[m_]*[-1,1,1]];B2=np.r_[B_,B_[m_]*[-1,1,1]];W2=np.r_[W_,W_[m_]];B2[np.r_[~m_,np.zeros(m_.sum(),bool)],0]=0
 A2=A2+np.random.default_rng(it).normal(0,.01,A2.shape)
 rf=RBFInterpolator(A2,B2,kernel='thin_plate_spline',degree=1,smoothing=W2*40.,neighbors=None);Q[nf]+=np.clip(rf(Q[nf]),-8,8)*(1. if it<2 else .7)*(Q[nf][:,2]>-5)[:,None]

# the mouth sits a touch higher: shorter between nose and lip
_a=np.abs(Q[:,0]);_y=Q[:,1];Q[:,1]-=nf*(Q[:,2]>60)*2.*sm(1.45-np.hypot(_a/36,np.where(_y<256,(_y-256)/17,(_y-256)/24)))
# lashes, eyes and the inside of the mouth ride on the skin
i_=np.flatnonzero(fs_);o_=np.flatnonzero(nf&~fs_);dk,ik=KD(Q0[i_]).query(Q0[o_],12);wk=1/(dk+.3)**2;Q[o_]=Q0[o_]+((Q-Q0)[i_][ik]*wk[...,None]).sum(1)/wk.sum(1)[:,None]
