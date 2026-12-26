import {makeScene} from './scene.js?v=3';
import {makeLanding} from './homecoming.js';
import {portrait} from './relics.js';
import {replay as oldBelfry} from './rules.js';
import {skills,targets as types,names as enemyName,finds,gearTypes,begin,cast,allowed,tick,replay,captain,FULL,RECOVERY} from './belfry-fight.js';

const $=id=>document.getElementById(id);
const key='bellwater.belfry.3';
const hall=makeScene($('hall'));
const landing=makeLanding($('hall'));
const still=matchMedia('(prefers-reduced-motion: reduce)');
const guide=document.querySelector('dialog');
const initialStory=$('story').textContent;
const initialPicture=$('hall').getAttribute('aria-label');
const seconds=t=>(t/10).toFixed(1)+'s';
const vectors={
  rune:'M12 1 4 12l8 11 8-11zM12 7v10m-4-5h8M1 8v8m22-8v8',
  chain:'M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-3 3M7 10l-3 3a5 5 0 0 0 7 7l3-3',
  sign:'M11 8V3h2v5m-2 7v6h2v-6M2 8h17l3 3-3 4H2zM6 11.5h8',
  arc:'M15 2 5 14h6l-2 8 11-13h-7Z',
  mend:'M12 21 3 12C-3 3 9 0 12 7c4-7 15-4 9 5ZM9 12h6m-3-3v6',
  hook:'M3 21 20 4M12 6l9-3-3 9-2-4zM5 14l5 5',
  guard:'M12 2 3 5v6q0 6 9 11 9-5 9-11V5ZM12 6v11m-5-7h10',
  focus:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M1 12h6m10 0h6M12 1v6m0 10v6'
};
const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+vectors[id]+'"/></svg>';
const newSeed=()=>Math.floor(Math.random()*4294967296);
const refs={};
let mode='kit',gear=null,known=false,inspected=null;
let s,orders=[],beforeCaptain=null,outcome=null,paused=true;
let previous=0,partial=0,painted=0,lastStatus='',fxUntil=0;

function snapshot(){
  return {gear,known,seed:s.seed,time:s.time,orders};
}
function recover(p){
  return replay(p.gear,p.known,p.seed,p.time,p.orders);
}
function restore(p){
  s=recover(p);
  gear=p.gear;known=p.known;orders=p.orders;
  paused=true;partial=0;
  mode=s.end==='choice'?'choice':s.end?'report':'fight';
}
function load(){
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if(!data){
      // Bring discoveries across from the turn-based experiment, not its turn clock.
      const legacy=JSON.parse(localStorage.getItem('bellwater.belfry.2'));
      const past=legacy&&oldBelfry(legacy.route,legacy.path);
      if(past){
        gear=legacy.route==='steps'?'rune':'chain';
        known=past.sign;
      }
      return;
    }
    if(data.mode==='kit'){
      if(gearTypes.includes(data.gear))gear=data.gear;
      known=data.known===true;
      if(data.inspected===gear||(known&&data.inspected==='sign'))inspected=data.inspected;
      return;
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
  const data=mode==='kit'?{mode,gear,known,inspected}:{...snapshot(),mode,beforeCaptain,outcome};
  try {
    localStorage.setItem(key,JSON.stringify(data));
    $('saved').textContent='Saved on this device';
  } catch { $('saved').textContent='Session only · Storage blocked' }
}
function newGame(preparing,seed=newSeed()){
  if(!gear)return;
  orders=[];beforeCaptain=null;outcome=null;inspected=null;
  known=known||!!s?.known;
  mode=preparing?'kit':'fight';
  s=preparing?null:begin(gear,known,seed);
  paused=preparing;partial=0;
  previous=performance.now();
  hall.clear();
  save();show();
}
function prepareKit(){
  for(const [id,item] of Object.entries(finds)){
    const b=document.createElement('button');
    b.className='pick';b.dataset.find=id;
    b.innerHTML=svg(id)+'<span><b>'+item.action+'</b><small>'+item.detail+'</small></span><i aria-hidden="true"></i>';
    const tap=document.querySelector('[data-spot="'+id+'"]');
    tap.innerHTML=svg(id);
    tap.onclick=b.onclick=()=>{
      if(mode!=='kit')return;
      inspected=id;
      if(id==='sign')known=true;
      else gear=id;
      save();show();
    };
    refs[id]={b,tap};
    $('relics').append(b);
  }
  $('begin').onclick=()=>newGame(false);
}
function scout(){
  $('begin').disabled=!gear;
  $('story').textContent=inspected?finds[inspected].story:initialStory;
  for(const id of Object.keys(finds)){
    const marked=String(id===gear||id==='sign'&&known);
    refs[id].b.setAttribute('aria-pressed',marked);
    refs[id].tap.setAttribute('aria-pressed',marked);
  }
  const label=refs.sign.b;
  label.querySelector('b').textContent=known?'Pipkin, keeper of the crossing':finds.sign.action;
  label.querySelector('small').textContent=known?'Call Pipkin in battle to turn his claw.':finds.sign.detail;
  $('tip').textContent='Tap the landmarks to explore · Switch freely before battle';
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
    const bonus=code==='arc'&&gear==='rune'?'4 to both + 3 echo':
      code==='guard'&&gear==='chain'?'Reflect all hits · 3s':'';
    const effect=bonus||skill.effect;
    const b=refs[code];
    b.querySelector('small').textContent=effect;
    b.classList.toggle('enhanced',!!bonus);
    b.setAttribute('aria-label',(skill.owner==='mara'?'Mara':'Orin')+' · '+skill.name+' · '+effect);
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
    !s.called?'Turn his next claw against the clamp':
    s.turning?'His next claw will hit the clamp':s.callDamage+' damage · Bring him home after the fight';
  if(voice.querySelector('b').textContent!==title){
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
    ref.intent.textContent=!e.hp?'Returns in':id==='wisp'?'Weld +3 · −'+e.power:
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
  $('invitation').textContent='Pipkin offers you the brass ring. Orin eyes the waterline. “We can carry him or the ring. Your call.”';
  $('home').querySelector('b').textContent=s.called?'Bring Pipkin home':'Call Pipkin';
  $('home').querySelector('small').textContent=s.called?'Reopen the ferry crossing at Bellwater':'Bring the keeper home to Bellwater';
  $('takeBack').hidden=!beforeCaptain;
  $('tip').textContent='The fight is over · Take your time';
}
function land(id){
  if(mode!=='choice')return;
  outcome=id;mode='report';save();show();
}
function renderReport(){
  const rescued=outcome==='keeper';
  $('story').textContent=rescued?'At dusk, Pipkin takes up his old post. The first ferry in years noses out into the channel.':
    outcome?'Nia lights the brass lamp. A second light blinks back from Pipkin’s tower.':
    'Orin rows clear of the tower. The crew and the keeper are safe.';
  const title=rescued?'Welcome home, Pipkin':outcome?'A light on the quay':'The crew pulls back';
  const line=rescued?'Nia scratches a new ferry route into her atlas. Pipkin leaves a muddy claw print next to it.':
    outcome?'The ring fits the old beacon. Nia draws a little gold star on her map of Bellwater.':
    'Time Guard just before the claw strikes. Block the wisp to stop it from repairing the clamp.';
  $('outcome').innerHTML='<div class="eyebrow">'+(beforeCaptain?'Mara’s report':'Expedition')+' · '+seconds(s.time)+'</div><h2 tabindex="-1">'+title+'</h2><p>'+line+'</p>';
  const facts=[[gear==='rune'?'Rune damage':'Chain damage',s.gearDamage],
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
  else if(!outcome)button('retry','Retry the fight',()=>newGame(false,s.seed),true);
  button('choose','Explore again',()=>newGame(true),!!outcome);
  if(outcome)button('reconsider','Revisit the choice',()=>{
    mode='choice';outcome=null;save();show();
  });
  $('tip').textContent='Landscape recommended · Pause anytime';
}
function draw(now){
  if(outcome)landing(outcome,still.matches?0:now/1000);
  else hall.draw(mode==='kit'?{gear,known,inspected}:s,now,mode==='fight');
}
function show(){
  $('stage').dataset.mode=mode;
  for(const name of ['kit','fight','choice','report'])$(name).hidden=mode!==name;
  const battling=mode==='fight';
  $('notice').hidden=true;
  $('opponents').hidden=$('meters').hidden=!battling;
  $('place').hidden=$('story').hidden=battling;
  $('place').querySelector('h2').textContent=outcome?'Bellwater Quay':'The Drowned Belfry';
  $('place').querySelector('.eyebrow').textContent=outcome?'Homecoming · Dusk':
    mode==='choice'?'The clamp breaks':mode==='report'?'Retreat':'Expedition I · Low tide';
  $('hall').setAttribute('aria-label',outcome?'Nia meets the crew and '+(outcome==='keeper'?'Pipkin':'the new lamp')+' at Bellwater Quay.':initialPicture);
  for(const id of Object.keys(finds))refs[id].tap.hidden=mode!=='kit';
  for(const id of types)refs[id].tap.hidden=!battling;
  if(mode==='kit')scout();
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
  save();show();
  $(mode).querySelector('h2').focus({preventScroll:true});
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
$('home').onclick=()=>land('keeper');
$('salvage').onclick=()=>land('lamp');
$('takeBack').onclick=undoHandoff;
$('help').onclick=()=>{pause(true);guide.showModal()};
$('pause').onclick=()=>pause(!paused);
$('handoff').onclick=handoff;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
window.addEventListener('pagehide',()=>pause(true));
window.addEventListener('blur',()=>pause(true));
document.addEventListener('keydown',e=>{
  if(guide.open||mode!=='fight'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  const cmd={KeyQ:'arc',KeyW:'mend',KeyA:'hook',KeyS:'guard',Digit1:'clamp',Digit2:'wisp'}[e.code];
  if(e.code==='Space'){e.preventDefault();pause(!paused)}
  if(e.code==='KeyC'){e.preventDefault();$('voice').click()}
  if(cmd){e.preventDefault();order(cmd)}
});
prepareKit();
prepareBattle();
load();
show();
requestAnimationFrame(frame);
