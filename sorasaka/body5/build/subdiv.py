# one step of Loop subdivision (open edges kept)
import numpy as np
def loop(X,T):
 N=len(X);E=np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1);op=np.r_[T[:,2],T[:,0],T[:,1]];e,i,c=np.unique(E,axis=0,return_inverse=True,return_counts=True);i=i.ravel();s=np.zeros((len(e),3));np.add.at(s,i,X[op])
 m=(X[e[:,0]]+X[e[:,1]])/2;k=c==2;m[k]=.375*(X[e[k,0]]+X[e[k,1]])+.125*s[k]
 deg=np.zeros(N);S=np.zeros((N,3));np.add.at(deg,e.ravel(),1);np.add.at(S,e[:,0],X[e[:,1]]);np.add.at(S,e[:,1],X[e[:,0]])
 b=np.where(deg==3,3/16,3/(8*np.maximum(deg,1)));Y=X*(1-deg*b)[:,None]+S*b[:,None]
 bd=e[c==1];B=np.zeros(N);SB=np.zeros((N,3));np.add.at(B,bd.ravel(),1);np.add.at(SB,bd[:,0],X[bd[:,1]]);np.add.at(SB,bd[:,1],X[bd[:,0]]);q=B>0;Y[q]=.75*X[q]+.125*SB[q]*(2/B[q])[:,None]
 M=i.reshape(3,-1).T+N;a,bb,cc=T.T;return np.r_[Y,m],np.r_[np.c_[a,M[:,0],M[:,2]],np.c_[bb,M[:,1],M[:,0]],np.c_[cc,M[:,2],M[:,1]],M]
