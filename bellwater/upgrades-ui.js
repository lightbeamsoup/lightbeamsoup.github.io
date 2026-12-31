import {rankLine} from './mastery-ui.js?v=51';
import {currentAge,ageTitles} from './campaign-age.js?v=32';
import {pinnedGoals} from './goal-pins.js?v=51';
import {upgrades,fieldPreview,staminaPreview,industryCombat,townPreview,toolEffect,standardEffect,skillEffect} from './upgrades.js?v=51';
import {jobs,jobsText,person,register,crewName} from './company.js?v=51';
import {work,nameOf,leaders,plan,site,tools,resource,searchAid} from './board.js?v=51';
import {trainingMode,departureNote} from './training-ui.js?v=51';
import {members,roster,thresholds,stats,fieldKit} from './guild.js?v=50';
import {standards,signature} from './equipment.js';
import {gearGuide,crewDetails} from './gear-guide.js?v=46';
import {studies} from './research.js?v=51';
import {scouts,odds} from './campaign.js?v=51';
import {priorities,room} from './settlement.js?v=38';
import {ledgerHTML} from './resource-ledger-ui.js?v=47';
import {skies} from './weather.js';

const pages={field:'Fieldwork',battle:'Combat',town:'Town',goals:'Upgrades'};
const filters={ready:'Ready now',todo:'Unfinished',done:'Earned',all:'All'};
const destinations={gear:'Gear',kit:'Tools',research:'Research',chapters:'Chapters',town:'Return to game',
  'co-list':'Member register','co-teach':'Teaching bench',family:'Family',council:'Council',neighbors:'Trade',
  weekly:'Weekly project',wisp:'Wisp',site:'Marked site',company:'Guild',inventions:'Workshop','bo-floor':'Workshop vote','bo-quayVote':'Quay vote','bo-valleyVote':'Valley vote'};
export function goalLabel(id){
  return destinations[id]||({'ask':'Plan outing',co:'Guild',bo:'Town plan',port:'Trade',scene:'Family',
    at:'Atlas',school:'Mastery',rs:'Workbench',train:'Training',gear:'Gear'})[id.split('-')[0]]||'View';
}
export function pinControl(item,on,esc,type='goal'){
  const text=on?'Unpin':'Pin to report';
  return '<button class="goalPin" aria-label="'+text+' · '+esc(item.name)+'" aria-pressed="'+on+
    '" data-do="pin-'+type+'-'+esc(item.id)+'"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>'+text+'</button>';
}

export function upgradePages({btn,cols,heading,tag,small,para,esc},recheck){
  let page='field',job='timber',hero='',follow=false,filter='todo',group='',query='',fixed=false,onlyPins=false;
  const control=(id,title,on)=>'<button data-do="up-'+id+'" aria-pressed="'+on+'">'+esc(title)+'</button>';
  const tabs=(name,items,selected)=>'<div class="statTabs" role="group" aria-label="'+name+'">'+
    Object.entries(items).map(([id,title])=>control(id,title,selected===id)).join('')+'</div>';
  const option=(id,title,selected)=>'<option value="'+esc(id)+'"'+(id===selected?' selected':'')+'>'+esc(title)+'</option>';
  const pair=(name,value)=>'<div class="statLine"><span>'+esc(name)+'</span><b>'+esc(value)+'</b></div>';
  const block=html=>'<div class="statBlock">'+html+'</div>';
  function field(s,b){
    const crew=leaders(s);
    if(!crew.length)return para('All leaders are away. Finish an outing or collect a report to compare the next crew.')+btn('wisp','Open Wisp');
    if(!crew.includes(hero))hero=crew[0];
    follow=!!(follow&&site(b)?.[0]===job&&!b.run?.follow&&!b.away?.follow);
    const info=fieldPreview(s,job,hero,follow);
    const {odds,kit,evidence,points,stamina,practiced,changes}=info;
    const aid=searchAid(info);
    const list=crew.map(h=>option(h,nameOf(h)+' · '+plan(s,job,h,follow).odds+'%',hero)).join('');
    const tiles=jobs.map(k=>'<button data-do="up-job-'+k+'" aria-pressed="'+(k===job&&!follow)+'">'+
      esc(jobsText[k])+'<b>'+plan(s,k,hero).odds+'%</b></button>').join('');
    const mark=site(b)&&!b.run?.follow&&!b.away?.follow?
      '<button class="statMark" data-do="up-site" aria-pressed="'+follow+'">'+esc('Marked site · '+site(b)[1])+'</button>':'';
    const role=evidence.map(([key,value])=>pair(key==='Civic project'&&info.project?info.project:key,'+'+value)).join('');
    const cap=points>70?'First 70 count in full. Each additional pair adds 1%, up to 95%.':'Each point adds 1% up to 70, then 1% per pair up to 95%.';
    const help=follow&&s.research.active==='relay'?' Echo wire retries one miss ('+Number((odds*(200-odds)/100).toFixed(2))+'% with retry).':'';
    const parts=[standards[kit.standard].name,kit.tool?(kit.loan?'Borrowed ':'')+tools[kit.tool][0]:'No field tool'];
    const team=register(s);
    const missing=team.filter(id=>!practiced.includes(id));
    const storage=resource(s,job),start=staminaPreview(s,job,kit);
    const study=skies[kit.weather];
    const mode=trainingMode(s,job,follow);
    const insight=changes.map(({title,action,detail,delta,after})=>
      btn(action,title+(delta==null?'':' · '+after+'%'),detail+(delta===0?' No change at the current cap.':''))).join('');
    return cols(tag('Compare available leaders')+
      '<select id="compareHero" aria-label="Compare available leaders">'+list+'</select>'+
      '<div class="statJobs" role="group" aria-label="Search chance by job">'+tiles+'</div>'+mark+
      tag(mode.label)+small(departureNote(mode,hero==='patrol'))+
      block(tag(jobsText[job]+(mode.send?' · Delegated search':' · Future dispatch'))+
        '<div class="statTotal"><strong>'+odds+'%</strong><b>'+points+' points</b></div>'+
        role+(aid?small(aid.name+' · '+aid.change+' per roll. '+(aid.tip?
          'Send spends the tip even on a miss. Lead to save it.':'This clue covers one dispatch to this site.'+(b.tip?' Your tip stays saved.':''))):'')+
        (info.decision?.save?small('Captain orders · Tip held for another dispatch.'):'')+
        small(cap+help)+small('Atlas scout · '+info.atlas+'%. Tips, second clues and captain orders apply only to Wisp dispatches.'))+
      (info.place&&info.district?small(info.place+' and '+info.district+' share a single +5 bonus.'):'')+
      btn(follow?'plan-site-'+hero:'ask-'+job+'-'+hero,'Plan · '+(follow?site(b)[1]:work[job][0]),'Review the trip before setting out.','prime'),
      tag('Leading with Wisp')+block(pair('Starting stamina',stamina+' / 4')+
        small(start.sources.join(' · '))+
        (start.advice.length?'<details><summary>Improve starting stamina</summary>'+start.advice.map(([id,line])=>btn(id,line)).join('')+'</details>':'')+
        small('Your route and choices decide discoveries when you lead.')+
        pair('Space for cargo',Math.min(3,room(s,storage))+' '+storage)+small((storage!==work[job][1]?'Until the first ore delivery, salvage and repairs bring timber. ':'')+'Surplus goes to neighbors.')+
        '<details><summary>'+esc(parts.join(' · '))+'</summary>'+small(standardEffect[kit.standard])+
        (kit.tool?small(toolEffect(kit.tool)):'')+(kit.specialty?small((kit.guide?person(kit.guide):nameOf(hero))+' · '+skillEffect[kit.specialty]):'')+
        (kit.optics?small(studies.optics.benefit):'')+small(study.name+' · '+study.detail)+'</details>')+
      tag(jobsText[job]+' practice · '+practiced.length+'/'+team.length)+
      small(practiced.length?'Practiced · '+practiced.map(person).join(', '):'No one has practiced this job yet.')+
      (missing.length?small('Still to practice · '+missing.map(person).join(', ')):'')+
      small('Crews gain +2 per distinct job across all seats, up to +12. Each founder earns 1 XP for each of their first three jobs.')+
      (hero==='patrol'?small('River patrol gains +8 per new job, up to +24. Practiced · '+(b.xp.patrol.map(k=>jobsText[k]).join(', ')||'none')+'.'):'')+
      tag('Ways to improve')+small('See your new search chance after each change, one at a time.')+
      (insight||para('All matching kit and route bonuses are covered. Compare another leader or job.'))+
      btn('up-related','Find '+jobsText[job]+' upgrades','Show unfinished upgrades for this job.','glow')+
      btn('company','Crew seats & training','','plain'));
  }
  function battle(s){
    const kit=fieldKit(s),a=stats(kit),team=roster(s);
    const heroes=Object.entries(members).map(([h,p])=>{
      if(!register(s).includes(h))return small(p.name+' · '+(h==='orin'?'Bake the first loaves.':'Ring the second bell.'));
      const r=team[h],rank=thresholds[r.level],choice=p.paths.find(x=>x[0]===r.skill);
      const key=signature(s,h),item=key&&gearGuide(s,key);
      return btn('train-'+h,p.name+' · Lv '+r.level+' · '+r.xp+(rank?' / '+rank:'')+' XP',
        [choice?choice[1]:r.level<2?'Specialty at level 2':'Choose a specialty',item&&item.name+' · '+item.personal,r.level>=6&&rankLine(s,h)].filter(Boolean).join(' · '));
    }).join('');
    const industry=s.car?['kiln','convoy'].map((id,i)=>{
      const preview=industryCombat(s,id);
      const name=i?'The frost convoy':'The breathing kiln';
      if(!preview)return small(name+' · '+(i?'Chart the high pass.':'Finish the galleries.'));
      const orders=preview.orders?.map((v,i)=>small(Object.values(members)[i].name+' · '+v)).join('')||'';
      return tag(name)+block(preview.lines.map(line=>pair(...line)).join('')+
        small(preview.source)+(orders?'<details><summary>Opening orders</summary>'+orders+'</details>':''));
    }).join('')+small('First encounter with current gear and standing support, before any extra shipment.')+
      btn('chapters','Review assignments','','plain'):'';
    return cols(tag('Belfry & generator')+block(pair('Arc',a.arc+' per target')+pair('Mend','Up to '+a.mend+' HP')+
      pair('Harpoon',a.hook+' damage · '+a.delay/10+'s delay')+pair('Guard',a.guard/10+'s')+
      pair('Generator head start',a.work/10+' / 42s')+pair('Wisp shock',(4-a.shock)+'–'+(5-a.shock)+' damage')+
      pair('First stall',kit.lining?'Blocked':'Normal'))+
      small('For new battles, before encounter equipment. Resuming a fight keeps the original gear and training.')+
      btn(s.orin?'gear-kit-'+kit.standard:'gear',standards[kit.standard].name,crewDetails(s,kit.standard).join(' '),'glow')+
      tag('Station sign')+(s.tunnel?small(s.sign?'Recovered on the tunnel expedition.':'The tunnel expedition is complete.'):
        block(scouts.map(p=>pair(p.name,odds(p,s)+'%')).join('')+
          small('14% base, +10 per skill and +6 per luck. A lens, Courier seal and Pip’s Trail reader specialty can help.'))),
      tag('Founding heroes')+heroes+small('Tap a hero to review XP sources or change training for the next fight.')+
      btn('co-list','All members & recruitment')+industry+btn('up-remaining','See remaining upgrades','','plain'));
  }
  function town(s,b){
    const v=townPreview(s),active=studies[s.research.active],d=s.life.priority;
    return cols(tag('Production & consumption')+ledgerHTML(s)+
      btn('works',priorities[d][0],priorities[d][1])+
      btn('research',active?active.name:'No design installed',active?active.benefit:'Install one proven design at a time.')+
      btn('routes',b.routine?crewName(b.routine.hero)+' · '+jobsText[b.routine.kind]:'No standing order',
        b.routine?'Covers matching requests when the crew is free.':'Assign a mapped route to a crew.')+
      btn('weekly','Weekly projects','See current work and dedications.'),
      tag('Population · '+v.people+' residents')+small('Capacity is measured in households of three.')+block(pair('Households',v.families)+pair('Housing capacity',v.homes)+
        pair('Food capacity',v.food)+pair('Job capacity',v.jobs)+pair('Waiting families',v.waiting)+small(v.need))+
      v.wards.map(w=>btn('borough',w.name+' · '+w.mood,w.why)).join('')+
      btn('bo-valley','Neighbors & charters')+btn('stats','Play statistics','Time, deliveries, discoveries and resource history.'));
  }
  function goals(s){
    const rows=upgrades(s),pinned=new Set(pinnedGoals(s,rows).map(row=>row.id));
    const groups=[...new Set(rows.map(r=>r.group))];
    if(!groups.includes(group))group='';
    const controls='<div class="goalTools"><input id="findUpgrade" type="search" aria-label="Find upgrades" placeholder="Find a bonus, tool or skill" autocomplete="off">'+
      '<select id="upgradeGroup" aria-label="Upgrade category">'+option('','All categories',group)+
      groups.map(g=>option(g,g,group)).join('')+'</select></div>';
    function card(item){
      const {id,action,done,ready,name,group}=item,on=pinned.has(id);
      const state=item.equipped?(group==='Workshop patterns'&&!s.car?'Selected for Age II':'In use'):done?'✓ Earned':ready?'Ready now':'To unlock';
      const detail=done?(item.equipped||['Research','Wisp routes','Pair techniques','Atlas','Signatures','Workshop patterns'].includes(group)?item.source:''):item.next||item.source;
      return '<div class="goalCard" data-pinned="'+on+'">'+
        '<button class="sheetAction goalRow" data-do="'+esc(action)+'" data-ready="'+ready+'" data-done="'+done+'" data-permanent="'+!!item.permanent+'">'+
          '<span class="goalMeta">'+state+' · '+esc(goalLabel(action))+' →</span>'+
          '<b>'+esc(name)+'</b>'+small(item.effect)+(detail?'<span class="goalNext">'+esc(detail)+'</span>':'')+'</button>'+
        (on||!done?pinControl(item,on,esc):'')+'</div>';
    }
    return tabs('Progress',filters,filter)+controls+
      '<div class="goalHeader"><p id="goalCount" role="status"></p>'+
      '<label><input type="checkbox" id="onlyPins">Pinned ('+pinned.size+')</label>'+
      '<label><input type="checkbox" id="fixedOnly">Permanent only</label></div>'+
      small(filter==='ready'?'You can start or continue these goals now. Pin one to follow it in your report.':
        'Pin a goal to your report. Open an entry to see where to take the next step.')+
      '<div id="goalEmpty" hidden>'+btn('up-reset','Clear filters','Show all upgrades in this age.')+'</div>'+
      '<div class="goalList">'+groups.map(g=>'<section><h3>'+esc(g)+'</h3>'+
        rows.filter(row=>row.group===g).map(card).join('')+'</section>').join('')+
      '</div><button class="goalTop" hidden>↑ Filters</button>';
  }
  function paint(s,body){
    const select=body.querySelector('#compareHero');
    if(select)select.onchange=()=>{hero=select.value;recheck()};
    const input=body.querySelector('#findUpgrade');
    if(!input)return;
    const groups=body.querySelector('#upgradeGroup'),only=body.querySelector('#fixedOnly');
    const top=body.querySelector('.goalTop'),pins=body.querySelector('#onlyPins');
    top.onclick=()=>{body.scrollTop=0;only.focus({preventScroll:true})};
    body.onscroll=()=>{top.hidden=body.scrollTop<Math.max(350,body.clientHeight*.7)};
    const aliases=Object.fromEntries(jobs.map(k=>[jobsText[k].toLowerCase(),work[k][0].toLowerCase()]));
    const indexed=Array.from(body.querySelectorAll('.goalList section'),section=>{
      const category=section.querySelector('h3').textContent;
      const entries=Array.from(section.querySelectorAll('.goalRow'),row=>({
        row,text:(category+' '+Array.from(row.children,child=>child.textContent).join(' ')).toLowerCase()
      }));
      return {section,category,entries};
    });
    const apply=()=>{
      query=input.value;group=groups.value;fixed=only.checked;onlyPins=pins.checked;
      const search=query.toLowerCase().trim().split(/\s+/);
      let total=0;
      for(const {section,category,entries} of indexed){
        let count=0;
        for(const {row,text} of entries){
          const done=row.dataset.done==='true';
          const status=filter==='ready'?row.dataset.ready==='true':filter==='all'||done===(filter==='done');
          row.parentElement.hidden=!status||onlyPins&&row.parentElement.dataset.pinned!=='true'||
            fixed&&row.dataset.permanent!=='true'||!!(group&&group!==category)||
            !search.every(word=>text.includes(word)||Object.hasOwn(aliases,word)&&text.includes(aliases[word]));
          if(!row.parentElement.hidden)count++;
        }
        section.hidden=count===0;
        total+=count;
      }
      body.querySelector('#goalEmpty').hidden=total!==0;
      body.querySelector('#goalCount').textContent=total?
        total+' '+(total===1?'entry':'entries'):'No matches';
    };
    input.value=query;groups.value=group;only.checked=fixed;pins.checked=onlyPins;
    input.oninput=groups.onchange=only.onchange=pins.onchange=apply;apply();
  }
  function view(s,b){
    const content=({field,battle,town,goals})[page](s,b);
    return '<div class="statHeader">'+heading('Bellwater · '+ageTitles[currentAge(s)],'Stats & upgrades')+'</div>'+
      tabs('Stats and upgrades',pages,page)+content;
  }
  function select(s,id){
    if(id==='upgrades'){page='field';return 'upgrades'}
    if(!id.startsWith('up-'))return null;
    const [,action,k,h,marked]=id.split('-');
    if(action==='job'){job=k;follow=false}
    if(action==='inspect'){page='field';job=k;hero=h;follow=marked==='site'}
    if(['related','remaining','reset','tracked','now'].includes(action)){
      page='goals';group='';fixed=false;onlyPins=action==='tracked';query=action==='related'?jobsText[job]:'';
      filter=onlyPins||action==='reset'?'all':action==='now'?'ready':'todo';
    }
    if(action==='site'){job=site(s.board)[0];follow=true}
    if(Object.hasOwn(pages,action))page=action;
    if(Object.hasOwn(filters,action))filter=action;
    return 'upgrades';
  }
  function snapshot(){
    const state=[page,job,hero,follow,filter,group,query,fixed,onlyPins];
    return ()=>{[page,job,hero,follow,filter,group,query,fixed,onlyPins]=state};
  }
  const fieldContext=()=>page==='field'?{kind:job,hero,follow}:null;
  return {views:{upgrades:view},key:()=>'stats-'+page,select,snapshot,paint,fieldContext};
}
