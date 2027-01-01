// The watch can run before the desk updates the board. Project its exact
// requests without rolling a second board or granting a standing receipt.
import {standingOrders,standingReceipt,standingQueue,heldStanding} from './standing.js?v=55';
import {homeCalendar} from './clock.js';
import {dailyKind} from './civic-week.js?v=55';
import {reliefCrew} from './guild-command.js?v=55';
import {crewName,canWork,jobsText} from './company.js?v=55';

export function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
export function dailyBoard(s,day){
  const b=s.board;
  if(!b.day||day>b.day.since&&b.day.done.length){
    const roll=mix(Math.floor(Date.parse(day)/86400000)+s.seed);
    const offers=[roll&1?'repair':'flour',roll&2?'survey':'rescue',s.hauled&&roll&4?'ore':'timber'];
    return {since:day,offers,done:[]};
  }
  return b.day;
}
export const charted=(s,k)=>[1,2,3,4].some(n=>s.board.best[n+'-'+k]>=4);
export const mapped=(s,k)=>s.landing&&charted(s,k);
export function standingRows(s,orders=standingOrders(s),away=[],day=null){
  const b=s.board,d=b.day,receipt=standingReceipt(s);
  const v=b.service?.mandates;
  const reserved=v?.day&&v.day>=(day||homeCalendar(s.almanac?.zone).day)?v.used:[];
  if(reserved?.length)away=[...away,...reserved];
  let winner=false;
  return standingQueue(s,orders).map(o=>{
    const {hero,kind}=o,target=dailyKind(s,kind);
    const crew=o.parked?hero:reliefCrew(s,hero,kind,away)||hero;
    const row=(state,line)=>({...o,crew,state,line});
    if(o.parked)return row('waiting','No chapter slot. Move a squad, cancel an order or change priority.');
    if(receipt?.hero===hero&&receipt.kind===kind)return row('done',crewName(receipt.crew)+' covered '+jobsText[receipt.request]+'.');
    if(receipt)return row('waiting','Next daily board.');
    if(heldStanding(s))return row('waiting','Saved route already covered. Resumes next board.');
    if(!mapped(s,kind))return row('waiting','Chart this route and reopen the landing.');
    if(reserved?.includes(crew))return row('waiting','Already on the chapter watch. Free again next home day.');
    if(!canWork(s,crew)||away.includes(crew))return row('waiting','Needs two seated members and a free squad.');
    if(d?.done.includes(target))return row('waiting','Request already covered.');
    if([b.run,b.away].some(t=>t&&dailyKind(s,t.kind)===target))return row('waiting','A party is already on this job.');
    const cover=crew!==hero?crewName(crew)+' can cover. ':'';
    if(!d?.offers.includes(target))return row('waiting',cover+'No matching request yet.');
    if(winner)return row('waiting','Another matching order has priority.');
    winner=true;
    return row('working',cover+'Ready for '+jobsText[target]+'.');
  });
}
