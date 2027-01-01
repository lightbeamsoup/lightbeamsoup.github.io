import {turningPages} from './turnings.js?v=58';
import {currentAge} from './campaign-age.js?v=55';
import {mandatePages,watchLink,priorityPreview,routeNotes} from './mandate-ui.js?v=55';
import {trailSupport,watchesOn} from './mandates.js?v=55';
import {standingOrders,standingSummary,standingReceipt,standingSlots,standingLimit} from './standing.js?v=55';
import {dutyBadge} from './duty-status-ui.js?v=52';
import {guildRank,chapterOf,houseName} from './guild-command.js?v=55';
import {methodsPages} from './methods-ui.js?v=55';
import {skyPages} from './sky-ui.js?v=57';
import {flightPages} from './flight-ui.js?v=55';
import {watchLogPages} from './watch-log-ui.js?v=57';
import {operationPages} from './operations-ui.js?v=57';
import {commandPages} from './command-ui.js?v=57';
import {automatic,houseIds} from './guild-charters.js?v=55';
import {fabricationPages} from './fabrication-ui.js?v=59';
import {crewReason,dispatchPreview,trailPreview} from './captain-ui.js?v=55';
import {captainNote,standingLessons} from './crew-orders.js?v=55';
import {provisionOffer,provisionNote} from './fabrication.js?v=55';
import {makeDistricts} from './district-art.js?v=57';
import {districtOfProject,districtName,landmarks} from './districts.js?v=57';
import {hallbookPages} from './hallbook.js?v=57';
import {hallPages} from './hall-ui.js?v=59';
import {heritagePages} from './heritage-ui.js?v=57';
import {hallTradition,showColors} from './traditions.js?v=55';
import {latestRound,passCall} from './rounds.js?v=55';
import {servicePages,relayRule} from './service-ui.js?v=57';
import {duties,setPolicy,pinService,slipFor,dailyNote} from './service.js?v=55';
import {openDiscovery,discoveryAction} from './service-discoveries.js?v=55';
import {readAllStories,storyAction} from './service-stories.js?v=55';
import {ageLabel as age} from './guild-library.js?v=59';
import {townGuide} from './town-guide.js?v=59';
import {regionalGuide,ridgeActivity} from './activities.js?v=59';
import {targetLines} from './activity-ui.js?v=59';
import {activityKey,activityPlan,toggleActivity} from './activity-plan.js?v=59';
import {outing} from './activity-credit.js?v=59';
import {fieldTraining} from './field-training.js?v=55';
import {trainingPanel,trainingRule,trainingMode,departureNote} from './training-ui.js?v=57';
import {trailLabel} from './guidance.js?v=59';
import {civicRule,civicWeek,dailyExchange} from './civic-week.js?v=55';
import {civicBrief,civicDecision,civicStatus,civicOffer} from './civic-ui.js?v=55';
import {weeklyHelp} from './service-week.js?v=55';
import {prizeAt,trailAge} from './field-sites.js?v=55';
import {showMenu,leaveFor,dismissMenu} from './menus.js?v=48';
import {compareTools,taskTools,equipFieldTool} from './field-tools.js?v=57';
import {toggleGoal} from './goal-pins.js?v=55';
import {upgrades,staminaPreview,cargoOutlook,toolGuide,skillEffect,standardEffect,matchingJobs} from './upgrades.js?v=59';
import {devices,studies} from './research.js?v=55';
import {boroughTool} from './borough.js?v=55';
import {upgradePages,pinControl} from './upgrades-ui.js?v=59';
import {boardScore,chime} from './music.js?v=33';
import {boardMusic} from './score.js?v=33';
import {compareBonuses} from './bonus-ui.js?v=59';
import {decision} from './decisions.js?v=42';
import {chroniclePages} from './chronicle-ui.js?v=59';
import {reportPages} from './report-ui.js?v=59';
import {fieldStats,takeStock,tally} from './playtime.js?v=55';
import {masteryPages} from './mastery-ui.js?v=59';
import {trailTeacher,teachingLight} from './mastery.js?v=55';
import {companyPages} from './company-ui.js?v=59';
import {atlasPages} from './atlas-ui.js?v=57';
import {boroughPages} from './borough-ui.js?v=55';
import {researchPages} from './research-ui.js?v=59';
import {crewOptions,crewPlan,crewName,jobsText,person,people,tricks} from './company.js?v=55';
import {lessonNames,lastClass} from './mentoring.js?v=55';
import {townPages} from './life-ui.js?v=59';
import {paintFamily} from './family-art.js?v=21';
import {skies} from './weather.js';
import {room} from './settlement.js?v=38';
import {elapse} from './campaign.js?v=59';
import {homeCalendar} from './clock.js';
import {standards,outfit,equip} from './equipment.js';
import {members,roster} from './guild.js?v=54';
import {makeTown} from './town.js?v=58';
import {trailNote} from './civic-trail.js?v=53';
import {actions,summary} from './wisp.js?v=57';
import {paintRun,wispBadge} from './wisp-art.js?v=57';
import {
  work,tools,leaders,nameOf,request,site,clueOutlook,atlasOutlook,activeProject,nextProject,moreWork,
  mapped,planStanding,changeStanding,standingRows,beginRenewal,scouts,atlasField,atlasSearch,prepareBoard,acknowledge,homePreview,requestMatch,purposes,outcome,dedicate,donation,donationCost,give,resource,plan,searchAid,tipOffer,reward,dispatch,report,leave,step,trainingOffer
} from './board.js?v=57';

const $=id=>document.getElementById(id);
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tag=t=>'<div class="eyebrow">'+esc(t)+'</div>';
const heading=(k,t)=>tag(k)+'<h2 tabindex="-1">'+esc(t)+'</h2>';
const para=t=>'<p>'+esc(t)+'</p>';
const small=t=>'<small>'+esc(t)+'</small>';
const row=(t,u='')=>'<b>'+esc(t)+'</b>'+(Array.isArray(u)?u.map(small).join(''):u?small(u):'');
const permanent=seal=>seal==='Permanent'||seal==='Lasting memory';
const btn=(id,t,u='',c='',disabled=false)=>{
  const seal=decision(id);
  const stamp=seal?'<span class="bwSeal'+(seal==='Change anytime'?' free':'')+'">'+(permanent(seal)?'Preview · ':'')+seal+'</span>':'';
  return '<button class="sheetAction '+c+'" data-do="'+esc(id)+'"'+(disabled?' disabled':'')+'>'+stamp+row(t,u)+'</button>';
};
const cols=(a,b)=>'<div class="deskCols"><section>'+a+'</section><section>'+b+'</section></div>';
const done=(title,detail='')=>'<div class="sheetAction checked">'+row('✓ '+title,detail)+'</div>';
const landscape='<canvas id="boardQuay" width="384" height="180" role="img" aria-label="Bellwater today"></canvas>';
const dailyLabel=b=>b.day.done.length?'Daily fulfilled · '+b.day.done.length+'/3':'Daily · Choose one';
const projectLabel=b=>{
  const p=activeProject(b);
  return p.name+' · '+(b.week.closed?'Complete':b.week.done.length+'/'+p.steps.length);
};
const stash=s=>'In store · '+s.flour+' flour · '+s.timber+' timber · '+s.ore+' ore';
const toolLabel=b=>b.tool?tools[b.tool][0]:'No field tool';
function haulLabel(s,k,max=3){
  const stock=resource(s,k),space=Math.min(max,room(s,stock));
  return space?'Up to '+space+' '+stock+' in store':'Local delivery · '+stock;
}
function best(s,k){
  const score=s.board.best[trailAge(s)+'-'+k]||0;
  return score===7?'★ Perfect trail':score?'Best '+Math.floor(score/2)+'/3'+(score%2?' + clue':''):'';
}
const fieldNote=note=>note?'<div class="fieldNote">'+row(note.title,note.detail)+'</div>':'';
const fieldLinks=rec=>[rec.spent,rec.discovery,rec.atlas,rec.route].filter(Boolean).map(note=>
  note.action?btn(note.action,note.title+' →',note.detail,note===rec.discovery?'glow':''):fieldNote(note)).join('');
function tipCard(s,hero){
  const offer=tipOffer(s,hero);
  return offer?.action?btn(offer.action,offer.title+' →',offer.detail,'glow'):fieldNote(offer);
}
const waiting=b=>(b.away?btn('return','Read '+nameOf(b.away.hero)+'’s report',work[b.away.kind][0]+' · '+b.away.odds+'% search chance','prime'):'')+
  (b.run?btn('resume','Resume · '+work[b.run.kind][0],nameOf(b.run.hero)+' and Wisp','prime'):'');
const log=b=>b.log.length?'<details><summary>Recent work · '+b.log.length+'</summary>'+b.log.map(para).join('')+'</details>':'';
export function guildBoard({openFestivals,openGear,get,save,redraw,light,training,train,promenade,start,returnStory,returnToTown}){
  const discovery=b=>site(b)&&!b.run?.follow&&!b.away?.follow?
    btn('site',(prizeAt(b).type==='lunch'?'Repeat · ':'Explore · ')+site(b)[1],
      reward(b)+' · '+trainingMode(get(),site(b)[0],true).mode,prizeAt(b).type==='lunch'?'':'glow'):'';
  const desk=$('desk'),body=$('deskBody'),opener=$('board');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let page='report',kind='timber',hero='mara',follow=false,receipt,frame,lastTown,lastStock;
  wispBadge(opener.querySelector('canvas'));

  let changing=false,toolTrip=null;
  function toolPreview(s){
    const info=compareTools(s,toolTrip);
    const header=info.title?fieldNote({title:info.title+' · '+info.leader,detail:info.delegated}):'';
    const back=info.title?btn(info.action,'Review · '+info.title,'Return to '+info.leader+'’s plan.','glow'):'';
    return {header,back,current:info.current,describe:info.describe,kits:info.kits};
  }
  const ui={btn,cols,heading,tag,para,small,stash,done,landscape,esc,light,scouts,training,fieldLinks,scouted:atlasSearch,
    toolPreview,
    field:(s,...args)=>{tally(s,'atlas');return atlasField(s,...args)}};
  const town=townPages(ui);
  const extras={ascent:skyPages(ui),watches:mandatePages(ui),methods:methodsPages(ui),flight:flightPages(ui),watchLog:watchLogPages(ui),ops:operationPages(ui),command:commandPages(ui),school:masteryPages(ui),directory:townGuide(ui),fabrication:fabricationPages(ui),hall:hallPages(ui),hallbook:hallbookPages(ui),turnings:turningPages(ui,save),heritage:heritagePages(ui),service:servicePages(ui),report:reportPages(ui,{age,waiting,discovery,projectLabel,dailyLabel,log,haulLabel,refresh:()=>render()}),
    chronicle:chroniclePages(ui),company:companyPages(ui),atlas:atlasPages(ui),research:researchPages(ui),borough:boroughPages(ui),
    upgrades:upgradePages(ui,()=>render())};
  const views=Object.assign({},...Object.values(extras).map(e=>e.views));
  function daily(s,b){
    const d=b.day,carried=d.since<homeCalendar(s.almanac.zone).day;
    const names=['Guild','Expedition','Town'],swap=dailyExchange(s);
    return cols(heading(carried?'Carried request · No deadline':age(s),dailyLabel(b))+
      para(d.done.length?'The guild has what it needs today. Any other requests are optional.':'Help one neighbor for a packed lunch. It adds one stamina on your next outing, even if a project already helps.')+
      para('Lead with Wisp, assign a crew or finish matching story work. A supply request can also use '+donationCost(s)+' units from surplus stores.')+
      small('New requests at home midnight after you help. No streak or backlog.')+
      (b.favor?done('Lunch packed','One in reserve'):'')+
      (s.car?btn('service','Guild follow-up',dailyNote(s)||'After a request, someone at home can take on one extra duty for the day. No extra lunch or delivery.'):'')+
      waiting(b)+discovery(b),
      d.offers.map((k,i)=>{
        const [title,line]=request(s,k),extra=slipFor(s,k);
        const followup=extra?.support&&!d.companion?['At home · '+jobsText[extra.support]+' · '+extra.task]:[];
        const alt=swap?.to===k?swap.from:null;
        const row=d.done.includes(k)?done(title,[outcome(s,k),...followup]):
          btn('ask-'+k,title,[trainingMode(s,k).mode+' · '+trailLabel(s,k),line,...followup]);
        return tag(names[i]+' · '+work[k][0])+row+(alt&&!swap.used?
          btn('ask-'+alt,'Or · '+work[alt][0],[trainingMode(s,alt).mode+' · '+trailLabel(s,alt),'Daily exchange · Same request · '+title],'glow'):'');
      }).join('')+btn('weekly',projectLabel(b),'One job can help both.','plain'));
  }
  function weekly(s,b){
    const w=b.week,p=activeProject(b),renew=!!b.built[p.id];
    const list=landmarks(s),help=weeklyHelp(s),relay=relayRule(s),q=civicWeek(s);
    const built=list.find(c=>c.project===p.id);
    const tour=list.length?'<details><summary>Town landmarks · '+list.length+'</summary>'+
      small('Each supported job gets +1 starting stamina when you lead and +10 search points when you delegate. Two landmarks for the same job share one bonus.')+
      list.map(c=>btn('district-'+c.place,c.name+' · '+jobsText[c.bonus],[c.site+' · '+districtName(s,c.place)+' →',c.detail])).join('')+'</details>':'';
    let jobs='';
    if(w.closed){
      const next=nextProject(s),place=districtOfProject(p.id);
      const offer=civicOffer(s,ui),last=civicRule(s);
      jobs=done(w.renewed&&last?last.title:built.name,
        w.kept?'Renewed · Service unchanged. Lunch packed.':w.renewed?'Renewed · Lunch packed once. Your permanent dedication stays.':'See the change in '+districtName(s,place)+'.')+
        (next?btn('more','Start '+next.name,'Optional · Work ahead today','prime'):
          para('All current sites are built. '+(offer?'Renew now or wait until Monday.':'A new renewal opens on Monday.')+' Skip any week without losing benefits.'))+
        offer+
        btn('district-'+place,'Visit '+districtName(s,place),'See the landmark in town.');
    }else if(w.done.length===p.steps.length){
      jobs=renew?civicDecision(s,q,ui):
        tag('Choose one permanent dedication')+small('You can dedicate this project only once. Each job gets one civic bonus in addition to any Atlas bonus.')+
        p.choices.map(c=>{
          const source=list.find(x=>x.bonus===c.bonus);
          const effect=source?'Already supported by '+source.name+'.':'';
          return btn('choose-'+c.id,c.name+' · '+work[c.bonus][0],[c.detail,effect].filter(Boolean));
        }).join('');
    }else{
      jobs=(q?.steps||p.steps).map(t=>{
        if(w.done.includes(t.kind))return done(t.title,w.companion?.kind===t.kind?'Handled by '+person(w.companion.member):'');
        const original=btn('ask-'+t.kind,t.title,[trainingMode(s,t.kind).mode+' · '+work[t.kind][0],q?trailLabel(s,t.kind):trailLabel(s,t.kind)+' · '+t.detail]);
        if(!help?.active||help.to!==t.kind)return original;
        return original+btn('ask-'+help.from,'Or · '+work[help.from][0],
          [trainingMode(s,help.from).mode+' · '+trailLabel(s,help.from),'Same step · '+t.title],'glow');
      }).join('')+waiting(b);
    }
    return cols(heading('Weekly project · '+(renew&&!w.closed?'Renewal':p.age===3?'Age III · Regional':p.age===2?'Age II · Industry':'Age I · Rediscovery'),projectLabel(b))+
      (w.closed?landscape+para(built.detail):q?tag(q.name+' · '+q.title)+para(q.story):para(p.story))+
      civicStatus(s,ui)+(q&&w.done.length<q.steps.length?civicDecision(s,q,ui):'')+
      (relay?btn('service','Guild service',relay):'')+
      (help?tag('Alternative route')+para(help.line)+(help.active?small('Complete either job for one step. The first to finish counts.'):''):'')+
      (!w.closed?small('Complete three steps in any order. Matching campaign work counts. Unfinished projects stay past Monday.'):'')+
      tour,
      jobs);
  }
  function kit(s,b){
    const standard=outfit(s).standard;
    const preview=toolPreview(s);
    const list=Object.keys(tools).filter(id=>s.car||!devices[id]||studies[devices[id].study].age===1).map(id=>toolGuide(s,id));
    const owned=list.filter(t=>t.done),missing=list.filter(t=>!t.done);
    const finds=missing.filter(t=>!devices[t.id]),inventions=missing.filter(t=>devices[t.id]);
    const missingCard=t=>btn(t.action,t.name,t.effect+' '+t.source);
    const loans=Object.keys(work).filter(k=>boroughTool(s,k)).map(k=>jobsText[k]+' · '+tools[boroughTool(s,k)][0]);
    const patterns=b.patterns.map(id=>tools[id][0]+' · '+matchingJobs(id));
    return cols(heading('Wisp · One slot','Field tools')+
      small('Swap freely for new outings. Your open trails and sent crews keep their gear.')+preview.header+
      (b.tool?done('Equipped · '+toolLabel(b),toolGuide(s,b.tool).effect)+
        btn('stow','Stow '+toolLabel(b),preview.describe(null)):
        para(preview.current||(loans.length?'Empty slot · Matching loans applied automatically.':'Empty slot · You can lead without a tool.')))+
      (loans.length?small('Treaty loans · '+loans.join(' / ')):'')+
      owned.filter(t=>!t.equipped).map(t=>btn('tool-'+t.id,'Equip '+t.name,preview.describe(t.id))).join('')+
      (preview.back||btn('wisp','Plan a Wisp outing','','prime'))+
      tag('Separate crew kit')+btn('gear','Gear · '+standards[standard].name,standardEffect[standard]+' Works alongside one field tool.')+
      (preview.kits?.length?small('Switch for this plan and future trips. Your field tool stays equipped.')+
        preview.kits.map(({id,lines})=>btn('crew-kit-'+id,'Equip '+standards[id].name,lines)).join(''):'')+
      btn('upgrades','Compare job bonuses','Review search odds with your current kit.','plain'),
      tag(finds.length?'Tools from marked sites':'All three site tools recovered')+
      discovery(b)+finds.map(missingCard).join('')+
      (patterns.length?tag('Permanent patrol patterns')+small(patterns.join(' / '))+
        small('These jobs keep +10 search points even with an empty slot. The matching tool still helps on the trail. The bonus counts once.'):'')+
      tag(inventions.length?'Field inventions':'All current inventions built')+
      inventions.map(missingCard).join('')+
      btn('inventions','Visit the workshop','Check costs and build field tools with Tess.','plain'));
  }
  function routes(s,b){
    const teams=crewOptions(s),orders=standingRows(s),paid=standingReceipt(s),watchNote=routeNotes(s);
    const known=Object.keys(work).filter(k=>mapped(s,k));
    const recent=lastClass(s);
    function preview(rows,id,k){
      const supply=provisionOffer(s,k);
      const line=standingRows(s,rows).find(row=>row.hero===id);
      const effect=priorityPreview(s,rows);
      if(line.state!=='working')return line.line+(effect?' '+effect:'')+(supply?' When eligible, may use 1 '+supply.name+' for a second daily.':'');
      const lessons=standingLessons(s,k,line.crew);
      const atHome=homePreview(s,k,line.crew,'order');
      return [...(effect?[effect]:[]),'Now · '+purposes(s,k).join(' · '),...(supply&&!b.day.done.length?['Supplies · '+supply.label]:[]),...(lessons.length?['Mentoring · '+lessonNames(lessons)]:[]),
        ...(atHome.length?['At home · '+atHome.map(t=>person(t.member)+' · '+t.title).join(' / ')]:[])];
    }
    function choices(t){
      const prior=orders.find(o=>o.hero===t.id);
      const title=t.name+' · '+(prior?'Replace '+jobsText[prior.kind]:'Add order');
      const buttons=known.map(k=>{
        const rows=planStanding(s,t.id,k);
        return rows?btn('auto-'+t.id+'-'+k,(prior?'Replace with ':'Assign ')+jobsText[k],preview(rows,t.id,k)):'';
      }).join('');
      const count=orders.filter(o=>o.house===chapterOf(s,t.id)&&!o.parked).length;
      const blocked=prior?.parked||!prior&&count>=standingSlots(s,chapterOf(s,t.id));
      const detail=blocked?'All slots in this chapter are taken. Cancel another assignment here or move this squad.':
        !prior&&orders.length>=standingLimit(s)?'All orders are assigned, including any paused orders. Cancel one to free a slot.':
        'All charted routes are assigned. Cancel an order or lead a different trail first.';
      const content=small(t.detail)+ (buttons||small(detail));
      if(teams.length===1)return tag(title)+content;
      return '<details class="coPractice" name="crewRoutes"><summary>'+esc(title)+'</summary>'+content+'</details>';
    }
    function saved(o,i){
      const rows=standingOrders(s),others=rows.filter(r=>r.hero!==o.hero);
      const preview=i?priorityPreview(s,[rows[i],...others]):'';
      const duty=watchNote(o),prepared=duty.startsWith('Prepared');
      const state=dutyBadge({state:o.state==='waiting'&&prepared?'available':o.state,
        label:o.state==='working'?'Ready':o.state==='done'?'Completed':prepared?'Prepared':'Waiting'});
      return '<div class="coRank"><b>'+esc((i+1)+' · '+crewName(o.hero)+' · '+jobsText[o.kind])+'</b> '+state+
        small((automatic(s)?houseName(s,o.house)+' · ':'')+o.line)+(duty?small(duty):'')+
        '<div class="coRow">'+(i?btn('order-first-'+o.hero,'Move to first',preview):'')+
        btn('order-cancel-'+o.hero,'Cancel order',watchesOn(s)?priorityPreview(s,others):'')+'</div></div>';
    }
    const capacity=houseIds(s).map(h=>houseName(s,h)+' · '+orders.filter(o=>o.house===h&&!o.parked).length+'/'+standingSlots(s,h)).join(' / ');
    return cols(heading('Guild · '+standingSummary(s),'Standing orders')+
      para('The guild covers one daily request for free. The first available match runs automatically, even on assignment. Changing orders never pays twice.')+
      (paid?small('Completed · '+crewName(paid.crew)+' covered '+jobsText[paid.request]+'. New orders wait for the next board.'):'')+
      watchLink(s,btn)+(orders.length?orders.map(saved).join(''):small('No orders yet. Assign a route to a free squad.'))+
      (provisionNote(s)?btn('fab-tab-supply','Crew supplies',provisionNote(s)):'')+
      (recent.length?small('Last guild class · '+lessonNames(recent)):'')+
      '<details class="coPractice"><summary>What counts?</summary>'+
      small('An order may advance one matching weekly step and trigger a class and home service. No cargo, XP, pair memories or hourly costs. Only a crew supply allowance you approved can cover a second request.')+
      (automatic(s)?small('When a squad is unavailable, a free Auto squad in its chapter can cover the order if the chapter focus matches.'):'')+
      btn('co-list','Members & mentoring','Check practice, pupils and teachers.')+
      btn('works','Production orders','Compare hourly gains and costs at the mill.')+'</details>',
      tag('Assignments by squad')+small(capacity)+
      (!teams.length?btn('company','Form a squad','At least two free members.','glow'):'')+
      (known.length?houseIds(s).map(h=>{
        const list=teams.filter(t=>chapterOf(s,t.id)===h);
        return !list.length?'':(automatic(s)?tag(houseName(s,h)):'')+list.map(choices).join('');
      }).join(''):'')+
      small((s.landing?'':'Reopen the landing to place orders. ')+'Lead a Wisp trail and return with at least two cargo to chart each route. Each squad and each route can hold one order.')+
      btn('wisp','Go out with Wisp','','plain')+
      btn('operations','Chapter operations','Choose responsibilities for the guild.','plain'));
  }
  function duty(n){
    return n===4?'Inspect the mooring. Send a lookout aloft or arrange the mast winch.':n===3?'Coordinate two towns. Reserve a partner at the relay, then meet them for the final transfer.':
      n===2?'Direct the shift. Give the hoist crew two orders to line up a load.':
      'Lead the skiff. Choose a route at each fork.';
  }
  function outings(s,b){
    const ridge=regionalGuide(s,3);
    const story=ridge?btn('region-3',ridge.title+' · '+ridge.done+'/'+ridge.total,ridge.detail,'glow'):'';
    const trail=ridgeActivity(s);
    const fresh=trail?btn(trail.id,(trail.kind==='resume'?'Resume · ':'Free play · ')+trail.title,trail.line):'';
    return cols(heading(age(s),'Follow Wisp')+
      '<canvas id="goldGuide" width="48" height="48" aria-hidden="true"></canvas>'+
      (s.ascent?.records?.return5?btn('ascent',s.ascent.run?'Resume flight':'Above the quay','Flight desk · fly a changing return service. No repeat pay.'):'')+
      para(duty(trailAge(s))+' Four bends, then home. No daily limit. Bring back 2 cargo to chart a permanent route for standing orders. With 3, save +10 search points for one Wisp dispatch.')+
      small('★ Perfect trail · 3 cargo and a clue. A personal best for this job and age, with no extra reward.')+
      '<details><summary>Sentry fights · '+age(s).split(' · ')[0]+'</summary>'+
      small('Read the next attack. A Bite can be parried. A Slam calls for a dodge. Watch the turns left and the stamina cost. Retreat keeps earlier finds. A core trades this fight’s cargo for a clue.')+
      (s.car?small('Feint against Counter to expose its armor.'+(trailAge(s)>=3?' Ground a Surge, then watch for Counter.':'')):'')+
      small('Elites guard cargo and a clue. You can always take another route or slip past. No clock runs while you decide.')+'</details>'+
      small('✦ A matching signature can change one stop when you lead. Open a job to see your options.')+
      (civicRule(s)?btn('weekly',civicRule(s).title,civicRule(s).effect):'')+
      tipCard(s,hero)+
      '<details><summary>How to use a +10 tip</summary>'+
      small('Open a request, project job or marked site here and choose Send. A tip adds 10 points to the search for a clue or site reward. It adds no cargo.')+
      small('One tip fits. Check Send before leaving. A captain can hold the tip in reserve. Once used, it’s spent even on a miss. A second clue covers its own site first and saves the tip. Leading, standing orders and Atlas scouts leave it untouched.')+
      small('From 60 points a tip raises the chance from 60% to 70%. Above 70 each pair adds 1%, up to 95%. Check the change on Send.')+'</details>'+
      small('Neighbors use overflow. '+skies[light().weather].name+' · '+skies[light().weather].detail)+small(stash(s))+
      discovery(b)+waiting(b)+btn('routes','Standing orders',standingSummary(s))+btn('kit',toolLabel(b),standards[outfit(s).standard].name+' · Change equipment','plain'),
      story+fresh+tag('Who can take a job?')+small(trainingRule)+
      '<div class="jobGrid">'+Object.entries(work).map(([k,[name]])=>btn('ask-'+k,name,
        [trainingMode(s,k).label,[haulLabel(s,k),best(s,k)].filter(Boolean).join(' · ')],purposes(s,k).length===2?'glow':'')).join('')+'</div>');
  }
  function taskSlot(s){
    const info=taskTools(s,kind,hero,follow);
    if(!info)return '';
    const {current,effect,search,pick,choices}=info;
    const swap=({id,label,lines})=>btn('pack-'+(id||'stow'),label,lines,id===pick?.id?'glow':'');
    return '<div class="taskTools" role="group" aria-label="Field tool">'+
      tag('Field tool · '+current)+(effect?small('Lead · '+effect):'')+(search?small(search):'')+
      (pick?swap(pick):'')+
      (choices.length?'<details><summary>'+(pick?'Other tools':'Change tool')+' · '+choices.length+'</summary>'+
        choices.map(swap).join('')+'</details>':'')+
      (pick||choices.length?small('Your choice stays equipped for future trips.'):'')+'</div>';
  }
  function coaching(s,k,kit){
    const offer=trainingOffer(s,k,hero);
    if(!offer)return '';
    const {trainees,meal,cost,ok}=offer;
    const price=ok?s.flour+' → '+(s.flour-cost)+' flour':'Need '+(cost+3)+' flour to leave 3 in reserve. You have '+s.flour+'.';
    return '<details><summary>Let a trainee guide · '+cost+' flour</summary>'+
      small('On their first outing for this job, even after a lesson at home, a trainee can replace '+person(kit.guide)+'’s specialty ('+tricks[kit.specialty]+') for this trail. Practice stays the same.')+
      small('1 flour for coaching + '+(meal?meal+' for lunch':'your packed lunch')+' · Start at '+(3+Number(kit.bonus))+'/4 stamina. Paid at departure, even if you turn back.')+
      small(price)+trainees.map(t=>btn('coach-'+t.id,'Lead now with '+person(t.id)+' guiding · '+cost+' flour',skillEffect[t.skill],'',!ok)).join('')+'</details>';
  }
  function briefing(s,b){
    if(follow&&!site(b))return outings(s,b);
    const k=kind,trip=plan(s,k,hero,follow),target=purposes(s,k),support=trailSupport(s,k);
    const {kit,odds,points,evidence}=trip,aid=searchAid(trip),lightTeacher=teachingLight(s,k);
    const title=follow?site(b)[1]:work[k][0],sky=skies[kit.weather];
    const start=staminaPreview(s,k,kit),atlas=atlasOutlook(s,k,follow);
    const team=crewPlan(s,hero,k);
    const echo=follow&&s.research.active==='relay';
    const access=trainingMode(s,k,follow),canSend=access.send;
    const choices=leaders(s).map(h=>'<option value="'+h+'"'+(hero===h?' selected':'')+'>'+nameOf(h)+
      (canSend?' · '+plan(s,k,h,follow).odds+(follow?'% recovery':'% clue'):'')+'</option>').join('');
    const role=members[hero]?.role||'Guild crew',skill=kit.specialty;
    const chance=aid&&aid.before<odds?aid.change:odds+'%';
    const send=[(follow?chance+' to recover the find'+(echo?' · One retry on a miss':''):haulLabel(s,k,1)+' · '+chance+' to find a clue')+'.'];
    if(aid)send.push((aid.tip?'Spends tip even on a miss':'Uses second clue'+(b.tip?' and keeps tip':''))+
      ' · +'+aid.points+' points.'+(aid.before===odds?' Already at 95%. No gain.':''));
    else send[0]+=' Read the result anytime.';
    const supply=team&&canSend&&!follow&&!b.day.done.length&&requestMatch(s,k).daily&&provisionOffer(s,k);
    if(trip.notes)send.push('Uses the chapter’s notes on this send.');
    if(trip.decision?.save)send.push('Keeps your +10 tip for later.');
    if(supply)send.push('Supplies · '+supply.label);
    const cost=donationCost(s);
    const atHome=homePreview(s,k,hero);
    const priority=canSend&&trip.decision?.focus;
    const practice=fieldTraining(s,hero,k);
    const sentClass=priority?fieldTraining(s,hero,k,priority).lessons:null;
    const lessonChange=sentClass&&lessonNames(sentClass)!==lessonNames(practice.lessons||[]);
    const id=follow?'site':'ask-'+k,goals=outing(s,k,follow,hero,practice);
    const rewards=goals.filter(g=>!g.training);
    const tracked=goals.filter(g=>g.training&&g.key&&b.goals.includes(g.key));
    const key=activityKey(s,id);
    const busy=!follow&&[b.run,b.away].some(t=>t?.kind===k&&!t.follow);
    const pin=busy?'':pinControl({id:key,name:title},b.activityPins.includes(key),esc,'activity');
    return cols(heading(follow?(prizeAt(b).type==='lunch'?'Repeat · Packed lunch':b.source||'Discovered site'):'Wisp · '+trailLabel(s,k),title)+
      (follow?para(site(b)[2]):'')+
      '<label for="leader">Traveling party'+(canSend?' · Odds when sent':'')+'</label><select id="leader">'+choices+'</select>'+
      '<div class="briefCredit"><div class="activitySection">'+tag(access.label)+
      pin+'</div>'+small(departureNote(access,hero==='patrol'))+targetLines(s,id,rewards,esc,goals.length)+civicBrief(s,k,ui)+
      (hero==='patrol'?small('River patrol works separately. Select a founder or crew for guild practice.'):
        trainingPanel(practice,esc)+(lessonChange?small('Send changes this class to '+lessonNames(sentClass)+'.'):'')+(tracked.length?small('Pinned upgrade · '+tracked.map(g=>g.label).join(' · ')):''))
      +(atHome.length?'<details><summary>At home · '+atHome.map(t=>esc(t.type==='step'?'Weekly ✓ '+jobsText[t.kind]:duties[t.type])).join(' · ')+'</summary>'+
        atHome.map(t=>small(person(t.member)+' · '+jobsText[t.kind]+' · '+t.title+'. '+t.detail)).join('')+
        small('On a successful return if the roster and requests stay the same. Cargo can change shortage relief.')+'</details>':'')+'</div>'+
      (access.lead&&kit.trailAid?fieldNote({title:kit.trailAid==='shelter'?'Chapter shelter · Next led trip':'Town help · Once when you lead',detail:trailNote(kit.trailAid)}):'')+
      fieldNote(clueOutlook(s,k,follow))+
      '<div class="crewNotes">'+(atlas?'<details><summary>'+esc(atlas.title)+'</summary>'+small(atlas.detail)+'</details>':'')+
      small((team?team.detail:role+' · Fieldwork '+b.xp[hero].length+'/3')+' · '+(skill?skillEffect[skill]:'No specialty'))+
      small(standards[kit.standard].name+(kit.optics?' · Split light':''))+
      (access.lead?small('Lead · '+duty(kit.combat)+(b.tip?' Leading keeps your tip.':'')):'')+
      (canSend?'<details><summary>Delegated search · '+odds+'% ('+points+' points)</summary>'+para(evidence.map(([t,v])=>t+' +'+v).join(' · ')+'. Above 70 points, each additional pair adds 1%. Maximum 95%.')+'</details>':'')+
      btn('up-inspect-'+k+'-'+hero+(follow?'-site':''),'Compare bonuses & upgrades',jobsText[k]+' practice, leader odds and equipment.','plain')+'</div>',
      (access.lead?'<div class="staminaCard">'+row('Starting stamina · '+start.total+' / 4',start.sources.join(' · '))+
      '<details><summary>How stamina works</summary>'+
      small('Every trail starts at 2. A matching civic project and a lunch each add 1. Rest at camp or slip past a sentry to refill up to 4.')+
      (kit.lunch?small('You use this lunch when you lead, even if you leave early.'):'')+
      start.advice.map(([id,line])=>btn(id,line)).join('')+'</details></div>':'')+taskSlot(s)+
      (access.lead&&lightTeacher?small('Split light · '+person(lightTeacher)+' teaches this party to read risky rolls.'):'')+
      (access.lead?trailPreview(k,kit,ui,trailTeacher(s,hero,k)):'')+
      (s.ascent?.run?btn('ascent','Return to the sky journey','Finish or recall it before leading a Wisp trail.'):b.run?btn('resume','Resume · '+work[b.run.kind][0],'Finish or leave it before leading another trail.',canSend?'':'prime'):
        btn('lead','Lead with '+nameOf(hero),(start.cost?'Spend '+start.cost+' flour · ':'')+haulLabel(s,k)+(follow?' · Guaranteed recovery':' · Choose each stop'),'prime'))+
      (access.lead&&!b.run&&support&&!(k==='flour'&&kit.trailAid==='shelter')?btn('leadWatch','Lead with '+support.title,[
        nameOf(hero)+' · '+(start.cost?start.cost+' flour · ':'')+'Prepared by '+crewName(support.team)+' · '+person(support.member),
        support.detail,kit.trailAid?'Replaces this trip’s help · '+trailNote(kit.trailAid):'Uses the preparation on departure. Ordinary lead saves it for later.'],'glow'):'')+
      (canSend?dispatchPreview(s,hero,k,trip.decision,ui):'')+
      (canSend?btn('send','Send '+nameOf(hero),send,access.lead?'':'prime'):
        b.away?btn('return','Read '+nameOf(b.away.hero)+'’s report','One dispatch at a time.'): '')+
      coaching(s,k,kit)+
      (!follow&&donation(s,k)?btn('give','Supply '+cost+' '+k+' from stores',[
        s[k]+' → '+(s[k]-cost)+' '+k+(target.length===2?' · Counts for both daily and weekly work.':''),
        (cost>2?'The first train cuts the cost to 2. ':'')+'No practice or shortcut.'
      ]):'')+
      tag(sky.name)+small(sky.detail+' Extra cargo goes to neighbors.')+
      btn('kit',s.orin?'Compare tools & crew kits':'Compare field tools','See the tradeoffs for '+nameOf(hero)+' before leaving.','plain'));
  }

  function route(s,b){
    const r=b.run,v=summary(r);
    const start=staminaPreview(s,r.kind,r.kit,true),cargo=cargoOutlook(s,r);
    const clue=clueOutlook(s,r.kind,r.follow,'run'),fight=r.phase==='threat';
    // Keep the price and the value of this specific clue on the button
    // even when a folded screen places the longer explanation below it.
    const opts=actions(r,clue.purpose);
    const spots=opts.filter(o=>o.node!=null).map(o=>{
      const n=r.nodes[o.node];
      return '<button data-spot="'+o.node+'" data-do="step-'+o.id+'" style="left:'+100*n.x/384+'%;top:'+100*n.y/180+'%" aria-label="'+esc(o.label)+'"></button>';
    }).join('');
    return cols(tag('Wisp · '+nameOf(r.hero)+' · '+(r.follow?site(b)[1]:work[r.kind][0]))+
      '<div id="trail"><canvas id="routeArt" width="384" height="180" role="img" aria-label="Wisp’s route"></canvas>'+spots+'</div>'+
      '<button type="button" class="trailStats" data-supplies aria-haspopup="dialog">'+esc(v.quote)+'</button>'+
      '<div class="trailNotes">'+(fight?fieldNote(cargo):'')+
      (fight||r.phase==='relic'||r.find?fieldNote(clue):'')+
      '<details class="trailHelp"><summary>Started at '+start.total+'/4 · Cargo & clues</summary>'+
      small(start.sources.join(' · ')+'. Rest or slip past to regain stamina.')+
      (Object.hasOwn(people,r.kit.guide)&&skillEffect[r.kit.specialty]?small(person(r.kit.guide)+' guides · '+skillEffect[r.kit.specialty]):'')+
      (!fight?fieldNote(cargo):'')+small(cargo.storage)+
      small('3 cargo earns one +10 tip for a delegated Wisp search. Add a clue for a perfect trail, your personal best only.')+
      small(r.kit.combat?'Parry a Bite or dodge a Slam. Win for cargo. Elites also carry a clue. Run out of turns or take more damage than you can cover and you retreat from this bend. Earlier finds stay safe.':'Earlier trail rules · Defeat a sentry for cargo or take its core for a clue.')+
      (!fight&&r.phase!=='relic'&&!r.find?fieldNote(clue):'')+
      (r.kit.weather?small(skies[r.kit.weather].name+' · '+skies[r.kit.weather].detail):'')+'</details></div>',
      '<div aria-live="polite"><h2 tabindex="-1">'+esc(v.title)+'</h2>'+para(v.body)+'</div>'+
      opts.map(o=>btn('step-'+o.id,o.label,o.detail,o.primary?'prime':'',o.disabled)).join('')+
      '<div class="deskFoot">'+btn('town','Save & close','','plain')+btn('quit','Leave trail','','plain')+'</div>');
  }
  function result(s,b){
    const insight=receipt.insights;
    const ready=!b.week.closed&&b.week.done.length===activeProject(b).steps.length;
    const again=!b.run&&leaders(s).includes(hero)&&staminaPreview(s,receipt.kind,plan(s,receipt.kind,hero).kit);
    return cols(heading(age(s),receipt.title)+landscape+para(receipt.body)+
      (insight?.length?'<section class="bwReason">'+tag('What made the difference')+para(insight[0])+
        (insight.length>1?'<details><summary>How it played out</summary>'+insight.slice(1).map(para).join('')+'</details>':'')+'</section>':''),
      crewReason(receipt.captain,ui)+tag('Field report')+trainingPanel(receipt.training,esc,'earned')+
      (receipt.follow&&!receipt.found?small('No practice on a missed search. Lead the marked site to guarantee recovery.'):'')+
      (receipt.load===3?tipCard(s,hero):'')+fieldLinks(receipt)+para(receipt.deliveryText||receipt.text)+small(stash(s))+
      (receipt.discovery?.action==='site'?'':discovery(b))+waiting(b)+
      (ready?btn('weekly',(b.built[b.week.id]?'Renew ':'Finish ')+activeProject(b).name,'All three contributions received.','prime'):'')+
      (training(s)?btn('guild','Choose a specialty'):'')+
      (again?btn('again','Another trail · '+work[receipt.kind][0],nameOf(hero)+' · '+again.total+'/4 stamina · '+again.sources.join(' · '),ready||site(b)?'':'prime')+
        (b.tools.length?btn('ask-'+receipt.kind+'-'+hero,'Change tools before going again','','plain'):''):'')+
      (ready?'':btn('weekly',projectLabel(b)))+btn('town','Back to Bellwater','','plain'));
  }
  function sent(s,b){
    return cols(heading('Guild assignment',nameOf(b.away.hero)+' sets out')+landscape,
      crewReason(captainNote(b.away.decision,b.away.kind),ui)+fieldNote(clueOutlook(s,b.away.kind,b.away.follow,'away'))+
      fieldNote(atlasOutlook(s,b.away.kind,b.away.follow))+
      waiting(b)+btn('town','Return to town','Their report will be here when you return.'));
  }
  function snapshot(section){
    const prior={page,hero,kind,follow,receipt,toolTrip};
    const restore=section?.snapshot();
    return ()=>{
      restore?.();
      ({hero,kind,follow,receipt,toolTrip}=prior);
      render(prior.page);
    };
  }
  function render(next=page,mode){
    const s=get(),b=s.board;
    cancelAnimationFrame(frame);
    const free=leaders(s);
    if(next==='brief'&&!free.length)next='report';
    if(!free.includes(hero)&&!b.run)hero=free[0];
    if(next==='brief'&&!free.includes(hero))hero=free[0];
    if((next==='run'||next==='quit')&&!b.run||next==='sent'&&!b.away||next==='brief'&&follow&&(!site(b)||b.run?.follow||b.away?.follow))next='report';
    if(next==='brief')toolTrip={hero,kind,follow};
    else if(!['kit','research','model','inventions','upgrades'].includes(next))toolTrip=null;
    page=next;
    boardScore(boardMusic(page,b.run));
    const tab=Object.keys(extras).find(k=>Object.hasOwn(extras[k].views,page));
    const section=extras[tab]||(Object.hasOwn(town.views,page)?town:null);
    const key=section?.key?.(page)||page;
    const finish=showMenu(desk,key,()=>snapshot(section),mode);
    const active=page==='routes'||['watches','methods','flight','watchLog','ops','command','school','company','hall','hallbook','heritage'].includes(tab)?'hall':tab==='service'?page==='discoveries'?'atlas':'hall':tab==='chronicle'||['daily','weekly'].includes(page)?'report':section===town||['borough','research','fabrication'].includes(tab)?'directory':
      ['kit','run','brief','quit','sent','result'].includes(page)?'wisp':tab||page;
    for(const el of desk.querySelectorAll('[data-tab]')){
      el.setAttribute('aria-pressed',String(el.dataset.tab===active));
    }
    desk.classList.toggle('onTrail',page==='run');
    const view={...town.views,...views,routes,daily,weekly,wisp:outings,kit,brief:briefing,run:route,result,sent,
      quit:()=>heading('Leave without cargo?','The crew can turn back')+para('This trail and its cargo will be lost. Your chapter, marked sites and town will be safe.')+btn('resume','Stay on the trail','','prime')+btn('abandon','Leave without cargo')};
    body.onscroll=null;
    desk.dataset.page=page;
    body.innerHTML=view[page](s,b);
    if(tab)extras[tab].paint?.(s,body);
    if($('leader'))$('leader').onchange=e=>{hero=e.target.value;render();$('leader').focus({preventScroll:true})};
    const preview=$('boardQuay');
    if(preview){
      const district=page==='weekly'?districtOfProject(b.week.id):undefined;
      if(district)preview.setAttribute('aria-label',districtName(s,district)+' · '+activeProject(b).name);
      if(district&&district!=='quay'){
        makeDistricts(preview)(s,district,2,light(),{open:[district],round:latestRound(s),banner:hallTradition(s),civic:civicRule(s)});
      }else makeTown(preview)({...s,visit:true,festival:page==='festival',district},2,light());
    }
    const art=body.querySelector('[data-family]');
    if(art)paintFamily(art,art.dataset.family,s,light());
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
    finish();
  }
  function badge(){
    const s=get(),b=s.board;
    const d=openDiscovery(s);
    const lead=site(b)&&prizeAt(b).type!=='lunch'||d&&!d.quiet;
    const highlight=b.away||lead||b.net.hours||b.run||(!b.week.closed&&b.week.done.length===3);
    const alert=b.away?'Crew report ready':b.run?'Trail in progress':lead?'Site to explore':'Daily & weekly quests';
    opener.classList.toggle('newWork',!!highlight);
    opener.title='Report & activities · '+alert+' · Wisp outings';
    opener.setAttribute('aria-label',opener.title);
  }
  let lastEra;
  function update(now){
    const s=get(),changed=prepareBoard(s,now);
    if(changed)save();
    const sky=light().weather,weatherChanged=opener.dataset.weather!==sky;
    opener.dataset.weather=sky;
    badge();
    // Even a full warehouse advances the next shift time.
    const stock=stash(s)+' '+s.at;
    if(!changing&&desk.open&&(changed||weatherChanged||s!==lastTown||page!=='run'&&stock!==lastStock)){
      // Dismiss a quote through menu history so Back never lands on a duplicate.
      if(body.querySelector('.bonusReview'))$('deskBack').click();
      else render(s!==lastTown&&page==='result'?'report':page);
    }
    // A live crossing opens its ceremony after the new town has rendered.
    // A loaded or swapped save instead offers all unseen crossings in Report.
    const era=currentAge(s);
    if(lastTown===s&&lastEra<era)queueMicrotask(()=>{
      if(s===get()&&currentAge(s)===era&&extras.turnings.select(s,'turn-'+era))render('turnings','reset');
    });
    lastEra=era;
    lastTown=s;
    lastStock=stock;
  }
  function arrive(){
    const s=get(),b=s.board;
    if(desk.open||document.querySelector('dialog[open]')||b.quiet||s.age.active||b.run||s.found||!b.net.hours)return;
    if(b.read<homeCalendar(s.almanac.zone).day)open('report');
  }
  function open(tab,mode){
    const s=get();
    if(mode==='tab'&&(page==='activities'||page==='report')&&extras.report.review(s,tab))save();
    if(!desk.open)toolTrip=null;
    else if(page==='upgrades')toolTrip=extras.upgrades.fieldContext();
    if(!desk.open)update(Date.now());
    if((tab==='locals'||tab==='exchanges')&&readAllStories(s,tab==='locals'?'local':'neighbor')){save();redraw()}
    if(tab==='retrospect'&&s.car&&!s.board.service.recap){s.board.service.recap=true;save()}
    if(tab==='report'){acknowledge(s);save();badge()}
    if(tab.startsWith('office-'))return render(extras.directory.select(s,tab)||'report',mode);
    if(tab==='activities')extras.report.select(s,tab);
    if(tab==='parcels')return render(extras.fabrication.select(s,'fab-tab-keeps'),mode);
    render(extras[tab]?.select(s,tab)||town.select(s,tab)||tab,mode);
  }
  function change(next,mode){
    changing=true;
    try{save();redraw()}finally{changing=false}
    render(next,mode);
  }
  function go(id){
    const s=get(),b=s.board;
    if(page==='upgrades')toolTrip=extras.upgrades.fieldContext();
    if(id.startsWith('pin-activity-')){
      const key=id.slice(13);
      if(page==='brief'?toggleActivity(s,key,activityPlan(s,training(s)),hero):
        (page==='activities'||page==='report')&&extras.report.toggle(s,key))change(page);
      return;
    }
    if((page==='activities'||page==='report')&&extras.report.review(s,id)){
      if(id==='mark-seen')return change(page,'reset');
      save();
    }
    if((page==='activities'||page==='report')&&(id==='site'||id==='logs'||id.startsWith('ask-'))){
      const suggested=extras.report.party(id);
      if(suggested&&leaders(s).includes(suggested))hero=suggested;
    }
    if(id==='co-list'&&(page==='activities'||page==='report'))id='co-role-door';
    if(id==='districts'||id.startsWith('district-')){
      desk.close();promenade(false,id==='districts'?'town':id.slice(9));return;
    }
    if(Object.hasOwn(extras.heritage.views,id)||Object.hasOwn(extras.hall.views,id))return open(id);
    if(id.startsWith('honor-')&&showColors(s,id.slice(6)))return change('traditions');
    if(id==='pass-call'&&passCall(s))return change('rounds');
    if(id.startsWith('history-pin-')&&pinService(s,id.slice(12))){
      change('retrospect');
      const item=body.querySelector('[data-do="'+id+'"]');
      if(item){item.closest('details').open=true;item.focus()}
      return;
    }
    if(Object.hasOwn(extras.service.views,id))return open(id);
    if(id.startsWith('lead-pin-')&&pinService(s,id.slice(9)))return change('discoveries');
    if(id.startsWith('svc-policy-')&&setPolicy(s,id.slice(11)))return change('servicePolicy','reset');
    if(id.startsWith('svc-pin-')&&pinService(s,id.slice(8)))return change('servicePolicy','reset');
    if(id.startsWith('find-')&&discoveryAction(s,id))return change('discoveries','reset');
    if(id.startsWith('tale-')&&storyAction(s,id))return change(page);
    if(id==='campaign'){desk.close();returnToTown();return}
    if(id==='story-belfry'||id==='story-generator'){leaveFor('./'+id.slice(6)+'.html');return}
    if(id.startsWith('pin-goal-')){
      if(toggleGoal(s,id.slice(9),upgrades(s)))change(page);
      return;
    }
    if(id==='pavilion')return $('prestige').click();
    if(id==='sketches')return $('journalSketches').click();
    if(id==='archive'){$('chapters').dispatchEvent(new Event('archive'));return}
    if(id==='crossings'){$('chapters').dispatchEvent(new Event('crossings'));return}
    if(id==='region'||/^region-[0-3]$/.test(id)){
      const options=id==='region'?{}:{detail:Number(id.slice(7))};
      $('chapters').dispatchEvent(new CustomEvent('region',options));
      return;
    }
    if(id.startsWith('episode-')){desk.close();start(id.slice(8));return}
    if(id==='back-story'){desk.close();returnStory();return}
    if(id==='festivals'||id.startsWith('feast-'))return openFestivals(id==='festivals'?null:id.slice(6));
    if(id==='walk'||id==='celebrate'){desk.close();promenade(id==='celebrate');return}
    if(id.startsWith('priority-')||id.startsWith('trade-')||id==='provision')elapse(s);
    if(id==='routes')return render('routes');
    if(id.startsWith('crew-kit-')&&Object.hasOwn(standards,id.slice(9))&&equip(s,id.slice(9)))return change('kit');
    if(id.startsWith('pack-')&&page==='brief'){
      const tool=id.slice(5);
      if(equipFieldTool(s,tool==='stow'?null:tool)){
        change(page);
        const panel=body.querySelector('.taskTools');
        if(panel){
          panel.querySelector('details')?.removeAttribute('open');
          panel.tabIndex=-1;
          panel.focus({preventScroll:true});
          panel.scrollIntoView({block:'nearest'});
        }
      }
      return;
    }
    if(id==='stow'&&equipFieldTool(s,null))return change('kit');
    if(page==='routes'&&(id.startsWith('auto-')||id.startsWith('order-'))){
      const [action,key,target]=id.split('-');
      if(action==='auto')changeStanding(s,key,target);
      else changeStanding(s,target,key);
      return change('routes','replace');
    }
    if(id==='bo-ratify'&&elapse(s)){save();redraw();return render('hearing','reset')}
    if(/^(bo-(aid|build|vote|gear|freight|ship)|rs-(prove|use|craft))-/.test(id))elapse(s);
    const promotion=id==='command'&&guildRank(s).unread;
    for(const section of Object.values(extras)){
      const to=section.select(s,id);
      if(to){
        if(promotion)return change(to);
        if(id.startsWith('sky-'))return section.dirty()?change(to,'replace'):render(to,'replace');
        if(/^watch-(rig|release)-/.test(id))return render(to,'replace');
        if(id.startsWith('watch-'))return change(to,'replace');
        if(id.startsWith('method-save-'))return change(to,'replace');
        if(/^(method-|flight-)/.test(id))return render(to,'replace');
        if(/^ops-(apply|start)$/.test(id))return change(to,'replace');
        if(/^ops-(draft-|reset)/.test(id))return render(to,'replace');
        if(/^cmd-(apply|focus|post|master)/.test(id))return change(to,'replace');
        if(/^cmd-(mode|lock|reset)/.test(id))return render(to,'replace');
        if(/^school-(sign|assign)-/.test(id))return change(to,'replace');
        if(page==='schoolPreview'&&/^school-(preview|hero)-/.test(id))return render(to,'replace');
        if(id.startsWith('office-'))return render(to,'reset');
        if(id.startsWith('fab-do-'))return change(to,id.startsWith('fab-do-accept-')?'replace':undefined);
        if(id.startsWith('fab-tab-'))return render(to,'reset');
        if(id==='bo-ratify')return change(to,'replace');
        if(id.startsWith('turn-')||id.startsWith('activity-')||id.startsWith('hb-'))return render(to,'reset');
        if(/^up-(field|battle|town|goals)$/.test(id))return render(to,'replace');
        if(id==='guide-toggle'||id==='count-toggle'||id==='count-erase')return change(to);
        if(/^co-(doctrine|story)-/.test(id))return change(to,'replace');
        if(/^co-(add|form|drop)-/.test(id)&&extras.company.planning())return change(to,'reset');
        if(/^bo-(aid-)?(gear|freight|ship)-/.test(id))takeStock(s,'trade');
        if(/^(co-(hire|pin|add|drop|captain|form|path|pair|lesson)|at-(send|look|trace|set|tool)|bo-(draft|aid|build|clear|vote|pass|gear|freight|ship)|rs-(turn|prove|use|craft))-/.test(id))return change(to);
        return render(to);
      }
    }
    const dest=town.select(s,id);
    if(dest){
      // On stacked screens the memory buttons sit below the illustration.
      if(id.startsWith('scene-'))return render(dest,'reset');
      if(id.startsWith('chooseFamily-'))return change(dest,'reset');
      if(id.startsWith('trade-'))takeStock(s,'trade');
      if(id==='provision'||/^(priority|trade|vote)-/.test(id))return change(dest);
      return render(dest);
    }
    if(['daily','weekly','wisp','kit','report'].includes(id))return open(id);
    if(id==='town')return desk.close();
    if(id==='guild'||id.startsWith('train-'))return train(id.split('-')[1]);
    if(id==='gear')return openGear();
    if(id.startsWith('gear-'))return openGear(id.slice(5));
    if(id==='chapters')return $('chapters').click();
    if(id==='quiet'){b.quiet=!b.quiet;return change('report')}
    if(id.startsWith('wisp-')||id.startsWith('ask-')){
      const [action,first,crew]=id.split('-');
      if(action==='wisp'){hero=first;return open('wisp')}
      if(crew){hero=crew;id='ask-'+first}
    }
    if(id.startsWith('plan-site-')){hero=id.slice(10);id='site'}
    if(id==='site'&&!site(b))return render('wisp');
    if(id==='logs'||id.startsWith('ask-')||id==='site'){
      follow=id==='site';
      kind=follow?site(b)[0]:id==='logs'?'timber':id.slice(4);
      return render('brief');
    }
    if(id==='again'){follow=false;kind=receipt.kind;id='lead'}
    if(id==='lead'||id==='leadWatch'||id.startsWith('coach-')){
      if(!leave(s,kind,hero,follow,Date.now(),id.startsWith('coach-')?id.slice(6):null,id==='leadWatch'))return render('brief');
      takeStock(s,'trail');return change('run','travel');
    }
    if(id==='send'&&dispatch(s,kind,hero,follow))return change('sent','travel');
    if(id==='return'){
      const job=b.away;
      receipt=report(s);
      if(receipt){
        hero=job.hero;
        if(receipt.found)chime('discovery');
        fieldStats(s,job,'orders',receipt.stored,receipt.found);takeStock(s,'guild');
      }
      return change(receipt?'result':'report','travel');
    }
    if(id==='resume')return render('run');
    if(id==='quit')return render('quit');
    if(id==='abandon'){b.run=null;return change('wisp','travel')}
    if(id.startsWith('step-')){
      const trip=b.run,res=step(s,id.slice(5));
      if(!res)return;
      if(res===true){save();return render('run','reset')}
      if(res.found)chime('discovery');
      fieldStats(s,trip,'trails',res.stored,res.found);
      takeStock(s,'trail');
      hero=trip.hero;receipt=res;return change('result','travel');
    }
    if(id.startsWith('tool-')&&equipFieldTool(s,id.slice(5))){
      return change(page==='inventions'?page:'kit');
    }
    if(id==='give'&&give(s,kind)){
      receipt={title:'Delivered from stores',body:'The quartermaster draws on the town’s surplus.',text:b.log[0],kind};
      return change('result','travel');
    }
    if(id==='more'&&moreWork(s))return change('weekly');
    if(id.startsWith('civic-begin-')&&beginRenewal(s,id.slice(12)))return change('weekly','reset');
    if(id==='renew'||id.startsWith('renew-')||id.startsWith('choose-')){
      if(dedicate(s,id.startsWith('choose-')?id.slice(7):id))return change('weekly','reset');
    }
    render('report');
  }
  desk.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.id==='closeDesk')dismissMenu(desk);
    else if(button.dataset.tab)open(button.dataset.tab,'tab');
    else if(button.dataset.do){
      const id=button.dataset.do;
      if(!permanent(decision(id)))return go(id);
      const s=get();
      // A quote is valid for this town and this visit only. If a real shift
      // passes, render the updated choices before allowing a commitment.
      const refresh=()=>body.querySelector('.bonusReview')?$('deskBack').click():render(page,'reset');
      const submit=command=>{
        if(get()!==s||!desk.open||!body.querySelector('.bonusReview'))return;
        if(elapse(s)){save();redraw();return}
        // Pop the comparison first. Back cannot resurrect a spent offer,
        // even when a signature opens a different view (such as an Atlas receipt).
        $('deskBack').click();
        const allowed=[...body.querySelectorAll('[data-do]:enabled')].some(b=>b.dataset.do===command);
        if(allowed)go(command);
      };
      compareBonuses({desk,body,id,town:s,leader:hero,focus:extras.atlas.focus(),submit,restore:refresh});
    }
  };
  desk.addEventListener('close',()=>{
    if(!desk.open){cancelAnimationFrame(frame);boardScore(null)}
  });
  opener.onclick=()=>open('report');
  opener.addEventListener('ascent',()=>open('ascent'));
  opener.addEventListener('mastery',e=>render(extras.school.select(get(),'school-hero-'+e.detail)||'school'));
  for(const tab of ['kit','company','research','upgrades','works','fabrication'])opener.addEventListener(tab,()=>open(tab));
  for(const [button,target] of [['openChronicle','chronicle'],['openHallbook','hallbook'],['openStats','stats']]){
    $(button).onclick=()=>open(target);
  }
  return {update,arrive,open};
}
