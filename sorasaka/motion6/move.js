// 立つ・歩く・滑る・曲がる・跳ぶ。数コマの姿勢（キー）をなめらかにつなぎ、手足は行き先から逆算する
// 向き：体の正面 +Z、上 +Y、板で進む向き +X（左足が前）。歩きは +Z へ。長さは m、角度は rad
import * as T from '../three.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,sqrt,PI:pi,max,min,abs,floor}=Math;
const E=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const sub=(a,b)=>a.clone().sub(b),rv=(q,v)=>v.clone().applyQuaternion(q),sm=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
const frame=(dir,pole)=>{const y=dir.clone().normalize(),z=pole.clone().addScaledVector(y,-y.dot(pole));if(z.lengthSq()<1e-6)z.set(0,0,1);z.normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z))};
// ---- 姿勢の項目
const BASE={
 hip:[0,0,0],      // 腰の位置（立ち姿から）
 pel:[.04,0,0],    // 骨盤の 前傾・向き・傾き（＋で左が上がる）
 che:[.0,0,0],     // 胸
 hea:[.02,0,0],    // 頭
 fL:[.07,0,0,0,0], // 左足の 横・高さ・前後・向き・かかと上げ
 fR:[-.07,0,0,0,0],
 kn:[0,0],         // ひざの向き（足先から、左・右）
 aL:[.16,-.93,.02],// 左手：肩から見た向き×伸び（1で伸びきり）。胸の向きに合わせて回る
 aR:[-.16,-.93,.02],
 eL:[.5,-.1,-1],   // ひじの向く側
 eR:[-.5,-.1,-1],
 gR:[0,-.03,.09,.19], // 右手で板をつかむ：強さ0〜1と位置
 tR:[0,-.168,1.42,.07], // 右手を頭へ：強さと、頭から見た位置（立ち姿の座標）
 wL:[0,0,0],       // 手首の 反り・横・ひねり
 wR:[0,0,0],
 fin:[.35,.35,.1], // 指の曲げ 左・右、開き
 root:[0,0,0,0]};  // 全体の 横倒し（＋でつま先側）・向き・鼻先上げ・高さ
const KEYS=Object.keys(BASE),SIZE=KEYS.reduce((n,k)=>n+BASE[k].length,0),AT={};{let i=0;for(const k of KEYS){AT[k]=i;i+=BASE[k].length}}
const vec=(...ps)=>{const o=new Float64Array(SIZE);for(const k of KEYS){let v=BASE[k];for(const p of ps)if(p[k])v=p[k];o.set(v,AT[k])}return o};
const part=(v,k)=>v.subarray(AT[k],AT[k]+BASE[k].length);
// 時間つきのキーを輪にして補間。m は速さの残し方（1で流れ、0でピタッと止まる）
const loop=(dur,base,list)=>{const K=list.map(([t,p,m=1])=>({t,v:vec(base,p),m})),n=K.length;
 K.forEach((k,i)=>{const a=K[(i+n-1)%n],b=K[(i+1)%n];let d=(b.t-a.t);if(d<=0)d+=dur;if(n<3)d=dur;k.d=new Float64Array(SIZE);for(let j=0;j<SIZE;j++){const l=(k.v[j]-a.v[j]),r=(b.v[j]-k.v[j]);k.d[j]=l*r<=0?0:(b.v[j]-a.v[j])/d*k.m}});
 return t=>{t=((t%dur)+dur)%dur;let i=n-1;for(let q=0;q<n;q++)if(K[q].t<=t)i=q;if(t<K[0].t)i=n-1;const a=K[i],b=K[(i+1)%n];let h=b.t-a.t;if(h<=0)h+=dur;let u=t-a.t;if(u<0)u+=dur;u/=h;const u2=u*u,u3=u2*u,o=new Float64Array(SIZE);
  for(let j=0;j<SIZE;j++)o[j]=(2*u3-3*u2+1)*a.v[j]+(u3-2*u2+u)*h*a.d[j]+(3*u2-2*u3)*b.v[j]+(u3-u2)*h*b.d[j];return o}};
// 頭と腕は少し遅れてついてくる
const LAG={aL:.07,aR:.10,wL:.16,wR:.18,fin:.14,eL:.05,eR:.05,che:-.05,hea:-.10};
const lag=(f,t,k=1)=>{const o=f(t);for(const n in LAG){const v=f(t-LAG[n]*k);o.set(part(v,n),AT[n])}return o};
// ---- 立つ：右足に体重、左ひざをゆるめる。途中で髪を耳にかける
const S0={hip:[-.062,-.016,0],pel:[.08,-.14,-.14],che:[-.06,.12,.095],hea:[.05,.18,-.12],fL:[.125,0,.10,.50,.0],fR:[-.045,0,-.01,-.14,0],kn:[-.50,.06],aL:[.10,-.95,.03],aR:[-.20,-.93,.05],eL:[.25,0,-1],eR:[-.35,0,-1],wL:[-.10,.05,.25],wR:[-.14,.05,.25],fin:[.30,.34,.02]};
const S1={...S0,hip:[-.068,-.021,.004],che:[-.075,.15,.105],hea:[.02,.30,-.15],aL:[.11,-.94,.07]};
const HAIR={...S0,hip:[-.068,-.018,.0],che:[-.05,.02,.12],hea:[.12,-.10,.15],aR:[-.55,.05,.40],eR:[-.75,-.65,.45],tR:[1,-.132,1.420,.055],wR:[0,0,1.2],fin:[.3,.34,.03]};
const stand=loop(7,S0,[[0,{}],[1.7,S1],[2.9,S0],[3.7,HAIR,.3],[4.5,{...HAIR,tR:[1,-.130,1.415,.018],wR:[.22,.05,1.15],hea:[.13,-.15,.16]},.3],[5.5,{...S0,hea:[.03,.05,-.04]}]]);
// ---- 歩く：足は一本の線に近く、腰は左右に揺れて胸と逆に回る。弾みは控えめ
export const WALK=1.06,STEP=.60;
const walkAt=t=>{const u=((t/WALK)%1+1)%1,o=vec({});const set=(k,...a)=>o.set(a,AT[k]);
 const foot=p=>{p=(p%1+1)%1;const st=.58,half=STEP/2*st*2;if(p<st){const q=p/st,z=half-2*half*q;const pit=q<.16?-.34*(1-sm(q/.16)):q>.56?1.02*sm((q-.56)/.44)**1.15:0;return[z,0,pit]}
  const q=(p-st)/(1-st),e=q*q*(3-2*q)*.72+q*.28,z=-half+2*half*e;return[z,.075*sin(pi*min(1,q*1.05))**1.2*(1-.45*q),1.02*(1-sm(q/.62))-.34*sm((q-.55)/.45)]};
 const A=foot(u),B=foot(u+.5),w=2*pi*u; // u=0 左足の着地
 const sway=sin(w-.15),turn=cos(w+.12);
 set('hip',.030*sway,-.030-.011*cos(2*w-.5),.012*sin(2*w));set('pel',.085,-.19*turn,.115*sway);set('che',-.055+.012*cos(2*w),.15*turn,-.075*sway);set('hea',.015+.012*cos(2*w-.9),.03*turn,.035*sin(w-.5));
 set('fL',.022,A[1],A[0],.10,A[2]);set('fR',-.022,B[1],B[0],-.10,B[2]);set('kn',-.06,.06);
 const sw=cos(w+pi+.28),sr=-cos(w+pi+.28); // 左腕は右足と
 set('aL',.125-.03*sw,-.93-.02*abs(sw),.05+.34*sw);set('aR',-.125+.03*sr,-.93-.02*abs(sr),.05+.34*sr);set('eL',.30,0,-1);set('eR',-.30,0,-1);
 const d=cos(w+pi-.55);set('wL',-.10+.20*d,.04,.3);set('wR',-.10-.20*d,.04,.3);set('fin',.28,.28,.02);return o};
// ---- 滑る：ひざをゆるめ、胸と目線は進む向き。前の手は軽く前へ、後ろの手はうしろへ流す
const R0={hip:[-.01,-.115,-.055],pel:[.20,.42,-.03],che:[.16,.66,-.02],hea:[.04,1.22,.03],fL:[.235,0,.01,.66,0],fR:[-.225,0,-.02,.10,0],kn:[-.10,.22],aL:[.52,-.66,.34],aR:[-.62,-.58,-.26],eL:[.3,-.7,-.8],eR:[-.3,-.3,-1],wL:[-.20,.05,.1],wR:[-.18,.05,.1],fin:[.22,.28,.10]};
const glide=loop(4.4,R0,[[0,{}],[1.1,{hip:[.02,-.185,-.03],pel:[.28,.46,-.07],che:[.26,.78,-.07],hea:[.06,1.25,.05],aL:[.66,-.45,.40],aR:[-.74,-.30,-.36],root:[.085,.06,0,0]}],[2.2,{hip:[-.03,-.075,-.055],che:[.08,.58,.02],aL:[.44,-.76,.26],aR:[-.50,-.74,-.18]}],[3.3,{hip:[-.03,-.165,-.095],pel:[.22,.30,.04],che:[.20,.42,.06],hea:[.03,1.10,.0],aL:[.74,-.30,.46],aR:[-.46,-.60,.18],root:[-.085,-.06,0,0]}]]);
// ---- 曲がる：つま先側＝低く沈んで前の手を路面へ、後ろの腕は高く／かかと側＝腰を落として体を開く
const TOE={hip:[.03,-.40,-.10],pel:[.72,.62,-.16],che:[.98,1.02,-.22],hea:[.10,1.45,.02],fL:[.29,0,.02,.80,0],fR:[-.25,0,-.03,.22,.34],kn:[-.05,.30],aL:[.42,-.86,.28],aR:[-.80,.42,-.38],eL:[.5,.2,-1],eR:[-.2,-.9,-.5],wL:[-.35,0,0],wR:[-.10,.1,0],fin:[.16,.20,.20],root:[.40,.20,.03,0]};
const HEEL={hip:[.0,-.37,-.25],pel:[.44,.42,.12],che:[.50,.30,.16],hea:[.08,1.10,.04],fL:[.29,0,.02,.78,0],fR:[-.25,0,-.03,.34,.30],kn:[-.04,.42],aL:[.88,-.34,.30],aR:[-.66,-.44,.34],eL:[.1,-.8,-.7],eR:[-.5,-.5,-.8],wL:[-.22,.05,.1],wR:[-.25,0,.1],fin:[.16,.20,.20],root:[-.36,-.18,.02,0]};
const UP={...R0,hip:[0,-.07,-.05],che:[.10,.60,0],aL:[.70,-.46,.30],aR:[-.76,-.42,-.10],root:[0,0,-.02,0]};
const carve=loop(5.4,R0,[[0,UP],[.85,{...TOE,hip:[.03,-.34,-.10],root:[.32,.14,.02,0]}],[1.55,TOE,.5],[2.05,{...TOE,hip:[.03,-.37,-.10],root:[.34,.22,.03,0]}],[2.75,{...UP,root:[0,.05,0,0]}],[3.5,{...HEEL,hip:[-.03,-.30,-.24],root:[-.29,-.12,0,0]}],[4.2,HEEL,.5],[4.65,{...HEEL,hip:[-.03,-.33,-.25],root:[-.30,-.20,0,0]}]]);
// ---- 跳ぶ：ためる→伸び上がる→ひざを抱えて板をつかみ、後ろの腕を高く→伸ばして受ける
const COIL={hip:[-.06,-.47,-.16],pel:[.66,.42,.02],che:[.98,.50,.0],hea:[.16,1.12,.02],fL:[.24,0,.01,.50,0],fR:[-.24,0,-.02,.10,.20],kn:[-.04,.36],aL:[.40,-.74,-.46],aR:[-.42,-.72,-.52],eL:[.6,.2,-1],eR:[-.6,.2,-1],wL:[.2,0,0],wR:[.2,0,0],fin:[.4,.4,.05]};
const POP={hip:[-.07,.015,-.02],pel:[.04,.50,-.06],che:[-.16,.66,-.10],hea:[-.10,1.10,-.04],fL:[.22,.07,.01,.55,.25],fR:[-.24,0,-.02,.15,.72],kn:[0,.1],aL:[.66,.66,.30],aR:[-.64,.56,.22],eL:[.5,-.6,-.6],eR:[-.5,-.6,-.6],wL:[-.3,0,0],wR:[-.3,0,0],fin:[.15,.15,.22],root:[0,0,.34,.13]};
const TUCK={hip:[-.08,-.565,-.08],pel:[.74,.28,.22],che:[1.20,.14,.54],hea:[.10,1.02,.10],fL:[.23,0,.01,.62,0],fR:[-.24,0,-.02,.20,0],kn:[-.02,.40],aL:[.80,.58,-.14],aR:[-.62,-.66,.34],eL:[.1,-.8,-.7],eR:[-.9,.1,-.5],gR:[1,-.03,.09,.185],wL:[-.16,.05,0],wR:[.1,0,0],fin:[.16,.62,.18],root:[-.22,.55,.06,.86]};
const REACH={hip:[-.01,-.10,-.06],pel:[.16,.44,0],che:[.14,.58,0],hea:[.24,1.10,0],fL:[.25,0,.01,.60,0],fR:[-.25,0,-.02,.10,0],kn:[0,.1],aL:[.82,.22,.26],aR:[-.84,.20,-.06],eL:[.2,-.8,-.6],eR:[-.2,-.8,-.6],wL:[-.35,0,0],wR:[-.35,0,0],fin:[.12,.12,.25],root:[.0,.06,-.05,.24]};
const ABSORB={hip:[-.02,-.44,-.18],pel:[.60,.40,0],che:[.82,.52,.02],hea:[.05,1.15,.02],fL:[.25,0,.01,.58,0],fR:[-.25,0,-.02,.18,.16],kn:[-.05,.40],aL:[.72,-.44,.42],aR:[-.84,-.20,-.24],eL:[.2,-.5,-.9],eR:[-.1,-.6,-.9],wL:[-.45,0,0],wR:[-.4,0,0],fin:[.12,.16,.28],root:[0,0,0,0]};
const jump=loop(4.0,R0,[[0,R0],[.72,COIL,.3],[.90,{...COIL,hip:[-.06,-.49,-.16]},.3],[1.01,{...POP,hip:[-.065,-.20,-.09],pel:[.34,.46,-.02],che:[.40,.60,-.05],fL:[.24,0,.01,.52,0],fR:[-.24,0,-.02,.12,.35],aL:[.82,-.42,.30],aR:[-.82,-.40,.20],root:[0,0,.06,0]},1],[1.14,POP,1],[1.38,{...TUCK,hip:[-.05,-.36,-.10],gR:[.55,-.05,.16,.24],che:[.72,.30,.20],root:[-.10,.30,.20,.66]},1],[1.72,TUCK,.35],[2.02,{...TUCK,root:[-.20,.58,-.02,.74],aL:[.70,.66,-.24]},.6],[2.17,{...TUCK,hip:[-.05,-.36,-.08],pel:[.50,.36,.10],che:[.72,.38,.26],gR:[.25,-.05,.16,.22],aL:[.78,.48,.02],aR:[-.82,-.40,.20],root:[-.12,.34,-.04,0]},1],[2.32,REACH,1],[2.46,{...REACH,hip:[-.01,-.15,-.08],root:[0,0,0,0]},1],[2.68,ABSORB,.3],[3.25,{...R0,hip:[0,-.06,-.05],che:[.06,.60,0]}]]);
const air=t=>{t=((t%4)+4)%4;const a=1.06,b=2.46;if(t<a||t>b)return 0;const u=(t-a)/(b-a);return 4*u*(1-u)}; // 高さは放物線で
const jumpAt=t=>{const o=lag(jump,t,.7);const h=air(t);o[AT.root+3]=.92*h;return o};
// ---- 動きの一覧。speed は足元の流れ（m/s）
const mix=(a,b,k)=>{const o=new Float64Array(SIZE);for(let i=0;i<SIZE;i++)o[i]=a[i]+(b[i]-a[i])*k;return o};
const SEQ=[[glide,4.4,t=>lag(glide,t)],[carve,5.4,t=>lag(carve,t)],[jump,4,jumpAt]],TOTAL=13.8;
const through=t=>{t%=TOTAL;let s=0,i=0;while(t-s>=SEQ[i][1]){s+=SEQ[i][1];i++}const u=t-s,v=SEQ[i][2](u),n=SEQ[(i+1)%3],r=SEQ[i][1]-u;return r<.45?mix(v,n[2](-r),sm(1-r/.45)*.5):u<.45?mix(v,SEQ[(i+2)%3][2](SEQ[(i+2)%3][1]+u),(1-sm(u/.45))*.5):v};
export const MODES=[['立つ',7,0,t=>lag(stand,t,1.2)],['歩く',WALK*4,STEP*2/WALK,walkAt],['滑る',4.4,4.2,SEQ[0][2]],['曲がる',5.4,5.2,SEQ[1][2]],['跳ぶ',4,5.2,jumpAt],['通し',TOTAL,4.8,through]];
export const sample=(mode,t)=>MODES[mode][3](t),blend=mix,height=v=>v[AT.root+3];
// ---- 骨へ渡す
export function pose(g,root,v){
 const{J,pos,rot}=g,P=k=>part(v,k),hip=P('hip'),pel=P('pel'),che=P('che'),hea=P('hea'),kn=P('kn'),fin=P('fin'),R=P('root');
 const child=(k,p,q)=>g.bone(k,q,pos[p].clone().add(rv(rot[p],sub(J[k],J[p]))));
 const qp=E(pel[0],pel[1],pel[2]),qc=E(che[0],che[1],che[2]),qh=E(hea[0],hea[1],hea[2]),H0=V(hip[0],J.pelvis.y+hip[1],J.pelvis.z+hip[2]);
 g.bone('Root',E(),J.Root);g.bone('pelvis',qp,H0);
 child('spine_01','pelvis',qp.clone().slerp(qc,.30));child('spine_02','spine_01',qp.clone().slerp(qc,.68));child('spine_03','spine_02',qc);
 child('neck_01','spine_03',qc.clone().slerp(qh,.45));child('head','neck_01',qh);
 const Z=V(0,0,1);
 for(const d of[1,-1]){const s=d>0?'L':'R',k=d>0?'_l':'_r',a='thigh'+k,c='calf'+k,e='foot'+k,b='ball'+k,f=P('f'+s);
  // 足：つま先（＋）かかと（−）を支点に傾ける
  const fq=E(0,f[3],0),pq=E(0,f[3],0).multiply(E(f[4],0,0)),sole=V(J[e].x,0,J[e].z),piv=f[4]>0?V(J[b].x,0,J[b].z+.012):V(J[e].x,0,J[e].z-.045);
  const ank=V(f[0],f[1],f[2]+J[e].z).add(rv(fq,sub(piv,sole))).add(rv(pq,sub(J[e],piv)));
  const H=H0.clone().add(rv(qp,sub(J[a],J.pelvis))),D=sub(ank,H),A=J[a].distanceTo(J[c]),B=J[c].distanceTo(J[e]),full=A+B;let n=D.length();D.normalize();
  const soft=full*.985;if(n>soft)n=soft+(full*.999-soft)*(1-Math.exp(-(n-soft)/(full*.014)));
  const m=(n*n+A*A-B*B)/(2*n),yw=f[3]+kn[d>0?0:1],pole=V(sin(yw),0,cos(yw));pole.addScaledVector(D,-D.dot(pole)).normalize();
  const knee=H.clone().addScaledVector(D,m).addScaledVector(pole,sqrt(max(0,A*A-m*m))),ft=H.clone().addScaledVector(D,n);
  g.bone(a,frame(sub(knee,H),pole).multiply(frame(sub(J[c],J[a]),Z).invert()),H);g.bone(c,frame(sub(ft,knee),pole).multiply(frame(sub(J[e],J[c]),Z).invert()),knee);g.bone(e,pq,ft);
  child(b,e,f[4]>0?fq.clone().multiply(E(f[4]*(f[1]>.01?.5:.04),0,0)):pq);
  // 腕
  const cl='clavicle'+k,u='upperarm'+k,o='lowerarm'+k,w='hand'+k,am=P('a'+s),el=P('e'+s),wr=P('w'+s),L1=J[u].distanceTo(J[o]),L2=J[o].distanceTo(J[w]),LL=L1+L2,yc=E(0,che[1],0);
  let to=rv(yc,V(...am)).multiplyScalar(LL);const sh0=pos.spine_03.clone().add(rv(qc,sub(J[u],J.spine_03)));
  const gr=P('gR'),hr=P('tR');let grab=0;
  if(d<0){if(gr[0]>.001){grab=1;to.lerp(V(gr[1],gr[2],gr[3]).sub(sh0),min(1,gr[0]))}if(hr[0]>.001){grab=1;to.lerp(pos.head.clone().add(rv(qh,V(hr[1],hr[2],hr[3]).sub(J.head))).sub(sh0),min(1,hr[0]))}}
  const loc=rv(qc.clone().invert(),to).divideScalar(LL),rise=max(0,loc.y+.35),fwd=loc.z;
  child(cl,'spine_03',qc.clone().multiply(E(0,-d*.22*fwd,d*min(.5,.34*rise))));
  const S=pos[cl].clone().add(rv(rot[cl],sub(J[u],J[cl])));if(grab)to.add(sh0).sub(S);
  let r=min(to.length(),LL*.995);r=max(r,LL*.24);const q=to.clone().normalize(),h=(r*r+L1*L1-L2*L2)/(2*r),ep=rv(yc,V(...el));ep.addScaledVector(q,-q.dot(ep)).normalize();
  const eb=S.clone().addScaledVector(q,h).addScaledVector(ep,sqrt(max(0,L1*L1-h*h))),hd=S.clone().addScaledVector(q,r),RP=V(d*.25,0,-1);
  const qu=frame(sub(eb,S),ep).multiply(frame(sub(J[o],J[u]),RP).invert()),ql=frame(sub(hd,eb),ep).multiply(frame(sub(J[w],J[o]),RP).invert());
  // ねじれは上腕・前腕・手に分ける
  const un=rv(rot[cl],sub(J[o],J[u])),mn=new T.Quaternion().setFromUnitVectors(un.normalize(),sub(eb,S).normalize()).multiply(rot[cl]);
  g.bone(u,mn.slerp(qu,.55),S);
  const ax=sub(J[w],J[o]).normalize(),tw=new T.Quaternion().setFromAxisAngle(ax,wr[2]*.5*-d);g.bone(o,ql.clone().multiply(tw),eb);
  const fg=sub(J['middle_01'+k],J[w]).normalize(),ac=sub(J['index_01'+k],J['pinky_01'+k]).normalize(),inw=ac.clone().cross(fg).normalize().multiplyScalar(-d),bend=fg.clone().cross(inw).normalize();
  const qw=ql.clone().multiply(new T.Quaternion().setFromAxisAngle(ax,wr[2]*-d)).multiply(new T.Quaternion().setFromAxisAngle(bend,wr[0])).multiply(new T.Quaternion().setFromAxisAngle(inw,wr[1]*d));g.bone(w,qw,hd);
  const C=fin[d>0?0:1],SP=fin[2];['index','middle','ring','pinky','thumb'].forEach((N,i)=>{let pr=w,pq=qw.clone();for(let j=1;j<=3;j++){const K=N+'_0'+j+k;
   const cv=i===4?C*.25:C*[.62,.85,1.05,1.2][i]*(j===1?.55:1);if(j===1)pq=pq.clone().multiply(new T.Quaternion().setFromAxisAngle(inw,d*SP*[.9,.15,-.6,-1.3,1.6][i]));pq=pq.clone().multiply(new T.Quaternion().setFromAxisAngle(bend,cv));child(K,pr,pq);pr=K}})}
 root.position.set(0,R[3],0);root.rotation.set(R[0],R[1],R[2],'YXZ')}
