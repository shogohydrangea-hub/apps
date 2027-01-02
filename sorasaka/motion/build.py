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
arm=W[:,[i for i,n in enumerate(names) if 'arm' in n or 'hand' in n]].sum(1)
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
tri=np.array([[f[0],f[i],f[i+1]] for f in F for i in range(1,len(f)-1)],'<u2')
dest='./'
open(dest+'rider.bin','wb').write(np.round(v*3000).astype('<i2').tobytes()+I.astype('u1').tobytes()+np.round(A*255).astype('u1').tobytes()+np.round(arm*255).astype('u1').tobytes()+tri.tobytes())
open(dest+'rig.js','w').write('export default '+json.dumps({n:p.round(5).tolist() for n,p in j.items()}))
print(names)
