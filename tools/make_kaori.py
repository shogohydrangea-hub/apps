# 総合入口 index.html から kaori/index.html を作る。入口を直したら、これも実行する： python3 tools/make_kaori.py
import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(R+'/index.html',encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a)
    s=s.replace(a,b)
r('<title>しょうごのアトリエ</title>','<title>しょうごのゲストルーム</title>')
r('<head>','<head><base href="../">')
r("'apps.top','main'","'apps.top','kaori'")
r('/days-index-preview/" target="_blank" rel="noopener"><h1>DAYS</h1><p>小説と資料の目次</p>','/days-index-preview/kaori/" target="_blank" rel="noopener"><h1>DAYS</h1><p>第一部 名もなき月</p>')
# 左上に「招待者用」の印（DAYSの招待者用ページと同じ見た目）
r('<body><a class="consult-link" href="consult/" target="_blank" rel="noopener">制作相談</a><main>','<body><p class="guest">招待者用</p><main>')
r('/* 曲のボタン */','.guest{position:absolute;z-index:1;left:calc(12px + env(safe-area-inset-left,0px));top:calc(12px + env(safe-area-inset-top,0px));padding:3px 9px;border:1px solid #dcc99d;border-radius:3px;background:#0c1f29e6;color:#f0e2b6;font-size:13px;line-height:1.5;pointer-events:none}\n/* 曲のボタン */')
assert s.count('days-index-preview')==1 and '目次' not in s and 'href="consult/"' not in s
os.makedirs(R+'/kaori',exist_ok=True)
open(R+'/kaori/index.html','w',encoding='utf-8').write(s)

