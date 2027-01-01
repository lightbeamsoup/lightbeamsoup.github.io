// One read model for the roster, chapter banners, duty desk and report.
// A forecast is never a receipt. Only confirmed work is dated in the ledger.
import {heldSupport,schoolQuestion} from './mandates.js?v=54';
import {busy,seats,crewName,person,jobsText} from './company.js?v=54';
import {houseIds} from './guild-charters.js?v=51';
import {chapterSquads,chapterOf,houseName} from './guild-command.js?v=54';
import {duties,instruction,operations,enabledPosts,restFor} from './operations.js?v=54';
import {servicePlan,serviceTitle} from './service.js?v=54';
import {standingRows} from './board.js?v=54';
import {openDiscovery} from './service-discoveries.js?v=54';

const labels={working:'Working',available:'Available',waiting:'Waiting',decision:'Decision',done:'Completed',routine:'Routine'};
export const badge=(state,detail)=>({state,label:labels[state],detail});
export function dutyBoard(s){
  const posts=enabledPosts(s),ready=s.board?.day&&s.board?.week;
  const field=ready?servicePlan(s,[],'field').active:[];
  const story=ready&&posts.length?servicePlan(s,[],'chapter').active:[];
  const tasks=houseIds(s).map(h=>field.find(t=>t.house===h)||story.find(t=>t.house===h&&t.type==='school')).filter(Boolean);
  return {posts,tasks,field,orders:ready?standingRows(s):[]};
}
const forecast=t=>(t.type==='school'?'New story':'Next return')+' · '+t.title;
export function squadStatus(s,team,board=dutyBoard(s)){
  const group=seats(s,team),on=board.posts.includes(chapterOf(s,team)),role=instruction(s,team);
  if(busy(s,team))return badge('working','In the field · unavailable for chapter work');
  if(group.length<2)return badge('waiting','Seat at least two travelers');
  const order=board.orders.find(o=>o.crew===team&&o.state==='working');
  const task=board.tasks.find(t=>t.team===team);
  if(order)return badge('working','Standing order · '+order.line);
  if(task)return badge('working',forecast(task));
  const service=board.field.find(t=>!t.team&&group.includes(t.member));
  const post=on&&role==='reserve'?'Reserve · ':'';
  if(service)return badge('working',post+person(service.member)+' · '+service.title+' (individual)');
  if(on&&!s.company?.enlisted?.length)return badge('waiting','Welcome a recruit to start guild service');
  if(on&&role!=='reserve')return badge('routine',duties[role][0]+' · '+(role==='training'?'Class priority':'On rotation for matching work'));
  const next=board.orders.find(o=>o.hero===team);
  return next?badge(next.state,post+next.line):badge('available',post+'Ready for dispatch or relief');
}
export function chapterStatus(s,house,board=dutyBoard(s)){
  const teams=chapterSquads(s,house),enabled=board.posts.includes(house);
  if(!enabled)return badge('available','Operations off · choose a duty');
  const next=board.tasks.find(t=>t.house===house);
  if(next)return badge('working',forecast(next));
  const role=duties[operations(s).posts[house]][0];
  if(!s.company?.enlisted?.length)return badge('waiting','Welcome a recruit to begin guild service');
  if(!teams.some(c=>seats(s,c).length>=2))return badge('waiting',role+' · needs a staffed squad');
  if(!teams.some(c=>seats(s,c).length>=2&&!busy(s,c)&&instruction(s,c)!=='reserve'))
    return badge('waiting',role+' · squads away or in reserve');
  return badge('routine',role+' · on watch until matching work opens');
}
export const receiptLine=r=>crewName(r.team)+' · '+(r.key==='op-stock'?'+1 '+r.kind:
  serviceTitle(r.key)+(r.key.startsWith('op-')?' · '+jobsText[r.kind]:''))+' · '+r.day;
export function preparations(s){
  const ops=operations(s),lines=heldSupport(s).filter(a=>!['survey','flour'].includes(a.kind)).map(a=>jobsText[a.kind]+' · '+a.title+' ready when you lead');
  if(ops?.rest&&restFor(s,ops.rest))lines.push(jobsText[ops.rest]+' · shelter ready when you lead');
  if(ops?.notes)lines.push(jobsText[ops.notes]+' · notes for a Wisp send below 85%');
  return lines;
}
export function operationsSummary(s,board){
  const ids=houseIds(s),ops=operations(s),enabled=enabledPosts(s).length>0,decisions=[],completed=[];
  for(const id of ids){
    const r=ops?.last[id];
    if(r&&r.key!=='op-watch')completed.push(houseName(s,id)+' · '+receiptLine(r));
  }
  if(schoolQuestion(s))decisions.push({id:'watches',title:'A stop for the school boat',detail:'The class sent a letter. Choose where the children meet the pilot.'});
  if(!enabled)return {title:'Chapter operations',detail:'Choose duties in the Guildhall',decisions,completed,enabled};
  const lead=openDiscovery(s);
  if(lead&&!lead.quiet)decisions.push({id:'discoveries',title:lead.title,detail:lead.notice});
  board??=dutyBoard(s);
  const title='Operations · '+board.posts.length+'/'+ids.length+' on duty';
  const detail=preparations(s).join(' · ')||board.tasks.map(t=>t.title).join(' / ')||'On watch · review squads and standing orders';
  return {title,detail,decisions,completed,enabled};
}
