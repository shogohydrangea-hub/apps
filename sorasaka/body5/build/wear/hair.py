# 金の三つ編み：頭に沿う髪の束、前髪と後れ毛、三つ編み（3本の束を8の字に編む）、毛先、リボン
import numpy as np
from lib import *
from scipy.interpolate import CubicSpline,RBFInterpolator
rng=np.random.default_rng(11)
NC=14;NR=5;ND=5 # braid bones, ribbon-tail bones (two tails)
def build(M,N,bb,br,bs): # N bones in all, bb: first braid bone, br: first ribbon bone
 hd=names.index('head');Wh=one(hd,N);C0=J['head'];hc=np.array([0,1.5631,.0017])
 # skull+flat hair as a radius over directions
 S=np.r_[HX[:240*44],FX[(FK==0)&(FX[:,1]>1.47)]];D=un(S-hc);r=np.linalg.norm(S-hc,axis=1);lat=np.degrees(np.arcsin(D[:,1]))
 kt=KD(D[:240*44]);rh=r[:240*44];kf=KD(D);HAz=[0,10,22,34,46,57,66,74,80,87,99,107,118,135,160,180];HYp=np.array([113,111,122,143,156,165,168,167,166,168,177,205,232,252,264,268]);HYm=(1979-HYp)/1165.
 def rad(d): # smooth radius
  dd,i=kf.query(d,24);w=np.exp(-(dd/.06)**2)+1e-9;return (r[i]*w).sum(-1)/w.sum(-1)
 hl=lambda az:np.interp(abs(az),HAz,HYm) # hairline height
 def onhl(az): # direction on the hairline at an azimuth (deg, + is her left)
  a=np.radians(az);y=hl(az)
  for el in np.linspace(1.2,-1.2,400):
   d=np.array([np.sin(a)*np.cos(el),np.sin(el),np.cos(a)*np.cos(el)]);p=hc+d*rad(d[None])[0]
   if p[1]<=y:return d
  return d
 G0=np.array([0.,1.515,-.112]);gd=un(G0-hc) # where the braid starts, low on the back of the head
 def slerp(a,b,t):
  o=np.arccos(np.clip(a@b,-1,1));return (np.sin((1-t)*o)[:,None]*a+np.sin(t*o)[:,None]*b)/np.sin(o)
 def sweep(Q,Nn,w,h,seed,cn=10,flat=.35,cl=(1,1,1),kind=1,W=None,dark=0.,v0=0.,v1=1.):
  """closed lens-shaped lock along Q; Nn: outward; w,h: half width and height per step"""
  n=len(Q);Tn=un(np.gradient(Q,axis=0));Nn=un(Nn-(Nn*Tn).sum(1)[:,None]*Tn);Sd=np.cross(Tn,Nn);V=[];U=[]
  for k in range(cn):
   a=2*np.pi*k/cn;cx,cy=np.cos(a),np.sin(a);cy=cy if cy>0 else cy*flat;V.append(Q+Sd*(cx*w)[:,None]+Nn*(cy*h)[:,None]);U.append(np.stack([np.full(n,(seed*1.37)%6+1+cx*.5),np.linspace(v0,v1,n),np.full(n,1-abs(cx))],1))
  V=np.array(V).reshape(-1,3);U=np.array(U).reshape(-1,3);M.add(V,grid(cn,n),Wh if W is None else np.tile(W,(cn,1)),np.array(cl)*(1-dark),U,kind)
 # under-volume: a fuller cap, so the locks never show the scalp
 cap=HX[:240*44].reshape(240,44,3)[::2][:,np.r_[0:43:2,43]];c_=un(cap-hc);rr=np.linalg.norm(cap-hc,axis=2);s_=np.r_[0:43:2,43][None]/43.;vol=.0085*(1-np.exp(-(1-s_)*5));cv=(hc+c_*(rr+vol)[...,None]).reshape(-1,3)
 M.add(cv,grid(120,23),Wh,(.93,.89,.83),np.stack([np.repeat(np.arange(120)/120*7.5,23),np.tile(s_[0],120),np.full(120*23,.5)],1),1)
 t=np.linspace(0,1,30)
 # part line, slightly to her left, from the forehead to the crown
 part=lambda f:un(np.array([.10+.02*f,np.sin(np.radians(52+44*f)),np.cos(np.radians(52+44*f))]))
 def lock(a,b,w,h,lift,bow,seed,te=.97,w1=.35,jt=0):
  d=slerp(a,b,t*te);bd=np.array([0,-1,0.]);d=un(d+bow*np.sin(np.pi*t)[:,None]*bd);R=rad(d)+.0045+.0055*np.clip(t*5,0,1)+lift*np.sin(np.pi*np.clip(t*1.05,0,1))**.6
  Q=hc+d*R[:,None];ww=w*np.interp(t,[0,.12,.5,.85,1],[.55,.9,1,.72,w1]);hh=h*np.interp(t,[0,.12,.5,1],[.35,.9,1,.8]);sweep(Q,d,ww,hh,seed,v0=.1,v1=.95)
 sd=0
 # lower layer: from the hairline, round the sides and nape to the braid
 for s in(1,-1):
  for az,w,bow in((58,.016,.10),(70,.017,.17),(82,.017,.20),(95,.016,.16),(112,.015,.08),(130,.014,.02),(148,.013,-.03),(166,.012,-.06)):
   sd+=1;lock(onhl(az*s+rng.uniform(-2,2)),un(gd+np.array([.10*s,(-.10 if az>120 else .04),0])),w,.0065,.006,bow,sd*3.1)
 # upper layer: from the part, sweeping back over the crown
 for s in(1,-1):
  for i,f in enumerate(np.linspace(.02,1,9)):
   sd+=1;e=un(gd+np.array([(.15-.13*f)*s,.16+.16*f,0]));lock(part(f),e,.0185-.002*f,.0085,.011,(.34-.36*f),sd*3.1,te=.96)
   if i<6:sd+=1;lock(un(part(f)+np.array([.10*s,-.02,.01])),un(e+np.array([.05*s,-.08,0])),.0165,.007,.008,(.44-.40*f),sd*3.1,te=.97)
 # fringe and side locks: points given as azimuth (deg, + her left), height, distance off the skin
 def at(az,y,l):
  a=np.radians(az);lo,hi=-1.45,1.5
  for _ in range(40):
   e=(lo+hi)/2;d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]);p=hc+d*rad(d[None])[0]
   if p[1]>y:hi=e
   else:lo=e
  return p+d*l
 def fall(A,w,h,seed,tw=.10):
  P3=np.array([at(*p) for p in A]);u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P3,axis=0),axis=1))];q=CubicSpline(u/u[-1],P3)(t);d=un(q-hc);R=np.linalg.norm(q-hc,axis=1);q=hc+d*np.maximum(R,rad(d)+.005)[:,None]
  sweep(q,d,w*np.interp(t,[0,.15,.5,.8,1],[.5,.95,1,.62,tw]),h*np.interp(t,[0,.15,.6,1],[.5,1,.85,.25]),seed,v0=.12,v1=1)
 for A,w,h in(
  # her right: the long sweep across the forehead
  ([(9,1.655,.009),(-6,1.640,.013),(-30,1.603,.016),(-52,1.570,.016),(-66,1.535,.016)],.0135,.0070),
  ([(10,1.668,.011),(-16,1.655,.014),(-44,1.614,.018),(-64,1.570,.019),(-74,1.525,.019),(-77,1.488,.020)],.0135,.0070),
  ([(8,1.648,.008),(2,1.632,.012),(-16,1.602,.014),(-35,1.578,.013),(-47,1.560,.011)],.0100,.0055),
  ([(8,1.640,.007),(5,1.628,.010),(-4,1.602,.012),(-15,1.583,.010)],.0062,.0042),
  ([(4,1.680,.010),(-38,1.655,.015),(-66,1.600,.020),(-80,1.540,.022),(-83,1.485,.026),(-79,1.440,.030)],.0110,.0060),
  ([(9,1.650,.006),(6,1.626,.008),(3,1.606,.009),(0,1.592,.007)],.0075,.0035),([(10,1.650,.006),(13,1.626,.008),(17,1.606,.009),(21,1.592,.007)],.0075,.0035),
  # her left: shorter, tucked towards the ear
  ([(11,1.655,.009),(24,1.638,.013),(42,1.600,.016),(57,1.566,.015),(67,1.535,.014)],.0125,.0068),
  ([(10,1.648,.008),(18,1.632,.012),(31,1.602,.013),(42,1.580,.010)],.0085,.0050),
  ([(14,1.677,.010),(42,1.650,.014),(64,1.602,.018),(76,1.548,.019),(80,1.500,.022),(77,1.455,.028)],.0120,.0062),
  ([(18,1.682,.010),(58,1.652,.014),(78,1.595,.018),(86,1.535,.020),(86,1.480,.027),(81,1.420,.036)],.0075,.0048)):sd+=1;fall(A,w,h,sd*3.1)
 # locks in front of the ears: hang free from the temple, on their own small bones
 JS=[]
 def free(P3,w,h,seed,W,cn=10,tw=.08,v0=.15,flat=.45):
  P3=np.array(P3,float);u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P3,axis=0),axis=1))];q=CubicSpline(u/u[-1],P3)(t);o=un((q-hc)*[1,.25,1]);sweep(q,o,w*np.interp(t,[0,.12,.45,.8,1],[.55,.95,1,.60,tw]),h*np.interp(t,[0,.12,.55,1],[.5,1,.9,.25]),seed,cn=cn,flat=flat,W=W(q),v0=v0,v1=1)
 for k_,sg in enumerate((1,-1)):
  J0=at(69*sg,1.592,.012);LS=.046;JS.append([J0+np.array([.002*sg*i,-LS*i,-.002*i]) for i in range(ND)])
  def ws(q,b=bs+k_*ND,y0=J0[1]):
   f=np.clip((y0-q[:,1])/LS,0,ND-1.001);i=f.astype(int);u=ss(f-i);W=np.zeros((len(q),N));r_=np.arange(len(q));W[r_,b+i]+=1-u;W[r_,b+np.minimum(i+1,ND-1)]+=u;e=ss((q[:,1]-(y0-.004))/.022)[:,None];W=W*(1-e)+Wh*e;return W
  g_=lambda az,y,l:at(az*sg,y,l)
  a_=g_(66,1.560,.016);b_=g_(72,1.520,.018)
  free([g_(52,1.632,.010),g_(62,1.598,.014),a_,b_,b_+[.006*sg,-.040,-.004],b_+[-.001*sg,-.082,.004],b_+[-.011*sg,-.118,.012]],.0098,.0060,sd*3.1+1,ws)
  free([g_(58,1.626,.011),g_(69,1.590,.016),g_(74,1.552,.020),g_(78,1.514,.022),b_+[.013*sg,-.034,-.012],b_+[.010*sg,-.070,-.010],b_+[.016*sg,-.100,-.004]],.0060,.0044,sd*3.1+3,ws,cn=8)
  free([g_(48,1.628,.011),g_(57,1.592,.016),g_(63,1.556,.019),g_(67,1.522,.021),b_+[-.004*sg,-.030,.012],b_+[-.012*sg,-.058,.018]],.0036,.0030,sd*3.1+5,ws,cn=6,tw=.05)
 # loose hairs: loops over the crown, nape, round the ears
 def wisp(P3,w,seed,W=None):
  n=18;q=CubicSpline(np.linspace(0,1,len(P3)),np.array(P3,float))(np.linspace(0,1,n));v=np.linspace(0,1,n);o=un(q-hc);sweep(q,o,w*(1-v)**.7+.0002,(w*.6)*(1-v)**.7+.0002,seed,cn=5,flat=1,W=W,kind=6,v0=.3,v1=.9)
 for A,w in(
  ([(20,1.690,.006),(70,1.690,.022),(120,1.672,.030),(150,1.640,.022)],.0021),([(-30,1.688,.006),(-80,1.680,.024),(-120,1.655,.028),(-140,1.615,.018)],.0020),
  ([(150,1.690,.010),(172,1.680,.026),(185,1.640,.028),(190,1.60,.018)],.0018),([(125,1.475,.004),(128,1.450,.018),(120,1.425,.020),(128,1.400,.030)],.0022),([(-125,1.475,.004),(-130,1.448,.018),(-122,1.425,.022),(-118,1.398,.026)],.0021),
  ([(155,1.470,.004),(158,1.446,.014),(150,1.424,.018),(156,1.402,.022)],.0018),([(-155,1.470,.004),(-152,1.444,.016),(-160,1.420,.016),(-154,1.396,.024)],.0018)):sd+=1;wisp([at(p[0],p[1],p[2]+(.012 if k_ else .004)) for k_,p in enumerate(A)],w*1.15,sd*3.1)

 for A,w in(
  ([(118,1.500,.003),(124,1.468,.014),(116,1.436,.022),(122,1.404,.036),(114,1.380,.046)],.0030),([(-118,1.500,.003),(-123,1.466,.014),(-116,1.434,.020),(-124,1.400,.034)],.0030),
  ([(138,1.486,.002),(144,1.456,.012),(137,1.428,.016),(146,1.398,.030)],.0026),([(-140,1.486,.002),(-146,1.452,.013),(-139,1.424,.018),(-145,1.392,.032)],.0027),
  ([(166,1.478,.002),(170,1.450,.012),(163,1.424,.016),(170,1.398,.026)],.0022),([(-168,1.478,.002),(-164,1.446,.013),(-171,1.420,.015),(-166,1.390,.028)],.0022),
  ([(96,1.560,.012),(104,1.530,.028),(100,1.496,.034),(108,1.462,.046)],.0024),([(-96,1.560,.012),(-105,1.528,.028),(-100,1.492,.036),(-107,1.458,.048)],.0024),
  ([(40,1.688,.010),(78,1.680,.030),(100,1.650,.038),(116,1.610,.030)],.0022),([(-50,1.688,.010),(-84,1.676,.032),(-104,1.644,.040),(-118,1.600,.032)],.0022),
  ([(-20,1.692,.008),(-130,1.692,.030),(-155,1.668,.036),(-165,1.628,.030)],.0020),([(0,1.690,.010),(60,1.700,.026),(140,1.690,.034),(160,1.655,.030)],.0020),
  ([(16,1.650,.010),(28,1.640,.024),(42,1.612,.030),(50,1.580,.026)],.0019),([(-14,1.652,.010),(-30,1.644,.024),(-46,1.612,.030),(-54,1.576,.026)],.0019)):sd+=1;wisp([at(*p) for p in A],w,sd*3.1)
 # ---- braid. rest shape hangs straight down from the gather point; bones sit every LB along it
 L=.50;LB=L/(NC-1);A0=G0+np.array([0,.006,.000]);JB=[A0+np.array([0,-i*LB,0]) for i in range(NC)]
 def wb(s): # weights along the chain, soft
  f=np.clip(s/LB,0,NC-1.001);i=f.astype(int);u=ss(f-i);W=np.zeros((len(s),N));r_=np.arange(len(s));W[r_,bb+i]+=1-u;W[r_,bb+np.minimum(i+1,NC-1)]+=u;return W
 Le=.44;n=150;s=np.linspace(-.022,Le,n);v=s/Le;a=np.interp(v,[-.04,.06,.3,.7,.95,1],[.025,.0285,.0285,.0225,.0150,.0085]);ph=np.cumsum(np.r_[0,np.diff(s)/np.interp((v[1:]),[0,1],[.150,.098])])*2*np.pi
 for k in range(3):
  th=ph+2*np.pi*k/3;x=a*np.sin(th)*1.02;z=a*.62*np.sin(2*th);Q=np.stack([x,-s,z],1)+A0;dz=np.stack([0*s,0*s,-np.ones(n)],1)
  Tn=un(np.gradient(Q,axis=0));Nn=un(np.stack([x*.25,0*s,z*1.0-.0*s],1)+np.array([0,0,-.004]));Nn=un(Nn-(Nn*Tn).sum(1)[:,None]*Tn);Sd=np.cross(Tn,Nn);cn=14;V=[];U=[]
  for q in range(cn):
   al=2*np.pi*q/cn;cx,cy=np.cos(al),np.sin(al);rx=a*.66;ry=a*.60;gr=1-.07*abs(np.sin(al*3+k));V.append(Q+Sd*(cx*rx*gr)[:,None]+Nn*(cy*ry*gr)[:,None]);U.append(np.stack([np.full(n,1+k*.9+al/np.pi*2.0),.32+.42*(.5+.5*np.cos(3*ph+2*np.pi*0)) *0+ .55+.0*s,np.full(n,.6)],1))
  V=np.array(V).reshape(-1,3);U=np.array(U).reshape(-1,3);U[:,1]=.60+.28*np.sin(2*np.tile(th,cn)+.6);M.add(V,grid(cn,n),np.tile(wb(s),(cn,1)),(1,1,1),U,1)
 # tail of the braid below the ribbon
 for i in range(13):
  an=2*np.pi*i/13+.3;rr_=rng.uniform(.5,1);l=rng.uniform(.085,.15);v=np.linspace(0,1,20);fl=.030*rr_*np.sin(v*2.1)*(1+.3*np.sin(v*5+i));q=A0+np.stack([np.cos(an)*(.004+fl)+.010*np.sin(v*3+i)*v,-(Le-.012+v*l),np.sin(an)*(.004+fl)*.8],1)
  sweep(q,np.repeat([[np.cos(an),0,np.sin(an)+1e-3]],20,0),.0072*np.interp(v,[0,.3,.7,1],[.6,1,.7,.06]),.0052*np.interp(v,[0,.3,.7,1],[.7,1,.7,.08]),90+i*3.7,cn=8,flat=.8,W=wb(Le-.012+v*l),v0=.35,v1=1)
 for i in range(9): # flyaways out of the plait
  s0=rng.uniform(.03,.36);sg=rng.choice([-1,1]);v=np.linspace(0,1,18);l=rng.uniform(.06,.13);q=A0+np.stack([sg*(.018+.032*np.sin(v*2.2)),-(s0+v*l),.02*np.sin(v*3+i)],1);sweep(q,np.repeat([[sg,0,.2]],18,0),.0013*(1-v)**.6+.0002,.0011*(1-v)**.6+.0002,200+i*3.3,cn=5,flat=1,kind=6,W=wb(s0+v*l),v0=.4,v1=.9)
 # ribbon: knot, two small loops, two tails with their own bones
 gc=hexc(0x3c5b48);KN=A0+np.array([0,-Le+.004,0]);Wk=wb(np.array([Le]))[0];th=np.linspace(0,2*np.pi,20,endpoint=False);pf_=np.linspace(0,np.pi,8);b=[];
 for a_ in th:
  for p_ in pf_:b.append(KN+np.array([np.cos(a_)*np.sin(p_)*.0125,np.cos(p_)*.0095,np.sin(a_)*np.sin(p_)*.0125]))
 M.add(b,grid(20,8,flip=True),Wk,gc*.95,None,0)
 def band(Q,S,w,W,cl,th_=.0012):
  n=len(Q);Tn=un(np.gradient(Q,axis=0));S=un(S-(S*Tn).sum(1)[:,None]*Tn);Nn=np.cross(Tn,S);V=np.concatenate([Q+S*w[:,None]+Nn*th_,Q-S*w[:,None]+Nn*th_,Q-S*w[:,None]-Nn*th_,Q+S*w[:,None]-Nn*th_]);M.add(V,grid(4,n),np.tile(W,(4,1)),cl,np.stack([np.repeat([0,1,1,0],n),np.tile(np.linspace(0,1,n),4),np.zeros(4*n)],1),0)
 for sg in(1,-1):
  v=np.linspace(0,1,24);al=v*2*np.pi;q=KN+np.stack([sg*(.030*(1-np.cos(al))/2+.004),.013*np.sin(al)*(.6+.4*np.sin(al/2))+.006*np.sin(al/2),-.010-.004*np.sin(al/2)],1);band(q,np.repeat([[0,.25,1.]],24,0),.0085*np.sin(np.pi*np.clip(v,.06,.94))**.5,np.repeat(Wk[None],24,0),gc)
 JT=[]
 for q_,(ln,sx) in enumerate(((.20,.008),(.115,-.008))):
  n=26;v=np.linspace(0,1,n);J0=KN+np.array([sx,-.004,-.010]);q=J0+np.stack([0*v,-v*ln,0*v],1);f=v*(NR-1);i=np.minimum(f.astype(int),NR-2);u=f-i;W=np.zeros((n,N));W[np.arange(n),br+q_*NR+i]+=1-u;W[np.arange(n),br+q_*NR+i+1]+=u;band(q,np.repeat([[1.,0,0]],n,0),np.interp(v,[0,.1,.9,1],[.005,.0095,.0105,.004]),W,gc*1.04);JT.append([J0+np.array([0,-ln*k/(NR-1),0]) for k in range(NR)])
 return JB,JT,JS
