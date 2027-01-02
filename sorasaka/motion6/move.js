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
 brd:[0,0,0,0,0,0], // 板だけの動き：位置と、横回転・向き・鼻先上げ
 hL:[1,0,0,0,0],   // 手の形の混ぜ具合：力を抜く・踊りの手・揃えて伸ばす・にぎる・ピース
 hR:[1,0,0,0,0],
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
const LAG={aL:.07,aR:.10,wL:.17,wR:.20,hL:.26,hR:.29,eL:.05,eR:.05,che:-.05,hea:-.10};
const lag=(f,t,k=1)=>{const o=f(t);for(const n in LAG){const v=f(t-LAG[n]*k);o.set(part(v,n),AT[n])}return o};
// 手の形。f：人差し指から小指の 付け根・中・先の曲げと横の開き。t：親指の3つの骨の向き（指先へ・人差し指側へ・手のひら側へ）
const SHAPES=[
 {f:[[.16,.30,.16,-.02],[.24,.38,.20,.01],[.30,.42,.22,.05],[.28,.40,.20,.11]],t:[[.88,.34,.34],[.95,.12,.28],[.96,.0,.28]]},
 {f:[[-.02,.14,.08,.03],[.34,.34,.18,.0],[.20,.26,.14,.0],[-.06,.14,.08,-.04]],t:[[.86,.26,.44],[.93,-.02,.36],[.95,-.14,.28]]},
 {f:[[.0,.05,.03,-.05],[.03,.06,.03,.01],[.03,.06,.03,.06],[.0,.06,.03,.13]],t:[[.92,.32,.22],[.98,.14,.12],[.99,.06,.08]]},
 {f:[[.80,.95,.5,.0],[.90,1.0,.5,.0],[.95,1.0,.5,.03],[.95,1.0,.5,.08]],t:[[.72,.30,.62],[.72,-.30,.62],[.5,-.7,.5]]},
 {f:[[.02,.04,.02,.17],[.02,.04,.02,-.14],[1.25,1.35,.7,.0],[1.25,1.35,.7,.05]],t:[[.70,.20,.68],[.66,-.45,.60],[.5,-.75,.42]]}];
// ---- 立つ：右足に体重、左ひざをゆるめる。途中で髪を耳にかける
const S0={hip:[-.062,-.016,0],pel:[.08,-.14,-.14],che:[-.06,.12,.095],hea:[.05,.18,-.12],fL:[.125,0,.10,.50,.0],fR:[-.045,0,-.01,-.14,0],kn:[-.50,.06],aL:[.19,-.95,.05],aR:[-.24,-.94,.05],eL:[.2,0,-1],eR:[-.3,0,-1],pL:[1,-1,0,-.25],pR:[1,1,0,-.25],wL:[.06,0,0],wR:[.05,0,0],hL:[.55,.45,0,0,0],hR:[.55,.45,0,0,0]};
const S1={...S0,hip:[-.068,-.021,.004],che:[-.075,.15,.105],hea:[.02,.30,-.15],aL:[.20,-.95,.08]};
const HAIR={...S0,hip:[-.068,-.018,.0],che:[-.05,.02,.12],hea:[.12,-.10,.15],aR:[-.55,.05,.40],eR:[-.75,-.65,.45],tR:[1,-.132,1.420,.055],pR:[0,1,0,-.25],wR:[.05,0,1.2],hR:[.2,.8,0,0,0]};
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
 set('hL',.7,.3,0,0,0);set('hR',.7,.3,0,0,0);return o};
// ---- 滑る：ひざをゆるめ、胸と目線は進む向き。前の手は軽く前へ、後ろの手はうしろへ流す
const R0={hip:[-.01,-.115,-.055],pel:[.20,.42,-.03],che:[.16,.66,-.02],hea:[.04,1.22,.03],fL:[.235,0,.01,.66,0],fR:[-.225,0,-.02,.10,0],kn:[-.10,.22],aL:[.52,-.66,.34],aR:[-.62,-.58,-.26],eL:[.3,-.7,-.8],eR:[-.3,-.3,-1],wL:[-.20,.05,.1],wR:[-.18,.05,.1],hL:[.15,.7,.15,0,0],hR:[.15,.8,.05,0,0]};
const glide=loop(4.4,R0,[[0,{}],[1.1,{hip:[.02,-.185,-.03],pel:[.28,.46,-.07],che:[.26,.78,-.07],hea:[.06,1.25,.05],aL:[.66,-.45,.40],aR:[-.74,-.30,-.36],root:[.085,.06,0,0]}],[2.2,{hip:[-.03,-.075,-.055],che:[.08,.58,.02],aL:[.44,-.76,.26],aR:[-.50,-.74,-.18]}],[3.3,{hip:[-.03,-.165,-.095],pel:[.22,.30,.04],che:[.20,.42,.06],hea:[.03,1.10,.0],aL:[.74,-.30,.46],aR:[-.46,-.60,.18],root:[-.085,-.06,0,0]}]]);
// ---- 曲がる：つま先側＝低く沈んで前の手を路面へ、後ろの腕は高く／かかと側＝腰を落として体を開く
const TOE={hip:[.03,-.315,-.13],pel:[.56,.62,-.16],che:[.84,1.02,-.28],hea:[.08,1.45,.02],fL:[.30,0,.02,.80,0],fR:[-.27,0,-.05,.22,.42],kn:[-.05,.30],aL:[.40,-.90,.16],aR:[-.84,.44,-.30],eL:[.5,.2,-1],eR:[-.2,-.9,-.5],wL:[-.30,0,0],wR:[-.05,.1,0],root:[.50,.22,.03,0],hL:[0,.3,.7,0,0],hR:[0,.85,.15,0,0]};
const HEEL={hip:[.0,-.33,-.25],pel:[.38,.42,.12],che:[.40,.30,.18],hea:[.06,1.10,.04],fL:[.30,0,.02,.78,0],fR:[-.26,0,-.03,.34,.30],kn:[-.04,.42],aL:[.90,-.26,.28],aR:[-.62,-.66,.14],eL:[.1,-.8,-.7],eR:[-.5,-.5,-.8],wL:[-.15,.05,.1],wR:[-.15,0,.1],root:[-.44,-.20,.02,0],hL:[0,.5,.5,0,0],hR:[0,.9,.1,0,0]};
const UP={...R0,hip:[0,-.07,-.05],che:[.10,.60,0],aL:[.70,-.46,.30],aR:[-.76,-.42,-.10],root:[0,0,-.02,0]};
const carve=loop(5.4,R0,[[0,UP],[.85,{...TOE,hip:[.03,-.30,-.11],root:[.40,.15,.02,0]}],[1.55,TOE,.5],[2.05,{...TOE,hip:[.03,-.32,-.11],root:[.42,.24,.03,0]}],[2.75,{...UP,root:[0,.05,0,0]}],[3.5,{...HEEL,hip:[-.02,-.28,-.23],root:[-.35,-.13,0,0]}],[4.2,HEEL,.5],[4.65,{...HEEL,hip:[-.02,-.30,-.24],root:[-.36,-.22,0,0]}]]);
// ---- くつろぎ：加速していない時。体を起こして後ろ足に乗り、風に乱れる髪を押さえる
const E0={hip:[-.045,-.030,-.02],pel:[.07,.30,-.10],che:[-.05,.52,.07],hea:[.0,1.08,-.06],fL:[.19,0,.03,.80,0],fR:[-.15,0,-.01,.16,0],kn:[-.16,.06],aL:[.22,-.93,.10],aR:[-.26,-.92,.02],eL:[.3,0,-1],eR:[-.4,0,-1],pL:[.8,-1,0,-.2],pR:[.8,1,0,-.2],wL:[.08,0,0],wR:[.06,0,0],hL:[.35,.65,0,0,0],hR:[.35,.65,0,0,0]};
const E1={...E0,hip:[-.055,-.042,-.025],che:[-.08,.58,.09],hea:[-.10,1.02,-.10],aL:[.26,-.90,.18]};
const E2={...E0,hip:[-.06,-.036,-.02],che:[-.07,.44,.13],hea:[.06,.92,.10],aR:[-.55,.05,.40],eR:[-.75,-.65,.45],tR:[1,-.132,1.420,.04],pR:[0,1,0,-.2],wR:[.05,0,1.2],hR:[.1,.9,0,0,0]};
const easy=loop(8,E0,[[0,E0],[2.0,E1],[3.6,{...E0,hip:[-.03,-.026,-.02],pel:[.07,.26,-.05],che:[-.04,.50,.03]}],[4.7,E2,.3],[6.0,{...E2,tR:[1,-.130,1.415,.01],wR:[.20,.05,1.15],hea:[.03,1.0,.12]},.3],[7.0,{...E0,hea:[-.02,1.1,0]}]]);
// ---- 加速：体ごと前へ倒し、両腕を翼のように後ろへ流す
const F0={hip:[.02,-.27,-.10],pel:[.50,.78,-.05],che:[.98,1.14,-.06],hea:[.20,1.44,.02],fL:[.28,0,.02,.95,0],fR:[-.27,0,-.05,.42,.40],kn:[-.10,.30],aL:[.50,.16,-.82],aR:[-.58,.10,-.78],eL:[.8,.5,.1],eR:[-.8,.5,.1],wL:[-.12,0,0],wR:[-.12,0,0],hL:[0,.25,.75,0,0],hR:[0,.25,.75,0,0],root:[.03,.03,.02,0]};
const fast=loop(5.6,F0,[[0,{...R0,hip:[-.04,-.10,-.06],che:[.02,.62,0],aL:[.46,-.66,.40],aR:[-.50,-.66,.20]}],[.75,F0,.5],[1.7,{...F0,hip:[.03,-.295,-.10],che:[1.04,1.18,-.10],root:[.10,.05,.0,0]},.6],[2.7,{...F0,hip:[.02,-.275,-.10],che:[1.0,1.10,-.02],aL:[.46,.22,-.82],aR:[-.54,.18,-.78],root:[-.05,.0,.02,0]},.6],[3.7,{...F0,hip:[.03,-.29,-.10],root:[.05,.03,.01,0]},.6],[4.7,{...R0,che:[.22,.74,-.02],hip:[-.02,-.15,-.07]}]]);
// ---- ぶつかる：つんのめる→反り返って片足が浮く→低く踏んばって立て直す
const HIT={hip:[.12,-.10,-.03],pel:[.34,.80,-.10],che:[.74,1.16,-.10],hea:[-.10,1.32,.05],fL:[.25,0,.01,.72,0],fR:[-.25,.20,-.16,.30,.95],kn:[-.05,.25],aL:[.62,.10,.70],aR:[-.50,.34,.66],eL:[.8,-.5,-.2],eR:[-.8,-.5,-.2],wL:[-.35,0,0],wR:[-.30,0,0],hL:[0,.1,.9,0,0],hR:[0,.1,.9,0,0],root:[.05,.10,-.17,0],brd:[-.05,0,0,0,0,0]};
const REEL={hip:[-.15,-.13,-.05],pel:[.02,.66,.12],che:[-.34,.94,.22],hea:[.12,1.25,.08],fL:[.27,.17,.04,.70,-.30],fR:[-.24,0,-.02,.22,0],kn:[-.06,.20],aL:[.74,.56,.22],aR:[-.88,.28,-.16],eL:[.3,-.7,-.6],eR:[-.2,-.8,-.5],wL:[-.20,0,0],wR:[-.20,0,0],hL:[0,.4,.6,0,0],hR:[0,.4,.6,0,0],root:[-.10,-.06,.15,0],brd:[0,0,0,0,0,0]};
const SAVE={hip:[-.01,-.33,-.17],pel:[.42,.42,.0],che:[.62,.60,.02],hea:[.04,1.22,.0],fL:[.30,0,.01,.66,0],fR:[-.29,0,-.03,.16,.14],kn:[-.06,.36],aL:[.84,-.34,.30],aR:[-.90,-.10,-.14],eL:[.2,-.6,-.8],eR:[-.1,-.6,-.8],wL:[-.18,0,0],wR:[-.15,0,0],hL:[0,.5,.5,0,0],hR:[0,.5,.5,0,0],root:[.07,.03,-.02,0]};
const BD=4.4,bump=loop(BD,R0,[[0,R0],[.60,{...R0,hip:[-.02,-.13,-.06]}],[.80,HIT,.5],[1.22,REEL,.4],[1.66,SAVE,.4],[2.10,{...SAVE,hip:[-.02,-.28,-.14],root:[-.06,-.02,.01,0]},.6],[2.75,{...E0,hip:[-.03,-.06,-.03],hea:[.16,1.0,-.10],aL:[.40,-.80,.28],aR:[-.44,-.80,.10]}],[3.5,{...R0,hea:[-.02,1.2,.02]}]]);
// ---- 反り跳び：ためる→一息で伸び上がり、胸を反らせたまま長く浮く→そのまま両腕を下ろして受ける。板は足の下で一回転
const COIL={hip:[-.06,-.345,-.15],pel:[.40,.42,.02],che:[.66,.50,.0],hea:[.12,1.12,.02],fL:[.25,0,.01,.50,0],fR:[-.25,0,-.02,.14,.24],kn:[-.04,.34],aL:[.50,-.74,-.34],aR:[-.54,-.72,-.38],eL:[.6,.2,-1],eR:[-.6,.2,-1],wL:[.14,0,0],wR:[.14,0,0],hL:[.5,.5,0,0,0],hR:[.5,.5,0,0,0]};
const POP={hip:[-.05,.0,-.03],pel:[.06,.42,.0],che:[-.06,.46,.06],hea:[-.02,1.04,.0],fL:[.25,.15,.04,.52,.30],fR:[-.25,.0,-.04,.16,.80],kn:[-.02,.2],aL:[.88,.10,.16],aR:[-.90,-.28,-.12],eL:[.3,-.6,-.7],eR:[-.3,-.6,-.7],wL:[.06,0,0],wR:[.06,0,0],hL:[.1,.5,.4,0,0],hR:[.1,.5,.4,0,0],root:[-.03,.10,.10,.1],brd:[.02,.03,0,0,0,.28]};
const OPEN={hip:[0,.03,0],pel:[-.12,.26,.12],che:[-.38,.18,.22],hea:[-.14,.78,.08],fL:[.25,.30,.13,.42,.85],fR:[-.20,.42,-.36,.10,1.40],kn:[-.04,.14],aL:[.52,.83,-.02],aR:[-.91,-.10,-.32],eL:[.5,-.5,-.6],eR:[-.1,-.8,-.6],wL:[-.06,0,0],wR:[-.10,0,0],hL:[0,1,0,0,0],hR:[0,1,0,0,0],root:[-.14,.34,.08,1],brd:[.02,-.13,.04,0,.12,.06]};
const DOWN={hip:[-.01,-.06,-.04],pel:[.10,.38,.03],che:[.0,.44,.06],hea:[.16,1.0,.02],fL:[.26,.06,.02,.56,.25],fR:[-.26,.08,-.05,.14,.50],kn:[-.02,.22],aL:[.92,.24,.10],aR:[-.94,.02,-.14],eL:[.2,-.7,-.6],eR:[-.2,-.7,-.6],wL:[.05,0,0],wR:[.05,0,0],hL:[0,.7,.3,0,0],hR:[0,.7,.3,0,0],root:[-.03,.12,-.02,.4],brd:[0,-.01,0,0,0,-.02]};
const ABSORB={hip:[-.02,-.33,-.17],pel:[.40,.40,0],che:[.56,.52,.02],hea:[.05,1.15,.02],fL:[.26,0,.01,.58,0],fR:[-.26,0,-.02,.18,.16],kn:[-.05,.38],aL:[.82,-.38,.30],aR:[-.88,-.26,-.16],eL:[.2,-.5,-.9],eR:[-.1,-.6,-.9],wL:[-.12,0,0],wR:[-.12,0,0],hL:[0,.9,.1,0,0],hR:[0,.9,.1,0,0],root:[0,0,0,0]};
const LAND=k=>({...k,hip:[-.01,-.12,-.08],fL:[.26,0,.01,.58,0],fR:[-.26,0,-.02,.16,.05],aL:[.92,.02,.18],aR:[-.94,-.10,-.14],root:[0,0,0,0],brd:[0,0,0,0,0,0]});
const JD=4.8,T0=1.06,T1=2.90,jump=loop(JD,R0,[[0,R0],[.72,COIL,.3],[.92,{...COIL,hip:[-.06,-.36,-.15]},.3],[1.16,POP,1],[1.68,OPEN,.22],[2.24,{...OPEN,aL:[.48,.85,-.05],aR:[-.92,-.06,-.34],che:[-.40,.18,.24],fR:[-.20,.41,-.38,.10,1.44],root:[-.13,.40,.05,1]},.35],[2.68,DOWN,1],[2.90,LAND(DOWN),1],[3.18,ABSORB,.3],[3.95,{...R0,hip:[0,-.07,-.05],che:[.06,.60,0]}]]);
// 高さ：頂上で少し長く浮く
const arc=(t,a,b,n=2)=>{if(t<a||t>b)return 0;return 1-abs(2*(t-a)/(b-a)-1)**n};
const jumpAt=t=>{t=((t%JD)+JD)%JD;const o=lag(jump,t,.8);o[AT.root+3]=1.02*arc(t,T0,T1,2.4);o[AT.brd+3]=t>1.2&&t<2.66?-2*pi*sm((t-1.2)/1.42):0;return o};
// ---- 前傾跳び：飛ぶように体を前へ投げ出し、前の手は行き先へ、後ろの手は尾を引くように。板は水平に一回転
const FLY={hip:[.03,.03,-.02],pel:[.60,.98,-.04],che:[.98,1.26,-.08],hea:[.10,1.46,.02],fL:[.17,.16,.05,.90,.95],fR:[-.50,.36,-.20,.80,1.40],kn:[-.10,.12],aL:[.26,.16,.93],aR:[-.50,.20,-.80],eL:[.8,-.5,-.1],eR:[-.7,-.6,.25],pL:[.8,0,-1,.1],wL:[-.04,0,0],wR:[-.08,0,0],hL:[0,.45,.55,0,0],hR:[0,.8,.2,0,0],root:[.06,.05,-.02,1],brd:[.04,-.14,.02,0,0,-.04]};
const LEAP={...POP,hip:[.0,-.02,-.02],pel:[.34,.70,-.02],che:[.50,.96,-.04],hea:[.08,1.26,.0],aL:[.66,-.02,.62],aR:[-.74,-.40,-.34],root:[.02,.06,.12,.1]};
const DIP={...DOWN,pel:[.36,.60,0],che:[.56,.80,0],hea:[.12,1.18,0],aL:[.86,.06,.36],aR:[-.86,.0,-.38]};
const swoop=loop(JD,R0,[[0,R0],[.72,{...COIL,che:[.62,.66,0],pel:[.38,.50,0]},.3],[.92,{...COIL,hip:[-.06,-.36,-.15],che:[.64,.68,0],pel:[.38,.50,0]},.3],[1.16,LEAP,1],[1.68,FLY,.22],[2.24,{...FLY,che:[1.08,1.28,-.12],aL:[.22,.20,.94],aR:[-.48,.28,-.80],fR:[-.52,.40,-.20,.80,1.45],root:[.10,.08,-.07,1]},.35],[2.68,DIP,1],[2.90,LAND(DIP),1],[3.18,ABSORB,.3],[3.95,{...R0,hip:[0,-.07,-.05]}]]);
const swoopAt=t=>{t=((t%JD)+JD)%JD;const o=lag(swoop,t,.8);o[AT.root+3]=.92*arc(t,T0,T1,2.4);o[AT.brd+4]+=t>1.2&&t<2.66?-2*pi*sm((t-1.2)/1.42):0;return o};
// ---- ゴール後：空を進む板の上で。風を受けて両腕を開く→片足を後ろへ伸ばして飛ぶ→振り返って手をふる（カメラは後ろ低め）
const WIND={hip:[-.01,-.05,-.01],pel:[.02,.66,-.06],che:[-.26,.98,.04],hea:[-.22,1.20,.04],fL:[.20,0,.03,.92,0],fR:[-.20,0,-.03,.40,.35],kn:[-.10,.20],aL:[.92,.22,.04],aR:[-.92,.26,.02],eL:[.1,-.7,-.7],eR:[-.1,-.7,-.7],wL:[-.08,0,0],wR:[-.08,0,0],hL:[0,1,0,0,0],hR:[0,1,0,0,0]};
const ARAB={hip:[.10,-.05,-.02],pel:[.62,1.14,-.10],che:[.56,1.36,-.10],hea:[-.10,1.50,.02],fL:[.13,0,.02,1.15,0],fR:[-.68,.64,-.24,1.00,1.45],kn:[-.12,.10],aL:[.42,.34,.80],aR:[-.80,.34,-.42],eL:[.6,-.7,-.2],eR:[-.4,-.7,.1],pL:[.8,0,-1,.1],wL:[-.02,0,0],wR:[-.08,0,0],hL:[0,.8,.2,0,0],hR:[0,1,0,0,0],root:[.03,0,-.03,0]};
const BACK={hip:[-.05,-.035,.0],pel:[.05,-.02,-.11],che:[-.06,-.52,.10],hea:[-.04,-1.34,-.10],fL:[.18,0,.03,.60,0],fR:[-.15,0,-.02,-.20,0],kn:[-.20,.02],aL:[.34,-.88,.14],aR:[-.52,.80,.12],eL:[.4,0,-1],eR:[-.9,-.3,-.2],pR:[.9,-.2,.1,1],wL:[.05,0,0],wR:[-.05,.10,0],hL:[.2,.8,0,0,0],hR:[0,.45,.55,0,0]};
const SD=13,sky=loop(SD,WIND,[[0,{...R0,hip:[-.02,-.16,-.08],che:[.14,.72,0]}],[1.3,WIND,.3],[3.2,{...WIND,hip:[-.01,-.035,-.01],che:[-.32,1.0,.06],hea:[-.28,1.24,.02],aL:[.88,.36,.02],aR:[-.88,.40,.0],root:[-.05,0,.03,0]},.4],[4.5,{...WIND,hip:[.04,-.09,-.02],pel:[.30,.92,-.06],che:[.20,1.18,0],fR:[-.34,.10,-.08,.70,1.0]},1],[5.5,ARAB,.3],[7.3,{...ARAB,fR:[-.69,.71,-.24,1.0,1.5],aL:[.38,.42,.80],root:[-.03,0,.0,0]},.4],[8.3,{...E0,hip:[-.02,-.09,-.02],fR:[-.17,0,-.02,.0,.2],aL:[.50,-.70,.20],aR:[-.60,-.60,.20]},1],[9.3,BACK,.4],[9.75,{...BACK,aR:[-.26,.80,-.50]},.7],[10.2,BACK,.7],[10.65,{...BACK,aR:[-.26,.80,-.50]},.7],[11.1,BACK,.5],[11.9,{...E0,hea:[-.05,1.0,0]}]]);
const skyAt=t=>{const o=lag(sky,t,1.3);o[AT.root+3]+=.03*sin(2*pi*t/SD*4)+.03;o[AT.root]+=.035*sin(2*pi*t/SD*3);return o};
// ---- 決めポーズ：板から跳びおりて、板を立てて持つ（ゴール以外で使う用に残す）
const JOY={hip:[0,.03,0],pel:[-.10,.10,.05],che:[-.30,.10,.06],hea:[-.16,.10,.06],fL:[.07,.26,-.26,.12,1.25],fR:[-.07,.34,-.32,-.05,1.35],kn:[-.05,.05],aL:[.52,.84,.04],aR:[-.54,.62,.16],eL:[.5,-.4,-.7],eR:[-.5,-.5,-.6],wL:[-.05,0,0],wR:[-.05,0,0],hL:[0,.9,.1,0,0],hR:[0,.9,.1,0,0],root:[0,-.05,0,.4],brd:[-.43,.38,.02,0,.85,.95]};
const HOLD={hip:[-.055,-.016,0],pel:[.08,-.10,-.13],che:[-.06,.08,.10],hea:[.03,.10,-.15],fL:[.115,0,.09,.48,0],fR:[-.045,0,-.01,-.12,0],kn:[-.48,.06],aL:[.30,.34,.40],eL:[.75,-1,.15],pL:[1,.1,.1,1],wL:[-.06,-.1,0],aR:[-.45,-.62,.20],eR:[-.8,-.4,-.7],gR:[1,-.275,1.00,.105],pR:[1,.4,0,-1],wR:[.05,0,0],hL:[0,0,0,0,1],hR:[.3,0,0,.7,0],brd:[-.375,.655,.02,0,pi/2,pi/2]};
const HOLD2={...HOLD,hip:[-.062,-.022,0],che:[-.07,.12,.12],hea:[.06,.16,-.20],aL:[.24,.36,.42]};
const WAVE={...HOLD,hip:[.03,-.012,0],pel:[.07,.06,.10],che:[-.08,.04,-.06],hea:[-.02,-.02,.12],fL:[.075,0,.0,.16,0],fR:[-.09,0,.09,-.46,0],kn:[-.04,.46],aL:[.42,.86,.12],eL:[.8,-.3,-.3],wL:[-.05,0,0],hL:[0,.4,.6,0,0]};
const GD=8,goal=loop(GD,R0,[[0,R0],[.55,{...R0,hip:[-.02,-.25,-.10],pel:[.36,.34,0],che:[.48,.40,0],hea:[.10,.8,0],aL:[.30,-.80,-.30],aR:[-.34,-.80,-.34]},.4],[.80,{...JOY,hip:[0,.0,0],fL:[.10,.02,0,.3,.9],fR:[-.10,.02,-.02,0,.9],brd:[-.05,.02,0,0,.1,.15]},1],[1.08,JOY,.4],[1.36,{...HOLD,hip:[-.02,-.05,-.01],fL:[.09,.0,.06,.35,.35],fR:[-.06,0,-.01,-.1,.25],aL:[.72,.30,.20],gR:[.6,-.275,1.00,.105],hL:[0,.8,0,0,.2],brd:[-.37,.66,.03,0,1.45,1.5]},1],[1.58,{...HOLD,hip:[-.04,-.14,-.03],pel:[.20,-.02,-.05],che:[.16,.05,.04],aL:[.60,-.10,.30],hL:[0,.5,0,0,.5]},.4],[2.15,HOLD,.4],[3.5,HOLD2,.4],[4.3,WAVE,.4],[4.62,{...WAVE,aL:[.20,.93,.12]}, .6],[4.94,WAVE,.6],[5.26,{...WAVE,aL:[.20,.93,.12]},.6],[5.58,WAVE,.6],[6.3,HOLD,.4],[7.0,HOLD2,.4],[7.3,{...HOLD,hip:[-.02,-.10,-.02],pel:[.2,0,0],che:[.12,.1,0],aL:[.55,-.55,.2],hL:[.3,.7,0,0,0],gR:[.4,-.275,1,.105],fL:[.12,.04,.02,.4,.3],fR:[-.12,.04,0,0,.4],brd:[-.32,.30,.50,0,.2,.8]},1],[7.58,{...R0,hip:[0,.02,-.03],che:[0,.5,0],fL:[.20,.16,.02,.55,.6],fR:[-.20,.18,-.06,.1,.9],aL:[.80,.30,.25],aR:[-.84,.25,-.05],brd:[0,-.02,.02,0,.1,.04]},1]]);
const goalAt=t=>{t=((t%GD)+GD)%GD;const o=lag(goal,t,.6);const off=sm((t-1)/.44)-sm((t-7.45)/.4);o[AT.root+3]=.42*arc(t,.72,1.44)+.18*arc(t,7.3,7.9)-.046*off;return o};
// ---- 動きの一覧。speed は足元の流れ（m/s）
const mix=(a,b,k)=>{const o=new Float64Array(SIZE);for(let i=0;i<SIZE;i++)o[i]=a[i]+(b[i]-a[i])*k;return o};
const SEQ=[[easy,4.3,t=>lag(easy,t)],[fast,4.6,t=>lag(fast,t)],[carve,5.4,t=>lag(carve,t)],[jump,JD,jumpAt],[bump,BD,t=>lag(bump,t,.7)],[swoop,JD,swoopAt],[sky,SD,skyAt]],TOTAL=SEQ.reduce((n,x)=>n+x[1],0),SP=[2.4,6.8,5.2,5.2,0,5.2,2];
const where=t=>{t%=TOTAL;let i=0;while(t>=SEQ[i][1]){t-=SEQ[i][1];i++}return[i,t]},NS=SEQ.length;
const through=t=>{const[i,u]=where(t),v=SEQ[i][2](u),nx=SEQ[(i+1)%NS],pv=SEQ[(i+NS-1)%NS],r=SEQ[i][1]-u;return r<.45?mix(v,nx[2](-r),sm(1-r/.45)*.5):u<.45?mix(v,pv[2](pv[1]+u),(1-sm(u/.45))*.5):v};
const brake=t=>5*(1-sm((t-.3)/1.2)+sm((t-7.5)/.5)),crash=t=>t<.66?4.6:t<.80?4.6-3.8*(t-.66)/.14:.8+3.8*sm((t-1.5)/1.6);
// 名前・長さ・足元の流れ・姿勢・乗り物の上か・見せ方（0 立ち 1 板 2 高く跳ぶ 3 空）
export const MODES=[['立つ',7,()=>0,t=>lag(stand,t,1.2),0],['歩く',WALK*4,()=>STEP*2/WALK,walkAt,0],['くつろぎ',8,()=>2.4,t=>lag(easy,t,1.2),1],['滑る',4.4,()=>4.2,t=>lag(glide,t),1],['加速',5.6,t=>4+3.4*(sm(t/.9)-sm((t-4)/1.4)),t=>lag(fast,t),1],['曲がる',5.4,()=>5.2,t=>lag(carve,t),1],['反り跳び',JD,()=>5.2,jumpAt,2],['前傾跳び',JD,()=>5.2,swoopAt,2],['ぶつかる',BD,crash,t=>lag(bump,t,.7),1],['ゴール後',SD,()=>2,skyAt,3],['決め',GD,brake,goalAt,4],['通し',TOTAL,t=>{const[i,u]=where(t);return i===4?crash(u):SP[i]},through,2]];
export const sample=(mode,t)=>MODES[mode][3](t),blend=mix,height=v=>v[AT.root+3],board=v=>part(v,'brd');
// ---- 骨へ渡す
export function pose(g,root,v){
 const{J,pos,rot}=g,P=k=>part(v,k),hip=P('hip'),pel=P('pel'),che=P('che'),hea=P('hea'),kn=P('kn'),R=P('root');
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
  // 指：手の形を混ぜる。人差し指は少し長く、中指をいちばん低く、小指を軽く上げる。親指は手首からなだらかに続けて内へしまう
  const fb=fg.clone().cross(inw).normalize(),up=inw.clone().cross(fg).normalize().multiplyScalar(ac.dot(inw.clone().cross(fg))<0?-1:1),HW=P('h'+s),sum=HW.reduce((a,b)=>a+max(0,b),0)||1,mixH=f=>SHAPES.reduce((a,S,n)=>a+max(0,HW[n])/sum*f(S),0);
  ['index','middle','ring','pinky'].forEach((N,i)=>{let pr=w,pq=qw.clone();for(let j=1;j<=3;j++){const K=N+'_0'+j+k;if(j===1)pq=pq.clone().multiply(AQ(inw,d*mixH(S=>S.f[i][3])));pq=pq.clone().multiply(AQ(fb,mixH(S=>S.f[i][j-1])));child(K,pr,pq);pr=K}});
  {let pr=w;for(let j=1;j<=3;j++){const K='thumb_0'+j+k,r=j<3?sub(J['thumb_0'+(j+1)+k],J[K]).normalize():sub(J['thumb_03'+k],J['thumb_02'+k]).normalize(),c=[0,1,2].map(n=>mixH(S=>S.t[j-1][n])),D=fg.clone().multiplyScalar(c[0]).addScaledVector(up,c[1]).addScaledVector(inw,c[2]).normalize();child(K,pr,qw.clone().multiply(new T.Quaternion().setFromUnitVectors(r,D)));pr=K}}}
 root.position.set(0,R[3],0);root.rotation.set(R[0],R[1],R[2],'YXZ')}
