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
  localStorage.setItem(key,JSON.stringify(state));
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
   if(confirm('Delete this entry and its XP? The open editor will stay as it is.')){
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
$('save').onclick=()=>save(false);$('bookmark').onclick=()=>save(true);
$('clear').onclick=()=>{if(confirm('Clear the editor and sliders? Saved entries will remain.')){state.editor=blank();render()}};
$('wipe').onclick=()=>{if(confirm('Delete all history and reset XP? Your open editor will remain.')){state.history=[];refresh()}};
function backup(){return JSON.stringify({app:'Game Idea Roller',version:1,exportedAt:now(),state},null,2)}
function restore(raw){
 const next=parse(raw);
 if(!confirm('Replace this device’s progress and editor with this backup ('+next.history.length+' saved rounds)?'))return;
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
const cloudFile='game-idea-roller-v1.json';
$('cloud').onclick=()=>{
 const b=modal('Cloud storage');
 add(b,'p','Save a snapshot to your Puter account or restore it on another device. Local changes stay on this device until you upload again.');
 if(location.protocol==='file:'){add(b,'p','Open the hosted website to connect. You can transfer local progress using Backups.');return}
 const msg=add(b,'p','','muted'),actions=add(b,'div','');
 msg.setAttribute('role','status');
 function button(label,fn){
  add(actions,'button',label,'action',async()=>{
   actions.inert=true;msg.textContent='Working…';
   try{await fn()}catch(e){msg.textContent=e.code==='subject_does_not_exist'?'No cloud save found.':'Could not complete this action. Check your connection, pop-up permissions and account.'}
   finally{actions.inert=false;if(msg.textContent==='Working…')msg.textContent=''}
  });
 }
 function ready(){
  if(!b.contains(actions))return;
  actions.replaceChildren();msg.textContent='';
  if(!puter.auth.isSignedIn()){
   button('Sign in with Puter',async()=>{await puter.auth.signIn({attempt_temp_user_creation:false});ready()});return;
  }
  msg.textContent='Connected to Puter';
  button('Save to cloud',async()=>{
   if(!confirm('Upload all progress and replace any existing cloud save?'))return;
   await puter.fs.write(cloudFile,backup(),{overwrite:true});msg.textContent='Cloud save complete.';
  });
  button('Restore from cloud',async()=>{
   const blob=await puter.fs.read(cloudFile),raw=await blob.text();
   if(dialog.open&&b.contains(actions))restore(raw);
  });
  button('Sign out',async()=>{await puter.auth.signOut();ready()});
 }
 if(window.puter)return ready();
 msg.textContent='Connecting to Puter…';
 const script=document.createElement('script');script.src='https://js.puter.com/v2/';
 script.onload=ready;script.onerror=()=>msg.textContent='Cannot connect to Puter. Check your connection and reopen Cloud.';
 document.head.append(script);
};
render();

