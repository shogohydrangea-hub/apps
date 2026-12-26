# 総合入口 index.html から kaori/index.html を作る。入口を直したら、これも実行する： python3 tools/make_kaori.py
import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(R+'/index.html',encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a)
    s=s.replace(a,b)
r('<head>','<head><base href="../">')
r("'apps.top','main'","'apps.top','kaori'")
r('/days-index-preview/"><h1>DAYS</h1><p>小説と資料の目次</p>','/days-index-preview/kaori/"><h1>DAYS</h1><p>第一部 名もなき月</p>')
assert s.count('days-index-preview')==1 and '目次' not in s
os.makedirs(R+'/kaori',exist_ok=True)
open(R+'/kaori/index.html','w',encoding='utf-8').write(s)
