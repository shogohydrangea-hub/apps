"use strict";
(()=>{
const REPO="shogohydrangea-hub/atelier-consultations",API="https://api.github.com/repos/"+REPO,VAULT="atelier-consult-vault-v1",FOLDS="atelier-consult-folds-v1";
const STATES=["相談中","決定待ち","合意","実装済","見送り"],DONE=["実装済","見送り"];
const $=id=>document.getElementById(id);
const el=(tag,attrs={},...kids)=>{const x=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null||v===false)continue;if(k==="class")x.className=v;else if(k==="text")x.textContent=v;else if(k.startsWith("on"))x.addEventListener(k.slice(2),v);else x.setAttribute(k,v===true?"":String(v));}x.append(...kids.flat().filter(v=>v!=null));return x;};
function read(key){try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}}
function save(key,val){try{if(val===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(val));return true}catch{return false}}
let folded=read(FOLDS);if(!folded||typeof folded!=="object"||Array.isArray(folded))folded={};
let secret=null,write=false,epoch=0,routeId=0,controller=new AbortController(),inactive,hiddenAt=0,toastTimer,authPending=false,posts=[];
let listState="all",project="",order="old",lastThread=0;
let autoTimer=null,passWatch=null,passRevision=0,seenPass="",composing=false;
const stale=()=>new Error("処理を中断しました");
function toast(msg){$("toast").textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").textContent="",5500)}
function session(){return epoch}
async function gh(path="",opts={}){
 if(!secret||(!path.startsWith("/")&&path!==""))throw stale();
 const g=epoch,method=opts.method||"GET";
 if(method!=="GET"&&!write)throw Error("閲覧専用の鍵で開いています。");
 const res=await fetch(API+path,{method,headers:{Authorization:"Bearer "+secret,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",...(opts.body?{"Content-Type":"application/json"}:{})},...(opts.body?{body:JSON.stringify(opts.body)}:{}),credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",redirect:"error",signal:controller.signal});
 if(g!==epoch)throw stale();
 if(res.status===401)throw Error("鍵が無効か、期限が切れています。");
 if(res.status===403)throw Error("権限が不足しています。鍵の Issues 権限・API制限を確認してください。");
 if(res.status===404)throw Error("非公開の相談を取得できません。専用リポジトリが鍵の対象か確かめてください。");
 if(!res.ok)throw Error("GitHubへの処理に失敗しました（"+res.status+"）。");
 if(res.status===204)return null;
 const data=await res.json();if(g!==epoch)throw stale();return data;
}
async function pages(path){let result=[];for(let p=1;p<=100;p++){const a=await gh(path+(path.includes("?")?"&":"?")+"per_page=100&page="+p);if(!Array.isArray(a))throw Error("一覧の取得に失敗しました。");result.push(...a);if(a.length<100)return result;}throw Error("一覧が長すぎます。")}
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(pass,salt,it){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:it,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
async function seal(pass,tok,w,g){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),it=600000;const payload=new TextEncoder().encode(JSON.stringify({token:tok,write:w}));const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},await key(pass,salt,it),payload);if(g!==epoch)throw stale();if(!save(VAULT,{v:1,it,salt:b64(salt),iv:b64(iv),ct:b64(ct)}))throw Error("この端末への鍵の保存に失敗しました。")}
async function unseal(pass){const v=read(VAULT);if(v?.v!==1||v.it!==600000)throw Error("保存した鍵を読み込めません。");const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(v.iv)},await key(pass,unb64(v.salt),v.it),unb64(v.ct));return JSON.parse(new TextDecoder().decode(pt));}
function gate(message=""){
 const saved=!!read(VAULT);stopPassWatch();$("gate").hidden=false;$("setup").hidden=saved;$("unlock").hidden=!saved;$("view").hidden=true;$("tools").hidden=true;$("latest").hidden=true;
 const management=$("keymgmt");if(management){management.hidden=!saved;management.open=false}
 const help=$("keyhelp");if(help){help.hidden=saved;help.open=false}
 const note=$("gate-note");if(note)note.textContent=saved?"合言葉を入れて開く":"非公開の相談を開くには、制作相談専用の鍵が必要です。";
 $("gateMsg").textContent=message;(saved?$("pass"):$("token")).focus({preventScroll:true});if(saved)startPassWatch();
}
function lock(message=""){epoch++;routeId++;controller.abort();controller=new AbortController();secret=null;write=false;posts=[];lastThread=0;authPending=false;clearTimeout(inactive);stopPassWatch();passRevision++;composing=false;$("view").replaceChildren();$("token").value=$("pass").value=$("newpass").value="";$("toast").textContent="";for(const f of [$("setup"),$("unlock")])f.querySelector("button[type=submit]").disabled=false;gate(message);}
function arm(){if(!secret||$("view").hidden)return;clearTimeout(inactive);inactive=setTimeout(()=>lock("一定時間操作がなかったため施錠しました。"),15*60*1000)}
async function validate(tok,w,g){
 if(!/^github_pat_[A-Za-z0-9_]+$/.test(tok))throw Error("制作相談専用の fine-grained token を入力してください。");
 if(g!==epoch)throw stale();secret=tok;write=!!w;
 try{const r=await gh();if(r.full_name!==REPO||r.private!==true)throw Error("相談リポジトリの非公開状態を確認できません。");await gh("/issues?state=all&per_page=1");if(g!==epoch)throw stale();}
 catch(e){if(g===epoch){secret=null;write=false;}throw e;}
}
function opened(){authPending=false;stopPassWatch();$("gate").hidden=true;$("view").hidden=false;$("tools").hidden=false;$("token").value=$("pass").value=$("newpass").value="";arm();route();}
$("remember").onchange=()=>{$("passrow").hidden=!$("remember").checked;$("newpass").required=$("remember").checked};
$("setup").onsubmit=async e=>{e.preventDefault();if(authPending)return;authPending=true;const b=e.submitter||$("setup").querySelector("button[type=submit]"),g=epoch,tok=$("token").value.trim(),pass=$("newpass").value,w=$("write").checked,remember=$("remember").checked;b.disabled=true;$("gateMsg").textContent="鍵を確認中…";try{if(remember&&(pass.length<12||/^\d+$/.test(pass)))throw Error("合言葉は12文字以上で、数字だけにしないでください。");await validate(tok,w,g);if(remember)await seal(pass,tok,w,g);if(g===epoch)opened()}catch(e){if(g===epoch){secret=null;write=false;$("gateMsg").textContent=e.message}}finally{if(g===epoch){authPending=false;b.disabled=false}}};
// DAYSと同様に、入力停止・Enter・開くボタンで照合し、古い入力による解錠を防ぐ。
function canAutoUnlock(){return !$("gate").hidden&&!$("unlock").hidden&&!composing&&$("pass").value.length>0}
function stopPassWatch(){clearTimeout(autoTimer);clearInterval(passWatch);autoTimer=passWatch=null;seenPass=""}
function scheduleUnlock(){clearTimeout(autoTimer);if(!canAutoUnlock()||authPending)return;autoTimer=setTimeout(()=>{if(canAutoUnlock())attemptUnlock(true)},300)}
function passChanged(){seenPass=$("pass").value;passRevision++;if(!$("unlock").hidden)$("gateMsg").textContent="";scheduleUnlock()}
function startPassWatch(){stopPassWatch();if($("pass").value)passChanged();passWatch=setInterval(()=>{if(canAutoUnlock()||!$("unlock").hidden){if(!composing&&$("pass").value!==seenPass)passChanged()}},250)}
async function attemptUnlock(auto){
 clearTimeout(autoTimer);if(authPending||!canAutoUnlock())return;
 const g=epoch,revision=passRevision,entered=$("pass").value,b=$("unlock").querySelector("button[type=submit]");
 const current=()=>g===epoch&&revision===passRevision&&canAutoUnlock()&&$("pass").value===entered;
 authPending=true;b.disabled=true;$("gateMsg").textContent="開いています…";
 try{
  let v;try{v=await unseal(entered)}catch{if(current()){$("gateMsg").textContent=auto?"合言葉が違うか、入力の途中です。":"合言葉が違うか、保存した鍵が壊れています。";if(!auto)$("pass").select()}return}
  if(!current())return;
  await validate(v.token,v.write,g);
  if(current())opened();else if(g===epoch){secret=null;write=false;$("gateMsg").textContent=""}
 }catch(e){if(current())$("gateMsg").textContent=e.message}
 finally{if(g===epoch){authPending=false;b.disabled=false;if(!$("gate").hidden&&!$("unlock").hidden){if($("pass").value!==seenPass)passChanged();else if(revision!==passRevision)scheduleUnlock()}}}
}
$("pass").addEventListener("input",passChanged);
$("pass").addEventListener("change",()=>{if($("pass").value!==seenPass)passChanged()});
$("pass").addEventListener("compositionstart",()=>{composing=true;passRevision++;clearTimeout(autoTimer)});
$("pass").addEventListener("compositionend",()=>{composing=false;passChanged()});
$("unlock").onsubmit=e=>{e.preventDefault();attemptUnlock(false)};
$("forget").onclick=()=>{if(confirm("この端末に保存した制作相談専用の鍵を消しますか？")){save(VAULT,null);lock("保存した鍵を削除しました。")}};
$("lock").onclick=()=>lock("施錠しました。");$("refresh").onclick=()=>route(true);
document.addEventListener("visibilitychange",()=>{if(document.hidden)hiddenAt=Date.now();else if(secret){if(Date.now()-hiddenAt>15*60*1000)lock("しばらく離れていたため施錠しました。");else if(Date.now()-hiddenAt>5000&&!$("view").querySelector("textarea:focus")&&!Array.from($("view").querySelectorAll("textarea")).some(x=>x.value))route(true);}});
window.addEventListener("pagehide",()=>lock());for(const e of ["pointerdown","keydown","scroll"])window.addEventListener(e,arm,{passive:true});
const date=t=>t?new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(t)):"";
const labels=i=>(i.labels||[]).map(l=>typeof l==="string"?l:l.name);
const state=i=>STATES.find(s=>labels(i).includes(s))||(i.state==="closed"?(i.state_reason==="not_planned"?"見送り":"実装済"):"相談中");
const projectOf=i=>/^\s*【([^】]+)】/.exec(i.title||"")?.[1]||"その他";
const badge=s=>el("span",{class:"badge st"+STATES.indexOf(s),text:s});
const signer=(body,user)=>{const cleaned=(body||"").replace(/(^|\n)---\n_Generated[\s\S]*$/,"").trim();const m=/[—―]\s*(リリィ|ライラ|しょうご|Lily|Lyra)\s*$/.exec(cleaned);return m?({Lily:"リリィ",Lyra:"ライラ"}[m[1]]||m[1]):(user?.login==="shogohydrangea-hub"?"しょうご / 署名なし":user?.login||"投稿者")};
function safeUrl(s){try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null}catch{return null}}
function inline(s){const out=document.createDocumentFragment();let at=0;const re=/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*|\x60([^\x60\n]+)\x60|(https:\/\/[^\s<>()]+)/g;for(const m of s.matchAll(re)){out.append(s.slice(at,m.index));if(m[3])out.append(el("strong",{text:m[3]}));else if(m[4])out.append(el("code",{text:m[4]}));else{const url=safeUrl(m[2]||m[5]);out.append(url?el("a",{href:url,target:"_blank",rel:"noopener noreferrer",text:m[1]||m[5]}):m[0])}at=m.index+m[0].length;}out.append(s.slice(at));return out}
function render(body){const box=el("div",{class:"post-body"});const lines=(body||"").replace(/\r\n/g,"\n").split("\n");let paragraph=[],code=null,list=null;
 const flush=()=>{if(paragraph.length){box.append(el("p",{},inline(paragraph.join("\n"))));paragraph=[]}list=null};
 for(const line of lines){if(/^\x60\x60\x60/.test(line)){if(code!==null){box.append(el("pre",{text:code.join("\n")}));code=null}else{flush();code=[]}continue}if(code!==null){code.push(line);continue}
 if(!line.trim()){flush();continue}const h=/^(#{1,6})\s+(.+)$/.exec(line);if(h){flush();box.append(el(h[1].length===1?"h2":"h3",{},inline(h[2])));continue}
 const m=/^\s*(?:([-*+])|(\d+)\.)\s+(.*)$/.exec(line);if(m){const type=m[1]?"ul":"ol";if(!list||list.tagName.toLowerCase()!==type){flush();list=el(type);if(m[2]&&Number(m[2])>1)list.start=Number(m[2]);box.append(list)}list.append(el("li",{},inline(m[3])));continue}
 if(/^>\s?/.test(line)){flush();box.append(el("blockquote",{},inline(line.replace(/^>\s?/,""))));continue}
 if(list)list=null;paragraph.push(line);}
 if(code!==null)box.append(el("pre",{text:code.join("\n")}));flush();return box;}
function nav(){const h=new URLSearchParams(location.hash.slice(1));const n=h.get("issue");return n&&/^[1-9]\d{0,8}$/.test(n)?Number(n):0}
const valid=(id,g)=>id===routeId&&g===epoch&&!!secret;
function busy(){const view=$("view");view.replaceChildren(el("p",{class:"muted",role:"status",text:"読み込み中…"}));$("latest").hidden=true;}
const action=(text,fn,extra={})=>el("button",{type:"button",text,onclick:fn,...extra});
const option=(v,t=v)=>el("option",{value:v,text:t});
function selectWith(items,value,label){const s=el("select",{"aria-label":label},items.map(v=>Array.isArray(v)?option(...v):option(v)));s.value=value;return s;}
function heading(text){return el("h1",{text})}
function go(n){location.hash=n?"issue="+n:"list"}
function fail(e,id,g){if(!valid(id,g))return;posts=[];$("latest").hidden=true;$("view").replaceChildren(heading("読み込みできませんでした"),el("p",{class:"message",text:e.message}),action("再試行",()=>route()),action("相談一覧",()=>go(0)))}
function listPage(items){
 const view=$("view");posts=[];lastThread=0;$("latest").hidden=true;const projects=[...new Set(items.map(projectOf))].sort();if(project&&!projects.includes(project))project="";
 const p=selectWith([["","すべての案件"],...projects],project,"案件"),s=selectWith([["all","すべて"],["active","進行中"],...STATES],listState,"ステータス");
 const content=el("div");const draw=()=>{project=p.value;listState=s.value;const shown=items.filter(i=>(!project||projectOf(i)===project)&&(listState==="all"||(listState==="active"?i.state==="open"&&!DONE.includes(state(i)):state(i)===listState)));const ul=el("ul",{class:"issue-list"});for(const i of shown){ul.append(el("li",{},el("a",{href:"#issue="+i.number},el("span",{class:"issue-title",text:"#"+i.number+" "+i.title}),el("span",{class:"meta-row"},badge(state(i)),el("span",{class:"meta",text:"返信 "+i.comments}),el("span",{class:"meta",text:"更新 "+date(i.updated_at)})))))}content.replaceChildren(el("p",{class:"muted",text:shown.length+"件 / 全"+items.length+"件"}),shown.length?ul:el("p",{class:"muted",text:"該当する相談はありません。"}))};
 p.onchange=s.onchange=draw;
 const bar=el("div",{class:"actions"},p,s);if(write)bar.append(action("新しい相談",()=>showNew(items),{class:"primary"}));
 view.replaceChildren(heading("相談一覧"),bar,content);draw();
}
function showNew(items){
 const view=$("view");const title=el("input",{required:true,maxlength:240,placeholder:"相談の件名"}),proj=el("input",{required:true,maxlength:40,placeholder:"例：LOOP GARDEN",list:"projects"}),body=el("textarea",{required:true,placeholder:"相談したい内容"}),d=el("datalist",{id:"projects"},[...new Set(items.map(projectOf).concat(["LOOP GARDEN","戦場の指揮官","アトリエ","その他"]))].map(v=>option(v)));
 const msg=el("p",{class:"message",role:"status"}),submit=el("button",{type:"submit",class:"primary",text:"相談を作成"}),form=el("form",{class:"compose"},el("label",{},"案件",proj,d),el("label",{},"件名",title),el("label",{},"内容",body),submit,msg);
 form.onsubmit=async e=>{e.preventDefault();const g=epoch,id=routeId;const name=proj.value.trim(),subject=title.value.trim(),txt=body.value.trim();if(!name||!subject||!txt||/[【】\r\n]/.test(name))return msg.textContent="案件・件名・本文を確認してください。";submit.disabled=true;try{const r=await gh("/issues",{method:"POST",body:{title:"【"+name+"】"+subject,body:txt+"\n\n— しょうご",labels:["相談中"]}});if(valid(id,g)){toast("相談を作成しました");go(r.number);}}catch(e){if(valid(id,g))msg.textContent=e.message}finally{if(valid(id,g))submit.disabled=false}};
 view.replaceChildren(heading("新しい相談"),action("一覧へ",()=>listPage(items)),form);
}
function post(n,c,first,quote){
 const id="p-"+n+"-"+(first?"body":c.id),content=render(c.body),fold=action("",()=>setFold(!content.hidden),{class:"fold","aria-controls":id+"-text"}),end=action("畳む ∧",()=>{setFold(true);fold.focus({preventScroll:true});article.scrollIntoView({block:"start"})},{"aria-controls":id+"-text"}),tail=el("div",{class:"post-end"},end),header=el("header",{},el("span",{class:"who",text:signer(c.body,c.user)}),el("span",{class:"meta",text:date(c.created_at)}));
 if(write)header.append(action("引用して返信",()=>quote(c.body)));
 header.append(fold);content.id=id+"-text";const article=el("article",{class:"post"+(first?" first":""),id},header,content,tail);
 function setFold(closed,persist=true){content.hidden=tail.hidden=closed;fold.textContent=closed?"開く ▸":"畳む ▾";fold.setAttribute("aria-expanded",String(!closed));if(persist){if(closed)folded[id]=true;else delete folded[id];save(FOLDS,folded)}}
 setFold(folded[id]===true,false);return {article,setFold};
}
function threadPage(issue,comments,restore){
 const n=issue.number;lastThread=n;const view=$("view"),txt=el("textarea",{placeholder:"返信を書く",required:true}),message=el("p",{class:"message",role:"status"}),form=el("form",{class:"compose"},el("h2",{text:"返信"}),txt,el("button",{type:"submit",class:"primary",text:"返信を投稿"}),message);
 const quote=body=>{txt.value+=(txt.value?"\n\n":"")+(body||"").split("\n").filter(l=>l.trim()).slice(0,3).map(l=>"> "+l).join("\n")+"\n\n";form.scrollIntoView({block:"center"});txt.focus({preventScroll:true})};
 if(restore?.draft)txt.value=restore.draft;
 posts=[post(n,issue,true,quote),...(order==="old"?comments:[...comments].reverse()).map(c=>post(n,c,false,quote))];
 const status=state(issue),statusLine=el("div",{class:"actions"},badge(status),el("span",{class:"meta",text:"返信 "+comments.length+"件"}));
 if(write){const dropdown=selectWith(STATES,status,"変更する状態"),apply=action("状態を変更",async()=>{const newState=dropdown.value;if(newState===status)return;const g=epoch,id=routeId;apply.disabled=true;try{const current=await gh("/issues/"+n);if(state(current)!==status||current.state!==issue.state)throw Error("状態が更新されています。画面を更新してから変更してください。");const nextLabels=labels(current).filter(l=>!STATES.includes(l)).concat(newState);const target=DONE.includes(newState)?"closed":"open";const data={labels:nextLabels};if(target!==current.state||target==="closed"){data.state=target;data.state_reason=target==="closed"?(newState==="見送り"?"not_planned":"completed"):"reopened"}await gh("/issues/"+n,{method:"PATCH",body:data});if(valid(id,g)){toast("状態を変更しました");route(true)}}catch(e){if(valid(id,g))toast(e.message)}finally{if(valid(id,g))apply.disabled=false}});statusLine.append(dropdown,apply)}
 const orderBtn=action(order==="old"?"古い順":"新しい順",()=>{order=order==="old"?"new":"old";threadPage(issue,comments,{draft:txt.value})});
 view.replaceChildren(el("div",{class:"actions"},el("a",{class:"btn",href:"#list",text:"‹ 一覧へ"})),heading("#"+n+" "+issue.title),statusLine,el("div",{class:"actions"},orderBtn,action("すべて畳む",()=>{posts.forEach(p=>p.setFold(true));window.scrollTo(0,0)}),action("すべて開く",()=>posts.forEach(p=>p.setFold(false)))),...posts.map(p=>p.article));
 if(write){view.append(form);form.onsubmit=async e=>{e.preventDefault();if(!txt.value.trim())return;const b=form.querySelector("button[type=submit]"),g=epoch,id=routeId;b.disabled=true;message.textContent="";try{await gh("/issues/"+n+"/comments",{method:"POST",body:{body:txt.value.trim()+"\n\n— しょうご"}});if(valid(id,g)){txt.value="";toast("返信を投稿しました");await route(true);jumpLatest()}}catch(e){if(valid(id,g))message.textContent=e.message}finally{if(valid(id,g))b.disabled=false}}}
 $("latest").hidden=comments.length===0;
 $("latest").onclick=jumpLatest;
 if(restore?.anchor){const x=document.getElementById(restore.anchor);if(x){x.scrollIntoView({block:"start"});window.scrollBy(0,restore.offset||0)}}
}
function jumpLatest(){if(posts.length<2)return;const p=order==="old"?posts.at(-1):posts[1];p.setFold(false);p.article.scrollIntoView({block:"start",behavior:"smooth"})}
async function route(refresh=false){if(!secret||$("view").hidden)return;const n=nav(),g=epoch,id=++routeId;let restore=null;
 if(refresh&&n&&n===lastThread){const draft=$("view").querySelector("textarea")?.value||"";const p=posts.find(p=>p.article.getBoundingClientRect().bottom>75);restore={draft,anchor:p?.article.id,offset:p?Math.max(0,72-p.article.getBoundingClientRect().top):0};}
 if(!restore){busy();window.scrollTo(0,0)}
 try{if(n){const [i,c]=await Promise.all([gh("/issues/"+n),pages("/issues/"+n+"/comments")]);if(!valid(id,g))return;if(i.pull_request)throw Error("相談ではありません。");threadPage(i,c,restore);}else{const items=(await pages("/issues?state=all&sort=updated&direction=desc")).filter(i=>!i.pull_request);if(!valid(id,g))return;listPage(items)}}catch(e){if(valid(id,g)){if(restore)toast(e.message);else fail(e,id,g)}}
}
window.addEventListener("hashchange",()=>route());gate();
})();