import bpy,math,os
from mathutils import Vector as V
from math import sin,cos,pi,sqrt
bpy.ops.wm.read_factory_settings(use_empty=True)
P=[];F=[];C=[];tags=[]
tag='body'
def clamp(x):return min(1,max(0,x))
def sm(x):
 t=clamp(x);return t*t*(3-2*t)
def add(p,c,k=1):
 P.append(V(p));tags.append(tag)
 C.append(tuple(min(1,(int(c[i:i+2],16)/255)**2.2*k) for i in [0,2,4])+(1,))
 return len(P)-1
def grid(rows,wrap=True,rev=False):
 for a,b in zip(rows,rows[1:]):
  for j in range(len(a)-(not wrap)):
   i=(j+1)%len(a);f=(a[j],a[i],b[i],b[j]);F.append(f[::-1] if rev else f)
def smooth(arr,n):
 a=[V(i) for i in arr]
 for i in range(len(a)-1):
  p,q,r,s=a[max(0,i-1)],a[i],a[i+1],a[min(i+2,len(a)-1)]
  for j in range(n):
   t=j/n;yield q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p)))
 yield a[-1]
def loft(c,data,n=20,sub=2,fold=0,tilt=0):
 rows=[]
 n=max(6,round(n*.69));sub=1 if len(data)<5 else sub
 for z,x,y,w,d in smooth(data,sub):
  row=[]
  for j in range(n):
   a=2*pi*j/n;k=1+fold*(.7*sin(6*a+.07*z)+.3*sin(9*a))
   row.append(add((x+w*k*cos(a),y+d*k*sin(a),z+tilt*cos(a)),c,(.9+.1*sin(a)+.14*cos(a))*(1+3*(k-1))))
  rows.append(row)
 grid(rows,True,True)
 for row,flip in [(rows[0],False),(rows[-1],True)]:
  m=add(sum((P[i] for i in row),V())/n,c)
  for i in range(n):
   a,b=row[i-1],row[i];F.append((a,m,b) if flip else (a,b,m))
def tube(c,pts,r,n=7,sub=2,flat=1):
 n=max(4,n-4);sub=1 if len(pts)>6 or len(pts)<4 or n<6 else min(sub,2);path=list(smooth(pts,sub));rows=[];prior=None
 for i,p in enumerate(path):
  t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
  u=prior if prior is not None else (V((0,1,0)) if abs(t.y)<.9 else V((1,0,0)))
  u=(u-u.dot(t)*t).normalized();prior=u;v=t.cross(u)
  a=i/(len(path)-1);rad=r(a) if callable(r) else r
  rows.append([add(p+rad*(u*(flat*cos(j*2*pi/n))+v*sin(j*2*pi/n)),c,.94+.08*cos(j*2*pi/n)) for j in range(n)])
 grid(rows,True,True)
def egg(c,p,r,n=9,m=5):
 x,y,z=p;w,d,h=r
 loft(c,[(z-h*cos(i*pi/m),x,y,w*max(.015,sin(i*pi/m)),d*max(.015,sin(i*pi/m))) for i in range(m+1)],n,1)
skin='ffc49e';cream='fff0ce';dark='47262a';leather='743d2a';tan='ac6038';gold='efb953';light='ffe19a';green='155348';jade='337b61';hair='dc883b'
def band(c,x,y,z,w,d,h,tilt=0):
 loft(c,[(z-h/2,x,y,w,d),(z+h/2,x,y,w,d)],18,1,tilt=tilt)
def wing(x,y,z,a,sz):
 for side in [-1,1]:
  tube(gold,[(x,y,z),(x+sz*.5*side,y,z+sz*.55),(x+sz*side,y-.15,z+sz*.9)],lambda t:.05+sz*.21*sin(pi*t),6,2,.35)
 egg(light,(x,y,z-.25*sz),(.16*sz,.25,.21*sz),8,4)
# fitted bodice and gathered linen
loft(skin,[(88,0,0,12,9),(100,0,0,14,10),(108,0,0,11,8.3),(116,0,0,11.8,8.8),(132,0,0,15,10),(139,0,0,16,7),(142,0,0,6,5),(151,0,-1,4.3,4.7)])
loft(cream,[(111,0,0,12,9),(113,0,0,13.1,9.5),(118,0,0,12.5,9.3),(132,0,-1,16,11),(138,0,0,17,8),(142,0,0,6,5)],32,2,.033)
loft('53342b',[(114,0,0,12.8,10),(118,0,0,12.6,9.9),(124,0,-.4,14.4,11),(131,0,-1,16.7,11.6),(137,0,0,16.4,8.8),(141,0,0,7,6)],28)
for z,w,d in [(114.5,13,10.2),(116,12.9,10.15),(140,10.5,7.4)]:band(tan,0,0,z,w,d,.55)
for k in [-1,1]:
 tube(tan,[(k*3,10,115),(k*3.8,10.5,125),(k*6,10,131),(k*8,7.6,138)],.45)
 for i in range(5):
  z=116+2.8*i;x=3+.25*i
  egg(gold,(k*x,10.5,z),(.52,.38,.5),8,4)
  tube('e6a966',[(k*x,10.65,z),(-k*(x+.25),10.8,z+2.8)],.21,5,1)
# legs, high boots and cuffs
for k in [-1,1]:
 tag='leg'+str(k)
 def leg(c,rows,n=18,sub=2,fold=0,tilt=0):loft(c,[(z,k*x,y,w,d) for z,x,y,w,d in rows],n,sub,fold,tilt*k)
 leg(skin,[(10,12,0,3.1,3.4),(21,12,0,4.5,5),(35,12,1.3,5.65,6.1),(44,11.6,-.3,4.55,4.85),(49,11.3,-1.4,4.65,5.25),(53,11,-1,4.8,5.1),(61,10,-.7,6.24,6.55),(73,9.65,0,7.72,8.5),(83,9,.4,8.1,9.6),(91,8,.1,8.7,10.2),(96,8,0,7.5,8.3)],22,2)
 leg(dark,[(.4,12,-4.7,5.3,11.25),(2.5,12,-4.7,5.65,11.6),(3.7,12,-4.7,5.65,11.6)],20,1)
 leg(leather,[(3.5,12,-4.7,5.65,11.4),(6,12,-4.8,5.55,11.3),(8,12,-3.6,5.25,9.8),(12,12,-.4,4.55,5.8),(14,12,0,4.6,5.2),(17,12,0,5.1,5.7),(19,12,0,4.7,5.1),(24,12,.4,5.1,5.6),(32,12,1,6,6.6),(36,12,1,6.2,6.7)],20,2,.018)
 leg('99512e',[(30,12,1,6.85,7.4),(34,12,1,6.7,7.2),(37,12,1,6.55,7.1)],20,2,.012,2)
 for z,y,w,d,h,c,tilt in [(4,-4.7,5.8,11.7,.65,tan,0),(12.8,0,5,6,2.8,'ac683d',1),(20,.1,5.2,5.65,2.2,dark,-1.7),(30,1,6.9,7.5,.65,gold,2),(37,1,6.65,7.25,.55,tan,2)]:band(c,k*12,y,z,w,d,h,k*tilt)
 tube('ba7044',[(12*k,6,9),(12*k,6,17),(12*k,6,24),(12*k,7.5,32)],.36)
 egg(gold,(15*k,4.5,19),(1.1,.6,1.15),9,5);wing(k*12,8.52,32,0,2)
 tag='body'
 leg('b97242',[(80,9,.3,8.84,10.3),(84,9,.6,8.9,10.7),(90,8.2,.7,9.15,11.15),(96,7.55,0,8.55,10.3),(102,7,0,7,8.7)],24,2,0,1)
 band('d89455',9*k,.3,81.1,9.27,10.93,2.8,k)
 tube('8b472d',[(k*17.7,.3,81),(k*17.45,.6,90),(k*15,.5,99)],.28)
 tube('efb778',[(k*4,10.9,93),(k*5,11.6,87),(k*9,11.8,85.5),(k*12,10.7,87),(k*13,10.25,93),(k*4,10.9,93)],.18,5,2)
tag='body'
loft('b97242',[(88,0,.1,15.9,9.1),(92,0,.4,17.35,10.5),(98,0,0,15.8,10.6),(103,0,0,14.2,10)],28)
band(dark,0,0,100,16.85,12.75,4,1.7)
for z in [98.1,101.9]:band(tan,0,0,z,17,12.82,.5,1.7)
for k in [-1,1]:
 tube('d79253',[(k*8,11.3,97+k),(k*8,11.65,100+k),(k*8,11.15,103+k)],.88)
 for j in range(2):egg(gold,(k*(3+j*2),12.77-j*.42,100+.45*k),(.34,.25,.34),7,4)
wing(8,12,88,0,2.25)
# satchel
loft(leather,[(81,-16,8,5,2.8),(83,-16,8,7,3.8),(93,-16,8,7.3,4),(96,-16,8,6.4,3.7)],16)
loft('965031',[(87,-16,10.6,4,2.3),(89,-16,10.4,7.4,2.8),(95,-16,9,7.4,3.6),(96,-16,8.8,7,3.3)],16)
tube('cc8247',[(-23,11.6,90),(-21,12.8,88),(-16,13,87),(-11,12.7,88),(-9,11.5,90)],.29)
egg(gold,(-16,13,87),(1,.6,1.2));wing(-16,13.45,90,0,2.2)
for k in [-1,1]:
 tag='arm'+str(k)
 def arm(c,rows,n=16,sub=2,fold=0):loft(c,[(z,k*x,y,w,d) for z,x,y,w,d in rows],n,sub,fold)
 arm(skin,[(84,30,-3,1.95,2.6),(89,29,-2,2.3,2.7),(101,26,0,3.4,3.55),(108,24,1,3,3.1),(114,22.8,1,3.3,3.6),(126,19,-.1,4.2,4.4),(135,16,0,4,4)])
 arm(cream,[(119,21.3,0,4.5,4.7),(121,21,0,5,5.1),(124,20.3,0,7.2,7.1),(130,18.5,0,7.8,7.9),(136,16,0,7,7.1),(140,13,0,4.2,5.3),(141,12,0,1.6,2.1)],32,2,.084)
 arm('f7ddb0',[(117,22,0,6.1,6),(119,21.3,0,4.9,5),(121,21,0,5.1,5.2)],24,2,.06)
 band('c69057',21*k,0,120,5.3,5.5,.9)
 if k<0:
  arm(leather,[(87,29,-2,2.85,3.3),(92,28,-1.4,3.25,3.5),(103,25.5,.6,4,4.1)])
  for z,x,y,w in [(88,29,-2,3.2),(101,26,.6,4.3)]:band(tan,k*x,y,z,w,w+.25,1.5)
  wing(-26.5,4.3,96,0,1.9)
 else:band(gold,k*29,-2,88,2.8,3.3,.88)
 arm(skin,[(77.8,32,-4,1.4,2.1),(80,31.7,-3.6,2.65,2.3),(84,30.3,-3,2.1,2.4),(86,29.7,-2.7,2,2.5)])
 for j in range(4):
  x=30+j*1.18
  tube(skin,[(k*x,-4,80),(k*(x+.9+j*.22),-4.4,76),(k*(x+1.25+j*.36),-5.5,72.1+abs(j-1)*.95)],lambda a:.72-.33*a,7)
 tube(skin,[(29.8*k,-4,83),(28.7*k,-5,80),(28*k,-6,77.5)],lambda a:1-.55*a,7)
tag='body'
band(green,0,0,142,6.6,6.2,4)
band(gold,0,0,143.8,6.7,6.35,.45)
loft(skin,[(146,0,-6,2,3),(149,0,-3,6.6,7.9),(155,0,-1,8.9,10.1),(162,0,-1,9,10.4),(167,0,-1,6.5,7),(169,0,-1,.4,1)],24)
for k in [-1,1]:
 egg(skin,(k*9,-1,154),(1.6,1.6,2.6));egg(gold,(k*10,-.4,151),(.6,.65,1.1))
loft(hair,[(147,0,3,5,5.6),(151,0,3,9.5,8.8),(157,0,1,10.8,11.6),(164,0,0,10.9,11.6),(170,0,0,7.2,8.3),(172,0,0,.2,.3)],24,2)
for k in [-1,1]:
 for i in range(5):
  pts=[(k*(1+i*.8),-6+i*2,170.6),(k*(8+i*.45),-5+i*2.4,167-i),(k*(10-i*.65),1+i*2,158-i*.3),(k*6,10,151-i*.42),(-1,12,147-i*.36)]
  tube(['f0a946','fbc765','e89b46','f3b556','ffcb68'][i],pts,lambda a:(.1+sin(a*pi)**.6)*2.22,9,4)
  tube('ffe295',[(x+.52*k,y+1.95,z+.85) for x,y,z in pts],lambda a:.04+.22*sin(a*pi),5,4)
 tube('ffc462',[(4*k,-8,168),(9.7*k,-6,161),(9.5*k,-7,154),(10.8*k,-5,146),(12*k,-2,145)],lambda t:1.85*(1-t)+.08,9,4)
 tube('f4ac48',[(8*k,-3,164),(11*k,-1,158),(10*k,3,152),(12*k,5,148),(10*k,9,146)],lambda t:1.1*(1-t)+.04,7,3)
# layered swept crown
for k in [-1,1]:
 for j in range(4):
  path=[(k*(3+j),-.5,170.4-j*.8),(k*(7+.6*j),5+j*.65,166-j*1.7),(k*(6+.72*j),9+j*.18,160-j*1.4),(k*(1+j*1.588),12.4,156-j*1.8),(-1+k*.5,12.9,148-j*.4)]
  tube(['f6ac4c','ea9c43','f6b251','ed9a38'][j],path,lambda t:.4+2.8*sin(t*pi)**.6,10,3)
  tube('ffdb7e',[(x+k*.65,y+2.89,z+.77) for x,y,z in path],lambda t:.04+.3*sin(t*pi),6,3)
for j in range(5):
 tube(['dd8638','eda04b','ffc367','f5b559','e6913b'][j],[(4,-5,168),(3-j,1,171),(2-j*1.4,6,169),(-2-j,10,164),(-4+j*.8,13,158),(-1,13,151)],lambda t:.08+2.24*sin(t*pi)**.6,10,3)
for k in [-1,1]:
 tube('ffd172',[(k*9,6,163),(k*12,6,157),(k*11,7,151),(k*12.8,6,147),(k*11.6,5,144)],lambda t:.08+.55*sin(pi*t),6,3)
for i in range(5):
 tube(['f6ac4c','eda04c','ffbd55','e7993a','ffc05b'][i],[(2+i,-6,167),(i-1,0,170.7),(-2+i*1.6,7,168),(1+i,11.7,162),(3-i,13,155),(-2,13,149)],lambda a:.1+2.6*sin(pi*a)**.6,9,3)
# shoulder cape, bias-cut and embroidered
tag='cape'
def cape(t,u):
 x=3+12*t+u*(17+27*t)+5*t*sin(t*2.9)
 y=7+6*(1-u)+t*22+3*sin(pi*u)+(1.4+3.4*t)*sin(17*u+3*t)+sin(7*t+2*u)*1.6
 z=140-6*u-t*(40-14*u+5*sin(pi*u)) +t*t*(2.2*sin(12*u+2))
 return V((x,y,z))
grid([[add(cape(i/16,j/28),green,.83+.19*sin(17*j/28+3*i/16)+.16*j/32) for j in range(29)] for i in range(17)],False)
for t in [.91,.986]:tube(gold if t>.95 else '75a66b',[cape(t,i/32)+V((0,.22,0)) for i in range(33)],.28 if t>.95 else .16,6,1)
for u in [0,1]:tube('d8a34c',[cape(i/20,u) for i in range(21)],.32,6,1)
for k in range(4):
 tube('f6c363',[cape(.89-.105*sin(i*pi/8),.13+k*.19+.16*i/8)+V((0,.45,0)) for i in range(9)],.21,6,1)
for t,u in [(.43,.57),(.76,.15),(.68,.85)]:
 x,y,z=cape(t,u);wing(x,y+.65,z,0,2.6 if t<.5 else 1.4)
tag='body'
egg('b07434',(7,12.4,138),(3.7,1.6,3.8));egg(gold,(7,13.6,138),(3.2,.8,3.25));egg(green,(7,14,138),(2.53,.6,2.55));wing(7,14.75,137.5,0,1.68)
# overlapping woven locks
tag='braid'
def braid(t):return V((-1-26*t+4*sin(5*t),12+13*t+1.8*sin(6*t),149-44*t+8*t*t))
for i in range(10):
 t=i/10;k=(-1)**i
 def lock(a):return braid(t+.154*a)+V((k*(1-t*.55)*(4.2*cos(pi*a)-.4),2.3*sin(pi*a),0))
 for j in range(3):
  col=['df8731','ffbd57','ffe393'][j]
  tube(col,[lock(a/6)+V((j*.52*k,j*1.58,j*.46)) for a in range(7)],lambda a:(1-t*.5)*(.17+sin(pi*a)**.65)*[4.1,3.4,.66][j],9 if j<2 else 5,1)
p=braid(1)
for i in range(4):
 tube(['e19a42','ffbf58','ffda84','efa03c'][i],[p,p+V((-3+i,1,-5)),p+V((-9+i*2,4,-11)),p+V((-12+i*2,6,-10-i))],lambda a:2.45*(1-a**1.8)+.06,8,3)
egg(green,p,(3.4,3.6,2.8));egg(gold,p+V((0,3,0)),(1,.8,1))
for k in [-1,1]:
 tube(jade,[p,p+V((k*7,1,3)),p+V((k*8,0,0)),p],lambda a:.35+sin(pi*a)*1.3,7,3,.48)
 tube(green,[p,p+V((k*4,3,-3)),p+V((k*7,6,-8)),p+V((k*6-4,7,-15+3*k))],lambda a:1.3+.45*sin(a*pi),7,3,.25)
# three simultaneous relative shape keys
def pose(v,g):
 x,y,z=v
 k=1 if x>0 else -1
 if g.startswith('leg'):
  k=int(g[3:]);f=sm((z-31)/52);a=sm((z-13)/38)
  return V((x+k*(7*(1-f)+2*(1-a)),y-18*a+25*f+k*14*(1-f),z-14*f))
 if g.startswith('arm'):
  k=int(g[3:]);a=k*(.72 if k>0 else .88);dx=x-16*k;dz=z-134
  x=16*k+cos(a)*dx-sin(a)*dz;z=134+sin(a)*dx+cos(a)*dz
  y+=(-8 if k==1 else -16)*sm((abs(x)-16)/36);z-=5*sm((abs(x)-42)/18)
 a=.41*sm((z-91)/26);dz=z-100
 return V((x+3*sm((z-94)/45),7+y*cos(a)-dz*sin(a),86+y*sin(a)+dz*cos(a)))
def wave(v,g,i):
 x,y,z=v
 if g.startswith('arm'):
  k=int(g[3:]);f=sm((126-z)/47)
  return V((f*1.1*cos(i),f*1.75*sin(i),f*k*2.4*sin(i)))
 if g=='cape':
  t=sm((138-z)/30);return V((3*t,9*t*sin(.13*x+i),t*(5*sin(.14*x+i)+2)))
 if g=='braid':
  t=sm((148-z)/39);return V((t*7*sin(i+.06*z),t*7*cos(i+.08*z),t*3*sin(i+.08*z)))
 return V()
def tr(p):return (p.x*.01,-p.y*.01,p.z*.01)
# sculpt weight shift in neutral stance
def rest(p,g):
 x,y,z=p;u=sm((z-24)/75)*(1-.84*sm((z-102)/52))
 x-=3.1*u
 if g=='leg1':
  x-=10*(1-sm((z-33)/50)); y+=11*(1-sm((z-21)/62));z+=clamp((y+6)/20)*6.5*(1-sm(z/16))
 if g=='arm-1':
  f=sm((121-z)/42);x-=7*f;y-=9*f
 if g=='arm1':
  f=sm((125-z)/50);x+=6*f;y+=6*f
 if z>142 and g=='body':y-=sm((z-142)/10)*1.2
 return V((x,y,z))
mesh=bpy.data.meshes.new('Weaver');mesh.from_pydata([tr(rest(p,g)) for p,g in zip(P,tags)],[],F);mesh.update()
obj=bpy.data.objects.new('Wind Weaver',mesh);bpy.context.collection.objects.link(obj);bpy.context.view_layer.objects.active=obj;obj.select_set(True)
for f in mesh.polygons:f.use_smooth=True
col=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C):col.data[i].color=c
mat=bpy.data.materials.new('Golden hour');mat.use_nodes=True
nt=mat.node_tree;node=nt.nodes.new('ShaderNodeVertexColor');node.layer_name='Color';nt.links.new(node.outputs[0],nt.nodes.get('Principled BSDF').inputs[0]);mesh.materials.append(mat)
obj.shape_key_add(name='Basis')
for i,name in enumerate(['Glide','Gust A','Gust B']):
 key=obj.shape_key_add(name=name);key.slider_min=-1 if i else 0
 for j,(p,g) in enumerate(zip(P,tags)):key.data[j].co=tr(pose(p,g) if not i else rest(p,g)+wave(p,g,(i-1)*pi/2))
print(len(P),len(F));bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('weaver.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('weaver.glb'),export_format='GLB',export_morph_normal=False,export_vertex_color='ACTIVE',export_materials='EXPORT')
