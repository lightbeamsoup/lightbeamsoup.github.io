import {openCall,latestRound} from './rounds.js?v=35';
import {traditions} from './traditions.js?v=35';
import {civicRule} from './civic-week.js?v=35';
import {policies,duties,policy,servicePlan,serviceTitle,occupation,dailyNote,weekNote,care} from './service.js?v=35';
import {featuredStory,latestStory,unreadStories,paintStories,storyHTML} from './service-stories.js?v=34';
import {completedFinds,openDiscovery,paintDiscoveries,discoveryHTML} from './service-discoveries.js?v=34';
import {weeklyHelp} from './service-week.js?v=35';
import {currentAge,ageNames} from './campaign-age.js?v=32';
import {busy,register,person,post,jobsText} from './company.js?v=33';
import {paintCompany} from './company-art.js';
import {lastClass,lessonNames} from './mentoring.js?v=33';
import {devices} from './research.js?v=34';

const links={local:'locals',neighbor:'exchanges'};
const seen=s=>unreadStories(s,'local')+unreadStories(s,'neighbor');
const title=s=>policies[policy(s)][0];
const picture=t=>'<canvas class="svcView" width="240" height="108" data-postcard="'+t.id+'" aria-hidden="true"></canvas>';
const discoveryPic=t=>'<canvas class="svcView" width="288" height="126" data-find="'+t.id+'" aria-hidden="true"></canvas>';
const personPic=h=>'<canvas data-company="'+h+'" width="42" height="42" aria-hidden="true"></canvas>';
const member=(h,name,detail,ui)=>'<button class="sheetAction coMember" data-do="co-person-'+h+'">'+personPic(h)+
  '<span><b>'+ui.esc(name)+'</b>'+ui.small(detail)+'</span></button>';
const recent=(v,omit=[])=>(v?.last||[]).filter(t=>!omit.includes(t.key.split('-')[0])).map(t=>person(t.member)+' · '+serviceTitle(t.key));
export function hallLine(s){
  if(!s.company?.enlisted?.length)return 'Welcome a recruit to help with projects, trade and scouting.';
  const n=seen(s),lead=openDiscovery(s);
  return [title(s),n?n+' new '+(n===1?'story':'stories'):'',lead?'Atlas · '+lead.title:''].filter(Boolean).join(' · ')+
    (n||lead?'':' · See who is working at home.');
}
export function serviceReport(s,{btn,small},shown=false){
  if(!s.company?.enlisted?.length)return '';
  const v=s.board.service,d=openDiscovery(s),n=seen(s),help=weeklyHelp(s),last=lastClass(s);
  const call=openCall(s),lastRound=latestRound(s),rule=civicRule(s);
  const invite=d&&!d.quiet&&!shown?btn('discoveries',(d.step===undefined?'Investigate · ':'Resume · ')+d.title,d.notice,'glow'):'';
  const news=['local','neighbor'].map(type=>{
    const t=latestStory(s,type);
    return t?.unread?btn(links[type],t.title,person(t.member)+' · '+t.line):'';
  }).join('');
  return invite+'<details class="svcReport"><summary>Handled by the guild'+(n?' · '+n+' new':'')+'</summary>'+
    news+(call||lastRound?btn('rounds',call?'Optional call · '+call.title:lastRound.title,
        call?person(call.member)+' · '+call.ask:lastRound.line):'')+
    (rule?btn('weekly',rule.title,rule.effect):'')+(dailyNote(s)?small(dailyNote(s)):'')+(weekNote(s)?small(weekNote(s)):'')+
    (help?.active?btn('weekly',help.title,help.line):'')+recent(v,['step','daily','weekly','round']).map(small).join('')+
    (last.length?small('Last class · '+lessonNames(last)):'')+
    btn('service','Guild service · '+title(s),'View occupations and priorities.')+'</details>';
}
export function relayRule(s){
  const w=s.board.week,age=currentAge(s);
  if(w.companion)return weekNote(s);
  if(w.closed||w.done.length===3)return '';
  if(!s.company.enlisted.length)return 'Welcome your first recruit to open more ways to help.';
  if(age===1)return 'A member at home can suggest another way to help. The first train opens independent contributions.';
  const step=servicePlan(s).active.find(t=>t.type==='step');
  const condition=age===2?'after two steps':'after one step';
  const need=step||w.done.length<(age===2?2:1)?'Complete a new chapter, Atlas site or outing. ':
    'No free match right now. Check practice, pins and outings in progress. ';
  return 'Once per project, '+condition+', a recruit at home can fill one more step they have practiced. '+
    (step?person(step.member)+' can handle '+jobsText[step.kind]+' if still home when work returns. ':
       need)+
    'Standing orders and donations give only their own credit.';
}
export function servicePages(ui){
  const {btn,small,heading,cols,tag,para,done,esc}=ui;
  function home(s){
    const v=s.board.service,plan=servicePlan(s),era=currentAge(s),all=register(s);
    const busyCount=all.filter(h=>busy(s,h)).length;
    const active=plan.active.map(t=>'<div class="svcTask">'+personPic(t.member)+'<div>'+
      tag(duties[t.type])+'<b>'+esc(person(t.member)+' · '+jobsText[t.kind])+'</b>'+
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
    return cols(heading(ageNames[era]+' · '+(all.length-busyCount)+' home · '+busyCount+' away','Guild service')+
      btn('servicePolicy','Priority · '+title(s),v.pin?'Pinned · '+serviceTitle(v.pin):policies[v.policy][1],'prime')+
      tag('Next up · '+plan.active.length+' of '+era+' places')+
      (active||para(!s.company.enlisted.length?'Welcome your first recruit to start.':
        busyCount?'Work resumes when a qualified member comes home.':'Routine posts are covered. More skills, projects and milestones bring new opportunities.'))+
      small('Each return can help with up to '+era+(era===1?' duty':' duties')+'. Finish a Wisp trail, settle an Atlas site or complete new story work. Teaching here needs a new chapter. Standing orders can help at home, too.')+
      '<details><summary>Who is doing what? · '+all.length+'</summary>'+occupations+'</details>'+
      btn('co-list','Members & recruitment',mentor.length?'Last class · '+lessonNames(mentor):'Lessons, skills and applicants.'),
      tag('From the guildhall')+
      btn('discoveries',d?d.title:'Guild discoveries · '+completedFinds(s).length+'/6',
        d?(d.quiet?'Saved in Atlas · ':'')+d.notice:'Find optional expeditions through service.',d?'glow':'')+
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
    const v=s.board.service,plan=servicePlan(s);
    const pin=t=>btn('svc-pin-'+t.key,'Pin · '+t.title,[person(t.member)+' · '+jobsText[t.kind]+
      (t.type==='round'?' · '+traditions[t.job.tradition].name:''),t.detail]);
    const options=plan.options.filter(t=>t.key!==v.pin),rounds=options.filter(t=>t.type==='round');
    const pins=options.filter(t=>t.type!=='round').map(pin).join('')+
      (rounds.length?'<details class="bwKeeps"><summary>Optional rounds · '+rounds.length+'</summary>'+rounds.map(pin).join('')+'</details>':'');
    const group=Object.entries(policies).map(([id,[name,detail]])=>
      btn('svc-policy-'+id,(id===v.policy?'✓ ':'')+name,detail,id===v.policy?'prime':'',id===v.policy)).join('');
    return cols(heading('Guild service · Change anytime','Standing policy')+
      small('One policy for the whole guild. The guild covers an eligible weekly step and daily follow-up first. A pin puts one other duty ahead of them.')+
      group+btn('service','Review the current plan','Changing priorities starts no work.','plain'),
      tag('One optional pin')+
      (v.pin?btn('svc-pin-'+v.pin,'Unpin · '+serviceTitle(v.pin),
        plan.options.some(t=>t.key===v.pin)?'First choice until it is handled.':'Paused. The guild continues other work.','glow'):
        small('Keep a particular initiative first in line. If the specialist leaves, a qualified member takes over or the work waits.'))+
      (pins||para('No other work is waiting.'))+
      small('Each job uses a trade or learned skill. Assigning a crew never cancels an earned benefit. No wages or hourly deliveries. A lead waits for you to investigate.'));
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
    serviceQuay:quay,discoveries:s=>discoveryHTML(s,ui)};
  function paint(s,body){
    body.querySelectorAll('[data-company]').forEach(paintCompany);
    paintDiscoveries(s,body);paintStories(s,body);
  }
  return {views,paint,select:()=>null,snapshot:()=>()=>{}};
}
