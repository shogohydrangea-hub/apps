import * as T from '../three.min.js';
import {createRider,WEAR} from '../body5/rider.js?v=16';
import {createOutfit} from '../body5/wear.js?v=2';
import {MODES,sample,blend,pose,height,board as plank} from './move.js?v=8';
const $=i=>document.getElementById(i),stage=$('stage'),{sin,cos,max,min,PI:pi}=Math;
const girl=await createRider().catch(e=>{$('msg').textContent='読み込めませんでした。再読み込みしてください';throw e});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,60),ren=new T.WebGLRenderer({antialias:true,alpha:true});ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setPixelRatio(min(2,devicePixelRatio));stage.append(ren.domElement);
const root=new T.Group();root.add(girl.group);scene.add(root);
const fit_=await createOutfit(girl);girl.hair(false);girl.U.hairOn.value=1;
// 仮の板・影・流れる地面
const flat=(c,a)=>new T.ShaderMaterial({uniforms:{c:{value:new T.Vector3((c>>16)/255,(c>>8&255)/255,(c&255)/255)}},vertexShader:'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec3 n;void main(){gl_FragColor=vec4(c*(.74+.3*smoothstep(-.2,.9,normalize(n).y)),1.);}'});
const shape=new T.Shape();shape.moveTo(-.60,0);shape.bezierCurveTo(-.56,-.21,.40,-.17,.70,0);shape.bezierCurveTo(.40,.17,-.56,.21,-.60,0);
const board=new T.Group();for(const[c,y,k]of[[0x29433f,-.036,1],[0xd9a552,-.022,1.01],[0x3f6b5f,-.0125,.97]]){const g=new T.ExtrudeGeometry(shape,{depth:.009,bevelThickness:.0035,bevelSize:.0045,bevelSegments:3,curveSegments:40});g.rotateX(-pi/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)+.55*max(0,x-.36)**2+.5*max(0,-x-.38)**2)}g.computeVertexNormals();const m=new T.Mesh(g,flat(c));m.position.y=y;m.scale.set(k,1,k);board.add(m)}const B0=new T.Vector3(0,0,.045);root.add(board);
const vs='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const shadow=new T.Mesh(new T.PlaneGeometry(1.7,.75),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1}},vertexShader:vs,fragmentShader:'uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(.25,.24,.2,.34*k*pow(max(0.,1.-length(v*2.-1.)),1.6));}'}));shadow.rotation.x=-pi/2;scene.add(shadow);
const ground=new T.Mesh(new T.PlaneGeometry(7,7),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:new T.Vector2()},s:{value:0},k:{value:1}},vertexShader:vs,fragmentShader:`uniform vec2 o;uniform float s,k;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){vec2 p=(v-.5)*7.,q=p+o;float f=smoothstep(3.3,.6,length(p)),a=0.;
 if(s<.5){vec2 c=fract(q/.42)-.5;a=smoothstep(.055,.035,length(c))*.30;}
 else{for(int i=0;i<2;i++){float w=i==0?.11:.19,y=floor(q.y/w),r=h(vec2(y,float(i))),u=q.x/(1.6+r*1.8)+r*7.,k=h(vec2(floor(u),y+9.));a+=step(.62,k)*smoothstep(0.,.25,fract(u))*smoothstep(1.,.55,fract(u))*smoothstep(.5,.1,abs(fract(q.y/w)-.5))*.20;}}
 gl_FragColor=vec4(.36,.45,.42,a*f*k);}`}));ground.rotation.x=-pi/2;ground.position.y=-.047;scene.add(ground);
const VIEWS=[['斜め後ろ',pi-.55,.10],['ゲーム視点',-pi/2-.12,.24],['正面',.35,.05],['進む先',pi/2-.35,.04]],SKYV=[['ゲーム視点',-1.95,-.12],['横',-.25,.02],['斜め後ろ',pi-.55,.05],['進む先',pi/2-.5,.0]],SOLO=[['斜め後ろ',pi-.6,.08],['真後ろ',pi,.10],['正面',.3,.05],['真横',pi/2,.05]];
let mode=0,time=0,run=true,vi=0,yaw=pi-.6,tilt=.08,zoom=1,px=0,py=0,wear='green',rise=0,bald=0,prev=0,last=null,fade=1,cur=null,cx=0,cy=.86,dist=[0,0];
const kind=()=>MODES[mode][4],ride=()=>kind()>0,views=()=>kind()===3?SKYV:ride()?VIEWS:SOLO;
function frame(dt=0){let v=sample(mode,time);if(fade<1&&last){fade=min(1,fade+dt/.45);v=blend(last,v,fade*fade*(3-2*fade))}cur=v;pose(girl,root,v);girl.group.position.y=fit_.on?fit_.lift:0;const h=height(v),r=ride();board.visible=r;
 const k=plank(v);board.position.set(k[0],k[1],k[2]).add(B0);board.rotation.set(k[3],k[4],k[5],'YXZ');const sp=MODES[mode][2](time)*dt;if(r)dist[0]+=sp;else dist[1]-=sp;ground.material.uniforms.o.value.set(dist[0]%1000,dist[1]%420);ground.material.uniforms.s.value=+r;ground.material.uniforms.k.value=r?min(1,MODES[mode][2](time)/3):1;
 const fl=r?-.046:-.002;ground.position.y=fl;shadow.position.y=fl+.002;shadow.scale.set((r?1.15:.5)*(1+h*.35),(r?1:1)*(1+h*.35),1);shadow.material.uniforms.k.value=1-h*.55;
 const w=innerWidth,H=innerHeight,a=w/H,foot=document.querySelector('footer').offsetHeight,use=(H-foot-46)/H,need=max(kind()===2?2.85:kind()===3?2.15:r?2.05:1.86,(r?1.72:1.0)/a*use)/use/zoom,D=need/2/Math.tan(cam.fov*pi/360),ty=(kind()===2?1.16:r?.90:.83)+h*.34;
 cy+=(ty-cy)*(dt?min(1,dt*6):1);const yy=cy-need*(foot-46)/H/2;cam.aspect=a;cam.updateProjectionMatrix();const ct=cos(tilt);cam.position.set(sin(yaw)*ct*D,yy+sin(tilt)*D,cos(yaw)*ct*D);cam.lookAt(0,yy,0);cam.translateX(-px);cam.translateY(-py);const sp0=r?MODES[mode][2](time):kind()===0&&mode===1?1.1:0;kind()===3?fit_.wind.set(-4.2,.5,5.4):fit_.wind.set(r?-(1.2+sp0*1.05):-.6,r?.3:0,r?0:-.75-sp0);girl.look(cam);fit_.update(dt);ren.render(scene,cam);$('seek').value=time/MODES[mode][1]*1000}
const fit=()=>{ren.setSize(innerWidth,innerHeight,false);frame()};addEventListener('resize',fit);
const press=(b,v)=>b.setAttribute('aria-pressed',v),play=v=>{run=v;$('play').textContent=v?'止める':'動かす'};
const look=i=>{vi=i;[,yaw,tilt]=views()[i];zoom=1;px=py=0;$('back').textContent=views()[i][0]};
MODES.forEach(([n],i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{const was=kind();last=cur;fade=0;mode=i;time=0;play(true);if((was===2?1:was)!==(kind()===2?1:kind()))look(kind()===4?2:0);[...$('modes').children].forEach((x,j)=>press(x,i===j));frame()};press(b,i===mode);$('modes').append(b)});
const css=h=>'#'+h.toString(16).padStart(6,'0'),sw=w=>{const a=css(w.c1),b=css(w.c2),c=css(w.c3);return w.pat===1?`repeating-linear-gradient(${a} 0 5px,${c} 5px 10px)`:w.pat===2?`radial-gradient(circle at 30% 32%,${c} 4px,transparent 4.5px),radial-gradient(circle at 70% 66%,${c} 4px,transparent 4.5px),${a}`:w.pat===3?`repeating-linear-gradient(90deg,${c}99 0 8px,transparent 8px 16px),repeating-linear-gradient(${c}99 0 8px,transparent 8px 16px),${a}`:w.band>=20?`linear-gradient(${b} 0 38%,${a} 38%)`:a};
const dress=()=>{girl.wear(wear,{rise,full:+!!rise});[...$('wear').children].forEach(x=>press(x,x.dataset.k===wear));frame()};
for(const k in WEAR){const b=document.createElement('button');b.dataset.k=k;b.ariaLabel=b.title=WEAR[k].name;b.style.background=sw(WEAR[k]);b.onclick=()=>{wear=k;dress()};$('wear').append(b)}
$('play').onclick=()=>play(!run);$('seek').oninput=e=>{play(false);fade=1;time=MODES[mode][1]*e.target.value/1000;frame()};
$('back').onclick=()=>{look((vi+1)%4);frame()};$('rise').onclick=()=>{rise=rise?0:62;press($('rise'),!!rise);dress()};const HAIR=['三つ編み','おだんご','髪なし'],coif=i=>{bald=i;fit_.hair(i===0);girl.hair(i===1);girl.U.hairOn.value=+(i<2);$('hair').textContent=HAIR[i]},dressUp=on=>{fit_.wear(on);document.body.classList.toggle('on',on);press($('suit'),on)};$('hair').onclick=()=>{coif((bald+1)%3);frame()};$('suit').onclick=()=>{dressUp(!fit_.on);frame()};
const pt=new Map();let gap=0,mx=0,my=0;stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0};stage.onpointerup=stage.onpointercancel=e=>{pt.delete(e.pointerId);gap=0};
stage.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
 if(pt.size===1){yaw-=dx*.009;tilt=max(-1.45,min(1.45,tilt+dy*.009))}else{const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(gap){zoom=min(7,max(.8,zoom*d/gap));const u=2.6/zoom/innerHeight;px+=(x-mx)*u;py-=(y-my)*u;if(zoom<=1)px=py=0}gap=d;mx=x;my=y}frame()};
stage.onwheel=e=>{e.preventDefault();zoom=min(7,max(.8,zoom*Math.exp(-e.deltaY*.0015)));frame()};
$('msg').textContent='上下左右に回転・2本指で拡大';coif(0);dressUp(true);look(0);dress();fit();
ren.setAnimationLoop(ms=>{if(run){const dt=min(.05,(ms-prev)/1000);time=(time+dt)%MODES[mode][1];frame(dt)}prev=ms});
window.RIDE={girl,fit:fit_,tick:(m,t,y,ti,z,dt=1/60)=>{run=false;mode=m;time=t;yaw=y;tilt=ti;zoom=z;frame(dt)},MODES,root,set:(m,t,y=yaw,ti=tilt,z=1,x=0,v=0)=>{play(false);fade=1;mode=m;time=t*MODES[m][1];yaw=y;tilt=ti;zoom=z;px=x;py=v;if(!window.QUICK)fit_.reset();frame()}};
