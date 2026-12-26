import {
  people,founders,roles,jobs,jobsText,tricks,pairs,person,register,directory,applicants,joined,hire,pin,
  crewIds,crewName,seats,assignment,busy,arrange,crewPlan,recorded,career,choosePath,pairState,choosePair,lesson
} from './company.js?v=12';
import {roster} from './guild.js?v=9';
import {paintCompany} from './company-art.js';

export function companyPages({btn,cols,heading,tag,para,small,done,esc,training=()=>false}){
  let team='crewRiver',who='mara',pair='steel',role='',page=0,feedback='';
  const back=()=>btn('company','Back to the guildhall','','plain');
  const picture=ids=>'<canvas data-company="'+esc(ids.join(','))+'" width="240" height="84" role="img" aria-label="'+
    esc(ids.map(person).join(', ')+' at the guildhall')+'"></canvas>';
  const join=ids=>ids.map(person).join(' · ');
  const icon=h=>'<canvas aria-hidden="true" width="42" height="42" data-company="'+esc(h)+'"></canvas>';
  const member=(h,title,detail='',action='co-person-'+h,style='',disabled=false)=>
    '<button class="sheetAction coMember '+style+'" data-do="'+esc(action)+'"'+(disabled?' disabled':'')+'>'+
    icon(h)+'<span><b>'+esc(title)+'</b>'+(detail?small(detail):'')+'</span></button>';
  const bio=h=>people[h].roleName+' · '+jobsText[people[h].kind];
  const log=arr=>arr.map(k=>jobsText[k]).join(' · ');
  const sailing=(s,id)=>busy(s,id)?'Out on duty':'Available';
  const list=(s,h)=>member(h,(s.company.pins.includes(h)?'★ ':'')+person(h)+' · '+people[h].roleName,
    jobsText[people[h].kind]+' · '+(busy(s,h)?'Out on duty':crewName(assignment(s,h))||people[h].home||'Bellwater'));
  const activeTeam=(s,id)=>seats(s,id).length>=2;
  const crewButton=(s,id)=>btn('co-crew-'+id,crewName(id)+' · '+seats(s,id).length+'/4',
    seats(s,id).length?join(seats(s,id))+(busy(s,id)?' · Away':''):'Choose a captain and a second hand.',activeTeam(s,id)?'':'prime');
  // Offer a pair without silently moving anyone out of a saved assignment.
  function seatPair(s,ids,key){
    const placed=[...new Set(ids.map(h=>assignment(s,h)).filter(Boolean))];
    const open=ids.filter(h=>!assignment(s,h));
    const id=placed[0]||crewIds(s).find(id=>!busy(s,id)&&seats(s,id).length+open.length<=4);
    if(!id||placed.length>1||seats(s,id).length+open.length>4){
      return small('Make room for both partners on one crew. Unseating them leaves their skills intact.')+
        crewIds(s).map(id=>crewButton(s,id)).join('');
    }
    if(busy(s,id)||open.some(h=>busy(s,h)))return small('Finish the current outing first.')+btn('wisp','Check fieldwork');
    if(open.length)return btn('co-form-'+id+'-'+key,'Seat '+join(open),'Join '+crewName(id)+' for a shared job.','prime');
    return key==='apprentice'?btn('ask-repair-'+id,'Mend a crossing','Take '+crewName(id)+' to the relay.','prime'):
      btn('wisp-'+id,'Take a trail together','Travel with '+crewName(id)+'.');
  }
  function company(s){
    const members=register(s),all=crewIds(s),offers=applicants(s);
    const ready=Object.keys(pairs).find(key=>{
      const p=pairState(s,key);return p.ready&&!p.choice;
    });
    const face=s.company.pins.filter(h=>joined(s,h));
    const first=founders.find(h=>joined(s,h)&&career(s,h).ready&&!career(s,h).branch);
    const crew=all.find(id=>activeTeam(s,id));
    const line=face.length?face:crew?seats(s,crew):members.slice(0,4);
    const summary=crew?'Your captain keeps the same seats for Wisp, the atlas and guild orders. A member can still go alone when the crew is home.':
      'Give two people a boat and a job. Two different trips together can turn a shared memory into a field technique.';
    return cols(heading((s.car?'Guildhall':'Founding crew')+' · '+members.length+' members','Reclamation Guild')+
      picture(line)+small((face.length?'Pinned · ':'')+join(line))+para(summary)+
      (first?member(first,person(first)+' · Choose a craft',career(s,first).line,'co-person-'+first,'glow'):'')+
      (ready?btn('co-bond-'+ready,pairs[ready].name,'A pair has a new technique to choose.','glow'):'')+
      (face.length?face.map(h=>list(s,h)).join(''):''),
      (training(s)?btn('guild','Choose a specialty','A founder is ready for combat training.','glow'):'')+
      tag('Expedition seats')+all.map(id=>crewButton(s,id)).join('')+
      btn('co-list','Members & recruitment',offers.length?offers.length+' waiting at the hall · '+join(offers.slice(0,3)):'Crafts, wishes and assignments')+
      btn('routes','Standing orders',s.board?.routine?crewName(s.board.routine.hero)+' · '+jobsText[s.board.routine.kind]:'Let a saved crew cover a familiar route.')+
      btn('co-bonds','Shared memories','Two different jobs together unlock a choice.')+
      btn('co-teach','The teaching bench',s.company.pupil?.stage==='signed'?'Fen signs the repair reports.':s.car?'Teach Fen to diagnose a relay.':'Opens with the first train.')+
      (!training(s)?btn('guild','Combat training','Change the founders’ specialties.','plain'):'')+
      '<div class="coRow">'+btn('wisp','Wisp trails')+btn('atlas','Open atlas')+'</div>');
  }
  function directoryPage(s){
    const all=register(s),offers=applicants(s),index=directory(all,role,page);
    const filters=Object.entries({'':'All',...roles}).map(([id,title])=>{
      const n=directory(all,id).total;
      return n?btn('co-role-'+id,title+' '+n,'',role===id?'prime':''):'';
    }).join('');
    const next=Object.keys(people).find(h=>!founders.includes(h)&&!joined(s,h)&&!offers.includes(h));
    return cols(heading('Guild register · '+all.length,'Members')+
      '<div class="coRow">'+filters+'</div>'+index.visible.map(h=>list(s,h)).join('')+
      (index.pages>1?'<div class="coRow">'+btn('co-page-prev','Previous','','',!index.page)+btn('co-page-next','More','','',index.page>=index.pages-1)+'</div>':'')+back(),
      tag('At the door · '+offers.length)+
      (offers.length?offers.map(h=>member(h,person(h)+' · '+bio(h),people[h].line,'co-person-'+h,'glow')).join(''):
        para('Every current applicant has a place at the hall.'))+
      (next?small('Next · '+people[next].gate+' to meet '+person(next)+'.'):'')+
      small('Recruiting is free. Choose who travels and pin up to four people for easy access.'));
  }
  function memberPage(s){
    if(!joined(s,who)&&!applicants(s).includes(who))return directoryPage(s);
    const h=who,p=people[h],card=career(s,h),teamId=assignment(s,h),held=busy(s,h);
    const place=p.home||'Bellwater',pins=s.company.pins,pinned=pins.includes(h);
    const fields=card?.fields||recorded(s.company.fields[h]);
    const trick=card?roster(s)[h].skill:h==='fen'&&s.company.pupil?.stage==='signed'?(s.company.pupil.mentor==='mara'?'track':'start'):p.skill;
    const bioCard=heading(place+' · '+p.roleName,p.name)+picture([h])+tag(jobsText[p.kind]+' · '+(tricks[trick]||'Combat training available'))+
      (card?para(p.wish):para(p.line));
    if(!joined(s,h))return cols(bioCard,tag('A place at the hall')+para(p.name+' can lead a saved crew or lend a hand. '+tricks[p.skill]+' when this skill leads.')+
      btn('co-hire-'+h,'Welcome '+p.name,'Free · choose an assignment later','prime')+btn('co-list','Other members','','plain'));
    const crew=teamId?crewButton(s,teamId):crewIds(s).map(id=>btn('co-add-'+id+'-'+h,'Join '+crewName(id),
      seats(s,id).length+'/4 seats filled','',held||busy(s,id)||seats(s,id).length>=4)).join('');
    const craft=card?tag('Personal craft')+para(card.line)+
      (!card.ready?small(card.first+' or finish two kinds of fieldwork. A crew seat counts.'):
        card.branch?done(card.branch[1],jobsText[card.branch[2]]+' searches +'+(card.complete?10:6))+
          (card.tried?para(card.branch[3]):small('Practice · Finish a '+jobsText[card.branch[2]].toLowerCase()+' job.'))+
          (card.complete?done('A letter home',card.letter):small((card.taught?'✓ ':'')+card.later+' in Industry and practice to reach +10.')):
          small('Choose one lasting method. A matching search gains 6 points alone or with a crew.')+
          card.branches.map(([id,name,k,detail])=>btn('co-path-'+h+'-'+id,name+' · '+jobsText[k],detail,'glow',held)).join('')):
      tag('Crew skill')+para(tricks[trick]+'. Move '+p.name+' to the captain’s seat to lead with this skill.')+
      (h==='fen'?btn('co-teach','The relay lesson'):'');
    const friends=Object.entries(pairs).filter(([,pair])=>pair.ids.includes(h)).map(([key,p])=>btn('co-bond-'+key,p.name,join(p.ids))).join('');
    return cols(bioCard+small(sailing(s,h)+' · '+(fields.length?log(fields):'No fieldwork yet')+((s.company.fields[h]&64)?' · Found a clue':''))+
      btn('co-pin-'+h,pinned?'★ Unpin':'Pin to guildhall',pins.length+'/4 pinned','',!pinned&&pins.length>=4)+
      btn('co-list','Member register','','plain')+back(),craft+tag('Assignment')+crew+friends);
  }
  const suggestions=(s,id)=>{
    const free=register(s).filter(h=>!assignment(s,h)&&!busy(s,h));
    const current=seats(s,id);
    const near=Object.values(pairs).find(p=>p.ids.every(h=>free.includes(h)||current.includes(h))&&
      (!current.length||p.ids.includes(current[0])));
    return (near?near.ids.filter(h=>free.includes(h)):free).slice(0,2-current.length);
  };
  function crewPage(s){
    if(!crewIds(s).includes(team))team='crewRiver';
    const group=seats(s,team),held=busy(s,team),full=group.length>=4;
    const open=register(s).filter(h=>!assignment(s,h));
    const ready=group.length>=2,add=ready?[]:suggestions(s,team);
    const example=crewPlan(s,team,'survey');
    const odds=example?'<div class="coOdds">'+jobs.map(k=>'<div>'+esc(jobsText[k])+' <b>'+crewPlan(s,team,k).odds+'</b></div>').join('')+'</div>'+
      small('Search points before tools, standards and town help. Above 70, each two points adds 1%. The first trained member supplies the Wisp skill.'):'';
    const recommended=!held&&add.length+group.length===2&&add.length?btn('co-form-'+team,'Seat '+join(add),
      'Suggested · '+join([...group,...add])+' can set out together.','prime'):'';
    const seated=group.map((h,i)=>'<div class="coSeat">'+member(h,(i?'':'Captain · ')+person(h),bio(h))+
      '<div class="coRow">'+(i?btn('co-captain-'+team+'-'+h,'Lead','','',held):'')+
      btn('co-drop-'+team+'-'+h,'Unseat','','',held)+'</div></div>').join('');
    return cols(heading('Saved crew · '+group.length+'/4',crewName(team))+
      (group.length?picture(group):'')+
      (held?para('A member is in the field. Read the report or finish the trail before reassigning seats.'):
       ready?tag(tricks[example?.specialty]||'No active specialty')+odds:
       para('Seat two to four people. A captain adds 4 points on matching searches. One person can belong to one crew.'))+
      recommended+
      (ready&&!held?'<div class="coRow">'+btn('wisp-'+team,'Go with Wisp','','prime')+btn('atlas','Explore')+'</div>':'')+
      (full?'':seated)+back(),
      tag(full?'All seats filled':'Available for duty')+
      (full?seated+small('Unseat a member to make space. Their craft and memories stay with them.'):
       open.map(h=>member(h,'Seat '+person(h),bio(h)+' · '+(tricks[people[h].skill||roster(s)[h]?.skill]||'In training'),
         'co-add-'+team+'-'+h,'',held||busy(s,h))).join('')||para('Everyone at the guildhall already has a seat.'))+
      btn('co-list','Members & recruitment',applicants(s).length+' applicants')+
      btn('co-bonds','Pair techniques','See who can learn together.')+
      crewIds(s).filter(id=>id!==team).map(id=>crewButton(s,id)).join(''));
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
        para('Seat both members in the same crew and finish two different kinds of fieldwork. Commands and personal outings count equally.'))+
      (p.ready?para(p.scene)+(p.choice?done(p.choice[1],p.choice[2]+' Together · '+jobsText[p.choice[0]]+' +8'):
        small('Pick a lasting technique. The pair must travel together to use it.')+
        p.choices.map(([k,label,result])=>btn('co-pair-'+pair+'-'+k,label+' · '+jobsText[k]+' +8',result,'prime',!ready)).join('')):'')+
      (!duo?btn('co-list','Find both members'):seatPair(s,p.ids,pair))+back(),
      tag('Partners')+list+btn('co-teach','The teaching bench','Help Fen take an independent shift.'));
  }
  function teachPage(s){
    const pupil=s.company.pupil,m=pupil?.mentor||'mara',stage=pupil?.stage;
    let work='';
    if(!s.car||!joined(s,'fen'))work=para('Welcome Fen after the forge. The first train brings a faulty relay and a chance to teach a diagnosis.')+
      (applicants(s).includes('fen')?btn('co-hire-fen-teach','Welcome Fen','Apprentice smith · Free','prime'):'')+
      btn('co-list','Members & recruitment');
    else if(busy(s,'fen'))work=para('Fen is in the field. Finish that job to continue.')+btn('wisp','Check fieldwork');
    else if(!pupil)work=tag('Permanent · Choose a mentor')+para('The mail relay rattles. Fen holds a wrench to the casing. Who will show Fen how to listen?')+
      member('mara','Mara · Listen','Fen learns to read a vibration. Easier caches instead of impact protection.','co-lesson-mara','',busy(s,'mara'))+
      member('tess','Tess · Mark the shaft','Fen learns quick fitting. Cheaper hauling instead of impact protection.','co-lesson-tess','',busy(s,'tess'));
    else if(stage==='try'){
      work=tag('Field trial')+para('Seat Fen and '+person(m)+' in the same crew. Finish a repair job together to try the test on a working crossing.')+
        seatPair(s,[m,'fen'],'apprentice');
    }else if(stage==='seal'||stage==='signed')work=stage==='signed'?
      done('Fen signs the report','Crews with Fen gain +8 on repairs. Lead with Fen for '+(m==='mara'?'easier caches.':'cheaper hauling.')+' '+person(m)+' can travel independently.')+btn('co-person-fen','Assign Fen'):
      tag('The handoff')+para('Fen tightens the belt. A bag of letters slides down the chute. The blank under “Tested by” is waiting.')+
      btn('co-lesson-sign','Give Fen the stamp','Fen gains the new field skill and +8 on crew repairs. New kinds of faults still come to you.','prime');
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
  const views={company,companyList:directoryPage,companyPerson:memberPage,companyCrew:crewPage,companyBonds:bondsPage,companyTeach:teachPage};
  function select(s,id){
    if(id==='company')return 'company';
    if(!id.startsWith('co-'))return null;
    const [,cmd,key,h]=id.split('-');
    feedback='';
    switch(cmd){
      case 'list':role='';page=0;return 'companyList';
      case 'role':role=Object.hasOwn(roles,key)?key:'';page=0;return 'companyList';
      case 'page':page=Math.max(0,page+(key==='prev'?-1:1));return 'companyList';
      case 'person':who=key;return 'companyPerson';
      case 'pin':pin(s,key);return 'companyPerson';
      case 'hire':hire(s,key);who=key;return h==='teach'?'companyTeach':'companyPerson';
      case 'path':choosePath(s,key,h);return 'companyPerson';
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
  return {views,select,paint};
}
