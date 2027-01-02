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
 gR:[0,-.275,1,.105], // 右手で決まった場所をつかむ：強さ0〜1と位置
 tR:[0,-.168,1.42,.07], // 右手を頭へ：強さと、頭から見た位置（立ち姿の座標）
 wL:[0,0,0],       // 手首の 反り・横・ひねり
 wR:[0,0,0],
 pL:[0,-1,0,-.25],  // 手のひらの向く側（胸から見て）：強さと向き
 pR:[0,1,0,-.25],
 pc:[0],           // 左手のピース
 brd:[0,0,0,0,0,0], // 板だけの動き：位置と、横回転・向き・鼻先上げ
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
const S0={hip:[-.062,-.016,0],pel:[.08,-.14,-.14],che:[-.06,.12,.095],hea:[.05,.18,-.12],fL:[.125,0,.10,.50,.0],fR:[-.045,0,-.01,-.14,0],kn:[-.50,.06],aL:[.19,-.95,.05],aR:[-.24,-.94,.05],eL:[.2,0,-1],eR:[-.3,0,-1],pL:[1,-1,0,-.25],pR:[1,1,0,-.25],wL:[.06,0,0],wR:[.05,0,0],fin:[.30,.32,.0]};
const S1={...S0,hip:[-.068,-.021,.004],che:[-.075,.15,.105],hea:[.02,.30,-.15],aL:[.20,-.95,.08]};
const HAIR={...S0,hip:[-.068,-.018,.0],che:[-.05,.02,.12],hea:[.12,-.10,.15],aR:[-.55,.05,.40],eR:[-.75,-.65,.45],tR:[1,-.132,1.420,.055],pR:[0,1,0,-.25],wR:[.05,0,1.2],fin:[.3,.34,.03]};
const stand=loop(7,S0,[[0,{}],[1.7,S1],[2.9,S0],[3.7,HAIR,.3],[4.5,{...HAIR,tR:[1,-.130,1.415,.018],wR:[.22,.05,1.15],hea:[.13,-.15,.16]},.3],[5.5,{...S0,hea:[.03,.05,-.04]}]]);
// ---- 歩く：足は一本の線に近く、腰は左右に揺れて胸と逆に回る。弾みは控えめ
export const WALK=1.06,STEP=.60;
// 足の運び。1周＝左足の着地から次の着地まで。足首の角度は実際の歩行の値に寄せた：かかとで着く→足裏→かかとが離れる→つま先で蹴る→ひざから振り出す
const ring=pts=>{const n=pts.length,d=pts.map((p,i)=>{const a=pts[(i+n-1)%n],b=pts[(i+1)%n],h0=(p[0]-a[0]+1)%1,h1=(b[0]-p[0]+1)%1,l=(p[1]-a[1])/h0,r=(b[1]-p[1])/h1;return p[2]!==undefined?p[2]:l*r<=0?0:(h0+h1)*3/((2*h1+h0)/l+(h1+2*h0)/r)});
 return u=>{u=(u%1+1)%1;let i=n-1;for(let q=0;q<n;q++)if(pts[q][0]<=u)i=q;const a=pts[i],b=pts[(i+1)%n],h=(b[0]-a[0]+1)%1||1,t=((u-a[0]+1)%1)/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*d[i]+(3*t2-2*t3)*b[1]+(t3-t2)*h*d[(i+1)%n]}};
const PUSH=.60,FRONT=.268,GS=-2*STEP; // GS：地面の流れ（1周あたり）
const footPitch=ring([[0,-.33],[.045,-.15],[.085,0],[.28,0],[.40,.11],[.50,.33],[.60,1.0],[.655,1.10],[.73,.74],[.81,.20],[.88,-.14],[.95,-.33]]);
const footLift=ring([[0,0],[.30,0],[.60,0],[.68,.040],[.76,.050],[.85,.034],[.93,.022]]);
const footGo=ring([[PUSH,FRONT+GS*PUSH,GS],[.66,FRONT+GS*PUSH-.012],[.75,-.175],[.85,.115],[.94,.284],[1-1e-6,FRONT,GS*.5]]);
const walkAt=t=>{const u=((t/WALK)%1+1)%1,o=vec({});const set=(k,...a)=>o.set(a,AT[k]);
 const foot=p=>{p=(p%1+1)%1;return[p<PUSH?FRONT+GS*p:footGo(p),p<PUSH?0:footLift(p),footPitch(p)]};
 const A=foot(u),B=foot(u+.5),w=2*pi*u; // u=0 左足の着地
 const sway=sin(w-.15),turn=cos(w+.12);
 set('hip',.030*sway,-.022-.006*cos(2*w-.35),.006*sin(2*w));set('pel',.085,-.19*turn,.115*sway);set('che',-.055+.012*cos(2*w),.15*turn,-.075*sway);set('hea',.015+.012*cos(2*w-.9),.03*turn,.035*sin(w-.5));
 set('fL',.022,A[1],A[0],.10,A[2]);set('fR',-.022,B[1],B[0],-.10,B[2]);set('kn',-.06,.06);
 // 腕：肩から振り子のように振り、前に来るほどひじが少し曲がる。手は前腕とまっすぐ続き、手のひらはももへ向く
 for(const d of[1,-1]){const a=d>0?'L':'R',ph=w+(d>0?pi:0)+.22,f=cos(ph),g=(1+cos(ph-.55))/2,th=-.03+.37*f,el=.16+.30*g*g,up=[d*.205,-cos(th),sin(th)],lo=[d*(.20-.25*g*g),-cos(th+el),sin(th+el)];
  set('a'+a,...[0,1,2].map(i=>.51*up[i]+.487*lo[i]));set('e'+a,d*.12,0,-1);set('p'+a,1,-d,0,-.30+.15*f);set('w'+a,.13-.08*sin(ph),0,0)}
 set('fin',.30,.30,0);return o};
// ---- 滑る：ひざをゆるめ、胸と目線は進む向き。前の手は軽く前へ、後ろの手はうしろへ流す
const R0={hip:[-.01,-.115,-.055],pel:[.20,.42,-.03],che:[.16,.66,-.02],hea:[.04,1.22,.03],fL:[.235,0,.01,.66,0],fR:[-.225,0,-.02,.10,0],kn:[-.10,.22],aL:[.52,-.66,.34],aR:[-.62,-.58,-.26],eL:[.3,-.7,-.8],eR:[-.3,-.3,-1],wL:[-.20,.05,.1],wR:[-.18,.05,.1],fin:[.22,.28,.10]};
const glide=loop(4.4,R0,[[0,{}],[1.1,{hip:[.02,-.185,-.03],pel:[.28,.46,-.07],che:[.26,.78,-.07],hea:[.06,1.25,.05],aL:[.66,-.45,.40],aR:[-.74,-.30,-.36],root:[.085,.06,0,0]}],[2.2,{hip:[-.03,-.075,-.055],che:[.08,.58,.02],aL:[.44,-.76,.26],aR:[-.50,-.74,-.18]}],[3.3,{hip:[-.03,-.165,-.095],pel:[.22,.30,.04],che:[.20,.42,.06],hea:[.03,1.10,.0],aL:[.74,-.30,.46],aR:[-.46,-.60,.18],root:[-.085,-.06,0,0]}]]);
// ---- 曲がる：つま先側＝低く沈んで前の手を路面へ、後ろの腕は高く／かかと側＝腰を落として体を開く
const TOE={hip:[.03,-.315,-.13],pel:[.56,.62,-.16],che:[.84,1.02,-.28],hea:[.08,1.45,.02],fL:[.30,0,.02,.80,0],fR:[-.27,0,-.05,.22,.42],kn:[-.05,.30],aL:[.40,-.90,.16],aR:[-.84,.44,-.30],eL:[.5,.2,-1],eR:[-.2,-.9,-.5],wL:[-.30,0,0],wR:[-.05,.1,0],fin:[.16,.20,.20],root:[.50,.22,.03,0]};
const HEEL={hip:[.0,-.33,-.25],pel:[.38,.42,.12],che:[.40,.30,.18],hea:[.06,1.10,.04],fL:[.30,0,.02,.78,0],fR:[-.26,0,-.03,.34,.30],kn:[-.04,.42],aL:[.90,-.26,.28],aR:[-.62,-.66,.14],eL:[.1,-.8,-.7],eR:[-.5,-.5,-.8],wL:[-.15,.05,.1],wR:[-.15,0,.1],fin:[.16,.20,.20],root:[-.44,-.20,.02,0]};
const UP={...R0,hip:[0,-.07,-.05],che:[.10,.60,0],aL:[.70,-.46,.30],aR:[-.76,-.42,-.10],root:[0,0,-.02,0]};
const carve=loop(5.4,R0,[[0,UP],[.85,{...TOE,hip:[.03,-.30,-.11],root:[.40,.15,.02,0]}],[1.55,TOE,.5],[2.05,{...TOE,hip:[.03,-.32,-.11],root:[.42,.24,.03,0]}],[2.75,{...UP,root:[0,.05,0,0]}],[3.5,{...HEEL,hip:[-.02,-.28,-.23],root:[-.35,-.13,0,0]}],[4.2,HEEL,.5],[4.65,{...HEEL,hip:[-.02,-.30,-.24],root:[-.36,-.22,0,0]}]]);
// ---- 跳ぶ：ためる→板をはじいて伸び上がる→空中で体を開き、板は足の下で一回転→足で受けて→沈む
const COIL={hip:[-.06,-.345,-.15],pel:[.40,.42,.02],che:[.66,.50,.0],hea:[.12,1.12,.02],fL:[.25,0,.01,.50,0],fR:[-.25,0,-.02,.14,.24],kn:[-.04,.34],aL:[.42,-.74,-.44],aR:[-.44,-.72,-.50],eL:[.6,.2,-1],eR:[-.6,.2,-1],wL:[.1,0,0],wR:[.1,0,0],fin:[.4,.4,.05]};
const LIFT={hip:[-.065,-.16,-.08],pel:[.28,.46,-.02],che:[.32,.60,-.05],hea:[.02,1.12,0],fL:[.25,0,.01,.52,0],fR:[-.25,0,-.02,.14,.40],kn:[-.02,.25],aL:[.84,-.40,.30],aR:[-.84,-.38,.20],eL:[.4,-.5,-.8],eR:[-.4,-.5,-.8],fin:[.2,.2,.15],root:[0,0,.05,0]};
const POP={hip:[-.06,.02,-.02],pel:[.0,.50,-.08],che:[-.18,.66,-.12],hea:[-.12,1.10,-.04],fL:[.24,.20,.04,.55,.35],fR:[-.25,.0,-.02,.18,.85],kn:[0,.15],aL:[.62,.72,.24],aR:[-.66,.58,.18],eL:[.5,-.6,-.6],eR:[-.5,-.6,-.6],wL:[-.15,0,0],wR:[-.15,0,0],fin:[.15,.15,.20],root:[0,.05,.14,.1],brd:[.02,.03,0,0,0,.34]};
const KNEE={hip:[-.03,-.02,-.02],pel:[.22,.36,.06],che:[.16,.34,.16],hea:[.02,.98,.04],fL:[.20,.36,.05,.50,.55],fR:[-.20,.34,-.10,.25,.85],kn:[-.06,.32],aL:[.76,.60,.06],aR:[-.92,.10,-.16],eL:[.2,-.8,-.6],eR:[-.2,-.7,-.7],wL:[-.12,0,0],wR:[-.12,0,0],fin:[.14,.16,.20],root:[-.12,.30,.08,.7],brd:[0,-.06,0,0,.10,.06]};
const OPEN={hip:[0,.03,0],pel:[-.10,.22,.14],che:[-.34,.16,.24],hea:[-.10,.82,.06],fL:[.27,.26,.12,.45,.75],fR:[-.22,.42,-.34,.10,1.35],kn:[-.02,.12],aL:[.60,.78,-.06],aR:[-.93,-.02,-.30],eL:[.3,-.6,-.7],eR:[-.1,-.8,-.6],wL:[-.18,0,0],wR:[-.20,0,0],fin:[.10,.12,.22],root:[-.20,.52,.10,1],brd:[.02,-.13,.04,0,.16,.08]};
const MEET={hip:[-.01,-.10,-.05],pel:[.14,.40,.02],che:[.06,.50,.04],hea:[.24,1.05,0],fL:[.26,.05,.02,.58,.20],fR:[-.26,.06,-.03,.14,.40],kn:[0,.2],aL:[.86,.30,.22],aR:[-.90,.26,-.10],eL:[.2,-.8,-.6],eR:[-.2,-.8,-.6],wL:[-.2,0,0],wR:[-.2,0,0],fin:[.12,.12,.22],root:[-.03,.14,-.03,.4],brd:[0,-.01,0,0,0,-.02]};
const ABSORB={hip:[-.02,-.35,-.17],pel:[.42,.40,0],che:[.60,.52,.02],hea:[.05,1.15,.02],fL:[.26,0,.01,.58,0],fR:[-.26,0,-.02,.18,.16],kn:[-.05,.38],aL:[.78,-.40,.38],aR:[-.88,-.14,-.22],eL:[.2,-.5,-.9],eR:[-.1,-.6,-.9],wL:[-.3,0,0],wR:[-.25,0,0],fin:[.12,.16,.24],root:[0,0,0,0]};
const JD=4.2,jump=loop(JD,R0,[[0,R0],[.74,COIL,.3],[.92,{...COIL,hip:[-.06,-.36,-.15]},.3],[1.03,LIFT,1],[1.16,POP,1],[1.44,KNEE,1],[1.82,OPEN,.35],[2.02,{...OPEN,aL:[.56,.80,-.12],fR:[-.22,.40,-.36,.10,1.38],root:[-.19,.56,.06,1]},.5],[2.36,MEET,1],[2.56,{...MEET,hip:[-.01,-.13,-.08],fL:[.26,0,.01,.58,0],fR:[-.26,0,-.02,.16,.05],root:[0,0,0,0],brd:[0,0,0,0,0,0]},1],[2.80,ABSORB,.3],[3.40,{...R0,hip:[0,-.06,-.05],che:[.06,.60,0]}]]);
const arc=(t,a,b)=>{if(t<a||t>b)return 0;const u=(t-a)/(b-a);return 4*u*(1-u)}; // 高さは放物線
const jumpAt=t=>{t=((t%JD)+JD)%JD;const o=lag(jump,t,.7);o[AT.root+3]=1.02*arc(t,1.10,2.56);o[AT.brd+3]=t>1.18&&t<2.30?-2*pi*sm((t-1.18)/1.12):0;return o};
// ---- ゴール：板から跳びおりて、板を立てて持ち、ピース
const JOY={hip:[0,.03,0],pel:[-.10,.10,.05],che:[-.30,.10,.06],hea:[-.16,.10,.06],fL:[.07,.26,-.26,.12,1.25],fR:[-.07,.34,-.32,-.05,1.35],kn:[-.05,.05],aL:[.52,.84,.04],aR:[-.54,.62,.16],eL:[.5,-.4,-.7],eR:[-.5,-.5,-.6],wL:[-.1,0,0],wR:[-.1,0,0],fin:[.1,.2,.2],root:[0,-.05,0,.4],brd:[-.43,.38,.02,0,.85,.95]};
const HOLD={hip:[-.055,-.016,0],pel:[.08,-.10,-.13],che:[-.06,.08,.10],hea:[.03,.10,-.15],fL:[.115,0,.09,.48,0],fR:[-.045,0,-.01,-.12,0],kn:[-.48,.06],aL:[.30,.34,.40],eL:[.75,-1,.15],pL:[1,.1,.1,1],wL:[-.06,-.1,0],aR:[-.45,-.62,.20],eR:[-.8,-.4,-.7],gR:[1,-.275,1.00,.105],pR:[1,.4,0,-1],wR:[.05,0,0],pc:[1],fin:[.2,.75,.05],brd:[-.375,.655,.02,0,pi/2,pi/2]};
const HOLD2={...HOLD,hip:[-.062,-.022,0],che:[-.07,.12,.12],hea:[.06,.16,-.20],aL:[.24,.36,.42]};
const WAVE={...HOLD,hip:[.03,-.012,0],pel:[.07,.06,.10],che:[-.08,.04,-.06],hea:[-.02,-.02,.12],fL:[.075,0,.0,.16,0],fR:[-.09,0,.09,-.46,0],kn:[-.04,.46],aL:[.42,.86,.12],eL:[.8,-.3,-.3],wL:[-.05,0,0],pc:[0],fin:[.10,.75,.16]};
const GD=8,goal=loop(GD,R0,[[0,R0],[.55,{...R0,hip:[-.02,-.25,-.10],pel:[.36,.34,0],che:[.48,.40,0],hea:[.10,.8,0],aL:[.30,-.80,-.30],aR:[-.34,-.80,-.34]},.4],[.80,{...JOY,hip:[0,.0,0],fL:[.10,.02,0,.3,.9],fR:[-.10,.02,-.02,0,.9],brd:[-.05,.02,0,0,.1,.15]},1],[1.08,JOY,.4],[1.36,{...HOLD,hip:[-.02,-.05,-.01],fL:[.09,.0,.06,.35,.35],fR:[-.06,0,-.01,-.1,.25],aL:[.72,.30,.20],gR:[.6,-.275,1.00,.105],pc:[.3],brd:[-.37,.66,.03,0,1.45,1.5]},1],[1.58,{...HOLD,hip:[-.04,-.14,-.03],pel:[.20,-.02,-.05],che:[.16,.05,.04],aL:[.60,-.10,.30],pc:[.5]},.4],[2.15,HOLD,.4],[3.5,HOLD2,.4],[4.3,WAVE,.4],[4.62,{...WAVE,aL:[.20,.93,.12]}, .6],[4.94,WAVE,.6],[5.26,{...WAVE,aL:[.20,.93,.12]},.6],[5.58,WAVE,.6],[6.3,HOLD,.4],[7.0,HOLD2,.4],[7.3,{...HOLD,hip:[-.02,-.10,-.02],pel:[.2,0,0],che:[.12,.1,0],aL:[.55,-.55,.2],pc:[0],gR:[.4,-.275,1,.105],fL:[.12,.04,.02,.4,.3],fR:[-.12,.04,0,0,.4],brd:[-.32,.30,.50,0,.2,.8]},1],[7.58,{...R0,hip:[0,.02,-.03],che:[0,.5,0],fL:[.20,.16,.02,.55,.6],fR:[-.20,.18,-.06,.1,.9],aL:[.80,.30,.25],aR:[-.84,.25,-.05],brd:[0,-.02,.02,0,.1,.04]},1]]);
const goalAt=t=>{t=((t%GD)+GD)%GD;const o=lag(goal,t,.6);const off=sm((t-1)/.44)-sm((t-7.45)/.4);o[AT.root+3]=.42*arc(t,.72,1.44)+.18*arc(t,7.3,7.9)-.046*off;return o};
// ---- 動きの一覧。speed は足元の流れ（m/s）
const mix=(a,b,k)=>{const o=new Float64Array(SIZE);for(let i=0;i<SIZE;i++)o[i]=a[i]+(b[i]-a[i])*k;return o};
const SEQ=[[glide,4.4,t=>lag(glide,t)],[carve,5.4,t=>lag(carve,t)],[jump,JD,jumpAt],[goal,GD,goalAt]],TOTAL=SEQ.reduce((n,x)=>n+x[1],0);
const where=t=>{t%=TOTAL;let i=0;while(t>=SEQ[i][1]){t-=SEQ[i][1];i++}return[i,t]};
const through=t=>{const[i,u]=where(t),v=SEQ[i][2](u),nx=SEQ[(i+1)%4],pv=SEQ[(i+3)%4],r=SEQ[i][1]-u;return r<.4?mix(v,nx[2](-r),sm(1-r/.4)*.5):u<.4?mix(v,pv[2](pv[1]+u),(1-sm(u/.4))*.5):v};
const brake=t=>5*(1-sm((t-.3)/1.2)+sm((t-7.5)/.5));
export const MODES=[['立つ',7,()=>0,t=>lag(stand,t,1.2)],['歩く',WALK*4,()=>STEP*2/WALK,walkAt],['滑る',4.4,()=>4.2,SEQ[0][2]],['曲がる',5.4,()=>5.2,SEQ[1][2]],['跳ぶ',JD,()=>5.2,jumpAt],['ゴール',GD,brake,goalAt],['通し',TOTAL,t=>{const[i,u]=where(t);return i===3?brake(u):4.9},through]];
export const sample=(mode,t)=>MODES[mode][3](t),blend=mix,height=v=>v[AT.root+3],board=v=>part(v,'brd');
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
  const soft=full*.992;if(n>soft)n=soft+(full*.9985-soft)*(1-Math.exp(-(n-soft)/(full*.0065)));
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
  const ax=sub(J[w],J[o]).normalize(),fg=sub(J['middle_01'+k],J[w]).normalize(),ac=sub(J['index_01'+k],J['pinky_01'+k]).normalize(),inw=ac.clone().cross(fg).multiplyScalar(-d);inw.addScaledVector(ax,-inw.dot(ax)).normalize();const bend=ax.clone().cross(inw).normalize(),AQ=(a,x)=>new T.Quaternion().setFromAxisAngle(a,x);
  const pm=P('p'+s);let tw=wr[2]*-d;if(pm[0]>.001){const D=rv(ql,ax),n0=rv(ql,inw),n1=rv(yc,V(pm[1],pm[2],pm[3]));n1.addScaledVector(D,-n1.dot(D)).normalize();const an=Math.atan2(n0.clone().cross(n1).dot(D),n0.dot(n1));tw+=max(-1.9,min(1.9,an))*min(1,pm[0])}
  g.bone(o,ql.clone().multiply(AQ(ax,tw*.5)),eb);
  const qw=ql.clone().multiply(AQ(ax,tw)).multiply(AQ(bend,wr[0])).multiply(AQ(inw,wr[1]*d)).multiply(new T.Quaternion().setFromUnitVectors(fg,ax));g.bone(w,qw,hd);
  const fb=fg.clone().cross(inw).normalize(),pk=d>0?P('pc')[0]:0;
  const C=fin[d>0?0:1],SP=fin[2];['index','middle','ring','pinky','thumb'].forEach((N,i)=>{let pr=w,pq=qw.clone();for(let j=1;j<=3;j++){const K=N+'_0'+j+k;
   let cv=i===4?C*.25:C*[.62,.85,1.05,1.2][i]*(j===1?.55:1);if(pk)cv+=([.0,.0,1.35,1.40,.55][i]-cv)*pk;if(j===1)pq=pq.clone().multiply(new T.Quaternion().setFromAxisAngle(inw,d*(SP*[.9,.15,-.6,-1.3,1.6][i]+pk*[.16,-.14,0,0,-.5][i])));pq=pq.clone().multiply(new T.Quaternion().setFromAxisAngle(fb,cv));child(K,pr,pq);pr=K}})}
 root.position.set(0,R[3],0);root.rotation.set(R[0],R[1],R[2],'YXZ')}
