import {nextRenewal} from './civic-week.js?v=54';
import {openCall,roundHistory} from './rounds.js?v=54';
import {openDiscovery,completedFinds} from './service-discoveries.js?v=54';
import {activityAge} from './guild-library.js?v=54';
import {freeRun,tripInfo} from './connection.js?v=54';
import {activities,storyAction} from './activities.js?v=54';
import {activityTargets} from './activity-credit.js?v=54';
import {readGoalPins,readActivityLeaders} from './goal-pins.js?v=54';
import {nextProject,leaders,nameOf} from './board.js?v=54';
import {sites,prizeAt,site} from './field-sites.js?v=54';
import {bestTraining,canPlan} from './training-trips.js?v=54';
import {projects} from './projects.js?v=34';
import {groups,plans} from './borough.js?v=54';
import {peoples} from './neighbors.js?v=54';
import {councils,offers} from './settlement.js?v=38';
import {titles} from './chapters.js?v=54';
import {familyView} from './family.js?v=25';
import {pages} from './atlas.js?v=28';
import {studies} from './research.js?v=54';
import {people,pairs,isCrew} from './company.js?v=54';

export const areas={all:'All areas',guild:'Guild',training:'Training',town:'Town',exploration:'Exploration',workshop:'Workshop',
  family:'Family',trade:'Trade',region:'Regional routes',requests:'Daily & weekly'};
export const kinds={resume:'Resume',new:'New',ready:'Ready',repeat:'Repeat'};

function categories(id){
  if(id==='rounds')return ['exploration','guild','town'];
  if(id.startsWith('episode-')){
    const trip=tripInfo(id.slice(8));
    if(trip?.branch!=null){
      const themes=[['trade','town'],['exploration','workshop'],['family','guild'],['exploration','guild']];
      return [...themes[trip.branch],'region'];
    }
  }
  if(id==='bo-valleyVote'||id==='bo-quayVote')return ['town','guild'];
  if(id==='bo-floor')return ['town','workshop'];
  if(id.startsWith('scene-'))return ['family','town'];
  if(id==='co-teach')return ['guild','family'];
  if(id.startsWith('co-')||id==='guild')return ['guild'];
  if(id.startsWith('bo-talk-')||id.startsWith('port-')||id==='episode-exchange')return ['trade','town'];
  if(id.startsWith('rs-')||id==='inventions'||id.startsWith('episode-copy'))return ['workshop'];
  if(id==='weekly'||id==='daily')return ['requests','town'];
  if(id==='episode-order')return ['town','workshop'];
  if(id.startsWith('episode-job')||id.startsWith('ask-')||['wisp','site','resume','return','discoveries'].includes(id))
    return ['exploration','guild'];
  if(id.startsWith('at-site-')||id.startsWith('episode-')||id==='chapters'||id==='archive')return ['exploration'];
  return ['town'];
}

// A pin names the undertaking, not its current button. Preserve identity
// across a saved trip or draft, without following a different prize or replay.
export function activityKey(s,id){
  const b=s.board;
  if(id==='rounds')return 'call-'+openCall(s)?.id;
  if(id==='discoveries')return 'discover-'+openDiscovery(s)?.id;
  if(id==='archive')return 'chapters';
  if(id==='weekly'){
    if(b.week.closed)return nextProject(s)?'project-'+nextProject(s).id:'renew-'+nextRenewal(s)?.id;
    return (b.built[b.week.id]?'renew-':'project-')+b.week.id;
  }
  if(id==='bo-floor'&&s.borough.shift)return 'bo-pipe';
  if(id==='bo-sites')return 'bo-group-'+plans[s.borough.draft].key;
  if(id==='council')return 'vote-'+councils(s).find(c=>!s.life[c.id])?.id;
  if(id.startsWith('bo-talk-')&&s.borough.accords[id.slice(8)])return 'freight-'+id.slice(8);
  if(id==='episode-'+freeRun)return id; // A fresh load may be pinned through every return.
  if(id.startsWith('episode-')&&s.age.results[id.slice(8)])return 'replay-'+id.slice(8);
  if(id==='celebrate'&&s.almanac.answered)return 'festival-replay';
  const trip=id==='resume'?b.run:id==='return'?b.away:null;
  if(id==='site'||trip?.follow)return 'site-'+b.lead+'-'+prizeAt(b).type;
  // A player can also lead the same trail after sending a crew. The
  // original bookmark stays with the dispatch, this run can be pinned too.
  if(id==='resume'&&trip&&b.away?.kind===trip.kind&&!b.away.follow)return 'run-'+trip.seed;
  if(trip)return 'ask-'+trip.kind;
  return id;
}

// Receipts give finished pins their original names. Temporary conditions
// (e.g. an unaffordable invention) must never be treated as completion.
function archived(s,key){
  const b=s.board,r=s.age.results;
  const [group,id,detail,extra]=key.split('-');
  if(extra!==undefined||detail!==undefined&&!['site','at','rs','bo','co'].includes(group))return;
  function entry(title,done=true){
    if(typeof title==='string'&&title)return {key,title,pinned:true,kind:done?'finished':'waiting',targets:[],areas:[]};
  }
  if(group==='call')return entry(roundHistory(s).find(t=>t.id===id&&(t.passed||t.answer))?.title);
  if(group==='discover')return entry(completedFinds(s).find(d=>d.id===id)?.title);
  if(group==='episode'&&Object.hasOwn(titles,id))return entry(titles[id],id!==freeRun&&!!r[id]);
  if(group==='replay'&&Object.hasOwn(titles,id))return entry('Replay · '+titles[id],false);
  if(group==='project'||group==='renew'){
    const p=projects.find(p=>p.id===id);
    return entry(p?.name,group==='project'?!!b.built[id]:b.week.id===id&&b.week.closed);
  }
  if(group==='site'&&Array.isArray(sites[id])&&['tool','pattern','lunch'].includes(detail)){
    const tool=sites[id][3];
    return entry(sites[id][1],detail==='tool'?b.tools.includes(tool):detail==='pattern'?b.patterns.includes(tool):false);
  }
  if(group==='vote')return entry(councils(s).find(c=>c.id===id)?.name,!!s.life[id]);
  if(group==='scene')return entry(familyView(s).scenes.find(c=>c.id===id)?.title,!!s.life.family[id]);
  if(group==='port')return entry(offers(s).find(c=>c.key===id)?.title,!!s.life[id]);
  if(group==='at'&&id==='site')return entry(pages[detail]?.title,s.atlas.log[detail]?.choice!=null);
  if(group==='rs'&&id==='study')return entry(studies[detail]?.name,s.research.known.includes(detail));
  if(group==='bo'&&id==='group'&&Object.hasOwn(groups,detail))return entry(groups[detail],!!s.borough[detail]);
  if(group==='bo'&&id==='talk')return entry(peoples[detail]?.name,!!s.borough.accords[detail]);
  if(group==='co'&&id==='person'&&Object.hasOwn(people,detail))return entry(people[detail].name+'’s wish',!!s.company.paths[detail]);
  if(group==='co'&&id==='bond')return entry(pairs[detail]?.name,!!s.company.pairing[detail]);
  if(key==='bo-quayVote')return entry('Quay vote',!!s.borough.quayVote);
  if(key==='bo-valleyVote')return entry('Valley vote',!!s.borough.valleyVote);
  if(key==='bo-pipe')return entry('Second pipe',s.borough.pipe);
  if(key==='bo-floor')return entry('Workshop vote',!!s.borough.shift);
  if(key==='co-teach')return entry('Fen’s lesson',s.company.pupil?.stage==='signed');
  if(key==='celebrate')return entry('The Answering Bell',s.almanac.answered);
  if(key==='guild')return entry('Choose a specialty',false);
  if(key==='inventions')return entry('Build a rare tool',false);
  if(key==='co-list')return entry('Recruitment',false);
}

// A card always describes one party. Opening the briefing carries that
// party forward. In-flight work must keep its original seats.
function fieldPlan(s,id,key,free,preferred){
  const b=s.board;
  const trip=id==='resume'?b.run:id==='return'?b.away:null;
  if(trip)return {party:trip.hero,targets:activityTargets(s,id)};
  const follow=id==='site';
  const kind=follow?site(b)[0]:id.startsWith('ask-')?id.slice(4):null;
  if(!kind)return {targets:activityTargets(s,id)};
  const saved=b.activityLeaders?.[key];
  const locked=saved&&!free.includes(saved);
  const chosen=free.includes(preferred)?preferred:!locked?saved:null;
  const possible=canPlan(s,kind,follow);
  const best=!chosen&&bestTraining(s,free,kind,follow);
  const party=chosen||best?.hero;
  const targets=best?.targets||activityTargets(s,id,possible?party:null);
  const note=locked?nameOf(saved)+' unavailable. ':preferred&&saved&&preferred!==saved?'Pinned with '+nameOf(saved)+'. ':'';
  return {party,targets,note};
}

// Only known live rows can supply actions. Completed pins are read-only.
export function activityPlan(s,training=false,preferred=''){
  const {run,away,activityPins}=s.board;
  const free=leaders(s).sort((a,b)=>Number(isCrew(b))-Number(isCrew(a)));
  const parties=[...new Set([...free,run?.hero,away?.hero])].filter(id=>id&&id!=='patrol');
  if(!parties.includes(preferred))preferred='';
  // Once the crew returns, merge the two bookmarks back into one trail.
  const pins=[...new Set(readGoalPins(activityPins).map(key=>
    run&&!run.follow&&key==='run-'+run.seed?activityKey(s,'resume'):key))];
  const story=storyAction(s);
  story.targets=activityTargets(s,story.id);
  const rows=activities(s,training).map(a=>{
    const key=activityKey(s,a.id);
    const field=fieldPlan(s,a.id,key,free,preferred);
    const {targets,party}=field,areas=categories(a.id);
    if(a.id==='weekly'&&projects.some(p=>p.age===3&&key.endsWith('-'+p.id)))areas.push('region');
    const fixed=a.id==='return'||a.id==='resume';
    if(targets.some(t=>t.training)&&(!preferred||party===preferred)&&
       (fixed||free.includes(party)))areas.push('training');
    if(!areas.includes('requests')&&targets.some(t=>t.request))areas.push('requests');
    return {...a,key,areas,age:a.id==='rounds'?openCall(s).age:a.id==='discoveries'?openDiscovery(s).age:activityAge(a.id),...field,pinned:pins.includes(key)};
  });
  const index=new Map(rows.map(a=>[a.key,a]));
  const pinned=pins.map(key=>index.get(key)||archived(s,key)).filter(Boolean);
  return {rows,pinned,story,parties,preferred};
}
export function toggleActivity(s,key,plan,leader){
  const pins=plan.pinned.map(row=>row.key);
  const row=plan.rows.find(a=>a.key===key);
  if(pins.includes(key))s.board.activityPins=pins.filter(id=>id!==key);
  else if(row)s.board.activityPins=[key,...pins];
  else return false;
  const booked={...s.board.activityLeaders,[key]:leader||row?.party};
  s.board.activityLeaders=readActivityLeaders(booked,s.board.activityPins);
  return true;
}
export function selectActivities(rows,{area='all',kind='all',age='all',pinned=false,multi=false}={}){
  return rows.filter(a=>(age==='all'||String(a.age)===age)&&(area==='all'||a.areas.includes(area))&&(kind==='all'||a.kind===kind)&&
    (!multi||a.targets.length>=2)&&(!pinned||a.pinned))
    .sort((a,b)=>b.targets.length-a.targets.length);
}
