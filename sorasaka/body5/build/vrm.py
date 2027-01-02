import json,struct,numpy as np,io
from PIL import Image
class V:
 def __init__(s,f):
  b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.B=b[28+n:]
 def acc(s,i):
  a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(s.B,t,a['count']*c,o).reshape(-1,c)
 def img(s,t):
  k=s.j['images'][s.j['textures'][t]['source']];v=s.j['bufferViews'][k['bufferView']];o=v.get('byteOffset',0);return Image.open(io.BytesIO(s.B[o:o+v['byteLength']])),k.get('name')
