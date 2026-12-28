'use strict';
const $=id=>document.getElementById(id), dialog=document.querySelector('dialog');
const key='gameIdeaRoller.v1', weights=[20,15,20,15,20,10];
const labels=['Originality & creativity','Use of random words','Genre integration','Quote interpretation','Gameplay mechanics','Story & world coherence'];
const sum=a=>a.reduce((v,n)=>v+n,0),now=()=>new Date().toISOString();
const blank=()=>({title:'',concept:'',scores:weights.map(()=>0)});
const work=x=>!x||x.draft?blank():{title:x.title,concept:x.concept,scores:[...x.scores]};
function pick(pool,n=1){
 const a=[...pool];
 return Array.from({length:n},()=>a.splice(Math.floor(Math.random()*a.length),1)[0]);
}
function generate(){
 const difficulty=$('difficulty').value;
 return {difficulty,id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),createdAt:now(),
 words:pick(wordPool,difficulty==='Easy'?2:3),genres:pick(genrePool,difficulty==='Expert'?3:2),quote:pick(quotes)[0],twist:pick(twists)[0]};
}
function check(ok){if(!ok)throw Error('Invalid backup')}
function str(s){check(typeof s==='string');return s}
function round(n){check(Number.isSafeInteger(n)&&n>0&&n<1e9);return n}
function challenge(c){
 check(['Easy','Intermediate','Expert'].includes(c.difficulty)&&str(c.id).length>0);
 for(const a of [c.words,c.genres])check(Array.isArray(a)&&a.length>=2&&a.length<=3);
 return {difficulty:c.difficulty,id:c.id,createdAt:str(c.createdAt),words:c.words.map(str),genres:c.genres.map(str),
 quote:{q:str(c.quote.q),note:str(c.quote.note)},twist:str(c.twist)};
}
function writing(x){
 check(Array.isArray(x.scores)&&x.scores.length===6&&x.scores.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=weights[i]));
 return {title:str(x.title),concept:str(x.concept),scores:x.scores};
}
function parse(raw){
 const data=JSON.parse(raw),s=data.state??data;
 check(Array.isArray(s.history)&&(!data.app||data.app==='Game Idea Roller'));
 const ids=new Set();
 const history=s.history.map(x=>{
  const c=challenge(x.challenge);
  check(x.id===c.id&&!ids.has(x.id)&&Number.isFinite(Date.parse(x.savedAt)));
  ids.add(x.id);
  return {...writing(x),id:x.id,round:round(x.round),difficulty:c.difficulty,challenge:c,draft:!!x.draft,savedAt:x.savedAt,score:sum(x.scores)};
 });
 const active=s.active===null?generate():challenge(s.active);
 return {history,active,round:round(s.round),last:round(Math.max(s.last??0,s.round,...history.map(x=>x.round))),
 editor:s.editor?writing(s.editor):work(history.find(x=>x.id===active.id))};
}
let state,blocked=false;
try{const raw=localStorage.getItem(key);if(raw)state=parse(raw)}catch{blocked=true}
state??={active:generate(),history:[],round:1,last:1,editor:blank()};
const current=()=>state.history.find(x=>x.id===state.active.id);
function dirty(){
 const e=state.editor,b=work(current());
 return e.title!==b.title||e.concept!==b.concept||String(e.scores)!==String(b.scores);
}
function persist(){
 state.xp=sum(state.history.map(x=>x.score));
 try{
  if(blocked)throw Error();
  track();localStorage.setItem(key,JSON.stringify({...state,sync:{owner,revs:[...revs],clock}}));
  $('status').textContent=dirty()?'Draft saved on this device':'Saved on this device';
 }catch{$('status').textContent='Local save unavailable. Export a backup before leaving.'}
}
function add(parent,tag,text,cls,action){
 const el=document.createElement(tag);
 el.textContent=text;if(cls)el.className=cls;
 if(action)el.onclick=action;
 parent.append(el);return el;
}
function notify(msg){
 $('toast').textContent=msg;clearTimeout(notify.timer);
 notify.timer=setTimeout(()=>$('toast').textContent='',2800);
}
function modal(title){
 $('caption').textContent=title;$('body').replaceChildren();
 dialog.showModal();return $('body');
}
$('close').onclick=()=>dialog.close();
dialog.onclick=e=>{
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
labels.forEach((label,i)=>{
 const l=add($('ranges'),'label',label);l.htmlFor='s'+i;
 add(l,'output','').id='v'+i;
 const input=add($('ranges'),'input','');
 Object.assign(input,{id:'s'+i,type:'range',min:0,max:weights[i]});
 input.oninput=()=>{state.editor.scores[i]=+input.value;score();persist()};
});
function score(){
 state.editor.scores.forEach((v,i)=>{$('v'+i).textContent=v+' / '+weights[i];$('s'+i).value=v;$('s'+i).style.setProperty('--fill',100*v/weights[i]+'%')});
 $('total').textContent=sum(state.editor.scores);
}
function render(){
 const c=state.active;
 $('difficulty').value=c.difficulty;
 $('round').textContent='Round '+String(state.round).padStart(2,'0');
 for(const k of ['words','genres']){
  $(k).replaceChildren();c[k].forEach(x=>add($(k),'span',x));
 }
 $('quote').textContent=c.quote.q;$('credit').textContent=c.quote.note;$('twist').textContent=c.twist;
 $('title').value=state.editor.title;$('notes').value=state.editor.concept;
 score();refresh();
}
function refresh(){
 persist();
 const list=state.history, xp=state.xp;
 $('bookmark').classList.toggle('saved',!!current());
 $('bookmark').lastChild.textContent=current()?'Saved':'Save challenge';
 $('xp').textContent=xp+' XP';
 const rank=['Beginner Designer','Creative Thinker','Game Architect','World Builder','Master Designer','Legendary Creator'][Math.min(5,Math.floor(xp/200))];
 $('stats').textContent=rank+' · '+xp+' XP · '+list.length+' rounds saved · Best score '+(list.length?Math.max(...list.map(x=>x.score))+'/100':'—');
 $('wipe').disabled=!list.length;
 const box=$('items');box.replaceChildren();
 if(!list.length)add(box,'p','Save a challenge or concept to see it here.','muted');
 for(const item of [...list].reverse()){
  const row=add(box,'div','','row entry'),details=add(row,'div','');
  add(details,'b',item.draft?'Saved challenge':item.title);
  add(details,'div',info(item)+' · '+new Date(item.savedAt).toLocaleDateString(),'muted');
  add(row,'button','View','action',()=>view(item));
  add(row,'button','Delete','',()=>{
   if(confirm('Delete this entry and its XP on synced devices? The open editor will stay as it is.')){
    state.history=list.filter(x=>x!==item);refresh();notify('Entry deleted.');
   }
  });
 }
}
const info=x=>'Round '+x.round+' · '+x.difficulty+' · '+x.score+'/100';
const leave=()=>!dirty()||confirm('Replace the current draft? Save it as a concept first to keep it.');
function view(x){
 const b=modal(x.draft?'Saved challenge':x.title),c=x.challenge;
 add(b,'p',info(x));add(b,'p',[c.words.join(', '),c.genres.join(' + '),'“'+c.quote.q+'”',c.quote.note,c.twist].join('\n'));
 if(!x.draft){
  add(b,'pre',x.concept||'(No concept text saved)');
  add(b,'b','Score breakdown');add(b,'p',labels.map((s,i)=>s+'   '+x.scores[i]+'/'+weights[i]).join('\n'));
 }
 add(b,'button',x.draft?'Resume challenge':'Edit concept','action',()=>{
  if(x.draft&&current()===x){dialog.close();$('title').focus();return}
  if(!leave())return;
  Object.assign(state,{active:c,editor:work(x),round:x.round});
  dialog.close();render();window.scrollTo(0,0);
 });
}
$('historyBtn').onclick=$('xpBtn').onclick=()=>$('library').scrollIntoView();
$('title').oninput=$('notes').oninput=()=>{
 state.editor.title=$('title').value;state.editor.concept=$('notes').value;persist();
};
$('roll').onclick=()=>{
 if(!leave())return;
 Object.assign(state,{active:generate(),round:++state.last,editor:blank()});
 render();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 document.querySelectorAll('article').forEach((a,i)=>a.animate([{transform:'translateY(6px)',opacity:.45},{}],{duration:230,delay:i*45}));
};
function save(draft){
 const c=state.active,e=draft?blank():state.editor;
 if(draft&&current()){view(current());return}
 if(!draft&&!e.title.trim()&&!e.concept.trim()){$('title').focus();return notify('Add a title or write your concept first.')}
 const item={id:c.id,round:state.round,challenge:c,difficulty:c.difficulty,title:draft?'Challenge saved — concept not written yet':e.title.trim()||'Untitled concept',
 concept:e.concept.trim(),scores:[...e.scores],score:sum(e.scores),draft,savedAt:now()};
 state.history=state.history.filter(x=>x.id!==c.id);state.history.push(item);
 if(!draft){state.editor=work(item);$('title').value=item.title;$('notes').value=item.concept}
 refresh();notify(draft?'Challenge added to history':'Concept saved · '+item.score+'/100');
}
// Local writing cues give an editable estimate, independent of cloud sign-in.
function assess(c,editor){
 const words=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
 const body=words(editor.concept),tokens=new Set([...body,...words(editor.title)]);
 const stem=w=>w.replace(/ies$/,'y').replace(/s$/,'');
 const roots=new Set([...tokens].map(stem));
 const has=w=>roots.has(stem(w));
 const matches=s=>words(s).filter(has);
 const list=[...tokens];
 const clues=s=>s.split(' ').filter(p=>p&&list.some(t=>t.startsWith(p)));
 const hit=s=>Number(clues(s).length>0);
 const detail=Math.min(1,new Set(body).size/40);
 const missing=c.words.filter(w=>!has(w.toLowerCase()));
 const found=c.words.filter(w=>!missing.includes(w));
 const cues=['surviv horror fear monster','real-time command army resource troop defend','beat music rhythm','match tile gem','quest adventur travel','mind paranoia sanity','sneak hide detect','run permadeath procedur','jump platform','build construct city village','clue suspect investigat','level combat skill','simulat model','backtrack unlock ability','turn tactic squad','story dialogue choice','tower wave defend','space planet alien','coop team together','daily relationship routine village food family','explor discover travel','manag resourc budget','physic gravity momentum','turn grid round'];
 const genre=c.genres.map(g=>{
  const hints=clues(cues[genrePool.indexOf(g)]||'');
  const named=words(g).every(has);
  return {g,points:named?Math.min(1,0.6+hints.length*.2):Math.min(.9,hints.length*.35),hints};
 });
 const action=clues('repair recover reconnect collect build craft explore fight solve manag protect avoid trade gather unlock develop discover defend harvest attack jump run search rescue balance survive escape restore');
 const choice=hit('choose choice decid either sacrifice cost risk instead balance tradeoff whether');
 const rule=hit('each every whenever unless until timer second minute turn cooldown');
 const effect=hit('consequence lose lost result unlock affect change fail suffer cost reward gains');
 const role=hit('hero protagonist engineer character play villager child survivor courier you');
 const world=hit('world village forest island planet city kingdom town space realm set dungeon');
 const goal=hit('goal mission must need quest objective save repair prevent escape');
 const stakes=hit('forget danger destroy threat die sacrifice risk lose lost save protect');
 const twistWords=matches(c.twist).filter(w=>w.length>=5&&!['player','world','their','between','character','through'].includes(w));
 const dilemma=/personal progress/i.test(c.twist)&&choice&&hit('personal dream ambition success')&&hit('world village people communit');
 const twist=dilemma||twistWords.length>=2;
 const themes=matches(c.quote.q).filter(w=>w.length>=4&&!['what','that','when','with','have','than','does','without','thing','everything','another','only','world','your'].includes(w));
 const quoteLink=themes.length||hit('quote theme symbol metaphor');
 const scores=[
  Math.round(6*detail+4*choice+5*Number(twist)+3*Number(action.length>=2)+2*rule),
  Math.round(15*found.length/c.words.length),
  Math.round(20*sum(genre.map(x=>x.points))/genre.length),
  Math.round((quoteLink?7:0)+Math.min(2,themes.length)*2+2*choice+2*effect),
  Math.min(8,action.length*2)+3*goal+3*choice+3*rule+3*effect,
  2*role+2*world+2*goal+2*stakes+Math.round(2*detail)
 ];
 const notes=[
  twist?'I found cues for the special twist. What unusual rule makes it playable?':'Show how this twist changes a decision. '+c.twist,
  (found.length?'Found '+found.join(', ')+'. ':'')+(missing.length?'Give '+missing.join(', ')+' a role in the game.':'All prompt words appear. Make each one affect play.'),
  genre.map(x=>x.g+' — '+(x.points?Math.round(x.points*100)+'% match':'describe a mechanic')).join(' · ')+'. '+(genre.some(x=>x.g==='Real-Time Strategy'&&x.points<.8)?'What must players manage while time keeps moving?':'Show how the genres interact in one turn or scene.'),
  (themes.length?'Shared words include '+[...new Set(themes)].join(', ')+'. ':'')+'Show how a player’s choice illustrates “'+c.quote.q+'”',
  (action.length?action.length+' action cues found. ':'')+(rule?'Describe what changes after a win or failure.':'Explain what players do each turn, what it costs and what happens next.'),
  [role?'':'Name the player’s role.',world?'':'Establish a setting.',goal?'':'State a goal.',stakes?'':'Explain what is at risk.'].filter(Boolean).join(' ')||'Role, setting, goal and stakes are present. Show how the ending changes the world.'
 ];
 return {scores,notes};
}
function review(){
 const e=state.editor;
 if(!e.concept.trim()){$('notes').focus();return notify('Write your concept before checking its score.')}
 const before=JSON.stringify([state.active,e]);
 const {scores,notes}=assess(state.active,e);
 const b=modal('Suggested score · '+sum(scores)+'/100');
 add(b,'p','This estimate uses English keywords and writing cues. It can miss implied ideas and cannot judge originality. Adjust any slider before saving.','muted');
 labels.forEach((label,i)=>{
  const section=add(b,'div','','rubric'),row=add(section,'div','','row');
  add(row,'b',label);add(row,'span',scores[i]+' / '+weights[i]);add(section,'p',notes[i]);
 });
 add(b,'button','Use score & adjust','primary',()=>apply(false)).id='applyReview';
 add(b,'button','Save with suggested score','action',()=>apply(true));
 dialog.scrollTop=0;
 function apply(commit){
  dialog.close();
  if(before!==JSON.stringify([state.active,state.editor]))return notify('Draft changed. Check the score again.');
  state.editor.scores=scores;score();persist();
  if(commit)save(false);
  else{$('ranges').scrollIntoView({block:'center'});notify('Score applied. Save to update XP.')}
 }
}
$('review').onclick=review;
$('save').onclick=()=>{
 if(state.editor.concept.trim()&&!sum(state.editor.scores)){
  const b=modal('Score is still 0/100');
  add(b,'p','Check your concept for a suggested score, or save it unscored for now.');
  add(b,'button','Check score & review','action',()=>{dialog.close();review()});
  add(b,'button','Save with 0 XP','action',()=>{dialog.close();save(false)});
 }else save(false);
};
$('bookmark').onclick=()=>save(true);
$('clear').onclick=()=>{if(confirm('Clear the editor and sliders? Saved entries will remain.')){state.editor=blank();render()}};
$('wipe').onclick=()=>{if(confirm('Delete all history and reset XP on synced devices? Your open editor will remain.')){state.history=[];refresh()}};
function backup(){return JSON.stringify({app:'Game Idea Roller',version:1,exportedAt:now(),state},null,2)}
function restore(raw){
 const next=parse(raw);
 if(!confirm('Replace progress and editor (including synced changes) with this backup ('+next.history.length+' saved rounds)?'))return;
 state=next;blocked=false;dialog.close();render();notify('Backup restored');window.scrollTo(0,0);
}
$('backupLink').onclick=$('backup').onclick=()=>{
 const b=modal('Backups');
 add(b,'p','Keep a JSON copy of your history, points, active challenge and editor draft.');
 add(b,'button','Export backup','action',()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([backup()],{type:'application/json'}));a.download='game-idea-roller-backup-'+now().slice(0,10)+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 });
 add(b,'button','Import backup','action',()=>$('file').click());
};
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{restore(await f.text())}catch{alert('Invalid Game Idea Roller backup. Your progress is unchanged.')}
};
// Each entry has its own revision. Deleted entries leave a marker for offline clients.
const prefix='gir_sync_2_',draftKey='editor',cloudFile='game-idea-roller-v1.json';
const hosted=location.protocol==='https:'||location.hostname==='localhost';
let owner='',revs=new Map(),previous=new Map(),clock=0,connected=false,busy=false,
 timer,again=false,sdk,notice='',panel,started=false,paused=false;
try{
 const m=JSON.parse(localStorage.getItem(key)||'{}').sync;
 if(m){owner=m.owner;revs=new Map(m.revs);clock=m.clock}
}catch{}
function records(s){
 const {active,round,last,editor}=s;
 return new Map([[draftKey,{active,round,last,editor}],...s.history.map(x=>['item_'+encodeURIComponent(x.id),x])]);
}
function revision(){
 clock=Math.max(Date.now(),clock+1);
 return clock+'-'+crypto.randomUUID();
}
function track(){
 const rows=records(state), next=new Map([...rows].map(([k,v])=>[k,JSON.stringify(v)]));
 let changed=false;
 if(started){
  for(const k of new Set([...previous.keys(),...next.keys()])){
   if(previous.get(k)!==next.get(k)){revs.set(k,revision());changed=true}
  }
 }
 previous=next;
 if(changed&&connected){if(busy)again=true;status('Changes pending');schedule(900)}
}
const stampKey=key+'.lastSync';
let stamp,details;
try{stamp=JSON.parse(localStorage.getItem(stampKey))}catch{}
function showTime(){
 const visible=stamp&&owner&&stamp.owner===owner&&notice!=='Signed out'&&!/account/i.test(notice);
 const date=visible?new Date(stamp.at):null;
 const today=date&&date.toDateString()===new Date().toDateString();
 const label=date?(today?'':date.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' ')+date.toLocaleTimeString():'Never';
 $('syncWhen').textContent='Last synced · '+label;
 if(details)details.textContent=date?'Last synced on this device · '+date.toLocaleString()+'\nSync ID · '+stamp.change+'\nCompare the sync ID on both devices when both say Synced. Their sync times can differ.':'No successful sync yet on this device for this session.';
}
// A short, non-security checksum of all synced revisions for visual comparison.
function syncID(){
 let n=2166136261;
 for(const c of JSON.stringify([...revs].sort(([a],[b])=>a<b?-1:a>b?1:0)))n=Math.imul(n^c.charCodeAt(0),16777619);
 const id=(n>>>0).toString(16).padStart(8,'0').toUpperCase();
 return id.slice(0,4)+'-'+id.slice(4);
}
function status(s){
 if(hosted&&!navigator.onLine&&s!=='Signed out')s='Offline';
 if(blocked)s='Storage unavailable';
 if(s==='Synced'){
  stamp={owner,at:Date.now(),change:syncID()};
  try{localStorage.setItem(stampKey,JSON.stringify(stamp))}catch{}
 }
 notice=s;
 $('cloud').title=s;
 const short=s.startsWith('New draft')?'Draft waiting':s.startsWith('Entry too large')?'Entry too large':/account/i.test(s)?'Check account':s.length>22?'Sync delayed':s;
 if($('syncState').textContent!==short)$('syncState').textContent=short;
 $('syncInfo').title=s;
 showTime();
 const icon=$('cloud').querySelector('svg');
 icon.style.color=s==='Synced'?'#6be3d5':s==='Signed out'||s==='Local only'?'':'#ffce6b';
 $('syncInfo').style.setProperty('--signal',icon.style.color||'#bbb9ce');
 if(panel&&panel.textContent!==s)panel.textContent=s;
}
function schedule(ms=0){
 clearTimeout(timer);
 if(connected&&!paused)timer=setTimeout(sync,ms);
}
function loadSDK(){
 if(window.puter)return Promise.resolve();
 if(!sdk)sdk=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://js.puter.com/v2/';
  script.onload=()=>resolve();script.onerror=()=>{sdk=null;reject(Error('offline'))};
  document.head.append(script);
 });
 return sdk;
}
async function connect(){
 if(!hosted||paused)return;
 try{
  await loadSDK();
  if(!puter.auth.isSignedIn()){connected=false;status('Signed out');return}
  const u=await puter.auth.getUser(),id=u.uuid||u.username;
  check(!!id);
  if(owner&&owner!==id){
   connected=false;status('Different account. Sign back in to your original Puter account to sync this device.');return;
  }
  owner=id;connected=true;status('Connecting…');schedule();
 }catch{status('Cloud unavailable. Retrying when online.')}
}
async function legacy(){
 try{return parse(await (await puter.fs.read(cloudFile)).text())}
 catch(e){if(e.code!=='subject_does_not_exist')throw e}
}
// Read the original manual backup only before the first automatic migration.
async function readRemote(){
 const rows=await puter.kv.list(prefix,true);
 check(Array.isArray(rows));
 const remote=new Map();
 for(const {key:k,value:v} of rows){
  check(k.startsWith(prefix)&&typeof v.rev==='string'&&/^\d{13}-/.test(v.rev));
  remote.set(k.slice(prefix.length),v);
 }
 if(!remote.has(draftKey)){
  const old=await legacy();
  if(old)for(const [k,value] of records(old)){
   if(!remote.has(k))remote.set(k,{rev:(Date.parse(value.savedAt||value.active?.createdAt)||1000000000000)+'-legacy',value,migrate:true});
  }
 }
 return remote;
}
function merge(remote){
 const rows=records(state),versions=new Map(revs),out=[];
 let changed=false,editorChanged=false,deferred=false;
 for(const k of new Set([...rows.keys(),...versions.keys(),...remote.keys()])){
  const r=remote.get(k),v=rows.get(k);
  let rev=versions.get(k);
  if(r)clock=Math.max(clock,Number(r.rev.split('-')[0]));
  if(!rev&&v){
   if(k===draftKey){
    const fresh=state.round===1&&!state.history.length&&!dirty();
    if(!r)rev=revision();
    else if(!fresh&&dirty())rev=(Date.parse(state.active.createdAt)||Date.now())+'-local';
   }else rev=(Date.parse(v.savedAt)||Date.now())+'-local';
  }
  if(r&&(!rev||r.rev>rev)){
   if(k===draftKey){
    check(r.value?.active);
    if(document.activeElement.matches('#title,#notes,#ranges input,#difficulty')&&document.hasFocus()){
     deferred=true;continue;
    }
    editorChanged=true;
   }else check(k.startsWith('item_')&&(r.value===null||k==='item_'+encodeURIComponent(r.value.id)));
   if(r.value===null)rows.delete(k);else rows.set(k,r.value);
   rev=r.rev;changed=true;
  }
  if(!rev)continue;
  versions.set(k,rev);
  if(!r||r.rev<rev||r.migrate)out.push([k,{rev,value:rows.get(k)??null}]);
 }
 if(changed){
  const draft=rows.get(draftKey);rows.delete(draftKey);
  const history=[...rows.values()].sort((a,b)=>Date.parse(a.savedAt)-Date.parse(b.savedAt));
  state=parse(JSON.stringify({...draft,last:Math.max(state.last,draft.last),history}));
 }
 revs=versions;
 previous=new Map([...records(state)].map(([k,v])=>[k,JSON.stringify(v)]));
 if(editorChanged)render();else if(changed)refresh();else persist();
 return {out,deferred};
}
async function sync(){
 if(!connected||paused||blocked)return;
 if(busy){again=true;return}
 busy=true;
 if(notice!=='Synced')status('Syncing…');
 try{
  if(!navigator.onLine)throw Error();
  if(!puter.auth.isSignedIn()){connected=false;status('Signed out');return}
  const user=await puter.auth.getUser();
  if((user.uuid||user.username)!==owner){connected=false;status('Account changed. Reconnect to sync.');return}
  const remote=await readRemote();
  if(!connected||paused)return;
  const {out,deferred}=merge(remote);
  if(out.length)status('Syncing…');
  // Commit the editor last so interrupted migrations can resume.
  for(const [k,v] of out.sort(([a],[b])=>Number(a===draftKey)-Number(b===draftKey))){
   if(!connected||paused)return;
   if(revs.get(k)!==v.rev){again=true;continue}
   const saved=await puter.kv.set(prefix+k,v);
   if(saved===false)throw Error();
  }
  status(again?'Changes pending':deferred?'New draft waiting until you leave the editor':'Synced');
 }catch(e){
  status(e?.code==='value_too_large'?'Entry too large to sync. Export a backup.':'Sync delayed. Keeping local changes and retrying.');
 }finally{
  busy=false;
  if(again){again=false;schedule(500)}
 }
}
$('syncInfo').onclick=$('cloud').onclick=async()=>{
 const b=modal('Cloud sync');
 if(!hosted){add(b,'p','Open the hosted website to sync across devices.');return}
 add(b,'p','Sign in with the same Puter account on each device. Concepts, scores, deletions and the current draft sync automatically. The latest edit to the same item wins.');
 panel=add(b,'p',notice||'Connecting…','muted');panel.setAttribute('role','status');
 details=add(b,'p','','muted');showTime();
 const actions=add(b,'div','');
 function button(label,fn){
  add(actions,'button',label,'action',async()=>{
   actions.inert=true;
   try{await fn()}catch{status('Could not connect. Check your connection and pop-up permissions.')}
   finally{actions.inert=false}
  });
 }
 function controls(){
  actions.replaceChildren();
  if(!puter.auth.isSignedIn()){
   button('Sign in with Puter',async()=>{
    await puter.auth.signIn({attempt_temp_user_creation:false});paused=false;await connect();controls();
   });return;
  }
  button('Sync now',async()=>{if(!connected)await connect();else await sync()});
  button('Sign out',async()=>{
   if(busy){status('Sync in progress. Try again shortly.');return}
   paused=true;connected=false;clearTimeout(timer);await puter.auth.signOut();status('Signed out');controls();
  });
 }
 try{await loadSDK();controls()}catch{status('Could not load Puter. Reopen Cloud when online.')}
};
function resume(){if(paused)return;status('Connecting…');if(connected)schedule();else connect()}
render();started=true;
status(hosted?'Connecting…':'Local only');
if(hosted){
 connect();
 setInterval(()=>{if(!document.hidden&&!paused){if(connected)sync();else if(notice!=='Signed out')connect()}},15000);
 window.addEventListener('online',resume);
 window.addEventListener('offline',()=>{if(!paused)status('Offline')});
 document.addEventListener('focusout',e=>{if(connected&&e.target.matches('#title,#notes,#ranges input,#difficulty'))schedule(600)});
 window.addEventListener('focus',()=>{if(connected)schedule(250)});
 document.addEventListener('visibilitychange',()=>{if(connected)schedule()});
}

