import {currentForge} from './river-notes.js?v=54';
// Look up permanent receipts, rather than estimating totals from playtime.
// Changing a display never erases an honor or changes a campaign decision.
import {projects} from './projects.js?v=34';
import {jobs,jobsText} from './company.js?v=55';

export const traditions={
  lantern:{name:'Blue lanterns',color:'#62cce2',jobs:['rescue','flour'],
    description:'Bring a relief crew. Escort a stranded party or send food ahead.',approach:'A relief crew goes by water.'},
  compass:{name:'The open atlas',color:'#8dd6af',jobs:['survey','timber'],
    description:'Send a surveyor or mark the way with wooden posts.',approach:'The scouts mark a second path.'},
  anvil:{name:'The shared forge',color:'#ed854d',jobs:['repair','ore'],
    description:'Send fitters to mend the damage or bring a salvaged part.',approach:'The fitters improvise a tool.'},
  table:{name:'The long table',color:'#f3c75e',jobs:['flour','timber'],
    description:'Offer a hot meal or build a gathering place for the guests.',approach:'The hosts bring both banks together.'}
};
export const isTradition=id=>typeof id==='string'&&Object.hasOwn(traditions,id);

function proofs(s,id){
  const r=s.age?.results||{},v=s.board?.service,b=s.board;
  const marks=[],add=(ok,label)=>{if(ok)marks.push(label)};
  const t=traditions[id];
  switch(id){
    case 'lantern':
      add(s.ending,s.ending==='keeper'?'Brought Pipkin home':'Lit the crossing');
      add(r.reedbank?.rescued>0||s.age?.riverNotes?.tow,'Pulled a crew from the water at Reedbank');
      add(s.life?.home==='bank','Opened the night landing');
      add(r.cStation?.dedication==='passage','Dedicated High Station to public passage');
      break;
    case 'compass':
      add(s.sign,'Read the station sign');
      add(r.survey,r.survey?.hamlet||s.age?.riverNotes?.hamlet?'Put Lowfern on the map':'Charted the road beyond the mill');
      add(r.departure?.stamp,'Gave Nia’s drawing a place on the timetable');
      add(s.life?.family?.atlas,'Passed on a field lesson to Nia');
      break;
    case 'anvil':
      add(s.machine,s.machine==='saw'?'Fitted the saw':'Fitted the winch');
      add(s.taught,'Taught Fen at the forge');
      add(currentForge(s)?.masterwork,'Cast a masterwork');
      add(r.apprentice,'Certified Jo');
      add(s.company?.pupil?.stage==='signed','Fen signed an independent report');
      break;
    case 'table':
      add(s.orin,'Shared the first loaves with Orin');
      add(s.life?.home,'Made a home for Nell’s family');
      add(s.life?.family?.bank==='bread','Walked the bread round with Nia');
      add(s.life?.river||s.life?.rail,'Signed a supply agreement');
      add(r.exchange,'Welcomed the first regional exchange');
      break;
  }
  for(const p of projects){
    const c=p.choices.find(c=>c.id===b?.built?.[p.id]);
    if(c&&(id==='lantern'?c.bonus==='rescue':id==='compass'?c.bonus==='survey':
      id==='anvil'?['ore','repair'].includes(c.bonus):['flour','timber'].includes(c.bonus)))marks.push(c.name);
  }
  for(const k of jobs)if(v?.rounds?.marks?.[id]&(1<<jobs.indexOf(k)))marks.push('Service · '+jobsText[k]);
  return marks;
}
export function honors(s){
  return Object.entries(traditions).map(([id,t])=>{
    const marks=proofs(s,id);
    return {id,...t,marks,earned:marks.length>=2};
  });
}
export function hallTradition(s){
  const id=s.board?.service?.banner;
  return isTradition(id)&&proofs(s,id).length>=2?{id,...traditions[id]}:null;
}
export function showColors(s,id){
  const v=s.board?.service;
  if(!v||s.board.run||s.board.away||!isTradition(id)||proofs(s,id).length<2)return false;
  if(v.banner===id)delete v.banner;
  else v.banner=id;
  return true;
}
