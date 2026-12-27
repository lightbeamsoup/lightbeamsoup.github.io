// Read the existing rules and receipts. None of these previews runs a
// search, consumes a lead, changes the kit, or advances the campaign.
import {atlasBonus,atlasFinds,locations,pages} from './atlas.js?v=12';
import {boroughBonus,boroughTool,census} from './borough.js';
import {work,plan,leaders,site,tools,institutions} from './board.js?v=12';
import {episodes} from './chapters.js?v=13';
import {preview,chapterReady} from './industry.js';
import {elapse} from './campaign.js?v=13';
import {jobs,jobsText,founders,people,pairs,pairState,career,register,seats,joined,available,recorded} from './company.js?v=12';
import {standards,outfit,relics,issued,learned,heroNames,supplies} from './equipment.js';
import {roster,members} from './guild.js?v=9';
import {searchOdds} from './field-summary.js';
import {projects} from './projects.js';
import {questions,studies,devices,evidence,hasParts,canCraft,workshopCost} from './research.js?v=12';
import {permanent} from './permanent.js';

export const standardEffect={
  field:'Caches cost 1 less stamina. Risky hauls and copying marks gain 10 percentage points.',
  rigging:'Heavy hauls cost 1 less stamina.',
  ward:'Block 1 damage from each sentry hit.'
};
export const skillEffect={
  arc:'Strikes deal 1 more damage.',mend:'Rest restores up to 3 stamina instead of 2.',
  hook:'Hauling costs no stamina.',guard:'Take 1 less damage from each blow.',
  start:'Hauling costs 1 less stamina.',insulate:'Take 1 less damage from a heavy blow.',
  track:'Caches cost 1 less stamina. Risky hauls and copying marks gain 20 percentage points.',
  dispatch:'Start with a brass key for a cache or sentry core.'
};
const baseTools={
  line:'Haul heavy cargo without spending stamina.',
  lamp:'Open caches for free, gain 15 percentage points on risky moves and take a sentry core immediately.',
  shield:'Block the first damaging sentry hit.'
};
export const matchingJobs=id=>jobs.filter(k=>work[k][3]===id).map(k=>jobsText[k]).join(' and ');
export const toolEffect=id=>baseTools[id]||devices[id]?.detail;
export function toolGuide(s,id){
  const b=s.board,owned=b.tools.includes(id),equipped=b.tool===id;
  const part=devices[id],match=matchingJobs(id);
  const effect=toolEffect(id)+(match?' +10 search points for '+match+'.':'');
  const row={id,name:tools[id][0],effect,done:owned,equipped,permanent:false,group:'Field tools',action:'kit'};
  if(owned)return {...row,source:equipped?'Equipped for new outings.':'Ready to equip in Tools.'};
  if(!part){
    const active=site(b);
    const waiting=b.away?.follow||b.run?.follow;
    const marked=active?.[3]===id;
    const source=marked?'Recover it at '+active[1]+'.':active?
      'Finish '+active[1]+' first. Then find another clue with Wisp.':
      'Take a sentry core or open a cache with Wisp, then investigate the marked site.';
    return {...row,source,action:marked&&!waiting?'site':'wisp'};
  }
  const {stock,study,hint}=part,needs=[];
  const ready=canCraft(s,id),{spend,help}=workshopCost(s,id);
  if(!s.landing)needs.push('Reopen the landing.');
  if(!s.research.known.includes(study))needs.push('Prove '+studies[study].name+'.');
  if(!hasParts(s,id))needs.push(hint);
  if(!ready&&!help&&s[stock]<spend+Number(stock==='ore'&&!s.third)*2)needs.push('Save '+spend+' '+stock+' or bring back a load of 2 on a '+jobsText[stock]+' trail.');
  const price=spend+' '+stock+(help&&spend<part.cost?' with neighbor help':'');
  return {...row,source:ready?'Ready to build · '+price:needs.join(' '),
    action:!s.landing?'chapters':!s.research.known.includes(study)?'research':!hasParts(s,id)?'atlas':'inventions'};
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
    const p=projects.find(p=>p.age<=(s.car?2:1)&&!b.built[p.id]&&p.choices.some(c=>c.bonus===kind));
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
      (craft.ready?'Choose':craft.first+' or try two different jobs, then choose')+' a permanent craft for +6 search points.';
    suggest('co-person-'+id,people[id].name+' · '+branch[1],goal,next);
  }
  if(team.length)for(const [id,p] of Object.entries(pairs)){
    const pair=pairState(s,id);
    if(pair.choice||!p.ids.every(h=>team.includes(h)))continue;
    const branch=p.choices.find(c=>c[0]===kind);
    if(branch)suggest('co-bond-'+id,branch[1],p.name+' · Practice two different jobs together, then choose +8 for '+jobsText[kind]+'.',
      pair.ready?{...s,company:{...s.company,pairing:{...s.company.pairing,[id]:kind}}}:null);
  }
  if(!b.tip&&!(follow&&b.hint))suggest('wisp','Neighborhood tip','Bring home 3/3 with Wisp for +10 on one guild search.',
    {...s,board:{...b,tip:true}});
  return {...current,hero:chosen,free,changes,project:project?.name,
    atlas:plan(s,kind,chosen,false,now,true).odds,place,district,
    stamina:2+Number(kit.lunch)+Number(kit.bonus),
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
  const source=[standards[kit.standard].name,sponsor?.house,kit.pattern&&relics[kit.pattern][5]].filter(Boolean).join(' · ');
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
  function add(group,name,done,effect,source,action,equipped=false){
    rows.push({group,name,done:!!done,effect,source,action,equipped,permanent:!['Research','Signatures','Workshop patterns','Crew kits','Combat training'].includes(group)});
  }
  const kit=outfit(s),b=s.board;
  for(const [id,item] of Object.entries(standards)){
    const match=jobs.filter(k=>work[k][2]===id).map(k=>jobsText[k]).join(' and ');
    add('Crew kits',item.name,s.orin||id==='field',item.text+' '+standardEffect[id]+' +10 search points for '+match+'.',
      s.orin?'Choose one crew kit in Gear.':'Bake for Orin to switch crew kits.','gear',kit.standard===id);
  }
  const crew=roster(s);
  for(const h of founders){
    const r=crew[h],m=members[h],chosen=m.paths.find(p=>p[0]===r.skill);
    const effect=chosen?chosen[1]+' · '+chosen[2]:m.paths.map(p=>p[1]).join(' or ')+'.';
    const goal=!joined(s,h)?h==='orin'?'Bake for Orin.':'Ring the second bell.':
      r.level<2?'Reach level 2 with 2 XP. Practice a new job or finish a chapter.':'Choose a specialty in training. Retrain for free.';
    add('Combat training',m.name+' · Level '+r.level,r.skill,effect+' +6 solo search points with either specialty.',
      chosen?'Retrain for free.':goal,'train-'+h,!!r.skill);
  }
  const patrol=b.xp.patrol;
  add('Fieldwork','River patrol',patrol.length===3,'+8 search points per new job, up to +24. Currently +'+(patrol.length*8)+'.',
    patrol.length===3?'Fully trained.':'Select River patrol for '+jobs.filter(k=>!patrol.includes(k)).map(k=>jobsText[k]).join(', ')+'.','wisp');
  for(const id of Object.keys(tools)){
    if(devices[id]&&!s.car&&studies[devices[id].study].age===2)continue;
    rows.push(toolGuide(s,id));
    if(!devices[id]&&s.car)add('Patrol patterns',tools[id][0]+' pattern',b.patterns.includes(id),
      '+10 search points for '+matchingJobs(id)+' even with a different tool. Counts once.',
      'Recover this tool again at an Industry site.','wisp');
  }
  for(const k of questions(s)){
    const t=studies[k],known=s.research.known.includes(k),active=s.research.active===k;
    add('Research',t.name,known,t.benefit,known?(active?'Installed in town.':'Proven. Install it in Research.') :
      evidence(s,k)?'Evidence ready. Complete the model at Tess’s workbench.':t.clue,
      !known&&evidence(s,k)?'rs-study-'+k:'research',active);
  }
  for(const [id,[h,title,job,chapter,copy,pattern,bonus]] of Object.entries(relics)){
    if(!s.car&&!job.startsWith('job'))continue;
    const found=issued(s,id);
    add('Signatures',title,found,heroNames[h]+' · '+copy,
      found?(kit[id]?'Equipped.':'Available in Gear.'):'Finish '+chapter+'.',found?'gear':'chapters',kit[id]);
    add('Workshop patterns',pattern,learned(s,id),'+1 '+supplies[bonus].name.toLowerCase().slice(0,-1)+' at Industry dispatch when issued.',
      learned(s,id)?kit.pattern===id?'Issued to the crew.':'Ready to issue.':
        (!found?'Recover '+title+'. ':'')+(!s.taught?'Teach Fen at the foundry. ':'')+'Copy the signature in Gear.',
      'gear',kit.pattern===id);
  }
  const found=atlasFinds(s);
  for(const r of locations(s)){
    const choice=s.atlas.log[r.id]?.choice;
    for(const id of s.car?[r.id,r.again]:[r.id]){
      const first=id===r.id,done=found.includes(id),initial=found.includes(r.id);
      const kinds=initial?[first?(choice?r.next:r.kind):(choice?r.kind:r.next)]:[r.kind,r.next];
      add('Atlas',r.place+(first?'':' · Return'),done,'+5 search points for '+kinds.map(k=>jobsText[k]).join(' or ')+'. Shares the town bonus.',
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
    add('Personal crafts',who+(branch?' · '+branch[1]:''),complete,
      (branch?jobsText[branch[2]]:card.branches.map(v=>jobsText[v[2]]).join(' or '))+
      (complete?' · +10 search points.':branch?' · +6 active. Reach +10 after practice and the Industry milestone.':
        ' · +6 search points after choosing. +10 after practice and the Industry milestone.'),
      complete?'Wish fulfilled.':progress,joined(s,h)?'co-person-'+h:'company');
  }
  for(const [id,pair] of Object.entries(pairs)){
    if(!s.car&&id==='relay')continue;
    const {choice,ready,fields}=pairState(s,id);
    add('Pair techniques',pair.name,choice,pair.ids.map(h=>people[h].name).join(' and ')+
      ' together earn +8 points for '+(choice?jobsText[choice[0]]:pair.choices.map(c=>jobsText[c[0]]).join(' or '))+'.',
      choice?choice[1]:ready?'Choose a technique in the guildhall.':
        'Finish two different jobs together on one crew · '+fields.length+'/2.', 'co-bond-'+id);
  }
  if(s.car)add('Personal crafts','Fen’s relay lesson',s.company.pupil?.stage==='signed',
    '+8 crew search points on repairs with Fen. The mentor determines Fen’s Wisp skill.',
    s.company.pupil?.stage==='signed'?'Lesson signed.':'Recruit Fen and complete the teaching bench lesson.','co-teach');
  for(const [id,p] of Object.entries(people)){
    if(founders.includes(id)||!s.car&&['ida','ivo','jo','vela'].includes(id))continue;
    const skill=id==='fen'&&s.company.pupil?.stage==='signed'?
      (s.company.pupil.mentor==='mara'?'track':'start'):p.skill;
    add('Recruits',p.name,joined(s,id),p.roleName+' · '+jobsText[p.kind]+' crew role. '+skillEffect[skill],
      joined(s,id)?'Joined the guild.':available(s,id)?'Ready to recruit.':p.gate,available(s,id)?'co-person-'+id:'co-list');
  }
  return rows;
}
