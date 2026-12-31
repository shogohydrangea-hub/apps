# しょうごのアトリエ（index.html）から、しょうごのゲストルーム（kaori/index.html）を作る。
# 入口を直したら必ず実行し、2つをいっしょにコミットする： python3 tools/make_kaori.py
# 作り忘れがないかだけ調べる時： python3 tools/make_kaori.py --check
import hashlib,os,re,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(R+'/index.html',encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a)
    s=s.replace(a,b)
# 冒頭の説明を、ゲストルーム用に差し替える
s,n=re.subn(r'<!--\n  【このページを直す人へ.*?-->\n','<!-- このファイルは自動で作られる。直接は直さず、アトリエの index.html を直してから python3 tools/make_kaori.py を実行する -->\n',s,flags=re.S); assert n==1
# 「しょうご専用」の印で囲んだ部分を取り除く
s,n=re.subn(r'(<!--|/\*) しょうご専用：ここから (-->|\*/).*?しょうご専用：ここまで (-->|\*/)\n','',s,flags=re.S); assert n==3,n
r('<title>しょうごのアトリエ</title>','<title>しょうごのゲストルーム</title>')
r('<head>','<head><base href="../">')
r("'apps.top','main'","'apps.top','kaori'")
r('/days-index-preview/" target="_blank" rel="noopener"><h1>DAYS</h1><p>小説と資料の目次</p>','/days-index-preview/kaori/" target="_blank" rel="noopener"><h1>DAYS</h1><p aria-hidden="true">&#x3000;</p>')
# 左上に「招待者用」の印（DAYSの招待者用ページと同じ見た目）
r('<body>\n<main>','<body><p class="guest">招待者用</p>\n<main>')
r('/* 曲のボタン */','.guest{position:absolute;z-index:1;left:calc(12px + env(safe-area-inset-left,0px));top:calc(12px + env(safe-area-inset-top,0px));padding:3px 9px;border:1px solid #dcc99d;border-radius:3px;background:#0c1f29e6;color:#f0e2b6;font-size:13px;line-height:1.5;pointer-events:none}\n/* 曲のボタン */')
assert s.count('days-index-preview')==1 and '目次' not in s and 'consult' not in s and '専用' not in s and 'href="kaori/"' not in s
# 直接直された跡があれば、上書きせずに止める（冒頭に入れた印と、中身を照らし合わせる）
MARK=re.compile(r'<!-- 中身の印：(\w+) -->\n')
def stamp(t):return hashlib.sha256(MARK.sub('',t).encode()).hexdigest()[:16]
s=s.replace('<!doctype html>\n','<!doctype html>\n<!-- 中身の印：'+stamp(s)+' -->\n',1); assert MARK.search(s)
if '--check' in sys.argv:
    same=os.path.exists(R+'/kaori/index.html') and open(R+'/kaori/index.html',encoding='utf-8').read()==s
    print('ゲストルームは最新です' if same else 'ゲストルームが古いままです。python3 tools/make_kaori.py を実行してください'); sys.exit(0 if same else 1)
if os.path.exists(R+'/kaori/index.html') and '--force' not in sys.argv:
    old=open(R+'/kaori/index.html',encoding='utf-8').read(); m=MARK.search(old)
    if m and m[1]!=stamp(old):
        print('止めました：ゲストルームが直接直されています。git log -p kaori/index.html で中身を見て、その直しをこのスクリプトに移してから --force を付けて実行してください'); sys.exit(1)
os.makedirs(R+'/kaori',exist_ok=True)
open(R+'/kaori/index.html','w',encoding='utf-8').write(s)

