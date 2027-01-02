import * as T from './three.min.js';
import {at,yaw,surf,baseY,half,LEN,SEA,JUMPS,ORBS,BLOCKS,lift} from './track.js';
import {build,U,M} from './world.js';
import {Girl} from './girl.js';
import {sound,unlock} from './sound.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),D=Math.PI/180;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('sorasaka.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('sorasaka.'+k,JSON.stringify(v))}catch{}}};
let ren;try{ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){$('load').textContent='この端末では立体の画面を出せませんでした';throw e}
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.toneMapping=T.NoToneMapping;
const scene=new T.Scene();scene.fog=new T.Fog('#f2a78f',70,680);const cam=new T.PerspectiveCamera(66,1,.1,5000);
const SUN=V(Math.sin(26*D)*Math.cos(7.5*D),Math.sin(7.5*D),-Math.cos(26*D)*Math.cos(7.5*D));
const LD=V(Math.sin(44*D)*Math.cos(37*D),Math.sin(37*D),-Math.cos(44*D)*Math.cos(37*D)).normalize();
const sun=new T.DirectionalLight('#ffca8f',3.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const c=sun.shadow.camera;c.left=c.bottom=-46;c.right=c.top=46;c.near=1;c.far=190;c.updateProjectionMatrix()}sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
scene.add(new T.HemisphereLight('#a79bea','#d98f8c',2.15));
/* ---- 空 ---- */
const skyT=new T.TextureLoader().load('a/sky.webp',()=>ready());skyT.colorSpace=T.SRGBColorSpace;skyT.wrapS=T.MirroredRepeatWrapping;skyT.generateMipmaps=false;skyT.minFilter=T.LinearFilter;
const sky=new T.Mesh(new T.SphereGeometry(4000,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:skyT}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform sampler2D t;void main(){vec3 n=normalize(d);float az=degrees(atan(n.x,-n.z)),el=degrees(asin(n.y));vec2 u=vec2(.5+az/200.,clamp((el+4.)/62.5,.002,.998));gl_FragColor=vec4(texture2D(t,u).rgb,1.);
#include <colorspace_fragment>
}`}));sky.renderOrder=-10;scene.add(sky);
/* ---- 海 ---- */
const sea=new T.Mesh(new T.CircleGeometry(3900,48).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{uT:U.time,s:{value:SUN}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`varying vec3 w;uniform float uT;uniform vec3 s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=w-cameraPosition;float d=length(v);vec3 e=v/d;vec2 a=normalize(vec2(e.x,e.z)),b=normalize(s.xz);float c=dot(a,b),far=smoothstep(40.,2600.,d);
float q=n(w.xz*vec2(.10,.16)+uT*vec2(.3,.5))*.6+n(w.xz*vec2(.31,.5)-uT*vec2(.5,.3))*.4;float near=1.-smoothstep(40.,260.,d);q=mix(q,n(w.xz*vec2(.34,.62)+uT*vec2(.5,.7))*.5+n(w.xz*vec2(.9,1.5)-uT*vec2(.8,.5))*.5,near);float band=n(vec2(w.x*.008,w.z*.02)+uT*.03);
vec3 col=mix(vec3(.20,.34,.52),vec3(.55,.43,.60),smoothstep(0.,.5,far)+band*.16);col=mix(col,vec3(1.,.69,.47),pow(far,1.6)*.9);col=mix(col,vec3(.16,.44,.55),(1.-smoothstep(30.,420.,d))*.5);
float path=smoothstep(.94,.9995,c);float sp=smoothstep(mix(.60,.40,path),mix(.68,.52,path),q);col=mix(col,vec3(1.,.82,.52),path*.55);col+=vec3(1.,.86,.58)*sp*(path*.8+.10);col+=vec3(.1,.07,.08)*step(.66,q);
gl_FragColor=vec4(pow(min(col,vec3(1.)),vec3(1.)),1.);}`}));sea.position.y=SEA;scene.add(sea);
/* ---- 水平線の島。いちばん大きいのは、眠っている何か ---- */
{const c=document.createElement('canvas');c.width=2048;c.height=256;const g=c.getContext('2d');const ridge=(x0,x1,f,top,bot)=>{const q=g.createLinearGradient(0,40,0,256);q.addColorStop(0,top);q.addColorStop(1,bot);g.fillStyle=q;g.beginPath();g.moveTo(x0,256);for(let x=x0;x<=x1;x+=3)g.lineTo(x,256-f((x-x0)/(x1-x0),x));g.lineTo(x1,256);g.fill()};
 ridge(0,760,(t,x)=>Math.sin(t*Math.PI)**.8*(58+22*Math.sin(x*.021)+9*Math.sin(x*.07)),'#a9789f','#f0a68c');ridge(1420,2048,(t,x)=>Math.sin(t*Math.PI)**.7*(50+18*Math.sin(x*.017+2)+8*Math.sin(x*.06)),'#b37d9c','#f4ae8c');
 // 眠る竜：しっぽ、背びれの並ぶ背中、たたんだ翼、前に置いた頭
 {const q=g.createLinearGradient(0,120,0,256);q.addColorStop(0,'#77588f');q.addColorStop(.55,'#9a6f98');q.addColorStop(1,'#eda28d');g.fillStyle=q;const X=x=>830+x*1.25,Yy=y=>256-y*1.15;const top=[[0,0],[18,14],[46,20],[74,30],[104,52],[136,74],[170,86],[204,82],[232,64],[252,54],[270,58],[286,52],[300,38],[322,30],[344,18],[352,0]];
  g.beginPath();g.moveTo(X(0),256);for(let i=0;i<top.length;i++){const[x,y]=top[i],n=top[i+1]||top[i];g.quadraticCurveTo(X(x),Yy(y),X((x+n[0])/2),Yy((y+n[1])/2))}g.lineTo(X(352),256);g.fill();
  const hy=x=>{for(let i=1;i<top.length;i++)if(x<top[i][0]){const[a,p]=top[i-1],[b,r]=top[i];return p+(r-p)*(x-a)/(b-a)}return 0};for(let i=0;i<13;i++){const x=42+i*17,h=7+15*Math.sin((i+1)/14*Math.PI);g.beginPath();g.moveTo(X(x-7),Yy(hy(x-7)-4));g.lineTo(X(x-5),Yy(hy(x)+h));g.lineTo(X(x+8),Yy(hy(x+8)-4));g.fill()}
  g.beginPath();g.moveTo(X(128),Yy(52));g.quadraticCurveTo(X(140),Yy(128),X(118),Yy(146));g.quadraticCurveTo(X(176),Yy(132),X(206),Yy(70));g.fill();
  g.beginPath();g.moveTo(X(270),Yy(54));g.lineTo(X(252),Yy(84));g.lineTo(X(283),Yy(56));g.fill();g.beginPath();g.moveTo(X(282),Yy(50));g.lineTo(X(272),Yy(78));g.lineTo(X(294),Yy(46));g.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const geo=new T.CylinderGeometry(3300,3300,430,64,1,true,Math.PI-.95,1.9);const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:t,transparent:true,side:T.BackSide,fog:false,depthWrite:false}));t.wrapS=T.RepeatWrapping;t.repeat.x=-1;m.position.y=SEA+213;m.renderOrder=-5;scene.add(m);window._isl=m}
const W=build(scene);const girl=new Girl(scene);
/* ---- まぶしさ・花びら・風の線・光の粒 ---- */
const spr=(s,o,c,dt)=>{const m=new T.Sprite(new T.SpriteMaterial({map:W.halo,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,depthTest:dt,fog:false}));m.scale.setScalar(s);scene.add(m);return m};
const g1=spr(1500,.85,'#ffe2a8',true),g2=spr(3300,.3,'#ffb37a',false);
const NP=150,petal=new T.InstancedMesh(new T.PlaneGeometry(.1,.075),new T.MeshBasicMaterial({color:'#ffc2d4',side:T.DoubleSide,transparent:true,opacity:.92}),NP),PP=[...Array(NP)].map(()=>({p:V(Math.random()*26,Math.random()*12,Math.random()*34),r:Math.random()*9,s:.6+Math.random()*.9}));petal.frustumCulled=false;scene.add(petal);
const NS=46,streak=new T.InstancedMesh(new T.PlaneGeometry(.014,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#fff3df',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),NS),SP=[...Array(NS)].map(()=>({a:Math.random()*6.28,r:3+Math.random()*4.5,z:Math.random()*30,l:2+Math.random()*4}));streak.frustumCulled=false;scene.add(streak);
const orbG=new T.Group();scene.add(orbG);const orbM=new T.SpriteMaterial({map:W.halo,color:'#fff0b0',transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
const starT=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.translate(48,48);const q=g.createRadialGradient(0,0,0,0,0,46);q.addColorStop(0,'#fff');q.addColorStop(.3,'#fff6cf');q.addColorStop(1,'#ffd97a00');g.fillStyle=q;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?11:46;g.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}g.fill();g.beginPath();g.arc(0,0,13,0,7);g.fillStyle='#fffdf0';g.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})(),starM=new T.SpriteMaterial({map:starT,transparent:true,depthWrite:false,fog:false});
const orbs=ORBS.map(o=>{const g=new T.Group(),a=new T.Sprite(orbM),b=new T.Sprite(starM);a.scale.setScalar(1.7);b.scale.setScalar(.62);g.add(a,b);const base=lift(o.s)?lift(o.s):0;g.position.copy(at(o.s,o.x,(o.h>2?o.h:base+o.h)));orbG.add(g);return{...o,g,y:g.position.y,got:0}});
const NB=60,burst=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:W.halo,size:.42,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,color:'#ffe9a8'})),BP=[...Array(NB)].map(()=>({p:V(0,-999,0),v:V(),l:0}));burst.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(NB*3),3));burst.frustumCulled=false;scene.add(burst);let bi=0;
const puff=(p,n,v,up,c)=>{for(let i=0;i<n;i++){const b=BP[bi++%NB];b.p.copy(p);b.v.set((Math.random()-.5)*4,Math.random()*up,(Math.random()-.5)*4).add(v);b.l=.5+Math.random()*.4}};
/* ---- かもめ ---- */
const birds=[];for(let i=0;i<11;i++){const g=new T.Group(),m=new T.MeshBasicMaterial({color:'#fff4e6',side:T.DoubleSide}),w=[-1,1].map(k=>{const s=new T.Shape();s.moveTo(0,-.12);s.quadraticCurveTo(k*.7,-.3,k*1.5,.18);s.quadraticCurveTo(k*.7,-.02,0,.14);const q=new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI/2),m);g.add(q);return q});scene.add(g);birds.push({g,w,o:V((i%4-1.5)*3.2+Math.random()*2,Math.random()*4,i*1.9),f:Math.random()*6})}
/* ---- 状態 ---- */
const P={s:0,x:0,vx:0,v:0,y:0,vy:0,g:14,air:false,jump:null,lean:0,yaw:0,pitch:0,crouch:.1,hitT:0,orbs:0,near:0,best:0,chain:0};let mode='load',time=0,slow=1,input='tilt',steer=0,raw=0,zero=null,keys={},touch=null,flash=0,passed=new Set(),shake=0;
const reset=()=>{Object.assign(P,{s:4,x:0,vx:0,v:0,y:surf(4),vy:0,air:false,jump:null,lean:0,yaw:0,crouch:.1,hitT:0,orbs:0,near:0,chain:0});passed.clear();slow=1;for(const o of orbs){o.got=0;o.g.visible=true;o.g.scale.setScalar(1);o.g.position.copy(at(o.s,o.x,0));o.g.position.y=o.y}camInit=0};
/* ---- 傾き：重力が画面の左右どちらへ引くかを見る ---- */
let senseOK=false;function onTilt(e){if(e.beta===null||e.gamma===null||!Number.isFinite(e.beta+e.gamma))return;senseOK=true;const b=e.beta*D,g=e.gamma*D,gx=Math.cos(b)*Math.sin(g),gy=-Math.sin(b);const a=((screen.orientation&&screen.orientation.angle)??window.orientation??0);const r=((a%360)+360)%360,sx=r===90?-gy:r===270?gy:r===180?-gx:gx;raw=Math.asin(cl(sx,-1,1))/D;if(zero===null)zero=cl(raw,-12,12)}
async function askTilt(){if(!window.DeviceOrientationEvent)return false;try{if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return false}catch{return false}addEventListener('deviceorientation',onTilt);await new Promise(r=>setTimeout(r,700));return senseOK}
addEventListener('pointerdown',e=>{if(mode==='run'&&input==='touch'&&!e.target.closest('button')){touch={id:e.pointerId,x:e.clientX,v:0}}});addEventListener('pointermove',e=>{if(touch&&e.pointerId===touch.id)touch.v=cl((e.clientX-touch.x)/Math.min(95,innerWidth*.22),-1,1)});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(touch&&e.pointerId===touch.id)touch=null});
addEventListener('keydown',e=>{keys[e.key]=1;if(['ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault()});addEventListener('keyup',e=>{keys[e.key]=0});document.addEventListener('touchmove',e=>{if(mode==='run')e.preventDefault()},{passive:false});
const readSteer=dt=>{let t=0;if(input==='tilt'&&senseOK)t=cl((raw-(zero||0))/(19/cfg.sens),-1,1);if(touch)t=touch.v;const k=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);if(k)t=k;t=Math.sign(t)*Math.abs(t)**1.25;steer+=(t-steer)*(1-Math.exp(-dt*11))};
const cfg=Object.assign({sens:1},store.get('cfg',{}));
/* ---- 走る ---- */
function step(dt){
 readSteer(dt);P.hitT=Math.max(0,P.hitT-dt);
 const slope=(surf(P.s-1)-surf(P.s+1))/2,top=P.s>640?30:P.s>300&&P.s<460?21:24,base=cl(baseY(P.s-1)-baseY(P.s+1),0,1)/2;
 if(!P.air)P.v+=((P.s<30?4.5:2.5)+base*30-P.v*P.v*.0098-P.hitT*9)*dt;P.v=Math.min(P.v,top);P.v=Math.max(P.v,P.s>20?9:0);
 const grip=P.air?1.1:3.4,want=steer*cl(P.v*.62,0,12.5);P.vx+=(want-P.vx)*(1-Math.exp(-dt*grip));P.x+=P.vx*dt;
 const H=half(P.s)-.35,soft=P.air&&P.jump?Math.max(H,2.4):H;if(Math.abs(P.x)>soft){const k=Math.sign(P.x);P.x=k*soft;if(P.vx*k>3.5&&!P.air){shake=.25;sound.land(.35);P.v*=.93}P.vx*=-.18}
 const s0=P.s;P.s+=P.v*dt*(1-.06*Math.abs(P.vx)/12);
 if(!P.air){for(const j of JUMPS)if(s0<j.from&&P.s>=j.from){P.air=true;P.jump=j;P.s=j.from;const tail=j.end?4.4:(j.to-j.from)/P.v,y1=j.end?surf(j.from)-3.5:surf(j.to);P.g=j.end?8.2:13.5;P.vy=(y1-P.y+.5*P.g*tail*tail)/tail;P.t0=time;sound.whoosh(.4);if(j.end)finish()}
  if(!P.air){const y=surf(P.s);P.y=y}}
 else{P.vy-=P.g*dt;P.y+=P.vy*dt;if(!P.jump.end&&P.s>=P.jump.to-.2){const y=surf(P.s);if(P.y<=y||P.s>P.jump.to+1.5){P.y=y;P.air=false;P.jump=null;P.crouch=1;shake=.3;sound.land(1);puff(girl.root.position,14,V(0,0,0),1.5)}}}
 P.lean+=(cl(P.vx/12*1.0+(want-P.vx)*.018,-.8,.8)-P.lean)*(1-Math.exp(-dt*9));
 const yw=Math.atan2(P.vx,Math.max(7,P.v));P.yaw+=(yaw(P.s)+yw-P.yaw)*(1-Math.exp(-dt*12));
 const tp=P.air?Math.atan2(P.vy,P.v)*.55:-Math.atan(slope);P.pitch+=(tp-P.pitch)*(1-Math.exp(-dt*(P.air?4:16)));
 const cr=P.air?.25:.42+Math.abs(steer)*.3+(P.v>24?.15:0);P.crouch+=(cr-P.crouch)*(1-Math.exp(-dt*5));
 const gp=girl.root.position;
 for(const o of orbs){if(o.got)continue;const d=o.s-P.s;if(d<-2){o.got=2;P.chain=0;continue}if(d<3){const dx=o.x-P.x;if(Math.abs(dx)<1.35&&d<.9&&(Math.abs(o.g.position.y-P.y-.7)<2.2)){o.got=1;o.g.visible=false;P.orbs++;P.chain++;if(P.chain===1)sound.line();sound.orb();puff(o.g.position,7,V(0,0,0),3);flash=.25}}}
 for(const b of BLOCKS){const d=b.s-P.s,dx=Math.abs(b.x-P.x);if(Math.abs(d)<1&&!P.air){if(dx<.95&&!passed.has('h'+b.s)){passed.add('h'+b.s);passed.add(b.s);P.hitT=.55;P.v*=.62;P.vx=Math.sign(P.x-b.x||1)*6;shake=.5;sound.land(.9);say('おっと！')}else if(d<0&&dx<1.9&&!passed.has(b.s)){passed.add(b.s);P.near++;sound.whoosh(.5);say('すれすれ')}}}
}
let sayT=0;const say=t=>{const e=$('say');e.textContent=t;e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),700)};
function finish(){mode='fly';$('hud').classList.remove('on');sound.set('fly');P.ft=0}
/* ---- カメラ ---- */
const cp=V(),cq=V(),look=V(),tl=V(),q0=V();let camInit=0,fov=66,roll=0;
function camera(dt){
 const por=cam.aspect<1,gp=girl.root.position;
 if(mode==='title'||mode==='load'){const a=time*.07,r=por?5.2:4.2;q0.copy(at(P.s,0,0)).add(V(Math.sin(a*.9)*.9-.35,por?1.35:1.15,r));cp.copy(q0);tl.copy(gp).add(V(por?.0:.9,por?.75:1.05,-6));look.copy(tl);fov=por?60:50;camInit=0;roll=0}
 else if(mode==='fly'||mode==='end'){const k=cl(P.ft/2.6,0,1),e=k*k*(3-2*k),a=yaw(P.s)-.1;const back=5.4+e*2.6,side=-e*3.4;q0.copy(gp).add(V(-Math.sin(a)*back+Math.cos(a)*side,1.9-e*3.1,Math.cos(a)*back+Math.sin(a)*side));cp.lerp(q0,1-Math.exp(-dt*5/slow*.6));tl.copy(gp).add(V(Math.sin(a)*5,.9+e*1.1,-Math.cos(a)*5));look.lerp(tl,1-Math.exp(-dt*7));fov+=(58-fov)*(1-Math.exp(-dt*1.5));roll+=(.04-roll)*(1-Math.exp(-dt*2))}
 else{const back=por?5.1:4.7,up=(por?2.35:1.95)+(P.air?.35:0),s=P.s-back,w=half(P.s)+2;q0.copy(at(s,P.x*.84,0));const a=yaw(P.s);const gy=P.air?P.y+P.v*0+(baseY(s)-baseY(P.s))*.55:P.y+(baseY(s)-baseY(P.s))*.8;q0.y=Math.max(gy,surf(s)+.1)+up;
  tl.copy(at(P.s+9,P.x*.55+P.vx*.22,0));tl.y=P.y+(baseY(P.s+9)-baseY(P.s))*.62+(por?1.15:1.0);if(!camInit){camInit=1;cq.copy(cp)}const t=1-Math.exp(-dt*(mode==='run'&&P.s<14?2.2:13));cp.lerp(q0,t);look.lerp(tl,1-Math.exp(-dt*(P.s<14?2.5:10)));fov+=((por?66:54)+cl((P.v-12)/18,0,1)*17-fov)*(1-Math.exp(-dt*2));roll+=(-P.lean*.13-roll)*(1-Math.exp(-dt*6))}
 cam.position.copy(cp);if(shake>0){shake=Math.max(0,shake-dt);const k=shake*.16;cam.position.x+=Math.sin(time*71)*k;cam.position.y+=Math.sin(time*93)*k}cam.fov=fov;cam.up.set(0,1,0);cam.lookAt(look);cam.rotateZ(roll);cam.updateProjectionMatrix()}
/* ---- 1コマ ---- */
const im=new T.Matrix4(),iq=new T.Quaternion(),ie=new T.Euler(),vel=V(),sc=V();
function update(dt){
 const d=dt*slow;time+=d;U.time.value=time;
 if(mode==='run'||mode==='fly'){const n=Math.max(1,Math.ceil(d/.009));for(let i=0;i<n;i++)step(d/n)}
 if(mode==='fly'||mode==='end'){P.ft+=dt;slow+=((P.ft<.5?.9:.3)-slow)*(1-Math.exp(-dt*2.6));if(mode==='fly'&&P.ft>3.3)showEnd()}
 if(mode==='end'){P.s+=P.v*d;P.vy-=P.g*.1*d;P.y+=P.vy*d*.3}
 const gp=at(P.s,P.x,0);gp.y=P.y;const a=yaw(P.s),c=Math.cos(a),s=Math.sin(a),fast=mode==='title'||mode==='load'?0:P.v;
 vel.set(s*P.v+c*P.vx,P.air?P.vy:-P.v*.2,-c*P.v+s*P.vx);if(!fast)vel.set(Math.sin(time*.6)*.5-1.1,0,-2.3-Math.sin(time*.9)*.7);
 girl.update(Math.min(d,.05)||.0001,{pos:gp,yaw:mode==='title'||mode==='load'?0:P.yaw,pitch:P.pitch,lean:P.lean,steer:mode==='run'?steer:0,crouch:P.crouch,air:P.air,speed:fast,vel,idle:fast?0:1});
 camera(dt);
 sky.position.copy(cam.position);sea.position.x=cam.position.x;sea.position.z=cam.position.z;_isl.position.x=cam.position.x*.9;_isl.position.z=cam.position.z*.9;
 const ctr=mode==='fly'||mode==='end'?gp:at(P.s+22,0,0);sun.target.position.set(Math.round(ctr.x/2)*2,Math.round(ctr.y/2)*2,Math.round(ctr.z/2)*2);sun.position.copy(sun.target.position).addScaledVector(LD,95);
 g1.position.copy(cam.position).addScaledVector(SUN,3800);g2.position.copy(g1.position);const f=V(0,0,-1).applyQuaternion(cam.quaternion).dot(SUN);g2.material.opacity=.34*cl((f-.55)/.45,0,1);
 for(const m of W.mills)m.rotation.z+=d*.55;
 PP.forEach((o,i)=>{o.p.x-=d*(1.1+Math.sin(time+i));o.p.y-=d*.55*o.s;o.p.z+=d*1.2;const X=((o.p.x-cam.position.x)%26+39)%26-13,Yy=((o.p.y-cam.position.y)%12+18)%12-5,Z=((o.p.z-cam.position.z)%34+51)%34-29;ie.set(time*2*o.s+o.r,time*1.3+o.r,o.r);im.compose(sc.set(cam.position.x+X,cam.position.y+Yy,cam.position.z+Z),iq.setFromEuler(ie),q0.set(o.s,o.s,o.s));petal.setMatrixAt(i,im)});petal.instanceMatrix.needsUpdate=true;
 const so=cl((fast-17)/12,0,1)*(mode==='run'?.34:.12);streak.material.opacity=so;if(so>0){ie.set(0,-P.yaw,0);const qy=new T.Quaternion().setFromEuler(ie).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),P.air?P.pitch:-Math.atan(.2)));SP.forEach((o,i)=>{o.z+=d*fast*1.5;if(o.z>1.5){o.z=-30;o.a=Math.random()*6.28;o.r=3+Math.random()*4.5}sc.set(Math.cos(o.a)*o.r,1.2+Math.sin(o.a)*o.r*.8,o.z).applyQuaternion(qy).add(gp);im.compose(sc,qy,q0.set(1,1,o.l));streak.setMatrixAt(i,im)});streak.instanceMatrix.needsUpdate=true}
 for(const o of orbs)if(o.g.visible){const near=o.s-P.s;o.g.visible=near>-4||mode==='title';o.g.position.y=o.y+Math.sin(time*3+o.s)*.08;o.g.children[1].material.rotation=0}
 starM.rotation=Math.sin(time*1.7)*.25;
 const bp=burst.geometry.attributes.position;BP.forEach((b,i)=>{if(b.l>0){b.l-=d;b.v.y-=4*d;b.p.addScaledVector(b.v,d);if(b.l<=0)b.p.y=-999}bp.setXYZ(i,b.p.x,b.p.y,b.p.z)});bp.needsUpdate=true;
 {const q=mode==='title'||mode==='load'?at(70+Math.sin(time*.05)*20,0,17):mode==='run'?at(P.s+40+Math.sin(time*.3)*8,0,13):at(Math.min(1040,P.s+22),0,0);if(mode==='fly'||mode==='end')q.y=P.y+1.5;birds.forEach((b,i)=>{const ya=yaw(P.s);b.g.position.set(q.x+b.o.x*1.6+Math.sin(time*.5+b.f)*1.5,q.y+b.o.y+Math.sin(time*.8+b.f)*.6,q.z+b.o.z-8);b.g.rotation.y=-ya;const fl=Math.sin(time*6.5+b.f)*.5*(Math.sin(time*.6+b.f)>-.2?1:.15)+.14;b.w[0].rotation.z=-fl;b.w[1].rotation.z=fl})}
 sound.level(P.s<120?0:P.s<300?1:P.s<480?2:3);if(mode==='run')sound.ride(P.v,P.air,steer);else if(mode==='fly')sound.ride(13,true,0);
 if(mode==='run'){const n=P.orbs;if(n!==lastN){lastN=n;$('n').textContent=n}$('bar').style.transform=`scaleX(${cl(P.s/LEN,0,1)})`}
 flash=Math.max(0,flash-dt)
}
let lastN=-1;
/* ---- 画面の大きさと、重い時の逃げ道 ---- */
let pr=Math.min(2,devicePixelRatio||1);const size=()=>{const w=innerWidth,h=innerHeight;ren.setPixelRatio(pr);ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};addEventListener('resize',size);size();
let last=0,slowN=0,cnt=0;function frame(t){requestAnimationFrame(frame);if(document.hidden)return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;update(dt);ren.render(scene,cam);if(mode==='run'){cnt++;if(dt>.026)slowN++;if(cnt>=80){if(slowN>45&&pr>1){pr=Math.max(1,pr-.35);size();if(pr<1.4&&sun.shadow.mapSize.x>1024){sun.shadow.mapSize.set(1024,1024);sun.shadow.map&&sun.shadow.map.dispose();sun.shadow.map=null}}cnt=slowN=0}}}
/* ---- 始まりと終わり ---- */
function ready(){if(mode!=='load')return;mode='title';document.body.classList.add('ready')}
let wake=null;async function start(kind){unlock();if(kind==='tilt'){const ok=await askTilt();if(!ok){input='touch';$('hint').textContent='傾きが使えないので、指を左右にすべらせて曲がってね'}else{input='tilt';zero=null;$('hint').textContent='スマホを左右に傾けると曲がるよ'}}else{input='touch';$('hint').textContent='指を左右にすべらせると曲がるよ'}go()}
function go(){reset();lastN=-1;zero=null;mode='run';document.body.classList.remove('title','end');$('hud').classList.add('on');$('hint').classList.add('on');setTimeout(()=>$('hint').classList.remove('on'),4200);sound.set('run');try{navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{})}catch{}}
function showEnd(){mode='end';const b=store.get('best',0);store.set('best',Math.max(b,P.orbs));$('r1').textContent=P.orbs+' / '+orbs.length;$('r2').textContent=P.near+' 回';$('r3').textContent=Math.max(b,P.orbs);document.body.classList.add('end');sound.quiet();try{wake&&wake.release()}catch{}}
$('tilt').onclick=()=>start('tilt');$('hand').onclick=()=>start('touch');$('again').onclick=()=>go();$('home').onclick=()=>{reset();mode='title';document.body.classList.remove('end');document.body.classList.add('title');sound.set('title')};
$('center').onclick=()=>{zero=cl(raw,-25,25);say('いまの角度がまっすぐ')};
const sens=()=>{$('sens').textContent='曲がりやすさ：'+(cfg.sens<.9?'ひかえめ':cfg.sens>1.1?'敏感':'ふつう')};$('sens').onclick=()=>{cfg.sens=cfg.sens<.9?1:cfg.sens>1.1?.75:1.35;store.set('cfg',cfg);sens()};sens();
document.addEventListener('visibilitychange',()=>{document.hidden?sound.pause():sound.resume()});
reset();if(skyT.image&&skyT.image.complete)ready();requestAnimationFrame(frame);
