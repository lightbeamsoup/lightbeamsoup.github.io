// Forecast the service decisions for today's roster and requests. An outing
// briefing can refine this by removing the travelers and crediting the job.
import {servicePlanner,serviceTitle} from './service.js?v=55';
import {homePlanner,nextStanding} from './board.js?v=55';
import {busy,canWork,person,jobsText,crewName} from './company.js?v=55';
import {currentAge} from './campaign-age.js?v=55';
import {openDiscovery} from './service-discoveries.js?v=55';

const kinds={field:'Wisp or Atlas',chapter:'New story',order:'Standing order'};
const memberLine=t=>person(t.member)+' · '+jobsText[t.kind];
const label=t=>t.type==='step'?'Weekly step · '+jobsText[t.kind]:t.type==='daily'?'Daily · '+t.title:t.title;
const helpers=task=>task.candidates.filter((t,i,all)=>all.findIndex(c=>c.member===t.member)===i);

function waiting(s,key,now){
  const [type,id]=key.split('-');
  if(!s.company.enlisted.length)return 'Welcome a recruit to begin guild service.';
  if(type==='school'&&busy(s,id))return person(id)+' is away. Keep pupil and teacher home when you finish new story work.';
  if(type==='discovery'&&openDiscovery(s))return 'Finish the open investigation in Guild discoveries first.';
  // See who would match on their return, using their real practice records.
  const town={...s,board:{...s.board,run:null,away:null}};
  const match=servicePlanner(town,[],'chapter',now)().options.find(t=>t.key===key);
  if(match)return 'Away · '+helpers(match).map(t=>person(t.member)).join(', ')+'. Keep a qualified member home on your next trip.';
  if(type==='school')return 'A teacher needs practice in a skill '+person(id)+' has yet to learn.';
  if(type==='workshop')return 'The workshop needs an unbuilt tool with a proven study and its Atlas parts.';
  return 'No match for the current work. The guild will check again on the next return.';
}

export function pinPreview(s,now=Date.now()){
  const pin=s.board.service.pin,capacity=Math.min(3,currentAge(s));
  const order=nextStanding(s),assigned=order&&!order.parked&&order.crew,plans={};
  const crew=assigned&&canWork(s,assigned)?assigned:null;
  const sources=crew?['field','chapter','order']:['field','chapter'];
  function plan(source){
    if(!plans[source]){
      const allocate=source==='order'&&crew?homePlanner(s,order.kind,crew,source,now):
        servicePlanner(s,[],source,now);
      plans[source]={allocate,current:allocate(),plain:pin?allocate(null):null};
    }
    return plans[source];
  }
  function compare(key){
    const pinned=key===pin,school=key.startsWith('school-');
    const rows=sources.map(source=>{
      const {current,plain,allocate}=plan(source);
      const before=(pinned?plain:current).active,after=(pinned?current:allocate(key)).active;
      const waits=before.filter(t=>!after.some(o=>o.key===t.key));
      const task=after.find(t=>t.key===key);
      return {source,before,after,waits,task};
    });
    const task=rows.find(r=>r.task)?.task;
    const others=task?helpers(task).slice(1):[];
    return {key,pinned,school,task,rows,others,order:crew&&crewName(crew),
      title:task?.title||serviceTitle(key),reason:task?'':waiting(s,key,now)};
  }
  return {capacity,crew,order,field:plan('field').current,plan:source=>plan(source).current,compare};
}

export function firstHelper(preview){
  return preview.task?memberLine(preview.task):'Waiting';
}
export function otherHelpers({task,others}){
  if(!task)return '';
  if(!others.length)return 'Only '+person(task.member)+' can help right now.';
  return 'Also available · '+others.map(t=>person(t.member)+' ('+jobsText[t.kind]+')').join(', ')+'.';
}
export function impactLines({rows,task,school,order}){
  if(!task)return [];
  const impacts=new Map();
  for(const {source,waits,before,task:t} of rows){
    const substitute=t&&t.member!==task.member?person(t.member)+' takes over. ':'';
    const line=substitute+(waits.length?'Moves back · '+waits.map(label).join(' / '):
      !t?school?'Other duties continue.':'Pin waits if '+order+' goes.':before[0]?.key===task.key?'Already first.':
      before.some(b=>b.key===task.key)?'Moves to first. No duty waits.':'No duty waits.');
    if(!impacts.has(line))impacts.set(line,[]);
    impacts.get(line).push(kinds[source]);
  }
  return [...impacts].map(([line,when])=>when.length===rows.length?line:when.join(' / ')+' · '+line);
}
