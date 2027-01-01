import {standingSummary,standingReceipt} from './standing.js?v=55';
import {pinPreview,firstHelper,otherHelpers,impactLines} from './pin-preview.js?v=55';
import {openCall,latestRound} from './rounds.js?v=55';
import {traditions} from './traditions.js?v=55';
import {civicRule} from './civic-week.js?v=55';
import {policies,duties,policy,servicePlan,serviceTitle,occupation,dailyNote,weekNote,care} from './service.js?v=55';
import {featuredStory,latestStory,unreadStories,paintStories,storyHTML} from './service-stories.js?v=55';
import {completedFinds,openDiscovery,potentialFinds,paintDiscoveries,discoveryHTML,discoverySummary,discoveries} from './service-discoveries.js?v=55';
import {weeklyHelp} from './service-week.js?v=55';
import {currentAge,ageNames} from './campaign-age.js?v=55';
import {busy,register,person,post,jobsText,crewName} from './company.js?v=55';
import {paintCompany} from './company-art.js?v=51';
import {lastClass,lessonNames} from './mentoring.js?v=55';
import {devices} from './research.js?v=55';

const links={local:'locals',neighbor:'exchanges'};
const seen=s=>unreadStories(s,'local')+unreadStories(s,'neighbor');
const title=s=>policies[policy(s)][0];
const picture=t=>'<canvas class="svcView" width="240" height="108" data-postcard="'+t.id+'" aria-hidden="true"></canvas>';
const discoveryPic=t=>'<canvas class="svcView" width="288" height="126" data-find="'+t.id+'" aria-hidden="true"></canvas>';
const personPic=h=>'<canvas data-company="'+h+'" width="42" height="42" aria-hidden="true"></canvas>';
const member=(h,name,detail,ui)=>'<button class="sheetAction coMember" data-do="co-person-'+h+'">'+personPic(h)+
  '<span><b>'+ui.esc(name)+'</b>'+ui.small(detail)+'</span></button>';
const recent=(v,omit=[],dedupe=false)=>(v?.last||[]).filter(t=>!omit.includes(t.key.split('-')[0])&&
  (!dedupe||!Object.values(v.operations?.last||{}).some(r=>r.key===t.key&&r.member===t.member))).map(t=>person(t.member)+' · '+serviceTitle(t.key));
export function hallLine(s){
  if(!s.company?.enlisted?.length)return 'Welcome a recruit to help with projects, trade and scouting.';
  const n=seen(s),lead=openDiscovery(s);
  return [title(s),n?n+' new '+(n===1?'story':'stories'):'',lead?'Atlas · '+lead.title:''].filter(Boolean).join(' · ')+
    (n||lead?'':' · See who is working at home.');
}
export function serviceReport(s,{btn,small},shown=false,completed=[],daybook=''){
  const paid=standingReceipt(s);
  if(!s.company?.enlisted?.length&&!completed.length&&!paid&&!daybook)return '';
  const receipt=paid?small('Standing order · '+crewName(paid.crew)+(paid.hero!==paid.crew?' covering '+crewName(paid.hero):'')+' · '+jobsText[paid.request]+' ✓'):'';
  const count=completed.length?' · '+completed.length+(completed.length===1?' operation':' operations'):'';
  const v=s.board.service,d=openDiscovery(s),n=seen(s),help=weeklyHelp(s),last=lastClass(s);
  const call=openCall(s),lastRound=latestRound(s),rule=civicRule(s);
  const invite=d&&!d.quiet&&!shown?btn('discoveries',(d.step===undefined?'Investigate · ':'Resume · ')+d.title,d.notice,'glow'):'';
  const news=['local','neighbor'].map(type=>{
    const t=latestStory(s,type);
    return t?.unread?btn(links[type],t.title,person(t.member)+' · '+t.line):'';
  }).join('');
  return invite+'<details class="svcReport"><summary>Handled by the guild'+(daybook?' · Daybook':'')+(n?' · '+n+' new':'')+count+'</summary>'+
    daybook+completed.map(small).join('')+receipt+news+(call||lastRound?btn('rounds',call?'Optional call · '+call.title:lastRound.title,
        call?person(call.member)+' · '+call.ask:lastRound.line):'')+
    (rule?btn('weekly',rule.title,rule.effect):'')+(dailyNote(s)?small(dailyNote(s)):'')+(weekNote(s)?small(weekNote(s)):'')+
    (help?.active?btn('weekly',help.title,help.line):'')+recent(v,['step','daily','weekly','round'],completed.length>0||!!daybook).map(small).join('')+
    (last.length?small('Last class · '+lessonNames(last)):'')+
    btn('service','Guild service · '+title(s),'View occupations and priorities.')+'</details>';
}
export function relayRule(s){
  const w=s.board.week,age=currentAge(s);
  if(w.companion)return weekNote(s);
  if(w.closed||w.done.length===3)return '';
  if(!s.company.enlisted.length)return 'Welcome your first recruit to open more ways to help.';
  if(age===1)return 'A member at home can suggest another way to help. The first train opens independent contributions.';
  const step=servicePlan(s,[],'field').active.find(t=>t.type==='step');
  const condition=age===2?'after two steps':'after one step';
  const need=step||w.done.length<(age===2?2:1)?'Complete a new story, Atlas site or outing. ':
    'No free match right now. Check practice, pins and outings in progress. ';
  return 'Once per project, '+condition+', a recruit at home can fill one more step they have practiced. '+
    (step?person(step.member)+' can handle '+jobsText[step.kind]+' if still home when work returns. ':
       need)+
    'Standing orders and donations give only their own credit.';
}
// Share the actual service plan with the Age I review. A pin chooses the duty,
// never the worker. If an outing takes this member, a qualified substitute can help.
export function discoveryPin(s,d,options,btn,prefix,forecast){
  const v=s.board.service,key='discovery-'+d.id;
  const offer=options.find(t=>t.key===key),pinned=key===v.pin;
  const skills=d.kinds.map(k=>jobsText[k]).join(' or ');
  const blockers=!s.company.enlisted.length?'Recruit a guild member first.':
    !offer?'At home, someone needs '+skills+'.':'';
  const match=offer?person(offer.member)+' · '+jobsText[offer.kind]:'';
  const action=pinned?'Unpin':offer?'Pin':'Waiting';
  const note=blockers||match+(pinned?' · First on the next eligible return.':
    v.pin?' · Replaces '+serviceTitle(v.pin):' · Pin to search first.');
  const preview=offer&&forecast?.compare(key);
  const reason=preview?[note,...impactLines(preview)]:note;
  return btn(prefix+key,action+' · '+d.title,reason,pinned?'glow':'',!pinned&&!offer);
}
function searchPanel(s,{btn,small,tag}){
  const leads=potentialFinds(s);
  if(!leads.length)return '';
  const forecast=pinPreview(s),{options}=forecast.field;
  const byAge=ageNames.slice(1,currentAge(s)+1).map((name,i)=>{
    const group=leads.filter(d=>d.age===i+1);
    return group.length?tag(name+' · Still to find')+group.map(d=>discoveryPin(s,d,options,btn,'lead-pin-',forecast)).join(''):'';
  }).join('');
  const go=!s.company.enlisted.length?btn('co-list','Members & recruitment','Welcome a recruit to start guild service.'):
    btn('wisp','Take a Wisp trail','Leave a matching member at home. Any job can bring back a lead.');
  return tag('Find a trail')+small('A pin puts this search first on the next return. Finish a Wisp trail, settle an Atlas site or complete new campaign work while a qualified member stays home.')+
    byAge+go;
}
export function servicePages(ui){
  const {btn,small,heading,cols,tag,para,done,esc}=ui;
  const trigger=p=>p.school?'New story only':'Next eligible return';
  function pinDetails(p){
    if(!p.task)return small(p.reason)+small('Other duties continue while this pin waits.');
    const t=p.task;
    const line=p.school?'Finish new story work with '+person(t.id)+' and a teacher at home. A Wisp trip can still give ordinary practice.':
      'Finish a Wisp trail, settle an Atlas site or complete new story work.'+(p.rows.some(r=>r.source==='order'&&r.task)?' A filled standing order also counts.':'');
    const alternatives=small(otherHelpers(p));
    const substitute=p.others.length>2?'<details><summary>Other helpers · '+p.others.length+'</summary>'+alternatives+'</details>':alternatives;
    return small(line)+substitute+
      '<div class="svcImpact">'+tag(p.pinned?'Compared with no pin':'Compared with the current plan')+
      impactLines(p).map(small).join('')+'</div>';
  }
  function selected(s,forecast,full){
    if(!s.board.service.pin)return '';
    const p=forecast.compare(s.board.service.pin),t=p.task;
    const next=!t?'':p.school?btn('chapters','Find new story work','','plain'):
      btn('wisp','Choose a Wisp trail','Check At home before you leave.','plain');
    const description=t?small(trigger(p)+' · '+firstHelper(p)):'';
    return '<div class="svcPinned">'+tag(t?'Pinned · First in line':'Pinned · Waiting')+
      '<b>'+esc(p.title)+'</b>'+description+(full?(t?small(t.detail):'')+pinDetails(p):
      (p.reason?small(p.reason):'<details><summary>Who can help and what moves back?</summary>'+pinDetails(p)+'</details>'))+
      (full?btn('svc-pin-'+p.key,'Unpin · '+p.title,'Your standing policy stays in place.','glow'):next)+'</div>';
  }
  function home(s){
    const v=s.board.service,forecast=pinPreview(s),plan=forecast.field,era=forecast.capacity,all=register(s);
    const busyCount=all.filter(h=>busy(s,h)).length;
    function otherPlan(source,label){
      const list=forecast.plan(source).active;
      const same=list.length===plan.active.length&&list.every((t,i)=>t.key===plan.active[i].key&&t.member===plan.active[i].member&&t.kind===plan.active[i].kind);
      return '<details><summary>'+esc(label)+' · '+list.length+'/'+era+'</summary>'+
        (same?small('Same duties as an outing with this roster.'):list.map(t=>small(person(t.member)+' · '+jobsText[t.kind]+' · '+t.title)).join('')||
          small('No matching duty for this return.'))+'</details>';
    }
    const {order,crew}=forecast;
    const standing=!order?'':(crew?otherPlan('order',(order.state==='working'?'Standing order':'If this route runs')+' · '+crewName(crew)+
      (crew===order.hero?'':' covering for '+crewName(order.hero))+' · '+jobsText[order.kind]):small(order.line))+
      btn('routes','Standing orders',standingSummary(s),'plain');
    const active=plan.active.map(t=>'<div class="svcTask">'+personPic(t.member)+'<div>'+
      tag((t.operation?'Chapter operation':duties[t.type])+(v.pin===t.key?' · Pinned':''))+'<b>'+esc(person(t.member)+' · '+jobsText[t.kind])+'</b>'+
      para(t.title)+small(t.detail)+'</div></div>').join('');
    const storyButton=type=>{
      const t=latestStory(s,type),n=unreadStories(s,type);
      return btn(links[type],duties[type]+(n?' · '+n+' new':''),t?t.title:
        type==='local'?'Shared stories from the quay.':'Meet the river communities after the landing opens.',n?'glow':'');
    };
    const d=openDiscovery(s),help=weeklyHelp(s),mentor=lastClass(s);
    const workshop=Object.entries(v.workshop).map(([stock,r])=>
      person(r.member)+' · '+(r.spent?'Used 1 reclaimed '+stock+' for '+devices[r.spent].name+'.':
        'Save 1 '+stock+' on one invention. Keep the part if neighbors cover a shortage.')).join(' ');
    const district=Object.entries(v.ward).map(([id,r])=>person(r.member)+' · '+care[id].title).join(' / ');
    const call=openCall(s),lastRound=latestRound(s),log=recent(v);
    const last=log.length?tag('Last service')+log.map(small).join(''):'';
    const occupations=all.map(h=>member(h,person(h)+' · '+post(s,h),occupation(s,h,plan),ui)).join('');
    return cols(heading(ageNames[currentAge(s)]+' · '+(all.length-busyCount)+' home · '+busyCount+' away','Guild service')+
      btn('servicePolicy','Priority · '+title(s),v.pin?'Review or change the pin.':'Preview a pin or change the standing policy.','prime')+
      selected(s,forecast,false)+tag('Next up · Wisp or Atlas · '+plan.active.length+'/'+era)+
      (active||para(!s.company.enlisted.length?'Welcome your first recruit to start.':
        busyCount?'Work resumes when a qualified member comes home.':'Routine posts are covered. More skills, projects and milestones bring new opportunities.'))+
      small('Finish a Wisp trail or settle an Atlas site. The guild checks who stayed home and which requests still need help.')+
      (s.company.enlisted.length?otherPlan('chapter','New story')+standing:'')+
      '<details><summary>Who is doing what? · '+all.length+'</summary>'+
      small('On call describes a role. It leaves the person available and adds no hourly supplies. Check Last service for completed work.')+occupations+'</details>'+
      btn('operations','Chapter operations','Squad work, available people and decisions.')+
      (s.life.home||s.borough.shift||s.age.results.cPostbag?btn('borough','Town votes & Wisp help',
        [s.borough.quayVote,s.borough.shift,s.borough.valleyVote].filter(Boolean).length+' services chosen · See what changes on the trail.','plain'):'')+
      btn('co-list','Members & recruitment',mentor.length?'Last class · '+lessonNames(mentor):'Lessons, skills and applicants.'),
      tag('From the guildhall')+
      btn('discoveries','Guild discoveries · '+completedFinds(s).length+'/'+discoveries.length,
        [discoverySummary(s),d?(d.quiet?'Saved in Atlas · ':'Investigate · ')+d.title:
          potentialFinds(s).length?'Pin a search for an optional expedition.':'Read the endings you kept.'],d&&!d.quiet?'glow':'')+
      btn('rounds',call?'Optional call · '+call.title:'Guild rounds',call?.ask||lastRound?.line||'What the guild does between projects.')+
      storyButton('local')+storyButton('neighbor')+
      (seen(s)||completedFinds(s).length||featuredStory(s,'local')||featuredStory(s,'neighbor')?
        btn('serviceQuay','View the waterfront scenes','','plain'):'')+
      btn('weekly','Weekly project',weekNote(s)||help?.line||relayRule(s)||(s.board.week.closed?'Dedicated':'Choose a dedication'))+
      btn('daily','Daily requests',dailyNote(s)||'One request earns a packed lunch.')+
      (district?btn('bo-families','Neighborhood care',district):'')+
      (workshop?btn('inventions','Workshop salvage',workshop):'')+
      last+btn('hall','Guildhall','','plain'));
  }
  function choices(s){
    const v=s.board.service,forecast=pinPreview(s),plan=forecast.plan('chapter');
    const pin=t=>{
      const p=forecast.compare(t.key);
      const type=t.type==='round'?traditions[t.job.tradition].name:duties[t.type];
      return '<details class="svcOffer"><summary><b>'+esc(t.title)+'</b>'+
        small((p.school?trigger(p):type)+' · '+firstHelper(p))+'</summary><div>'+
        small(t.detail)+pinDetails(p)+
        btn('svc-pin-'+t.key,'Pin · '+t.title,v.pin?'Replaces '+serviceTitle(v.pin)+'.':'Clears when handled.','prime')+'</div></details>';
    };
    const options=plan.options.filter(t=>t.key!==v.pin),rounds=options.filter(t=>t.type==='round');
    const pins=options.filter(t=>t.type!=='round').map(pin).join('')+
      (rounds.length?'<details class="bwKeeps"><summary>Optional rounds · '+rounds.length+'</summary>'+rounds.map(pin).join('')+'</details>':'');
    const group=Object.entries(policies).map(([id,[name,detail]])=>
      btn('svc-policy-'+id,(id===v.policy?'✓ ':'')+name,detail,id===v.policy?'prime':'',id===v.policy)).join('');
    return cols(heading('Guild service · Change anytime','Standing policy')+
      small('Eligible weekly steps and daily follow-ups normally come first. A pin can move one duty ahead of them. Changing priorities starts no work.')+
      (v.pin?'<div class="svcCompact">'+small('Pinned · '+serviceTitle(v.pin))+'</div>':'')+
      group+btn('service','Review the current plan','','plain'),
      tag('One optional pin · '+forecast.capacity+(forecast.capacity===1?' place':' places')+' per return')+
      selected(s,forecast,true)+
      small('Open a duty to preview it. Plans use today’s requests and the people at home. Leave a specialist or substitute here when you go.')+
      (pins||para(s.company.enlisted.length?'No other work is waiting.':'Welcome a recruit to start guild service.'))+
      small('Pins clear after one use or when their project ends. No wages or hourly deliveries.'));
  }
  function quay(s){
    const pages=['local','neighbor'].map(type=>{
      const story=featuredStory(s,type);
      if(!story)return '';
      const n=unreadStories(s,type);
      return tag(duties[type])+'<h3>'+esc(story.title)+'</h3>'+picture(story)+para(story.line)+
        btn(links[type],(n?n+' new · ':'')+'Read & choose a scene',person(story.member)+' · '+jobsText[story.kind],n?'glow':'');
    }).filter(Boolean);
    const d=completedFinds(s)[0];
    if(d)pages.push(tag('From the Atlas')+'<h3>'+esc(d.title)+'</h3>'+discoveryPic(d)+para(d.echo)+btn('discoveries','Read the expedition',d.caption));
    return heading('Visit · The guild at home','Life on the quay')+cols((pages[0]||'')+(pages[2]||''),(pages[1]||'')+btn('service','Guild service','','plain'));
  }
  const views={service:home,servicePolicy:choices,locals:s=>storyHTML(s,'local'),exchanges:s=>storyHTML(s,'neighbor'),
    serviceQuay:quay,discoveries:s=>discoveryHTML(s,ui,searchPanel(s,ui))};
  function paint(s,body){
    body.querySelectorAll('[data-company]').forEach(paintCompany);
    paintDiscoveries(s,body);paintStories(s,body);
  }
  return {views,paint,select:()=>null,snapshot:()=>()=>{}};
}
