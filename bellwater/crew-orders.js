// A sent crew sees the route and its equipment. No roll or hidden site
// enters this decision. The saved decision never calls a second expedition.
import {doctrines,captainFor,chapterAdvice,readChapter} from './doctrines.js?v=54';
import {seats,people,person,jobsText,recorded,readLessons} from './company.js?v=54';
import {selectedMethod,patternName} from './fabrication.js?v=47';
import {mentoringPlan} from './mentoring.js?v=54';
import {trailGear,trailStop} from './trail-orders.js?v=50';
import {searchOdds} from './field-summary.js';

const ground={
  timber:['the log boom','the high ledge','the saw marks','the saw chain'],
  flour:['the torn sacks','the mill cart','the flooded store','the oven whistle'],
  ore:['the mine cage','the cracked seam','the live iron teeth','the tailings'],
  rescue:['the ravine','the porters’ camp','the refuge','the rescue line'],
  survey:['the brass waypoint','the pilot’s log','the lost stake','the warning bell'],
  repair:['the loose pin','the spare leads','the signal box','the buried wiring']
};
const actions=['scout','mark','lesson','hold','regular'];
const priorities={
  protective:[0,4,2,3],resourceful:[3,1,4,2],efficient:[4,3,2,1],instructive:[2,4,3,1],balanced:[2,3,4,1]
};
function evaluate(key,doctrine,experience,k){
  const index=['cargo','camp','relic','threat'].indexOf(trailStop(k,key));
  if(index<0)return -1;
  // A veteran can save the opportunity for the later cache or sentry.
  return experience<3?4-index:priorities[doctrine][index];
}

// Spend an existing seat on a lesson the returning crew can demonstrate.
// A matching workshop method can illustrate a second, already known skill.
// This choice never grants a field visit or creates a new class seat.
export function lessonFocus(s,kind,team,extended,standing=false){
  if(!s.company.enlisted.length)return;
  const known=h=>recorded(s.company.fields[h]);
  const pupils=s.company.enlisted.filter(h=>!team.includes(h)&&people[h]).sort((a,b)=>
    Number(people[b].kind===kind)-Number(people[a].kind===kind)||known(a).length-known(b).length);
  for(const h of pupils){
    for(const k of extended?[people[h].kind,kind]:[kind]){
      if(known(h).includes(k))continue;
      const teacher=team.find(t=>known(t).includes(k));
      if(!teacher)continue;
      const row=[h,teacher,k];
      if(mentoringPlan(s,kind,team,standing,row)[0]===row)return row;
    }
  }
}

export function standingLessons(s,kind,crew){
  const team=seats(s,crew);
  const priority=captainFor(s,crew).doctrine==='instructive'&&lessonFocus(s,kind,team,false,true);
  return mentoringPlan(s,kind,team,true,priority);
}

export function judge(s,kind,crew,follow,base,tool){
  const {leader,doctrine,experience}=captainFor(s,crew);
  const b=s.board,team=seats(s,crew);
  const keys=[selectedMethod(s),selectedMethod(s,true)];
  const options=keys.filter(key=>trailGear(kind).includes(key)).sort((a,b)=>
    evaluate(b,doctrine,experience,kind)-evaluate(a,doctrine,experience,kind));
  const chapter=chapterAdvice(s);
  // Both methods could cover this job for the same charge. A signed
  // request to call for help can put the partner first on these ties.
  const preferAlly=chapter?.lesson==='ask'&&options.length===2&&keys[0]!==keys[1];
  const preferHome=chapter?.lesson==='book'&&options.length===2;
  const key=preferAlly?keys[1]:preferHome?keys[0]:options[0],ally=!!key&&keys[0]!==key;
  const duplicate=!follow&&!!(b.hint||b.run?.follow);
  const clue=follow&&b.hint,tip=!clue&&b.tip;
  const skilled=experience>=3,efficient=doctrine==='efficient';
  const important=doctrine==='protective'&&!follow&&b.lead!=null;
  const spare=efficient&&(duplicate||searchOdds(base)>=70);
  const saturated=skilled&&(searchOdds(base)>=95||duplicate);
  const save=!!(tip&&(important||spare||saturated));
  const aided=!!(clue||tip&&!save);
  const points=base+(aided?10:0),chance=searchOdds(points);
  const focus=doctrine==='instructive'&&!follow&&lessonFocus(s,kind,team,!!key);
  const retry=follow&&!aided&&(key||skilled||tool);
  const mark=retry&&(doctrine==='protective'||doctrine==='balanced'&&(experience===6||chapter?.lesson==='protect')&&chance<55);
  const bonus=key?4:doctrine==='resourceful'&&tool?2:0;
  // A rehearsed search alone can never carry a crew past 90%.
  // Leave the final five points to the rest of the loadout.
  const search=!duplicate&&points<110&&bonus;
  const action=focus?'lesson':mark?'mark':search?'scout':save||key?'hold':'regular';
  return {leader,doctrine,experience,action,...(action==='scout'?{bonus:Math.min(bonus,110-points)}:{}),...(key?{key,ally}:{}),
    ...(key&&chapter?{chapter}:{}),...(focus?{focus}:{}),...(save?{save:true}:{}),...(duplicate?{duplicate:true}:{})};
}

export function readDecision(raw,kind,follow){
  if(!raw||typeof raw.leader!=='string'||!Object.hasOwn(people,raw.leader)||
    typeof raw.doctrine!=='string'||!Object.hasOwn(doctrines,raw.doctrine)||
    !actions.includes(raw.action)||!Number.isInteger(raw.experience)||raw.experience<0||raw.experience>6)return;
  const {leader,doctrine,experience,action}=raw;
  const key=trailGear(kind).includes(raw.key)?raw.key:null;
  const chapter=key&&readChapter(raw.chapter);
  const focus=action==='lesson'&&!follow&&readLessons([raw.focus])[0];
  if(action==='lesson'&&!focus||action==='mark'&&!follow||action==='scout'&&!key&&doctrine!=='resourceful')return;
  if(action==='scout'&&(!Number.isInteger(raw.bonus)||raw.bonus<1||raw.bonus>(key?4:2)))return;
  return {leader,doctrine,experience,action,...(action==='scout'?{bonus:raw.bonus}:{}),...(key?{key,ally:raw.ally===true}:{}),
    ...(chapter?{chapter}:{}),...(focus?{focus}:{}),...(raw.save===true?{save:true}:{}),...(raw.duplicate===true?{duplicate:true}:{})};
}
export function decisionBonus(d){
  if(d?.action!=='scout')return null;
  return [d.key?patternName(d.key):'Second look',d.bonus];
}

export function captainNote(d,kind,record){
  if(!d)return;
  const {leader,doctrine,experience,key,ally,action,focus}=d;
  const name=person(leader),title=name+' · '+doctrines[doctrine].name;
  const feature=ground[kind][key?trailGear(kind).indexOf(key):0];
  const method=key?(ally?'regional ':'')+patternName(key):'the field tool';
  const route=key?' at '+feature:'';
  const lines=[experience+'/6 jobs practiced in the field. '+doctrines[doctrine].detail];
  let body;
  if(action==='scout'){
    body=name+(record?' checked ':' will check ')+feature+' with '+method+'.';
    const bonus=decisionBonus(d)[1];
    const {points,odds,die}=record||{};
    const before=points&&searchOdds(points-bonus);
    lines.push('One closer look · +'+bonus+' search point'+(bonus>1?'s':'')+'.'+(!points?' The roll still decides the find.':
      ' '+before+'% → '+odds+'%.'+(before<die&&die<=odds?' This made the difference on a roll of '+die+'.':'')));
  }else if(action==='mark'){
    body=name+(record?' marked ':' will mark ')+'the way back'+(key?' with '+method+route:'')+'.';
    lines.push(!record?'A miss leaves +10 points for one explicit retry.':
      record.found?'Recovered on this visit. No retry needed.':record.marked?
        'The site is still open. +10 points on your next delegated attempt.':'Another clue already covers the return. The marks do not stack.');
  }else if(focus){
    const [pupil,teacher,job]=focus;
    const done=record?.training?.lessons?.some(([p,m,j])=>p===pupil&&m===teacher&&j===job);
    body=person(teacher)+(record?done?' showed ':' had a lesson ready for ':' plans to show ')+person(pupil)+' · '+jobsText[job]+(key?' with '+method:'')+'.';
    lines.push(done?'One regular class seat used. Field experience still needs a trip.':record?'The class changed before the crew returned. No extra lesson.':'Uses one regular class seat if both are still available.');
  }else{
    body=name+(record?' took ':' will take ')+'the regular route past '+feature+'.';
    if(key)lines.push(method+' held in reserve. '+(d.duplicate?'A clue could add nothing at departure.':'A technique can only help the search reach 90%.'));
    else lines.push('No assigned technique matched this job. The regular kit still counts.');
  }
  if(d.chapter?.lesson==='protect'&&action==='mark')lines.push(d.chapter.captain+' remembered the line at the two posts.');
  if(d.chapter&&ally&&action!=='hold')lines.push(d.chapter.captain+' relayed the method from the chapter.');
  if(d.save)body+=record?' Kept the tip at departure.':' Keeps your tip.';
  if(action==='scout'&&key)lines.push('A taught method adds up to 4 points, stopping at 90%. Other help can take a crew to 95%.');
  if(d.duplicate&&!key)lines.push('The marked site already had all the help it could use.');
  return {title,body,lines};
}
