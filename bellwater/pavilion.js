import {beneficiary,benefits,chapterReady,industryTitle,melodies,nextOrder,phaseOf,projectFor,projects} from './industry.js?v=27';
import {supplies,outfit,relics} from './equipment.js';
import {dedications} from './bells.js?v=27';
import {bellJobs} from './industry-choices.js?v=29';
import {showMenu} from './menus.js';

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
  document.getElementById('folioKicker').textContent='Prestige · '+count+' of 4 dedicated';
  document.getElementById('folioTitle').textContent='The bell pavilion';
  pages.replaceChildren();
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
    for(const job of b.picked.assignments){
      const row=add(panel,'div','bellJob');
      add(row,'b',null,industryTitle(job.id));
      add(row,'span',null,job.effect);
      add(row,'small',null,job.practice?'Practice only':job.done?'✓ Recorded':s.age.files[job.id]?'In progress':job.id===b.next?'Next use':'Later');
    }
    if(b.next&&chapterReady(s,b.next))link((s.age.files[b.next]?'Resume · ':'Open · ')+next,()=>start(b.next));
    else if(!b.next)add(panel,'p',null,'All first results recorded. Practice keeps your original sponsor.');
    else add(panel,'p',null,'Next use after more story progress · '+next);
  }else if(b.recorded){
    add(panel,'p',null,'The dedication is recorded, but this save has no sponsor listed. Practice keeps the original record.');
    link('View chapters',story);
  }else{
    add(panel,'p',null,(b.ready?'Choose one sponsor. ':b.unlock+' to unlock this dedication. ')+
      'First use · '+next+'.');
    if(upcoming&&b.options[0].assignments.some(a=>a.practice&&a.id===upcoming))
      add(panel,'p','bellRule',industryTitle(upcoming)+' comes before this bell. The bonus will apply there in practice only.');
    for(const o of b.options){
      const row=add(panel,'div','bellJob');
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
