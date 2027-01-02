// 髪と服：からだの骨に、三つ編み・リボンの骨と布を足す。揺れは「慣性・重さ・風・体との当たり」をまとめて計算する
import * as T from '../three.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{min,max,sin,cos,PI:pi}=Math;
export async function createOutfit(girl){
const Q=girl.Q,[meta,buf]=await Promise.all([fetch(girl.base+'travel.json'+Q).then(r=>r.json()),fetch(girl.base+'travel.bin'+Q).then(r=>r.arrayBuffer())]);
const P=meta.parts,NB=girl.nb,NC=meta.braid.length,NR=meta.ribbon[0].length,ND=5,WB=NC+NR*2+ND*2,N=NB+WB+1,take=(C,k)=>new C(buf,P[k][0],P[k][1]),f32=(a,s)=>Float32Array.from(a,x=>x/s);
const xr=Array.from({length:WB+1},()=>new T.Quaternion()),xd=Array.from({length:WB+1},()=>new T.Vector4()),rq=[...girl.U.rq.value,...xr],dq=[...girl.D,...xd];
const geo=p=>{const g=new T.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new T.BufferAttribute(a,n));A('position',f32(take(Int16Array,p+'pos'),16000),3);A('bi',take(Uint8Array,p+'bone'),4);A('bw',f32(take(Uint8Array,p+'wt'),255),4);A('a',f32(take(Int16Array,p+'uv'),32767/8),3);A('col',f32(take(Uint8Array,p+'col'),255),3);A('kd',Float32Array.from(take(Uint8Array,p+'kind')),1);g.setIndex(new T.BufferAttribute(take(Uint32Array,p+'idx'),1));g.computeVertexNormals();return g};
const vs='attribute vec3 col;attribute float kd;varying vec3 C;varying float K;\n'+girl.vs.replaceAll(`[${NB}]`,`[${N}]`).replace('void main(){','void main(){C=col;K=kd;');

const fs=girl.common+`uniform sampler2D art;varying vec3 C;varying float K;
void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;
 float lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),rim=pow(1.-clamp(n.z,0.,1.),1.75);
 if((K>.5&&K<1.5)||K>5.5){if(line>0.){gl_FragColor=K>5.5?vec4(.74,.53,.29,1.):vec4(.47,.30,.15,1.);return;}
  if(clay>.5){gl_FragColor=vec4(clayAt(n,vec3(.70,.67,.62),0.),1.);return;}
  float u=A.x*8.,s=sin(u*3.1)*.5+sin(u*7.7+A.y*3.)*.3+sin(u*17.)*.12;vec3 a=vec3(.915,.745,.475),b=vec3(.69,.462,.225),c=mix(b,a,clamp(sh*.9+.12+s*.10,0.,1.));
  c=mix(c,vec3(.99,.90,.69),exp(-pow((A.y-.52-.05*s)/.16,2.))*.42*sh);c=mix(c,b*.80,smoothstep(.34,0.,A.z)*.62);gl_FragColor=vec4(inScene(mix(c,b*.92,rim*.55)*C,n),1.);return;}
 vec3 g=C;if(K>3.5&&line>0.)discard;if(A.z>.1&&A.z<.4){g=mix(g,vec3(.27,.232,.17),aa(-.55-A.x));g=mix(g,g*.72,ln(A.x+.58,.05));}if(A.z>.5){vec4 t=texture2D(art,A.xy);if(K>3.5){if(t.a<.35)discard;g=t.rgb/max(t.a,.01);}else g=mix(g,t.rgb,t.a);}
 if(line>0.){gl_FragColor=vec4(C*.30+vec3(.05,.03,.02),1.);return;}
 if(clay>.5){gl_FragColor=vec4(clayAt(n,vec3(.66,.66,.66),0.),1.);return;}
 if(!gl_FrontFacing&&line==0.&&K<3.5)g*=.66;vec3 warm=mix(mix(vec3(.60,.55,.60),vec3(.74,.67,.66),step(.8,g.b)),vec3(1.03,1.,.96),sh);vec3 c=g*warm;c=mix(c,g*vec3(.50,.44,.48),rim*.55);
 if(K>2.5&&K<3.5)c=mix(c,vec3(1.,.93,.70),smoothstep(.80,.97,lit)*.7);else if(K>1.5&&K<2.5)c+=vec3(.10,.07,.05)*smoothstep(.86,.97,lit);
 gl_FragColor=vec4(inScene(c,n),1.);}`;
const U={...girl.U,rq:{value:rq},dq:{value:dq},art:{value:null}},L=.0013,mat=(l,o={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:l?T.BackSide:T.DoubleSide,uniforms:{...U,line:{value:l}},...o});
const hairG=new T.Group();{const g=geo('h_');for(const l of[0,L]){const m=new T.Mesh(g,mat(l));m.frustumCulled=false;hairG.add(m)}}girl.group.add(hairG);
// ---- 服の絵（印・編み上げ・ポケット・マントの刺繍）を描く
const art=()=>{const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d'),cell=(i,j,f)=>{x.save();x.translate(i*512,j*512);f();x.restore()};
 x.lineJoin=x.lineCap='round';
 const mark=(X,Y,s,col)=>{x.save();x.translate(X,Y);x.scale(s,s);x.fillStyle=col;for(const m of[1,-1]){x.save();x.scale(m,1);x.beginPath();x.moveTo(10,62);x.bezierCurveTo(16,10,70,-50,176,-96);x.bezierCurveTo(172,-20,110,40,24,76);x.closePath();x.fill();x.beginPath();x.moveTo(4,92);x.bezierCurveTo(14,78,34,84,44,104);x.bezierCurveTo(30,122,14,122,4,150);x.closePath();x.fill();x.restore()}x.beginPath();x.moveTo(0,150);x.lineTo(-18,112);x.lineTo(0,78);x.lineTo(18,112);x.fill();x.restore()};
 const st=(w,col,d=[])=>{x.lineWidth=w;x.strokeStyle=col;x.setLineDash(d);x.stroke();x.setLineDash([])};
 cell(0,0,()=>mark(256,240,1.25,'#e7bd68'));
 cell(1,0,()=>{x.fillStyle='#4a4230';x.beginPath();x.moveTo(150,20);x.lineTo(362,20);x.lineTo(372,492);x.lineTo(140,492);x.fill();x.beginPath();x.moveTo(150,20);x.lineTo(140,492);x.moveTo(362,20);x.lineTo(372,492);st(9,'#2f281d');const n=5,y=i=>58+i*99;for(let i=0;i<n-1;i++){for(const m of[1,-1]){const a=256-m*128,b=256+m*128;x.beginPath();x.moveTo(a,y(i));x.lineTo(b,y(i+1));st(25,'#3a2a1e');st(17,'#b98a62')}}for(let i=0;i<n;i++)for(const m of[1,-1]){x.beginPath();x.arc(256+m*128,y(i),19,0,7);x.fillStyle='#3a2a1e';x.fill();x.beginPath();x.arc(256+m*128,y(i),13,0,7);st(7,'#d9aa55')}});
 cell(2,0,()=>{x.beginPath();x.moveTo(96,70);x.lineTo(430,70);x.lineTo(424,384);x.lineTo(262,462);x.lineTo(102,384);x.closePath();st(9,'#7d5b38');x.beginPath();x.moveTo(114,90);x.lineTo(412,90);x.lineTo(407,372);x.lineTo(262,441);x.lineTo(119,372);x.closePath();st(5,'#dcb887',[15,10]);x.beginPath();x.moveTo(98,124);x.lineTo(428,124);st(5,'#dcb887',[15,10]);});
 cell(3,0,()=>{x.beginPath();x.moveTo(256,0);x.lineTo(256,500);st(9,'#7d5b38');x.beginPath();x.moveTo(330,0);x.bezierCurveTo(330,300,320,380,262,440);st(5,'#dcb887',[15,10]);x.beginPath();x.moveTo(6,36);x.bezierCurveTo(40,120,20,170,0,210);st(7,'#7d5b38');x.beginPath();x.moveTo(506,36);x.bezierCurveTo(472,120,492,170,512,210);st(7,'#7d5b38')});
 cell(0,1,()=>{x.beginPath();x.moveTo(34,20);x.lineTo(34,300);x.bezierCurveTo(40,470,150,486,256,486);x.bezierCurveTo(362,486,472,470,478,300);x.lineTo(478,20);st(6,'#c79a6a',[17,11])});
 cell(1,1,()=>{const n=5,y=i=>56+i*100;for(let i=0;i<n-1;i++)for(const m of[1,-1]){x.beginPath();x.moveTo(256-m*120,y(i));x.lineTo(256+m*120,y(i+1));st(30,'#33211a');st(20,'#c49a72')}for(let i=0;i<n;i++)for(const m of[1,-1]){x.beginPath();x.arc(256+m*120,y(i),20,0,7);x.fillStyle='#33211a';x.fill();x.beginPath();x.arc(256+m*120,y(i),14,0,7);st(8,'#d9aa55')}});
 cell(0,2,()=>{for(let i=0;i<15;i++){const a=(i-7)/7,X=256+a*235,l=150+90*((i*7)%5)/4;x.beginPath();x.moveTo(X,0);x.bezierCurveTo(X+a*14,l*.5,X+a*30,l*.8,X+a*44,l+40);st(i%2?7:10,'#cfc4bf')}x.beginPath();x.moveTo(256,60);x.lineTo(256,512);st(6,'#cfc4bf');for(const y of[120,235,350,465]){x.beginPath();x.arc(256,y,13,0,7);x.fillStyle='#c9a25a';x.fill();st(4,'#8a6a3c')}});
 // cape 1024x1024: u across, v down
 x.save();x.translate(1024,1024);x.fillStyle='#2f5a49';x.fillRect(0,0,1024,1024);x.strokeStyle='#e0b25c';for(const[w,o]of[[9,22],[4,40]]){x.lineWidth=w;x.beginPath();x.moveTo(o,0);x.lineTo(o,1024-o);x.lineTo(1024-o,1024-o);x.lineTo(1024-o,0);x.stroke()}
 const curl=(X,Y,m,s)=>{x.save();x.translate(X,Y);x.scale(m*s,s);x.lineWidth=7;x.beginPath();x.moveTo(0,0);x.bezierCurveTo(60,-20,120,-90,210,-66);x.bezierCurveTo(270,-48,262,26,210,20);x.bezierCurveTo(176,14,186,-26,212,-20);x.moveTo(70,-34);x.bezierCurveTo(76,-96,120,-140,166,-128);x.bezierCurveTo(206,-116,196,-66,166,-74);x.moveTo(150,-76);x.bezierCurveTo(230,-130,300,-120,350,-52);x.bezierCurveTo(372,-10,330,14,314,-14);x.stroke();x.fillStyle='#e0b25c';for(const[a,b,r]of[[40,-44,-.9],[118,-106,-.5],[262,-108,.2],[330,-78,.8],[250,-4,1.2]]){x.save();x.translate(a,b);x.rotate(r);x.beginPath();x.ellipse(0,0,24,8,0,0,7);x.fill();x.restore()}x.restore()};
 curl(70,930,1,1);curl(954,930,-1,1);curl(560,944,1,.8);curl(464,944,-1,.8);mark(512,800,.62,'#e7bd68');x.restore();
 const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=8;return t};
U.art.value=art();
// ---- 服：からだの上の面。肩とひじの形の補正は、真下の肌から借りる
let full,bare;const wearG=new T.Group(),cg=geo('c_'),cref=take(Uint16Array,'c_ref'),cn_=cref.length,cdp=new T.BufferAttribute(new Float32Array(cn_*3),3),cdn=new T.BufferAttribute(new Float32Array(cn_*3),3),live=[];
cdp.setUsage(T.DynamicDrawUsage);cdn.setUsage(T.DynamicDrawUsage);cg.setAttribute('dp',cdp);cg.setAttribute('dn',cdn);for(let i=0;i<cn_;i++)if(cref[i]<girl.NS)live.push(i);
for(const l of[0,L]){const m=new T.Mesh(cg,mat(l,{defines:{SH:1}}));m.frustumCulled=false;wearG.add(m)}girl.group.add(wearG);
{const a=new T.BufferAttribute(f32(take(Uint8Array,'cov'),255),1);girl.body.setAttribute('cov',a);const I=girl.body.index.array,o=[];for(let i=0;i<I.length;i+=3)if(min(a.array[I[i]],a.array[I[i+1]],a.array[I[i+2]])<=.5)o.push(I[i],I[i+1],I[i+2]);full=girl.body.index;bare=new T.BufferAttribute(new full.array.constructor(o),1)}
let seen=-1;const borrow=()=>{if(girl.fix.n===seen)return;seen=girl.fix.n;const A=girl.DP.array,B=girl.DN.array,c=cdp.array,d=cdn.array;for(const i of live){const k=cref[i]*3,j=i*3;c[j]=A[k];c[j+1]=A[k+1];c[j+2]=A[k+2];d[j]=B[k];d[j+1]=B[k+1];d[j+2]=B[k+2]}cdp.needsUpdate=cdn.needsUpdate=true};
// ---- 下着：お尻の凹みをまっすぐ渡る布。色柄と帯の高さは塗りで決める
const briefG=new T.Group();if(P.b_pos){const g=geo('b_'),src=girl.fsBody,wf=src.slice(src.indexOf('vec3 wear('),src.indexOf('\nvoid main')),fb=girl.common+`uniform sampler2D word;uniform float rise,band,pat,trim,dressed;uniform vec3 c1,c2,c3;varying vec3 C;varying float K;
${wf}
void main(){vec3 n=normalize(N);bool bf=!gl_FrontFacing;if(bf&&line==0.)n=-n;float x=abs(P.x),y=P.y,z=P.z,bt=1.-smoothstep(-80.,75.,z),top=mix(868.,850.,bt)-26.*smoothstep(20.,185.,x)-max(rise,dressed*mix(22.,50.,bt)),bk=1.-smoothstep(-14.,26.,z),sx=clamp((x-7.)/185.,0.,1.);if(y<top||(dressed>.5&&(y>866.||(x>112.&&y>828.))))discard;
 float leg=935.-mix(53.*pow(sx,.72),53.*pow(sx,1.5),bk);leg=mix(leg,935.+13.*smoothstep(14.,44.,x)-66.*pow(clamp((x-30.)/162.,0.,1.),2.3),bk);
 if(line>0.){gl_FragColor=vec4(.11,.16,.155,1.);return;}float lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),rim=pow(1.-clamp(n.z,0.,1.),1.75);
 if(clay>.5){gl_FragColor=vec4(clayAt(n,vec3(.52,.56,.56),0.),1.);return;}
 vec3 g=wear(y,y-top,y-leg);vec3 k=g;g*=mix(.66,1.,sh);g=mix(g,g*.55,rim*.7);g=mix(g,k*.62,ln(y-top-band,1.)*step(.5,band));g=mix(g,k*.42,max(ln(y-top,1.6),ln(y-leg,1.5))*.8);if(bf)g*=.55;gl_FragColor=vec4(g,1.);}`;
 for(const l of[0,L*.8]){const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:vs,fragmentShader:fb,side:l?T.BackSide:T.DoubleSide,uniforms:{...U,line:{value:l}}}));m.frustumCulled=false;briefG.add(m)}
 girl.group.add(briefG);girl.body.setAttribute('cob',new T.BufferAttribute(f32(take(Uint8Array,'cob'),255),1));girl.U.cloth3.value=1}
// ---- 揺れもの
const head=girl.J.head,root=()=>girl.group.parent,q0=new T.Quaternion(),q1=new T.Quaternion(),a=V(),b=V(),c=V(),G=V(0,-9.8,0),O=V(),FM=new T.Matrix4();
const chain=(rest,o)=>{const n=rest.length,R=rest.map(p=>V(...p)),len=R.map((p,i)=>i?p.distanceTo(R[i-1]):0);return{n,R,len,p:R.map(p=>p.clone()),o:R.map(p=>p.clone()),q:R.map(()=>new T.Quaternion()),...o}};
const braid=chain(meta.braid,{k:1.15,drag:.972,stiff:i=>i<2?.30:i<4?.05:.012,bend:.93,r:.030,out:V(0,-.62,-.78)}),rib=meta.ribbon.map((r,i)=>chain(r,{k:3.4+i*.6,drag:.962,bend:.8,stiff:k=>k<2?.03:.004,r:.006}));
const gm=()=>{FM.copy(girl.group.matrixWorld);FM.elements[12]-=O.x;FM.elements[13]-=O.y;FM.elements[14]-=O.z;return FM},sides=meta.side.map(r=>chain(r,{k:.9,drag:.97,stiff:i=>[0,.30,.16,.09,.06][i],out:V(0,-1,0),bend:.96,r:.004,skip:1})),wp=(k,p,o)=>o.copy(p).sub(girl.J[k]).applyQuaternion(girl.rot[k]).add(girl.pos[k]).applyMatrix4(gm());
const col=[];// 当たり：線分と太さ
const a2=(x,y,t)=>x.clone().lerp(y,t);let dressed=true;const caps=()=>{const M=gm(),w=(k,x=0,y=0,z=0)=>V(girl.J[k].x+x,girl.J[k].y+y,girl.J[k].z+z).sub(girl.J[k]).applyQuaternion(girl.rot[k]).add(girl.pos[k]).applyMatrix4(M);col.length=0;
 const hc=w('head',0,.055,-.005);col.push([hc,hc,.108],[w('neck_01',0,-.02,0),w('head',0,0,0),.056],[w('upperarm_l',-.02,.012,-.01),w('upperarm_r',.02,.012,-.01),.060],[w('spine_03',-.055,.02,-.012),w('spine_01',-.045,0,-.008),.086],[w('spine_03',.055,.02,-.012),w('spine_01',.045,0,-.008),.086],[w('pelvis',-.06,-.02,-.02),w('pelvis',.06,-.02,-.02),.112],[w('upperarm_r'),w('lowerarm_r'),.048],[w('upperarm_l'),w('lowerarm_l'),.048],...(dressed?[[w('spine_03',-.052,.03,.062),w('spine_03',.052,.03,.062),.064],[w('spine_02',-.03,0,.03),w('spine_02',.03,0,.03),.075],[w('upperarm_r',-.01,.005,0),a2(w('upperarm_r'),w('lowerarm_r'),.42),.068],[w('upperarm_l',.01,.005,0),a2(w('upperarm_l'),w('lowerarm_l'),.42),.068]]:[]),[w('thigh_l',0,-.05,0),w('calf_l'),.080],[w('thigh_r',0,-.05,0),w('calf_r'),.080])};
const push=(p,r,skip=0)=>{for(let i=0;i<col.length;i++){if(skip>>i&1)continue;const[A,B,R]=col[i];a.copy(B).sub(A);const l=a.lengthSq(),t=l?max(0,min(1,b.copy(p).sub(A).dot(a)/l)):0;a.multiplyScalar(t).add(A);b.copy(p).sub(a);const d=b.length(),m=R+r;if(d<m&&d>1e-6)p.addScaledVector(b,(m-d)/d)}};
let time=0;const air=V(),gust=(i,s)=>1+.42*sin(time*1.6-i*.28+s)+.14*sin(time*3.3-i*.5+s*2.);
// 鎖の計算。根元から順に長さを合わせるだけだと毛先に勢いがたまって跳ねるので、隣どうしで半分ずつ直し、となりの速さにならす
const step=(ch,pos,quat,h,wind,sd)=>{const{n,p,o,len,k,drag,stiff,q,r}=ch,d=drag**(h*120),vl=ch.v||(ch.v=p.map(()=>V())),wl=wind.length();
 vl[0].copy(pos).sub(p[0]);if(vl[0].length()>.2)vl[0].set(0,0,0);for(let i=1;i<n;i++){vl[i].copy(p[i]).sub(o[i]);const v=vl[i].length();if(v>.12)vl[i].multiplyScalar(.12/v)}
 for(let i=1;i<n;i++){a.copy(vl[i-1]);if(i<n-1)a.add(vl[i+1]).multiplyScalar(.5);vl[i].lerp(a,min(1,.17*h*120))}
 p[0].copy(pos);o[0].copy(pos);q[0].copy(quat);
 for(let i=1;i<n;i++){o[i].copy(p[i]);air.copy(wind).multiplyScalar(gust(i,sd));air.y+=wl*.14*sin(time*2.3-i*.45+sd);air.x+=wl*.16*sin(time*1.3-i*.30+sd);air.z+=wl*.24*sin(time*1.7-i*.35+sd*1.7);
  p[i].addScaledVector(vl[i],d).addScaledVector(c.copy(G).addScaledVector(air.addScaledVector(vl[i],-1/h),k),h*h)}
 for(let i=1;i<n;i++){const s=stiff(i);if(s){if(ch.out&&i<4)c.copy(ch.out).multiplyScalar(len[i]).applyQuaternion(q[0]);else c.copy(p[i-1]).sub(p[max(0,i-2)]).setLength(len[i]);c.add(p[i-1]);p[i].lerp(c,min(1,s*h*120))}}
 for(let it=0;it<7;it++){for(let i=1;i<n;i++){c.copy(p[i]).sub(p[i-1]);const l=c.length()||1,e=(l-len[i])/l;if(i===1)p[i].addScaledVector(c,-e);else{p[i].addScaledVector(c,-e*.58);p[i-1].addScaledVector(c,e*.42)}
   if(i>1){c.copy(p[i]).sub(p[i-2]);const l2=c.length()||1,m=(len[i]+len[i-1])*(ch.bend||.9);if(l2<m){const e2=(l2-m)/l2*.35;p[i].addScaledVector(c,-e2*.6);if(i>2)p[i-2].addScaledVector(c,e2*.4)}}}
  if(it%3===0)for(let i=1;i<n;i++)push(p[i],r,ch.skip??(i<3?7:0))}
 for(let i=1;i<n;i++){c.copy(p[i]).sub(p[i-1]);const l=c.length()||1;c.multiplyScalar(len[i]/l-1);for(let j=i;j<n;j++){p[j].add(c);o[j].add(c)}}
 for(let i=1;i<n;i++){c.copy(p[min(i+1,n-1)]).sub(p[i-1]).normalize();a.set(0,-1,0).applyQuaternion(q[i-1]);q[i].setFromUnitVectors(a,c).multiply(q[i-1])}
 c.copy(p[1]).sub(p[0]).normalize();a.set(0,-1,0).applyQuaternion(quat);q0.setFromUnitVectors(a,c);q0.slerp(q1.identity(),.5);q[0].copy(q0).multiply(quat)};
const inv=new T.Matrix4(),iq=new T.Quaternion(),t=V(),u=V(),qq=new T.Quaternion();
// 表示の前に細かい震えだけをならす
const calm=(ch,k)=>{const s=ch.s||(ch.s=ch.p.map(p=>p.clone()));s[0].copy(ch.p[0]);for(let i=1;i<ch.n;i++){if(k>=1)s[i].copy(ch.p[i]);else{s[i].lerp(ch.p[i],1-(1-k)*min(1,i/4));c.copy(s[i]).sub(s[i-1]);s[i].copy(s[i-1]).addScaledVector(c,ch.len[i]/(c.length()||1))}}
 for(let i=1;i<ch.n;i++){c.copy(s[min(i+1,ch.n-1)]).sub(s[i-1]).normalize();a.set(0,-1,0).applyQuaternion(ch.q[i-1]);ch.q[i].setFromUnitVectors(a,c).multiply(ch.q[i-1])}};
const write=(ch,at)=>{for(let i=0;i<ch.n;i++){const r=xr[at+i].copy(iq).multiply(ch.q[i]);u.copy(ch.s[i]).applyMatrix4(inv);t.copy(u).sub(a.copy(ch.R[i]).applyQuaternion(r)).multiplyScalar(.5);qq.set(t.x,t.y,t.z,0).multiply(r);xd[at+i].set(qq.x,qq.y,qq.z,qq.w)}};
const rqw=new T.Quaternion();
// ---- マント：扇形の布を粗い格子で揺らし、細かい面に張り直す
const capeG=new T.Group();wearG.add(capeG);
const cape=(()=>{const A=meta.cape,nu=A.p.length,nv=13,LEN=.53,R0=.19,AN=1.90,n=nu*nv,p=[],o=[],id=(i,k)=>i*nv+k,fl=(i,k)=>{const r=R0+LEN*k/(nv-1)*(1-.10*Math.abs(i/(nu-1)*2-1)**2),a=(i/(nu-1)-.5)*AN;return[r*sin(a),r*cos(a)]};
 for(let i=0;i<n;i++){p.push(V());o.push(V())}const L_=[];const add=(a,b,k)=>{const[i,j]=[Math.floor(a/nv),a%nv],[u,v]=[Math.floor(b/nv),b%nv],x=fl(i,j),y=fl(u,v);L_.push([a,b,Math.hypot(x[0]-y[0],x[1]-y[1]),k])};
 for(let i=0;i<nu;i++)for(let k=0;k<nv;k++){if(k<nv-1)add(id(i,k),id(i,k+1),1);if(i<nu-1)add(id(i,k),id(i+1,k),1);if(i<nu-1&&k<nv-1){add(id(i,k),id(i+1,k+1),.5);add(id(i+1,k),id(i,k+1),.5)}if(k<nv-2)add(id(i,k),id(i,k+2),.30);if(i<nu-2)add(id(i,k),id(i+2,k),i<5||i>nu-7?.39:.30)}
 const S=3,mu=(nu-1)*S+1,mv=(nv-1)*S+1,m=mu*mv,pos=new Float32Array(m*6),nor=new Float32Array(m*6),uv=new Float32Array(m*6),colr=new Float32Array(m*6),kd=new Float32Array(m*2),ix=[];
 for(let i=0;i<mu;i++)for(let k=0;k<mv;k++){const a=i*mv+k;for(const s of[0,1]){const b=a+s*m;uv.set([.5+.5*i/(mu-1),.5*(1-k/(mv-1)),s?1:0],b*3);colr.set(s?[.185,.353,.286]:[.135,.27,.215],b*3)}if(i<mu-1&&k<mv-1){const b=a+mv;ix.push(a,b,a+1,b,b+1,a+1,a+m,a+1+m,b+m,b+m,a+1+m,b+1+m)}}
 const edge=[];for(let i=0;i<mu;i++)edge.push(i*mv+mv-1);for(let k=mv-2;k>=0;k--)edge.push((mu-1)*mv+k);for(let i=mu-2;i>=0;i--)edge.push(i*mv);for(let k=1;k<mv;k++)edge.push(k);for(let e=0;e<edge.length-1;e++){const a=edge[e],b=edge[e+1];ix.push(a,a+m,b,b,a+m,b+m)}
 const g=new T.BufferGeometry(),pa=new T.BufferAttribute(pos,3),na=new T.BufferAttribute(nor,3);pa.setUsage(T.DynamicDrawUsage);na.setUsage(T.DynamicDrawUsage);g.setAttribute('position',pa);g.setAttribute('normal',na);g.setAttribute('a',new T.BufferAttribute(uv,3));g.setAttribute('col',new T.BufferAttribute(colr,3));g.setAttribute('kd',new T.BufferAttribute(kd,1));g.setIndex(ix);
 const v2='attribute vec3 a,col;attribute float kd;uniform float line;varying vec3 N,P,A,W,C;varying vec2 U;varying float K;void main(){A=a;C=col;K=kd;P=vec3(0.);W=normal;N=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);if(line>0.)m.xyz+=N*line;gl_Position=projectionMatrix*m;}';
 for(const l of[0,L]){const o_=new T.Mesh(g,new T.ShaderMaterial({vertexShader:v2,fragmentShader:fs,side:l?T.BackSide:T.DoubleSide,uniforms:{...U,line:{value:l}}}));o_.frustumCulled=false;capeG.add(o_)}
 const R_=A.p.map(x=>V(...x)),pin=(i,out)=>{out.set(0,0,0);for(let k=0;k<4;k++){const w=A.w[i][k];if(!w)continue;const nm=girl.names[A.i[i][k]];out.addScaledVector(a.copy(R_[i]).sub(girl.J[nm]).applyQuaternion(girl.rot[nm]).add(girl.pos[nm]),w)}return out.applyMatrix4(gm())};
 let fresh_=true;const fw=V(),uw=V(),c0=V(),NM=p.map(()=>V()),d_=V(),e1=V(),e2=V(),nn=V(),vr=V(),wd=V(),P0=Array.from({length:nu},()=>V());
 return{reset(){fresh_=true},begin(){for(let i=0;i<nu;i++)pin(i,P0[i]);fw.set(0,0,1).applyQuaternion(girl.rot.spine_03).applyQuaternion(rqw);uw.set(0,1,0).applyQuaternion(girl.rot.spine_03).applyQuaternion(rqw);c0.set(0,1.25,.005).sub(girl.J.spine_03).applyQuaternion(girl.rot.spine_03).add(girl.pos.spine_03).applyMatrix4(gm());if(fresh_){const q=girl.rot.spine_03;for(let i=0;i<nu;i++)for(let k=0;k<nv;k++){d_.set(-.25*(i/(nu-1)-.3),-.72,-.55+.25*i/(nu-1)).normalize().applyQuaternion(rqw);p[id(i,k)].copy(P0[i]).addScaledVector(d_,LEN*k/(nv-1));o[id(i,k)].copy(p[id(i,k)])}fresh_=false}},
  step(h){const dr=.988**(h*120);for(let i=0;i<nu;i++){p[id(i,0)].copy(P0[i]);o[id(i,0)].copy(P0[i])}
   for(let i=0;i<nu;i++)for(let k=1;k<nv;k++){const j=id(i,k),q=p[j];vr.copy(q).sub(o[j]);const sp=vr.length();if(sp>.12)vr.multiplyScalar(.12/sp);o[j].copy(q);
    e1.copy(p[id(min(i+1,nu-1),k)]).sub(p[id(max(i-1,0),k)]);e2.copy(p[id(i,min(k+1,nv-1))]).sub(p[id(i,k-1)]);nn.crossVectors(e1,e2).normalize();NM[j].copy(nn);
    const wl=api.wind.length(),g1=1+.26*sin(time*1.9+i*.25-k*.30)+.12*sin(time*4.1-i*.4+k*.25);wd.copy(api.wind).multiplyScalar(g1);wd.y+=wl*(.20+.16*sin(time*2.6+i*.40-k*.45));wd.z+=wl*.16*sin(time*2.2-i*.35-k*.40);wd.addScaledVector(vr,-1/h);
    // はためき：根元から裾へ走る波
    const f=wd.dot(nn)*4.4+wl*(k/nv)*3.4*sin(time*(5.5+wl*.75)-k*.85+i*.42);q.addScaledVector(vr,dr).addScaledVector(nn,f*h*h).addScaledVector(wd,1.3*h*h);q.addScaledVector(G,h*h);if(k>1){const z=d_.copy(q).sub(c0).dot(fw);if(z>0)q.addScaledVector(fw,-min(z,.25)*160*h*h-z*.02);const y=d_.dot(uw)-.085;if(k>2&&y>0){q.addScaledVector(uw,-min(y,.3)*260*h*h-y*.05)}/* 頭にかぶさらない */}}
   for(let it=0;it<5;it++){for(const[x,y,l,s]of L_){const A_=p[x],B_=p[y],fx=x%nv===0,fy=y%nv===0;if(fx&&fy)continue;d_.copy(B_).sub(A_);const ln=d_.length()||1e-6;let c=(ln-l)/ln*s;if(s<.4&&ln>l)c*=.15;if(fx)B_.addScaledVector(d_,-c);else if(fy)A_.addScaledVector(d_,c);else{A_.addScaledVector(d_,c*.5);B_.addScaledVector(d_,-c*.5)}}
    if(it%2===0)for(let i=0;i<nu;i++)for(let k=1;k<nv;k++)push(p[id(i,k)],.022,k<3?1:0)}},
  hold(ch){for(let i=2;i<ch.n;i++){const q=ch.p[i];let W=0;nn.set(0,0,0);e1.set(0,0,0);for(let j=0;j<n;j++){const d=p[j].distanceToSquared(q);if(d>.0256)continue;const g=Math.exp(-d/.0022);W+=g;e1.addScaledVector(p[j],g);nn.addScaledVector(NM[j],-g)}if(W<.02)continue;e1.divideScalar(W);nn.normalize();const e=.038-d_.copy(q).sub(e1).dot(nn);if(e>0){const s=min(e,.03)*.30*min(1,W*3);q.addScaledVector(nn,s);ch.o[i].addScaledVector(nn,s);const vn=d_.copy(q).sub(ch.o[i]).dot(nn);if(vn<0)ch.o[i].addScaledVector(nn,vn*.8)}}},
  write(inv){const cr=(a,b,c_,d,t)=>.5*(2*b+(c_-a)*t+(2*a-5*b+4*c_-d)*t*t+(3*b-a-3*c_+d)*t*t*t),T1=[];for(const k of['x','y','z']){const M_=new Float32Array(nu*mv);for(let i=0;i<nu;i++)for(let j=0;j<mv;j++){const k0=min(nv-2,Math.floor(j/S)),t_=j/S-k0,g_=q_=>p[id(i,max(0,min(nv-1,q_)))][k];M_[i*mv+j]=cr(g_(k0-1),g_(k0),g_(k0+1),g_(k0+2),t_)}T1.push(M_)}
   for(let i=0;i<mu;i++){const i0=min(nu-2,Math.floor(i/S)),t_=i/S-i0,c_=q_=>max(0,min(nu-1,q_))*mv;const A0=c_(i0-1),A1=c_(i0),A2=c_(i0+1),A3=c_(i0+2);for(let j=0;j<mv;j++){e1.set(cr(T1[0][A0+j],T1[0][A1+j],T1[0][A2+j],T1[0][A3+j],t_),cr(T1[1][A0+j],T1[1][A1+j],T1[1][A2+j],T1[1][A3+j],t_),cr(T1[2][A0+j],T1[2][A1+j],T1[2][A2+j],T1[2][A3+j],t_)).applyMatrix4(inv);const q_=(i*mv+j)*3;pos[q_]=e1.x;pos[q_+1]=e1.y;pos[q_+2]=e1.z}}
   const G_=(i,j,o_)=>{const q_=(i*mv+j)*3;return o_.set(pos[q_],pos[q_+1],pos[q_+2])};
   for(let i=0;i<mu;i++)for(let j=0;j<mv;j++){G_(min(i+1,mu-1),j,e1).sub(G_(max(i-1,0),j,d_));G_(i,min(j+1,mv-1),e2).sub(G_(i,max(j-1,0),d_));nn.crossVectors(e1,e2).normalize();const q_=(i*mv+j)*3,r_=q_+m*3;nor[q_]=nn.x;nor[q_+1]=nn.y;nor[q_+2]=nn.z;nor[r_]=-nn.x;nor[r_+1]=-nn.y;nor[r_+2]=-nn.z}
   for(let q_=0;q_<m*3;q_++){const c0=pos[q_];pos[q_]=c0+nor[q_]*.0013;pos[q_+m*3]=c0-nor[q_]*.0013}pa.needsUpdate=na.needsUpdate=true}}})();

// ---- 腰の帯：骨盤についていき、かがむと前を支点に後ろが下がって背中から離れる
const WP=V(...meta.waist),wx=V(1,0,0),waist=()=>{const P_=girl.rot.pelvis,at=WB;q1.copy(P_).invert();let hip=0;for(const s of['l','r']){a.copy(girl.J['calf_'+s]).sub(girl.J['thigh_'+s]).normalize().applyQuaternion(girl.rot['thigh_'+s]).applyQuaternion(q1);hip+=max(0,Math.atan2(a.z,-a.y))/2}
 b.set(0,1,0).applyQuaternion(girl.rot.spine_03).applyQuaternion(q1);const sp=max(0,Math.atan2(b.z,b.y)),g=min(1,max(0,hip*.42+sp*.55-.16));girl.U.gap.value=g;q0.setFromAxisAngle(wx,-g*.13);const r=xr[at].copy(P_).multiply(q0);u.copy(WP);u.z-=g*.046;u.sub(girl.J.pelvis).applyQuaternion(P_).add(girl.pos.pelvis);t.copy(u).sub(a.copy(WP).applyQuaternion(r)).multiplyScalar(.5);qq.set(t.x,t.y,t.z,0).multiply(r);xd[at].set(qq.x,qq.y,qq.z,qq.w)};
const wq=V(),hq=new T.Quaternion(),bp=V();let fresh=true;
const api={hairG,U,wind:V(-3,0,0),G,O,wearG,briefG,vs,fs,N,
 update(dt){const r=root();r.updateMatrixWorld(true);r.matrixWorld.decompose(bp,rqw,wq);hq.copy(rqw).multiply(girl.rot.head);caps();waist();if(dressed){borrow();cape.begin()}
  const settle=dt<=0||fresh;if(fresh){cape.reset();cape.begin()}const n=fresh?90:settle?16:max(1,min(6,Math.round(dt*120))),h=settle?1/120:dt/n;
  if(fresh){for(const ch of[braid,...rib,...sides])ch.R.forEach((p,i)=>{wp('head',p,ch.p[i]);ch.o[i].copy(ch.p[i])});fresh=false}
  for(let i=0;i<n;i++){time+=h;const A=wp('head',braid.R[0],V());step(braid,A,hq,h,api.wind,0);sides.forEach((c_,k)=>step(c_,wp('head',c_.R[0],V()),hq,h,api.wind,7+k*2));
   const e=braid.n-1,f=.44/.5*(NC-1),j=Math.floor(f),w=f-j,an=V().lerpVectors(braid.p[j],braid.p[min(j+1,e)],w);rib.forEach((c_,k)=>{const o=V(...meta.ribbon[k][0]).sub(V(meta.braid[0][0],meta.braid[0][1]-.44,meta.braid[0][2])).applyQuaternion(braid.q[j]).add(an);step(c_,o,braid.q[j],h,api.wind,3+k*2)});if(dressed){cape.step(h);if(hairG.visible)cape.hold(braid)}}
  inv.copy(gm()).invert();iq.copy(rqw).invert();const kc=settle?1:1-Math.exp(-dt*26);calm(braid,kc);{const e=.44/.5*(NC-1),j=Math.floor(e),w=e-j,ba=V().lerpVectors(braid.p[j],braid.p[j+1],w),bs=V().lerpVectors(braid.s[j],braid.s[j+1],w).sub(ba);for(const r_ of rib){calm(r_,kc);for(const x of r_.s)x.add(bs);r_.back=bs}}write(braid,0);sides.forEach((c_,k)=>{calm(c_,kc);write(c_,NC+NR*2+k*ND)});rib.forEach((c_,k)=>{write(c_,NC+k*NR);for(const x of c_.s)x.sub(c_.back)});if(dressed)cape.write(inv)},
 on:true,wear(on){dressed=api.on=on;wearG.visible=on;girl.U.dressed.value=+on;girl.body.setIndex(on?bare:full);if(on){seen=-1;cape.reset()}},capeG,hair(on){hairG.visible=on},
 lift:.0255,
 reset(){fresh=true;cape.reset()}};api.wear(true);
return api}
