import {music,chime} from './music.js?v=33';
import {fightMusic} from './score.js?v=33';
import {combatControls,focusScene} from './combat-controls.js';
import {storeProgress} from './checkpoint.js?v=13';
import {fieldKit,effect,kitText} from './guild.js?v=46';
import {loadTown,saveTown,move,slotKey} from './campaign.js?v=47';
import {makeHall} from './clash.js?v=46';
import {portrait,paintRelic} from './relics.js';
import {items,skills,types,enemyName,begin,cast,allowed,tick,replay,captain,FULL,REPAIR,RECOVERY} from './defense.js?v=46';

const $=id=>document.getElementById(id);
const townAtStart=loadTown(),mission=townAtStart.tunnel,kit=fieldKit(townAtStart);
const key=slotKey(mission?'bellwater.powerhouse.story.1':'bellwater.powerhouse.1');
const hall=makeHall($('hall'));
const gearIcon=$('gearBar').querySelector('canvas');
const seconds=t=>(t/10).toFixed(1)+'s';
const vectors={
  arc:'M15 2 5 14h6l-2 8 11-13h-7Z',
  mend:'M12 21 3 12C-3 3 9 0 12 7c4-7 15-4 9 5ZM9 12h6m-3-3v6',
  hook:'M3 21 20 4M12 6l9-3-3 9-2-4zM5 14l5 5',
  guard:'M12 2 3 5v6q0 6 9 11 9-5 9-11V5ZM12 6v11m-5-7h10',
  focus:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M1 12h6m10 0h6M12 1v6m0 10v6'
};
const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+vectors[id]+'"/></svg>';
const newSeed=()=>Math.floor(Math.random()*4294967296);
let mode='kit',s=begin('shield',newSeed(),kit),orders=[],beforeCaptain=null,paused=true;
let previous=0,partial=0,painted=0,lastStatus='',fxUntil=0;
const refs={};
function snapshot(){
  return {gear:s.gear,kit:s.kit,seed:s.seed,time:s.time,orders};
}
function restore(p){
  const state=replay(p.gear,p.seed,p.time,p.orders,p.kit);
  orders=p.orders;
  s=state;
  paused=true;
  mode=s.end?'report':'fight';
}
function load(){
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if(!data)return;
    if(data.mode==='kit') s=begin(data.gear,newSeed(),kit);
    else{
      restore(data);
      const prev=data.beforeCaptain;
      if(s.end&&prev&&prev.time<=s.time&&prev.seed===s.seed&&prev.gear===s.gear&&
        !replay(prev.gear,prev.seed,prev.time,prev.orders,prev.kit).end) beforeCaptain=prev;
    }
  } catch { $('saved').textContent='Starting a fresh test' }
}
function save(){
  try {
    storeProgress(key,JSON.stringify({...snapshot(),mode,beforeCaptain}));
    $('saved').textContent='Saved on this device';
  } catch { $('saved').textContent='Session only · Storage blocked' }
}
function newGame(gear,preparing,seed=newSeed()){
  s=begin(gear,seed,kit);orders=[];beforeCaptain=null;
  mode=preparing?'kit':'fight';
  paused=preparing;partial=0;
  previous=performance.now();
  hall.clear();
  save();show();
}
function prepareKit(){
  for(const [gear,item] of Object.entries(items)){
    const b=document.createElement('button');
    b.className='pick';b.dataset.gear=gear;
    b.innerHTML='<canvas aria-hidden="true"></canvas><span>'+item.name+'<em>'+item.owner+'</em><small>'+item.effect+'</small></span><i aria-hidden="true"></i>';
    paintRelic(b.querySelector('canvas'),gear);
    b.onclick=()=>newGame(gear,true);
    $('relics').append(b);
  }
  if(!mission)$('begin').firstChild.textContent='Start practice ';
  else if(townAtStart.power)$('begin').firstChild.textContent='Replay defense ';
  $('begin').onclick=()=>newGame(s.gear,false);
}
function prepareBattle(){
  for(const type of types){
    const b=document.createElement('button');
    b.dataset.enemy=type;b.className='foe';
    b.innerHTML='<b>'+svg('focus')+enemyName[type]+'<strong></strong></b><progress aria-label="Enemy health"></progress><small><span></span><em></em></small>';
    const tap=document.querySelector('[data-target="'+type+'"]');
    tap.onclick=b.onclick=()=>order(type);
    $('opponents').append(b);
    const hp=b.querySelector('progress');
    hp.max=s.foes[type].max;
    refs[type]={b,tap,hp,num:b.querySelector('strong'),intent:b.querySelector('span'),time:b.querySelector('em')};
  }
  for(const [hero,title] of [['mara','Mara'],['orin','Orin']]){
    const row=document.createElement('div');
    row.className='member';
    row.innerHTML='<div class="hero"><canvas aria-hidden="true"></canvas><b>'+title+'</b><em></em><i></i></div><div class="pair"></div>';
    portrait(row.querySelector('canvas'),hero);
    refs[hero]={cd:row.querySelector('em'),meter:row.querySelector('i')};
    for(const [code,skill] of Object.entries(skills)){
      if(skill.owner!==hero)continue;
      const b=document.createElement('button');
      b.dataset.skill=code;b.className='spell';
      b.innerHTML=svg(code)+'<span>'+skill.name+'<small>'+skill.effect+'</small></span>';
      b.setAttribute('aria-label',title+' · '+skill.name+' · '+skill.effect);
      b.onclick=()=>order(code);
      refs[code]=b;row.lastChild.append(b);
    }
    $('crew').append(row);
  }
}
function focusMessage(text){
  if(text!==lastStatus){
    $('alerts').textContent=text;
    lastStatus=text;
  }
}
function update(){
  $('health').textContent=s.hp+' / '+FULL;
  $('life').value=s.hp;
  $('percent').textContent=Math.floor(100*s.work/REPAIR)+'%';
  $('work').value=s.work;
  $('repair').textContent=s.stall&&!s.end?'Stalled':'Generator';
  if(mode!=='fight')return;
  const near=types.map(id=>s.foes[id]).filter(e=>e.hp&&e.wait<=18).sort((a,b)=>a.wait-b.wait)[0];
  const incoming=near?(near.type==='hound'?'Bite':'Shock')+' in '+seconds(near.wait)+' · '+near.power+' damage':'';
  const out=s.guard?'Guard · '+seconds(s.guard):s.echo?'Echo · '+seconds(s.echo):
    s.stall?'Wisp hit · repair stalled '+seconds(s.stall):incoming||(s.time<25?'Tap an enemy to focus fire':'');
  $('notice').hidden=!paused&&!out;
  $('notice').textContent=paused?'Paused · '+(s.guard||s.echo||s.stall||near?out:'Use abilities or resume'):out;
  const impact={shield:' reflected',fork:s.gearHits===1?' echo':' echoes',wrench:'s saved'};
  $('gearBar').querySelector('b').textContent=items[s.gear].name+
    (s.gearHits?' · '+(s.gear==='wrench'?2*s.gearHits:s.gearHits)+impact[s.gear]:'');
  for(const id of types) {
    const e=s.foes[id],ref=refs[id],focus=s.focus===id&&e.hp>0;
    ref.b.disabled=ref.tap.disabled=!e.hp;
    ref.b.setAttribute('aria-pressed',String(focus));
    ref.tap.setAttribute('aria-pressed',String(focus));
    ref.b.classList.toggle('urgent',!!e.hp&&e.wait<=20);
    ref.hp.value=e.hp;
    ref.num.textContent=e.hp+'/'+e.max;
    ref.intent.textContent=!e.hp?'Incoming':id==='hound'?'Bite · −'+e.power:'Stall · −'+e.power;
    ref.time.textContent=seconds(e.respawn||e.wait);
  }
  for(const hero of ['mara','orin']){
    const cd=s[hero];
    refs[hero].cd.textContent=cd?'Ready in '+seconds(cd):'Ready';
    refs[hero].meter.style.transform='scaleX('+(1-cd/RECOVERY)+')';
  }
  for(const id of Object.keys(skills)) refs[id].disabled=!allowed(s,id);
}
function renderReport(){
  const on=s.end==='power',captained=!!beforeCaptain;
  const town=loadTown();
  if(on&&mission&&move(town,'power')&&!saveTown(town))$('saved').textContent='Town progress could not be saved';
  const data={
    fork:['Echoes fired',s.gearHits],
    shield:['Hits reflected',s.gearHits],
    wrench:['Time recovered',s.gearHits*2+'s']
  };
  const line=on&&!mission?'Find the tunnel key, then return to restore Bellwater’s power.':
    on?'Tess closes the last contact. Lamps flicker on across the river.':
    'Orin pulls Tess clear. Time Guard just before the hound bites.';
  const status=!mission?'Practice':townAtStart.power?'✓ Riverworks complete':captained?'Mara’s report':'Riverworks';
  const title=on&&!mission?'Practice complete':on?'Light on the river':'The crew pulls back';
  $('outcome').innerHTML='<div class="eyebrow">'+status+' · '+seconds(s.time)+'</div><h2 tabindex="-1">'+title+'</h2><p>'+line+'</p>';
  const facts=[['Machines defeated',s.kills],['Damage blocked',s.blocks],['Health restored',s.heals],data[s.gear]];
  $('results').innerHTML=facts.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('');
  $('again').replaceChildren();
  const button=(id,label,onClick,primary=false)=>{
    const b=document.createElement('button');b.id=id;b.textContent=label;
    b.onclick=onClick;if(primary)b.className='primary';
    $('again').append(b);
  };
  button('town','Return to Bellwater',()=>location.href='./',on&&mission);
  if(captained)button('undo','Undo handoff',()=>{
    restore(beforeCaptain);beforeCaptain=null;hall.clear();partial=0;save();show();
  },!(on&&mission));
  button('choose',on?'Try another relic':'Change equipment',()=>newGame(s.gear,true),!captained&&!(on&&mission));
  if(!captained&&!(on&&mission))button('retry','Retry the same wave',()=>newGame(s.gear,false,s.seed));
}
function show(){
  music(fightMusic(mode,mode==='report'&&s.end==='power'));
  const changed=$('stage').dataset.mode!==mode;
  $('stage').dataset.mode=mode;
  for(const name of ['kit','fight','report'])$(name).hidden=mode!==name;
  const battling=mode==='fight';
  $('notice').hidden=true;
  $('opponents').hidden=$('pause').hidden=!battling;
  $('objective').hidden=battling;
  $('objective').querySelector('h2').textContent=mode!=='report'?'Protect Tess':s.end==='power'?'Generator online':'Repairs interrupted';
  if(mode==='kit'){
    $('kit').querySelector('.eyebrow').textContent=mission?'This defense only · No Gear slot':'Practice · Find the tunnel key for the campaign';
    const loss={fork:'Arc echo',shield:'reflection',wrench:'2s per kill'}[s.gear];
    for(const b of $('relics').children){
      const id=b.dataset.gear,selected=id===s.gear,item=items[id];
      b.setAttribute('aria-pressed',String(selected));
      b.querySelector('em').textContent=item.owner+' · '+(selected?'Equipped':'Lose '+loss);
      b.setAttribute('aria-label',item.owner+' · '+item.name+' · '+(selected?'Equipped. ':'Replaces '+items[s.gear].name+'. Lose '+loss+'. Gain · ')+item.effect);
    }
  }
  for(const id of types)refs[id].tap.disabled=!battling;
  if(battling){
    for(const [id,skill] of Object.entries(skills)){
      refs[id].querySelector('small').textContent=effect(s,id);
      refs[id].setAttribute('aria-label',skill.name+' · '+effect(s,id));
    }
    paintRelic(gearIcon,s.gear);
    $('gearBar').querySelector('b').textContent=items[s.gear].name;
    $('gearBar').querySelector('span').textContent=items[s.gear].effect;
    $('pause').classList.toggle('stopped',paused);
    $('pause').innerHTML=paused?'<span aria-hidden="true">▶︎</span>Resume':'<span aria-hidden="true">Ⅱ</span>Pause';
    $('tip').textContent='Tap a foe to focus · Each hero shares a cooldown between abilities';
    focusMessage(paused?'Paused. You can issue orders.':'Protect Tess. Select a target and use abilities.');
  }
  if(mode==='kit'&&kitText(kit,true))$('kit').querySelector('p').textContent='Protect Tess · '+kitText(kit,true);
  if(mode==='report') renderReport();
  if(changed)focusScene(battling?$('pause'):mode==='kit'?$('relics').querySelector('[aria-pressed=true]'):$('report').querySelector('h2'));
  if(!battling) $('tip').textContent='Landscape recommended · Pause anytime';
  update();
  hall.draw(s,performance.now(),battling);
}
function combatEffects(events){
  if(!events.length)return;
  const now=performance.now();
  hall.add(events,now);fxUntil=now+900;
  for(const e of events){
    if(e.type==='hurt')focusMessage('Tess took '+e.n+' damage. '+s.hp+' health left.');
    if(e.type==='block')focusMessage('Orin blocked '+e.n+' damage.');
    if(e.type==='kill')focusMessage(enemyName[e.id]+' defeated.');
  }
}
function order(code){
  if(mode!=='fight')return;
  const fx=[];
  if(!cast(s,code,fx))return;
  orders.push([s.time,code]);
  combatEffects(fx);
  if(s.end) finish();
  else {save();update()}
}
function finish(){
  if(s.end==='power')chime('victory');
  paused=true;mode='report';save();show();
}
function handoff(){
  if(mode!=='fight')return;
  beforeCaptain=structuredClone(snapshot());
  while(!s.end){
    captain(s,cmd=>{
      if(cast(s,cmd))orders.push([s.time,cmd]);
    });
    tick(s);
  }
  hall.clear();
  finish();
}
function pause(stop){
  if(mode!=='fight'||paused===stop)return;
  paused=stop;
  previous=performance.now();
  save();show();
}
function frame(now){
  if(!document.hidden){
    const elapsed=Math.max(0,now-previous);
    if(mode==='fight'&&!paused){
      if(elapsed>1200)pause(true);
      else{
        partial+=elapsed;
        const fx=[];
        const from=s.time;
        while(partial>=100&&!s.end){tick(s,fx);partial-=100}
        if(from!==s.time){
          combatEffects(fx);
          if(s.end)finish();
          else {update();if(Math.floor(s.time/10)>Math.floor(from/10))save()}
        }
      }
    }
    if(now-painted>=32 && (!paused||mode!=='fight'||now<fxUntil)){
      hall.draw(s,now,mode==='fight');painted=now;
    }
  }
  previous=now;
  requestAnimationFrame(frame);
}

combatControls({fighting:()=>mode==='fight',paused:()=>paused,pause,handoff,order,firstTarget:'hound'});
prepareKit();
prepareBattle();
load();
if(new URLSearchParams(location.search).get('play')==='again'){
  // Preserve a paused wave and the previous report until a new fight starts.
  if(townAtStart.power&&mode==='report'){s=begin(s.gear,newSeed(),kit);mode='kit';orders=[];beforeCaptain=null}
  history.replaceState(null,'',location.pathname);
}
show();
requestAnimationFrame(frame);
