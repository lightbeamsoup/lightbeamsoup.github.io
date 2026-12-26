import {homeCalendar} from './clock.js';
import {standards,outfit} from './equipment.js';
import {members,roster} from './guild.js?v=9';
import {makeTown} from './town.js?v=9';
import {actions,summary} from './wisp.js';
import {paintRun,wispBadge} from './wisp-art.js';
import {
  work,tools,leaders,nameOf,request,site,activeProject,institutions,improved,nextProject,moreWork,
  prepareBoard,acknowledge,purposes,outcome,dedicate,donation,give,resource,plan,reward,dispatch,report,leave,step
} from './board.js';

const $=id=>document.getElementById(id);
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tag=t=>'<div class="eyebrow">'+esc(t)+'</div>';
const heading=(k,t)=>tag(k)+'<h2 tabindex="-1">'+esc(t)+'</h2>';
const para=t=>'<p>'+esc(t)+'</p>';
const small=t=>'<small>'+esc(t)+'</small>';
const row=(t,u='')=>'<b>'+esc(t)+'</b>'+(u?small(u):'');
const btn=(id,t,u='',c='',disabled=false)=>'<button class="sheetAction '+c+'" data-do="'+esc(id)+'"'+(disabled?' disabled':'')+'>'+row(t,u)+'</button>';
const cols=(a,b)=>'<div class="deskCols"><section>'+a+'</section><section>'+b+'</section></div>';
const done=(title,detail='')=>'<div class="sheetAction checked">'+row('✓ '+title,detail)+'</div>';
const landscape='<canvas id="boardQuay" width="384" height="180" role="img" aria-label="Bellwater today"></canvas>';
const age=s=>s.car?'Age II · Industry':'Age I · Rediscovery';
const dailyLabel=b=>b.day.done.length?'Daily fulfilled · '+b.day.done.length+'/3':'Daily · Choose one';
const projectLabel=b=>{
  const p=activeProject(b);
  return p.name+' · '+(b.week.closed?'Complete':b.week.done.length+'/'+p.steps.length);
};
const stash=s=>'In store · '+s.flour+' flour · '+s.timber+' timber · '+s.ore+' ore';
const toolLabel=b=>b.tool?tools[b.tool][0]:'No field tool';
const stockLabel=(s,k)=>resource(s,k)===work[k][1]?resource(s,k):'timber until the first haul';
const waiting=b=>(b.away?btn('return','Read '+nameOf(b.away.hero)+'’s report',work[b.away.kind][0]+' · '+b.away.odds+'% search chance','prime'):'')+
  (b.run?btn('resume','Resume · '+work[b.run.kind][0],nameOf(b.run.hero)+' and Wisp','prime'):'');
const discovery=b=>site(b)&&!b.run?.follow&&!b.away?.follow?
  btn('site','Explore · '+site(b)[1],reward(b)+' · Lead or delegate','glow'):'';
const log=b=>b.log.length?'<details><summary>Recent work · '+b.log.length+'</summary>'+b.log.map(para).join('')+'</details>':'';
const crewTips={arc:'Stronger strikes',mend:'Restore more at camp',hook:'Free hauling',guard:'Block 1 damage',start:'Cheaper hauling',insulate:'Soften heavy blows',track:'Easier caches and shortcuts',dispatch:'Start with a key'};
const standardTips={field:'Cheaper caches and safer shortcuts',ward:'Block 1 damage',rigging:'Cheaper hauling'};

export function guildBoard({get,save,redraw,light,training}){
  const desk=$('desk'),body=$('deskBody'),opener=$('board');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let page='report',kind='timber',hero='mara',follow=false,receipt,frame,lastTown;
  wispBadge(opener.querySelector('canvas'));

  function morning(s,b){
    const {phase}=light(),t=b.last;
    const current=phase==='dawn'||phase==='morning'?'Morning':phase==='afternoon'?'Afternoon':'Evening';
    const sign=n=>n<0?'−'+Math.abs(n):'+'+n;
    const shift=t.hours?'Last '+t.hours+'h · '+sign(t.flour)+' flour · '+sign(t.timber)+' timber · '+sign(t.ore)+' ore':
      s.wheel?'The mill is turning. Its first shift is underway.':'Repair the wheel to begin hourly production.';
    const urgent=s.found&&!s.leader?btn('town','New tunnel · Choose a scout','The crews stopped at the entrance.','glow'):
      training(s)?btn('guild','Choose a specialty','A guild member is ready to train.'):
      s.age.active?btn('town','Resume your chapter','The expedition is waiting for you.'):'';
    return cols(heading(age(s),current+' report')+landscape+
      '<div class="shift">'+row(shift,stash(s))+'</div>'+log(b)+
      btn('quiet',b.quiet?'Show report on return':'Show only when tapped',b.quiet?'Automatic reports are off.':'First return after a shift each home day.','plain'),
      tag('At the guild hall')+waiting(b)+discovery(b)+urgent+
      (!b.run?btn('logs','Gather logs with Wisp','A new trail every trip · 1–3 timber','prime'):'')+
      btn('daily',dailyLabel(b),b.day.offers.map(k=>(b.day.done.includes(k)?'✓ ':'')+work[k][0]).join(' · '))+
      btn('weekly','Weekly · '+projectLabel(b),b.week.closed?'See the waterfront':b.week.done.length===3?'Choose the future of this project':'Contribute in any order')+
      btn('town','Back to Bellwater','','plain'));
  }
  function daily(s,b){
    const d=b.day,carried=d.since<homeCalendar(s.almanac.zone).day;
    const names=['Guild','Expedition','Town'];
    return cols(heading(carried?'Carried request · No deadline':age(s),dailyLabel(b))+
      para(d.done.length?'The guild has what it needs today. The other requests are optional.':'Help one neighbor for a packed lunch. It adds one stamina on your next outing, even if a project already helps.')+
      para('Lead with Wisp, assign a crew or finish matching story work. Surplus stores can cover a supply request.')+
      small('New requests at home midnight after you help. No streak or backlog.')+
      (b.favor?done('Lunch packed','One in reserve'):'')+waiting(b)+discovery(b),
      d.offers.map((k,i)=>{
        const [title,line]=request(s,k);
        return tag(names[i]+' · '+work[k][0])+(d.done.includes(k)?done(title,outcome(s,k)):btn('ask-'+k,title,line));
      }).join('')+btn('weekly',projectLabel(b),'One job can help both.','plain'));
  }
  function weekly(s,b){
    const w=b.week,p=activeProject(b),renew=!!b.built[p.id];
    let jobs='';
    if(w.closed){
      const next=nextProject(s);
      jobs=done(p.choices.find(c=>c.id===b.built[p.id]).name,'The change is visible on the waterfront.')+
        (next?btn('more','Start '+next.name,'Optional · Work ahead today','prime'):para('All current sites are built. On Monday, help a neighborhood renew its work for a packed lunch.'))+
        btn('town','See Bellwater');
    }else if(w.done.length===p.steps.length){
      jobs=renew?btn('renew','Renew the project','Keep the current dedication and pack a lunch.','prime'):
        tag('Choose one permanent dedication')+small('Matching jobs gain 1 starting stamina and +10 points on guild searches. Benefits of the same kind do not stack.')+
        p.choices.map(c=>btn('choose-'+c.id,c.name+' · '+work[c.bonus][0],c.detail+(improved(b,c.bonus)?' Already supported · no extra bonus.':''),'glow')).join('');
    }else{
      jobs=p.steps.map(t=>w.done.includes(t.kind)?done(t.title):btn('ask-'+t.kind,t.title,work[t.kind][0]+' · '+t.detail)).join('')+waiting(b);
    }
    const list=institutions(b);
    return cols(heading('Weekly project · '+(renew&&!w.closed?'Renewal':age(s)),projectLabel(b))+
      (w.closed?landscape:'')+para(p.story)+
      (!w.closed?small('Complete three steps in any order. Matching campaign work counts. Unfinished projects stay past Monday.'):'')+
      (list.length?'<details><summary>On the waterfront · '+list.length+'</summary>'+list.map(c=>para(c.name+' · '+work[c.bonus][0])).join('')+'</details>':''),
      jobs);
  }
  function kit(s,b){
    const standard=outfit(s).standard;
    return cols(heading('Short outings · Shared equipment','Field tools')+
      para('Read a cache or take a sentry core. The guild marks a site for you to explore or assign. Leading the follow-up guarantees recovery.')+
      (s.car?para('In Industry, recovering a familiar tool teaches a pattern. Crews get its search bonus even when you carry something else.'):'')+
      discovery(b)+btn('gear',standards[standard].name,standardTips[standard]+' · Open Gear')+
      btn('guild','Guild training','Up to 3 XP per person. Each new kind of work earns 1 XP.','plain'),
      Object.entries(tools).map(([id,[name,info]])=>b.tools.includes(id)?
        btn('tool-'+id,(b.tool===id?'Equipped · ':'')+name,info+(b.patterns.includes(id)?' Patrol pattern learned.':''),b.tool===id?'prime':''):
        '<div class="sheetAction locked">'+row(name+' · Undiscovered',info)+'</div>').join('')+
      small('One tool for the crew. Change it for free before any outing.')+btn('wisp','Go with Wisp','','glow'));
  }
  function outings(s,b){
    return cols(heading(age(s),'Follow Wisp')+
      '<canvas id="goldGuide" width="48" height="48" aria-hidden="true"></canvas>'+
      para('Pick a job and follow the golden light. Four bends, a few choices, then home. No tickets, timer or daily limit.')+
      para('Fight a sentry or take the quiet path. Even a full storehouse leaves room for discoveries.')+small(stash(s))+
      discovery(b)+waiting(b)+btn('kit',toolLabel(b),standards[outfit(s).standard].name+' · Change equipment','plain'),
      '<div class="jobGrid">'+Object.entries(work).map(([k,[name]])=>btn('ask-'+k,name,'1–3 '+stockLabel(s,k)+(purposes(s,k).length?' · Requested':''),k==='timber'?'prime':'')).join('')+'</div>');
  }
  function briefing(s,b){
    if(follow&&!site(b))return outings(s,b);
    const k=kind,{kit,odds,factors}=plan(s,k,hero,follow),target=purposes(s,k);
    const title=follow?site(b)[1]:work[k][0];
    const choices=leaders(s).filter(h=>h!==b.away?.hero&&h!==b.run?.hero).map(h=>'<option value="'+h+'"'+(hero===h?' selected':'')+'>'+nameOf(h)+' · '+plan(s,k,h,follow).odds+'% search</option>').join('');
    const role=members[hero]?.role||'Guild crew',skill=kit.specialty;
    const canSend=follow||target.length;
    return cols(heading(follow?b.source||'Discovered site':'Wisp · '+age(s),title)+
      (follow?para(site(b)[2])+small('Find · '+reward(b)):'')+
      (target.length?para('Helps '+target.join(' and ')+'.'):'')+
      '<label for="leader">Field leader</label><select id="leader">'+choices+'</select>'+
      small(role+' · '+(skill?crewTips[skill]:'No specialty')+' · Fieldwork '+b.xp[hero].length+'/3')+
      small(standards[kit.standard].name+' · '+toolLabel(b)+(kit.bonus?' · Civic +1':'')+(kit.lunch?' · Lunch +1':'')+' · '+(2+Number(kit.bonus)+Number(kit.lunch))+'/4 stamina')+
      '<details><summary>How the guild searches · '+odds+'%</summary>'+para(factors.map(([t,v])=>t+' +'+v).join(' · ')+'. Maximum 95%.')+'</details>',
      (b.run?btn('resume','Resume · '+work[b.run.kind][0],'Finish or leave the open trail first.','prime'):
        btn('lead','Lead with '+nameOf(hero),'1–3 '+stockLabel(s,k)+(follow?' · Guaranteed recovery':' · Choose each stop'),'prime'))+
      (b.away?btn('return','Read '+nameOf(b.away.hero)+'’s report','One crew at a time.'):
        canSend&&b.run?.kind!==k?btn('send','Send '+nameOf(hero),(follow?odds+'% to recover the find and 1 '+stockLabel(s,k):'1 '+stockLabel(s,k)+' · '+odds+'% to find a site')+'. Read the result anytime.'):'')+
      (!canSend?small('Crews take requests, project work and new discoveries. Free outings are yours to lead.'):'')+
      (!follow&&donation(s,k)?btn('give','Supply 2 '+k+' from stores',stash(s)):'')+
      btn('kit','Review field tools','','plain'));
  }

  function route(s,b){
    const r=b.run,v=summary(r),opts=actions(r);
    const spots=opts.filter(o=>o.node!=null).map(o=>{
      const n=r.nodes[o.node];
      return '<button data-spot="'+o.node+'" data-do="step-'+o.id+'" style="left:'+100*n.x/384+'%;top:'+100*n.y/180+'%" aria-label="'+esc(o.label)+'"></button>';
    }).join('');
    return cols(tag('Wisp · '+nameOf(r.hero)+' · '+(r.follow?site(b)[1]:work[r.kind][0]))+
      '<div id="trail"><canvas id="routeArt" width="384" height="180" role="img" aria-label="Wisp’s route"></canvas>'+spots+'</div>'+
      '<div class="trailStats">'+esc(v.quote)+'</div>',
      '<div aria-live="polite"><h2 tabindex="-1">'+esc(v.title)+'</h2>'+para(v.body)+'</div>'+
      opts.map(o=>btn('step-'+o.id,o.label,o.detail,o.primary?'prime':'',o.disabled)).join('')+
      '<div class="deskFoot">'+btn('town','Save & close','','plain')+btn('quit','Leave trail','','plain')+'</div>');
  }
  function result(s,b){
    return cols(heading(age(s),receipt.title)+landscape+para(receipt.body),
      tag('Field report')+para(receipt.text)+small(stash(s))+
      discovery(b)+waiting(b)+
      (!b.week.closed&&b.week.done.length===3?btn('weekly','Finish '+activeProject(b).name,'All three contributions received.','prime'):'')+
      (training(s)?btn('guild','Choose a specialty'):'')+
      (!b.run?btn('again','Another trail · '+work[receipt.kind][0],'Fresh map with the current kit.','prime'):'')+
      btn('weekly',projectLabel(b))+btn('town','Back to Bellwater','','plain'));
  }
  function sent(s,b){
    return cols(heading('Guild assignment',nameOf(b.away.hero)+' sets out')+landscape,
      para('The crew can handle this run. If they spot a new site, they’ll mark it for your decision.')+
      waiting(b)+btn('town','Return to town','Their report will be here when you return.'));
  }
  function render(next=page){
    const s=get(),b=s.board;
    cancelAnimationFrame(frame);
    const free=leaders(s).filter(h=>h!==b.away?.hero&&h!==b.run?.hero);
    if(!free.includes(hero)&&!b.run)hero=free[0];
    if(next==='brief'&&!free.includes(hero))hero=free[0];
    if((next==='run'||next==='quit')&&!b.run||next==='sent'&&!b.away||next==='brief'&&follow&&(!site(b)||b.run?.follow||b.away?.follow))next='report';
    page=next;
    const active=['run','brief','quit'].includes(page)?'wisp':page;
    for(const el of desk.querySelectorAll('[data-tab]'))el.setAttribute('aria-pressed',String(el.dataset.tab===active));
    desk.classList.toggle('onTrail',page==='run');
    const view={report:morning,daily,weekly,wisp:outings,kit,brief:briefing,run:route,result,sent,
      quit:()=>heading('Leave without cargo?','The crew can turn back')+para('This trail and its cargo will be lost. Your chapter, marked sites and town will be safe.')+btn('resume','Stay on the trail','','prime')+btn('abandon','Leave without cargo')};
    body.innerHTML=view[page](s,b);
    if($('leader'))$('leader').onchange=e=>{hero=e.target.value;render();$('leader').focus({preventScroll:true})};
    if($('boardQuay'))makeTown($('boardQuay'))({...s,visit:true},2,light());
    if($('goldGuide'))wispBadge($('goldGuide'));
    const canvas=$('routeArt');
    if(canvas){
      let last=-100;
      const draw=t=>{
        if(!desk.open||page!=='run'||!b.run)return;
        if(t-last>48&&!document.hidden){paintRun(canvas,b.run,still.matches?0:t/1000,light());last=t}
        if(!still.matches)frame=requestAnimationFrame(draw);
      };
      draw(0);
    }
    if(desk.open)body.querySelector('h2')?.focus({preventScroll:true});
    body.scrollTop=0;
  }
  function badge(){
    const s=get(),b=s.board;
    const highlight=b.away||site(b)||b.net.hours||b.run||(!b.week.closed&&b.week.done.length===3);
    const text=b.away?'Return':b.run?'Wisp':site(b)?'New site':'Report';
    opener.classList.toggle('newWork',!!highlight);
    opener.querySelector('span').textContent=text;
    opener.title='Guild report · Daily & weekly quests · Wisp outings';
    opener.setAttribute('aria-label',text+' · '+opener.title);
  }
  function update(now){
    const s=get(),changed=prepareBoard(s,now);
    if(changed)save();
    badge();
    if(desk.open&&(changed||s!==lastTown))render(s!==lastTown&&page==='result'?'report':page);
    lastTown=s;
  }
  function arrive(){
    const s=get(),b=s.board;
    if(desk.open||document.querySelector('dialog[open]')||b.quiet||s.age.active||b.run||s.found||!b.net.hours)return;
    if(b.read<homeCalendar(s.almanac.zone).day)open('report');
  }
  function open(tab){
    const s=get();
    update(Date.now());
    if(tab==='report'){acknowledge(s);save();badge()}
    if(!desk.open)desk.showModal();
    render(tab);
  }
  function change(next){
    save();redraw();render(next);
  }
  function go(id){
    const s=get(),b=s.board;
    if(['daily','weekly','wisp','kit','report'].includes(id))return open(id);
    if(id==='town'||id==='guild'||id==='gear'){
      desk.close();
      if(id!=='town')$(id).click();
      return;
    }
    if(id==='quiet'){b.quiet=!b.quiet;return change('report')}
    if(id==='logs'||id.startsWith('ask-')||id==='site'){
      follow=id==='site';
      kind=follow?site(b)[0]:id==='logs'?'timber':id.slice(4);
      return render('brief');
    }
    if(id==='again'){follow=false;kind=receipt.kind;id='lead'}
    if(id==='lead'&&leave(s,kind,hero,follow))return change('run');
    if(id==='send'&&dispatch(s,kind,hero,follow))return change('sent');
    if(id==='return'){
      receipt=report(s);
      return change(receipt?'result':'report');
    }
    if(id==='resume')return render('run');
    if(id==='quit')return render('quit');
    if(id==='abandon'){b.run=null;return change('wisp')}
    if(id.startsWith('step-')){
      const res=step(s,id.slice(5));
      if(!res)return;
      if(res===true){save();return render('run')}
      receipt=res;return change('result');
    }
    if(id.startsWith('tool-')&&b.tools.includes(id.slice(5))){
      b.tool=id.slice(5);return change('kit');
    }
    if(id==='give'&&give(s,kind)){
      receipt={title:'Delivered from stores',body:'The quartermaster draws on the town’s surplus.',text:b.log[0],kind};
      return change('result');
    }
    if(id==='more'&&moreWork(s))return change('weekly');
    if(id==='renew'||id.startsWith('choose-')){
      if(dedicate(s,id==='renew'?id:id.slice(7)))return change('weekly');
    }
    render('report');
  }
  desk.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.id==='closeDesk')desk.close();
    else if(button.dataset.tab)open(button.dataset.tab);
    else if(button.dataset.do)go(button.dataset.do);
  };
  desk.addEventListener('close',()=>cancelAnimationFrame(frame));
  opener.onclick=()=>open('report');
  opener.addEventListener('kit',()=>open('kit'));
  $('openBoard').onclick=()=>{$('journal').close();open('report')};
  return {update,arrive};
}
