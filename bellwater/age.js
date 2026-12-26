import {loadTown,saveTown,townKey,elapse,move,scouts,odds,slot,otherTown,switchTown} from './campaign.js?v=5';
import {titles,openEpisode,play,available} from './chapters.js';
import {needsTraining,info,guild,chapters} from './folio.js';
import {jobs} from './assignments.js';
import {makeTown} from './town.js?v=5';
import {makeTunnel} from './tunnel-art.js';
import {tunnelText,tunnelSteps,actions,advanceTunnel} from './tunnel.js';

const $=id=>document.getElementById(id);
const town=makeTown($('hall'));
const still=matchMedia('(prefers-reduced-motion: reduce)');
let s=loadTown(),visiting=false,picking=false,tunnel,painted=-100;
let current=s.age.active?openEpisode(s,s.age.active):null;
let scene=null;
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
  b.innerHTML=svg(image);
  const words=document.createElement('span');words.textContent=title;
  if(text){const sub=document.createElement('small');sub.textContent=text;words.append(sub)}
  b.append(words);
  if(chance!==null){const badge=document.createElement('b');badge.className='chance';badge.textContent=chance+'%';b.append(badge)}
  b.onclick=()=>act(id);
  $('actions').append(b);return b;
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
function launch(id,label,detail,icon='next',kind='primary'){
  button('open-'+id,(s.age.files[id]?'Resume · ':'')+label,detail,icon,kind);
}
function project(){
  const r=s.age.results;
  if(s.age.legacy){
    describe('Expanded Age I','Welcome back',
      'Your waterfront is safe. Play the full story in a separate town or keep this one and visit new chapters.',
      'Nia opens a second atlas. “Look how much there is between the places we know.”');
    if(!otherTown())button('fresh','Start the expanded story','Keep this town in slot '+slot+'.','ferry');
    button('stay','Continue this town','Play the new chapters from the chapter list.','eye','pick');
  }else if(s.age.notice){
    const id=s.age.notice,report=r[id],job=jobs[id];
    const pays={mill:'The wheel turns on its own. Mara can now travel with Orin.',order:'Extra orders add 1 flour and 1 timber each.',
      reedbank:'Lysa steps onto the dock. Nia rings the little ferry bell. One light answers across the water.',
      forge:'The new clapper is ready. Fen can tend the forge alone.',
      survey:'Pip hands a copy of the chart to the ore crew.',signal:'A tiny green light appears on the third bell.',
      departure:'“Tickets, please.” Nia has cut a little notch out of every one, in the shape of a fish.'};
    describe(report?'Guild journal · Recorded':'Practice · Complete',titles[id]||'Back on the river',
      report?.summary||'Your first outcome and all permanent choices are unchanged.',
      job?job.prize+' · '+job.perk:pays[id]||'The crew takes a well-earned rest.');
    button('continue','Back to town');
    if(needsTraining(s))button('training','Choose specialties','New training is available.','guild','pick');
  }else if(!s.wheel){
    describe('Age I · The three bells','A wheel of its own',
      'Mara holds the mill together with a spell. Replace the broken paddles so she can let go.',
      '“When the wheel turns by itself,” Mara tells Nia, “we’re going fishing.”');
    launch('mill','Inspect the waterwheel','Find the fault and test the current.','wheel');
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
    if(!r.jobMara)launch('jobMara','Nia’s lost floats','Optional · Earn a healing charm.','eye','pick');
    if(needsTraining(s))button('training','Train the crew','','guild','secondary');
  }else if(!s.machine){
    describe('First bell restored · One gear pair','Where should Tess fit it?',
      'The ferry needs 4 flour and 8 timber. Households eat first. The rest goes to the landing order.',
      s.ending==='keeper'?'Pipkin waves a claw as Tess opens the crate. Both brass gears are intact.':'The quay lamp burns gold. Under the ring, Tess finds a matched pair of gears.');
    button('saw','Drive the saw','Cut 2 timber every hour.','timber');
    button('winch','Power the winch','Trade 2 extra flour for 4 timber each hour.','ferry','pick');
  }else if(!s.landing&&!ready()){
    describe('Reedbank · Standing order','Rebuild the landing',
      'Reserved  '+Math.min(s.flour,4)+' / 4 flour  ·  '+Math.min(s.timber,8)+' / 8 timber.\nThe crew will finish in about '+supplyTime()+', even while you’re away.',
      s.machine==='saw'?'The first board slides off the saw. Someone has carved a little bell into the end.':'The winch pulls a timber barge against the tide. Orin gives an approving nod.');
    launch('order','Work with Tess','Plan shifts and finish the order now.','forge');
    if(!r.jobOrin)launch('jobOrin','The lantern run','Optional · Escort the school boat.','ferry','pick');
  }else if(!s.landing){
    describe('Reedbank · Order ready','Choose the landing',
      'Spend 4 flour and 8 timber to reopen the crossing. The bell founder is waiting on the far bank.',
      'Nia ties a ribbon to the first post. Across the river someone waves a hat.');
    button('mill','Beside the mill','Bring in 1 extra timber each hour.','wheel');
    button('quay','At the quay','Unload 1 extra ore each hour.','ferry','pick');
    if(s.age.files.order)launch('order','Finish village requests','','forge','secondary');
  }else if(!r.reedbank&&!s.taught){
    describe('Chapter II · The far bank','A ferry to Reedbank',
      'Lysa has a job she can’t leave. Cross the river to learn what the far bank needs from Bellwater.',
      'Orin checks the ropes. “Remember, the current changes around the islands.”');
    launch('reedbank','Take the ferry','Pack the hold and navigate the narrows.','ferry');
    if(!r.jobOrin)launch('jobOrin','The lantern run','Optional · Help Orin light the way.','eye','pick');
  }else if(!s.taught){
    describe('Second bell · Homecoming','The founder returns',
      'The ferry brings Reedbank’s bell founder home. She can repair the second bell if someone learns to run the forge.',
      'Nia rings the little ferry bell. One light answers across the water.');
    launch('forge','Open the foundry','Train Fen and cast the second clapper.','forge');
    if(!r.jobTess)launch('jobTess','Little iron feet','Optional · Find a lining for Tess.','guild','pick');
  }else if(!s.second){
    describe('Second bell · Foundry','The missing clapper',
      'Fen keeps the furnace hot while Lysa fits the new clapper. The town gathers under the tower.',
      '“This bell was built to call something bigger than a boat,” she says.');
    button('cast','Ring the second bell','Listen for an answer underground.','bell');
  }else if(!r.survey&&!s.leader){
    describe('Chapter IV · The missing road','Two echoes',
      'Somewhere under the old road, something answered the bells. Pip has two possible routes to the signal watch.',
      'Pip folds a letter into the chart. “No address, just a picture of a fern.”');
    launch('survey','Survey the valley','Explore the flooded road or the ridge.','eye');
    if(!r.jobPip)launch('jobPip','The summer post','Optional · Earn the courier seal.','guild','pick');
    if(needsTraining(s))button('training','Train the crew','','guild','secondary');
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
      for(const scout of scouts)button('send-'+scout.id,scout.name+' · '+scout.trait,'Skill '+scout.skill+'  ·  Luck '+scout.luck,'guild','pick',odds(scout,s));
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
    const extra=who?'Roll '+s.roll+' · Sign chance '+(s.chance??odds(who,s))+'%. ':'';
    describe(who?who.name+'’s field report':'Expedition · Signal room',s.sign?'The Reedbank sign':'A brass signal key',
      extra+(s.sign?'The sign is back.'+(s.salvage?' +'+s.salvage+' timber. ':' Stores full. '):'The old sign stayed behind. ')+'The key fits Tess’s generator.',
      s.sign?'“Last train after the third bell.” Nia marks the railway in her atlas.':'The tag reads “Generator.” Across the river, an old machine stirs.');
    button('generator','Protect Tess','Power the railway signal at the riverworks.','power');
    if(needsTraining(s))button('training','Train the crew','','guild','secondary');
  }else if(!r.signal&&!s.third){
    describe('Chapter V · The signal house','Lines in the dark',
      'The generator hums. Between here and the third bell, a dozen old signals are still dark.',
      '“Remember the first time we let the current through?” says Tess. “Same idea. Bigger wheel.”');
    launch('signal','Restore the signal line','Route power through the districts.','power');
  }else if(!s.third){
    describe('Third bell · Signal works','A spark across the river',
      'The generator lights the line to the third bell. Two pieces of ore will make the missing contact.',
      'Mara steps away from the switch. The current holds.');
    button('ring','Ring all three bells','Fit the contact · Use 2 ore','bell');
  }else if(!s.car){
    describe('Three bells restored · First line','The doors open',
      'The railway lights up all the way to Reedbank. A crowd has gathered by the rails.',
      'Nia has made the very first ticket. She’s folded it exactly in half, so that she and Mara can share.');
    launch('departure','Ride the first train','Plan the first service and meet the valley.','train');
  }else{
    describe('Age I complete · Rediscovery','The first departure',
      (s.car==='people'?'The passenger service is running.':'The freight service is running.')+' The next age is Industry. Your town, crew and routes stay here.',
      'Mara and Nia sit on the dock. Behind them the mill turns, quite happily, on its own.');
    button('visit','Visit Bellwater','Follow the train and check in on the crew.','eye');
    button('book','Chapters and guild work','Return for the people and places you missed.','guild','pick');
  }
}

function visit(){
  $('story').textContent='Tap a glint to visit a familiar place.';
  const stop=(x,y,label,line)=>pin(x,y,label,()=>{$('story').textContent=line});
  stop(86,91,'The mill',s.wheel?'The '+(s.wheel==='oak'?'oak':'patched')+' paddles turn. Each hour the mill sets one sack of flour aside for the village.':'Mara’s palms are green with light. The minute she looks away, the paddles stop.');
  stop(35,125,'Mara and Nia',s.wheel?'Nia swears the fish under the wheel is the same one that stole their bait last summer.':'Nia has brought two fishing rods. She waits beside her mother.');
  stop(276,42,'Bell towers',['The towers are silent. Only the bell upriver is ringing.','One bell calls out across the crossing.','Two bells ring. A third note echoes from below.','All three bells ring. The apprentice can hear them even over the sound of the forge.'][bells()]);
  const {reedbank,forge,survey}=s.age.results;
  if(reedbank)stop(283,158,'Lysa’s workshop',forge?(forge.masterwork?'Fen has stamped a little star into every masterwork. ':'Fen is running the furnace. ')+(forge.emblem==='handprint'?'A small palm print marks the clapper.':'A tiny wheel turns in the brass.'):'Lysa is sorting the metal by ear. Each piece rings at a different pitch.');
  if(survey)stop(353,68,'Pip’s survey',survey.hamlet?'A tiny fern grows out of the corner of the chart. Lowfern has an address again.':survey.both?'Two ways through the valley, all the way to the signal watch.':'Pip hangs a dry chart by the fire and starts another.');
  if(s.orin)stop(170,145,'The landing',reedbank?({freight:'The market ferry is low in the water. Una has sent the timber she promised.',orchard:'The first launch smells of pears and warm flour from Sol’s orchard.',school:'Orin helps the youngest pupils count the rings in his rope. Ren calls them in for their lesson.'})[reedbank.charter]:s.landing?'Another skiff unloads ore at the '+(s.landing==='mill'?'mill landing.':'quay.'):'Orin has saved half a loaf for the ride to the belfry.');
  if(s.ending)stop(335,134,'The crossing',s.ending==='keeper'?'Pipkin counts each passenger twice, once with each claw.':'The gold lamp turns river mist into a path of light.');
  if(s.age.results.departure){
    const book=s.age.results.departure;
    stop(218,105,'The timetable',book.ina?'Ina’s post comes by rail now. '+(book.ina==='seat'?'She has a ticket of her own.':'Pip is learning her route.'):book.delivered.at(-1).line);
    stop(244,32,'Nia’s drawing',({wheel:'A waterwheel and a tiny silver fish. “This is where it started.”',bell:'Three bells. Three lines of ripples, all the way to the far bank.',rail:'The railway runs off the edge of the paper. Nia brings another sheet.'})[book.stamp]);
  }
  if(s.sign||s.third)stop(153,72,'The old line',s.sign?'Reedbank →  ·  Last train after the third bell.':s.car?firstCar()+' · The first car rattles along the ridge.':'Old rails glitter between the trees.');
}
function start(id){
  const next=openEpisode(s,id);
  if(!next)return;
  current=next;visiting=picking=false;s.age.notice=null;
  save();show();
}
function showScene(){
  const {id,module,state,ctx}=current;
  const v=scene=module.view(state,ctx);
  describe(v.kicker||titles[id],v.title,v.body,v.quote);
  $('place').querySelector('h2').textContent=v.place;
  $('place').querySelector('.eyebrow').textContent=titles[id];
  $('hall').setAttribute('aria-label',v.place+' · '+v.quote);
  $('clue').hidden=!v.hint&&!v.spots?.length;
  for(const a of v.actions){
    const b=button('step-'+a.id,a.label,a.detail||'',a.primary?'next':'glint',a.primary?'primary':'pick');
    b.disabled=!!a.disabled;
  }
  for(const a of v.spots||[]){
    const b=document.createElement('button');
    b.className=a.bare?'bare':'glint';b.dataset.spot=a.id;
    b.style.setProperty('--x',a.x*100/384+'%');b.style.setProperty('--y',a.y*100/180+'%');
    b.style.width=(a.w||40)*100/384+'%';b.style.height=(a.h||40)*100/180+'%';
    b.setAttribute('aria-label',a.label);b.title=a.label;b.disabled=!!a.disabled;
    if(!a.bare)b.innerHTML=svg('glint');
    b.onclick=()=>act('step-'+a.id);
    $('markers').append(b);
  }
}
function show(){
  const inside=!visiting&&investigating();
  $('stage').classList.toggle('visiting',visiting);
  $('visit').lastElementChild.textContent=visiting?'Return':current?'Town':'Visit';
  $('guild').classList.toggle('ready',needsTraining(s));
  $('stage').classList.toggle('activity',!!current);
  $('stores').hidden=!!current;
  $('clue').hidden=true;
  $('stage').dataset.chapter=current?.id||'town';
  $('place').querySelector('h2').textContent=inside?'The hidden railway':visiting?'Bellwater Quay':s.third?'Railway bridge':s.landing?'Reedbank crossing':s.ending?'The workshop':s.orin?'Ferry landing':'Mill Row';
  $('place').querySelector('.eyebrow').textContent=visiting?'Visit · The riverfront':s.car?'Age I complete':'Age I · Rediscovery';
  $('hall').setAttribute('aria-label',inside?'A flooded railway tunnel with a station sign and lever.':'Bellwater, its mill and ferry. '+bells()+' of three bells restored.');
  $('markers').replaceChildren();$('actions').replaceChildren();
  stores();
  if(visiting)visit();
  else if(current)showScene();
  else project();
  $('actions').classList.toggle('compact',$('actions').childElementCount>=3);
  $('tip').textContent=visiting?'Visit · No orders needed':$('tip').textContent;
  draw(performance.now());
}
function act(id){
  if(id.startsWith('step-')&&current){
    if(play(s,current,id.slice(5))){
      if(!s.age.active)current=null;
      save();show();
    }
    return;
  }
  if(id==='visit'&&current){s.age.active=null;current=null;save();show();return}
  if(id.startsWith('open-')){start(id.slice(5));return}
  if(id==='training'){guild(s,start,save);return}
  if(id==='book'){chapters(s,start);return}
  if(id==='fresh'){switchTown();return}
  if(id==='stay'||id==='continue'){
    s.age.legacy=false;s.age.notice=null;save();show();return;
  }
  if(id==='belfry'||id==='generator'){
    location.href='./'+id+'.html'+(id==='belfry'&&s.car?'?sail=again':'');
    return;
  }
  if(id==='visit')visiting=!visiting;
  else if(id==='assign')picking=true;
  else if(id==='back')picking=false;
  else{
    picking=false;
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
  const entry=(title,body)=>{
    const p=document.createElement('p');p.textContent=body;
    return '<section><h3>'+title+'</h3>'+p.outerHTML+'</section>';
  };
  const wheel=s.wheel?(s.wheel==='oak'?4:2)+' flour each hour. One feeds the village.':'The mill needs a repair.';
  const machine=s.machine==='saw'?'The saw adds 2 timber each hour.':s.machine==='winch'?'The winch trades 2 surplus flour for 4 timber once each hour.':'';
  const ferry=s.landing?'The ferry brings '+(s.landing==='mill'?'2 ore and 1 timber':'3 ore')+' each hour.':s.machine?'The crew protects 4 flour and 8 timber for the crossing.':'';
  const stage1=s.ending?(s.ending==='keeper'?'Pipkin joined the ferry crew.':'The keeper’s ring lights the quay.'):'Free the keeper and recover a pair of gears.';
  const stage2=s.second?'A guild apprentice keeps the forge running.':s.landing?s.age.results.reedbank?'Lysa is home. Train Fen at the foundry.':'Visit Reedbank and bring Lysa home.':'Reopen Reedbank and bring the founder home.';
  const stage3=s.car?firstCar()+' · Age I complete.':s.third?'Ride the first train.':s.power?s.age.results.signal?'Fit the signal contact.':'Power two districts at the signal house.':s.second&&!s.age.results.survey&&!s.leader?'Survey the missing road with Pip.':s.second&&!s.tunnel?'Explore the tunnel for the signal key.':'Restore the power at the riverworks.';
  const scouting=who?who.name+' · Skill '+who.skill+' · Luck '+who.luck+'\nRolled '+s.roll+' against a '+(s.chance??odds(who,s))+'% chance. ':'You led the search. ';
  const tunnelLine=s.tunnel?scouting+(s.sign?'The sign came home with '+s.salvage+' timber.':'The crew brought the key home without the sign.'):
    s.found?'A new tunnel is waiting for orders. Regular hauls continue.':'Familiar routes run on their own. The crew will flag new discoveries.';
  const charter=s.age.results.reedbank?.charter;
  const treaty=charter==='school'?'School route · 1 extra XP per crew member.':charter==='orchard'?'Garden route · 1 extra flour per hour.':charter==='freight'?'Market freight · 1 extra timber per hour.':'';
  const quick=Object.keys(jobs).find(id=>!s.age.results[id]&&available(s,id));
  const brief=quick?'Short guild job · '+jobs[quick].job+' · '+jobs[quick].prize:
    !s.orin?'First job · Repair the mill and bake two loaves':
    s.car?'Guild jobs complete · Visit the new railway.':'Every move saves. Return to any open project in Chapters.';
  $('log').innerHTML='<p class="nextjob">'+brief+'</p>'+
    entry('The restoration · '+bells()+' / 3 bells','1 · '+stage1+'\n2 · '+stage2+'\n3 · '+stage3)+
    entry('Stores and standing orders',s.flour+' / 24 flour · '+s.timber+' / 48 timber · '+s.ore+' / 24 ore\n'+[wheel,machine,ferry,treaty].filter(Boolean).join(' '))+
    entry('Field equipment',[
      s.age.results.forge?.summary,
      ...Object.keys(jobs).filter(id=>s.age.results[id]).map(id=>jobs[id].prize+' · '+jobs[id].perk)
    ].filter(Boolean).join('\n')||'Take a guild job to earn your first keepsake.')+
    entry('The guild',tunnelLine+'\nScouts have a 14% base chance plus 10 points per skill and 6 per luck. Equipment can improve those odds. A lower roll is better.')+
    entry('When you’re away','Supplies accumulate to their limits. Choices wait, fights pause and unfinished work carries over. Progress saves in this browser on this device.');
  const {signal,departure}=s.age.results;
  function note(heading,content){
    const block=document.createElement('section');
    const h=document.createElement('h3'),p=document.createElement('p');
    h.textContent=heading;p.textContent=content;block.append(h,p);$('log').append(block);
  }
  if(quick){
    const b=document.createElement('button');
    b.className='solid';b.textContent=(s.age.files[quick]?'Resume · ':'Start · ')+jobs[quick].job;
    b.onclick=()=>{$('journal').close();start(quick)};
    $('log').firstElementChild.after(b);
  }
  if(signal)note('The signal house',signal.summary);
  if(departure){
    note('The first timetable',departure.summary);
    departure.stories.forEach((story,i)=>{
      const stops=departure.delivered.filter(a=>a.to===i+1);
      note(['Locks','Orchard','Ridge','Reedbank'][i],[story,...stops.map(a=>a.line)].join('\n'));
    });
  }
  $('journal').showModal();
}
function draw(now){
  const t=still.matches?0:now/1000;
  if(current){
    const c=$('hall').getContext('2d');c.save();
    try{current.module.paint($('hall'),current.state,current.ctx,t)}finally{c.restore()}
  }else if(!visiting&&investigating()){
    tunnel??=makeTunnel($('hall'));tunnel(s.step,t);
  }else town(visiting?{...s,visit:true}:s,t);
}
function frame(now){
  if(!document.hidden&&!still.matches&&now-painted>=40){draw(now);painted=now}
  requestAnimationFrame(frame);
}
function sync(){
  s=loadTown();current=s.age.active?openEpisode(s,s.age.active):null;
  if(current)visiting=false;
  picking=false;show();
}
$('clue').onclick=()=>info(scene.title,scene.hint,scene.spots||[],cmd=>act('step-'+cmd));
$('guild').onclick=()=>guild(s,start,save);
$('chapters').onclick=()=>chapters(s,start);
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
