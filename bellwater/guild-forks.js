// A craft, a pair technique and Fen's signature can affect different crews.
// Apply the real eligibility and training rules to copies. Never seat people
// just to calculate a bonus they wouldn't get on their next assignment.
import {
  assignment,canWork,career,choosePair,choosePath,crewName,crewPlan,heroPlan,
  jobsText,lesson,pairs,person,seats,skillFor
} from './company.js?v=55';
import {skillEffect} from './upgrades.js?v=57';

function together(s,ids){
  const team=assignment(s,ids[0]);
  return team&&ids.every(h=>assignment(s,h)===team)&&canWork(s,team)?team:null;
}

function crafts(s,h){
  const track=career(s,h);
  if(!track)return null;
  const crew=together(s,[h]);
  const options=track.branches.map(([key,label,kind,instruction])=>{
    const after=structuredClone(s);
    if(!choosePath(after,h,key))return null;
    const {tried,taught}=career(after,h);
    const steps=[];
    if(!tried)steps.push('practice '+jobsText[kind]);
    if(!taught)steps.push(track.later.toLowerCase()+' in Age II');
    const stats=[{kind,leader:h}];
    if(crew)stats.push({kind,leader:crew});
    const detail=jobsText[kind]+' · +'+heroPlan(after,h,kind).odds+' search points now.';
    let extra=steps.length?'For +10 total, '+steps.join(' and ')+'.':'Practice and milestone complete. This craft starts at full strength.';
    let cue=jobsText[kind]+' · '+instruction;
    if(crew){
      const gain=crewPlan(after,crew,kind).odds-crewPlan(s,crew,kind).odds;
      if(!gain)cue+=' This won’t improve '+crewName(crew)+'’s current search.';
      if(gain<heroPlan(after,h,kind).odds)
        extra+=' '+crewName(crew)+' gain '+(gain?'only '+gain+' points.':'no extra points.');
    }
    return {id:'co-path-'+h+'-'+key,label,after,cue,detail,extra,stats};
  });
  return {title:person(h)+'’s craft',options,spoilers:true,
    note:'Choose one craft for '+person(h)+' alone or with a crew. Crews count only the strongest matching craft. Combat training stays separate.'};
}

function partners(s,key){
  if(!Object.hasOwn(pairs,key))return null;
  const pair=pairs[key],crew=together(s,pair.ids);
  const names=pair.ids.map(person).join(' and ');
  const options=pair.choices.map(([kind,label])=>{
    const after=structuredClone(s);
    if(!choosePair(after,key,kind))return null;
    const stats=crew?[{kind,leader:crew}]:[];
    const detail=jobsText[kind]+' · +8 search points when both travel together.';
    const shared=crew&&Object.entries(pairs).find(([id,p])=>
      s.company.pairing[id]===kind&&p.ids.every(h=>seats(s,crew).includes(h)));
    const extra=shared?crewName(crew)+' already have this bonus from '+shared[1].name+'. No extra points.':'';
    const cue=jobsText[kind]+' · '+(shared?'Already covered by '+shared[1].name+'.':'Use this technique when both travel together.');
    return {id:'co-pair-'+key+'-'+kind,label,after,cue,detail,extra,stats};
  });
  const where=crew?names+' are on '+crewName(crew)+'.':
    'Send '+names+' on the same crew to activate this. No available crew has both now.';
  return {title:pair.name,options,note:where+' Only one pair bonus counts per job.'};
}

function teaching(s,signing){
  const crew=together(s,['fen']);
  const options=(signing?['sign']:['mara','tess']).map(cmd=>{
    const after=structuredClone(s),eligible=lesson(after,cmd);
    const id='co-lesson-'+cmd;
    if(signing){
      if(!eligible)return null;
      const stats=crew?[{kind:'repair',leader:crew}]:[];
      const guide=crew&&crewPlan(after,crew,'repair').guide;
      const extra=!guide?'Seat Fen on a crew to use the lesson.':guide==='fen'?
        'Fen guides '+crewName(crew)+' on Wisp trails.':person(guide)+' guides '+crewName(crew)+'. Put Fen first to use the new skill.';
      return {id,label:'Give Fen the stamp',after,stats,extra,cue:'Fen can help crews find repairs and guide Wisp trails independently.',
        detail:'+8 Repair search points on crews with Fen. '+skillEffect[skillFor(after,'fen')]};
    }
    const label=cmd==='mara'?'Mara · Listen':'Tess · Mark the shaft';
    const detail='When Fen guides Wisp · '+skillEffect[cmd==='mara'?'track':'start'];
    const cue=cmd==='mara'?'Listen for hidden caches and read uncertain trails.':'Mark a safer way to haul a heavy load.';
    return eligible?{id,label,detail,cue,after,stats:[]}:
      {id,label,detail,cue,stats:[],disabled:true,extra:person(cmd)+' is unavailable.'};
  });
  const note=signing?'Fen can work without the mentor. The new Wisp skill replaces free dodging and grounding plus protection against heavy blows.':
    'Choose a mentor now. Finish the diagnoses and a shared repair, then sign for +8 Repair search points on crews with Fen. Either skill replaces free dodging and grounding plus protection against heavy blows at signing.';
  const intro=signing?note:'Choose who will teach Fen. At signing, the new Wisp skill replaces free dodging, grounding and protection against heavy blows.';
  return {title:signing?'Fen’s handoff':'Fen’s mentor',note,intro,spoilers:true,options};
}

export function guildForks(s,id){
  if(!id?.startsWith('co-'))return null;
  const [,type,key]=id.split('-');
  let view;
  if(type==='path')view=crafts(s,key);
  if(type==='pair')view=partners(s,key);
  if(type==='lesson'&&['mara','tess','sign'].includes(key))view=teaching(s,key==='sign');
  return view?.options.some(o=>o?.id===id&&!o.disabled)?view:null;
}
