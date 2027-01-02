// 曲（この坂のための自作）と、風・車輪・光の音。楽器の音は LOOP GARDEN のものを使う
const SND='../loop-garden/snd/';let C,out,music,lead,leadOn=false,stage='town',fx,rev,wind,wf,roll,rf,bank={},timer=0,next=0,bar=0,level=0,state='off',note=0;
const INS={grandpiano:{ring:2.4},celli:{hold:1,atk:.22,rel:.6},violins:{hold:1,atk:.28,rel:.7},upright:{ring:.5},glock:{ring:1.5},realflute:{hold:1,atk:.05,rel:.25},nylon:{ring:1.2}};
const load=async k=>{const j=await(await fetch(SND+k+'.json')).json(),o={};await Promise.all(Object.entries(j).map(async([n,b])=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));o[n]=await C.decodeAudioData(u.buffer)}));bank[k]=o};
export function unlock(){if(C)return C.resume();try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 C=new(window.AudioContext||window.webkitAudioContext)();out=C.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=3;out.connect(C.destination);music=C.createGain();music.gain.value=1.05;music.connect(out);lead=C.createGain();lead.gain.value=.12;lead.connect(music);fx=C.createGain();fx.gain.value=.8;fx.connect(out);
 const n=C.sampleRate*2.4|0,ir=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3.2}rev=C.createConvolver();rev.buffer=ir;const rg=C.createGain();rg.gain.value=.26;rev.connect(rg).connect(out);lead.connect(rev);
 const nb=C.createBuffer(1,C.sampleRate*3,C.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const mk=(type,f,q)=>{const s=C.createBufferSource();s.buffer=nb;s.loop=true;const fl=C.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(fx);s.start(0,Math.random()*2);return[g,fl]};
 [wind,wf]=mk('bandpass',500,.7);[roll,rf]=mk('lowpass',240,1.2);
 for(const k of Object.keys(INS).concat('kit','cymbals'))load(k).catch(()=>{});
 next=C.currentTime+.25;timer=setInterval(tick,40);return C.resume()}
function play(k,m,at,dur,v,pan=0,dst=null){const b=bank[k];if(!b)return;const q=INS[k],key=Object.keys(b).reduce((a,c)=>Math.abs(a-m)<=Math.abs(c-m)?a:c),r=2**((m-key)/12),s=C.createBufferSource(),g=C.createGain(),p=C.createStereoPanner?C.createStereoPanner():null;s.buffer=b[key];s.playbackRate.value=r;let end;g.gain.setValueAtTime(.0001,at);
 if(q.hold){s.loop=true;s.loopStart=1;s.loopEnd=Math.min(3.2,b[key].duration-.01);g.gain.linearRampToValueAtTime(v,at+q.atk);g.gain.setValueAtTime(v,at+Math.max(q.atk,dur-.05));g.gain.setTargetAtTime(.0001,at+Math.max(q.atk,dur-.05),q.rel/3);end=at+dur+q.rel}else{g.gain.linearRampToValueAtTime(v,at+.004);g.gain.setTargetAtTime(.0001,at+dur,q.ring/4);end=at+dur+q.ring}
 let o=s.connect(g);if(p){p.pan.value=pan;o=o.connect(p)}o.connect(dst||music);if(!dst)o.connect(rev);s.start(at);s.stop(end)}
const hit=(k,i,at,v,r=1)=>{const b=bank[k]&&bank[k][i];if(!b)return;const s=C.createBufferSource(),g=C.createGain();s.buffer=b;s.playbackRate.value=r;g.gain.value=v;s.connect(g).connect(music);g.connect(rev);s.start(at)};
// G A F#m Bm | Em A D D7 … 夕方の、前へ進む響き
const CH=[[43,[59,62,66,69]],[45,[57,61,64,69]],[42,[57,61,64,69]],[47,[59,62,66,69]],[40,[59,62,66,67]],[45,[57,62,64,69]],[38,[57,62,66,69]],[38,[57,60,66,69]]];
const MEL=[[[0,78],[1.5,76],[2,74],[3,71]],[[0,73],[1.5,74],[2,76]],[[0,76],[1,73],[2,69],[3.5,71]],[[0,74],[2,73],[3,71]],[[0,71],[1,74],[2,78],[3,79]],[[0,78],[1.5,76],[2.5,74]],[[0,74],[2,69],[3,73]],[[0,74],[2,78],[3,81]]];
// 牧草地：明るく、空へひらく響き。F C Dm Bb | F/A Gm Bb C
const CH2=[[41,[57,60,65,67]],[40,[55,60,64,67]],[38,[57,62,65,69]],[46,[58,62,65,69]],[45,[57,60,65,72]],[43,[58,62,65,70]],[46,[58,62,65,67]],[48,[55,60,64,67]]];
const MEL2=[[[0,72],[1,77],[1.5,79],[2,81],[3.5,79]],[[0,79],[1,76],[2,72],[3,74]],[[0,74],[.5,76],[1,77],[2,81],[3,84]],[[0,82],[1.5,81],[2,77],[3,74]],[[0,81],[1,84],[2,86],[3,84]],[[0,82],[1,79],[2,77],[2.5,79],[3,82]],[[0,81],[1,77],[2,74],[3,77]],[[0,79],[2,76],[3,79],[3.5,84]]];
const BPM=112,B=60/BPM;
function tick(){if(C.state!=='running')return;if(next<C.currentTime-.5)next=C.currentTime+.05;while(next<C.currentTime+.3){const t=next,i=bar%8,Md=stage==='meadow',[root,ch]=(Md?CH2:CH)[i],mel=(Md?MEL2:MEL)[i];if(state==='run')for(const[p,m]of mel){if(Md){const nx=mel[mel.findIndex(a=>a[0]===p)+1];play('realflute',m,t+p*B,((nx?nx[0]:4)-p)*B*.94,.34,.1,lead);play('glock',m,t+p*B,B,.09,-.2,lead)}else{play('violins',m,t+p*B,B*1.35,.2,-.1,lead);play('glock',m,t+p*B,B,.2,.25,lead)}}
  if(state==='title'){play('grandpiano',root+12,t,3.6*B,.2);[0,1,2,3].forEach(k=>play('grandpiano',ch[k]+(k===3?0:0),t+k*B,3*B,.15+.03*(k===3),(k-1.5)*.2));if(i%2===0)play('celli',root+12,t,7.8*B,.07)}
  else if(state==='run'){const L=level;const pat=[0,1,2,3,2,1,2,3];for(let k=0;k<8;k++)play(Md?'nylon':'grandpiano',ch[pat[k]]+(L>1&&k%4===3?12:0),t+k*B/2,B*.9,(k%4===0?.24:.16)*(Md?1.25:1)+(L>1?.03:0),(pat[k]-1.5)*.25);play('grandpiano',root,t,3.5*B,.26);
   if(L>0){play('upright',root,t,B*1.3,.5);play('upright',root,t+1.5*B,B*.4,.34);play('upright',root+(i%2?7:12),t+2*B,B*1.2,.42);play('upright',root+7,t+3.5*B,B*.4,.3);hit('kit',0,t,.4);hit('kit',0,t+2.5*B,.3);hit('kit',3,t+B*.5,.1);for(let k=0;k<8;k++)hit('kit',3,t+k*B/2,k%2?.09:.16);if(L>1){hit('kit',1,t+B,.26);hit('kit',1,t+3*B,.3)}}
   if(L>0)[0,1,2].forEach(k=>play('celli',ch[k]-(k?0:12),t,3.95*B,.06,(k-1)*.3));
   if(L>1){ch.slice(1).forEach((m,k)=>play('violins',m+12,t,3.95*B,.045+.012*L,(k-1)*.4));}
   if(L>2){if(i===0)hit('cymbals',0,t,.3)}}
  else if(state==='fly'){if(bar===0){hit('cymbals',0,t,.34);(Md?[34,46]:[31,43]).forEach(m=>play('celli',m+(Md?0:12),t,7.8*B,.11));(Md?[62,65,70,74,77]:[62,66,69,74,78]).forEach((m,k)=>play('violins',m,t,7.8*B,.075,(k-2)*.3));(Md?[65,70,74,77,81,86]:[67,71,74,78,81,86]).forEach((m,k)=>play('grandpiano',m,t+k*B/2,4*B,.2))}
   else if(bar===2){(Md?[41,53]:[38,50]).forEach(m=>play('celli',m,t,11*B,.1));(Md?[60,65,69,72]:[62,66,69,74]).forEach((m,k)=>play('violins',m,t,11*B,.07,(k-1.5)*.3));(Md?[53,60,65,69,72,77,81,84,89]:[50,57,62,66,69,74,78,81,86]).forEach((m,k)=>play('grandpiano',m,t+k*B*.5,5*B,.2-.008*k))}
   else if(bar>6&&bar%4===0)play('grandpiano',(Md?[72,77,69,76]:[74,78,69,73])[bar/4%4],t,4*B,.09)}
  next+=4*B;bar++}}
export const sound={
 set(s){if(!C||s===state)return;const f=C.currentTime;state=s;bar=0;if(s!=='title'||next>f+1)next=Math.min(next,f+(s==='run'?.5:.06))},
 level(l){level=l},
 ride(v,air,lean){if(!C)return;const t=C.currentTime,k=Math.min(1,v/28);wind.gain.setTargetAtTime(.02+.2*k*k+(air?.07:0),t,.15);wf.frequency.setTargetAtTime(320+1150*k+(air?300:0),t,.15);roll.gain.setTargetAtTime(air?0:.5*Math.min(1,v/9)*(.75+Math.abs(lean)*.5),t,air?.03:.05);rf.frequency.setTargetAtTime(120+v*11,t,.1)},
 quiet(){if(!C)return;const t=C.currentTime;wind.gain.setTargetAtTime(.015,t,.5);roll.gain.setTargetAtTime(0,t,.1)},
 // 風に乗っている間だけ、メロディが前に出る
 wind(on){if(!C||on===leadOn)return;leadOn=on;lead.gain.setTargetAtTime(on?(stage==='meadow'?3.4:2.4):.06,C.currentTime,on?.08:.3)},
 stage(k){stage=k},
 bloom(i){if(!C)return;const S=stage==='meadow'?[77,81,84,86,89]:[78,81,83,86,90],t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.frequency.value=440*2**((S[i%5]-69)/12);g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g);g.connect(fx);g.connect(rev);o.start(t);o.stop(t+.55)},
 land(v){if(!C)return;const t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(46,t+.14);g.gain.setValueAtTime(.5*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g).connect(fx);o.start(t);o.stop(t+.25)},
 whoosh(v=.3){if(!C)return;const t=C.currentTime,n=C.sampleRate*.45|0,b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(i/n*Math.PI)**2;const s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain();s.buffer=b;f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(500,t);f.frequency.exponentialRampToValueAtTime(2200,t+.2);f.frequency.exponentialRampToValueAtTime(500,t+.45);g.gain.value=v;s.connect(f).connect(g).connect(fx);s.start()},
 pause(){if(C)C.suspend()},resume(){if(C)C.resume()}
};
