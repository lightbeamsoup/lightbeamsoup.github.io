import {houses,houseIds,automatic} from './guild-charters.js?v=51';
import {crewName,person,jobs,jobsText} from './company.js?v=54';
import {chapterFocus,houseName} from './guild-command.js?v=54';
import {paintCompany} from './company-art.js?v=51';
import {methods,methodsOpen,canSign,teachingTeams,teacherPresent,teachMethod,signMethod,demonstration,
  methodRecord,firstMethod,methodCover,graduateCover} from './methods.js?v=54';
import {lessonText} from './methods-lessons.js?v=53';

export const methodsHelp={
  methods:[
    ['One method per chapter','Have a local squad show one familiar duty. After the chapter seal, a second squad can prove it under supervision, even as visitors. They keep their regular posts.'],
    ['When it helps','A qualified local squad can take over the signed work. A Legacy graduate can cover one known task while their Master is away. The first signatures stay in the Guildhall album.']
  ],
  methodsLesson:[
    ['Practice first','Seat two free travelers together. One must have practiced this job in the field or in class. Use the practice links for any missing skill.'],
    ['Read the rule','The two squads get different cases. A changed hazard or missing booking may require a safe hold. Try again freely. Demonstrations grant no practice, XP, supplies or route credit.'],
    ['Give authority','Prove the second case, then authorize only that duty. A new signature replaces the current method in this chapter. Existing journeys and the captain’s seal stay untouched.']
  ]
};
const name=r=>person(r.member)+' · '+crewName(r.team);
const authors=r=>name(r)+' taught '+person(r.pupil)+' · '+crewName(r.second);
const order=['rescue','survey','repair','timber','ore','flour'];
const face=h=>'<canvas aria-hidden="true" width="42" height="42" data-company="'+h+'"></canvas>';
export function methodsPages({btn,cols,heading,tag,para,small,esc}){
  let house='home',kind='survey',phase='choose',row=null,answer=null,note='';
  const strip=(h,body)=>'<div class="opsStrip" data-post="'+h+'">'+body+'</div>';
  const card=(h,r)=>strip(h,'<div class="methodSign">'+face(r.member)+face(r.pupil)+
    '<span><b>'+esc(r.title)+'</b>'+small(authors(r))+'</span></div>');
  function availability(s,h,r){
    const personOnDuty=graduateCover(s,h,r.kind)||methodCover(s,h,r.kind);
    if(!personOnDuty)return 'Needs a free local squad with '+jobsText[r.kind]+' practice, or a graduate covering an absent Master.';
    return personOnDuty.founder?person(personOnDuty.member)+' can cover for '+person(personOnDuty.founder)+' · Legacy':
      name(personOnDuty)+' can cover this duty.';
  }
  function index(s){
    const checks=canSign(s);
    const chapters=houseIds(s).map(h=>{
      const active=methodRecord(s,h),draft=demonstration(s,h);
      return btn('methods-'+h,houseName(s,h)+' →',[
        ...(active?['Signed · '+active.title,availability(s,h,active)]:['No signed method yet.']),
        ...(draft?['Taught · '+draft.title+' · '+(checks?'Prove with another squad':'Waiting for the seal')]:[])
      ]);
    }).join('');
    const cards=houses.map(h=>{
      const first=firstMethod(s,h);
      return first?tag(houseName(s,h))+card(h,first):'';
    }).join('');
    return cols(heading('Guildhall · Age III','Chapter methods')+
      para('Choose a chapter, teach a familiar job and let a second squad prove it without your help.')+
      chapters+btn('operations','Operations →','Review jobs and staffing.','plain'),
      tag(checks?'Chapter seal earned':'First, teach the duty')+
      small(checks?'Keep one active method in each chapter. A new signature replaces the previous permission.':
        'Demonstrate now. Signing the seal in A Guild Beyond Home opens the second trial.')+
      para('Rescue or Survey can release a guide for Public passage. Repair can arrange a porter for Common freight.')+
      (checks?btn('flight','Rehearse departure →','Compare both High Station choices with your actual crews.'):'')+
      (cards?tag('First signatures')+cards:'')+
      btn('school','Founder schools →','Check appointments and graduates.','plain'));
  }
  function picker(s,guest){
    const teams=teachingTeams(s,house,kind,guest);
    const label=guest?'Prove with ':'Teach with ';
    const ready=teams.filter(t=>!t.reason);
    const needs=teams.filter(t=>t.reason);
    const choices=ready.map(t=>btn('method-'+(guest?'trial-':'begin-')+t.team,label+crewName(t.team),
      person(t.member)+' · '+jobsText[kind])).join('');
    const blocked=needs.map(t=>t.reason==='Practice this job first'?
      btn('ask-'+kind+'-'+t.team,crewName(t.team)+' · Practice '+jobsText[kind]+' →','Choose a Wisp trail with this squad.','plain'):
      btn('co-crew-'+t.team,crewName(t.team)+' →',t.reason,'plain')).join('');
    if(!teams.length)return btn('command','Post a squad here →','Choose a captain and at least one partner.');
    return tag(guest?'2 · Another squad takes over':'1 · Local demonstration')+
      (guest?small('A visiting squad keeps its own posting. The first team observes from shore.'):'')+
      choices+(blocked?(choices?'<details class="methodWaiting"><summary>Other squads · '+needs.length+'</summary>'+blocked+'</details>':
      small('Each squad needs two free travelers and one member with matching practice.')+blocked):'');
  }
  function prompt(s,lesson){
    const trial=phase==='trial',q=lesson[phase],ok=answer===q[3];
    return cols(heading(lesson.setting,methods[kind])+
      strip(house,'<div class="methodSign">'+face(row.member)+'<span>'+tag(trial?'2 · Independent trial':'1 · Demonstration')+
        '<b>'+esc(name(row))+'</b></span></div>'+para(q[0]))+
      (ok?btn('method-save-'+(trial?'sign':'teach'),trial?'Authorize this method':'Record the lesson',
        trial?'Give this chapter permission for this familiar duty only.':'Recall this demonstration for the second squad.','prime'):
        [0,1].map(i=>btn('method-answer-'+i,q[1+i])).join(''))+
      btn('method-cancel','Leave the exercise','','plain'),
      tag('Field rule')+para(lesson.rule)+
      (answer!==null?'<div class="methodReply" role="status">'+tag(ok?'✓ '+person(row.member)+' · Ready':'Hold · Try again')+
        para(ok?q[5]:q[4])+'</div>':'')+
      (trial?small('The instructor stays ashore. The second squad handles this case on its own.'):'')+
      warning(s,trial));
  }
  function warning(s,trial){
    const old=trial?methodRecord(s,house):demonstration(s,house);
    return old?small((trial?'Signing replaces the active method':'Recording replaces the earlier demonstration')+' · '+old.title+
      '. '+(trial?'First signatures stay in the album.':'Any signed method stays active until you authorize its replacement.')):'';
  }
  function lessonPage(s){
    const active=methodRecord(s,house),draft=demonstration(s,house);
    const lesson=lessonText(s,house,kind);
    if(phase!=='choose')return prompt(s,lesson);
    const match=draft?.kind===kind,proved=active?.kind===kind;
    const buttons='<div class="opsPicks">'+order.map(k=>'<button data-do="method-kind-'+k+'" aria-pressed="'+(k===kind)+'">'+
      esc(jobsText[k])+'</button>').join('')+'</div>';
    const left=heading(houseName(s,house),'Chapter methods')+buttons+
      strip(house,tag(lesson.setting)+'<b>'+esc(methods[kind])+'</b>'+para(lesson.rule)+small(lesson.duty))+
      small('Free exercise · no XP, cargo or field practice.')+
      btn('methods','All chapters →','','plain');
    let right=note?'<div class="methodReply" role="status">'+esc(note)+'</div>':'';
    if(match){
      right+=tag('✓ Demonstrated')+para(name(draft))+
        (!canSign(s)?small('Earn the seal in A Guild Beyond Home to prove the method.'):
        !teacherPresent(s,house)?btn('co-crew-'+draft.team,'Review '+crewName(draft.team)+' →',
          'Bring the instructor home with their original squad, or teach with another team.'):picker(s,true))+
        '<details class="methodWaiting"><summary>Change instructor</summary>'+picker(s,false)+'</details>';
    }else if(!proved)right+=picker(s,false);
    if(active){
      right+=tag('Signed · '+jobsText[active.kind])+card(house,active)+small(availability(s,house,active));
      if(proved)right+=btn('flight','Rehearse departure →','Check who can cover the ground duties.')+
        btn('ops-house-'+house,'Chapter operations →','Set the chapter’s regular duty.','plain');
    }
    if(draft&&!match)right+=btn('method-kind-'+draft.kind,'Continue · '+draft.title,name(draft)+' demonstrated this duty.','plain');
    return cols(left,right);
  }
  function reset(){phase='choose';row=null;answer=null;note=''}
  function select(s,id){
    if(!automatic(s))return null;
    if(id==='methods'){reset();return 'methods'}
    if(!id.startsWith('method-')&&!id.startsWith('methods-'))return null;
    const [prefix,act,arg]=id.split('-');
    if(prefix==='methods'){
      if(!methodsOpen(s,act)||arg&&!jobs.includes(arg))return null;
      house=act;kind=arg||demonstration(s,house)?.kind||methodRecord(s,house)?.kind||chapterFocus(s,house);
      reset();
    }else if(!methodsOpen(s,house))return null;
    else if(act==='kind'&&jobs.includes(arg)){kind=arg;reset()}
    else if(act==='cancel')reset();
    else if(act==='begin'||act==='trial'){
      const trial=act==='trial';
      if(trial&&(!canSign(s)||!teacherPresent(s,house)||demonstration(s,house).kind!==kind))return null;
      const team=teachingTeams(s,house,kind,trial).find(t=>t.team===arg&&!t.reason);
      if(!team)return null;
      reset();phase=trial?'trial':'teach';row=team;
    }else if(act==='answer'&&row&&(arg==='0'||arg==='1'))answer=Number(arg);
    else if(act==='save'&&row&&answer===lessonText(s,house,kind)[phase][3]){
      const trial=phase==='trial';
      if(arg!==(trial?'sign':'teach'))return null;
      const success=(trial?signMethod:teachMethod)(s,house,kind,row.team,row.member);
      reset();
      note=!success?'The roster changed. Check both squads before trying again.':
        trial?'✓ Signed · '+methods[kind]:'✓ Taught · '+methods[kind];
    }else return null;
    return 'methodsLesson';
  }
  const snapshot=()=>{
    const saved=[house,kind,phase,row,answer];
    return ()=>{[house,kind,phase,row,answer]=saved;note=''};
  };
  const key=view=>view==='methodsLesson'?view+'-'+house:view;
  const paint=(s,body)=>body.querySelectorAll('[data-company]').forEach(paintCompany);
  return {views:{methods:index,methodsLesson:lessonPage},select,snapshot,key,paint};
}
