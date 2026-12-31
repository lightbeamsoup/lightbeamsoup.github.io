import {
  founders,jobs,pairs,readCompany,readLessons,isCrew,seats,joined,career,recorded,pairState,onField
} from './company.js?v=50';
import {mentoringPlan,teachRecruits,lessonNames} from './mentoring.js?v=50';

// Compare the actual field records before and after one job. A crew can
// practice together even when every member has already tried the job solo.
function progress(before,after,hero,kind,priority){
  const party=isCrew(hero)?seats(before,hero):founders.includes(hero)&&joined(before,hero)?[hero]:[];
  const members=jobs.includes(kind)&&party.length>=(isCrew(hero)?2:1)?party:[];
  const learners=[],shared=[],wishes=[];
  const practiced=(town,h)=>recorded(town.company?.fields[h]).includes(kind);
  for(const h of members){
    if(!practiced(before,h)&&practiced(after,h))learners.push(h);
    if(founders.includes(h)&&!career(before,h).tried&&career(after,h).tried)wishes.push(h);
  }
  for(const [id,pair] of Object.entries(pairs)){
    if(!pair.ids.every(h=>members.includes(h)))continue;
    const prior=pairState(before,id),stage=pairState(after,id).fields.length;
    if(!prior.ready&&stage>prior.fields.length)shared.push({id,stage});
  }
  const trial=members.includes('fen')&&before.company?.pupil?.stage==='try'&&after.company.pupil?.stage==='trial';
  const lessons=members.length?mentoringPlan(before,kind,members,false,priority):[];
  return {kind,members,learners,pairs:shared,wishes,trial,bonus:practiceBonus(members,learners),
    ...(lessons.length?{lessons}:{})};
}
// This is the practice component only. Other seats can already cover this
// skill, and the usual search caps still apply when planning the next trip.
const practiceBonus=(members,learners)=>members.length>=2&&members.length===learners.length?2:0;
const snapshot=s=>({...s,company:readCompany(s.company)});

// The same prediction works for idle crews and a saved outing with locked
// seats. It needs neither the random search roll nor the eventual clue.
export function fieldTraining(s,hero,kind,priority){
  const next=snapshot(s);
  onField(next,hero,kind);
  return progress(s,next,hero,kind,priority);
}

// Record the result before founder XP changes. Earlier XP may already have
// satisfied a craft, even if this is the founder's first crew practice.
export function trainField(s,hero,kind,found,priority){
  const before=snapshot(s);
  let story=onField(s,hero,kind,found);
  const training=progress(before,s,hero,kind,priority);
  if(training.lessons){
    teachRecruits(s,training.lessons);
    story=[story,'Mentoring · '+lessonNames(training.lessons)].filter(Boolean).join(' · ');
  }
  return {story,training:training.members.length?training:null};
}

// The last expedition already stores its original seats and kind. Keep
// only the changes, so later reassignment cannot rewrite that report.
export function packTraining(training){
  if(!training)return null;
  const {learners,pairs,wishes,trial,lessons}=training;
  return {learners,pairs,wishes,trial,...(lessons?.length?{lessons}:{})};
}
export function readTraining(raw,{hero,members,kind}){
  if(!Array.isArray(raw?.learners)||!Array.isArray(raw.pairs)||!Array.isArray(raw.wishes))return null;
  if(isCrew(hero)?members.length<2:!founders.includes(hero)||members.length!==1||members[0]!==hero)return null;
  const learners=members.filter(h=>raw.learners.includes(h));
  const wishes=learners.filter(h=>founders.includes(h)&&raw.wishes.includes(h));
  const shared=[];
  for(const [id,pair] of Object.entries(pairs)){
    if(!pair.ids.every(h=>members.includes(h)))continue;
    const stage=raw.pairs.find(p=>p?.id===id)?.stage;
    if(stage===1||stage===2)shared.push({id,stage});
  }
  const trial=raw.trial===true&&kind==='repair'&&members.includes('fen')&&members.some(h=>h==='mara'||h==='tess');
  const lessons=readLessons(raw.lessons).filter(([h])=>!members.includes(h));
  return {kind,members,learners,pairs:shared,wishes,trial,bonus:practiceBonus(members,learners),
    ...(lessons.length?{lessons}:{})};
}
