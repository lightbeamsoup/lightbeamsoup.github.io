import {matchesCall,openCall} from './rounds.js?v=55';
import {tripInfo,freeRun} from './connection.js?v=55';
// Project the credit for finishing one activity against the current board.
// Never consume a roll, start a chapter or infer a player's optional choices.
import {deedKind,industryProject,requestMatch} from './board.js?v=55';
import {available,titles} from './chapters.js?v=55';
import {campaignStep} from './guidance.js?v=55';
import {blueprint,newlyFound,relics} from './equipment.js';
import {route} from './industry.js?v=54';
import {locations,visit} from './atlas.js?v=28';
import {devices,evidence,hasParts,questions,studies} from './research.js?v=55';
import {prizeAt,site,work} from './field-sites.js?v=55';
import {career,founders,person,pairs,pairState,jobsText,joined} from './company.js?v=55';
import {groups,plans} from './borough.js?v=55';
import {councils,offers} from './settlement.js?v=38';
import {relations,nations} from './neighbors.js?v=54';
import {fieldTraining} from './field-training.js?v=55';
import {familyView} from './family.js?v=25';

const target=(label,key=null,request=false)=>({label,key,request});
const story=(name,id)=>target('Story · '+name,'per-'+id);
function requests(s,kind){
  if(!kind)return [];
  const b=s.board,{daily,weekly}=requestMatch(s,kind),goals=[];
  if(daily)goals.push(target((b.day.done.length?'Extra daily':'Daily')+' · '+daily,null,true));
  if(weekly)goals.push(target('Weekly · '+weekly,b.built[b.week.id]?null:'per-project-'+b.week.id,true));
  return goals;
}

// Evidence can come from either a chapter or a site. Only the first source
// advances a study. A component and a proven design are separate milestones
// toward the same tool, never a promise of free equipment.
function research(s,next){
  const goals=[];
  for(const k of questions(s)){
    if(!s.research.known.includes(k)&&!evidence(s,k)&&evidence(next,k))
      goals.push(target('Evidence · '+studies[k].name,'study-'+k));
  }
  for(const [id,d] of Object.entries(devices)){
    if(!questions(s).includes(d.study)||s.board.tools.includes(id))continue;
    const design=!s.research.known.includes(d.study)&&next.research.known.includes(d.study);
    const parts=!hasParts(s,id)&&hasParts(next,id);
    if(design||parts)goals.push(target((parts?'Parts':'Design')+' · '+d.name,'tool-'+id));
  }
  return goals;
}
function investigation(s,id){
  const trip=visit(s,id);
  if(!trip||trip.r.done)return [];
  // settleAtlas credits the field kind, even when the opposite bank
  // grants the permanent search bonus. On return the kind can change.
  const next={...s,atlas:{...s.atlas,log:{...s.atlas.log,[id]:{choice:0}}}};
  return [...requests(s,trip.kind),target('Atlas · '+trip.r.place+(trip.r.returning?' return':''),'atlas-'+id),...research(s,next)];
}
// Count a practice session once even if every seat is learning. Each
// relationship, field trial or personal wish has its own progress record.
export function trainingTargets(t){
  const goals=[];
  if(t.learners.length)goals.push(target(jobsText[t.kind]+' · '+t.learners.map(person).join(' & ')));
  for(const h of t.wishes)goals.push(target('Practice · '+person(h)+'’s wish','craft-'+h));
  for(const {id,stage} of t.pairs)goals.push(target('Pair · '+pairs[id].name+' '+stage+'/2','pair-'+id));
  if(t.trial)goals.push(target('Guild · Fen’s field trial','fen-lesson'));
  return goals.map(goal=>({...goal,training:true}));
}

export function outing(s,kind,follow=false,hero=null,training=null){
  if(!Object.hasOwn(work,kind))return [];
  const b=s.board,goals=requests(s,kind);
  if(matchesCall(s,kind))goals.push(target('Guild call · '+openCall(s).title));
  if(follow&&site(b)){
    const p=prizeAt(b);
    if(p.type!=='lunch')goals.push(target('Recover · '+p.name,(p.type==='tool'?'tool-':'patrol-')+p.tool));
  }
  const r=locations(s).find(a=>a.kind===kind);
  if(r&&!r.done&&!s.atlas.notes.includes(kind)&&!s.atlas.log[r.page]?.open)
    goals.push(target('Shortcut · '+r.place,'atlas-'+r.page));
  if(!hero)return goals;
  if(hero==='patrol'){
    const patrol=b.xp.patrol;
    if(patrol.length<3&&!patrol.includes(kind))goals.push(target('River patrol · '+(patrol.length+1)+'/3','patrol'));
    return goals;
  }
  return goals.concat(trainingTargets(training||fieldTraining(s,hero,kind)));
}
function episode(s,id){
  // Ridge cargo is selected on the trail. No fixed request can be promised
  // and the repeatable load has no first-clear or permanent reward.
  if(id===freeRun||!Object.hasOwn(titles,id)||!available(s,id)||s.age.results[id])return [];
  const next={...s,age:{...s.age,results:{...s.age.results,[id]:{}}}};
  if(id==='mill')next.wheel=true;
  if(id==='departure'){
    next.car=true;
    const p=industryProject(next);
    if(p)next.board={...s.board,week:{...s.board.week,id:p.id}};
  }
  const trip=tripInfo(id);
  const goals=requests(next,trip?.job||deedKind(id));
  if(trip?.branch!=null)return [...goals,target(trip.name+' · '+trip.n+'/'+trip.total)];
  const relic=newlyFound(id),pattern=Object.keys(relics).find(k=>blueprint(k)===id);
  if(pattern)goals.push(target('Pattern · '+titles[id],'recipe-'+pattern));
  else if(!id.startsWith('job')){
    if(route.includes(id))goals.push(target('Industry · '+titles[id],'per-industry-'+id));
    else if(id!=='mill'||!s.wheel)goals.push(story(titles[id],id==='departure'?'train':id));
  }
  if(relic)goals.push(target('Guild · '+relics[relic][1],'signature-'+relic));
  for(const h of founders){
    const craft=career(s,h);
    if(craft.chapter===id&&craft.branch)goals.push(target('Wish · '+person(h),'craft-'+h));
  }
  return goals.concat(research(s,next));
}
function campaign(s){
  const step=campaignStep(s);
  if(!step||s.age.legacy)return [];
  if(step.id.startsWith('episode-'))return episode(s,step.id.slice(8));
  if(!s.orin)return [...requests(s,deedKind('loaves')),story('Recruit Orin','orin')];
  if(!s.ending)return [...requests(s,deedKind('keeper')),story('First bell','first')];
  if(!s.machine)return [...requests(s,deedKind('saw')),story('First drive','drive')];
  if(!s.landing)return s.flour>=4&&s.timber>=8?[story('Reedbank landing','landing'),...research(s,{...s,landing:true})]:[];
  if(!s.second)return [story('Second bell','second')];
  if(!s.tunnel)return s.found?[...requests(s,deedKind('plain')),story('Signal key','key')]:
    [...requests(s,deedKind('haul')),target('Story · Reveal the tunnel','per-key')];
  if(!s.power)return [...requests(s,deedKind('power')),story('River power','power')];
  if(!s.third)return [story('Third bell','third')];
  return [];
}

// A menu that groups several independent choices does not award them all
// at once. Only link the specific decision this card takes the player to.
function decision(s,id){
  const b=s.borough;
  if(id.startsWith('bo-group-')||id==='bo-sites'){
    const group=id==='bo-sites'?plans[b.draft]?.key:id.slice(9);
    if(s.landing&&Object.hasOwn(groups,group)&&!b[group]&&(group!=='depot'||s.car))
      return target('Town · '+groups[group],'per-plot-'+group);
  }
  if(id==='bo-quayVote'&&s.life.home&&!b.quayVote)return target('Town · Quay vote','per-quayVote');
  if(id==='bo-valleyVote'&&s.age.results.cPostbag&&!b.valleyVote)return target('Town · Valley vote','per-valleyVote');
  if(id==='bo-floor'&&b.shift&&!b.pipe)return target('Town · Second pipe','per-pipe');
  if(id==='bo-floor'&&s.age.results.yard&&!b.shift)return target('Town · Workshop vote','per-vote');
  if(id==='council'){
    const q=councils(s).find(q=>!s.life[q.id]);
    if(q)return target('Town · '+q.name,'per-'+q.id);
  }
  if(id.startsWith('port-')){
    const q=offers(s).find(o=>'port-'+o.key===id&&!s.life[o.key]);
    if(q)return target('Trade · '+q.title,'per-trade-'+q.key);
  }
  if(id.startsWith('bo-talk-')&&nations.includes(id.slice(8))){
    const p=relations(s,id.slice(8));
    if(p.known&&!p.signed)return target('Charter · '+p.name,'per-accord-'+p.id);
  }
  if(id.startsWith('scene-')){
    const scene=familyView(s).scenes.find(q=>'scene-'+q.id===id&&!q.selected);
    if(scene)return target('Family · '+scene.title,'per-family-'+scene.id);
  }
  if(id.startsWith('co-person-')){
    const h=id.slice(10),craft=career(s,h);
    if(craft?.ready&&!craft.branch&&joined(s,h))return target('Wish · '+person(h),'craft-'+h);
  }
  if(id.startsWith('co-bond-')&&Object.hasOwn(pairs,id.slice(8))){
    const key=id.slice(8),p=pairState(s,key);
    if(p.ready&&!p.choice)return target('Pair · '+p.name,'pair-'+key);
  }
  if(id==='co-teach'&&s.car&&joined(s,'fen')&&s.company.pupil?.stage!=='signed')
    return target('Guild · Fen’s relay lesson','fen-lesson');
  if(id==='weekly'&&s.board.week&&!s.board.week.closed&&!s.board.built[s.board.week.id])
    return target('Weekly · Dedication','per-project-'+s.board.week.id);
}

import {nextSky,skyCase} from './sky-stories.js?v=55';
export function activityTargets(s,id,leader=null){
  const b=s.board;
  if(!b||typeof id!=='string')return [];
  if(id==='ascent'&&s.ascent){
    const run=s.ascent.run,t=run?skyCase(run.id):nextSky(s);
    return t?.group&&!run?.replay?[story(t.title,'ascent'),...requests(s,t.job)]:[];
  }
  if(id.startsWith('ask-'))return outing(s,id.split('-')[1],false,leader);
  if(id==='logs')return outing(s,'timber');
  if(id==='resume'&&b.run)return outing(s,b.run.kind,b.run.follow,b.run.hero);
  // A delegated site search can miss. Do not leak its hidden result.
  if(id==='return'&&b.away&&!b.away.follow)return outing(s,b.away.kind,false,b.away.hero);
  if(id==='site'&&site(b)&&!b.run?.follow&&!b.away?.follow)return outing(s,site(b)[0],true,leader);
  if(id.startsWith('at-site-'))return investigation(s,id.slice(8));
  if(id.startsWith('episode-'))return episode(s,id.slice(8));
  if(id==='back-story'&&s.age.active&&!s.age.results[s.age.active])return episode(s,s.age.active);
  if(id==='campaign'||id==='back-story')return campaign(s);
  if(id==='story-belfry'&&s.orin&&!s.ending||id==='story-generator'&&s.tunnel&&!s.power)return campaign(s);
  if(id.startsWith('rs-study-')){
    const k=id.slice(9);
    if(!evidence(s,k)||s.research.known.includes(k))return [];
    const next={...s,research:{...s.research,known:[...s.research.known,k]}};
    return [target('Research · '+studies[k].name,'study-'+k),...research(s,next)];
  }
  const link=decision(s,id);
  return link?[link]:[];
}
export const activityCredit=(s,id)=>activityTargets(s,id).map(t=>t.label);
