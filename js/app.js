/* SINOFIL 2026 Christmas Party - app logic. Data is kept in localStorage. */
const KEY="xmasCostumeVote.v3", OLD="xmasCostumeVote.v2";
const ICONS=["hat-wizard","snowman","sleigh","gift","candy-cane","holly-berry","star","bell","crown","mask","cookie-bite","tree"];
const PHASES=["setup","voting","final"];
const STEPS=[["gear","Setup"],["check-to-slot","Voting"],["trophy","Results"]];
const $=s=>document.querySelector(s), pad=n=>String(n).padStart(2,"0");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const def=()=>({phase:"setup",count:0,names:{},perVoter:3,repeat:false,votes:{},ballots:0,log:[]});
function load(){try{
  const r=localStorage.getItem(KEY);if(r)return Object.assign(def(),JSON.parse(r));
  const o=localStorage.getItem(OLD);if(o){const d=JSON.parse(o);return Object.assign(def(),{count:d.count||0,names:d.names||{}})}
}catch{/* nothing saved yet, or storage is blocked */}return def()}
let S=load(), sel=new Map(), lastPodium="";
const selTotal=()=>[...sel.values()].reduce((a,b)=>a+b,0);
function save(){S.log=S.log.slice(-1000);try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast("Could not save. Browser storage is blocked or full.")}}
const nameFor=i=>(S.names[i]||"").trim()||"Contestant "+pad(i);
const pts=i=>S.votes[i]||0, total=()=>Object.values(S.votes).reduce((a,b)=>a+b,0);
function standings(){const a=[];for(let i=1;i<=S.count;i++)a.push({id:i,name:nameFor(i),pts:pts(i)});return a.sort((x,y)=>y.pts-x.pts||x.id-y.id)}

let tt;
function toast(msg,label,fn){const t=$("#toast");t.innerHTML="<span>"+esc(msg)+"</span>";
  if(label){const b=document.createElement("button");b.textContent=label;b.onclick=()=>{fn();t.classList.remove("show")};t.append(b)}
  t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),label?5000:2400)}

function ask(title,msg,okLabel,fn,danger){
  const d=$("#dlg"),ok=$("#dlgOk");$("#dlgT").textContent=title;$("#dlgP").textContent=msg;
  ok.textContent=okLabel;ok.className="btn"+(danger?" danger":"");
  if(!d.showModal){if(confirm(title+"\n"+msg))fn();return}
  const done=yes=>{if(d.close)d.close();else d.removeAttribute("open");if(yes)fn()};
  ok.onclick=()=>done(true);$("#dlgNo").onclick=()=>done(false);
  d.showModal();ok.focus();
}
function setPhase(p){$("#toast").classList.remove("show");clearTimeout(tt);S.phase=p;sel.clear();save();render();window.scrollTo({top:0})}
function render(){
  const p=PHASES.indexOf(S.phase);document.body.dataset.phase=S.phase;
  $("#steps").innerHTML=STEPS.map((s,i)=>`<li class="${i<p?"done":i===p?"now":""}" aria-label="${s[1]}${i<p?", done":""}" ${i===p?'aria-current="step"':""}><i class="fa-solid fa-${i<p?"circle-check":s[0]}"></i><span>${s[1]}</span></li>`).join("");
  PHASES.forEach(n=>$("#v-"+n).hidden=n!==S.phase);$("#dock").hidden=S.phase!=="voting";
  if(S.phase==="setup")drawSetup();else if(S.phase==="voting")drawVoting();else drawFinal();
}
window.addEventListener("storage",e=>{if(e.key===KEY){const was=S.phase;S=load();if(S.phase!==was)sel.clear();render()}});

/* setup */
function drawSetup(){
  if(document.activeElement!==$("#countIn"))$("#countIn").value=S.count||12;
  if(document.activeElement!==$("#perIn"))$("#perIn").value=S.perVoter;
  $("#repeatIn").checked=!!S.repeat;$("#repeatIn").disabled=S.perVoter<2;
  const ok=S.count>=2;$("#start").disabled=!ok;
  $("#startHint").textContent=ok?"":"Add at least 2 contestants to start voting.";
  if($("#names").contains(document.activeElement))return;
  let h="";for(let i=1;i<=S.count;i++)h+=`<div><b>${pad(i)}</b><input class="field" data-id="${i}" maxlength="40" placeholder="${esc(nameFor(i))}" value="${esc(S.names[i]||"")}" aria-label="Name for number ${i}"></div>`;
  $("#names").innerHTML=h||'<p class="sub">Set a count or paste a list to begin.</p>';
}
$("#names").addEventListener("input",e=>{if(e.target.dataset.id){S.names[e.target.dataset.id]=e.target.value;save()}});
$("#repeatIn").addEventListener("change",e=>{S.repeat=e.target.checked;save()});
$("#perIn").addEventListener("change",()=>{const v=parseInt($("#perIn").value,10);S.perVoter=Math.min(10,Math.max(1,v||1));save();render()});
function applyCount(n,after){
  if(!n||n<2||n>150){toast("Enter a number from 2 to 150.");return}
  const lost=Object.keys(S.votes).filter(k=>+k>n&&S.votes[k]).length;
  const go=()=>{S.count=n;[S.names,S.votes].forEach(o=>Object.keys(o).forEach(k=>{if(+k>n)delete o[k]}));S.log=[];if(!Object.keys(S.votes).length)S.ballots=0;after()};
  if(n<S.count&&lost)ask("Lower the number of contestants?",`This deletes the votes for ${lost} contestant(s).`,"Delete votes",go,true);else go();
}
$("#applyCount").onclick=()=>applyCount(parseInt($("#countIn").value,10),()=>{save();render();toast("Saved "+S.count+" contestants")});
$("#applyBulk").onclick=()=>{
  const L=$("#bulk").value.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,150);
  if(L.length<2)return toast("Paste at least 2 names, one per line.");
  applyCount(L.length,()=>{S.names={};L.forEach((n,i)=>S.names[i+1]=n.slice(0,40));save();$("#bulk").value="";if(document.activeElement)document.activeElement.blur();render();toast("Loaded "+L.length+" names")});
};
$("#start").onclick=()=>{if(S.count<2)return;if(S.perVoter>S.count&&!S.repeat)S.perVoter=S.count;setPhase("voting")};
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
$("#backup").onclick=()=>{download("sinofil-2026-backup.json",JSON.stringify(S,null,1),"application/json");toast("Backup downloaded")};
$("#restoreBtn").onclick=()=>$("#restore").click();
$("#restore").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);if(typeof d.count!=="number"||typeof d.votes!=="object")throw 0;
    ask("Replace everything?","The current names and votes will be overwritten by this backup.","Replace",()=>{S=Object.assign(def(),d);sel.clear();save();render();toast("Backup restored")},true)}catch{toast("That file is not a valid backup.")}};
  r.readAsText(f);e.target.value=""};
function wipe(){ask("Erase everything?","All names, votes and settings will be deleted.","Erase everything",()=>{try{localStorage.removeItem(KEY);localStorage.removeItem(OLD)}catch{/* storage blocked */}S=def();sel.clear();lastPodium="";render();window.scrollTo({top:0})},true)}
$("#wipe").onclick=wipe;$("#newEvent").onclick=wipe;

/* voting */
let lastPick=0;
function drawVoting(){
  $("#ballots").textContent=S.ballots;
  $("#lead").textContent=`You have ${S.perVoter} vote${S.perVoter===1?"":"s"}${S.repeat&&S.perVoter>1?", and you can give one costume more than one":""}. Tap to choose, tap again to remove, then confirm.`;$("#undoBtn").disabled=!S.log.length;
  const q=$("#search").value.trim().toLowerCase();let h="",n=0;
  for(let i=1;i<=S.count;i++){
    const nm=nameFor(i);if(q&&!(nm+" "+i+" "+pad(i)).toLowerCase().includes(q))continue;n++;
    const c=sel.get(i)||0,on=c>0;
    h+=`<div class="cardwrap"><button class="card${on&&i===lastPick?" just":""}" data-id="${i}" aria-pressed="${on}" aria-label="Number ${i}, ${esc(nm)}${c>1?", "+c+" votes":""}"><span class="top"><span class="num">${pad(i)}</span><i class="fa-solid fa-${ICONS[(i-1)%ICONS.length]}"></i></span><span class="cname">${esc(nm)}</span><span class="go"><i class="fa-solid fa-${on?"check":"plus"}"></i>${on?(c>1?"Selected x"+c:"Selected"):"Vote"}</span></button>${on&&S.repeat?`<button class="minus" data-id="${i}" aria-label="Take back one vote for ${esc(nm)}"><i class="fa-solid fa-minus"></i></button>`:""}</div>`;
  }
  $("#grid").innerHTML=h;lastPick=0;$("#noMatch").hidden=n>0;drawDock();
}
function drawDock(){
  const max=S.perVoter,multi=S.repeat&&max>1;$("#selCount").textContent=`Votes used: ${selTotal()} of ${max}`;
  $("#selNames").textContent=sel.size?[...sel].map(([i,c])=>pad(i)+" "+nameFor(i)+(c>1?" x"+c:"")).join(", "):(multi?"Tap a costume to add a vote. Use the minus button to take one back.":max>1?"Tap up to "+max+" costumes. Tap one again to remove it.":"Tap a costume to vote. Tap another to change your pick.");
  $("#confirm").disabled=!sel.size;$("#clear").disabled=!sel.size;
  document.documentElement.style.setProperty("--dock",$("#dock").offsetHeight+"px");
}
$("#search").addEventListener("input",drawVoting);
$("#grid").addEventListener("click",e=>{
  const m=e.target.closest(".minus");
  if(m){const id=+m.dataset.id,n=(sel.get(id)||0)-1;n>0?sel.set(id,n):sel.delete(id);return drawVoting()}
  const c=e.target.closest(".card");if(!c)return;const id=+c.dataset.id,cur=sel.get(id)||0;
  if(S.perVoter===1){sel.clear();if(!cur)sel.set(id,1)}
  else if(S.repeat){if(selTotal()>=S.perVoter)return toast(`All ${S.perVoter} votes are used. Take one back first.`);sel.set(id,cur+1)}
  else if(cur)sel.delete(id);
  else if(selTotal()>=S.perVoter)return toast(`You can pick ${S.perVoter}. Remove one first.`);
  else sel.set(id,1);
  lastPick=(sel.get(id)||0)>cur?id:0;drawVoting();
});
$("#clear").onclick=()=>{sel.clear();drawVoting()};
$("#confirm").onclick=()=>{
  if(!sel.size)return;const ids=[];sel.forEach((c,i)=>{for(let k=0;k<c;k++)ids.push(i)});
  ids.forEach(i=>S.votes[i]=pts(i)+1);S.ballots++;S.log.push(ids);save();
  sel.clear();$("#search").value="";const n=S.log.length;drawVoting();window.scrollTo({top:0});fxBurstAt($("#confirm"),30,1);
  toast("Vote recorded. Ready for the next voter.","Undo",()=>S.phase==="voting"&&S.log.length===n?undoBallot():toast("Too late to undo that vote."));
};
function undoBallot(){const ids=S.log.pop();if(!ids)return toast("No votes to undo.");
  ids.forEach(i=>S.votes[i]=Math.max(0,pts(i)-1));S.ballots=Math.max(0,S.ballots-1);save();render();toast("Last voter's ballot removed.")}
$("#undoBtn").onclick=undoBallot;
$("#toSetup").onclick=()=>setPhase("setup");
$("#finalize").onclick=()=>{
  if(!S.ballots)return toast(sel.size?"Press Confirm vote first, then finalize.":"No votes yet. Confirm at least one ballot first.");
  ask("Finalize voting?",`${S.ballots} voter(s) and ${total()} votes counted. Nobody can vote after this.`+(sel.size?" The selection that is not confirmed yet will not count.":""),"Finalize",()=>{lastPodium="";setPhase("final");celebrate()});
};

/* results */
const ORD=n=>n+({1:"st",2:"nd",3:"rd"}[n]||"th");
/* Groups contestants by vote total, highest first. Each group is one place. */
function tiers(){const t=[];standings().forEach(x=>{const l=t[t.length-1];if(l&&l.pts===x.pts)l.m.push(x);else t.push({pts:x.pts,m:[x]})});return t}
const votesTxt=n=>n+(n===1?" vote":" votes");
function drawFinal(){
  const T=tiers(),max=Math.max(1,...T.map(g=>g.pts)),medals=T.slice(0,4).filter(g=>g.pts>0);
  const rest=[];T.forEach((g,i)=>{if(i>=medals.length)g.m.forEach(x=>rest.push({...x,place:i+1}))});
  $("#stats").innerHTML=`<div class="stat"><small>Voters</small><b>${S.ballots}</b></div><div class="stat"><small>Votes counted</small><b>${total()}</b></div><div class="stat"><small>Contestants</small><b>${S.count}</b></div>`;
  $("#finalNote").textContent="Voting is final."+(medals.some(g=>g.m.length>1)?" Where costumes are tied, tap the tied badge to see who shares the place.":"");
  const bar=x=>`<span class="bar-i" style="width:${x/max*100}%"></span>`;
  const h=medals.length?medals.map((g,i)=>{
    const p=i+1,f=g.m[0],n=g.m.length,tie=n>1;
    return `<li class="li top r${p}" style="animation-delay:${i*.12}s;--i:${i}"><span class="mdl"><span class="rib"></span><span class="disc" role="img" aria-label="${ORD(p)} place medal">${p}</span></span><span class="nm">${esc(f.name)}<small>No. ${pad(f.id)}</small>${bar(g.pts)}${tie?`<button type="button" class="tie" aria-expanded="false" aria-controls="pop${p}"><i class="fa-solid fa-users"></i>${n} tied<i class="fa-solid fa-chevron-down"></i></button>`:""}</span><em>${votesTxt(g.pts)}</em>${tie?`<div class="pop" id="pop${p}" hidden><h3>Tied for ${ORD(p)} place</h3><p class="sub">${votesTxt(g.pts)} each</p><ul>${g.m.map(x=>`<li><b>No. ${pad(x.id)}</b><span>${esc(x.name)}</span></li>`).join("")}</ul></div>`:""}</li>`}).join(""):'<li class="sep">No votes were recorded.</li>';
  if(h!==lastPodium){lastPodium=h;$("#rankList").innerHTML=h}
  $("#othersBox").hidden=!rest.length;
  $("#othersSum").textContent=`See the other ${rest.length} contestant${rest.length===1?"":"s"}`;
  $("#othersList").innerHTML=rest.map(x=>`<li class="li"><b class="pl1">${x.place}</b><span class="nm">${esc(x.name)}<small>No. ${pad(x.id)}</small>${bar(x.pts)}</span><em>${votesTxt(x.pts)}</em></li>`).join("");
}
/* tied-badge popover: one open at a time, closes on outside click or Escape */
function setPop(b,on){b.setAttribute("aria-expanded",on);const li=b.closest(".li");li.querySelector(".pop").hidden=!on;li.classList.toggle("open",on)}
function closePops(except){document.querySelectorAll(".tie[aria-expanded=true]").forEach(b=>{if(b!==except)setPop(b,false)})}
document.addEventListener("click",e=>{const b=e.target.closest(".tie");closePops(b);if(b)setPop(b,b.getAttribute("aria-expanded")!=="true");else if(!e.target.closest(".pop"))closePops()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePops()});
$("#csvBtn").onclick=()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"',rows=["place,number,name,votes"];
  tiers().forEach((g,i)=>g.m.forEach(x=>rows.push([i+1,x.id,q(x.name),x.pts].join(","))));
  download("sinofil-2026-results.csv",rows.join("\n"),"text/csv");toast("Results exported")};
$("#reopen").onclick=()=>setPhase("voting");

/* themes: Evergreen (default), Candy Pop, Paper Ticket. The choice is kept in its own key, so "Erase everything" does not reset it. */
const THEMES=[
  {id:"green",name:"Evergreen",desc:"Dark pine, gold and cranberry",fonts:['16px "Bricolage Grotesque"','800 16px "Bricolage Grotesque"']},
  {id:"pop",name:"Candy Pop",desc:"Bright, bold and bouncy",fonts:['16px Fredoka','700 16px Fredoka']},
  {id:"ticket",name:"Paper Ticket",desc:"Printed tickets and rubber stamps",fonts:['16px "Bebas Neue"','16px "Space Mono"','700 16px "Space Mono"']}];
const TKEY="sinofilTheme.v1";
let theme="green";
try{const t=localStorage.getItem(TKEY);if(THEMES.some(x=>x.id===t))theme=t}catch{/* storage blocked */}
const themeOpts=role=>THEMES.map(t=>`<button type="button" class="topt" role="${role}" aria-checked="${t.id===theme}" data-theme-pick="${t.id}"><span class="sw sw-${t.id}"><i class="c"></i><i class="a"></i></span><span class="tx"><b>${t.name}</b><small>${t.desc}</small></span><i class="fa-solid fa-check"></i></button>`).join("");
/* background effects: snow (Evergreen), confetti (Candy Pop), paper stubs and marquee lights (Paper Ticket) */
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const FX={pop:["#d62839","#ffc233","#1c8c4e","#f4a259"],ticket:["#b3261e","#1c1a17","#f4c542","#f6efdc"]};
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function particle(kind,k){
  const p=document.createElement("span"),i=document.createElement("i");p.className="pf pf-"+kind;p.append(i);
  let w,h,dur,sw,rot;
  if(kind==="pop"){
    const s=Math.random();
    if(s<.4){w=rnd(10,14);h=rnd(16,22);i.style.borderRadius="2px"}else if(s<.7){w=h=rnd(10,14);i.style.borderRadius="50%"}else{w=5;h=rnd(22,30);i.style.borderRadius="3px"}
    i.style.background=pick(FX.pop);dur=rnd(9,16);sw=rnd(20,60);rot=480;
  }else if(k%3===2){w=h=rnd(4,6);i.className="dot";dur=rnd(14,22);sw=rnd(10,26);rot=rnd(-90,90)}
  else{w=rnd(28,38);h=rnd(16,22);i.className="stub";dur=rnd(22,34);sw=rnd(12,34);rot=rnd(-60,60)}
  p.style.cssText=`left:${rnd(0,100)}vw;width:${w}px;height:${h}px;--sw:${sw}px;--rot:${rot}deg;--fl:${rnd(.8,1.8)}s;animation-duration:${dur}s;animation-delay:${-rnd(0,dur)}s`;
  return p;
}
function syncFx(){
  let box=$("#fx");if(!box){box=document.createElement("div");box.id="fx";box.setAttribute("aria-hidden","true");document.body.prepend(box)}
  box.innerHTML="";if(calm())return;
  if(theme==="green"){
    for(let i=0;i<14;i++){const s=document.createElement("i");s.className="fa-solid fa-snowflake flake";
      s.style.left=Math.random()*100+"vw";s.style.fontSize=10+Math.random()*14+"px";
      s.style.animationDuration=9+Math.random()*10+"s";s.style.animationDelay=-Math.random()*14+"s";box.append(s)}
  }else for(let k=0;k<(theme==="pop"?32:18);k++)box.append(particle(theme,k));
}
/* one-off confetti or paper scraps */
function piece(){
  const el=document.createElement("span");el.className="bp bp-"+theme;
  if(theme==="pop"){const dot=Math.random()<.3,w=dot?rnd(9,13):rnd(8,13),h=dot?w:rnd(13,21);el.style.cssText=`width:${w}px;height:${h}px;background:${pick(FX.pop)};${dot?"border-radius:50%":""}`}
  else if(Math.random()<.55){el.classList.add("stub");el.style.cssText=`width:${rnd(17,23)}px;height:${rnd(10,14)}px`}
  else el.style.cssText=`width:${rnd(9,14)}px;height:${rnd(7,10)}px;background:${pick(["#b3261e","#1c1a17","#f4c542"])}`;
  return el;
}
/* fewer pieces on narrow screens so text stays readable */
const dens=()=>Math.max(.45,Math.min(1,innerWidth/900));
const fxOff=()=>theme==="green"||calm()||document.hidden||document.querySelectorAll(".bp").length>320;
/* fired from a point. side: l = up and right, r = up and left, c = anywhere up */
function fxBurst(x,y,n,power,side){
  if(fxOff())return;
  n=Math.round(n*dens());
  for(let k=0;k<n;k++){
    const el=piece();el.style.left=x+"px";el.style.top=y+"px";document.body.append(el);
    const lo=side==="l"?-.5:side==="r"?-.95:-.9,hi=side==="l"?-.05:side==="r"?-.5:-.1;
    const ang=Math.PI*rnd(lo,hi),sp=rnd(260,520)*power,dx=Math.cos(ang)*sp,dy=Math.sin(ang)*sp,rot=rnd(-600,600),fall=rnd(260,560);
    el.animate([
      {transform:"translate(0,0) rotate(0deg)",opacity:1,easing:"cubic-bezier(.1,.7,.3,1)"},
      {transform:`translate(${dx*.65}px,${dy}px) rotate(${rot*.5}deg)`,opacity:1,offset:.42,easing:"cubic-bezier(.45,0,.9,.7)"},
      {transform:`translate(${dx}px,${dy+fall}px) rotate(${rot}deg)`,opacity:0}
    ],{duration:rnd(1100,1700)}).onfinish=()=>el.remove();
  }
}
function fxBurstAt(el,n,power){const r=el.getBoundingClientRect();fxBurst(r.left+r.width/2,r.top+8,n,power,"c")}
/* a shower from the top edge, spread over spreadMs */
function fxRain(n,spreadMs){
  if(fxOff())return;
  n=Math.round(n*dens());
  for(let k=0;k<n;k++){
    const el=piece(),rot=rnd(-540,540);el.style.left=rnd(0,innerWidth)+"px";el.style.top="-30px";document.body.append(el);
    el.animate([
      {transform:"translate(0,0) rotate(0deg)",opacity:1},
      {transform:`translate(${rnd(-70,70)}px,${innerHeight*.55}px) rotate(${rot*.5}deg)`,opacity:1,offset:.6},
      {transform:`translate(${rnd(-110,110)}px,${innerHeight+40}px) rotate(${rot}deg)`,opacity:.9}
    ],{duration:rnd(2200,3600),delay:rnd(0,spreadMs),fill:"backwards"}).onfinish=()=>el.remove();
  }
}
function celebrate(){
  if(theme==="green"||calm())return;
  [0,220,480].forEach(d=>setTimeout(()=>{fxBurst(innerWidth*.06,innerHeight*.96,22,1.5,"l");fxBurst(innerWidth*.94,innerHeight*.96,22,1.5,"r")},d));
  fxRain(theme==="pop"?44:34,1300);
}
function applyTheme(){document.documentElement.dataset.theme=theme;syncFx();$("#themeMenu").innerHTML=themeOpts("menuitemradio");$("#themeList").innerHTML=themeOpts("radio")}
function setTheme(id){
  if(id===theme)return;const t=THEMES.find(x=>x.id===id);
  /* load the new fonts first so the switch does not flash */
  Promise.race([Promise.all(t.fonts.map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,700))]).then(()=>{
    theme=id;try{localStorage.setItem(TKEY,id)}catch{/* storage blocked */}
    const r=document.documentElement;r.classList.add("theming");applyTheme();setTimeout(()=>r.classList.remove("theming"),400);
    toast(t.name+" theme on");
  });
}
function closeThemeMenu(focus){$("#themeMenu").hidden=true;$("#themeBtn").setAttribute("aria-expanded","false");if(focus)$("#themeBtn").focus()}
$("#themeBtn").onclick=()=>{const open=$("#themeMenu").hidden;$("#themeMenu").hidden=!open;$("#themeBtn").setAttribute("aria-expanded",String(open));if(open)$("#themeMenu [aria-checked=true]").focus()};
document.addEventListener("click",e=>{
  const p=e.target.closest("[data-theme-pick]");if(p){setTheme(p.dataset.themePick);closeThemeMenu(false);return}
  if(!e.target.closest(".themewrap"))closeThemeMenu(false);
});
document.addEventListener("keydown",e=>{
  if($("#themeMenu").hidden)return;
  if(e.key==="Escape")closeThemeMenu(true);
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const it=[...document.querySelectorAll("#themeMenu .topt")],i=it.indexOf(document.activeElement);it[(i+(e.key==="ArrowDown"?1:-1)+it.length)%it.length].focus()}
});
window.addEventListener("storage",e=>{if(e.key===TKEY&&THEMES.some(x=>x.id===e.newValue)&&e.newValue!==theme){theme=e.newValue;applyTheme()}});
applyTheme();
if(window.requestIdleCallback)requestIdleCallback(()=>THEMES.forEach(t=>t.fonts.forEach(f=>document.fonts.load(f))));

render();
