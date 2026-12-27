import {titles,available} from './chapters.js?v=17';
import {nextOrder} from './industry.js?v=17';
import {crewIds,seats,applicants,career,pairs,pairState,person,register} from './company.js?v=17';
import {locations} from './atlas.js?v=12';
import {studies} from './research.js?v=12';
import {site,activeProject,purposes,work} from './board.js?v=17';
import {familyView} from './family.js';

const job=(id,title,line)=>({id,title,line});
const chapter=(s,k)=>job('episode-'+k,(s.age.files[k]?'Resume · ':'')+titles[k],
  s.age.files[k]?'Your party, supplies and place are saved.':'You can return to town between decisions.');
export function nextChapter(s){
  const r=s.age.results;
  if(s.age.active)return job('back-story','Resume · '+titles[s.age.active],'Return to the chapter already in progress.');
  if(s.age.legacy)return job('back-story','Welcome back','Choose which town to continue.');
  if(!s.wheel)return chapter(s,'mill');
  if(!s.orin)return job('back-story','Bring Orin the first loaves','Bake at the mill to recruit the ferryman.');
  if(!s.ending)return job('back-story','Sail to the Drowned Belfry','Find the keeper’s name on the way in.');
  if(!s.machine)return job('back-story','Fit the first gears','Tess can put the saw or the winch to work.');
  if(!s.landing)return s.flour>=4&&s.timber>=8?job('back-story','Choose a landing','Your supplies are ready.'):chapter(s,'order');
  if(!s.taught)return chapter(s,r.reedbank?'forge':'reedbank');
  if(!s.second)return job('back-story','Ring the second bell','Fen is ready to run the foundry.');
  if(!r.survey&&!s.leader)return chapter(s,'survey');
  if(!s.tunnel)return job('back-story',s.found?'Investigate the new tunnel':'Run the first ore haul','See what lies beneath the towpath.');
  if(!s.power)return job('back-story','Protect Tess','Keep the machine running at the riverworks.');
  if(!s.third)return r.signal?job('back-story','Ring the third bell','The contact needs two ore.'):chapter(s,'signal');
  if(!s.car)return chapter(s,'departure');
  const k=nextOrder(s);
  if(k)return chapter(s,k);
  return null;
}
export function pauseList(s){
  return Object.keys(s.age.files).filter(k=>Object.hasOwn(titles,k)&&k!==s.age.active&&available(s,k));
}
export function advice(s,minutes){
  const b=s.board,trail=b.run&&job('resume','Finish the trail',work[b.run.kind][0]+' · The same banks, weather and party await.'),
    dispatch=b.away&&job('return','Read the crew’s report','See what they brought back from the field.'),
    pinned=s.research.pinned&&job('rs-study-'+s.research.pinned,'Resume · '+studies[s.research.pinned].name,'Tess saved your work at the bench.'),
    marked=site(b)&&!b.run?.follow&&!b.away?.follow&&job('site',site(b)[1],'Decide whether to lead or send someone.'),
    atlas=locations(s).find(r=>r.known&&!r.done),
    visit=atlas&&job('at-site-'+atlas.page,(atlas.returning?'Return to ':'Explore ')+atlas.place,'Nia has marked two approaches. Your crew can scout either bank.'),
    paused=pauseList(s),next=nextChapter(s);
  const jobKind=b.day.offers.filter(k=>!b.day.done.includes(k)).sort((a,c)=>purposes(s,c).length-purposes(s,a).length)[0];
  const short=dispatch||trail||(!b.week.closed&&activeProject(b).steps.length===b.week.done.length?
    job('weekly','Choose a dedication','Your project has all its contributions.'):
    jobKind?job('ask-'+jobKind,work[jobKind][0],purposes(s,jobKind).join(' · ')):
    job('logs','Gather logs with Wisp','Four bends and home. Neighbors take any surplus.'));
  if(minutes===3)return short;
  if(minutes===10)return trail||pinned||marked||visit||dispatch||(paused.length?chapter(s,paused[0]):next)||short;
  return next||(paused.length?chapter(s,paused[0]):null)||marked||visit||pinned||short;
}
export function news(s){
  const items=[];
  const family=familyView(s).scenes.find(c=>!c.selected);
  if(family)items.push(job('family',family.title,'A new family story at home.'));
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
