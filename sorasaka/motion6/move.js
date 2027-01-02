// 立つ・歩く・滑る・曲がる・跳ぶ。数コマの姿勢（キー）をなめらかにつなぎ、手足は行き先から逆算する
// 向き：体の正面 +Z、上 +Y、板で進む向き +X（左足が前）。歩きは +Z へ。長さは m、角度は rad
import * as T from '../three.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,sqrt,PI:pi,max,min,abs,floor}=Math;
const E=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const sub=(a,b)=>a.clone().sub(b),rv=(q,v)=>v.clone().applyQuaternion(q),sm=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
const turn=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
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
 aL:[.20,-.97,.06],// 二の腕の向き（胸の向きに合わせて回る）
 aR:[-.20,-.97,.06],
 bL:[.25,0,0],     // ひじの曲げ・腕のひねり（＋で外へ）・前腕の回し（＋で手のひらが上や前へ）
 bR:[.25,0,0],
 gR:[0,-.300,1,.100], // 右手で決まった場所をつかむ：強さ0〜1と位置
 tL:[0,.075,1.56,-.09], // 左手を頭へ
 tR:[0,-.168,1.42,.07], // 右手を頭へ：強さと、頭から見た位置（立ち姿の座標）
 wL:[0,0],         // 手首の 曲げ（＋で手のひら側）・横
 wR:[0,0],
 brd:[0,0,0,0,0,0], // 板だけの動き：位置と、横回転・向き・鼻先上げ
 hL:[1,0,0,0,0,0], // 手の形の混ぜ具合：力を抜く・踊りの手・揃えて伸ばす・にぎる・ピース・花
 hR:[1,0,0,0,0,0],
 root:[0,0,0,0]};  // 全体の 横倒し（＋でつま先側）・向き・鼻先上げ・高さ
const KEYS=Object.keys(BASE),SIZE=KEYS.reduce((n,k)=>n+BASE[k].length,0),AT={};{let i=0;for(const k of KEYS){AT[k]=i;i+=BASE[k].length}}
const vec=(...ps)=>{const o=new Float64Array(SIZE);for(const k of KEYS){let v=BASE[k];for(const p of ps)if(p[k])v=p[k];if(k==='hL'||k==='hR')while(v.length<BASE[k].length)v=[...v,0];if(v.length!==BASE[k].length)throw Error('pose '+k+' '+v);o.set(v,AT[k])}return o};
const part=(v,k)=>v.subarray(AT[k],AT[k]+BASE[k].length);
// 時間つきのキーを輪にして補間。m は速さの残し方（1で流れ、0でピタッと止まる）
const loop=(dur,base,list)=>{const K=list.map(([t,p,m=1])=>({t,v:vec(base,p),m})),n=K.length;
 K.forEach((k,i)=>{const a=K[(i+n-1)%n],b=K[(i+1)%n];let d=(b.t-a.t);if(d<=0)d+=dur;if(n<3)d=dur;k.d=new Float64Array(SIZE);for(let j=0;j<SIZE;j++){const l=(k.v[j]-a.v[j]),r=(b.v[j]-k.v[j]);k.d[j]=l*r<=0?0:(b.v[j]-a.v[j])/d*k.m}});
 return t=>{t=((t%dur)+dur)%dur;let i=n-1;for(let q=0;q<n;q++)if(K[q].t<=t)i=q;if(t<K[0].t)i=n-1;const a=K[i],b=K[(i+1)%n];let h=b.t-a.t;if(h<=0)h+=dur;let u=t-a.t;if(u<0)u+=dur;u/=h;const u2=u*u,u3=u2*u,o=new Float64Array(SIZE);
  for(let j=0;j<SIZE;j++)o[j]=(2*u3-3*u2+1)*a.v[j]+(u3-2*u2+u)*h*a.d[j]+(3*u2-2*u3)*b.v[j]+(u3-u2)*h*b.d[j];return o}};
// 頭と腕は少し遅れてついてくる
const LAG={aL:.07,aR:.10,wL:.17,wR:.20,hL:.26,hR:.29,bL:.12,bR:.15,che:-.05,hea:-.10};
const lag=(f,t,k=1)=>{const o=f(t);for(const n in LAG){const v=f(t-LAG[n]*k);o.set(part(v,n),AT[n])}return o};
// 手の形。f：人差し指から小指の 付け根・中・先の曲げと横の開き。t：親指の3つの骨の向き（指先へ・人差し指側へ・手のひら側へ）
const SHAPES=[
 {f:[[.16,.30,.16,-.02],[.24,.38,.20,.01],[.30,.42,.22,.05],[.28,.40,.20,.11]],t:[[.88,.34,.34],[.95,.12,.28],[.96,.0,.28]]},
 {f:[[-.02,.14,.08,.03],[.34,.34,.18,.0],[.20,.26,.14,.0],[-.06,.14,.08,-.04]],t:[[.86,.26,.44],[.93,-.02,.36],[.95,-.14,.28]]},
 {f:[[.0,.05,.03,-.05],[.03,.06,.03,.01],[.03,.06,.03,.06],[.0,.06,.03,.13]],t:[[.92,.32,.22],[.98,.14,.12],[.99,.06,.08]]},
 {f:[[.80,.95,.5,.0],[.90,1.0,.5,.0],[.95,1.0,.5,.03],[.95,1.0,.5,.08]],t:[[.72,.30,.62],[.72,-.30,.62],[.5,-.7,.5]]},
 {f:[[.02,.04,.02,.17],[.02,.04,.02,-.14],[1.25,1.35,.7,.0],[1.25,1.35,.7,.05]],t:[[.70,.20,.68],[.66,-.45,.60],[.5,-.75,.42]]},
 {f:[[-.06,.10,.05,.07],[.20,.24,.12,.01],[.16,.22,.11,.0],[-.20,.05,.02,-.15]],t:[[.80,.50,.32],[.90,.42,.12],[.93,.36,.02]]}];
// ---- 立つ：右足に体重、左ひざをゆるめる。途中で髪を耳にかける
const S0={tR:[0,-.24,1.22,.24],hip:[-.062,-.016,0],pel:[.08,-.14,-.14],che:[-.06,.12,.095],hea:[.05,.18,-.12],fL:[.125,0,.10,.50,.0],fR:[-.045,0,-.01,-.14,0],kn:[-.50,.06],aL:[.25,-.96,.05],aR:[-.31,-.95,.05],bL:[.24,0,0],bR:[.28,0,0],wL:[.08,0],wR:[.06,0],hL:[.55,.45,0,0,0],hR:[.55,.45,0,0,0]};
const S1={...S0,hip:[-.068,-.021,.004],che:[-.075,.15,.105],hea:[.02,.30,-.15],aL:[.26,-.96,.10],bL:[.30,0,0]};
const HAIR={...S0,hip:[-.068,-.018,.0],che:[-.05,.02,.12],hea:[.12,-.10,.15],aR:[-.62,-.45,.64],bR:[1.9,.3,1.1],tR:[1,-.215,1.515,.045],wR:[.25,0],hR:[.2,.8,0,0,0]};
const stand=loop(7,S0,[[0,{}],[1.7,S1],[2.9,S0],[3.7,HAIR,.3],[4.5,{...HAIR,tR:[1,-.205,1.485,.000],wR:[.30,0],hea:[.13,-.15,.16]},.3],[5.5,{...S0,hea:[.03,.05,-.04]}]]);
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
 for(const d of[1,-1]){const a=d>0?'L':'R',ph=w+(d>0?pi:0)+.22,f=cos(ph),g=(1+cos(ph-.55))/2,th=-.05+.36*f;
  set('a'+a,d*.26,-cos(th),sin(th));set('b'+a,.18+.34*g*g,-.10*g,0);set('w'+a,.12-.08*sin(ph),0)}
 set('hL',.7,.3,0,0,0);set('hR',.7,.3,0,0,0);return o};
// ---- 滑る：ひざをゆるめ、胸と目線は進む向き。腕は力を抜いて体の横でつり合いを取る
const R0={hip:[-.01,-.115,-.055],pel:[.20,.42,-.03],che:[.16,.66,-.02],hea:[.04,1.22,.03],fL:[.235,0,.01,.66,0],fR:[-.225,0,-.02,.10,0],kn:[-.10,.22],aL:[.58,-.77,.26],aR:[-.60,-.78,-.16],bL:[.50,.20,0],bR:[.45,.10,0],wL:[-.06,0],wR:[-.04,0],hL:[.15,.7,.15,0,0],hR:[.15,.8,.05,0,0]};
const glide=loop(4.4,R0,[[0,{}],[1.1,{hip:[.02,-.185,-.03],pel:[.28,.46,-.07],che:[.26,.78,-.07],hea:[.06,1.25,.05],aL:[.70,-.63,.34],aR:[-.72,-.64,-.26],root:[.085,.06,0,0]}],[2.2,{hip:[-.03,-.075,-.055],che:[.08,.58,.02],aL:[.50,-.84,.20],aR:[-.52,-.85,-.10]}],[3.3,{hip:[-.03,-.165,-.095],pel:[.22,.30,.04],che:[.20,.42,.06],hea:[.03,1.10,.0],aL:[.74,-.56,.38],aR:[-.58,-.80,.14],root:[-.085,-.06,0,0]}]]);
// ---- かがみ込み：腰を落として上体を前の太ももへかぶせる。加速・ため・カーブの土台
const CROUCH={hip:[-.07,-.42,-.10],pel:[.60,.84,-.06],che:[1.05,1.12,-.06],hea:[.16,1.46,.03],fL:[.31,0,.02,1.00,0],fR:[-.25,0,-.05,.46,.62],kn:[.22,.30],aL:[.44,-.66,.61],aR:[-.60,-.22,-.77],bL:[.55,.05,0],bR:[.28,0,0],wL:[-.10,0],wR:[-.06,0],hL:[.1,.6,.3,0,0],hR:[0,.55,.45,0,0]};
// 曲がる：つま先側＝かがみ込んで前の手を路面へ、後ろの腕は伸ばす／かかと側＝腰を落として体を開く
const TOE={...CROUCH,hip:[.0,-.40,-.13],pel:[.64,.66,-.14],che:[1.06,1.02,-.24],hea:[.10,1.45,.02],fL:[.31,0,.02,.84,0],fR:[-.27,0,-.05,.28,.50],aL:[.36,-.90,.24],aR:[-.84,.10,-.53],bL:[.22,.05,0],bR:[.24,.10,0],hL:[0,.4,.6,0,0],hR:[0,.85,.15,0,0],root:[.48,.22,.03,0]};
const HEEL={hip:[.0,-.34,-.25],pel:[.40,.42,.12],che:[.46,.34,.16],hea:[.06,1.10,.04],fL:[.30,0,.02,.78,0],fR:[-.26,0,-.03,.34,.30],kn:[-.04,.42],aL:[.84,-.42,.34],aR:[-.66,-.74,.14],bL:[.30,.20,0],bR:[.45,.10,0],wL:[-.06,0],wR:[-.06,0],hL:[0,.6,.4,0,0],hR:[0,.9,.1,0,0],root:[-.44,-.20,.02,0]};
const UP={...R0,hip:[0,-.07,-.05],che:[.10,.60,0],aL:[.66,-.68,.30],aR:[-.68,-.72,-.12],root:[0,0,-.02,0]};
const carve=loop(5.4,R0,[[0,UP],[.85,{...TOE,hip:[.0,-.33,-.11],root:[.40,.15,.02,0]}],[1.55,TOE,.5],[2.05,{...TOE,hip:[.0,-.36,-.12],root:[.42,.24,.03,0]}],[2.75,{...UP,root:[0,.05,0,0]}],[3.5,{...HEEL,hip:[-.02,-.28,-.23],root:[-.35,-.13,0,0]}],[4.2,HEEL,.5],[4.65,{...HEEL,hip:[-.02,-.30,-.24],root:[-.36,-.22,0,0]}]]);
// ---- くつろぎ：加速していない時。体を起こして後ろ足に乗り、風に乱れる髪を押さえる
const E0={tR:[0,-.24,1.22,.24],hip:[-.045,-.030,-.02],pel:[.07,.30,-.10],che:[-.05,.52,.07],hea:[.0,1.08,-.06],fL:[.19,0,.03,.80,0],fR:[-.15,0,-.01,.16,0],kn:[-.16,.06],aL:[.29,-.95,.10],aR:[-.32,-.94,-.02],bL:[.28,0,0],bR:[.32,0,0],wL:[.08,0],wR:[.06,0],hL:[.35,.65,0,0,0],hR:[.35,.65,0,0,0]};
const E1={...E0,hip:[-.055,-.042,-.025],che:[-.08,.58,.09],hea:[-.10,1.02,-.10],aL:[.31,-.93,.16],bL:[.36,0,0]};
const E2={...E0,hip:[-.06,-.036,-.02],che:[-.07,.44,.13],hea:[.06,.92,.10],aR:[-.62,-.45,.64],bR:[1.9,.3,.8],tR:[1,-.215,1.525,.010],wR:[.25,0],hR:[.1,.9,0,0,0]};
const easy=loop(8,E0,[[0,E0],[2.0,E1],[3.6,{...E0,hip:[-.03,-.026,-.02],pel:[.07,.26,-.05],che:[-.04,.50,.03]}],[4.7,E2,.3],[6.0,{...E2,tR:[1,-.205,1.490,-.030],wR:[.30,0],hea:[.03,1.0,.12]},.3],[7.0,{...E0,hea:[-.02,1.1,0]}]]);
// ---- 加速：かがみ込んで風を切る。前の腕はひざの前に軽くたたみ、後ろの腕は流す
const F0={...CROUCH,root:[.03,.03,.02,0]};
const fast=loop(5.6,F0,[[0,{...R0,hip:[-.04,-.10,-.06],che:[.02,.62,0]}],[.75,F0,.5],[1.7,{...F0,hip:[-.07,-.44,-.10],che:[1.08,1.14,-.10],root:[.10,.05,.0,0]},.6],[2.7,{...F0,che:[1.02,1.08,-.02],aR:[-.60,-.14,-.79],root:[-.05,.0,.02,0]},.6],[3.7,{...F0,hip:[-.07,-.435,-.10],root:[.05,.03,.01,0]},.6],[4.7,{...R0,che:[.22,.74,-.02],hip:[-.02,-.15,-.07]}]]);
// ---- ぶつかる：つんのめる→反り返って片足が浮く→低く踏んばって立て直す
const HIT={hip:[.12,-.10,-.03],pel:[.34,.80,-.10],che:[.74,1.16,-.10],hea:[-.10,1.32,.05],fL:[.25,0,.01,.72,0],fR:[-.25,.20,-.16,.30,.95],kn:[-.05,.25],aL:[.48,-.42,.77],aR:[-.42,-.36,.83],bL:[.55,.15,0],bR:[.65,.15,0],wL:[-.45,0],wR:[-.45,0],hL:[0,.1,.9,0,0],hR:[0,.1,.9,0,0],root:[.05,.10,-.17,0],brd:[-.05,0,0,0,0,0]};
const REEL={hip:[-.15,-.13,-.05],pel:[.02,.66,.12],che:[-.34,.94,.22],hea:[.12,1.25,.08],fL:[.27,.17,.04,.70,-.30],fR:[-.24,0,-.02,.22,0],kn:[-.06,.20],aL:[.86,.14,.48],aR:[-.94,.06,-.10],bL:[.45,.55,0],bR:[.55,.55,0],wL:[-.15,0],wR:[-.15,0],hL:[0,.4,.6,0,0],hR:[0,.4,.6,0,0],root:[-.10,-.06,.15,0],brd:[0,0,0,0,0,0]};
const SAVE={hip:[-.01,-.33,-.17],pel:[.42,.42,.0],che:[.62,.60,.02],hea:[.04,1.22,.0],fL:[.30,0,.01,.66,0],fR:[-.29,0,-.03,.16,.14],kn:[-.06,.36],aL:[.82,-.50,.28],aR:[-.84,-.50,-.18],bL:[.40,.15,0],bR:[.40,.10,0],wL:[-.12,0],wR:[-.10,0],hL:[0,.5,.5,0,0],hR:[0,.5,.5,0,0],root:[.07,.03,-.02,0]};
const BD=4.4,bump=loop(BD,R0,[[0,R0],[.60,{...R0,hip:[-.02,-.13,-.06]}],[.80,HIT,.5],[1.22,REEL,.4],[1.66,SAVE,.4],[2.10,{...SAVE,hip:[-.02,-.28,-.14],root:[-.06,-.02,.01,0]},.6],[2.75,{...E0,hip:[-.03,-.06,-.03],hea:[.16,1.0,-.10],aL:[.42,-.88,.22],aR:[-.44,-.89,.06]}],[3.5,{...R0,hea:[-.02,1.2,.02]}]]);
// ---- 反り跳び：かがみ込んでためる→一息で伸び上がり、胸を反らせたまま長く浮く→両腕を下ろして受ける。板は足の下で一回転
const COIL={...CROUCH,hip:[-.07,-.43,-.13],pel:[.60,.60,-.02],che:[1.06,.76,-.02],hea:[.14,1.24,.02],fL:[.27,0,.01,.66,0],fR:[-.25,0,-.03,.26,.44],aL:[.34,-.62,-.71],aR:[-.40,-.58,-.71],bL:[.22,0,0],bR:[.22,0,0],wL:[.05,0],wR:[.05,0],hL:[.3,.5,.2,0,0],hR:[.3,.5,.2,0,0]};
const POP={hip:[-.05,.0,-.03],pel:[.06,.42,.0],che:[-.06,.46,.06],hea:[-.02,1.04,.0],fL:[.25,.15,.04,.52,.30],fR:[-.25,.0,-.04,.16,.80],kn:[-.02,.2],aL:[.80,-.20,.56],aR:[-.86,-.46,-.20],bL:[.32,.25,0],bR:[.30,.10,0],wL:[.06,0],wR:[.06,0],hL:[.1,.5,.4,0,0],hR:[.1,.5,.4,0,0],root:[-.03,.10,.10,.1],brd:[.02,.03,0,0,0,.28]};
const OPEN={hip:[0,.03,0],pel:[-.12,.26,.12],che:[-.38,.18,.22],hea:[-.14,.78,.08],fL:[.25,.30,.13,.42,.85],fR:[-.20,.42,-.36,.10,1.40],kn:[-.04,.14],aL:[.50,.84,.20],aR:[-.92,-.20,-.34],bL:[.26,.45,0],bR:[.24,.15,0],wL:[-.06,0],wR:[-.08,0],hL:[0,1,0,0,0],hR:[0,1,0,0,0],root:[-.14,.34,.08,1],brd:[.02,-.13,.04,0,.12,.06]};
const DOWN={hip:[-.01,-.06,-.04],pel:[.10,.38,.03],che:[.0,.44,.06],hea:[.16,1.0,.02],fL:[.26,.06,.02,.56,.25],fR:[-.26,.08,-.05,.14,.50],kn:[-.02,.22],aL:[.92,.12,.36],aR:[-.95,-.14,-.22],bL:[.28,.30,0],bR:[.26,.15,0],wL:[.05,0],wR:[.05,0],hL:[0,.7,.3,0,0],hR:[0,.7,.3,0,0],root:[-.03,.12,-.02,.4],brd:[0,-.01,0,0,0,-.02]};
const ABSORB={hip:[-.03,-.36,-.17],pel:[.46,.44,0],che:[.70,.56,.02],hea:[.05,1.15,.02],fL:[.27,0,.01,.62,0],fR:[-.26,0,-.02,.20,.24],kn:[-.05,.38],aL:[.78,-.56,.28],aR:[-.82,-.54,-.18],bL:[.45,.15,0],bR:[.45,.10,0],wL:[-.08,0],wR:[-.08,0],hL:[0,.9,.1,0,0],hR:[0,.9,.1,0,0],root:[0,0,0,0]};
const LAND=k=>({...k,hip:[-.01,-.12,-.08],fL:[.26,0,.01,.58,0],fR:[-.26,0,-.02,.16,.05],aL:[.92,-.14,.34],aR:[-.94,-.26,-.20],root:[0,0,0,0],brd:[0,0,0,0,0,0]});
const JD=4.8,T0=1.06,T1=2.90,jump=loop(JD,R0,[[0,R0],[.72,COIL,.3],[.92,{...COIL,hip:[-.07,-.45,-.13]},.3],[1.16,POP,1],[1.68,OPEN,.22],[2.24,{...OPEN,aL:[.46,.87,.18],aR:[-.93,-.16,-.34],che:[-.40,.18,.24],fR:[-.20,.41,-.38,.10,1.44],root:[-.13,.40,.05,1]},.35],[2.68,DOWN,1],[2.90,LAND(DOWN),1],[3.18,ABSORB,.3],[3.95,{...R0,hip:[0,-.07,-.05],che:[.06,.60,0]}]]);
// 高さ：頂上で少し長く浮く
const arc=(t,a,b,n=2)=>{if(t<a||t>b)return 0;return 1-abs(2*(t-a)/(b-a)-1)**n};
const jumpAt=t=>{t=((t%JD)+JD)%JD;const o=lag(jump,t,.8);o[AT.root+3]=1.02*arc(t,T0,T1,2.4);o[AT.brd+3]=t>1.2&&t<2.66?-2*pi*sm((t-1.2)/1.42):0;return o};
// ---- 前傾跳び：板は足の下のまま、スキージャンプのように体を前へ預ける。つかみ跳び：ひざを引きつけ、後ろの手で板のふちをつかむ
// 体の重心が放物線を描くように、足を引きつけた分だけ板が上がる
const fly=(f,H)=>t=>{t=((t%JD)+JD)%JD;const o=lag(f,t,.8),k=sm((t-T0)/.16)*sm((T1-t)/.16),c=t>T0&&t<T1?4*(t-T0)*(T1-t)/(T1-T0)**2:0;o[AT.root+3]=H*c-.72*min(0,o[AT.hip+1]+.06)*k;return o};
const LEAP={...POP,hip:[.02,-.02,-.02],pel:[.34,.66,-.02],che:[.50,.90,-.04],hea:[.08,1.24,.0],fR:[-.25,0,-.03,.20,.50],fL:[.25,.05,.02,.56,0],aL:[.56,-.30,.77],aR:[-.72,-.60,-.35],root:[.02,.06,.16,0],brd:[0,0,0,0,0,0]};
const FLY={hip:[.10,-.20,-.06],pel:[.62,.92,-.04],che:[.94,1.14,-.06],hea:[-.02,1.42,.02],fL:[.27,0,.01,.86,0],fR:[-.25,0,-.03,.44,.34],kn:[.10,.24],aL:[.60,-.34,.72],aR:[-.70,-.18,-.69],bL:[.22,.15,0],bR:[.20,.05,0],wL:[-.08,0],wR:[-.10,0],hL:[0,.4,.1,0,0,.5],hR:[0,.3,.1,0,0,.6],root:[.06,.05,.05,0],brd:[0,0,0,0,0,0]};
const DIP={...DOWN,hip:[-.01,-.08,-.05],pel:[.30,.56,0],che:[.44,.72,0],hea:[.10,1.18,0],fL:[.26,0,.01,.60,0],fR:[-.26,0,-.02,.18,.20],aL:[.84,-.20,.50],aR:[-.88,-.28,-.38],root:[0,.03,-.04,0],brd:[0,0,0,0,0,0]};
const DOWNUP=[[0,R0],[.72,COIL,.3],[.92,{...COIL,hip:[-.07,-.45,-.13]},.3],[1.16,LEAP,1]],TOUCH=[[2.90,{...LAND(DIP),hip:[-.01,-.10,-.07]},1],[3.18,ABSORB,.3],[3.95,{...R0,hip:[0,-.07,-.05]}]];
const swoopAt=fly(loop(JD,R0,[...DOWNUP,[1.72,FLY,.3],[2.25,{...FLY,hip:[.11,-.23,-.06],che:[.98,1.16,-.08],aL:[.66,-.26,.70],aR:[-.72,-.10,-.69],root:[.05,.04,-.05,0]},.4],[2.68,DIP,1],...TOUCH]),.80);
const GRAB={hip:[-.03,-.535,-.15],pel:[.86,.34,.08],che:[1.46,.30,.46],hea:[.06,1.20,.10],fL:[.28,0,.01,.52,0],fR:[-.27,0,-.02,-.16,.12],kn:[.14,-.22],aL:[.66,.62,-.42],aR:[.11,-.99,.01],bL:[.24,.25,0],bR:[.44,-.80,0],gR:[1,-.06,.085,.246],wL:[-.10,0],wR:[-.05,0],hL:[0,.25,0,0,0,.75],hR:[.2,0,0,.8,0],root:[.20,.34,.10,0],brd:[0,0,0,0,0,0]};
const grabAt=fly(loop(JD,R0,[...DOWNUP.slice(0,3),[1.16,{...LEAP,gR:[0,-.38,.42,.36]},1],[1.66,GRAB,.25],[2.14,{...GRAB,che:[1.48,.26,.50],aL:[.62,.68,-.40],hea:[.0,1.24,.12],root:[.26,.46,.02,0]},.35],[2.68,{...DIP,gR:[0,-.45,.45,.36],pel:[.36,.50,0],che:[.52,.62,0],root:[.04,.12,-.03,0]},1],...TOUCH]),.86);
// ---- ゴール後：進む板の上で、リリィのイラスト4人の立ち姿（art/lineup-01.png）。背中はカメラ側、片足を前に運んで後ろのかかとを上げる
const LILY={hip:[.02,-.022,.035],pel:[.08,1.36,.13],che:[-.07,1.20,-.10],hea:[.08,1.95,-.06],fL:[-.17,0,.045,1.52,.72],fR:[.13,0,-.025,1.20,0],kn:[-.02,.04],wL:[.05,0],wR:[-.05,0],bL:[.45,0,0],bR:[.28,0,0],hL:[.08,.12,0,0,0,.8],hR:[.05,.1,0,0,0,.85]};
const L_TRAVEL={...LILY,aL:[.36,-.93,.02],aR:[-.54,-.84,-.06],hea:[.10,1.98,-.08]};
const L_SAFFRON={...LILY,che:[-.10,1.24,-.08],hea:[.10,1.86,-.10],aL:[.62,-.78,-.04],aR:[-.62,-.78,-.04],bL:[.24,0,0],bR:[.24,0,0],wL:[-.12,0],wR:[-.12,0],hL:[0,.1,0,0,0,.9]};
const L_SUNSET={...LILY,che:[-.08,1.16,-.15],hea:[.20,1.80,.02],aL:[.88,.36,.30],bL:[2.2,.9,0],tL:[1,.070,1.565,-.075],wL:[.20,0],aR:[-.34,-.94,-.05],bR:[.36,0,0]};
const L_SWALLOW={...LILY,che:[-.06,1.18,-.07],hea:[.14,1.92,-.04],aL:[.28,-.95,.14],bL:[.85,-.15,0],aR:[-.48,-.87,-.08],bR:[.26,0,0]};
const soft=(k,a)=>({...k,hip:[k.hip[0],k.hip[1]-.006,k.hip[2]+.006],che:[k.che[0]-.02,k.che[1]+.03,k.che[2]-.02],hea:[k.hea[0]-.04,k.hea[1]-.14,k.hea[2]],...a});
const SD=17,sky=loop(SD,LILY,[[0,{...R0,hip:[-.02,-.16,-.08],che:[.14,.72,0]}],[1.5,L_TRAVEL,.3],[3.9,soft(L_TRAVEL,{aR:[-.58,-.81,-.04]}),.4],[5.2,L_SAFFRON,.3],[7.6,soft(L_SAFFRON,{aL:[.68,-.73,-.02],aR:[-.68,-.73,-.02]}),.4],[9.0,L_SUNSET,.3],[11.3,soft(L_SUNSET,{tL:[1,.072,1.56,-.085]}),.4],[12.7,L_SWALLOW,.3],[15.0,soft(L_SWALLOW),.4],[16.1,{...E0,hip:[-.02,-.08,-.03]}]]);
const skyAt=t=>{const o=lag(sky,t,1.3);o[AT.root+3]+=.03*sin(2*pi*t/SD*5)+.03;o[AT.root]+=.03*sin(2*pi*t/SD*4);return o};
// ---- 決めポーズ：板から跳びおりて、板を立てて持つ（ゴール以外で使う用に残す）
const JOY={hip:[0,.03,0],pel:[-.10,.10,.05],che:[-.30,.10,.06],hea:[-.16,.10,.06],fL:[.07,.26,-.26,.12,1.25],fR:[-.07,.34,-.32,-.05,1.35],kn:[-.05,.05],aL:[.50,.85,.16],aR:[-.66,.72,.20],bL:[.30,.45,0],bR:[.40,.45,0],wL:[-.05,0],wR:[-.05,0],hL:[0,.9,.1,0,0],hR:[0,.9,.1,0,0],root:[0,-.05,0,.4],brd:[-.43,.38,.02,0,.85,.95]};
const HOLD={hip:[-.055,-.016,0],pel:[.08,-.10,-.13],che:[-.06,.08,.10],hea:[.03,.10,-.15],fL:[.115,0,.09,.48,0],fR:[-.045,0,-.01,-.12,0],kn:[-.48,.06],aL:[.40,-.85,.34],bL:[2.25,.80,-.75],wL:[-.05,0],aR:[-.50,-.85,.10],bR:[.9,0,0],gR:[1,-.300,1.00,.100],wR:[.05,0],hL:[0,0,0,0,1],hR:[.3,0,0,.7,0],brd:[-.405,.655,.02,0,pi/2,pi/2]};
const HOLD2={...HOLD,hip:[-.062,-.022,0],che:[-.07,.12,.12],hea:[.06,.16,-.20],aL:[.38,-.84,.39],bL:[2.32,.85,-.75]};
// 手をふる：二の腕はほぼ止めて、ひじから先だけを左右に振る
const WAVE={...HOLD,hip:[.03,-.012,0],pel:[.07,.06,.10],che:[-.08,.04,-.06],hea:[-.02,-.02,.12],fL:[.075,0,.0,.16,0],fR:[-.09,0,.09,-.46,0],kn:[-.04,.46],aL:[.90,.14,.40],bL:[1.35,1.45,-.5],wL:[0,-.16],hL:[0,.4,.6,0,0]};
const WAVE2={...WAVE,aL:[.89,.17,.41],bL:[1.75,1.45,-.5],wL:[0,.16]};
const GD=8,goal=loop(GD,R0,[[0,R0],[.55,{...R0,hip:[-.02,-.25,-.10],pel:[.36,.34,0],che:[.48,.40,0],hea:[.10,.8,0],aL:[.30,-.84,-.44],aR:[-.34,-.83,-.44]},.4],[.80,{...JOY,aL:[.62,-.10,.78],aR:[-.66,-.10,.74],hip:[0,.0,0],fL:[.10,.02,0,.3,.9],fR:[-.10,.02,-.02,0,.9],brd:[-.05,.02,0,0,.1,.15]},1],[1.08,JOY,.4],[1.36,{...HOLD,hip:[-.02,-.05,-.01],fL:[.09,.0,.06,.35,.35],fR:[-.06,0,-.01,-.1,.25],aL:[.80,-.30,.45],bL:[1.2,.4,.2],gR:[.6,-.300,1.00,.100],hL:[0,.8,0,0,.2],brd:[-.40,.66,.03,0,1.45,1.5]},1],[1.58,{...HOLD,hip:[-.04,-.14,-.03],pel:[.20,-.02,-.05],che:[.16,.05,.04],aL:[.62,-.68,.38],bL:[1.7,.45,.4],hL:[0,.5,0,0,.5]},.4],[2.15,HOLD,.4],[3.5,HOLD2,.4],[4.3,WAVE,.4],[4.62,WAVE2,.5],[4.94,WAVE,.5],[5.26,WAVE2,.5],[5.58,WAVE,.5],[6.3,HOLD,.4],[7.0,HOLD2,.4],[7.3,{...HOLD,hip:[-.02,-.10,-.02],pel:[.2,0,0],che:[.12,.1,0],aL:[.55,-.80,.2],bL:[.6,.1,0],hL:[.3,.7,0,0,0],gR:[.4,-.300,1,.100],fL:[.12,.04,.02,.4,.3],fR:[-.12,.04,0,0,.4],brd:[-.32,.30,.50,0,.2,.8]},1],[7.58,{...R0,hip:[0,.02,-.03],che:[0,.5,0],fL:[.20,.16,.02,.55,.6],fR:[-.20,.18,-.06,.1,.9],aL:[.85,-.20,.45],aR:[-.92,-.25,-.15],brd:[0,-.02,.02,0,.1,.04]},1]]);
const goalAt=t=>{t=((t%GD)+GD)%GD;const o=lag(goal,t,.6);const off=sm((t-1)/.44)-sm((t-7.45)/.4);o[AT.root+3]=.42*arc(t,.72,1.44)+.18*arc(t,7.3,7.9)-.046*off;return o};
// ---- 動きの一覧。speed は足元の流れ（m/s）
const mix=(a,b,k)=>{const o=new Float64Array(SIZE);for(let i=0;i<SIZE;i++)o[i]=a[i]+(b[i]-a[i])*k;return o};
const SEQ=[[easy,4.3,t=>lag(easy,t)],[fast,4.6,t=>lag(fast,t)],[carve,5.4,t=>lag(carve,t)],[jump,JD,jumpAt],[bump,BD,t=>lag(bump,t,.7)],[0,JD,swoopAt],[0,JD,grabAt],[sky,SD,skyAt]],TOTAL=SEQ.reduce((n,x)=>n+x[1],0),SP=[2.4,6.8,5.2,5.2,0,5.2,5.2,2];
const where=t=>{t%=TOTAL;let i=0;while(t>=SEQ[i][1]){t-=SEQ[i][1];i++}return[i,t]},NS=SEQ.length;
const through=t=>{const[i,u]=where(t),v=SEQ[i][2](u),nx=SEQ[(i+1)%NS],pv=SEQ[(i+NS-1)%NS],r=SEQ[i][1]-u;return r<.45?mix(v,nx[2](-r),sm(1-r/.45)*.5):u<.45?mix(v,pv[2](pv[1]+u),(1-sm(u/.45))*.5):v};
const brake=t=>5*(1-sm((t-.3)/1.2)+sm((t-7.5)/.5)),crash=t=>t<.66?4.6:t<.80?4.6-3.8*(t-.66)/.14:.8+3.8*sm((t-1.5)/1.6);
// 名前・長さ・足元の流れ・姿勢・乗り物の上か・見せ方（0 立ち 1 板 2 高く跳ぶ 3 空）
export const MODES=[['立つ',7,()=>0,t=>lag(stand,t,1.2),0],['歩く',WALK*4,()=>STEP*2/WALK,walkAt,0],['くつろぎ',8,()=>2.4,t=>lag(easy,t,1.2),1],['滑る',4.4,()=>4.2,t=>lag(glide,t),1],['加速',5.6,t=>4+3.4*(sm(t/.9)-sm((t-4)/1.4)),t=>lag(fast,t),1],['曲がる',5.4,()=>5.2,t=>lag(carve,t),1],['反り跳び',JD,()=>5.2,jumpAt,2],['前傾跳び',JD,()=>5.2,swoopAt,2],['つかみ',JD,()=>5.2,grabAt,2],['ぶつかる',BD,crash,t=>lag(bump,t,.7),1],['ゴール後',SD,()=>2,skyAt,3],['決め',GD,brake,goalAt,4],['通し',TOTAL,t=>{const[i,u]=where(t);return i===4?crash(u):SP[i]},through,2]];
// ゲーム用：場面ごとの姿勢。跳ぶ動きは高さを抜いてある（高さはゲーム側が決める）。T0〜T1 が空中
const ground=f=>t=>{const o=f(t);o[AT.root+3]=0;return o},tuck=f=>t=>{const o=f(t),k=sm((t-T0)/.16)*sm((T1-t)/.16);o[AT.root+3]=-.72*min(0,o[AT.hip+1]+.06)*k;return o};
export const CLIP={easy:t=>lag(easy,t,1.2),glide:t=>lag(glide,t),fast:t=>lag(fast,t),bump:t=>lag(bump,t,.7),arch:ground(jumpAt),lean:tuck(swoopAt),grab:tuck(grabAt),sky:skyAt,T0,T1},KEYPOSE={toe:vec(TOE),heel:vec(HEEL),coil:vec(COIL)},BRD=AT.brd,ROOT=AT.root;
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
  // 腕：肩の向き → 腕のひねり → ひじ（一方向にだけ曲がる）→ 前腕の回し → 手首。鎖骨と肩甲骨は腕が上がるほど一緒に上がる
  const cl='clavicle'+k,u='upperarm'+k,ut='upperarm_tw'+k,o='lowerarm'+k,ot='lowerarm_tw'+k,w='hand'+k,L1=J[u].distanceTo(J[o]),L2=J[o].distanceTo(J[w]),yc=E(0,che[1],0),AQ=(a,x)=>new T.Quaternion().setFromAxisAngle(a,x),wr=P('w'+s),[b0,b1,b2]=P('b'+s);
  const du=sub(J[o],J[u]).normalize(),dl=sub(J[w],J[o]).normalize(),cr=V(d*.12,0,1);cr.addScaledVector(du,-cr.dot(du)).normalize(); // 伸ばした向きと、ひじの内側の向き（立ち姿）
  let U=rv(yc,V(...P('a'+s))).normalize(),ep=b0,ps=b1,pr=b2;const qci=qc.clone().invert();
  const clav=D=>{const c=rv(qci,D),el=Math.acos(max(-1,min(1,-c.y))),up=max(0,el-.70)*.21+max(0,el-2.2)*.12;return qc.clone().multiply(E(0,-d*(.20*max(0,c.z)-.10*max(0,-c.z)),d*up))};
  const swing=(Q,D)=>turn(rv(Q,du),D).multiply(Q);
  let qk=clav(U);const at=Q=>pos.spine_03.clone().add(rv(qc,sub(J[cl],J.spine_03))).add(rv(Q,sub(J[u],J[cl])));let S=at(qk);
  // 決まった場所へ手を置く時だけ、ひじの位置から逆算して混ぜる
  for(const[g0,pole,head]of d<0?[[P('gR'),P('gR')[2]<.5?V(-.80,.10,-.50):V(-.22,-.45,-.88),0],[P('tR'),V(-.80,-.50,.42),1]]:[[P('tL'),V(.95,.25,.15),1]])if(g0[0]>.001){const tp=V(g0[1],g0[2],g0[3]),W=head?pos.head.clone().add(rv(qh,tp.sub(J.head))):tp;let U2=U,e2=0,p2=0,K2=qk;
   for(let n=0;n<3;n++){const S2=at(K2),D=sub(W,S2),r=min(L1+L2-.002,max(.09,D.length()));D.normalize();const h=(r*r+L1*L1-L2*L2)/(2*r),q=rv(yc,pole);q.addScaledVector(D,-D.dot(q)).normalize();const el=D.clone().multiplyScalar(h).addScaledVector(q,sqrt(max(0,L1*L1-h*h)));U2=el.clone().normalize();const F=D.clone().multiplyScalar(r).sub(el).normalize();e2=Math.acos(max(-1,min(1,F.dot(U2))));K2=clav(U2);const c=rv(swing(K2,U2),cr),f=F.addScaledVector(U2,-F.dot(U2)).normalize();p2=Math.atan2(c.clone().cross(f).dot(U2),c.dot(f))*-d}
   const k0=min(1,g0[0]);U=U.clone().lerp(U2,k0).normalize();ep+=(e2-ep)*k0;ps+=(p2-ps)*k0;qk=clav(U);S=at(qk)}
  child(cl,'spine_03',qk);const q0=swing(qk,U),q1=q0.clone().multiply(AQ(du,-d*ps)),hinge=dl.clone().cross(cr).normalize(),q2=q1.clone().multiply(AQ(hinge,ep)),el=S.clone().add(rv(q1,sub(J[o],J[u]))),hd=el.clone().add(rv(q2,sub(J[w],J[o])));
  g.bone(u,q0.clone().multiply(AQ(du,-d*ps*.12)),S);g.bone(ut,q1,S);g.bone(o,q2,el);g.bone(ot,q2.clone().multiply(AQ(dl,-d*pr)),el);
  const ax=dl,fg=sub(J['middle_01'+k],J[w]).normalize(),ac=sub(J['index_01'+k],J['pinky_01'+k]).normalize(),inw=ac.clone().cross(fg).multiplyScalar(-d);inw.addScaledVector(ax,-inw.dot(ax)).normalize();const bend=ax.clone().cross(inw).normalize();
  const qw=q2.clone().multiply(AQ(dl,-d*pr)).multiply(AQ(bend,wr[0])).multiply(AQ(inw,wr[1]*d)).multiply(new T.Quaternion().setFromUnitVectors(fg,ax));g.bone(w,qw,hd);
  // 指：手の形を混ぜる。人差し指は少し長く、中指をいちばん低く、小指を軽く上げる。親指は手首からなだらかに続けて内へしまう
  const fb=fg.clone().cross(inw).normalize(),up=inw.clone().cross(fg).normalize().multiplyScalar(ac.dot(inw.clone().cross(fg))<0?-1:1),HW=P('h'+s),sum=HW.reduce((a,b)=>a+max(0,b),0)||1,mixH=f=>SHAPES.reduce((a,S,n)=>a+max(0,HW[n])/sum*f(S),0);
  ['index','middle','ring','pinky'].forEach((N,i)=>{let pr=w,pq=qw.clone();for(let j=1;j<=3;j++){const K=N+'_0'+j+k;if(j===1)pq=pq.clone().multiply(AQ(inw,d*mixH(S=>S.f[i][3])));pq=pq.clone().multiply(AQ(fb,mixH(S=>S.f[i][j-1])));child(K,pr,pq);pr=K}});
  {let pr=w;for(let j=1;j<=3;j++){const K='thumb_0'+j+k,r=j<3?sub(J['thumb_0'+(j+1)+k],J[K]).normalize():sub(J['thumb_03'+k],J['thumb_02'+k]).normalize(),c=[0,1,2].map(n=>mixH(S=>S.t[j-1][n])),D=fg.clone().multiplyScalar(c[0]).addScaledVector(up,c[1]).addScaledVector(inw,c[2]).normalize();child(K,pr,qw.clone().multiply(new T.Quaternion().setFromUnitVectors(r,D)));pr=K}}}
 root.position.set(0,R[3],0);root.rotation.set(R[0],R[1],R[2],'YXZ')}
