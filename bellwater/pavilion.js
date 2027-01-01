import {compareStation} from './connection-ui.js?v=55';
import {nextTrip,tripInfo} from './connection.js?v=55';
import {beneficiary,benefits,chapterReady,industryTitle,melodies,nextOrder,phaseOf,projectFor,projects} from './industry.js?v=54';
import {supplies,outfit,relics} from './equipment.js';
import {dedications} from './bells.js?v=54';
import {bellJobs,exactEffects} from './industry-choices.js?v=55';
import {showMenu} from './menus.js?v=48';

const kinds=Object.keys(supplies);
const unlock=['Ride the first train','Finish the second gear','Finish the night crew','Complete the carriage trials'];
const supply=kind=>'+1 '+kind.slice(0,-1);
const shortNames=['River','Casting','Evening','Traveling'];
const category=['Discover','Prove','Teach','Exchange'];

// Bells are earned in project order, but support the same kind of work
// across projects. Never group benefits by the project that unlocked a bell.
export function pavilionModel(s,focus){
  const r=s.age.results,upcoming=nextOrder(s),kit=outfit(s);
  const bells=projects.map(({bell},i)=>{
    const choice=r[bell]?.choice,recorded=!!r[bell],ready=!recorded&&chapterReady(s,bell);
    const jobs=bellJobs(bell),next=jobs.find(k=>projectFor(k)>=i&&!r[k]);
    const options=kinds.map((kind,j)=>({
      kind,house:beneficiary(bell,kind)[0],effect:next?benefits[next][j]:null,
      both:!!kit.pattern&&relics[kit.pattern][6]===kind,
      assignments:jobs.map(k=>({id:k,done:!!r[k],practice:projectFor(k)<i,effect:benefits[k][j]}))
    }));
    return {id:bell,name:shortNames[i],ready,choice,recorded,options,next,unlock:unlock[i],
      role:category[i],picked:options.find(o=>o.kind===choice)};
  });
  const count=bells.filter(b=>b.recorded).length;
  const relevant=upcoming&&projects[phaseOf(upcoming)]?.bell;
  const current=bells.find(b=>b.id===focus)||bells.find(b=>b.ready)||
    bells.find(b=>b.id===relevant)||bells[s.car?3:0];
  return {bells,count,current,upcoming};
}

function add(parent,tag,cls,text){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text)e.textContent=text;
  parent.append(e);
  return e;
}
function bellPortrait(button,bell){
  const art=document.createElement('canvas');
  art.width=384;art.height=180;
  dedications[bell.id].paint(art,{id:bell.id,phase:'intro',choice:bell.choice},null,1);
  const c=add(button,'canvas');
  c.width=164;c.height=112;
  c.setAttribute('aria-hidden','true');
  c.getContext('2d').drawImage(art,110,0,c.width,c.height,0,0,c.width,c.height);
}

export function openPavilion(s,start,story,focus){
  const {bells,count,current:b,upcoming}=pavilionModel(s,focus);
  const dialog=document.getElementById('folio'),pages=document.getElementById('pages');
  document.getElementById('folioKicker').textContent='Prestige · '+(count+Number(!!s.age.results.cStation))+' of '+(s.age.results.lineBell?5:4)+' dedicated';
  document.getElementById('folioTitle').textContent='The bell pavilion';
  pages.replaceChildren();
  if(s.age.results.lineBell){
    const summary=s.age.results.cStation;
    const high=add(pages,'details','ridgeBells');
    high.open=!!(summary||nextTrip(s)==='cStation')&&!focus;
    add(high,'summary',null,summary?'✓ High Station · '+(summary.dedication==='freight'?'Common freight':'Public passage'):'Age III · Compare the two stations');
    compareStation(high,summary?.dedication);
    if(summary)add(high,'p','bellRule',summary.summary);
    else{
      const next=nextTrip(s);
      const visit=add(high,'button','solid',next?'Continue · '+tripInfo(next).title:'Open the exchange');
      visit.onclick=()=>{dialog.close();start(next||'exchange')};
    }
  }
  const grid=add(pages,'div','bellGallery');
  for(const bell of bells){
    const pick=add(grid,'button','bellTile');
    pick.dataset.bell=bell.id;
    pick.setAttribute('aria-pressed',bell===b);
    pick.dataset.state=bell.picked?'signed':bell.ready?'ready':'later';
    bellPortrait(pick,bell);
    add(pick,'b',null,bell.name);
    add(pick,'span',null,bell.role);
    add(pick,'small',null,bell.picked?'✓ '+bell.picked.house:bell.recorded?'Recorded':bell.ready?'Ready to ring':'Locked');
    pick.onclick=()=>openPavilion(s,start,story,bell.id);
  }
  const panel=add(pages,'section','bellDetail');
  panel.setAttribute('aria-live','polite');
  const next=b.next&&industryTitle(b.next);
  add(panel,'h3',null,industryTitle(b.id)+' · '+melodies[b.id][2]);
  function link(label,action){
    const button=add(panel,'button','solid',label);
    button.onclick=()=>{dialog.close();action()};
  }
  if(b.picked){
    add(panel,'p',null,b.picked.house+' · '+supply(b.choice)+' on each matching assignment.'+
      (b.picked.both?' Your equipped pattern fills the second slot on new departures.':''));
    let later;
    for(const job of b.picked.assignments){
      const known=job.done||s.age.files[job.id]||job.id===upcoming;
      const row=add(known?panel:(later??=exactEffects(panel)),'div','bellJob');
      add(row,'b',null,industryTitle(job.id));
      add(row,'span',null,job.effect);
      add(row,'small',null,job.practice?'Practice only':job.done?'✓ Recorded':s.age.files[job.id]?'In progress':job.id===b.next?'Next use':'Later');
    }
    if(b.next&&chapterReady(s,b.next))link((s.age.files[b.next]?'Resume · ':'Open · ')+next,()=>start(b.next));
    else if(!b.next){
      add(panel,'p',null,'This bell’s assignments are complete. Practice keeps your original sponsor.');
      const teaching={scouts:'cFitting',guards:'cDesk',parts:'cHandoff'};
      const target=['cPosts','cTransfer',teaching[b.picked.kind],'cCrossing'][bells.indexOf(b)];
      const {title}=tripInfo(target);
      const detail={firstBell:{scouts:'Scout checks +8 points',guards:'Cover on the platform',parts:'Cover at the relay'},
        ironBell:{scouts:'See the grade ahead',guards:'An escort for the coach',parts:'Greater brake tolerance with a passenger car'},
        crewBell:{scouts:'A spare cord for the line test',guards:'Relief ready at home',parts:'Borrowed repair help'},
        lineBell:{scouts:'Take the pump by pass',guards:'Ferry the class',parts:'Borrow a coupling'}};
      const reached=s.age.results[target]||s.age.files[target]||nextTrip(s)===target;
      add(reached?panel:exactEffects(panel),'p','bellRule','Age III · '+detail[b.id][b.picked.kind]+' · '+title+'.');
      if(reached)link((s.age.results[target]?'Replay · ':'Open · ')+title,()=>start(target));
    }
    else add(panel,'p',null,'Your sponsor will join you again as the story unfolds.');
  }else if(b.recorded){
    add(panel,'p',null,'The dedication is recorded, but this save has no sponsor listed. Practice keeps the original record.');
    link('View chapters',story);
  }else{
    add(panel,'p',null,b.ready?'Choose one permanent sponsor for '+melodies[b.id][2]+'.':b.unlock+' to unlock this dedication.');
    if(upcoming&&b.options[0].assignments.some(a=>a.practice&&a.id===upcoming))
      add(panel,'p','bellRule',industryTitle(upcoming)+' comes before this bell. The bonus will apply there in practice only.');
    if(b.ready)for(const o of b.options){
      const row=add(panel,'div','bellJob');
      add(row,'b',null,o.house);
      add(row,'span',null,beneficiary(b.id,o.kind)[1]);
    }
    const more=exactEffects(panel);
    if(next)add(more,'p',null,'First use · '+next+'.');
    for(const o of b.options){
      const row=add(more,'div','bellJob');
      add(row,'b',null,o.house);
      add(row,'span',null,o.effect);
      add(row,'small',null,supply(o.kind)+(o.both?' · 2/2 on departure':''));
    }
    if(b.ready)link((s.age.files[b.id]?'Resume':'Review')+' the dedication',()=>start(b.id));
    else link('See the next story step',story);
  }
  add(panel,'p','bellRule',(!s.car?'Restore three towers in Age I. Your first train opens these four dedications. ':'')+
    'One bell applies per job. Up to two points of each supply, including your pattern. Ringing keeps your town, crew and gear.');
  showMenu(dialog,'pavilion',()=>()=>openPavilion(s,start,story,b.id),'reset')();
  if(focus)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
