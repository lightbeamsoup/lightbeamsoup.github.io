// Only support that preserves the player's route, targets and local stores
// can be entrusted. Every move still has to pass the ordinary gear checks.
import {storyCaptain,doctrines,chapterAdvice} from './doctrines.js?v=52';
import {isAssignment} from './industry.js?v=46';
import {crewName} from './company.js?v=51';
import {fieldOptions,applyTechnique,loadId} from './field-orders.js?v=51';
import {nights,runBell,workload} from './works-shift.js?v=47';
import {hurt} from './iron-kiln.js?v=40';
import {incoming as convoyHits} from './highrail-convoy.js?v=38';
import {incoming as bankHits} from './design/far-bank.js?v=32';
import {attack} from './threshold-watch.js?v=38';

const ridge=['charm','hook','lantern','load-parts','load-guards','load-scouts'];
const duties={
  seam:['load-guards'],
  kiln:['anchor','load-parts','load-guards'],
  gear:['lining','load-guards'],
  yard:['load-parts','load-scouts','load-guards'],
  apprentice:['load-guards'],
  shift:['lining','load-parts','load-guards'],
  pass:['charm','anchor'],
  convoy:['hook','load-parts','load-scouts','load-guards'],
  cTransfer:['lining','seal'],cPosts:['charm','anchor','lining','reed','lantern','hook','gauge','load-parts','load-guards','load-scouts'],
  cStorm:['charm','reed','hook'],cCouncilWire:['seal'],
  cCouncilExchange:['seal','load-parts','load-guards','load-scouts'],
  cBrassSoundings:['reed','load-parts','load-guards'],
  cBrassWarden:['charm','reed','gauge','load-parts','load-guards','load-scouts'],
  cBrassTrial:['anchor','hook'],cBrassReturn:['lining','lantern'],
  cHearthBoat:['lantern']
};
for(let i=1;i<=6;i++)duties['cRidge'+i]=ridge;

export const priorities={
  balanced:'Help when a clear need arises.',
  protective:'Shield the crew before the next hit.',
  resourceful:'Stretch supplies before the last reserve.',
  efficient:'Hold supplies until a shortage or heavy hit.',
  instructive:'Favor a taught method over cargo.'
};
export function captainPlan(s,id,plan){
  if(!plan||!Object.hasOwn(duties,id))return;
  const keys=duties[id].filter(key=>key===plan.load||key===plan.trained||plan.tools[key]==='ally');
  if(!keys.length)return;
  const captain=storyCaptain(s);
  const chapter=!isAssignment(id)&&chapterAdvice(s);
  return {...captain,keys,v:1,...(chapter?{chapter}:{})};
}
export function captainName(c){
  return c.name+' · '+crewName(c.crew)+' · '+doctrines[c.doctrine].name;
}
export const handoff=cmd=>cmd==='watch:on'||cmd==='watch:off';
export const automatic=cmd=>typeof cmd==='string'&&(cmd.startsWith('crew:')||cmd.startsWith('night:'));

function eligible(trip,options){
  const c=trip.ctx.captain;
  return c?.ready&&c.v===1?options.filter(o=>c.keys.includes(o.id)&&!o.spent):[];
}
export function canHandOff(trip,options){
  return eligible(trip,options).length>0;
}
export function passWatch(trip,cmd){
  const on=cmd==='watch:on';
  if(!handoff(cmd)||!!trip.entrusted===on||!canHandOff(trip,fieldOptions(trip)))return false;
  trip.entrusted=on;
  trip.feedback=trip.ctx.captain.name+(on?' will watch for a chance to help.':' hands the orders back to you.');
  return true;
}

// Three levels of pressure. Experience lets a captain recognize smaller
// margins. No higher rating increases damage, grants supplies or adds uses.
function opportunity(id,t,key){
  const parts=key==='load-parts',rescue=key==='load-guards',scout=key==='load-scouts';
  const risk=(n,reason)=>[n,'protective',reason],save=(n,reason)=>[n,'resourceful',reason];
  const fast=(n,reason)=>[n,'efficient',reason];
  switch(id){
    case 'seam':return save(t.oil<=4?3:t.oil<=8?2:0,'Oil is running low. Empty cuts now cost none.');
    case 'kiln':{
      const hit=hurt(t);
      if(key==='anchor')return risk(hit>=t.f.hull?3:2,'A vane was about to strike.');
      return fast(t.f.left.filter(n=>n>t.f.pull).length>=2?2:1,'Several pulls remain on this deck.');
    }
    case 'gear':return risk(t.heat<=2||t.heat>=8?3:key==='lining'?2:0,'The pour is near a heat limit.');
    case 'yard':
      if(scout)return save(t.cover<=1?2:1,'The crew needs cover for later lots.');
      return risk(t.cover<=1?3:2,parts?'Water is rising at the archive.':'The flood may overflow a cellar.');
    case 'apprentice':return risk(t.cover===0?3:t.cover===1?2:0,'Little cover remains for red rails.');
    case 'shift':{
      const left=nights[t.night].order.length-t.turn;
      const event=(t.wire||nights[t.night].order)[t.turn];
      const [rail,ward]=workload(t).map((n,i)=>n-t.load[i]);
      if(key==='lining')return risk(t.wear>=4||!t.cover?3:t.cover===1?2:1,
        event==='crowd'?'Extra riders could strain the press.':'The weather threatens the shift’s reserves.');
      const tight=ward>=2*left&&rail>=2*left;
      if(parts)return save(left>1&&rail>0?(t.parts<=2||ward>2*left?3:tight?2:0):0,
        'The press is under strain. Each run now costs one part, with a ward favor on even bells.');
      return risk(ward>2*left||rail>3*left?3:tight?2:0,'The night orders are running close to dawn.');
    }
    case 'pass':
      if(key==='anchor')return save(!t.parts?3:t.parts===1?2:0,'A visible gap would cost a scarce spare or warmth.');
      return risk(t.hp<=2?3:t.max-t.hp>=3?2:0,'Warmth had fallen to '+t.hp+'.');
    case 'convoy':{
      const hits=convoyHits(t).map((n,i)=>Math.max(0,n-t.guard[i]));
      const danger=hits.some((n,i)=>n>=t.hull[i]);
      if(parts)return risk(Math.min(...t.hull)<=4?3:Math.min(...t.hull)<=(t.max+3*t.safety)/2?2:0,'A carriage had lost at least half its hull.');
      return risk(danger?3:Math.max(...hits)>=4?2:0,'An exposed car faced '+Math.max(...hits)+' damage.');
    }
    case 'cTransfer':return key==='lining'?risk(t.heat>=3?3:t.heat>=2?2:0,'The brake shoe was hot. Its peak stays recorded.'):
      fast(t.bell-t.slope>=2?3:2,'Slow braking had cost an extra bell.');
    case 'cPosts':{
      // Only the player can invite the captain. Never touch a draft pair.
      if(t.phase!=='captain')return;
      const s=t.s,h=bankHits(s);
      const lethal=h.left>=s.L||h.right>=s.R;
      if(key==='charm'||rescue){
        const missing=rescue?s.maxL-s.L:Math.max(s.maxL-s.L,s.maxR-s.R);
        return risk(lethal?3:missing>=3?2:0,'The watch had already taken a hit.');
      }
      if(key==='anchor')return risk(h.left>=s.L?3:h.slam||h.left>=4?2:0,'A heavy blow threatened the platform.');
      if(key==='lining')return risk(h.surge&&!s.cover&&!s.lining?3:0,'A surge could jam an exposed signal.');
      if(key==='reed'||key==='lantern')return fast(lethal?3:h.slam||h.surge?2:0,'A cooling skill could help against this attack.');
      if(key==='hook'||scout)return fast(h.snag?3:s.saved<4?1:0,h.snag?'A winch pull threatened the crossing.':'Several travelers remain.');
      if(key==='gauge')return fast(s.link===1?3:!h.surge?2:0,'The line still needs at least two lights.');
      return risk(!s.cover?(lethal?3:2):0,'No braces remained on the posts.');
    }
    case 'cStorm':
      if(key==='hook')return fast(!t.warm?3:1,'A hand line carries the reply even in the cold.');
      return risk(t.warm===0?3:t.warm===1?2:0,'The cabin was nearly cold.');
    case 'cCouncilWire':return fast(t.bell>=4?3:2,'A ride without a lesson had cost a bell.');
    case 'cCouncilExchange':{
      const i=parts?3:rescue?2:scout?0:1;
      const used=t.order.filter(v=>v===i).length;
      return fast(used>=t.limits[i]&&t.order.length<5?2:0,'The assigned office had no duty left this shift.');
    }
    case 'cBrassSoundings':return save(!t.fuel?3:t.fuel<=2?2:0,'The lamp had '+t.fuel+' light left.');
    case 'cBrassWarden':{
      const a=attack(t);
      if(key==='charm')return risk(t.hp<=4?3:t.max-t.hp>=3?2:0,'The skiff had taken hull damage.');
      if(key==='reed'||parts)return save(!t.charge?3:t.charge===1?1:0,'The coil was low on charge.');
      if(key==='gauge')return fast(t.heat==='ward'&&a.sweep||t.heat==='arc'&&a.bolt?3:0,'A cooling skill could counter the next strike.');
      return risk(!t.quiet&&!t.ward&&(a.sweep||a.bolt)?(a.damage>=t.hp?3:2):0,'A heavy strike threatened the unguarded hull.');
    }
    case 'cBrassTrial':return fast(t.spent>0&&t.limit-t.spent<=5?2:0,'The span has at most five beats left.');
    case 'cBrassReturn':return key==='lining'?risk(t.heat>=t.cap-1?3:t.heat>=3?2:0,'Heat threatened the next rescue.'):
      save(!t.lamps?3:0,'No lamps remained for bracing.');
    case 'cHearthBoat':return save(2,'Nia had used her tide trick.');
    default:
      if(key==='hook')return save(!t.rope&&t.tool!=='sail'?2:0,'The rope was gone before the end of the trail.');
      if(key==='lantern'||scout)return save(!t.light?2:0,'The last light had gone out.');
      if(parts)return save(!t.rope&&!t.light?3:!t.rope||!t.light?2:0,'The trail crew was short of line or light.');
      return risk(!t.energy?3:t.energy<=1?2:0,'The crew had little energy left.');
  }
}

function weight(c,option,need){
  if(!need||!need[0])return 0;
  const [pressure,kind]=need;
  const cargo=loadId(option.id),matched=kind===c.doctrine;
  const instructor=c.doctrine==='instructive'&&!cargo;
  // New crews wait for a clear need. At three jobs they can intervene
  // earlier on their specialty. At six they recognize milder risks too.
  const threshold=c.doctrine==='efficient'&&!matched?3:c.experience>=6?1:
    c.experience>=3&&(matched||instructor)?1:2;
  if(pressure<threshold)return 0;
  const rule=c.chapter?.lesson;
  const chapter=rule==='ask'?option.pool==='ally':rule==='protect'?kind==='protective':
    rule==='book'&&option.pool==='technique';
  // A signed chapter can settle a tie, never trigger a move on its own.
  return 2*(10*pressure+Number(matched)*5+Number(instructor)*7+Number(!cargo))+Number(chapter);
}
function decision(trip){
  if(!trip.entrusted||trip.state.done)return;
  const c=trip.ctx.captain;
  let best;
  for(const o of eligible(trip,fieldOptions(trip))){
    if(!o.move)continue;
    const need=opportunity(trip.id,trip.state,o.id);
    const score=weight(c,o,need);
    if(score&&(!best||score>best.score))best={id:o.id,score};
  }
  return best?.id;
}
function act(trip,key){
  const c=trip.ctx.captain;
  if(!trip.entrusted||!c?.keys.includes(key))return false;
  const why=opportunity(trip.id,trip.state,key);
  if(!applyTechnique(trip,'use:'+key))return false;
  const t=trip.state;
  const when=trip.id==='shift'?'Night '+(t.night+1)+' · bell '+(t.turn+1)+' · ':
    trip.id==='cPosts'?'Turn '+t.s.turn+' · ':'';
  const label=fieldOptions(trip).find(o=>o.id===key).label;
  const source=c.chapter&&trip.ctx.fieldPlan.tools[key]==='ally'?c.chapter.captain+' relayed the order. ':'';
  const note=c.name+' · '+doctrines[c.doctrine].name+' · '+when+label+'. '+source+(why?.[2]||'The crew used a packed order.');
  (trip.captainNotes??=[]).push(note);
  trip.feedback=note;
  return true;
}

// Store the actual uses. A future change to scoring cannot cause the crew
// to intervene earlier or later when an existing log is restored.
export function followUp(trip){
  const key=decision(trip);
  if(key&&act(trip,key))return 'crew:'+key;
}
export function replayAid(trip,cmd){
  return cmd.startsWith('crew:')&&act(trip,cmd.slice(5));
}
export function crewNight(trip,saved){
  const t=trip.state;
  const recorded=saved?.slice(6).split('|').filter(Boolean)||[];
  const used=[],notes=[];
  trip.feedback='';
  while(t.phase==='rota'||t.phase==='send'){
    const key=saved?(recorded[0]?.startsWith(t.turn+'=')?recorded.shift().split('=')[1]:null):decision(trip);
    if(key){
      if(!act(trip,key))return;
      used.push(t.turn+'='+key);
      notes.push(trip.feedback);
    }
    runBell(t,true);
    if(key)t.log.at(-1).note+=' '+trip.feedback;
  }
  if(recorded.length)return;
  trip.feedback=notes.join(' ');
  return used.length?'night:'+used.join('|'):'auto';
}
