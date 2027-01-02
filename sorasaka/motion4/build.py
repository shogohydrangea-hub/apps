import sys,os
source=sys.argv[1] if len(sys.argv)>1 else "."
directory=os.path.dirname(os.path.abspath(__file__))
os.chdir(source)
import numpy as np,json,gzip
v=[];g={}
for l in open('base.obj'):
 a=l.split()
 if not a:continue
 if a[0]=='v':v.append(list(map(float,a[1:])))
 if a[0]=='g':f=g.setdefault(a[1],[])
 if a[0]=='f':f.append([int(x.split('/')[0])-1 for x in a[1:]])
v=np.array(v)
for l in gzip.open('asian-female-young.target.gz'):
 i,*d=l.split();v[int(i)]+=np.array(d,float)
F=g['body'];print(len(F),max(map(max,F)),v[:13380].min(0),v[:13380].max(0))
r=json.load(open('rig.game_engine.json'))
j={n:v[np.unique(g[b['head']['cube_name']])].mean(0) for n,b in r.items() if b['head'].get('cube_name') in g}
w=json.load(open('weights.game_engine.json'))['weights']
names=list(j);N=13380
W=np.zeros((N,len(j)))
for k,a in w.items():
 if not a:continue
 if k not in names:k='hand_'+k[-1]
 for i,t in a:
  if i<N:W[i,names.index(k)]+=t
# lengthen legs; soften garment contours
v=v[:N].copy()
v[:,1]+=np.minimum(0,v[:,1]+.6)*.095
for p in j.values():p[1]+=min(0,p[1]+.6)*.095
I=np.argsort(-W)[:,:4];A=np.take_along_axis(W,I,1);A/=A.sum(1)[:,None]
arm=W[:,[i for i,n in enumerate(names) if 'arm' in n or 'hand' in n or n.startswith(('thumb','pinky','index','ring','middle'))]].sum(1)
from scipy.sparse import csr_matrix
E=np.array([(a,b) for f in F for a,b in zip(f,f[1:]+f[:1])]);M=csr_matrix((np.ones(len(E)),E.T),shape=(N,N));M=M.multiply(1/M.sum(1))
x,y,z=v.T
suit=(arm<.45)&(((y<.5)&(y>-2.1))|((y>1.45)&(y<3.64)&(z>.5)))
for _ in range(9):
 d=M@v-v;v[suit]+=d[suit]*.48
v[suit,2]=.18+(v[suit,2]-.18)*1.05
# fitted high-top shoes
shoe=y<-7.45
v[shoe,0]=np.sign(x[shoe])*(1.51+(abs(x[shoe])-1.51)*1.14)
v[shoe,2]=.5+(z[shoe]-.5)*1.08
v[shoe,1]=np.maximum(y[shoe],-8.81)
# Stylisation in rest space, using the same map for joints and surface.
def shape(p,weight):
 x,y,z=p
 leg=min(y+.55,0)*.08+min(y+4.28,0)*.05-min(y+8.18,0)*.13
 waist=np.exp(-((y-.99)/1.09)**2)
 neck=np.exp(-((y-4.61)/.49)**2)
 head=np.clip((y-4.88)/.45,0,1)
 shoulder=np.exp(-((y-3.66)/.82)**2)
 q=np.array([x*(1-.025-.109*waist-.096*neck-.031*shoulder-.025*head),
 y+leg+.09*np.clip((y-4)/.92,0,1)-.05*max(y-5.47,0),
 .25+(z-.25)*(1-.087*waist-.09*neck-.05*head)])
 # Lift the posterior contour, rounding the upper hip and tapering below.
 rear=np.clip((.32-z)/.95,0,1)
 peak=np.exp(-((y+.48)/.74)**2)
 q[0]*=1+.092*peak-.037*np.exp(-((y-1.02)/.57)**2)
 q[1]+=.265*rear*np.exp(-((y+.79)/1.04)**2)
 q[2]+=rear*(-.19*peak+.125*np.exp(-((y+1.49)/.64)**2))
 if y<-6.2:
  q[0]-=(x-np.sign(x)*1.42)*.074*np.exp(-((y+7.45)/.52)**2)
 if weight>0:
  side='l' if x>0 else 'r'
  a,b,c=[j[n+'_'+side] for n in ('upperarm','lowerarm','hand')]
  u=b-a;d=c-b
  m=np.clip(np.dot(p-a,u)/np.dot(u,u),0,1)
  n=np.clip(np.dot(p-b,d)/np.dot(d,d),0,1)
  axis=a+m*u+n*d
  q=q*(1-weight)+weight*(p-.056*a*np.array([1,0,0])+.095*(axis-a)-.085*(p-axis)*(1-n**6))
 q[1]-=.39*np.clip((y-.35)/2.9,0,1)*(1-weight)+.39*weight
 return q
v=np.array([shape(p,t) for p,t in zip(v,arm)])
j={n:shape(p,float(n.startswith(('upperarm','lowerarm','hand','thumb','pinky','index','ring','middle')))) for n,p in j.items()}
tri=np.array([[f[0],f[i],f[i+1]] for f in F for i in range(1,len(f)-1)],'<u2')
dest=directory+'/'
open(dest+'rider.bin','wb').write(np.round(v*3000).astype('<i2').tobytes()+I.astype('u1').tobytes()+np.round(A*255).astype('u1').tobytes()+np.round(arm*255).astype('u1').tobytes()+tri.tobytes())
open(dest+'rig.js','w').write('export default '+json.dumps({n:p.round(5).tolist() for n,p in j.items()}))
print(names)
