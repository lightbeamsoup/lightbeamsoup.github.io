import {currentForge} from './river-notes.js?v=54';
import {rankLine} from './mastery-ui.js?v=59';
import {ageNames,ageTitles,currentAge,crossingStatus,episodeAge} from './guild-library.js?v=59';
import {guideText} from './region-guide.js?v=60';
import {chapterShelves,archiveShelves} from './chapter-shelves.js?v=59';
import {dispatchNotes} from './chronicle.js?v=55';
import {celebrationNote} from './celebrations.js?v=46';
import {assignmentEffects,chapterPerk,gearGuide,signatureDetails,crewDetails,supportName,supportUse} from './gear-guide.js?v=54';
import {keepsakeIndex} from './works-keepsakes.js?v=59';
import {trailGear} from './trail-orders.js?v=55';
import {fieldBrief,fieldReceipt} from './field-orders.js?v=55';
import {kitBrief,majorLoads,openWorkshop} from './field-ui.js?v=60';
import {comparisons,expeditionStats,gearComparison,shipmentEffect} from './gear-compare.js?v=60';
import {newlyFound,blueprint,issued,learned,outfit,equip,signature,heroNames,relics,standards,supplies} from './equipment.js';
import {showMenu,leaveFor} from './menus.js?v=48';
import {bellLine,optionalRecord,exactEffects} from './industry-choices.js?v=59';
import {itemArt} from './keepsakes.js?v=54';
import {isBell,stageTitle,preview} from './industry.js?v=54';
import {episodeStatus} from './chapter-log.js?v=59';
import {fieldKit,members,stats,thresholds,roster} from './guild.js?v=54';
import {skillEffect} from './upgrades.js?v=59';
import {jobsText,tricks} from './company.js?v=55';
import {tools,work} from './board.js?v=57';
import {jobs,paintCrossing} from './assignments.js?v=55';
import {available,titles} from './chapters.js?v=59';
import {scouts,odds} from './campaign.js?v=59';
import {portrait} from './relics.js';

const $=id=>document.getElementById(id);
function add(root,type,cls,text){
  const e=document.createElement(type);e.className=cls;
  if(text)e.textContent=text;
  root.append(e);
  return e;
}
function open(kicker,title,redraw){
  const el=$('pages');
  el.replaceChildren();
  $('folioKicker').textContent=kicker;
  $('folioTitle').textContent=title;
  const finish=showMenu($('folio'),'folio-'+kicker,()=>redraw);
  finish();
  return el;
}
function row(root,title,copy,fn,cls=''){
  const el=add(root,fn?'button':'div','sheetRow '+cls);
  add(el,'b','',title);
  if(copy)add(el,'span','',copy);
  if(fn)el.onclick=()=>{$('folio').close();fn()};
  return el;
}
function bankLink(el,s,start){
  const {done:count}=crossingStatus(s);
  const b=add(el,'button','sheetRow');
  b.dataset.crossings='all';
  add(b,'b','', 'Guild crossings · '+count+'/8 complete');
  add(b,'span','', 'Browse both banks of each job or return with the crew.');
  b.onclick=()=>crossings(s,start);
}
function archiveLink(el,s,start){
  const b=add(el,'button','sheetRow archiveLink');
  b.dataset.archive='open';
  add(b,'b','','Replay archive →');
  add(b,'span','','First reports, crossings and challenges by age');
  b.onclick=()=>archive(s,start);
}
function replayEncounter(id){
  leaveFor(id==='belfry'?'./belfry.html?sail=again':'./generator.html?play=again');
}
function archiveEntry(root,s,item,start){
  const {id,paused,title,reward,line}=item,r=s.age.results[id];
  const card=add(root,'div','savedOuting');
  const report=add(card,'details','');
  const summary=add(report,'summary','');
  add(summary,'b','',title);
  const index=keepsakeIndex(id);
  const keepsake=!paused&&index>=0&&!s.age.keepsakes?.[index]&&
    fieldBrief(id).some(m=>m.id.startsWith('load-')||issued(s,m.id));
  const badges=[reward,keepsake?'Workshop keepsake available':''].filter(Boolean);
  if(badges.length)add(summary,'small','',badges.join(' · '));
  const original=[line,isBell(id)?bellLine(s,id):'',optionalRecord(id,r)||celebrationNote(id,r).replace(/^ · /,''),
    ...dispatchNotes(s,id),fieldReceipt(id,r?.fieldReceipt)].filter(Boolean);
  add(report,'p','',original.join('\n')||'First visit recorded.');
  if(keepsake)add(report,'p','','Use a field order on this replay to earn the project keepsake.');
  const play=add(card,'button','',paused?'Resume':'Replay');
  play.dataset.replay=id;
  play.setAttribute('aria-label',play.textContent+' · '+title);
  play.onclick=()=>{
    $('folio').close();
    if(id==='generator'||id==='belfry')replayEncounter(id);
    else start(id);
  };
}
export function archive(s,start,period,branch){
  const {ages,selected,target}=archiveShelves(s,period,branch);
  period=selected.age;
  const el=open('Guild records','Replay archive',()=>archive(s,start,period,branch));
  const tabs=add(el,'div','chapterFilters');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','Replay age');
  const panels=add(el,'div','archivePanels');
  function draw({age,count,projects}){
    period=age;
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(+b.dataset.period===age));
    panels.replaceChildren();
    const heading=add(panels,'h3','group',ageTitles[age]+' · '+count+(count===1?' replay':' replays'));
    heading.setAttribute('aria-live','polite');
    if(count&&age!==4)add(panels,'p','intro','Tap a title for the first report. Replaying keeps your original choices and XP.'+
      (age>=2?' Fresh replays include free cargo.':''));
    if(age===1)bankLink(panels,s,start);
    if(age===4)row(panels,'Flight log · '+s.ascent.done.length+' reports','Replay a completed journey or follow an open side trip.',()=>$('board').dispatchEvent(new Event('ascent')));
    else if(!count)add(panels,'p','intro','Your first completed outings in this age will appear here.');
    // A regional page opens its own records first. Keep the same ordering
    // when returning from the packing list so menu focus can be restored.
    const groups=target?[...projects].sort((a,b)=>Number(b.name===target)-Number(a.name===target)):projects;
    for(const group of groups){
      const paused=group.entries.some(e=>e.paused);
      const d=add(panels,'details','archiveGroup');
      d.open=group.name===target||paused||count<=4;
      add(d,'summary','',(group.name==='Guild crossings'?'Paired crossings':group.name)+' · '+group.entries.length+(paused?' · Resume':''));
      for(const item of group.entries)archiveEntry(d,s,item,start);
    }
  }
  if(ages.length>1){
    for(const a of ages){
      const b=add(tabs,'button','',ageNames[a.age]);
      b.dataset.period=a.age;
      add(b,'small','',a.count+' filed'+(a.paused?' · '+a.paused+' paused':''));
      b.onclick=()=>draw(a);
    }
  }else tabs.hidden=true;
  draw(selected);
}
export function crossings(s,start,night=false){
  const el=open('Guild assignments · Age I','Eight river crossings',()=>crossings(s,start,night));
  add(el,'p','intro','Finish a job to check off both banks. Preview the art here, then choose your watch at departure. Finish both at night for a star, even on replay.');
  const tabs=add(el,'div','chapterFilters');
  for(const [on,title] of [[false,'Daylight'],[true,'Night watch']]){
    const b=add(tabs,'button','',title);
    b.setAttribute('aria-pressed',String(on===night));
    b.onclick=()=>crossings(s,start,on);
  }
  for(const [key,job] of Object.entries(jobs)){
    const result=s.age.results[key],paused=s.age.files[key];
    add(el,'h3','group',heroNames[job.hero]+' · '+job.job+(result?' · ✓ 2/2':'')+(result?.watchStar||result?.night?' · ★ Night watch':''));
    const grid=add(el,'div','stationPairs');
    for(const [i,[name,goal]] of job.maps.entries()){
      const card=add(grid,'section','');
      const art=add(card,'canvas','');
      art.width=384;art.height=180;
      art.setAttribute('aria-label',name+' · '+goal);
      paintCrossing(art,key,i,night);
      add(card,'h3','',(i+1)+' · '+name);
      add(card,'p','',goal);
    }
    const b=row(el,available(s,key)?(paused?'Resume':result?'Replay both banks':'Start both banks')+' · '+job.job:'Locked · '+job.job,
      !available(s,key)?({jobMara:'Recruit Orin.',jobOrin:'Recruit Orin.',jobTess:'Fit the gears.',jobPip:'Ring the second bell.'})[key]:
      paused?'Return with the saved difficulty.':(result?.watchStar||result?.night?'Night watch recorded. ':'')+'Choose your watch at departure. '+job.prize+(result?' earned.':' on first return.'),
      available(s,key)?()=>start(key):null);
    b.dataset.crossing=key;
  }
}
function jobLink(root,s,id,start,chapter=false){
  const j=jobs[id],r=s.age.results[id];
  const g=gearGuide(s,newlyFound(id));
  const info=(r?g.state+'. ':available(s,id)?j.ask+' ':({jobMara:'Recruit Orin.',jobOrin:'Recruit Orin.',jobTess:'Fit the gears.',jobPip:'Ring the second bell.'})[id]+' ')+
    g.name+' · '+g.personal+' '+g.patternLine;
  const status=episodeStatus(s,id,available(s,id),false);
  const link=row(root,j.job,info,available(s,id)?()=>start(id):null,r?'achieved':'');
  add(link,'small','chapterStatus',status);
  if(chapter)link.dataset.open=id;
}
function overview(el){
  row(el,'Stats & upgrades','See your bonuses, where they come from and what you can still unlock.',()=>$('board').dispatchEvent(new Event('upgrades')));
}
function combatLine(s,id){
  const kit=fieldKit(s),a=stats(kit);
  switch(id){
    case 'mara':return 'Arc · '+a.arc+' damage to each foe. Mend · up to '+a.mend+' health.';
    case 'orin':return 'Harpoon · '+a.hook+' damage and '+a.delay/10+'s delay. Guard · '+a.guard/10+'s.';
    case 'tess':return 'Generator · '+a.work/10+' of 42s complete at the start. Wisp hits deal '+(4-a.shock)+'–'+(5-a.shock)+' damage.'+(kit.lining?' First stall blocked.':'');
    case 'pip':return s.tunnel?(s.sign?'Station sign recovered.':'The tunnel search is complete.'):'Tunnel · '+odds(scouts.find(p=>p.id===id),s)+'% chance to recover the station sign if Pip leads.';
  }
}
export function guild(s,start,save,focus){
  const el=open('Reclamation Guild · Training','The river crew',()=>guild(s,start,save));
  add(el,'p','intro','Distinct milestones earn experience. At level 2, choose a specialty. You can retrain for free before a new assignment.');
  overview(el);
  if(currentAge(s)===1||crossingStatus(s).active)bankLink(el,s,start);
  if(s.orin)row(el,'Quartermaster · '+standards[outfit(s).standard].name,'Choose the standard kit, signatures and a workshop pattern.',()=>locker(s,start,save),'achieved');
  row(el,'Guild hall · People and crews','Recruit, form a team, choose a path or teach an apprentice.',()=>$('board').dispatchEvent(new Event('company')));
  row(el,'Field assignments · Guild board','Lead an outing or dispatch a crew. The first three kinds of fieldwork each earn 1 XP.',()=>$('board').click());
  const crew=roster(s);
  for(const [id,hero] of Object.entries(members)){
    const person=crew[id],locked=waiting(s,id);
    const card=add(el,'section','guildCard');
    card.dataset.hero=id;
    const h=add(card,'div','gHead');
    const face=add(h,'canvas','face');
    if(id!=='pip')portrait(face,id);
    else{
      face.width=face.height=18;
      const c=face.getContext('2d');
      const box=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
      c.beginPath();c.arc(9,9,9,0,Math.PI*2);c.clip();
      box(0,0,18,18,'#21636b');box(3,5,12,10,'#292237');box(5,7,8,7,'#f9b16e');
      box(3,14,12,4,'#25223c');box(6,14,6,2,'#fea955');box(7,16,3,2,'#e66b35');
      box(5,3,8,4,'#48ac84');box(6,2,6,3,'#8bcca1');box(3,5,12,3,'#1d584e');
      box(2,7,14,1,'#f3cb70');box(10,4,2,2,'#ffbb45');box(12,2,1,3,'#fff1b7');
      for(const x of [6,11])box(x,9,1,2,'#341f34');
      box(8,12,2,1,'#9f4336');
    }
    const copy=add(h,'div','gName');
    add(copy,'h3','',hero.name+' · '+hero.role);
    add(copy,'span','rank',locked?(id==='orin'?'Joins after the first loaves':'Joins when two bells ring'):'Level '+person.level+'  ·  '+person.xp+' XP'+(person.level<thresholds.length?'  ·  '+thresholds[person.level]+' for next level':''));
    if(locked)continue;
    add(card,'p','wish',hero.wish);
    const total=add(card,'p','combatLine',combatLine(s,id));
    total.setAttribute('aria-live','polite');
    const active=signature(s,id);
    if(active)add(card,'p','rank',relics[active][1]+' · '+gearGuide(s,active).personal);
    row(card,'XP & mastery →',rankLine(s,id),()=>$('board').dispatchEvent(new CustomEvent('mastery',{detail:id})));
    const line=add(card,'div','training');
    const effects=exactEffects(card);
    for(const [key,title,text,later] of hero.paths){
      const b=add(line,'button','talent');
      b.dataset.train=key;b.disabled=person.level<2;
      b.setAttribute('aria-pressed',String(key===person.skill));
      b.onclick=()=>{
        s.age.skills[id]=key;save();
        total.textContent=combatLine(s,id);
        for(const choice of line.children)choice.setAttribute('aria-pressed',String(choice===b));
        $('guild').classList.toggle('ready',needsTraining(s));
        b.focus({preventScroll:true});
      };
      add(b,'b','',title);add(b,'small','',text);
      add(b,'small','','Wisp · '+tricks[key]);
      const reached=key==='track'?'pass':'convoy';
      if(s.age.files[reached]||s.age.results[reached])add(b,'small','',later);
      add(effects,'b','',title);
      add(effects,'p','',later+' Wisp · '+skillEffect[key]);
    }
    const job=Object.keys(jobs).find(key=>jobs[key].hero===id);
    if(!s.age.results[job]||s.age.files[job])jobLink(card,s,job,start);
    if(person.work.length){
      const detail=add(card,'details','');
      add(detail,'summary','','Experience · '+person.work.length+(person.work.length===1?' milestone':' milestones'));
      for(const w of person.work){
        const label=w.name.replace(/^Fieldwork · (\w+)$/,(_,k)=>'Fieldwork · '+(jobsText[k]||k));
        add(detail,'p','xp',label+'   +'+w.xp+' XP');
      }
    }
  }
  if(focus){
    const card=el.querySelector('[data-hero="'+CSS.escape(focus)+'"]');
    if(card){
      card.tabIndex=-1;card.focus({preventScroll:true});
      card.scrollIntoView({block:'start'});
    }
  }
}
function waiting(s,id){
  return id==='orin'&&!s.orin||id==='pip'&&!s.second;
}
export function needsTraining(s){
  return Object.entries(roster(s)).some(([id,p])=>!waiting(s,id)&&p.level>=2&&!p.skill);
}
export function info(title,copy,coach,effects){
  const el=open('Field notes',title,()=>info(title,copy,coach,effects));
  if(!coach){add(el,'p','long',copy);return}
  add(el,'h3','group','What to notice');
  add(el,'p','long',coach.observation);
  // Local disclosure only. Closing and opening another Hint starts fresh.
  for(const [label,body] of [['Show strategy',coach.strategy],['Show one move',coach.answer],
    [coach.answer?'Field notes · May include a solution':'Read field notes',copy]]){
    if(!body||body===coach.observation)continue;
    const detail=add(el,'details','hintStep');
    add(detail,'summary','',label);
    add(detail,'p','long',body);
  }
  if(effects)add(exactEffects(el),'p','long',effects);
  add(el,'p','long hintFoot','Reading is free. Close to act on the scene or open Scene actions for a list of targets.');
}
function chapterProgress(el,{age,progress}){
  const count=progress.filter(p=>p.done).length;
  const active=progress.findIndex(p=>!p.done);
  const list=add(el,'details','archiveGroup chapterMilestones');
  const summary=add(list,'summary','',ageNames[age]+' · '+ageTitles[age]+' · Chapter list');
  add(summary,'b','',count+'/'+progress.length);
  add(summary,'small','',active>=0?progress[active].name:age===4?'✓ Four projects open for replay':'✓ Main line complete');
  const strip=add(summary,'span','');
  strip.setAttribute('aria-hidden','true');
  for(const [i,p] of progress.entries()){
    add(strip,'i',p.done?'complete':i===active?'current':'');
    const h=add(list,'h3','group chapterHeading',(i+1)+' · '+p.name);
    h.dataset.chapterNumber=i+1;
    const label=p.done?'✓ Complete':i===active?'In progress':'Locked';
    add(h,'small','chapterStatus',label+(p.total?' · '+p.count+'/'+p.total:''));
    if(!p.done){
      const gate=i>active?'Finish '+progress[i-1].name+' first.':'';
      add(list,'p','intro',[gate,p.next?'Next · '+p.next:p.goal].filter(Boolean).join(' '));
    }
  }
}
export function chapters(s,start,returnToTown){
  const book=chapterShelves(s);
  const {age,step,fight,next,saved,optional,practice,earlier}=book;
  const el=open(s.car?'Bellwater · Campaign':'Age I · Rediscovery',s.car?'Campaign chapters':'The three bells',()=>chapters(s,start,returnToTown));
  const names={belfry:'The Drowned Belfry',generator:'Riverworks'};
  const go=id=>!id?returnToTown:names[id]?()=>leaveFor(id==='belfry'?'./belfry.html':'./generator.html'):()=>start(id);
  chapterProgress(el,book);
  if(step){
    const title=fight?(fight.paused?'Resume · ':'')+names[next]:step.title;
    const signature=newlyFound(next),g=signature&&gearGuide(s,signature);
    const detail=[fight?.detail||step.line,next==='exchange'?'':optionalRecord(next),g?'Earn '+g.name+' for '+g.owner+'.':''].filter(Boolean).join(' ');
    const link=row(el,'Next in the story · '+title,detail,step.id==='ascent'?()=>$('board').dispatchEvent(new Event('ascent')):go(next));
    link.id='chapterNext';
    if(next)link.dataset.open=next;
  }else add(el,'p','intro','✓ High Station is open. Optional work stays available.');
  if(saved.length){
    add(el,'h3','group','Resume · '+saved.length);
    for(const {id,age,done,battle} of saved){
      const status=done?'Paused replay':battle?.practice?'Paused practice':'In progress';
      const link=row(el,names[id]||titles[id],battle?.detail||'',battle&&done?()=>replayEncounter(id):go(id));
      link.dataset.open=id;
      add(link,'small','chapterStatus',ageNames[age]+' · '+status);
    }
  }
  if(s.age.results.cPostbag){
    const b=add(el,'button','sheetRow routeOpen');
    b.dataset.region='routes';
    add(b,'b','','Regional routes');
    add(b,'span','',guideText(s));
    b.onclick=()=>$('chapters').dispatchEvent(new CustomEvent('region'));
  }
  function opportunity(root,{id,battle}){
    if(jobs[id]){jobLink(root,s,id,start,true);return}
    const key=Object.keys(relics).find(k=>blueprint(k)===id);
    const g=key&&gearGuide(s,key);
    const detail=battle?.detail||(g?'Teach Fen to copy '+g.name+'. '+g.benefit+'.':optionalRecord(id)||'Take this outing at any time.');
    const link=row(root,names[id]||titles[id],detail,go(id));
    link.dataset.open=id;
    add(link,'small','chapterStatus',battle?.status||episodeStatus(s,id,true,false));
  }
  if(optional.length){
    const panel=add(el,'details','archiveGroup');
    panel.open=optional.length<=3;
    add(panel,'summary','','Optional work · '+optional.length);
    for(const item of optional)opportunity(panel,item);
  }
  if(earlier.length){
    const panel=add(el,'details','archiveGroup');
    add(panel,'summary','','Earlier work · '+earlier.length+' unplayed');
    add(panel,'p','intro','These are still first visits. Their original rewards are available.');
    for(const n of [...new Set(earlier.map(t=>t.age))].sort((a,b)=>b-a)){
      add(panel,'h3','group',ageNames[n]+' · '+ageTitles[n]);
      for(const item of earlier.filter(t=>t.age===n))opportunity(panel,item);
    }
  }
  if(practice.length){
    const panel=add(el,'details','archiveGroup');
    add(panel,'summary','','Practice before the story');
    for(const item of practice)opportunity(panel,item);
  }
  if(age===1&&crossingStatus(s).active)bankLink(el,s,start);
  if(s.ending||s.power||Object.keys(s.age.results).length)archiveLink(el,s,start);
}
function thumbnail(el,k){
  const c=add(el,'canvas','badgeArt');
  c.width=c.height=44;
  itemArt(c,k,22,22);
}
function toggle(el,key,item,title,copy,on,choose,state=on?'Equipped':'Equip'){
  const b=add(el,'button','talent gearChoice');
  b.dataset.equip=key;
  b.setAttribute('aria-pressed',String(on));
  thumbnail(b,item);
  const words=add(b,'span','gearWords');
  add(words,'span','gearState',state);
  add(words,'b','',title);
  for(const line of copy)add(words,'small','',line);
  b.onclick=()=>{if(!on)choose(key)};
  return b;
}
function standardEffect(s,id){
  const trips=Object.keys(work).filter(k=>work[k][2]===id).map(k=>jobsText[k]);
  return crewDetails(s,id,trips.join(' and '));
}
function comparePanel(el,trip,back,change){
  const panel=add(el,'div','gearTrip');
  panel.dataset.tripCompare=trip.id;
  const head=add(panel,'div','tripHead');
  if(back)add(head,'b','tripTitle','Comparing for '+trip.label);
  else{
    const label=add(head,'label','','Compare for');
    label.htmlFor='gearTrip';
    const select=add(head,'select','');
    select.id='gearTrip';
    const groups=new Map();
    for(const [key,title] of trip.options){
      const era=episodeAge(key);
      if(!groups.has(era)){
        const group=add(select,'optgroup','');
        group.label=ageNames[era]+' · '+ageTitles[era];
        groups.set(era,group);
      }
      const option=add(groups.get(era),'option','',title);
      option.value=key;
    }
    select.value=trip.id;
    select.onchange=()=>change(select.value);
  }
  add(panel,'small','tripNote',trip.status+' · '+trip.note);
}
function changes(button,trip,delta){
  const words=button.querySelector('.gearWords')||button;
  const strip=add(words,'span','gearDelta');
  if(words!==button)words.querySelector('small')?.before(strip);
  const title=trip.status==='Next run'?'Next run · '+trip.label:trip.label;
  add(strip,'span','gearCompareTitle',title+' · '+(delta.replaces==='Empty slot'?'Empty slot':'Replaces '+delta.replaces));
  if(delta.gain.length)add(strip,'span','gearGain','Gain · '+delta.gain.join(' · '));
  if(delta.loss.length)add(strip,'span','gearLoss','Lose · '+delta.loss.join(' · '));
  for(const change of delta.techniques)add(strip,'span',change.startsWith('Gain')?'gearGain':change.startsWith('Lose')?'gearLoss':'gearCounts',change);
  if(delta.same)add(strip,'span','gearSame',delta.same);
  if(delta.details.length)add(strip,'span','gearCounts',delta.details.join(' · '));
}
export function locker(s,start,save,back=null,focus=null,choice=null){
  const trip=comparisons(s,back,choice);
  const el=open('Reclamation Guild · Equipment','Quartermaster',()=>locker(s,start,save,back,null,trip.id));
  const kit=outfit(s);
  const before=s.orin&&expeditionStats(s,trip.id);
  const wisp=id=>'✦ Wisp · '+Object.keys(work).filter(k=>trailGear(k).includes(id)).map(k=>jobsText[k]).join(' · ');
  const compare=(b,key)=>changes(b,trip,gearComparison(s,trip.id,key,before));
  const redraw=key=>{
    const target=el.querySelector('[data-equip="'+key+'"]');
    const offset=target?.getBoundingClientRect().top;
    if(!equip(s,key))return;
    save();
    locker(s,start,save,back,null,trip.id);
    const after=el.querySelector('[data-equip="'+key+'"]')||el.querySelectorAll('.gearSection')[1];
    if(key==='stow')after.scrollIntoView({block:'start'});
    else if(offset!==undefined)$('folio').scrollTop+=after.getBoundingClientRect().top-offset;
    after.focus({preventScroll:true});
  };
  if(back)row(el,'Return to dispatch',titles[back],()=>start(back),'achieved');
  const tool=tools[s.board?.tool];
  const book=Object.keys(relics).filter(k=>issued(s,k));
  const recipes=book.filter(k=>learned(s,k));
  const equipped=add(el,'div','manifest');
  thumbnail(equipped,kit.standard);
  const words=add(equipped,'div','gearWords');
  add(words,'b','',standards[kit.standard].name+' · Crew kit');
  add(words,'small','',Object.keys(heroNames).filter(id=>signature(s,id)).length+' / 4 signatures equipped · '+
    (kit.pattern?gearGuide(s,kit.pattern).patternLine:'No shared pattern'));
  if(!s.orin)add(words,'small','',standardEffect(s,kit.standard).join(' '));
  const techniques=trip.covered?[]:fieldBrief(trip.id);
  function otherTools(){
    overview(el);
    if(s.car)row(el,'Industry workshop','Make expedition cargo, teach patterns and collect keepsakes.',openWorkshop);
    row(el,'Wisp · Field tools',(tool?'Equipped · '+tool.join(' · '):'No tool equipped. Choose one for short outings.')+
      ' '+(s.board?.tools.length||0)+' / '+Object.keys(tools).length+' owned.',()=>$('board').dispatchEvent(new Event('kit')));
    row(el,'Research · Tess’s workbench','Prove designs and build new Wisp tools from atlas finds.',()=>$('board').dispatchEvent(new Event('research')));
  }
  if(!s.orin){
    otherTools();
    add(el,'h3','group','Unlock the rest of the armory');
    add(el,'p','long','Restore the mill and bake the first loaves to recruit Orin. Then you can switch crew kits and earn a signature item for each hero.');
    return;
  }
  comparePanel(el,trip,back,id=>{
    locker(s,start,save,back,null,id);
    $('gearTrip').focus({preventScroll:true});
  });
  if(!trip.covered)kitBrief(el,s,trip.id);
  add(el,'p','intro','Tap to switch for free. Changing crew kit also swaps its Wisp and Search bonuses.');
  const jumps=add(el,'div','gearJumps');
  function section(name,text){
    const title=add(el,'h3','group gearSection',text);
    title.tabIndex=-1;
    add(jumps,'button','',name).onclick=()=>{
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'start'});
    };
  }
  section('Kit','Crew kit · '+standards[kit.standard].name);
  const rack=add(el,'div','standardRack');
  for(const [k,model] of Object.entries(standards)){
    const copy=standardEffect(s,k);
    if(trip.industrial){
      if(k===kit.standard)copy[1]=trip.label+' · '+assignmentEffects(trip.id,{standard:k}).effect;
      else copy.pop();
    }
    const b=toggle(rack,k,k,model.name,copy,k===kit.standard,redraw);
    if(k!==kit.standard)compare(b,k);
    b.dataset.goal='kit-'+k;
  }
  const forge=currentForge(s);
  if(forge){
    const lens=forge.tool==='lens';
    row(el,'Permanent · '+(forge.masterwork?'Masterwork ':'')+(lens?'survey lens':'brass brace'),
      (lens?'+'+(forge.masterwork?16:12)+' percentage points on the delegated station sign search.'+(s.tunnel?' Search complete.':''):
        'Generator repairs start '+(forge.masterwork?6:4)+' seconds ahead.')+' Uses no slot.'+
        (forge.commissions?.length===3?' Fen knows both trades.':' Replay The apprentice and fill all three orders for both trades.'),null,'achieved');
  }
  section('Patterns','Workshop patterns · '+recipes.length+' / '+Object.keys(relics).length+' learned');
  add(el,'p','intro',(s.taught?'':'Finish The apprentice with Fen. ')+
    'Copy any signature, even a stored one. Keep the original and every pattern. One shared pattern adds free support in Age II and can bring a stored signature’s technique in Ages II and III.');
  if(!book.length)add(el,'p','intro','Earn a signature below to see its lesson here.');
  else{
    if(s.taught&&recipes.length<book.length)add(el,'p','intro',kit.pattern?
      'New patterns go into storage. Select one here to switch.':'The slot is empty. Fen will select the next pattern you learn.');
    const line=add(el,'div','training');
    for(const k of book){
      const g=gearGuide(s,k);
      let b;
      const technique=techniques.find(a=>a.id===k);
      const use=(trip.industrial?trip.label+' · '+supportUse(g.key,trip.id):g.use)+
        (technique?' · '+technique.phase+' · '+technique.label:'');
      if(g.known){
        const copy=[g.name+' · '+g.bonus];
        if(g.selected||!trip.industrial)copy.push(use);
        b=toggle(line,'issue-'+k,k,g.pattern,copy,g.selected,redraw,
          g.selected?g.status:s.car?'Issue pattern':'Select for Age II');
        if(!g.selected)compare(b,'issue-'+k);
      }else{
        const lesson=s.taught?()=>start(g.lesson):null;
        b=row(line,g.status+' · '+g.pattern,'From '+g.name+' · '+g.bonus+' in Age II',lesson);
        if(!lesson)add(b,'small','gearSource',g.next);
        add(b,'small','patternUse',use);
        if(lesson)b.dataset.study=k;
      }
      add(b.querySelector('.gearWords')||b,'small','patternUse',(s.car?'':'From Age II · ')+wisp(k));
      b.dataset.goal='recipe-'+k;
    }
    if(kit.pattern){
      const b=add(el,'button','sheetRow stowPattern');
      b.dataset.equip='stow';
      add(b,'b','','Put the pattern away');
      add(b,'span','','Leave the shared slot empty. All recipes stay in Gear.');
      compare(b,'stow');
      b.onclick=()=>redraw('stow');
    }
  }
  function inspect(goal){
    const target=el.querySelector('[data-goal="'+CSS.escape(goal)+'"]');
    if(!target)return;
    if(target.tagName!=='BUTTON')target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
  }
  section('Signatures','Signatures · '+book.length+' / '+Object.keys(relics).length+' found');
  add(el,'p','intro','Each hero wears one signature. The first equips automatically. Switch here for free. Patterns work independently. ✦ marks jobs where this item offers a new move on a trail you lead.');
  for(const [id,name] of Object.entries(heroNames)){
    const active=signature(s,id);
    add(el,'h3','group',name+' · '+(active?relics[active][1]:'Empty slot'));
    const line=add(el,'div','training');
    for(const [k,[owner,title,job,source]] of Object.entries(relics)){
      if(owner!==id)continue;
      const g=gearGuide(s,k),copy=signatureDetails(s,k);
      let b;
      if(g.found){
        if(trip.industrial){
          const perk=chapterPerk(trip.id,k);
          if(g.equipped)copy[0]=trip.label+' · '+(perk||'No passive bonus.');
          else copy.shift();
        }
        const technique=techniques.find(a=>a.id===k);
        if(g.equipped&&technique)copy.unshift(technique.phase+' · '+technique.label+' · '+technique.detail);
        copy.push(wisp(k));
        const pair=add(line,'div','gearPair');
        b=toggle(pair,k,k,title,copy,g.equipped,redraw,g.equipped?'Equipped · '+name:'Stored · Equip on '+name);
        if(!g.equipped)compare(b,k);
        const link=add(pair,'button','patternLink',g.patternLine+' →');
        link.onclick=()=>inspect('recipe-'+k);
      }else{
        const ready=available(s,job);
        b=add(line,ready?'button':'div','lockedGear');
        add(b,'span','gearState',ready?'Available':'Locked');
        add(b,'b','',title);
        for(const text of copy)add(b,'small','',text);
        add(b,'small','patternUse',g.patternLine);
        const next=job==='jobTess'?'Fit the gears':job==='jobPip'?'Ring the second bell':'Age II';
        add(b,'small','gearSource',ready?(s.age.files[job]?'Resume · ':'Start · ')+source:next+' · '+source);
        if(ready)b.onclick=()=>{$('folio').close();start(job)};
      }
      b.dataset.goal='signature-'+k;
    }
  }
  section('Tools','Wisp tools & research');
  otherTools();
  if(focus)inspect(focus);
}
export function dispatch(s,id,start,save){
  const v=preview(s,id),el=open(stageTitle(id),titles[id],()=>dispatch(s,id,start,save));
  $('folio').dataset.departure=id;
  const gear=standards[v.kit.standard];
  const source=[];
  if(v.sponsor)source.push('Bell · '+v.sponsor.house+' '+supportName(v.sponsor.choice));
  if(v.kit.pattern){
    const g=gearGuide(s,v.kit.pattern);
    source.push('Pattern · '+g.pattern+' · '+g.bonus+' · '+supportUse(g.key,id));
  }
  const {effect,bonuses}=assignmentEffects(id,v.kit);
  const panel=add(el,'div','manifest');
  thumbnail(panel,v.kit.standard);
  const words=add(panel,'div','gearWords');
  add(words,'b','',gear.name+' · '+effect);
  add(words,'small','',bonuses.length?bonuses.join('\n'):'No passive signature bonuses. Check Techniques for moves.');
  const change=add(panel,'button','repack','Change');
  change.onclick=()=>locker(s,start,save,id);
  kitBrief(el,s,id);
  add(el,'h3','group','Support already packed');
  if(source.length)add(el,'p','intro',source.join('\n'));
  const counts=add(el,'button','supportCounts',Object.entries(v.support).map(([k,n])=>supplies[k].name+' '+n+'/2').join('   ·   '));
  counts.type='button';counts.dataset.supplies='';counts.setAttribute('aria-haspopup','dialog');
  if(id==='gear')add(el,'p','intro','Guards, the Reed charm and Copper lining add up to 3 heat tolerance in total.');
  if(id==='trial')add(el,'p','intro','Starting steam is capped at 8, including bonuses from gear.');
  if(id==='yard'&&s.age.results.yard)add(el,'p','intro','Practice is free. Visit all five households and meet their requests to celebrate. Your first plan and rewards stay as recorded.');
  else add(el,'p','intro','Crew gear is extra. '+(s.age.results[id]?'Practice is free. Keep your first report and earn any missing workshop keepsake.':'Choose a small shipment below to depart, pack a major load, or leave with your kit. '+optionalRecord(id)));
  const jump=add(el,'button','loadJump',id==='exchange'?'Pack a major load · Add a local trip ↓':'Pack a major load ↓');
  jump.onclick=()=>el.querySelector('.majorLoads')?.scrollIntoView({block:'start'});
  const box=add(el,'div','packList'),before=expeditionStats(s,id);
  if(id==='exchange')add(box,'p','intro',before['Possible timetables']+'/81 possible timetables before loading. Small shipments below cover fares only. To run a local trip alongside one bid, choose a major load instead. Missed stories are available on free replay.');
  for(const k of Object.keys(supplies)){
    const name=supplies[k].name,use=supportUse(k,id);
    const {stock,cost,full,capped,ok,detail}=shipmentEffect(s,id,k,before);
    const title=full||capped?name+(full?' · Full':' · At limit'):supportName(k)+' · '+(cost?cost+' '+stock:'Free');
    const b=row(box,title,ok||capped?detail:use+' · '+detail,ok?()=>start(id,k):null);
    b.dataset.pack=k;
  }
  const go=row(box,'Use current kit','Start without a shipment.',()=>start(id,null),'achieved');
  go.dataset.pack='none';
  majorLoads(el,s,id,code=>start(id,code),'instead of a support shipment',()=>dispatch(s,id,start,save));
}
