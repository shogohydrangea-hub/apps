import * as T from '../three.min.js';
import rig from './rig.js';
const $=id=>document.getElementById(id),V=(...a)=>new T.Vector3(...a),Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),pi=Math.PI,{sin,cos,sqrt}=Math;
const scene=new T.Scene(),camera=new T.OrthographicCamera(),renderer=new T.WebGLRenderer({antialias:true,alpha:true}),cv=renderer.domElement;
document.body.prepend(cv);$('sky').after(cv);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const root=new T.Group();scene.add(root);
const light=(c,k,x,y,z)=>{let a=new T.DirectionalLight(c,k);a.position.set(x,y,z);scene.add(a)};
scene.add(new T.HemisphereLight(0xfff9f0,0xd6b8b4,1.65));light(0xffedda,2.05,-5,7,-4);light(0xffebbd,3.3,3,4,3);
const data=await fetch('rider.bin').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).catch(()=>{$('msg').textContent='読み込みに失敗しました。再読み込みしてください。';throw Error()});
const N=13380,g=new T.BufferGeometry(),attr=(k,a,n)=>g.setAttribute(k,new T.BufferAttribute(a,n));
attr('position',Float32Array.from(new Int16Array(data,0,3*N),x=>x/3000),3);
attr('bones',Float32Array.from(new Uint8Array(data,6*N,4*N)),4);
attr('wt',Float32Array.from(new Uint8Array(data,10*N,4*N),x=>x/255),4);
attr('arm',Float32Array.from(new Uint8Array(data,14*N,N),x=>x/255),1);
g.setIndex(new T.BufferAttribute(new Uint16Array(data,15*N),1));g.computeVertexNormals();
const keys=Object.keys(rig),J={},R={},D={},P={};
for(let n of keys){J[n]=V(...rig[n]);R[n]=Q();D[n]=new T.Quaternion(0,0,0,0);P[n]=J[n].clone()}
const mat=new T.MeshStandardMaterial({roughness:.78});
mat.onBeforeCompile=s=>{
 s.uniforms.realQ={value:Object.values(R)};s.uniforms.dualQ={value:Object.values(D)};
 s.vertexShader=`attribute vec4 bones,wt; attribute float arm; uniform vec4 realQ[${keys.length}],dualQ[${keys.length}]; varying vec3 rest; varying float sleeve;
 vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`+s.vertexShader.replace('#include <beginnormal_vertex>',`
 rest=position;sleeve=arm;
 vec4 a=vec4(0.),b=vec4(0.);
 for(int i=0;i<4;i++){int k=int(bones[i]);float w=wt[i]*(dot(realQ[int(bones.x)],realQ[k])<0.?-1.:1.);a+=w*realQ[k];b+=w*dualQ[k];}
 b/=length(a);a=normalize(a);
 vec3 objectNormal=spin(a,normal);`).replace('#include <begin_vertex>',`vec3 transformed=spin(a,position)+2.*(a.w*b.xyz-b.w*a.xyz+cross(a.xyz,b.xyz));`);
 s.fragmentShader='varying vec3 rest; varying float sleeve;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 float x=abs(rest.x),y=rest.y,z=rest.z;
 vec3 skin=vec3(.82,.42,.234),pine=vec3(.012,.092,.087),ink=vec3(.013,.037,.05),gold=vec3(.98,.57,.15),cream=vec3(.99,.88,.67);
 vec3 c=skin;
 if(sleeve<.30){
 float belt=.44-.17*x*x,hem=-2.14+.17*x;
 if(y<belt&&y>hem){c=ink;if(y>belt-.37)c=pine;if(abs(y-belt+.09)<.024||abs(y-hem-.085)<.025)c=gold;if(x>1.48)c=pine;}
 float edge=1.53+.09*x;
 if(y>edge&&y<4.14&&x<1.55&& (y<3.12||(z>.27&&x<1.15)||abs(x-.57-.48*(y-3.12))<.22||abs(x-.64+.70*(y-3.1))<.135)){
 c=pine;if(y<edge+.29)c=ink;if(abs(y-edge-.22)<.028||abs(y-3.03)<.025)c=gold;
 if(z<.1&&abs(x+abs(y-2.5)*.56-.19)<.035)c=gold;}
 if(y< -8.48)discard;if(y< -7.14){c=cream;if(y< -7.58)c=pine;if(y< -8.58||abs(y+7.27)<.045)c=gold;if(y< -8.67)c=ink;if(abs(y+7.81+.42*z)<.105)c=cream;}
 }else if(y<1.41&&y>1.07)c=y>1.34?gold:pine;
 diffuseColor.rgb=c;`);
};
const body=new T.Mesh(g,mat);body.frustumCulled=false;root.add(body);
function mesh(parent,geo,color,x=0,y=0,z=0){let m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.62}));parent.add(m);m.position.set(x,y,z);return m}
function oval(parent,c,x,y,z,w,h,d){let m=mesh(parent,new T.SphereGeometry(1,32,24),c,x,y,z);m.scale.set(w,h,d);return m}
const hair=new T.Group();root.add(hair);
oval(hair,0x915023,0,.54,-.15,.868,1.035,.916);
oval(hair,0x87431b,0,1.37,-.85,.60,.53,.56);
function thread(points,r,c){return mesh(hair,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),20,r,7),c)}
for(let i=0;i<32;i++){
 let a=i*pi/16,u=cos(a),h=sin(a);
 thread([[.77*u,.43+.47*h,-.12+.82*h],[.84*u,.88+.38*h,-.18+.82*h],[.61*u,1.24+.25*h,-.45+.66*h],[.23*u,1.31,-.78+.27*h]],.053,[0xb46a2b,0xa65a20,0xba702f,0xc57d35][i%4]);
 if(i%2===0)thread([[.49*u,1.17,-.86+.49*h],[.56*cos(a+.7),1.54,-.86+.56*sin(a+.7)],[.32*cos(a+1),1.79,-.86+.32*sin(a+1)],[0,1.85,-.86]],.092,i%4?0xb56624:0xc98037);
}
for(let d of [-1,1])thread([[d*.6,1,.22],[d*.784,.39,.48],[d*.68,-.23,.59],[d*.71,-.45,.63]],.046,0xb76b2a);
mesh(hair,new T.TorusGeometry(.52,.065,10,48),0xeab759,0,1.17,-.801).rotation.x=1.28;
const shoes=[-1,1].map(d=>{
 const boot=new T.Group();root.add(boot);
 oval(boot,0x174542,0,-.29,.57,.542,.33,1.085);
 oval(boot,0xf5e6bd,0,-.536,.57,.557,.127,1.11);
 oval(boot,0x233838,0,-.598,.57,.56,.087,1.108);
 oval(boot,0x21514b,0,-.074,.1,.431,.459,.624);
 for(let i=0;i<4;i++)oval(boot,0xf5e6bd,0,.135-i*.059,.49+i*.128,.34,.032,.042);
 return boot
});
const board=new T.Group();root.add(board);
let shape=new T.Shape();shape.moveTo(-6,0);shape.bezierCurveTo(-5,-2,4,-1.46,6.4,0);shape.bezierCurveTo(4,1.46,-5,2,-6,0);
for(let [c,y,s] of [[0x173535,-.32,1],[0xe8ab48,-.18,1.01],[0x145349,-.09,.968]]){
 let m=mesh(board,new T.ExtrudeGeometry(shape,{depth:.105,bevelThickness:.034,bevelSize:.042,bevelSegments:3}),c,0,y,0);m.rotation.x=-pi/2;m.scale.set(s,s*1.17,1)}
const shadow=new T.Mesh(new T.PlaneGeometry(13,5),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.19,.18,.11,.30*pow(max(0.,1.-length(v*2.-1.)),3.));}'}));shadow.rotation.x=-pi/2;scene.add(shadow);
const delta=(a,b)=>a.clone().sub(b),rot=(q,v)=>v.clone().applyQuaternion(q);
function set(n,q,p){R[n].copy(q);P[n].copy(p);let t=delta(p,rot(q,J[n])).multiplyScalar(.5);D[n].set(t.x,t.y,t.z,0).multiply(q)}
function child(n,parent,q){set(n,q,P[parent].clone().add(rot(R[parent],delta(J[n],J[parent]))))}
function aim(n,next,target){return Q().setFromUnitVectors(delta(J[next],J[n]).normalize(),target.normalize())}
function solve(ride,bend,turn,jump,t){
 const wave=sin(t*1.8),s=ride,b=bend,l=turn;
 board.visible=s>.02;board.position.set(0,-.025,.42);
 const hip=V(.72*(1-s)+l*.56,8.08-.87*s-2.18*b-.42*Math.abs(l)+.034*wave,-.16-.84*s-1.09*b);
 const yaw=-.23*(1-s)+.16*s+.29*l;
 set('pelvis',Q(.12*s+.22*b,yaw,.145*(1-s)-.13*l),hip);
 let par='pelvis';
 for(let [n,f] of [['spine_01',.35],['spine_02',.68],['spine_03',1],['neck_01',.77],['head',.43]]){
 let twist=n==='head'?-.55*(1-s)+.64*s+.13*l:yaw+f*(.36*(1-s)+.35*s+.35*l);
 child(n,par,Q(.05+f*(.36*s+.54*b+.018*wave)+(n==='head'?.24:0),twist,-.135*(1-s)-l*.19*f+.017*wave),par);par=n}
 hair.position.copy(P.head);hair.quaternion.copy(R.head);
 for(let d of [-1,1]){
 let k=d===1?'_l':'_r',a='thigh'+k,c='calf'+k,e='foot'+k,h='ball'+k;
 const ankle=V((d===1?.64:-.16)*(1-s)+d*2.35*s,.69+(d<0?.47:0)*(1-s),d*.58*(1-s)+.05);
 let H=hip.clone().add(rot(R.pelvis,delta(J[a],J.pelvis))),v=delta(ankle,H),len=v.length();v.normalize();
 let A=J[a].distanceTo(J[c]),B=J[c].distanceTo(J[e]),m=(len*len+A*A-B*B)/(2*len),pole=V(d*(.12+.49*s)+.35*l,0,1);
 pole.addScaledVector(v,-v.dot(pole)).normalize();
 let knee=H.clone().addScaledVector(v,m).addScaledVector(pole,sqrt(Math.max(0,A*A-m*m)));
 set(a,aim(a,c,delta(knee,H)),H);set(c,aim(c,e,delta(ankle,knee)),knee);
 set(e,Q(d<0?.37*(1-s):0,d*.15+.33*s,0),ankle);
 let boot=shoes[(d+1)/2];boot.position.copy(ankle);boot.quaternion.copy(R[e]);child(h,e,Q(0,d*.15+.33*s+.13*l,0));
 let cl='clavicle'+k,u='upperarm'+k,o='lowerarm'+k,hand='hand'+k;
 child(cl,'spine_03',R.spine_03);
 let spread=(.26+.07*d)+.76*s-.57*b+.15*d*l+.03*wave;
 let upper=V(d*sin(spread),-cos(spread)+d*l*.25,-.22-.37*b+d*(.18+.32*s));
 let lower=V(d*(.09+.89*s-.4*b),-.98+.59*s+.19*d*l,.11+.77*b+d*(.18+.42*s));
 child(u,cl,aim(u,o,upper));child(o,u,aim(o,hand,lower));child(hand,o,R[o]);
 for(let n of keys)if(n.endsWith(k)&&/^(thumb|pinky|index|ring|middle)/.test(n))child(n,hand,R[hand])
 }
 root.position.y=jump;root.rotation.set(.055*l,.18*l,-.09*l);shadow.scale.x=.57+s*.72;shadow.position.y=-.49*s-.04;
}
let mode=0,time=0,run=true,angle=.49,zoom=1,last=0;
const periods=[4,4,5,3,12],smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
function frame(){
 let p=time/periods[mode],s=mode===0?0:1,l=0,b=0,h=0;
 if(mode===4){s=smooth((p-.1)*6)*(1-smooth((p-.90)*10));l=sin((p-.27)*pi*5)*smooth((p-.25)*10)*(1-smooth((p-.58)*12));p=(p-.65)*4}
 if(mode===2)l=sin(2*pi*p);
 b=.22*l*l;
 if(mode>=3){
 b+=.94*(smooth((p-.06)/.24)-smooth((p-.3)/.105))+.48*(smooth((p-.42)/.13)-smooth((p-.56)/.15))+.82*(smooth((p-.68)/.10)-smooth((p-.78)/.21));
 let air=(p-.38)/.34;h=Math.max(0,air*(1-air)*4)*2.7}
 solve(s,b,l,h,time);
 let view=Math.max(-1.53,Math.min(1.53,angle)),facing=-.55*(1-s)+.64*s+.31*l;
 view=Math.max(facing-1.50,Math.min(facing+1.50,view));
 let aspect=innerWidth/innerHeight,size=Math.max(innerHeight<520?21:23.8, (6.9+s*(7.48+((mode===2||mode===4)?2.3:0)))/aspect)/zoom;
 camera.left=-size*aspect/2;camera.right=-camera.left;camera.top=size/2;camera.bottom=-size/2;camera.near=.1;camera.far=140;
 let focus=7.88-s*1.32-b*1.34+h*.76;
 camera.position.set(1.35*l+44*sin(view),focus+6,-44*cos(view));camera.lookAt(1.35*l,focus,0);camera.updateProjectionMatrix();renderer.render(scene,camera);
 $('seek').value=time/periods[mode]*1000;
}
function resize(){renderer.setSize(innerWidth,innerHeight);frame()}window.onresize=resize;
function play(on){run=on;$('pause').textContent=on?'停止':'再生';$('seek').hidden=on;$('msg').hidden=!on}
function choose(i){mode=i;time=0;[...$('poses').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));play(true);frame()}
Array.from($('poses').children).forEach((b,i)=>b.onclick=()=>choose(i));
$('pause').onclick=()=>play(!run);$('seek').oninput=e=>{time=periods[mode]*e.target.value/1000;frame()};
$('back').onclick=()=>{angle=0;zoom=1;frame()};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);last=e.clientX};cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){angle=Math.max(-1.58,Math.min(1.58,angle+(e.clientX-last)*.009));last=e.clientX;frame()}};
cv.ondblclick=()=>{zoom=zoom===1?1.38:1;frame()};
$('msg').textContent='左右にドラッグで角度を変更';resize();choose(0);
let prev=0;renderer.setAnimationLoop(ms=>{if(run){time=(time+Math.min(.05,(ms-prev)/1000))%periods[mode];frame()}prev=ms});
