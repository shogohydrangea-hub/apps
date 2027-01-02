import numpy as np,os,sys
from PIL import Image
from scipy.ndimage import gaussian_filter as G,binary_erosion as E
R=os.environ.get('REF',os.path.dirname(os.path.abspath(__file__))+'/../../art/body-ref/');o=[]
for n in('front.png','back.png'):
 a=np.asarray(Image.open(R+n).convert('RGB')).astype(float)/255;l=a@[.3,.59,.11];bg=np.median(a[:30].reshape(-1,3),0);skin=(np.abs(a-bg).sum(2)>.24)&(a[...,0]-a[...,2]>.16)&(a[...,0]>.55);m=E(skin,iterations=5).astype(float)
 b=G(l*m,26)/np.maximum(G(m,26),1e-3);r=np.where(m>0,l/np.maximum(b,.05),1);e=np.clip(G(m,5)*2-1,0,1);r=1+(G(r,1.2)-1)*e*1.25;o.append(np.clip((r-.68)/.4,0,1)*255)
Image.fromarray(np.stack([o[0],o[1],o[0]*0],2).astype('u1')).resize((683,1024),3).save(sys.argv[1])
