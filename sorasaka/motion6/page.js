import * as T from '../three.min.js';
import {createRider,WEAR} from '../body5/rider.js?v=9';
import {MODES,phase,pose} from './move.js?v=1';
const $=i=>document.getElementById(i),stage=$('stage'),{sin,cos,max,min,PI:pi}=Math;
const girl=await createRider().catch(e=>{$('msg').textContent='読み込めませんでした。再読み込みしてください';throw e});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,60),ren=new T.WebGLRenderer({antialias:true,alpha:true});ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setPixelRatio(min(2,devicePixelRatio));stage.append(ren.domElement);
const root=new T.Group();root.add(girl.group);scene.add(root);
// 仮の板と影
const shape=new T.Shape();shape.moveTo(-.64,0);shape.bezierCurveTo(-.53,-.21,.42,-.155,.68,0);shape.bezierCurveTo(.42,.155,-.53,.21,-.64,0);
const board=new T.Group();for(const[c,y,k]of[[0x29433f,-.036,1],[0xd9a552,-.022,1.01],[0x3f6b5f,-.0125,.97]]){const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.009,bevelThickness:.0035,bevelSize:.0045,bevelSegments:3}),new T.ShaderMaterial({uniforms:{c:{value:new T.Vector3((c>>16)/255,(c>>8&255)/255,(c&255)/255)}},vertexShader:'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec3 n;void main(){gl_FragColor=vec4(c*(.74+.3*smoothstep(-.2,.9,normalize(n).y)),1.);}'}));m.rotation.x=-pi/2;m.position.y=y;m.scale.set(k,k*1.1,1);board.add(m)}root.add(board);
const shadow=new T.Mesh(new T.PlaneGeometry(1.7,.75),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.25,.24,.2,.34*pow(max(0.,1.-length(v*2.-1.)),1.6));}'}));shadow.rotation.x=-pi/2;scene.add(shadow);
let mode=1,time=0,run=true,yaw=pi-.55,tilt=.1,zoom=1,px=0,py=0,wear='green',rise=0,bald=false,prev=0;
function frame(){const f=phase(mode,time);pose(girl,root,f);board.visible=f.s>.02;board.scale.setScalar(.9+.1*f.s);board.position.z=.02;shadow.position.y=-.045*f.s;shadow.scale.x=.6+.6*f.s;
 const w=innerWidth,h=innerHeight,a=w/h,foot=$('modes').parentElement.offsetHeight,use=(h-foot-50)/h,H=max(mode>2?2.3:1.95,(mode?1.62:1.1)/a*use)/use/zoom,D=H/2/Math.tan(cam.fov*pi/360),cy=(mode>2?.98:.86)-H*(foot-50)/h/2;
 cam.aspect=a;cam.updateProjectionMatrix();const c=new T.Vector3(f.l*.1,cy,0),ct=cos(tilt);cam.position.set(c.x+sin(yaw)*ct*D,cy+sin(tilt)*D,cos(yaw)*ct*D);cam.lookAt(c);cam.translateX(-px);cam.translateY(-py);girl.look(cam);ren.render(scene,cam);$('seek').value=time/MODES[mode][1]*1000}
const fit=()=>{ren.setSize(innerWidth,innerHeight,false);frame()};addEventListener('resize',fit);
const press=(b,v)=>b.setAttribute('aria-pressed',v),play=v=>{run=v;$('play').textContent=v?'止める':'動かす'};
MODES.forEach(([n],i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{mode=i;time=0;play(true);[...$('modes').children].forEach((x,j)=>press(x,i===j));frame()};press(b,i===mode);$('modes').append(b)});
const css=h=>'#'+h.toString(16).padStart(6,'0'),sw=w=>{const a=css(w.c1),b=css(w.c2),c=css(w.c3);return w.pat===1?`repeating-linear-gradient(${a} 0 5px,${c} 5px 10px)`:w.pat===2?`radial-gradient(circle at 30% 32%,${c} 4px,transparent 4.5px),radial-gradient(circle at 70% 66%,${c} 4px,transparent 4.5px),${a}`:w.pat===3?`repeating-linear-gradient(90deg,${c}99 0 8px,transparent 8px 16px),repeating-linear-gradient(${c}99 0 8px,transparent 8px 16px),${a}`:w.band>=20?`linear-gradient(${b} 0 38%,${a} 38%)`:a};
const dress=()=>{girl.wear(wear,{rise});[...$('wear').children].forEach(x=>press(x,x.dataset.k===wear));frame()};
for(const k in WEAR){const b=document.createElement('button');b.dataset.k=k;b.ariaLabel=b.title=WEAR[k].name;b.style.background=sw(WEAR[k]);b.onclick=()=>{wear=k;dress()};$('wear').append(b)}
$('play').onclick=()=>play(!run);$('seek').oninput=e=>{play(false);time=MODES[mode][1]*e.target.value/1000;frame()};
$('back').onclick=()=>{yaw=pi;tilt=.1;zoom=1;px=py=0;frame()};$('rise').onclick=()=>{rise=rise?0:62;press($('rise'),!!rise);dress()};$('bald').onclick=()=>{bald=!bald;girl.hair(!bald);press($('bald'),bald);frame()};
const pt=new Map();let gap=0,mx=0,my=0;stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0};stage.onpointerup=stage.onpointercancel=e=>{pt.delete(e.pointerId);gap=0};
stage.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
 if(pt.size===1){yaw-=dx*.009;tilt=max(-1.45,min(1.45,tilt+dy*.009))}else{const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(gap){zoom=min(7,max(.8,zoom*d/gap));const u=2.6/zoom/innerHeight;px+=(x-mx)*u;py-=(y-my)*u;if(zoom<=1)px=py=0}gap=d;mx=x;my=y}frame()};
stage.onwheel=e=>{e.preventDefault();zoom=min(7,max(.8,zoom*Math.exp(-e.deltaY*.0015)));frame()};
$('msg').textContent='上下左右に回転・2本指で拡大';dress();fit();
ren.setAnimationLoop(ms=>{if(run){time=(time+min(.05,(ms-prev)/1000))%MODES[mode][1];frame()}prev=ms});
window.RIDE={girl,set:(m,t,y=yaw,ti=tilt,z=1,x=0,v=0)=>{play(false);mode=m;time=t*MODES[m][1];yaw=y;tilt=ti;zoom=z;px=x;py=v;frame()}};
