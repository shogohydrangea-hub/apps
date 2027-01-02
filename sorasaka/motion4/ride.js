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
 float belt=.61-.089*x*x,hem=-1.55+.17*x-.15*smoothstep(-.4,.42,z);
 if(y<belt&&y>hem){c=ink;if(y>belt-.37)c=pine;if(abs(y-belt+.09)<.024||abs(y-hem-.085)<.025)c=gold;if(x>1.68)c=pine;}
 float edge=1.31+.09*x;
 if(y>edge&&y<3.75&&x<1.55&& (y<2.78||(z>.27&&x<1.15)||abs(x-.57-.48*(y-2.78))<.22||abs(x-.64+.70*(y-3.1))<.135)){
 c=pine;if(y<edge+.29)c=ink;if(abs(y-edge-.22)<.028||abs(y-2.72)<.025)c=gold;
 if(z<.1&&abs(x+abs(y-2.5)*.56-.19)<.035)c=gold;}
 if(y< -9.28)discard;if(y< -7.94){c=cream;if(y< -8.38)c=pine;if(y< -9.38||abs(y+8.07)<.045)c=gold;if(y< -9.47)c=ink;if(abs(y+8.61+.42*z)<.105)c=cream;}
 }else if(y<.77&&y>.43)c=y>.70?gold:pine;
 diffuseColor.rgb=c;`);
};
const body=new T.Mesh(g,mat);body.frustumCulled=false;root.add(body);
function mesh(parent,geo,color,x=0,y=0,z=0){let m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.62}));parent.add(m);m.position.set(x,y,z);return m}
function oval(parent,c,x,y,z,w,h,d){let m=mesh(parent,new T.SphereGeometry(1,32,24),c,x,y,z);m.scale.set(w,h,d);return m}
const hair=new T.Group();root.add(hair);hair.scale.setScalar(.95);
oval(hair,0xb47333,0,.53,-.15,.87,1.02,.92);
function thread(points,r,c){return mesh(hair,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),20,r,7),c)}
for(let i=0;i<28;i++){
 let a=i*pi/14,u=cos(a),h=sin(a);
 thread([[.79*u,.45+.5*h,-.1+.85*h],[.845*u,.91+.33*h,-.17+.83*h],[.61*u,1.29+.15*h,-.28+.64*h],[.19*u,1.465,-.34+.22*h]],.065,[0xc58941,0xd89746,0xe8ad59,0xb67932][i%4]);
}
for(let d of [-1,1])thread([[d*.6,1,.22],[d*.784,.39,.48],[d*.68,-.23,.59],[d*.71,-.45,.63]],.046,0xc58a41);
const braid=new T.Group();root.add(braid);
const path=(t,i)=>{let a=13*t+i*2*pi/3,r=.205*(1-.51*t);return V(-3.95*t,-.39*sin(t*pi)-.67*t+.75*t*t+r*sin(a),-.61*sin(t*pi*.85)+.12*cos(a*2)*(1-t*.5))};
for(let i=0;i<3;i++){
 let geo=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:64},(_,n)=>path(n/63,i))),64,.184,9);
 let pos=geo.attributes.position;
 for(let n=0;n<pos.count;n++){let t=Math.floor(n/10)/64,c=path(t,i),v=V().fromBufferAttribute(pos,n).lerp(c,.45*t);pos.setXYZ(n,v.x,v.y,v.z)}
 geo.computeVertexNormals();mesh(braid,geo,[0xc37d2e,0xe2a24d,0xd5933d][i]);
}
const end=path(1,1);
oval(braid,0x115446,end.x,end.y,end.z,.18,.22,.21);
for(let i=-1;i<=1;i++)oval(braid,i?0xcf8d3a:0xe5a953,end.x-.42,end.y-.18+.13*i,end.z+i*.08,.52,.11,.10).rotation.z=.42-i*.22;
for(let i of [-1,1])oval(braid,0x205444,end.x-.15,end.y+i*.24,end.z,.32,.118,.07).rotation.z=-i*.69;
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
function solve(s,b,l,jump,t,trail,load,flight){
 const wave=sin(2*pi*t*Math.round(periods[mode]/3)/periods[mode]),turn=l*l,still=1-s;
 board.visible=s>.02;board.position.set(0,-.025,.42);
 board.scale.setScalar(.91+.09*s);
 const hip=V(-.42*still+l*.98+.12*s-.46*flight,9.01-.18*s-3.22*b-1.42*turn+.032*wave,-.08-.32*s-1.56*b-.37*turn);
 const yaw=.07*still+.34*s+.20*l-.46*flight;
 set('pelvis',Q(.035+.07*s+.24*b,yaw,-.155*still-.24*l+.31*flight),hip);
 let par='pelvis';
 for(let [n,f] of [['spine_01',.35],['spine_02',.68],['spine_03',1],['neck_01',.77],['head',.43]]){
 let twist=n==='head'?.46*still+.81*s+.28*l+.17*(l-trail)-.78*flight:yaw+f*(.035*still+.04*s+.29*trail+.51*flight);
 child(n,par,Q(.04+f*(.08*s+.84*b+.36*turn+.02*wave)+(n==='head'?.22:0),twist,-.19*still-l*.29*f+.022*wave-.39*flight),par);par=n}
 hair.position.copy(P.head);hair.quaternion.copy(R.head);
 braid.position.copy(P.head).add(rot(R.head,V(0,.23,-.86)));
 braid.rotation.set(0,-.14-.42*s+.17*trail,.155+.073*wave-.10*l+.25*load-.17*flight);
 for(let d of [-1,1]){
 let k=d===1?'_l':'_r',a='thigh'+k,c='calf'+k,e='foot'+k,h='ball'+k;
 const ankle=V((d===1?.58:-.94)*still+d*1.82*s,.655+(d>0?.76:0)*still,(-d*2.28-.28)*still-.21*d*s+.04);
 let H=hip.clone().add(rot(R.pelvis,delta(J[a],J.pelvis))),v=delta(ankle,H),len=v.length();v.normalize();
 let A=J[a].distanceTo(J[c]),B=J[c].distanceTo(J[e]),m=(len*len+A*A-B*B)/(2*len),pole=V((-.09+.015*d)*still+s*(.34+.115*d)+.30*l+(.05*d+.3)*flight,0,1);
 pole.addScaledVector(v,-v.dot(pole)).normalize();
 let knee=H.clone().addScaledVector(v,m).addScaledVector(pole,sqrt(Math.max(0,A*A-m*m)));
 set(a,aim(a,c,delta(knee,H)),H);set(c,aim(c,e,delta(ankle,knee)),knee);
 set(e,Q(d>0?.59*still:0,d*.10+.44*s+.24*still,0),ankle);
 let boot=shoes[(d+1)/2];boot.position.copy(ankle);boot.quaternion.copy(R[e]);child(h,e,R[e]);
 let cl='clavicle'+k,u='upperarm'+k,o='lowerarm'+k,hand='hand'+k;
 child(cl,'spine_03',R.spine_03.clone().multiply(Q(0,d*(.12*load-.12*flight),-.11*trail)));
 let reach=Math.min(1,Math.abs(trail)*1.25+.65*load+flight+b*.35);
 let high=.45-.11*d*still+.015*s+.68*reach-.73*d*trail-.89*load+(.36-.74*d)*flight+.034*wave;
 let sweep=-.16+.18*d*still-.24*d*s-.86*load+.51*d*flight+.08*wave;
 let upper=V(d*sin(high),-cos(high),sweep);
 let lower=V(d*sin(high-.15+.15*d*trail),-cos(high-.19)+.11*s,sweep+.37+.17*load);
 child(u,cl,aim(u,o,upper));child(o,u,aim(o,hand,lower));
 const fingers=delta(J['middle_01'+k],J[hand]);
 let tip=rot(R[o],fingers).normalize(),dir=lower.clone().add(V(0,-.15+.06*wave,.11)).normalize();
 child(hand,o,Q().setFromUnitVectors(tip,dir).multiply(R[o]));
 // Curl each phalanx progressively toward the palm. Keep the index leading.
 const forward=fingers.normalize(),across=delta(J['index_01'+k],J['pinky_01'+k]).normalize();
 const inward=across.clone().cross(forward).normalize().multiplyScalar(-d);
 for(const [i,name] of ['index','middle','ring','pinky','thumb'].entries()){
  let parent=hand;
  for(let j=1;j<=3;j++){
   const n=name+'_0'+j+k,tipName=name+'_0'+Math.min(3,j+1)+k;
   let base=j===3?delta(J[n],J[parent]):delta(J[tipName],J[n]);
   const bend=([.09,.21,.31,.42,.07][i]+.085*j+.08*load)*(1-.33*flight);
   const side=[.065,.015,-.032,-.092,.28][i]*(1+.85*flight);
   let target=forward.clone().addScaledVector(inward,bend).addScaledVector(across,side).normalize();
   let q=Q().setFromUnitVectors(base.normalize(),target);
   if(i===4)q.slerp(Q(),.54);
   child(n,parent,R[hand].clone().multiply(q));parent=n;
  }
 }
 }
 root.position.y=jump;root.rotation.set(.07*l+.12*flight,.14*l+.76*flight,-.145*l+.49*flight);shadow.scale.x=.57+s*.72;shadow.position.y=-.49*s-.04;
}
let currentView=0,manual=false;let compare=false;let mode=0,time=0,run=true,angle=.78,zoom=1,last=0;
const periods=[4,4,5,2.78],smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
function frame(){
 let p=time/periods[mode],s=mode===0?0:1,l=0,b=0,h=0;
 const carve=x=>sin(2*pi*x)*(1-.54*cos(2*pi*x)**2);
 let trail=0,load=0,flight=0;
 if(mode===4){
 s=smooth((p-.09)*6)*(1-smooth((p-.90)*10));
 let arc=x=>carve((x-.235)/.40)*smooth((x-.22)*14)*(1-smooth((x-.57)*15));
 l=arc(p);trail=arc(p-.013);p=(p-.65)*4
 }
 if(mode===2){l=carve(p);trail=carve(p-.034)}
 b=.08*l*l+.10*(l-trail)*l;
 if(mode>=3){
 const pulse=(a,b,c,d)=>smooth((p-a)/(b-a))-smooth((p-c)/(d-c));
 load=pulse(.12,.286,.307,.37);
 flight=pulse(.36,.48,.603,.73);
 b+=1.07*load-.044*pulse(.30,.37,.385,.46)+1.13*flight+1.01*pulse(.685,.758,.768,.976);
 let air=(p-.35)/.395;h=Math.max(0,air*(1-air)*4)*5.3}
 solve(s,b,l,h,time,trail,load,flight);
 let view=Math.max(-1.53,Math.min(1.53,angle-(manual?0:.72*s)-(manual?0:.14*flight))),facing=.46*(1-s)+.81*s+.42*l-.02*flight;
 view=Math.max(-1.50-facing,Math.min(1.50-facing,view));
 currentView=view;let aspect=innerWidth/innerHeight,size=Math.max(innerHeight<520?22:25.3, (7.1+s*(6.45+((mode===2||mode===4)?4.85:mode===3?3.05:0)))/aspect)/zoom;
 if(compare){
  const height=Math.min(innerHeight*(innerHeight<520?.92:.74),innerWidth*1.035);
  size=17.68*innerHeight/height;
  Object.assign($('reference').style,{width:innerWidth/2+'px',height:height+'px',top:(innerHeight-height)/2+'px'});
 }
 camera.left=-size*aspect/2;camera.right=-camera.left;camera.top=size/2;camera.bottom=-size/2;camera.near=.1;camera.far=140;
 let focus=8.46-s*.29-b*1.25+h*.49;
 camera.position.set(1.86*l+44*sin(view),focus+6,-44*cos(view));camera.lookAt(1.86*l,focus,0);camera.updateProjectionMatrix();if(compare){
  const center=V(0,7.92,0),off=V(-cos(view),0,-sin(view)).multiplyScalar(-size*aspect*.25);
  center.add(off);camera.position.copy(center).add(V(44*sin(view),2,-44*cos(view)));camera.lookAt(center);
 }
 renderer.render(scene,camera);
 $('seek').value=time/periods[mode]*1000;
}
function resize(){renderer.setSize(innerWidth,innerHeight);frame()}window.onresize=resize;
function play(on){run=on;$('pause').textContent=on?'停止':'再生';$('seek').hidden=on;$('msg').hidden=!on}
function choose(i){mode=i;time=0;[...$('poses').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));play(true);frame()}
Array.from($('poses').children).forEach((b,i)=>b.onclick=()=>choose(i));
$('pause').onclick=()=>play(!run);$('seek').oninput=e=>{time=periods[mode]*e.target.value/1000;frame()};
$('back').onclick=()=>{manual=true;angle=0;zoom=1;frame()};
cv.onpointerdown=e=>{if(compare)return;cv.setPointerCapture(e.pointerId);last=e.clientX};cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){if(!manual)angle=currentView;manual=true;angle=Math.max(-1.58,Math.min(1.58,angle+(e.clientX-last)*.009));last=e.clientX;frame()}};
cv.ondblclick=()=>{if(compare)return;zoom=zoom===1?1.38:1;frame()};
$('msg').textContent='左右にドラッグで角度を変更';resize();choose(0);
let prev=0;renderer.setAnimationLoop(ms=>{if(run){time=(time+Math.min(.05,(ms-prev)/1000))%periods[mode];frame()}prev=ms});

let restore;
function comparison(on){
 compare=on;document.body.classList.toggle('compare',on);$('compare').textContent=on?'戻る':'原画';
 if(on){
 restore={angle,zoom,mode,time,run};
 $('reference').firstElementChild.src='../art/lineup-01.png';
 mode=0;time=0;angle=.78;zoom=1;play(false)
 }else{({angle,zoom,mode,time}=restore);play(restore.run)}
 frame()
}
$('compare').onclick=()=>comparison(!compare);
if(location.hash==='#compare')comparison(true);
