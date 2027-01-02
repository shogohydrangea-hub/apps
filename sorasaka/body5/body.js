import * as T from '../three.min.js';
const $=i=>document.getElementById(i),stage=$('stage'),R='../art/body-ref/',Q='?v=8';
const views=[['back',Math.PI],['back45',Math.PI-.785],['side',Math.PI/2],['front',0]];
let meta,buf;
try{[meta,buf]=await Promise.all([fetch('body.json'+Q).then(r=>r.ok?r.json():Promise.reject()),fetch('body.bin'+Q).then(r=>r.ok?r.arrayBuffer():Promise.reject())])}catch{$('msg').textContent='読み込めませんでした。再読み込みしてください';throw Error('load')}
const P=meta.parts,take=(C,k)=>new C(buf,P[k][0],P[k][1]),f32=(a,s)=>Float32Array.from(a,x=>x/s);
const geo=(p,i,at)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(f32(p,16000),3));g.setIndex(new T.BufferAttribute(i,1));for(const[k,a,n]of at)g.setAttribute(k,new T.BufferAttribute(a,n));g.computeVertexNormals();return g};
const mix3=(a,b,c)=>{const o=new Float32Array(a.length*3);for(let i=0;i<a.length;i++){o[i*3]=a[i];o[i*3+1]=b[i];o[i*3+2]=c[i]}return o};
const n=P.wa[1],hn=P.huv[1]/3,fn=P.fkind[1];
const body=geo(take(Int16Array,'pos'),take(Uint16Array,'idx'),[['a',mix3(f32(take(Uint8Array,'wh'),255),f32(take(Uint8Array,'tint'),255),f32(take(Int8Array,'cav'),127)),3]]);
const hair=geo(take(Int16Array,'hpos'),take(Uint16Array,'hidx'),[['a',take(Float32Array,'huv'),3]]);
const fa=[['a',mix3(take(Uint8Array,'fkind'),f32(take(Uint8Array,'ftint'),255),f32(take(Int8Array,'fcav'),127)),3],['uv',f32(take(Uint16Array,'fuv'),65535),2]];
const face=geo(take(Int16Array,'fpos'),take(Uint16Array,'fidx'),fa),lash=geo(take(Int16Array,'fpos'),take(Uint16Array,'fidx2'),fa);
{// one smooth normal per position on the face (UV seams)
 const p=face.attributes.position,q=face.attributes.normal,m=new Map();for(let i=0;i<fn;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4))+'';(m.get(k)||m.set(k,[]).get(k)).push(i)}
 for(const l of m.values())if(l.length>1){let s=new T.Vector3();for(const i of l)s.add(new T.Vector3().fromBufferAttribute(q,i));s.normalize();for(const i of l)q.setXYZ(i,s.x,s.y,s.z)}}
const load=(u,flip=true)=>new T.TextureLoader().loadAsync(u).then(t=>{t.colorSpace=T.NoColorSpace;t.flipY=flip;t.anisotropy=4;t.needsUpdate=true;return t}).catch(()=>null);
const [accent,atlas]=await Promise.all([load('accent.png'+Q),load('face.png'+Q,false)]);
const vs=`attribute vec3 a;uniform float line;varying vec3 N,P,A,W;varying vec2 U;
void main(){P=vec3(position.x*1165.,1979.-position.y*1165.,position.z*1165.);A=a;W=normal;
#ifdef FACE
U=uv;
#endif
N=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);if(line>0.)m.xyz+=N*line*(P.y>1925.&&P.z>70.?.45:(abs(P.x)>470.&&P.y>1000.)?.6:1.);gl_Position=projectionMatrix*m;}`;
const common=`precision highp float;uniform float line,clay;varying vec3 N,P,A,W;varying vec2 U;
float aa(float d){return clamp(.5-d/max(fwidth(d),.0001),0.,1.);}
float ln(float d,float w){return 1.-smoothstep(w*.4,w*1.1+fwidth(d),abs(d));}
float tintAt(){float az=degrees(atan(abs(P.x),P.z-2.)),a[16],h[16];
a[0]=0.;a[1]=10.;a[2]=22.;a[3]=34.;a[4]=46.;a[5]=57.;a[6]=66.;a[7]=74.;a[8]=80.;a[9]=87.;a[10]=99.;a[11]=107.;a[12]=118.;a[13]=135.;a[14]=160.;a[15]=180.;
h[0]=113.;h[1]=111.;h[2]=122.;h[3]=143.;h[4]=156.;h[5]=165.;h[6]=168.;h[7]=167.;h[8]=166.;h[9]=168.;h[10]=177.;h[11]=205.;h[12]=232.;h[13]=252.;h[14]=264.;h[15]=268.;
float v=268.;for(int i=0;i<15;i++)if(az>=a[i]&&az<=a[i+1])v=mix(h[i],h[i+1],(az-a[i])/(a[i+1]-a[i]));float nape=smoothstep(112.,130.,az);v+=nape*(4.*sin(az*1.9+1.)+2.5*sin(az*4.7)-5.);return smoothstep(mix(7.,9.,nape),mix(-5.,-15.,nape),P.y-v);}
vec3 skinAt(vec3 n,float cav){float facing=clamp(n.z,0.,1.),lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),rim=pow(1.-facing,1.75);
 vec3 c=mix(vec3(.885,.635,.485),vec3(.968,.775,.635),sh);c=mix(c,vec3(.84,.57,.42),rim*.62);c=mix(c,vec3(.80,.50,.365),clamp(cav*1.5,0.,1.)*smoothstep(0.,.2,facing)*.5);return mix(c,vec3(1.,.855,.735),clamp(-cav*1.3,0.,1.)*.3);}
vec3 clayAt(vec3 n,vec3 b,float cav){float d=max(0.,dot(n,normalize(vec3(-.5,.52,.69)))),f=max(0.,dot(n,normalize(vec3(.9,-.1,.3))));return b*(.40+.74*d+.18*f)*(1.-.35*clamp(cav*1.5,0.,1.));}
`;
const fsBody=common+`uniform sampler2D accent;
void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;float x=abs(P.x),y=P.y,z=P.z,fr=smoothstep(-20.,20.,z-30.);
 float top=mix(746.,764.,fr)-12.*smoothstep(60.,140.,x)*fr,hem=962.-20.*smoothstep(20.,195.,x),sh1=max(max(top-y,y-hem),x-262.);
 float neck=mix(470.,464.,fr)-120.*pow(min(x,110.)/87.,3.6),arm=y<508.?mix(112.,139.,smoothstep(380.,505.,y)):139.+(y-508.)*.12,tk=max(max(y-643.,neck-y),x-arm);
 float cs=aa(sh1),ct=aa(tk),cloth=max(cs,ct);
 // soft shadow in the fold under each cheek, drawn as a smooth arc (not from the mesh)
 float yf=952.-.0095*(x-64.)*(x-64.)*(x<64.?.72:.42),fold=exp(-pow((y-yf+1.)/(y<yf?11.:5.),2.))*smoothstep(4.,26.,x)*smoothstep(150.,70.,x)*smoothstep(-25.,-45.,z)*.30;
 if(line>0.){gl_FragColor=vec4(mix(vec3(.55,.35,.25),vec3(.11,.16,.155),step(.5,cloth)),1.);return;}
 if(clay>.5){gl_FragColor=vec4(clayAt(n,mix(vec3(.74,.72,.70),vec3(.52,.56,.56),cloth),A.z)*(1.-fold*.55),1.);return;}
 float facing=clamp(n.z,0.,1.),lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),rim=pow(1.-facing,1.75);
 vec3 c=mix(skinAt(n,A.z),vec3(.80,.585,.345),tintAt()*step(.01,A.x)*step(P.y,275.)*.85),g=mix(vec3(.175,.300,.290),vec3(.275,.395,.378),sh);g=mix(g,vec3(.12,.215,.21),rim*.75);g=mix(g,g*.62,clamp(A.z*1.5,0.,1.)*.8);float chin=smoothstep(352.,292.,y+.10*x)*smoothstep(-34.,10.,z)*smoothstep(75.,45.,x);c=mix(c,g,cloth);c*=1.-fold;
 // only the small painted accents of the drawing (knee, ankle, elbow), as a grey high-pass map: no broad light/dark bands, no seam between views
 if(y>300.&&x<430.){bool f=W.z>0.;vec2 u=vec2(((f?P.x:-P.x)+682.)/1365.,1.-y/2048.),t=texture2D(accent,u).rg;float v=mix(1.,(f?t.r:t.g)*.4+.68,smoothstep(.35,.85,abs(W.z))*smoothstep(430.,400.,x)*smoothstep(305.,365.,y)*smoothstep(1850.,1800.,y)*(1.-cloth)*(1.-step(P.y,545.)*smoothstep(200.,180.,x)*step(425.,P.y))*.8);c*=mix(vec3(v*.3+.7,v,v*1.05-.05),vec3(1.),step(1.,v));}
 float seam=max(ln(y-top-26.,1.3)*cs,max(ln(y-hem+20.,1.3)*cs,ln(y-622.,1.3)*ct));seam=max(seam,ln(x,1.)*cs*.5*step(y,930.));c=mix(c,g*.58,clamp(seam,0.,1.)*cloth);c=mix(c,vec3(.13,.17,.16),max(ln(sh1,1.6),ln(tk,1.6))*.75);
 gl_FragColor=vec4(c,1.);}`;
const fsHair=common+`void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;if(line>0.){gl_FragColor=vec4(.47,.31,.16,1.);return;}
 if(clay>.5){gl_FragColor=vec4(clayAt(n,vec3(.70,.67,.62),0.),1.);return;}
 float lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),s=sin(A.x*25.)*.5+sin(A.x*61.+A.y*3.)*.3;vec3 a=vec3(.90,.735,.47),b=vec3(.70,.475,.235),c=mix(b,a,clamp(sh*.85+.18+s*.07,0.,1.));
 c=mix(c,vec3(.985,.89,.67),exp(-pow((A.y-.60-.05*s)/.13,2.))*.4*sh);c=mix(c,vec3(.60,.40,.20),exp(-pow(A.z/.06,2.))*.22);gl_FragColor=vec4(mix(c,b,pow(1.-clamp(n.z,0.,1.),1.75)*.5),1.);}`;
const fsFace=common+`uniform sampler2D atlas;
void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;float k=floor(A.x+.5);vec4 t=texture2D(atlas,U);float l=dot(t.rgb,vec3(.3,.59,.11));
 if(line>0.){if(k>.5||P.y>325.||n.z>.3||(viewMatrix[2][2]<-.3&&abs(viewMatrix[0][2])>.28&&P.y>238.&&P.y<287.&&P.z>12.&&P.z<70.&&abs(P.x)<58.)||(viewMatrix[2][2]>-.05&&P.z>75.&&length(vec2((abs(P.x)-39.)/27.,(P.y-193.)/15.))<1.)||(n.z>.12&&abs(P.x)<32.&&P.y>248.&&P.y<264.&&P.z>95.))discard;gl_FragColor=vec4(.55,.35,.25,1.);return;}
 vec3 c;float o=1.;
 if(k<.5){c=mix(skinAt(n,A.z),vec3(.975,.800,.668),.30*smoothstep(95.,70.,abs(P.x))*smoothstep(296.,276.,P.y)*smoothstep(55.,95.,P.z));if(A.y>.5)c=mix(c,t.rgb,t.a);c=mix(c,vec3(.80,.585,.345),tintAt()*max(A.y,smoothstep(8.,13.,P.z))*smoothstep(198.,188.,P.y)*.85);if(clay>.5)c=mix(clayAt(n,vec3(.74,.72,.70),A.z),vec3(dot(t.rgb,vec3(.33))),A.y*t.a*.7);}
 else if(k<1.5)c=clay>.5?vec3(.3):t.rgb*.45;
 else if(k<3.5&&viewMatrix[2][2]<-.05)c=skinAt(n,0.);
 else if(k<2.5){c=mix(vec3(.72,.67,.67),vec3(.985,.97,.955),smoothstep(181.,191.,P.y));if(clay>.5)c*=.92;c=mix(c,clay>.5?clayAt(n,vec3(.74,.72,.70),0.):skinAt(n,0.),smoothstep(.80,.95,abs(viewMatrix[0][2]))*smoothstep(36.,30.,abs(P.x)));}
 else if(k<3.5){c=t.rgb*mix(.78,1.,smoothstep(182.,189.,P.y));o=t.a;if(clay>.5)c=vec3(dot(c,vec3(.33)));if(o<.02)discard;}
 else{c=vec3(.20,.125,.10);c=mix(c,clay>.5?clayAt(n,vec3(.74,.72,.70),0.):skinAt(vec3(n.xy*.5,.85),0.),smoothstep(.80,.95,abs(viewMatrix[0][2]))*smoothstep(37.,31.,abs(P.x)));}
 gl_FragColor=vec4(c,o);}`;
const CL={value:0},mat=(fs,l,o={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:l?T.BackSide:T.DoubleSide,uniforms:{accent:{value:accent},atlas:{value:atlas},line:{value:l},clay:CL},...o});
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,20),ren=new T.WebGLRenderer({antialias:true,alpha:true,premultipliedAlpha:true});ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setPixelRatio(Math.min(2,devicePixelRatio));stage.prepend(ren.domElement);
const L=.0013,F={defines:{FACE:1}};
for(const[g,m]of[[body,mat(fsBody,0)],[body,mat(fsBody,L)],[hair,mat(fsHair,0)],[hair,mat(fsHair,L)],[face,mat(fsFace,0,F)],[face,mat(fsFace,L,F)],[lash,mat(fsFace,0,{...F,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})]])scene.add(new T.Mesh(g,m));
let vi=0,ang=views[0][1],tilt=0,zoom=1,px=0,py=0;
const draw=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const H=2048/1165/2/zoom,a=w/h;
 cam.left=-H*a;cam.right=H*a;cam.top=H;cam.bottom=-H;cam.updateProjectionMatrix();
 const cy=(1979-1024)/1165-py;const ct=Math.cos(tilt)*5,mid=(1979-1024)/1165;cam.position.set(Math.sin(ang)*ct,mid+Math.sin(tilt)*5,Math.cos(ang)*ct);cam.lookAt(0,mid,0);cam.translateY(cy-mid);
 // reference side view is centred on px 682.5 while z=0 sits at px 665
 const off=(views[vi][0]==='side'?17.5/1165:views[vi][0]==='back45'?15/1165:0)*(ang===views[vi][1]&&!tilt?1:0);cam.translateX(off-px);ren.render(scene,cam)};
const fit=()=>{ren.setSize(stage.clientWidth,stage.clientHeight,false);draw()};new ResizeObserver(fit).observe(stage);
const pick=i=>{vi=i;ang=views[i][1];tilt=0;zoom=1;px=py=0;[...$('views').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));const s=R+views[i][0]+'.png';$('ref').firstElementChild.src=s;$('over').src=s;$('over').style.opacity=$('mix').value/100;$('msg').textContent='上下左右に回転・2本指で拡大';draw()};
[...$('views').children].forEach((b,i)=>b.onclick=()=>pick(i));$('mix').oninput=e=>{if(ang!==views[vi][1]||tilt||zoom!==1)pick(vi);$('over').style.opacity=e.target.value/100};
$('clay').onclick=()=>{CL.value=1-CL.value;$('clay').setAttribute('aria-pressed',!!CL.value);draw()};
$('solo').onclick=()=>{const s=document.body.classList.toggle('solo');$('solo').setAttribute('aria-pressed',s);$('solo').textContent=s?'絵と並べる':'立体だけ大きく'};
const pt=new Map();let gap=0,mx=0,my=0;stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0};
stage.onpointerup=stage.onpointercancel=e=>{pt.delete(e.pointerId);gap=0};
stage.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);$('over').style.opacity=0;$('mix').value=0;
 if(pt.size===1){ang-=dx*.009;tilt=Math.max(-1.5,Math.min(1.5,tilt+dy*.009))}else{const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,u=2048/1165/zoom/stage.clientHeight;if(gap){zoom=Math.min(8,Math.max(1,zoom*d/gap));px+=(x-mx)*u;py-=(y-my)*u;if(zoom===1)px=py=0}gap=d;mx=x;my=y}draw()};
stage.onwheel=e=>{e.preventDefault();zoom=Math.min(8,Math.max(1,zoom*Math.exp(-e.deltaY*.0015)));draw()};
pick(0);window.BODY={set:(a,t=0)=>{ang=a;tilt=t;draw()},zoom:(z,x,y)=>{zoom=z;px=x;py=y;draw()}};
