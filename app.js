"use strict";
/* ---------- constants ---------- */
const ROLES={
  wolf:{name:"Werewolf",plural:"Werewolves",blurb:"Each night, the pack picks one player to kill. It can even be one of its own. By day, blend in."},
  doc:{name:"Doctor",plural:"Doctors",blurb:"Each night, pick one player to protect. You may protect yourself, but never the same player two nights running."},
  seer:{name:"Seer",plural:"Seers",blurb:"Each night, pick one player and learn whether they are a werewolf."},
  vil:{name:"Villager",plural:"Villagers",blurb:"No night power. Your night pick is only a hunch and has no effect. Find the wolves by day."}
};
const DEF={theme:"woodcut",voting:"open",timer:180,lastWords:true};
const THEMES=[["woodcut","Woodcut"],["blood","Blood Moon"],["tarot","Tarot"]];
const LS="werewolf-table-local";
const inviteUrl=()=>location.origin+location.pathname+"#"+roomCode;
const seatUrl=()=>inviteUrl()+"."+((V&&V.seat)||"");
const qrSvg=t=>{try{if(typeof qrcode==="function"){const q=qrcode(0,"M");q.addData(t);q.make();return q.createSvgTag({cellSize:3,margin:1,scalable:true})}}catch(e){}return ""};
const HELP=[
  ["paw","Your card is secret","Hold your card to look at it, and never show it to anyone. Werewolves also see who their packmates are. A moderator, if the table has one, sees every card and does not play."],
  ["moon","At night, everyone taps one name","Werewolves choose a victim, who can be anyone. The Doctor chooses someone to protect. The Seer checks whether one player is a werewolf. Villagers tap a name too, as a hunch, so nobody can tell who has a power."],
  ["sun","In the morning, the village learns who died","If the Doctor protected the wolves' victim, nobody dies. A dead player's card is shown to everyone, and they stay quiet for the rest of the game."],
  ["bell","Talk, accuse, then vote","Argue about who the wolves are. When the vote opens, each living player picks someone to throw out. The player with the most votes is out; on a tie, nobody is."],
  ["grave","How it ends","The village wins when every werewolf is dead. The werewolves win when they equal or outnumber everyone else."]
];

/* ---------- state ---------- */
let mode=null;            // null | "online" | "local"
let sb=null,me=null,V=null,roomCode="",lastSig="",busy=Promise.resolve();
let net={ready:false,resolved:false,canWrite:true,isOwner:false,note:""};
const online={state:undefined,players:{},actions:{}};   // state undefined = not loaded, null = none
const local={state:null,names:[],opts:{}};
const ui={seatCode:"",seatKey:"",peek:false,name:"",newName:"",counts:null,dealShown:false,out:undefined,timer:180,timerOn:false,confirmEnd:false,help:null,rename:false,code:"",confirm:null,copied:false,qr:null,flipped:"",deadKey:"",lastKey:undefined,autoKey:"",sceneKey:""};

const S=()=>mode==="local"?local.state:online.state;
const opts=()=>{const s=S();return {...DEF,...(mode==="local"?(s?s.opts:local.opts):(s&&s.opts))}};
const TH=()=>ART.themes[opts().theme]||ART.themes.woodcut;
function ctrlId(){const s=S();if(!s)return null;if(mode==="online")return s.ctrl||null;if(s.modId)return s.modId;return s.phase==="lobby"?(lobbyIds()[0]||null):(s.ctrl||null)}
const isHost=()=>mode==="local"?true:!!S()&&ctrlId()===me;
const fullView=()=>mode==="local"||(!!S()&&me==="mod");
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nm=id=>{const s=S();return esc((s&&s.names&&s.names[id])||(online.players[id]&&online.players[id].name)||"Someone")};
const sfx=n=>{try{if(typeof SFX==="object")SFX.play(n)}catch(e){}};
const soundOn=()=>typeof SFX==="object"&&SFX.on;
const SPK=on=>`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h2.5L8 3v10L4.5 10H2z" fill="currentColor"/>${on?`<path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6.3 6.3 0 0 1 0 9"/>`:`<path d="M10.5 6l4 4M14.5 6l-4 4"/>`}</svg>`;
/* background sound: by default only on the device that runs the room, so a table does not get five copies */
const ambHere=()=>{if(typeof SFX!=="object")return false;if(SFX.amb!=null)return SFX.amb;return !(mode==="online"&&roomCode&&S())||isHost()};
function ambTrack(){
  const s=mode===null?null:S();if(!s)return "menu";
  switch(s.phase){case "lobby":return "tavern";case "night":return "dark";case "day":return ui.timerOn&&ui.timer<=30?"tension":"square";
    case "vote":return "tension";case "over":return s.winner==="wolves"?"dark":"morning"}
  return "wind";
}
const ambSync=()=>{try{if(typeof SFX==="object")SFX.ambient(ambHere()?ambTrack():null)}catch(e){}};
const ambLink=()=>typeof SFX==="object"&&SFX.on?`<button class="link" data-act="amb">${ambHere()?"Background sound: on":"Background sound: off"}</button>`:"";
const tr=h=>typeof I18N==="object"?I18N.html(h):h;
const otherLang=()=>typeof I18N==="object"&&I18N.lang==="id";
const rid=()=>Math.random().toString(36).slice(2,10);
const tag=r=>`<span class="tag ${r}">${ROLES[r].name}</span>`;
const ic=(n,size=22)=>`<span class="stamp" aria-hidden="true">${((TH().icons||ART.icons)[n]||ART.icons[n]||"").replace(/width="\d+" height="\d+"/,`width="${size}" height="${size}"`)}</span>`;

/* ---------- rules ---------- */
function counts(n){const c=opts().counts;return c&&countsOk(c,n)?c:defaultCounts(n)}
function defaultCounts(n){return {wolf:n>=12?3:n>=7?2:1,doc:1,seer:1}}
function countsOk(c,n){return c.wolf>=1&&c.wolf+c.doc+c.seer<=n&&c.wolf*2<n&&n>=4}
function aliveIds(s){return s.order.filter(id=>s.alive[id])}
function holder(s,role){return s.order.find(id=>s.roles[id]===role&&s.alive[id])}
function winnerOf(s){
  const a=aliveIds(s),w=a.filter(id=>s.roles[id]==="wolf").length;
  if(w===0)return "village"; if(w>=a.length-w)return "wolves"; return null;
}
function myAction(id,phase){
  if(!V||id==null)return null;
  const m=phase==="night"?V.night:V.vote,d=phase==="night"?V.nightDone:V.voteDone;
  if(m&&id in m)return {target:m[id]};
  return d&&d.includes(id)?{target:null}:null;
}
function wolfTally(){
  const s=S(),t={};
  for(const id of aliveIds(s)){
    const a=myAction(id,"night");
    if(a&&a.target&&s.roles[id]==="wolf"&&s.alive[a.target])t[a.target]=(t[a.target]||0)+1;
  }
  return Object.entries(t).sort((x,y)=>y[1]-x[1]);
}
function derived(){
  const s=S(),out={};
  if(mode!=="online"||!s)return out;
  for(const id of aliveIds(s)){
    const a=myAction(id,"night"); if(!a||!a.target||!s.alive[a.target])continue;
    const r=s.roles[id];
    if(r==="doc"&&a.target!==s.lastSaved)out.doc=a.target;
    if(r==="seer"&&a.target!==id)out.seer=a.target;
  }
  const top=wolfTally();
  if(top.length&&(top.length===1||top[0][1]>top[1][1]))out.wolf=top[0][0];
  return out;
}
function autoPicks(){
  const d=derived();
  if(!d.wolf){const top=wolfTally().filter((x,i,a)=>x[1]===a[0][1]);if(top.length)d.wolf=top[Math.floor(Math.random()*top.length)][0]}
  return d;
}
function eff(k){const s=S();return s.picks&&k in s.picks?s.picks[k]:derived()[k]}
function voteTally(){
  const s=S(),t={};
  for(const id of aliveIds(s)){const a=myAction(id,"vote");if(a&&a.target&&s.alive[a.target])(t[a.target]=t[a.target]||[]).push(id)}
  return t;
}
function voteLeader(){
  const top=Object.entries(voteTally()).sort((x,y)=>y[1].length-x[1].length);
  return top.length&&(top.length===1||top[0][1].length>top[1][1].length)?top[0][0]:null;
}
const votedCount=()=>aliveIds(S()).filter(id=>myAction(id,"vote")).length;
function tallyText(t){
  const e=Object.entries(t||{}).sort((a,b)=>b[1]-a[1]);
  return e.length?"Votes: "+e.map(([id,n])=>`${nm(id)} ${n}`).join(", ")+".":"";
}
const roleOf=(s,id)=>s.roles&&s.roles[id]?ROLES[s.roles[id]].name:"player";
function newsText(s){
  const n=s.news; if(!n)return "";
  if(n.kind==="removed")return `${nm(n.id)} was removed from the game. They were a ${roleOf(s,n.id)}.`;
  if(n.kind==="night"){
    if(n.id)return `${nm(n.id)} was killed in the night. They were a ${roleOf(s,n.id)}.`;
    return n.saved?"The werewolves attacked, but the doctor saved their victim. Nobody died.":"A quiet night. Nobody died.";
  }
  return (n.id?`The village voted out ${nm(n.id)}. They were a ${roleOf(s,n.id)}.`:"The village could not agree. Nobody was voted out.")+" "+tallyText(n.tally);
}
function newsBlock(s){
  const n=s.news; if(!n)return "";
  const i=n.kind==="night"?(n.id?"claw":n.saved?"shield":"moon"):(n.id?"grave":"bell");
  return `<div class="news">${ic(i,34)}<p class="big">${newsText(s)}</p></div>`;
}

/* ---------- saving ---------- */
function save(s){local.state=s;persist();render()}
function apiError(e){
  sfx("error");
  const m=(e&&e.message)||"";
  net.note=/slow down/.test(m)?"Too many tries. Wait a minute, then try again.":/name taken/.test(m)?"That name is already taken at this table.":/name needed/.test(m)?"Type a name of 1 to 20 letters or digits.":/room full/.test(m)?"This room is full.":/not enough players/.test(m)?"You need at least 4 players.":/pick a victim/.test(m)?"Choose the werewolves' victim first.":/Failed to fetch|NetworkError|network/i.test(m)?"The game server cannot be reached. Check your connection.":"The server did not allow that.";
  render();
}
// one request at a time, then refresh what this device may see
function api(fn,args){
  const run=async()=>{
    const {data,error}=await sb.rpc(fn,{p_code:roomCode,...(args||{})});
    if(error){apiError(error);return null}
    net.note="";await poll(true);return data==null?true:data;
  };
  const p=busy.then(run,run);busy=p.catch(()=>{});return p;
}
async function poll(force){
  if(!sb||mode!=="online"||!roomCode)return;
  if(!force&&typeof document.hidden==="boolean"&&document.hidden)return;
  const {data,error}=await sb.rpc("ww_view",{p_code:roomCode});
  if(error){if(online.state===undefined)apiError(error);return}
  const pc=data&&data.state&&data.state.phase==="lobby"?Object.keys(data.players||{}).length:-1;
  if(pc>ui.lobbyN&&ui.lobbyN>=0&&ui.lobbyRoom===roomCode)sfx("join");
  ui.lobbyN=pc;ui.lobbyRoom=roomCode;
  const ak=JSON.stringify((data&&data.asks)||"");
  if(ak!==ui.asksKey){ui.asksKey=ak;if(data&&data.asks&&data.asks.length)sfx("notify")}
  V=data;
  if(!data){online.state=null;online.players={};me=null}
  else{me=data.me;online.state=data.state;online.players=data.players||{}}
  const sig=JSON.stringify(data&&{...data,modAway:data.modAway>20?Math.floor(data.modAway/10):0,ctrlAway:data.ctrlAway>20?Math.floor(data.ctrlAway/10):0});
  if(sig!==lastSig){lastSig=sig;render()}
}
function setRoom(c){
  roomCode=c;V=null;lastSig="";online.state=c?undefined:null;online.players={};me=null;net.note="";
  try{history.replaceState(null,"",c?"#"+c:location.pathname)}catch(e){try{location.hash=c}catch(e2){}}
  render();if(c)poll(true);
}
async function createRoom(){
  const {data,error}=await sb.rpc("ww_create_room");
  if(error)return apiError(error);
  setRoom(data);
}
function persist(){try{localStorage.setItem(LS,JSON.stringify(local))}catch(e){}}
function step(fn){edit(s=>{const snap=JSON.parse(JSON.stringify(s));delete snap.prev;fn(s);s.prev=snap})}
function remember(n){try{localStorage.setItem("ww-name",n)}catch(e){}}
function edit(fn){const s=JSON.parse(JSON.stringify(S()));s.log=s.log||[];fn(s);save(s)}
function setOpt(k,v){
  local.opts={...opts(),[k]:v};persist();render();
}

/* ---------- host moves ---------- */
function lobbyIds(){
  if(mode==="local")return local.names.map((_,i)=>"p"+i);
  return Object.keys(online.players).sort((a,b)=>(online.players[a].at||0)-(online.players[b].at||0)||(a<b?-1:1));
}

function deal(){
  const ids=lobbyIds(),c=counts(ids.length);
  if(!countsOk(c,ids.length))return;
  const deck=[];
  for(const r of ["wolf","doc","seer"])for(let i=0;i<c[r];i++)deck.push(r);
  while(deck.length<ids.length)deck.push("vil");
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  const cur=S();
  const s={gameId:rid(),modId:mode==="local"?"mod":(cur.modId||null),modName:cur&&cur.modName||null,ctrl:mode==="local"?"mod":ctrlId(),opts:opts(),phase:mode==="local"?"deal":"reveal",round:1,order:ids,names:{},roles:{},alive:{},picks:{},lastSaved:null,news:null,winner:null,dealIdx:0,log:[],pending:null,tally:null};
  ids.forEach((id,i)=>{s.names[id]=mode==="local"?local.names[i]:online.players[id].name;s.roles[id]=deck[i];s.alive[id]=true});
  save(s);
}
function resolveNight(t,d,c){
  step(s=>{
    const killed=t&&t!==d?t:null;
    if(killed)s.alive[killed]=false;
    s.log.push({r:s.round,k:"night",wolf:t||null,doc:d||null,seer:c||null,killed});
    s.lastSaved=d||null;s.news={kind:"night",id:killed,saved:!!t&&t===d};s.picks={};
    s.winner=winnerOf(s);s.phase=s.winner?"over":"day";
  });
}
function applyOut(s,id,tally){
  if(id)s.alive[id]=false;
  s.news={kind:"vote",id:id||null,tally};s.log.push({r:s.round,k:"vote",out:id||null,tally});
  s.pending=null;s.tally=null;s.winner=winnerOf(s);
  if(s.winner)s.phase="over";else{s.phase="night";s.round++;s.picks={}}
}
function closeVote(id){
  const t={};for(const [k,v] of Object.entries(mode==="online"?voteTally():{}))t[k]=v.length;
  step(s=>{
    if(id&&opts().lastWords){s.phase="lastwords";s.pending=id;s.tally=t}
    else applyOut(s,id,t);
  });
}
function backToLobby(){
  ui.counts=null;
  if(mode==="local"){local.opts=opts();local.state=null;persist();render()}
  else{const s=S();save({gameId:rid(),modId:s.modId||null,modName:s.modName||null,phase:"lobby",opts:opts()})}
}

/* ---------- views ---------- */
function head(title,sub,icon){
  return `<header class="stack" style="gap:8px"><span class="eyebrow row" style="gap:8px">${icon?ic(icon):""}${esc(sub)}</span><h2>${title}</h2></header>`;
}
function vHelp(){
  const c=TH().cards;
  return head("How to play","The rules on one page","paw")+
  `<p style="font-size:19px">A few players are secretly werewolves. The village has to find them before the pack takes over.</p>
  <h3>The four cards</h3>
  <div class="howcards">${["wolf","doc","seer","vil"].map(r=>`<div class="howcard"><span class="art">${c[r]||""}</span><b>${ROLES[r].name}</b><span class="small">${ROLES[r].blurb}</span></div>`).join("")}</div>
  ${HELP.map(([i,t,b])=>`<div class="news" style="align-items:flex-start">${ic(i,34)}<div class="stack" style="gap:4px"><h3>${esc(t)}</h3><p>${esc(b)}</p></div></div>`).join("")}
  <button class="btn" data-act="back">Back</button>`;
}
function bar(){
  const s=S(),inHelp=ui.help!=null;
  const canBack=inHelp||(mode==="local"&&!s)||(mode==="online"&&(!roomCode||!s||s.phase==="lobby"));
  let left=`<span></span>`;
  if(canBack)left=`<button data-act="back"><span aria-hidden="true">←</span> ${inHelp?"Back":"Main menu"}</button>`;
  else if(s&&s.phase!=="deal"){
    const p=s.phase,l=p==="reveal"?"Cards dealt":p==="night"?`Night ${s.round}`:p==="day"?`Day ${s.round}`:p==="vote"?`Vote, day ${s.round}`:p==="lastwords"?"Last words":"Game over";
    left=`<span class="status">${ic(p==="night"||p==="reveal"?"moon":p==="day"?"sun":p==="over"?"grave":"bell",18)}<b>${l}</b><span class="dim">${aliveIds(s).length} of ${s.order.length} alive</span>${s.paused?`<span class="tag">Paused</span>`:""}</span>`;
  }
  return `<nav class="bar" aria-label="Game menu">${left}<span class="row" style="gap:14px;flex-wrap:nowrap"><button data-act="lang" class="lang" aria-label="Switch language to Indonesian">${otherLang()?"EN":"ID"}</button>${typeof SFX==="object"?`<button data-act="sound" class="lang" aria-pressed="${soundOn()}" aria-label="${soundOn()?"Mute sound":"Turn sound on"}">${SPK(soundOn())}</button>`:""}${inHelp?"":`<button data-act="help">How to play</button>`}</span></nav>`;
}
function waiting(kind){
  const s=S(),w=aliveIds(s).filter(id=>!myAction(id,kind));
  return mode==="online"&&w.length?`<p class="small dim">Waiting for ${w.map(nm).join(", ")}.</p>`:"";
}
function deckPreview(n){
  const c=counts(n),v=Math.max(n-c.wolf-c.doc-c.seer,0),cards=TH().cards;
  return `<div class="deck">${[["wolf",c.wolf],["doc",c.doc],["seer",c.seer],["vil",v]].filter(x=>x[1]>0).map(([r,k])=>`<div class="mini"><span class="art">${cards[r]||""}</span><b>${k} ${k===1?ROLES[r].name:ROLES[r].plural}</b></div>`).join("")}</div>`;
}
function inviteStrip(){
  if(ui.qrFor!==roomCode){ui.qrFor=roomCode;ui.qr=qrSvg(inviteUrl())}
  return `<div class="row between" style="align-items:flex-start;flex-wrap:nowrap"><div class="stack" style="gap:8px"><span class="small dim">Room code</span><b style="font:700 34px/1 var(--display);letter-spacing:.12em">${esc(roomCode)}</b>
  <span class="small dim">Send the link, share the code, or let a friend scan the square.</span>
  <button class="btn ghost" data-act="copy">${ui.copied===true?"Link copied":"Copy invite link"}</button>${ui.copied==="show"?`<span class="small" style="overflow-wrap:anywhere">${esc(inviteUrl())}</span>`:""}</div>${ui.qr?`<div class="qr" role="img" aria-label="QR code for the invite link">${ui.qr}</div>`:""}</div>`;
}
function vLanding(){
  return `<header class="stack" style="gap:14px;align-items:center">${ic("paw",56)}<h1>Werewolf Table</h1>
  <p class="dim" style="font-size:19px;max-width:420px">Somebody at this table is a werewolf. Find them before the village runs out of villagers.</p></header>
  <div class="menu">
  <button class="btn" data-act="online" ${net.ready?"":"disabled"}>${net.ready?(roomCode?"Return to the table":"Play"):net.resolved?"Play is unavailable":"Connecting…"}</button>
  <button class="btn ghost" data-act="local">One-phone game</button>
  <button class="btn ghost" data-act="help">How to play</button></div>
  ${net.resolved&&!net.ready?`<p class="note" style="max-width:380px">${esc(net.note||"The game server cannot be reached right now. The one-phone game still works.")}</p>`:""}
  <p class="small dim">For 4 or more players, each on their own phone or laptop.</p>
  <div class="row" style="gap:18px;justify-content:center"><button class="link" data-act="lang">${otherLang()?"English":"Bahasa Indonesia"}</button>${typeof SFX==="object"?`<button class="link" data-act="sound">${soundOn()?"Sound: on":"Sound: off"}</button>`:""}${ambLink()}</div>`;
}
function vEnter(){
  return head("Find a table","Play","paw")+(net.note?`<p class="note">${esc(net.note)}</p>`:"")+
  `<div class="panel"><h3>Start a new room</h3><p class="small dim">You get a code and a link to send to your friends.</p><button class="btn" data-act="create">Create a room</button></div>
  <div class="panel"><h3>Join a room</h3><label class="small dim" for="code">Room code</label>
  <div class="row"><input type="text" id="code" maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="For example K7M2QX" value="${esc(ui.code)}"><button class="btn" data-act="joincode">Open</button></div></div>`;
}
const moved=id=>online.players[id]&&online.players[id].moved?` <span class="small dim">new device</span>`:"";
function reclaim(k){
  return api("ww_reclaim",{p_key:k}).then(r=>{
    if(r==="ok"){ui.confirm=null;ui.seatCode=""}
    else if(r==="no")net.note="That seat code is not right. Check it on your old device.";
    else if(r==="busy")net.note="This device already has a seat in this game.";
    render();
  });
}
function seatTools(inner){
  if(mode!=="online"||!V||!V.seat||me==null)return "";
  if(ui.confirm!=="seat")return `<button class="link" data-act="seatshow">Move to another device</button>`;
  if(ui.sqFor!==V.seat){ui.sqFor=V.seat;ui.sq=qrSvg(seatUrl())}
  return `<div class="${inner?"stack":"panel"}"><h3>Move to another device</h3>
  <p class="small">Scan this square with the other device. Or open the room there, choose “I had a seat here”, and type this seat code. This device then gives up the seat.</p>
  <div class="row between" style="align-items:flex-start;flex-wrap:nowrap"><div class="stack" style="gap:8px"><span class="small dim">Seat code</span><b style="font:700 30px/1 var(--display);letter-spacing:.12em">${esc(V.seat.slice(0,4))} ${esc(V.seat.slice(4))}</b></div>${ui.sq?`<div class="qr" role="img" aria-label="QR code that moves your seat">${ui.sq}</div>`:""}</div>
  <p class="small dim">Keep it to yourself. Whoever has this code can take your seat and see your card.</p>
  <button class="link" data-act="cancel">Close</button></div>`;
}
function lostPanel(){
  const s=S(),asked=V&&V.asked;
  if(!s||mode!=="online")return "";
  if(ui.confirm!=="lost"&&!asked)return `<button class="link" data-act="lostshow">I had a seat here</button>`;
  const ids=(s.phase==="lobby"?lobbyIds():s.order).filter(id=>id!==me&&online.players[id]&&online.players[id].away);
  let h=`<div class="panel"><h3>Get your seat back</h3><label class="small dim" for="seatcode">Seat code from your old device</label>
  <div class="row"><input type="text" id="seatcode" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="8 letters and digits" value="${esc(ui.seatCode)}"><button class="btn" data-act="reclaim">Take my seat</button></div>`;
  if(asked)h+=`<p class="note">You asked for the seat of ${nm(asked)}. Tell the table it is you, then wait for someone there to agree.</p>`;
  else if(ids.length)h+=`<p class="small dim">No code? Tap your name and the table can hand the seat over. Only seats whose device has gone quiet are listed.</p><div class="chips">${ids.map(id=>`<button class="chip" data-act="askseat" data-id="${esc(id)}">${nm(id)}</button>`).join("")}</div>`;
  else h+=`<p class="small dim">No code? Close the game on your old device and wait half a minute. Your name then shows up here.</p>`;
  return h+(asked?"":`<button class="link" data-act="cancel">Close</button>`)+`</div>`;
}
function seatAsks(){
  if(mode!=="online"||!V||!V.asks||!V.asks.length||!S())return "";
  return V.asks.map(a=>`<div class="note">${a.n>1?`${a.n} devices are asking for the seat of ${nm(a.pid)}. Refuse, then have ${nm(a.pid)} ask again.`:`A new device is asking for the seat of ${nm(a.pid)}, whose own device has gone quiet. Agree only if ${nm(a.pid)} is the one asking.`}
  <div class="row" style="margin-top:8px">${a.n>1?"":`<button class="btn" data-act="seatyes" data-id="${esc(a.pid)}">Hand over the seat</button>`}<button class="btn ghost" data-act="seatno" data-id="${esc(a.pid)}">Refuse</button></div></div>`).join("");
}
function captainNote(){
  const s=S();
  if(mode!=="online"||!s||s.modId||!V||!(V.ctrlAway>25)||!s.ctrl||s.ctrl===me||!s.order||!s.order.includes(me))return "";
  const can=V.ctrlAway>=100;
  return `<div class="note">${nm(s.ctrl)} holds the room controls and has not been seen for ${can?"over 100":Math.floor(V.ctrlAway/10)*10} seconds. ${can?"You can take the controls.":"After 100 seconds any player can take the controls."}${can?`<br><button class="btn ghost" data-act="takeover" style="margin-top:8px">Take the room controls</button>`:""}</div>`;
}
function awayNote(){
  const s=S();
  if(!s||!s.modId||me==="mod"||!V||!(V.modAway>25))return "";
  const can=V.modAway>=100&&online.players[me];
  return `<div class="note">The moderator has not been seen for ${V.modAway>=100?"over 100":Math.floor(V.modAway/10)*10} seconds${s.phase!=="lobby"&&s.phase!=="over"?", so the game is paused":""}. ${can?"You can hand the game to the app.":"After 100 seconds any player can hand the game to the app."}${can?`<br><button class="btn ghost" data-act="takeover" style="margin-top:8px">Let the app take over</button>`:""}</div>`;
}
function nameRow(a,label){
  return `<div class="row"><input type="text" id="name" maxlength="40" placeholder="Your name" value="${esc(ui.name)}"><button class="btn" data-act="${a}" ${net.canWrite?"":"disabled"}>${label}</button></div>`;
}
function villageList(s){
  const known=id=>s.roles&&s.roles[id]&&id!==me?tag(s.roles[id]):"";
  return `<div class="list">${s.order.map(id=>`<div><span class="${s.alive[id]?"":"dead"}">${nm(id)}${id===me?" (you)":""}${s.alive[id]&&online.players[id]&&online.players[id].away?` <span class="small dim">away</span>`:""}${moved(id)}</span><span class="row" style="gap:6px">${known(id)}${s.alive[id]?"":ic("grave",16)}</span></div>`).join("")}</div>`;
}
function optRow(label,k,choices){
  const o=opts();
  return `<div class="stack" style="gap:6px"><span class="small dim">${label}</span><div class="chips">${choices.map(([v,l])=>`<button class="chip" data-act="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${l}</button>`).join("")}</div></div>`;
}
function optsSummary(){
  const o=opts(),row=(k,v)=>`<dt>${k}</dt><dd>${v}</dd>`;
  return `<dl class="facts">${row("Theme",(THEMES.find(t=>t[0]===o.theme)||THEMES[0])[1])}${row("Voting",o.voting==="secret"?"Secret":"Open")}${row("Discussion timer",o.timer?`${o.timer/60} minutes`:"Off")}${row("Last words",o.lastWords?"On":"Off")}</dl>`;
}
function vSetup(n){
  const c=counts(n),ok=countsOk(c,n),vil=n-c.wolf-c.doc-c.seer;
  const st=(k,l)=>`<div class="row between"><span>${l}</span><span class="stepper"><button data-act="dec" data-k="${k}" aria-label="Fewer ${l}">−</button><span class="count">${c[k]}</span><button data-act="inc" data-k="${k}" aria-label="More ${l}">+</button></span></div>`;
  return `<div class="panel"><h3>Game options</h3>
  ${optRow("Theme for the whole room","theme",THEMES)}
  ${mode==="online"?optRow("Voting","voting",[["open","Open"],["secret","Secret"]]):""}
  ${optRow("Discussion timer","timer",[[0,"No timer"],[180,"3 min"],[300,"5 min"]])}
  ${optRow("Last words before a voted-out player's card is shown","lastWords",[[true,"On"],[false,"Off"]])}
  <p class="small dim" style="margin-top:6px">The deck for ${n} player${n===1?"":"s"}</p>
  ${st("wolf","Werewolves")}${st("doc","Doctor")}${st("seer","Seer")}
  <div class="row between"><span>Villagers</span><span class="count">${Math.max(vil,0)}</span></div>
  ${ok?"":`<p class="note">${n<4?`${4-n} more player${4-n===1?"":"s"} needed to start.`:"Werewolves must be fewer than half the table, and the deck cannot be larger than the table."}</p>`}
  <button class="btn" data-act="deal" ${ok?"":"disabled"}>Deal the cards</button></div>`;
}
function vLocalSetup(){
  return head("Who is at the table?","One-phone game","paw")+
  `<div class="row"><input type="text" id="newname" maxlength="20" placeholder="Player name" value="${esc(ui.newName)}"><button class="btn" data-act="addname">Add</button></div>
  ${local.names.length?`<div class="list">${local.names.map((n,i)=>`<div><span>${esc(n)}</span><button class="link" data-act="rmname" data-i="${i}">Remove</button></div>`).join("")}</div>`:`<p class="note">Add every player except the moderator.</p>`}
  ${vSetup(local.names.length)}
  ${net.ready?`<button class="link" data-act="online">Play on your own phones instead</button>`:""}`;
}
function roleFace(r,extra){
  return `<span class="art">${TH().cards[r]||""}</span><span class="rolename">${ROLES[r].name}</span><p>${ROLES[r].blurb}</p>${extra?`<div class="extra">${extra}</div>`:""}`;
}
function vDeal(){
  const s=S(),id=s.order[s.dealIdx],r=s.roles[id];
  if(!ui.dealShown)return head(`Pass the phone to ${nm(id)}`,`Card ${s.dealIdx+1} of ${s.order.length}`)+
    `<div class="card"><span class="back">${TH().cards.back||""}</span><span class="small">Make sure nobody else can see the screen.</span></div>
     <button class="btn" data-act="dealshow">I am ${nm(id)}. Show my card</button>`;
  const pack=r==="wolf"?s.order.filter(x=>s.roles[x]==="wolf"&&x!==id):[];
  return head(`${nm(id)}, this is you`,"Memorise it")+
    `<div class="card up">${roleFace(r,pack.length?`<b>Your pack:</b> ${pack.map(nm).join(", ")}`:"")}</div>
     <button class="btn" data-act="dealnext">Hide my card${s.dealIdx+1<s.order.length?" and pass it on":" and hand it to the moderator"}</button>`;
}
function vLobby(){
  const s=S(),joined=me!=null&&!!online.players[me],iAmMod=!!s&&me==="mod",ids=lobbyIds(),ctrl=ctrlId(),n=ids.length,seatTaken=!!(s&&s.modId);
  let h=head("The village gathers","Lobby","paw");
  if(net.note)h+=`<p class="note">${esc(net.note)}</p>`;
  if(s===undefined)return h+`<p class="dim">Loading the table…</p>`;
  if(s)h+=awayNote();
  if(!s)return h+`<p class="note">No room has the code ${esc(roomCode)}. Check it with whoever invited you.</p><button class="btn" data-act="leaveroom">Try another code</button>`;
  let you;
  if(iAmMod)you=`<p class="big">You are moderating.</p><p class="small dim">You see every card and run the nights. You do not get a card.</p><button class="btn ghost" data-act="stepdown">Switch to playing</button>`;
  else if(joined&&ui.rename)you=nameRow("savename","Save name");
  else if(joined&&ui.confirm==="mod")you=`<p>Moderate this game? You will see every card and will not play.</p><div class="row"><button class="btn" data-act="takemod">Yes, moderate</button><button class="btn ghost" data-act="cancel">Keep playing</button></div>`;
  else if(joined)you=`<p class="big">You are playing as ${nm(me)}.</p>${V&&V.stats?`<p class="small dim">Your record on this device: ${V.stats.games} game${V.stats.games===1?"":"s"}, ${V.stats.wins_village+V.stats.wins_wolves} won.</p>`:""}<div class="row" style="gap:18px"><button class="link" data-act="rename">Change name</button>${seatTaken?"":`<button class="link" data-act="askmod">Switch to moderating</button>`}<button class="link" data-act="leave">Leave the table</button></div>`;
  else you=`<label class="small dim" for="name">Your name</label><div class="row"><input type="text" id="name" maxlength="40" placeholder="Type your name" value="${esc(ui.name)}"></div>
    <div class="row"><button class="btn" data-act="join" ${net.canWrite?"":"disabled"}>Join as a player</button><button class="btn ghost" data-act="takemod" ${net.canWrite&&!seatTaken?"":"disabled"}>Moderate the game</button></div>
    ${seatTaken?`<p class="small dim">${esc(s.modName||"Someone")} is already moderating.</p>`:`<p class="small dim">A moderator sees every card and runs the nights. With no moderator, the app does it.</p>`}${lostPanel()}`;
  h+=`<div class="panel"><h3>You</h3>${you}${(iAmMod||joined)&&!ui.rename&&ui.confirm!=="mod"?seatTools(true):""}</div>`;
  const modLine=seatTaken?(iAmMod?"You are the moderator, and set the options and deal.":`${esc(s.modName||"Someone")} is the moderator, and sets the options and deals.`)
    :`No moderator, so the app runs the nights. ${ctrl?(ctrl===me?"You set the options and deal, as the first player in.":nm(ctrl)+" sets the options and deals, as the first player in."):""}`;
  h+=`<div class="panel"><h3>The table</h3>${inviteStrip()}<p>${modLine}</p><h3>Players (${n})</h3>`+
    (n?`<div class="list">${ids.map(id=>`<div><span>${nm(id)}${id===me?" (you)":""}${online.players[id].away?` <span class="small dim">away</span>`:""}${moved(id)}</span>${isHost()&&id!==me?`<button class="link" data-act="kick" data-id="${esc(id)}">Remove</button>`:""}</div>`).join("")}</div>`:`<p class="note">Nobody has joined yet.</p>`)+
    (n<4?`<p class="note">${4-n} more player${4-n===1?"":"s"} needed to start.</p>`:`<h3>In the deck</h3>${deckPreview(n)}`)+`</div>`;
  if(isHost())h+=vSetup(n);
  else if(s)h+=`<div class="panel"><h3>Game options</h3>${optsSummary()}</div>`;
  h+=`<button class="link" data-act="leaveroom">Leave this room and open another</button>`;
  return h;
}
function seats(){
  const s=S();
  return `<div class="grid">${s.order.map(id=>`<div class="seat ${s.alive[id]?"":"out"}"><b class="${s.alive[id]?"":"dead"}">${nm(id)}${moved(id)}</b><span class="row" style="gap:6px">${tag(s.roles[id])}${s.alive[id]?"":ic("grave",16)}</span></div>`).join("")}</div>`;
}
const seenCount=()=>{const s=S();return s.order.filter(id=>online.players[id]&&online.players[id].seen).length};
function vModReveal(){
  const s=S();
  return head("The cards are out","Moderator","paw")+`<p class="note">${seenCount()} of ${s.order.length} players have looked at their card.</p>
  <button class="btn" data-act="begin">Begin night one</button><h3>Every card</h3>`+seats()+endLink();
}
function pickStep(k,title,script,cands,extra){
  const sel=eff(k);
  return `<div class="panel"><h3>${title}</h3><p class="script">${script}</p>
  <div class="chips">${cands.map(c=>`<button class="chip" data-act="pick" data-k="${k}" data-id="${esc(c.id)}" aria-pressed="${sel===c.id}" ${c.off?"disabled":""}>${nm(c.id)}</button>`).join("")}</div>${extra||""}</div>`;
}
function vModNight(){
  const s=S(),a=aliveIds(s),d=derived();
  const wolves=a.filter(id=>s.roles[id]==="wolf"),doc=holder(s,"doc"),seer=holder(s,"seer");
  let h=head(`Night ${s.round}`,"Moderator","moon")+newsBlock(s);
  h+=`<p class="script">“Night falls. Everyone, close your eyes.”</p>`;
  if(mode==="online"){
    const locked=a.filter(id=>myAction(id,"night")).length;
    h+=`<p class="note">${locked} of ${a.length} players have locked in a pick on their phone. Picks fill in below; tap a name to override.</p>${waiting("night")}`;
  }
  let wx="";
  if(mode==="online"){
    const rows=wolves.map(id=>{const x=myAction(id,"night");return x?`${nm(id)} picked ${nm(x.target)}.`:`${nm(id)} has not picked yet.`}).join(" ");
    wx=`<p class="small dim">${rows}${wolves.length>1&&!d.wolf&&wolves.every(id=>myAction(id,"night"))?" (the pack is split, you decide)":""}</p>`;
  }
  h+=pickStep("wolf","Werewolves","“Werewolves, wake up and choose your victim.”",a.map(id=>({id})),wx);
  h+=doc?pickStep("doc","Doctor","“Doctor, wake up. Who will you protect?”",a.map(id=>({id,off:id===s.lastSaved})),s.lastSaved?`<p class="small dim">${nm(s.lastSaved)} was protected last night and cannot be chosen again.</p>`:"")
    :`<div class="panel"><h3>Doctor</h3><p class="script">“Doctor, wake up. Who will you protect?”</p><p class="small dim">The doctor is dead. Say the line anyway, pause, and move on.</p></div>`;
  const sp=eff("seer");
  h+=seer?pickStep("seer","Seer","“Seer, wake up. Who do you want to check?”",a.filter(id=>id!==seer).map(id=>({id})),
      sp?`<p class="row" style="gap:8px">${ic("eye")}<b>${nm(sp)} is ${s.roles[sp]==="wolf"?"a werewolf. Nod.":"not a werewolf. Shake your head."}</b></p>`:"")
    :`<div class="panel"><h3>Seer</h3><p class="script">“Seer, wake up. Who do you want to check?”</p><p class="small dim">The seer is dead. Say the line anyway, pause, and move on.</p></div>`;
  h+=`<button class="btn" data-act="resolve" ${eff("wolf")?"":"disabled"}>End the night</button>${eff("wolf")?"":`<p class="small dim">Choose the werewolves' victim to continue.</p>`}`;
  return h+`<h3>Every card</h3>`+seats()+endLink();
}
function timerPanel(title){
  const m=Math.floor(ui.timer/60),sec=String(ui.timer%60).padStart(2,"0");
  return `<div class="panel"><h3 class="row" style="gap:8px">${ic("hourglass")}${title}</h3><div class="row between"><span class="timer" id="timer">${m}:${sec}</span>
  <span class="row"><button class="btn ghost" data-act="timer">${ui.timerOn?"Pause":"Start"}</button><button class="btn ghost" data-act="timerreset">Reset</button></span></div></div>`;
}
function lastWordsPanel(){
  const s=S();
  return `<div class="panel"><h3 class="row" style="gap:8px">${ic("hourglass")}Last words</h3><p>${nm(s.pending)} has been voted out and gets 20 seconds to speak before their card is shown.</p>
  <div class="row between"><span class="timer" id="timer">0:${String(ui.timer).padStart(2,"0")}</span><button class="btn danger" data-act="reveal">Show their card</button></div></div>`;
}
function vModDay(){
  const s=S(),a=aliveIds(s);
  let h=head(s.phase==="day"?`Day ${s.round}`:`Vote, day ${s.round}`,"Moderator",s.phase==="day"?"sun":"bell")+newsBlock(s);
  if(s.phase==="day"){
    h+=`<p class="script">“Everyone, wake up.”</p>${opts().timer?timerPanel("Discussion"):""}<button class="btn" data-act="openvote">Open the vote</button>`;
  }else if(s.phase==="lastwords")h+=lastWordsPanel();
  else{
    const t=voteTally(),lead=voteLeader(),sel=ui.out===undefined?lead:ui.out;
    h+=`<div class="panel"><h3>Who is voted out?</h3>
    ${mode==="online"?`<p class="small dim">${opts().voting==="secret"?"Secret vote: only you can see the tally. ":""}${votedCount()} of ${a.length} have voted. The leader is preselected; tap to change it.</p>`:`<p class="small dim">Count raised hands, then tap the player.</p>`}
    <div class="chips">${a.map(id=>`<button class="chip" data-act="out" data-id="${esc(id)}" aria-pressed="${sel===id}">${nm(id)}${t[id]?` <span class="count">${t[id].length}</span>`:""}</button>`).join("")}</div>
    <div class="row"><button class="btn danger" data-act="elim" data-id="${esc(sel||"")}" ${sel?"":"disabled"}>${sel?`Vote out ${nm(sel)}`:"Pick a player"}</button>
    <button class="btn ghost" data-act="elim" data-id="">Nobody is voted out</button></div></div>`;
  }
  return h+`<h3>Every card</h3>`+seats()+endLink();
}
function endLink(){
  const s=S();if(!isHost()||!s||s.phase==="over")return "";
  let h=`<div class="panel"><h3>Captain's tools</h3><div class="row">`;
  if(mode==="online")h+=`<button class="btn ghost" data-act="pause">${s.paused?"Resume the game":"Pause the game"}</button>`;
  if(mode==="online"?s.canUndo:s.prev)h+=`<button class="btn ghost" data-act="undo">Undo the last step</button>`;
  h+=`</div>`;
  if(ui.confirm==="remove")h+=`<p class="small">Remove which player? Their card is shown to everyone and they are out of the game.</p><div class="chips">${aliveIds(s).map(id=>`<button class="chip" data-act="removeplayer" data-id="${esc(id)}">${nm(id)}</button>`).join("")}</div><button class="link" data-act="cancel">Cancel</button>`;
  else if(ui.confirmEnd)h+=`<div class="row"><span class="small dim">End this game for everyone?</span><button class="btn danger" data-act="endyes">End game</button><button class="btn ghost" data-act="endno">Keep playing</button></div>`;
  else h+=`<div class="row" style="gap:18px"><button class="link" data-act="askremove">Remove a player</button><button class="link" data-act="end">End this game</button></div>`;
  return h+`</div>`;
}
function awards(){
  const s=S(),L=s.log||[],out=[],by=r=>s.order.find(id=>s.roles[id]===r),seer=by("seer"),doc=by("doc");
  const found=new Set(L.filter(e=>e.k==="night"&&e.seer&&s.roles[e.seer]==="wolf").map(e=>e.seer)).size;
  if(seer&&found)out.push(["eye",`Sharpest eye: ${nm(seer)} found ${found} werewol${found>1?"ves":"f"}.`]);
  const saves=L.filter(e=>e.k==="night"&&e.wolf&&e.wolf===e.doc).length;
  if(doc&&saves)out.push(["shield",`Steady hands: ${nm(doc)} saved ${saves} li${saves>1?"ves":"fe"}.`]);
  const votes={};L.filter(e=>e.k==="vote").forEach(e=>{for(const [id,k] of Object.entries(e.tally||{}))votes[id]=(votes[id]||0)+k});
  const top=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0];
  if(top&&top[1]>=2)out.push(["bell",`Most suspected: ${nm(top[0])}, with ${top[1]} votes across the game.`]);
  if(L.some(e=>e.k==="night"&&e.killed&&s.roles[e.killed]==="wolf"))out.push(["claw","Friendly fire: the pack killed one of its own."]);
  const surv=aliveIds(s);if(surv.length)out.push(["sun",`Still standing: ${surv.map(nm).join(", ")}.`]);
  return out.map(([i,t])=>`<div class="news">${ic(i,28)}<p>${t}</p></div>`).join("");
}
function recap(){
  const s=S();
  return `<div class="recap">${(s.log||[]).map(e=>{
    if(e.k==="night")return `<p><b>Night ${e.r}.</b> ${e.wolf?`The wolves went for ${nm(e.wolf)}.`:"The wolves chose nobody."} ${e.doc?`The doctor protected ${nm(e.doc)}.`:""} ${e.seer?`The seer checked ${nm(e.seer)}: ${s.roles[e.seer]==="wolf"?"a werewolf":"not a werewolf"}.`:""} ${e.killed?`${nm(e.killed)} died.`:"Nobody died."}</p>`;
    if(e.k==="removed")return `<p><b>Round ${e.r}.</b> ${nm(e.out)} was removed from the game.</p>`;
    return `<p><b>Day ${e.r}.</b> ${e.out?`The village voted out ${nm(e.out)}, a ${ROLES[s.roles[e.out]].name}.`:"Nobody was voted out."} ${tallyText(e.tally)}</p>`;
  }).join("")}</div>`;
}
function vOver(){
  const s=S(),flip=ui.flipped!==s.gameId,n=lobbyIds().length;
  if(flip)setTimeout(()=>{ui.flipped=s.gameId},s.order.length*300+900);
  const ord=[...s.order].sort((a,b)=>(s.roles[a]==="wolf")-(s.roles[b]==="wolf"));
  const reveal=`<div class="reveal">${ord.map((id,i)=>`<div class="rcard${flip?" flip":""}${s.alive[id]?"":" out"}" style="animation-delay:${(i*0.3).toFixed(1)}s"><span class="art">${TH().cards[s.roles[id]]||""}</span><b>${nm(id)}</b><span>${ROLES[s.roles[id]].name}${s.alive[id]?"":", died"}</span></div>`).join("")}</div>`;
  let next;
  if(isHost())next=`<div class="panel"><h3>What next</h3><div class="row"><button class="btn" data-act="again" ${n>=4?"":"disabled"}>Play again, same setup</button><button class="btn ghost" data-act="endyes">Change options</button>${mode==="online"&&s.modId===me?`<button class="btn ghost" data-act="swapmod">Give up the moderator seat</button>`:""}</div></div>`;
  else next=captainNote()+`<p class="dim">Waiting for the next game to be set up. You keep your seat.</p><button class="link" data-act="leave">Leave the table</button>`;
  return head(s.winner==="wolves"?"The werewolves win":"The village wins","Game over",s.winner==="wolves"?"moon":"sun")+
  newsBlock(s)+`<p class="dim">${s.winner==="wolves"?"The pack now matches the villagers in number.":"Every werewolf is dead."}</p><h3>Who was who</h3>`+reveal+
  `<h3>Honours</h3>`+awards()+`<h3>How it happened</h3>`+recap()+next;
}
function vCard(){
  const s=S(),r=s.roles[me];
  if(!ui.peek)return `<div class="card" id="card" role="button" tabindex="0" aria-label="Hold to see your card"><span class="back">${TH().cards.back||""}</span><b>Hold to see your card</b><span class="small">Shield your screen first.</span></div>`;
  let x="";
  if(r==="wolf"){
    const pack=s.order.filter(id=>s.roles[id]==="wolf"&&id!==me);
    if(pack.length)x+=`<p><b>Your pack:</b> ${pack.map(id=>{const a=s.phase==="night"&&s.alive[id]?myAction(id,"night"):null;return nm(id)+(s.alive[id]?"":" (dead)")+(a&&a.target?`, who picked ${nm(a.target)}`:"")}).join(", ")}</p>`;
  }
  const a=myAction(me,"night"),n=V&&V.note;
  if(a&&a.target&&s.alive[me]){
    const t=a.target;
    if(n&&n.check)x+=`<p><b>Your check:</b> ${nm(n.check.target)} is ${n.check.role?(n.check.role==="wolf"?"a werewolf.":`the ${ROLES[n.check.role].name}.`):n.check.wolf?"a werewolf.":"not a werewolf."}</p>`;
    else if(r==="seer")x+=`<p><b>Your check:</b> you picked yourself, so you learn nothing.</p>`;
    else if(r==="wolf")x+=`<p><b>Your pick:</b> ${nm(t)}${t===me?" (yourself)":s.roles[t]==="wolf"?" (a packmate)":""}</p>`;
    else if(r==="doc")x+=`<p><b>Your pick:</b> ${nm(t)}${t===s.lastSaved?" was protected last night, so it does not count.":" is protected tonight."}</p>`;
    else x+=`<p><b>Your hunch:</b> ${nm(t)}.</p>`;
  }
  if(n&&n.went&&s.alive[me])x+=`<p><b>Last night</b> the wolves went for ${nm(n.went)}.</p>`;
  return `<div class="card up" id="card" role="button" tabindex="0">${roleFace(r,x)}</div>`;
}
function hostBar(){
  const s=S(),a=aliveIds(s);
  let h="";
  if(s.phase==="reveal")h=`<p class="note">${seenCount()} of ${s.order.length} players have looked at their card.</p><button class="btn" data-act="begin">Begin night one</button>`;
  else if(s.phase==="night")h=`<p class="note">${a.filter(id=>myAction(id,"night")).length} of ${a.length} players have picked. The night ends by itself when everyone has.</p><button class="btn ghost" data-act="forcenight">End the night now</button>`;
  else if(s.phase==="day")h=(opts().timer?timerPanel("Discussion"):"")+`<button class="btn" data-act="openvote">Open the vote</button>`;
  else if(s.phase==="vote")h=`<button class="btn danger" data-act="closevote">Close the vote (${votedCount()} of ${a.length} voted)</button>`;
  else if(s.phase==="lastwords")h=lastWordsPanel();
  return `<div class="panel"><h3>Room controls</h3>${h}</div>${endLink()}`;
}
function ghostView(){
  const s=S(),a=aliveIds(s);
  let h=`<h3>What the dead can see</h3><p class="small dim">You see everything now, like the moderator. Keep it to yourself.</p>`;
  if(s.phase==="night")h+=`<div class="list">${a.map(id=>{const x=myAction(id,"night");return `<div><span class="row" style="gap:8px">${nm(id)} ${tag(s.roles[id])}</span><span class="small">${x?"picked "+nm(x.target):"still picking"}</span></div>`}).join("")}</div>`;
  if(s.phase==="vote"){const t=voteTally();h+=`<div class="list">${a.map(id=>`<div><span>${nm(id)}<br><span class="small dim">${(t[id]||[]).map(nm).join(", ")}</span></span><span class="count">${(t[id]||[]).length}</span></div>`).join("")}</div>`}
  return h+seats();
}
function vPlayer(){
  const s=S();
  if(!s.order.includes(me)){
    const joined=me!=null&&!!online.players[me];
    return head("A game is under way","Watching","paw")+newsBlock(s)+(net.note?`<p class="note">${esc(net.note)}</p>`:"")+(joined?`<p class="dim">You are in for the next game, ${nm(me)}.</p>`:`<p class="dim">Add your name to get a card at the next deal.</p>`+nameRow("join","Join"))+lostPanel()+`<h3>The village</h3>`+villageList(s);
  }
  const alive=s.alive[me],a=aliveIds(s),p=s.phase;
  const title=p==="reveal"?"Your card":p==="night"?`Night ${s.round}`:p==="day"?`Day ${s.round}`:`Vote, day ${s.round}`;
  let h=head(title,s.names[me],p==="night"||p==="reveal"?"moon":p==="day"?"sun":opts().voting==="secret"?"envelope":"bell");
  if(net.note)h+=`<p class="note">${esc(net.note)}</p>`;
  if(s.paused&&s.pausedBy!=="away")h+=`<p class="note">The game is paused. Picks and votes are on hold.</p>`;
  h+=awayNote()+captainNote();
  if(isHost())h+=hostBar();
  h+=vCard();
  if(!alive)h+=`<div class="news">${ic("grave",34)}<p class="big">You are dead.</p></div><p class="dim">Stay quiet. You can watch the whole game from here.</p>`;
  if(p==="reveal")h+=`<p class="dim">Hold the card to see who you are. The first night begins when everyone is ready.</p>`;
  else if(p==="night"){
    const mine=myAction(me,"night");
    if(alive)h+=mine?`<p class="big">Locked in: ${nm(mine.target)}</p><p class="dim">Wait for morning. Hold your card to see what your pick did.</p>${waiting("night")}`
      :`<h3>Pick one player</h3><p class="small dim">Everyone picks at night, so nobody can tell who has a power. Hold your card to see what your pick does.</p>
        <div class="list">${a.map(id=>`<button data-act="night" data-id="${esc(id)}"><span>${nm(id)}${id===me?" (you)":""}</span></button>`).join("")}</div>`;
  }else if(p==="lastwords"){
    h+=`<div class="news">${ic("hourglass",34)}<p class="big">${s.pending===me?"You have been voted out. Say your last words.":`${nm(s.pending)} has been voted out. Any last words?`}</p></div>`;
  }else{
    h+=newsBlock(s);
    if(p==="vote"){
      const secret=opts().voting==="secret",t=voteTally(),mine=myAction(me,"vote");
      h+=`<h3>${alive?"Vote someone out":"The vote"}</h3>${secret?`<p class="small dim">Secret vote. ${votedCount()} of ${a.length} have voted. You can change your vote until it closes.</p>`:""}${waiting("vote")}
      <div class="list">${a.map(id=>{
        const inner=secret?`<span>${nm(id)}${id===me?" (you)":""}</span>`:`<span>${nm(id)}${id===me?" (you)":""}<br><span class="small dim">${(t[id]||[]).map(nm).join(", ")}</span></span><span class="count">${(t[id]||[]).length}</span>`;
        return alive&&id!==me?`<button data-act="vote" data-id="${esc(id)}" aria-pressed="${!!mine&&mine.target===id}">${inner}</button>`:`<div>${inner}</div>`}).join("")}</div>`;
    }else h+=`<p class="dim">Talk it over. The vote opens when the table is ready.</p>`;
  }
  if(!alive&&p!=="reveal")return h+ghostView();
  if(p!=="vote")h+=`<h3>The village</h3>`+villageList(s);
  return h;
}

/* ---------- phase changes ---------- */
let transTimer=0;
function announce(text,icon){
  const el=document.getElementById("trans");if(!el)return;
  el.innerHTML=tr(`${ic(icon,72)}<h1>${esc(text)}</h1>`);
  el.classList.remove("on");void el.offsetWidth;el.classList.add("on");
  clearTimeout(transTimer);transTimer=setTimeout(()=>el.classList.remove("on"),2200);
}
function onPhase(s,first){
  ui.peek=false;ui.out=undefined;ui.confirmEnd=false;ui.confirm=null;ui.dealShown=false;ui.timerOn=false;
  if(!s)return;
  if(s.phase==="day")ui.timer=opts().timer||180;
  if(s.phase==="lastwords"){ui.timer=20;ui.timerOn=isHost()}
  if(first)return;
  let cue={reveal:"deal",night:"night",day:"day",vote:"vote",lastwords:"lastwords",over:s.winner==="wolves"?"wolves":"village"}[s.phase];
  let t={reveal:["The cards are dealt","paw"],night:["Night falls","moon"],day:["The village wakes","sun"],vote:["The vote","bell"],
    over:[s.winner==="wolves"?"The werewolves win":"The village wins",s.winner==="wolves"?"moon":"sun"]}[s.phase];
  if(mode==="online"&&s.news&&s.news.id===me&&s.alive&&s.alive[me]===false&&ui.deadKey!==s.gameId&&s.phase!=="lastwords"){
    ui.deadKey=s.gameId;t=[s.news.kind==="night"?"You were killed in the night":s.news.kind==="vote"?"You were voted out":"You were removed from the game","grave"];
    if(s.phase!=="over")cue="death";
  }
  if(t)announce(t[0],t[1]);
  if(cue)sfx(cue);
}
function render(){
  const s=S(),app=document.getElementById("app");
  const key=s?[s.gameId,s.phase,s.round].join(":"):"none";
  if(key!==ui.lastKey){onPhase(s,ui.lastKey===undefined);ui.lastKey=key}
  const act=document.activeElement,fid=act&&act.id,pos=act&&act.selectionStart;
  let h;
  if(ui.help!=null)h=vHelp();
  else if(mode===null)h=vLanding();
  else if(mode==="local"&&!s)h=vLocalSetup();
  else if(mode==="online"&&!roomCode)h=vEnter();
  else if(mode==="online"&&(!s||s.phase==="lobby"))h=vLobby();
  else if(s.phase==="deal")h=vDeal();
  else if(s.phase==="over")h=vOver();
  else if(fullView())h=s.phase==="reveal"?vModReveal():s.phase==="night"?vModNight():vModDay();
  else h=vPlayer();
  const p=s&&mode!==null?s.phase:"";
  const sk=p==="over"?(s.winner==="wolves"?"wolves":"village"):p==="vote"||p==="lastwords"?"vote":p==="day"?"day":"night";
  document.body.dataset.time=sk==="night"||sk==="wolves"?"night":"day";
  const th=opts().theme;document.body.dataset.theme=th;document.body.dataset.screen=mode===null&&ui.help==null?"title":"game";
  if(th+":"+sk!==ui.sceneKey){ui.sceneKey=th+":"+sk;document.getElementById("scene").innerHTML=TH().scenes[sk]||""}
  if(document.body.dataset.screen!=="title"&&ui.help==null)h+=ambLink();
  if(mode==="online"&&s&&s.phase!=="lobby"&&ui.help==null)h+=seatTools();
  app.innerHTML=tr((document.body.dataset.screen==="title"?"":bar())+(ui.help==null&&mode==="online"&&roomCode?seatAsks():"")+h);
  if(fid){const el=document.getElementById(fid);if(el){el.focus();try{if(pos!=null)el.setSelectionRange(pos,pos)}catch(e){}}}
  ambSync();
}

/* ---------- events ---------- */
function bump(k,d){
  const n=lobbyIds().length,c={...counts(n)};
  c[k]=Math.max(k==="wolf"?1:0,Math.min(k==="wolf"?5:1,c[k]+d));setOpt("counts",c);
}
function onlineAct(a,d,s){
  const A=(fn,args)=>{api(fn,args);return true};
  switch(a){
    case "create":createRoom();return true;
    case "joincode":{const c=(ui.code||"").replace(/[^a-z0-9]/gi,"").toUpperCase().slice(0,8);if(c)setRoom(c);return true}
    case "leaveroom":setRoom("");return true;
    case "join":case "savename":{const n=ui.name.trim();if(!n)return true;remember(n.split("#")[0].trim());ui.name=n.split("#")[0].trim();ui.rename=false;
      api("ww_join",{p_name:n}).then(r=>{if(r==="no room"){net.note="No room has that code.";render()}});return true}
    case "leave":return A("ww_leave");
    case "takemod":ui.confirm=null;return A("ww_seat",{p_take:true,p_name:ui.name.trim()||null});
    case "stepdown":return A("ww_seat",{p_take:false});
    case "swapmod":api("ww_end").then(()=>api("ww_seat",{p_take:false}));return true;
    case "opt":return A("ww_options",{p_opts:{[d.k]:d.k==="timer"?+d.v:d.k==="lastWords"?d.v==="true":d.v}});
    case "inc":case "dec":{const k=lobbyIds().length,c={...counts(k)};c[d.k]=Math.max(d.k==="wolf"?1:0,Math.min(d.k==="wolf"?5:1,c[d.k]+(a==="inc"?1:-1)));return A("ww_options",{p_opts:{counts:c}})}
    case "kick":return A("ww_kick",{p_pid:d.id});
    case "deal":return A("ww_deal");
    case "begin":return A("ww_begin");
    case "night":if(!s.paused&&!myAction(me,"night")){sfx("pick");api("ww_pick",{p_target:d.id})}return true;
    case "vote":if(!s.paused){sfx("pick");api("ww_vote",{p_target:d.id})}return true;
    case "pick":return A("ww_modpick",{p_kind:d.k,p_target:eff(d.k)===d.id?null:d.id});
    case "resolve":case "forcenight":return A("ww_end_night");
    case "openvote":return A("ww_open_vote");
    case "elim":return A("ww_close_vote",d.id?{p_target:d.id}:{p_none:true});
    case "closevote":return A("ww_close_vote");
    case "reveal":return A("ww_reveal");
    case "pause":return A("ww_pause");
    case "undo":return A("ww_undo");
    case "removeplayer":ui.confirm=null;return A("ww_remove",{p_pid:d.id});
    case "endyes":ui.confirmEnd=false;return A("ww_end");
    case "again":return A("ww_again");
    case "takeover":return A("ww_takeover");
    case "seatshow":ui.confirm="seat";render();return true;
    case "lostshow":ui.confirm="lost";render();return true;
    case "reclaim":{const k=(ui.seatCode||"").replace(/[^a-z0-9]/gi,"");if(k)reclaim(k);return true}
    case "askseat":api("ww_ask_seat",{p_pid:d.id}).then(r=>{if(r==="no"){net.note="That seat cannot be asked for right now.";render()}});return true;
    case "seatyes":return A("ww_answer_seat",{p_pid:d.id,p_ok:true});
    case "seatno":return A("ww_answer_seat",{p_pid:d.id,p_ok:false});
  }
  return false;
}
function act(a,d){
  const s=S();
  if(mode==="online"&&onlineAct(a,d,s))return;
  switch(a){
    case "amb":if(typeof SFX==="object"){SFX.setAmb(!ambHere());render()}break;
    case "sound":if(typeof SFX==="object"){SFX.set(!SFX.on);if(SFX.on)setTimeout(()=>sfx("pick"),60);render()}break;
    case "lang":if(typeof I18N==="object"){I18N.set(I18N.lang==="id"?"en":"id");render()}break;
    case "local":mode="local";render();break;
    case "online":mode="online";ui.noAuto=false;render();break;
    case "help":ui.help=true;render();break;
    case "back":if(ui.help!=null)ui.help=null;else{mode=null;ui.noAuto=true;ui.rename=false}render();break;
    case "helpclose":ui.help=null;render();break;
    case "opt":setOpt(d.k,d.k==="timer"?+d.v:d.k==="lastWords"?d.v==="true":d.v);break;
    case "addname":{const n=ui.newName.trim();if(n){local.names.push(n);ui.newName="";ui.counts=null;persist();render();const el=document.getElementById("newname");if(el)el.focus()}break}
    case "rmname":local.names.splice(+d.i,1);ui.counts=null;persist();render();break;
    case "inc":bump(d.k,1);break;
    case "dec":bump(d.k,-1);break;
    case "deal":deal();break;
    case "dealshow":ui.dealShown=true;render();break;
    case "dealnext":ui.dealShown=false;edit(x=>{x.dealIdx++;if(x.dealIdx>=x.order.length)x.phase="night"});break;
    case "rename":ui.rename=true;ui.name=online.players[me]?online.players[me].name:"";render();break;
    case "forcenight":{const p=autoPicks();ui.autoKey=s.gameId+":"+s.round;resolveNight(p.wolf,p.doc,p.seer);break}
    case "begin":step(x=>{x.phase="night"});break;
    case "pick":edit(x=>{x.picks=x.picks||{};if(eff(d.k)===d.id)x.picks[d.k]=null;else x.picks[d.k]=d.id});break;
    case "resolve":if(eff("wolf"))resolveNight(eff("wolf"),eff("doc"),eff("seer"));break;
    case "openvote":step(x=>{x.phase="vote"});break;
    case "out":ui.out=d.id;render();break;
    case "elim":closeVote(d.id||null);break;
    case "closevote":closeVote(voteLeader());break;
    case "reveal":step(x=>applyOut(x,x.pending,x.tally||{}));break;
    case "pause":edit(x=>{x.paused=!x.paused});break;
    case "undo":if(s.prev){ui.autoKey=s.prev.phase==="night"?s.prev.gameId+":"+s.prev.round:"";save(s.prev)}break;
    case "askremove":ui.confirm="remove";render();break;
    case "askmod":ui.confirm="mod";render();break;
    case "cancel":ui.confirm=null;render();break;
    case "removeplayer":ui.confirm=null;step(x=>{x.alive[d.id]=false;x.news={kind:"removed",id:d.id};x.log.push({r:x.round,k:"removed",out:d.id});x.winner=winnerOf(x);if(x.winner)x.phase="over"});break;
    case "again":{backToLobby();const k=lobbyIds().length;if(countsOk(counts(k),k))deal();break}
    case "copy":{const done=v=>{ui.copied=v;render()};try{navigator.clipboard.writeText(inviteUrl()).then(()=>done(true),()=>done("show"))}catch(e){done("show")}break}
    case "timer":ui.timerOn=!ui.timerOn;render();break;
    case "timerreset":ui.timer=opts().timer||180;ui.timerOn=false;render();break;
    case "end":ui.confirmEnd=true;render();break;
    case "endno":ui.confirmEnd=false;render();break;
    case "endyes":backToLobby();break;
    case "night":if(!s.paused&&!myAction(me,"night")&&s.alive[me])sendAction("night",d.id);break;
    case "vote":if(!s.paused&&s.alive[me])sendAction("vote",d.id);break;
  }
}

function markSeen(){
  const s=S(),p=me!=null&&online.players[me];
  if(mode==="online"&&s&&s.phase==="reveal"&&p&&!p.seen){p.seen=true;api("ww_seen")}
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b&&!b.disabled)act(b.dataset.act,b.dataset)});
document.addEventListener("input",e=>{if(e.target.id==="name")ui.name=e.target.value;if(e.target.id==="code")ui.code=e.target.value;if(e.target.id==="seatcode")ui.seatCode=e.target.value;if(e.target.id==="newname")ui.newName=e.target.value});
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"&&e.target.id==="name")act(ui.rename?"savename":"join",{});
  if(e.key==="Enter"&&e.target.id==="code")act("joincode",{});
  if(e.key==="Enter"&&e.target.id==="seatcode")act("reclaim",{});
  if(e.key==="Enter"&&e.target.id==="newname")act("addname",{});
  if((e.key==="Enter"||e.key===" ")&&e.target.id==="card"){e.preventDefault();ui.peek=!ui.peek;if(ui.peek){sfx("peek");markSeen()}render();const c=document.getElementById("card");if(c)c.focus()}
});
document.addEventListener("pointerdown",e=>{if(e.target.closest("#card")&&!ui.peek){ui.peek=true;sfx("peek");markSeen();render()}});
for(const ev of ["pointerdown","keydown"])document.addEventListener(ev,()=>{try{if(typeof SFX==="object")SFX.unlock()}catch(e){}},true);
for(const ev of ["pointerup","pointercancel","blur"])window.addEventListener(ev,()=>{if(ui.peek){ui.peek=false;render()}});
document.addEventListener("contextmenu",e=>{if(e.target.closest("#card"))e.preventDefault()});
setInterval(()=>{
  if(!ui.timerOn)return;
  ui.timer=Math.max(0,ui.timer-1);if(!ui.timer){ui.timerOn=false;sfx("timeup")}if(ui.timer===30)ambSync();
  const el=document.getElementById("timer");
  if(el&&ui.timer)el.textContent=Math.floor(ui.timer/60)+":"+String(ui.timer%60).padStart(2,"0");else render();
},1000);

/* ---------- boot ---------- */
async function connect(){
  try{
    const c=window.WW_CONFIG;
    if(!c||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url||"")||!c.key||/YOUR/.test(c.key)){net.note="The game server is not set up yet. Fill in config.js, as the setup guide describes. The one-phone game works without it.";throw 0}
    sb=supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
    let {data}=await sb.auth.getSession();
    if(!data||!data.session){const r=await sb.auth.signInAnonymously();if(r.error){net.note="The game server refused a new session. Try again in a few minutes.";throw r.error}}
    net.ready=true;
    setInterval(()=>{poll()},2000);
    if(roomCode&&ui.seatKey){const k=ui.seatKey;ui.seatKey="";await reclaim(k)}
    else if(roomCode)poll(true);
  }catch(e){}
  net.resolved=true;render();
}
function start(){
  try{const l=JSON.parse(localStorage.getItem(LS)||"null");if(l){local.state=l.state||null;local.names=l.names||[];local.opts=l.opts||{}}}catch(e){}
  if(local.state&&!local.state.log)local.state=null;
  try{ui.name=localStorage.getItem("ww-name")||""}catch(e){}
  const hp=(location.hash||"").replace(/^#/,"").split("."),h=(hp[0]||"").replace(/[^a-z0-9]/gi,"").toUpperCase().slice(0,8);
  const sk=(hp[1]||"").replace(/[^a-z0-9]/gi,"").toUpperCase();
  if(h&&sk.length===8){ui.seatKey=sk;try{history.replaceState(null,"","#"+h)}catch(e){}}
  if(h){roomCode=h;online.state=undefined;mode="online"}
  else{online.state=null;if(local.state)mode="local"}
  render();connect();
}
start();
