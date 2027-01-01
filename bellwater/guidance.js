import {skyStep,canAscend} from './sky-stories.js?v=55';
import {nextTrip,tripInfo,branchProgress} from './connection.js?v=55';
import {titles,available} from './chapters.js?v=55';
import {commissions,nextOrder} from './industry.js?v=54';
import {crewIds,seats,applicants,career,pairs,pairState,person,register} from './company.js?v=55';
import {locations} from './atlas.js?v=28';
import {studies} from './research.js?v=55';
import {dailyExchange,civicWeek} from './civic-week.js?v=55';
import {site,activeProject,purposes,requestMatch,work} from './board.js?v=55';
import {prizeAt,trailAge} from './field-sites.js?v=55';

const job=(id,title,line)=>({id,title,line});
const objectives={
  mill:'Restore the wheel so Bellwater can bake for Orin.',order:'Finish the landing supplies now with Tess, or let the mill run.',
  reedbank:'Open a trade route and bring Lysa home to the forge.',forge:'Train Fen to run the foundry and restore the second bell.',
  survey:'Chart the towpath to open the ore route.',signal:'Connect the districts to power the third bell.',
  departure:'Choose a service and take the first train into Age II.',firstBell:'Begin Industry with a permanent dedication. Your town carries over.'
};
const chapter=(s,k)=>job('episode-'+k,(s.age.files[k]?'Resume · ':'')+titles[k],
  s.age.files[k]?'Your party, supplies and place are saved.':tripInfo(k)?.goal||objectives[k]||commissions[k]?.[1]||'Choose a permanent dedication for the next stretch of railway.');
export function nextChapter(s){
  if(s.age.active&&!s.age.results[s.age.active])return job('back-story','Resume · '+titles[s.age.active],'Return to the chapter already in progress.');
  return campaignStep(s);
}
export function campaignStep(s){
  const r=s.age.results;
  if(canAscend(s))return skyStep(s);
  if(s.age.legacy)return job('back-story','Welcome back','Choose which town to continue.');
  if(!s.wheel)return chapter(s,'mill');
  if(!s.orin)return job('back-story','Bring Orin the first loaves','Bake at the mill to recruit the ferryman.');
  if(!s.ending)return job('back-story','Sail to the Drowned Belfry','Break the clamp and choose an ending to restore the first bell.');
  if(!s.machine)return job('back-story','Fit the first gears','Tess can put the saw or the winch to work.');
  if(!s.landing)return s.flour>=4&&s.timber>=8?job('back-story','Choose a landing','Your supplies are ready.'):
    r.order?job('back-story','Replenish the landing order','The mill will set aside 4 flour and 8 timber. Wisp can help with the first 3 flour and 6 timber.'):chapter(s,'order');
  if(!s.taught)return chapter(s,r.reedbank?'forge':'reedbank');
  if(!s.second)return job('back-story','Ring the second bell','Fen is ready to run the foundry.');
  if(!r.survey&&!s.leader)return chapter(s,'survey');
  if(!s.tunnel)return job('back-story',s.leader?'Resume the tunnel search':s.found?'Investigate the new tunnel':'Run the first ore haul','Find the signal key beneath the towpath.');
  if(!s.power)return job('back-story','Protect Tess','Keep the machine running at the riverworks.');
  if(!s.third)return r.signal?job('back-story','Ring the third bell','The contact needs two ore.'):chapter(s,'signal');
  if(!s.car)return chapter(s,'departure');
  const k=nextOrder(s);
  if(k==='exchange')return job('episode-exchange',s.age.files[k]?'Resume · The first exchange':'Industry complete · Open Connection',
    'Sign the first exchange to open Age III. Your first berth and four dedications stay in force.');
  if(k)return chapter(s,k);
  const trip=nextTrip(s);
  if(trip){
    const {name,n,total,goal}=tripInfo(trip);
    return job('episode-'+trip,(s.age.files[trip]?'Resume · ':'')+titles[trip],name+' · '+n+'/'+total+' · '+goal);
  }
  return null;
}
export function pauseList(s){
  return Object.keys(s.age.files).filter(k=>Object.hasOwn(titles,k)&&k!==s.age.active&&available(s,k));
}
export function trailLabel(s,k){
  const b=s.board,{daily,weekly}=requestMatch(s,k);
  if(weekly)return daily?'Daily + weekly':'Weekly step';
  if(daily)return b.day.done.length?'Extra request':'Daily · pack lunch';
  return b.best[trailAge(s)+'-'+k]?'Repeat trail':'Unscored this age';
}
export function advice(s,minutes){
  const b=s.board,trail=b.run&&job('resume','Finish the trail',work[b.run.kind][0]+' · The same banks, weather and party await.'),
    dispatch=b.away&&job('return','Read the crew’s report','See what they brought back from the field.'),
    pinned=s.research.pinned&&job('rs-study-'+s.research.pinned,'Resume · '+studies[s.research.pinned].name,'Tess saved your work at the bench.'),
    marked=site(b)&&prizeAt(b).type!=='lunch'&&!b.run?.follow&&!b.away?.follow&&job('site',site(b)[1],'Decide whether to lead or send someone.'),
    routes=locations(s).filter(r=>r.known&&!r.done),
    started=routes.find(r=>s.atlas.log[r.page]),atlas=started||routes[0],
    visit=atlas&&job('at-site-'+atlas.page,(started?'Resume · ':atlas.returning?'Age II route · ':'Explore ')+atlas.place,started?'Nia kept the clues from your last visit.':'Nia has marked two approaches. Your crew can scout either bank.'),
    paused=pauseList(s).filter(k=>!s.age.results[k]),next=nextChapter(s);
  const p=activeProject(b),week=b.week,renew=!!b.built[p.id];
  const daily=b.day.offers.filter(k=>!b.day.done.includes(k));
  const swap=dailyExchange(s);
  if(swap&&!swap.used)daily.push(swap.from);
  const weekly=week.closed?[]:p.steps.map(t=>t.kind).filter(k=>!week.done.includes(k));
  const jobKind=daily.find(k=>requestMatch(s,k).weekly)||(!b.day.done.length&&daily[0])||weekly[0]||daily[0];
  const short=dispatch||trail||(!week.closed&&!weekly.length?
    job('weekly',renew?'Renew · Choose a service':'Choose a dedication',p.name+(renew?' · '+civicWeek(s).title+' · Keep your permanent bonus.':' · All contributions received.')):
    jobKind?job('ask-'+jobKind,work[jobKind][0],trailLabel(s,jobKind)+' · '+purposes(s,jobKind).join(' · ')):
    job('logs','Gather logs with Wisp','Free play · Four bends and home. Neighbors take any surplus.'));
  if(minutes===3)return short;
  if(minutes===10)return dispatch||trail||pinned||(started&&visit)||(paused.length&&chapter(s,paused[0]))||marked||visit||next||short;
  const regional=s.age.results.cPostbag&&branchProgress(s).ready[0];
  return next||(paused.length?chapter(s,paused[0]):null)||(regional&&chapter(s,regional))||marked||visit||pinned||short;
}
export function news(s){
  const items=[];
  for(const [k,p] of Object.entries(pairs)){
    const state=pairState(s,k);
    if(state.ready&&!state.choice)items.push(job('co-bond-'+k,p.name,p.ids.map(person).join(' and ')+' have a technique to choose.'));
  }
  if(s.car&&s.company.pupil&&s.company.pupil.stage!=='signed')
    items.push(job('co-teach','Fen’s lesson',s.company.pupil.stage==='try'?'Take Fen and '+person(s.company.pupil.mentor)+' out to repair a crossing.':'The next step at the teaching bench is ready.'));
  for(const id of register(s)){
    const c=career(s,id);
    if(c?.ready&&!c.branch)items.push(job('co-person-'+id,person(id)+' has a wish',c.line));
  }
  const invites=applicants(s);
  if(invites.length)items.push(job('co-list','At the guildhall',invites.slice(0,3).map(person).join(' · ')+(invites.length>3?' and '+(invites.length-3)+' more':'')+' · Available to recruit'));
  return items;
}
// One invitation, chosen from real accomplishments. Always optional.
export function invitation(s){
  const b=s.board;
  const note=(voice,id,title,line)=>({voice,...job(id,title,line)});
  if(!s.wheel)return note('mara','episode-mill','At the mill','“I can hold the wheel a little longer. Check the axle and the paddles. Tess will help us patch it.”');
  if(!s.orin)return note('nia','family','A free morning','“Mum promised me a trip to the river. We can still bake for Orin when we get back.”');
  if(!seats(s,'crewRiver').length)return note('tess','co-crew-crewRiver','Pick a crew','“Give us two seats. Take the same pair on two different jobs and see what we learn together.”');
  if(!s.landing&&!Object.keys(s.atlas.log).length)return note('nia','atlas','A ring in the cliff','“I saw a place to tie a boat above the roofs. How did the river ever reach that high?”');
  if(!s.research.known.length)return note('tess','research','A second turn','“Could the same water turn two spindles? Bring your drawing of the wheel. I’ll help with the tricky parts.”');
  if(s.landing&&!s.borough.square)return note('mara','borough','A place to meet','“The plan is only chalk. Let’s walk the green before we decide where the stalls go.”');
  if(s.car&&!s.company.pupil)return note('tess','co-teach','A teacher for Fen','“I can show Fen how to mark a moving shaft. Mara knows how to hear a fault. Who should teach the lesson?”');
  if(s.landing&&!b.routine&&crewIds(s).some(k=>seats(s,k).length>=2))
    return note('mara','routes','Familiar waters','“Bring back two loads in one trip. We can take the regular requests while you explore.”');
  return note('nia','chronicle','The town we remember','“Look. I saved the first page. Do you remember what the river sounded like that day?”');
}
