import {crewIds,crewName,busy,seats} from './company.js?v=55';
import {flightOpen,startFlight,flightPlan,advanceFlight,airName,titles,orders,launch,landing,closeOptions,flyable,coverName} from './flight.js?v=55';
import {paintFlight} from './flight-art.js?v=53';

export const flightHelp={
  flight:[
    ['Try a future departure','After the chapter seal, choose one existing squad and compare both High Station dedications. A model is available if everyone is busy. No one leaves town.'],
    ['Look below','The home forecast removes the chosen squad. A free Auto squad can cover a matching chapter order. A proven method or trained deputy can handle one familiar ground order.'],
    ['Use the exchange','Your agreement can handle one remaining ground order. Compare both routes with help on or off. A messenger carries the list on foot if no signal line connects the stations.'],
    ['Fly the medicine','Clear any missing ground orders. A storm closes the ridge. Read the flags or set the winch, then arrange the return. Retry freely. All decisions here end with the rehearsal.']
  ]
};
const rehearsal={
  ground:['Before departure','Each listed task is still uncovered. Handle them in any order. A covered duty is already off the list.'],
  approach:['Line up','Work from the current readings. A failed approach is safe to retry. You can send the medicine on foot after a miss.'],
  return:['Bring the crew back','Choose who handles the return. Compare what each promise leaves available on the ground.'],
  complete:['Compare the routes','Try the other dedication with the same crew and conditions. Ground cover can differ.']
};
for(const [phase,rule] of Object.entries(rehearsal)){
  const key='flight-'+phase;
  flightHelp[key]=flightHelp[key+'-set']=[rule,['Rehearsal only','Changing the rehearsal clears this trial. No stock, crew positions or signatures change.']];
}
const pathKeys=Object.keys(titles);
const modes={lane:['ridge','river'],path:pathKeys,line:['saved','school','yard','runner','both']};
const toggles=['storm','guideBusy','transferUsed'];
const orderCount=n=>n===0?'Ready to fly':n===1?'1 ground order':n+' ground orders';
const place=p=>p[p.path].direct?'Ridge express':p.lane==='ridge'?'Storm diversion · River circuit':'River circuit';
const stamp=p=>p.signed?'Signed · '+titles[p.signed]:'Both dedications still open';
const lines=s=>s==='school'?'School line':s==='yard'?'Yard line':s==='both'?'Both lines':'Runners';
function officeWork(p,job){
  if(job==='runner')return 'A clerk carries the signed list by hand.';
  const local=p.agreement==='seasonal';
  if(job==='watch')return (local?'A local keeper':'A Larkspur guide')+' takes the watch.';
  return (local?'A local porter':'An Ironfall fitter')+' carries the winch by trail.';
}
function noCall(p,duty){
  if(duty.direct)return 'The clear ridge needs no ground orders.';
  if(p.agreement==='shared')return 'The line confirms this list. A runner could carry it if the signal were missing.';
  if(p.agreement==='seasonal')return 'The local train handles the second job only when two orders remain.';
  const porter=p.agreement==='ironfall';
  if(porter!==(p.path==='freight'))return porter?'Try Common freight with the lift booked to call a porter.':
    'Try Public passage with the guide on watch to call a relief keeper.';
  if(duty.cover)return coverName(duty.cover)+' already covers this job.';
  return porter?'The lift is free. A porter can take the trail if it is booked.':
    'The guide is free. A relief keeper can take an occupied watch.';
}
function explanation(p,k){
  const duty=p[k],people=k==='passage';
  if(duty.direct)return 'Clear ridge · no handoff at the mooring.';
  const manifest=duty.assisted==='runner'?officeWork(p,'runner'):
    duty.orders.includes('runner')?'A runner confirms the list.':people?'School confirms.':'Yard confirms.';
  const right=people?'A guide takes the protected seat.':p.transferUsed?'The occupied lift stays booked.':'The winch changes carriers.';
  const support=duty.cover?coverName(duty.cover)+(people?' covers the watch.':' arranges porters.'):
    duty.orders.includes('watch')?'Find a relief keeper.':duty.orders.includes('porter')?'Haul by trail.':
    duty.assisted&&duty.assisted!=='runner'?officeWork(p,duty.assisted):'';
  return [right,manifest,support,duty.paused?'Pauses '+duty.paused+'.':''].filter(Boolean).join(' ');
}

export function flightPages({btn,cols,heading,tag,para,small,esc}){
  let draft=null,trial=null,art=null;
  function chip(id,t,on,disabled=false){
    return '<button data-do="flight-'+id+'" aria-pressed="'+!!on+'"'+(disabled?' disabled':'')+'>'+esc(t)+'</button>';
  }
  const chips=html=>'<div class="airPicks">'+html+'</div>';
  function scene(p){
    art=p;
    const task=p.stage==='approach'?landing(p):null;
    const focus=task?task.line:p.stage==='ground'?p.pending.map(id=>orders[id][0]).join(' · '):
      p.stage==='return'?'Landed · Arrange a way home.':p.stage==='complete'?'Round trip complete.':orderCount(p[p.path].orders.length)+' · '+titles[p.path];
    const answer=task?'Try “'+task.choices.find(c=>c.correct).label+'”.':'';
    return '<div class="airArt" data-flight-focus="'+esc(focus)+'" data-flight-step="'+esc(answer)+'"><canvas width="256" height="120" data-airship role="img" aria-label="'+
      esc('A copper airship over the railway. '+(p.landed?'At the refuge':place(p))+'.')+'"></canvas><div>'+
      esc(p.landed?'The refuge · Landed':place(p))+'</div></div>';
  }
  function roster(s,p){
    const formed=crewIds(s).filter(id=>seats(s,id).length>=2);
    return tag('Which squad would fly?')+
      (formed.length?chips(formed.map(c=>chip('team-'+c,crewName(c)+(busy(s,c)?' · Away':''),p.team===c,busy(s,c))).join('')):'')+
      (p.team?small(airName(p.team)+' · '+p.names.join(', ')):
        btn('company','Review squad seats →','No free pair. You can still rehearse with the model.','plain'));
  }
  function compare(p){
    return pathKeys.map(k=>'<button class="sheetAction airRoute" data-do="flight-path-'+k+'" aria-pressed="'+(k===p.path)+'"><b>'+
      (k===p.path?'✓ ':'')+esc(titles[k])+'</b>'+small(orderCount(p[k].orders.length)+' · '+explanation(p,k))+'</button>').join('');
  }
  function impact(p){
    const home=p.impacts.length?p.impacts.map(t=>'<li>'+esc(t)+'</li>').join(''):'<li>Everyone stays in town.</li>';
    return '<div class="airHome">'+tag('Who covers home?')+'<ul>'+home+'</ul></div>';
  }
  function agreement(p,duty){
    if(!p.agreement)return '';
    const available=p.passage.offer||p.freight.offer;
    const text=duty.offer?(duty.assisted?'Covered · ':'If called · ')+officeWork(p,duty.offer):noCall(p,duty);
    return tag(p.office)+small(text)+(available||p.callOffice?
      chips(chip('callOffice',p.callOffice?'✓ Agreement on · Turn off':'Use agreement · Compare both routes',p.callOffice)):'');
  }
  function plan(s,p){
    const duty=p[p.path];
    const left=heading('Age IV · Departure rehearsal','Medicine by air')+
      scene(p)+roster(s,p)+impact(p)+
      '<details'+(p.line==='saved'?'':' open')+'><summary>Compare signals · '+lines(p.stored)+' at home</summary>'+
        small('The school and yard each confirm their own manifest. Try a different installation here without changing your town.')+
        chips(modes.line.filter(l=>l!==p.stored).map(l=>chip('line-'+l,l==='saved'?'Use '+lines(p.stored):lines(l),p.line===l)).join(''))+'</details>'+
      '<details><summary>Practice ground cover</summary>'+
        small('A free team with a proven method can take a familiar order. Legacy graduates can stand in for an absent Master at 40 XP.')+
        btn('methods-crossing-rescue','Relieve the guide →','Rescue at Reedbank or a proven Survey method.')+
        btn('methods-high-repair','Take the winch by trail →','Repair on the High Road.')+'</details>';
    const pressure=tag('Ground conditions · Try a change')+chips(
      chip('guideBusy',p.guideBusy?'Guide on watch':'Guide free',p.guideBusy)+
      chip('transferUsed',p.transferUsed?'Lift booked':'Lift free',p.transferUsed));
    const right=tag((p.line==='saved'?'Relief flight · ':'Testing · ')+lines(p.signal))+
      chips(chip('lane-ridge','Ridge express',p.lane==='ridge')+chip('lane-river','River circuit',p.lane==='river'))+
      chips(chip('storm',p.storm?'Storm · Ridge closed · Try clear skies':'Clear · Ridge open · Try a storm',p.storm))+
      (duty.direct?small('A direct flight clears the ridge. Try the river or a storm to practice a transfer.'):pressure)+
      agreement(p,duty)+tag(stamp(p))+compare(p)+
      btn('flight-launch','Rehearse with '+airName(p.team)+' →',orderCount(duty.orders.length)+' · '+titles[p.path],'prime')+
      small('Free rehearsal. Your crews, supplies and dedication stay as they are.');
    return cols(left,right);
  }
  function actions(f){
    const duty=f[f.path];
    if(f.stage==='ground'){
      const brief=f.path==='passage'?'Get the guide to the flags. Keep the school launch running.':
        'Deliver the winch to the mooring. Keep the rescue berth clear.';
      return heading('1 · Before departure','Clear the landing')+para(brief)+
        f.pending.map(id=>btn('flight-do-'+id,...orders[id])).join('');
    }
    if(f.stage==='approach'){
      const task=landing(f);
      return heading('2 · Approach',task.title)+para(task.line)+'<b>'+esc(task.ask)+'</b>'+
        chips(task.choices.map(c=>chip('do-'+c.id,c.label,false)).join(''))+
        (f.attempts&&!f.safe?btn('flight-do-escort','Send the medicine by trail','Secure the delivery, then resume the empty landing drill.','plain'):'');
    }
    if(f.stage==='return')return heading('3 · Secure the return','Medicine delivered')+
      para(f.safe?'The escort is back. The practice landing is safe.':'The refuge keeper signs the manifest. A child has drawn a sun where the stamp should go.')+
      closeOptions(f).map(([id,t,u])=>btn('flight-do-'+id,t,u)).join('');
    const other=pathKeys.find(k=>k!==f.path);
    return heading('Rehearsal complete','The all-clear bell')+
      para('The keeper hung the medicine case by the stove. A second bell rang all the way down the valley.')+
      '<div class="airHome">'+tag(titles[f.path])+
      small(orderCount(duty.orders.length)+(duty.cover?' · '+coverName(duty.cover)+' helped.':''))+
      tag(titles[other])+small(orderCount(f[other].orders.length)+' · '+explanation(f,other))+'</div>'+
      btn('flight-compare','Try '+titles[other],'Same flight crew and conditions.','prime');
  }
  function airborne(f){
    const path=f[f.path];
    const history=path.orders.filter(id=>!f.pending.includes(id));
    const left=heading('Age IV · Rehearsal',airName(f.team))+scene(f)+
      tag(titles[f.path]+' · '+(f.storm?'Storm':'Clear'))+
      small(f.train==='freight'?'The freight train keeps the iron. The classroom launch sails.':
        f.train==='people'?'The pupils keep their train. The barge carries the iron.':'Bulk freight and rescue traffic keep their places.')+
      (path.cover?small('✓ '+coverName(path.cover)+' · '+path.cover.title+(path.paused?' · Pauses '+path.paused:'')):'')+
      (path.assisted?small('✓ '+f.office+' · '+officeWork(f,path.assisted)):'')+
      history.map(id=>small('✓ '+orders[id][0])).join('')+impact(f);
    const feedback=f.note?'<div role="status" class="airNote">'+esc(f.note)+'</div>':'';
    return cols(left,feedback+actions(f)+btn('flight-replan','Change the rehearsal','No travel, stock or campaign progress recorded.','plain'));
  }
  function flight(s){
    if(!flightOpen(s))return heading('Age IV · Rehearsal','Sign the chapter seal first.');
    if(trial)return airborne(trial);
    if(!draft||!flyable(s).includes(draft.team)&&draft.team!==null)draft=startFlight(s);
    return plan(s,flightPlan(s,draft));
  }
  function select(s,id){
    if(id!=='flight'&&!id.startsWith('flight-')||!flightOpen(s))return null;
    if(id==='flight'){trial=null;draft=startFlight(s);return 'flight'}
    if(!draft)return null;
    const [,action,v]=id.split('-');
    if(action==='replan'&&trial)trial=null;
    else if(action==='compare'&&trial?.stage==='complete'){
      draft={...draft,path:pathKeys.find(k=>k!==trial.path)};trial=null;
    }else if(trial){
      if(action!=='do'||!advanceFlight(trial,v))return null;
    }else if(action==='launch'){
      if(draft.team&&!flyable(s).includes(draft.team))return null;
      trial=launch(flightPlan(s,draft));
    }else if(action==='callOffice'){
      const plan=flightPlan(s,draft);
      if(!draft.callOffice&&!plan.passage.offer&&!plan.freight.offer)return null;
      draft.callOffice=!draft.callOffice;
    }else if(action==='team'&&flyable(s).includes(v))draft.team=v;
    else if(toggles.includes(action))draft[action]=!draft[action];
    else if(Object.hasOwn(modes,action)&&modes[action].includes(v))draft[action]=v;
    else return null;
    return 'flight';
  }
  const key=()=>trial?'flight-'+trial.stage+(trial.anchor?'-set':''):'flight';
  const snapshot=()=>{
    const saved=structuredClone({draft,trial});
    return ()=>{({draft,trial}=structuredClone(saved))};
  };
  function paint(s,body){
    const el=body.querySelector('[data-airship]');
    if(el&&art)paintFlight(el,art);
  }
  return {views:{flight},select,snapshot,key,paint};
}
