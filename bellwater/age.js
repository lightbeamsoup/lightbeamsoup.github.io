import {loadTown,saveTown,townKey,elapse,move,scouts,odds} from './campaign.js';
import {makeTown} from './town.js';
import {makeTunnel} from './tunnel-art.js';
import {tunnelText,tunnelSteps,actions,advanceTunnel} from './tunnel.js';

const $=id=>document.getElementById(id);
const town=makeTown($('hall'));
const still=matchMedia('(prefers-reduced-motion: reduce)');
let s=loadTown(),visiting=false,picking=false,working=false,tunnel,painted=-100;
const art={
  flour:'M5 21 18 6M16 8q-2-6 6-6-1 7-6 6ZM12 13Q7 11 11 5q4 3 1 8Zm-5 5q-5-2-1-8 4 3 1 8Zm5-5q2 5 9 0-3-4-9 0Zm-5 5q2 6 9 0-4-4-9 0Z',
  timber:'M3 13 13 3c5-4 12 4 8 8L11 21M12 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0M7 17h.1M9 11l7-6m-4 9 6-6',
  ore:'M2 17l4-11 8-3 8 7-3 9-10 2zM6 6l6 4 2-7m-2 7-3 11m3-11h10',
  bell:'M4 18h16l-2-4V9a6 6 0 0 0-12 0v5l-2 4ZM10 21h4M12 3V1',
  wheel:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 2v20M2 12h20M5 5l14 14m0-14L5 19',
  ferry:'M2 13h20l-4 6H6zM12 13V2L4 10h8m-9 12h18',
  forge:'M4 21l10-10m-3-6 6 6 4-4-6-5zM3 12l9 9m-7-4-3 3',
  eye:'M1 12q11-15 22 0-11 15-22 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  guild:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 9a7 7 0 0 1 14 0Zm13-17q9 4 0 8m2 3q5 1 5 6h-3',
  power:'M14 2 4 14h7l-1 8 10-12h-7z',
  train:'M7 18h10q3 0 3-4V6q0-4-4-4H8Q4 2 4 6v8q0 4 3 4ZM4 10h16m-8-8v8M4 22l4-4m12 4-4-4m-9-4h1m8 0h1',
  glint:'M12 1q1 10 11 11-10 1-11 11Q11 13 1 12 11 11 12 1Z',
  next:'M4 12h16m-6-6 6 6-6 6'
};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+art[k]+'"/></svg>';
const bells=()=>Number(!!s.ending)+Number(s.second)+Number(s.third);
const ready=()=>s.flour>=4&&s.timber>=8;
const investigating=()=>s.leader==='self'&&!s.tunnel;
const actor=()=>scouts.find(p=>p.id===s.leader);
const firstCar=()=>s.car==='people'?'Passenger coach':'Freight wagon';
const save=()=>{
  $('saved').textContent=saveTown(s)?'Saved on this device':'Storage unavailable · Use a browser with local storage';
};
function describe(kicker,title,text,quote){
  $('passage').textContent=kicker;
  $('heading').textContent=title;
  $('narration').textContent=text;
  $('story').textContent=quote;
  $('tip').textContent=kicker+' · '+title;
}
function button(id,title,text='',image='next',kind='primary',chance=null){
  const b=document.createElement('button');
  b.className='option '+kind;b.dataset.act=id;
  b.innerHTML=svg(image)+'<span>'+title+(text?'<small>'+text+'</small>':'')+'</span>'+
    (chance===null?'':'<b class="chance">'+chance+'%</b>');
  b.onclick=()=>act(id);
  $('actions').append(b);
}
function pin(x,y,title,action){
  const b=document.createElement('button');
  b.className='glint';b.style.setProperty('--x',100*x/384+'%');b.style.setProperty('--y',100*y/180+'%');
  b.setAttribute('aria-label',title);b.title=title;b.innerHTML=svg('glint');
  b.onclick=action;$('markers').append(b);
}
function stores(){
  $('stores').innerHTML=[['flour',s.flour,'Flour'],['timber',s.timber,'Timber'],['ore',s.ore,'Ore'],['bell',bells()+'/3','']]
    .map(([k,n,label])=>'<span class="'+(k==='bell'?'bells':'')+'">'+svg(k)+n+'<small>'+label+'</small></span>').join('');
  $('stores').setAttribute('aria-label','Stores and orders. '+s.flour+' flour, '+s.timber+' timber, '+s.ore+' ore, '+bells()+' bells.');
}
function supplyTime(){
  const copy=structuredClone(s);
  for(let h=1;h<=24;h++){
    elapse(copy,copy.at+3600000);
    if(copy.flour>=4&&copy.timber>=8){
      const minutes=Math.max(1,Math.ceil((copy.at-Date.now())/60000));
      return (minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60?minutes%60+'m':'');
    }
  }
  return 'a later shift';
}
function project(){
  if(!s.wheel){
    describe('Age I · The three bells','A wheel of its own',
      'Mara holds the mill together with a spell. Replace the broken paddles so she can let go.',
      '“When the wheel turns by itself,” Mara tells Nia, “we’re going fishing.”');
    button('oak','Fit oak paddles','Spend 4 timber. Mill 4 flour each hour.','wheel');
    button('patch','Patch the old paddles','Keep the timber. Mill 2 flour each hour.','timber','pick');
  }else if(!s.orin){
    describe('Daily job · First loaves','Mara lets go',
      'The wheel keeps turning. One flour per hour feeds the village. Bake a meal for Orin and he’ll lend you his skiff.',
      'Nia gets the first bite. Mara has forgotten how to bait a hook.');
    button('loaves','Bake for Orin','Use 2 flour · Recruit your ferryman','flour');
  }else if(!s.ending){
    describe('First bell · The crossing','A bell upriver',
      'A ferry bell is ringing beyond the bend. Tess needs a pair of gears from its tower to power the landing.',
      '“That bell hasn’t rung since Reedbank lost its ferry.” Orin pushes the skiff off the mud.');
    button('belfry','Sail to the belfry','Lead the expedition or send Mara ahead.','ferry');
  }else if(!s.machine){
    describe('First bell restored · One gear pair','Where should Tess fit it?',
      'The ferry needs 4 flour and 8 timber. Households eat first. The rest goes to the landing order.',
      s.ending==='keeper'?'Pipkin waves a claw as Tess opens the crate. Both brass gears are intact.':'The quay lamp burns gold. Under the ring, Tess finds a matched pair of gears.');
    button('saw','Drive the saw','Cut 2 timber every hour.','timber');
    button('winch','Power the winch','Trade 2 extra flour for 4 timber each hour.','ferry','pick');
  }else if(!s.landing&&!ready()){
    const flour=Math.max(0,4-s.flour),wood=Math.max(0,8-s.timber);
    if(working){
      describe('The landing order · Workshop','One last shift',
        'Tess marks the missing supplies on a board. Finish just this order by hand. The machines keep their own hours.',
        '“You hold the boards,” says Tess. “I’ll keep my fingers clear.”');
      button('work','Finish the order',[flour&&flour+' flour',wood&&wood+' timber'].filter(Boolean).join(' and ')+' straight to the landing.','forge');
      button('back','Leave it to the crew','','next','secondary');
    }else{
      describe('Reedbank · Standing order','Rebuild the landing',
        'Reserved  '+Math.min(s.flour,4)+' / 4 flour  ·  '+Math.min(s.timber,8)+' / 8 timber.\nThe crew will finish in about '+supplyTime()+', even while you’re away.',
        s.machine==='saw'?'The first board slides off the saw. Someone has carved a little bell into the end.':'The winch pulls a timber barge against the tide. Orin gives an approving nod.');
      button('workshop','Work with Tess','Finish now without waiting for the crew.','forge');
    }
  }else if(!s.landing){
    describe('Reedbank · Order ready','Choose the landing',
      'Spend 4 flour and 8 timber to reopen the crossing. The bell founder is waiting on the far bank.',
      'Nia ties a ribbon to the first post. Across the river someone waves a hat.');
    button('mill','Beside the mill','Bring in 1 extra timber each hour.','wheel');
    button('quay','At the quay','Unload 1 extra ore each hour.','ferry','pick');
  }else if(!s.taught){
    describe('Second bell · Homecoming','The founder returns',
      'The ferry brings Reedbank’s bell founder home. She can repair the second bell if someone learns to run the forge.',
      'Nia rings the little ferry bell. One light answers across the water.');
    button('teach','Train a guild apprentice','Leave routine castings in local hands.','guild');
  }else if(!s.second){
    describe('Second bell · Foundry','The missing clapper',
      'The apprentice keeps the furnace hot. The founder has the old mold ready for a test.',
      '“This bell was built to call something bigger than a boat,” she says.');
    button('cast','Cast the clapper','Ring the second bell.','bell');
  }else if(!s.found&&!s.tunnel){
    describe('Two bells restored · Reedbank','A sound underground',
      'The established route brings '+(s.landing==='quay'?3:2)+' ore per hour. The next crew will check the riverbank as they work.',
      'Two notes fade over the river. A third answers from under the towpath.');
    button('haul','Run the first haul now','Bring the ore home and check the bank.','ore');
  }else if(s.found){
    if(investigating()){
      if(!tunnelSteps.includes(s.step))s.step='entry';
      const info=tunnelText(s.step);
      describe('Expedition · Railway tunnel',info.title,info.body,info.quote);
      for(const {id,label,x,y} of actions(s.step)){
        button('tunnel-'+id,label,'',id==='clean'?'eye':'next',id==='enter'&&s.step==='entry'?'pick':'primary');
        pin(x,y,label,()=>act('tunnel-'+id));
      }
    }else if(picking){
      describe('Guild · Choose a scout','Who goes inside?',
        'Everyone can check the line. Skill and luck set the chance of spotting an old sign.',
        'The ore boats keep running while the guild investigates.');
      for(const scout of scouts)button('send-'+scout.id,scout.name+' · '+scout.trait,'Skill '+scout.skill+'  ·  Luck '+scout.luck,'guild','pick',odds(scout));
      button('back','Go back','','next','secondary');
    }else{
      describe('New discovery · Awaiting orders','A tunnel in the bank',
        'The ore crew uncovered rails under the towpath. They marked the entrance and went back to work.',
        '“We haven’t gone in,” says the foreman. “That decision’s yours.”');
      button('lead','Lead the search','Examine the tunnel yourself.','eye');
      button('assign','Send someone','Choose a hero or a guild scout.','guild','pick');
    }
  }else if(!s.power){
    const who=actor();
    const extra=who?'Roll '+s.roll+' · Sign chance '+odds(who)+'%. ':'';
    describe(who?who.name+'’s field report':'Expedition · Signal room',s.sign?'The Reedbank sign':'A brass signal key',
      extra+(s.sign?'The sign is back.'+(s.salvage?' +'+s.salvage+' timber. ':' Stores full. '):'The old sign stayed behind. ')+'The key fits Tess’s generator.',
      s.sign?'“Last train after the third bell.” Nia marks the railway in her atlas.':'The tag reads “Generator.” Across the river, an old machine stirs.');
    button('generator','Protect Tess','Power the railway signal at the riverworks.','power');
  }else if(!s.third){
    describe('Third bell · Signal works','A spark across the river',
      'The generator lights the line to the third bell. Two pieces of ore will make the missing contact.',
      'Mara steps away from the switch. The current holds.');
    button('ring','Ring all three bells','Fit the contact · Use 2 ore','bell');
  }else if(!s.car){
    describe('Three bells restored · First line','What rides the rails?',
      'Three bells answer one another. A buried railway lights up all the way to Reedbank. Choose the first car.',
      'Orin checks the river, then the rails. “I wonder how fast she goes.”');
    button('people','Carry passengers','Give the first seats to the families of Reedbank.','guild');
    button('freight','Carry freight','Send the first wagon of tools to the foundry.','ore','pick');
  }else{
    describe('Age I complete · Rediscovery','The first departure',
      (s.car==='people'?'Reedbank’s families ride the line home.':'A wagon of Bellwater tools rolls toward Reedbank.')+' The next age is Industry. Your town, crew and routes stay here.',
      'Mara and Nia sit on the dock. Behind them the mill turns, quite happily, on its own.');
    button('visit','Visit Bellwater','Follow the train and check in on the crew.','eye');
    button('belfry','Explore the river again','Chart another route for Mara.','ferry','pick');
  }
}

function visit(){
  $('story').textContent='Tap a glint to visit a familiar place.';
  const stop=(x,y,label,line)=>pin(x,y,label,()=>{$('story').textContent=line});
  stop(86,91,'The mill',s.wheel?'The '+(s.wheel==='oak'?'oak':'patched')+' paddles turn. Each hour the mill sets one sack of flour aside for the village.':'Mara’s palms are green with light. The minute she looks away, the paddles stop.');
  stop(35,125,'Mara and Nia',s.wheel?'Nia swears the fish under the wheel is the same one that stole their bait last summer.':'Nia has brought two fishing rods. She waits beside her mother.');
  stop(276,42,'Bell towers',['The towers are silent. Only the bell upriver is ringing.','One bell calls out across the crossing.','Two bells ring. A third note echoes from below.','All three bells ring. The apprentice can hear them even over the sound of the forge.'][bells()]);
  if(s.orin)stop(170,145,'The landing',s.landing?'Another skiff unloads ore at the '+(s.landing==='mill'?'mill landing.':'quay.'):'Orin has saved half a loaf for the ride to the belfry.');
  if(s.ending)stop(335,134,'The crossing',s.ending==='keeper'?'Pipkin counts each passenger twice, once with each claw.':'The gold lamp turns river mist into a path of light.');
  if(s.sign||s.third)stop(153,72,'The old line',s.sign?'Reedbank →  ·  Last train after the third bell.':s.car?firstCar()+' · The first car rattles along the ridge.':'Old rails glitter between the trees.');
}
function show(){
  const inside=!visiting&&investigating();
  $('stage').classList.toggle('visiting',visiting);
  $('visit').lastElementChild.textContent=visiting?'Return':'Visit';
  $('place').querySelector('h2').textContent=inside?'The hidden railway':visiting?'Bellwater Quay':s.third?'Railway bridge':s.landing?'Reedbank crossing':s.ending?'The workshop':s.orin?'Ferry landing':'Mill Row';
  $('place').querySelector('.eyebrow').textContent=visiting?'Visit · The riverfront':s.car?'Age I complete':'Age I · Rediscovery';
  $('hall').setAttribute('aria-label',inside?'A flooded railway tunnel with a station sign and lever.':'Bellwater, its mill and ferry. '+bells()+' of three bells restored.');
  $('markers').replaceChildren();$('actions').replaceChildren();
  stores();
  if(visiting)visit();
  else project();
  $('actions').classList.toggle('compact',$('actions').childElementCount>=3);
  $('tip').textContent=visiting?'Visit · No orders needed':$('tip').textContent;
  draw(performance.now());
}
function act(id){
  if(id==='belfry'||id==='generator'){
    location.href='./'+id+'.html'+(id==='belfry'&&s.car?'?sail=again':'');
    return;
  }
  if(id==='visit')visiting=!visiting;
  else if(id==='assign')picking=true;
  else if(id==='workshop')working=true;
  else if(id==='back')picking=working=false;
  else{
    picking=working=false;
    if(id.startsWith('tunnel-')){
      const next=advanceTunnel(s.step,id.slice(7));
      if(tunnelSteps.includes(next))s.step=next;
      else move(s,next);
    }else move(s,id);
    save();
  }
  show();
}
function journal(){
  const who=actor();
  const entry=(title,body)=>'<section><h3>'+title+'</h3><p>'+body+'</p></section>';
  const wheel=s.wheel?(s.wheel==='oak'?4:2)+' flour each hour. One feeds the village.':'The mill needs a repair.';
  const machine=s.machine==='saw'?'The saw adds 2 timber each hour.':s.machine==='winch'?'The winch trades 2 surplus flour for 4 timber once each hour.':'';
  const ferry=s.landing?'The ferry brings '+(s.landing==='mill'?'2 ore and 1 timber':'3 ore')+' each hour.':s.machine?'The crew protects 4 flour and 8 timber for the crossing.':'';
  const stage1=s.ending?(s.ending==='keeper'?'Pipkin joined the ferry crew.':'The keeper’s ring lights the quay.'):'Free the keeper and recover a pair of gears.';
  const stage2=s.second?'A guild apprentice keeps the forge running.':s.landing?'The bell founder stepped ashore. Train an apprentice.':'Reopen Reedbank and bring the founder home.';
  const stage3=s.car?firstCar()+' · Age I complete.':s.third?'Choose the first rail car.':s.power?'Fit the signal contact.':'Restore the power at the riverworks.';
  const scouting=who?who.name+' · Skill '+who.skill+' · Luck '+who.luck+'\nRolled '+s.roll+' against a '+odds(who)+'% chance. ':'You led the search. ';
  const tunnelLine=s.tunnel?scouting+(s.sign?'The sign came home with '+s.salvage+' timber.':'The crew brought the key home without the sign.'):
    s.found?'A new tunnel is waiting for orders. Regular hauls continue.':'Familiar routes run on their own. The crew will flag new discoveries.';
  $('log').innerHTML='<p class="nextjob">'+(s.orin?'First loaves baked · Orin recruited':'First job · Repair the mill and bake two loaves')+'</p>'+
    entry('The restoration · '+bells()+' / 3 bells','1 · '+stage1+'\n2 · '+stage2+'\n3 · '+stage3)+
    entry('Stores and standing orders',s.flour+' / 24 flour · '+s.timber+' / 48 timber · '+s.ore+' / 24 ore\n'+[wheel,machine,ferry].filter(Boolean).join(' '))+
    entry('The guild',tunnelLine+'\nScouts have a 14% base chance plus 10 points per skill and 6 per luck. A lower roll is better.')+
    entry('When you’re away','Supplies accumulate to their limits. Choices wait, fights pause and unfinished work carries over. Progress saves in this browser on this device.');
  $('journal').showModal();
}
function draw(now){
  const t=still.matches?0:now/1000;
  if(!visiting&&investigating()){
    tunnel??=makeTunnel($('hall'));tunnel(s.step,t);
  }else town(visiting?{...s,visit:true}:s,t);
}
function frame(now){
  if(!document.hidden&&!still.matches&&now-painted>=40){draw(now);painted=now}
  requestAnimationFrame(frame);
}
function sync(){
  s=loadTown();picking=working=false;show();
}
$('help').onclick=$('stores').onclick=journal;
$('visit').onclick=()=>act('visit');
window.addEventListener('storage',e=>{if(e.key===townKey&&e.newValue!==JSON.stringify(s))sync()});
window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setInterval(()=>{
  if(!document.hidden&&elapse(s)){save();show()}
},30000);
save();show();
requestAnimationFrame(frame);
