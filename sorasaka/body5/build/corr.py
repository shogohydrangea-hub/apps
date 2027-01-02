# 肩まわりの形の補正：腕の向きごとに、骨だけで曲げた形をなめらかに張り直した形との差を作り、body.bin の末尾に足す
import json,numpy as np,subprocess,time,shutil
from scipy.sparse import csr_matrix,diags,identity
from scipy.sparse.linalg import splu
from playwright.sync_api import sync_playwright as P
shutil.copy('base.bin','site/body.bin');shutil.copy('base.json','site/body.json')
j=json.load(open('base.json'));p=j['parts'];blob=open('base.bin','rb').read();g=lambda k,t:np.frombuffer(blob,t,p[k][1],p[k][0]);n=j['bones'];J={k:np.array(v) for k,v in j['joints'].items()}
X=g('pos','<i2').reshape(-1,3)/16000;B=g('bone','u1').reshape(-1,4).astype(int);W=g('wt','u1').reshape(-1,4)/255;W/=W.sum(1)[:,None];T=g('idx','<u2').reshape(-1,3).astype(int)
# arm directions in the chest frame (elevation from hanging, azimuth: 0 side, 90 front)
AN=[(0,0),(38,0),(38,80),(40,-75),(70,0),(70,55),(65,-45),(95,0),(95,50),(92,90),(85,118),(125,0),(125,60),(130,100),(168,20)]
DR=np.array([[np.sin(np.radians(e))*np.cos(np.radians(a)),-np.cos(np.radians(e)),np.sin(np.radians(e))*np.sin(np.radians(a))] for e,a in AN])
s=subprocess.Popen(['python3','-m','http.server','8141','-d','/tmp/s'],stderr=-3,stdout=-3);time.sleep(.6);Q=[]
with P() as pw:
 b=pw.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']);pg=b.new_page();pg.goto('http://127.0.0.1:8141/sorasaka/motion6/');pg.wait_for_function('window.RIDE',timeout=30000)
 for d in DR:
  ov={'hip':[0,0,0],'pel':[0,0,0],'che':[0,0,0],'hea':[0,0,0],'aL':list(map(float,d)),'aR':[-float(d[0]),float(d[1]),float(d[2])],'bL':[.12,0,0],'bR':[.12,0,0],'tR':[0,0,0,0]}
  Q.append(pg.evaluate("v=>{const G=RIDE.girl;G.over=v;RIDE.set(0,0);return G.names.map((k,i)=>[...G.U.rq.value[i].toArray(),...G.U.dq.value[i].toArray()])}",ov))
 EA=[40,75,110,145];QE=[]
 for e_ in EA:
  ov={'hip':[0,0,0],'pel':[0,0,0],'che':[0,0,0],'hea':[0,0,0],'aL':list(map(float,DR[1])),'aR':[-float(DR[1][0]),float(DR[1][1]),0],'bL':[float(np.radians(e_)),0,0],'bR':[float(np.radians(e_)),0,0],'tR':[0,0,0,0],'tL':[0,0,0,0]}
  QE.append(pg.evaluate("v=>{const G=RIDE.girl;G.over=v;RIDE.set(0,0);return G.names.map((k,i)=>[...G.U.rq.value[i].toArray(),...G.U.dq.value[i].toArray()])}",ov))
s.kill();Q=np.array(Q);QE=np.array(QE)
def dqs(q):
 r=q[B][:,:,:4].copy();d=q[B][:,:,4:].copy();sg=np.where((r*r[:,:1]).sum(2)<0,-1,1)[...,None]*W[...,None];r=(r*sg).sum(1);d=(d*sg).sum(1);l=np.linalg.norm(r,axis=1)[:,None];r/=l;d/=l
 v,w=r[:,:3],r[:,3:];dv,dw=d[:,:3],d[:,3:];t=2*(w*dv-dw*v+np.cross(v,dv));return r,t
spin=lambda r,x:x+2*np.cross(r[:,:3],np.cross(r[:,:3],x)+r[:,3:]*x)
def nrm(V):
 f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);o=np.zeros_like(V)
 for k in range(3):np.add.at(o,T[:,k],f)
 return o/np.maximum(np.linalg.norm(o,axis=1),1e-12)[:,None]
# weld + cotangent laplacian of the rest shape
u,iv=np.unique(np.round(X,5),axis=0,return_inverse=True);iv=iv.ravel();Tu=iv[T];N=len(u)
def cot(V):
 I,K,D=[],[],[]
 for a in range(3):
  i,k,o=Tu[:,a],Tu[:,(a+1)%3],Tu[:,(a+2)%3];e1=V[i]-V[o];e2=V[k]-V[o];c=np.clip((e1*e2).sum(1)/np.maximum(np.linalg.norm(np.cross(e1,e2),axis=1),1e-9),.05,4)/2;I+=[i,k];K+=[k,i];D+=[c,c]
 A=csr_matrix((np.concatenate(D),(np.concatenate(I),np.concatenate(K))),shape=(N,N));d=np.asarray(A.sum(1)).ravel();return identity(N)-diags(1/np.maximum(d,1e-9))@A
L=cot(u);ix=lambda k:n.index(k);D_=np.zeros((len(X),len(n)));np.add.at(D_,(np.repeat(np.arange(len(X)),4),B.ravel()),W.ravel());sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
OI,OD,ON=[],[],[]
for sd,sg in(('_l',1),('_r',-1)):
 S,E,H=J['upperarm'+sd],J['lowerarm'+sd],J['hand'+sd];ax=(H-S)/np.linalg.norm(H-S);sa=(X-S)@ax;arm=D_[:,[ix(k+sd) for k in('upperarm','upperarm_tw','lowerarm')]].sum(1)
 dist=np.linalg.norm(X-S,axis=1);free=np.where(arm>.5,sm((.105-sa)/.05),1)*sm((.135-dist)/.045)*(X[:,0]*sg>.045)*sm((X[:,0]*sg-.045)/.03)*sm((X[:,1]-1.205)/.04)
 fu=np.zeros(N);fu[iv]=free;reg=np.flatnonzero(free>.01);OI.append(reg);dl=[];nl=[]
 for d0,q in zip(DR,Q):
  r,t=dqs(q);Y=spin(r,X)+t;Yu=np.zeros((N,3));Yu[iv]=Y
  ang=np.arccos(np.clip(d0@DR[1],-1,1)) # away from the modelled pose
  k=sm(ang/1.0)*(.35 if d0[1]<-.9 and abs(d0[2])<.3 else 1);w=np.where(fu>.01,(.02+1.2*(1-fu)**2),1e3)
  rows=diags((fu>.01)*1.);M=diags(w*w)+900*L.T@rows@L*1.0
  # keep the rest relief: aim at the rotated rest laplacian, faded
  ru=np.zeros((N,4));ru[iv]=r;rl=spin(ru,L@u)*(1-.35*k)
  Z=splu(M.tocsc()).solve(diags(w*w)@Yu+900*L.T@rows@rl);Z=Yu+(Z-Yu)*k;P_=Z[iv]
  # hollow of the armpit, opening as the arm goes up
  ho=sm((np.degrees(np.arccos(-np.clip(d0[1],-1,1)))-58)/75);P_=P_-nrm(P_)*(.015*ho*free*np.exp(-(((X-np.array([sg*.128,1.262,.004]))/np.array([.034,.040,.021]))**2).sum(1)))[:,None]
  ri=r*[-1,-1,-1,1];dl.append((spin(ri,P_-t)-X)[reg]);nl.append((spin(ri,nrm(P_)))[reg])
 OD.append(np.array(dl));ON.append(np.array(nl))
 print(sd,len(reg),'max delta cm',[round(float(np.linalg.norm(x,axis=1).max()*100),1) for x in dl])
# elbow: stretch the skin evenly from the triceps over the tip of the ulna to the forearm (back half only; the front keeps its fold)
for sd,sg in(('_l',1),('_r',-1)):
 S,E,H=J['upperarm'+sd],J['lowerarm'+sd],J['hand'+sd];fa=(H-E)/np.linalg.norm(H-E);ff=np.array([.12*sg,0,1.]);ff-=ff@fa*fa;ff/=np.linalg.norm(ff);ll=np.cross(fa,ff)*sg;q_=X-E;s_,a_,l_=q_@fa,q_@ff,q_@ll
 near=np.linalg.norm(q_,axis=1)<.075;free=near*sm((.062-np.abs(s_+.006))/.034)*sm((.020-a_)/.026);fu=np.zeros(N);fu[iv]=free;reg=np.flatnonzero(free>.01);OI.append(reg);dl=[];nl=[]
 tip=np.exp(-(((s_+.013)/.011)**2+((a_+.026)/.014)**2+((l_-.004)/.010)**2));tu_=np.zeros(N);tu_[iv]=tip
 for e_,q in zip(EA,QE):
  r,t=dqs(q);Y=spin(r,X)+t;Yu=np.zeros((N,3));Yu[iv]=Y;w=np.where(fu>.01,.02+1.2*(1-fu)**2+.9*tu_,1e3);rows=diags((fu>.01)*1.);M=diags(w*w)+900*L.T@rows@L;ru=np.zeros((N,4));ru[iv]=r;rl=spin(ru,L@u)*(1-.25*e_/145)
  Z=splu(M.tocsc()).solve(diags(w*w)@Yu+900*L.T@rows@rl);P_=Z[iv];ri=r*[-1,-1,-1,1];dl.append((spin(ri,P_-t)-X)[reg]);nl.append((spin(ri,nrm(P_)))[reg])
 OD.append(np.array(dl));ON.append(np.array(nl));print('elbow'+sd,len(reg),[round(float(np.linalg.norm(x,axis=1).max()*100),1) for x in dl])
# put the shoulder points first, so that only a short run of the buffer is refreshed per frame
reg_=np.concatenate(OI);assert len(np.unique(reg_))==len(reg_);rest_=np.setdiff1d(np.arange(len(X)),reg_);perm=np.r_[reg_,rest_];inv=np.empty(len(X),int);inv[perm]=np.arange(len(X));blob=bytearray(blob);np.save('perm_inv.npy',inv)
for k_,t_,w_ in(('tint','u1',1),('pos','<i2',3),('wa','u1',1),('wh','u1',1),('cav','i1',1),('bone','u1',4),('wt','u1',4)):
 v_=np.frombuffer(bytes(blob),t_,p[k_][1],p[k_][0]).reshape(-1,w_)[perm].tobytes();blob[p[k_][0]:p[k_][0]+len(v_)]=v_
v_=inv[T].astype('<u2').tobytes();blob[p['idx'][0]:p['idx'][0]+len(v_)]=v_;blob=bytes(blob)
kap=3.2;PH=np.exp(kap*(DR@DR.T-1));INV=np.linalg.inv(PH+1e-3*np.eye(len(DR)))
pad=lambda b:b+b'\0'*(-len(b)%4)
def put(k,a):
 global blob;blob=pad(blob);p[k]=[len(blob),int(a.size)];blob+=pad(a.tobytes())
for sd,I,D,Nn in zip(('l','r','el','er'),OI,OD,ON):p['n_'+sd]=len(I);put('cd_'+sd,np.round(D*16000).astype('<i2'));put('cn_'+sd,np.round(Nn*127).astype('i1'))
j['corr']={'ea':[round(float(np.radians(e)),4) for e in EA],'dir':np.round(DR,4).tolist(),'k':kap,'inv':np.round(INV,5).tolist()};open('site/body.bin','wb').write(blob);json.dump(j,open('site/body.json','w'),separators=(',',':'));print(len(blob))
