import numpy as np,json,gzip
import os
D=os.environ['MPFB']+'/src/mpfb/data/'
def load():
 v=[];g={};f=None
 for l in open(D+'3dobjs/base.obj'):
  a=l.split()
  if not a:continue
  if a[0]=='v':v.append(list(map(float,a[1:4])))
  elif a[0]=='g':f=g.setdefault(a[1],[])
  elif a[0]=='f':f.append([int(x.split('/')[0])-1 for x in a[1:]])
 v=np.array(v)
 for n,k in(('asian',.5),('caucasian',.5)):
  for l in gzip.open(D+f'targets/macrodetails/{n}-female-young.target.gz','rt'):
   if l.startswith('#')or not l.strip():continue
   i,*d=l.split();v[int(i)]+=k*np.array(d,float)
 r=json.load(open(D+'rigs/standard/rig.game_engine.json'));w=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
 J={n:v[np.unique(g[b['head']['cube_name']])].mean(0) for n,b in r.items() if b['head'].get('cube_name') in g}
 names=list(J);N=13380;W=np.zeros((N,len(names)))
 for k,a in w.items():
  if not a:continue
  if k not in names:k='hand_'+k[-1]
  for i,t in a:
   if i<N:W[i,names.index(k)]+=t
 W/=W.sum(1)[:,None]
 return v[:N].copy(),g['body'],J,W,names
