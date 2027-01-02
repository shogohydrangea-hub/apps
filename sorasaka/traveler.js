// 風織りの旅人（立体モデル）をゲームで動かす。girl.js の Girl と同じ使い方：root.position、update(dt,o)、dispose(scene)
// からだと服は body5、姿勢は motion6。体の向きは「左足が前・つま先側が進む向きの右」
import * as T from './three.min.js';
import {createRider} from './body5/rider.js?v=17';
import {createOutfit} from './body5/wear.js?v=3';
import {CLIP,KEYPOSE,blend,pose,board as plank,BRD,ROOT} from './motion6/move.js?v=9';
import {toon} from './world.js?v=2';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{min,max,sin,cos,PI:pi,abs}=Math,cl=(x,a=0,b=1)=>max(a,min(b,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)};
// 場面の光：明るい側と影の側にかける色
const LIGHT={town:[[1.07,.93,.79],[.84,.72,.86]],meadow:[[1.05,1.02,.94],[.90,.92,1.02]]};
let asset=null;export const loadTraveler=()=>asset??=make().catch(e=>{asset=null;throw e});
async function make(){const g=await createRider({dir:'lite/'}),fit=await createOutfit(g);g.hair(false);g.U.hairOn.value=1;fit.wear(true);g.U.env.value=1;
 // 影：同じ骨の動きで、深さだけを描く
 const pack='#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}',dep=(U,vs,d)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:pack,uniforms:{...U,line:{value:0}},defines:d,side:T.DoubleSide});
 g.group.traverse(o=>{if(o.isMesh&&o.material.uniforms&&o.material.uniforms.line&&o.material.uniforms.line.value===0){o.castShadow=true;o.customDepthMaterial=dep(o.material.uniforms,o.material.vertexShader,o.material.defines||{})}});
 // 板（仮）：浮いて進む
 const s=new T.Shape();s.moveTo(-.60,0);s.bezierCurveTo(-.56,-.21,.40,-.17,.70,0);s.bezierCurveTo(.40,.17,-.56,.21,-.60,0);const board=new T.Group(),ln=new T.MeshBasicMaterial({color:'#1b2b29',side:T.BackSide});
 for(const[c,y,k]of[['#35584f',-.036,1],['#e0b05a',-.022,1.01],['#4f8070',-.0125,.97]]){const q=new T.ExtrudeGeometry(s,{depth:.009,bevelThickness:.0035,bevelSize:.0045,bevelSegments:2,curveSegments:24});q.rotateX(-pi/2);const p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)+.55*max(0,x-.36)**2+.5*max(0,-x-.38)**2)}q.computeVertexNormals();const m=new T.Mesh(q,toon({color:c}));m.position.y=y;m.scale.set(k,1,k);m.castShadow=m.receiveShadow=true;board.add(m);if(y===-.022){const o=new T.Mesh(q,ln);o.scale.set(1.012,1.5,1.03);o.position.y=-.006;m.add(o)}}
 return{g,fit,board}}
const turn=new T.Quaternion().setFromAxisAngle(V(0,1,0),pi/2),HOVER=.13,OFF=V(0,0,.045);
export class Traveler{
 constructor(scene,a){Object.assign(this,a);this.root=new T.Group();this.rig=new T.Group();this.root.add(this.rig);this.rig.add(this.g.group,this.board);scene.add(this.root);this.g.group.position.set(0,this.fit.lift,0);this.cur=null;this.air=null;this.kind=0;this.land=9;this.hit=9;this.was=0;this.vy=0;this.t=0;this.fit.reset();this.f=V();this.r=V();this.l=V();this.ly=null}
 dispose(scene){scene.remove(this.root)}
 // いまの状況から、取るべき姿勢を決める
 want(o){const{P,mode,gas,steer,next}=o,t=this.t,rdt=o.rdt;
  if(mode==='fly'||mode==='end'){const a=P.ft,b=CLIP.arch(min(CLIP.T0+.06+a*.62,2.2)),s=CLIP.sky(max(.9,a-.55));return blend(b,s,sm((a-1.15)/.9))}
  if(mode!=='run')return CLIP.easy(t);
  const v=cl((P.v-15)/13),crouch=cl(v*.72+gas*.55),relax=cl(-gas*1.3-.15)*(1-v*.5)+cl((11-P.v)/7);
  let k=blend(CLIP.glide(t),CLIP.fast(2.2+1.3*sin(t*.8)),sm(crouch));if(relax>0)k=blend(k,CLIP.easy(t*.8),sm(relax)*.85);
  const L=P.lean+steer*.18;if(abs(L)>.03)k=blend(k,L>0?KEYPOSE.toe:KEYPOSE.heel,sm(abs(L)*1.55)*.92);
  // 跳ぶ前のため
  const air=P.air||P.free;if(!air&&next){const d=(next.from-P.s)/max(8,P.v);if(d>0&&d<.8)k=blend(k,KEYPOSE.coil,sm(1.25-d/.64))}
  if(air&&!this.air){this.kind=P.free?(this.n=(this.n||0)+1)%3===0?2:1:(this.m=(this.m||0)+1)%2?1:2;this.air={t:0}}
  if(air){const big=P.air&&P.big;if(big)this.kind=0;const u=P.free?cl((5.4-P.vh)/10.8):P.jump?cl((P.s-P.jump.from)/(P.jump.to-P.jump.from)):0;this.air.t+=rdt;
   let tt=CLIP.T0+.04+u*(CLIP.T1-CLIP.T0-.10);if(big){const w=cl((t-(this.b0??=t))/max(.3,P.sT*.96));tt=1.14+w*1.56}else this.b0=null;const c=[CLIP.arch,CLIP.lean,CLIP.grab][this.kind](tt);k=blend(k,c,sm(this.air.t/.14))}
  else if(this.air){this.air=null;this.land=0;this.b0=null}
  if(this.land<1){this.land+=rdt;k=blend(k,CLIP.lean(CLIP.T1+.02+this.land*.9),1-sm((this.land-.12)/.78))}
  if(P.hitT>this.was+.2)this.hit=0;this.was=P.hitT;if(this.hit<2){this.hit+=rdt;k=blend(k,CLIP.bump(.70+this.hit*1.05),sm(this.hit/.09)*(1-sm((this.hit-1.15)/.75)))}
  return k}
 update(dt,o){const{g,fit,root,rig,board,f,r,l}=this,rdt=o.rdt||dt,P=o.P,still=o.mode!=='run'&&o.mode!=='fly'&&o.mode!=='end';this.t+=rdt;
  root.position.copy(o.pos).addScaledVector(o.up,HOVER+.018*sin(this.t*2.1));root.quaternion.copy(o.q).multiply(turn);
  const w=this.want(o);if(!this.cur)this.cur=w.slice();else{const k=1-Math.exp(-rdt*15);for(let i=0;i<w.length;i++)this.cur[i]+=(w[i]-this.cur[i])*(i===BRD+3||i===BRD+4?1:k)}
  const c=this.cur;pose(g,rig,c);const b=plank(c);board.position.set(b[0],b[1],b[2]).add(OFF);board.rotation.set(b[3],b[4],b[5],'YXZ');
  // 風と重さ：進む速さ、上下の動き、道の傾きに合わせる
  f.set(0,0,-1).applyQuaternion(o.q);r.set(1,0,0).applyQuaternion(o.q);if(this.ly===null)this.ly=o.pos.y;const vy=cl((o.pos.y-this.ly)/max(dt,.004),-14,14);this.ly=o.pos.y;this.vy+=(vy-this.vy)*min(1,rdt*8);
  if(still)fit.wind.copy(f).multiplyScalar(o.mode==='dress'?-1.3:-2.2).addScaledVector(r,o.mode==='dress'?.3:1.5);else if(o.mode==='run')fit.wind.copy(f).multiplyScalar(-(1.4+min(28,P.v)*.19)).addScaledVector(r,2.0+1.2*sin(this.t*.7)-o.steer*1.4).addScaledVector(o.up,P.air||P.free?cl(-this.vy*.3,-2.4,-.6):0);else fit.wind.copy(f).multiplyScalar(-4.2).addScaledVector(r,5.0).addScaledVector(o.up,.5);
  fit.G.copy(o.up).multiplyScalar(o.mode==='run'&&(P.air||P.free||this.land<.4)?-16:-9.8);root.updateMatrixWorld(true);fit.O.copy(root.position);
  const U=g.U,S=LIGHT[o.stage]||LIGHT.meadow;U.key.value.fromArray(S[0]);U.amb.value.fromArray(S[1]);l.copy(o.light||V(.3,.6,.7)).transformDirection(o.cam.matrixWorldInverse);U.sunV.value.copy(l);
  g.look(o.cam);fit.update(min(rdt,.04))}
}
