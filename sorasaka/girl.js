// 主人公：体は関節から毎フレーム組み立て、髪とマフラーは風で計算する
import * as T from './three.min.js';
import {toon} from './world.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
const line=new T.MeshBasicMaterial({color:'#3a2038',side:T.BackSide});
line.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;').replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);vec3 nn=normalize(normalMatrix*normal);mvPosition.xyz+=nn*.0085;gl_Position=projectionMatrix*mvPosition;')};
const mats={};const mat=c=>mats[c]??=toon({color:c});
export class Girl{
 constructor(scene){
  this.root=new T.Group();this.body=new T.Group();this.root.add(this.body);scene.add(this.root);this.free=new T.Group();scene.add(this.free);
  const add=(g,c,p=this.body)=>{const m=new T.Mesh(g,mat(c));m.castShadow=true;m.receiveShadow=true;const o=new T.Mesh(g,line);m.add(o);p.add(m);return m};
  // 板
  const sh=new T.Shape(),w=.115,l=.33;sh.moveTo(-w,-l);sh.absarc(0,-l,w,Math.PI,0,false);sh.lineTo(w,l);sh.absarc(0,l,w,0,Math.PI,false);const dg=new T.ExtrudeGeometry(sh,{depth:.018,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1,curveSegments:10});dg.rotateX(Math.PI/2);{const p=dg.attributes.position;for(let i=0;i<p.count;i++){const z=Math.abs(p.getZ(i));if(z>.3)p.setY(i,p.getY(i)+(z-.3)*.38)}dg.computeVertexNormals()}
  this.board=new T.Group();this.root.add(this.board);add(dg,'#2fa7a0',this.board).position.y=.125;
  this.wheels=[];for(const z of[-.25,.25]){const a=add(new T.BoxGeometry(.13,.03,.05),'#d9c9c0',this.board);a.position.set(0,.085,z);for(const x of[-.085,.085]){const q=add(new T.CylinderGeometry(.034,.034,.04,12).rotateZ(Math.PI/2),'#ffd9a0',this.board);q.position.set(x,.036,z);this.wheels.push(q)}}
  // 手足（長さ1の棒を関節のあいだに伸ばす）
  const limb=(r0,r1,c)=>{const pts=[];for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;pts.push(new T.Vector2(Math.sin(a)*r0,-Math.cos(a)*r0))}for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;pts.push(new T.Vector2(Math.cos(a)*r1,1+Math.sin(a)*r1))}pts[0].x=pts[11].x=.0001;return add(new T.LatheGeometry(pts,12),c)};
  this.L=[0,1].map(()=>({short:limb(.108,.1,'#31406f'),thigh:limb(.066,.06,'#4a3a55'),shin:limb(.056,.06,'#4a3a55'),boot:limb(.066,.07,'#a4583a'),foot:limb(.052,.05,'#a4583a'),up:limb(.06,.057,'#fff1dc'),low:limb(.056,.064,'#fff1dc'),hand:limb(.036,.03,'#ffd3b6')}));
  const lathe=(a,c,sx=1,sz=1)=>{const g=new T.LatheGeometry(a.map(([x,y])=>new T.Vector2(x,y)),20);g.scale(sx,1,sz);return add(g,c)};
  this.hips=lathe([[.001,-.09],[.11,-.08],[.15,0],[.145,.1],[.001,.12]],'#31406f',1,.85);
  this.coat=lathe([[.001,-.03],[.16,-.05],[.19,-.06],[.188,-.02],[.158,.12],[.15,.24],[.158,.34],[.14,.41],[.075,.455],[.001,.46]],'#fff1dc',1.03,.82);
  this.pack=new T.Group();this.body.add(this.pack);{const rb=(w,h,d,r,c)=>{const s=new T.Shape(),x=w/2-r,y=h/2-r;s.absarc(x,y,r,0,Math.PI/2);s.absarc(-x,y,r,Math.PI/2,Math.PI);s.absarc(-x,-y,r,Math.PI,Math.PI*1.5);s.absarc(x,-y,r,Math.PI*1.5,Math.PI*2);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.012,bevelThickness:.014,bevelSegments:2,curveSegments:5});g.translate(0,0,-d/2);return add(g,c,this.pack)};rb(.17,.2,.07,.05,'#b9603f');const f=rb(.16,.075,.02,.03,'#d98a55');f.position.set(0,.055,.055);rb(.1,.07,.02,.02,'#d98a55').position.set(0,-.05,.05);rb(.02,.03,.01,.006,'#ffe0a0').position.set(0,.018,.075)}
  this.neck=limb(.045,.045,'#ffd3b6');
  this.headG=new T.Group();this.body.add(this.headG);
  add(new T.SphereGeometry(.118,20,16).scale(.96,1.08,1),'#ffd9bf',this.headG).position.set(0,.1,-.012);
  const cap=new T.SphereGeometry(.142,22,16,0,7,0,Math.PI*.63);cap.rotateX(.62);add(cap,'#7a3f45',this.headG).position.set(0,.118,.012);
  for(const k of[-1,1]){const e=new T.Mesh(new T.SphereGeometry(.017,10,8).scale(.8,1.5,.5),new T.MeshBasicMaterial({color:'#3b2a4f'}));e.position.set(k*.045,.09,-.118);this.headG.add(e);const c=add(new T.SphereGeometry(.05,10,8).scale(.55,1.7,.9),'#7a3f45',this.headG);c.position.set(k*.115,.07,-.03)}
  for(let i=0;i<5;i++){const b=add(new T.SphereGeometry(.045,10,8).scale(.75,1.2,.55),'#7a3f45',this.headG);b.position.set((i-2)*.045,.165-Math.abs(i-2)*.008,-.108+Math.abs(i-2)*.012);b.rotation.z=(i-2)*-.22}
  const rb=new T.Group();this.headG.add(rb);rb.position.set(0,.19,.125);for(const k of[-1,1]){const b=add(new T.SphereGeometry(.055,10,8).scale(1.25,.72,.42),'#ff6a58',rb);b.position.x=k*.06;b.rotation.z=k*.35}add(new T.SphereGeometry(.024,8,8),'#ff6a58',rb);
  this.scarfRing=add(new T.TorusGeometry(.082,.046,10,20).rotateX(Math.PI/2).scale(1.05,1,.95),'#ff5a4a');
  // なびくもの
  const strand=(ax,ay,az,n,len,w0,w1,flat,c,grav,parent)=>{const g=new T.BufferGeometry(),K=8,pos=new Float32Array((n+1)*K*3),nor=new Float32Array(pos.length),idx=[];g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));for(let i=0;i<n;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K;idx.push(a,a+K,b,b,a+K,b+K)}g.setIndex(idx);const m=add(g,c,this.free);m.frustumCulled=false;m.children[0].frustumCulled=false;const p=[],q=[];for(let i=0;i<=n;i++){p.push(V(ax,1.3-i*len/n,.2));q.push(p[i].clone())}return{a:V(ax,ay,az),n,K,l:len/n,w0,w1,flat,grav,parent,p,q,g,ph:Math.random()*9,prev:V()}};
  this.S=[];const H='#7a3f45',H2='#8d4b4b';
  for(const[x,y,z,len,w,c]of[[-.1,.1,.06,.44,.05,H],[.1,.1,.06,.44,.05,H],[-.07,.13,.1,.56,.056,H2],[.07,.13,.1,.56,.056,H2],[0,.15,.115,.64,.06,H],[-.035,.07,.1,.6,.052,H],[.035,.07,.1,.6,.052,H]])this.S.push(strand(x,y,z,9,len,w,.008,.62,c,5.5,'head'));
  this.S.push(strand(-.05,.0,.07,13,1.15,.062,.085,.22,'#ff5a4a',4.2,'neck'),strand(.05,-.01,.07,11,.86,.058,.078,.22,'#ff7a5c',4.6,'neck'));
  this.c=.1;this.t=0;this.arm=0;this.w=V();
 }
 limbTo(m,a,b){const d=V().subVectors(b,a),l=d.length();m.position.copy(a);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(Y,d.multiplyScalar(1/l))}
 ik(a,b,l1,l2,pole){const d=V().subVectors(b,a),L=Math.min(d.length(),(l1+l2)*.999);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return a.clone().addScaledVector(d,x).addScaledVector(p,h)}
 // st：pos 位置, yaw 向き, lean 体の傾き, pitch 坂の傾き, crouch しゃがみ, air 空中, vel 速度, steer
 update(dt,st){
  this.t+=dt;const k=1-Math.exp(-dt*9);this.c+=(st.crouch-this.c)*k;this.arm+=((st.air?1:0)-this.arm)*(1-Math.exp(-dt*6));
  const c=this.c,A=this.arm,ln=st.steer,t=this.t,idle=st.idle||0;
  this.root.position.copy(st.pos);this.root.rotation.set(0,0,0);this.root.rotateY(-st.yaw);this.root.rotateX(st.pitch);this.root.rotateZ(-st.lean*.75);
  this.board.rotation.set(0,0,-st.lean*.28);for(const w of this.wheels)w.rotation.x-=dt*st.speed*12;
  const B=.145,hipY=B+.72-c*.3-A*.1,br=Math.sin(t*2)*.006;
  const hip=V(-.03-c*.07+ln*.05,hipY,.03+c*.03),feet=[V(-.02,B,-.235),V(.02,B,.25)];
  const face=.72,fx=V(Math.cos(face),0,-Math.sin(face)*.55).normalize(); // 胸の向き（右ななめ前）
  const bend=.16+c*.34-A*.12,up=V(fx.x*bend*.62+ln*.12,Math.cos(bend),-.16-c*.3).normalize();
  this.hips.position.copy(hip);this.hips.quaternion.setFromUnitVectors(Y,V(up.x*.4,1,up.z*.4).normalize());
  this.coat.position.copy(hip).addScaledVector(up,.06);const q=new T.Quaternion().setFromUnitVectors(Y,up),tw=new T.Quaternion().setFromAxisAngle(Y,.85-ln*.12);this.coat.quaternion.copy(q).multiply(tw);
  const chest=hip.clone().addScaledVector(up,.44+br),neck=hip.clone().addScaledVector(up,.515+br);
  this.pack.position.copy(hip).addScaledVector(up,.27).addScaledVector(fx,-.17).add(V(0,0,.03));this.pack.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(Y,-Math.PI/2+.5));
  const head=neck.clone().add(V(.005,.055,-.02));this.limbTo(this.neck,neck.clone().addScaledVector(up,-.03),head);
  this.scarfRing.position.copy(neck).add(V(0,.01,0));this.scarfRing.quaternion.copy(q);
  this.headG.position.copy(head);this.headG.rotation.set(-.06-c*.06+A*.1,-.12-ln*.3+Math.sin(t*.7)*.1*idle,st.lean*.45);
  this.L.forEach((o,i)=>{const s=i?1:-1,h=hip.clone().add(V(.01,-.03,s*.07)),an=feet[i].clone().add(V(0,.085+A*.05*(1-i),0)),pole=V(1,.1,s*.35);const kn=this.ik(h,an,.37,.36,pole);this.limbTo(o.thigh,h,kn);this.limbTo(o.shin,kn,an);this.limbTo(o.short,h,h.clone().lerp(kn,.78));this.limbTo(o.boot,an.clone().lerp(kn,.02),an.clone().lerp(kn,.38));this.limbTo(o.foot,an.clone().add(V(-.03,-.045,0)),an.clone().add(V(.11,-.05,-.03)));
   const sd=V(-fx.z,0,fx.x),shd=chest.clone().addScaledVector(up,-.02).add(V(s*-.0+sd.x*.0,0,s*.155)),sw=Math.sin(t*3.1+i*2)*.02;
   const rest=V(shd.x+(i?-.1:.02),shd.y-.36+ln*s*.14+sw,shd.z+s*.24),ride=V(shd.x+(i?-.26:.02)-Math.abs(ln)*.05,shd.y-.17+ln*(i?.2:-.14)+sw,shd.z+s*.36),fly=V(shd.x+(i?-.36:.3),shd.y+.1+sw*3,shd.z+s*.24),hd=rest.lerp(ride,1-idle).lerp(fly,A),el=this.ik(shd,hd,.25,.24,V(-.25,-1+A*.3,.1));this.limbTo(o.up,shd,el);this.limbTo(o.low,el,hd);this.limbTo(o.hand,hd,hd.clone().add(V().subVectors(hd,el).normalize().multiplyScalar(.055)))});
  this.root.updateMatrixWorld(true);
  // 髪とマフラー：進むと、向かい風で後ろへ流れる
  this.free.position.copy(st.pos);const wind=this.w.copy(st.vel).multiplyScalar(-1),wl=wind.length();if(wl>7.5)wind.multiplyScalar(7.5/wl);{const k=Math.min(1,wl/12);wind.y+=.5+k*(2.1+Math.sin(t*2.3)*1);const q=Math.cos(st.yaw),r=Math.sin(st.yaw),e=k*(5.4+Math.sin(t*1.3)*1-ln*1.6);wind.x+=q*e;wind.z+=r*e}const steps=Math.max(1,Math.min(4,Math.round(dt/.008))),h=dt/steps,an=V(),f=V(),tors=V();this.coat.getWorldPosition(tors).sub(st.pos);
  for(const s of this.S){const src=s.parent==='head'?this.headG:this.scarfRing;an.copy(s.a);src.localToWorld(an).sub(st.pos);
   if(!s.ok){for(let i=0;i<=s.n;i++){s.p[i].copy(an).add(V(0,-i*s.l*.9,i*s.l*.4));s.q[i].copy(s.p[i])}s.ok=1}
   for(let m=0;m<steps;m++){const T_=t+m*h;for(let i=1;i<=s.n;i++){const p=s.p[i],q=s.q[i],u=i/s.n,g=.55+.45*Math.sin(T_*7.3+s.ph-i*.75)*Math.sin(T_*3.1+s.ph*2);f.copy(wind).multiplyScalar(.9+.35*g);f.x+=Math.sin(T_*6.1-i*.8+s.ph)*wind.length()*.2*u;f.y+=Math.sin(T_*8.3-i*.9+s.ph*1.7)*wind.length()*.17*u;const vx=(p.x-q.x)/h,vy=(p.y-q.y)/h,vz=(p.z-q.z)/h,D=s.parent==='neck'?4.6:3.4;q.copy(p);p.x+=vx*h*.985+(f.x-vx)*D*h*h;p.y+=vy*h*.985+((f.y-vy)*D-s.grav*1.7)*h*h;p.z+=vz*h*.985+(f.z-vz)*D*h*h}
    for(let r=0;r<5;r++){s.p[0].copy(an);for(let i=1;i<=s.n;i++){const a=s.p[i-1],b=s.p[i],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1e-6,e=(d-s.l)/d;if(i===1){b.x-=dx*e;b.y-=dy*e;b.z-=dz*e}else{const k=.5*e;a.x+=dx*k;a.y+=dy*k;a.z+=dz*k;b.x-=dx*k;b.y-=dy*k;b.z-=dz*k}
      if(b.y<tors.y+.42){const X=b.x-tors.x,Z=b.z-tors.z,R=Math.hypot(X,Z)||1e-4,m=.2;if(R<m){b.x=tors.x+X/R*m;b.z=tors.z+Z/R*m}}if(b.y<.06)b.y=.06}}}
   this.tube(s)}
 }
 tube(s){const P=s.g.attributes.position.array,N=s.g.attributes.normal.array,K=s.K,t=V(),side=V(),n=V();for(let i=0;i<=s.n;i++){const a=s.p[Math.max(0,i-1)],b=s.p[Math.min(s.n,i+1)];t.subVectors(b,a).normalize();side.set(1,0,0).addScaledVector(t,-t.x).normalize();n.crossVectors(side,t);const u=i/s.n,ribbon=s.parent==='neck',w=ribbon?s.w0+(s.w1-s.w0)*u:(s.w0*(1-u)**.8*(.75+.7*Math.min(1,u*4))+s.w1)*(i===s.n?.15:1),h=w*s.flat;for(let j=0;j<K;j++){const A=j/K*6.28318,c=Math.cos(A),d=Math.sin(A),k=(i*K+j)*3;P[k]=s.p[i].x+side.x*c*w+n.x*d*h;P[k+1]=s.p[i].y+side.y*c*w+n.y*d*h;P[k+2]=s.p[i].z+side.z*c*w+n.z*d*h;const nx=side.x*c*h+n.x*d*w,ny=side.y*c*h+n.y*d*w,nz=side.z*c*h+n.z*d*w,l=Math.hypot(nx,ny,nz)||1;N[k]=nx/l;N[k+1]=ny/l;N[k+2]=nz/l}}s.g.attributes.position.needsUpdate=s.g.attributes.normal.needsUpdate=true}
}
