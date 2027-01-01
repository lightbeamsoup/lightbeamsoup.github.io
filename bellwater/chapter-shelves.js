// A view of the existing receipts and checkpoints. A saved replay can be
// resumed from Chapters, but signing it never makes an older age unfinished.
import {skyMilestones} from './sky-stories.js?v=55';
import {available,titles} from './chapters.js?v=57';
import {currentAge,episodeAge,replayGroups} from './guild-library.js?v=57';
import {riverChapters,standaloneProgress} from './chapter-log.js?v=57';
import {campaignStep} from './guidance.js?v=57';
import {projects} from './industry.js?v=54';
import {branches,branchIds,freeRun,regions,connectionIds,tripInfo} from './connection.js?v=57';

const river=[
  ['The river wakes','Repair the mill, recruit Orin and restore the first bell.'],
  ['The far bank','Fit the gears, build a landing and bring Lysa home.'],
  ['The second bell','Teach Fen at the foundry, then ring the second bell.'],
  ['The missing road','Ring the second bell and survey the towpath with Pip.'],
  ['The first departure','Explore the tunnel, restore power, ring the third bell and ride the train.']
];

function milestones(s,age){
  if(age===4)return skyMilestones(s);
  if(age===1){
    const complete=riverChapters(s);
    return river.map(([name,goal],i)=>({name,goal,done:complete[i]}));
  }
  const section=(name,ids,goal)=>{
    const count=ids.filter(id=>s.age.results[id]).length;
    const next=ids.find(id=>!s.age.results[id]);
    return {name,goal,count,total:ids.length,done:!next,next:titles[next]};
  };
  // The exchange is a bridge into the next age. The traveling bell already closed Industry.
  if(age===2)return projects.map(p=>section(p.name,[p.bell,...p.ids.filter(id=>id!=='exchange')]));
  return regions.map(([name,goal],i)=>section(name,connectionIds.filter(id=>tripInfo(id).project===i),goal));
}

export function chapterShelves(s,encounters=standaloneProgress(s)){
  const age=currentAge(s),progress=milestones(s,age);
  const step=campaignStep(s);
  const fight=!s.age.legacy&&(s.orin&&!s.ending?'belfry':s.tunnel&&!s.power?'generator':null);
  const next=fight||(step?.id.startsWith('episode-')?step.id.slice(8):null);
  const saved=[],optional=[],earlier=[],practice=[];
  for(const id of [...Object.keys(encounters),...Object.keys(titles)]){
    if(id===next)continue;
    const battle=encounters[id];
    if(!battle&&!available(s,id))continue;
    const done=battle?battle.done:!!s.age.results[id]&&id!==freeRun;
    const paused=battle?battle.paused:!!s.age.files[id];
    const from=episodeAge(id);
    if(from>age||done&&!paused)continue;
    const item={id,age:from,done,battle};
    if(paused)saved.push(item);
    else if(battle?.practice)practice.push(item);
    // Unstarted branch work and the recurring ridge trip live on the map.
    else if(id!==freeRun&&!branchIds.includes(id))(from===age?optional:earlier).push(item);
  }
  return {age,progress,step,next,fight:fight?encounters[fight]:null,saved,optional,earlier,practice};
}

export function archiveShelves(s,period,branch){
  const groups=replayGroups(s);
  const ages=Array.from({length:currentAge(s)},(_,i)=>i+1).map(age=>{
    const projects=groups.filter(group=>group.age===age);
    const entries=projects.flatMap(group=>group.entries);
    return {age,projects,count:age===4?s.ascent.done.length:entries.length,paused:entries.filter(e=>e.paused).length};
  });
  const target=branches[branch]?.name;
  const selected=ages.find(a=>a.age===period)||ages.find(a=>a.projects.some(g=>g.name===target))||
    ages.findLast(a=>a.paused)||ages.findLast(a=>a.count)||ages.at(-1);
  return {ages,selected,target:selected.projects.some(g=>g.name===target)?target:null};
}
