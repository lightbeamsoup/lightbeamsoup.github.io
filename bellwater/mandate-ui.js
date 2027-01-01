import {automatic,houseIds} from './guild-charters.js?v=55';
import {crewName,person,jobsText} from './company.js?v=55';
import {houseName} from './guild-command.js?v=55';
import {homeDay,operations,enabledPosts} from './operations.js?v=55';
import {operationShift} from './service.js?v=55';
import {writeStanding} from './standing.js?v=55';
import {schoolQuestion,schoolStop,mandatePlan,heldSupport,watchesOn,toggleWatches,chooseLocal,responsibility,
  dutiesAt,releaseSupport,commission,fitRig,mandateScene} from './mandates.js?v=55';
export const mandateHelp={watches:[
  ['A request and a watch','One free request per board. Each enabled chapter can use its daily watch to prepare another assigned route or serve its district. Your squad needs two free people and one practiced hand.'],
  ['One place per chapter','Prepared help waits until used or released. Lead the matching job and pick the chapter option, or send a Survey party with notes. There is only one shelter and one set of notes across the guild.'],
  ['Missed days','The first production shift checks the current day back home. Taking the watch here uses that same opportunity. Skipped watches never pile up.']
]};
const who=a=>a.team?crewName(a.team)+' · '+person(a.member):person(a.member)+' · deputy';
const summary=plan=>(plan.winner?crewName(plan.winner.crew)+' covers '+jobsText[plan.winner.kind]:'No matching request')+
  (plan.work.length?' · '+plan.work.map(r=>r.title).join(' / '):' · No matching chapter duty');
// Compare the same requests with the same staff. A completed receipt and a
// past watch cannot change, even if another order would have run first.
export function priorityPreview(s,rows){
  if(!watchesOn(s)||!s.board.day)return '';
  const b=s.board,day={...b.day,done:[]};
  delete day.standing;delete day.priorOrder;
  const sample={...s,board:{...b,day,service:{...b.service,mandates:{...b.service.mandates,used:[]}}}};
  if(operations(s)?.shift>=day.since)day.since=new Date(Date.parse(operations(s).shift)+86400000).toISOString().slice(0,10);
  const before=summary(mandatePlan(sample));
  writeStanding(sample.board,rows);
  const after=summary(mandatePlan(sample));
  return after===before?'':'Same requests · '+before+' → '+after+'.';
}
export function routeNotes(s){
  if(!watchesOn(s))return ()=> '';
  const held=heldSupport(s),plan=mandatePlan(s);
  return r=>{
    const ready=held.find(a=>a.kind===r.kind);
    if(ready)return 'Prepared · '+ready.title+' by '+crewName(ready.team)+'.';
    if(r.parked)return '';
    if(!enabledPosts(s).includes(r.house))return 'Watch paused here.';
    const next=plan.work.find(a=>a.house===r.house);
    if(plan.winner?.hero===r.hero)return 'Daily priority · this crew sits out the watch.';
    if(!next)return 'Watch needs a free practiced squad on a compatible duty.';
    if(next.service)return 'Local duty · '+next.title+(held.some(a=>a.house===r.house)?' while help is held.':'.');
    return 'Watch forecast · '+next.title+' by '+crewName(next.team)+'.';
  };
}
export const watchLink=(s,btn)=>automatic(s)?btn('watches','Chapter watches',
  watchesOn(s)?[heldSupport(s).length+' prepared · See duties and next watch']:'Give your other standing orders a second use. Preview or enable.','glow'):'';
export function mandatePages({tag,btn,para,small,heading,cols,esc}){
  let note='',confirm='';
  const card=(title,body)=>'<div class="coRank"><b>'+esc(title)+'</b>'+body+'</div>';
  function ready(s,r){
    const h=r.house,k=r.kind;
    return card(r.title+' · '+houseName(s,h),small(who(r)+' · '+r.day+(r.rig?' · Commissioned':''))+
      btn('ask-'+k,(k==='survey'?'Check send availability · ':'Lead ')+jobsText[k]+' →',r.detail,'glow')+
      (confirm==='release-'+h?btn('watch-drop-'+h,'Release '+r.title+'?',(r.rig?'No refund. ':'')+'No extra watch. The free route stays open.'):
        btn('watch-release-'+h,'Release preparation','','plain')));
  }
  function post(s,h,plan,closed,on){
    const active=enabledPosts(s).includes(h),job=plan.work.find(a=>a.house===h);
    const site=responsibility(s,h),scene=mandateScene(s,h);
    const alt=h==='crossing'?(site==='school'?'workshop':'school'):h==='home'?(site==='bridge'?'workshop':'bridge'):null;
    const next=!active?'Paused · change chapter duty to resume.':!job?'No free, practiced match. Ordinary watch rules apply.':
      who(job)+' · '+job.title+(job.method?' · Signed method':'')+' · '+job.detail;
    const rig=on&&commission(s,h);
    const price=rig&&(rig.stock==='kits'?'construction kit':'machine part');
    return card(houseName(s,h)+' · '+dutiesAt[site][0],
      (scene?small('Last local service · '+scene.day+' · '+who(scene)+' · '+scene.detail+
        (scene.letter?' A pupil’s letter is in Visit at the Exchange.':'')):'')+
      small((closed?'Next watch if requests repeat · ':'Forecast · ')+next)+
      (alt&&on?btn('watch-post-'+h+'-'+alt,'Switch to '+dutiesAt[alt][0],['When route help is full or unneeded',dutiesAt[alt][1]],'plain'):'')+
      (rig?(confirm==='rig-'+h?btn('watch-fit-'+h+'-'+rig.kind,'Spend 1 '+price+' for '+rig.title+'?',
        [s.works[rig.stock]+' → '+(s.works[rig.stock]-1)+' · '+jobsText[rig.kind]+' only',rig.detail,'One installed rig across all chapters. No refund on release.'],'glow'):
        btn('watch-rig-'+h,'Preview workshop fitting · '+rig.title,'Optional · 1 '+price+' for immediate help. Free trail stays open.','plain',!rig.enough)):'')+
      btn('ops-house-'+h,'Duty & squads →','','plain'));
  }
  function desk(s){
    const on=watchesOn(s),held=heldSupport(s),ops=operations(s),now=Date.now();
    const today=homeDay(s,now),closed=ops?.shift>=today,posts=enabledPosts(s);
    const preview=on?s:{...s,board:{...s.board,service:structuredClone(s.board.service)}};
    if(!on)toggleWatches(preview,true);
    const plan=mandatePlan(preview,[],now);
    // Once a watch has run, compare tomorrow with the same requests and
    // places held, with today's watch assignments released.
    let forecast=plan;
    if(closed){
      const b=preview.board,day={...b.day,done:[]};
      delete day.standing;delete day.priorOrder;
      const next=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
      day.since=next;
      forecast=mandatePlan({...preview,board:{...b,day}});
    }
    const canStart=posts.length&&s.company?.enlisted?.length;
    return cols(heading('Guildhall · '+today,'Chapter watches')+(note?para(note):'')+
      (schoolQuestion(s)?card('A pupil’s letter',para('“One knot for every child. Who counts the pilot?” The class asks where to wait on the next return. The boat keeps running while you decide.')+
        btn('watch-stop-steps','At the market steps','Keep the children under the clock by the school.')+
        btn('watch-stop-boatyard','At the boatyard','Let the apprentices teach them on the ride back.')+
        small('This sets the boat’s permanent meeting place in Visit. Both keep the school service.')):'')+
      (!on?btn('watch-on','Enable chapter watches',[
        ops?'Keep duties, pauses and squad exceptions.':'Put open chapters on Rotation.',
        'Use the first town shift for familiar routes. No automatic spending.'],'prime'):
        closed?btn('watchLog','Watch recorded · open daybook','The next home day brings one new watch.'):
        canStart?btn('watch-now','Take today’s watch','Use today’s town shift now. No cargo, class or quest reward.','prime'):
        btn('operations','No active watch','Enable a chapter with a staffed squad.'))+
      (plan.winner?small('Daily request · '+crewName(plan.winner.crew)+' · '+jobsText[plan.winner.kind]+'. This squad sits out the watch.'):'')+
      (held.length?tag('Ready to use')+held.map(r=>ready(s,r)).join(''):'')+
      btn('routes','Standing orders →','First available match covers the free request. The others guide preparation.')+
      small('One held place per chapter. A free practiced squad can still serve its district while help waits. Switch districts anytime.')+
      (on?btn('watch-off','Pause route preparations','Keep held help and ordinary chapter duties.','plain'):''),
      heading('Each enabled chapter · once a day',on?'At their posts':'If enabled')+
      houseIds(s).map(h=>post(preview,h,forecast,closed,on)).join(''));
  }
  function select(s,id){
    if(id==='watches'&&automatic(s)){note=confirm='';return 'watches'}
    if(!id.startsWith('watch-')||!automatic(s))return null;
    const [,act,h,k]=id.split('-');
    const pending=confirm;
    note=confirm='';
    if(act==='on'||act==='off')toggleWatches(s,act==='on');
    else if(act==='now'&&watchesOn(s))note=operationShift(s,Date.now())?'Today’s watch is in the daybook.':'No watch available today.';
    else if(act==='stop'&&schoolStop(s,h))note='The school boat will meet the class at the '+(h==='steps'?'market steps':'boatyard')+'.';
    else if(act==='post'&&chooseLocal(s,h,k))note='Local duty saved · '+dutiesAt[k][0];
    else if(act==='release'||act==='rig')confirm=act+'-'+h;
    else if(act==='drop'&&pending==='release-'+h&&releaseSupport(s,h))note='Place released.';
    else if(act==='fit'&&pending==='rig-'+h&&fitRig(s,h,k,Date.now()))note='Workshop fitting installed.';
    return 'watches';
  }
  return {views:{watches:desk},select,snapshot:()=>()=>{note=confirm=''}};
}
