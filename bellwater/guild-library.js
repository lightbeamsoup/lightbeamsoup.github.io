// Age is the origin of a story or tool. Recurring work belongs to the
// whole town. Completed outings are derived from first reports, never copied.
import {available,titles} from './chapters.js?v=42';
import {route,projects} from './industry.js?v=30';
import {branches,regions,connected,connectionIds,tripInfo,stormWon} from './connection.js?v=42';
import {jobs} from './assignments.js?v=38';
import {relics,blueprint} from './equipment.js';
import {routes} from './atlas.js?v=28';
import {studies} from './research.js?v=38';
import {standaloneProgress} from './chapter-log.js?v=42';

export {ageNames,ageTitles,currentAge,ageLabel} from './campaign-age.js?v=32';
const patterns=Object.keys(relics).map(key=>[blueprint(key),relics[key][2]]);
export function episodeAge(id){
  const origin=patterns.find(([lesson])=>lesson===id)?.[1]||id;
  return connected(origin)?3:route.includes(origin)?2:1;
}
export function activityAge(id){
  if(id.startsWith('episode-'))return episodeAge(id.slice(8));
  if(id.startsWith('rs-study-'))return studies[id.slice(9)]?.age||0;
  if(id.startsWith('at-site-'))return routes.some(r=>r.again===id.slice(8))?2:1;
  if(id.startsWith('scene-'))return ['scene-atlas','scene-lesson'].includes(id)?2:1;
  if(['co-teach','bo-group-depot','bo-floor'].includes(id))return 2;
  if(id==='bo-valleyVote')return 3;
  if(id==='celebrate'||id==='bo-quayVote')return 1;
  return 0;
}
export function crossingStatus(s){
  const ids=Object.keys(jobs),done=ids.filter(k=>s.age.results[k]).length;
  return {done:done*2,total:ids.length*2,active:ids.some(id=>s.age.files?.[id]||!s.age.results[id]&&available(s,id))};
}
const river=['mill','belfry','order','reedbank','forge','survey','generator','signal','departure'];
const names={belfry:'The Drowned Belfry',generator:'Riverworks'};
export function replayGroups(s,encounters=standaloneProgress(s)){
  const r=s.age.results,groups=[];
  const group=(age,name,ids)=>{
    const entries=[];
    for(const id of ids){
      const fight=encounters[id];
      if(fight?!fight.done:!r[id]||!available(s,id))continue;
      const paused=!!(fight?fight.paused:s.age.files?.[id]);
      const reward=jobs[id]?r[id].watchStar||r[id].night?'★ Night watch':'Try Night watch':
        id==='convoy'?r[id].windStar||r[id].crosswind?'★ Crosswind':'Try Crosswind':
        ['cPosts','cBrassWarden'].includes(id)?stormWon(s,id)?'★ Storm':'Try Storm':'';
      entries.push({id,title:names[id]||titles[id],paused,reward,line:fight?.detail||r[id]?.summary||''});
    }
    if(entries.length)groups.push({age,name,entries});
  };
  group(1,'Guild crossings',Object.keys(jobs));
  group(1,'The three bells',river);
  for(const p of projects)group(2,p.name,[p.bell,...p.ids]);
  for(const n of [1,2])group(n,'Workshop patterns',patterns.map(([id])=>id).filter(id=>episodeAge(id)===n));
  for(const [i,[name]] of regions.entries())group(3,name,connectionIds.filter(id=>tripInfo(id).project===i));
  for(const b of branches)group(3,b.name,b.ids);
  return groups;
}
