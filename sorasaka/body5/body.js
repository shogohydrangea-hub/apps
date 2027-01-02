import * as T from '../three.min.js';
const $=i=>document.getElementById(i),stage=$('stage'),R='../art/body-ref/';
const views=[['back',Math.PI],['back45',Math.PI-.785],['side',Math.PI/2],['front',0]];
let meta,buf;
try{[meta,buf]=await Promise.all([fetch('body.json?v=2').then(r=>r.ok?r.json():Promise.reject()),fetch('body.bin?v=2').then(r=>r.ok?r.arrayBuffer():Promise.reject())])}catch{$('msg').textContent='読み込めませんでした。再読み込みしてください';throw Error('load')}
const P=meta.parts,take=(C,k)=>new C(buf,P[k][0],P[k][1]);
const geo=(p,idx)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,x=>x/16000),3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();return g};
const wa=take(Uint8Array,'wa'),wh=take(Uint8Array,'wh'),cv=take(Int8Array,'cav'),n=wa.length;
const body=geo(take(Int16Array,'pos'),take(Uint16Array,'idx')),hair=geo(take(Int16Array,'hpos'),take(Uint16Array,'hidx')),hn=hair.attributes.position.count;
const at=(g,k,a,s)=>g.setAttribute(k,new T.BufferAttribute(a,s));
at(body,'wt',Float32Array.from({length:n*3},(_,i)=>{const k=i/3|0,c=i%3;return c==0?wa[k]/255:c==1?wh[k]/255:cv[k]/127}),3);at(hair,'wt',new Float32Array(hn*3),3);at(hair,'huv',take(Float32Array,'huv'),3);at(body,'huv',new Float32Array(n*3),3);
const face=await new T.TextureLoader().loadAsync(R+'front.png').catch(()=>null);if(face)face.colorSpace=T.NoColorSpace;
const back=await new T.TextureLoader().loadAsync(R+'back.png').catch(()=>null);if(back)back.colorSpace=T.NoColorSpace;
const vs=`attribute vec3 wt;attribute vec3 huv;uniform float line;varying vec3 N,P,H;varying vec3 K;varying vec3 WN;
void main(){vec3 p=position,q=vec3(p.x*1165.,1979.-p.y*1165.,p.z*1165.);P=q;K=wt;H=huv;WN=normal;N=normalize(normalMatrix*normal);
vec4 m=modelViewMatrix*vec4(p,1.);if(line>0.)m.xyz+=N*line;gl_Position=projectionMatrix*m;}`;
const fs=`precision highp float;uniform sampler2D face,back;uniform float hairy,line,hasFace,clay;varying vec3 N,P,H;varying vec3 K;varying vec3 WN;
float aa(float d){return clamp(.5-d/max(fwidth(d),.0001),0.,1.);}
float ln(float d,float w){return 1.-smoothstep(w*.4,w*1.1+fwidth(d),abs(d));}
void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;
 float x=abs(P.x),y=P.y,z=P.z,fr=smoothstep(-20.,20.,z-30.);
 float facing=clamp(n.z,0.,1.),lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5;
 float sh=smoothstep(.48,.93,lit),rim=pow(1.-facing,1.75);
 vec3 c;float clothK=0.;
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
  clothK=cloth;vec3 g=mix(vec3(.175,.300,.290),vec3(.275,.395,.378),sh);g=mix(g,vec3(.12,.215,.21),rim*.75);
  // painted shading from the drawings, laid over the matching side
  if(hasFace>.5&&K.y<.3&&y>300.&&x<430.){vec3 gn=-normalize(cross(dFdx(P),dFdy(P)));float wz=abs(WN.z),w=smoothstep(.45,.80,wz)*smoothstep(430.,400.,x)*smoothstep(305.,365.,y);bool f=WN.z>0.;vec2 uvp=vec2(((f?P.x:-P.x)+682.)/1365.,1.-P.y/2048.);vec3 tx=f?texture2D(face,uvp,1.).rgb:texture2D(back,uvp,1.).rgb;
   float dE=min(abs(sh1),abs(tk));w*=max(smoothstep(mix(9.,3.,step(.5,cloth)),mix(24.,10.,step(.5,cloth)),dE),smoothstep(.75,.9,K.x));vec3 ms=f?vec3(.985,.79,.635):vec3(.95,.745,.60),mc=f?vec3(.245,.375,.365):vec3(.255,.375,.365);
   vec3 rs=clamp(tx/mix(ms,mc,step(.5,cloth)),vec3(.66),vec3(1.16));float isC=step(tx.r,.5);w*=1.-abs(isC-step(.5,cloth));c*=mix(vec3(1.),rs,w*.95);}
  float seam=max(ln(y-top-26.,1.3)*aa(sh1),max(ln(y-hem+20.,1.3)*aa(sh1),ln(y-622.,1.3)*aa(tk)));
  float e=max(ln(sh1,1.6),ln(tk,1.6));
  seam=max(seam,ln(x,1.)*aa(sh1)*.5*step(y,930.));
  float cavity=clamp(K.z*1.5,0.,1.)*smoothstep(0.,.2,facing),ridge=clamp(-K.z*1.3,0.,1.);
  c=mix(c,vec3(.80,.50,.365),cavity*.5*smoothstep(1925.,1890.,y));c=mix(c,vec3(1.,.855,.735),ridge*.30);
  float az=atan(x,z-2.)*57.3,hy=az<46.?mix(109.,141.,pow(az/46.,1.8)):az<80.?mix(141.,181.,(az-46.)/34.):az<112.?mix(181.,206.,(az-80.)/32.):mix(206.,265.,pow((az-112.)/68.,.62));
  c=mix(c,vec3(.80,.585,.345),smoothstep(7.,-3.,y-hy)*step(.12,K.y)*.85);
  g=mix(g,g*.62,cavity*.8);g=mix(g,g*1.12,ridge*.2);c=mix(c,g,cloth);c=mix(c,g*.58,clamp(seam,0.,1.)*cloth);c=mix(c,vec3(.13,.17,.16),e*.75*on);
  if(hasFace>.5&&K.y>.5){vec2 f=vec2((P.x+682.)/1365.,1.-P.y/2048.);float w=smoothstep(.30,.62,-normalize(cross(dFdx(P),dFdy(P))).z)*smoothstep(1.,.86,length(vec2(x/64.,(y-196.)/92.)))*smoothstep(112.,128.,y)*smoothstep(20.,50.,z);c=mix(c,texture2D(face,f).rgb*mix(.93,1.,sh),w);}
 }
 if(line>0.&&hairy<.5&&K.y>.5&&z>55.&&((x<66.&&y<222.)||(x<30.&&y<268.)))discard;
 if(clay>.5&&line==0.){float d=max(0.,dot(n,normalize(vec3(-.5,.52,.69)))),f=max(0.,dot(n,normalize(vec3(.9,-.1,.3))));vec3 b=hairy>.5?vec3(.70,.67,.62):vec3(.74,.72,.70);if(hairy<.5)b=mix(b,vec3(.52,.56,.56),clothK);c=b*(.40+.74*d+.18*f)*(1.-.35*clamp(K.z*1.5,0.,1.));if(hairy<.5&&hasFace>.5&&K.y>.5&&P.z>50.){float l=dot(texture2D(face,vec2((P.x+682.)/1365.,1.-y/2048.)).rgb,vec3(.3,.59,.11));float ew=smoothstep(1.,.8,length(vec2((x-41.)/32.,(y-186.)/26.)));c*=mix(1.,clamp(l/.80,.25,1.1),ew*.85);}}
 if(line>0.)c=hairy>.5?vec3(.47,.31,.16):mix(vec3(.55,.35,.25),vec3(.11,.16,.155),max(step(742.,y)*step(y,966.)*step(K.x,.4),step(470.,y)*step(y,643.)*step(K.x,.4)));
 gl_FragColor=vec4(c,1.);}`;
const CL={value:0};const mat=(h,l)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:l?T.BackSide:T.DoubleSide,uniforms:{back:{value:back||face},face:{value:face},hasFace:{value:face?1:0},hairy:{value:h},line:{value:l},clay:CL}});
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
$('clay').onclick=()=>{CL.value=1-CL.value;$('clay').setAttribute('aria-pressed',!!CL.value);draw()};
$('solo').onclick=()=>{const s=document.body.classList.toggle('solo');$('solo').setAttribute('aria-pressed',s);$('solo').textContent=s?'絵と並べる':'立体だけ大きく'};
const pt=new Map();let gap=0,mx=0,my=0;stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0};
stage.onpointerup=stage.onpointercancel=e=>{pt.delete(e.pointerId);gap=0};
stage.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0];pt.set(e.pointerId,[e.clientX,e.clientY]);$('over').style.opacity=0;$('mix').value=0;
 if(pt.size===1)ang-=dx*.009;else{const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,u=2048/1165/zoom/stage.clientHeight;if(gap){zoom=Math.min(6,Math.max(1,zoom*d/gap));px+=(x-mx)*u;py-=(y-my)*u;if(zoom===1)px=py=0}gap=d;mx=x;my=y}draw()};
stage.onwheel=e=>{e.preventDefault();zoom=Math.min(6,Math.max(1,zoom*Math.exp(-e.deltaY*.0015)));draw()};
pick(0);window.BODY={set:a=>{ang=a;draw()},zoom:(z,x,y)=>{zoom=z;px=x;py=y;draw()}};
