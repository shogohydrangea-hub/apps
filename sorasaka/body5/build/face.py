# CC0 VRoid sample (HairSample_Female) face, warped onto the reference drawing with a smooth 3D RBF
import numpy as np,os
from vrm import V
from PIL import Image,ImageDraw,ImageFilter
from scipy.interpolate import RBFInterpolator
M=[((0,1620.8,38.6),(0,54,58)),((0,1590.3,78.7),(0,85,107)),((0,1544.1,96.6),(0,130,128)),((0,1511.8,92.9),(0,160,129)),((0,1475.1,87.2),(0,189,125)),((0,1456.7,93.9),(0,208,133)),((0,1445.7,106.7),(0,222,143.5)),((0,1436.3,99.6),(0,235,131)),((0,1424,96.6),(0,249.5,130.5)),((0,1421,89),(0,256,126)),((0,1415.4,90.6),(0,264.5,126)),((0,1407.6,85.2),(0,275,118)),((0,1396.1,80.4),(0,287,115)),((0,1388.7,75.4),(0,298,105)),((0,1391.7,53.7),(0,299,80)),((0,1396.2,38.3),(0,296,60)),
((26.7,1478,75.5),(24.5,194,112)),((63,1479,61.2),(62.5,188,97)),((42,1492.2,75),(43,178.5,113)),((45,1466.4,71.5),(43,203,109)),((12.3,1421.5,87.3),(18.5,253.6,117)),
((48.9,1415.3,48.1),(45,271.5,72)),((27.8,1402.3,63.7),(27,286,90)),((63.3,1429.6,13.7),(61,253,34)),((71.1,1443.1,27.6),(68,236,52)),((74.6,1454,24.6),(73,221,50)),((80.2,1471.8,22.7),(77,200,48)),((84.4,1487.4,0),(80,182,24)),((89.2,1536.8,28.8),(85,138,52)),((88.6,1563,16.1),(84,110,42)),((51.2,1609.6,31.6),(49,65,56)),
((96.5,1503.9,-21.3),(91,177,2)),((73,1437.7,-8.7),(75,236,13)),((107.9,1470.1,-32.2),(97,196,-9)),((71,1444.2,1.6),(72,230,23)),((101.4,1469.5,-41.1),(92,196,-17)),((25.9,1407.3,24.4),(27,283,46)),((52.9,1430.6,-2.9),(49,256,16))]
S=[];D=[]
for s,d in M:
 for g in((1,-1) if s[0] else (1,)):S.append((g*s[0],s[1],s[2]));D.append((g*d[0],1979-d[1],d[2]))
S=np.array(S,float);D=np.array(D,float);rbf=RBFInterpolator(S,D,kernel='linear',degree=1,smoothing=.5)
v=V(os.environ.get('VRM','HairSample_Female.vrm'));me=[m for m in v.j['meshes'] if m['name'].startswith('Face')][0]
pr=me['primitives'];x=v.acc(pr[0]['attributes']['POSITION'])*[-1000,1000,-1000]+[.3,0,0];uv=v.acc(pr[0]['attributes']['TEXCOORD_0'])
at=Image.new('RGBA',(1024,1024));cell={}
def put(k,im,box):at.paste(im.convert('RGBA').resize(box[2:],3),box[:2]);cell[k]=box
def tex(p):return v.img(v.j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index'])[0].convert('RGBA')
parts={}
def brow(i):
 r,g,b,a=i.split();a=a.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(2.5));return Image.merge('RGBA',(r,g,b,a))
for p in pr:parts.setdefault(v.j['materials'][p['material']]['name'][11:],[]).append(p)
sk=tex(parts['Face_00_SKIN'][0]);a=np.asarray(sk).astype(float)
# remove the painted frown marks by local fill
for cx in(200,300):
 x0,x1,y0,y1=int((cx-26)*2.048),int((cx+26)*2.048),int(222*2.048),int(262*2.048);p_=a[y0:y1,x0:x1];yy=np.linspace(0,1,y1-y0)[:,None,None];a[y0:y1,x0:x1]=p_[:1]*(1-yy)+p_[-1:]*yy
sk=Image.fromarray(a.clip(0,255).astype('u1'));dr=Image.new('RGBA',sk.size);d=ImageDraw.Draw(dr);mx,my=512,int(378.5*2.048)
d.polygon([(mx-52,my),(mx-18,my-11),(mx,my-8),(mx+18,my-11),(mx+52,my)],fill=(236,112,104,175));d.polygon([(mx-46,my+1),(mx+46,my+1),(mx+24,my+17),(mx-24,my+17)],fill=(242,128,116,175));dr=dr.filter(ImageFilter.GaussianBlur(4));sk.alpha_composite(dr)
d=ImageDraw.Draw(sk);d.line([(mx-54,my-2),(mx-20,my+1),(mx,my-1),(mx+20,my+1),(mx+54,my-2)],fill=(158,66,58,255),width=3)
put('Face_00_SKIN',sk,(0,0,640,640));put('EyeWhite_00_EYE',tex(parts['EyeWhite_00_EYE'][0]),(640,0,256,128));put('FaceEyeline_00_FACE',tex(parts['FaceEyeline_00_FACE'][0]),(0,640,512,128));put('FaceEyelash_00_FACE',tex(parts['FaceEyelash_00_FACE'][0]),(512,640,512,128));put('FaceBrow_00_FACE',brow(tex(parts['FaceBrow_00_FACE'][0])),(0,768,512,128));put('EyeHighlight_00_EYE',tex(parts['EyeHighlight_00_EYE'][0]),(512,768,256,128));put('FaceMouth_00_FACE',tex(parts['FaceMouth_00_FACE'][0]),(640,128,128,128))
# iris repainted blue-grey after the drawing, original alpha kept
ir=tex(parts['EyeIris_00_EYE'][0]);al=np.asarray(ir)[...,3].astype(float)/255;h,w=al.shape;Y,Xg=np.mgrid[0:h,0:w];o=np.zeros((h,w,4))
for c in(0,1):
 m=(Xg>=c*w//2)&(Xg<(c+1)*w//2);ys,xs=np.nonzero(m&(al>.5));cx,cy=xs.mean(),ys.mean();rx,ry=np.ptp(xs)/2,np.ptp(ys)/2;r=np.hypot((Xg-cx)/rx,(Y-cy)/ry);t=np.clip((Y-cy)/ry*.5+.5,0,1)[...,None]
 col=np.array([52,74,92])*(1-t)+np.array([142,176,192])*t;ring=np.clip((r-.80)/.16,0,1)[...,None];col=col*(1-ring)+np.array([40,46,56])*ring;pu=np.clip((.40-np.hypot((Xg-cx)/rx,(Y-cy+ry*.02)/ry))/.07,0,1)[...,None];col=col*(1-pu)+np.array([24,28,36])*pu;top=np.clip((-.42-(Y-cy)/ry)/.25,0,1)[...,None]*.7;col=col*(1-top)+np.array([30,36,46])*top
 o[...,:3]=np.where(m[...,None],col,o[...,:3])
o[...,3]=al*255;put('EyeIris_00_EYE',Image.fromarray(o.clip(0,255).astype('u1')),(0,896,512,128)) if 0 else put('EyeIris_00_EYE',Image.fromarray(o.clip(0,255).astype('u1')),(768,0+128,256,128))
order=[('Face_00_SKIN',0),('FaceMouth_00_FACE',1),('EyeWhite_00_EYE',2),('EyeIris_00_EYE',3),('EyeHighlight_00_EYE',4),('FaceEyeline_00_FACE',5),('FaceEyelash_00_FACE',6),('FaceBrow_00_FACE',7)]
P=[];U=[];K=[];T=[];n=0
for k,c in order:
 for p in parts[k]:
  t=v.acc(p['indices']).reshape(-1,3).astype(int);u,i=np.unique(t,return_inverse=True);b=cell[k];q=uv[u]%1. if k!='Face_00_SKIN' else uv[u];P.append(rbf(x[u]));U.append(np.stack([(b[0]+q[:,0]*b[2])/1024,(b[1]+q[:,1]*b[3])/1024],1));K.append(np.full(len(u),c));T.append(i.reshape(-1,3)+n);n+=len(u)
P=np.concatenate(P);U=np.concatenate(U);K=np.concatenate(K);T=np.concatenate(T)
q=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
if (q[K[T[:,0]]==0][:,2]).sum()<0:T=T[:,::-1]
np.savez('face.npz',P=P,U=U,K=K,T=T);at.save('face.png')
