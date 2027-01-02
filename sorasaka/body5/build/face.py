# face: CC0 VRoid sample (HairSample_Female) warped onto the agreed drawing; eyes, lash line and ears rebuilt
import numpy as np,os
from vrm import V
from target import *
from subdiv import loop
from PIL import Image,ImageDraw,ImageFilter
from scipy.interpolate import RBFInterpolator,PchipInterpolator as PC,CubicSpline,LinearNDInterpolator,NearestNDInterpolator
from scipy.spatial import cKDTree
v=V(os.environ.get('VRM','HairSample_Female.vrm'));me=[m for m in v.j['meshes'] if m['name'].startswith('Face')][0];pr=me['primitives']
x=v.acc(pr[0]['attributes']['POSITION'])*[-1000,1000,-1000]+[.3,0,0];uv=v.acc(pr[0]['attributes']['TEXCOORD_0'])
def arc(p,f):
 p=np.array(p,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];return CubicSpline(t,p)(np.asarray(f)*t[-1])
ZL=PC([14,22.8,30,39,48,57,64,72],[114,111.5,112.5,110.5,104.5,95.5,85,70]) # lid line depth over |x|
M=[((0,1620.8,38.6),(0,54,58)),((0,1590.3,78.7),(0,85,105)),((0,1569,91.8),(0,107,121)),((0,1544.1,96.6),(0,132,130)),((0,1522.1,95.4),(0,151,132.3)),((0,1500.1,90.1),(0,171,130)),((0,1490.2,87.9),(0,181,126.8)),((0,1475.1,87.2),(0,193,125.3)),((0,1463.2,89.7),(0,203,128.2)),((0,1456.7,93.9),(0,211,133)),((0,1451.4,100),(0,218,138.6)),((0,1447.3,106),(0,223.5,142.6)),((0,1445.7,106.7),(0,226.3,143.3)),((0,1441.2,103.7),(0,231,141)),((0,1436.3,99.6),(0,236.5,134.8)),((0,1432,98.1),(0,242,129)),
((0,1424,96.6),(0,253.3,128.8)),((0,1422,93.3),(0,256.8,126.5)),((0,1415.4,90.6),(0,264,123.4)),((0,1407.6,85.2),(0,273,115)),((0,1401.3,82.2),(0,281,113.8)),((0,1396.1,80.4),(0,288,112.6)),((0,1390.8,78.6),(0,295,108)),((0,1388.7,75.4),(0,297.4,102)),((0,1391.7,53.7),(0,295,80)),((0,1396.2,38.3),(0,290,58)),
((1.3,1446.9,105),(3.2,224,140.6)),((2.8,1442.1,101.9),(4.6,231.5,137.3)),((4.9,1444.9,99.3),(7,228.5,133.5)),((2.9,1450.8,98.9),(4,217.5,135.3)),((6,1450.2,95.6),(7,218,130.3)),((5.7,1437.8,96.6),(8.6,238,127.5)),((9.8,1442.7,93.6),(11.6,233,121.5)),((6.5,1456.4,91.4),(6.6,209.5,126.2)),((7.7,1463.5,87.7),(8,202,121)),((15.9,1456,88.5),(16,213,116.5)),
((6.6,1424.2,94.4),(9.5,252.4,126.6)),((11.4,1424.2,91.5),(17,253.2,121)),((15.5,1423,88.1),(25.5,254,112.5)),((16.4,1421.8,86.9),(27,255.2,110.5)),((15.9,1420.4,86.7),(26,256.6,110.5)),((7.1,1416.5,89.5),(11.5,263,120.5)),((12.3,1418,88),(19.5,260,115)),((4.8,1408,84.9),(7,272.5,114.3)),((12,1409.5,83),(17,270.5,110)),
((68.4,1438.2,6.5),(67.5,238,22)),((63.6,1429.6,13.7),(61,250.5,28.5)),((56.5,1421.1,23.1),(53.5,261,37.5)),((46.7,1413.1,34.6),(45,270,49)),((36.4,1406.3,45.5),(35,279,62)),((27,1400.7,55),(25.5,286.5,78)), # jaw edge: starts at the front of the ear lobe, drops, then turns forward
((67,1433.6,32.7),(66,240,46)),((59.9,1424.2,39.3),(58,254,54)),((49.2,1415.3,48.1),(46.7,268,66)),((38.2,1408,56),(36.7,276.5,79)),((28.1,1402.3,63.7),(27.5,284,92)),
((59.5,1428.7,5.7),(56,249,23)),((52.9,1420.4,16.6),(49,258.5,31)),((43.8,1412.5,29.1),(41.5,268,43)),((34.1,1405.8,40),(32.5,277.5,56)),((53.2,1430.6,-2.9),(48,251,16)),((39,1416.6,12.3),(36,265,32)),((26.2,1407.3,24.4),(24.5,278,46)),
((71.4,1443.1,27.6),(69.5,233,46)),((14.9,1400.6,76.7),(14.5,286.3,108.5)),((15.9,1396.3,71.2),(15.5,292.6,101)),((5.1,1397,80.1),(6.5,288,112.2)),((74.6,1454,24.6),(72.5,221,50)),((80.2,1471.8,22.7),(75.6,200,48)),((84.7,1487.4,-.2),(79.5,182,9)),((80.3,1470.6,-.7),(77.5,201,11)),((74.8,1453.1,1.4),(74.5,217,14)),((66.3,1439.8,-5.6),(67.5,231,16)),((64.7,1444.7,-16.5),(65,229,8)),((92.3,1540.1,9.5),(85,138,26)),((89.2,1536.8,28.8),(83,138,52)),((88.6,1563,16.1),(84,110,42)),((51.2,1609.6,31.6),(49,65,56)),
((71.3,1444.2,1.6),(71.5,226,18))]
LO=[(26.7,1478.4,75.5),(27,1475.8,75.2),(28.6,1473,74.6),(31.5,1470.5,74),(35.8,1468.7,73.5),(40.6,1467.4,72.8),(45,1466.4,71.3),(49.3,1466.4,69.1),(53.6,1467.8,66.6),(57.2,1470,64.3),(59.6,1472.2,63),(61.3,1474.7,62.1),(62.9,1477.6,61.2)]
UP=[(63.2,1480.7,61.2),(61.3,1483.8,62.8),(58.1,1486.6,65.2),(54.7,1488.9,67.8),(50.6,1490.7,70.5),(45.5,1492,73.4),(40.2,1492.2,75.7),(35.5,1490.9,76.8),(31.6,1488.5,76.9),(29,1485,76.4),(27.4,1481.4,75.8)]
al=lambda p:np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(p)[:,:2],axis=0).T))]
c=al(LO+[UP[0]]);q=arc(EYE_LO[::-1],c[:-1]/c[-1]);M+=[(s,(a,b,float(ZL(a)))) for s,(a,b) in zip(LO,q)]
c=al([LO[-1]]+UP+[LO[0]]);q=arc(EYE_UP[::-1],c[1:-1]/c[-1]);M+=[(s,(a,b,float(ZL(a))+.4)) for s,(a,b) in zip(UP,q)]
my=lambda a:np.interp(a,MOUTH[:,0],MOUTH[:,1])
for a,b,z in[(1.7,1421,89),(3.6,1421,88.9),(5.9,1421.1,88.5),(8.2,1421.2,88.1),(10.1,1421.4,87.8),(11.5,1421.5,87.5),(12.45,1421.5,87.2),(0,1421,89)]:
 X_=a*1.9;M.append(((a,b,z),(X_,float(my(X_)),123.2-15.5*(X_/23.7)**2)))
S=[];D=[]
for s,d in M:
 for g in((1,-1) if s[0] else (1,)):S.append((g*s[0],s[1],s[2]));D.append((g*d[0],1979-d[1],d[2]))
S=np.array(S,float);D=np.array(D,float);rbf=RBFInterpolator(S,D,kernel='linear',degree=1,smoothing=.05)
P=[];U=[];K=[];T=[];EARF=[];n=0
def add(p,u,k,t,ear=0):
 global n
 P.append(np.asarray(p,float));U.append(np.asarray(u,float));K.append(np.full(len(p),k));EARF.append(np.full(len(p),ear));T.append(np.asarray(t,int)+n);n+=len(p)
# --- skin: weld, warp, subdivide (smooth nose, chin and outline)
t=v.acc(pr[7]['indices']).reshape(-1,3).astype(int);key=np.c_[np.round(x,1),np.round(uv,3)];_,f,i=np.unique(key,axis=0,return_index=True,return_inverse=True);i=i.ravel();t=i[t];us=np.unique(t);rm=np.zeros(len(f),int);rm[us]=np.arange(len(us));t=rm[t];sx=rbf(x[f[us]]);su=uv[f[us]]
sx=.5*(sx+(sx*[-1,1,1])[cKDTree(sx).query(sx*[-1,1,1])[1]])
# lips meet exactly: pair the two edges of the mouth opening
E0=np.sort(np.r_[t[:,:2],t[:,1:],t[:,[2,0]]],1);e0,c0=np.unique(E0,axis=0,return_counts=True);bd0=np.unique(e0[c0==1]);mo=bd0[(np.abs(sx[bd0,0])<25)&(sx[bd0,2]>100)&(np.abs(1979-sx[bd0,1]-257)<6)]
for i_ in mo:
 a=abs(sx[i_,0]);sx[i_,1]=1979-float(my(a));sx[i_,2]=123.2-15.5*(a/23.7)**2
# a skirt turns the open rim of the face inwards, so the outline closes along jaw and ear
E1=np.r_[t[:,:2],t[:,1:],t[:,[2,0]]];st=set(map(tuple,E1));rim=[(a,b) for a,b in st if (b,a) not in st];rim=[(a,b) for a,b in rim if sx[a,2]<62 and sx[b,2]<62];rv=sorted({a for q in rim for a in q});nw={a:len(sx)+i for i,a in enumerate(rv)}
sk=sx[rv]*[.84,1,1]+[0,0,-13.];sk[:,1]+=np.where(sx[rv,1]<1979-240,5,0);sx=np.r_[sx,sk];su=np.r_[su,su[rv]];t=np.r_[t,[(b,a,nw[a]) for a,b in rim],[(b,nw[a],nw[b]) for a,b in rim]]
for _ in range(2):
 t0=t;sx,t=loop(sx,t0);su,_t=loop(np.c_[su,np.zeros(len(su))],t0);su=su[:,:2]
nr=np.cross(sx[t[:,1]]-sx[t[:,0]],sx[t[:,2]]-sx[t[:,0]])
if nr[:,2].sum()<0:t=t[:,::-1]
fr=(sx[:,2]>30);SZ=LinearNDInterpolator(np.c_[sx[fr][:,0],1979-sx[fr][:,1]],sx[fr][:,2]);SN=NearestNDInterpolator(np.c_[sx[fr][:,0],1979-sx[fr][:,1]],sx[fr][:,2])
def zs(a,b):
 z=SZ(a,b);return np.where(np.isnan(z),SN(a,b),z)
# --- texture: everything is drawn once in front view and carried to the skin by position
Q=14;W,H=int(180*Q),int(230*Q);X0,Y0=-90,90;cv=lambda p:[((a-X0)*Q,(b-Y0)*Q) for a,b in p];mir=lambda p:np.array(p)*[-1,1]
skinc=(246,198,162)
pt=Image.new('RGBA',(W,H),skinc+(0,))
def lay(fn,col,blur,op):
 m=Image.new('L',(W,H),0);fn(ImageDraw.Draw(m));m=m.filter(ImageFilter.GaussianBlur(blur*Q)) if blur else m
 m=m.point(lambda a:int(a*op));l=Image.new('RGBA',(W,H),col+(255,));l.putalpha(m);pt.alpha_composite(l)
def both(d,poly,k='polygon',**kw):
 for g in(poly,mir(poly)):getattr(d,k)(cv(g),fill=255,**kw)
def taper(d,c,w):# line with varying width, c: curve pts, w: widths along it
 c=arc(c,np.linspace(0,1,60));tg=np.gradient(c,axis=0);nn=np.c_[-tg[:,1],tg[:,0]]/np.hypot(*tg.T)[:,None];ww=np.interp(np.linspace(0,1,60),np.linspace(0,1,len(w)),w)[:,None]/2;both(d,np.r_[c+nn*ww,(c-nn*ww)[::-1]])
# soft colour
lay(lambda d:both(d,np.array([(30,206),(62,204),(64,222),(46,232),(30,222)])),(244,150,120),7,.20)
lay(lambda d:both(d,np.r_[CREASE,EYE_UP[::-1]]),(226,142,112),1.6,.42)
lay(lambda d:both(d,np.array([(15,178),(25,172),(24,184),(17,194)])),(224,150,118),3.2,.30) # shade beside the bridge
lay(lambda d:d.polygon(cv([(-9,233),(9,233),(6,244),(0,246),(-6,244)]),fill=255),(226,132,104),1.5,.40)
lay(lambda d:d.polygon(cv([(-2.6,196),(2.6,196),(2.4,232),(-2.4,232)]),fill=255),(255,230,206),2.4,.34)
# brows
br=np.r_[arc(BROW_T,np.linspace(0,1,40)),arc(BROW_B,np.linspace(0,1,40))[::-1]]
lay(lambda d:both(d,br),(150,108,66),.45,.93);lay(lambda d:taper(d,arc(BROW_B,np.linspace(.12,.95,20))-[0,.5],[.5,1.3,.6]),(112,76,46),.4,.55)
# double-lid crease, nostrils, nose base
lay(lambda d:taper(d,CREASE,[.25,.9,.85,.2]),(146,84,66),.22,.85)
lay(lambda d:taper(d,NOST,[.5,1.7,.6]),(128,62,48),.3,.9);lay(lambda d:d.line(cv(arc(NOSEB,np.linspace(.2,.8,20))),fill=255,width=int(.7*Q)),(196,110,86),.45,.55)
# lips
up=np.r_[arc(np.r_[mir(LIP_T)[::-1],LIP_T],np.linspace(0,1,60)),arc(np.r_[mir(MOUTH[:4])[::-1],MOUTH[1:4]],np.linspace(0,1,60))[::-1]]
lo=np.r_[arc(np.r_[mir(MOUTH[:4])[::-1],MOUTH[1:4]],np.linspace(0,1,60)),arc(np.r_[mir(LIP_B)[::-1],LIP_B[1:]],np.linspace(0,1,60))[::-1]]
lay(lambda d:d.polygon(cv(up),fill=255),(226,138,120),.55,.80);lay(lambda d:d.polygon(cv(lo),fill=255),(240,160,140),.7,.80)
lay(lambda d:d.ellipse([*cv([(-7,260.6)])[0],*cv([(7,264.5)])[0]],fill=255),(255,206,186),1.1,.5)
lay(lambda d:d.ellipse([*cv([(-9,268.6)])[0],*cv([(9,272)])[0]],fill=255),(222,140,112),1.3,.40)
ml=np.r_[mir(MOUTH)[::-1],MOUTH[1:]];lay(lambda d:taper(d,ml,[1.1,1.0,.75,.8,.75,1.0,1.1]),(138,62,50),.16,.95)
pt.save('paint.png');PA=np.asarray(pt)
AT=2048;CS=1400;at=np.zeros((AT,AT,4),np.uint8);at[...,:3]=skinc
def bake(p,u,tr,cell):# raster the uv triangles, sample the front drawing at each texel's x,y
 a=np.asarray(cell);px=u*[a[2],a[3]]+a[:2]
 for tri in tr:
  q=px[tri];lo_=np.floor(q.min(0)-1.5).astype(int);hi=np.ceil(q.max(0)+1.5).astype(int);gx,gy=np.meshgrid(np.arange(lo_[0],hi[0]+1),np.arange(lo_[1],hi[1]+1));d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
  if abs(d)<1e-9:continue
  w0=((q[1,1]-q[2,1])*(gx+.5-q[2,0])+(q[2,0]-q[1,0])*(gy+.5-q[2,1]))/d;w1=((q[2,1]-q[0,1])*(gx+.5-q[2,0])+(q[0,0]-q[2,0])*(gy+.5-q[2,1]))/d;w2=1-w0-w1;e=.35;ok=(w0>-e)&(w1>-e)&(w2>-e)&(gx>=0)&(gy>=0)&(gx<AT)&(gy<AT)
  pp=w0[ok][:,None]*p[tri[0]]+w1[ok][:,None]*p[tri[1]]+w2[ok][:,None]*p[tri[2]];ix=np.clip(((pp[:,0]-X0)*Q).astype(int),0,W-1);iy=np.clip(((1979-pp[:,1]-Y0)*Q).astype(int),0,H-1);col=PA[iy,ix].copy();col[pp[:,2]<55,3]=0;at[gy[ok],gx[ok]]=col
bake(sx,su,t,(0,0,CS,CS));add(sx,su*CS/AT,0,t)
# --- mouth interior
p=pr[0];t=v.acc(p['indices']).reshape(-1,3).astype(int);u_,i=np.unique(t,return_inverse=True);q=rbf(x[u_]);q[:,2]-=6;mt=v.img(v.j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index'])[0].convert('RGBA').resize((256,256));at[1420:1676,0:256]=np.asarray(mt);add(q,(uv[u_]*256+[0,1420])/AT,1,i.reshape(-1,3))
# --- eyes: white (patch behind the opening), iris disc, both following the lid curve
full=np.r_[EYE_UP,EYE_LO[1:-1]];ec=np.array([39,193.])
def ring(cx,cy,rf,nr_,na):
 a=np.linspace(0,2*np.pi,na,endpoint=False);pts=[(cx,cy)];uv_=[(.5,.5)]
 for k in range(1,nr_+1):
  for b in a:r=rf(b)*k/nr_;pts.append((cx+r[0],cy+r[1]));uv_.append((.5+.5*np.cos(b)*k/nr_,.5+.5*np.sin(b)*k/nr_))
 tr=[(0,1+(j+1)%na,1+j) for j in range(na)]
 for k in range(1,nr_):
  for j in range(na):A=1+(k-1)*na+j;B=1+(k-1)*na+(j+1)%na;tr+=[(A,B,A+na),(B,B+na,A+na)]
 return np.array(pts),np.array(uv_),np.array(tr)
dn=arc(np.r_[full,full[:1]],np.linspace(0,1,240));an=np.arctan2(dn[:,1]-ec[1],dn[:,0]-ec[0]);rd=np.hypot(*(dn-ec).T);o=np.argsort(an);rr=lambda b:np.interp((b+np.pi)%(2*np.pi)-np.pi,an[o],rd[o],period=2*np.pi)
# iris texture
n_=512;Yg,Xg=np.mgrid[0:n_,0:n_];X1,Y1=(Xg+.5)/n_*2-1,(Yg+.5)/n_*2-1;r=np.hypot(X1,Y1);ss=lambda a,b,q:np.clip((q-a)/(b-a),0,1)**2*(3-2*np.clip((q-a)/(b-a),0,1));mx=lambda c,d,m:c*(1-m[...,None])+np.array(d,float)*m[...,None]
col=mx(np.zeros((n_,n_,3))+np.array([70,112,152.]),(150,196,226),ss(-.25,.85,Y1));th=np.arctan2(Y1,X1);col*=(1+.05*np.sin(th*34)*ss(.35,.7,r)*(1-ss(.8,.95,r)))[...,None]
col=mx(col,(44,66,92),ss(.80,.93,r));col=mx(col,(36,54,78),(1-ss(-.62,-.12,Y1))*.62);col=mx(col,(20,28,42),1-ss(.33,.42,np.hypot(X1,Y1+.02)));col=mx(col,(186,218,238),(1-ss(.16,.34,np.hypot((X1-.05)*.7,Y1-.62)))*.55)
hl=1-ss(.13,.19,np.hypot((X1+.30),(Y1+.34)*.85));col=mx(col,(250,253,255),hl);hl2=1-ss(.05,.09,np.hypot(X1-.30,Y1-.22));col=mx(col,(225,240,250),hl2*.8)
at[1420:1932,300:812,:3]=col.clip(0,255).astype('u1');at[1420:1932,300:812,3]=((1-ss(.95,1.,r))*255).astype('u1')
for g in(1,-1):
 p_,u_,t_=ring(*ec,lambda b:(rr(b)+3.6)*np.array([np.cos(b),np.sin(b)]),6,40);z=ZL(np.abs(p_[:,0]))-2.0;q=np.c_[g*p_[:,0],1979-p_[:,1],z];add(q,np.full((len(q),2),.999),2,t_ if g<0 else t_[:,::-1])
 cx,cy,rx,ry=IRIS;p_,u_,t_=ring(cx,cy,lambda b:np.array([rx*np.cos(b),ry*np.sin(b)])*1.0,5,40);z=ZL(np.abs(p_[:,0]))-1.5;q=np.c_[g*p_[:,0],1979-p_[:,1],z]
 uu=u_.copy();uu[:,0]=uu[:,0] if g>0 else 1-uu[:,0];add(q,(uu*510+[301,1421])/AT,3,t_ if g<0 else t_[:,::-1])
# --- lash line: crisp ribbons lying on the lid
LT=fx([(757,466),(778,426),(808,386),(850,354),(900,339),(950,344),(995,362),(1032,383),(1073,398)]);LB=np.r_[EYE_UP[1:]*1.,fx([(1040,414),(1073,399)])];LB=np.r_[fx([(758,468)]),LB]
def ribbon(a,b,za,zb,m=48):
 a=arc(a,np.linspace(0,1,m));b=arc(b,np.linspace(0,1,m))
 for g in(1,-1):
  q=np.r_[np.c_[g*a[:,0],1979-a[:,1],zs(a[:,0],a[:,1])+za],np.c_[g*b[:,0],1979-b[:,1],zs(b[:,0],b[:,1])+zb]];tr=[]
  for j in range(m-1):tr+=[(j,j+m,j+1),(j+1,j+m,j+1+m)]
  add(q,np.full((len(q),2),.999),5,np.array(tr))
s=np.linspace(0,1,48);ribbon(LT,LB,.9+2.6*np.sin(np.pi*np.clip(s*1.05,0,1))**.6,.35+.3*s)
def tri(*c,z=1.2):
 c=fx(c)
 for g in(1,-1):add(np.c_[g*c[:,0],1979-c[:,1],zs(c[:,0],c[:,1])+np.array([1.,1.,z])],np.full((3,2),.999),5,[(0,1,2)])
tri((972,354),(998,368),(1022,344),z=3);tri((1000,368),(1028,386),(1054,368),z=2.6)
ll=arc(EYE_LO,np.linspace(0,.52,20));w=np.linspace(1.5,.12,20)[:,None];tg=np.gradient(ll,axis=0);nn=np.c_[-tg[:,1],tg[:,0]]/np.hypot(*tg.T)[:,None];nn*=np.sign((nn*(ll-ec)).sum(1))[:,None];ribbon(ll-nn*.15,ll+nn*w*.8,.45,.45,24)
# --- ears: CC0 MakeHuman ear, rounded and placed on the drawing
import earx
EX,ET,Ee,_=earx.get();c=np.array([68.,626.,40.])
EX,ET,Ee,_=earx.get();c=np.array([67.7,0,49.8]);rl=EX-c
b=(rl[:,2]<3.6)&(rl[:,2]>-20.5)&(EX[:,1]<636.8)&(EX[:,1]>583.5)&(EX[:,0]>40)&~((rl[:,2]<-12)&(rl[:,0]<-9))
t=ET[b[ET].all(1)];t=t[~((rl[t,0]<1.5)&(rl[t,2]<-8.5)).all(1)];from scipy.sparse.csgraph import connected_components;from scipy.sparse import csr_matrix
us=np.unique(t);rm=np.zeros(len(EX),int);rm[us]=np.arange(len(us));t=rm[t];q=rl[us];yy=EX[us,1]
_,lb=connected_components(csr_matrix((np.ones(3*len(t)),(np.r_[t[:,0],t[:,1],t[:,2]],np.r_[t[:,1],t[:,2],t[:,0]])),shape=(len(us),)*2),directed=False);kp=lb==np.bincount(lb).argmax()
E_=np.sort(np.r_[t[:,:2],t[:,1:],t[:,[2,0]]],1);e_,cn=np.unique(E_,axis=0,return_counts=True);bd=np.unique(e_[cn==1])
yt=178+(635.5-yy)*1.2;p=np.c_[76+1.33*q[:,0]+3*np.clip((yt-205)/30,0,1),1979-yt,10+1.27*q[:,2]]
ym=np.arange(178,241,2.);B_=lambda y:np.interp(y,[178,200,225,240],[78,76.5,71,66])
TX=PC([176,180,187,194,203,212,222,231,240],[89,93.5,96.2,96.4,94.5,91,84.5,77.5,70]);TB=PC([176,180,185,194,202,212,222,231,236,240],[1,-7,-12,-14.3,-14,-10.5,-4.5,2.5,7,9])
ox=np.array([p[np.abs(yt-a)<3.2,0].max() if (np.abs(yt-a)<3.2).any() else np.nan for a in ym]);oz=np.array([p[(np.abs(yt-a)<3.2)&(p[:,0]>B_(a)+3),2].min() if ((np.abs(yt-a)<3.2)&(p[:,0]>B_(a)+3)).any() else np.nan for a in ym])
f5=lambda a:np.convolve(np.pad(np.interp(ym,ym[~np.isnan(a)],a[~np.isnan(a)]),2,mode='edge'),np.ones(5)/5,'valid');ox,oz=f5(ox),f5(oz)
b_=B_(yt);o_=np.maximum(p[:,0]-b_,0);p[:,0]=np.where(p[:,0]>b_,b_+o_*(TX(np.clip(yt,176,240))-b_)/np.maximum(np.interp(yt,ym,ox)-b_,2),p[:,0]);ZF=13.;k_=(TB(np.clip(yt,176,240))-ZF)/np.minimum(np.interp(yt,ym,oz)-ZF,-4);p[:,2]=np.where(p[:,2]<ZF,ZF+(p[:,2]-ZF)*k_,p[:,2])
p[:,0]-=1.1*np.maximum(3-p[:,2],0)*np.clip((8-o_)/8,0,1);p[:,0]-=.5*np.maximum(p[:,2]-12,0)**2*.3 # cheek side of the patch dives under the face
nb=np.zeros(len(p));nb[bd]=1;e2_=np.r_[e_,e_[:,::-1]]
for w_ in(.5,.18):
 z_=nb.copy();np.maximum.at(z_,e2_[:,0],np.where(nb[e2_[:,1]]>w_*1.01,w_,0));nb=z_
p[:,0]-=16*nb*np.clip((14-o_)/12,0,1) # rim of the patch dives inside the head
t=t[kp[t[:,0]]];us=np.unique(t);rm=np.zeros(len(p),int);rm[us]=np.arange(len(us));p,t=loop(p[us],rm[t]);p,t=loop(p,t)
for g in(1,-1):add(p*[g,1,1],np.full((len(p),2),.999),0,t if g>0 else t[:,::-1],1)
at[2000:,2000:]=(*skinc,0)
P=np.concatenate(P);U=np.concatenate(U);K=np.concatenate(K);EA=np.concatenate(EARF);T=np.concatenate(T)
# cavity for soft shading (ear folds, nose, lips)
N=len(P);e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);A=csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N));dg=np.maximum(np.asarray(A.sum(1)).ravel(),1);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);nn=np.zeros((N,3))
for k in range(3):np.add.at(nn,T[:,k],f)
nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None];L=(A@P)/dg[:,None]
for _ in range(5):L=(A@L)/dg[:,None]
C=((L-P)*nn).sum(1);C=np.where(EA>0,np.clip(C/1.6,-1,1),0)
np.savez('face.npz',P=P,U=U,K=K,T=T,E=EA,C=C);Image.fromarray(at).save('face.png');print('face',len(P),len(T))
