import {ageNames,ageTitles,currentAge,crossingStatus,replayGroups,episodeAge} from './guild-library.js?v=47';
import {guideText} from './region-guide.js?v=47';
import {regions,connectionIds,tripInfo,connected} from './connection.js?v=47';
import {assignmentEffects,chapterPerk,gearGuide,signatureDetails,crewDetails,supportName,supportUse} from './gear-guide.js?v=46';
import {keepsakeIndex} from './works-keepsakes.js?v=47';
import {trailGear} from './trail-orders.js?v=47';
import {fieldBrief} from './field-orders.js?v=47';
import {kitBrief,majorLoads,openWorkshop} from './field-ui.js?v=47';
import {comparisons,expeditionStats,gearComparison,shipmentEffect} from './gear-compare.js?v=47';
import {newlyFound,issued,learned,outfit,equip,signature,heroNames,relics,standards,supplies} from './equipment.js';
import {showMenu,leaveFor} from './menus.js?v=43';
import {bellLine,optionalRecord,exactEffects} from './industry-choices.js?v=47';
import {itemArt} from './keepsakes.js?v=46';
import {projects,commissions,stageTitle,progress,preview,inheritance,ageComplete,route} from './industry.js?v=46';
import {campaignStep} from './guidance.js?v=47';
import {riverChapters,episodeStatus,standaloneProgress} from './chapter-log.js?v=47';
import {fieldKit,members,stats,thresholds,roster} from './guild.js?v=46';
import {skillEffect} from './upgrades.js?v=47';
import {jobsText,tricks} from './company.js?v=47';
import {tools,work} from './board.js?v=47';
import {jobs,paintCrossing} from './assignments.js?v=47';
import {available,titles} from './chapters.js?v=47';
import {slot,otherTown,switchTown,scouts,odds} from './campaign.js?v=47';
import {townName} from './towns.js?v=32';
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
  // A town switch replaces the current page, including the menu entry.
  if(fn===switchTown)el.onclick=fn;
  else if(fn)el.onclick=()=>{$('folio').close();fn()};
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
  const link=add(el,'button','sheetRow archiveLink');
  link.dataset.archive='open';
  add(link,'b','','Replay archive →');
  add(link,'span','','Guild crossings and completed outings by age');
  link.onclick=()=>archive(s,start);
}
function ageTabs(root,numbers,selected,select,caption){
  const tabs=add(root,'div','chapterFilters');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label',caption);
  for(const n of numbers){
    const b=add(tabs,'button','',ageNames[n]);
    b.dataset.period=n;
    b.setAttribute('aria-pressed',String(n===selected));
    b.onclick=()=>{select(n);tabs.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.period===n)))};
  }
}
function replayEncounter(id){
  leaveFor(id==='belfry'?'./belfry.html?sail=again':'./generator.html?play=again');
}
export function archive(s,start,period){
  const groups=replayGroups(s);
  const ages=[1,2,3].filter(n=>n<=currentAge(s));
  const paused=groups.find(g=>g.entries.some(e=>e.paused));
  period=period||paused?.age||groups.filter(g=>ages.includes(g.age)).at(-1)?.age||1;
  const el=open('Guild records','Replay archive',()=>archive(s,start,period));
  add(el,'p','intro','Replay without changing choices or collecting XP twice. Earn watch marks and, in Age III, storm assists. Resume with the crew you sent.'+(s.car?' Pack a major load for free on a fresh replay. Use gear or cargo to earn a workshop keepsake once per project.':''));
  const count=n=>groups.filter(g=>g.age===n).reduce((sum,g)=>sum+g.entries.length,0);
  const panels=add(el,'div','archivePanels');
  function draw(n){
    period=n;
    panels.replaceChildren();
    const total=count(n);
    add(panels,'h3','group',ageTitles[n]+' · '+total+(total===1?' replay':' replays'));
    if(n===1)bankLink(panels,s,start);
    if(!total)add(panels,'p','intro','Completed outings will appear here. Open Chapters to start one.');
    for(const group of groups.filter(g=>g.age===n)){
      const d=add(panels,'details','archiveGroup');
      d.open=group.entries.some(e=>e.paused)||group.name==='Guild crossings'||total<=4;
      add(d,'summary','',(group.name==='Guild crossings'?'Replay paired banks':group.name)+' · '+group.entries.length+(group.entries.some(e=>e.paused)?' · Resume':''));
      for(const item of group.entries){
        const btn=row(d,item.title,item.line,()=>startReplay(item.id),'achieved');
        btn.dataset.replay=item.id;
        const index=keepsakeIndex(item.id);
        if(!item.paused&&index>=0&&!s.age.keepsakes?.[index]&&fieldBrief(item.id).some(m=>m.id.startsWith('load-')||issued(s,m.id)))
          add(btn,'small','chapterStatus','Workshop keepsake available · Use a field order');
        add(btn,'small','chapterStatus',(item.paused?'Resume':'Replay')+(item.reward?' · '+item.reward:''));
      }
    }
    if(n===1&&s.almanac.answered)row(panels,'The Answering Bell','Replay the festival on the quay.',()=>$('journalFestival').click());
    row(panels,'Open Chapters','See the story and unfinished work.',()=>$('chapters').click());
  }
  function startReplay(id){
    if(id==='generator'||id==='belfry')replayEncounter(id);
    else start(id);
  }
  const bar=add(el,'div','');
  el.insertBefore(bar,panels);
  ageTabs(bar,ages,period,draw,'Replay age');
  draw(period);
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
  archiveLink(el,s,start);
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
    if(person.level>=6)add(card,'p','rank','Mentor · Can teach a pattern to Fen on request.');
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
export function info(title,copy,spots,choose,effects){
  const el=open('Field notes',title,()=>info(title,copy,spots,choose,effects));
  if(copy||!effects)add(el,'p','long',copy||'Tap the scene to inspect a marker. Each decision saves automatically.');
  if(effects)add(exactEffects(el),'p','long',effects);
  if(spots.length){
    add(el,'h3','group','Actions in the scene');
    for(const spot of spots)row(el,spot.label,'',spot.disabled?null:()=>choose(spot.id));
  }
}
export function chapters(s,start,returnToTown,unfinished=false,period=currentAge(s)){
  const el=open(s.car?'Bellwater · Campaign':'Age I · Rediscovery',s.car?'Campaign chapters':'The three bells',()=>chapters(s,start,returnToTown,unfinished,period));
  const r=s.age.results;
  const completed=riverChapters(s);
  const encounters=standaloneProgress(s);
  const sail=()=>leaveFor('./belfry.html'+(s.ending?'?sail=again':''));
  const defend=()=>s.power?replayEncounter('generator'):leaveFor('./generator.html');
  const step=campaignStep(s);
  const next=step?.id.startsWith('episode-')?step.id.slice(8):'';
  if(step){
    const belfry=!s.age.legacy&&s.orin&&!s.ending;
    const generator=!s.age.legacy&&s.tunnel&&!s.power;
    const fight=belfry?encounters.belfry:generator?encounters.generator:null;
    const go=belfry?sail:generator?defend:next?()=>start(next):returnToTown;
    const title=fight?(fight.paused?'Resume · ':'')+(belfry?'The Drowned Belfry':'Riverworks'):step.title;
    const link=row(el,'Next in the story · '+title,fight?.detail||step.line,go);
    link.id='chapterNext';
  }
  archiveLink(el,s,start);
  const eras=Array.from({length:currentAge(s)},(_,i)=>i+1);
  if(eras.length>1)ageTabs(el,eras,period,n=>{period=n;filter(unfinished)},'Chapter age');
  const filters=add(el,'div','chapterFilters');
  const all=add(filters,'button','','All in this age');
  const openNow=add(filters,'button','','Unfinished');
  const hint=add(el,'p','intro');
  const firstRow=el.children.length;
  const bands=[];
  function band(n){bands.push({n,from:el.children.length-firstRow})}
  function header(index,title){
    const done=completed[index-1],active=completed.indexOf(false)===index-1;
    const h=add(el,'h3','group chapterHeading',title);
    h.dataset.chapterNumber=index;
    add(h,'small','chapterStatus',done?'✓ Complete':active?'In progress':'Locked');
  }
  function encounter(id,name,go){
    const {done,status,detail}=encounters[id];
    const b=row(el,name,detail,go,done?'achieved':'');
    b.dataset.open=id;
    add(b,'small','chapterStatus',status);
  }
  function entry(id,hint,current=false){
    const record=connected(id)?'':optionalRecord(id,r[id]);
    const detail=(current?hint:r[id]?.summary||hint)+(record?' '+record:'');
    const unlocked=available(s,id);
    const prior=route.indexOf(id);
    const requires=!unlocked&&prior>0?'Finish '+titles[route[prior-1]]+' first. ':'';
    const b=row(el,titles[id],requires+detail,unlocked?()=>start(id):null,r[id]?'achieved':'');
    b.dataset.open=id;
    add(b,'small','chapterStatus',episodeStatus(s,id,unlocked,next===id));
  }
  if(currentAge(s)===3){
    band(3);
    add(el,'h3','group','Age III · Connection'+(r.cStation?' · ✓ Main line complete':''));
    add(el,'p','intro',connectionIds.filter(k=>r[k]).length+' of 21 outings · '+(r.cStation?'The chapter keeps your first timetable.':'Keep your town and its four bell dedications. A free field route is always available.'));
    if(r.cPostbag){
      const b=add(el,'button','sheetRow routeOpen');
      b.dataset.region='routes';
      add(b,'b','','Regional routes');
      add(b,'span','',guideText(s));
      b.onclick=()=>$('chapters').dispatchEvent(new CustomEvent('region'));
    }
    for(const [i,[name,goal]] of regions.entries()){
      add(el,'h3','group',(i+1)+' · '+name);
      for(const id of connectionIds.filter(k=>tripInfo(k).project===i)){
        const prev=connectionIds[connectionIds.indexOf(id)-1]||'exchange';
        entry(id,available(s,id)?goal:'Finish '+titles[prev]+' to open this outing.');
      }
    }
  }
  if(s.car){
    band(2);
    add(el,'h3','group','Age II · Industry'+(ageComplete(s)?' · ✓ Complete':''));
    const done=progress(s).reduce((a,b)=>a+b,0);
    add(el,'p','intro',done+' of 9 assignments · '+projects.filter(p=>r[p.bell]).length+' of 4 dedications. Replays let you explore missed paths. Your first choices, rewards and discoveries stand.');
    for(const [i,p] of projects.entries()){
      add(el,'h3','group',(i===3?'Finale':(i+1)+'')+' · '+p.name);
      entry(p.bell,bellLine(s,p.bell),true);
      for(const id of p.ids){
        const key=newlyFound(id),g=key&&gearGuide(s,key);
        entry(id,commissions[id][1]+(g?' Earn '+g.name+' for '+g.owner+'. '+g.personal+' '+g.patternLine:''));
      }
    }
    if(ageComplete(s))add(el,'p','long',inheritance(s).join('\n'));
    patterns(2);
  }
  band(1);
  if(s.car)add(el,'h3','group','Age I · Rediscovery · ✓ Complete');
  bankLink(el,s,start);
  add(el,'p','intro',completed.filter(Boolean).length+' of 5 chapters complete · '+Object.keys(jobs).filter(k=>r[k]).length+' of 4 guild jobs');
  header(1,'I · The river wakes');
  entry('mill','Trace a fault, restore the drive and give Mara a morning off.');
  encounter('belfry','The Drowned Belfry',sail);
  header(2,'II · The far bank');
  entry('order','Fit the gears to run a shift with Tess.');
  entry('reedbank','Build a landing and cross the river to meet Lysa.');
  header(3,'III · The second bell');
  entry('forge','Bring Lysa home. Teach Fen, make a field tool and cast a clapper.');
  header(4,'IV · The missing road');
  entry('survey','Ring the second bell, then head out with Pip.');
  header(5,'V · The first departure');
  encounter('generator','Riverworks',defend);
  entry('signal','Restore power to commission a signal line.');
  entry('departure','Ring the third bell and ride the first train to Reedbank.');
  if(s.car)add(el,'p','intro','Age I complete · '+(s.car==='people'?'Passenger service':'Freight service'));
  add(el,'h3','group','Guild assignments');
  for(const id of Object.keys(jobs))jobLink(el,s,id,start,true);
  patterns(1);
  function patterns(n){
    const keys=Object.keys(relics).filter(k=>issued(s,k)&&episodeAge(relics[k][2])===n);
    if(!s.taught||!keys.length)return;
    add(el,'h3','group','Pattern book');
    for(const k of keys){
      const g=gearGuide(s,k);
      entry(g.lesson,g.name+' · '+g.benefit+'. '+g.next,true);
    }
  }
  // Keep headings for matching rows only. The next story action remains
  // available even when it belongs in town, outside the episode list.
  const list=[...el.children].slice(firstRow);
  for(const [i,{n,from}] of bands.entries())
    for(const item of list.slice(from,bands[i+1]?.from))item.dataset.era=n;
  const remaining=list.filter(item=>{
    const id=item.dataset.open;
    if(!id||item.tagName!=='BUTTON')return false;
    const fight=encounters[id];
    return fight?fight.paused||!fight.done&&!fight.practice:!!s.age.files[id]||!r[id];
  });
  function filter(on){
    unfinished=on;
    all.setAttribute('aria-pressed',String(!on));
    openNow.setAttribute('aria-pressed',String(on));
    const left=remaining.filter(item=>+item.dataset.era===period).length;
    openNow.textContent='Unfinished · '+left;
    hint.textContent=on?(left?'Available first runs and saved trips in '+ageNames[period]+'.':'No unfinished chapters available in '+ageNames[period]+'.'):
      'Replays keep the first outcome. Optional jobs and atlas notes never block the next chapter.';
    let heading;
    for(const item of list){
      if(item.tagName==='H3')heading=item;
      item.hidden=+item.dataset.era!==period||on&&!remaining.includes(item);
      if(on&&!item.hidden&&heading)heading.hidden=false;
    }
  }
  all.onclick=()=>filter(false);
  openNow.onclick=()=>filter(true);
  filter(unfinished);
  add(el,'h3','group','Saved towns · Slot '+slot+(s.name?' · '+s.name:''));
  const other=otherTown(),name=townName(other?.name);
  const title='Open town '+(3-slot)+(name?' · '+name:'');
  row(el,other?title:'Start a second town',other?'Keep this save and switch to the other town.':'Keep this town and play from the beginning in a separate slot.',switchTown);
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
  const techniques=fieldBrief(trip.id);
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
  kitBrief(el,s,trip.id);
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
  const forge=s.age.results.forge;
  if(forge){
    const lens=forge.tool==='lens';
    row(el,'Permanent · '+(forge.masterwork?'Masterwork ':'')+(lens?'survey lens':'brass brace'),
      (lens?'+'+(forge.masterwork?16:12)+' percentage points on the delegated station sign search.'+(s.tunnel?' Search complete.':''):
        'Generator repairs start '+(forge.masterwork?6:4)+' seconds ahead.')+' Uses no slot.',null,'achieved');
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
  const jump=add(el,'button','loadJump','Pack a major load ↓');
  jump.onclick=()=>el.querySelector('.majorLoads')?.scrollIntoView({block:'start'});
  const box=add(el,'div','packList'),before=expeditionStats(s,id);
  if(id==='exchange')add(box,'p','intro',before['Possible timetables']+'/81 possible timetables before loading. Includes local trips and your partner’s free trip.');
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
