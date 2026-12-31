import {masteryGoal} from './mastery.js?v=50';
import {localSource} from './search-help.js?v=50';
// Read the existing rules and receipts. None of these previews runs a
// search, consumes a lead, changes the kit, or advances the campaign.
import {atlasBonus,atlasFinds,locations,pages} from './atlas.js?v=28';
import {boroughBonus,boroughTool,census} from './borough.js?v=50';
import {work,plan,leaders,site,tools,institutions,resource,outingAccess,charted} from './board.js?v=50';
import {episodes,available as chapterAvailable} from './chapters.js?v=50';
import {preview,chapterReady,industryTitle,nextOrder} from './industry.js?v=46';
import {elapse} from './campaign.js?v=50';
import {jobs,jobsText,founders,people,pairs,pairState,pairSeats,career,register,seats,joined,available,recorded,busy,person,post,skillFor} from './company.js?v=50';
import {crewDetails,gearGuide,supportUse} from './gear-guide.js?v=46';
import {standards,outfit,relics} from './equipment.js';
import {roster,members} from './guild.js?v=50';
import {searchOdds} from './field-summary.js';
import {projects} from './projects.js?v=34';
import {currentAge} from './campaign-age.js?v=32';
import {questions,studies,devices,evidence,hasParts,canCraft,workshopCost} from './research.js?v=50';
import {lunchCost,mealPrice,room} from './settlement.js?v=38';
import {permanent} from './permanent.js?v=50';

export {standardEffect} from './gear-guide.js?v=46';
export const skillEffect={
  arc:'Strikes deal 1 more damage.',mend:'Rest restores up to 3 stamina instead of 2.',
  hook:'Hauling is free. Save 1 stamina on paid crane lifts and freight transfers.',guard:'Take 1 less damage from each blow.',
  start:'Save 1 stamina on hauls, paid crane lifts and freight transfers.',insulate:'Dodge and ground for free. Take 1 less damage from heavy blows.',
  track:'Caches cost 1 less stamina. So do Age III route books. Risky hauls and copying marks gain 20 percentage points.',
  dispatch:'Start with a brass key for a cache or sentry core.'
};
export const matchingJobs=id=>jobs.filter(k=>work[k][3]===id).map(k=>jobsText[k]).join(' and ');
export const toolEffect=id=>tools[id]?.[1];
export function toolGuide(s,id){
  const b=s.board,owned=b.tools.includes(id),equipped=b.tool===id;
  const part=devices[id],match=matchingJobs(id);
  const effect='While carried · '+toolEffect(id)+(match?(b.patterns.includes(id)?
    ' Permanent patrol pattern · +10 search points for '+match+' with any tool. Counts once.':
    ' +10 search points for '+match+' while carried. Recover it again at an Age II site to keep the search bonus permanently.'):'');
  const row={id,name:tools[id][0],effect,done:owned,equipped,permanent:false,group:'Field tools',action:'kit'};
  if(owned)return {...row,source:equipped?'Equipped for new outings.':'Ready to equip in Tools.'};
  if(!part){
    const active=site(b);
    const waiting=b.away?.follow||b.run?.follow;
    const marked=active?.[3]===id;
    const occupied=b.run&&b.away;
    const source=marked&&waiting?'Finish the trip to '+active[1]+'.':marked&&occupied?'Read the crew report or finish your trail first.':
      marked?'Recover it at '+active[1]+'.':active?
      'Finish '+active[1]+' first. Then find another clue with Wisp.':
      'Take a sentry core or open a cache with Wisp, then investigate the marked site.';
    return {...row,source,action:marked&&!waiting&&!occupied?'site':'wisp'};
  }
  const {stock,study,hint}=part,needs=[];
  const ready=canCraft(s,id),{spend,source:aid,help}=workshopCost(s,id);
  if(!s.landing)needs.push('Reopen the landing.');
  if(!s.research.known.includes(study))needs.push('Prove '+studies[study].name+'.');
  if(!hasParts(s,id))needs.push(hint);
  if(!ready&&!help&&s[stock]<spend+Number(stock==='ore'&&!s.third)*2)needs.push('Save '+spend+' '+stock+' or bring back a load of 2 on a '+jobsText[stock]+' trail.');
  const price=spend+' '+stock+(aid?' · '+aid:'');
  return {...row,source:ready?'Ready to build · '+price:needs.join(' '),
    action:!s.landing?'chapters':!s.research.known.includes(study)?'research':!hasParts(s,id)?'atlas':'inventions'};
}

// The shore crew guarantees one unit. Only additional cargo can improve
// storage beyond that, but the full load still counts for route rewards.
export function cargoOutlook(s,r){
  const b=s.board,k=r.kind,stock=resource(s,k),space=Math.min(3,room(s,stock));
  const mapped=charted(s,k);
  const perfect=b.best[(r.kit.combat||r.kit.age)+'-'+k]===7;
  const benefits=[];
  if(space>Math.max(1,r.load))benefits.push('Keep up to '+space+' '+stock+'.');
  if(!mapped&&r.load<2)benefits.push('2 cargo charts the route for standing orders'+(s.landing?'':' once the landing opens')+
    (['ore','timber'].includes(k)?' and unlocks workshop help.':'.'));
  if(!b.tip&&r.load<3)benefits.push('3 cargo saves a +10 search tip for one Wisp dispatch.');
  if(!perfect&&r.load<3&&!benefits.length)benefits.push('3 cargo and a clue set a perfect record. No extra reward.');
  return {
    title:r.load===3?'Full load · No room for spoils':benefits.length?'What cargo earns':'No cargo needed',
    detail:benefits.join(' ')||(r.load===3?(b.tip?'Tip already saved. Only one fits.':'Finish to save a +10 search tip for a Wisp dispatch.'):
      'More cargo won’t improve stores, search bonuses or your record.'),
    storage:(stock!==work[k][1]?'Until the first ore delivery, this job brings timber. ':'')+
      (space?'Space for '+space+' '+stock+'. Neighbors take the rest.':'Stores full. All '+stock+' goes to neighbors.')+
      ' The shore crew supplies 1 if you return empty.'
  };
}

function civicOption(s,kind){
  const age=currentAge(s),b=s.board;
  const open=projects.filter(p=>p.age<=age&&!b.built[p.id]&&p.choices.some(c=>c.bonus===kind));
  return open.find(p=>p.id===b.week?.id)||open.find(p=>p.age===age)||open[0];
}

// A trail freezes both bonuses at departure. The lunch cost has already
// been paid, and cannot be inferred from the current flour balance.
export function staminaPreview(s,kind,kit,inProgress=false){
  const b=s.board,cost=inProgress?0:lunchCost(s);
  const project=kit.bonus&&institutions(b).find(c=>c.bonus===kind);
  const sources=['2 base'];
  if(kit.bonus)sources.push('+1 '+(project?.name||'civic project'));
  if(kit.lunch)sources.push('+1 '+(cost?'automatic lunch ('+cost+' flour)':inProgress?'lunch':'packed lunch'));
  const total=2+Number(kit.bonus)+Number(kit.lunch);
  if(inProgress)return {sources,total};
  const advice=[];
  if(!kit.lunch){
    if(!b.day?.done.length)advice.push(['daily','Complete one daily request to pack a lunch for the next trail (+1).']);
    if(s.life.provision&&s.age.results.shift){
      const price=mealPrice(s);
      advice.push(['works','Automatic lunch needs '+(3+price)+' flour. It spends '+price+' and leaves 3 in reserve.']);
    }else if(s.age.results.shift)advice.push(['works','Enable automatic lunches to pack +1 from surplus flour.']);
    else if(b.day?.done.length)advice.push(['daily','Today’s lunch was used. The next daily request set can supply another +1.']);
  }
  if(!kit.bonus){
    const p=civicOption(s,kind);
    if(p)advice.push(['weekly',(b.week?.id===p.id?'':'Upcoming project · ')+'Dedicate '+p.name+' to '+p.choices.find(c=>c.bonus===kind).name+' for +1 on '+jobsText[kind]+' trails.']);
  }
  return {sources,total,advice,cost};
}

export function fieldPreview(s,kind,hero,follow=false,now=Date.now()){
  const b=s.board,free=leaders(s);
  const chosen=free.includes(hero)?hero:free[0];
  if(!chosen)return null;
  const current=plan(s,kind,chosen,follow,now);
  const {kit,odds}=current;
  const changes=[];
  const suggest=(action,title,detail,next)=>{
    const after=typeof next==='number'?searchOdds(current.points+next):next&&plan(next,kind,chosen,follow,now).odds;
    if(after!=null&&after<=odds&&odds<95)return;
    changes.push({action,title,detail,after,delta:after==null?null:after-odds});
  };
  const [, ,standard,tool]=work[kind];
  if(kit.standard!==standard){
    const next={...s,age:{...s.age,gear:{...s.age.gear,standard}}};
    suggest('gear',standards[standard].name,(s.orin?'Switch crew kit.':'Recruit Orin to switch kits.')+' +10 search points.',next);
  }
  if(kit.tool!==tool&&!b.patterns.includes(tool)){
    const guide=toolGuide(s,tool),loan=boroughTool(s,kind)===tool;
    const next={...s,board:{...b,tool}};
    suggest(loan?'kit':guide.action,guide.name,(loan?'Stow your tool for a loan.':guide.source)+' +10 search points.',next);
  }
  const place=atlasBonus(s,kind),district=boroughBonus(s,kind);
  if(!place&&!district){
    const route=locations(s).sort((a,b)=>Number(b.known)-Number(a.known)).find(r=>{
      if(r.done)return false;
      if(r.returning)return (s.atlas.log[r.id].choice?r.kind:r.next)===kind;
      return r.kind===kind||r.next===kind;
    });
    if(route)suggest('at-site-'+route.page,route.place,(route.known?'':route.hint+' or follow Wisp first. ')+'Learn the '+jobsText[kind]+' approach in the atlas for +5 points.',5);
  }
  const project=institutions(b).find(c=>c.bonus===kind);
  if(!project){
    const p=civicOption(s,kind);
    if(p){
      const upgrade=p.choices.find(c=>c.bonus===kind);
      suggest('weekly',upgrade.name,p.name+' · Permanent choice. +10 points and +1 starting stamina.',
        {...s,board:{...b,built:{...b.built,[p.id]:upgrade.id}}});
    }
  }
  const heroStats=roster(s)[chosen];
  if(heroStats&&!heroStats.skill)suggest('train-'+chosen,'Combat training',
    (heroStats.level<2?'Reach level 2, then choose':'Choose')+' a specialty for +6 points when leading alone.',heroStats.level>=2?6:undefined);
  const team=seats(s,chosen);
  const group=team.length?team:[chosen];
  for(const id of group){
    const craft=career(s,id);
    if(!craft)continue;
    const branch=craft.branch||craft.branches.find(c=>c[2]===kind);
    if(!branch||branch[2]!==kind||craft.complete)continue;
    const next=craft.ready&&!craft.branch?{...s,company:{...s.company,paths:{...s.company.paths,[id]:branch[0]}}}:null;
    const goal=craft.branch?'Practice '+jobsText[kind]+' and '+craft.later.toLowerCase()+' for +10 in total.':
      (craft.ready?'Choose':craft.first+' or try two different jobs, then choose')+' a permanent craft for +'+(next&&career(next,id).complete?10:6)+' search points.';
    suggest('co-person-'+id,people[id].name+' · '+branch[1],goal,next);
  }
  if(team.length)for(const [id,p] of Object.entries(pairs)){
    const pair=pairState(s,id);
    if(pair.choice||!p.ids.every(h=>team.includes(h)))continue;
    const branch=p.choices.find(c=>c[0]===kind);
    if(branch)suggest('co-bond-'+id,branch[1],p.name+' · Practice two different jobs together, then choose +8 for '+jobsText[kind]+'.',
      pair.ready?{...s,company:{...s.company,pairing:{...s.company.pairing,[id]:kind}}}:null);
  }
  if(!b.tip&&!(follow&&b.hint))suggest('wisp','Neighborhood tip','Bring home 3/3 with Wisp, even at full stores. Adds 10 search points once when you send the guild on a Wisp job or site.',
    {...s,board:{...b,tip:true}});
  return {...current,hero:chosen,free,changes,project:project?.name,
    atlas:plan(s,kind,chosen,false,now,true).odds,place,district,
    stamina:staminaPreview(s,kind,kit).total,
    practiced:register(s).filter(id=>recorded(s.company.fields[id]).includes(kind))};
}

// Use fresh chapter state and its real opening orders. No chapter is
// opened on the save and optional shipments and in-fight choices are excluded.
export function industryCombat(s,id){
  if(!['kiln','convoy'].includes(id)||!chapterReady(s,id))return null;
  const {kit,support,sponsor}=preview(s,id);
  const ctx={kit,support,town:s,results:s.age.results,crew:roster(s)};
  const fight=episodes[id],state=fight.initial(ctx);
  fight.act(state,id==='kiln'?'launch':'begin',ctx);
  const pattern=kit.pattern&&gearGuide(s,kit.pattern);
  const source=[standards[kit.standard].name,sponsor?.house,
    pattern&&pattern.pattern+' · '+pattern.bonus+' · '+supportUse(pattern.key,id)].filter(Boolean).join(' · ');
  if(id==='kiln'){
    const f=state.f;
    return {source,lines:[['Skiff hull',f.hull],['Shot / Arc',f.blast+' / '+f.chain],
      ['Patches',f.kits+' × '+f.heal+' HP'],['Flashes',f.slow],['Pull per action',f.pull]]};
  }
  const lines=[['Hull per car',state.max],['Starting steam',state.steam+' / 8'],['Spare parts',state.parts]];
  const orders=[];
  for(let i=0;i<4;i++){
    fight.act(state,'hero-'+i,ctx);
    orders.push(fight.view(state,ctx).actions.filter(a=>a.id!=='cancel').map(a=>a.label).join(' · '));
    fight.act(state,'cancel',ctx);
  }
  return {source,lines,orders};
}

export function townPreview(s){
  const next=structuredClone(s);
  elapse(next,s.at+3600000);
  const stock=['flour','timber','ore'].map(id=>({id,count:s[id],delta:next[id]-s[id],max:id==='timber'?48:24}));
  return {stock,...census(s)};
}

export function upgrades(s){
  const rows=permanent(s).map(row=>({...row,permanent:true}));
  function add(id,ready,group,name,done,effect,source,action,equipped=false){
    const permanent=!['Research','Signatures','Workshop patterns','Crew kits','Combat training','Field tools'].includes(group);
    rows.push({id,group,name,done:!!done,ready:!done&&!!ready,next:done?'':source,effect,source,action,equipped,permanent});
  }
  const kit=outfit(s),b=s.board;
  for(const [id,item] of Object.entries(standards)){
    const match=jobs.filter(k=>work[k][2]===id).map(k=>jobsText[k]).join(' and ');
    add('kit-'+id,false,'Crew kits',item.name,s.orin||id==='field',crewDetails(s,id,match).join(' '),
      s.orin?'Choose one crew kit in Gear.':'Bake for Orin to switch crew kits.',s.orin?'gear-kit-'+id:'gear',kit.standard===id);
  }
  const crew=roster(s);
  for(const h of founders){
    const r=crew[h],m=members[h],chosen=m.paths.find(p=>p[0]===r.skill);
    const effect=chosen?chosen[1]+' · '+chosen.slice(2).join(' '):m.paths.map(p=>p[1]).join(' or ')+'.';
    const goal=!joined(s,h)?h==='orin'?'Bake for Orin.':'Ring the second bell.':
      r.level<2?'Reach level 2 with 2 XP. Practice a new job or finish a chapter.':'Choose a specialty in training. Retrain for free.';
    add('training-'+h,joined(s,h)&&r.level>=2,'Combat training',m.name+' · Level '+r.level,r.skill,effect+' +6 solo search points with either specialty.',
      chosen?'Retrain for free.':goal,'train-'+h,!!r.skill);
    if(s.car&&joined(s,h)){
      const path=masteryGoal(s,h,crew);
      add('master-'+h,path.ready,'Founder schools',path.title,path.done,path.effect,
        path.done?'Permanent school.':path.next,'school-hero-'+h);
    }
  }
  const patrol=b.xp.patrol;
  // A different job may still be delegated while the player leads a trail.
  const openJob=k=>!b.run||outingAccess(s,k).send;
  const patrolJob=jobs.find(k=>!patrol.includes(k)&&openJob(k));
  const patrolFree=!busy(s,'patrol')&&!!patrolJob;
  add('patrol',patrolFree,'Fieldwork','River patrol',patrol.length===3,'+8 search points per new job, up to +24. Currently +'+(patrol.length*8)+'.',
    patrol.length===3?'Fully trained.':!patrolFree?'Finish the current trail or collect the patrol report.':
      'Take River patrol on a '+jobsText[patrolJob]+' trail.',patrolFree&&patrolJob?'ask-'+patrolJob+'-patrol':'wisp');
  for(const id of Object.keys(tools)){
    if(devices[id]&&!s.car&&studies[devices[id].study].age===2)continue;
    const tool=toolGuide(s,id);
    const marked=site(b)?.[3]===id;
    const canVisit=marked&&!b.run?.follow&&!b.away?.follow&&(!b.run||!b.away)&&leaders(s).length;
    const ready=devices[id]?canCraft(s,id):canVisit;
    add('tool-'+id,ready,tool.group,tool.name,tool.done,tool.effect,tool.source,tool.action,tool.equipped);
    const pattern=tool.done&&marked&&b.lead>=3;
    if(!devices[id]&&s.car)add('patrol-'+id,pattern&&canVisit,'Patrol patterns',tools[id][0]+' pattern',b.patterns.includes(id),
      '+10 search points for '+matchingJobs(id)+' even with a different tool. Counts once.',
      !tool.done?'Recover the tool first.':pattern?(canVisit?'Recover it at '+site(b)[1]+'.':
        b.run?.follow||b.away?.follow?'Finish the trip to '+site(b)[1]+'.':'Read the crew report or finish your trail first.'):
        'Recover this tool again at an Industry site.',pattern&&canVisit?'site':'wisp');
  }
  for(const k of questions(s)){
    const t=studies[k],known=s.research.known.includes(k),active=s.research.active===k;
    add('study-'+k,evidence(s,k),'Research',t.name,known,t.benefit,known?(active?'Installed in town.':'Proven. Install it in Research.') :
      evidence(s,k)?'Evidence ready. Complete the model at Tess’s workbench.':t.clue,
      !known&&evidence(s,k)?'rs-study-'+k:'research',active);
  }
  for(const [id,[,,job,chapter]] of Object.entries(relics)){
    if(!s.car&&!job.startsWith('job'))continue;
    const g=gearGuide(s,id),ready=chapterAvailable(s,job);
    const need=ready?'':job==='jobTess'?'Restore the first machine. ':job==='jobPip'?'Ring the second bell. ':
      job.startsWith('job')?'Bake for Orin. ':'Next chapter · '+industryTitle(nextOrder(s))+'. ';
    const action=s.orin?'gear-signature-'+id:'chapters';
    add('signature-'+id,ready,'Signatures',g.name,g.found,g.owner+' · '+g.personal+' '+g.patternLine,
      g.found?g.state:need+'Finish '+chapter+'.',action,g.equipped);
    add('recipe-'+id,chapterAvailable(s,g.lesson),'Workshop patterns',g.pattern,g.known,
      'From '+g.name+' · When selected, '+g.benefit+'. '+g.use,
      g.next,g.found?'gear-recipe-'+id:action,g.selected);
  }
  const found=atlasFinds(s);
  for(const r of locations(s)){
    const choice=s.atlas.log[r.id]?.choice;
    for(const id of s.car?[r.id,r.again]:[r.id]){
      const first=id===r.id,done=found.includes(id),initial=found.includes(r.id);
      const kinds=initial?[first?(choice?r.next:r.kind):(choice?r.kind:r.next)]:[r.kind,r.next];
      const effect=kinds.map(k=>{
        const other=localSource(s,k,id);
        return jobsText[k]+' · '+(!other?'+5 search points':done?'+5 total shared with '+other:'+0 extra, existing +5 from '+other);
      }).join(' or ')+'. Delegated searches only.';
      add('atlas-'+id,r.known&&(first||initial),'Atlas',r.place+(first?'':' · Return'),done,effect,
        done?pages[id].choices[s.atlas.log[id].choice][0]:
          !first&&!initial?'Complete the first visit.':r.known?'Investigate '+pages[id].title+'.':r.hint+' or finish a '+jobsText[r.kind]+' outing.',
        done?'at-read-'+id:'at-site-'+r.page);
    }
  }
  for(const h of founders){
    const card=career(s,h),who=people[h].name;
    const {branch,ready,complete,tried,taught}=card;
    const progress=branch?[!tried?'Practice '+jobsText[branch[2]]+'.':'',!taught?card.later+'.':''].filter(Boolean).join(' '):
      (ready?'Choose your craft.':card.first+' or try two different jobs, then choose a craft.');
    const free=joined(s,h)&&!busy(s,h);
    const canPractice=free&&branch&&!tried&&openJob(branch[2]);
    const milestone=branch&&!taught&&chapterAvailable(s,card.chapter);
    const action=canPractice?'ask-'+branch[2]+'-'+h:milestone?'chapters':joined(s,h)?'co-person-'+h:'company';
    const next=!joined(s,h)?(h==='orin'?'Bake for Orin.':'Ring the second bell.'):
      busy(s,h)&&!milestone?'Finish '+who+'’s assignment first.':
        branch&&!tried&&!canPractice&&!milestone?'Finish the open trail. '+progress:progress;
    add('craft-'+h,free&&ready&&!branch||canPractice||milestone,'Personal crafts',who+(branch?' · '+branch[1]:''),complete,
      (branch?jobsText[branch[2]]:card.branches.map(v=>jobsText[v[2]]).join(' or '))+
      (complete?' · +10 search points.':branch?' · +6 active. Reach +10 after practice and the Industry milestone.':
        ' · +6 search points after choosing. +10 after practice and the Industry milestone.'),
      complete?'Wish fulfilled.':next,action);
  }
  for(const [id,pair] of Object.entries(pairs)){
    if(!s.car&&id==='relay')continue;
    const {choice,ready,fields}=pairState(s,id);
    const missing=pair.ids.filter(h=>!joined(s,h)),away=pair.ids.some(h=>busy(s,h));
    const team=pairSeats(s,pair.ids);
    const canChoose=!missing.length&&!away&&ready;
    const canPractice=!missing.length&&team.free&&jobs.some(k=>!fields.includes(k)&&openJob(k));
    add('pair-'+id,canChoose||canPractice,'Pair techniques',pair.name,choice,pair.ids.map(h=>people[h].name).join(' and ')+
      ' together earn +8 points for '+(choice?jobsText[choice[0]]:pair.choices.map(c=>jobsText[c[0]]).join(' or '))+'.',
      choice?choice[1]:missing.length?'Recruit '+missing.map(person).join(' and ')+'.':away?'Finish the current assignment.':
        ready?'Choose a technique in the guildhall.':
        !team.room?'Make room for both on the same crew.':!team.free?'Finish the crew’s assignment.':
        !canPractice?'Finish the open trail first.':(team.open.length?'Seat both partners. ':'')+
        'Finish two different jobs together on one crew · '+fields.length+'/2.', 'co-bond-'+id);
  }
  if(s.car){
    const {stage,mentor}=s.company.pupil||{};
    const team=stage==='try'&&pairSeats(s,[mentor,'fen']);
    const next=!joined(s,'fen')?'Recruit Fen after the forge.':busy(s,'fen')?'Finish Fen’s current assignment.':
      !stage?['mara','tess'].every(h=>busy(s,h))?'Wait for a mentor to return.':'Choose a mentor.':
      stage==='try'?!team.room?'Make room for both on the same crew.':!team.free?'Finish the crew’s assignment.':
        !openJob('repair')?'Finish the open trail first.':'Finish a repair job with Fen and '+person(mentor)+' on the same crew.':
      stage==='seal'?'Sign the lesson at the teaching bench.':'Review the next diagnosis at the bench.';
    const ready=joined(s,'fen')&&!busy(s,'fen')&&(!stage?['mara','tess'].some(h=>!busy(s,h)):
      stage!=='try'||team.free&&openJob('repair'));
    add('fen-lesson',ready,'Personal crafts','Fen’s relay lesson',stage==='signed',
    '+8 crew search points on repairs with Fen. The mentor determines Fen’s Wisp skill.',
    stage==='signed'?'Lesson signed.':next,'co-teach');
  }
  for(const [id,p] of Object.entries(people)){
    if(founders.includes(id)||!s.car&&['ida','ivo','jo','vela'].includes(id))continue;
    const skill=skillFor(s,id);
    add('recruit-'+id,available(s,id),'Recruits',p.name,joined(s,id),post(s,id)+' · '+jobsText[p.kind]+' crew role. '+skillEffect[skill],
      joined(s,id)?'Joined the guild.':available(s,id)?'Ready to recruit.':p.gate,available(s,id)?'co-person-'+id:'co-list');
  }
  return rows;
}
