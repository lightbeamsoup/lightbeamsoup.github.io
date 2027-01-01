import {outingResults} from './chapters.js?v=55';
import {currentRecord,seenOnReplay} from './review-replays.js?v=54';
import {heatChange} from './search-help.js?v=55';
// These previews never simulate a saved command. The original choice
// buttons remain the only way to advance the chapter.
import {projects,beneficiary,industryTitle,benefits,phaseOf,chapterReady,isBell,melodies,shipmentRate,preview} from './industry.js?v=54';
import {scouts,odds} from './campaign.js?v=55';
import {fieldKit,stats} from './guild.js?v=54';
import {grade} from './forge.js?v=55';
import {supplies} from './equipment.js';
import {relations} from './neighbors.js?v=54';
import {celebrationNote} from './celebrations.js?v=46';
import {count as requests} from './works-yard.js?v=46';
import {showMenu} from './menus.js?v=48';
import {beforeLeaving} from './optional-paths.js?v=54';
import {episode as exchange,timetableCount,localJourneyIds,outcome} from './exchange.js?v=54';

import {agreements,agreementKey,escortOverlap} from './agreement.js?v=54';

const keys=Object.keys(supplies);
export const bellJobs=bell=>projects.flatMap(p=>p.ids).filter(id=>projects[phaseOf(id)].bell===bell);
const effect=(id,key)=>benefits[id][keys.indexOf(key)];
export function bellLine(s,bell){
  const k=s.age.results[bell]?.choice,stage=melodies[bell][2],jobs=bellJobs(bell);
  if(!supplies[k])return 'Pending · Choose a sponsor for '+stage+'.';
  const left=jobs.filter(id=>!s.age.results[id]);
  return beneficiary(bell,k)[0]+' · +1 '+k.slice(0,-1)+' for '+stage+'. '+(left.length&&!chapterReady(s,left[0])?'Their next assignment is still ahead.':left.length?
    'Next · '+industryTitle(left[0])+' · '+effect(left[0],k)+'.':'All covered jobs complete. Bonus stays in practice.');
}
export function industryLedger(s){
  if(!s.car)return '';
  const rates=keys.map(k=>{
    const {cost,stock,discount}=shipmentRate(s,null,k);
    return supplies[k].name+' · '+cost+' '+stock+(discount?' (−'+discount+' crew rate)':'');
  });
  const bells=projects.map(({bell})=>'<p><b>'+industryTitle(bell)+'</b><br>'+bellLine(s,bell)+'</p>');
  return '<div class="industryLedger"><details data-stock="industry"><summary>Dispatch rates & dedications · '+
    projects.filter(p=>s.age.results[p.bell]).length+'/4</summary><p><b>'+(s.age.results.exchange?'All assignments complete · practice is free':'Current project · optional paid shipments')+'</b><br>'+
    (s.age.results.exchange?'':rates.join(' · '))+'</p><p>Small shipments on discoveries, practice and your own kit are free. Optional major loads cost extra on a first visit. Use a machine part instead of ore or a construction kit instead of timber.</p>'+
    bells.join('')+'<p>Two points per supply including patterns. Completed jobs keep their first results. The four promises carry into the plans for Age III.</p></details></div>';
}

const choices={
  seam:['The iron beds',{
    spring:['Cistern','+4 hull on every kiln crossing.','No extra casting flux. Finishing two galleries with oil gives a separate patch on either route.'],
    yield:['High vein','+2 flux for corrections at the casting bench.','Standard hull at the kiln. The metal goes to the gear, with no extra ore per hour.']
  }],
  kiln:['What Ivo brings back',{
    wax:['Wax mold','The first tooth on each gear mold is already set.','Use your normal flux supply to correct pours.'],
    flux:['Refining flux','+2 flux for casting corrections. Stacks with the high vein.','Set every stamp yourself.']
  }],
  yard:['The first heat main',{
    glass:['Glasshouses','Seed trays and the night meal cost 1 less heat. +4 food capacity for households.','+1 part on shift and at the exchange. Fitters wait for hot water.'],
    baths:['Evening baths','School shirts and the old pump cost 1 less heat. Fitters can help with repairs.','+1 cover on shift, +1 warmth per slope, +1 to Mend in the convoy and +1 guard at the exchange. Growers wait for heat.']
  },'Sharing heat or fitting a second pipe can serve both wards. Your first hall still supplies the expeditions.'],
  apprentice:['Jo’s first lesson',{
    pause:['Stop and inspect','+2 cover for sparks in the lesson.','Jo clears 1 extra wear whenever the night crew runs Service.'],
    adapt:['Fit a bypass','+2 parts for track repairs and dials.','Jo replaces 1 part at the end of a bell if the night crew runs out.']
  },'Jo can take the bench alone after either lesson. Four pattern cards add a part to the night shift. The optional mail route adds a map.'],
  shift:['Who leads the night crew?',{
    fen:['Fen','+1 cover each night. Clears 1 wear every third bell.','+1 starting steam for the convoy and each carriage trial (cap 8).'],
    ivo:['Ivo','+1 part each night. Stores delivers 4 parts instead of 3.','+1 damage per Arc in the convoy. Standard starting steam.']
  },'Both crews run independently, unlock packed lunches and save 1 flour on paid guard shipments.'],
  convoy:['The family on the platform',{
    rescue:['In the cab','+1 steam after each turn from now on.','The family brings +1 spare to each carriage trial.'],
    carry:['Lend the sled','+3 hull per car for the rest of the convoy.','The family crosses on foot. No extra trial spare.']
  }],
  pass:['The high line',{
    gallery:['Gallery','Shelter adds 2 hull per car for each fight.','The trials climb a steep grade at section four (−2 speed).'],
    shelf:['Open shelf','+2 starting steam each fight, up to 8.','The trials drop sharply at section four (+2 speed).']
  }],
  trial:['The first berth',{
    ironfall:['Ironfall','First trip to Ironfall free in the exchange. Save 2 flour on the Ironfall foundry exchange.','Age III · a brace for the stone arches and an inspector for High Station.'],
    larkspur:['Larkspur','First trip to Larkspur free in the exchange. Save 2 flour on the Larkspur timber exchange.','Age III · a guide for the high switchback.']
  },'Either agreement saves 2 timber on paid scout shipments. You can still trade with both and serve either town.']
};
export function optionalRecord(id,r){
  if(!r)return ({
    order:'Three village deliveries pay once. Delivering the kit closes them. Building the landing first keeps this chapter open.',
    seam:'Look for a journal in each gallery. Digging costs oil.',
    gear:'You can cast spare pinions before leaving the bench.',
    yard:'Hear the household requests. There’s a detour through the East Annex.',
    apprentice:'Look for pattern cards and a chance to reopen the post.',
    shift:'After three nights you can stay for the lantern market.',
    pass:'Watch for tracks and a third flag on each slope.',
    convoy:'Listen for clues aboard the train, even if your atlas is incomplete.',
    exchange:'Sign the exchange to open Age III. Industry ends at the traveling bell.'
  })[id]||'';
  const live=currentRecord(id,r),sawExtra=!!(seenOnReplay(id,r)&1);
  switch(id){
    case 'exchange':return localJourneyIds(r).length+'/4 local stories · Free replay adds missing stories without changing the agreement.';
    case 'order':return 'First delivery · '+(r.favors||0)+'/3 extras. Each adds 1 flour and 1 timber if space allows. Replays record the story only.';
    case 'seam':return 'Journals '+(sawExtra?3:r.pages||0)+'/3 · '+(r.pages===3||sawExtra?'Ivo’s story heard':'optional story')+' · '+(live.oil>=2?'+1 kiln patch':'No bonus patch');
    case 'gear':return r.spares?'Spare pinions · +2 hoist pulls on this trip.':sawExtra?'Spare pinions cast on replay.':'Skipped the optional pinions.';
    case 'yard':return 'First plan · Layout requests '+(r.requests||0)+'/5 · '+(live.requests>=3?'+1 part on shift':'No extra shift part')+(r.stamp||sawExtra?' · Potter’s stamp found':' · Optional stamp skipped')+celebrationNote(id,r);
    case 'apprentice':return 'First lesson · Cards '+(r.marks||0)+'/8 · '+(live.marks>=4?'+1 shift part':'No bonus part')+' · '+(live.mail?'+1 map on shift':'Optional mail route skipped')+celebrationNote(id,r);
    case 'shift':return 'First shift · Service marks '+(r.service||0)+'/12 · '+(r.shifts?.length===4?'Lantern market served.':'Optional market night skipped.')+celebrationNote(id,r);
    case 'pass':return passFinds(live.discoveries||[],live.bearings);
    case 'convoy':return (r.freed?'Hallow · +1 sight':'Brakes · +1 safety stop')+(r.treaty?' · +1 spare':'')+' in each trial.'+(r.windStar||r.crosswind?' Crosswind · inspection available.':'');
    default:return '';
  }
}
function passFinds(found,bearings){
  const effects=['one fewer hound','−3 HP per wisp','Pip knows the name'];
  return 'Convoy · '+[...effects.filter((_,i)=>found.includes(i)),'+'+Math.max(0,(bearings||6)-6)+' spares'].join(' · ');
}
function bellReview(s,id,choice){
  const jobs=bellJobs(id);
  const plans={parts:'lend a missing coupling',scouts:'send the pump over the pass',guards:'escort the class by ferry'};
  const next=jobs.find(job=>!s.age.results[job]);
  const v=next&&preview(s,next);
  const rows=keys.map(k=>{
    const list=jobs.map(job=>industryTitle(job)+' · '+effect(job,k)+(s.age.results[job]?' (practice)':''));
    let stack=v?.support[k]?'With the current pattern this fills both slots.':'';
    if(next==='exchange'){
      const run=exchange.initial({...v,results:outingResults(s)});
      const start=timetableCount(run);
      run.stock[k]++;
      const end=timetableCount(run);
      stack=(start===end?'No new timetable with this kit.':start+' → '+end+' possible timetables.')+
        ' Age III · '+plans[k]+'.';
    }
    return [k,beneficiary(id,k)[0]+' · +1 '+k.slice(0,-1),list.join('\n'),stack];
  });
  return {title:industryTitle(id),rows,choice,command:'ring',note:'Choose one sponsor for '+melodies[id][2]+'. The bonus stacks with a pattern up to 2 per supply. Completed jobs only change in practice.'+
    (id==='lineBell'?' Ringing completes Industry. Sign the exchange next to open Age III.':'')};
}

function firstChoices(s,id,state,cmd){
  const view=(title,rows,note)=>rows.some(([key])=>key===cmd)?{title,choice:cmd,command:cmd,rows,note}:null;
  if(id==='departure'&&state.phase==='choose')return view('The first train',[
    ['people','Passenger coach','+1 flour per new Age II assignment, up to 24. Each night shift needs 1 extra ward favor. Save 1 flour per machine part.',
      'Take the family into the cab for +2 starting steam on the next two convoy legs (cap 8). Passenger trial first.'],
    ['freight','Freight wagon','+1 ore per new Age II assignment, up to 24. Each night shift needs 1 extra rail kit. Save 1 timber per construction kit.',
      '+1 part on the mountain pass. Freight trial first.']
  ],'Both cars have four spaces and make four stops. Both trials remain available. Return trains only deliver the first time you complete each assignment.');
  if(id!=='forge')return null;
  if(state.phase==='mentor')return view('Fen’s first trade',[
    ['caster','Teach casting','After the trial Fen can mix alloys for free. You run the hammer.',
      'In Age II Fen can demonstrate casting once on trip 2 or 4 of Jo’s lesson.'],
    ['smith','Teach smithing','After the trial Fen can shape parts at the hammer for free. You mix alloys.',
      'In Age II Fen can demonstrate smithing once on trip 1 or 3 of Jo’s lesson.']
  ],'Teach Fen both trades by filling all three village orders on this trip or a replay. The first trade stays on record.');
  if(state.phase!=='choose'||!['lens','brace'].includes(cmd))return null;
  // Project both kits through the real equipment rules, including skill and chance caps.
  const masterwork=grade(state);
  const kit=tool=>({...s,age:{...s.age,results:{...s.age.results,forge:{tool,masterwork}}}});
  const lens=kit('lens'),brace=kit('brace');
  const chances=scouts.map(p=>p.name+' '+odds(p,s)+'% → '+odds(p,lens)+'%').join(' · ');
  const start=t=>stats(fieldKit(t)).work/10+'s';
  return view('A gift from Lysa',[
    ['lens','Survey lens','Delegated tunnel search · +'+(masterwork?16:12)+' points to find the sign (cap 100%). '+chances+'.',
      'Finding the sign brings up to 2 timber. Reads the first echo on the valley chart. +1 Flash against the vanes.'],
    ['brace','Brass brace','Generator repair · +'+(masterwork?6:4)+'s head start for Tess. Total with current gear · '+start(s)+' → '+start(brace)+'.',
      '+3 dry cord on the valley chart. +1 repair against the vanes.']
  ],(s.leader?'The tunnel search is already underway or complete. The lens cannot change that search. ':'You can lead the search yourself with either gift. ')+
    (masterwork?'Masterwork earned.':'Two village orders improve your original gift to +16 points or +6s, even on replay. Only this first visit awards XP.'));
}

function exchangeReview(s,state,cmd){
  const chosen=agreementKey(outcome(state)),[a,b]=state.points,overlap=escortOverlap(s);
  const keys=[chosen,...Object.keys(agreements).filter(k=>k!==chosen)];
  const rows=[],brief=[];
  for(const k of keys){
    const v=agreements[k],id=k===chosen?cmd:k;
    brief.push([id,v.name,v.need+' · '+v.gift+(k==='larkspur'&&overlap?' '+overlap:'')]);
    rows.push([id,v.name,v.brake,v.chapter+' '+v.flood+' Departure rehearsal · '+v.air]);
  }
  const copies=localJourneyIds(state).length;
  return {title:'The first exchange',choice:cmd,command:cmd,rows,
    intro:'Ironfall '+a+' · Larkspur '+b+' · '+copies+'/4 local stories. Sign for the checked service only. A different service needs a different timetable.',
    plain:{rows:brief,note:'You keep your first berth, workshop upgrades and dedications. Both towns, both through trains and both final dedications stay open.'},
    note:'Age III · Each service can help with one matching job at a time. Existing cover never doubles. The departure is a rehearsal for Age IV.',
    repeat:'Signing fixes the original letters and agreement. '+(copies===4?'All local stories heard.':'Free replay can add the other local stories to the Journal.')+' To change terms now, go back and try another timetable for free. Fares and the pass reset. Used techniques stay spent.'};
}

export function decisionPreview(s,{id,state},cmd){
  if(s.age.results[id])return null;
  if(id==='forge'||id==='departure')return firstChoices(s,id,state,cmd);
  if(isBell(id))return cmd==='ring'?bellReview(s,id,state.choice):null;
  if(id==='exchange'&&cmd==='sign')return exchangeReview(s,state,cmd);
  if(id==='yard'&&cmd==='finish'){
    const n=requests(state);
    return {title:'The first evening',choice:cmd,command:cmd,rows:[[cmd,'Adopt this layout',state.delivered.length+' of 5 deliveries made. '+n+' of 5 household requests met.',
      (n<2?'Two requests earn 1 opening heat.':state.openingBonus===false?'Retry for +1 opening heat under the new lane rule.':'+1 opening heat.')+' '+(n>=3?'+1 part on the night shift.':'Three requests earn 1 part on shift.')]],
      note:'The crew will keep this layout. '+(n===5?'The whole street will celebrate.':'Close to revise it, or earn the celebration on a free replay.')};
  }
  if(!Object.hasOwn(choices,id))return null;
  const [title,options,shared='']=choices[id];
  const choice=id==='trial'&&cmd==='sign'?state.link:id==='pass'&&cmd==='file'?state.road:cmd;
  if(!Object.hasOwn(options,choice)||id==='trial'&&cmd!=='sign'||id==='pass'&&cmd!=='file')return null;
  const rows=Object.entries(options).map(([k,[label,now,later]])=>{
    if(k==='rescue'&&s.car==='people')now+=' Passenger coach adds 2 starting steam (cap 8).';
    if(id==='yard'){
      const age={...s.age,results:{...s.age.results,yard:{civic:k}}};
      now+=heatChange(s,{...s,age});
    }
    if(id==='trial'){
      const p=relations(s,k);
      later+=p.signed?' Charter already signed.':p.familiar?' Already at the local charter rate.':' Opening charter drops from '+p.price+' to 2 '+p.give+'.';
    }
    return [k,label,now,later];
  });
  let note=shared;
  if(id==='yard'&&state.phase==='council'&&state.found.length<5)
    note='Choosing a hall ends the walk. '+(5-state.found.length)+' homes unvisited. Walk the ward again to hear their requests and collect cover or parts. '+shared;
  if(id==='pass'){
    const b=s.borough,ready=b.depot&&(b.accords.ironfall||b.accords.larkspur);
    note=passFinds(state.found,state.notes.length)+'. '+(ready?
      'Joint lift ready. Signing now secures rail freight at 2 units for 2.':
      'Signing now leaves the first lift to your neighbors (3 for 2). For the joint rate of 2 for 2, build a depot and sign a charter with Ironfall or Larkspur before filing.');
  }
  return {title,rows,choice,command:cmd,note};
}

// Let the crew describe the decision. Keep the accounting and the names of
// later assignments in decisionPreview for players who ask to see them.
const promises={
  people:'The coach carries families out and brings flour home.',
  freight:'The wagon makes room for cargo and brings ore home.',
  caster:'Fen mixes the alloys. You take the hammer.',
  smith:'Fen takes the hammer. You mix the alloys.',
  lens:'A scout can read marks that most crews would miss.',
  brace:'Tess can steady a fitting and get a head start on repairs.',
  spring:'Store water to protect the crew on the crossing.',
  yield:'Bring back enough iron to put a bad casting right.',
  wax:'Start each pattern with a tooth already in place.',
  flux:'Set the teeth yourself, with flux to mend a bad pour.',
  glass:'Grow winter food and free up parts for the crew.',
  baths:'Give the fitters hot water. They can lend a hand when things break.',
  pause:'Give Jo the authority to stop a dangerous machine.',
  adapt:'Trust Jo to rig a spare when the parts run out.',
  fen:'Fen listens for wear and keeps the crew out of harm’s way.',
  ivo:'Ivo keeps the shelves stocked and the crew supplied.',
  rescue:'The family can help tend the boiler.',
  carry:'The family takes the trail. Reinforce the cars for the crossing.',
  gallery:'Shelter for the cars, but a steep climb.',
  shelf:'More steam to spare, but sharp downhill bends.',
  ironfall:'A repair crew and its tools take the first berth.',
  larkspur:'A guide joins Nia to chart the high valleys.'
};
function stakes(s,{id,state},view){
  if(isBell(id))return 'Choose one permanent sponsor for '+melodies[id][2]+'.'+
    (id==='lineBell'?' Ringing this bell completes Industry. The exchange stays open.':'');
  switch(id){
    case 'departure':return 'Both cars have four spaces. Your choice sets the return load for each new assignment in Age II.';
    case 'forge':return state.phase==='mentor'?'Finish all three village orders and Fen can learn both trades.':
      (s.leader?'The lens can no longer help with the tunnel search. ':'Lysa can cast only one gift. ')+
      (grade(state)?'The masterwork is ready.':'Two village orders earn a masterwork, even on replay. Only the first visit awards XP.');
    case 'seam':return 'Both cuts leave the spring clear. Neither changes hourly ore deliveries.';
    case 'kiln':return 'Ivo can carry only one of the two.';
    case 'yard':return view.command==='finish'?view.note:
      (state.phase==='council'&&state.found.length<5?
        'Choosing now ends the walk with '+(5-state.found.length)+' of 5 homes unvisited. Walk the ward again to hear their requests and pick up supplies. ':'')+
      'You can heat both wards later. The first hall will always supply the crew.';
    case 'apprentice':return 'This is the rule Jo will teach the night crew.';
    case 'shift':return 'The same lead runs every shift and joins the carriage crew.';
    case 'convoy':return 'This is the family’s only chance to ride with you.';
    case 'pass':return s.borough.depot&&(s.borough.accords.ironfall||s.borough.accords.larkspur)?
      'Signing fixes the route and secures joint freight at 2 units for 2.':
      'Signing fixes the route and leaves the first lift to your neighbors at 3 for 2. For 2 for 2, build a depot and sign a charter with Ironfall or Larkspur before filing.';
    case 'trial':return 'The first trip to your partner is free. You can still trade with both towns.';
  }
}
function firstLook(s,current,view){
  if(view.plain)return view.plain;
  const rows=view.rows.map(([key,label,now])=>isBell(current.id)?
    [key,...beneficiary(current.id,key)]:[key,label,promises[key]||now]);
  return {rows,note:stakes(s,current,view)};
}

export function exactEffects(parent,spoilers=true){
  const details=document.createElement('details'),summary=document.createElement('summary');
  details.className='choiceEffects';
  summary.textContent='Show exact effects'+(spoilers?' · includes later stories':'');
  details.append(summary);
  parent.append(details);
  return details;
}

export function offerDecision(s,current,actions){
  if(!current||s.age.results[current.id])return;
  for(const b of actions.children){
    const cmd=b.dataset.act?.slice(5);
    if(b.disabled||!cmd)continue;
    // The ferry already has a production comparison. It includes its own
    // departure notice, so leaving the village is a single decision.
    if(current.id==='reedbank'&&cmd==='depart')continue;
    const skipped=beforeLeaving(current,cmd);
    const view=skipped||decisionPreview(s,current,cmd);
    if(!view)continue;
    const apply=b.onclick;
    b.setAttribute('aria-haspopup','dialog');
    const label=b.querySelector('small');
    if(skipped){
      b.dataset.closes='true';
      const sub=label||b.querySelector('span').appendChild(document.createElement('small'));
      sub.textContent=skipped.short+' · Review';
      const stay=[...actions.children].find(el=>el.dataset.act==='step-'+skipped.stay);
      b.onclick=()=>inspect(s,current,{...skipped,command:cmd},apply,stay?.onclick);
      continue;
    }
    const sub=label||b.querySelector('span').appendChild(document.createElement('small'));
    sub.textContent=view.plain?'Compare all four agreements':promises[cmd]?'Review · '+promises[cmd]:'Review before committing';
    b.onclick=()=>inspect(s,current,view,apply);
  }
}
function inspect(s,current,view,apply,stay){
  const $=id=>document.getElementById(id);
  const {title,choice}=view;
  const valid=()=>s.age.active===current.id&&s.age.files[current.id]?.ctx===current.ctx&&!s.age.results[current.id];
  if(!valid())return;
  $('folioKicker').textContent=view.short?'Optional work · Before you leave':'Permanent choice · Preview';
  $('folioTitle').textContent=title;
  const pages=$('pages');
  pages.replaceChildren();
  const add=(root,type,cls,text)=>{
    const e=document.createElement(type);
    e.className=cls;e.textContent=text;root.append(e);return e;
  };
  if(view.short){
    add(pages,'h3','closingTitle',view.short);
    const warning=view.warning;
    for(const line of warning||view.details)add(pages,'p','shiftDetail',line);
    if(warning){
      const more=exactEffects(pages,!['order','yard'].includes(current.id));
      for(const line of view.details)add(more,'p','shiftDetail',line);
    }
    add(pages,'p','decisionFoot','Free replay can recover discoveries and celebrations. Your first choices, supplies and XP stay recorded.');
    const back=add(pages,'button','solid',view.back);
    back.dataset.stay=view.command;
    back.onclick=()=>{$('folio').close();if(valid()&&stay)stay()};
    const proceed=add(pages,'button','reconsider','Continue without these extras');
    proceed.dataset.decision=view.command;
    proceed.onclick=()=>{$('folio').close();if(valid())apply()};
    showMenu($('folio'),'chapterExit',()=>()=>inspect(s,current,view,apply,stay),'reset')();
    return;
  }
  function compare(root,{rows,note}){
    const list=add(root,'div',view.intro?'decisionGrid agreements':'decisionGrid','');
    for(const [k,name,now,later] of rows){
      const card=add(list,'section',k===choice?'chosen':'','');
      add(card,'h3','',(k===choice?'✓ ':'')+name);
      add(card,'p','',now);
      if(later)add(card,'p','',later);
    }
    if(note)add(root,'p','shiftDetail',note);
  }
  const plain=firstLook(s,current,view);
  if(view.intro)add(pages,'p','shiftDetail',view.intro);
  compare(pages,plain);
  if(view.repeat)add(pages,'p','shiftDetail',view.repeat);
  compare(exactEffects(pages),view);
  add(pages,'p','decisionFoot','No change to hourly production or consumption. Replays keep this choice.');
  const confirm=add(pages,'button','solid','Confirm · '+plain.rows.find(([k])=>k===choice)[1]);
  confirm.dataset.decision=view.command;
  confirm.onclick=()=>{$('folio').close();if(valid())apply()};
  const back=add(pages,'button','reconsider','Back to choices');
  back.onclick=()=>$('folio').close();
  showMenu($('folio'),'industryPreview',()=>()=>inspect(s,current,view,apply),'reset')();
}
