# ear of the CC0 MakeHuman base mesh
import numpy as np
from scipy.sparse import csr_matrix,diags,identity
from scipy.sparse.csgraph import connected_components
from subdiv import loop
def get():
 f=np.load('fit2.npz');X=f['v0']*100;T=f['T'];N=len(X);e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);A=csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N));A=diags(1/np.asarray(A.sum(1)).ravel())@A
 Y=X.copy()
 for _ in range(60):Y=.5*Y+.5*(A@Y)
 return X,T,e,X-Y
