import {currentAge} from './campaign-age.js?v=32';
import {busy,founders,jobs,jobsText,people,person,recorded,register} from './company.js?v=47';

// The class uses the guild as it stood before the report. A first trip
// creates a teacher for the next report. Nobody teaches a skill just learned
// at this session or pulls a member away from an expedition in progress.
export function mentoringPlan(s,kind,party=[],standing=false,priority=null){
  if(!s.company?.enlisted?.length||!jobs.includes(kind))return [];
  const capacity=currentAge(s);
  const present=register(s).filter(h=>party.includes(h)||!busy(s,h));
  const skills=Object.fromEntries(present.map(h=>[h,recorded(s.company.fields[h])]));
  const teachers=[...party.filter(h=>skills[h]),...present.filter(h=>!party.includes(h))];
  const pupils=present.filter(h=>!founders.includes(h)&&(standing||!party.includes(h))&&skills[h].length<jobs.length);
  const focus=h=>Number(people[h].kind===kind);
  pupils.sort((a,b)=>skills[a].length-skills[b].length||focus(b)-focus(a));
  const rows=[];
  if(priority){
    const [p,m,k]=priority;
    if(pupils.includes(p)&&party.includes(m)&&teachers.includes(m)&&skills[m].includes(k)&&!skills[p].includes(k)&&
       (k===kind||capacity>1&&people[p].kind===k))rows.push(priority);
  }
  function teach(h,k){
    if(skills[h].includes(k))return false;
    const mentor=teachers.find(t=>skills[t].includes(k));
    if(!mentor)return false;
    rows.push([h,mentor,k]);
    return true;
  }
  // Give the field demonstration first call on every seat. From Industry
  // the extra seats can cover another known job, even on a familiar route.
  for(const h of pupils){
    if(rows.length===capacity)break;
    if(h!==rows[0]?.[0])teach(h,kind);
  }
  let extra=Math.min(capacity-1-Number(rows.some(r=>r[2]!==kind)),capacity-rows.length);
  for(const h of pupils){
    if(!extra)break;
    if(rows.some(([p])=>p===h))continue;
    if(teach(h,people[h].kind)||jobs.some(k=>teach(h,k)))extra--;
  }
  return rows;
}

// Basic coverage only. No call to onField, no travel, XP, pair memories,
// earned clues, story trials, additional rolls, equipment or supply costs.
export function teachRecruits(s,rows){
  if(!rows?.length)return;
  const c=s.company;
  c.latest=[];
  for(const [h,mentor,kind] of rows){
    const mark=1<<jobs.indexOf(kind);
    c.fields[h]|=mark;
    (c.atHome??={})[h]|=mark;
    (c.mentors??={})[h]=[mentor,kind];
    c.latest.push(h);
  }
}

export function lastClass(s){
  return (s.company.latest||[]).map(h=>[h,...s.company.mentors[h]]);
}
export const lessonNames=rows=>rows.map(([h,teacher,k])=>
  person(teacher)+' → '+person(h)+' · '+jobsText[k]).join(' / ');

// A recruit's next lesson depends on the work that actually comes home.
// Show a real eligible example and flag when this pupil is further back in
// the queue. No lesson plan is saved, so changing parties is always free.
export function nextLesson(s,h){
  if(busy(s,h))return 'Lessons resume after field duty.';
  const known=recorded(s.company.fields[h]);
  if(known.length===jobs.length)return 'All six jobs learned. Available to teach others.';
  const role=people[h].kind;
  const kinds=[role,...jobs.filter(k=>k!==role)].filter(k=>!known.includes(k));
  let queued='';
  const available=register(s).filter(m=>!busy(s,m));
  for(const k of kinds){
    const teacher=available.find(m=>recorded(s.company.fields[m]).includes(k));
    if(!teacher)continue;
    const lesson=mentoringPlan(s,k).find(([p,,skill])=>h===p&&skill===k);
    if(lesson)return 'Next opportunity · '+jobsText[k]+' with '+person(lesson[1])+'.';
    if(!queued)queued='In line for '+jobsText[k]+' with '+person(teacher)+'.';
  }
  return queued||'No free mentor for a new skill. A member who practices it in the field can teach it next time.';
}
