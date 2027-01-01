import {dutyBoard,squadStatus,chapterStatus,operationsSummary} from './operation-status.js?v=55';
import {dutyBadge,dutyLink} from './duty-status-ui.js?v=52';
import {standingOrders,standingQueue,standingSummary} from './standing.js?v=55';
import {automatic,houseIds,crewGates} from './guild-charters.js?v=55';
import {guildRank,acknowledge,chapterOf,chapterSquads,chapterMaster,masterPost,houseName,chapterFocus,focusOrders,lockedChapter,postSquad,directChapter} from './guild-command.js?v=55';
import {staffing,predictSquad,manageSquad} from './squad-management.js?v=55';
import {crewIds,crewName,founders,people,person,seats,busy,jobs,jobsText,applicants,doctrines} from './company.js?v=55';
import {chapterAdvice,chapterLine} from './doctrines.js?v=55';
import {patron,school} from './mastery.js?v=55';
import {reviewStaffing,site} from './board.js?v=55';
import {paintCompany} from './company-art.js?v=51';

export const modeNames={personal:'Personal',assisted:'Assisted',auto:'Auto'};
const names=ids=>ids.map(person).join(', ');
const face=h=>'<canvas aria-hidden="true" width="42" height="42" data-company="'+h+'"></canvas>';
const flag=n=>'<svg class="gmFlag" viewBox="0 0 40 52" aria-hidden="true"><path fill="#f6ce7a" d="M3 2h34v47L20 39 3 49Z"/>'+
  '<path fill="#285754" d="M5 6h30v39l-15-9-15 9Z"/><path fill="none" stroke="#ffdf92" stroke-width="2" d="'+
  ['M11 26h18m-16-3q2 0 2-5a5 5 0 0 1 10 0q0 5 2 5Zm5 6h4M20 10v3','M9 28v-5h22v5M9 23q11-18 22 0M20 15v8M9 31q5-2 11 0t11 0','M8 28l7-11 6 11M18 23l6-13 9 18H8M21 17l3 3 3-3'][n]+'"/></svg>';
const seal=(s,id)=>jobsText[chapterFocus(s,id)]+' · '+(chapterMaster(s,id)?person(chapterMaster(s,id))+' teaches':'Master post open');
function origin(s,id){
  const r=s.age?.results||{};
  if(id==='home')return s.car==='freight'?'The first train carried freight. The yard still sends salvage calls.':'Bellwater’s first passenger train still brings families to the grain market.';
  if(id==='crossing')return (r.cJunction?.stop==='market'?'Your market stop brings travelers who need a safe crossing.':'The spur you built needs a steady repair crew.')+
    (r.cCouncilWatch?' Council watch · '+r.cCouncilWatch.councilHost+' and '+r.cCouncilWatch.councilOther+'.':'');
  const order=chapterAdvice(s),station=r.cStation?.dedication;
  return (order?chapterLine(order)+' ':r.cSignature?.captain&&r.cSignature?.deputy?r.cSignature.captain+' and '+r.cSignature.deputy+' keep watch. ':'')+(r.cSignature?.authority?'The watch may use the proven road.':'The watch asks first.')+
    (station?' Station dedicated to '+station+'.':'');
}
export function commandPages({btn,cols,heading,tag,para,small,esc}){
  let team='crewRiver',house='home',draft='personal',locks=[],note='';
  const fold=(label,body)=>'<details class="coPractice"><summary>'+esc(label)+'</summary>'+body+'</details>';
  const message=()=>note?'<div class="coRank" role="status">'+esc(note)+'</div>':'';
  function branch(s,id,board){
    const group=seats(s,id),mode=staffing(s,id).mode,job=squadStatus(s,id,board);
    const leader=group.length?face(group[0]):'<i aria-hidden="true">+</i>';
    const roster=[modeNames[mode],group.length?names(group):mode==='personal'?'Choose travelers':'Waiting for volunteers'];
    return '<button class="sheetAction gmSquad" data-do="cmd-team-'+id+'">'+
      '<span class="gmLead">'+leader+'<span><b>'+esc(crewName(id)+' · '+group.length+'/4')+'</b>'+small(roster.join(' · '))+'</span></span>'+
      '<span class="gmDuty">'+dutyBadge(job)+esc(job.detail)+'</span></button>';
  }
  function chapterCard(s,id,i,board){
    const squads=chapterSquads(s,id);
    return '<section class="gmPost">'+
      '<button class="gmBanner" data-do="cmd-house-'+id+'">'+flag(i)+'<span><b>'+esc(houseName(s,id))+' →</b>'+
      small(seal(s,id))+'</span></button>'+
      dutyLink('ops-house-'+id,'Operations',chapterStatus(s,id,board))+
      (squads.length?squads.map(c=>branch(s,c,board)).join(''):small('Post a squad here from another chapter.'))+'</section>';
  }
  function index(s){
    const rank=guildRank(s),b=s.board||{},regional=automatic(s),offers=applicants(s);
    const milestones=crewGates.map(([c,when],i)=>[i<rank.size,crewName(c),when]);
    milestones.splice(3,0,[regional,'High Guildmaster','Sign the first exchange']);
    const record=milestones.map(([open,name,when])=>small((open?'✓ ':'◇ ')+name+' · '+when)).join('');
    const status=[rank.roster+' members',rank.reserve+' unseated',rank.ready+'/'+rank.size+' formed'];
    if(rank.led)status.push(rank.led+' managed');
    const houses=houseIds(s),wide=houses.length>1;
    const info=heading('Guildmaster · Age '+['I','II','III'][rank.rank-1],rank.title)+
      '<div class="gmSeal">'+flag(rank.rank-1)+'<span><b>'+status.join(' · ')+'</b>'+small(rank.next)+'</span></div>';
    const board=dutyBoard(s),summary=operationsSummary(s,board);
    const orders=btn('operations','Operations →',summary.enabled?summary.title:'Review available work and assignments')+
      btn('routes','Standing orders',s.landing?standingSummary(s):'Reopen the landing to give an order');
    const notices=(b.away?btn('return','Read the Wisp report','','glow'):'')+
      (b.run?btn('resume','Resume your trail'):'')+
      (site(b)&&!b.run?.follow&&!b.away?.follow?btn('site','A site awaits your decision',site(b)[1],'glow'):'');
    const registry=btn('co-list','Registry',offers.length?offers.length+' at the door':'Recruitment and pins')+
      (s.car?btn('school','Founder schools','XP and teaching'):'');
    const charters=fold('Charters · '+rank.size+' of 6 squads',record);
    if(wide)return '<div class="gmOfficePage">'+
      '<div class="gmHeader"><div>'+info+'</div><div class="gmLinks">'+orders+registry+'</div></div>'+
      notices+charters+tag('Chapters · Choose a banner for teaching or a squad for staffing')+
      '<div class="gmChapters">'+houses.map((id,i)=>chapterCard(s,id,i,board)).join('')+'</div></div>';
    return cols(info+notices+orders+
      small(regional?'Choose a chapter teacher, set priorities or let captains fill seats.':
        s.car?'You appoint captains and choose their orders. The first exchange opens automatic staffing.':
          'Choose a captain and a partner in Riverhands. A squad can go with Wisp or search Atlas sites.')+
      charters+registry,regional?chapterCard(s,'home',0,board):tag('Your squads · First seat leads')+
      crewIds(s).map(id=>branch(s,id,board)).join(''));
  }
  function chapter(s){
    const board=dutyBoard(s),held=lockedChapter(s,house),master=chapterMaster(s,house),focus=chapterFocus(s,house);
    const list=chapterSquads(s,house),custom=s.company.chapters?.[house]?.focus;
    const eligible=founders.filter(h=>school(s,h));
    const overrides=list.filter(c=>s.company.patrons?.[c]);
    return cols(heading('Chapter · '+list.length+(list.length===1?' squad':' squads'),houseName(s,house))+message()+
      dutyLink('ops-house-'+house,'Chapter operations',chapterStatus(s,house,board))+para(origin(s,house))+
      (held?small('An outing is still open. Finish it before changing the chapter.'):'')+
      tag('Chapter Master · '+(master?person(master):'Open'))+
      small('One teacher can guide every squad here. A squad’s own Master takes precedence. One reserve lesson fits inside the usual class.')+
      (overrides.length?small('Separate teachers · '+overrides.map(c=>crewName(c)+' with '+person(patron(s,c))).join(', ')):'')+
      eligible.map(h=>{
        const post=masterPost(s,h),other=crewIds(s).find(c=>s.company.patrons?.[c]===h);
        if(post&&h!==master)return btn(other?'school-team-'+other:'cmd-house-'+houseIds(s).find(id=>chapterMaster(s,id)===h),person(h)+' · '+post,'Review that post to release this Master.','plain');
        return btn('cmd-master-'+(master===h?'none':h),master===h?'Release '+person(h):'Appoint '+person(h),
          master&&master!==h?'Replaces '+person(master)+' here.':'Keeps all traveler seats.','',held);
      }).join('')+btn('school','Founder schools',eligible.length?'Review their teaching':'Sign a school to appoint a Master.','plain'),
      tag((custom?'Your priority':'Town priority')+' · '+jobsText[focus])+
      small('Managed squads favor this skill. Auto captains use the listed orders unless you set their own. A matching Auto squad can cover an absent squad’s standing order.')+
      '<div class="gmFocus">'+jobs.map(k=>btn('cmd-focus-'+k,(k===focus?'✓ ':'')+jobsText[k],doctrines[focusOrders[k]].name,k===focus?'gmSelected':'',held||k===custom)).join('')+'</div>'+
      (custom?btn('cmd-focus-none','Follow the town again','Use the work suggested by your story.','plain',held):'')+
      small(doctrines[focusOrders[focus]].detail)+
      tag('Choose a squad to change its posting')+(list.map(c=>branch(s,c,board)).join('')||btn('command','Choose a squad from another chapter')));
  }
  // A posted squad keeps its route, including its place in the order.
  // Show whose route would pause before the player moves the squad.
  function posting(s,h){
    const label=seal(s,h);
    if(!standingOrders(s).some(o=>o.hero===team))return label;
    const preview={...s,company:{...s.company,posting:{...s.company.posting,[team]:h}}};
    const paused=standingQueue(s).filter(o=>o.parked).map(o=>o.hero);
    const affected=standingQueue(preview).find(o=>o.parked&&!paused.includes(o.hero));
    return affected?[label,'Pauses '+jobsText[affected.kind]+' for '+crewName(affected.hero)+'.']:label;
  }
  function squad(s){
    const group=seats(s,team),held=busy(s,team),mode=staffing(s,team),regional=automatic(s),id=chapterOf(s,team);
    // A return from Squad details can have different seats from the draft.
    if(draft==='assisted'&&(!group.length||locks.some(h=>group.indexOf(h)<1)))reset(s);
    const next=regional&&!held?predictSquad(s,team,draft,locks):null;
    const preview=next||group,lead=preview[0];
    const changed=mode.mode!==draft||mode.locks.join()!==locks.join()||group.join()!==preview.join();
    const leave=group.filter(h=>!preview.includes(h));
    const job=chapterFocus(s,id),teacher=patron(s,team);
    const order=s.company.doctrines?.[team]||(draft==='auto'?focusOrders[job]:'balanced');
    const line=preview.map((h,i)=>'<div class="gmHand">'+face(h)+'<span><b>'+esc(person(h))+'</b>'+small((i?'':'Captain · ')+jobsText[people[h].kind])+'</span></div>').join('');
    return cols(heading((regional?houseName(s,id):'Guildhall')+' · '+modeNames[mode.mode],crewName(team))+message()+
      (held?para('Finish the trail or read the Wisp report to change these seats.'):regional?
        '<div class="coRow">'+Object.entries(modeNames).map(([k,label])=>btn('cmd-mode-'+k,(draft===k?'✓ ':'')+label,'',draft===k?'gmSelected':'',draft===k||k==='assisted'&&!group.length)).join('')+'</div>'+
        small(draft==='personal'?'Choose every seat yourself. Assisted needs a seated captain.':draft==='assisted'?'Keep '+person(group[0])+' as captain. Tap other travelers to keep their seats too.':'The guild chooses captain and companions. A captain can pack an owned tool for an empty Wisp slot and cover a matching standing order.')+
        (draft==='assisted'?'<div class="coRow">'+group.slice(1).map(h=>btn('cmd-lock-'+h,(locks.includes(h)?'✓ Keep ':'Keep ')+person(h),'',locks.includes(h)?'gmSelected':'')).join('')+'</div>':''):
        small('Chapter management opens with the first exchange.'))+
      tag(changed?'Proposed seats · '+(group.length?'Now '+names(group):'Currently empty'):'Current seats')+
      (line?'<div class="gmHands">'+line+'</div>':'')+
      (leave.length?small('Returning to the hall · '+names(leave)):'')+
      (preview.length<2?small(draft==='personal'?'Seat a captain and a partner in Squad details.':'Waiting for two travelers. Recruit or release people from other squads.'):small('Orders · '+doctrines[order].name+(s.company.doctrines?.[team]?' (your choice)':'')+(teacher?' · Teacher '+person(teacher):'')))+
      (next&&changed?btn('cmd-apply','Apply · '+modeNames[draft],lead?'Captain · '+person(lead):'Fill when volunteers join','prime')+btn('cmd-reset','Discard preview','','plain'):'')+
      btn('co-crew-'+team,'Squad details',mode.mode==='personal'?'Choose seats, practice and orders':'Practice and orders · Use Personal to edit seats')+
      (group.length>=2&&!held?btn('wisp-'+team,'Go with Wisp',changed?'Uses current seats until you apply.':'Review a trail'):''),
      dutyLink('ops-squad-'+team,'Squad duties',squadStatus(s,team))+
      (regional?tag('Posting · '+jobsText[job])+small('Change chapters between trips. Moving applies the new priority and teacher immediately. Personal seats and direct appointments stay put.')+
        houseIds(s).map(h=>h===id?btn('cmd-house-'+h,houseName(s,h)+' →',seal(s,h),'plain'):
          btn('cmd-post-'+h,'Move to '+houseName(s,h),posting(s,h),'',held||changed)).join('')+
        (changed&&houseIds(s).length>1?small('Apply or discard your draft before moving.'):'')+
        btn('school-team-'+team,'Individual teacher',teacher?person(teacher)+' · Check lessons':'Override the chapter Master','plain')+
        tag('What you keep')+small('You choose departures, discoveries and spending. Managed squads review seats after recruitment or fieldwork. Founders and pinned people stay where you placed them. Squads only recruit free members.'):
        tag('Your next charter')+para(guildRank(s).next))+
      btn('co-list','Members & recruitment')+btn('routes','Standing orders'));
  }
  function reset(s){
    const saved=staffing(s,team);
    draft=saved.mode;locks=saved.locks;
  }
  function select(s,id){
    if(id==='command'){acknowledge(s);return 'command'}
    if(!id.startsWith('cmd-'))return null;
    const [,act,key]=id.split('-');
    note='';
    if(act==='team'&&crewIds(s).includes(key)){team=key;reset(s);return 'commandSquad'}
    if(!automatic(s))return null;
    if(act==='house'&&houseIds(s).includes(key)){house=key;return 'commandChapter'}
    if(['focus','master'].includes(act)){
      if(directChapter(s,house,act,key==='none'?null:key)){
        const changed=act==='focus'?reviewStaffing(s):[];
        note=seal(s,house)+(changed.length?' · New seats in '+changed.map(crewName).join(', '):'');
      }
      return 'commandChapter';
    }
    if(act==='mode'&&predictSquad(s,team,key)){
      draft=key;locks=key==='assisted'?staffing(s,team).locks:[];
    }else if(act==='lock'&&draft==='assisted'&&seats(s,team).indexOf(key)>0){
      locks=locks.includes(key)?locks.filter(h=>h!==key):[...locks,key];
    }else if(act==='apply'){
      if(manageSquad(s,team,draft,locks))note=modeNames[draft]+' · Orders saved';
      reset(s);
    }else if(act==='reset')reset(s);
    else if(act==='post'&&postSquad(s,team,key)){
      reviewStaffing(s);reset(s);note='Posted to '+houseName(s,key);
    }else return null;
    return 'commandSquad';
  }
  const snapshot=()=>{
    const state=[team,house,draft,locks,''];
    return ()=>{[team,house,draft,locks,note]=state};
  };
  const key=view=>view==='commandSquad'?view+'-'+team:view==='commandChapter'?view+'-'+house:view;
  const paint=(s,body)=>body.querySelectorAll('[data-company]').forEach(paintCompany);
  return {snapshot,key,views:{command:index,commandChapter:chapter,commandSquad:squad},select,paint};
}
