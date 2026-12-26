import {members,thresholds,roster} from './guild.js';
import {jobs} from './assignments.js';
import {available,titles} from './chapters.js';
import {slot,otherTown,switchTown} from './campaign.js?v=5';
import {portrait} from './relics.js';

const $=id=>document.getElementById(id);
function add(root,type,cls,text){
  const e=document.createElement(type);e.className=cls;
  if(text)e.textContent=text;
  root.append(e);
  return e;
}
function open(kicker,title){
  const el=$('pages');
  el.replaceChildren();
  $('folioKicker').textContent=kicker;
  $('folioTitle').textContent=title;
  if(!$('folio').open){$('folio').showModal();$('folio').scrollTop=0}
  return el;
}
function row(root,title,copy,fn,cls=''){
  const el=add(root,fn?'button':'div','sheetRow '+cls);
  add(el,'b','',title);
  if(copy)add(el,'span','',copy);
  if(fn)el.onclick=()=>{$('folio').close();fn()};
  return el;
}
function jobLink(root,s,id,start){
  const j=jobs[id],r=s.age.results[id];
  const info=r?j.prize+' · '+j.perk:available(s,id)?j.ask:({jobMara:'Recruit Orin.',jobOrin:'Recruit Orin.',jobTess:'Fit the gears.',jobPip:'Ring the second bell.'})[id];
  row(root,(r?'✓ ':s.age.files[id]?'Resume · ':'')+j.job,info,available(s,id)?()=>start(id):null,r?'achieved':'');
}
export function guild(s,start,save){
  const el=open('Reclamation Guild · Training','The river crew');
  add(el,'p','intro','Distinct milestones earn experience. At level 2, choose a specialty. You can retrain for free before a new assignment.');
  const crew=roster(s);
  for(const [id,hero] of Object.entries(members)){
    const person=crew[id],locked=waiting(s,id);
    const card=add(el,'section','guildCard');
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
    add(copy,'span','rank',locked?(id==='orin'?'Joins after the first loaves':'Joins when two bells ring'):'Level '+person.level+'  ·  '+person.xp+' XP'+(person.level<5?'  ·  '+thresholds[person.level]+' for next level':''));
    if(locked)continue;
    add(card,'p','wish',hero.wish);
    const line=add(card,'div','training');
    for(const [key,title,text] of hero.paths){
      const b=add(line,'button','talent');
      b.dataset.train=key;b.disabled=person.level<2;
      b.setAttribute('aria-pressed',String(key===person.skill));
      b.onclick=()=>{
        s.age.skills[id]=key;save();
        for(const choice of line.children)choice.setAttribute('aria-pressed',String(choice===b));
        $('guild').classList.toggle('ready',needsTraining(s));
        b.focus({preventScroll:true});
      };
      add(b,'b','',title);add(b,'small','',text);
    }
    const job=Object.keys(jobs).find(key=>jobs[key].hero===id);
    jobLink(card,s,job,start);
    if(person.work.length){
      const detail=add(card,'details','');
      add(detail,'summary','','Experience · '+person.work.length+(person.work.length===1?' milestone':' milestones'));
      for(const w of person.work)add(detail,'p','xp',w.name+'   +'+w.xp+' XP');
    }
  }
}
function waiting(s,id){
  return id==='orin'&&!s.orin||id==='pip'&&!s.second;
}
export function needsTraining(s){
  return Object.entries(roster(s)).some(([id,p])=>!waiting(s,id)&&p.level>=2&&!p.skill);
}
export function info(title,copy,spots,choose){
  const el=open('Field notes',title);
  add(el,'p','long',copy||'Tap the scene to inspect a marker. Each decision saves automatically.');
  if(spots.length){
    add(el,'h3','group','Actions in the scene');
    for(const spot of spots)row(el,spot.label,'',spot.disabled?null:()=>choose(spot.id));
  }
}
export function chapters(s,start){
  const el=open('Age I · Rediscovery','The three bells');
  add(el,'p','intro','Play at your own pace. Resume any unfinished job here. Replays keep your first outcome.');
  const r=s.age.results;
  const count=[s.ending,r.reedbank||s.taught,s.second,r.survey||s.tunnel,s.car].filter(Boolean).length;
  add(el,'p','intro',count+' of 5 chapters complete · '+Object.keys(jobs).filter(k=>r[k]).length+' of 4 guild jobs');
  function entry(id,hint){
    const detail=r[id]?.summary||hint;
    const prefix=r[id]?'✓ ':s.age.files[id]?'Resume · ':'';
    const b=row(el,prefix+titles[id],detail,available(s,id)?()=>start(id):null,r[id]?'achieved':'');
    b.dataset.open=id;
  }
  add(el,'h3','group','I · The river wakes');
  entry('mill','Trace a fault, restore the drive and give Mara a morning off.');
  row(el,'The Drowned Belfry',s.ending?'First bell restored · Return to the river.':s.orin?'Recover the gears.':'Practice · Recruit Orin for the campaign.',()=>location.href='./belfry.html'+(s.ending?'?sail=again':''));
  add(el,'h3','group','II · The far bank');
  entry('order','Fit the gears to run a shift with Tess.');
  entry('reedbank','Build a landing and cross the river to meet Lysa.');
  add(el,'h3','group','III · The second bell');
  entry('forge','Bring Lysa home. Teach Fen, make a field tool and cast a clapper.');
  add(el,'h3','group','IV · The missing road');
  entry('survey','Ring the second bell, then head out with Pip.');
  add(el,'h3','group','V · The first departure');
  row(el,'Riverworks',s.power?'Tess brought the generator online.':s.tunnel?'Use the signal key.':'Practice · Find the tunnel key to restore power.',()=>location.href='./generator.html');
  entry('signal','Restore power to commission a signal line.');
  entry('departure','Ring the third bell and ride the first train to Reedbank.');
  if(s.car)add(el,'p','intro','Age I complete · '+(s.car==='people'?'Passenger service':'Freight service'));
  add(el,'h3','group','Guild assignments');
  for(const id of Object.keys(jobs))jobLink(el,s,id,start);
  add(el,'h3','group','Saved towns · Slot '+slot);
  const other=otherTown();
  row(el,other?'Open town '+(3-slot):'Start a second town',other?'Keep this save and switch to the other town.':'Keep this town and play from the beginning in a separate slot.',switchTown);
}
