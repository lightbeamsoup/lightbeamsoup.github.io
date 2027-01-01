import {watchesOn,mandatePlan} from './mandates.js?v=55';
import {watchLink} from './mandate-ui.js?v=55';
import {currentAge} from './campaign-age.js?v=55';
import {houseIds,automatic} from './guild-charters.js?v=55';
import {chapterSquads,chapterOf,chapterFocus,houseName} from './guild-command.js?v=55';
import {crewIds,crewName,jobsText,person,seats} from './company.js?v=55';
import {standingSummary} from './standing.js?v=55';
import {provisionNote} from './fabrication.js?v=55';
import {duties,roles,operations,setOperation} from './operations.js?v=55';
import {chapterStatus,squadStatus,dutyBoard,receiptLine,preparations,operationsSummary} from './operation-status.js?v=57';
import {patrolLine} from './operation-lines.js?v=55';
import {dutyBadge,dutyLink} from './duty-status-ui.js?v=52';

const choices={...duties,off:['Pause','Pause squad operations here. Individual service, standing orders and support already earned stay in place.'],
  inherit:['Follow chapter','Take the chapter’s duty. The captain can change jobs as needs change.']};
const rolesFor=team=>team?['inherit',...roles,'reserve']:['balanced',...roles,'off'];
const saved=(s,house,team)=>team?operations(s)?.squads[team]||'inherit':operations(s)?.posts[house]||'off';
const action=(s,h)=>operations(s)?.posts[h];
const cap=s=>'Up to '+Math.min(3,currentAge(s))+' guild '+(currentAge(s)===1?'duty':'duties')+' per return, shared with individual service. Each chapter takes at most one.';
const source={chapter:'Story',field:'Wisp',ridge:'Ridge',atlas:'Atlas',order:'Standing order',shift:'Town shift'};
export function proposedOrders(s,subject,role){
  const service={...s.board.service,operations:structuredClone(operations(s))};
  const copy={...s,board:{...s.board,service}};
  return setOperation(copy,subject,role)?copy:s;
}
export function operationPages({esc,tag,btn,para,small,heading,cols}){
  let house='home',team=null,draft=null,note='';
  const bar=(key,text)=>'<div class="opsStrip" data-post="'+key+'">'+text+'</div>';
  const row=(s,id,board)=>dutyLink('ops-squad-'+id,crewName(id)+' · '+seats(s,id).length+'/4',squadStatus(s,id,board));
  function receipt(s,h){
    const r=operations(s)?.last[h];
    if(!r)return '';
    const text=r.key==='op-watch'?patrolLine(s,h,r.role,r.kind,r.member):person(r.member)+' · '+duties[r.role][0]+' · '+source[r.source];
    return '<div class="opsLog">'+tag(r.key==='op-watch'?'On watch':'Last completed')+'<b>'+esc(receiptLine(r))+'</b>'+small(text)+'</div>';
  }
  function shared(s){
    const lines=preparations(s);
    return (lines.length?btn('wisp','Ready on the river →',lines):'')+
      btn('routes','Standing orders',s.landing?standingSummary(s):'Reopen the landing and chart a route.')+
      btn('service','Individual service','Pin a duty for first claim on guild time.')+
      (s.car?btn('fab-tab-supply','Workshop supplies',provisionNote(s)||'Off · authorize a spare for a second request.','plain'):'');
  }
  function desk(s){
    const board=dutyBoard(s),ids=houseIds(s),summary=operationsSummary(s,board),on=summary.enabled;
    const intro=heading('Guildhall · '+(ids.length===1?'Home chapter':ids.length+' chapters'),'Operations')+
      (note?bar('saved',esc(note)):'')+summary.decisions.map(d=>dutyLink(d.id,d.title,{state:'decision',label:'Decision',detail:d.detail})).join('')+
      (!on?btn('ops-start','Put chapters on rotation',[
        'Use open chapters for local needs. Keep squad exceptions and pins. Change anytime.',
        'No cost · no new spending.'], 'prime'):'')+
      small(cap(s));
    const newWork=automatic(s)?watchLink(s,btn)+'<div class="bwPair">'+btn('watchLog','Squad daybook','Last two active days')+btn('methods','Chapter methods','Teach a relief squad')+'</div>'+(s.age?.results?.cSignature||s.age?.results?.cStation?btn('flight','Rehearse an Age IV departure →','Compare flight teams and both station dedications. No cost.','glow'):''):'';
    const offices=(!s.company?.enlisted?.length?btn('co-list','Members & recruitment →','Welcome a recruit to start guild service.'):'')+ids.map(h=>bar(h,dutyLink('ops-house-'+h,houseName(s,h)+(action(s,h)?' · '+choices[action(s,h)][0]:''),chapterStatus(s,h,board))+receipt(s,h))).join('');
    const units=ids.map(h=>(ids.length>1?tag(houseName(s,h)):'')+chapterSquads(s,h).map(c=>row(s,c,board)).join('')).join('');
    return cols(intro+newWork+offices+shared(s),heading('People & posts','Squads')+units+
      btn('command','Guildmaster →','Staffing, captains and charters','plain')+
      '<details class="opsRules"><summary>When do they work?</summary>'+para('Wisp returns, successful Atlas searches, new story work and standing orders give the guild a turn. Your party sits out. A pin takes first claim.')+
      para((automatic(s)?'Chapter watches use the first home shift to prepare a standing route or serve a district. ':'The first town shift of a home day can prepare a shelter or notes, or record a watch. ')+'It earns no cargo, lessons or quest credit. Shortage relief needs a return.')+
      para('One personal trail and one Wisp dispatch stay in your hands. New leads wait for your decision.')+'</details>');
  }
  function detail(s){
    const on=!!action(s,house),held=!!team&&!on,old=saved(s,house,team);
    const selected=draft??old,changed=!held&&selected!==old;
    const subject=team||house,next=changed?proposedOrders(s,subject,selected):s;
    const before=dutyBoard(s),after=changed?dutyBoard(next):before;
    const title=team?crewName(team):houseName(s,house),teams=chapterSquads(s,house);
    const status=(town,board)=>team?squadStatus(town,team,board):chapterStatus(town,house,board);
    const display=(town,board,label)=>{
      const line=status(town,board);
      return '<div class="opsCompare">'+tag(label)+dutyBadge(line)+small(line.detail)+'</div>';
    };
    const controls='<div class="opsPicks">'+rolesFor(team).map(k=>'<button data-do="ops-draft-'+k+'" aria-pressed="'+(selected===k)+'">'+
      esc(choices[k][0])+'</button>').join('')+'</div>';
    const preview=bar(house,tag((changed?'Preview · ':'Current · ')+choices[selected][0])+para(choices[selected][1])+
      (changed?display(s,before,'Now · '+choices[old][0]):'')+display(next,after,changed?'If applied':'At home')+
      (changed?small('New orders start with the next eligible work. No spend or change to packed trips.'):''));
    const apply=changed?'<div class="bwPair">'+btn('ops-apply','Apply duty','','prime')+btn('ops-reset','Keep current','','plain')+'</div>':'';
    const awaiting=btn('ops-house-'+house,'Choose a chapter duty first →','This post is paused. You can still send this squad out.','prime');
    const reminder=selected==='supply'||selected==='maintenance'||selected==='exploration'?
      small('Route support needs a reopened landing, two cargo on an earlier trail and a matching skill. One of each benefit per home day, shared across chapters.'):'';
    const left=heading(team?houseName(s,house)+' · Squad':'Chapter · '+jobsText[chapterFocus(s,house)]+' focus',title)+
      (note?bar('saved',esc(note)):'')+(held?awaiting:controls+preview+apply+reminder);
    const duty=after.tasks.find(t=>team?t.team===team:t.house===house);
    const watch=watchesOn(next)&&mandatePlan(next,[],Date.now()).work.find(a=>team?a.team===team:a.house===house);
    const others=before.field.filter(t=>!after.field.some(x=>x.key===t.key&&x.member===t.member));
    const members=team?seats(s,team).map(person).join(', '):'';
    const right=tag(changed?'Projected work':'Next opportunity')+
      (watch?small('Watch forecast · '+person(watch.member)+' · '+watch.title):'')+
      (duty?para(person(duty.member)+' · '+jobsText[duty.kind])+small(duty.detail):
       small('No matching service job on the next return. Free members can still serve individually.'))+
      (others.length?small('Would wait or change hands · '+others.map(t=>t.title).join(' / ')):'')+
      (team?btn('co-crew-'+team,'Review seats →',members||'Choose two to four travelers')+
        (on?btn('ops-house-'+house,houseName(s,house),choices[action(s,house)][0]):''):
        teams.map(c=>row(next,c,after)).join('')+(automatic(s)?btn('methods-'+house,'Teach a chapter method →','Rehearse a familiar route with a second squad.')+btn('cmd-house-'+house,'Master & focus →','Change teaching or field priorities.','plain'):'')+
        (!teams.length?btn('command','Post a squad here →'):'')+receipt(s,house))+
      small(cap(s)+' The actual party, pins and open requests can change this forecast.')+btn('operations','All operations','','plain');
    return cols(left,right);
  }
  function select(s,id){
    if(id==='operations'){note='';return 'operations'}
    if(!id.startsWith('ops-'))return null;
    const [,act,key]=id.split('-');
    note='';
    if(act==='start'){
      for(const h of houseIds(s))if(!action(s,h))setOperation(s,h,'balanced');
      note='Rotation enabled · select a chapter to specialize or pause.';
      return 'operations';
    }
    if(act==='house'&&houseIds(s).includes(key)){house=key;team=null;draft=null}
    else if(act==='squad'&&crewIds(s).includes(key)){team=key;house=chapterOf(s,key);draft=null}
    else if(act==='draft'&&rolesFor(team).includes(key))draft=key;
    else if(act==='reset')draft=null;
    else if(act==='apply'&&draft&&setOperation(s,team||house,draft)){
      note=draft==='off'?'Operations paused':'Duty saved · '+choices[draft][0];draft=null;
    }else return null;
    return team?'operationSquad':'operationHouse';
  }
  const snapshot=()=>{
    const state=[house,team,draft];
    return ()=>{[house,team,draft]=state;note=''};
  };
  const key=view=>view==='operations'?view:view+'-'+(team||house);
  return {snapshot,key,views:{operations:desk,operationHouse:detail,operationSquad:detail},select};
}
