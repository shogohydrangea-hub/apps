import * as T from '../three.min.js';
const $=i=>document.getElementById(i),stage=$('stage'),R='../art/body-ref/';
const views=[['back',Math.PI],['back45',Math.PI-.785],['side',Math.PI/2],['front',0]];
let meta,buf;
try{[meta,buf]=await Promise.all([fetch('body.json?v=1').then(r=>r.ok?r.json():Promise.reject()),fetch('body.bin?v=1').then(r=>r.ok?r.arrayBuffer():Promise.reject())])}catch{$('msg').textContent='読み込めませんでした。再読み込みしてください';throw Error('load')}
const {n,t,hn,ht}=meta;let o=0;const take=(C,k)=>{const a=new C(buf,o,k);o+=a.byteLength;return a};
const geo=(p,idx)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,x=>x/16000),3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();return g};
const bp=take(Int16Array,n*3),wa=take(Uint8Array,n),wh=take(Uint8Array,n);o+=n*8;const bi=take(Uint16Array,t*3),hp=take(Int16Array,hn*3);if(hn%2)o+=2;const hu=take(Float32Array,hn*3),hi=take(Uint16Array,ht*3);
const body=geo(bp,bi),hair=geo(hp,hi);
body.setAttribute('wt',new T.BufferAttribute(Float32Array.from({length:n*2},(_,i)=>(i%2?wh:wa)[i>>1]/255),2));hair.setAttribute('wt',new T.BufferAttribute(new Float32Array(hn*2),2));hair.setAttribute('huv',new T.BufferAttribute(hu,3));body.setAttribute('huv',new T.BufferAttribute(new Float32Array(n*3),3));
{// close normals across bun seam
}
const face=await new T.TextureLoader().loadAsync(R+'front.png').catch(()=>null);if(face)face.colorSpace=T.NoColorSpace;
const vs=`attribute vec2 wt;attribute vec3 huv;uniform float line;varying vec3 N,P,H;varying vec2 K;varying float C;
void main(){vec3 p=position,q=vec3(p.x*1165.,1979.-p.y*1165.,p.z*1165.);P=q;K=wt;H=huv;N=normalize(normalMatrix*normal);
vec4 m=modelViewMatrix*vec4(p,1.);if(line>0.)m.xyz+=N*line;gl_Position=projectionMatrix*m;}`;
const fs=`precision highp float;uniform sampler2D face;uniform float hairy,line,hasFace;varying vec3 N,P,H;varying vec2 K;
float aa(float d){return clamp(.5-d/max(fwidth(d),.0001),0.,1.);}
float ln(float d,float w){return 1.-smoothstep(w*.4,w*1.1+fwidth(d),abs(d));}
void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;
 float x=abs(P.x),y=P.y,z=P.z,fr=smoothstep(-20.,20.,z-30.);
 float facing=clamp(n.z,0.,1.),lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5;
 float sh=smoothstep(.48,.93,lit),rim=pow(1.-facing,1.75);
 vec3 c;
 if(hairy>.5){float s=sin(H.x*25.)*.5+sin(H.x*61.+H.y*3.)*.3+sin(H.x*113.)*.2;
  vec3 a=vec3(.90,.735,.47),b=vec3(.70,.475,.235);c=mix(b,a,clamp(sh*.85+.18+s*.11,0.,1.));
  float band=exp(-pow((H.y-.60-.05*s)/.13,2.));c=mix(c,vec3(.985,.89,.67),band*.50*sh);
  c=mix(c,vec3(.58,.38,.18),exp(-pow(H.z/.07,2.))*.48);c=mix(c,b,rim*.5);}
 else{vec3 skin=mix(vec3(.885,.635,.485),vec3(.968,.775,.635),sh);skin=mix(skin,vec3(.84,.57,.42),rim*.62);
  float bk=1.-fr,lx=x-mix(118.,108.,smoothstep(1250.,1400.,y));
  float spine=exp(-pow(x/7.,2.))*smoothstep(640.,690.,y)*smoothstep(752.,720.,y)*bk+exp(-pow(x/9.,2.))*smoothstep(330.,380.,y)*smoothstep(480.,440.,y)*.35*bk;
  float pop=(exp(-pow((abs(lx)-30.)/9.,2.))*exp(-pow((y-1300.)/48.,2.))*.5+exp(-pow((y-1342.-abs(lx)*.06)/3.5,2.))*smoothstep(42.,15.,abs(lx))*.6)*bk;
  skin=mix(skin,vec3(.82,.53,.39),clamp(spine*.38+pop*.45,0.,1.));c=skin;
  // swimwear-free practice clothes: cut lines in reference pixels
  float top=mix(746.,764.,fr)-12.*smoothstep(60.,140.,x)*fr,hem=966.-20.*smoothstep(20.,195.,x)-4.;
  float sh1=max(top-y,y-hem);
  float neck=mix(470.,464.,fr)-120.*pow(min(x,110.)/87.,3.6);
  float arm=mix(112.,136.,smoothstep(380.,505.,y))+pow(max(0.,y-500.)/14.,2.)*40.;
  float tk=max(max(y-643.,neck-y),x-arm);float on=1.-smoothstep(.72,.80,K.x);
  float cloth=max(aa(sh1),aa(tk))*on;
  vec3 g=mix(vec3(.175,.300,.290),vec3(.275,.395,.378),sh);g=mix(g,vec3(.12,.215,.21),rim*.75);
  float seam=max(ln(y-top-26.,1.3)*aa(sh1),max(ln(y-hem+20.,1.3)*aa(sh1),ln(y-622.,1.3)*aa(tk)));
  float e=max(ln(sh1,1.6),ln(tk,1.6));
  seam=max(seam,ln(x,1.)*aa(sh1)*.5*step(y,930.));
  c=mix(c,g,cloth);c=mix(c,g*.58,clamp(seam,0.,1.)*cloth);c=mix(c,vec3(.13,.17,.16),e*.75*on);
  if(hasFace>.5&&K.y>.5){vec2 f=vec2((P.x+682.)/1365.,1.-P.y/2048.);float w=smoothstep(.42,.72,-normalize(cross(dFdx(P),dFdy(P))).z)*smoothstep(1.,.86,length(vec2(x/64.,(y-196.)/92.)))*smoothstep(112.,128.,y)*smoothstep(20.,50.,z);c=mix(c,texture2D(face,f).rgb*mix(.93,1.,sh),w);}
 }
 if(line>0.&&hairy<.5&&K.y>.5&&z>55.&&x<52.&&y<268.)discard;
 if(line>0.)c=hairy>.5?vec3(.47,.31,.16):mix(vec3(.55,.35,.25),vec3(.11,.16,.155),max(step(742.,y)*step(y,966.)*step(K.x,.4),step(470.,y)*step(y,643.)*step(K.x,.4)));
 gl_FragColor=vec4(c,1.);}`;
const mat=(h,l)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:l?T.BackSide:T.DoubleSide,uniforms:{face:{value:face},hasFace:{value:face?1:0},hairy:{value:h},line:{value:l}}});
const scene=new T.Scene(),root=new T.Group(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,20),ren=new T.WebGLRenderer({antialias:true,alpha:true});scene.add(root);ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setPixelRatio(Math.min(2,devicePixelRatio));stage.prepend(ren.domElement);
const L=.0013;root.add(new T.Mesh(body,mat(0,0)),new T.Mesh(body,mat(0,L)),new T.Mesh(hair,mat(1,0)),new T.Mesh(hair,mat(1,L)));
let vi=0,ang=views[0][1],zoom=1,px=0,py=0;
const draw=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const H=2048/1165/2/zoom,a=w/h;
 cam.left=-H*a;cam.right=H*a;cam.top=H;cam.bottom=-H;cam.updateProjectionMatrix();
 const cy=(1979-1024)/1165-py;cam.position.set(Math.sin(ang)*5,cy,Math.cos(ang)*5);cam.lookAt(0,cy,0);
 // reference side view is centred on px 682.5 while z=0 sits at px 665
 const off=(views[vi][0]==='side'?17.5/1165:views[vi][0]==='back45'?15/1165:0)*(ang===views[vi][1]?1:0);cam.translateX(off-px);ren.render(scene,cam)};
const fit=()=>{ren.setSize(stage.clientWidth,stage.clientHeight,false);draw()};new ResizeObserver(fit).observe(stage);
const pick=i=>{vi=i;ang=views[i][1];zoom=1;px=py=0;[...$('views').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));const s=R+views[i][0]+'.png';$('ref').firstElementChild.src=s;$('over').src=s;$('over').style.opacity=$('mix').value/100;$('msg').textContent='ドラッグで回転・2本指で拡大';draw()};
[...$('views').children].forEach((b,i)=>b.onclick=()=>pick(i));$('mix').oninput=e=>{if(ang!==views[vi][1]||zoom!==1)pick(vi);$('over').style.opacity=e.target.value/100};
$('solo').onclick=()=>{const s=document.body.classList.toggle('solo');$('solo').setAttribute('aria-pressed',s);$('solo').textContent=s?'絵と並べる':'立体だけ大きく'};
const pt=new Map();let gap=0,mx=0,my=0;stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0};
stage.onpointerup=stage.onpointercancel=e=>{pt.delete(e.pointerId);gap=0};
stage.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0];pt.set(e.pointerId,[e.clientX,e.clientY]);$('over').style.opacity=0;$('mix').value=0;
 if(pt.size===1)ang-=dx*.009;else{const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,u=2048/1165/zoom/stage.clientHeight;if(gap){zoom=Math.min(6,Math.max(1,zoom*d/gap));px+=(x-mx)*u;py-=(y-my)*u;if(zoom===1)px=py=0}gap=d;mx=x;my=y}draw()};
stage.onwheel=e=>{e.preventDefault();zoom=Math.min(6,Math.max(1,zoom*Math.exp(-e.deltaY*.0015)));draw()};
pick(0);window.BODY={set:a=>{ang=a;draw()},zoom:(z,x,y)=>{zoom=z;px=x;py=y;draw()}};
