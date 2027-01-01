import {showMenu} from './menus.js?v=48';
import {music,chime} from './music.js?v=33';
import {fightMusic} from './score.js?v=33';
import {combatControls,focusScene} from './combat-controls.js';
import {storeProgress} from './checkpoint.js?v=13';
import {fieldKit,effect} from './guild.js?v=54';
import {freshAtlas,readAtlas,startTrip,restoreTrip,embark,crossing,sites} from './expedition.js?v=17';
import {makeJourney} from './journey.js?v=59';
import {loadTown,saveTown,move,slotKey} from './campaign.js?v=59';
import {makeScene} from './scene.js?v=3';
import {makeLanding} from './homecoming.js';
import {portrait} from './relics.js';
import {replay as oldBelfry} from './rules.js';
import {skills,targets as types,names as enemyName,begin,cast,allowed,tick,replay,captain,FULL,RECOVERY} from './belfry-fight.js?v=54';

const $=id=>document.getElementById(id);
const key=slotKey('bellwater.belfry.4');
const hall=makeScene($('hall'));
const landing=makeLanding($('hall'));
const still=matchMedia('(prefers-reduced-motion: reduce)');
const journey=makeJourney($('hall'),travel,quay);
const initialPicture=$('hall').getAttribute('aria-label');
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
const refs={};
let mode='journey',gear=null,known=false,approach='standard',book=freshAtlas(),trip=startTrip();
let sailing=false,newFind=false;
let s,orders=[],beforeCaptain=null,outcome=null,paused=true;
let previous=0,partial=0,painted=0,lastStatus='',fxUntil=0;

function snapshot(){
  return {gear,known,approach,kit:s.kit,seed:s.seed,time:s.time,orders};
}
function recover(p){
  return replay(p.gear,p.known,p.seed,p.time,p.orders,p.approach,p.kit);
}
function restore(p){
  s=recover(p);
  gear=p.gear;known=p.known;orders=p.orders;approach=s.approach;
  paused=true;partial=0;
  mode=s.end==='choice'?'choice':s.end?'report':'fight';
}
function load(){
  try {
    let data=JSON.parse(localStorage.getItem(key));
    if(data){
      book=readAtlas(data.book);
      trip=restoreTrip(book,data.trip);
      if(data.mode==='journey')return;
      const town=loadTown();
      if(data.outcome&&town.orin&&!town.ending){trip=startTrip();return}
    }else{
      data=JSON.parse(localStorage.getItem(slotKey('bellwater.belfry.3')));
      if(!data){
        const prev=JSON.parse(localStorage.getItem(slotKey('bellwater.belfry.2')));
        book.name=!!(prev&&oldBelfry(prev.route,prev.path)?.sign);
        return;
      }
      book.name=data.known===true||!!data.outcome;
      if(data.mode==='kit'||data.outcome)return;
    }
    restore(data);
    if(mode==='choice'&&['keeper','lamp'].includes(data.outcome)){
      mode='report';outcome=data.outcome;
    }
    const prev=data.beforeCaptain;
    if(s.end&&prev&&prev.time<=s.time&&prev.seed===s.seed&&prev.gear===gear&&prev.known===known&&
        !recover(prev).end)beforeCaptain=prev;
  } catch { $('saved').textContent='Some saved progress was unavailable' }
}
function save(){
  const data={mode,book,trip:trip.orders};
  if(mode!=='journey')Object.assign(data,snapshot(),{beforeCaptain,outcome});
  try {
    storeProgress(key,JSON.stringify(data));
    $('saved').textContent='Saved on this device';
  } catch { $('saved').textContent='Session only · Storage blocked' }
}
function quay(){
  $('notebook').close();
  book.name=book.name||!!s?.known;
  s=null;mode='journey';trip=startTrip();
  paused=true;beforeCaptain=outcome=null;orders=[];sailing=false;
  hall.clear();save();show();
}
function startFight(seed=newSeed()){
  orders=[];beforeCaptain=null;outcome=null;
  mode='fight';
  s=begin(gear,known,seed,approach,fieldKit(loadTown()));
  paused=false;partial=0;previous=performance.now();
  hall.clear();save();show();
}
function travel(cmd){
  if(mode!=='journey'||sailing)return;
  if((cmd==='fight'||cmd==='auto')&&trip.stage==='tower'){
    ({gear,known,approach}=crossing(trip,book));
    startFight();
    if(cmd==='auto')handoff();
    return;
  }
  const count=book.notes.length;
  if(!embark(trip,book,cmd))return;
  newFind=book.notes.length>count;
  if(sites[cmd])chime('discovery');
  sailing=!!sites[cmd]&&!still.matches;
  save();show();
  if(sailing){
    const destination=trip;
    setTimeout(()=>{
      if(trip!==destination)return;
      sailing=false;show();
    },760);
  }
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
    hp.setAttribute('aria-label',enemyName[type]+' health');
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
function prepareSkills(){
  for(const [code,skill] of Object.entries(skills)){
    const bonus=code==='arc'&&gear==='rune'||code==='guard'&&gear==='chain';
    const details=effect(s,code);
    const b=refs[code];
    b.querySelector('small').textContent=details;
    b.classList.toggle('enhanced',!!bonus);
    b.setAttribute('aria-label',(skill.owner==='mara'?'Mara':'Orin')+' · '+skill.name+' · '+details);
  }
  $('life').max=FULL;
  $('work').max=s.foes.clamp.max;
  for(const type of types)refs[type].hp.max=s.foes[type].max;
}
function update(){
  $('health').textContent=s.hp+' / '+FULL;
  $('life').value=s.hp;
  const {clamp,wisp}=s.foes;
  $('percent').textContent=Math.floor(100*(clamp.max-clamp.hp)/clamp.max)+'%';
  $('work').value=clamp.max-clamp.hp;
  const voice=$('voice');
  const title=!s.known?'Read the sign':!s.called?'Call Pipkin':s.turning?'Pipkin heard you':'Pipkin answered';
  const detail=!s.known?'Pause to learn the keeper’s name':
    !s.called?(approach==='chime'?'Turn his next two claws against the clamp':'Turn his next claw against the clamp'):
    s.turning?(s.turnsLeft===2?'Two claws will hit the clamp':'His next claw will hit the clamp'):s.callDamage+' damage · Bring him home after the fight';
  if(voice.querySelector('b').textContent!==title||voice.querySelector('small').textContent!==detail){
    voice.querySelector('b').textContent=title;
    voice.querySelector('small').textContent=detail;
    voice.disabled=s.called;
  }
  const claw=clamp.wait<=18&&!s.turning,weld=wisp.hp&&wisp.wait<=18;
  const incoming=claw&&(!weld||clamp.wait<=wisp.wait)?'Claw in '+seconds(clamp.wait)+' · '+clamp.power+' damage':
    weld?'Wisp in '+seconds(wisp.wait)+' · Repairs clamp':'';
  const out=s.guard?'Guard · '+seconds(s.guard):incoming||(s.echo?'Echo · '+seconds(s.echo):
    s.time<30?'Tap a target to focus fire':'');
  $('notice').hidden=!paused&&!out;
  $('notice').textContent=paused?'Paused · '+(out||'Use abilities or resume'):out;
  for(const id of types) {
    const e=s.foes[id],ref=refs[id],focus=s.focus===id&&e.hp>0;
    ref.b.disabled=ref.tap.disabled=!e.hp;
    ref.b.setAttribute('aria-pressed',String(focus));
    ref.tap.setAttribute('aria-pressed',String(focus));
    ref.b.classList.toggle('urgent',!!e.hp&&e.wait<=20&&!(id==='clamp'&&s.turning));
    ref.hp.value=e.hp;
    ref.num.textContent=e.hp+'/'+e.max;
    ref.intent.textContent=!e.hp?(s.kills?'Returns in':'Arrives in'):id==='wisp'?'Weld +3 · −'+e.power:
      s.turning?'Ally · −'+e.power:'Claw · −'+e.power;
    ref.time.textContent=seconds(e.respawn||e.wait);
  }
  for(const hero of ['mara','orin']){
    const cd=s[hero];
    refs[hero].cd.textContent=cd?'Ready in '+seconds(cd):'Ready';
    refs[hero].meter.style.transform='scaleX('+(1-cd/RECOVERY)+')';
  }
  for(const id of Object.keys(skills)) refs[id].disabled=!allowed(s,id);
}
function undoHandoff(){
  if(!beforeCaptain)return;
  restore(beforeCaptain);beforeCaptain=null;outcome=null;
  hall.clear();save();show();
}
function choose(){
  const missed=!known&&!orders.some(([,cmd])=>cmd==='read');
  $('story').textContent=missed?'The tide falls past the sign. “Pipkin, keeper of the crossing.”':
    s.called?'Pipkin taps the side of the skiff, matching the rhythm of your call.':'The sign reads “Pipkin, keeper of the crossing.” He’s listening.';
  const town=loadTown();
  $('invitation').textContent=town.ending?'Replay · Your original choice stays in Bellwater.':town.orin?'Preview both paths · Either recovers the gears to finish Chapter I.':'Practice · Recruit Orin at the mill first to restore the bell. Nia keeps your notes.';
  for(const el of [$('home'),$('salvage')]){
    if(town.orin&&!town.ending)el.setAttribute('aria-haspopup','dialog');
    else el.removeAttribute('aria-haspopup');
  }
  $('home').querySelector('b').textContent=s.called?'Bring Pipkin home':'Call Pipkin';
  $('home').querySelector('small').textContent=s.called?'Reopen the ferry crossing at Bellwater':'Bring the keeper home to Bellwater';
  $('takeBack').hidden=!beforeCaptain;
  $('tip').textContent='The fight is over · Take your time';
}
function previewEnding(id){
  const town=loadTown();
  if(town.ending||!town.orin)return land(id);
  const dialog=$('firstBellPreview'),confirm=$('confirmBell');
  dialog.querySelector('.choiceEffects').open=false;
  confirm.textContent='Confirm · '+(id==='keeper'?'Bring Pipkin home':'Light the quay');
  confirm.onclick=()=>{dialog.close();land(id)};
  showMenu(dialog,'firstBellPreview',()=>()=>previewEnding(id),'reset')();
}
function land(id){
  if(mode!=='choice')return;
  const town=loadTown();
  if(move(town,id)&&!saveTown(town)){
    $('invitation').textContent='Storage is full or unavailable. Allow browser storage and try your choice again.';
    return;
  }
  outcome=id;mode='report';book.name=true;
  save();show();
}
function renderReport(){
  const rescued=outcome==='keeper';
  const town=loadTown();
  $('story').textContent=rescued?'At dusk, Pipkin takes up his old post. The first ferry in years noses out into the channel.':
    outcome?'Nia lights the brass lamp. A second light blinks back from Pipkin’s tower.':
    'Orin rows clear of the tower. The crew and the keeper are safe.';
  const title=outcome&&!town.orin?'Practice complete':rescued?'Welcome home, Pipkin':outcome?'A light on the quay':'The crew pulls back';
  const line=outcome&&!town.orin?'Nia keeps your notes. Recruit Orin at the mill, then return and win to finish Chapter I.':
    rescued?'Nia scratches a new ferry route into her atlas. Pipkin leaves a muddy claw print next to it.':
    outcome?'The ring fits the old beacon. Nia draws a little gold star on her map of Bellwater.':
    'Time Guard just before the claw strikes. Block the wisp to stop it from repairing the clamp.';
  const status=!town.orin?'Practice':town.ending?'✓ Chapter I complete':beforeCaptain?'Mara’s report':'Expedition';
  $('outcome').innerHTML='<div class="eyebrow">'+status+' · '+seconds(s.time)+'</div><h2 tabindex="-1">'+title+'</h2><p>'+line+'</p>';
  const facts=[outcome&&town.ending?['Town · First bell',town.ending==='keeper'?'Pipkin':'Beacon']:
    gear==='crew'?['Wisps defeated',s.kills]:[gear==='rune'?'Rune damage':'Chain damage',s.gearDamage],
    [s.called?'Pipkin’s damage':'Damage blocked',s.called?s.callDamage:s.blocks],
    ['Skiff health',s.hp+' / '+FULL]];
  $('results').innerHTML=facts.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('');
  $('again').replaceChildren();
  const button=(id,label,onClick,primary=false)=>{
    const b=document.createElement('button');b.id=id;b.textContent=label;
    b.onclick=onClick;if(primary)b.className='primary';
    $('again').append(b);
  };
  if(!outcome&&beforeCaptain)button('undo','Undo handoff',undoHandoff,true);
  else if(!outcome)button('retry','Retry the fight',()=>startFight(s.seed),true);
  button('town','Return to Bellwater',()=>location.href='./',!!outcome);
  button('choose',outcome?'Sail again':'Restart expedition',quay);
  if(outcome)button('reconsider',town.ending?'Preview other ending':'Revisit the choice',()=>{
    mode='choice';outcome=null;save();show();
  });
  $('tip').textContent='Landscape recommended · Pause anytime';
}
function draw(now){
  if(mode==='journey')journey.draw(still.matches?0:now/1000);
  else if(outcome)landing(outcome,still.matches?0:now/1000);
  else hall.draw(s,now,mode==='fight');
}
function show(){
  music(fightMusic(mode,outcome));
  const changed=$('stage').dataset.mode!==mode;
  $('stage').dataset.mode=mode;
  for(const name of ['journey','fight','choice','report'])$(name).hidden=mode!==name;
  const battling=mode==='fight';
  $('notice').hidden=true;
  $('opponents').hidden=$('meters').hidden=!battling;
  $('place').hidden=$('story').hidden=battling;
  $('place').querySelector('h2').textContent=outcome?'Bellwater Quay':'The Drowned Belfry';
  $('place').querySelector('.eyebrow').textContent=outcome?'Homecoming · Dusk':
    mode==='choice'?'The clamp breaks':mode==='report'?'Retreat':'Expedition I · Low tide';
  $('hall').setAttribute('aria-label',outcome?'Nia meets the crew and '+(outcome==='keeper'?'Pipkin':'the new lamp')+' at Bellwater Quay.':initialPicture);
  $('atlas').hidden=$('markers').hidden=mode!=='journey';
  $('journey').inert=sailing;
  $('markers').inert=sailing;
  $('stage').classList.toggle('sailing',sailing);
  for(const id of types)refs[id].tap.hidden=!battling;
  if(mode==='journey'){
    journey.render(trip,book,sailing,newFind);
    if(!sailing&&!document.activeElement.closest('header'))focusScene($('heading'));
  }
  if(battling){
    prepareSkills();
    $('pause').classList.toggle('stopped',paused);
    $('pause').innerHTML=paused?'<span aria-hidden="true">▶︎</span>Resume':'<span aria-hidden="true">Ⅱ</span>Pause';
    $('tip').textContent='Break the clamp · Tap to focus fire · Wisp hits repair it';
    focusMessage(paused?'Paused. You can issue orders.':'Free the keeper. Select a target and use abilities.');
    update();
  }
  if(mode==='choice')choose();
  if(mode==='report')renderReport();
  if(changed&&mode!=='journey')focusScene(battling?$('pause'):$(mode).querySelector('h2'));
  draw(performance.now());
}
function combatEffects(events){
  if(!events.length)return;
  const now=performance.now();
  hall.add(events,now);fxUntil=now+900;
  for(const e of events){
    if(e.type==='hurt')focusMessage('Skiff took '+e.n+' damage. '+s.hp+' health left.');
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
  paused=true;mode=s.end==='choice'?'choice':'report';
  if(mode==='choice')chime('victory');
  save();show();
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
      draw(now);painted=now;
    }
  }
  previous=now;
  requestAnimationFrame(frame);
}

$('voice').onclick=()=>{
  if(!s.known){pause(true);order('read');focusMessage('His name is Pipkin. Call Pipkin to turn his next claw.')}
  else {order('call');focusMessage('Pipkin heard you. His next claw hits the clamp.')}
};
$('home').onclick=()=>previewEnding('keeper');
$('salvage').onclick=()=>previewEnding('lamp');
$('takeBack').onclick=undoHandoff;
combatControls({fighting:()=>mode==='fight',paused:()=>paused,pause,handoff,order,
  firstTarget:'clamp',call:()=>$('voice').click()});
prepareBattle();
load();
if(new URLSearchParams(location.search).get('sail')==='again'){
  if(outcome)quay();
  history.replaceState(null,'',location.pathname);
}
show();
requestAnimationFrame(frame);
