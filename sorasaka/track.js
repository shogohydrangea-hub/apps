// 坂の形：距離 s（m）から、位置・向き・高さを決める
import {Vector3} from './three.min.js';
const sm=(k,s)=>{if(s<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(s<k[i][0]){const[a,x]=k[i-1],[b,y]=k[i],t=(s-a)/(b-a);return x+(y-x)*t*t*(3-2*t)}return k[k.length-1][1]};
const SLOPE=[[0,.02],[24,.04],[52,.2],[280,.2],[300,.15],[455,.16],[490,.22],[640,.19],[700,.26],[812,.2],[836,.03]];
const YAW=[[0,0],[60,0],[125,-14],[195,10],[265,24],[335,16],[450,4],[540,-12],[640,6],[725,22],[1000,25]];
export const LEN=840,N=1060,BASE=[],YW=[];
{let x=0,y=0,z=0;for(let s=0;s<=N;s++){const a=sm(YAW,s)*Math.PI/180;BASE.push(new Vector3(x,y,z));YW.push(a);x+=Math.sin(a);z-=Math.cos(a);y-=sm(SLOPE,s)}}
const lerp=(a,b,t)=>a+(b-a)*t;
export const yaw=s=>{s=Math.max(0,Math.min(N-1.001,s));const i=s|0;return lerp(YW[i],YW[i+1],s-i)};
export const baseY=s=>{if(s<0)return 0;s=Math.min(N-1.001,s);const i=s|0;return lerp(BASE[i].y,BASE[i+1].y,s-i)};
// 道の上の高さの足し引き：ジャンプ台と屋根の上
export const ROOFS=[[322,358,5.2],[370,404,5.2],[418,452,5.6]];
export const RAMPS=[[286,300,2.3],[822,836,2.9]];
export const JUMPS=[{from:300,to:325},{from:357.5,to:372},{from:403.5,to:420},{from:451.5,to:480},{from:836,to:960,end:true}];
export const lift=s=>{for(const[a,b,h]of ROOFS)if(s>=a-.5&&s<=b+.5)return h;for(const[a,b,h]of RAMPS)if(s>=a&&s<=b){const t=(s-a)/(b-a);return h*t*t}return 0};
export const surf=s=>baseY(s)+lift(s);
// 走れる幅（片側）
export const half=s=>s>=300&&s<460?2.7:sm([[0,5.2],[280,4.6],[300,3],[460,4.6],[490,6.2],[640,6.2],[700,5],[815,4.2],[836,3.4]],s);
export const street=s=>s>=300&&s<462?4.6:half(s);
export function at(s,lat=0,h=0,out=new Vector3()){
 if(s<0){out.set(lat,h,-s);return out}
 s=Math.min(N-1.001,s);const i=s|0,t=s-i,a=BASE[i],b=BASE[i+1],w=lerp(YW[i],YW[i+1],t);
 return out.set(lerp(a.x,b.x,t)+Math.cos(w)*lat,lerp(a.y,b.y,t)+h,lerp(a.z,b.z,t)+Math.sin(w)*lat)}
export const SEA=baseY(840)-8;
// 光の粒：滑らかな線でならべて、体重移動の道しるべにする
export const ORBS=[];
{const run=(a,b,step,f,h=.75)=>{for(let s=a;s<=b;s+=step)ORBS.push({s,x:f(s),h})};
 run(62,118,7,s=>Math.sin((s-62)/56*Math.PI)*-3.1);run(132,184,6.5,s=>Math.sin((s-132)/52*Math.PI*2)*3.1);run(205,262,7,s=>-3+6*(s-205)/57);
 run(304,320,5.3,()=>0,4.4);run(328,352,6,s=>Math.sin((s-328)/24*Math.PI)*1.7);run(374,398,6,s=>-Math.sin((s-374)/24*Math.PI)*1.7);run(424,446,7,()=>.6);
 run(496,560,7,s=>Math.sin((s-496)/64*Math.PI*2)*4.2);run(576,632,7,s=>-Math.sin((s-576)/56*Math.PI*2)*4.2);run(660,735,7,s=>3.4-6.8*(s-660)/75);run(750,814,6.5,s=>Math.sin((s-750)/64*Math.PI*3)*2.4)}
// よける物：手押し車と樽
export const BLOCKS=[[150,-1.2],[222,2.3],[246,-2.4],[518,-1.2],[548,2.2],[604,.6],[648,-2.9],[688,-.4],[720,2.9],[772,-2.6],[792,2.3]].map(([s,x],i)=>({s,x,k:i%2}));
