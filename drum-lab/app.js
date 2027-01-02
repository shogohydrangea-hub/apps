'use strict';
(()=>{
const $=id=>document.getElementById(id),SND='../loop-garden/snd/';
// c 面の色、e 線や光の色（暗い面は、明るい線で見せる）、t 面に乗せる字の色。黄色はハイハット、青はスネアだけ。似た系統を増やさない
const PARTS={crash:{c:'#f4f1ea',say:'シャーン'},hat:{c:'#ffd21f',say:'ツ'},pedal:{c:'#6b4023',e:'#c98d5b',t:'#fff',say:'チッ'},ride:{c:'#4a1fa0',e:'#b794ff',t:'#fff',say:'チーン'},t1:{c:'#2fc27f',say:'トン'},t2:{c:'#ff6fb0',say:'トン'},snare:{c:'#3f97ff',say:'タン'},floor:{c:'#17161b',e:'#b9b4ac',t:'#fff',say:'ドゥン'},kick:{c:'#ff4b57',say:'ドン'}};
for(const p of Object.values(PARTS)){p.e??=p.c;p.t??='#170c08'}
const ROWS=Object.keys(PARTS),ICON=p=>p==='pedal'?'hat':p;
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('drumlab.'+k));return v??d}catch{return d}},set(k,v){try{localStorage.setItem('drumlab.'+k,JSON.stringify(v))}catch{}}};
const cfg=Object.assign({letter:'lr',song:'',short:true,view:'all',off:0,drum:.9,kick:1.15,music:.55,tap:1,click:false,ramp:false,names:true},store.get('cfg',{}));
const done=store.get('done',{}),seen=store.get('seen',{}),bpms=store.get('bpms',{});
if(cfg.letter==='both')cfg.letter='lr';if(cfg.guide===false)cfg.drum=0;delete cfg.guide;
const save=()=>store.set('cfg',cfg);
const handOf=h=>cfg.letter==='none'||!'LR'.includes(h)?'':cfg.letter==='kana'?{L:'ひ',R:'み'}[h]:h;
{ // フィルの番号が変わった時の引っ越し。残したフィルの「できた」と速さを、新しい番号へ移す
 const move=(M,gone)=>{for(const o of[done,bpms]){const t={};for(const k in o)if(M[k]){t[M[k]]=o[k];delete o[k]}else if(gone.test(k))delete o[k];Object.assign(o,t)}const a=store.get('last','');if(M[a])store.set('last',M[a]);else if(gone.test(a))store.set('last','n1')},N=(q,a)=>Object.fromEntries(Object.entries(a).map(([k,v])=>[q+k,'n'+v])),v=store.get('fillv',0);
 if(v<2)move(N('f',{1:1,2:7,3:8,4:3,5:5,6:6,7:15,8:20,9:27,10:34}),/^$/);
 if(v<3){move(N('n',MAP3),/^n\d+$/);store.set('done',done);store.set('bpms',bpms);store.set('fillv',3)}}
const FREE={id:'free',free:true,ch:'曲に合わせて、自由に叩く',t:'フリー',bars:[EMPTY],bpm:74,song:store.get('freeSong','sabaku'),lay:9,terms:[]};
let L=LESSONS.find(l=>l.id===store.get('last',''))||LESSONS[0],prev=L,bpm=70,SONGS=null;
const img={};for(const k of['kit','hat','crash','ride','t1','t2','snare','floor','kick']){img[k]=new Image();img[k].src='a/'+k+'.webp?v=3';img[k].onload=()=>{tiles.clear();kitDirty=true}}

/* ---------- 譜面：練習のデータを、拍の並びに直す ---------- */
const cutOf=f=>f.from??f[0][0],place=e=>e.p==='crash'&&e.h!=='L'?'crash2':e.p; // 左手のクラッシュは左のシンバル
function build(l){
 const ev=[],swing=!l.m&&l.bars[0].h.length===12,short=l.fill&&l.ch&&cfg.short,M=l.m||4,once=!!l.form,bars=short?[l.bars[0],l.bars[1],l.bars[3]]:l.bars.length===1?Array(4).fill(l.bars[0]):l.bars.length===2?[...l.bars,...l.bars]:l.bars,fills=l.fills||(l.fill?{[bars.length-1]:l.fill}:{});
 bars.forEach((b,i)=>{const acc=/X/.test(b.h);
  const f=fills[i],cut=f?cutOf(f):99,base=i*M,after=fills[(i-1+bars.length)%bars.length];
  for(let s=0,N=b.h.length;s<N;s++){const at=base+s*M/N;if(s*M*4/N>=cut-.01)break;
   const cr=b.c&&b.c[s]==='x';if(cr&&!(s===0&&after&&i))ev.push({b:at,p:'crash',h:'R',v:.85,not:s===0&&after?'loop':0});
   const h=cr?'.':b.h[s];if(h!=='.'){const o=h==='o';ev.push({b:at,p:'hat',h:b.alt&&s%2===0?'R':'L',show:b.alt,v:h==='X'?1:acc?.42:b.alt?(s%2?.5:.66):.72,acc:h==='X',open:o,not:s===0&&after?(i===0?'loop':'always'):0})}
   if(b.r&&b.r[s]==='x'&&!cr)ev.push({b:at,p:'ride',h:'R',v:.75,show:true});
   const z=b.s[s],sh=b.r||b.alt&&s%2?'L':'R',show=!!(b.r||b.alt);if(z==='x')ev.push({b:at,p:'snare',h:sh,v:.85,show});else if(z==='g')ev.push({b:at,p:'snare',h:sh,v:.3,soft:true,show});else if(z==='r')ev.push({b:at,p:'snare',h:sh,v:.8,rim:true,show});if(b.k[s]==='x')ev.push({b:at,p:'kick',h:'F',v:.9});
   if(h==='o')ev.push({b:at+.5,p:'pedal',h:'P',v:.5,wrap:at+.5>=bars.length*M});
  }
  if(after)ev.push({b:base,p:'crash',h:'R',v:.9,only:i===0?'loop':0});
  if(f){const ac=f.some(e=>e[3]==='a');f.forEach(([s,p,h,m])=>{ev.push({b:base+s/4,p,h,fill:true,v:typeof m==='number'?m:m==='a'?1:m==='g'?.3:p==='kick'?.9:ac?.58:h==='L'?.8:.9,strong:m==='a',soft:m==='g'||typeof m==='number'&&m<.5,flam:m==='f',open:m==='o'});if(m==='o'){const c=base+s/4+.5;ev.push({b:c,p:'pedal',h:'P',v:.5,wrap:c>=bars.length*M})}})}
 });
 if(once)for(const e of ev)e.once=1;
 for(const e of ev)if(e.wrap){e.b-=bars.length*M;e.only='loop'}
 ev.sort((a,b)=>a.b-b.b);const len=bars.length*M;
 ev.forEach((e,i)=>{e.i=i;e.gap=.5;for(const f of ev)if(f!==e&&f.p===e.p){const q=Math.abs(f.b-e.b),z=Math.min(q,len-q);if(z>.01&&z<e.gap)e.gap=z}});
 const spans=Object.entries(fills).map(([i,f])=>[+i*M+cutOf(f)/4,(+i+1)*M]);
 return{ev,M,swing,once,form:l.form,short,len:bars.length*M,rows:ROWS.filter(p=>ev.some(e=>e.p===p)),spans,bars};
}
const live=(e,loop)=>!(e.once&&loop>0)&&!(e.only==='loop'&&loop===0)&&!(e.not==='always'||e.not==='loop'&&loop>0);
let S=build(L);

/* ---------- 音 ---------- */
let AC,master,G={},bank={},raw={},loading={},openHat=null;
const fetchBank=k=>raw[k]||(raw[k]=fetch(k==='extra'?'a/extra.json':SND+k+'.json').then(r=>{if(!r.ok)throw Error(k);return r.json()}).catch(e=>{raw[k]=null;throw e}));
async function load(k){if(bank[k])return;if(!loading[k])loading[k]=(async()=>{const j=await fetchBank(k),o={};await Promise.all(Object.entries(j).map(async([n,b])=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));o[n]=await AC.decodeAudioData(u.buffer)}));bank[k]=o})().finally(()=>{loading[k]=null});return loading[k]}
function audio(){
 if(!AC){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  AC=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});master=AC.createDynamicsCompressor();master.threshold.value=-12;master.ratio.value=3;master.attack.value=.004;master.release.value=.15;master.connect(AC.destination);
  for(const k of['drum','kick','music','tap','tapkick','click','all']){G[k]=AC.createGain();G[k].connect(master)}vol()}
 return AC.state==='running'?Promise.resolve():AC.resume();
}
function vol(){if(!AC)return;const t=AC.currentTime,s=(k,v)=>G[k].gain.setTargetAtTime(v,t,.015);s('drum',cfg.drum);s('kick',cfg.drum*cfg.kick);s('music',cfg.music);s('tap',cfg.tap*.95);s('tapkick',cfg.tap*cfg.kick);s('click',.55);s('all',.95)}
const drums=()=>Promise.all(['kit','cymbals','extra'].map(load));
let voices=new Set();
function one(buf,at,v,out,rate=1,dur=null){if(!buf)return null;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf;s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(out);at=Math.max(at,AC.currentTime);s.start(at);if(dur){g.gain.setValueAtTime(v,at+dur);g.gain.exponentialRampToValueAtTime(.001,at+dur+.05);s.stop(at+dur+.08)}voices.add(s);s.onended=()=>voices.delete(s);return{s,g}}
function hit(p,at,v,out,o={}){
 if(o.flam)hit(p,at-.03,v*.5,out); // フラム：小さい音をほんの少し先に
 if(!bank.kit||!bank.extra)return;const k=bank.kit,c=bank.cymbals,cur=v**1.35;
 if((p==='hat'||p==='pedal')&&openHat){openHat.g.gain.setTargetAtTime(.0001,Math.max(at,AC.currentTime),.014);openHat=null}
 if(p==='hat'){if(o.open)openHat=one(k[4],at,.62*v,out);else one(k[3],at,1.05*cur,out)}
 else if(p==='pedal')one(k[3],at,.3*v,out,1.18,.05);else if(p==='snare')o.rim?one(k[8],at,.9*cur,out):one(k[1],at,.92*cur,out);else if(p==='kick')one(bank.extra.kick,at,1.02*v,out);
 else if(p==='t1')one(k[5],at,1.05*cur,out);else if(p==='t2')one(k[6],at,1.1*cur,out);else if(p==='floor')one(k[7],at,1.2*cur,out);else if(p==='crash')one(c[0],at,.7*v,out);else if(p==='ride')one(c[1]||c[0],at,.6*v,out,1,.7);
}
function noteOn(song,kind,at,midi,dur,v){
 const q=song.spec[kind]||{},b=bank[q.file||kind];if(!b)return;while(q.low&&midi<q.low)midi+=12;at=Math.max(at,AC.currentTime);
 const key=Object.keys(b).reduce((a,c)=>Math.abs(a-midi)<=Math.abs(c-midi)?a:c),buf=b[key],r=2**((midi-key)/12),s=AC.createBufferSource(),g=AC.createGain(),lv=.8*v;let end;
 s.buffer=buf;s.playbackRate.value=r;g.gain.setValueAtTime(.0001,at);
 if(q.hold){const t=at+Math.max(Math.min(q.atk,dur*.4),dur-.03),lp=q.loops&&q.loops[key];end=at+dur+q.rel;g.gain.linearRampToValueAtTime(lv,at+Math.min(q.atk,dur*.4));g.gain.setValueAtTime(lv,t);g.gain.setTargetAtTime(.0001,t,q.rel/3.5);s.loop=true;s.loopStart=lp?lp[0]:q.loopStart??1;s.loopEnd=Math.min(lp?lp[1]:q.loopEnd??3.2,buf.duration-.01)}
 else{end=Math.min(at+dur+(q.ring||.1),at+buf.duration/r);g.gain.linearRampToValueAtTime(lv,at+.003);g.gain.setValueAtTime(lv,at+Math.max(.01,dur*.9));g.gain.exponentialRampToValueAtTime(.0008,Math.max(end,at+dur*.9+.05))}
 let out=s.connect(g);
 if(q.pulse){const p=AC.createGain(),B=60/(pvBpm||bpm);p.gain.setValueAtTime(.1,at);for(let t=at;t<end;t+=B){p.gain.setValueAtTime(.1,t);p.gain.linearRampToValueAtTime(1,t+B*.7)}out=out.connect(p)}
 out.connect(G.music);s.start(at);s.stop(end+.1);voices.add(s);s.onended=()=>voices.delete(s);
}
let pvBpm=0;
function hush(){for(const s of voices)try{s.stop()}catch{}voices.clear();openHat=null}

/* ---------- 時計と進行 ---------- */
let from=0,on=false,t0=0,b0=0,next=0,timer=0,pos=0,flash={},rings={},judged=new Map(),stat=null,best=null,busy=false;
const lat=()=>(AC&&AC.outputLatency>0&&AC.outputLatency<.4?AC.outputLatency:0)+cfg.off/1000;
const clock=()=>b0+(AC.currentTime-t0)*bpm/60;                     // 音を送り出す拍
const now=()=>on?b0+(AC.currentTime-lat()-t0)*bpm/60:pos;          // 耳に届く拍＝画面の拍
const at=b=>t0+(b-b0)*60/bpm;
const song=()=>SONGS&&(!L.form&&!L.free&&!L.m&&SONGS[cfg.song]||SONGS[L.song]); // 曲を通す練習では、その曲に固定
const secAt=b=>S.form&&S.form.findLast(f=>b>=f[1]*4-.01)||S.form?.[0];
function pump(){
 const lim=clock()+.16*bpm/60;if(lim<=next)return;const a=next;next=lim;
 const each=(len,list,f)=>{if(!(lim>from))return;for(let n=Math.max(0,Math.floor(a/len)-0);n*len<lim;n++)for(const e of list){const b=n*len+(e.b??e[0]);if(b>=a&&b<lim&&b>=from)f(e,b,n)}};
 for(let c=Math.ceil(a-1e-9);c<lim;c++){if(c<from)one(bank.extra[c===from-4||S.M===3&&c===from-3?'hi':'lo'],at(c),.9,G.click);else if(cfg.click)one(bank.extra[c%S.M?'lo':'hi'],at(c),c%S.M?.4:.65,G.click)}
 each(S.len,S.ev,(e,b,n)=>{if(live(e,n))hit(e.p,at(b),e.v,e.p==='kick'?G.kick:G.drum,e)});
 const s=song();if(s&&cfg.music>0){
  const sw=b=>{if(!S.swing)return b;const i=Math.floor(b),x=b-i;return i+(x<.5?x*4/3:2/3+(x-.5)*2/3)}; // 3連のリズムでは、伴奏もはねる
  const play=(k,e,b)=>noteOn(s,k,at(sw(b)),e[1],e[2]*60/bpm,e[3]),ks=s.order.slice(0,cfg.song&&!L.m?9:L.lay);
  if(S.once)s.order.forEach((k,i)=>each(s.beats,s.ins[k],(e,b)=>{const c=secAt(b);if(i<c[2]&&b<S.len-3.99)play(k,e,b)}));
  else if(!S.short)ks.forEach(k=>each(s.beats,s.ins[k],(e,b)=>play(k,e,b)));
  // 3小節の練習では、曲の1・2・4小節目を使う。フィルのあと、曲も頭へ自然に戻る
  else for(let n=Math.max(0,Math.floor(a/12));n*12<lim;n++){const o=n%Math.ceil(s.beats/16)*16;for(const k of ks)for(const e of s.ins[k]){let q=e[0]-o;if(q<0||q>=16||q>=8&&q<12)continue;if(q>=12)q-=4;const b=n*12+q;if(b>=a&&b<lim)play(k,e,b)}}}
 if(cfg.ramp){const n=Math.floor(clock()/16);if(n>lastRamp){lastRamp=n;if(bpm<200)setBpm(bpm+2)}}
}
let lastRamp=0;
const songBanks=s=>s.order.map(k=>load(s.spec[k].file||k));
async function start(){
 if(on||busy)return;busy=true;closeSheet();const pb=$('play');pb.style.opacity=.5;
 try{await audio();if(!SONGS)await songsReady;const s=song();if(L.free)S.M=s?.mt||4;await Promise.all([drums(),...(s?songBanks(s):[])]);
  hush();from=0;b0=L.free?0:S.M===3?-3:-4;t0=AC.currentTime+.12;next=b0;lastRamp=0;judged.clear();stat={n:0,ok:0,loop:0};best=null;on=true;drawnTo=b0;secNow='';vol();timer=setInterval(pump,25);pump();lock();
 }catch(e){tell('音を読み込めなかったよ。通信を確かめて、もう一度押してね','#ff9a7a',4000)}
 busy=false;pb.style.opacity='';playIcon();
}
// 4小節戻る：今の4小節の頭へ。頭のすぐ近くなら、その前の4小節へ。「1・2・3・4」と数えてから始まる
function back4(){if(!on||!S.once)return;const b=Math.max(now(),from);let c=Math.floor(b/16)*16;if(b-c<2.5)c-=16;from=Math.max(0,c);hush();rings={};b0=from-4;t0=AC.currentTime+.12;next=b0;lastRamp=0;drawnTo=b0;for(const k of judged.keys())if(S.ev[k].b>=from)judged.delete(k);pump()}
function stop(){if(!on)return;on=false;clearInterval(timer);hush();pos=0;$('count').style.opacity=0;rings={};playIcon();if(S.once)title();try{wake&&wake.release()}catch{}wake=null}
let wake=null;async function lock(){try{wake=await navigator.wakeLock.request('screen')}catch{}}
function playIcon(){$('play').innerHTML=on?'<svg width="20" height="20"><rect x="3" y="3" width="14" height="14" rx="2.5" fill="#3b1c06"/></svg>':'<svg width="22" height="22"><path d="M6 3.500v15l13-7.500z" fill="#3b1c06" stroke="#3b1c06" stroke-width="2" stroke-linejoin="round"/></svg>';$('play').setAttribute('aria-label',on?'止める':'始める')}
function setBpm(v,keep=true){v=Math.round(Math.max(30,Math.min(220,v)));if(on){const c=clock();t0=AC.currentTime;b0=c}bpm=v;$('bpm').firstChild.data=v;if(keep&&!L.free){bpms[L.id]=v;store.set('bpms',bpms)}}

/* ---------- 叩く ---------- */
const labels={};
function strike(p,which){
 audio().then(drums).then(()=>hit(p,AC.currentTime,.9,p==='kick'?G.tapkick:G.tap,{open:p==='hat'&&near('hat')?.open,rim:p==='snare'&&near('snare')?.rim})).catch(()=>{});
 const t=performance.now();flash[which||p]={t,own:true};
 if(cfg.names&&(!on||L.free)&&p!=='pedal')labels[which||p]={t,n:TERMS[PART_TERM[p]].n.replace('シンバル','').replace('スネアドラム','スネア')};
 if(on&&!L.free)judge(p);
}
function cand(p){const b=now(),win=Math.min(.19*bpm/60,.42);let m=null;if(b<from-.3)return null;
 for(let n=Math.max(0,Math.floor((b-win)/S.len));n*S.len<b+win;n++)for(const e of S.ev){if(e.p!==p||!live(e,n)||n*S.len+e.b<from)continue;const d=b-(n*S.len+e.b),id=n*1000+e.i;if(Math.abs(d)<=win&&!judged.has(id)&&(!m||Math.abs(d)<Math.abs(m.d)))m={d,e,id}}return m}
const near=p=>on?cand(p)?.e:null;
function judge(p){const m=cand(p);if(!m)return;const ms=m.d*60000/bpm;judged.set(m.id,ms);const a=Math.abs(ms);stat.ok+=a<90?1:0;
 a<50?tell('ぴったり','#8ff0b4'):ms<0?tell(a<100?'少し早い':'早い','#8cc8ff'):tell(a<100?'少し遅い':'遅い','#ffb27a')}
let tellT=0,secNow='';function tell(s,c,ms=650){const j=$('judge');j.textContent=s;j.style.color=c;j.style.opacity=1;clearTimeout(tellT);tellT=setTimeout(()=>j.style.opacity=0,ms)}
function loopEnd(n){ // ひと回りごとに、合った数を出す。8割合えば「できた」
 const tot=S.ev.filter(e=>live(e,n)&&e.p!=='pedal').length;let ok=0,any=0;for(const e of S.ev){if(e.p==='pedal')continue;const v=judged.get(n*1000+e.i);if(v!==undefined){any++;if(Math.abs(v)<90)ok++}}
 if(any<3)return;const r=ok/tot;if(r>=.8&&!done[L.id]){done[L.id]=1;store.set('done',done);title();tell(`${tot}回中${ok}回 合った。できた！`,'#8ff0b4',2400)}else tell(`${tot}回中${ok}回 合った`,'#ffe3a8',1800)}

/* ---------- 描く：譜面 ---------- */
const fit=(cv)=>{const r=cv.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);cv.width=Math.max(1,Math.round(r.width*d));cv.height=Math.max(1,Math.round(r.height*d));return{w:r.width,h:r.height,d,x:cv.getContext('2d')}};
let A=fit($('sc')),K=fit($('kc')),kitDirty=true,drawnTo=-4;const tiles=new Map();
new ResizeObserver(()=>{A=fit($('sc'));tiles.clear()}).observe($('score'));new ResizeObserver(()=>{K=fit($('kc'));kitDirty=true;kitBg=null}).observe($('kit'));
const FONT='-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif';
const geo=()=>{const say=A.h>140?19:0,rh=(A.h-say)/S.rows.length,lab=A.w>560?104:Math.min(50,rh+14),x0=lab+30,min=Math.min(...S.ev.map(e=>e.gap)),view=A.w>560?(min<.2?5:min<.3?6:8):(min<.2?2.9:min<.3?3.5:4.2),u=(A.w-x0-14)/view,cap=Math.min(rh*.86,A.w>560?60:46,S.ev.some(e=>e.acc)?rh-26:99);return{say,rh,lab,x0,u,size:Math.min(cap,u*.47),at:e=>Math.round(Math.max(16,Math.min(cap,u*e.gap*.95)))}};
function tile(p,size,h,acc,small,open,strong,flam){
 const key=[p,size|0,h,acc,small,open,strong,flam,cfg.letter].join();let t=tiles.get(key);if(t)return t;const d=A.d,pad=10,c=document.createElement('canvas'),W=(size+pad*2)*d;c.width=c.height=W;const g=c.getContext('2d');g.scale(d,d);g.translate(pad+size/2,pad+size/2);
 const s=size*(small?.74:1),col=PARTS[p].c;g.beginPath();g.roundRect(-s/2,-s/2,s,s,s*.27);g.fillStyle=col;g.globalAlpha=small?.72:.95;g.fill();g.globalAlpha=1;if(PARTS[p].e!==col){g.lineWidth=1.8;g.strokeStyle=PARTS[p].e;g.stroke()}if(strong){g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}
 const im=img[ICON(p)];if(im.complete&&im.naturalWidth)g.drawImage(im,-s*.43,-s*.43,s*.86,s*.86);
 if(flam){const z=Math.max(9,s*.34),x=-s/2-z*.55,y=-s/2-1;g.beginPath();g.roundRect(x,y,z,z,z*.3);g.fillStyle=col;g.fill();g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke()}
 if(open){g.beginPath();g.arc(-s*.22,-s*.22,s*.2,0,7);g.fillStyle='#2a1600';g.fill();g.lineWidth=Math.max(2,s*.07);g.strokeStyle='#fff';g.beginPath();g.arc(-s*.22,-s*.22,s*.115,0,7);g.stroke()}
 if(acc){g.strokeStyle='#fff';g.lineWidth=2.4;g.lineCap=g.lineJoin='round';const y=-size/2-5;g.beginPath();g.moveTo(-5,y-3.5);g.lineTo(5,y);g.lineTo(-5,y+3.5);g.stroke()}
 if(h){g.textAlign='center';g.textBaseline='middle';
  if(s<30){g.font=`800 ${s*.74}px ${FONT}`;g.lineJoin='round';g.lineWidth=3.5;g.strokeStyle='#170c08';g.strokeText(h,0,1);g.fillStyle='#fff';g.fillText(h,0,1)}
  else{const r=s*.27,q=s/2-r-1;g.beginPath();g.arc(q,q,r,0,7);g.fillStyle='#170c08';g.fill();g.lineWidth=1.2;g.strokeStyle=col;g.stroke();g.fillStyle='#fff';g.font=`800 ${r*1.35}px ${FONT}`;g.fillText(h,q,q+.5)}}
 t={c,o:pad+size/2};tiles.set(key,t);return t;
}
const sayAt=new Map();
function sayMap(){sayAt.clear();const rank=['crash','snare','kick','floor','t1','t2','ride','hat'];const by={};for(const e of S.ev)if(e.p!=='pedal'&&e.only!=='loop')(by[e.b]??=[]).push(e);for(const b in by){const es=by[b],p=rank.find(r=>es.some(e=>e.p===r)),e=es.find(e=>e.p===p),q=es[0].fill&&S.ev.some(f=>f!==e&&f.b!=b&&Math.abs(f.b-b)<.4);sayAt.set(+b,e.rim?'カッ':e.soft&&p==='snare'?(e.h==='L'?'カ':'タ'):p==='hat'&&e.open?'チー':q?(p==='kick'?'ド':p==='snare'?(e.h==='L'?'カ':'タ'):p==='hat'?(e.h==='L'?'チ':'キ'):(e.h==='L'?'コ':'ト')):PARTS[p].say)}
 if(L.fill&&L.y){const w=L.y.split('・')[0].replace(/（.*?）|ウッ|…| /g,'').match(/[ァ-ヶ][ャュョ]?[ンッー]*/g)||[],at=[...new Set(L.fill.map(e=>e[0]))].sort((a,b)=>a-b),o=(S.bars.length-1)*4;if(w.length===at.length)at.forEach((q,i)=>{for(const k of sayAt.keys())if(Math.abs(k-o-q/4)<1e-6)sayAt.set(k,w[i])})}}
function drawScore(b){
 const{x:g,w,h,d}=A,q=geo();g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);const X=t=>q.x0+(t-b)*q.u,last=b+(w-q.x0)/q.u+.5,first=b-.7;
 S.rows.forEach((p,i)=>{g.fillStyle=PARTS[p].e;g.globalAlpha=p==='crash'||p==='floor'?.07:.1;g.fillRect(0,i*q.rh+1,w,q.rh-2);g.globalAlpha=1});
 const loops=[];for(let n=Math.max(0,Math.floor(first/S.len));n*S.len<last;n++)loops.push(n);
 for(const n of loops)for(const[s,e]of S.spans){const xa=X(n*S.len+s)-q.size*.55,xb=X(n*S.len+e)-q.size*.55;if(xb<q.lab||xa>w)continue;const l=Math.max(q.lab,xa);g.fillStyle='#ffc15a';g.globalAlpha=.15;g.beginPath();g.roundRect(l,0,xb-l,h-q.say,10);g.fill();g.globalAlpha=1;g.font=`700 11px ${FONT}`;g.textAlign='left';g.textBaseline='top';g.fillStyle='#ffd489';if(xb-l>62){g.fillText('フィルイン',l+7,4);g.fillRect(l+7,17,55,1)}}
 for(let t=Math.ceil(first);t<last;t++){const x=X(t);if(x<q.lab)continue;g.fillStyle='#fff';g.globalAlpha=((t%S.M)+S.M)%S.M===0?.36:.12;g.fillRect(x-.5,0,1,h-q.say);g.globalAlpha=1}
 if(b>-4&&b<0&&on){}
 g.save();g.beginPath();g.rect(q.lab,0,w,h);g.clip();
 if(q.say){g.font=`600 11.5px ${FONT}`;g.textAlign='center';g.textBaseline='middle';for(const n of loops)for(const[t,s]of sayAt){const x=X(n*S.len+t);if(x<q.lab-20||x>w+20)continue;const p=Math.abs(n*S.len+t-b)<.12;g.fillStyle=p?'#fff':'#e7cfa8';g.globalAlpha=x<q.x0-6?.35:1;g.fillText(s.length>2&&q.u<56?s.slice(0,2):s,x,h-q.say/2-1)}g.globalAlpha=1}
 g.restore();
 // 叩く線
 const gr=g.createLinearGradient(q.x0-14,0,q.x0+14,0);gr.addColorStop(0,'#ffb84d00');gr.addColorStop(.5,'#ffb84d66');gr.addColorStop(1,'#ffb84d00');g.fillStyle=gr;g.fillRect(q.x0-14,0,28,h-q.say);g.fillStyle='#ffe3a8';g.fillRect(q.x0-1.5,0,3,h-q.say);
 g.save();g.beginPath();g.rect(q.lab,0,w,h);g.clip();
 for(const n of loops)for(const e of S.ev){if(!live(e,n))continue;const t=n*S.len+e.b,x=X(t);if(x<q.lab-q.size||x>w+q.size)continue;const row=S.rows.indexOf(e.p),y=row*q.rh+q.rh/2,small=e.soft||!e.acc&&e.v<.5&&e.p==='hat',T=tile(e.p,q.at(e),e.rim?'×':e.fill||e.show||e.p==='crash'?handOf(e.h):'',e.acc,small,e.open,e.strong,e.flam);
  const past=t-b,j=judged.get(n*1000+e.i);let sc=1,al=1;if(past<0){al=Math.max(0,1+past*2.2)*(j!==undefined?1:.8);sc=1-past*.5*(j!==undefined?1:0)}else if(past<.12&&on)sc=1.12;if(al<=0)continue;
  const W=T.c.width/A.d*sc;g.globalAlpha=al;g.drawImage(T.c,x-T.o*sc,y-T.o*sc,W,W)}
 g.restore();g.globalAlpha=1;
 S.rows.forEach((p,i)=>{const y=i*q.rh+q.rh/2,s=Math.min(q.rh*.86,q.lab>60?30:q.lab-12,38);g.fillStyle='#120b09';g.fillRect(0,i*q.rh+1,q.lab,q.rh-2);g.fillStyle=PARTS[p].e;g.globalAlpha=.16;g.fillRect(0,i*q.rh+1,q.lab,q.rh-2);g.globalAlpha=1;g.fillRect(0,i*q.rh+1,4,q.rh-2);const im=img[ICON(p)];if(im.complete&&im.naturalWidth)g.drawImage(im,8,y-s/2,s,s);if(p==='pedal'&&q.lab<=60){g.font=`800 12px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#120b09';g.strokeText('左足',8+s/2,y+s*.32);g.fillStyle='#fff';g.fillText('左足',8+s/2,y+s*.32)}
  if(q.lab>60){g.font=`600 11px ${FONT}`;g.textAlign='left';g.textBaseline='middle';g.fillStyle='#f6ecdb';const nm=p==='pedal'?'左足ペダル':TERMS[PART_TERM[p]].n.replace('シンバル','').replace('ドラム',p==='snare'?'':'ドラム');g.fillText(nm,12+s,y)}});
}

/* ---------- 描く：ドラムセット ---------- */
const LT=950;let kitBg=null,kt={x:0,y:0,s:1};
function kitFit(){const A_=Object.values(KIT_POLY).flat(),X=A_.map(a=>a[0]),Y=A_.map(a=>a[1]),BB=[Math.min(...X)-.012,Math.min(...Y)-.02,Math.max(...X)+.012,Math.max(...Y)+.035],iw=1560,ih=1200,s=Math.min(K.w/((BB[2]-BB[0])*iw),K.h/((BB[3]-BB[1])*ih));kt={s,x:K.w/2-(BB[0]+BB[2])/2*iw*s,y:K.h/2-(BB[1]+BB[3])/2*ih*s,w:iw*s,h:ih*s}}
function poly(g,p,z=1){const P=KIT_POLY[p];let cx=0,cy=0;for(const[a,b]of P){cx+=a;cy+=b}cx/=P.length;cy/=P.length;g.beginPath();for(const[a,b]of P)g.lineTo(kt.x+(cx+(a-cx)*z)*kt.w,kt.y+(cy+(b-cy)*z)*kt.h);g.closePath();return[kt.x+cx*kt.w,kt.y+cy*kt.h]}
function drawKit(b,T){
 const{x:g,w,h,d}=K;if(!w||!h)return;
 if(!kitBg&&img.kit.complete&&img.kit.naturalWidth){kitFit();kitBg=document.createElement('canvas');kitBg.width=Math.round(w*d);kitBg.height=Math.round(h*d);const k=kitBg.getContext('2d');k.scale(d,d);k.fillStyle='#120b09';k.fillRect(0,0,w,h);k.imageSmoothingQuality='high';k.drawImage(img.kit,kt.x,kt.y,kt.w,kt.h);
  for(const[x1,y1,x2,y2,W,H,X,Y]of[[kt.x,0,kt.x+46,0,46,h,kt.x,0],[kt.x+kt.w,0,kt.x+kt.w-46,0,46,h,kt.x+kt.w-46,0],[0,kt.y,0,kt.y+34,w,34,0,kt.y],[0,kt.y+kt.h,0,kt.y+kt.h-34,w,34,0,kt.y+kt.h-34]]){const q=k.createLinearGradient(x1,y1,x2,y2);q.addColorStop(0,'#120b09');q.addColorStop(1,'#120b0900');k.fillStyle=q;k.fillRect(X,Y,W,H)}
  k.fillStyle='#120b09';if(kt.x>0){k.fillRect(0,0,kt.x+1,h);k.fillRect(kt.x+kt.w-1,0,w,h)}if(kt.y>0){k.fillRect(0,0,w,kt.y+1);k.fillRect(0,kt.y+kt.h-1,w,h)}kitDirty=true}
 const act=Object.values(flash).some(f=>T-f.t<420)||Object.values(labels).some(f=>T-f.t<LT+60)||on;if(!act&&!kitDirty)return;kitDirty=act;
 g.setTransform(1,0,0,1,0,0);if(kitBg)g.drawImage(kitBg,0,0);else{g.fillStyle='#120b09';g.fillRect(0,0,K.x.canvas.width,K.x.canvas.height)}g.setTransform(d,0,0,d,0,0);
 for(const p in KIT_POLY){const f=flash[p],src=p==='crash2'?'crash':p,a=f?1-(T-f.t)/(f.own?300:240):0;if(a>0){g.save();poly(g,p);g.globalCompositeOperation='screen';g.globalAlpha=a*.85;g.fillStyle=PARTS[src].e;g.shadowColor=PARTS[src].e;g.shadowBlur=26;g.fill();g.restore();if(f.own){poly(g,p,1+.1*(1-a));g.globalAlpha=a;g.lineWidth=3;g.strokeStyle='#fff';g.stroke();g.globalAlpha=1}}}
 if(on)for(const p in rings){const r=rings[p],k=p==='crash2'?'crash':p;if(p==='pedal')continue;const z=1+r*.95;poly(g,p,z);g.globalAlpha=Math.min(1,(1-r)*1.6);g.lineWidth=3.5;g.strokeStyle='#0008';g.stroke();g.lineWidth=2.6;g.strokeStyle=PARTS[k].e;g.stroke();g.globalAlpha=1}
 // 叩いた太鼓の名前
 for(const k in labels){const q=labels[k],a=(T-q.t)/LT;if(a>=1){delete labels[k];continue}const P=KIT_POLY[k],cx=kt.x+P.reduce((s,a)=>s+a[0],0)/P.length*kt.w,cy=kt.y+P.reduce((s,a)=>s+a[1],0)/P.length*kt.h;g.font=`700 13px ${FONT}`;const tw=g.measureText(q.n).width+18,x=Math.max(tw/2+4,Math.min(w-tw/2-4,cx)),y=Math.max(16,cy);g.globalAlpha=Math.min(1,(1-a)*3);g.beginPath();g.roundRect(x-tw/2,y-13,tw,26,13);g.fillStyle='#120b09e6';g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(q.n,x,y+.5);g.globalAlpha=1}
}
const pedals={pedal:$('pL'),kick:$('pR')};
function drawPed(T){for(const p in pedals){const el=pedals[p],f=flash[p],a=f?Math.max(0,1-(T-f.t)/260):0,[i,e]=el.children;i.style.opacity=a*.75;const r=on?rings[p]:undefined;if(r===undefined)e.style.opacity=0;else{e.style.opacity=Math.min(1,(1-r)*1.4);e.style.transform=`scale(${(1-r).toFixed(3)})`}}}
function frame(T){
 requestAnimationFrame(frame);const b=now();
 if(on){
  rings={};const span=Math.min(1,bpm/60*.75);
  for(let n=Math.max(0,Math.floor(b/S.len));n*S.len<b+span;n++)for(const e of S.ev){if(!live(e,n))continue;const dt=n*S.len+e.b-b;if(n*S.len+e.b>=from&&dt>=0&&dt<span&&!(rings[place(e)]<dt/span))rings[place(e)]=dt/span}
  if(b>drawnTo){for(let n=Math.max(0,Math.floor(drawnTo/S.len));n*S.len<=b;n++)for(const e of S.ev){const t=n*S.len+e.b;if(t>=from&&t>drawnTo&&t<=b&&live(e,n)){const k=place(e);if(!(flash[k]?.own&&T-flash[k].t<180))flash[k]={t:T}}}
   const n=Math.floor((b-.5)/S.len);if(n>stat.loop){loopEnd(stat.loop);if(S.once){stop();title();drawnTo=b;return}for(const k of judged.keys())if(k<(n-1)*1000)judged.delete(k);stat.loop=n}drawnTo=b}
  if(S.once){const q=secAt(b)[0];if(q!==secNow)$('title').querySelector('small').textContent=secNow=q}
  const c=$('count');const C=S.M===3?3:4,z=b-from;if(z<0&&z>-C-.02&&!L.free){c.textContent=Math.min(C,Math.floor(z+C+.02)+1);c.style.opacity=.85*(1-((b%1)+1)%1*.6)}else c.style.opacity=0;
 }
 if(!L.free&&A.w>1&&A.h>1)drawScore(on?Math.max(b,-4):0);drawKit(b,T);drawPed(T);
}

/* ---------- タップ ---------- */
function inPoly(x,y,P,m){let cx=0,cy=0;for(const[a,b]of P){cx+=a;cy+=b}cx/=P.length;cy/=P.length;let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=[cx+(P[i][0]-cx)*m,cy+(P[i][1]-cy)*m],[xj,yj]=[cx+(P[j][0]-cx)*m,cy+(P[j][1]-cy)*m];if(yi>y!==yj>y&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
// 太鼓の外を押しても、縁までの距離がいちばん近い太鼓が鳴る
function nearest(x,y){let best=null,bd=1e9;for(const p of['snare','floor','hat','t1','t2','crash','crash2','ride','kick']){const P=KIT_POLY[p];if(inPoly(x,y,P,1))return p;let d=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const ax=P[j][0]*kt.w,ay=P[j][1]*kt.h,bx=P[i][0]*kt.w-ax,by=P[i][1]*kt.h-ay,px=x*kt.w-ax,py=y*kt.h-ay,t=Math.max(0,Math.min(1,(px*bx+py*by)/(bx*bx+by*by)));d=Math.min(d,Math.hypot(px-t*bx,py-t*by))}if(p==='kick')d+=14;if(d<bd){bd=d;best=p}}return best}
const holds=new Map();
$('kc').addEventListener('pointerdown',e=>{e.preventDefault();const r=$('kc').getBoundingClientRect(),p=nearest((e.clientX-r.left-kt.x)/kt.w,(e.clientY-r.top-kt.y)/kt.h),part=p==='crash2'?'crash':p;strike(part,p);if(!on)holds.set(e.pointerId,setTimeout(()=>{if(!on)term(PART_TERM[part])},550))});
for(const n of['pointerup','pointercancel','pointerleave'])addEventListener(n,e=>{clearTimeout(holds.get(e.pointerId));holds.delete(e.pointerId)},true);
for(const[id,p]of[['pL','pedal'],['pR','kick']]){$(id).addEventListener('pointerdown',e=>{e.preventDefault();strike(p)});$(id).addEventListener('click',e=>{if(e.detail===0)strike(p)})}
for(const id of['kit','ped','score'])$(id).addEventListener('touchstart',e=>{e.preventDefault()},{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('dblclick',e=>e.preventDefault());
$('sc').addEventListener('pointerdown',e=>{const r=$('sc').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,q=geo();if(y>A.h-q.say)return;if(x<q.lab)return term(PART_TERM[S.rows[Math.min(S.rows.length-1,Math.floor(y/q.rh))]]);
 const b=now()+(x-q.x0)/q.u;if(y<26&&S.spans.some(([s,n])=>{const m=((b%S.len)+S.len)%S.len;return m>=s-.3&&m<n}))term('fill')});
const KEY={a:'hat',s:'snare',d:'t1',f:'t2',j:'floor',k:'ride',q:'crash',' ':'kick',z:'pedal'};
addEventListener('keydown',e=>{if(e.key==='Escape')return closeSheet();if(e.repeat||!$('sheet').hidden||e.target.matches('input,select'))return;if(e.key==='Enter'&&e.target===document.body)return on?stop():start();if(KEY[e.key]){e.preventDefault();strike(KEY[e.key],e.key==='q'?'crash2':undefined)}});
const mark=k=>{if(!seen[k]){seen[k]=1;store.set('seen',seen)}};

/* ---------- 下から出る紙 ---------- */
let back=null,demoT=[];
const rich=s=>s.replace(/\[\[(\w+)(?:\|([^\]]+))?\]\]/g,(_,k,n)=>`<button class="tm" data-t="${k}">${n||TERMS[k].n}</button>`);
function sheet(html){stop();pvRun++;demoStop();$('box').innerHTML=html;$('sheet').hidden=false;$('box').scrollTop=0;for(const b of $('box').querySelectorAll('[data-t]')){const cur=back;b.onclick=()=>term(b.dataset.t,here)}for(const b of $('box').querySelectorAll('[data-x]'))b.onclick=closeSheet}
let here=null;
function closeSheet(){pvRun++;demoStop();vol();$('sheet').hidden=true;here=null}
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet'))closeSheet()});
const head=(t,s='',x='閉じる')=>`<div class="hd"><h2>${t}${s?`<small>${s}</small>`:''}</h2><button class="x" data-x>${x}</button></div>`;
function term(k,from){const t=TERMS[k];mark(k);const me=()=>term(k,from);
 sheet(`<div class="hd">${t.part?`<img class="ic" src="a/${t.part}.webp?v=3" alt="">`:''}<h2>${t.n}<small>${t.e||CATS[t.c]}</small></h2><button class="x" ${from?'id="bk"':'data-x'}>${from?'戻る':'閉じる'}</button></div><p style="font-size:16px;font-weight:600">${t.s}</p><p>${t.l}</p><h3>こんなふうに使う</h3><p>${t.ex}</p>${t.demo?'<button class="big" id="dm">音を聴く</button>':''}<button class="big sub" id="all">用語集を開く</button>`);
 here=me;if(from)$('bk').onclick=from;if(t.demo)$('dm').onclick=()=>demo(t.demo,$('dm'));$('all').onclick=()=>book();
}
function book(){sheet(head('用語集','点線の付いた言葉は、どこでも押せば説明が出るよ')+CATS.map((c,i)=>`<h3>${c}</h3>`+Object.entries(TERMS).filter(([,t])=>t.c===i).map(([k,t])=>`<div class="ls"><button data-t="${k}"><b>${t.n}</b>${seen[k]?'':'<span class="nw">まだ見ていない</span>'}<small>${t.s}</small></button></div>`).join('')).join(''));here=book;for(const b of $('box').querySelectorAll('[data-t]'))b.onclick=()=>{const y=$('box').scrollTop;term(b.dataset.t,()=>{book();$('box').scrollTop=y})}}
function demoStop(){demoT.forEach(clearTimeout);demoT=[];if(AC&&!on)hush()}
async function demo(d,btn){demoStop();btn.disabled=true;try{await audio();await drums()}catch{btn.disabled=false;return}btn.disabled=false;const t=AC.currentTime+.08,B=60/84,G_=G.all;
 if(d.p)return hit(d.p,t,.95,G_);if(d.count){for(let i=0;i<4;i++)one(bank.extra[i?'lo':'hi'],t+i*B,.8,G_);return}
 const s=build({bars:d.bars.length===1?[d.bars[0],d.bars[0]]:d.bars,fill:d.fill}),end=d.crash?4:s.len;
 if(d.crash){hit('crash',t,.95,G_);hit('kick',t,.95,G_);return}
 for(const e of s.ev){if(e.only==='loop'||e.b>=end)continue;let b=e.b;if(d.swing&&b%1===.5)b+=1/6;hit2(e.p,t+b*B,e.v,e)}
 if(d.fill){hit2('crash',t+s.len*B,.9);hit2('kick',t+s.len*B,.9)}
 if(d.ghost)for(const b of[.75,1.75,2.25,4.75,5.75,6.25])hit2('snare',t+b*B,.16);
 if(d.h16)for(let i=0;i<32;i++)hit2('hat',t+i*B/4,i%4?.45:.75);
 function hit2(p,at_,v,o){demoT.push(setTimeout(()=>hit(p,at_,v,G_,o),Math.max(0,(at_-AC.currentTime-.12)*1000)))}
}
function pattern(l){if(!l.fill&&!l.form&&l.bars.length===2)return l.bars.map((b,i)=>`<p style="margin:4px 0;font-size:12px;color:var(--dim)">${i+1}小節目</p>`+pattern({bars:[b],m:l.m})).join('');const b=l.bars[l.fill?3:0],f=l.fill,n=b.h.length,row=(nm,fn)=>`<span class="l">${nm}</span>`+Array.from({length:n},(_,i)=>{const r=fn(i);return`<span${r&&r.a?' class="a"':''}>${r?r.t||r:'　'}</span>`}).join('');
 if(!f)return`<div class="pt" style="--n:${n}">${row('数え方',i=>l.m===2?i+1:n===12?(i%3?'・':i/3+1):n===16?(i%4?i%2?'・':'と':i/4+1):i%2?'と':i/2+1)}${b.c?row('クラッシュ',i=>b.c[i]==='x'&&'●'):''}${b.r?row('ライド',i=>b.r[i]==='x'&&!(b.c&&b.c[i]==='x')&&'●'):''}${/[xXo]/.test(b.h)?row('ハイハット',i=>({X:{t:'●',a:1},x:'●',o:'○'})[b.h[i]]):''}${row('スネア',i=>({x:'●',g:'•',r:'×'})[b.s[i]])}${row('バスドラム',i=>b.k[i]==='x'&&'●')}${b.alt?row('手',i=>handOf(i%2?'L':'R')):''}</div>`+(/[gr]/.test(b.s)?`<p style="margin:4px 0;font-size:12px;color:var(--dim)">${/g/.test(b.s)?'• は小さく叩く':'× はスネアの縁を「カッ」'}</p>`:'');
 const cut=cutOf(f),all=[];for(let i=0;i<n&&i*16/n<cut-.01;i++){const at=i*16/n;const cr=b.c&&b.c[i]==='x';if(cr)all.push([at,'crash','']);else if(b.h[i]!=='.')all.push([at,'hat','',b.h[i]==='o'?'o':'']);if(b.s[i]!=='.')all.push([at,'snare','',b.s[i]==='g'?'g':'']);if(b.k[i]==='x')all.push([at,'kick',''])}all.push(...f);
 return`<div class="gr">${['crash','hat','t1','t2','snare','floor','kick'].filter(p=>all.some(e=>e[1]===p)).map(p=>`<span>${TERMS[PART_TERM[p]].n.replace('スネアドラム','スネア').replace('シンバル','')}</span>${strip(all.filter(e=>e[1]===p),f)}`).join('')}<span>数え方</span><div class="nm">${[1,2,3,4].map(i=>`<i>${i}</i>`).join('')}</div></div>`}
const songForm=l=>`<h3>曲の流れ（${l.bars.length}小節）</h3><p style="font-size:13.5px">${l.form.map(([n,a],i)=>`${n} ${(l.form[i+1]?l.form[i+1][1]:l.bars.length)-a}`).join('　→　')}</p><p style="font-size:12.5px;color:var(--dim)">4小節ごとと、場面の変わり目に[フィルイン]。最後はクラッシュで終わって、自動で止まる。もとの速さは ${l.org} BPM。リズムは、この伴奏に合わせて作ったアレンジ。</p>`.replace('[フィルイン]','フィルイン')+l.form.slice(0,3).map(([n,a])=>{const[x,y]=[l.bars[a],l.bars[a+1]];return`<h3>${n}${x===y?'':'・1小節目'}</h3>${pattern({bars:[x]})}${x===y?'':`<h3>${n}・2小節目</h3>${pattern({bars:[y]})}`}`}).join('');
const songOf=l=>l.so?`「${l.so}」${l.by}`:'';
// 1小節の帯。位置は16分の数。同時に叩く所は上下に分ける
function strip(list,all=list){const ps=[...new Set(all.map(e=>e[0]))].sort((a,b)=>a-b);return`<div class="stp">${list.map(([s,p,h,m])=>{const gap=Math.min(2,...ps.map(q=>Math.abs(q-s)).filter(x=>x>.01)),same=list.filter(e=>e[0]===s),k=same.findIndex(e=>e[1]===p),n=same.length;return`<i class="${m==='a'?'a':m==='g'?'g':m==='f'?'f':''}" style="left:${s/16*100}%;width:calc(${Math.min(1.25,gap)/16*100}% - 1.5px);background:${PARTS[p].c};color:${PARTS[p].t};${PARTS[p].e!==PARTS[p].c?`border:1.5px solid ${PARTS[p].e};`:''}top:${k*100/n}%;height:calc(${100/n}% - ${n>1?1:0}px);${n>1?'font-size:8px;line-height:11px':''}">${m==='o'?'○':handOf(h)}</i>`}).join('')}</div>`}
function freeInfo(){sheet(head('フリー',song()?.name)+`<p>曲だけが流れるから、好きなように叩いてね。お手本も採点もなし。</p><p>拍を見失いそうなら、設定でメトロノームを入れると楽だよ。止まっている時は、太鼓を長く押すと説明が出る。</p><div class="two"><button class="big sub" id="ot">曲を変える</button><button class="big" id="go">始める</button></div>`);here=freeInfo;$('ot').onclick=()=>menu('free');$('go').onclick=()=>{closeSheet();start()}}
function intro(from){if(L.free)return freeInfo();from=typeof from==='function'?from:null;const l=L,me=()=>intro(from);l.terms.forEach(k=>mark(k));
 sheet((from?head(l.t,l.ch).replace('data-x>閉じる','id="bk">戻る'):head(l.t,l.ch))+(l.k||l.so?`<p class="kp"><span class="kd k${l.k==='応用'?1:l.k==='定番'?0:2}">${l.k?l.k==='曲'?'曲に出てくる形':l.k:'この形の曲'}</span>${l.so?songOf(l)+(l.sv?`<small>元の曲は ${l.sv} BPM くらい</small>`:''):''}</p>`:'')+`<p>${rich(l.d)}</p>${l.fill?modeUI():''}${l.form?songForm(l):`<h3>${l.fill?'フィルの小節の形':'1小節の形'}</h3>${pattern(l)}${l.vary?'<p style="font-size:12.5px;color:var(--dim)">「通し」では、3小節目だけ足が少し変わる。よくある変化で作ったアレンジ。</p>':''}`}<h3>出てくる言葉</h3><p>${l.terms.map(k=>`<button class="tm" data-t="${k}" style="margin-right:14px">${TERMS[k].n}</button>`).join('')}</p><div class="two"><button class="big sub" id="ls">お手本を聴く</button><button class="big" id="go">練習する</button></div><button class="mk" id="mk" aria-pressed="${!!done[l.id]}"></button>`);here=me;const mk=()=>{const m=$('mk'),d=!!done[l.id];m.setAttribute('aria-pressed',d);m.innerHTML=d?'<span>✓</span>できた（押すと取り消し）':'<span></span>できたの印を付ける'};mk();$('mk').onclick=()=>{if(done[l.id])delete done[l.id];else done[l.id]=1;store.set('done',done);mk();title()};if(from)$('bk').onclick=from;modeOn(me);
 $('ls').onclick=()=>{const i=$('ls');i.textContent==='止める'?(pvRun++,demoStop(),i.textContent='お手本を聴く'):(preview(l,()=>{const i=$('ls');if(i)i.textContent='お手本を聴く'}),i.textContent='止める')};$('go').onclick=()=>{closeSheet();start()}}
async function preview(l,fin){demoStop();const run=++pvRun;await audio();await drums();if(run!==pvRun)return;const s=build(l),t=AC.currentTime+.1,B=60/(bpms[l.id]||l.bpm),from=l.form?l.form[2][1]*4-4:l.fill||l.fills?s.len-2*s.M:0,end=l.fill||l.fills?2*s.M+.1:8;for(let n=0;n<2;n++)for(const e of s.ev){if(!live(e,n))continue;const b=n*s.len+e.b-from;if(b<0||b>=end)continue;demoT.push(setTimeout(()=>hit(e.p,t+b*B,e.v,G.all,e),Math.max(0,(b*B-.1)*1000)))}
 demoT.push(setTimeout(fin,(end*B+.8)*1000))}
let pvRun=0;
async function songPreview(k,fin){demoStop();const run=++pvRun,s=SONGS[k];await audio();await Promise.all(songBanks(s));if(run!==pvRun)return;G.music.gain.setTargetAtTime(Math.max(.5,cfg.music),AC.currentTime,.01);pvBpm=s.bpm;const t=AC.currentTime+.1,B=60/s.bpm;for(const q of s.order)for(const e of s.ins[q])if(e[0]<16)noteOn(s,q,t+e[0]*B,e[1],e[2]*B,e[3]);pvBpm=0;demoT.push(setTimeout(fin,16.5*B*1000))}
// 試聴ボタン：もう一度押すと止まる。別の試聴を始めると、前のものは止まる
const IC={p:'<svg width="16" height="16"><path d="M4 2v12l10-6z" fill="currentColor"/></svg>',s:'<svg width="16" height="16"><rect x="3" y="3" width="10" height="10" rx="2" fill="currentColor"/></svg>'};
function listen(btns,run){let cur=null;const off=()=>{if(cur){cur.innerHTML=IC.p;cur.setAttribute('aria-pressed','false')}cur=null};for(const b of btns)b.onclick=()=>{const same=b===cur;off();demoStop();pvRun++;if(same)return;cur=b;b.innerHTML=IC.s;b.setAttribute('aria-pressed','true');run(b,()=>{if(cur===b)off()}).catch(off)}}
const modeUI=()=>`<div class="seg" role="group" aria-label="フィルの練習のしかた"><button data-m="1" aria-pressed="${cfg.short}"><b>2小節前から</b><small>リズム2＋フィル1</small></button><button data-m="0" aria-pressed="${!cfg.short}"><b>通し</b><small>リズム3＋フィル1</small></button></div>`;
const modeOn=again=>{for(const b of $('box').querySelectorAll('[data-m]'))b.onclick=()=>{cfg.short=b.dataset.m==='1';save();pick(L);const y=$('box').scrollTop;again();$('box').scrollTop=y}};
let fg=0,bg=L.ch;
// 選ぶ画面：リズム・フィルイン・曲・フリーの4つだけ。どれも「つぎはこれ」が先頭に来る
const TABS=[['beat','リズム','くり返して叩く、よくあるリズム'],['fill','フィルイン','リズムの切れ目に入れる、短いつなぎ'],['song','曲','1曲を最初から最後まで叩く'],['free','フリー','押すと曲が始まる。好きなように叩いてね']];
const tabOf=l=>l.free?'free':l.form?'song':l.fill?'fill':'beat';
function menu(tab){
 const again=()=>menu(tab),keep=f=>()=>{const y=$('box').scrollTop;f();$('box').scrollTop=y},by=i=>LESSONS.find(l=>l.id===i),all=LESSONS.filter(l=>tabOf(l)===tab),next=all.find(l=>!done[l.id]),tick=l=>done[l.id]?'<em>✓</em> ':'';
 const row=(l,sub,more='')=>`<div class="ls fr${l===L?' on':''}"><button data-l="${l.id}"><b>${tick(l)}${l.t}</b><small>${sub}</small>${more}</button><button class="rb" data-p="${l.id}" aria-label="${l.short||l.t}を聴く">${IC.p}</button></div>`,groups=(xs,key,f)=>{let c;return xs.map(x=>(key(x)!==c?`<h3>${c=key(x)}</h3>`:'')+f(x)).join('')};
 let body='';
 const chips=(xs,cur)=>`<div class="gs">${xs.map(([v,t,ls])=>`<button data-n="${v}" aria-pressed="${v===cur}">${t}<small>${ls.filter(l=>done[l.id]).length}/${ls.length}</small></button>`).join('')}</div>`;
 if(tab==='beat'){const cs=[...new Set(all.map(l=>l.ch))];if(!cs.includes(bg))bg=cs[0];body=chips(cs.map(c=>[c,c,all.filter(l=>l.ch===c)]),bg)+all.filter(l=>l.ch===bg).map(l=>row(l,(l.so?songOf(l)+'　':'')+`${bpms[l.id]||l.bpm} BPM`)).join('')}
 if(tab==='song')body=groups(all,l=>l.bpm<77?'ゆっくり':l.bpm<85?'ふつう':'少し速い',l=>row(l,`${SONGS?.[l.song]?.m||''}　${bpms[l.id]||l.bpm} BPM`));
 if(tab==='fill')body=chips(FGROUPS.map((t,i)=>[i,t,all.filter(l=>l.g===i)]),fg)+all.filter(l=>l.g===fg).map(l=>row(l,l.so?songOf(l):l.k,strip(l.fill))).join('')
  +`<p class="lg">${['snare','t1','t2','floor','kick','hat','crash'].map(p=>`<button data-t="${PART_TERM[p]}"><i style="background:${PARTS[p].c};box-shadow:0 0 0 1.5px ${PARTS[p].e}"></i>${TERMS[PART_TERM[p]].n}</button>`).join('')}</p>`;
 if(tab==='free')body=groups(Object.entries(SONGS||{}),([,s])=>s.g,([k,s])=>`<div class="ls fr${L.free&&L.song===k?' on':''}"><button data-f="${k}"><b>${s.name}</b><small>${s.m}　${s.bpm} BPM</small></button></div>`);
 sheet(`<div class="hd tb"><div class="tabs" role="tablist">${TABS.map(([k,n])=>`<button role="tab" data-tab="${k}" aria-selected="${k===tab}">${n}</button>`).join('')}</div><button class="x" data-x aria-label="閉じる">✕</button></div><p class="ds">${TABS.find(t=>t[0]===tab)[2]}${all.length?`<span>できた ${all.filter(l=>done[l.id]).length}/${all.length}</span>`:''}</p>`
  +(next?`<button class="nx" data-l="${next.id}"><small>つぎはこれ</small><b>${next.t}</b></button>`:'')+body);here=again;
 for(const b of $('box').querySelectorAll('[data-tab]'))b.onclick=()=>menu(b.dataset.tab);
 for(const b of $('box').querySelectorAll('[data-n]'))b.onclick=()=>{if(tab==='fill')fg=+b.dataset.n;else bg=b.dataset.n;keep(again)()};
 for(const b of $('box').querySelectorAll('[data-l]'))b.onclick=()=>{const y=$('box').scrollTop;pick(by(b.dataset.l));intro(()=>{menu(tab);$('box').scrollTop=y})};
 for(const b of $('box').querySelectorAll('[data-f]'))b.onclick=()=>{FREE.song=b.dataset.f;store.set('freeSong',FREE.song);pick(FREE);closeSheet();start()};
 listen($('box').querySelectorAll('[data-p]'),(b,fin)=>tab==='song'?songPreview(by(b.dataset.p).song,fin):preview(by(b.dataset.p),fin));
 if(tab==='song'||tab==='free')$('box').querySelector('.ls.on')?.scrollIntoView({block:'center'})}
function settings(){const rng=(k,n,s,a,b,st,f=v=>Math.round(v*100)+'%')=>`<div class="st"><span>${n}<small data-v="${k}">${s||f(cfg[k])}</small></span><input type="range" data-r="${k}" min="${a}" max="${b}" step="${st}" value="${cfg[k]}" aria-label="${n}"></div>`,chk=(k,n,s)=>`<label class="st"><span>${n}<small>${s}</small></span><input type="checkbox" data-k="${k}"${cfg[k]?' checked':''}></label>`,sel=(k,n,o,v)=>`<div class="st"><span>${n}</span><select data-s="${k}" aria-label="${n}">${o.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${b}</option>`).join('')}</select></div>`;
 sheet(head('設定')+'<button class="big sub" id="bk2" style="margin:0 0 10px">用語集を開く</button>'+sel('view','画面',[['all','ぜんぶ'],['nopedal','足のボタンなし'],['scoreonly','譜面だけ（セットの前用）']],cfg.view)+sel('letter','フィルインの手の印',[['lr','L・R'],['kana','ひ・み'],['none','なし']],cfg.letter)
 +sel('song','練習で流す伴奏',[['','おまかせ'],...Object.entries(SONGS||{}).filter(([,s])=>!s.mt).map(([k,s])=>[k,s.name])],cfg.song)
 +chk('names','太鼓の名前','止まっている時とフリーの時、叩くと名前が一瞬出る')
 +chk('ramp','だんだん速く','4小節ごとに2ずつ上がる')+chk('click','メトロノーム','拍に合わせて「コッ」と鳴る')
 +'<h3>音量</h3>'+rng('kick','バスドラムだけ','',.5,2,.05)+rng('music','曲','',0,1,.05)+rng('tap','自分で叩いた音','',0,1.3,.05)
 +'<h3>ずれの調整</h3>'+`<div class="st"><span>画面と判定を遅らせる<small>いま <b data-v="off">${cfg.off}</b> ミリ秒。ぴったり叩いても「遅い」と出る時は増やす。Bluetoothのイヤホンは150〜250くらい</small></span><input type="range" data-r="off" min="-60" max="400" step="5" value="${cfg.off}" aria-label="ずれの調整"></div>`);here=settings;$('bk2').onclick=book;
 for(const r of $('box').querySelectorAll('[data-r]'))r.oninput=()=>{const k=r.dataset.r;cfg[k]=+r.value;$('box').querySelector(`[data-v="${k}"]`).textContent=k==='off'?cfg[k]:Math.round(cfg[k]*100)+'%';save();vol()};
 for(const r of $('box').querySelectorAll('[data-k]'))r.onchange=()=>{cfg[r.dataset.k]=r.checked;save()};
 for(const r of $('box').querySelectorAll('[data-s]'))r.onchange=()=>{const k=r.dataset.s;cfg[k]=r.value;save();view();tiles.clear()}}
function tempo(){sheet(head('速さ','BPM')+`<div class="st"><span style="font-size:34px;font-weight:700" id="tv">${bpm}</span><input type="range" id="tr2" style="width:66%" min="30" max="180" value="${bpm}" aria-label="BPM"></div><div class="two"><button class="big sub" id="t0">${L.free?'もとの速さ':'この練習の目安'} ${L.free&&song()?song().bpm:L.bpm}</button><button class="big" data-x>決定</button>${L.form?`<button class="big sub" id="t9">もとの速さ ${L.org}</button>`:''}</div><p style="font-size:12.5px;color:var(--dim)">1ずつ変えるのは、外の − と ＋。長く押すと続けて変わる。まず余裕で叩ける速さまで下げて、崩れなくなったら上げていこう。</p>`);const f=v=>{setBpm(v);$('tv').textContent=bpm;$('tr2').value=bpm};$('tr2').oninput=()=>f(+$('tr2').value);$('t0').onclick=()=>f(L.free&&song()?song().bpm:L.bpm);if(L.form)$('t9').onclick=()=>f(L.org)}
const view=()=>{document.body.classList.toggle('nopedal',cfg.view==='nopedal');document.body.classList.toggle('scoreonly',cfg.view==='scoreonly'&&!L.free);document.body.classList.toggle('free',!!L.free);$(L.free?'kit':'score').append($('judge'))};
function title(){const[b,s]=$('title').querySelectorAll('b,small');b.innerHTML=(L.fill?L.t.split('・')[0]:L.t).replace('　','　<br>');$('title').classList.toggle('long',(L.fill?L.t.split('・')[0]:L.t).length>12);s.textContent=(done[L.id]?'✓ ':'')+L.ch+(S.short?'　2小節前から':'');if(L.free)s.textContent=song()?.name||'';for(const b of $('chips').children)b.setAttribute('aria-pressed',b.dataset.tab===tabOf(L))}
function pick(l){stop();L=l;if(l.fill)fg=l.g;S=build(l);if(l.free)S.M=SONGS?.[l.song]?.mt||4;document.body.classList.toggle('once',!!l.form);sayMap();tiles.clear();if(!l.free){store.set('last',l.id);prev=l}view();setBpm(l.free?(song()?song().bpm:l.bpm):bpms[l.id]||l.bpm,false);$('pL').classList.toggle('rest',!S.rows.includes('pedal'));$('pL').querySelector('small').textContent=S.rows.includes('pedal')?'ハイハットペダル':'踏んだままでOK';title()}

/* ---------- つなぐ ---------- */
$('title').onclick=()=>intro();for(const b of $('chips').children)b.onclick=()=>{if(b.dataset.tab==='fill'&&L.fill)fg=L.g;if(b.dataset.tab==='beat'&&tabOf(L)==='beat')bg=L.ch;menu(b.dataset.tab)};$('book').onclick=book;$('gear').onclick=settings;$('play').onclick=()=>on?stop():start();$('bpm').onclick=tempo;$('back').onclick=back4;
$('gv').value=cfg.drum;$('gv').oninput=()=>{cfg.drum=+$('gv').value;save();vol();guideUI()};$('gv').onchange=()=>$('gv').blur();const guideUI=()=>{$('guide').classList.toggle('off',!cfg.drum);$('gt').textContent=cfg.drum?'お手本':'お手本 なし'};
for(const[id,d]of[['dn',-1],['up',1]]){let t;const end=()=>{clearTimeout(t);t=0},go=()=>{setBpm(bpm+d);t=setTimeout(rep,420)},rep=()=>{setBpm(bpm+d);t=setTimeout(rep,70)};$(id).addEventListener('pointerdown',e=>{e.preventDefault();end();go()});for(const n of['pointerup','pointercancel','pointerleave'])$(id).addEventListener(n,end);$(id).addEventListener('click',e=>{if(e.detail===0)setBpm(bpm+d)})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});addEventListener('pagehide',stop);
const songsReady=fetch('songs.json?v=14').then(r=>r.json()).then(j=>{SONGS=j;title()}).catch(()=>{SONGS={}});
view();guideUI();playIcon();pick(L);requestAnimationFrame(frame);
setTimeout(()=>['kit','cymbals','extra'].forEach(k=>fetchBank(k).catch(()=>{})),300);
if(!store.get('hello',0)){store.set('hello',1);intro()}
})();
