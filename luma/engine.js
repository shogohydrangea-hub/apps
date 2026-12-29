/* LUMAの考える部分。画面からも、裏で動く別スレッド（Worker）からも同じものを使う。
   盤は1次元の配列。0=空き 1=VEGA 2=相手 3=盤の外 */
(function(root){
'use strict';
let seed=1;
const rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
const setSeed=s=>{seed=(s|0)||1;};
const MAX=21*21;
let N=0,W=0,D4=[],D8=[],pts=[];

/* 3×3の形。直前の手のまわりで「それらしい手」を選ぶのに使う（ハネ・切り・辺の受け） */
const PAT=(()=>{
  const src=[['XOX','...','???'],['XO.','...','?.?'],['XO?','X..','x.?'],['.O.','X..','...'],['XO?','O.o','?o?'],['XO?','O.X','???'],['?X?','O.O','ooo'],['OX?','o.O','???'],['X.?','O.?','   '],['OX?','X.O','   '],['?X?','x.O','   '],['?XO','x.x','   ']];
  const ok=(ch,v,X,O)=>ch==='?'?1:ch==='.'?v===0:ch===' '?v===3:ch==='X'?v===X:ch==='O'?v===O:ch==='x'?v!==X&&v!==3||false:ch==='o'?v!==O&&v!==3||false:0;
  const rot=p=>[0,1,2].map(r=>[0,1,2].map(c=>p[2-c][r]).join('')),flip=p=>p.map(r=>[...r].reverse().join(''));
  const all=[];for(const p of src){let q=p;for(let k=0;k<4;k++){all.push(q,flip(q));q=rot(q);}}
  const order=[[0,0],[0,1],[0,2],[1,0],[1,2],[2,0],[2,1],[2,2]],t=new Uint8Array(65536);
  for(let code=0;code<65536;code++){for(const p of all){let a=true,b=true;for(let i=0;i<8&&(a||b);i++){const v=(code>>(i*2))&3,ch=p[order[i][0]][order[i][1]];if(a&&!ok(ch,v,1,2))a=false;if(b&&!ok(ch,v,2,1))b=false;}if(a||b){t[code]=1;break;}}}
  return t;})();

function setup(n){if(N===n)return;N=n;W=n+2;D4=[-W,-1,1,W];D8=[-W-1,-W,-W+1,-1,1,W-1,W,W+1];}

class Board{
  constructor(){this.c=new Uint8Array(MAX*2).fill(3);this.h=new Int16Array(MAX*2);this.nx=new Int16Array(MAX*2);this.sz=new Int16Array(MAX*2);this.lc=new Int16Array(MAX*2);this.ls=new Int32Array(MAX*2);this.lq=new Float64Array(MAX*2);this.em=new Int16Array(MAX);this.ep=new Int16Array(MAX*2);this.en=0;this.ko=-1;this.diff=0;}
  copy(o){this.c.set(o.c);this.h.set(o.h);this.nx.set(o.nx);this.sz.set(o.sz);this.lc.set(o.lc);this.ls.set(o.ls);this.lq.set(o.lq);this.em.set(o.em);this.ep.set(o.ep);this.en=o.en;this.ko=o.ko;this.diff=o.diff;return this;}
  add(p){this.ep[p]=this.en;this.em[this.en++]=p;}
  del(p){const i=this.ep[p],q=this.em[--this.en];this.em[i]=q;this.ep[q]=i;}
  atari(g){return this.lc[g]*this.lq[g]===this.ls[g]*this.ls[g];} // 逃げ道が1か所だけ
  lib(g){return this.ls[g]/this.lc[g];}
  merge(a,b){if(this.sz[a]<this.sz[b]){const t=a;a=b;b=t;}let s=b;do{this.h[s]=a;s=this.nx[s];}while(s!==b);const t=this.nx[a];this.nx[a]=this.nx[b];this.nx[b]=t;this.sz[a]+=this.sz[b];this.lc[a]+=this.lc[b];this.ls[a]+=this.ls[b];this.lq[a]+=this.lq[b];return a;}
  remove(g){let s=g;do{const n=this.nx[s];this.c[s]=0;this.add(s);s=n;}while(s!==g);
    s=g;do{const n=this.nx[s];for(let i=0;i<4;i++){const y=s+D4[i],v=this.c[y];if(v===1||v===2){const k=this.h[y];this.lc[k]++;this.ls[k]+=s;this.lq[k]+=s*s;}}s=n;}while(s!==g);}
  legal(p,col){if(this.c[p]!==0||p===this.ko)return false;for(let i=0;i<4;i++){const y=p+D4[i],v=this.c[y];if(v===0)return true;if(v===3)continue;const a=this.atari(this.h[y]);if(v===col?!a:a)return true;}return false;}
  play(p,col){const foe=3-col;this.del(p);this.c[p]=col;this.h[p]=p;this.nx[p]=p;this.sz[p]=1;let lc=0,ls=0,lq=0,own=false;
    for(let i=0;i<4;i++){const y=p+D4[i],v=this.c[y];if(v===0){lc++;ls+=y;lq+=y*y;}else if(v!==3){const k=this.h[y];this.lc[k]--;this.ls[k]-=p;this.lq[k]-=p*p;if(v===col)own=true;}}
    this.lc[p]=lc;this.ls[p]=ls;this.lq[p]=lq;let g=p,cap=0,cp=-1;
    if(own)for(let i=0;i<4;i++){const y=p+D4[i];if(this.c[y]===col&&this.h[y]!==g)g=this.merge(g,this.h[y]);}
    for(let i=0;i<4;i++){const y=p+D4[i];if(this.c[y]===foe){const k=this.h[y];if(this.lc[k]===0){cap+=this.sz[k];cp=y;this.remove(k);}}}
    this.ko=cap===1&&!own&&this.lc[p]===1?cp:-1;this.diff+=col===1?1:-1;return cap;}
  eye(p,col){for(let i=0;i<4;i++){const v=this.c[p+D4[i]];if(v!==col&&v!==3)return false;}let bad=0,edge=0;for(const d of [-W-1,-W+1,W-1,W+1]){const v=this.c[p+d];if(v===3)edge=1;else if(v===3-col)bad++;}return bad+edge<2;}
  selfAtari(p,col){let l1=-1,sz=1;for(let i=0;i<4;i++){const y=p+D4[i],v=this.c[y];if(v===0){if(l1<0)l1=y;else if(l1!==y)return 0;}else if(v===col){const g=this.h[y];const n=this.lc[g];if(!this.atari(g)){ // 自分以外の逃げ道を数える
          let s=g;do{for(let j=0;j<4;j++){const z=s+D4[j];if(z!==p&&this.c[z]===0){if(l1<0)l1=z;else if(l1!==z)return 0;}}s=this.nx[s];}while(s!==g);}sz+=this.sz[g];}
      else if(v===3-col&&this.atari(this.h[y]))return 0;}return sz;}
  pat(p){let k=0;for(let i=0;i<8;i++)k|=this.c[p+D8[i]]<<(i*2);return PAT[k];}
}
function load(o){ // o: {n, grid[][] , mask[][], ko:[r,c]|null, diff}
  setup(o.n);const b=new Board();b.c.fill(3);pts=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(o.mask[r][c]){const p=(r+1)*W+c+1;pts.push(p);b.c[p]=0;b.add(p);}
  for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(o.mask[r][c]&&o.grid[r][c])b.play((r+1)*W+c+1,o.grid[r][c]);
  b.ko=o.ko?(o.ko[0]+1)*W+o.ko[1]+1:-1;b.diff=o.diff||0;return b;}

/* 最後まで打ってみる */
const loc=[];
function finish(b,col,last,tame){let pass=0,n=0;const max=pts.length*3;
  while(pass<2&&n++<max){let m=-1;
    if(last>0&&rand()<(tame?.6:.92)){loc.length=0;
      for(let i=0;i<4;i++){const y=last+D4[i];if(b.c[y]===col&&b.atari(b.h[y])){const g=b.h[y];let s=g;do{for(let j=0;j<4;j++){const z=s+D4[j];if(b.c[z]===3-col&&b.atari(b.h[z])){const l=b.lib(b.h[z]);if(b.legal(l,col))loc.push(l);}}s=b.nx[s];}while(s!==g);const l=b.lib(g);if(b.legal(l,col)&&!b.selfAtari(l,col))loc.push(l);}}
      if(b.c[last]===3-col&&b.atari(b.h[last])){const l=b.lib(b.h[last]);if(b.legal(l,col))loc.push(l);}
      if(!loc.length&&!tame)for(let i=0;i<8;i++){const y=last+D8[i];if(b.c[y]===0&&b.pat(y)&&b.legal(y,col)&&!b.selfAtari(y,col)&&!b.eye(y,col))loc.push(y);}
      if(loc.length)m=loc[rand()*loc.length|0];}
    if(m<0&&b.en){const s=rand()*b.en|0;let back=-1;for(let i=0;i<b.en;i++){const p=b.em[(s+i)%b.en];if(b.eye(p,col)||!b.legal(p,col))continue;const z=b.selfAtari(p,col);if(z>1){if(back<0)back=p;continue;}m=p;break;}
      if(m<0&&back>=0&&b.selfAtari(back,col)<5)m=back;}
    if(m<0){pass++;b.ko=-1;last=-1;}else{pass=0;b.play(m,col);last=m;}col=3-col;}}
function area(b,own){let d=0;for(const p of pts){let v=b.c[p];if(!v){let a=0,z=0;for(let i=0;i<4;i++){const u=b.c[p+D4[i]];if(u===1)a=1;else if(u===2)z=1;}v=a&&!z?1:z&&!a?2:0;}if(v===1){d++;if(own)own[p]++;}else if(v===2){d--;if(own)own[p]--;}}return d;}

/* 形勢：各地点がどちらの空になりそうか（-1〜1）と、各星の生き残り（0〜1） */
const judgeCount=n=>n<=7?420:n<=9?280:n<=13?150:80;
function judge(o,games){const b=load(o),t=new Board(),own=new Float32Array(MAX*2),live=new Float32Array(MAX*2);let s=17;for(const p of pts)s=(s*31+b.c[p]*7+p)|0;setSeed(s);
  const G=games||judgeCount(N);for(let i=0;i<G;i++){t.copy(b);t.ko=-1;finish(t,(i&1)+1,-1,false);area(t,own);for(const p of pts)if(b.c[p]&&t.c[p]===b.c[p])live[p]++;}
  const O=Array.from({length:N},()=>new Array(N).fill(0)),L=Array.from({length:N},()=>new Array(N).fill(0));for(const p of pts){const r=(p/W|0)-1,c=p%W-1;O[r][c]=own[p]/G;L[r][c]=live[p]/G;}return{own:O,live:L};}

/* シチョウ：追いかけて取れる形かどうかを、最後まで読む */
const lad=[];for(let i=0;i<64;i++)lad.push(null);
function libs(b,g,max,out){out.length=0;let s=g;do{for(let j=0;j<4;j++){const z=s+D4[j];if(b.c[z]===0&&out.indexOf(z)<0){out.push(z);if(out.length>=max)return out;}}s=b.nx[s];}while(s!==g);return out;}
let budget=0;
function caught(b,p,dep){ // pの星は、相手番（逃げる側の番）でも取られるか。逃げ道1つの状態で呼ぶ
  if(dep>58||budget--<=0)return false;const col=b.c[p],g=b.h[p],t=lad[dep]||(lad[dep]=new Board());
  let s=g;do{for(let j=0;j<4;j++){const z=s+D4[j];if(b.c[z]===3-col&&b.atari(b.h[z])){const l=b.lib(b.h[z]);if(b.legal(l,col)){t.copy(b);t.play(l,col);if(!chase(t,p,dep+1))return false;}}}s=b.nx[s];}while(s!==g);
  const l=b.lib(g);if(!b.legal(l,col))return true;t.copy(b);t.play(l,col);return chase(t,p,dep+1);}
function chase(b,p,dep){ // 追う側の番。取れるなら、その手を返す
  if(b.c[p]===0||b.c[p]===3)return 1;const g=b.h[p],col=b.c[p];if(b.atari(g)){const l=b.lib(g);return b.legal(l,3-col)?l:0;}
  const L=libs(b,g,3,[]);if(L.length>2||dep>58)return 0;
  for(const l of L){if(!b.legal(l,3-col)||b.selfAtari(l,3-col))continue;const t=lad[dep]||(lad[dep]=new Board());t.copy(b);t.play(l,3-col);if(t.c[p]!==col)return l;if(t.atari(t.h[p])&&caught(t,p,dep+1))return l;}
  return 0;}
const bonus=new Int16Array(MAX*2),seenG=new Int32Array(MAX*2);let gs=0;
function tactics(b,col){bonus.fill(0);gs++;for(const p of pts){const v=b.c[p];if(v!==1&&v!==2)continue;const g=b.h[p];if(seenG[g]===gs)continue;seenG[g]=gs;budget=260;
    if(b.atari(g)){if(v===col&&caught(b,p,0))bonus[b.lib(g)]-=30;continue;}
    const L=libs(b,g,3,[]);if(L.length!==2)continue;const m=chase(b,p,0),w=b.sz[g]>1?26:16;if(!m)continue;
    if(v!==col)bonus[m]+=w;else for(const l of L)bonus[l]+=w>>1;}}

/* 先読み（モンテカルロ木探索） */
const amaf1=new Int32Array(MAX*2),amaf2=new Int32Array(MAX*2);let stamp=0;
function prior(b,p,col,last,V){let n=10,w=5;let near=false,line=9;
  for(const d of D8){const v=b.c[p+d];if(v===1||v===2)near=true;}
  for(let k=1;k<=3&&line===9;k++)for(const d of D4)if(b.c[p+d*k]===3){line=k;break;}
  if(!near){n+=10;if(line===3||line===4)w+=9;else if(line===1)w+=0;else if(line===2)w+=2.5;else w+=6.5;}
  else if(line===1){n+=4;w+=.8;}
  let cap=0,save=0;for(let i=0;i<4;i++){const y=p+D4[i],v=b.c[y];if((v===1||v===2)&&b.atari(b.h[y])){if(v===col)save+=b.sz[b.h[y]];else cap+=b.sz[b.h[y]];}}
  const sa=b.selfAtari(p,col);if(sa){n+=12;w+=.6;}
  if(cap){const k=cap>1?26:13;n+=k;w+=k*.95;}if(save&&!sa){const k=save>1?22:10;n+=k;w+=k*.92;}
  if(b.pat(p)){n+=8;w+=7.4;}
  if(last>0){const dx=Math.abs(p%W-last%W),dy=Math.abs((p/W|0)-(last/W|0)),d=dx+dy+Math.max(dx,dy);const k=V*(d<=2?1:d<=4?.85:d<=6?.35:0);n+=k;w+=k*.9;}
  return[w/n,n];}
function think(o,opt){const b0=load(o),me=o.color,ban=new Set((o.ban||[]).map(([r,c])=>(r+1)*W+c+1));setSeed((Date.now()^(Math.random()*1e9))|0);
  const last0=o.last?(o.last[0]+1)*W+o.last[1]+1:-1,P=pts.length,node=()=>({k:null,n:0}),root=node(),b=new Board(),t0=Date.now(),scale=Math.max(4,P*.13);
  const grow=(nd,b,col,last,top)=>{nd.k=[];if(opt.lad!==0)tactics(b,col);else bonus.fill(0);for(let i=0;i<b.en;i++){const p=b.em[i];if(b.eye(p,col)||!b.legal(p,col)||(top&&ban.has(p)))continue;let[q,n]=prior(b,p,col,last,opt.loc===undefined?14:opt.loc),bo=bonus[p];if(bo>0){q=(q*n+bo*.95)/(n+bo);n+=bo;}else if(bo<0){q=Math.min(q,.5)*n/(n-bo);n-=bo;}nd.k.push({m:p,n:0,w:0,s:0,pn:n,pw:q*n,rn:0,rw:0,nd:null});}nd.k.sort((x,y)=>y.pw/y.pn-x.pw/x.pn);nd.k.splice(Math.min(nd.k.length,6),0,{m:0,n:0,w:0,s:0,pn:6,pw:6*(last===0?.45:.25),rn:0,rw:0,nd:null});};
  const seq=[],path=[];let it=0;const maxIt=opt.games||1e9,maxMs=opt.ms||4000;
  for(;it<maxIt;it++){if((it&15)===0&&it>30&&Date.now()-t0>maxMs)break;
    b.copy(b0);let nd=root,col=me,last=last0,pass=o.passed?1:0;path.length=seq.length=0;
    for(let depth=0;depth<70;depth++){if(!nd.k){if(nd===root||nd.n>=2)grow(nd,b,col,last,nd===root);else break;}
      const lg=Math.sqrt(Math.log(nd.n+2));let best=null,bv=-9;
      const wide=!opt.pw?nd.k.length:Math.min(nd.k.length,7+Math.floor(opt.pw*Math.pow(nd.n,.42)));if(opt.pw&&(nd.n===40||nd.n===200||nd.n===1000||nd.n===5000))nd.k.sort((x,y)=>y.n-x.n||(y.pw+y.rw*.5)/(y.pn+y.rn*.5)-(x.pw+x.rw*.5)/(x.pn+x.rn*.5));
      for(let ci=0;ci<wide;ci++){const ch=nd.k[ci],n=ch.n+ch.pn,q=(ch.w+ch.pw)/n;let v=q;if(ch.rn){const be=ch.rn/(ch.rn+n+ch.rn*n/(opt.rk||500));v=q*(1-be)+be*ch.rw/ch.rn;}v+=(opt.cx||.04)*lg/Math.sqrt(n);if(v>bv){bv=v;best=ch;}}
      path.push(nd,best);seq.push(best.m);if(best.m===0){pass++;b.ko=-1;}else{b.play(best.m,col);pass=0;}
      last=best.m;col=3-col;if(!best.nd)best.nd=node();nd=best.nd;if(pass>=2)break;}
    const jp=b.diff; // 日本式：自分の空に余計に打ったぶんは損
    const c1=b.c.slice?null:null;if(pass<2||true)finish(b,col,pass>=1?-1:last,false);
    const d=area(b,null)-jp,win=d>.5?1:d<-.5?0:.5,u=.55*win+.45*(.5+.5*Math.tanh(d/scale));
    stamp++;let cc=me;for(let i=0;i<seq.length;i++){(cc===1?amaf1:amaf2)[seq[i]]=stamp;cc=3-cc;}
    cc=me;for(let i=0;i<path.length;i+=2){const nd=path[i],ch=path[i+1],v=cc===1?u:1-u,A=cc===1?amaf1:amaf2;nd.n++;ch.n++;ch.w+=v;ch.s+=cc===1?d:-d;
      for(const k of nd.k)if(k.m&&(b.c[k.m]===cc||A[k.m]===stamp)){k.rn++;k.rw+=v;}cc=3-cc;}
    nd.n++;}
  const xy=m=>m?[(m/W|0)-1,m%W-1]:null;
  const list=root.k.filter(k=>k.n>0).sort((a,b)=>b.n-a.n).map(k=>({move:xy(k.m),n:k.n,score:k.s/k.n,win:k.w/k.n}));
  return{list,games:it,ms:Date.now()-t0};}
/* 強さごとの打ち方。弱いほど、少し損な手も気づかずに選ぶ */
const LEVEL=[
  {games:60,ms:500,loose:6,casual:1,sharp:.08},   // 1 はじめて
  {games:60,ms:500,loose:6,casual:.94,sharp:.35}, // 2 いつもの（作り直す前のLv.2と同じくらい）
  {games:200,ms:700,loose:4,casual:.6,sharp:.7},  // 3
  {games:600,ms:900,loose:2,casual:.25,sharp:.85},// 4
  {games:2500,ms:1600,loose:.4,casual:0},         // 5
  {games:60000,ms:4200,loose:0,casual:0}];        // 6 全力
/* 先を読まずに、目についた所へ打つ。初心者らしい自然な手：つなぐ・寄る・囲う。取る手や逃げる手には気づかないことがある */
function casual(o,L,j){const b=load(o),col=o.color,me=col===1?1:-1,ban=new Set((o.ban||[]).map(([r,c])=>(r+1)*W+c+1)),last=o.last?(o.last[0]+1)*W+o.last[1]+1:-1;setSeed((Math.random()*2e9)|0);let sum=0;const c=[];
  const eyes=Math.random()<L.sharp;
  for(let i=0;i<b.en;i++){const p=b.em[i],r=(p/W|0)-1,q=p%W-1,own=j.own[r][q]*me;if(ban.has(p)||b.eye(p,col)||!b.legal(p,col)||own>.8)continue;
    let near=0,mine=0,foe=0,edge=0,cap=0,save=0;for(const d of D8){const v=b.c[p+d];if(v===col)mine++;else if(v===3-col)foe++;}
    for(const d of D4){const v=b.c[p+d];if(v===3)edge=1;else if((v===1||v===2)&&b.atari(b.h[p+d])){if(v===col)save++;else cap+=b.sz[b.h[p+d]];}}
    let w=1;if(mine)w*=3;if(foe)w*=2.4;if(mine>3||foe>4)w*=.6;if(edge)w*=mine+foe?.6:.12;if(own<-.75)w*=.12;
    if(last>0&&Math.max(Math.abs(p%W-last%W),Math.abs((p/W|0)-(last/W|0)))<=2)w*=2.2;
    if(b.selfAtari(p,col))w*=eyes?.02:.35;if(eyes&&cap)w*=6+4*cap;if(eyes&&save)w*=5;if(b.pat(p))w*=1.8;sum+=w;c.push([p,w]);}
  if(!c.length)return null;let x=Math.random()*sum;for(const [p,w] of c){x-=w;if(x<=0)return[(p/W|0)-1,p%W-1];}return null;}
function choose(o){const L=o.L||LEVEL[o.level]||LEVEL[0],res=think(o,L),list=res.list;if(!list.length)return{pass:true,...res};
  const j=judge(o),me=o.color===1?1:-1,cap=o.n*o.n;let open=0,room=0;
  for(let r=0;r<o.n;r++)for(let c=0;c<o.n;c++)if(o.mask[r][c]&&!o.grid[r][c]){room++;if(Math.abs(j.own[r][c])<.8)open++;}
  const moves=list.filter(k=>k.move),ps=list.find(k=>!k.move),filled=1-room/pts.length;
  if(!moves.length)return{pass:true,...res};
  // やめ時：打っても得にならないかを、終えた場合と比べて決める
  let best=moves[0];const useful=k=>{const[r,c]=k.move;return j.own[r][c]*me<.82;};
  const good=moves.filter(useful);
  if(filled>.3||o.passed){
    if(!good.length)return{pass:true,why:'settled',...res};
    const a={...o,grid:o.grid.map(r=>r.slice())};const gain=(k)=>{const g=after(o,k.move);return margin(g,o)-margin(o.grid,o);};
    if(open===0||(open<=Math.max(2,cap*.05)&&good.slice(0,6).every(k=>gain(k)*me<.35)))return{pass:true,why:'nogain',...res};
  }
  const pool=(good.length?good:moves).filter(k=>k.n>=Math.max(2,moves[0].n*(o.level>=2?.35:.06)));best=pool[0]||moves[0];
  if(L.loose){const top=best.score;let sum=0;const ws=pool.map(k=>{const w=Math.exp(-Math.max(0,top-k.score)/L.loose)*Math.sqrt(k.n);sum+=w;return w;});let x=Math.random()*sum;for(let i=0;i<pool.length;i++){x-=ws[i];if(x<=0){best=pool[i];break;}}}
  if(L.casual&&Math.random()<L.casual){const m=casual(o,L,j);if(m)return{move:m,casual:true,...res};}
  return{move:best.move,...res};}
function after(o,m){const b=load(o);const p=(m[0]+1)*W+m[1]+1;if(b.legal(p,o.color))b.play(p,o.color);const g=o.grid.map(r=>r.slice());for(const q of pts)g[(q/W|0)-1][q%W-1]=b.c[q];return g;}
function margin(grid,o){const j=judge({...o,grid},240);let d=0;for(let r=0;r<o.n;r++)for(let c=0;c<o.n;c++)if(o.mask[r][c])d+=j.own[r][c];let s=0;for(let r=0;r<o.n;r++)for(let c=0;c<o.n;c++)s+=(grid[r][c]===1)-(grid[r][c]===2);let s0=0;for(let r=0;r<o.n;r++)for(let c=0;c<o.n;c++)s0+=(o.grid[r][c]===1)-(o.grid[r][c]===2);
  return d-(grid===o.grid?0:(o.color===1?1:-1));}
const api={judge,think,choose,LEVEL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else if(typeof document==='undefined'&&typeof importScripts==='function'){root.onmessage=e=>{const{id,kind,o,opt}=e.data;let r;try{r=kind==='choose'?choose(o):kind==='think'?think(o,opt):judge(o);}catch(err){r={error:String(err)};}root.postMessage({id,r});};}
else root.LumaBrain=api;
})(typeof self!=='undefined'?self:this);
