import {blueprint,issued,learned,outfit,equip,signature,heroNames,relics,standards,supplies} from './equipment.js';
import {itemArt} from './keepsakes.js';
import {projects,commissions,benefits,stageTitle,progress,preview,inheritance,ageComplete} from './industry.js';
import {members,thresholds,roster} from './guild.js?v=9';
import {jobs} from './assignments.js?v=6';
import {available,titles} from './chapters.js?v=13';
import {slot,otherTown,switchTown} from './campaign.js?v=13';
import {townName} from './towns.js';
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
  if(!$('folio').open)$('folio').showModal();
  $('folio').scrollTop=0;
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
  if(s.orin)row(el,'Quartermaster · '+standards[outfit(s).standard].name,'Choose the standard kit, signatures and a workshop pattern.',()=>locker(s,start,save),'achieved');
  row(el,'Guild hall · People and crews','Recruit, form a team, choose a path or teach an apprentice.',()=>$('board').dispatchEvent(new Event('company')));
  row(el,'Field assignments · Guild board','Lead an outing or dispatch a crew. The first three kinds of fieldwork each earn 1 XP.',()=>$('board').click());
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
    add(copy,'span','rank',locked?(id==='orin'?'Joins after the first loaves':'Joins when two bells ring'):'Level '+person.level+'  ·  '+person.xp+' XP'+(person.level<thresholds.length?'  ·  '+thresholds[person.level]+' for next level':''));
    if(locked)continue;
    add(card,'p','wish',hero.wish);
    const active=signature(s,id);
    if(active)add(card,'p','rank',relics[active][1]+' · '+relics[active][4]);
    if(person.level>=6)add(card,'p','rank','Mentor · Can teach a pattern to Fen on request.');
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
  const el=open(s.car?'Bellwater · Campaign':'Age I · Rediscovery',s.car?'The two ages':'The three bells');
  add(el,'p','intro','Play at your own pace. Resume any unfinished job here. Replays keep your first outcome.');
  const r=s.age.results;
  const count=[s.ending,r.reedbank||s.taught,s.second,r.survey||s.tunnel,s.car].filter(Boolean).length;
  const completed=count+' of 5 chapters complete · '+Object.keys(jobs).filter(k=>r[k]).length+' of 4 guild jobs';
  function entry(id,hint){
    const detail=r[id]?.summary||hint;
    const prefix=r[id]?'✓ ':s.age.files[id]?'Resume · ':'';
    const b=row(el,prefix+titles[id],detail,available(s,id)?()=>start(id):null,r[id]?'achieved':'');
    b.dataset.open=id;
  }
  if(s.car){
    add(el,'h3','group','Age II · Industry');
    const done=progress(s).reduce((a,b)=>a+b,0);
    add(el,'p','intro',done+' of 9 assignments · '+projects.filter(p=>r[p.bell]).length+' of 4 dedications');
    for(const [i,p] of projects.entries()){
      add(el,'h3','group',(i===3?'Finale':(i+1)+'')+' · '+p.name);
      entry(p.bell,'Prestige · Choose a permanent benefit without resetting the town.');
      for(const id of p.ids)entry(id,commissions[id][1]);
    }
    if(ageComplete(s))add(el,'p','long',inheritance(s).join('\n'));
    add(el,'h3','group','Age I · Rediscovery');
  }
  add(el,'p','intro',completed);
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
  if(s.taught&&Object.keys(relics).some(k=>issued(s,k))){
    add(el,'h3','group','Pattern book');
    for(const k of Object.keys(relics))if(issued(s,k))entry(blueprint(k),'Copy '+relics[k][1]+' with Fen.');
  }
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
function toggle(el,key,item,title,copy,on,choose){
  const b=add(el,'button','talent gearChoice');
  b.dataset.equip=key;
  b.setAttribute('aria-pressed',String(on));
  thumbnail(b,item);
  const words=add(b,'span','gearWords');
  add(words,'b','',title);
  add(words,'small','',copy);
  b.onclick=()=>choose(key);
  return b;
}
export function locker(s,start,save,back=null){
  const el=open('Reclamation Guild · Equipment','Quartermaster');
  const kit=outfit(s);
  const redraw=key=>{
    const top=$('folio').scrollTop;
    if(!equip(s,key))return;
    save();
    locker(s,start,save,back);
    $('folio').scrollTop=top;
    el.querySelector('[data-equip="'+key+'"]')?.focus({preventScroll:true});
  };
  if(back)row(el,'Return to dispatch',titles[back],()=>start(back),'achieved');
  row(el,'Research · Tess’s workbench','Prove a design and build field tools from atlas finds.',()=>$('board').dispatchEvent(new Event('research')));
  row(el,'Wisp · Field tools',(s.board?.tools.length||0)+' / 7 recovered · Choose one tool for all short outings.',()=>$('board').dispatchEvent(new Event('kit')));
  if(!s.orin){
    add(el,'p','long','Bake the first loaves for Orin to open the quartermaster’s stores. Gear belongs to the whole guild. Only your named heroes choose a personal keepsake.');
    return;
  }
  add(el,'p','intro','One kit for the crew. One signature per hero. Change either for free. A trip already underway keeps its original equipment.');
  add(el,'h3','group','Standard issue');
  const rack=add(el,'div','standardRack');
  for(const [k,model] of Object.entries(standards))toggle(rack,k,k,model.name,model.text,k===kit.standard,redraw);
  const book=Object.keys(relics).filter(k=>issued(s,k));
  add(el,'h3','group','Workshop · '+(kit.pattern?relics[kit.pattern][5]:'No pattern issued'));
  if(!s.taught)add(el,'p','intro','Once Fen has a workshop, turn a signature into a pattern for the rest of the guild.');
  else if(!book.length)add(el,'p','intro','Finish a guild job or recover an artifact in Industry to start a pattern.');
  else{
    add(el,'p','intro','Fen keeps every recipe. Choose one pattern for the next Industry assignment. The hero keeps the original, even if you switch signatures.');
    const line=add(el,'div','training');
    for(const k of book){
      const [,, ,,,product,bonus]=relics[k];
      if(learned(s,k))toggle(line,'issue-'+k,k,product,'+1 '+supplies[bonus].name.toLowerCase(),kit.pattern===k,redraw);
      else{
        const id=blueprint(k);
        const b=row(line,(s.age.files[id]?'Resume · ':'Teach · ')+product,'+1 '+supplies[bonus].name.toLowerCase()+' from '+relics[k][1],()=>start(id));
        b.dataset.study=k;
      }
    }
    if(kit.pattern)row(el,'Put the pattern away','Leave the shared slot empty.',()=>redraw('stow'));
  }
  for(const [id,name] of Object.entries(heroNames)){
    add(el,'h3','group',name+' · '+(signature(s,id)?'Signature':'Standard issue'));
    const line=add(el,'div','training');
    for(const [k,[owner,title,,source,copy]] of Object.entries(relics)){
      if(owner!==id)continue;
      if(issued(s,k))toggle(line,k,k,title,copy,kit[k],redraw);
      else{
        const b=add(line,'div','lockedGear');
        add(b,'b','',title);add(b,'small','',source+' · Unclaimed');
      }
    }
    const job=Object.keys(jobs).find(k=>jobs[k].hero===id);
    if(!s.age.results[job])jobLink(el,s,job,start);
  }
}
export function dispatch(s,id,start,save){
  const v=preview(s,id),el=open(stageTitle(id),titles[id]);
  const gear=standards[v.kit.standard];
  const source=[];
  if(v.sponsor)source.push(v.sponsor.house+' +1 '+v.sponsor.choice);
  if(v.kit.pattern)source.push(relics[v.kit.pattern][5]+' +1 '+relics[v.kit.pattern][6]);
  const panel=add(el,'div','manifest');
  thumbnail(panel,v.kit.standard);
  const words=add(panel,'div','gearWords');
  add(words,'b','',gear.name);
  add(words,'small','',Object.keys(relics).filter(k=>v.kit[k]).map(k=>relics[k][1]).join(' · ')||'No personal signatures');
  const change=add(panel,'button','repack','Change');
  change.onclick=()=>locker(s,start,save,id);
  if(source.length)add(el,'p','intro',source.join('  ·  '));
  add(el,'p','intro',s.age.results[id]?'Practice · No costs or duplicate rewards.':'Add one shipment or leave with your kit. Each type of support caps at two before gear.');
  const box=add(el,'div','packList');
  for(const [i,k] of Object.keys(supplies).entries()){
    const name=supplies[k].name,use=benefits[id][i];
    const {stock,cost,full,ok,reason}=preview(s,id,k);
    const title=full?name+' · Full':'+1 '+name+' · '+(cost?cost+' '+stock:'Free');
    const b=row(box,title,use+' · '+(full?'Already supplied':cost?s[stock]+' in store':reason),ok?()=>start(id,k):null);
    b.dataset.pack=k;
  }
  const go=row(box,'Use current kit','Start without a shipment.',()=>start(id,null),'achieved');
  go.dataset.pack='none';
}
