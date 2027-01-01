import {openCall} from './rounds.js?v=55';
import {civicWeek,nextRenewal} from './civic-week.js?v=55';
import {openDiscovery} from './service-discoveries.js?v=55';
import {branches,branchProgress,nextBranchUnlock,tripInfo,freeRun} from './connection.js?v=59';
import {titles,available} from './chapters.js?v=59';
import {jobs} from './assignments.js?v=55';
import {blueprint,relics} from './equipment.js';
import {standaloneProgress} from './chapter-log.js?v=59';
import {campaignStep,news} from './guidance.js?v=59';
import {applicants,joined} from './company.js?v=55';
import {familyView} from './family.js?v=25';
import {locations,pages} from './atlas.js?v=28';
import {studies,questions,evidence,devices,canCraft} from './research.js?v=55';
import {plans,groups,contract} from './borough.js?v=55';
import {nations} from './neighbors.js?v=54';
import {offers,councils} from './settlement.js?v=38';
import {prizeAt,site,work} from './field-sites.js?v=55';
import {activeProject,nextProject,resource} from './board.js?v=57';

// Story priority depends on campaign receipts, never on a menu visit or the time budget.
export function storyAction(s){
  const step=campaignStep(s);
  if(!step)return {id:'chapters',title:'✓ Age III main story complete',line:s.age.results.cStation.summary};
  if(step.id!=='back-story')return step;
  const scene=s.age.legacy?null:s.orin&&!s.ending?'belfry':s.tunnel&&!s.power?'generator':null;
  if(scene){
    const {paused,detail}=standaloneProgress(s)[scene];
    return {id:'story-'+scene,title:paused?'Resume · '+(scene==='belfry'?'Drowned Belfry':'Generator'):step.title,line:detail};
  }
  return {...step,id:'campaign'};
}

// The report and town pages share the same unlocks as the regional guide.
// Signed trips and unlimited routes never compete with a first outing.
export function regionalGuide(s,branch){
  const r=s.age.results;
  if(!r.cPostbag)return;
  const progress=branchProgress(s),group=branches[branch];
  const ids=group?.ids;
  const next=progress.ready.find(id=>!ids||ids.includes(id));
  const done=ids?ids.filter(id=>r[id]).length:progress.done;
  const total=ids?.length||progress.total;
  const waiting=ids?.find(id=>!r[id]);
  const detail=next?(s.age.files[next]?'Resume · ':'Next · ')+titles[next]:
    waiting?'Opens after '+titles[tripInfo(waiting).after]:
    done===total?'✓ All reports signed':nextBranchUnlock(s)?.line||'Continue the main story for more routes.';
  return {next,done,total,title:group?.name||'Regional routes',detail};
}

// A repeat can have both a prior receipt and a different trail in progress.
// Only the departure file describes the current ridge and its chosen load.
export function ridgeActivity(s){
  if(!s.age.results.cPostbag||!available(s,freeRun))return;
  const file=s.age.files[freeRun],stock=file?.orders?.[0];
  const load=['timber','flour','ore'].includes(stock)?stock:'';
  const serial=file?.ctx?.serial??s.age.rambles??0;
  const detail=file?(load?'Resume the '+load+' delivery.':'Resume at the cargo choice.'):
    'Choose a load for one new route. Field limits apply.';
  return {id:'episode-'+freeRun,title:titles[freeRun],line:'Trail '+(serial+1)+' · '+detail,kind:file?'resume':'repeat'};
}

export function weeklyTitle(b){
  const p=activeProject(b);
  if(b.week.closed)return '✓ Weekly complete';
  const ready=p.steps.length===b.week.done.length;
  return b.built[p.id]?(ready?'Choose a service':'Weekly renewal'):(ready?'Choose dedication':'Weekly project');
}

// Only finite unlocks can be new. Recurring work and practice never get an unread key.
// For grouped entries an additional applicant or craftable plan can surface the row again.
export function activities(s,training=false){
  const b=s.board,r=s.age.results,rows=[],priority=campaignStep(s);
  function add(id,title,line,kind,keys=[id]){
    if(id===priority?.id||rows.some(row=>row.id===id))return;
    const unread=kind?[]:keys.filter(key=>!b.seenActivities?.includes(key));
    rows.push({id,title,line,kind:kind||(unread.length?'new':'ready'),unread});
  }
  if(b.away)add('return','Read the crew’s report',(b.away.follow?site(b)[1]:work[b.away.kind][0])+' · Collect the result.','ready');
  if(b.run)add('resume',b.run.follow?site(b)[1]:work[b.run.kind][0],'Wisp · Your party and route are saved.','resume');
  const p=activeProject(b),week=b.week,renew=!!b.built[p.id];
  if(!week.closed){
    const done=week.done.length===p.steps.length;
    add('weekly',weeklyTitle(b),p.name+' · '+week.done.length+'/'+p.steps.length+
      (renew?' · '+civicWeek(s).title+' · Choose a service.':done?' · Choose a lasting bonus.':' · Earn a lasting bonus.'),
      done?'ready':renew?'repeat':week.done.length?'resume':null,['project-'+p.id]);
  }else if(nextProject(s))add('weekly','Work ahead · '+nextProject(s).name,'Weekly project · Start early if you like.',null,['project-'+nextProject(s).id]);
  else if(nextRenewal(s))add('weekly','Renew a landmark',nextRenewal(s).name+' · Optional · Choose a service.','repeat');
  const lead=openDiscovery(s);
  if(lead)add('discoveries',lead.title,'Guild discovery · '+lead.notice,
    lead.step!==undefined?'resume':lead.quiet?'ready':null,['discover-'+lead.id]);
  if(site(b)&&!b.run?.follow&&!b.away?.follow){
    const prize=prizeAt(b);
    add('site',site(b)[1],'Lead for '+prize.name+'. A crew can miss.',prize.type==='lunch'?'repeat':null,['site-'+prize.type+'-'+prize.tool]);
  }
  if(s.ending)add('celebrate',(s.almanac.answered?'Replay':'Join')+' the Answering Bell','Festival · Hear the bells answer across the quay.',s.almanac.answered?'repeat':null);
  for(const [id,j] of Object.entries(jobs)){
    if(!r[id]&&available(s,id))add('episode-'+id,j.job,'Guild job · '+j.prize+' · '+j.perk,s.age.files[id]?'resume':null);
  }
  for(const [key,item] of Object.entries(relics)){
    const id=blueprint(key);
    if(!r[id]&&available(s,id))add('episode-'+id,titles[id],'Workshop · Teach the '+item[1]+' pattern.',s.age.files[id]?'resume':null);
  }
  if(s.machine&&!r.order)add('episode-order',titles.order,'Optional · Help Tess fill extra village orders.',s.age.files.order?'resume':null);
  if(r.cPostbag){
    for(const id of branchProgress(s).ready){
      const {name,n,total,title,goal}=tripInfo(id);
      add('episode-'+id,title,name+' · '+n+'/'+total+' · '+goal,s.age.files[id]?'resume':null);
    }
    const trail=ridgeActivity(s);
    if(trail)add(trail.id,trail.title,trail.line,trail.kind);
  }
  for(const id of Object.keys(s.age.files)){
    if(!available(s,id))continue;
    add('episode-'+id,(r[id]?'Resume replay · ':'')+titles[id],r[id]?'Practice · Original result kept.':'Chapter · Continue where you left off.',r[id]?'repeat':'resume');
  }
  if(training)add('guild','Choose a specialty','Guild · A member can train now.','ready');
  for(const n of news(s)){
    const keys=n.id==='co-list'?applicants(s).map(k=>'hire-'+k):n.id==='co-teach'?['fen-'+s.company.pupil.stage]:[n.id];
    add(n.id,n.title,n.line,null,keys);
  }
  if(s.car&&joined(s,'fen')&&!s.company.pupil)add('co-teach','A teacher for Fen','Guild · Choose Mara or Tess as mentor.');
  for(const scene of familyView(s).scenes)if(!scene.selected)add('scene-'+scene.id,scene.title,'Family · Choose a lasting memory.');
  for(const a of locations(s))if(a.known&&!a.done){
    add('at-site-'+a.page,a.place,(a.returning?'Age II route':'Atlas')+' · '+pages[a.page].title,s.atlas.log[a.page]?'resume':null);
  }
  for(const k of questions(s))if(evidence(s,k)&&!s.research.known.includes(k)){
    add('rs-study-'+k,studies[k].name,'Research · '+studies[k].benefit,s.research.drafts[k]?'resume':null);
  }
  const craft=Object.keys(devices).filter(k=>canCraft(s,k));
  if(craft.length)add('inventions','Build a rare tool',craft.map(k=>devices[k].name).join(' · '),null,craft.map(k=>'craft-'+k));
  const draft=s.borough.draft;
  if(draft)add('bo-sites',plans[draft].title,'Street plan · Continue your draft.','resume');
  for(const [group,name] of Object.entries(groups)){
    if(!s.landing||s.borough[group]||group==='depot'&&!s.car||plans[draft]?.key===group)continue;
    add('bo-group-'+group,name,'Street plan · Compare locations and building costs.');
  }
  if(s.life.home&&!s.borough.quayVote)add('bo-quayVote','Quay vote','Choose who uses the spare berth. One new option on led trails.');
  if(r.yard&&!s.borough.shift)add('bo-floor','Workshop vote','Decide who gets the spare shift.');
  else if(s.borough.shift&&!s.borough.pipe)add('bo-floor','Second pipe','Optional · Keep your shift benefit and give both halls their own heat.',null,['bo-pipe']);
  if(r.cPostbag&&!s.borough.valleyVote)add('bo-valleyVote','Valley vote','Choose a service for the last train.');
  const meetings=councils(s).filter(c=>!s.life[c.id]);
  if(meetings.length)add('council',meetings[0].name,'Council · '+meetings.length+' awaiting a vote.',null,meetings.map(m=>'vote-'+m.id));
  for(const o of offers(s))if(!s.life[o.key])add('port-'+o.key,o.title,'Trade · Compare permanent agreements and their costs.');
  for(const id of nations){
    const p=contract(s,id);
    if(!p.known)continue;
    if(!p.signed)add('bo-talk-'+id,p.name,'Charter · Compare a tool loan with a freight route.');
    if(p.signed==='freight')add('bo-talk-'+id,p.name,'Freight · Trade '+p.load.n+' '+p.give+' for 2 '+p.get+' per order.','repeat');
  }
  const call=openCall(s);
  if(call)add('rounds','Guild call · '+call.title,call.ask+' Optional · Stays open.','repeat');
  add('daily','Daily requests',b.day.done.length?'Lunch earned · Any remaining favors are optional.':'One favor packs lunch. Check for weekly credit too.','repeat');
  // A trail pin follows the work through departure and return. Show only
  // the current action for it until the crew is back.
  for(const [kind,[title]] of Object.entries(work)){
    if([b.run,b.away].some(trip=>trip?.kind===kind&&!trip.follow))continue;
    add('ask-'+kind,title,'Wisp · '+resource(s,kind)+' for the town or its neighbors.'+
      (b.run?' Finish the open trail to lead another.':''),'repeat');
  }
  add('wisp','Wisp trails','Free play · Gather supplies, practice or search for clues.','repeat');
  if(b.activityPins?.includes('chapters'))add('archive','Replay archive','Practice · Keep your original choices.','repeat');
  return rows;
}
export function markSeen(b,rows){
  const added=rows.flatMap(a=>a.unread);
  if(!added.length)return false;
  b.seenActivities=[...new Set([...(b.seenActivities||[]),...added])].slice(-160);
  return true;
}
