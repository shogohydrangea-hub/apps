// 滑る・曲がる・跳ぶの姿勢。動きの設計は試作04（リリィ）を引き継ぎ、体の寸法と関節の向きを旅人05に合わせた
import * as T from '../three.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,sqrt,PI:pi,max,min,abs}=Math;
const E=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const sub=(a,b)=>a.clone().sub(b),rv=(q,v)=>v.clone().applyQuaternion(q),turn=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
// 向き（dir）と、ひざ・ひじが向く側（pole）から回転を作る
const frame=(dir,pole)=>{const y=dir.clone().normalize(),z=pole.clone().addScaledVector(y,-y.dot(pole)).normalize(),x=y.clone().cross(z);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
export const MODES=[['立つ',4],['滑る',4],['曲がる',5],['跳ぶ',3],['通し',12]];
// 経過（秒）から、いまの入り具合を出す。s 滑走 l 左右の傾き b しゃがみ h 高さ trail 遅れ load 踏みこみ flight 空中
export function phase(mode,time){
 let p=time/MODES[mode][1],s=mode?1:0,l=0,b=0,h=0,trail=0,load=0,flight=0;
 const carve=x=>sin(2*pi*x)*(1-.54*cos(2*pi*x)**2);
 if(mode===4){s=smooth((p-.09)*6)*(1-smooth((p-.9)*10));const arc=x=>carve((x-.235)/.4)*smooth((x-.22)*14)*(1-smooth((x-.57)*15));l=arc(p);trail=arc(p-.013);p=(p-.65)*4}
 if(mode===2){l=carve(p);trail=carve(p-.034)}
 b=.08*l*l+.1*(l-trail)*l;
 if(mode>=3){const pulse=(a,b,c,d)=>smooth((p-a)/(b-a))-smooth((p-c)/(d-c));load=pulse(.12,.286,.307,.37);flight=pulse(.36,.48,.603,.73);
  b+=1.07*load-.044*pulse(.3,.37,.385,.46)+1.13*flight+1.01*pulse(.685,.758,.768,.976);const a=(p-.35)/.395;h=max(0,a*(1-a)*4)*5.3}
 return{s,l,b,h,trail,load,flight,wave:sin(2*pi*time/MODES[mode][1]*Math.round(MODES[mode][1]/3))}}
export function pose(g,root,f){
 const{J,pos,rot}=g,{s,l,b,h,trail,load,flight,wave}=f,bend=l*l,still=1-s;
 const U=(J.thigh_l.y-J.foot_l.y)/8.83,AN=J.foot_l.y; // 1 = 試作04の長さの単位
 const child=(k,p,q)=>g.bone(k,q,pos[p].clone().add(rv(rot[p],sub(J[k],J[p]))));
 const hip=V((-.42*still+l*.98+.12*s-.46*flight)*U,J.pelvis.y+(-.12*still-.42*s-3.22*b-1.42*bend+.032*wave)*U,(-.08-.32*s-1.56*b-.37*bend)*U+J.pelvis.z);
 const yaw=.07*still+.34*s+.2*l-.46*flight;
 g.bone('Root',E(),J.Root);g.bone('pelvis',E(.035+.07*s+.24*b,yaw,-.155*still-.24*l+.31*flight),hip);
 let par='pelvis';
 for(const[k,a]of[['spine_01',.35],['spine_02',.68],['spine_03',1],['neck_01',.77],['head',.43]]){
  const hd=k==='head',tw=hd?.46*still+.81*s+.28*l+.17*(l-trail)-.78*flight:yaw+a*(.035*still+.04*s+.29*trail+.51*flight);
  child(k,par,E(.04+a*(.08*s+.84*b+.36*bend+.02*wave)+(hd?.10:0),tw,-.19*still-l*.29*a+.022*wave-.39*flight));par=k}
 for(const d of[1,-1]){const k=d>0?'_l':'_r',a='thigh'+k,c='calf'+k,e='foot'+k;
  const ankle=V(((d>0?.58:-.94)*still+d*1.82*s)*U,AN+(d>0?.76:0)*still*U,((-d*2.28-.28)*still-.21*d*s)*U+J[e].z);
  const H=hip.clone().add(rv(rot.pelvis,sub(J[a],J.pelvis))),v=sub(ankle,H),A=J[a].distanceTo(J[c]),B=J[c].distanceTo(J[e]);let n=min(v.length(),(A+B)*.9995);v.normalize();
  const m=(n*n+A*A-B*B)/(2*n),pole=V((-.09+.015*d)*still+s*(.34+.115*d)+.3*l+(.05*d+.3)*flight,0,1);pole.addScaledVector(v,-v.dot(pole)).normalize();
  const knee=H.clone().addScaledVector(v,m).addScaledVector(pole,sqrt(max(0,A*A-m*m))),ft=H.clone().addScaledVector(v,n);
  const rest=V(0,0,1),q1=frame(sub(knee,H),pole).multiply(frame(sub(J[c],J[a]),rest).invert()),q2=frame(sub(ft,knee),pole).multiply(frame(sub(J[e],J[c]),rest).invert());
  g.bone(a,q1,H);g.bone(c,q2,knee);
  const fq=E(d>0?.59*still:0,d*.1+.44*s+.24*still,0);g.bone(e,fq,ft);child('ball'+k,e,fq.clone().multiply(E(d>0?-.5*still:0)));
  // 腕：肩が上がる分だけ鎖骨も上げる
  const cl='clavicle'+k,u='upperarm'+k,o='lowerarm'+k,w='hand'+k,reach=min(1,abs(trail)*1.25+.65*load+flight+b*.35);
  const high=.45-.11*d*still+.015*s+.68*reach-.73*d*trail-.89*load+(.36-.74*d)*flight+.034*wave,sweep=-.16+.18*d*still-.24*d*s-.86*load+.51*d*flight+.08*wave;
  const lift=d*max(0,high-.75)*.28;
  child(cl,'spine_03',rot.spine_03.clone().multiply(E(0,d*(.12*load-.12*flight),-.11*trail+lift)));
  const up=V(d*sin(high),-cos(high),sweep),lo=V(d*sin(high-.15+.15*d*trail),-cos(high-.19)+.11*s,sweep+.37+.17*load);
  const R1=sub(J[o],J[u]),R2=sub(J[w],J[o]),qu=turn(rv(rot[cl],R1),up).multiply(rot[cl]);child(u,cl,qu);
  const ql=turn(rv(qu,R2),lo).multiply(qu);child(o,u,ql);
  const fg=sub(J['middle_01'+k],J[w]),dir=lo.clone().normalize().add(V(0,-.12+.06*wave,.1)),qh=turn(rv(ql,fg),dir).multiply(ql);child(w,o,qh);
  const fw=fg.clone().normalize(),ac=sub(J['index_01'+k],J['pinky_01'+k]).normalize(),inw=ac.clone().cross(fw).normalize().multiplyScalar(-d);
  ['index','middle','ring','pinky','thumb'].forEach((N,i)=>{let pr=w,pq=qh.clone();for(let j=1;j<=3;j++){const K=N+'_0'+j+k,curl=([.05,.10,.14,.2,.03][i]+.05*j*(i<4)+.05*load)*(1-.4*flight)*(j>1?.8:.6);
   pq=pq.clone().multiply(new T.Quaternion().setFromAxisAngle(fw.clone().cross(inw).normalize(),curl));child(K,pr,pq);pr=K}})}
 root.position.y=h*U;root.rotation.set(.07*l+.12*flight,.14*l+.76*flight,-.145*l+.49*flight)}
