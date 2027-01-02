// 坂の街：家・屋根・石畳・海。形はすべて計算で作り、材質ごとにまとめて軽くする
import * as T from './three.min.js';
import {at,yaw,baseY,surf,lift,half,street,ROOFS,RAMPS,LEN,SEA,ORBS,BLOCKS} from './track.js';
let seed=11;export const R=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};const rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0];
const C=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},mul=(c,k)=>c.map(v=>v*k);
export const U={time:{value:0},wind:{value:1}};
/* ---- 絵の具：小さな画像をその場で描く ---- */
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const blot=(g,w,h,n,a,r0,r1,cols)=>{for(let i=0;i<n;i++){g.globalAlpha=a*R();g.fillStyle=pick(cols);g.beginPath();const x=R()*w,y=R()*h,r=rr(r0,r1);for(const[dx,dy]of[[0,0],[w,0],[-w,0],[0,h],[0,-h]])g.ellipse(x+dx,y+dy,r,r*rr(.4,1),R()*3,0,7),g.closePath();g.fill()}g.globalAlpha=1};
const tex={
 wall:canvas(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);blot(g,w,h,130,.09,8,46,['#d8cbd6','#fff','#e9d7c6','#cfc4da']);blot(g,w,h,40,.16,2,7,['#b9a6b6'])}),
 roof:canvas(256,256,(g,w,h)=>{g.fillStyle='#b9a0a8';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const k=rr(.78,1.05)*255|0;g.fillStyle=`rgb(${k},${k*.97|0},${k*.96|0})`;g.beginPath();g.roundRect(x*32+1.5,y*32-8,29,38,[0,0,13,13]);g.fill();g.fillStyle='#ffffff30';g.fillRect(x*32+5,y*32-6,5,28)}}),
 stone:canvas(512,512,(g,w,h)=>{g.fillStyle='#8c7f92';g.fillRect(0,0,w,h);for(let y=0;y<13;y++){const H=512/13,o=(y%2)*30+y*7;for(let x=-1;x<9;x++){const W=w/8,k=rr(.8,1.04);g.fillStyle=`rgb(${244*k|0},${232*k|0},${228*k|0})`;for(const d of[0,w]){g.beginPath();g.roundRect(x*W+o%W+2+d-(d?w*1:0)*0,y*H+2,W-4,H-4,8);g.fill()}}}blot(g,w,h,120,.1,6,40,['#b79fb0','#fff','#d9b9a4'])}),
 win:canvas(1024,512,(g)=>{const cell=(i,j,f)=>{g.save();g.translate(i*256,j*256);f();g.restore()},frame=(glass,lit)=>{g.fillStyle='#f4e7d6';g.fillRect(0,0,256,256);g.fillStyle=glass;g.fillRect(20,16,216,224);if(!lit){const q=g.createLinearGradient(0,16,216,240);q.addColorStop(0,'#ffc9a0');q.addColorStop(.35,'#8f7fb0');q.addColorStop(1,'#3b3a6b');g.fillStyle=q;g.fillRect(20,16,216,224);g.fillStyle='#ffe2b855';g.beginPath();g.moveTo(40,240);g.lineTo(120,16);g.lineTo(165,16);g.lineTo(85,240);g.fill()}else{const q=g.createRadialGradient(128,110,10,128,130,170);q.addColorStop(0,'#fff3bd');q.addColorStop(1,'#ff9c4a');g.fillStyle=q;g.fillRect(20,16,216,224);g.fillStyle='#c8602f66';g.fillRect(20,16,38,224);g.fillRect(198,16,38,224)}g.fillStyle='#f4e7d6';g.fillRect(120,16,16,224);g.fillRect(20,112,216,12)};
  cell(0,0,()=>frame('#556',0));cell(1,0,()=>frame('#fc8',1));
  cell(2,0,()=>{g.fillStyle='#5b3a3a';g.fillRect(0,0,256,256);g.fillStyle='#7b4b43';for(let i=0;i<4;i++)g.fillRect(14+i*58,12,52,244);g.fillStyle='#ffcf7d';g.fillRect(72,40,112,62);g.fillStyle='#5b3a3a';g.fillRect(122,40,10,62);g.fillStyle='#e6b65c';g.beginPath();g.arc(214,150,9,0,7);g.fill()});
  cell(3,0,()=>{g.fillStyle='#4a3340';g.fillRect(0,0,256,256);const q=g.createLinearGradient(0,20,0,236);q.addColorStop(0,'#fff0b4');q.addColorStop(1,'#ff9a4c');g.fillStyle=q;g.fillRect(12,20,232,190);g.fillStyle='#6b3b3a';g.fillRect(12,120,232,8);for(let i=0;i<9;i++){g.fillStyle=pick(['#d8553e','#f2c14e','#7fa650','#8b4a7c','#3f7f8c']);g.beginPath();g.roundRect(20+i*25,92-R()*10,18,28,4);g.fill();g.fillStyle=pick(['#d8553e','#f2c14e','#7fa650','#8b4a7c']);g.beginPath();g.arc(29+i*25,188,13,0,7);g.fill()}g.fillStyle='#4a3340';g.fillRect(12,206,232,10)});
  cell(0,1,()=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let i=0;i<8;i+=2){g.fillStyle='#f0a594';g.fillRect(i*32,0,32,256)}});
  cell(1,1,()=>{g.fillStyle='#fff';g.fillRect(0,0,256,256)});
 })};
tex.win.wrapS=tex.win.wrapT=T.ClampToEdgeWrapping;
/* 遠くの面は、なめらかに */
const gd=new Uint8Array(32).map((_,i)=>i<16?0:i<18?150:255),grad=new T.DataTexture(gd,32,1,T.RedFormat);grad.minFilter=grad.magFilter=T.NearestFilter;grad.needsUpdate=true;
export const toon=(o={})=>new T.MeshToonMaterial({gradientMap:grad,...o});
const sway=m=>{m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uW=U.wind;s.vertexShader='uniform float uT,uW;attribute float sw;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;float ph=position.x*.9+position.z*.7;transformed.x+=sw*(sin(uT*3.1+ph)*.16+sin(uT*5.3+ph*2.1+position.y*3.)*.07)*uW;transformed.z+=sw*(sin(uT*2.6+ph*1.4)*.22+.12)*uW;transformed.y+=sw*sin(uT*4.1+ph*1.7)*.05*uW;`)};return m};
export const M={wall:toon({map:tex.wall,vertexColors:true}),roof:toon({map:tex.roof,vertexColors:true}),stone:toon({map:tex.stone,vertexColors:true}),plain:toon({vertexColors:true}),win:toon({map:tex.win,vertexColors:true}),glow:new T.MeshBasicMaterial({vertexColors:true}),lit:new T.MeshBasicMaterial({map:tex.win,vertexColors:true}),cloth:sway(toon({vertexColors:true,side:T.DoubleSide})),leaf:sway(toon({vertexColors:true}))};
/* ---- 面をためて、あとで1つの形にする ---- */
const bins={};
const bin=(m,s)=>bins[m+'|'+Math.max(0,Math.floor(s/90))]??={m,p:[],n:[],u:[],c:[],w:[],i:[]};
const V=(x,y,z)=>new T.Vector3(x,y,z),e1=V(),e2=V();
function quad(b,P,c,uv=[[0,0],[1,0],[1,1],[0,1]],sw=[0,0,0,0],cc){const k=b.p.length/3;e1.subVectors(P[1],P[0]);e2.subVectors(P[P.length-1],P[0]);e1.cross(e2).normalize();P.forEach((q,i)=>{b.p.push(q.x,q.y,q.z);b.n.push(e1.x,e1.y,e1.z);b.u.push(...uv[i]);b.c.push(...(cc?cc[i]:c));b.w.push(sw[i])});b.i.push(k,k+1,k+2);if(P.length>3)b.i.push(k,k+2,k+3)}
function geo(b,g,mat,c,f,sw=0){const k=b.p.length/3,p=g.attributes.position,n=g.attributes.normal,nm=new T.Matrix3().getNormalMatrix(mat),v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const y=v.y;const col=f?f(v,c):c;v.applyMatrix4(mat);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z);b.u.push(0,0);b.c.push(...col);b.w.push(sw)}const I=g.index;if(I)for(let i=0;i<I.count;i++)b.i.push(k+I.getX(i));else for(let i=0;i<p.count;i++)b.i.push(k+i)}
// 置き場所の枠：o 原点、x 右、z 手前（坂の上のほう）
const frame=(o,a)=>{const c=Math.cos(a),s=Math.sin(a);return(x,y,z)=>V(o.x+c*x-s*z,o.y+y,o.z+s*x+c*z)};
function box(m,s,F,x,y,z,w,h,d,c,k=.25){const b=bin(m,s),X=w/2,D=d/2,p=(i,j,l)=>F(x+i*X,y+(j?h:0),z+l*D),q=(P,a,e)=>quad(b,P,c,[[0,0],[a*k,0],[a*k,e*k],[0,e*k]]);
 q([p(-1,0,1),p(1,0,1),p(1,1,1),p(-1,1,1)],w,h);q([p(1,0,-1),p(-1,0,-1),p(-1,1,-1),p(1,1,-1)],w,h);q([p(1,0,1),p(1,0,-1),p(1,1,-1),p(1,1,1)],d,h);q([p(-1,0,-1),p(-1,0,1),p(-1,1,1),p(-1,1,-1)],d,h);q([p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)],w,d)}
// 切妻屋根。棟は z 方向（ax=1 なら x 方向）
function gable(s,F,x,y,z,w,d,h,c,wc,ax=0,over=.45){const b=bin('roof',s),G=ax?(a,e,f)=>F(x+f,y+e,z-a):(a,e,f)=>F(x+a,y+e,z+f);if(ax)[w,d]=[d,w];const W=w/2+over,D=d/2+over,L=Math.hypot(W,h),dr=-over*h/(w/2);
 for(const k of[1,-1]){const P=[G(k*W,dr,k*D),G(k*W,dr,-k*D),G(0,h,-k*D),G(0,h,k*D)];quad(b,P,c,[[0,0],[d*.42,0],[d*.42,L*.42],[0,L*.42]]);quad(bin('plain',s),[G(k*W,dr-.14,k*D),G(k*W,dr-.14,-k*D),G(k*W,dr,-k*D),G(k*W,dr,k*D)],mul(c,.7));
  quad(bin('wall',s),k>0?[G(-w/2,0,d/2),G(w/2,0,d/2),G(0,h*.97,d/2)]:[G(w/2,0,-d/2),G(-w/2,0,-d/2),G(0,h*.97,-d/2)],wc,[[0,0],[w*.25,0],[w*.12,h*.25]],[0,0,0]);
  quad(bin('plain',s),k>0?[G(-W,dr-.14,D),G(0,h-.14,D),G(0,h,D),G(-W,dr,D)]:[G(0,h-.14,D),G(W,dr-.14,D),G(W,dr,D),G(0,h,D)],mul(c,.78))}}
const WC=['#fff3e0','#fbe2c4','#f6c9a8','#f3ead9','#dfe3f2','#f1b893','#f7d9a0','#eec3c0','#cfe0e2'].map(C),RC=['#d9694a','#e07a4f','#c9573f','#d98a5a','#3f8f93','#557fae'].map(C),SH=['#3c8c8f','#4f78a8','#b8503f','#7c9a5b','#8a5a86'].map(C),FL=['#ff5f7a','#ff9a4d','#ffd45c','#f47fc0','#fff0f0'].map(C),WH=[1,1,1];
const atlas=(i,j)=>{const e=.004,x=i/4+e,X=(i+1)/4-e,y=1-(j+1)/2+e,Y=1-j/2-e;return[[x,y],[X,y],[X,Y],[x,Y]]};
// 窓ひとつ：壁の面の上に置く。g(a,b,c) a 横 b 高さ c 手前
function windowAt(s,g,a,b,sh,lit,w=.95,h=1.25){quad(bin(lit?'lit':'win',s),[g(a-w/2,b,.04),g(a+w/2,b,.04),g(a+w/2,b+h,.04),g(a-w/2,b+h,.04)],lit?[1,.94,.86]:WH,atlas(lit?1:0,0));
 for(const k of[-1,1]){const x0=a+k*(w/2+.02),x1=a+k*(w/2+.42),[l,r]=k>0?[x0,x1]:[x1,x0];quad(bin('plain',s),[g(l,b-.02,.09),g(r,b-.02,.09),g(r,b+h+.02,.09),g(l,b+h+.02,.09)],sh);quad(bin('plain',s),[g(l,b+h+.02,.09),g(r,b+h+.02,.09),g(r,b+h+.02,0),g(l,b+h+.02,0)],sh)}
 const B=(x0,x1,y0,y1,d,c)=>{const q=bin('plain',s);quad(q,[g(x0,y0,d),g(x1,y0,d),g(x1,y1,d),g(x0,y1,d)],c);quad(q,[g(x0,y1,d),g(x1,y1,d),g(x1,y1,0),g(x0,y1,0)],mul(c,1.1));quad(q,[g(x1,y0,d),g(x1,y0,0),g(x1,y1,0),g(x1,y1,d)],c);quad(q,[g(x0,y0,0),g(x0,y0,d),g(x0,y1,d),g(x0,y1,0)],c)};
 B(a-w/2-.1,a+w/2+.1,b-.14,b-.02,.16,C('#fff3e2'));
 if(R()<.55){B(a-w/2,a+w/2,b-.02,b+.16,.3,C('#a8583f'));for(let i=0;i<7;i++){const q=g(a+rr(-w/2,w/2),b+rr(.16,.38),rr(.1,.34));geo(bin('leaf',s),PUFF,new T.Matrix4().compose(q,new T.Quaternion(),V(1,1,1).multiplyScalar(rr(.09,.17))),R()<.35?C('#5f8f4d'):pick(FL),null,.12)}}}
const PUFF=new T.IcosahedronGeometry(1,0),BALL=new T.IcosahedronGeometry(1,2),BALL1=new T.IcosahedronGeometry(1,1),CYL=new T.CylinderGeometry(1,1,1,10),CYL8=new T.CylinderGeometry(1,1,1,7);
const put=(b,g,q,sx,sy,sz,c,f,sw)=>geo(b,g,new T.Matrix4().compose(q,new T.Quaternion(),V(sx,sy,sz)),c,f,sw);
function rod(m,s,a,b,r,c){const d=V().subVectors(b,a),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize());geo(bin(m,s),CYL8,new T.Matrix4().compose(V().addVectors(a,b).multiplyScalar(.5),q,V(r,d.length(),r)),c)}
function tree(s,p,h,cols,far){rod('plain',s,p,V(p.x+rr(-.3,.3),p.y+h*.6,p.z),.13,C('#7a4a44'));const n=far?6:9;for(let i=0;i<n;i++){const a=R()*6.28,d=rr(0,h*.26),q=V(p.x+Math.cos(a)*d,p.y+h*rr(.58,.98),p.z+Math.sin(a)*d),r=h*rr(.14,.22)*(far?1.2:1),c=pick(cols);geo(bin('leaf',s),far?BALL1:BALL,new T.Matrix4().compose(q,new T.Quaternion().setFromEuler(new T.Euler(R()*3,R()*3,0)),V(r,r*.85,r)),c,(v,c)=>mul(c,.82+.25*v.y+.12*Math.sin(v.x*9+v.z*7)),.5)}}
function pot(s,p,k=1){put(bin('plain',s),CYL,V(p.x,p.y+.2*k,p.z),.2*k,.4*k,.2*k,C('#c96a47'));for(let i=0;i<8;i++)put(bin('leaf',s),PUFF,V(p.x+rr(-.24,.24)*k,p.y+rr(.42,.85)*k,p.z+rr(-.24,.24)*k),rr(.1,.19)*k,rr(.1,.19)*k,rr(.1,.19)*k,R()<.45?C('#66944f'):pick(FL),null,.15)}
function house(s,side,w,near,o={}){ // near 道からの距離
 const d=o.d||rr(6,8.5),fl=o.fl||pick([2,2,3,3]),sm=s+w/2,a=yaw(sm),y=baseY(s)+(o.y||0),low=baseY(s+w)-y,q=at(sm,side*(near+d/2));q.y=y;const F=frame(q,a),H=o.h||fl*2.9+rr(.2,1),wc=pick(WC),rc=pick(RC),sh=pick(SH);
 box('wall',s,F,0,low-3,0,d,H-low+3,w,wc);box('plain',s,F,0,low-3,0,d+.16,3.5-low,w+.16,C('#b9a7b0'));
 gable(s,F,0,H,0,d,w,rr(1.5,2.5),rc,wc,R()<.5?1:0);
 const front=(x,y,z)=>F(-side*(d/2+z),y,side*x),up=(x,y,z)=>F(x,y,w/2+z); // 道に向いた面、坂の上に向いた面
 for(let f=0;f<fl;f++){const y=f*2.9+(f?1:1.1),n=Math.max(1,Math.floor(w/2.6));for(let i=0;i<n;i++){const x=(i+.5)/n*w-w/2;
   if(f===0&&!o.up){const k=R();if(k<.38){quad(bin('win',s),[front(x-.6,.1,.05),front(x+.6,.1,.05),front(x+.6,2.3,.05),front(x-.6,2.3,.05)],WH,atlas(2,0));pot(s,front(x+.95,0,.35))}
    else if(k<.66){quad(bin('lit',s),[front(x-1.15,.5,.05),front(x+1.15,.5,.05),front(x+1.15,2.3,.05),front(x-1.15,2.3,.05)],[1,.95,.88],atlas(3,0));const c=pick(SH);quad(bin('win',s),[front(x-1.35,2.3,1.1),front(x+1.35,2.3,1.1),front(x+1.35,2.95,0),front(x-1.35,2.95,0)],mul(c,1.5),atlas(0,1));quad(bin('plain',s),[front(x-1.35,2.1,1.1),front(x+1.35,2.1,1.1),front(x+1.35,2.3,1.1),front(x-1.35,2.3,1.1)],mul(c,1.2))}
    else windowAt(s,front,x,y,sh,R()<.5)}
   else windowAt(s,front,x,y,sh,R()<.32)}
  const m=d>7?2:1;for(let i=0;i<m;i++)windowAt(s,up,(i+.5)/m*d-d/2,y+(f?0:.3),sh,R()<.3)}
 if(R()<.6){const x=rr(-d*.3,d*.3),z=rr(-w*.3,w*.3);box('wall',s,F,x,H+.3,z,.7,2.6,.7,wc);box('plain',s,F,x,H+2.9,z,.95,.18,.95,rc)}
 if(R()<.4&&!o.up){const p=front(rr(-w*.3,w*.3),3.1,.0),e=front(0,3.1,.75);const q=V(p.x+(e.x-front(0,3.1,0).x),p.y,p.z+(e.z-front(0,3.1,0).z));rod('plain',s,p,q,.03,C('#4b3a46'));put(bin('glow',s),PUFF,V(q.x,q.y-.25,q.z),.16,.2,.16,[1.25,.9,.5]);q.y-=.25;glows.push([q,1.5])}
}
const glows=[];
export function build(scene){
 /* 道 */
 const road=(a,b,step)=>{for(let s=a;s<b;s+=step){const e=Math.min(b,s+step);const h0=street(s),h1=street(e),B=bin('stone',s),n=4;
   for(let i=0;i<n;i++){const u=i/n*2-1,v=(i+1)/n*2-1,c=(i===0||i===n-1)?C('#e3c8c0'):C('#f3ddd0');quad(B,[at(s,h0*u),at(s,h0*v),at(e,h1*v),at(e,h1*u)],c,[[u*h0/3.4,s/3.4],[v*h0/3.4,s/3.4],[v*h1/3.4,e/3.4],[u*h1/3.4,e/3.4]])}
   for(const k of[-1,1]){const W=1.5,x0=k*h0,x1=k*(h0+W),y0=k*h1,y1=k*(h1+W),o=k>0;quad(B,o?[at(s,x0,.16),at(s,x1,.16),at(e,y1,.16),at(e,y0,.16)]:[at(s,x1,.16),at(s,x0,.16),at(e,y0,.16),at(e,y1,.16)],C('#f7e3d2'),[[0,s/2.2],[.7,s/2.2],[.7,e/2.2],[0,e/2.2]]);quad(B,o?[at(e,y0,0),at(s,x0,0),at(s,x0,.16),at(e,y0,.16)]:[at(s,x0,0),at(e,y0,0),at(e,y0,.16),at(s,x0,.16)],C('#c9a9ae'),[[0,0],[.5,0],[.5,.05],[0,.05]])}}};
 road(-24,300,3);road(462,836,3);
 for(const[a,b,h]of RAMPS){const n=34;for(let i=0;i<n;i++){const s=a+(b-a)*i/n,e=a+(b-a)*(i+1)/n,w=3,y=s=>lift(Math.min(s,b-.001))+.03;quad(bin('plain',a),[at(s,-w,y(s)),at(s,w,y(s)),at(e,w,y(e)),at(e,-w,y(e))],mul(C(i%9<4?'#e8b27c':'#f3cfa0'),rr(.84,1.04)));for(const k of[-1,1])quad(bin('plain',a),k>0?[at(s,w,-.5),at(e,w,-.5),at(e,w,y(e)),at(s,w,y(s))]:[at(e,-w,-.5),at(s,-w,-.5),at(s,-w,y(s)),at(e,-w,y(e))],C('#a8644a'))}}
 /* 屋根の上の道 */
 for(const[a,b,h]of ROOFS){const w=3.3,c=pick(RC.slice(0,4)),wc=pick(WC);for(let s=a;s<b;s+=3){const e=Math.min(b,s+3);quad(bin('roof',s),[at(s,-w,h),at(s,w,h),at(e,w,h),at(e,-w,h)],c,[[-w*.42,s*.42],[w*.42,s*.42],[w*.42,e*.42],[-w*.42,e*.42]]);
   for(const k of[-1,1]){const x=k*w,o=k>0,P=(s,y)=>at(s,x,y);quad(bin('wall',s),o?[P(s,-6),P(e,-6),P(e,h-.2),P(s,h-.2)]:[P(e,-6),P(s,-6),P(s,h-.2),P(e,h-.2)],wc,[[0,0],[.75,0],[.75,2.5],[0,2.5]]);const q=k*(w+.3);quad(bin('plain',s),o?[at(s,x,h),at(s,q,h-.12),at(e,q,h-.12),at(e,x,h)]:[at(s,q,h-.12),at(s,x,h),at(e,x,h),at(e,q,h-.12)],mul(c,1.1));quad(bin('plain',s),o?[at(s,q,h-.4),at(e,q,h-.4),at(e,q,h-.12),at(s,q,h-.12)]:[at(e,q,h-.4),at(s,q,h-.4),at(s,q,h-.12),at(e,q,h-.12)],mul(c,.75))}}
  for(const s of[a,b]){const k=s===a?1:-1;quad(bin('wall',s-.1),k>0?[at(s,-w,-6),at(s,w,-6),at(s,w,h),at(s,-w,h)]:[at(s,w,-6),at(s,-w,-6),at(s,-w,h),at(s,w,h)],wc,[[0,0],[1.6,0],[1.6,2.6],[0,2.6]])}
  for(let s=a+5;s<b-4;s+=9){const k=R()<.5?-1:1,q=at(s,k*3.7,0),F=frame(q,yaw(s));box('wall',s,F,0,h-3,0,.8,4.6,.8,wc);box('plain',s,F,0,h+1.6,0,1.05,.2,1.05,c);if(R()<.6)pot(s,at(s+2.5,-k*3.05,h),.8)}}
 /* 家並み */
 for(const side of[-1,1]){let s=-20;while(s<806){const w=rr(6.8,9.6);if(s>284&&s<470){const o={h:rr(1.6,4.4),fl:1,up:true};house(s,side,w,4.8+rr(0,1.5),o);s+=w+rr(.2,1.6);continue}
   const wide=s>485&&s<655,near=Math.max(street(s),street(s+w))+(wide?4.3:1.55)+rr(0,.5);
   if(R()<.13&&s>30){ // 路地：海が見えるすき間
    tree(s,at(s+3,side*(near+2.5),-.1),rr(5,7),[C('#ef86ae'),C('#f7a3bd'),C('#d9679c')]);s+=rr(5,7);continue}
   house(s,side,w,near);s+=w+(R()<.3?rr(.5,1.5):.04)}}
 for(let s=496;s<652;s+=13)for(const k of[-1,1])tree(s,at(s+rr(-1,1),k*8.6,0),rr(6,7.6),[C('#f48fb4'),C('#ffb3c8'),C('#e06f9f'),C('#ffc8cf')]);
 /* 斜面と、遠くの家 */
 {const lat=[-140,-100,-70,-45,-28,-16,-9,9,16,28,45,70,100,140],col=[C('#a9a35e'),C('#8fa062'),C('#c7a06c'),C('#7f9a6b')],hy=(s,x)=>baseY(Math.max(0,s))-(s>290&&s<466?3.2:.25)-Math.max(0,Math.abs(x)-45)*.1+Math.sin(s*.05+x*.07)*Math.max(0,Math.abs(x)-16)*.04;
  const P=[];for(let s=-40;s<=832;s+=14)P.push(lat.map(x=>{const q=at(s,x,0);q.y=Math.max(SEA-2,hy(s,x));return q}));for(let i=0;i<P.length-1;i++)for(let j=0;j<lat.length-1;j++)quad(bin('plain',i*14-40),[P[i][j],P[i][j+1],P[i+1][j+1],P[i+1][j]],0,undefined,undefined,[0,1,2,3].map(()=>{const q=i*14-40;return q>284&&q<470&&j>3&&j<8?mul(C('#d9bdb8'),rr(.94,1.04)):mul(pick(col),rr(.9,1.1))}));
  for(const k of[0,lat.length-1]);const e=P[P.length-1];for(let j=0;j<lat.length-1;j++)quad(bin('wall',830),[V(e[j].x,SEA-3,e[j].z),V(e[j+1].x,SEA-3,e[j+1].z),e[j+1],e[j]].reverse(),C('#d9b8a8'),[[0,0],[5,0],[5,2],[0,2]]);
  for(let i=0;i<460;i++){const s=rr(20,815),k=R()<.5?-1:1,x=k*rr(23,120),q=at(s,x,0);q.y=hy(s,x);const F=frame(q,yaw(s)+rr(-.5,.5)),w=rr(5,9),d=rr(5,9),h=rr(3.5,8),wc=pick(WC),rc=pick(RC);box('wall',s,F,0,-4,0,w,h+4,d,wc);gable(s,F,0,h,0,w,d,rr(1.5,2.6),rc,wc,R()<.5?1:0,.3);for(let n=0;n<4;n++){const a=rr(-w*.35,w*.35),b=rr(1,h-1.6),lit=R()<.45;quad(bin(lit?'glow':'plain',s),[F(a-.4,b,d/2+.05),F(a+.4,b,d/2+.05),F(a+.4,b+1,d/2+.05),F(a-.4,b+1,d/2+.05)],lit?[1.1,.72,.36]:C('#5a5590'))}}
  for(let i=0;i<150;i++){const s=rr(20,815),x=(R()<.5?-1:1)*rr(20,110),q=at(s,x,0);q.y=hy(s,x);tree(s,q,rr(4,8),R()<.3?[C('#ef8fb0'),C('#f6a8bf')]:[C('#6f9660'),C('#8aa765'),C('#5c8763')],1)}}
 /* 鐘の塔と風車 */
 const tower=(s,x,h)=>{const q=at(s,x,0),F=frame(q,yaw(s)),c=C('#fff0dc');box('wall',s,F,0,-6,0,5,h+6,5,c);box('plain',s,F,0,h,0,5.8,.5,5.8,C('#e9b98e'));for(const a of[-1,1])for(const b of[-1,1])box('wall',s,F,a*2,h+.5,b*2,.9,3.6,.9,c);box('plain',s,F,0,h+4.1,0,5.8,.5,5.8,C('#e9b98e'));geo(bin('plain',s),new T.ConeGeometry(3.9,5.5,4,1),new T.Matrix4().makeRotationY(Math.PI/4-yaw(s)).setPosition(q.x,q.y+h+7.3,q.z),C('#3f8f93'));put(bin('plain',s),PUFF,V(q.x,q.y+h+2.3,q.z),.9,1.1,.9,C('#f0b54a'))};
 tower(214,-15,17);tower(566,19,19);tower(742,-17,16);
 const mills=[];for(const[s,x,h]of[[120,34,12],[330,-34,13],[372,40,11],[600,-48,15],[700,42,13],[780,-46,12]]){const q=at(s,x,0);q.y-=2;geo(bin('wall',s),new T.CylinderGeometry(2.1,3.3,h,12),new T.Matrix4().makeTranslation(q.x,q.y+h/2,q.z),C('#fff3e4'));geo(bin('plain',s),new T.ConeGeometry(2.7,2.8,12),new T.Matrix4().makeTranslation(q.x,q.y+h+1.4,q.z),C('#c9573f'));const g=new T.Group(),m=toon({color:'#fff2dd',side:T.DoubleSide});for(let i=0;i<4;i++){const b=new T.Mesh(new T.PlaneGeometry(1.5,7.5),m);b.position.y=4.6;const k=new T.Group();k.rotation.z=i*Math.PI/2;k.add(b);g.add(k)}g.position.set(q.x+Math.sin(yaw(s))*-2.9,q.y+h*.92,q.z+Math.cos(yaw(s))*2.9);g.rotation.y=-yaw(s)+.25*(x>0?1:-1)*-1;scene.add(g);mills.push(g)}
 /* 道の上：洗濯物、旗、アーチ */
 const CL=['#fffaf0','#ffffff','#ffd9c9','#bfe0e6','#ffe59a','#f6a5a0','#d3c9f0'].map(C);
 const line=(s,h,kind)=>{const w=street(s)+1.6,n=16,pt=i=>{const u=i/n*2-1;return at(s,u*w,h-(1-u*u)*.55+baseY(s)*0)};for(let i=0;i<n;i++)rod('plain',s,pt(i),pt(i+1),.015,C('#5a4656'));
  for(let i=1;i<n-1;i++){if(kind){const a=pt(i),b=pt(i+1),m=V().addVectors(a,b).multiplyScalar(.5);m.y-=.62;quad(bin('cloth',s),[a,m,b],pick([...FL,...CL]),[[0,0],[.5,1],[1,0]],[0,.7,0])}
   else if(R()<.82){const a=pt(i+.06),b=pt(i+.94),L=rr(.8,1.5),c=pick(CL),rows=4;for(let r=0;r<rows;r++){const y0=-L*r/rows,y1=-L*(r+1)/rows,k0=r/rows,k1=(r+1)/rows;quad(bin('cloth',s),[V(a.x,a.y+y1,a.z),V(b.x,b.y+y1,b.z),V(b.x,b.y+y0,b.z),V(a.x,a.y+y0,a.z)],mul(c,1-k0*.06),undefined,[k1,k1,k0,k0])}}}};
 for(const[s,h,k]of[[40,5,1],[74,4.6,0],[88,5,0],[104,4.5,0],[140,5.2,1],[168,4.5,0],[180,4.9,0],[192,4.4,0],[240,5,1],[262,4.8,0],[505,6.5,1],[531,6.5,1],[557,6.5,1],[583,6.5,1],[609,6.5,1],[635,6.5,1],[676,4.6,0],[694,5,0],[712,4.6,0],[760,5,1],[784,5,1],[806,5,1]])line(s,h,k);
 for(const s of[232,664]){const w=street(s)+1.4,F=frame(at(s,0,0),yaw(s)),c=C('#f3d6bd');for(const k of[-1,1])box('wall',s,F,k*(w+.9),-2,0,2.2,7.4,2.6,c);const n=12;for(let i=0;i<n;i++){const a=Math.PI*i/n,b=Math.PI*(i+1)/n,r=w-.1,P=(t,y,z)=>F(-Math.cos(t)*r,y===undefined?4.4+Math.sin(t)*2.2:y,z);for(const z of[1.3,-1.3]){const q=[P(a,undefined,z),P(b,undefined,z),P(b,8.3,z),P(a,8.3,z)];quad(bin('wall',s),z>0?q:q.reverse(),c,[[i*.2,0],[i*.2+.2,0],[i*.2+.2,1],[i*.2,1]])}quad(bin('wall',s),[P(b,undefined,1.3),P(a,undefined,1.3),P(a,undefined,-1.3),P(b,undefined,-1.3)],mul(c,.85))}box('plain',s,F,0,8.3,0,2*w+4.4,.45,3.2,C('#e0a27c'));for(let i=0;i<9;i++)pot(s,F(-w-1+i*(2*w+2)/8,8.75,1),.9)}
 /* 街灯と植木 */
 for(let s=14;s<812;s+=19){if(s>280&&s<470)continue;const k=(s/19|0)%2?1:-1,q=at(s,k*(street(s)+.45),.16),t=V(q.x,q.y+3.3,q.z);rod('plain',s,q,t,.05,C('#4a3b52'));put(bin('glow',s),PUFF,V(t.x,t.y+.22,t.z),.2,.26,.2,[1.3,.95,.55]);put(bin('plain',s),PUFF,V(t.x,t.y+.5,t.z),.26,.1,.26,C('#4a3b52'));glows.push([V(t.x,t.y+.22,t.z),2.6]);for(const z of[3,9])if(R()<.75)pot(s,at(s+z,(R()<.5?-1:1)*(street(s+z)+1.1),.16),rr(.9,1.3))}
 /* よける物 */
 for(const b of BLOCKS){const q=at(b.s,b.x,0),F=frame(q,yaw(b.s)+.3);if(b.k){for(const[x,z]of[[-.35,0],[.38,.12],[0,-.55]]){const p=F(x,.45,z);put(bin('plain',b.s),CYL,p,.34,.9,.34,C('#a8643f'));for(const y of[-.28,.28])put(bin('plain',b.s),CYL,V(p.x,p.y+y,p.z),.36,.07,.36,C('#5a4a58'))}}
  else{box('plain',b.s,F,0,.55,0,1.3,.35,1.7,C('#b5703f'));for(const k of[-1,1])geo(bin('plain',b.s),CYL,new T.Matrix4().makeRotationZ(Math.PI/2).premultiply(new T.Matrix4().makeRotationY(-yaw(b.s)-.3)).scale(V(.42,.1,.42)).setPosition(F(k*.72,.42,.1)),C('#6a4038'));for(let i=0;i<22;i++)put(bin('plain',b.s),PUFF,F(rr(-.5,.5),rr(.95,1.2),rr(-.7,.7)),.16,.16,.16,pick([C('#ff9a3d'),C('#ffb84d'),C('#f0653e')]))}}
 /* 波止場の先 */
 {const s=836;for(const k of[-1,1])for(let i=0;i<4;i++)rod('plain',820,at(s-i*3,k*3.2,-9),at(s-i*3,k*3.2,.9),.16,C('#8a5a48'))}
 const all=[];for(const k in bins){const b=bins[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));if(b.m==='cloth'||b.m==='leaf')g.setAttribute('sw',new T.Float32BufferAttribute(b.w,1));g.setIndex(b.i);const m=new T.Mesh(g,M[b.m]);const lit=b.m==='glow'||b.m==='lit';m.castShadow=!lit;m.receiveShadow=!lit;scene.add(m);all.push(m);delete bins[k]}
 /* 灯りのにじみ */
 const halo=canvas(128,128,(g)=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,220,150,.9)');q.addColorStop(.25,'rgba(255,180,100,.35)');q.addColorStop(1,'rgba(255,150,80,0)');g.fillStyle=q;g.fillRect(0,0,128,128)});
 {const g=new T.BufferGeometry().setFromPoints(glows.map(a=>a[0]));scene.add(new T.Points(g,new T.PointsMaterial({map:halo,size:2.6,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})))}
 return{mills,halo}
}
