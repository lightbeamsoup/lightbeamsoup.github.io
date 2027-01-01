import {isAssignment,projectFor,industryTitle,projects} from './industry.js?v=54';
import {tripInfo,regions,freeRun} from './connection.js?v=58';

// A single record per project. Keep replay progress apart from the signed
// report, so a keepsake can never leak into regional decision history.
const pieces=[
  ['Mill gear','Tess hangs the first true gear above the double drive.'],
  ['Apprentice slate','Jo leaves a clean slate on the windowsill for the next class.'],
  ['Mountain signal','Pip turns a signal lamp toward the high pass every evening.'],
  ['Two-town ticket','Two station hands punch opposite ends of the same ticket.'],
  ['Quay gangplank','The visitors carve their towns into the new gangplank.'],
  ['Brake wheel','The children turn the little red wheel on their way to school.'],
  ['Signal mast','A light on the roof repeats greetings from across the valley.'],
  ['Chapter seal','The second desk sends a copy of its seal back to Bellwater.'],
  ['Station clock','Orin sets the workshop clock by the first train from High Station.']
];
export function keepsakeIndex(id){
  if(!id||id===freeRun)return -1;
  if(isAssignment(id))return projectFor(id);
  const trip=tripInfo(id);
  return trip?4+trip.project:-1;
}
export function readKeepsakes(age){
  return pieces.map((_,i)=>{
    const id=age?.keepsakes?.[i];
    return typeof id==='string'&&age.results?.[id]&&keepsakeIndex(id)===i?id:null;
  });
}
export function keepWork(s,id){
  const i=keepsakeIndex(id);
  if(i<0||!s.age.results[id])return;
  const kept=readKeepsakes(s.age);
  if(kept[i])return;
  kept[i]=id;
  s.age.keepsakes=kept;
  return pieces[i][0];
}
export function worksKeepsakes(s){
  const kept=readKeepsakes(s.age);
  return pieces.map(([name,line],id)=>{
    const age=id<4?2:3;
    const project=age===2?projects[id].name:regions[id-4][0];
    const source=kept[id]&&(industryTitle(kept[id])||tripInfo(kept[id]).title);
    return {id,age,name,earned:!!source,source:source||project,
      detail:source?line:'Use a technique or major load and finish an outing in “'+project+'”. Free replays count.'};
  });
}
