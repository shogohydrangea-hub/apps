'use strict';
{
/* ===== 決まりごと ===== */
const N=7,DIRS=['N','E','S','W'],OPP={N:'S',S:'N',E:'W',W:'E'},DELTA={N:[-1,0],S:[1,0],E:[0,1],W:[0,-1]};
const LEFT={N:'W',W:'S',S:'E',E:'N'},RIGHT={N:'E',E:'S',S:'W',W:'N'},FACES=[1,2,2,3,3,4],WEIGHT={1:1/6,2:2/6,3:2/6,4:1/6};
const LABEL={N:'上',E:'右',S:'下',W:'左'},CORNER={'0,6,N':'W','0,6,E':'S','6,0,S':'E','6,0,W':'N'};
const COL=[{k:'red',n:'紅の商人'},{k:'blue',n:'藍の商人'},{k:'gold',n:'金の商人'},{k:'green',n:'緑の商人'}];
const CARPETS={2:12,3:15,4:12},MONEY=30; // 2人は、公式と同じ24枚か、短めの12枚。色は1人1色
// duo：1人2色だった時の続きを開くためだけに残してある
// 柄は1色に3つ。敷く順に替わるだけで、つながりや点は色で決まる
const PAT=['','2','3'],nextPat=p=>PAT[p.left%3];
const DUO=[[0,2],[1,3]];
// 絨毯の色：ふつうは持ち主の色。2色の時は、敷いた絨毯（col）と山の一番上（pile[0]）で決まる
const colOf=t=>t.col??t.owner,nextCol=p=>p.pile&&p.pile.length?p.pile[0]:p.id;
const rugPic=(i,duo)=>duo?`background:url(a/rug_${COL[DUO[i][0]].k}.webp) 0 0/72% 72% no-repeat,url(a/rug_${COL[DUO[i][1]].k}.webp) 100% 100%/72% 72% no-repeat`:`background-image:url(a/rug_${COL[i].k}.webp)`;
const $=id=>document.getElementById(id),esc=s=>s.replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{const v=localStorage.getItem('marrakech.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{v===null?localStorage.removeItem('marrakech.'+k):localStorage.setItem('marrakech.'+k,JSON.stringify(v))}catch(e){}}};
const opt=Object.assign({light:'day',music:true,sound:true},store.get('opt',{}));

/* ===== 音 ===== */
const LOOPS={day:67.2,night:58.18181405895692};
const au={c:null,buf:{},now:null,cur:null,quiet:0,timer:null};
function audio(){
  if(!au.c){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;au.c=new C();au.sfx=au.c.createGain();au.sfx.gain.value=.8;au.sfx.connect(au.c.destination);au.mus=au.c.createGain();au.mus.gain.value=.55;au.mus.connect(au.c.destination);
    for(const n of ['step','coin0','coin1','coin2','coins','dice0','dice1','dice2','rug','tap','snap','turn','open','bust','lamp','blow','fin_win','fin_lose','fin_draw'])load(n)}
  if(au.c.state!=='running'&&!document.hidden)au.c.resume().catch(()=>{});
  return au.c;
}
function load(n){return au.buf[n]||(au.buf[n]=fetch('a/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((ok,ng)=>au.c.decodeAudioData(b,ok,ng))).then(b=>au.buf[n]=b).catch(()=>{delete au.buf[n];return null}))}
function sfx(n,vol=1,rate=1,delay=0){
  if(!opt.sound||!au.c||au.c.state!=='running')return;const b=au.buf[n];if(!(b instanceof AudioBuffer))return;
  const s=au.c.createBufferSource(),g=au.c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);g.connect(au.sfx);s.start(au.c.currentTime+delay);
}
// 足音：HORTUSと同じ石畳の靴音を、左右の足で切り分けて鳴らす
let foot=0;
function step(){
  if(!opt.sound||!au.c||au.c.state!=='running'||!(au.buf.step instanceof AudioBuffer))return;const c=au.c,s=c.createBufferSource(),g=c.createGain(),lo=c.createBiquadFilter(),k=c.createBiquadFilter(),e=c.createDelay(),t=c.createGain();foot^=1;
  s.buffer=au.buf.step;s.playbackRate.value=(foot?1.09:1.13)*(.97+Math.random()*.06);lo.type='highpass';lo.frequency.value=320;k.type='peaking';k.frequency.value=2450;k.Q.value=1.15;k.gain.value=5;g.gain.value=.8*(.85+Math.random()*.15);e.delayTime.value=.046;t.gain.value=.13;
  s.connect(lo);lo.connect(k);k.connect(g);k.connect(e);e.connect(t);t.connect(g);g.connect(au.sfx);s.start(0,foot?.47:.105,foot?.29:.31);
}
// 曲：余韻を次の頭に重ねて、つなぎ目をなくす
// 切り替えは、前の曲を消し切ってから次を始める。鳴る曲はいつも1つだけ
let song=0;
async function playMusic(){
  const n=!opt.music||!au.c?null:(light.to>.5?'night':'day');
  if(au.now===n)return;au.now=n;const id=++song;clearTimeout(au.timer);const c=au.c,old=au.cur;au.cur=null;
  if(old){const g=old.g.gain,t=c.currentTime,v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t);g.linearRampToValueAtTime(0,t+.7);old.src.forEach(s=>{try{s.stop(t+.75)}catch(e){}});au.quiet=t+.8}
  if(!n)return;
  const b=await load(n);if(id!==song||!b)return;
  const t=Math.max(c.currentTime+.08,au.quiet||0),G={g:c.createGain(),src:[]};G.g.gain.setValueAtTime(0,c.currentTime);G.g.gain.setValueAtTime(0,t);G.g.gain.linearRampToValueAtTime(1,t+.9);G.g.connect(au.mus);au.cur=G;
  let at=t;const push=()=>{if(id!==song)return;while(at<c.currentTime+8){const s=c.createBufferSource();s.buffer=b;s.connect(G.g);s.onended=()=>{G.src=G.src.filter(q=>q!==s)};s.start(at);G.src.push(s);at+=LOOPS[n]}au.timer=setTimeout(push,3000)};push();
}
document.addEventListener('visibilitychange',()=>{if(!au.c)return;document.hidden?au.c.suspend():au.c.resume().catch(()=>{})});
addEventListener('pointerup',()=>{audio();if(opt.music)playMusic()},{capture:true});

/* ===== 昼と夜（m：0が昼、1が夜） ===== */
const light={m:0,to:0};
function progress(){if(!S)return 0;const t=S.players.length*(S.deck||{2:12,3:12,4:9}[S.players.length]),l=S.players.reduce((a,p)=>a+(p.out?0:p.left),0);return 1-l/t}
function aimLight(now){
  let v=opt.light==='night'?1:opt.light==='day'?0:!S||$('game').hidden?0:Math.min(1,Math.max(0,(progress()-.3)/.4));
  if(v>.5&&light.to<=.5&&!now)sfx('lamp',.7);
  light.to=v;if(now&&light.m!==v){light.m=v;dirty=true}
  document.documentElement.classList.toggle('night',v>.5);if(au.c)playMusic();kick();
}
const ICON={day:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',night:'<path d="M20 14.5A8.3 8.3 0 0 1 9.5 4a8.3 8.3 0 1 0 10.500 10.500z"/>',auto:'<path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/><circle cx="12" cy="12" r="9"/>',music:'<path d="M9 18V5.500l10-2V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',sound:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'};
function tools(){
  document.querySelectorAll('[data-t]').forEach(b=>{const t=b.dataset.t,on=t==='light'||opt[t];
    b.innerHTML=`<svg viewBox="0 0 24 24">${ICON[t==='light'?opt.light:t]}${on?'':'<path d="M4 4l16 16"/>'}</svg>`;b.classList.toggle('off',!on);
    b.setAttribute('aria-label',t==='light'?'明るさ：'+{day:'昼',night:'夜',auto:'おまかせ'}[opt.light]:(t==='music'?'曲':'効果音')+(on?' オン':' オフ'))});
  store.set('opt',opt);
}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{
  const t=b.dataset.t;audio();
  if(t==='light'){opt.light={day:'night',night:'auto',auto:'day'}[opt.light];aimLight();if(!$('game').hidden)toast({day:'昼',night:'夜',auto:'おまかせ（だんだん日が暮れる）'}[opt.light])}
  else{opt[t]=!opt[t];if(t==='music')playMusic();else sfx('tap')}
  tools();
});

/* ===== 絵 ===== */
const IM={},names=['coin','board_day','board_night','lantern_0','lantern_1',...DIRS.flatMap(d=>['','a','b'].map(s=>'assam_'+d+s)),...COL.flatMap(c=>PAT.map(p=>'rug_'+c.k+p))];
let ready=false;
const loading=Promise.all(names.map(n=>new Promise(ok=>{const i=new Image();i.onload=()=>{IM[n]=i;ok()};i.onerror=()=>ok();i.src='a/'+n+'.webp'}))).then(()=>{
  for(const c of COL.flatMap(c=>PAT.map(p=>({k:c.k+p})))){const i=IM['rug_'+c.k];if(!i)continue;const k=mk(i.width,i.height),x=k.getContext('2d');x.drawImage(i,0,0);try{const d=x.getImageData(0,0,k.width,k.height),a=d.data;for(let j=0;j<a.length;j+=4){const g=(a[j]*.3+a[j+1]*.59+a[j+2]*.11)*.75+45;a[j]=g*1.03;a[j+1]=g;a[j+2]=g*.93}x.putImageData(d,0,0)}catch(e){}IM['rug_'+c.k+'_out']=k}
  for(const n of names)if(/assam|lantern/.test(n)&&IM[n]){ // やわらかい影の型
    const k=mk(72,72),x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(IM[n],0,0,72,72);x.globalCompositeOperation='source-in';x.fillStyle='#1a0a12';x.fillRect(0,0,72,72);
    x.globalCompositeOperation='destination-in';const g=x.createLinearGradient(0,60,0,8);g.addColorStop(0,'#000');g.addColorStop(1,'#0005');x.fillStyle=g;x.fillRect(0,0,72,72);IM['sh_'+n]=k}
  ready=true;dirty=true;kick();
});
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h||w));return c}
const cv=$('cv'),X=cv.getContext('2d'),V=9.3;const HEAD=1.05;let px=0,u=0,hd=0,base=mk(1),rugL=mk(1),tmp=mk(1),lightL=mk(1),gobo=null,spr=mk(1),dirty=true;
function fit(){
  if($('game').hidden)return;const b=$('bd').getBoundingClientRect(),wide=innerWidth>innerHeight,s=Math.floor(Math.min(b.width,b.height/(wide?1+HEAD/V*.7:1))),d=Math.min(window.devicePixelRatio||1,2.6);
  if(s<40)return;const p=s*HEAD/V;cv.style.width=s+'px';cv.style.height=s+p+'px';cv.style.left=(b.width-s)/2+'px';cv.style.top=(b.height-s)/2-p+(wide?p*.35:0)+'px';const n=Math.min(1400,Math.round(s*d));if(n!==px){px=n;u=px/V;hd=Math.round(px*HEAD/V);for(const c of [cv,base,rugL,tmp]){c.width=c.height=px}cv.height=px+hd;makeLight()}dirty=true;kick();
}
new ResizeObserver(fit).observe($('bd'));
const LAMP=[{x:3.75,y:-3.72},{x:-3.75,y:3.78}];
function makeLight(){
  lightL=mk(px/4);const x=lightL.getContext('2d'),k=lightL.width/V;x.setTransform(k,0,0,k,lightL.width/2,lightL.width/2);
  x.fillStyle='rgb(158,128,146)';x.fillRect(-9,-9,18,18);x.globalCompositeOperation='lighter';
  let g=x.createRadialGradient(0,0,0,0,0,5);g.addColorStop(0,'rgb(62,42,16)');g.addColorStop(1,'rgb(0,0,0)');x.fillStyle=g;x.fillRect(-9,-9,18,18);
  for(const l of LAMP){g=x.createRadialGradient(l.x,l.y,.2,l.x,l.y,5.2);g.addColorStop(0,'rgb(140,100,40)');g.addColorStop(.35,'rgb(80,50,14)');g.addColorStop(1,'rgb(0,0,0)');x.fillStyle=g;x.fillRect(-9,-9,18,18)}
  // ランタンの透かし模様が落とす光
  gobo=mk(640);const q=gobo.getContext('2d');q.translate(320,320);const C=['255,178,84','255,120,70','110,220,205','140,165,255'];
  for(let r=0;r<9;r++){const R=46+r*r*1.9+r*17,n=16;for(let i=0;i<n;i++){q.save();q.rotate((i+(r%2)/2)*2*Math.PI/n);q.translate(R,0);const w=5+r*1.9,h=4+r*2.1;q.fillStyle=`rgba(${C[(i+r)%5===0?1+(i%3):0]},${.55*Math.max(0,1-r/7.5)**1.3})`;q.beginPath();q.moveTo(-w,0);q.lineTo(0,-h);q.lineTo(w,0);q.lineTo(0,h);q.fill();q.restore()}}
}
const unit=c=>c.setTransform(u,0,0,u,px/2,px/2+(c===X?hd:0));
function shadowAt(x,y,m){ // 影の向き：昼は太陽、夜は近いランタンの反対
  if(m<.5)return[.06,.07];let sx=0,sy=0;for(const l of LAMP){const dx=x-l.x,dy=y-l.y,d=Math.hypot(dx,dy)||1,w=1/(d*d+1);sx+=dx/d*w;sy+=dy/d*w}const k=Math.hypot(sx,sy)||1;return[sx/k*.09,sy/k*.09]
}
function drawRug(c,g,a=1,part=1,m=light.m){
  const[p,q]=g.cells,[r1,c1]=p,[r2,c2]=q,hor=r1===r2,cx=(c1+c2)/2-3,cy=(r1+r2)/2-3,img=IM['rug_'+COL[colOf(g)].k+(g.pat||'')+(S.players[g.owner].out?'_out':'')];if(!img)return;
  const seed=Math.sin(g.id*127.1)*43758.5,j=seed-Math.floor(seed),j2=(j*97)%1,L=2.0,W=L*img.height/img.width*1.0;
  c.save();unit(c);c.translate(cx+(j-.5)*.03,cy+(j2-.5)*.03);c.rotate((hor?0:Math.PI/2)+(j-.5)*.045+((c1>c2||r1>r2)?Math.PI:0));c.globalAlpha=a;
  const s=shadowAt(cx,cy,m);c.shadowColor='#1a0a08b0';c.shadowBlur=u*.07;c.shadowOffsetX=s[0]*u;c.shadowOffsetY=s[1]*u;
  if(part>=1)c.drawImage(img,-L/2,-W/2,L,W);
  else{const l=L*part,sw=img.width*part;if(part>.01)c.drawImage(img,0,0,sw,img.height,-L/2,-W/2,l,W);
    const R=.17*Math.sqrt(1-part)+.03,x0=-L/2+l;c.shadowBlur=u*.16;c.shadowOffsetX*=2;c.shadowOffsetY*=2;const k=Math.max(4,img.width*.12);c.drawImage(img,Math.min(img.width-k,sw),0,k,img.height,x0-R,-W/2,R*2,W);c.shadowColor='transparent';
    const G=c.createLinearGradient(x0-R,0,x0+R,0);G.addColorStop(0,'#0008');G.addColorStop(.35,'#fff5');G.addColorStop(.6,'#0000');G.addColorStop(1,'#000a');c.fillStyle=G;c.fillRect(x0-R,-W/2+.03,R*2,W-.06)}
  c.restore();
}
function rugsTo(c,m){ // 絨毯の層を作り、夜は灯りをかける
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,px,px);
  Object.values(S.groups).sort((a,b)=>a.id-b.id).forEach(g=>{if(anim.rug&&anim.rug.g===g)return;drawRug(c,g,1,1,m)});
  if(m){const t=tmp.getContext('2d');t.globalCompositeOperation='copy';t.drawImage(c.canvas,0,0);t.globalCompositeOperation='source-over';c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply';c.imageSmoothingQuality='high';c.drawImage(lightL,0,0,px,px);c.globalCompositeOperation='destination-in';c.drawImage(tmp,0,0);c.globalCompositeOperation='source-over'}
}
function compose(){
  const b=base.getContext('2d'),r=rugL.getContext('2d'),m=light.m,k=px/IM.board_day.width*(9.8/V),o=(px-px*9.8/V)/2;b.setTransform(1,0,0,1,0,0);b.globalAlpha=1;b.clearRect(0,0,px,px);b.imageSmoothingQuality='high';
  const w=px*9.8/V;if(m<1){b.drawImage(IM.board_day,o,o,w,w);rugsTo(r,0);b.drawImage(rugL,0,0)}
  if(m>0){b.globalAlpha=m;b.drawImage(IM.board_night,o,o,w,w);rugsTo(r,1);b.drawImage(rugL,0,0);b.globalAlpha=1}
  dirty=false;
}
const anim={rug:null,walk:null};let hero={x:0,y:0,f:'S',s:'',hop:0},hl=null,raf=0,last=0;
function castShadow(name,x,y,size,ax,ang,len,al){ // 足元から、灯りの反対へ倒した影
  const i=IM['sh_'+name];if(!i||al<.02)return;const c=Math.cos(ang),s=Math.sin(ang);X.save();unit(X);X.transform(-s,c,-c*len,-s*len,x,y);X.globalAlpha=al;X.drawImage(i,-size/2,-size*ax,size,size);X.restore();
}
function sprite(name,x,y,size,ax,m){
  const im=IM[name];if(!im)return;let src=im;
  if(m>0){ // 夜は、灯りのある側だけ暖かく照らす
    const n=Math.round(size*u);if(spr.width!==n)spr=mk(n);const c=spr.getContext('2d');c.imageSmoothingQuality='high';c.globalCompositeOperation='copy';c.drawImage(im,0,0,n,n);
    c.globalCompositeOperation='multiply';c.fillStyle=`rgb(${255-75*m},${255-105*m},${255-85*m})`;c.fillRect(0,0,n,n);
    c.globalCompositeOperation='lighter';for(const l of LAMP){const dx=l.x-x,dy=l.y-y,d=Math.hypot(dx,dy)||1,a=m*Math.min(.34,.62/(d*.5+.9)),h=n*.17,cx=n/2,cy=n*.45,g=c.createLinearGradient(cx+dx/d*h,cy+dy/d*h,cx-dx/d*h*.15,cy-dy/d*h*.15);g.addColorStop(0,`rgba(255,150,60,${a})`);g.addColorStop(1,'rgba(255,130,40,0)');c.fillStyle=g;c.fillRect(0,0,n,n)}
    c.globalCompositeOperation='destination-in';c.drawImage(im,0,0,n,n);src=spr}
  X.save();unit(X);X.imageSmoothingQuality='high';X.drawImage(src,x-size/2,y-size*ax,size,size);X.restore();
}
const FY=.10,AS=1.42,AX=.788,LS=1.14,LX=.845;
function draw(now){
  raf=0;if(!ready||!px||$('game').hidden)return;
  const dt=Math.min(60,now-last);last=now;
  if(light.m!==light.to){const d=dt/1500;light.m=light.m<light.to?Math.min(light.to,light.m+d):Math.max(light.to,light.m-d);dirty=true}
  if(dirty)compose();
  const m=light.m,T=now/1000,fl=[0,1].map(i=>(calm?1:1+.05*Math.sin(T*7.3+i*2)+.035*Math.sin(T*13.1+i*5)+.02*Math.sin(T*23+i))*(anim.lamp?anim.lamp[i]:1));
  X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;X.globalCompositeOperation='source-over';X.clearRect(0,0,px,px+hd);X.drawImage(base,0,hd);
  if(anim.grand)grand(now);
  if(anim.rug){const a=anim.rug,p=Math.min(1,(now-a.t)/620);drawRug(X,a.g,1,1-(1-p)**2);if(p>=1){anim.rug=null;dirty=true;a.done&&a.done()}}
  if(m>0){X.globalCompositeOperation='lighter';LAMP.forEach((l,i)=>{X.save();unit(X);X.translate(l.x,l.y);X.save();X.rotate(calm?0:Math.sin(T*.55+i)*.05);X.globalAlpha=.30*m*fl[i];X.drawImage(gobo,-4.6,-4.6,9.2,9.2);X.restore();
      const g=X.createRadialGradient(0,-.3,0,0,-.3,2.6);g.addColorStop(0,`rgba(255,170,70,${.22*m*fl[i]})`);g.addColorStop(1,'rgba(255,120,30,0)');X.globalAlpha=1;X.fillStyle=g;X.fillRect(-3,-3,6,6);X.restore()});X.globalCompositeOperation='source-over'}
  marks(T);
  // 影
  const day=1-m;LAMP.forEach(l=>castShadow('lantern_0',l.x,l.y,LS,LX,.88,.62,.42*day));
  castShadow('assam_'+hero.f+hero.s,hero.x,hero.y+FY,AS*(hero.k||1),AX,.88,.60,.46*day);
  if(m>0)LAMP.forEach((l,i)=>{const dx=hero.x-l.x,dy=hero.y+FY-l.y,d=Math.hypot(dx,dy);castShadow('assam_'+hero.f+hero.s,hero.x,hero.y+FY,AS*(hero.k||1),AX,Math.atan2(dy,dx)+(fl[i]-1)*.35,Math.min(1.75,.45+d*.17)*(1+(fl[i]-1)*.8),m*Math.max(.3,1-d*.085))});
  // 奥から順に
  const items=LAMP.map((l,i)=>({y:l.y,f(){sprite('lantern_0',l.x,l.y,LS,LX,0);if(m>0){X.globalAlpha=m*(anim.lamp?anim.lamp[i]:1);X.save();unit(X);X.drawImage(IM.lantern_1,l.x-LS/2,l.y-LS*LX,LS,LS);X.restore();X.globalCompositeOperation='lighter';X.save();unit(X);const g=X.createRadialGradient(l.x,l.y-.42,0,l.x,l.y-.42,1.15);g.addColorStop(0,`rgba(255,196,110,${.2*fl[i]})`);g.addColorStop(.3,`rgba(255,150,60,${.24*fl[i]})`);g.addColorStop(1,'rgba(255,120,30,0)');X.fillStyle=g;X.fillRect(l.x-1.2,l.y-1.6,2.4,2.4);X.restore();X.globalAlpha=1;X.globalCompositeOperation='source-over'}}}));
  items.push({y:hero.y+FY,f(){sprite('assam_'+hero.f+hero.s,hero.x,hero.y+FY-hero.hop,AS*(hero.k||1),AX,m)}});if(anim.tea)items.push({y:1.3,f(){teaTime(now)}});items.sort((a,b)=>a.y-b.y).forEach(i=>i.f());handles();
  walkTick(now);
  if(m>0||light.m!==light.to||anim.rug||anim.walk||anim.grand||hl||dirty)kick();
}
function kick(){if(!raf)raf=requestAnimationFrame(draw)}
/* 目印 */
// 数字を、字の実際の高さと幅で測って、ぴったり真ん中に置く（端末ごとの文字の置き方に左右されない）
function num(t,size,...inks){
  X.save();X.scale(.01,.01);X.font=`700 ${size*100}px "Noto Sans JP",sans-serif`;X.textAlign='left';X.textBaseline='alphabetic';const m=X.measureText(t),x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  for(const[c,d]of inks){X.fillStyle=c;X.fillText(t,x+d*100,y+d*100)}X.restore();
}
function badge(x,y,t){const R=.23;X.beginPath();X.arc(x,y,R,0,7);X.fillStyle='#fff4d6';X.shadowColor='#0009';X.shadowBlur=u*.08;X.fill();X.shadowColor='transparent';X.lineWidth=.035;X.strokeStyle='#8d5c12';X.stroke();X.save();X.translate(x,y);num(t,R*1.35,['#3a1a08',0]);X.restore()}
// アッサムの足元と頭に隠れるタイルの印は、横へずらして手前に出す
const shy=(x,y)=>Math.abs(x-hero.x)>.5||hero.k>1?null:Math.abs(y-hero.y)<.5?[x+.26,y+.24]:Math.abs(y-hero.y+1)<.5?[x+.29,y-.2]:null;
function marks(T){
  if(!hl)return;X.save();unit(X);const p=calm?.5:.5+.5*Math.sin(T*4.2),
  tile=(r,c,col,fill)=>{X.beginPath();const x=c-3,y=r-3,q=.44;X.roundRect?X.roundRect(x-q,y-q,2*q,2*q,.09):X.rect(x-q,y-q,2*q,2*q);if(fill){X.fillStyle=fill;X.fill()}X.lineWidth=.13;X.strokeStyle='#1c0d08aa';X.stroke();X.lineWidth=.07;X.strokeStyle=col;X.stroke()};
  if(hl.dir)for(const o of hl.dir){
    const on=hl.pick===o.dir;X.globalAlpha=hl.pick&&!on?.5:1;
    if(on)trail(hl.route,T,.62,1);else{const e=trail(o.path,T,.5,.8+.2*p,o.turn?.12:.42,o.turn);X.save();X.translate(e.x,e.y);X.rotate(e.a);const k=.40+(hl.pick?0:.025*p);X.scale(k,k);finial(X);X.restore()}
  }
  X.globalAlpha=1;
  if(hl.stops)hl.stops.forEach(s=>shy(s.x,s.y)||badge(s.x,s.y,s.t));
  if(hl.cells&&!hl.draft)for(const[r,c]of hl.cells)tile(r,c,`rgba(255,226,130,${.65+.35*p})`,`rgba(255,220,120,${.12+.16*p})`);
  if(hl.draft){const d=hl.draft;X.restore();drawRug(X,{cells:[d.a,d.b],owner:S.turn,col:nextCol(me()),pat:nextPat(me()),id:S.seq},.93);X.save();unit(X);const w=d.ax?.48:.98,h=d.ax?.98:.48;X.lineWidth=.07;X.strokeStyle=`rgba(255,226,130,${.6+.4*p})`;X.strokeRect(d.x-w,d.y-h,w*2,h*2)}
  if(hl.toll)hl.toll.forEach(([r,c],i)=>{const k=Math.min(1,((performance.now()-hl.t)-i*(hl.gap||110))/(calm?1:300));if(k>0){X.globalAlpha=Math.min(1,k*2.5);tile(r,c,'#ffe28a','#ffdf7e30');if(!shy(c-3,r-3))dirham(c-3,r-3,i+1,k);X.globalAlpha=1}});
  X.restore();
}
function dirham(x,y,n,k){ // 数字を打った金貨。くるりと返りながら置かれる
  const e=1-(1-k)**3,R=.335;X.save();X.translate(x,y-Math.sin(Math.PI*e)*.3);X.scale(Math.max(.06,Math.abs(Math.cos((1-e)*Math.PI*1.5))),1);X.scale(1+.25*(1-e),1+.25*(1-e));
  X.shadowColor='#1a0906c0';X.shadowBlur=u*.1;X.shadowOffsetY=u*.04;if(IM.coin)X.drawImage(IM.coin,-R,-R,2*R,2*R);else{X.beginPath();X.arc(0,0,R,0,7);X.fillStyle='#d9a23c';X.fill()}X.shadowColor='transparent';
  const g=X.createLinearGradient(-.15,-.2,.15,.2);g.addColorStop(0,'#fff0b4');g.addColorStop(1,'#e9b648');X.beginPath();X.arc(0,0,R*.74,0,7);X.fillStyle=g;X.fill();X.lineWidth=.022;X.strokeStyle='#8a5412';X.stroke();
  num(n,n>9?.31:.37,['#fffbe0',.013],['#4a1d06',0]);X.restore();
}
function gold(c){const g=c.createLinearGradient(-.6,-.7,.5,.7);g.addColorStop(0,'#fff3c0');g.addColorStop(.35,'#eec25a');g.addColorStop(.62,'#b97c22');g.addColorStop(1,'#f3d07a');return g}
function finial(c){ // 右を向いた飾り金具（1の大きさ）
  const o=k=>{c.beginPath();c.moveTo(1.08*k,0);for(const s of[-1,1]){if(s>0)c.moveTo(1.08*k,0);c.bezierCurveTo(.66*k,.06*s*k,.56*k,.30*s*k,.32*k,.54*s*k);c.bezierCurveTo(.12*k,.76*s*k,-.30*k,.70*s*k,-.30*k,.38*s*k);c.bezierCurveTo(-.30*k,.18*s*k,-.52*k,.20*s*k,-.78*k,0)}};
  c.save();c.shadowColor='#1a0906';c.shadowBlur=u*.13;c.shadowOffsetY=u*.03;c.fillStyle='#4a230c';o(1.1);c.fill();c.fill();c.shadowColor='transparent';c.fillStyle=gold(c);o(1);c.fill();c.fillStyle='#0f5f66';c.save();c.translate(.06,0);o(.56);c.fill();c.lineWidth=.035;c.strokeStyle='#fff0bd';c.stroke();c.restore();
  c.fillStyle='#ffe9a8';c.beginPath();c.moveTo(.26,0);c.lineTo(.08,-.14);c.lineTo(-.10,0);c.lineTo(.08,.14);c.fill();c.restore();
}
function trail(P,T,from,al,cutEnd=0,mid){ // 菱形の点が、進む先へ流れる
  const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const end=L.at(-1),gap=.235,at=d=>{let i=1;while(i<L.length-1&&L[i]<d)i++;const a=P[i-1],b=P[i],k=(d-L[i-1])/(L[i]-L[i-1]||1);return{x:a[0]+(b[0]-a[0])*k,y:a[1]+(b[1]-a[1])*k,a:Math.atan2(b[1]-a[1],b[0]-a[0])}};
  const base=X.globalAlpha,f=calm?0:(T*.42)%gap;for(let d=from+f;d<end-cutEnd;d+=gap){const q=at(d),e=Math.min(1,(d-from)/.2,(end-cutEnd-d)/.12+.2);if(e<=0)continue;X.save();X.globalAlpha=base*al*e;X.translate(q.x,q.y);X.rotate(q.a);X.shadowColor='#1a0906';X.shadowBlur=u*.09;X.beginPath();X.moveTo(.088,0);X.lineTo(0,-.056);X.lineTo(-.088,0);X.lineTo(0,.056);X.closePath();X.fillStyle='#ffdf8c';X.fill();X.fill();X.restore()}
  return at(mid?(end>3?end*.36:end/2):end);
}
function star(d){ // 八角の星タイルの決定ボタン
  const k=Math.min(1,Math.max(0,(performance.now()-okT-120)/260)),R=okR()*(calm?1:.6+.4*k);if(k<=0)return;
  X.save();X.globalAlpha=k;X.translate(d.x,d.y);X.scale(R,R);X.shadowColor='#1a0906';X.shadowBlur=u*.13;X.shadowOffsetY=u*.03;
  const sq=(h,f)=>{X.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?h*1.0824:h*Math.SQRT2;X.lineTo(r*Math.cos(a),r*Math.sin(a))}X.closePath();X.fillStyle=f;X.fill()};
  sq(.74,gold(X));X.shadowColor='transparent';sq(.6,'#0f5f66');X.lineWidth=.04;X.strokeStyle='#fff0bd';X.stroke();
  X.lineCap=X.lineJoin='round';X.lineWidth=.18;X.strokeStyle='#ffe9a8';X.beginPath();X.moveTo(-.38,.03);X.lineTo(-.10,.32);X.lineTo(.42,-.30);X.stroke();X.restore();
}
function handles(){ // 矢印と回転の取っ手、足元の1枚目の金貨は、アッサムより手前に
  if(hl&&hl.toll)hl.toll.forEach(([r,c],i)=>{const q=shy(c-3,r-3),k=Math.min(1,((performance.now()-hl.t)-i*(hl.gap||110))/(calm?1:300));if(q&&k>0){X.save();unit(X);dirham(...q,i+1,k);X.restore()}});
  if(hl&&hl.stops&&!anim.walk)hl.stops.forEach(s=>{const q=shy(s.x,s.y);if(q){X.save();unit(X);badge(...q,s.t);X.restore()}});
  if(!hl||!hl.draft||drag&&drag.moved)return;X.save();unit(X);star(hl.draft);
  for(const t of tools2(hl.draft)){X.save();X.translate(t.x,t.y);X.scale(t.r,t.r);if(!t.turn)X.rotate(t.ang);if(!t.turn){X.scale(1.12,1.12);finial(X);X.restore();continue}
    X.shadowColor='#1a0906';X.shadowBlur=u*.13;X.shadowOffsetY=u*.03;X.beginPath();for(let i=0;i<=48;i++){const a=i/48*2*Math.PI,q=.95+.07*Math.cos(a*8);X.lineTo(q*Math.cos(a),q*Math.sin(a))}X.fillStyle=gold(X);X.fill();X.shadowColor='transparent';X.beginPath();X.arc(0,0,.74,0,7);X.fillStyle='#0f5f66';X.fill();X.lineWidth=.05;X.strokeStyle='#fff0bd';X.stroke();
    X.lineWidth=.12;X.lineCap='round';X.strokeStyle='#ffe9a8';X.beginPath();X.arc(0,0,.40,.5,5.1);X.stroke();X.save();X.translate(.40*Math.cos(5.1),.40*Math.sin(5.1));X.rotate(5.1+Math.PI/2);X.beginPath();X.moveTo(.27,0);X.lineTo(-.06,-.19);X.lineTo(0,0);X.lineTo(-.06,.19);X.fillStyle='#ffe9a8';X.fill();X.restore();X.restore()}
  X.restore();
}

/* ===== 盤の理屈 ===== */
let S=null,gen=0;
const inB=(r,c)=>r>=0&&r<N&&c>=0&&c<N,top=(r,c)=>{const s=S.board[r][c];return s.length?s[s.length-1]:null},near=(r,c)=>DIRS.map(d=>[r+DELTA[d][0],c+DELTA[d][1]]).filter(p=>inB(...p));
function bounce(r,c,f){
  const k=CORNER[`${r},${c},${f}`];if(k)return{r,c,f:k};
  const pair=(p,z)=>z?(p%2?p-1:p+1):(p%2?p+1:p-1);
  return f==='N'||f==='S'?{r,c:pair(c,f==='N'),f:OPP[f]}:{r:pair(r,f==='W'),c,f:OPP[f]};
}
function move(r,c,f,n){const o=[];for(let i=0;i<n;i++){const a=r+DELTA[f][0],b=c+DELTA[f][1];if(inB(a,b)){o.push({r0:r,c0:c,f0:f,r:a,c:b,f});r=a;c=b}else{const q=bounce(r,c,f);o.push({r0:r,c0:c,f0:f,r:q.r,c:q.c,f:q.f,turn:true});r=q.r;c=q.c;f=q.f}}return o}
function linked(r,c,o){ // oと同じ持ち主・同じ色のつながり
  const k=colOf(o);const seen=new Set([r*N+c]),q=[[r,c]];for(let i=0;i<q.length;i++)for(const[a,b]of near(...q[i])){const t=top(a,b);if(!seen.has(a*N+b)&&t&&t.owner===o.owner&&colOf(t)===k){seen.add(a*N+b);q.push([a,b])}}return q}
function seconds([r,c]){const t=top(r,c);return near(r,c).filter(([a,b])=>{if(a===S.assam.r&&b===S.assam.c)return false;const q=top(a,b);return!(t&&q&&t.group===q.group)})}
const seen=i=>{let n=0;for(let r=0;r<N;r++)for(let c=0;c<N;c++){const t=top(r,c);if(t&&t.owner===i)n++}return n};
const dirs=f=>f?[LEFT[f],f,RIGHT[f]]:DIRS;
// 1歩ぶんの道すじ（外のタイルの道も通る）
function way(s){
  const x=s.c0-3,y=s.r0-3,X2=s.c-3,Y2=s.r-3;if(!s.turn)return[[x,y],[(x+X2)/2,(y+Y2)/2],[X2,Y2]];
  const o=[[x,y]],k=`${s.r0},${s.c0},${s.f0}`;
  if(CORNER[k]){const tr=s.r0===0,cx=tr?3.55:-3.55,cy=-cx,[a,b]={'0,6,N':[180,450],'0,6,E':[90,-180],'6,0,S':[0,270],'6,0,W':[270,0]}[k];for(let i=0;i<=18;i++){const t=(a+(b-a)*i/18)*Math.PI/180;o.push([cx+.55*Math.cos(t),cy+.55*Math.sin(t)])}}
  else{const v=s.f0==='N'||s.f0==='S',m=v?(x+X2)/2:(y+Y2)/2,e=(s.f0==='N'||s.f0==='W'?-1:1),sg=v?Math.sign(x-m):Math.sign(y-m);for(let i=0;i<=14;i++){const t=Math.PI*i/14,a=m+sg*.5*Math.cos(t),b=e*(3.57+.5*Math.sin(t));o.push(v?[a,b]:[b,a])}}
  o.push([X2,Y2]);return o;
}

/* ===== 対局の流れ ===== */
const later=(f,ms)=>{const g=gen;setTimeout(()=>{if(g===gen)f()},ms)};
const me=()=>S.players[S.turn],nm=p=>`<b>${esc(p.name)}</b>`,say=t=>$('hint').innerHTML=t;
function score(i,m,n){const s=$('ps').children[i].querySelectorAll('s');s[0].textContent=m;s[1].textContent=n;$('ps').children[i].querySelector('strong').textContent=S.players[i].out?'—':m+n}
function log(t){S.log.unshift(t);if(S.log.length>80)S.log.pop()}
function btns(...l){const b=$('btns');b.innerHTML='';for(const[t,cls,f]of l){if(t===0){b.append(cls);continue}const e=document.createElement('button');e.className=cls;e.textContent=t;e.onclick=()=>{if(e.dataset.d)return;e.dataset.d=1;f()};b.append(e)}}
function newGame(cfg,long){
  const deck=long&&cfg.length===2?24:CARPETS[cfg.length];
  S={deck,players:cfg.map((c,i)=>({id:i,name:c.name||COL[i].n,ai:c.ai||'',money:MONEY,left:deck,out:false})),board:Array.from({length:N},()=>Array.from({length:N},()=>[])),groups:{},seq:1,assam:{r:3,c:3,f:null},turn:0,log:[],end:null,over:false};
  open_();log(`市場が開いた。商人は${cfg.length}人。`);sfx('open',.9);later(begin,calm?200:900);say('市場が開きました。');
}
function open_(){gen++;clearFin();anim.rug=anim.walk=hl=null;drag=null;$('title').hidden=true;$('game').hidden=false;$('over').hidden=true;place();btns();players();aimLight(true);dirty=true;fit();playMusic();loading.then(kick)}
function place(){hero={x:S.assam.c-3,y:S.assam.r-3,f:S.assam.f||'S',s:'',hop:0};kick()}
function players(){
  const h=$('ps');if(h.children.length!==S.players.length)h.innerHTML=S.players.map((p,i)=>`<div class="p"><div class="l1"><i style="${rugPic(i,S.duo)}"></i><b>${esc(p.name)}</b><u></u></div><div class="sc"><span title="金貨"><q></q><s></s></span><em>＋</em><span title="見えている絨毯のタイル"><q class="t" style="background-image:url(a/rug_${COL[i].k}.webp)"></q><s></s></span><em>＝</em><strong title="財産"></strong></div></div>`).join('');
  S.players.forEach((p,i)=>{const e=h.children[i];e.className='p'+(i===S.turn&&!S.over?' now':'')+(p.out?' out':'');e.querySelector('b').textContent=p.name;e.querySelector('u').textContent=p.out?'破産':`残り${p.left}枚`;score(i,p.money,seen(i))});
}
function begin(){
  if(S.over)return;store.set('save',S);S.phase='dir';S.pick=null;players();aimLight();
  const a=S.assam;S.opts=dirs(a.f).map(d=>{const s=move(a.r,a.c,d,1)[0];return{dir:d,path:way(s),turn:!!s.turn}});
  if(me().ai){hl=null;btns();say(`${nm(me())}が、進む向きを考えています…`);later(()=>{const d=aiDir();face(d);say(`${nm(me())}は<b>${LABEL[d]}</b>へ向かいます。`);later(roll,450)},650)}
  else{hl={dir:S.opts};say(`${nm(me())}の番です。どちらへ進む？`);btns([0,faces()])}
  kick();
}
function face(d){S.assam.f=d;hero.f=d;hl=null;kick()}
function pick(d){
  if(S.phase!=='dir'||me().ai||!S.opts.some(o=>o.dir===d))return;S.pick=d;sfx('tap',.7);
  const ps=move(S.assam.r,S.assam.c,d,4),pos=new Map();ps.forEach((s,i)=>{const k=s.r+','+s.c;pos.set(k,(pos.get(k)?pos.get(k)+'·':'')+(i+1))});
  hl={dir:S.opts,pick:d,route:ps.flatMap(way),stops:[...pos].map(([k,t])=>{const[r,c]=k.split(',').map(Number);return{x:c-3+.0,y:r-3,t}})};
  say(`<span class="ln"><b>${LABEL[d]}</b>へ進む${six()}</span>`);
  btns(['サイコロを振る','go',()=>{face(d);roll()}],['選び直す','sub',()=>{S.pick=null;hl={dir:S.opts};say('どちらへ進む？');btns([0,faces()]);kick()}]);kick();
}
const PIP={1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8]},TURN=['','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
// 六面の中身を、小さな面を並べて見せる（onは出た面）
const six=on=>`<span class="six" role="img" aria-label="サイコロの面は1、2、2、3、3、4">${FACES.map((v,i)=>`<s class="${on===undefined?'':i===on?'on':'no'}">${Array.from({length:9},(_,k)=>PIP[v].includes(k)?'<u></u>':'<em></em>').join('')}</s>`).join('')}</span>`;
const faces=()=>{const d=document.createElement('div');d.className='faces';d.innerHTML=six();return d};
function die(){const d=document.createElement('div');d.className='die';d.innerHTML='<div class="cube">'+[1,2,4,2,3,3].map((v,i)=>`<s style="transform:${TURN[i]} translateZ(22px)">${Array.from({length:9},(_,k)=>PIP[v].includes(k)?'<u></u>':'<em></em>').join('')}</s>`).join('')+'</div>';return d}
function roll(){
  S.phase='roll';const fi=Math.floor(Math.random()*6),v=FACES[fi],d=die(),c=d.firstChild;hl=null;say(`<span class="ln">何が出る？${six()}</span>`);btns([0,d]);sfx('dice'+Math.floor(Math.random()*3));
  cube={d,c,x:720,y:720};c.style.transform='rotateX(-20deg) rotateY(-28deg) rotateX(0deg) rotateY(0deg)';requestAnimationFrame(()=>requestAnimationFrame(()=>turnDie(v)));
  later(()=>{S.dice=v;say(`<span class="ln"><b>${v}</b>が出た！${six(fi)}</span>`);later(walk,700)},calm?300:1000);
}
// 出た目のサイコロ。1歩ごとにくるりと回り、残りの歩数を見せる
let cube=null;
function turnDie(v){const[a,b]={1:[0,0],2:[0,-90],3:[-90,0],4:[0,180]}[v];cube.c.style.transform=`rotateX(${-8+cube.x}deg) rotateY(${10+cube.y}deg) rotateX(${a}deg) rotateY(${b}deg)`}
function countDie(n){if(!cube)return;cube.d.classList.add('step');if(n){cube.x+=360;if(n%2)cube.y+=360;turnDie(n);say(`あと<b>${n}</b>タイル`)}else{cube.d.classList.add('gone');cube=null;say('到着！')}}
function walk(){S.phase='walk';say(`<b>${S.dice}</b>タイル進みます`);const st=move(S.assam.r,S.assam.c,S.assam.f,S.dice);anim.walk={st,i:0,t:performance.now(),pts:null};kick()}
function walkTick(now){
  const w=anim.walk;if(!w)return;const s=w.st[w.i];
  if(!w.pts){w.pts=way(s);w.len=[0];for(let i=1;i<w.pts.length;i++)w.len.push(w.len[i-1]+Math.hypot(w.pts[i][0]-w.pts[i-1][0],w.pts[i][1]-w.pts[i-1][1]));w.ms=(calm?60:500)*Math.max(1,w.len.at(-1)*.8);w.foot=0;}
  const L=w.len.at(-1),t=Math.min(1,(now-w.t)/w.ms),d=L*t;let i=1;while(i<w.len.length-1&&w.len[i]<d)i++;const a=w.pts[i-1],b=w.pts[i],k=(d-w.len[i-1])/(w.len[i]-w.len[i-1]||1),dx=b[0]-a[0],dy=b[1]-a[1];
  hero.x=a[0]+dx*k;hero.y=a[1]+dy*k;hero.f=Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N');
  const n=Math.max(2,Math.round(L*2)),ph=t*n,f=Math.min(n-1,Math.floor(ph));hero.s=f%2?'b':'a';hero.hop=Math.abs(Math.sin(ph*Math.PI))*.06;
  if(f>=w.foot){step();w.foot=f+1}
  if(t>=1){w.t+=w.ms;w.pts=null;w.i++;countDie(w.st.length-w.i);if(w.i>=w.st.length){anim.walk=null;Object.assign(S.assam,{r:s.r,c:s.c,f:s.f});place();later(land,260)}}
  kick();
}
function land(){
  btns();  const{r,c}=S.assam,t=top(r,c),p=me();
  if(!t){return lay()}
  const o=S.players[t.owner];
  if(o===p){log(`${nm(p)}は自分の絨毯の上で足を止めた。`);return lay()}
  if(o.out){log(`${nm(p)}は、市場を去った${nm(o)}の絨毯で足を止めた。支払いはない。`);return lay()}
  const link=linked(r,c,t),toll=link.length,paid=Math.min(toll,p.money),bust=p.money<toll;
  S.phase='pay';hl={toll:link,t:performance.now()};link.forEach((_,i)=>i<12&&sfx('coin'+i%3,.16,1,i*.11));kick();
  say(`${nm(o)}の絨毯、つながり<b>${toll}タイル</b>。`+(bust?`<br><b style="color:var(--red)">${paid}ディルハムしか払えず、破産です。</b>`:`<br><b>${paid}ディルハム</b>を払います。`));
  const go=()=>{btns();coins(p.id,o.id,paid);later(()=>{
      p.money-=paid;o.money+=paid;hl=null;if(bust){p.out=true;sfx('bust',.8);dirty=true;log(`${nm(p)}は${nm(o)}へ${paid}ディルハムしか払えず、<b>破産</b>して市場を去った。`)}else log(`${nm(p)}は${nm(o)}の絨毯（${toll}タイル）を踏み、<b>${paid}ディルハム</b>を払った。`);
      players();kick();if(bust)later(()=>S.players.filter(q=>!q.out).length<2?finish():next(),900);else later(lay,300)},calm?150:Math.min(1100,520+paid*60))};
  if(p.ai)later(go,900+Math.min(9,toll)*110);else btns([`${paid}ディルハム払う`,'go',go]);
}
function coins(a,b,n){
  const A=$('ps').children[a].getBoundingClientRect(),B=$('ps').children[b].getBoundingClientRect();n=Math.min(n,12);if(n)sfx('coins',.8,1,.12);
  for(let i=0;i<n;i++){if(calm)continue;const e=document.createElement('div');e.className='coin';e.style.left=A.left+A.width*.55+'px';e.style.top=A.top+A.height*.4+'px';document.body.append(e);
    const x=B.left-A.left+(Math.random()-.5)*24,y=B.top-A.top,k=e.animate([{transform:'translate(0,0) scale(.6) rotate(-30deg)',opacity:0},{opacity:1,offset:.12},{transform:`translate(${x*.5}px,${y*.5+66}px) scale(1.25) rotate(${60+i*25}deg)`,offset:.5},{transform:`translate(${x}px,${y}px) scale(.8) rotate(${180+i*40}deg)`}],{duration:520,delay:i*60,easing:'ease-in-out',fill:'both'});k.onfinish=()=>e.remove();setTimeout(()=>e.remove(),3000)}
}
function lay(){
  const p=me();if(p.left<=0){log(`${nm(p)}は絨毯を持っておらず、何も敷けなかった。`);return next()}
  if(!lays().length){log(`${nm(p)}は絨毯を敷ける場所がなかった。`);return next()}
  if(p.ai){S.phase='ai';hl=null;say(`${nm(p)}が、絨毯を敷く場所を選んでいます…`);return later(()=>put(...aiLay()),700)}
  S.phase='lay';L=lays().map(([a,b])=>({a,b,x:(a[1]+b[1])/2-3,y:(a[0]+b[0])/2-3,ax:a[0]===b[0]?0:1}));hl={cells:near(S.assam.r,S.assam.c).filter(b=>seconds(b).length)};layPanel();kick();
}
let L=[],drag=null;
function layPanel(){
  const d=hl&&hl.draft;if(d){say('矢印で移動、↻で回転、✓で決定。');btns(['敷く','go',()=>put(d.a,d.b)],['戻す','sub',()=>{hl.draft=null;sfx('tap',.6);layPanel();kick()}]);okT=performance.now();okP=null;const q=$('btns').firstChild;q.style.pointerEvents='none';setTimeout(()=>q.style.pointerEvents='',350);return}
  say('絨毯を<b>盤へドラッグ</b>（タップも可）');const t=document.createElement('div');t.className='tray';
  for(const ax of [0,1]){const b=document.createElement('button');b.className=ax?'v':'h';b.setAttribute('aria-label',(ax?'縦':'横')+'向きの絨毯');b.innerHTML=`<i style="background-image:url(a/rug_${COL[nextCol(me())].k+nextPat(me())}.webp)"></i>`;b.disabled=!L.some(l=>l.ax===ax);b.onclick=()=>{if(performance.now()>noClick)draft(L.find(l=>l.ax===ax))};b.addEventListener('pointerdown',e=>grab(e,'tray',b,ax));for(const[k,f]of[['pointermove',dragMove],['pointerup',drop],['pointercancel',dropCancel]])b.addEventListener(k,f);t.append(b)}
  btns([0,t]);
}
function draft(l,s='snap'){if(!l||S.phase!=='lay')return;hl.draft=l;sfx(s,.75);layPanel();kick()}
const nearLay=(p,max,ax)=>{let b=null,m=max;for(const l of L){if(ax!=null&&l.ax!==ax)continue;const d=Math.hypot(l.x-p.x,l.y-p.y);if(d<m){m=d;b=l}}return b};
function tools2(d){ // いまの絨毯から動かせる先
  const o=[],R=Math.max(.31,15/(u/(px/cv.clientWidth)));
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){let b=null,m=9;for(const l of L){if(l===d||l.ax!==d.ax)continue;const x=l.x-d.x,y=l.y-d.y,f=x*dx+y*dy,s=Math.abs(x*dy)+Math.abs(y*dx);if(f>.4&&f>=s-.01&&f+s*1.1<m){m=f+s*1.1;b=l}}
    if(b){const e=(dx?!d.ax:d.ax)?1:.5;o.push({x:d.x+dx*(e+R*.95),y:d.y+dy*(e+R*.95),r:R,ang:Math.atan2(dy,dx),to:b})}}
  const g=l=>Math.atan2(l.b[0]-l.a[0],l.b[1]-l.a[1]),same=L.filter(l=>l.a[0]===d.a[0]&&l.a[1]===d.a[1]).sort((a,b)=>g(a)-g(b)),n=same.length>1?same[(same.indexOf(d)+1)%same.length]:null;
  if(n){ // 矢印は4方向そろわないので、空いた所に回転を置く（盤の内側で、アッサムから遠い方）
    const q=[[1,0],[-1,0],[0,1],[0,-1]].filter(([x,y])=>!o.some(t=>Math.round(Math.cos(t.ang))===x&&Math.round(Math.sin(t.ang))===y)).map(([x,y])=>{const e=((x?!d.ax:d.ax)?1:.5)+R*1.05,a=d.x+x*e,b=d.y+y*e;return{x:a,y:b,s:Math.hypot(a-S.assam.c+3,b-S.assam.r+3)-(Math.max(Math.abs(a),Math.abs(b))>3.5?9:0)}}).sort((a,b)=>b.s-a.s)[0];
    if(q)o.push({x:q.x,y:q.y,r:R*1.08,turn:true,to:n})}
  return o;
}
// 絨毯の真ん中の決定ボタン。動かした直後と、同じ所の続けざまのタップでは決まらない
const okR=()=>Math.max(.36,16/(u/(px/cv.clientWidth)));let okT=0,okP=null;
const onOK=(p,d)=>Math.hypot(p.x-d.x,p.y-d.y)<okR()*1.2,okReady=p=>{const t=performance.now()-okT;return t>450&&!(t<1100&&okP&&Math.hypot(p.x-okP.x,p.y-okP.y)<.3)};
let noClick=0,fl=null;
const at=e=>{const b=cv.getBoundingClientRect();return{x:((e.clientX-b.left)/b.width-.5)*V,y:(e.clientY-b.top)/b.width*V-HEAD-V/2}};
function grab(e,kind,el,ax){
  if(drag||!S||me().ai||e.button)return;if(kind==='tray'&&S.phase!=='lay')return;const p=at(e);
  if(kind==='board'&&S.phase==='lay'){const d=hl.draft;if(d&&!tools2(d).some(t=>Math.hypot(t.x-p.x,t.y-p.y)<t.r*1.28)&&Math.abs(p.x-d.x)<(d.ax?.5:1)&&Math.abs(p.y-d.y)<(d.ax?1:.5)){kind='rug';ax=null}}
  drag={id:e.pointerId,kind,el,ax,cx:e.clientX,cy:e.clientY,moved:false,from:hl&&hl.draft,ok:kind==='rug'&&onOK(p,hl.draft),off:kind==='rug'?{x:hl.draft.x-p.x,y:hl.draft.y-p.y}:{x:0,y:0},g:gen,t:S.turn};try{el.setPointerCapture(e.pointerId)}catch(_){}
}
function dragMove(e){
  const g=drag;if(!g||g.id!==e.pointerId)return;if(g.g!==gen||g.t!==S.turn)return dropCancel(e);if(!g.moved&&Math.hypot(e.clientX-g.cx,e.clientY-g.cy)<7)return;g.moved=true;e.preventDefault();const p=at(e);
  if(S.phase==='dir'){aim(p);return}if(S.phase!=='lay'||g.kind==='board')return;
  if(g.kind==='tray'&&e.pointerType!=='mouse')p.y-=60/cv.clientWidth*V;p.x+=g.off.x;p.y+=g.off.y;
  const ax=g.ax!=null?g.ax:g.from.ax,l=nearLay(p,.72,ax);if(l!==g.to){g.to=l;if(l)sfx('snap',.5)}hl.draft=l;
  if(!l){if(!fl){fl=document.createElement('div');fl.className='fl';document.body.append(fl)}const b=cv.getBoundingClientRect(),k=b.width/V;fl.style.cssText=`width:${2*k}px;height:${k*.98}px;left:${b.left+(p.x+V/2)*k-k}px;top:${b.top+(p.y+V/2+HEAD)*k-k*.49}px;transform:rotate(${ax?90:0}deg);background-image:url(a/rug_${COL[nextCol(me())].k+nextPat(me())}.webp)`}else if(fl){fl.remove();fl=null}
  kick();
}
function drop(e){
  const g=drag;if(!g||g.id!==e.pointerId)return;if(g.moved)dragMove(e);if(drag!==g)return;drag=null;if(fl){fl.remove();fl=null}try{g.el.releasePointerCapture(g.id)}catch(_){}
  if(g.kind==='tray')noClick=g.moved?performance.now()+400:0;
  if(!S||me().ai||S.over||g.g!==gen)return;const p=at(e);
  if(S.phase==='dir'){aim(p);return}if(S.phase!=='lay')return;
  if(g.moved&&g.kind!=='board'){if(!g.to){hl.draft=g.from||null;toast('アッサムのとなりのタイルまで')}layPanel();kick();return}
  if(g.kind==='tray')return;const d=hl.draft;
  if(d){const t=tools2(d).filter(t=>Math.hypot(t.x-p.x,t.y-p.y)<t.r*1.28).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(t){draft(t.to,t.turn?'turn':'snap');okP=p;return}if(g.kind==='rug'){if(g.ok&&onOK(p,d)&&okReady(p))put(d.a,d.b);return}}
  const l=nearLay(p,.8);if(l){draft(l);okP=p}
}
function dropCancel(e){const g=drag;if(!g||e&&g.id!==e.pointerId)return;drag=null;if(fl){fl.remove();fl=null}if(S&&S.phase==='lay'&&hl){hl.draft=g.from||null;layPanel()}kick()}
function aim(p){const dx=p.x-hero.x,dy=p.y-hero.y;if(Math.hypot(dx,dy)<.35)return;const d=Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N');if(d!==S.pick)pick(d)}
function put(a,b){
  btns();hl=null;S.phase='put';const p=me(),col=nextCol(p),was=[a,b].map(([r,c])=>{const t=top(r,c);return t&&!S.players[t.owner].out?t.owner:-1}),g={id:S.seq++,owner:p.id,col,pat:nextPat(p),cells:[a,b]};S.groups[g.id]=g;for(const[r,c]of[a,b])S.board[r][c].push({owner:p.id,col,group:g.id});p.left--;if(p.pile)p.pile.shift();
  log(`${nm(p)}が絨毯を敷いた。（残り${p.left}枚）`);if(!p.left&&S.end===null){S.end=p.id;log(`${nm(p)}の絨毯が尽きた。ほかの商人が打ち終えたら、市場は閉まる。`)}
  gain(p.id,[a,b],was);sfx('rug',.85);anim.rug={g,t:performance.now()};dirty=true;players();kick();say(`${nm(p)}が絨毯を広げました。`);later(next,calm?300:950);
}
// 増えたタイルは盤の上とカードに「+」、隠された商人のカードに「−」
function pop(t,x,y,cls,wait=0){const e=document.createElement('div');e.className='pop '+cls;e.textContent=t;e.style.left=x+'px';e.style.top=y+'px';document.body.append(e);
  const k=e.animate([{transform:'translate(-50%,-20%) scale(.5)',opacity:0},{transform:'translate(-50%,-62%) scale(1.15)',opacity:1,offset:.2},{transform:'translate(-50%,-70%) scale(1)',opacity:1,offset:.72},{transform:'translate(-50%,-130%) scale(.9)',opacity:0}],{duration:calm?900:1000,delay:wait,easing:'ease-out',fill:'both'});k.onfinish=()=>e.remove();setTimeout(()=>e.remove(),3000)}
function gain(id,cells,was){
  const b=cv.getBoundingClientRect(),k=b.width/V,d={};
  cells.forEach(([r,c],i)=>{if(was[i]===id)return;d[id]=(d[id]||0)+1;if(was[i]>=0)d[was[i]]=(d[was[i]]||0)-1;pop('+1',b.left+(c-3+V/2)*k,b.top+(r-3+V/2+HEAD)*k,'up',260)});
  for(const i in d){const q=$('ps').children[i].getBoundingClientRect();pop((d[i]>0?'+':'−')+Math.abs(d[i]),q.right-30,q.top+20,d[i]>0?'up':'down',420)}
}
function next(){
  let i=S.turn;do i=(i+1)%S.players.length;while(S.players[i].out);
  if(S.end!==null&&(i===S.end||S.players[S.end].out))return finish();
  S.turn=i;begin();
}
function finish(){
  S.over=true;S.phase='over';hl=null;btns();players();store.set('save',null);
  const R=S.players.map(p=>({p,v:seen(p.id),t:p.out?-1:p.money+seen(p.id)})).sort((a,b)=>b.t-a.t||b.p.money-a.p.money),w=R.filter(q=>!q.p.out&&q.t===R[0].t&&q.p.money===R[0].p.money);S.win=w.map(q=>q.p.id);
  $('ot').textContent=w.length>1?'引き分け':`${w[0].p.name}の勝利`;$('os').textContent=w.length>1?w.map(q=>q.p.name).join('と')+'が、財産で並んだ。':R[1].t===R[0].t?'財産は並んだが、所持金で上回った。':'路地一番の商人となった。';
  $('tb').innerHTML='<tr><th>商人</th><th>金貨</th><th>タイル</th><th>財産</th></tr>'+R.map(q=>`<tr class="${w.includes(q)?'w':''}"><td><i style="${rugPic(q.p.id,S.duo)}"></i>${esc(q.p.name)}${q.p.out?'（破産）':''}</td>${q.p.out?'<td>—</td><td>—</td><td>—</td>':`<td>${q.p.money}</td><td>${q.v}</td><td>${q.t}</td>`}</tr>`).join('');
  const man=S.players.some(p=>!p.ai);finale(w.length>1?'draw':man&&w[0].p.ai?'lose':'win',w.map(q=>q.p.id));
  if(w.length===1&&w[0].p.ai&&man)$('os').textContent='また明日、市場で。';if(w.length>1)$('os').textContent='財産もぴったり同じ。お茶にしよう。';
}
const result=()=>{$('over').hidden=false};

/* ===== 終わりの場面 ===== */
let fin=null;const F=$('fin'),Q=F.getContext('2d'),FI={};
const pics=(...n)=>Promise.all(n.map(k=>FI[k]||new Promise(ok=>{const i=new Image();i.onload=()=>{FI[k]=i;ok()};i.onerror=()=>ok();i.src='a/'+k+'.webp'})));
function hush(){song++;clearTimeout(au.timer);const o=au.cur;au.cur=null;au.now=null;if(o){const g=o.g.gain,t=au.c.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+1.2);o.src.forEach(s=>{try{s.stop(t+1.3)}catch(e){}})}}
let jingle=null;
function tune(n){if(!opt.music||!au.c)return;Promise.resolve(load(n)).then(b=>{if(!b||!fin)return;const s=au.c.createBufferSource(),g=au.c.createGain();s.buffer=b;g.gain.value=.85;s.connect(g);g.connect(au.c.destination);s.start();jingle={s,g}})}
function finale(type,win){
  const g=gen;fin={type,win,t:performance.now(),coins:[],bits:[],b:0};hush();sfx('lamp',.8);
  light.to=1;document.documentElement.classList.add('night');
  if(calm){later(result,900);return}
  F.hidden=false;const d=Math.min(2,devicePixelRatio||1);F.width=innerWidth*d;F.height=innerHeight*d;fin.d=d;
  const need=pics('coin','moon','tea','pot0','pot1',...win.map(i=>'grand_'+COL[i].k),'assam_Sbow1','assam_Sbow2');
  // 財産の少ない商人から順に、絨毯を1タイルずつ数える
  say('日が暮れました。絨毯を数えましょう…');btns();
  const live=S.players.filter(p=>!p.out),cards=[...$('ps').children];live.forEach(p=>score(p.id,p.money,0));
  let t=900;for(const p of live.slice().sort((a,b)=>a.money+seen(a.id)-b.money-seen(b.id)||a.money-b.money)){
    const C=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++){const q=top(r,c);if(q&&q.owner===p.id)C.push([r,c])}
    const n=C.length,gap=Math.min(110,(live.length>2?1000:1400)/Math.max(1,n)),fly=Math.min(45,500/Math.max(1,n));
    later(()=>{cards.forEach((e,i)=>e.classList.toggle('now',i===p.id));hl={toll:C,t:performance.now(),gap};kick();say(`${nm(p)}の絨毯は…`);C.forEach((_,i)=>i%2===0&&sfx('coin'+i%3,.2,.95+i*.012,i*gap/1000))},t);t+=n*gap+350;
    later(()=>say(`${nm(p)}の絨毯は<b>${n}タイル</b><br>金貨${p.money} ＋ 絨毯${n} ＝ <b>財産${p.money+n}</b>`),t);t+=450;
    later(()=>{hl=null;kick();const b=cv.getBoundingClientRect(),k=b.width/V,q=cards[p.id].querySelector('strong').getBoundingClientRect();
      C.forEach(([r,c],i)=>{fin.coins.push({x:b.left+(c-3+V/2)*k,y:b.top+(r-3+V/2+HEAD)*k,X:q.left+q.width/2,Y:q.top+q.height/2,t:performance.now()+i*fly,k});later(()=>score(p.id,p.money,i+1),i*fly+450)});if(n)sfx('coins',.45,1.05,.35)},t);t+=n*fly+650;
  }
  later(()=>{cards.forEach(e=>e.classList.remove('now'));need.then(()=>{if(g===gen&&fin)act()})},t+250);
  requestAnimationFrame(stage);
}
const cap=(a,b='',dark)=>{const e=$('cap');e.innerHTML=`<b>${a}</b>${b?`<span>${b}</span>`:''}`;e.className=dark?'moon on':'on';const f=e.firstChild;if(dark)e.style.cssText='';else{const q=cv.getBoundingClientRect(),k=q.width/V;f.style.fontSize=Math.min(k*.92,q.width*.88/f.textContent.length)+'px';e.style.cssText=`left:${q.left}px;width:${q.width}px;right:auto;top:${q.top+(HEAD+.55)*k-e.offsetHeight/2}px`}};
function act(){
  const w=fin.win.map(i=>S.players[i]);fin.b=performance.now();fin.coins=[];
  if(fin.type==='lose'){
    say('');anim.lamp=[1,1];[0,1].forEach(i=>later(()=>{sfx('blow',.8);fin.off=fin.off||[];fin.off[i]=performance.now()},300+i*750));
    later(()=>tune('fin_lose'),900);later(()=>cap('また明日、市場で',esc(w[0].name)+'の勝利',true),4300);later(result,10200);return;
  }
  for(const k of ['assam_Sbow1','assam_Sbow2'])if(FI[k])IM[k]=FI[k];
  if(fin.type==='win'){
    tune('fin_win');sfx('rug',1,.8);anim.grand={t:fin.b,k:fin.win};hero={x:0,y:.06,f:'S',s:'',hop:0,k:2.1};say(`${nm(w[0])}に、市場いちばんの絨毯を。`);
    later(()=>cap(esc(w[0].name)+'の勝利'),900);
    for(const[s,t]of[['bow1',2300],['bow2',2480],['bow1',3700],['',3880]])later(()=>{hero.s=s;kick()},t);
    for(let i=0;i<3;i++)later(()=>burst(i),500+i*2150);later(result,8000);
  }else{
    tune('fin_draw');sfx('rug',1,.8);anim.grand={t:fin.b,k:fin.win};anim.tea=fin.b;hero={x:-1.9,y:-1.52,f:'S',s:'',hop:0,k:1.5};say('勝負はおあずけ。<b>お茶にしよう。</b>');
    later(()=>cap('今日は引き分け'),900);later(result,10000);
  }
  kick();
}
// 盤いっぱいの絨毯：引き分けは、柄をぎざぎざに織り合わせる
function grand(now){
  const a=anim.grand,p=Math.min(1,(now-a.t)/1500),q=1-(1-p)**2.4,z=3.42,y=-z+2*z*q,n=a.k.length;X.save();unit(X);X.shadowColor='#000c';X.shadowBlur=u*.3;X.shadowOffsetY=u*.08;X.fillStyle='#2a120c';X.fillRect(-z,-z,2*z,2*z*q);X.shadowColor='transparent';
  X.strokeStyle='#e6d6b0';X.lineWidth=.022;for(const s of[-1,1]){if(s>0&&p<1)continue;X.beginPath();for(let x=-z+.04;x<z;x+=.07){X.moveTo(x,s*z);X.lineTo(x+.02*Math.sin(x*31),s*(z+.15+.03*Math.sin(x*17)))}X.stroke()}
  a.k.forEach((k,i)=>{const im=FI['grand_'+COL[k].k];if(!im)return;X.save();X.beginPath();const e=j=>-z+2*z*j/n,zig=(j,y)=>j===0||j===n?e(j):e(j)+(Math.round((y+z)/.38)%2?.2:-.2);
    X.moveTo(e(i),-z);const ys=[];for(let y=-z;y<=z+.01;y+=.38)ys.push(y);for(const y of ys)X.lineTo(zig(i,y),y);for(const y of ys.reverse())X.lineTo(zig(i+1,y),y);X.closePath();X.clip();X.drawImage(im,0,0,im.width,im.height*q,-z,-z,2*z,2*z*q);X.restore()});
  if(p<1){const R=.34*Math.sqrt(1-q)+.05,im=FI['grand_'+COL[a.k[0]].k];X.shadowColor='#000d';X.shadowBlur=u*.35;X.shadowOffsetY=u*.16;if(im)X.drawImage(im,0,Math.min(im.height*.92,im.height*q),im.width,im.height*.08,-z,y-R,2*z,R*2);X.shadowColor='transparent';const G=X.createLinearGradient(0,y-R,0,y+R);G.addColorStop(0,'#0009');G.addColorStop(.35,'#fff4');G.addColorStop(.6,'#0000');G.addColorStop(1,'#000b');X.fillStyle=G;X.fillRect(-z,y-R,2*z,R*2)}
  if(p>=1){const G=X.createRadialGradient(0,0,1,0,0,5);G.addColorStop(0,'rgba(255,210,130,.16)');G.addColorStop(1,'rgba(30,8,30,.34)');X.fillStyle=G;X.fillRect(-z,-z,2*z,2*z)}
  X.restore();
}
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
function wisp(c,x,y,h,T,s,al,col='255,244,226'){ // 湯気と煙：細い帯が、ゆらぎながらほどける
  for(let k=0;k<3;k++){c.beginPath();for(let i=0;i<=22;i++){const t=i/22,w=t*t*h*.16;c.lineTo(x+Math.sin(t*5.2-T*1.1+s+k*.55)*w+Math.sin(t*9-T*1.7+s*2)*w*.4,y-t*h)}const g=c.createLinearGradient(0,y,0,y-h);g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.18,`rgba(${col},${al})`);g.addColorStop(1,`rgba(${col},0)`);c.strokeStyle=g;c.lineCap='round';c.lineWidth=h*(.018+.03*k);c.stroke()}
}
function teaTime(now){
  const t=(now-anim.tea)/1000,W=5.4,H=W*.75,x0=-W/2,y0=-1.35,e=ease((t-1)/.6);if(e<=0||!FI.tea)return;X.save();unit(X);X.globalAlpha=e;const up=(1-e)*-.5;
  X.shadowColor='#000b';X.shadowBlur=u*.3;X.shadowOffsetY=u*.1;X.drawImage(FI.tea,x0,y0+up,W,H);X.shadowColor='transparent';
  const g1=[x0+W*.33,y0+H*.475],g2=[x0+W*.532,y0+H*.525],cen=[x0+W*.725,y0+H*.30],P=W*1.5/1.6,tip=[.090,.667];
  // 急須：1杯目、2杯目。高い所へ引き上げながら注ぐ
  const rest=[2.05,2.15],pour=(a,b)=>t>a&&t<b,A=ease((t-1.75)/.5),B=ease((t-4.25)/.55),C=ease((t-6.75)/.7),tilt=A*(1-ease((t-4.15)/.3))+ease((t-4.55)/.35)*(1-ease((t-6.65)/.3));
  const lift=pour(2.2,4.15)?mix(.55,1.75,ease((t-2.2)/1.3)):pour(4.15,4.9)?1.2:pour(4.9,6.65)?mix(.55,1.75,ease((t-4.9)/1.2)):.8,gl=[mix(g1[0],g2[0],B),mix(g1[1],g2[1],B)];
  const px1=gl[0]+P*(.5-tip[0]),py1=gl[1]-lift-P*(tip[1]-.5),k=A*(1-C),px_=mix(rest[0],px1,k),py_=mix(rest[1],py1,k);
  const flow=pour(2.25,4.1)||pour(4.95,6.6);if(flow){const s=t<4.5?2.25:4.95,f=ease((t-s)/.18),sx=gl[0],sy=gl[1]-lift;X.beginPath();X.moveTo(sx-.02,sy);X.quadraticCurveTo(sx-.05+.012*Math.sin(t*31),sy+lift*.4,sx-.02,sy+(lift+.04)*f);X.lineCap='round';X.strokeStyle='#b9730f';X.lineWidth=.075;X.stroke();X.strokeStyle='#ffd98a';X.lineWidth=.028;X.stroke();for(let i=0;i<5;i++){X.fillStyle='#ffe9b8';X.beginPath();X.arc(gl[0]+Math.sin(t*19+i*2)*.13,gl[1]-.05-Math.abs(Math.sin(t*13+i*1.7))*.13,.02,0,7);X.fill()}}
  X.shadowColor='#0009';X.shadowBlur=u*.2;X.shadowOffsetY=u*(.08+.35*k);if(FI.pot0&&tilt<1){X.globalAlpha=e*(1-tilt);X.drawImage(FI.pot0,px_-P/2,py_-P/2,P,P)}if(FI.pot1&&tilt>0){X.globalAlpha=e*tilt;X.drawImage(FI.pot1,px_-P/2,py_-P/2,P,P)}X.shadowColor='transparent';X.globalAlpha=1;
  wisp(X,cen[0],cen[1],3.6,t,0,.34*ease((t-1.6)/1.2),'214,206,232');wisp(X,g1[0],g1[1],1.7,t,2,.42*ease((t-3.4)/1));wisp(X,g2[0],g2[1],1.7,t,4,.42*ease((t-6.2)/1));X.restore();
}
function burst(n){const b=cv.getBoundingClientRect(),k=b.width/V;for(let i=0;i<34;i++){const a=-Math.PI/2+(Math.random()-.5)*1.5,v=(.55+Math.random()*.75)*Math.min(innerHeight,900);fin.bits.push({x:b.left+b.width*(.5+(n-1)*.28),y:b.top+b.height*.9,vx:Math.cos(a)*v*.62,vy:Math.sin(a)*v*1.25,r:Math.random()*7,w:(Math.random()-.5)*9,c:i%3===0?0:1+i%4,s:k*(.2+Math.random()*.16),t:performance.now()})}sfx('coins',.55,1.05)}
let fl_=0;
function stage(now){
  if(!fin||F.hidden)return;requestAnimationFrame(stage);const d=fin.d,W=innerWidth,H=innerHeight,dt=Math.min(.05,(now-(fl_||now))/1000);fl_=now;if(F.width!==Math.round(W*d)||F.height!==Math.round(H*d)){F.width=Math.round(W*d);F.height=Math.round(H*d)}
  Q.setTransform(d,0,0,d,0,0);Q.clearRect(0,0,W,H);
  for(const c of fin.coins){const t=Math.max(0,(now-c.t)/480);if(t>=1.0)continue;const e=t*t*(3-2*t),x=mix(c.x,c.X,e),y=mix(c.y,c.Y,e)-Math.sin(Math.PI*t)*30,s=c.k*.5*(1.25-.45*t),fx=Math.abs(Math.cos(t*7))*.75+.25;
    if(t>0&&t<.5){Q.globalAlpha=.7*(1-t*2);Q.fillStyle='#ffe6a0';const z=c.k*.47;Q.fillRect(c.x-z,c.y-z,2*z,2*z);Q.globalAlpha=1}if(FI.coin)Q.drawImage(FI.coin,x-s/2*fx,y-s/2,s*fx,s)}
  if(!fin.b)return;const t=(now-fin.b)/1000;
  if(fin.type==='win'){const PET=['','#c8324a','#f0a93a','#e87f97','#fbe3c4'];fin.bits=fin.bits.filter(b=>b.y<H+60);for(const b of fin.bits){b.vy+=(b.c?430:900)*dt;if(b.c){b.vx*=1-.9*dt;b.vy=Math.min(b.vy,120);b.x+=Math.sin(now/420+b.r)*40*dt}b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=b.w*dt;Q.save();Q.translate(b.x,b.y);Q.rotate(b.r*.5);Q.scale(Math.cos(b.r*1.3)*.85+.15,1);if(!b.c){if(FI.coin)Q.drawImage(FI.coin,-b.s*.7,-b.s*.7,b.s*1.4,b.s*1.4)}else{Q.fillStyle=PET[b.c];Q.beginPath();Q.moveTo(0,-b.s*.6);Q.bezierCurveTo(b.s*.7,-b.s*.5,b.s*.5,b.s*.45,0,b.s*.6);Q.bezierCurveTo(-b.s*.5,b.s*.45,-b.s*.7,-b.s*.5,0,-b.s*.6);Q.fill()}Q.restore()}}
  if(fin.type==='lose'){
    if(anim.lamp){anim.lamp=[0,1].map(i=>fin.off&&fin.off[i]?Math.max(0,1-(now-fin.off[i])/450):1);kick()}
    const off=2-anim.lamp[0]-anim.lamp[1];Q.fillStyle=`rgba(10,14,48,${.24*off})`;Q.fillRect(0,0,W,H);
    const f=ease((t-1.7)/1.3),im=FI.moon;if(f<=0||!im)return;Q.globalAlpha=f;Q.fillStyle='#070b1c';Q.fillRect(0,0,W,H);
    const z=Math.max(W,H)*(1.02+.05*ease((t-1.7)/9)),ix=W/2-z/2,iy=Math.min(0,Math.max(H-z,H/2-z*.56));Q.drawImage(im,ix,iy,z,z);const at=(x,y)=>[ix+x*z,iy+y*z];
    // 門の向こうへ帰っていくアッサム
    const p=Math.min(1,Math.max(0,(t-2.1)/6.6)),yf=mix(.83,.612,1-(1-p)**1.35),xf=mix(.55,.497,ease(p)),h=.93*(yf-.46)*z,A=1-ease((p-.86)/.14),st=Math.floor(p*17),im2=IM['assam_N'+(p>=1?'':st%2?'b':'a')],s=h/.71,[ax,ay]=at(xf,yf),hop=Math.abs(Math.sin(p*17*Math.PI))*h*.018;
    if(st!==fin.st&&p<.93&&p>0){fin.st=st;au.sfx&&(au.sfx.gain.value=.8*(1-p*.8));step();au.sfx&&setTimeout(()=>au.sfx.gain.value=.8,60)}
    if(A>0&&im2){const sh=IM['sh_assam_N'];if(sh){Q.save();Q.globalAlpha=f*A*.6;Q.transform(1,0,-.75,-.42,ax,ay);Q.drawImage(sh,-s/2,-s*AX,s,s);Q.restore()}
      const n=Math.max(8,Math.round(s*d));if(!fin.sp||fin.sp.width!==n)fin.sp=mk(n);const c=fin.sp.getContext('2d');c.globalCompositeOperation='copy';c.drawImage(im2,0,0,n,n);c.globalCompositeOperation='multiply';const dk=mix(1,.35,ease((p-.6)/.4));c.fillStyle=`rgb(${118*dk},${132*dk},${196*dk})`;c.fillRect(0,0,n,n);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(n*.60,n*.62,0,n*.60,n*.62,n*.3);g.addColorStop(0,'rgba(255,150,60,.5)');g.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=g;c.fillRect(0,0,n,n);c.globalCompositeOperation='destination-in';c.drawImage(im2,0,0,n,n);
      Q.globalAlpha=f*A;Q.drawImage(fin.sp,ax-s/2,ay-s*AX-hop,s,s);
      const lx=ax+h*.21,ly=ay-h*.33-hop,L=h*.13;if(IM.lantern_1)Q.drawImage(IM.lantern_1,lx-L,ly-L,L*2,L*2);Q.globalCompositeOperation='lighter';const G=Q.createRadialGradient(lx,ly,0,lx,ly,h*.95);G.addColorStop(0,`rgba(255,170,80,${.5+.05*Math.sin(now/90)})`);G.addColorStop(.25,'rgba(255,130,50,.17)');G.addColorStop(1,'rgba(255,110,30,0)');Q.fillStyle=G;Q.fillRect(lx-h,ly-h,h*2,h*2);Q.globalCompositeOperation='source-over'}
    // 屋台の煙が、月明かりに流れる
    Q.globalAlpha=f;for(let i=0;i<9;i++){const x=((i*.137+t*.012*(1+i%3))%1.3-.15),y=.50+.10*Math.sin(i*2.1+t*.13),r=z*(.11+.04*(i%3)),[gx,gy]=at(x,y),G=Q.createRadialGradient(gx,gy,0,gx,gy,r);G.addColorStop(0,'rgba(150,170,225,.10)');G.addColorStop(1,'rgba(150,170,225,0)');Q.fillStyle=G;Q.fillRect(gx-r,gy-r,2*r,2*r)}
    const V_=Q.createRadialGradient(W/2,H*.5,Math.min(W,H)*.3,W/2,H*.5,Math.max(W,H)*.75);V_.addColorStop(0,'rgba(4,6,20,0)');V_.addColorStop(1,'rgba(4,6,20,.75)');Q.fillStyle=V_;Q.fillRect(0,0,W,H);Q.globalAlpha=1;
  }
}
function clearFin(){fin=null;fl_=0;F.hidden=true;$('cap').className='';anim.grand=anim.tea=anim.lamp=null;if(jingle){const j=jingle;jingle=null;try{j.g.gain.setTargetAtTime(0,au.c.currentTime,.25);j.s.stop(au.c.currentTime+1.2)}catch(e){}}}
F.onpointerup=()=>{if(!fin||$('over').hidden===false||performance.now()-fin.t<500)return;gen++;if(!fin.b){fin.b=1;fin.coins=[];F.hidden=true}result()};

/* ===== NPC ===== */
// 見習い：気まま　商人：目の前の損得　大商人：次の人の出方まで読む
function costFor(i,r,c,f,n=1){ // iがこの場所から動く時の、いちばんましな向きの見込み
  let best=-1e9;for(const d of dirs(f)){let e=0;for(const k in WEIGHT){const s=move(r,c,d,+k).at(-1),t=top(s.r,s.c);if(t&&t.owner!==i&&!S.players[t.owner].out)e-=WEIGHT[k]*linked(s.r,s.c,t).length}best=Math.max(best,e)}return best}
function nextId(){let i=S.turn;do i=(i+1)%S.players.length;while(S.players[i].out);return i}
function gainTo(i,r,c,f,who){let best=-1e9,g=0;for(const d of dirs(f)){let e=0,m=0;for(const k in WEIGHT){const s=move(r,c,d,+k).at(-1),t=top(s.r,s.c);if(t&&t.owner!==i&&!S.players[t.owner].out){const n=linked(s.r,s.c,t).length;e-=WEIGHT[k]*n;if(t.owner===who)m+=WEIGHT[k]*n}}if(e>best){best=e;g=m}}return{loss:best,mine:g}}
function lays(){const o=[];for(const b of near(S.assam.r,S.assam.c))for(const s of seconds(b))o.push([b,s]);return o}
function rate(a,b){
  const p=me(),L=p.ai,n=S.players.filter(q=>!q.out).length;let v=0;
  if(L==='easy')return Math.random();const K=S.phase==='dir'?p.id:nextCol(p);
  for(const[r,c]of[a,b]){const t=top(r,c);if(!t||S.players[t.owner].out)v+=1;else if(t.owner!==p.id)v+=1+1/(n-1)}
  if(L==='medium')return v+Math.random()*.8;
  for(const q of[a,b])S.board[q[0]][q[1]].push({owner:p.id,col:K,group:-1});
  const i=nextId(),g=gainTo(i,S.assam.r,S.assam.c,S.assam.f,p.id);v+=g.mine-g.loss*.25*(n>2?.6:1);
  let big=0;for(const q of[a,b])big=Math.max(big,linked(q[0],q[1],{owner:p.id,col:K}).length);v+=big*.12;
  // 自分が次に戻って来た時の危なさ
  v+=costFor(p.id,S.assam.r,S.assam.c,S.assam.f)*.2;
  for(const q of[a,b])S.board[q[0]][q[1]].pop();return v+Math.random()*.05;
}
function aiLay(){let b=null,m=-1e9;for(const l of lays()){const v=rate(...l);if(v>m){m=v;b=l}}return b}
function aiDir(){
  const p=me(),o=dirs(S.assam.f),keep={...S.assam};if(p.ai==='easy')return o[Math.floor(Math.random()*o.length)];
  let b=o[0],m=-1e9;for(const d of o){let e=Math.random()*.1;for(const k in WEIGHT){const s=move(keep.r,keep.c,d,+k).at(-1),t=top(s.r,s.c);let v=0;
      if(t&&t.owner!==p.id&&!S.players[t.owner].out){const n=linked(s.r,s.c,t).length;v-=n*(1+1/Math.max(1,S.players.filter(q=>!q.out).length-1));if(n>p.money)v-=25}
      if(p.ai==='hard'){Object.assign(S.assam,{r:s.r,c:s.c,f:s.f});const l=lays();if(l.length)v+=Math.max(...l.map(x=>rate(...x)))}
      else v+=(6-Math.abs(s.r-3)-Math.abs(s.c-3))*.1;
      e+=WEIGHT[k]*v}Object.assign(S.assam,keep);if(e>m){m=e;b=d}}return b;
}

/* ===== ふれる ===== */
cv.addEventListener('pointerdown',e=>grab(e,'board',cv));cv.addEventListener('pointermove',dragMove);cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',dropCancel);cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(e.key==='Escape'){const o=[...document.querySelectorAll('.modal:not([hidden])')].pop();if(o&&o.id!=='over')o.hidden=true;return}
  if(!S||$('game').hidden||document.querySelector('.modal:not([hidden])'))return;const d={ArrowUp:'N',ArrowDown:'S',ArrowLeft:'W',ArrowRight:'E'}[e.key];if(S.phase==='lay'&&!me().ai){const q=hl.draft;if(d){e.preventDefault();if(!q)return draft(L[0]);const a={N:-Math.PI/2,S:Math.PI/2,E:0,W:Math.PI}[d],t=tools2(q).find(t=>!t.turn&&Math.abs(t.ang-a)<.1);if(t)draft(t.to)}else if(q&&/^r$/i.test(e.key)){const t=tools2(q).find(t=>t.turn);if(t)draft(t.to,'turn')}else if(q&&e.key==='Enter'&&e.target.tagName!=='BUTTON'){put(q.a,q.b)}return}
  if(d){e.preventDefault();pick(d)}
});
document.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const id=b.dataset.o,up=b.closest('.modal');if(up)up.hidden=true;if(id==='logm')$('logs').innerHTML=S.log.map(t=>`<p>${t}</p>`).join('');$(id).hidden=false;$(id).firstElementChild.scrollTop=0});
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target.closest('[data-c]')||(e.target===m&&m.id!=='over'))m.hidden=true}));
let tt=0;function toast(t){let e=$('toast');if(!e){e=document.createElement('div');e.id='toast';e.style.cssText='position:absolute;z-index:30;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);background:#1c0d08e0;color:#ffe9bd;padding:8px 16px;border-radius:99px;font-size:14px;white-space:nowrap;pointer-events:none;transition:opacity .3s';document.body.append(e)}e.textContent=t;e.style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>e.style.opacity=0,1500)}

/* ===== 入口 ===== */
let cfg=store.get('cfg',[{ai:''},{ai:'medium'},{ai:'medium'},{ai:'medium'}]),count=store.get('count',2),long=store.get('long',true);
const keepCfg=()=>{document.querySelectorAll('.row').forEach((r,i)=>cfg[i]={name:r.querySelector('input').value.trim(),ai:r.querySelector('select').value});store.set('cfg',cfg);store.set('count',count);store.set('long',long)};
function rows(){
  $('cnt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===count));
  $('deck').hidden=count!==2;$('deck').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',!!+b.dataset.d===long));$('title').classList.toggle('many',count>2);$('rows').innerHTML=COL.slice(0,count).map((c,i)=>`<div class="row"><i style="${rugPic(i)}"></i><input maxlength="10" placeholder="${c.n}" aria-label="${c.n}の名前" value="${esc(cfg[i].name||'')}"><select aria-label="${c.n}を動かす人">${[['','あなた'],['easy','NPC 見習い'],['medium','NPC 商人'],['hard','NPC 大商人']].map(o=>`<option value="${o[0]}"${o[0]===cfg[i].ai?' selected':''}>${o[1]}</option>`).join('')}</select></div>`).join('');
}
$('cnt').onclick=e=>{const b=e.target.closest('button');if(b){keepCfg();count=+b.dataset.n;rows()}};
$('deck').onclick=e=>{const b=e.target.closest('button');if(b){long=!!+b.dataset.d;keepCfg();rows()}};
$('rows').onchange=keepCfg;
$('start').onclick=()=>{document.activeElement&&document.activeElement.blur();keepCfg();audio();$('ps').innerHTML='';newGame(cfg.slice(0,count),long)};
$('resume').onclick=()=>{const s=store.get('save');if(!s)return;S=s;$('ps').innerHTML='';open_();begin()};
$('again').onclick=()=>{$('ps').innerHTML='';newGame(S.players.map(p=>({name:p.name,ai:p.ai})),S.deck===24)};
$('see').onclick=()=>{$('over').hidden=true;gen++;clearFin();place();aimLight();playMusic();say('市場は閉じました。');btns(['結果を見る','go',result])};
function home(){gen++;clearFin();anim.rug=anim.walk=hl=null;drag=null;document.querySelectorAll('.modal').forEach(m=>m.hidden=true);$('game').hidden=true;$('title').hidden=false;$('resume').hidden=!store.get('save');aimLight(true);playMusic()}
$('quit').onclick=$('home').onclick=home;
rows();tools();$('resume').hidden=!store.get('save');aimLight(true);
}
