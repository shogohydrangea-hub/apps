import * as T from './three.min.js';
import {setTrack,KEY,at,yaw,surf,baseY,half,LEN,SEA,JUMPS,BLOCKS,WIND,lift,tan,right,up,windX,windLen,topSpeed} from './track.js?v=2';
import {buildTown,buildMeadow,U,toon} from './world.js?v=2';
import {Girl,FITS,HAIRS,COLORS,RIDES} from './girl.js?v=2';
import {sound,unlock} from './sound.js?v=3';
import {Traveler,loadTraveler} from './traveler.js?v=1';
// 新しい主人公（風織りの旅人）。ほかの衣装は前からの仮の姿
const FIT={kaze:['風織りの旅人','board'],...FITS},NEW=()=>cfg.fit==='kaze';FIT.travel=['旅人（仮）','sail'];let traveler=null;
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),D=Math.PI/180,ease=(d,k)=>1-Math.exp(-d*k);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('sorasaka.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('sorasaka.'+k,JSON.stringify(v))}catch{}}};
const dir=(az,el)=>V(Math.sin(az*D)*Math.cos(el*D),Math.sin(el*D),-Math.cos(az*D)*Math.cos(el*D));
const STAGES={
 town:{name:'夕暮れの坂の街',note:'石畳、屋根の上、夕日の海',sky:'a/sky.webp',build:buildTown,sun:dir(26,7.5),light:dir(44,37),lc:'#ffca8f',li:3.1,hemi:['#a79bea','#d98f8c',2.15],fog:['#f2a78f',70,680],petal:'#ffc2d4',glare:['#ffe2a8',.85,'#ffb37a',.34],wind:['#ffb347','#fff6d8'],fl:['#ff8fb0','#ffd45c','#ffffff','#ff9a6b','#c9a0ff'],next:'風は、空の牧草地へ'},
 meadow:{name:'空の牧草地',note:'丘、古城、浮かぶ島',sky:'a/sky-meadow.webp',build:buildMeadow,sun:dir(-34,15),light:dir(-58,40),lc:'#ffedc8',li:2.9,hemi:['#b3c0f5','#e6e0c0',2.1],fog:['#dfdcef',150,1100],petal:'#fffbe8',glare:['#fff2cf',.5,'#ffe9c8',.2],wind:['#35c9b8','#ffffff'],fl:['#ff7fb0','#ffd45c','#ffffff','#8fb4ff','#c08bff'],next:'つづきは、また別の空で'}};
let ren;try{ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){$('load').textContent='この端末では立体の画面を出せませんでした';throw e}
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.toneMapping=T.NoToneMapping;
const scene=new T.Scene();scene.fog=new T.Fog('#f2a78f',70,680);const cam=new T.PerspectiveCamera(66,1,.1,5200);
const sun=new T.DirectionalLight('#ffca8f',3.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const c=sun.shadow.camera;c.left=c.bottom=-46;c.right=c.top=46;c.near=1;c.far=220;c.updateProjectionMatrix()}sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
const hemi=new T.HemisphereLight('#a79bea','#d98f8c',2.15);scene.add(hemi);
/* ---- 空 ---- */
const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:null}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform sampler2D t;void main(){vec3 n=normalize(d);float az=degrees(atan(n.x,-n.z)),el=degrees(asin(n.y));vec2 u=vec2(.5+az/200.,clamp((el+4.)/62.5,.002,.998));gl_FragColor=vec4(texture2D(t,u).rgb,1.);
#include <colorspace_fragment>
}`});const sky=new T.Mesh(new T.SphereGeometry(4000,48,32),skyM);sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
const skies={};const skyOf=k=>skies[k]??=new Promise((ok,ng)=>new T.TextureLoader().load(STAGES[k].sky,t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;ok(t)},undefined,ng));
const NOISE='float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
const VS='varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
/* ---- 海と、水平線の島。いちばん大きいのは、眠っている何か ---- */
const sea=new T.Mesh(new T.CircleGeometry(3900,48).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{uT:U.time,s:{value:STAGES.town.sun}},vertexShader:VS,fragmentShader:`varying vec3 w;uniform float uT;uniform vec3 s;${NOISE}
void main(){vec3 v=w-cameraPosition;float d=length(v);vec3 e=v/d;vec2 a=normalize(vec2(e.x,e.z)),b=normalize(s.xz);float c=dot(a,b),far=smoothstep(40.,2600.,d);
float q=n(w.xz*vec2(.10,.16)+uT*vec2(.3,.5))*.6+n(w.xz*vec2(.31,.5)-uT*vec2(.5,.3))*.4;float near=1.-smoothstep(40.,260.,d);q=mix(q,n(w.xz*vec2(.34,.62)+uT*vec2(.5,.7))*.5+n(w.xz*vec2(.9,1.5)-uT*vec2(.8,.5))*.5,near);float band=n(vec2(w.x*.008,w.z*.02)+uT*.03);
vec3 col=mix(vec3(.20,.34,.52),vec3(.55,.43,.60),smoothstep(0.,.5,far)+band*.16);col=mix(col,vec3(1.,.69,.47),pow(far,1.6)*.9);col=mix(col,vec3(.16,.44,.55),(1.-smoothstep(30.,420.,d))*.5);
float path=smoothstep(.94,.9995,c);float sp=smoothstep(mix(.60,.40,path),mix(.68,.52,path),q);col=mix(col,vec3(1.,.82,.52),path*.55);col+=vec3(1.,.86,.58)*sp*(path*.8+.10);col+=vec3(.1,.07,.08)*step(.66,q);gl_FragColor=vec4(min(col,vec3(1.)),1.);}`}));scene.add(sea);
// 雲海
const mist=new T.Mesh(new T.CircleGeometry(3900,48).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{uT:U.time},vertexShader:VS,fragmentShader:`varying vec3 w;uniform float uT;${NOISE}void main(){float d=length(w-cameraPosition);vec2 p=w.xz;float q=n(p*.006+uT*.004)*.5+n(p*.017-uT*.006)*.3+n(p*.05)*.2;vec3 c=mix(vec3(.70,.74,.93),vec3(1.,.97,.96),smoothstep(.34,.62,q));c=mix(c,vec3(1.,.90,.84),smoothstep(300.,3400.,d)*.9);gl_FragColor=vec4(c,1.);}`}));scene.add(mist);
const ring=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const isl=(()=>{const t=ring(2048,256,g=>{const ridge=(x0,x1,f,top,bot)=>{const q=g.createLinearGradient(0,40,0,256);q.addColorStop(0,top);q.addColorStop(1,bot);g.fillStyle=q;g.beginPath();g.moveTo(x0,256);for(let x=x0;x<=x1;x+=3)g.lineTo(x,256-f((x-x0)/(x1-x0),x));g.lineTo(x1,256);g.fill()};
 ridge(0,760,(t,x)=>Math.sin(t*Math.PI)**.8*(58+22*Math.sin(x*.021)+9*Math.sin(x*.07)),'#a9789f','#f0a68c');ridge(1420,2048,(t,x)=>Math.sin(t*Math.PI)**.7*(50+18*Math.sin(x*.017+2)+8*Math.sin(x*.06)),'#b37d9c','#f4ae8c');
 const q=g.createLinearGradient(0,120,0,256);q.addColorStop(0,'#77588f');q.addColorStop(.55,'#9a6f98');q.addColorStop(1,'#eda28d');g.fillStyle=q;const X=x=>830+x*1.25,Y=y=>256-y*1.15,top=[[0,0],[18,14],[46,20],[74,30],[104,52],[136,74],[170,86],[204,82],[232,64],[252,54],[270,58],[286,52],[300,38],[322,30],[344,18],[352,0]];
 g.beginPath();g.moveTo(X(0),256);for(let i=0;i<top.length;i++){const[x,y]=top[i],n=top[i+1]||top[i];g.quadraticCurveTo(X(x),Y(y),X((x+n[0])/2),Y((y+n[1])/2))}g.lineTo(X(352),256);g.fill();
 const hy=x=>{for(let i=1;i<top.length;i++)if(x<top[i][0]){const[a,p]=top[i-1],[b,r]=top[i];return p+(r-p)*(x-a)/(b-a)}return 0};for(let i=0;i<13;i++){const x=42+i*17,h=7+15*Math.sin((i+1)/14*Math.PI);g.beginPath();g.moveTo(X(x-7),Y(hy(x-7)-4));g.lineTo(X(x-5),Y(hy(x)+h));g.lineTo(X(x+8),Y(hy(x+8)-4));g.fill()}
 g.beginPath();g.moveTo(X(128),Y(52));g.quadraticCurveTo(X(140),Y(128),X(118),Y(146));g.quadraticCurveTo(X(176),Y(132),X(206),Y(70));g.fill();g.beginPath();g.moveTo(X(270),Y(54));g.lineTo(X(252),Y(84));g.lineTo(X(283),Y(56));g.fill();g.beginPath();g.moveTo(X(282),Y(50));g.lineTo(X(272),Y(78));g.lineTo(X(294),Y(46));g.fill()});t.wrapS=T.RepeatWrapping;t.repeat.x=-1;const m=new T.Mesh(new T.CylinderGeometry(3300,3300,430,64,1,true,Math.PI-.95,1.9),new T.MeshBasicMaterial({map:t,transparent:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-5;scene.add(m);return m})();
const alps=(()=>{const t=ring(4096,512,(g,W,H)=>{for(const[c0,c1,h,f,sd]of[['#a9b6e2','#f0e0e6',330,5,1.3],['#8ea3d2','#e6d9ea',230,8,2.9],['#86b3a8','#dfe3e8',130,11,4.4]]){const q=g.createLinearGradient(0,H-h,0,H);q.addColorStop(0,c0);q.addColorStop(1,c1);g.fillStyle=q;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=4){const t=x/W*6.28318;let v=0;for(let i=1;i<6;i++)v+=Math.abs(Math.sin(t*f*i/2+sd*i*i))/i*.44;g.lineTo(x,H-h*(.18+.72*v))}g.lineTo(W,H);g.fill()}});const m=new T.Mesh(new T.CylinderGeometry(3200,3200,760,96,1,true),new T.MeshBasicMaterial({map:t,transparent:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-5;scene.add(m);return m})();
/* ---- まぶしさ・花びら・風の線・はじける光 ---- */
const haloT=ring(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,225,160,.9)');q.addColorStop(.25,'rgba(255,190,115,.35)');q.addColorStop(1,'rgba(255,160,90,0)');g.fillStyle=q;g.fillRect(0,0,128,128)});
const spr=(s,dt)=>{const m=new T.Sprite(new T.SpriteMaterial({map:haloT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:dt,fog:false}));m.scale.setScalar(s);scene.add(m);return m},g1=spr(1500,true),g2=spr(3300,false);
const NP=150,petal=new T.InstancedMesh(new T.PlaneGeometry(.1,.075),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.92}),NP),PP=[...Array(NP)].map(()=>({p:V(Math.random()*26,Math.random()*12,Math.random()*34),r:Math.random()*9,s:.6+Math.random()*.9}));petal.frustumCulled=false;scene.add(petal);
const NS=46,streak=new T.InstancedMesh(new T.PlaneGeometry(.014,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#fff3df',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),NS),SP=[...Array(NS)].map(()=>({a:Math.random()*6.28,r:3+Math.random()*4.5,z:-Math.random()*30,l:2+Math.random()*4}));streak.frustumCulled=false;scene.add(streak);
const NB=60,burst=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:haloT,size:.42,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,color:'#ffe9a8'})),BP=[...Array(NB)].map(()=>({p:V(0,-9999,0),v:V(),l:0}));burst.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(NB*3),3));burst.frustumCulled=false;scene.add(burst);let bi=0;
const puff=(p,n,u)=>{for(let i=0;i<n;i++){const b=BP[bi++%NB];b.p.copy(p);b.v.set((Math.random()-.5)*4,Math.random()*u,(Math.random()-.5)*4);b.l=.5+Math.random()*.4}};
const birds=[];for(let i=0;i<11;i++){const g=new T.Group(),m=new T.MeshBasicMaterial({color:'#fff4e6',side:T.DoubleSide}),w=[-1,1].map(k=>{const s=new T.Shape();s.moveTo(0,-.12);s.quadraticCurveTo(k*.7,-.3,k*1.5,.18);s.quadraticCurveTo(k*.7,-.02,0,.14);const q=new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI/2),m);g.add(q);return q});scene.add(g);birds.push({g,w,o:V((i%4-1.5)*3.2+Math.random()*2,Math.random()*4,i*1.9),f:Math.random()*6})}
/* ---- 風の道：乗っている間だけメロディが聞こえ、通った所に花が咲く ---- */
const windU={uT:U.time,uS:{value:0},uOn:{value:0},c0:{value:new T.Color()},c1:{value:new T.Color()}};
const windM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:windU,vertexShader:'attribute vec3 k;varying vec3 q;varying vec2 e;attribute vec2 ends;void main(){q=k;e=ends;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 q;varying vec2 e;uniform float uT,uS,uOn;uniform vec3 c0,c1;${NOISE}
void main(){float s=q.x,v=abs(q.y),z=q.z;float fade=smoothstep(0.,7.,s-e.x)*smoothstep(0.,7.,e.y-s);float d=s-uS;fade*=smoothstep(-5.,1.,d)*(1.-smoothstep(85.,150.,d));
float f=n(vec2(s*.55+uT*9.,q.y*2.+z*7.)),g=n(vec2(s*1.6+uT*15.,q.y*5.+z*3.));float a,cr;if(z<.5){a=(1.-smoothstep(.35,1.,v))*(.20+.34*smoothstep(.45,.8,f));cr=smoothstep(.62,.85,f)*.8;}else{a=(1.-v*v)*(.55+.45*g);cr=(1.-v)*.9;}
a*=fade*(1.+uOn*.6*(1.-smoothstep(0.,22.,abs(d))));gl_FragColor=vec4(mix(c0,c1,cr),min(a,.95));
#include <colorspace_fragment>
}`});
function windMesh(w){const P=[],K=[],E=[],I=[];const strip=(z,off,wd)=>{const b=P.length/3;let n=0;for(let s=w.a;s<=w.b;s+=.8){const x=w.f(s),[dx,dy,ax,ay]=off(s),L=lift(s);for(const g of[-1,1]){const p=at(s,x+dx+g*ax*wd,L+dy+g*ay*wd);P.push(p.x,p.y,p.z);K.push(s,g,z);E.push(w.a,w.b)}n++}for(let i=0;i<n-1;i++){const a=b+i*2;I.push(a,a+1,a+3,a,a+3,a+2)}};
 strip(0,()=>[0,.07,1,0],.95);for(let j=0;j<3;j++)strip(1+j,s=>{const a=s*.33+j*2.094;return[Math.cos(a)*.62,.5+Math.sin(a)*.3,Math.cos(a*.5+j),Math.sin(a*.5+j)]},.055);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('k',new T.Float32BufferAttribute(K,3));g.setAttribute('ends',new T.Float32BufferAttribute(E,2));g.setIndex(I);const m=new T.Mesh(g,windM);m.renderOrder=3;return m}
const flowerG=(()=>{const p=[],n=[],c=[],I=[],tri=(a,b,d,q)=>{const k=p.length/3;for(const v of[a,b,d]){p.push(...v);n.push(0,1,0);c.push(...q)}I.push(k,k+1,k+2)},H=.3;tri([-.016,0,0],[.016,0,0],[0,H,0],[.22,.5,.25]);tri([0,0,-.016],[0,0,.016],[0,H,0],[.22,.5,.25]);for(let i=0;i<5;i++){const a=i*1.2566,w=.5,o=[0,H,0],L=[Math.cos(a-w)*.1,H+.05,Math.sin(a-w)*.1],R=[Math.cos(a+w)*.1,H+.05,Math.sin(a+w)*.1],t=[Math.cos(a)*.18,H+.075,Math.sin(a)*.18];tri(o,L,t,[1,1,1]);tri(o,t,R,[.9,.9,.94])}for(let i=0;i<5;i++){const a=i*1.2566,b=a+1.2566;tri([0,H+.07,0],[Math.cos(a)*.045,H+.045,Math.sin(a)*.045],[Math.cos(b)*.045,H+.045,Math.sin(b)*.045],[1.3,.95,.3])}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(I);return g})();
const flowerM=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});flowerM.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.vertexShader='attribute float born;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','float ag=uT-born;float gr=ag<=0.?0.:1.+exp(-ag*5.)*-cos(ag*11.);vec3 transformed=position*max(gr,0.);transformed.x+=sin(uT*2.3+born*9.)*position.y*.16;')};
let flowers=null,FS=[],fi=0;
function makeFlowers(cols){const L=[];for(let s=8;s<LEN-4;s+=.42){if(JUMPS.some(j=>s>j.from-1&&s<j.to+1))continue;for(const k of[-1,1])if(Math.random()<.92)L.push([s+Math.random()*.4,k*(half(s)+.1-Math.random()**1.6*1.0)])}L.sort((a,b)=>a[0]-b[0]);const g=flowerG.clone(),b=new T.InstancedBufferAttribute(new Float32Array(L.length).fill(1e9),1);b.setUsage(T.DynamicDrawUsage);g.setAttribute('born',b);const m=new T.InstancedMesh(g,flowerM,L.length),M=new T.Matrix4(),q=new T.Quaternion(),tw=new T.Quaternion(),c=new T.Color();L.forEach(([s,x],i)=>{q.setFromUnitVectors(V(0,1,0),up(s));tw.setFromAxisAngle(V(0,1,0),Math.random()*6.28);const z=.75+Math.random()*.75;M.compose(at(s,x,lift(s)),q.multiply(tw),V(z,z,z));m.setMatrixAt(i,M);m.setColorAt(i,c.set(cols[Math.random()*cols.length|0]))});m.frustumCulled=false;FS=L.map(a=>a[0]);return m}
/* ---- 光の尾 ---- */
const NT=44,trail=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(NT*6),3));const a=new Float32Array(NT*2*2);for(let i=0;i<NT;i++)for(const j of[0,1]){a[(i*2+j)*2]=i/(NT-1);a[(i*2+j)*2+1]=j}g.setAttribute('uv',new T.BufferAttribute(a,2));const I=[];for(let i=0;i<NT-1;i++){const k=i*2;I.push(k,k+1,k+3,k,k+3,k+2)}g.setIndex(I);const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{o:{value:0},c0:windU.c0,c1:windU.c1},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float o;uniform vec3 c0,c1;void main(){float e=1.-abs(u.y*2.-1.);gl_FragColor=vec4(mix(c0,c1,e*(1.-u.x)),e*(1.-u.x)*o*.75);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;scene.add(m);return m})();let TR=[];
/* ---- 状態 ---- */
const cfg=Object.assign({sens:1,stage:'meadow',fit:'kaze',hair:'braid',hc:3,ride:'board'},store.get('cfg',{}));if(!cfg.v){cfg.v=2;cfg.fit='kaze';cfg.ride='board'}if(!STAGES[cfg.stage])cfg.stage='meadow';if(!FIT[cfg.fit])cfg.fit='kaze';if(!HAIRS[cfg.hair])cfg.hair='long';if(NEW())cfg.ride='board';else if(!RIDES[cfg.ride])cfg.ride='skate';const save=()=>store.set('cfg',cfg);
let girl=null;const dress=()=>{const p=girl&&girl.root.position.clone();if(girl)girl.dispose(scene);girl=NEW()&&traveler?new Traveler(scene,traveler):new Girl(scene,{fit:cfg.fit,hair:cfg.hair,hairC:COLORS[cfg.hc]||COLORS[0],ride:cfg.ride});if(p)girl.root.position.copy(p)};
let W=null,ST=null,group=null;
const P={};let mode='load',time=0,slow=1,input='tilt',steer=0,gas=0,raw=0,rawP=0,zero=null,zeroP=0,keys={},touch=null,passed=new Set(),shake=0;
const reset=()=>{Object.assign(P,{s:4,x:0,vx:0,v:0,y:surf(4),vy:0,air:false,jump:null,big:false,free:false,h:0,vh:0,press:-9,lean:0,yo:0,pitch:0,crouch:.1,hitT:0,near:0,over:0,jumps:0,on:false,glow:0,wl:0,spin:0,ft:0,bloom:0});P.q=null;passed.clear();slow=1;fi=0;TR=[];camInit=0;if(flowers){flowers.geometry.attributes.born.array.fill(1e9);flowers.geometry.attributes.born.needsUpdate=true}sound.wind(false)};
async function loadStage(k){mode='load';document.body.classList.remove('ready');const t=await skyOf(k);if(NEW()&&!traveler)traveler=await loadTraveler().catch(e=>{console.error(e);cfg.fit='travel';cfg.ride='sail';return null});await new Promise(r=>setTimeout(r,60));cfg.stage=k;save();ST=STAGES[k];
 if(group){scene.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose()})}setTrack(k);group=new T.Group();scene.add(group);W=ST.build(group);for(const w of WIND)group.add(windMesh(w));flowers=makeFlowers(ST.fl);group.add(flowers);
 skyM.uniforms.t.value=t;const tw=k==='town';sea.visible=isl.visible=tw;mist.visible=alps.visible=!tw;sea.position.y=mist.position.y=SEA;isl.position.y=SEA+213;alps.position.y=SEA+330;sun.color.set(ST.lc);sun.intensity=ST.li;hemi.color.set(ST.hemi[0]);hemi.groundColor.set(ST.hemi[1]);hemi.intensity=ST.hemi[2];scene.fog.color.set(ST.fog[0]);scene.fog.near=ST.fog[1];scene.fog.far=ST.fog[2];petal.material.color.set(ST.petal);g1.material.color.set(ST.glare[0]);g1.material.opacity=ST.glare[1];g2.material.color.set(ST.glare[2]);windU.c0.value.set(ST.wind[0]);windU.c1.value.set(ST.wind[1]);sound.stage(k);
 if(!girl)dress();reset();mode='title';ui();document.body.classList.add('ready')}
/* ---- 傾き：左右は曲がる、前後は速さ、手前へクイッでジャンプ ---- */
let senseOK=false,ph=[];function onTilt(e){if(e.beta===null||e.gamma===null||!Number.isFinite(e.beta+e.gamma))return;senseOK=true;const b=e.beta*D,g=e.gamma*D,gx=Math.cos(b)*Math.sin(g),gy=-Math.sin(b),gz=-Math.cos(b)*Math.cos(g),a=((screen.orientation&&screen.orientation.angle)??window.orientation??0),r=((a%360)+360)%360,sx=r===90?-gy:r===270?gy:r===180?-gx:gx,su=r===90?gx:r===270?-gx:r===180?-gy:gy;
 raw=Math.asin(cl(sx,-1,1))/D;rawP=Math.atan2(-gz,-su)/D;const t=performance.now();ph.push([t,rawP]);while(ph.length>1&&t-ph[0][0]>130)ph.shift();const mx=Math.max(...ph.map(a=>a[1]));if(mx-rawP>11&&mode==='run'&&t-flickT>520){flickT=t;ph=[];jump()}
 if(zero===null){zero=cl(raw,-12,12);zeroP=rawP}}let flickT=0;
async function askTilt(){if(!window.DeviceOrientationEvent)return false;try{if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return false}catch{return false}removeEventListener('deviceorientation',onTilt);addEventListener('deviceorientation',onTilt);await new Promise(r=>setTimeout(r,700));return senseOK}
addEventListener('pointerdown',e=>{if(mode!=='run'||e.target.closest('button'))return;if(input==='tilt'||touch)return jump();touch={id:e.pointerId,x:e.clientX,y:e.clientY,v:0,g:0,t:performance.now(),m:0}});
addEventListener('pointermove',e=>{if(touch&&e.pointerId===touch.id){const k=Math.min(95,innerWidth*.22);touch.v=cl((e.clientX-touch.x)/k,-1,1);touch.g=cl((touch.y-e.clientY)/120,-1,1);touch.m=Math.max(touch.m,Math.hypot(e.clientX-touch.x,e.clientY-touch.y))}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(touch&&e.pointerId===touch.id){if(n==='pointerup'&&performance.now()-touch.t<230&&touch.m<14)jump();touch=null}});
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)&&mode==='run')e.preventDefault();if(e.key===' '&&!e.repeat&&mode==='run')jump();keys[e.key]=1});addEventListener('keyup',e=>{keys[e.key]=0});document.addEventListener('touchmove',e=>{if(mode==='run')e.preventDefault()},{passive:false});
const readSteer=dt=>{let t=0,g=0;if(input==='tilt'&&senseOK){t=cl((raw-(zero||0))/(19/cfg.sens),-1,1);const d=rawP-zeroP;g=cl((Math.abs(d)<4?0:d-Math.sign(d)*4)/15,-1,1)}if(touch){t=touch.v;g=Math.abs(touch.g)<.25?0:touch.g}const k=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),u=(keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0);if(k)t=k;if(u)g=u;t=Math.sign(t)*Math.abs(t)**1.25;steer+=(t-steer)*ease(dt,11);gas+=(g-gas)*ease(dt,3.2)};
/* ---- ジャンプ ---- */
function jump(){P.press=time;if(P.air){if(P.jump&&!P.jump.end&&!P.big&&time-P.t0<.2)boost();return}if(P.free||P.s<12)return;if(JUMPS.some(j=>j.from-P.s>0&&j.from-P.s<P.v*.3))return;P.free=true;P.h=.01;P.vh=5.4;P.jumps++;sound.whoosh(.3)}
function arc(j,y0,g,t){const y1=j.end?surf(j.from)-3.5:surf(j.to);P.g=g;P.vy=(y1-y0+.5*g*t*t)/t}
function boost(){const j=P.jump,t=Math.max(.2,(j.to-P.s)/P.v);P.big=true;P.jumps++;arc(j,P.y,24,t);P.sT=t;P.s0=time;say('大ジャンプ！');sound.whoosh(.6);puff(girl.root.position,16,3)}
function launch(j){const pre=P.free||time-P.press<.42,y=at(P.s,P.x,P.h+lift(P.s-.01)).y;P.air=true;P.jump=j;P.s=j.from;P.y=y;P.free=false;P.h=0;P.t0=time;arc(j,P.y,j.end?8.2:13.5,j.end?4.4:(j.to-j.from)/P.v);sound.whoosh(.4);if(j.end)finish();else if(pre)boost()}
/* ---- 走る ---- */
const t0=V(),u0=V(),r0=V(),qm=new T.Matrix4(),qf=new T.Quaternion(),qe=new T.Euler();
function step(dt){
 readSteer(dt);P.hitT=Math.max(0,P.hitT-dt);tan(P.s,t0);
 const wx=windX(P.s),on=wx!==null&&!P.air&&Math.abs(P.x-wx)<(P.on?1.25:1.0);if(on!==P.on){P.on=on;sound.wind(on)}
 const top=topSpeed(P.s)*(1+gas*(gas>0?.24:.38))*(on?1.08:1),fall=cl(-t0.y,-.2,.85);
 if(!P.air)P.v+=((P.s<30?4.5:3.2)+fall*30+gas*6+(on?3:0)-P.v*P.v*.0098*(fall<.05?.35:1)-P.hitT*9)*dt;if(P.v>top)P.v+=(top-P.v)*ease(dt,3);P.v=Math.max(P.v,P.s>20?(P.s>430&&KEY==='meadow'?17:9):0);
 const grip=P.air||P.free?1.1:3.4,want=steer*cl(P.v*.62,0,12.5);P.vx+=(want-P.vx)*ease(dt,grip);if(on)P.vx+=(wx-P.x)*2.2*dt;P.x+=P.vx*dt;
 const H=half(P.s)-.3;if(Math.abs(P.x)>H){const k=Math.sign(P.x);P.x=k*H;if(P.vx*k>3.5&&!P.air&&!P.free){shake=.22;sound.land(.35);P.v*=.94}P.vx*=-.18}
 const s1=P.s;P.s+=P.v*dt*(1-.06*Math.abs(P.vx)/12);if(on)P.wl+=P.s-s1;
 if(!P.air){if(P.free){P.vh-=13.5*dt;P.h+=P.vh*dt;if(P.h<=0){P.h=0;P.free=false;P.crouch=.8;sound.land(.6);puff(girl.root.position,6,1.2)}}
  for(const j of JUMPS)if(s1<j.from&&P.s>=j.from){launch(j);break}if(!P.air)P.y=at(P.s,P.x,lift(P.s)+P.h).y}
 else{P.vy-=P.g*dt;P.y+=P.vy*dt;if(!P.jump.end&&P.s>=P.jump.to-.2){const y=at(P.s,P.x,lift(P.s)).y;if(P.y<=y||P.s>P.jump.to+1.5){P.y=y;P.air=false;P.jump=null;P.crouch=1;shake=P.big?.45:.3;P.big=false;sound.land(1);puff(girl.root.position,16,1.8)}}}
 P.spin=P.air&&P.big?-6.28318*(k=>k*k*(3-2*k))(cl((time-P.s0)/P.sT,0,1)):0;
 P.lean+=(cl(P.vx/12+(want-P.vx)*.018,-.8,.8)-P.lean)*ease(dt,9);P.yo+=(Math.atan2(P.vx,Math.max(7,P.v))-P.yo)*ease(dt,12);if(P.air)P.pitch+=(Math.atan2(P.vy,P.v)*.55-P.pitch)*ease(dt,4);else P.pitch=Math.asin(cl(t0.y,-1,1));
 const cr=P.air||P.free?.22:.4+Math.abs(steer)*.28+Math.max(0,gas)*.22+(P.v>26?.1:0);P.crouch+=(cr-P.crouch)*ease(dt,5);
 // 花
 if(!P.air){while(fi<FS.length&&FS[fi]<P.s+15){if(on){flowers.geometry.attributes.born.array[fi]=time+Math.random()*.3;P.bloom++;P.dirty=1}fi++}}else while(fi<FS.length&&FS[fi]<P.s+15)fi++;
 P.glow+=((on?1:0)-P.glow)*ease(dt,on?7:3);
 for(const b of BLOCKS){const d=b.s-P.s,dx=Math.abs(b.x-P.x);if(Math.abs(d)<1&&!P.air&&!passed.has(b.s)){if(dx<.95){passed.add(b.s);if(P.h>.45){P.over++;sound.whoosh(.5);say('とびこえた！')}else{P.hitT=.55;P.v*=.62;P.vx=Math.sign(P.x-b.x||1)*6;shake=.5;sound.land(.9);say('おっと！')}}else if(d<0&&dx<1.9){passed.add(b.s);P.near++;sound.whoosh(.5);say('すれすれ')}}}
}
let sayT=0;const say=t=>{const e=$('say');e.textContent=t;e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),750)};
function finish(){mode='fly';$('hud').classList.remove('on');sound.wind(false);sound.set('fly');P.ft=0}
/* ---- カメラ ---- */
const cp=V(),look=V(),tl=V(),q0=V(),cu=V(0,1,0),q1=V();let camInit=0,fov=66,roll=0;
function camera(dt){
 const por=cam.aspect<1,gp=girl.root.position;
 if(mode==='title'||mode==='load'){const a=time*.07,r=por?5.6:4.5;cp.copy(at(P.s,0,0)).add(V(Math.sin(a*.9)*.9-.35,por?1.5:1.2,r));look.copy(gp).add(V(por?0:.9,por?.7:1.05,-6));fov=por?60:50;roll=0;cu.set(0,1,0);camInit=0}
 else if(mode==='dress'){const a=-.15+Math.sin(time*.35)*1.1+(dressA||0),d=por?5.2:4.6;cp.copy(gp).add(V(Math.cos(a)*d,1.25,-Math.sin(a)*d));look.copy(gp).add(V(0,por?.35:.95,0));if(!por)look.add(V(-Math.sin(a)*-1.15,0,Math.cos(a)*1.15).multiplyScalar(-1));fov=por?38:32;roll=0;cu.set(0,1,0);camInit=0}
 else if(mode==='fly'||mode==='end'){const k=cl(P.ft/2.6,0,1),e=k*k*(3-2*k),a=yaw(P.s)-.1,nw=NEW()&&traveler,back=5.6+e*(nw?-.3:2.8),side=-e*(nw?2.2:3.4);q0.copy(gp).add(V(-Math.sin(a)*back+Math.cos(a)*side,1.9-e*(nw?2.2:3.1),Math.cos(a)*back+Math.sin(a)*side));cp.lerp(q0,ease(dt,3/slow));const fw=nw?5-e*3.6:5;tl.copy(gp).add(V(Math.sin(a)*fw,.9+e*(nw?-.1:1.1)*(por?1:.3),-Math.cos(a)*fw));look.lerp(tl,ease(dt,7));fov+=(58-fov)*ease(dt,1.5);roll+=(.04-roll)*ease(dt,2);cu.lerp(V(0,1,0),ease(dt,4)).normalize()}
 else{const back=(por?5.5:4.9)+Math.max(0,gas)*.5,hi=(por?2.5:2.05)+(P.air?.35:0),sb=P.s-back,path=KEY==='meadow'&&!P.air;
  if(path){at(sb,P.x*.84,hi+P.h*.5,q0);{const b=cl(Math.min((P.s-440)/30,(668-P.s)/30),0,1);at(P.s+9-b*4.6,P.x*(.55+b*.3)+P.vx*.22,.7+P.h*.4,tl)}}
  else{at(sb,P.x*.84,0,q0);const gy=P.y+(baseY(sb)-baseY(P.s))*(P.air?.55:.8);q0.y=Math.max(gy,surf(sb)+.1)+hi;at(P.s+9,P.x*.55+P.vx*.22,0,tl);tl.y=P.y+(baseY(P.s+9)-baseY(P.s))*.62+(por?1.15:1)}
  {const w=path?(P.s<672?.46:cl((P.s-672)/24,.46,1)):0;q1.set(0,1,0);if(path)q1.lerp(up(P.s-1,u0),w).normalize();cu.lerp(q1,ease(dt,9)).normalize()};const t=ease(dt,P.s<14?2.2:path?17:13);cp.lerp(q0,t);look.lerp(tl,ease(dt,P.s<14?2.5:path?14:10));fov+=((por?66:54)+cl((P.v-12)/20,0,1)*17+(P.on?3:0)-fov)*ease(dt,2);roll+=(-P.lean*.13-roll)*ease(dt,6)}
 cam.position.copy(cp);if(shake>0){shake=Math.max(0,shake-dt);const k=shake*.16;cam.position.x+=Math.sin(time*71)*k;cam.position.y+=Math.sin(time*93)*k}cam.fov=fov;cam.up.copy(cu);cam.lookAt(look);cam.rotateZ(roll);cam.updateProjectionMatrix()}
let dressA=0;
/* ---- 1コマ ---- */
const im=new T.Matrix4(),iq=new T.Quaternion(),ie=new T.Euler(),sc=V(),wv=V();
let update=function(dt){
 const d=dt*slow,still=mode==='title'||mode==='load'||mode==='dress';if(mode==='load')return;time+=d;U.time.value=time;
 if(mode==='run'||mode==='fly'){const n=Math.max(1,Math.ceil(d/.009));for(let i=0;i<n;i++)step(d/n)}
 if(mode==='fly'||mode==='end'){P.ft+=dt;slow+=((P.ft<.5?.9:.3)-slow)*ease(dt,2.6);if(mode==='fly'&&P.ft>3.3)showEnd()}
 if(mode==='end'){P.s+=P.v*d;P.vy-=P.g*.1*d;P.y+=P.vy*d*.3}
 if(P.dirty){flowers.geometry.attributes.born.needsUpdate=true;P.dirty=0}
 const air=P.air,gp=at(P.s,P.x,air?0:lift(P.s)+P.h);if(air)gp.y=P.y;tan(P.s,t0);up(P.s,u0);const fast=still?0:P.v;
 // 向き：道の傾きと寝かせ具合に、体ごと合わせる
 if(air){qe.set(P.pitch,-yaw(P.s)-P.yo,0,'YXZ');qf.setFromEuler(qe);u0.set(0,1,0)}else{r0.crossVectors(t0,u0).normalize();u0.crossVectors(r0,t0).normalize();qm.makeBasis(r0,u0,q1.copy(t0).negate());qf.setFromRotationMatrix(qm).multiply(iq.setFromAxisAngle(V(0,1,0),-P.yo))}
 if(!P.q)P.q=qf.clone();else P.q.slerp(qf,ease(d,air||time-(P.t0||-9)<1.2?9:26));
 const k=Math.min(1,fast/12);if(fast)wv.copy(t0).multiplyScalar(-Math.min(6.6,fast)).addScaledVector(u0,.5+k*(2+Math.sin(time*2.3))).addScaledVector(right(P.s,r0),k*(5+Math.sin(time*1.3)-steer*1.6));else wv.set(mode==='dress'?-.6:1.1+Math.sin(time*.6)*.5,.1,mode==='dress'?1.6:2.1+Math.sin(time*.9)*.7);
 girl.update(Math.min(d,.04)||.0001,{pos:gp,yaw:yaw(P.s),q:P.q,lean:P.lean,steer:mode==='run'?steer:0,crouch:still?.04:P.crouch,air:still?0:P.air?1:P.free?.95:.8,fly:P.air||P.free,spin:P.spin,up:u0,wind:wv,idle:still?1:0,spread:still?.15:.25,face:mode==='dress'?.3:.72,hy:mode==='dress'?-1.2+Math.sin(time*.5)*.25:-.1-steer*.3,P,mode,gas,rdt:dt,t:time,cam,light:mode==='dress'?null:ST.light,stage:KEY,fwd:t0,next:JUMPS.find(j=>j.from>P.s-.5)});
 camera(dt);
 for(const m of[sky,sea,mist,alps]){m.position.x=cam.position.x;m.position.z=cam.position.z}sky.position.y=cam.position.y;isl.position.x=cam.position.x*.9;isl.position.z=cam.position.z*.9;
 const ctr=mode==='fly'||mode==='end'||still?gp:at(P.s+20,0,0);sun.target.position.set(Math.round(ctr.x/2)*2,Math.round(ctr.y/2)*2,Math.round(ctr.z/2)*2);sun.position.copy(sun.target.position).addScaledVector(mode==='dress'?q1.copy(cam.position).sub(gp).setY(3.4).normalize():ST.light,105);
 g1.position.copy(cam.position).addScaledVector(ST.sun,3800);g2.position.copy(g1.position);const f=V(0,0,-1).applyQuaternion(cam.quaternion).dot(ST.sun);g2.material.opacity=ST.glare[3]*cl((f-.55)/.45,0,1);
 for(const m of W.mills)m.rotation.z+=d*.55;
 PP.forEach((o,i)=>{o.p.x-=d*(1.1+Math.sin(time+i));o.p.y-=d*.55*o.s;o.p.z+=d*1.2;const X=((o.p.x-cam.position.x)%26+39)%26-13,Y=((o.p.y-cam.position.y)%12+18)%12-5,Z=((o.p.z-cam.position.z)%34+51)%34-17;ie.set(time*2*o.s+o.r,time*1.3+o.r,o.r);im.compose(sc.set(cam.position.x+X,cam.position.y+Y,cam.position.z+Z),iq.setFromEuler(ie),q0.set(o.s,o.s,o.s));petal.setMatrixAt(i,im)});petal.instanceMatrix.needsUpdate=true;
 const so=cl((fast-17)/14,0,1)*(mode==='run'?.34:.12);streak.material.opacity=so;if(so>0){SP.forEach((o,i)=>{o.z+=d*fast*1.5;if(o.z>1.5){o.z=-30;o.a=Math.random()*6.28;o.r=3+Math.random()*4.5}sc.set(Math.cos(o.a)*o.r,1.2+Math.sin(o.a)*o.r*.8,o.z).applyQuaternion(P.q).add(gp);im.compose(sc,P.q,q0.set(1,1,o.l));streak.setMatrixAt(i,im)});streak.instanceMatrix.needsUpdate=true}
 // 光の尾
 if(fast){r0.set(1,0,0).applyQuaternion(P.q);TR.unshift([gp.clone().addScaledVector(u0,.1),r0.clone()]);if(TR.length>NT)TR.length=NT;const a=trail.geometry.attributes.position;for(let i=0;i<NT;i++){const[p,r]=TR[Math.min(i,TR.length-1)],w=.3*(1-i/NT);for(const j of[0,1]){const g=j?w:-w;a.setXYZ(i*2+j,p.x+r.x*g,p.y+r.y*g,p.z+r.z*g)}}a.needsUpdate=true}trail.visible=!!fast;trail.material.uniforms.o.value=cl(P.glow+(P.big?.9:0),0,1);windU.uS.value=still?0:P.s;windU.uOn.value=P.glow;
 const bp=burst.geometry.attributes.position;BP.forEach((b,i)=>{if(b.l>0){b.l-=d;b.v.y-=4*d;b.p.addScaledVector(b.v,d);if(b.l<=0)b.p.y=-9999}bp.setXYZ(i,b.p.x,b.p.y,b.p.z)});bp.needsUpdate=true;
 {const q=still?at(70+Math.sin(time*.05)*20,0,17):mode==='run'?at(P.s+40+Math.sin(time*.3)*8,0,0):at(P.s+22,0,0);if(mode==='run')q.y+=13;if(mode==='fly'||mode==='end')q.y=P.y+1.5;birds.forEach((b,i)=>{b.g.position.set(q.x+b.o.x*1.6+Math.sin(time*.5+b.f)*1.5,q.y+b.o.y+Math.sin(time*.8+b.f)*.6,q.z+b.o.z-8);b.g.rotation.y=-yaw(P.s);const fl=Math.sin(time*6.5+b.f)*.5*(Math.sin(time*.6+b.f)>-.2?1:.15)+.14;b.w[0].rotation.z=-fl;b.w[1].rotation.z=fl})}
 const pg=P.s/LEN;sound.level(pg<.13?0:pg<.36?1:pg<.57?2:3);if(mode==='run')sound.ride(P.v,P.air||P.free||cfg.ride!=='skate',steer);else if(mode==='fly')sound.ride(13,true,0);
 if(mode==='run'){const n=Math.round(P.wl/windLen()*100);if(n!==lastN){lastN=n;$('n').textContent=n}$('bar').style.transform=`scaleX(${cl(pg,0,1)})`;$('hud').classList.toggle('wind',P.on)}
};
let lastN=-1;
/* ---- 画面の大きさと、重い時の逃げ道 ---- */
let pr=Math.min(2,devicePixelRatio||1);const size=()=>{const w=innerWidth,h=innerHeight;ren.setPixelRatio(pr);ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};addEventListener('resize',size);size();
let last=0,slowN=0,cnt=0;function frame(t){requestAnimationFrame(frame);if(document.hidden)return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(mode==='load')return;update(dt);ren.render(scene,cam);if(mode==='run'){cnt++;if(dt>.026)slowN++;if(cnt>=80){if(slowN>45&&pr>1){pr=Math.max(1,pr-.35);size();if(pr<1.4&&sun.shadow.mapSize.x>1024){sun.shadow.mapSize.set(1024,1024);sun.shadow.map&&sun.shadow.map.dispose();sun.shadow.map=null}}cnt=slowN=0}}}
/* ---- 始まりと終わり ---- */
let wake=null;async function start(kind){unlock();const J='タップでジャンプ';if(kind==='tilt'){const ok=await askTilt();input=ok?'tilt':'touch';$('hint').innerHTML=ok?'左右に傾けて曲がる<br>奥へ倒すと加速、起こすと減速<br>手前へクイッ、またはタップでジャンプ':'傾きが使えないので、指で操作してね<br>左右にすべらせて曲がる／'+J}else{input='touch';$('hint').innerHTML='指を左右にすべらせて曲がる<br>上へで加速、下へで減速<br>'+J}go()}
function go(){reset();lastN=-1;zero=null;ph=[];steer=gas=0;touch=null;mode='run';document.body.classList.remove('title','end');$('hud').classList.add('on');$('hint').classList.add('on');setTimeout(()=>$('hint').classList.remove('on'),5200);sound.set('run');try{navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{})}catch{}}
function showEnd(){mode='end';const w=Math.round(P.wl/windLen()*100),key='best.'+KEY,b=store.get(key,0);store.set(key,Math.max(b,w));$('eh').textContent=ST.next;$('r1').textContent=w+'%';$('r2').textContent=P.bloom;$('r3').textContent=P.jumps+'回';$('r4').textContent=Math.max(b,w)+'%';document.body.classList.add('end');sound.quiet();try{wake&&wake.release()}catch{}}
$('tilt').onclick=()=>start('tilt');$('hand').onclick=()=>start('touch');$('again').onclick=()=>go();$('home').onclick=()=>{reset();mode='title';document.body.classList.remove('end');document.body.classList.add('title');sound.set('title');ui()};
$('center').onclick=()=>{zero=cl(raw,-25,25);zeroP=rawP;say('いまの角度がまっすぐ')};
/* ---- 場所えらびと着がえ ---- */
function ui(){$('sub').textContent=ST.name;$('stages').innerHTML=Object.entries(STAGES).map(([k,s])=>`<button data-k="${k}" aria-pressed="${k===KEY}"><b>${s.name}</b><small>${s.note}</small></button>`).join('');for(const b of $('stages').children)b.onclick=()=>{if(b.dataset.k!==KEY)loadStage(b.dataset.k).catch(fail)}}
const fail=()=>{$('load').textContent='読み込めませんでした。通信を確かめて、開き直してください'};
function closet(){const row=(t,k,o,f)=>`<div class="rw"><span>${t}</span><div>${o.map(([v,n])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${String(cfg[k])===String(v)}"${f?` class="col" style="--c:${n}" aria-label="髪の色"`:''}>${f?'':n}</button>`).join('')}</div></div>`;
 $('rows').innerHTML=row('衣装','fit',Object.entries(FIT).map(([k,a])=>[k,a[0]]))+(NEW()?'':row('髪型','hair',Object.entries(HAIRS))+row('髪の色','hc',COLORS.map((c,i)=>[i,c]),1)+row('乗り物','ride',Object.entries(RIDES)));
 for(const b of $('rows').querySelectorAll('button'))b.onclick=async()=>{const k=b.dataset.k;cfg[k]=k==='hc'?+b.dataset.v:b.dataset.v;if(k==='fit')cfg.ride=FIT[cfg.fit][1];save();if(NEW()&&!traveler)traveler=await loadTraveler().catch(()=>null);dress();const y=$('closet').scrollTop,xs=[...$('rows').querySelectorAll('.rw div')].map(e=>e.scrollLeft);closet();$('closet').scrollTop=y;[...$('rows').querySelectorAll('.rw div')].forEach((e,i)=>e.scrollLeft=xs[i])}}
$('dress').onclick=()=>{closet();mode='dress';document.body.classList.add('dress')};$('done').onclick=()=>{mode='title';document.body.classList.remove('dress')};
const sens=()=>{$('sens').textContent='曲がりやすさ：'+(cfg.sens<.9?'ひかえめ':cfg.sens>1.1?'敏感':'ふつう')};$('sens').onclick=()=>{cfg.sens=cfg.sens<.9?1:cfg.sens>1.1?.75:1.35;save();sens()};sens();
document.addEventListener('visibilitychange',()=>{document.hidden?sound.pause():sound.resume()});
requestAnimationFrame(frame);loadStage(cfg.stage).catch(e=>{console.error(e);fail()});
