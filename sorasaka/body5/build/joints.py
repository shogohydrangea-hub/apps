# joints follow the deformed surface
import numpy as np,json
from scipy.spatial import cKDTree
def fit():
 f2=np.load('fit2.npz');rg=json.load(open('rig0.json'));kd=cKDTree(f2['v0']);JJ={}
 for n_,p in rg['J'].items():
  _,i=kd.query(p,80);X_=np.c_[f2['v0'][i],np.ones(80)];C_,*_=np.linalg.lstsq(X_,f2['X'][i],rcond=None);q=np.r_[p,1]@C_;JJ[n_]=[round(float(c)/1165,4) for c in q]
 return JJ
