import {dutyBoard,squadStatus} from './operation-status.js?v=57';
import {dutyBadge,dutyLink} from './duty-status-ui.js?v=52';
import {standingOrders,standingSummary} from './standing.js?v=55';
import {modeNames} from './command-ui.js?v=57';
import {staffing} from './squad-management.js?v=55';
import {houseIds} from './guild-charters.js?v=55';
import {chapterSquads,houseName,crewFocus,focusOrders} from './guild-command.js?v=55';
import {
  people,founders,roles,jobs,jobsText,tricks,pairs,person,skillFor,post,register,directory,applicants,applicantLine,joined,hire,pin,
  managed,crewIds,crewName,seats,assignment,busy,arrange,crewPlan,recorded,career,choosePath,pairState,pairSeats,choosePair,lesson,firstOuting
} from './company.js?v=55';
import {chapterAdvice,chapterLine,captainFor,storyCaptain,doctrines,setDoctrine,setStoryCrew} from './doctrines.js?v=55';
import {patternName,selectedMethod} from './fabrication.js?v=55';
import {ageNames,currentAge,crossingStatus} from './guild-library.js?v=58';
import {schoolLink,rankLine} from './mastery-ui.js?v=58';
import {roster,thresholds} from './guild.js?v=54';
import {occupation} from './service.js?v=55';
import {work,leaders,reviewStaffing} from './board.js?v=57';
import {paintCompany} from './company-art.js?v=51';
import {trainingTrips,canPlan} from './training-trips.js?v=58';
import {trainingSummary,trainingMode,trainingRule} from './training-ui.js?v=57';
import {lastClass,lessonNames,nextLesson} from './mentoring.js?v=55';
import {patron,graduates,hasLegacy} from './mastery.js?v=55';

import {skillEffect} from './upgrades.js?v=58';
// Crew practice comes from the field record. A legacy founder may have XP
// earned before the guild began tracking the six jobs for crew bonuses.
const practice=(s,h)=>recorded(s.company.fields[h]);
export function companyPages({btn,cols,heading,tag,para,small,done,esc,training=()=>false}){
  let team='crewRiver',who='mara',pair='steel',role='',page=0,feedback='',drill=null;
  const back=()=>btn('company','Squads & captain orders','','plain');
  const picture=ids=>'<canvas data-company="'+esc(ids.join(','))+'" width="240" height="84" role="img" aria-label="'+
    esc(ids.map(person).join(', ')+' at the guildhall')+'"></canvas>';
  const join=ids=>ids.map(person).join(' · ');
  const icon=h=>'<canvas aria-hidden="true" width="42" height="42" data-company="'+esc(h)+'"></canvas>';
  const member=(h,title,detail='',action='co-person-'+h,style='',disabled=false)=>
    '<button class="sheetAction coMember '+style+'" data-do="'+esc(action)+'"'+(disabled?' disabled':'')+'>'+
    icon(h)+'<span><b>'+esc(title)+'</b>'+(Array.isArray(detail)?detail.map(small).join(''):detail?small(detail):'')+'</span></button>';
  const bio=(s,h)=>post(s,h)+' · '+jobsText[people[h].kind];
  const log=arr=>arr.map(k=>jobsText[k]).join(' · ');
  function duty(s,h,board){
    const team=assignment(s,h),name=crewName(team);
    for(const [trip,label] of [[s.board?.away,'Report ready'],[s.board?.run,'On the trail']]){
      if(trip&&(trip.hero===h||team&&trip.hero===team))
        return [label,crewName(trip.hero),jobsText[trip.kind]].filter(Boolean).join(' · ');
    }
    if(!team)return founders.includes(h)?'Available · Solo or squad':'Reserve · Available';
    if(busy(s,team))return name+' · Partner away';
    if(seats(s,team).length<2)return name+' · Needs a partner';
    const job=squadStatus(s,team,board),standing=standingOrders(s).find(order=>order.hero===team);
    return name+' · '+job.label+(standing?' · '+jobsText[standing.kind]+' order':'');
  }
  function chapter(s,h){
    if(!['jo','ida','vela'].includes(h)||currentAge(s)<3)return '';
    const {cDesk:desk,cSignature:seal}=s.age.results;
    if(!desk&&!seal)return busy(s,h)?'Can volunteer at the chapter desk after field duty.':
      'Can volunteer at the chapter desk without giving up a squad seat.';
    const name=person(h);
    if((seal?.captain||desk?.firstCaptain)===name)return 'Chapter lead · Home seats stay open.';
    if((seal?.deputy||desk?.relief)===name)return 'Chapter deputy · Home seats stay open.';
    return '';
  }
  function coaching(s){
    const size=Math.min(3,currentAge(s)),lessons=lastClass(s);
    return '<div class="coRank"><b>Automatic mentoring · '+size+(size===1?' place':' places')+'</b>'+
      small(lessons.length?'Last class · '+lessonNames(lessons):'Recruits can work straight away and learn at home, even in reserve.')+
      '<details><summary>How lessons work</summary>'+
      small('A squad gets +2 search points per distinct job, up to +12. Nobody needs all six.')+
      small('An available member must already know the skill. Finish a Wisp job or a successful Atlas trip with a member or squad, or complete a standing order. Each can teach the same job to '+(size===1?'one recruit.':'up to '+size+' recruits.'))+
      small(size===1?'The first train adds a second place and lessons in other skills.':
        'If the class has space, '+(size===2?'one recruit can':'up to two recruits can')+' learn another job the guild knows.')+
      (size>=3?small('Give a squad a Master to reserve one of these places for a recruit without a seat. A captain’s chosen pupil goes first.'):'')+
      small('The least experienced get first choice. A lesson grants practice only. Pair techniques and Fen’s trial still require working together.')+
      small('A new story milestone can also bring one lesson through Guild service. Choose Apprenticeship to favor teaching. Waiting adds no practice or supplies.')+'</details></div>';
  }
  const registryCard=(s,h,hero,board)=>{
    const rank=hero?'Level '+hero.level:tricks[skillFor(s,h)];
    return member(h,(s.company.pins.includes(h)?'★ ':'')+person(h)+' · '+post(s,h),
      [duty(s,h,board),jobsText[people[h].kind]+' · '+rank+' · '+practice(s,h).length+'/6 practiced']);
  };
  const grid=(value,leader='')=>'<div class="coOdds">'+jobs.map(k=>
    '<button data-do="up-inspect-'+k+(leader?'-'+leader:'')+'">'+
    esc(jobsText[k])+' <b>'+esc(value(k))+'</b></button>').join('')+'</div>';
  const upgrades=(leader,job)=>btn(leader?'up-inspect-'+job+'-'+leader:'upgrades',
    'Stats & upgrades','Check search chances, bonuses and what to improve.','glow');
  function growth(s,era){
    const r=s.age.results;
    return '<details class="coPractice"><summary>How guild skills grow · '+ageNames[era]+'</summary>'+
      tag('Age I · Founders and squads')+
      small('At level 2 choose a free, retrainable specialty. It adds 6 search points solo. On Wisp trails the first trained seat supplies one skill. Check each member for its effect.')+
      small('Recruits bring their own skill. Each different job practiced across the squad adds 2 search points. Two different jobs together unlock a partner technique for +8 on its chosen job.')+
      (era>=2?tag('Age II · Craft and teaching')+
        small('Permanent founder crafts rise from +6 to +10 on matching work with practice and a story milestone. Only the best matching craft counts. At level 6, the owner can demonstrate a workshop pattern in one step.')+
        small('At 31 XP, a field trial unlocks a Veteran move on led trails. At 38 XP, choose one permanent school for the guild.')+
        small('A trainee can guide a first field outing over lunch, even after learning the job at home. After a signed lesson, Fen adds 8 squad search points on repairs.'): '')+
      (era>=3?tag('Age III · Chapter leadership')+
        small('Founder levels stop at 8. Appoint a chapter or squad Master for reserve lessons and cover at 40 XP. Scouting the two posts gets +5 points each for the scout’s training and craft. The chapter learns from your rescue. Your home squads keep their seats.')+
        [r.cDesk,r.cLesson,r.cSignature,r.cHearthKey].filter(x=>x?.summary).map(x=>small(x.summary)).join('')+
        btn('chapters','Story reports',r.cSignature?'Review the handoff.':'Reach the fourth regional project to hand over the seal.'):'')+
      '</details>';
  }
  function hallPractice(s,members){
    const records=members.map(h=>[h,practice(s,h)]);
    const practiced=k=>records.filter(([,fields])=>fields.includes(k)).map(([id])=>id);
    return '<details class="coPractice"><summary>Fieldwork by job · Practice &amp; stats</summary>'+
      grid(k=>practiced(k).length+'/'+members.length)+
      small('Squads gain 2 search points for each kind of work their members have practiced. Count each kind once.')+
      upgrades()+tag('Plan a trip')+small(trainingRule)+
      jobs.map(k=>{
        const have=practiced(k),need=members.filter(h=>!have.includes(h));
        return btn('ask-'+k,jobsText[k]+' · '+work[k][0],
          [trainingMode(s,k).label,(have.length?'Practiced by '+join(have)+'. ':'')+(need.length?'Still to try · '+join(need):'Everyone has practiced.')]);
      }).join('')+'</details>';
  }
  const activeTeam=(s,id)=>seats(s,id).length>=2;
  const crewButton=(s,id)=>btn('co-crew-'+id,crewName(id)+' · '+seats(s,id).length+'/4',
    seats(s,id).length?join(seats(s,id))+' · '+doctrines[captainFor(s,id).doctrine].name+(busy(s,id)?' · Away':''):'Choose a captain and a second hand.',activeTeam(s,id)?'':'prime');
  // Offer a pair without silently moving anyone out of a saved assignment.
  function seatPair(s,ids,key){
    const {id,open,room,free}=pairSeats(s,ids);
    if(!room){
      return small('Make room for both partners on one Personal squad. Unseating them leaves their skills intact.')+
        crewIds(s).map(id=>crewButton(s,id)).join('');
    }
    if(!free)return small('Finish the current outing first.')+btn('wisp','Check fieldwork');
    if(open.length)return btn('co-form-'+id+'-'+key,'Seat '+join(open),'Join '+crewName(id)+' for a shared job.','prime');
    return key==='apprentice'?btn('ask-repair-'+id,'Mend a crossing',crewName(id)+' · '+trainingMode(s,'repair').label,'prime'):
      btn('wisp-'+id,'Take a trail together','Travel with '+crewName(id)+'.');
  }
  function crewCard(s,id,board){
    const group=seats(s,id),captain=captainFor(s,id),job=squadStatus(s,id,board);
    const label=crewName(id)+' · '+group.length+'/4'+(managed(s,id)?' · '+modeNames[staffing(s,id).mode]:'');
    const order=captain.ready?doctrines[captain.doctrine].name:'Needs a partner';
    const line=group.length?'Captain · '+captain.name+' · '+order:
      managed(s,id)?'Waiting for volunteers':'Choose a captain and a partner.';
    return '<button class="sheetAction coMember" data-do="co-crew-'+id+'">'+(group.length?icon(captain.leader):'')+
      '<span><b>'+esc(label)+'</b>'+small(line)+'<span class="gmDuty">'+dutyBadge(job)+esc(job.detail)+'</span></span></button>';
  }
  function company(s){
    const board=dutyBoard(s),members=register(s),all=crewIds(s),offers=applicants(s);
    const ready=Object.keys(pairs).find(key=>{
      const p=pairState(s,key);return p.ready&&!p.choice;
    });
    const first=founders.find(h=>joined(s,h)&&career(s,h).ready&&!career(s,h).branch);
    const era=currentAge(s),banks=crossingStatus(s),specialty=training(s);
    const summary=all.some(id=>activeTeam(s,id))?'Choose a squad to change seats, captain orders or practice.':
      'Seat two to four people for Wisp trips, Atlas searches or standing orders. The first seat leads.';
    const lesson=s.company.pupil?.stage;
    return cols(heading(ageNames[era]+' · '+members.length+' members','Squads & captain orders')+
      btn('command','Guildmaster',era>=3?'Manage chapters and automatic staffing':'Review squad charters and rank','plain')+
      small(summary)+houseIds(s).map(post=>(all.length>3?tag(houseName(s,post)):'')+chapterSquads(s,post).map(id=>crewCard(s,id,board)).join('')).join('')+
      btn('co-list','Members & recruitment',offers.length?offers.length+' at the door · '+join(offers.slice(0,3)):'Crafts, wishes and assignments')+
      btn('routes','Standing orders',s.landing?standingSummary(s):'Reopen the landing to give an order')+
      (banks.active?btn('crossings','Guild crossings · '+banks.done+'/'+banks.total,
        banks.done===banks.total?'Age I · Resume a watch.':'Age I · Unfinished crossings.'):''),
      tag('Training & partnerships')+schoolLink(s,btn)+
      (first?member(first,person(first)+' · Choose a craft',career(s,first).line,'co-person-'+first,'glow'):'')+
      (specialty?btn('guild','Choose a specialty','A founder is ready for combat training.','glow'):'')+
      (ready?btn('co-bond-'+ready,'Shared memories · '+pairs[ready].name,'Choose a technique for '+join(pairs[ready].ids)+'.','glow'):
        btn('co-bonds','Shared memories','Two different jobs together unlock a technique.'))+
      btn('view-training','Training activities','Find a trip for a member or a squad.')+
      (s.car&&lesson!=='signed'?btn('co-teach','The teaching bench',lesson?'Continue Fen’s relay lesson.':'Teach Fen to diagnose a relay.'):'')+
      (!specialty?btn('guild','Combat training','Change the founders’ specialties.','plain'):'')+
      hallPractice(s,members)+growth(s,era));
  }
  function directoryPage(s){
    const board=dutyBoard(s),all=register(s),offers=applicants(s),door=role==='door'&&offers.length>0;
    const visibleRole=role==='door'?'':role;
    const index=directory(door?offers:all,visibleRole,page);
    const filters=Object.entries({'':'All',...roles}).map(([id,title])=>{
      const n=directory(all,id).total;
      return n?btn('co-role-'+id,title+' '+n,'',!door&&visibleRole===id?'prime':''):'';
    }).join('');
    const next=Object.keys(people).find(h=>!founders.includes(h)&&!joined(s,h)&&!offers.includes(h));
    const options=offers.length?btn('co-role-door','At the door · '+offers.length,'',door?'prime':'glow'):'';
    const heroes=door?{}:roster(s);
    const cards=index.visible.map(h=>door?
      member(h,person(h)+' · '+bio(s,h),applicantLine(s,h)):registryCard(s,h,heroes[h],board)).join('');
    const pins=s.company.pins.filter(h=>joined(s,h));
    return '<div class="guildRegistry">'+heading('Guild registry · '+all.length+' members','Members & recruitment')+
      '<div class="coRow">'+options+filters+'</div>'+
      (door?small('Choose an applicant to welcome them for free. They can help at home without a squad seat.'):'')+
      '<div class="hallRoster">'+cards+'</div>'+
      (index.pages>1?'<div class="coRow">'+btn('co-page-prev','Previous','','',!index.page)+btn('co-page-next','More','','',index.page>=index.pages-1)+'</div>':'')+
      cols(tag('At the table')+
        (pins.length?'<div class="coRow">'+pins.map(h=>btn('co-person-'+h,'★ '+person(h))).join('')+'</div>':'')+
        small('Pin up to four people from their records to find them at the Guildhall.')+
        ((door||!offers.length)&&next?small('Next · '+people[next].gate+' to meet '+person(next)+'.'):'')+
        back(),coaching(s))+'</div>';
  }
  function founderProgress(s,h){
    const hero=roster(s)[h],next=thresholds[hero.level],earned=s.board?.xp?.[h]?.length||0;
    const level='Level '+hero.level+' · '+hero.xp+' XP';
    const specialty=people[h].paths.find(([id])=>id===hero.skill);
    return '<div class="coRank"><b>'+level+'</b>'+
      (next?'<meter aria-label="XP toward level '+(hero.level+1)+'" min="'+thresholds[hero.level-1]+'" max="'+next+'" value="'+hero.xp+'"></meter>'+
        small((next-hero.xp)+' XP to level '+(hero.level+1)) : small('Highest level'))+'</div>'+
      small('Fieldwork · '+earned+'/3 XP. '+(earned<3?'Each of the first three different jobs earns 1 XP. A squad seat counts.':next?'Story milestones continue through Age III.':'Legacy at 40 XP. Later XP keeps a record of service.'))+
      (s.board?.xp?.[h]?.some(k=>!practice(s,h).includes(k))?small('Earlier fieldwork counts for XP and crafts. Squad practice tracks trips made since the guild opened.'):'')+
      btn('school-hero-'+h,'XP & mastery',rankLine(s,h),'plain')+
      (specialty?small(specialty[1]+' · '+specialty[2]):'')+
      btn('train-'+h,specialty?'Change specialty':'Combat training',hero.level<2?'Unlock a specialty at level 2.':
        (specialty?'Retrain for free.':'Choose a specialty.')+' Adds 6 solo search points.');
  }
  function craftProgress(h,card,held){
    const {ready,branch,complete,tried,taught}=card;
    if(!ready)return small(card.first+' or finish two kinds of fieldwork ('+card.fields.length+'/2).')+
      small('Each founder can learn one permanent craft. It helps with searches on matching jobs.')+
      card.branches.map(([,name,k])=>small(name+' · '+jobsText[k])).join('');
    if(!branch)return small('Choose one permanent craft for '+person(h)+'. It helps with matching searches, alone or with a squad.')+
      (held?small('Finish the current outing to choose.'):'')+
      card.branches.map(([id,name,k,detail])=>btn('co-path-'+h+'-'+id,name+' · '+jobsText[k],detail,'glow',held)).join('');
    const [,name,k,,story]=branch;
    return done(name,jobsText[k]+' · +'+(complete?10:6)+' search points')+
      (tried?para(story):'')+
      (complete?done('A letter home',card.letter):
        tag('Practice the craft')+small((tried?'✓ ':'○ ')+'Complete “'+work[k][0]+'”.')+
        (taught?small('✓ '+card.later+' in Age II.'):
          '<details class="choiceEffects"><summary>Show the next milestone · Age II</summary>'+small(card.later+' in Age II to take the practiced craft to +10.')+'</details>'));
  }
  // A missing skill opens the matching briefing. If a recruit still needs
  // seats, keep that one intention in menu history until they can set out.
  const pending=s=>(s.board?.away?btn('return','Read the Wisp report','Collect the result to free the party for another outing.','glow'):'')+
    (s.board?.run?btn('resume','Resume open trail','Finish this trail before leading another. A free party can take a different request.','glow'):'');
  const modes=s=>small(trainingRule)+pending(s);
  function practiceGrid(s,h,leader,inspector,held){
    const fields=practice(s,h),missing=fields.length<jobs.length;
    const team=assignment(s,h);
    const guide=held?'Practice resumes when the party returns.':
      leader?'Plan an outing with '+(crewName(leader)||person(leader)+' alone')+'.':
      team&&busy(s,team)?'A member of '+crewName(team)+' is out. Bring them home to free this squad.':
      'For direct practice, pick a job and a partner. Automatic lessons need no squad seat.';
    const rows=jobs.map(k=>{
      const complete=fields.includes(k),label=jobsText[k],outing=work[k][0];
      const state=complete?(firstOuting(s,h,k)?'Mentored':'Done'):'Open';
      const mode=!complete&&!held&&trainingMode(s,k);
      const action=leader?'ask-'+k+'-'+leader:'co-practice-'+k+'-'+h;
      const inspect='up-inspect-'+k+(inspector?'-'+inspector:'');
      const start=leader?'Practice now':team?'View squad':'Seat squad';
      return '<div><button class="coInspect" data-do="'+inspect+'" aria-label="Inspect '+label+' · '+state+'">'+
        label+' <b>'+state+'</b>'+small(outing)+'</button>'+
        (complete?'<span>✓</span>':held?'<span>On duty</span>':!mode.lead&&!mode.send?'<span>'+esc(mode.reason)+'</span>':
          '<button class="coStart" data-do="'+action+'" aria-label="'+start+' · '+label+' · '+outing+' · '+mode.label+'">'+
          '<b>'+start+'</b><small>'+mode.label+'</small></button>')+'</div>';
    }).join('');
    return tag('Fieldwork · '+fields.length+'/6 practiced'+(founders.includes(h)?'':' · Optional'))+
      (missing?small(guide)+(held?pending(s):modes(s)):'')+
      '<div class="coDrills">'+rows+'</div>'+
      small('Tap a job to inspect it. Each different job covered by the squad adds 2 search points.');
  }
  function practiceSeats(s){
    if(!drill||!joined(s,drill.member))return directoryPage(s);
    const {member:h,kind}=drill,name=person(h);
    const taken=assignment(s,h);
    const list=crewIds(s).map(id=>{
      const group=seats(s,id),label=crewName(id);
      if(taken&&taken!==id)return '';
      if(managed(s,id)&&!taken)return btn('cmd-team-'+id,label,'Switch to Personal to assign a specific recruit.');
      if(busy(s,id)||taken||group.length===4)
        return btn('co-seats-'+id,label,busy(s,id)?'On duty · Check current work':taken?'View squad':'Full · Choose a seat to free');
      return btn('co-add-'+id+'-'+h,'Seat '+name+' with '+label,
        group.length?join(group)+' · '+group.length+'/4 seated':'Empty · Choose a partner next','prime');
    }).join('');
    return cols(heading(jobsText[kind]+' practice',work[kind][0])+picture([h])+
      para(name+' needs a seat and at least one partner. Everyone aboard practices '+jobsText[kind].toLowerCase()+' on the same trip.')+
      btn('co-person-'+h,'Back to '+name,'','plain'),
      tag(trainingMode(s,kind).label)+small(trainingRule)+tag('Choose a squad')+list+small('Review the expedition before anyone sets out.'));
  }
  function memberPage(s){
    if(!joined(s,who)&&!applicants(s).includes(who))return directoryPage(s);
    const h=who,p=people[h],card=career(s,h),teamId=assignment(s,h),held=busy(s,h);
    const free=leaders(s);
    const inspect=free.includes(h)?h:free.includes(teamId)?teamId:'';
    const leader=free.includes(teamId)?teamId:inspect;
    const place=p.home||'Bellwater',pins=s.company.pins,pinned=pins.includes(h);
    const trick=skillFor(s,h);
    const r=s.age.results;
    const work=h==='jo'&&r.apprentice?'Jo runs the hot bench alone. '+(r.apprentice.method==='adapt'?'On shift she replaces the last part when the bins run dry.':'On shift her inspection clears 1 extra wear at Service.'):
      h==='fen'&&r.apprentice?'Fen taught Jo to run the shuttle. The forge can stay open while Fen is in the field.':'';
    const lead=r.shift?.operator===h&&(r.convoy||s.age.files?.convoy)?
      (h==='fen'?'Fen’s watch brings 1 extra starting steam to convoys and trials.':'Ivo’s stores give Mara +1 Arc damage on the convoy.'):'';
    const bioCard=heading(place+' · '+post(s,h),p.name)+picture([h])+tag(jobsText[p.kind]+' squad role')+
      (card?para(p.wish):para([work,lead].filter(Boolean).join(' ')||applicantLine(s,h)))+
      (trick?small('Wisp · '+skillEffect[trick]):'');
    if(!joined(s,h))return cols(bioCard,tag('A place at the hall')+para(p.name+' is ready immediately and can learn from mentors at home. Seat at least one partner to go out together.')+small(trainingRule)+
      btn('co-hire-'+h,'Welcome '+p.name,crewIds(s).some(id=>managed(s,id))?'Free · managed squads may offer a seat':'Free · choose an assignment later','prime')+btn('co-list','Other members','','plain'));
    const crew=teamId?crewButton(s,teamId):crewIds(s).map(id=>managed(s,id)?btn('cmd-team-'+id,crewName(id),'Managed · Choose Personal to seat '+person(h)):btn('co-add-'+id+'-'+h,'Join '+crewName(id),
      seats(s,id).length+'/4 seats filled','',held||busy(s,id)||seats(s,id).length>=4)).join('');
    const prior=s.company.mentors?.[h],desk=chapter(s,h);
    const status='<div class="coRank"><b>'+esc(duty(s,h))+'</b>'+
      (!card?small(nextLesson(s,h))+(prior?small('Last lesson · '+jobsText[prior[1]]+' with '+person(prior[0])):''):'')+
      (desk?small(desk):'')+'</div>'+btn('service','Guild service',occupation(s,h));
    const craft=card?tag('Personal craft')+para(card.line)+craftProgress(h,card,held):
      tag('Automatic mentoring')+para('Ready from day one. Recruits learn at home when guild work returns. One person per skill gives your squad the full practice bonus.')+
      (!teamId?small('In reserve, '+p.name+' keeps the '+post(s,h).toLowerCase()+' post. Time alone adds no practice or production.'):'')+
      small('Standing orders can trigger lessons. Donations give no training. A sent party trains at a marked site only on success.')+
      small('Only founders earn character XP. Take a squad out to target a skill or unlock a pair technique.')+
      (s.car?small('On a first outing for a job, a coaching lunch can put a trainee’s different specialty to work, even after a lesson at home.'):'')+
      (h==='fen'&&s.company.pupil?.stage==='signed'?done('Signed relay lesson','+8 squad search points on repairs.'):'')+
      (h==='fen'?btn('co-teach','The relay lesson'):'');
    const friends=Object.entries(pairs).filter(([,pair])=>pair.ids.includes(h)).map(([key,p])=>{
      const progress=pairState(s,key);
      return btn('co-bond-'+key,p.name,join(p.ids)+' · '+(progress.choice?jobsText[progress.choice[0]]+' +8 together':
        progress.ready?'Choose a technique':progress.fields.length+'/2 shared jobs'));
    }).join('');
    return cols(bioCard+status+((s.company.fields[h]&64)?small('Found a clue'):'')+
      (card?founderProgress(s,h):'')+
      practiceGrid(s,h,leader,inspect,held)+
      btn('co-pin-'+h,pinned?'★ Unpin':'Pin to guildhall',pins.length+'/4 pinned','',!pinned&&pins.length>=4)+
      btn('co-list','Member register','','plain')+back(),
      craft+tag('Assignment')+crew+friends+upgrades(inspect,p.kind));
  }
  const suggestions=(s,id)=>{
    const free=register(s).filter(h=>!assignment(s,h)&&!busy(s,h));
    const current=seats(s,id);
    const near=Object.values(pairs).find(p=>p.ids.every(h=>free.includes(h)||current.includes(h))&&
      (!current.length||p.ids.includes(current[0])));
    return (near?near.ids.filter(h=>free.includes(h)):free).slice(0,2-current.length);
  };
  function crewStats(s,group){
    // Preview the next outing even while seats are locked on the current one.
    const preview=busy(s,team)?{...s,board:{...s.board,away:null,run:null}}:s;
    const plans=Object.fromEntries(jobs.map(k=>[k,crewPlan(preview,team,k)]));
    const {guide,specialty}=plans.survey;
    const fields=recorded(group.reduce((n,h)=>n|s.company.fields[h],0));
    const missing=jobs.filter(k=>!fields.includes(k));
    return (guide?tag('Wisp skill · '+person(guide))+small(skillEffect[specialty]+' The first trained member in seat order supplies this skill.'):
      small('No Wisp skill yet. Train a founder or seat a recruit.'))+
      tag('Squad search points')+grid(k=>plans[k].odds,busy(s,team)?'':team)+
      small('Before gear and town bonuses. The first 70 points count in full. Each additional pair adds 1%, up to 95%.')+
      '<details><summary>How the squad earns points</summary>'+
      small('28 base plus 2 per seat. A matching role adds 12, two or more add 15. A matching captain adds another 4.')+
      small('Only the strongest matching craft and one pair technique count. The squad subtotal stops at 90.')+
      jobs.map(k=>small(jobsText[k]+' · '+plans[k].factors.map(([name,value])=>name+' +'+value).join(' · '))).join('')+'</details>'+
      tag('Practice · +'+2*fields.length+' of 12 points')+
      (missing.length?small('+2 per new job · '+log(missing)):small('All six kinds of work practiced.'))+
      upgrades(busy(s,team)?null:team,people[group[0]].kind);
  }
  function crewPractice(s,group){
    const focus=drill&&joined(s,drill.member)&&!practice(s,drill.member).includes(drill.kind)?drill:null;
    if(focus&&!group.includes(focus.member)){
      const h=focus.member;
      if(managed(s,team))return btn('cmd-team-'+team,'Review managed seats','Switch to Personal to assign '+person(h)+'.');
      if(assignment(s,h))return crewButton(s,assignment(s,h));
      return tag('Practice · '+work[focus.kind][0])+
        (group.length===4?small('Free a seat below for '+person(h)+'. Skills stay with the person.'):
          btn('co-add-'+team+'-'+h,'Seat '+person(h),'Join '+crewName(team)+' for '+jobsText[focus.kind].toLowerCase()+' practice.','prime'));
    }
    if(group.length<2)return focus?tag('Practice · '+work[focus.kind][0])+
      small('Choose a partner for '+person(focus.member)+' to review this outing.'):'';
    const trips=trainingTrips(s,team);
    // Honor the specific lesson the player chose, even if another trip
    // would teach more people or advance a weekly project too.
    const chosen=focus&&trips.find(t=>t.kind===focus.kind);
    const ordered=trips.sort((a,b)=>Number(canPlan(s,b.kind))-Number(canPlan(s,a.kind)));
    const ranked=chosen?[chosen,...ordered.filter(t=>t!==chosen)]:ordered;
    const cards=ranked.map(trip=>{
      const {kind,targets}=trip;
      const goals=targets.filter(t=>!t.training).map(t=>t.label);
      const count=targets.length>1?' · '+targets.length+' goals':'';
      const mode=trainingMode(s,kind),blocked=!mode.lead&&!mode.send;
      return btn('ask-'+kind+'-'+team,(blocked?'After trail · ':'')+work[kind][0]+count,
        [mode.label,trainingSummary(trip,'preview'),...goals],trip===chosen?'prime':'',blocked);
    });
    return '<div class="coTrain">'+tag('Train this squad')+
      (cards.length?modes(s)+cards.slice(0,2).join('')+
        (cards.length>2?'<details><summary>More training · '+(cards.length-2)+'</summary>'+cards.slice(2).join('')+'</details>':''):
        small('No new practice on Wisp trails for this squad.'))+'</div>';
  }
  function captainOrders(s){
    const {name,experience,doctrine}=captainFor(s,team);
    const field=storyCaptain(s).crew===team,chapter=chapterAdvice(s);
    const trained=selectedMethod(s),ally=selectedMethod(s,true);
    const stage=experience===6?'Can anticipate smaller risks.':experience>=3?'Looks ahead in their specialty.':'Three field jobs unlock earlier decisions.';
    return '<details class="coPractice"><summary>Captain orders · '+doctrines[doctrine].name+'</summary>'+
      small(name+' · '+experience+'/6 different jobs in the field. '+stage+' Home lessons count toward squad practice only.')+
      small('Choose a priority for Wisp dispatches. Change it anytime. You still decide whether to follow a discovery.')+
      (staffing(s,team).mode==='auto'&&s.company.doctrines?.[team]?btn('co-doctrine-'+team+'-inherit','Follow chapter orders',doctrines[focusOrders[crewFocus(s,team)]].name):'')+
      Object.entries(doctrines).map(([id,d])=>btn('co-doctrine-'+team+'-'+id,(id===doctrine?'✓ ':'')+d.name,d.detail,id===doctrine?'checked':'',id===doctrine)).join('')+
      (chapter?small('Regional chapter · '+chapterLine(chapter)):'')+
      (s.car?tag('Story expeditions')+
        (field?small(name+' can handle support if you ask during the expedition.'):
          btn('co-story-'+team,'Choose '+name+' for story orders','Currently '+storyCaptain(s).name+'. Applies to future departures.'))+
        btn('fab-tab-teach','Taught methods · '+(trained?patternName(trained):'None assigned'),
          (ally?'Ally · '+patternName(ally)+'. ':'')+'Teach and assign a pattern for automatic use on matching jobs, even while the original stays equipped.','plain'):
        small('For now, the captain uses the squad’s field kit. After the first train you can teach signature techniques in the workshop.'))+
      '</details>';
  }
  function crewPage(s){
    if(!crewIds(s).includes(team))team='crewRiver';
    const group=seats(s,team),held=busy(s,team),full=group.length>=4;
    const regional=currentAge(s)>=3,master=regional&&patron(s,team);
    const deputy=master&&graduates(s,master).find(id=>!busy(s,id));
    const cover=deputy?person(deputy)+(hasLegacy(s,master)?' can cover absences':' can cover at Legacy'):'';
    const school=regional?btn('school-team-'+team,master?'Squad Master · '+person(master):'Choose a squad Master',
      ['Review automatic lessons',cover].filter(Boolean).join(' · '),'plain'):'';
    const open=register(s).filter(h=>!assignment(s,h));
    const ready=group.length>=2,add=ready?[]:suggestions(s,team);
    const auto=managed(s,team);
    const recommended=!auto&&!held&&(!drill||group.includes(drill.member))&&add.length+group.length===2&&add.length?btn('co-form-'+team,'Seat '+join(add),
      'Suggested · '+join([...group,...add])+' can set out together.','prime'):'';
    const seated=group.map((h,i)=>'<div class="coSeat">'+member(h,(i?'':'Captain · ')+person(h),bio(s,h))+
      (auto?'':'<div class="coRow">'+(i?btn('co-captain-'+team+'-'+h,'Captain','','',held):'')+
      btn('co-drop-'+team+'-'+h,'Unseat','','',held)+'</div>')+'</div>').join('');
    return cols(heading('Saved squad · '+group.length+'/4',crewName(team))+
      dutyLink('ops-squad-'+team,'Squad duties',squadStatus(s,team))+
      (regional?btn('cmd-team-'+team,'Squad management · '+modeNames[staffing(s,team).mode],auto?'Choose Personal to edit seats':'Preview automatic staffing and chapter orders','plain'):'')+
      (group.length?picture(group):'')+
      (!held?crewPractice(s,group):'')+
      recommended+
      (ready&&!held?'<div class="coRow">'+btn('wisp-'+team,'Go with Wisp','','prime')+btn('atlas','Explore')+'</div>':'')+
      (held?para('A member is in the field. These figures apply to the next outing.')+pending(s):'')+
      (ready?crewStats(s,group):
       para('Seat two to four people. A captain adds 4 points on matching searches. One person can belong to one squad.'))+
      back(),
      (ready?captainOrders(s):'')+school+(group.length?tag(full?'All seats filled':'Assigned seats')+seated:'')+
      (held?small('Read the report or finish the trail to unlock these seats.'):auto?small('The guild reviews seats after recruitment and fieldwork.'):full?small('Unseat a member to make space. Their craft and memories stay with them.'):
       tag('Available for duty')+(open.filter(h=>h!==drill?.member).map(h=>member(h,'Seat '+person(h),bio(s,h)+' · '+(tricks[skillFor(s,h)]||'In training'),
         'co-add-'+team+'-'+h,'',held||busy(s,h))).join('')||para('Everyone at the guildhall already has a seat.')))+
      btn('co-list','Members & recruitment',applicants(s).length+' applicants')+
      btn('co-bonds','Pair techniques','See who can learn together.')+
      (crewIds(s).length>3?'':crewIds(s).filter(id=>id!==team).map(id=>crewButton(s,id)).join('')));
  }
  function bondsPage(s){
    const p=pairState(s,pair),duo=p.ids.every(h=>joined(s,h));
    const ready=p.ids.every(h=>!busy(s,h));
    const list=Object.entries(pairs).map(([id,record])=>{
      const progress=pairState(s,id);
      return btn('co-bond-'+id,record.name,join(record.ids)+' · '+(progress.choice?'Learned':Math.min(2,progress.fields.length)+'/2'),id===pair?'glow':'');
    }).join('');
    return cols(heading('Shared memories',p.name)+picture(p.ids)+tag(join(p.ids))+
      (p.fields.length?para(p.first)+small('Shared work · '+log(p.fields)):
        para('Seat both members in the same squad and finish two different kinds of fieldwork. Commands and personal outings count equally.'))+
      (p.ready?para(p.scene)+(p.choice?done(p.choice[1],p.choice[2]+' Together · '+jobsText[p.choice[0]]+' +8'):
        small('Choose one lasting technique. It helps with searches when both travel together.')+
        p.choices.map(([k,label])=>btn('co-pair-'+pair+'-'+k,label,jobsText[k],'prime',!ready)).join('')):'')+
      (!duo?btn('co-list','Find both members'):seatPair(s,p.ids,pair))+back(),
      tag('Partners')+list+btn('co-teach','The teaching bench','Help Fen take an independent shift.'));
  }
  function teachPage(s){
    const pupil=s.company.pupil,m=pupil?.mentor||'mara',stage=pupil?.stage;
    let work='';
    if(!s.car||!joined(s,'fen'))work=para('Welcome Fen after the forge. Lessons begin when the first train runs.')+
      (applicants(s).includes('fen')?btn('co-hire-fen-teach','Welcome Fen',post(s,'fen')+' · Free','prime'):'')+
      btn('co-list','Members & recruitment');
    else if(busy(s,'fen'))work=para('Fen is in the field. Finish that job to continue.')+btn('wisp','Check fieldwork');
    else if(!pupil)work=tag('Choose one permanent mentor')+para('The mail relay rattles. Fen holds a wrench to the casing. Who will show Fen how to listen?')+
      small('When Fen signs, the new Wisp skill replaces free dodging, free grounding and protection from heavy blows.')+
      member('mara','Mara · Listen','Follow the faintest rattle. A good ear helps Fen open caches with less effort.','co-lesson-mara','',busy(s,'mara'))+
      member('tess','Tess · Mark the shaft','Mark one turn in chalk. A knack for fittings makes hauling easier.','co-lesson-tess','',busy(s,'tess'));
    else if(stage==='try'){
      work=tag('Field trial')+para('Seat Fen and '+person(m)+' in the same squad. Finish a repair job together to try the test on a working crossing.')+
        seatPair(s,[m,'fen'],'apprentice');
    }else if(stage==='seal'||stage==='signed')work=stage==='signed'?
      done('Fen signs the report','Squads with Fen gain +8 on repairs. Lead with Fen for '+(m==='mara'?'easier caches.':'cheaper hauling.')+' '+person(m)+' can travel independently.')+btn('co-person-fen','Assign Fen'):
      tag('The handoff')+para('Fen tightens the belt. A bag of letters slides down the chute. The blank under “Tested by” is waiting.')+
      btn('co-lesson-sign','Give Fen the stamp','Fen can handle familiar repairs alone. As Wisp guide, Fen trades free dodging, free grounding and protection from heavy blows for '+(m==='mara'?'an easier way to open caches.':'a lighter haul.'),'prime');
    else work=tag(stage==='observe'?'The first pulse':'Fen takes the wrench')+
      para(stage==='observe'?(m==='mara'?'Mara hums in time with the wheel.':'Tess draws a chalk line on the wheel.')+
        ' One knock per turn, even with the belt lifted clear. Where should Fen look?':
        'The next relay is quiet by hand. Under load the pulley spins but the strap stays still. Fen reaches for a tool.')+
      (feedback?para(feedback):'')+btn('co-lesson-bearing','Check the bearing','A chipped race knocks once on every turn.')+
      btn('co-lesson-belt','Tighten the belt','A loose belt slips when it has to carry weight.');
    return cols(heading('The teaching bench','The mail relay')+picture([m,'fen'])+
      para('One lesson. One shared repair. Then a different case for Fen alone.')+
      small('A wrong diagnosis is safe. No supplies are spent and neither person leaves the guild.')+back(),work);
  }
  const views={company,companyList:directoryPage,companyPerson:memberPage,companyCrew:crewPage,companyPractice:practiceSeats,companyBonds:bondsPage,companyTeach:teachPage};
  function select(s,id){
    if(id==='company'){drill=null;return 'company'}
    if(!id.startsWith('co-'))return null;
    const [,cmd,key,h]=id.split('-');
    feedback='';
    if(!['seats','add','form','captain','drop','doctrine','story'].includes(cmd))drill=null;
    switch(cmd){
      case 'practice':{
        if(!jobs.includes(key)||!joined(s,h)||practice(s,h).includes(key)||busy(s,h))return 'companyList';
        drill={member:h,kind:key};
        const assigned=assignment(s,h);
        if(!assigned)return 'companyPractice';
        team=assigned;
        return 'companyCrew';
      }
      case 'seats':team=key;return 'companyCrew';
      case 'list':role='';page=0;return 'companyList';
      case 'role':role=key==='door'||Object.hasOwn(roles,key)?key:'';page=0;return 'companyList';
      case 'page':page=Math.max(0,page+(key==='prev'?-1:1));return 'companyList';
      case 'person':who=key;return 'companyPerson';
      case 'pin':pin(s,key);return 'companyPerson';
      case 'hire':if(hire(s,key))reviewStaffing(s);who=key;return h==='teach'?'companyTeach':'companyPerson';
      case 'path':choosePath(s,key,h);return 'companyPerson';
      case 'doctrine':setDoctrine(s,key,h);team=key;return 'companyCrew';
      case 'story':setStoryCrew(s,key);team=key;return 'companyCrew';
      case 'crew':team=key;return 'companyCrew';
      case 'form':{
        team=key;
        const pupils=h==='apprentice'?[s.company.pupil?.mentor,'fen']:pairs[h]?.ids;
        const open=pupils?.filter(id=>!assignment(s,id))||suggestions(s,team);
        if(open.length+seats(s,team).length<=4&&open.every(id=>joined(s,id)&&!busy(s,id))){
          for(const id of open)arrange(s,team,id,'add');
        }
        return h==='apprentice'?'companyTeach':pupils?'companyBonds':'companyCrew';
      }
      case 'captain':case 'drop':case 'add':team=key;arrange(s,key,h,cmd);return 'companyCrew';
      case 'bonds':return 'companyBonds';
      case 'bond':if(Object.hasOwn(pairs,key))pair=key;return 'companyBonds';
      case 'pair':choosePair(s,key,h);return 'companyBonds';
      case 'teach':return 'companyTeach';
      case 'lesson':
        if(!lesson(s,key))feedback=key==='belt'?'The belt is clear. The knock is still there.':'The bearing turns freely. Watch the strap when the bag arrives.';
        return 'companyTeach';
    }
    return null;
  }
  function paint(s,body){body.querySelectorAll('[data-company]').forEach(paintCompany)}
  function snapshot(){
    const state=[team,who,pair,role,page,drill];
    return ()=>{[team,who,pair,role,page,drill]=state};
  }
  const key=view=>view==='companyPerson'?view+'-'+who:view==='companyCrew'?view+'-'+team:view;
  return {snapshot,key,views,select,paint,planning:()=>!!drill};
}
