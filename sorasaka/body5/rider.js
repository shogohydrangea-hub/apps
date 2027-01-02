// 風織りの旅人：からだ・顔・仮の髪。骨で動き、下着の色・柄・高さを変えられる
import * as T from '../three.min.js';
const Q='?v=17',root=new URL('.',import.meta.url).href;
const canvasWord=()=>{const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1024,128);x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='center';x.font='600 74px "Avenir Next","Helvetica Neue",Arial,sans-serif';try{x.letterSpacing='10px'}catch{}x.fillText('KAZE ORI',512,68);const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.anisotropy=4;return t};
// pat 0 無地 1 横しま 2 水玉 3 チェック／band 帯の幅（20以上で文字入り）／rise 帯を上げる量（1/1165m）
export const WEAR={
 green:{name:'深緑',c1:0x466561,c2:0x3a5652,c3:0xffffff,pat:0,band:13,trim:0,rise:0},
 grey:{name:'グレー×ロゴ帯',c1:0xb9bcc0,c2:0xf4f3ef,c3:0x2b2e33,pat:0,band:24,trim:0,rise:0},
 black:{name:'黒×ロゴ帯',c1:0x2c2e33,c2:0x1d1f23,c3:0xf0ede6,pat:0,band:24,trim:0,rise:0},
 border:{name:'しましま',c1:0xf3efe6,c2:0x31486b,c3:0x31486b,pat:1,band:9,trim:1,rise:0},
 dot:{name:'水玉',c1:0xb8433f,c2:0xf3e7d6,c3:0xf3e7d6,pat:2,band:9,trim:1,rise:0},
 check:{name:'チェック',c1:0xe9dcc2,c2:0x8a3b2e,c3:0x2f5a50,pat:3,band:11,trim:1,rise:0}};
export async function createRider(o={}){const base=new URL(o.dir||'./',root).href,get=(f,k)=>fetch(base+f+Q).then(r=>r.ok?r[k]():Promise.reject(Error(f)));
const [meta,buf]=await Promise.all([get('body.json','json'),get('body.bin','arrayBuffer')]),names=meta.bones;
const P=meta.parts,take=(C,k)=>new C(buf,P[k][0],P[k][1]),f32=(a,s)=>Float32Array.from(a,x=>x/s);
const geo=(p,i,at)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(f32(p,16000),3));g.setIndex(new T.BufferAttribute(i,1));for(const[k,a,n]of at)g.setAttribute(k,new T.BufferAttribute(a,n));g.computeVertexNormals();return g};
const mix3=(a,b,c)=>{const o=new Float32Array(a.length*3);for(let i=0;i<a.length;i++){o[i*3]=a[i];o[i*3+1]=b[i];o[i*3+2]=c[i]}return o};
const n=P.wa[1],hn=P.huv[1]/3,fn=P.fkind[1],hd=names.indexOf('head');
const body=geo(take(Int16Array,'pos'),take(Uint16Array,'idx'),[['bi',take(Uint8Array,'bone'),4],['bw',f32(take(Uint8Array,'wt'),255),4],['a',mix3(f32(take(Uint8Array,'wh'),255),f32(take(Uint8Array,'tint'),255),f32(take(Int8Array,'cav'),127)),3]]);
const hair=geo(take(Int16Array,'hpos'),take(Uint16Array,'hidx'),[['a',take(Float32Array,'huv'),3],['bi',Uint8Array.from({length:hn*4},(_,i)=>i%4?0:hd),4],['bw',Float32Array.from({length:hn*4},(_,i)=>i%4?0:1),4]]);
const fa=[['bi',take(Uint8Array,'fbone'),4],['bw',f32(take(Uint8Array,'fwt'),255),4],['a',mix3(take(Uint8Array,'fkind'),f32(take(Uint8Array,'ftint'),255),f32(take(Int8Array,'fcav'),127)),3],['uv',f32(take(Uint16Array,'fuv'),65535),2]];
const face=geo(take(Int16Array,'fpos'),take(Uint16Array,'fidx'),fa),lash=geo(take(Int16Array,'fpos'),take(Uint16Array,'fidx2'),fa);
{// one smooth normal per position on the face (UV seams)
 const p=face.attributes.position,q=face.attributes.normal,m=new Map();for(let i=0;i<fn;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4))+'';(m.get(k)||m.set(k,[]).get(k)).push(i)}
 for(const l of m.values())if(l.length>1){let s=new T.Vector3();for(const i of l)s.add(new T.Vector3().fromBufferAttribute(q,i));s.normalize();for(const i of l)q.setXYZ(i,s.x,s.y,s.z)}}
const load=(u,flip=true)=>new T.TextureLoader().loadAsync(u).then(t=>{t.colorSpace=T.NoColorSpace;t.flipY=flip;t.anisotropy=4;t.needsUpdate=true;return t}).catch(()=>null);
const [accent,atlas]=await Promise.all([load(base+(o.dir?'accent.webp':'accent.png')+Q),load(base+(o.dir?'face.webp':'face.png')+Q,false)]);
const vs=`attribute vec3 a;attribute vec4 bi,bw;
#ifdef SH
attribute vec3 dp,dn;
#endif
#ifdef BODY
attribute float cov,cob;varying float Cv,Cu;
#endif
uniform vec4 rq[${names.length}],dq[${names.length}];
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
uniform float line;varying vec3 N,P,A,W;varying vec2 U;
void main(){
#ifdef BODY
Cv=cov;Cu=cob;
#endif
P=vec3(position.x*1165.,1979.-position.y*1165.,position.z*1165.);A=a;W=normal;
#ifdef FACE
U=uv;
#endif
vec4 q0=rq[int(bi.x)],r=vec4(0.),d=vec4(0.);for(int i=0;i<4;i++){int k=int(bi[i]);float w=bw[i]*(dot(q0,rq[k])<0.?-1.:1.);r+=w*rq[k];d+=w*dq[k];}
float lr=length(r);r/=lr;d/=lr;vec3 X=position,Y=normal;
#ifdef SH
X+=dp;Y=normalize(Y+dn);
#endif
vec3 p=spin(r,X)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz));
N=normalize(normalMatrix*spin(r,Y));vec4 m=modelViewMatrix*vec4(p,1.);if(line>0.)m.xyz+=N*line*(P.y>1925.&&P.z>70.?.45:(abs(P.x)>470.&&P.y>1000.)?.6:1.);gl_Position=projectionMatrix*m;}`;
const common=`precision highp float;uniform float line,clay,hairOn;uniform vec3 hv;varying vec3 N,P,A,W;varying vec2 U;
uniform vec3 key,amb,sunV;uniform float env;
vec3 inScene(vec3 c,vec3 n){if(env<.5)return c;float d=dot(n,sunV),k=smoothstep(-.10,.42,d);vec3 o=c*mix(amb,key,k);o+=c*key*.55*pow(1.-clamp(n.z,0.,1.),2.2)*smoothstep(.0,.6,d);return o;}
float aa(float d){return clamp(.5-d/max(fwidth(d),.0001),0.,1.);}
float ln(float d,float w){return 1.-smoothstep(w*.4,w*1.1+fwidth(d),abs(d));}
float tintAt(){float az=degrees(atan(abs(P.x),P.z-2.)),a[16],h[16];
a[0]=0.;a[1]=10.;a[2]=22.;a[3]=34.;a[4]=46.;a[5]=57.;a[6]=66.;a[7]=74.;a[8]=80.;a[9]=87.;a[10]=99.;a[11]=107.;a[12]=118.;a[13]=135.;a[14]=160.;a[15]=180.;
h[0]=113.;h[1]=111.;h[2]=122.;h[3]=143.;h[4]=156.;h[5]=165.;h[6]=168.;h[7]=167.;h[8]=166.;h[9]=168.;h[10]=177.;h[11]=205.;h[12]=232.;h[13]=252.;h[14]=264.;h[15]=268.;
float v=268.;for(int i=0;i<15;i++)if(az>=a[i]&&az<=a[i+1])v=mix(h[i],h[i+1],(az-a[i])/(a[i+1]-a[i]));float nape=smoothstep(112.,130.,az);v+=nape*(4.*sin(az*1.9+1.)+2.5*sin(az*4.7)-5.);return smoothstep(mix(7.,9.,nape),mix(-5.,-15.,nape),P.y-v);}
vec3 skinAt(vec3 n,float cav){float jy=P.z<68.?233.+max(P.z-32.,-4.)*1.11:273.+(P.z-68.)*.42,nk=smoothstep(1.,16.,P.y-jy)*smoothstep(400.,335.,P.y)*smoothstep(85.,60.,abs(P.x))*smoothstep(104.,92.,P.z);float nj=smoothstep(-34.,-4.,P.y-jy)*smoothstep(345.,300.,P.y)*smoothstep(96.,80.,P.z)*smoothstep(-20.,10.,P.z);n.y=mix(n.y,max(n.y,-.02),nj*.9);cav*=1.-nj;n=normalize(vec3(n.x,mix(n.y,.12,nk*.92),n.z+nk*.25));cav*=1.-nk;float facing=clamp(n.z,0.,1.),lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),rim=pow(1.-facing,1.75);
 vec3 c=mix(vec3(.885,.635,.485),vec3(.968,.775,.635),sh);c=mix(c,vec3(.84,.57,.42),rim*.62);c=mix(c,vec3(.80,.50,.365),clamp(cav*1.5,0.,1.)*smoothstep(0.,.2,facing)*.5);c*=mix(vec3(1.),mix(vec3(.945,.875,.845),vec3(1.),smoothstep(270.,352.,P.y)),nk);return mix(c,vec3(1.,.855,.735),clamp(-cav*1.3,0.,1.)*.3);}
vec3 clayAt(vec3 n,vec3 b,float cav){float d=max(0.,dot(n,normalize(vec3(-.5,.52,.69)))),f=max(0.,dot(n,normalize(vec3(.9,-.1,.3))));return b*(.40+.74*d+.18*f)*(1.-.35*clamp(cav*1.5,0.,1.));}
`;
const fsBody=common+`uniform float dressed,gap,cloth3;varying float Cv,Cu;uniform sampler2D accent,word;uniform vec2 flex;uniform float rise,band,pat,trim,full;uniform vec3 c1,c2,c3;
vec3 wear(float y,float b,float e){float u=atan(P.x,P.z-5.)*(y>700.?165.:135.);vec3 g=c1;
 if(pat>.5&&pat<1.5)g=mix(c1,c3,smoothstep(-.12,.12,sin(y*.42)));
 else if(pat<2.5&&pat>1.5){vec2 q=vec2(u/22.,y/22.);q.x+=.5*mod(floor(q.y),2.);q=fract(q)-.5;g=mix(c1,c3,1.-smoothstep(.20,.24,length(q)));}
 else if(pat>2.5){float s=step(.5,fract(u/30.)),t=step(.5,fract(y/30.));g=mix(c1,c3,(s+t)*.5);g=mix(g,c2,max(ln(fract(u/30.)-.25,.03),ln(fract(y/30.)-.25,.03))*.6);}
 if(b<band&&b>0.){g=c2;vec4 t=texture2D(word,vec2(u/(y>700.?207.:212.),(y>700.?1.-b/band:b/band)));g=mix(g,c3,t.r*step(20.,band));}
 else if(e>-6.)g=mix(c1,c2,.999*trim);return g;}
void main(){if((dressed>.5&&Cv>.5)||(cloth3>.5&&Cu>.5))discard;vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;float x=abs(P.x),y=P.y,z=P.z,fr=smoothstep(-20.,20.,z-30.);
 float bk=1.-smoothstep(-14.,26.,z),sx=clamp((x-7.)/185.,0.,1.);
 // briefs: low waist, high legs, so that hip-slung trousers and hot pants both cover them. rise lifts the waistband into view
 float bt=1.-smoothstep(-80.,75.,z),top=mix(868.,850.,bt)-26.*smoothstep(20.,185.,x)-rise,leg=935.-mix(53.*pow(sx,.72),53.*pow(sx,1.5)-0.,bk);leg=mix(leg,935.+13.*smoothstep(14.,44.,x)-66.*pow(clamp((x-30.)/162.,0.,1.),2.3),bk);float sh1=max(max(top-y,y-leg),x-262.);
 // bandeau: no straps, clear of collarbone, shoulders and back
 float tt=mix(472.+26.*pow(x/110.,2.),520.,bk),tb=600.,arm=y<508.?mix(112.,139.,smoothstep(380.,505.,y)):139.+(y-508.)*.12,tk=max(max(y-tb,tt-y),x-arm);
 // 標準は前だけのカップ。背中・脇・あばらには何も出さない（full=1 で帯型）
 vec2 cq=abs(vec2((x-55.)/50.,(y-522.)/(y<522.?52.:58.)));float cd=(pow(pow(cq.x,2.5)+pow(cq.y,2.5),.4)-1.)*50.,cb=max(x-26.,abs(y-532.)-20.),hk=clamp(.5+.5*(cb-cd)/16.,0.,1.),cup=max(mix(cb,cd,hk)-16.*hk*(1.-hk),34.-z);if(full<.5)tk=cup;
 if(cloth3>.5)sh1=1e3;float cs=aa(sh1),ct=aa(tk),cloth=max(cs,ct);
 // soft shadow in the fold under each cheek, drawn as a smooth arc (not from the mesh)
 float yf=952.-.0095*(x-64.)*(x-64.)*(x<64.?.72:.42),fold=exp(-pow((y-yf+1.)/(y<yf?11.:5.),2.))*smoothstep(4.,26.,x)*smoothstep(150.,70.,x)*smoothstep(-25.,-45.,z)*.30*(P.x>0.?flex.x:flex.y);
 if(line>0.&&abs(hv.y)<.965&&x>9.&&x<56.&&y>340.&&y<448.&&z>24.)discard;
 if(line>0.){gl_FragColor=vec4(mix(vec3(.55,.35,.25),vec3(.11,.16,.155),step(.5,cloth)),1.);return;}
 if(clay>.5){gl_FragColor=vec4(clayAt(n,mix(vec3(.74,.72,.70),vec3(.52,.56,.56),cloth),A.z)*(1.-fold*.55),1.);return;}
 float facing=clamp(n.z,0.,1.),lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),rim=pow(1.-facing,1.75);
 vec3 c=mix(skinAt(n,A.z*(1.-.6*smoothstep(90.,60.,x)*smoothstep(330.,350.,y)*smoothstep(470.,430.,y)*smoothstep(10.,30.,z))*(1.-.75*bk*smoothstep(30.,8.,x)*smoothstep(790.,830.,y))*(1.-.6*bk*smoothstep(26.,10.,x)*smoothstep(600.,640.,y))),vec3(.80,.585,.345),tintAt()*step(.01,A.x)*step(P.y,275.)*.85*hairOn),g=wear(y,cs>ct?y-top:full>.5?tb-y:1e3,cs>ct?y-leg:full>.5?tt-y:tk);g*=mix(.66,1.,sh);g=mix(g,g*.55,rim*.7);g=mix(g,g*.84,clamp(A.z*1.4,0.,1.)*.8);float chin=smoothstep(352.,292.,y+.10*x)*smoothstep(-34.,10.,z)*smoothstep(75.,45.,x);c*=1.-fold*vec3(.38,.72,.80);c=mix(c,g*(1.-fold*.7),cloth);
 // only the small painted accents of the drawing (knee, ankle, elbow), as a grey high-pass map: no broad light/dark bands, no seam between views
 if(y>300.&&x<430.){bool f=W.z>0.;vec2 u=vec2(((f?P.x:-P.x)+682.)/1365.,1.-y/2048.),t=texture2D(accent,u).rg;float v=mix(1.,(f?t.r:t.g)*.4+.68,smoothstep(.35,.85,abs(W.z))*smoothstep(430.,400.,x)*smoothstep(305.,365.,y)*smoothstep(1850.,1800.,y)*(1.-cloth)*(1.-step(P.y,545.)*smoothstep(200.,180.,x)*step(425.,P.y))*.8*mix(1.,.3,smoothstep(175.,205.,x)*step(y,1000.))*(W.z<0.?.45:1.));c*=mix(vec3(v*.3+.7,v,v*1.05-.05),vec3(1.),step(1.,v));}
 float eb=min(y-top,min(leg-y,1e3)),et=min(y-tt,tb-y),edge=max(ln(y-top-band,1.)*cs*step(.5,band),ln(tb-y-band,1.)*ct*step(.5,band)*full);c=mix(c,g*.66,edge);c=mix(c,g*.45,max(ln(sh1,1.5),ln(tk,1.5))*.8);
 // ひじ：先の赤みと、内側の骨の小さなふくらみ
 {vec3 e=vec3(x,y,z);float tp=exp(-dot((e-vec3(284.,615.,-41.))/vec3(15.,15.,15.),(e-vec3(284.,615.,-41.))/vec3(15.,15.,15.)));vec3 m=(e-vec3(255.,636.,-8.))/vec3(10.,10.,11.),k=(e-vec3(262.,648.,-10.))/vec3(10.,8.,11.);c*=mix(vec3(1.),vec3(1.,.90,.865),tp*.75);c=mix(c,vec3(1.,.87,.76),exp(-dot(m,m))*.35);c*=mix(vec3(1.),vec3(.95,.86,.82),exp(-dot(k,k))*.55);}
 // ズボンの帯が背中から離れた時、すき間の奥を暗くする
 if(gap>0.)c*=mix(vec3(1.),vec3(.50,.37,.34),gap*(dressed>.5?smoothstep(800.,832.,y-.10*max(0.,x-60.)):smoothstep(top-6.,top+30.,y))*smoothstep(70.,20.,z)*smoothstep(930.,915.,y)*smoothstep(215.,195.,x));
 gl_FragColor=vec4(inScene(c,n),1.);}`;
const fsHair=common+`void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;if(line>0.){gl_FragColor=vec4(.47,.31,.16,1.);return;}
 if(clay>.5){gl_FragColor=vec4(clayAt(n,vec3(.70,.67,.62),0.),1.);return;}
 float lit=dot(n,normalize(vec3(-.14,.42,.90)))*.5+.5,sh=smoothstep(.48,.93,lit),s=sin(A.x*25.)*.5+sin(A.x*61.+A.y*3.)*.3;vec3 a=vec3(.90,.735,.47),b=vec3(.70,.475,.235),c=mix(b,a,clamp(sh*.85+.18+s*.07,0.,1.));
 c=mix(c,vec3(.985,.89,.67),exp(-pow((A.y-.60-.05*s)/.13,2.))*.4*sh);c=mix(c,vec3(.60,.40,.20),exp(-pow(A.z/.06,2.))*.22);gl_FragColor=vec4(mix(c,b,pow(1.-clamp(n.z,0.,1.),1.75)*.5),1.);}`;
const fsFace=common+`uniform sampler2D atlas;
void main(){vec3 n=normalize(N);if(!gl_FrontFacing&&line==0.)n=-n;float k=floor(A.x+.5);vec4 t=texture2D(atlas,U);float l=dot(t.rgb,vec3(.3,.59,.11));
 if(line>0.){if(k>.5||P.y>325.||n.z>.3||(hv.z<-.3&&abs(hv.x)>.28&&P.y>238.&&P.y<287.&&P.z>12.&&P.z<70.&&abs(P.x)<58.)||(hv.z>-.05&&P.z>75.&&length(vec2((abs(P.x)-39.)/27.,(P.y-193.)/15.))<1.)||(n.z>.12&&abs(P.x)<32.&&P.y>248.&&P.y<264.&&P.z>95.))discard;gl_FragColor=vec4(.55,.35,.25,1.);return;}
 vec3 c;float o=1.;
 if(k<.5){c=mix(skinAt(n,A.z),vec3(.975,.800,.668),.30*smoothstep(95.,70.,abs(P.x))*smoothstep(296.,276.,P.y)*smoothstep(55.,95.,P.z));if(A.y>.5)c=mix(c,t.rgb,t.a);c=mix(c,vec3(.80,.585,.345),tintAt()*max(A.y,smoothstep(8.,13.,P.z))*smoothstep(198.,188.,P.y)*.85*hairOn);if(clay>.5)c=mix(clayAt(n,vec3(.74,.72,.70),A.z),vec3(dot(t.rgb,vec3(.33))),A.y*t.a*.7);}
 else if(k<1.5)c=clay>.5?vec3(.3):t.rgb*.45;
 else if(k<3.5&&hv.z<-.05)c=skinAt(n,0.);
 else if(k<2.5){c=mix(vec3(.72,.67,.67),vec3(.985,.97,.955),smoothstep(181.,191.,P.y));if(clay>.5)c*=.92;c=mix(c,clay>.5?clayAt(n,vec3(.74,.72,.70),0.):skinAt(n,0.),smoothstep(.80,.95,abs(hv.x))*smoothstep(36.,30.,abs(P.x)));}
 else if(k<3.5){c=t.rgb*mix(.78,1.,smoothstep(182.,189.,P.y));o=t.a;if(clay>.5)c=vec3(dot(c,vec3(.33)));if(o<.02)discard;}
 else{c=vec3(.20,.125,.10);c=mix(c,clay>.5?clayAt(n,vec3(.74,.72,.70),0.):skinAt(vec3(n.xy*.5,.85),0.),smoothstep(.80,.95,abs(hv.x))*smoothstep(37.,31.,abs(P.x)));}
 gl_FragColor=vec4(inScene(c,n),o);}`;
const hex=h=>new T.Vector3((h>>16&255)/255,(h>>8&255)/255,(h&255)/255),nb=names.length,R=names.map(()=>new T.Quaternion()),D=names.map(()=>new T.Vector4(0,0,0,0));
const U={env:{value:0},key:{value:new T.Vector3(1,1,1)},amb:{value:new T.Vector3(1,1,1)},sunV:{value:new T.Vector3(0,.5,.8)},cloth3:{value:0},dressed:{value:0},gap:{value:0},accent:{value:accent},atlas:{value:atlas},word:{value:canvasWord()},clay:{value:0},hairOn:{value:1},hv:{value:new T.Vector3()},rq:{value:R},dq:{value:D},flex:{value:new T.Vector2(1,1)},full:{value:0},rise:{value:0},band:{value:0},pat:{value:0},trim:{value:0},c1:{value:hex(0)},c2:{value:hex(0)},c3:{value:hex(0)}};
const mat=(fs,l,o={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:l?T.BackSide:T.DoubleSide,uniforms:{...U,line:{value:l}},...o});
const SH={defines:{SH:1,BODY:1}},L=.0013,F={defines:{FACE:1}},group=new T.Group(),hm=[];
for(const[g,m]of[[body,mat(fsBody,0,SH)],[body,mat(fsBody,L,SH)],[hair,mat(fsHair,0)],[hair,mat(fsHair,L)],[face,mat(fsFace,0,F)],[face,mat(fsFace,L,F)],[lash,mat(fsFace,0,{...F,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})]]){const o=new T.Mesh(g,m);o.frustumCulled=false;group.add(o);if(g===hair)hm.push(o)}
// 骨：J 立ち姿の関節、pos/rot いまの関節。bone(名前, 回転, 位置)
// 肩の形：腕の向きごとに計算しておいた補正を混ぜ、先頭の数千点だけ書きかえる
const CR=meta.corr||{dir:[],inv:[],k:1,ea:[]},SG=[];let NS=0;for(const[id,sg,kind]of[['l',1,0],['r',-1,0],['el',1,1],['er',-1,1]]){const m=P['n_'+id]||0;if(m)SG.push({sg,kind,o:NS,m,s:id.slice(-1),c:take(Int16Array,'cd_'+id),e:take(Int8Array,'cn_'+id),was:null});NS+=m}
const DP=new T.BufferAttribute(new Float32Array(n*3),3),DN=new T.BufferAttribute(new Float32Array(n*3),3);for(const[k,a]of[['dp',DP],['dn',DN]]){a.setUsage(T.DynamicDrawUsage);body.setAttribute(k,a)}
const n0=body.attributes.normal.array.slice(0,NS*3),KD=CR.dir.length,EA=CR.ea||[];
const fix={n:0};{const a=new T.BufferAttribute(new Float32Array(n),1);body.setAttribute('cov',a);body.setAttribute('cob',a)}
const shoulders=()=>{let ch=false;for(const S of SG){const{s,sg,kind,o,m,c,e}=S,M=m*3,A=DP.array,B=DN.array,O=o*3,wk=[];let keep=0;
 if(kind){q.copy(rot['upperarm_tw_'+s]).invert().multiply(rot['lowerarm_'+s]);const an=2*Math.acos(Math.min(1,Math.abs(q.w)));if(S.was!==null&&Math.abs(S.was-an)<4e-4)continue;S.was=an;let i=0;while(i<EA.length&&an>EA[i])i++;const a0=i?EA[i-1]:0,f=i<EA.length?(an-a0)/(EA[i]-a0):0;for(let k=0;k<EA.length;k++)wk[k]=0;if(i<EA.length)wk[i]=f;if(i)wk[i-1]=i<EA.length?1-f:1;keep=i?0:1-f}
 else{t.copy(J['lowerarm_'+s]).sub(J['upperarm_'+s]).normalize().applyQuaternion(rot['upperarm_'+s]).applyQuaternion(q.copy(rot.spine_03).invert());t.x*=sg;if(S.was&&S.was.distanceToSquared(t)<1e-7)continue;S.was=(S.was||new T.Vector3()).copy(t);
  const f=CR.dir.map(d=>Math.exp(CR.k*(d[0]*t.x+d[1]*t.y+d[2]*t.z-1)));for(let i=0;i<KD;i++){let v=0;for(let k=0;k<KD;k++)v+=CR.inv[i][k]*f[k];wk[i]=v}let sum=0;for(const v of wk)sum+=v;if(sum>.2)for(let i=0;i<KD;i++)wk[i]/=sum}
 ch=true;A.fill(0,O,O+M);B.fill(0,O,O+M);for(let k=0;k<wk.length;k++){const w=wk[k];if(Math.abs(w)<.004)continue;const h=k*M,a=w/16000,b=w/127;for(let i=0;i<M;i++){A[O+i]+=c[h+i]*a;B[O+i]+=e[h+i]*b}}for(let i=O;i<O+M;i++)B[i]-=n0[i]*(1-keep)}
 if(ch)fix.n++;if(ch)for(const a of[DP,DN]){if(a.addUpdateRange){a.clearUpdateRanges();a.addUpdateRange(0,NS*3)}a.needsUpdate=true}};
const J={},pos={},rot={};names.forEach((k,i)=>{J[k]=new T.Vector3(...meta.joints[k]);pos[k]=J[k].clone();rot[k]=R[i]});
const ix=Object.fromEntries(names.map((k,i)=>[k,i])),t=new T.Vector3(),q=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3();
return{fsBody,group,J,pos,rot,names,U,NS,fix,D,DP,DN,meta,vs,common,base,Q,body,nb,
 bone(k,r,p){const i=ix[k];R[i].copy(r);pos[k].copy(p);t.copy(p).sub(a.copy(J[k]).applyQuaternion(r)).multiplyScalar(.5);q.set(t.x,t.y,t.z,0).multiply(r);D[i].set(q.x,q.y,q.z,q.w)},
 rest(){for(const k of names){this.bone(k,q.identity().clone(),J[k])}},
 wear(w,o={}){const s={...(WEAR[w]||w),...o};for(const k of['rise','band','pat','trim','full'])U[k].value=s[k]||0;for(const k of['c1','c2','c3'])U[k].value.copy(hex(s[k]))},
 hair(on){hm.forEach(o=>o.visible=on);U.hairOn.value=+on},clay(on){U.clay.value=+on},
 look(cam){shoulders();group.updateWorldMatrix(true,false);cam.updateMatrixWorld();cam.matrixWorld.extractBasis(t,t,b);group.getWorldQuaternion(q);a.set(1,0,0).applyQuaternion(rot.head).applyQuaternion(q);const x=a.dot(b);a.set(0,0,1).applyQuaternion(rot.head).applyQuaternion(q);const z=a.dot(b);a.set(1,0,0).applyQuaternion(rot.spine_03).applyQuaternion(q);U.hv.value.set(x,a.dot(b),z);const fl=k=>{b.copy(J['calf_'+k]).sub(J['thigh_'+k]).normalize();a.copy(b).applyQuaternion(rot['thigh_'+k]).applyQuaternion(q.copy(rot.pelvis).invert());return Math.min(1,Math.max(0,1.25-a.angleTo(b)*1.9))};U.flex.value.set(fl('l'),fl('r'))}}}
