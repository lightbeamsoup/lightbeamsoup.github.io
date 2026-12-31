import {currentAge} from './campaign-age.js?v=32';
import {assignment,busy,founders,jobs,jobsText,people,person,recorded,register,seats} from './company.js?v=50';
import {roster} from './guild.js?v=50';
import {patron,practices,graduates,hasLegacy,recordGraduate} from './mastery.js?v=50';
import {veteranMoves} from './trail-orders.js?v=50';

// Only break ties among qualified teachers. Keep the pupil, job, number
// of seats and any explicit order from an instructive captain unchanged.
function chooseTeacher(s,teachers){
  let heroes;
  return kind=>{
    const mark=1<<jobs.indexOf(kind);
    const available=teachers.filter(h=>s.company.fields[h]&mark);
    if(available.length<2)return available[0];
    heroes??=roster(s);
    return available.find(h=>heroes[h]?.level>=6)??available[0];
  };
}

// A crew can give one reserve a place in the ordinary class. Never
// infer a crew from a solo trip by someone who happens to hold a seat.
function crewLesson(s,kind,party,pupils,skills,rows){
  if(!s.company.patrons||party.length<2)return;
  const crew=assignment(s,party[0]);
  if(!crew||!s.company.patrons[crew])return;
  const team=seats(s,crew);
  if(team.length!==party.length||!team.every((h,i)=>party[i]===h))return;
  const master=patron(s,crew);
  if(!master)return;
  const teachers=skills[master]?[master]:hasLegacy(s,master)?graduates(s,master):[];
  const known=practices(s,master);
  const disciplines=veteranMoves[master].jobs.filter(k=>known.includes(k));
  if(disciplines.includes(kind))disciplines.sort((a,b)=>Number(b===kind)-Number(a===kind));
  const reserves=pupils.filter(p=>!assignment(s,p)&&!rows.some(([h])=>h===p));
  for(const k of disciplines){
    const teacher=teachers.find(h=>skills[h]?.includes(k));
    if(!teacher)continue;
    const pupil=reserves.find(h=>h!==teacher&&!skills[h].includes(k));
    if(pupil)return [pupil,teacher,k];
  }
}

// The class uses the guild as it stood before the report. A first trip
// creates a teacher for the next report. Nobody teaches a skill just learned
// at this session or pulls a member away from an expedition in progress.
export function mentoringPlan(s,kind,party=[],standing=false,priority=null){
  if(!s.company?.enlisted?.length||!jobs.includes(kind))return [];
  const capacity=Math.min(3,currentAge(s));
  const present=register(s).filter(h=>party.includes(h)||!busy(s,h));
  const skills=Object.fromEntries(present.map(h=>[h,recorded(s.company.fields[h])]));
  const teachers=[...party.filter(h=>skills[h]),...present.filter(h=>!party.includes(h))];
  const teacherFor=chooseTeacher(s,teachers);
  const pupils=present.filter(h=>!founders.includes(h)&&(standing||!party.includes(h))&&skills[h].length<jobs.length);
  const focus=h=>Number(people[h].kind===kind);
  pupils.sort((a,b)=>skills[a].length-skills[b].length||focus(b)-focus(a));
  const rows=[];
  if(priority){
    const [p,m,k]=priority;
    if(pupils.includes(p)&&party.includes(m)&&teachers.includes(m)&&skills[m].includes(k)&&!skills[p].includes(k)&&
       (k===kind||capacity>1&&people[p].kind===k))rows.push(priority);
  }
  const lesson=crewLesson(s,kind,party,pupils,skills,rows);
  if(lesson)rows.push(lesson);
  function teach(h,k){
    if(skills[h].includes(k))return false;
    const mentor=teacherFor(k);
    if(!mentor)return false;
    rows.push([h,mentor,k]);
    return true;
  }
  // Fill remaining places with the returning job first. A captain's order
  // or a Master's lesson can already have used an alternative lesson.
  for(const h of pupils){
    if(rows.length===capacity)break;
    if(!rows.some(([p])=>p===h))teach(h,kind);
  }
  let extra=Math.min(capacity-1-rows.filter(r=>r[2]!==kind).length,capacity-rows.length);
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
    // Older towns only remembered the latest lesson. Preserve that
    // relationship before a different teacher signs the register.
    const prior=c.mentors?.[h];
    if(prior)recordGraduate(s,h,...prior);
    c.fields[h]|=mark;
    (c.atHome??={})[h]|=mark;
    (c.mentors??={})[h]=[mentor,kind];
    recordGraduate(s,h,mentor,kind);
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
  const teacherFor=chooseTeacher(s,register(s).filter(m=>!busy(s,m)));
  for(const k of kinds){
    const teacher=teacherFor(k);
    if(!teacher)continue;
    const lesson=mentoringPlan(s,k).find(([p,,skill])=>h===p&&skill===k);
    if(lesson)return 'Next opportunity · '+jobsText[k]+' with '+person(lesson[1])+'.';
    if(!queued)queued='In line for '+jobsText[k]+' with '+person(teacher)+'.';
  }
  return queued||'No free mentor for a new skill. A member who practices it in the field can teach it next time.';
}
