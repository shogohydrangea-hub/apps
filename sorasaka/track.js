// 坂の形：距離 s（m）から、位置・向き・高さを決める。ステージごとに setTrack で入れ替える
import {Vector3} from './three.min.js';
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z),D=Math.PI/180,lerp=(a,b,t)=>a+(b-a)*t;
const sm=(k,s)=>{if(s<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(s<k[i][0]){const[a,x]=k[i-1],[b,y]=k[i],t=(s-a)/(b-a);return x+(y-x)*t*t*(3-2*t)}return k[k.length-1][1]};
export let KEY='',LEN=840,SEA=-100,ROOFS=[],RAMPS=[],JUMPS=[],WIND=[],BLOCKS=[],half=()=>5,street=()=>5,topSpeed=()=>24,N=1100;
let P=[],Tn=[],Rt=[],Up=[],YW=[];
const S={
 town:{len:840,slope:[[0,.02],[24,.04],[52,.2],[280,.2],[300,.15],[455,.16],[490,.22],[640,.19],[700,.26],[812,.2],[836,.03]],yaw:[[0,0],[60,0],[125,-14],[195,10],[265,24],[335,16],[450,4],[540,-12],[640,6],[725,22],[1000,25]],
  roofs:[[322,358,5.2],[370,404,5.2],[418,452,5.6]],ramps:[[286,300,2.3],[822,836,2.9]],jumps:[{from:300,to:325},{from:357.5,to:372},{from:403.5,to:420},{from:451.5,to:480},{from:836,to:960,end:true}],
  half:s=>s>=300&&s<460?2.7:sm([[0,5.2],[280,4.6],[300,3],[460,4.6],[490,6.2],[640,6.2],[700,5],[815,4.2],[836,3.4]],s),top:s=>s>640?30:s>300&&s<460?21:24,
  wind:[[58,122,s=>Math.sin((s-58)/64*Math.PI)*-3],[130,196,s=>Math.sin((s-130)/66*Math.PI*2)*2.9],[206,284,s=>-2.8+5.2*(s-206)/78],[326,356,s=>Math.sin((s-326)/30*Math.PI)*1.5],[373,402,s=>-Math.sin((s-373)/29*Math.PI)*1.5],[421,450,()=>.5],[490,562,s=>Math.sin((s-490)/72*Math.PI*2)*3.9],[572,640,s=>-Math.sin((s-572)/68*Math.PI*2)*3.9],[654,740,s=>3.1-6.2*(s-654)/86],[748,820,s=>Math.sin((s-748)/72*Math.PI*3)*2.1]],
  blocks:[[150,-1.2],[222,2.3],[246,-2.4],[518,-1.2],[548,2.2],[604,.6],[648,-2.9],[688,-.4],[720,2.9],[772,-2.6],[792,2.3]]},
 meadow:{len:1064,frame:true,yaw:[[0,0],[62,15],[132,-15],[205,3],[250,0],[430,0],[655,330],[690,330],[810,327],[1064,322],[1300,322]],
  pitch:[[0,-2],[38,-11],[132,-11],[152,5],[176,-9],[236,-7],[300,-3],[320,0],[336,11],[374,-3],[424,-2],[456,11],[628,11],[664,0],[692,0],[812,360],[836,357],[876,304],[936,304],[992,363],[1036,360],[1064,375],[1120,350],[1300,352]],
  bank:[[428,0],[482,80],[568,82],[616,34],[662,0]],drift:[692,812,.085],roofs:[],ramps:[],jumps:[{from:152,to:180},{from:336,to:378},{from:1064,to:1200,end:true}],
  half:s=>sm([[0,3.9],[228,3.9],[244,3.1],[256,1.75],[306,1.75],[318,3.2],[334,3.2],[376,4.4],[420,4.2],[446,3],[690,2.9],[820,2.9],[990,3.2],[1064,3]],s),top:s=>s>985?33:s>850?37:s>670?31:s>430?28:s>250?25:25,
  wind:[[46,142,s=>Math.sin((s-46)/96*Math.PI*2)*2.3],[184,246,s=>-2+4*(s-184)/62],[252,330,s=>Math.sin((s-252)/78*Math.PI*3)*.8],[381,426,s=>-Math.sin((s-381)/45*Math.PI)*2.3],[440,560,s=>Math.sin((s-440)/120*Math.PI*3)*1.6],[572,676,s=>-Math.sin((s-572)/104*Math.PI*2)*1.6],[696,808,s=>Math.sin((s-696)/112*Math.PI*2)*1.2],[828,975,s=>Math.sin((s-828)/147*Math.PI*4)*1.6],[988,1054,s=>Math.sin((s-988)/66*Math.PI*2)*1.5]],
  blocks:[[88,1.4,2],[118,-1.8,3],[206,.2,2],[224,-2.2,3],[402,1.8,2],[520,-.5,4],[604,.8,4]]}};
export function setTrack(k){const c=S[k];KEY=k;LEN=c.len;N=k==='town'?1060:1290;ROOFS=c.roofs;RAMPS=c.ramps;JUMPS=c.jumps;half=c.half;street=k==='town'?s=>s>=300&&s<462?4.6:c.half(s):c.half;topSpeed=c.top;WIND=c.wind.map(([a,b,f])=>({a,b,f}));BLOCKS=c.blocks.map(([s,x,t],i)=>({s,x,k:t??i%2}));
 P=[];Tn=[];Rt=[];Up=[];YW=[];const p=V();for(let s=0;s<=N;s++){const a=sm(c.yaw,s)*D;YW.push(a);P.push(p.clone());
  if(!c.frame){const d=sm(c.slope,s),t=V(Math.sin(a),-d,-Math.cos(a));Tn.push(t.clone().normalize());Rt.push(V(Math.cos(a),0,Math.sin(a)));Up.push(V(0,1,0));p.add(t)}
  else{const q=sm(c.pitch,s)*D,b=-sm(c.bank,s)*D,cp=Math.cos(q),sp=Math.sin(q),t=V(cp*Math.sin(a),sp,-cp*Math.cos(a)),u=V(-sp*Math.sin(a),cp,sp*Math.cos(a)),r=V(Math.cos(a),0,Math.sin(a)),R=r.clone().multiplyScalar(Math.cos(b)).addScaledVector(u,Math.sin(b)),U=u.clone().multiplyScalar(Math.cos(b)).addScaledVector(r,-Math.sin(b));Tn.push(t);Rt.push(R);Up.push(U);p.add(t);const[d0,d1,dk]=c.drift;if(s>=d0&&s<d1)p.addScaledVector(r,dk)}}
 SEA=k==='town'?P[840].y-8:Math.min(...P.slice(0,1064).map(v=>v.y))-34}
const ix=s=>{s=Math.max(0,Math.min(N-1.001,s));return[s|0,s-(s|0)]};
export const yaw=s=>{const[i,t]=ix(s);return lerp(YW[i],YW[i+1],t)};
export const baseY=s=>{const[i,t]=ix(s);return lerp(P[i].y,P[i+1].y,t)};
export const lift=s=>{for(const[a,b,h]of ROOFS)if(s>=a-.5&&s<=b+.5)return h;for(const[a,b,h]of RAMPS)if(s>=a&&s<=b){const t=(s-a)/(b-a);return h*t*t}return 0};
export const surf=s=>baseY(s)+lift(s);
export function at(s,lat=0,h=0,out=V()){if(s<0){const r=Rt[0],u=Up[0];return out.copy(P[0]).addScaledVector(Tn[0],s).addScaledVector(r,lat).addScaledVector(u,h)}const[i,t]=ix(s);const a=P[i],b=P[i+1],r=Rt[i],r2=Rt[i+1],u=Up[i],u2=Up[i+1];return out.set(lerp(a.x,b.x,t)+lerp(r.x,r2.x,t)*lat+lerp(u.x,u2.x,t)*h,lerp(a.y,b.y,t)+lerp(r.y,r2.y,t)*lat+lerp(u.y,u2.y,t)*h,lerp(a.z,b.z,t)+lerp(r.z,r2.z,t)*lat+lerp(u.z,u2.z,t)*h)}
const mixv=(A,s,o)=>{const[i,t]=ix(s);return o.copy(A[i]).lerp(A[i+1],t).normalize()};
export const tan=(s,o=V())=>mixv(Tn,s,o),right=(s,o=V())=>mixv(Rt,s,o),up=(s,o=V())=>mixv(Up,s,o);
export const windX=s=>{for(const w of WIND)if(s>=w.a&&s<=w.b)return w.f(s);return null};
export const windLen=()=>WIND.reduce((n,w)=>n+w.b-w.a,0);
setTrack('town');
