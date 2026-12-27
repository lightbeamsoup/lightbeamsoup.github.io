import {blueprint,issued,learned,outfit,equip,signature,heroNames,relics,standards,supplies} from './equipment.js';
import {showMenu,leaveFor} from './menus.js';
import {itemArt} from './keepsakes.js';
import {projects,commissions,benefits,stageTitle,progress,preview,inheritance,ageComplete} from './industry.js';
import {fieldKit,members,stats,thresholds,roster} from './guild.js?v=9';
import {jobsText} from './company.js?v=12';
import {tools,work} from './board.js?v=12';
import {jobs} from './assignments.js?v=6';
import {available,titles} from './chapters.js?v=13';
import {slot,otherTown,switchTown,scouts,odds} from './campaign.js?v=13';
import {townName} from './towns.js';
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
function jobLink(root,s,id,start){
  const j=jobs[id],r=s.age.results[id];
  const info=r?j.prize+' · '+j.perk:available(s,id)?j.ask:({jobMara:'Recruit Orin.',jobOrin:'Recruit Orin.',jobTess:'Fit the gears.',jobPip:'Ring the second bell.'})[id];
  row(root,(r?'✓ ':s.age.files[id]?'Resume · ':'')+j.job,info,available(s,id)?()=>start(id):null,r?'achieved':'');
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
    if(active)add(card,'p','rank',relics[active][1]+' · '+relics[active][4]);
    if(person.level>=6)add(card,'p','rank','Mentor · Can teach a pattern to Fen on request.');
    const line=add(card,'div','training');
    for(const [key,title,text] of hero.paths){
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
    }
    const job=Object.keys(jobs).find(key=>jobs[key].hero===id);
    jobLink(card,s,job,start);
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
export function info(title,copy,spots,choose){
  const el=open('Field notes',title,()=>info(title,copy,spots,choose));
  add(el,'p','long',copy||'Tap the scene to inspect a marker. Each decision saves automatically.');
  if(spots.length){
    add(el,'h3','group','Actions in the scene');
    for(const spot of spots)row(el,spot.label,'',spot.disabled?null:()=>choose(spot.id));
  }
}
export function chapters(s,start){
  const el=open(s.car?'Bellwater · Campaign':'Age I · Rediscovery',s.car?'The two ages':'The three bells',()=>chapters(s,start));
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
  row(el,'The Drowned Belfry',s.ending?'First bell restored · Return to the river.':s.orin?'Recover the gears.':'Practice · Recruit Orin for the campaign.',()=>leaveFor('./belfry.html'+(s.ending?'?sail=again':'')));
  add(el,'h3','group','II · The far bank');
  entry('order','Fit the gears to run a shift with Tess.');
  entry('reedbank','Build a landing and cross the river to meet Lysa.');
  add(el,'h3','group','III · The second bell');
  entry('forge','Bring Lysa home. Teach Fen, make a field tool and cast a clapper.');
  add(el,'h3','group','IV · The missing road');
  entry('survey','Ring the second bell, then head out with Pip.');
  add(el,'h3','group','V · The first departure');
  row(el,'Riverworks',s.power?'Tess brought the generator online.':s.tunnel?'Use the signal key.':'Practice · Find the tunnel key to restore power.',()=>leaveFor('./generator.html'));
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
  add(words,'span','gearState',on?'Equipped':'Equip');
  add(words,'b','',title);
  add(words,'small','',copy);
  b.onclick=()=>{if(!on)choose(key)};
  return b;
}
function standardEffect(id){
  const trips=Object.keys(work).filter(k=>work[k][2]===id).map(k=>jobsText[k]);
  const effect={
    field:'Reedbank · +1 oar turn per reach. Wisp · caches cost 1 less stamina and risky moves get +10 points.',
    rigging:'Foundry · +1 wood. Wisp · heavy loads cost 1 less stamina.',
    ward:'Belfry and generator · +0.5s Guard. Wisp · prevent 1 damage per sentry hit.'
  };
  return effect[id]+' Search · +10 points for '+trips.join(' and ')+'.';
}
const extraName=k=>'+1 '+supplies[k].name.toLowerCase().slice(0,-1);
export function locker(s,start,save,back=null){
  const el=open('Reclamation Guild · Equipment','Quartermaster',()=>locker(s,start,save,back));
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
  const tool=tools[s.board?.tool];
  const book=Object.keys(relics).filter(k=>issued(s,k));
  const recipes=book.filter(k=>learned(s,k));
  const equipped=add(el,'div','manifest');
  thumbnail(equipped,kit.standard);
  const words=add(equipped,'div','gearWords');
  add(words,'b','',standards[kit.standard].name+' · Crew kit');
  add(words,'small','',Object.keys(heroNames).filter(id=>signature(s,id)).length+' / 4 signatures equipped · '+
    (kit.pattern?relics[kit.pattern][5]:'No shared pattern'));
  if(!s.orin)add(words,'small','',standardEffect(kit.standard));
  overview(el);
  row(el,'Wisp · Field tools',(tool?'Equipped · '+tool.join(' · '):'No tool equipped. Choose one for short outings.')+
    ' '+(s.board?.tools.length||0)+' / '+Object.keys(tools).length+' owned.',()=>$('board').dispatchEvent(new Event('kit')));
  row(el,'Research · Tess’s workbench','Prove designs and build new Wisp tools from atlas finds.',()=>$('board').dispatchEvent(new Event('research')));
  if(!s.orin){
    add(el,'h3','group','Unlock the rest of the armory');
    add(el,'p','long','Restore the mill and bake the first loaves to recruit Orin. Then you can switch crew kits and earn a signature item for each hero.');
    return;
  }
  add(el,'p','intro','Switch gear for free. Trips already underway keep their original equipment.');
  const jumps=add(el,'div','gearJumps');
  function section(name,text){
    const title=add(el,'h3','group gearSection',text);
    title.tabIndex=-1;
    add(jumps,'button','',name).onclick=()=>{
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'start'});
    };
  }
  section('Kit','Crew kit · Choose one');
  const rack=add(el,'div','standardRack');
  for(const [k,model] of Object.entries(standards))toggle(rack,k,k,model.name,standardEffect(k),k===kit.standard,redraw);
  const forge=s.age.results.forge;
  if(forge){
    const lens=forge.tool==='lens';
    row(el,'Permanent · '+(forge.masterwork?'Masterwork ':'')+(lens?'survey lens':'brass brace'),
      (lens?'+'+(forge.masterwork?16:12)+' points on station sign searches.':'Generator repairs start '+(forge.masterwork?6:4)+' seconds ahead.')+' Always active. Uses no slot.',null,'achieved');
  }
  section('Patterns','Workshop patterns · '+recipes.length+' / '+Object.keys(relics).length+' learned');
  if(!s.taught)add(el,'p','intro','Finish The apprentice with Fen to turn a signature into a permanent recipe. Equip one recipe for extra support in Industry.');
  else if(!book.length)add(el,'p','intro','Finish a guild job or recover an artifact in Industry to start a pattern.');
  else{
    add(el,'p','intro','Fen keeps every recipe. Equip one pattern for the next Industry assignment. Your hero can wear a different signature.');
    const line=add(el,'div','training');
    for(const k of book){
      const [,, ,,,product,bonus]=relics[k];
      if(learned(s,k))toggle(line,'issue-'+k,k,product,extraName(bonus)+' · '+relics[k][1],kit.pattern===k,redraw);
      else{
        const id=blueprint(k);
        const b=row(line,(s.age.files[id]?'Resume · ':'Teach · ')+product,extraName(bonus)+' from '+relics[k][1],()=>start(id));
        b.dataset.study=k;
      }
    }
    if(kit.pattern)row(el,'Put the pattern away','Leave the shared slot empty.',()=>redraw('stow'));
  }
  section('Signatures','Signatures · '+book.length+' / '+Object.keys(relics).length+' found');
  add(el,'p','intro','Each hero wears one signature. Their first one equips automatically. You keep every item you earn.');
  for(const [id,name] of Object.entries(heroNames)){
    const active=signature(s,id);
    add(el,'h3','group',name+' · '+(active?relics[active][1]:'Empty slot'));
    const line=add(el,'div','training');
    for(const [k,[owner,title,job,source,copy]] of Object.entries(relics)){
      if(owner!==id)continue;
      if(issued(s,k))toggle(line,k,k,title,copy+' Found in '+source+'.',kit[k],redraw);
      else{
        const ready=available(s,job);
        const b=add(line,ready?'button':'div','lockedGear');
        add(b,'span','gearState',ready?'Available':'Locked');
        add(b,'b','',title);
        add(b,'small','',copy);
        const next=job==='jobTess'?'Fit the gears':job==='jobPip'?'Ring the second bell':'Age II';
        add(b,'small','gearSource',ready?(s.age.files[job]?'Resume · ':'Start · ')+source:next+' · '+source);
        if(ready)b.onclick=()=>{$('folio').close();start(job)};
      }
    }
  }
}
// The same signature can do different work in each Industry assignment.
// Keep these descriptions separate from the two-slot shipment limit.
function assignmentEffects(id,kit){
  const works={anchor:'+1 part',gauge:'+1 part',lining:'+1 cover',charm:'+1 cover',reed:'+1 cover',lantern:'+1 map',seal:'+1 map',hook:'+1 map'};
  const byChapter={
    seam:{anchor:'+1 brace',charm:'+2 oil per jar',lining:'+1 oil',seal:'+1 sounding'},
    kiln:{anchor:'+1 shot damage',charm:'+4 hull per patch',lining:'+3 hull',lantern:'delay first volley and +1 valve turn',seal:'+1 patch',reed:'+1 Arc damage'},
    gear:{anchor:'+1 pull',hook:'+3 pulls',charm:'+1 heat tolerance',lining:'+1 heat tolerance',seal:'+1 flux',gauge:'+1 flux',lantern:'bench hints'},
    yard:{...works,hook:'+1 map and stronger pumping'},apprentice:works,shift:works,
    pass:{hook:'one free ice crossing',anchor:'one free ice crossing',charm:'+1 warmth',lantern:'see tracks through fog'},
    convoy:{anchor:'+2 hook damage',hook:'sweep all foes',charm:'+2 Mend',reed:'+2 Arc and +1 Gale',
      lining:'+1 hull and +2 wall',gauge:'+1 lift and +2 repairs',seal:'read both halves at once',lantern:'+1 turn of warning and read both halves at once'},
    trial:{gauge:'+1 starting steam',lining:'+1 stop',charm:'+1 spare',lantern:'+1 sight'},
    exchange:{}
  };
  const standard={
    convoy:{field:'+1 Snow screen block',rigging:'+1 lift and +1 steam',ward:'+2 hull per car'},
    trial:{field:'+1 sight',rigging:'+1 starting steam',ward:'+1 stop'},
    pass:{field:'+1 sight',rigging:'+1 part',ward:'+1 warmth'},
    works:{field:'+1 map',rigging:'+1 part',ward:'+1 cover'}
  };
  const mode=['yard','apprentice','shift'].includes(id)?'works':id;
  const effect=(standard[mode]||{field:'+1 scout',rigging:'+1 part',ward:'+1 guard'})[kit.standard];
  const bonuses=Object.entries(byChapter[id]||{}).filter(([key])=>kit[key]);
  return {effect,bonuses:bonuses.map(([key,info])=>relics[key][1]+' · '+info)};
}
export function dispatch(s,id,start,save){
  const v=preview(s,id),el=open(stageTitle(id),titles[id],()=>dispatch(s,id,start,save));
  const gear=standards[v.kit.standard];
  const source=[];
  if(v.sponsor)source.push('Bell · '+v.sponsor.house+' '+extraName(v.sponsor.choice));
  if(v.kit.pattern)source.push('Pattern · '+relics[v.kit.pattern][5]+' '+extraName(relics[v.kit.pattern][6]));
  const {effect,bonuses}=assignmentEffects(id,v.kit);
  const panel=add(el,'div','manifest');
  thumbnail(panel,v.kit.standard);
  const words=add(panel,'div','gearWords');
  add(words,'b','',gear.name+' · '+effect);
  add(words,'small','',bonuses.length?bonuses.join('\n'):'No signature bonuses for this assignment.');
  const change=add(panel,'button','repack','Change');
  change.onclick=()=>locker(s,start,save,id);
  add(el,'h3','group','Support already packed');
  if(source.length)add(el,'p','intro',source.join('\n'));
  add(el,'p','supportCounts',Object.entries(v.support).map(([k,n])=>supplies[k].name+' '+n+'/2').join('   ·   '));
  add(el,'p','intro','Crew gear is extra. '+(s.age.results[id]?'Practice is free and gives no extra rewards.':'Choose one shipment or take none. Your choice starts the assignment.'));
  const box=add(el,'div','packList');
  for(const [i,k] of Object.keys(supplies).entries()){
    const name=supplies[k].name,use=benefits[id][i];
    const {stock,cost,full,ok,reason}=preview(s,id,k);
    const title=full?name+' · Full':extraName(k)+' · '+(cost?cost+' '+stock:'Free');
    const detail=full?'Already supplied':!ok?'Need '+(cost-s[stock])+' more '+stock:cost?s[stock]+' in store · '+reason:reason;
    const b=row(box,title,use+' · '+detail,ok?()=>start(id,k):null);
    b.dataset.pack=k;
  }
  const go=row(box,'Use current kit','Start without a shipment.',()=>start(id,null),'achieved');
  go.dataset.pack='none';
}
