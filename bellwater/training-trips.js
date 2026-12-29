import {leaders,purposes} from './board.js?v=32';
import {jobs,isCrew} from './company.js?v=32';
import {fieldTraining} from './field-training.js?v=32';
import {outing} from './activity-credit.js?v=32';

// Prefer jobs that combine multiple objectives, then ones teaching the
// largest number of people. Never add up mutually exclusive parties.
const compare=(a,b)=>b.targets.length-a.targets.length||b.learners.length-a.learners.length||
  b.bonus-a.bonus||Number(isCrew(b.hero))-Number(isCrew(a.hero));

export function trainingTrip(s,hero,kind,follow=false){
  const t=fieldTraining(s,hero,kind);
  if(!t.learners.length&&!t.pairs.length&&!t.wishes.length&&!t.trial)return null;
  return {...t,hero,targets:outing(s,kind,follow,hero,t)};
}

export function trainingTrips(s,hero){
  if(!s.board?.day||!leaders(s).includes(hero))return [];
  return jobs.map(kind=>trainingTrip(s,hero,kind)).filter(Boolean).sort(compare);
}

// A second personal trail must wait. A normal delegation still guarantees
// practice on a request, whereas a delegated marked site can fail.
export function canPlan(s,kind,follow=false){
  const {run,away}=s.board||{};
  return !run||!follow&&!away&&run.kind!==kind&&purposes(s,kind).length>0;
}
export function bestTraining(s,available,kind,follow=false){
  if(!canPlan(s,kind,follow))return null;
  return available.map(hero=>trainingTrip(s,hero,kind,follow)).filter(Boolean).sort(compare)[0]||null;
}
