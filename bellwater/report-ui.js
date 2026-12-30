import {serviceReport} from './service-ui.js?v=47';
import {invitations} from './festivals.js?v=42';
import {pinnedGoals} from './goal-pins.js?v=47';
import {upgrades} from './upgrades.js?v=47';
import {pinControl,goalLabel} from './upgrades-ui.js?v=47';
import {activityViews} from './activity-ui.js?v=47';
import {trainingPanel} from './training-ui.js?v=47';
import {weeklyTitle,regionalGuide} from './activities.js?v=47';
import {advice,invitation} from './guidance.js?v=47';
import {worksKeepsakes} from './works-keepsakes.js?v=47';
import {crewReason} from './captain-ui.js?v=47';
import {worksStock,provisionNote} from './fabrication.js?v=47';
import {rateSummary} from './resource-ledger.js?v=47';
import {festivalAction} from './almanac.js?v=34';
import {memories} from './chronicle.js?v=47';
import {collectTime,readStats,sources,totals} from './playtime.js?v=32';
import {skies} from './weather.js';
import {paintCompany} from './company-art.js';
import {paintNia} from './family-art.js?v=21';
import {nameOf,work,lastField} from './board.js?v=47';

export function reportPages(ui,{age,waiting,discovery,projectLabel,dailyLabel,log,haulLabel,refresh}){
  const {cols,heading,landscape,tag,small,para,btn,stash,esc,light}=ui;
  let minutes=0,scope='both';
  const tasks=activityViews(ui,age);
  const label=(value,content)=>'<div class="bwSub">'+tag(value)+content+'</div>';
  function goals(s){
    const all=s.board.goals?.length?pinnedGoals(s,upgrades(s)):[];
    if(!all.length)return btn('up-now','Ready now · Upgrades','See what you can start and pin goals here.');
    const active=all.filter(item=>!item.done),complete=all.filter(item=>item.done);
    const line=item=>{
      const state=item.done?'✓ Earned':item.ready?'Ready now':'To unlock';
      return '<div class="goalCard reportGoal" data-pinned="true">'+
        '<button class="sheetAction goalRow" data-ready="'+item.ready+'" data-done="'+item.done+'" data-do="'+esc(item.action)+'">'+
        '<span class="goalMeta">'+state+' · '+esc(goalLabel(item.action))+' →</span>'+
        '<b>'+esc(item.name)+'</b>'+small(item.done?item.effect:item.next||item.source)+'</button>'+pinControl(item,true,esc)+'</div>';
    };
    const more=active.slice(3);
    return '<section class="reportGoals">'+tag('Pinned upgrades · '+active.length+' unfinished')+
      active.slice(0,3).map(line).join('')+
      (more.length?'<details><summary>More goals · '+more.length+'</summary>'+more.map(line).join('')+'</details>':'')+
      (complete.length?'<details><summary>✓ Completed goals · '+complete.length+'</summary>'+complete.map(line).join('')+'</details>':'')+
      '<div class="bwPair">'+btn('up-tracked','Upgrade pins','','plain')+btn('up-now','Ready now','','plain')+'</div></section>';
  }
  function morning(s,b){
    const {phase,weather}=light(),t=b.last;
    const morning=['dawn','morning'].includes(phase);
    const current=morning?'Morning':phase==='afternoon'?'Afternoon':'Evening';
    const time=minutes||(morning?3:phase==='afternoon'?10:25);
    const sign=n=>n<0?'−'+Math.abs(n):'+'+n;
    const shift=t.hours?'Last '+t.hours+'h · '+sign(t.flour)+' flour · '+sign(t.timber)+' timber · '+sign(t.ore)+' ore':
      s.wheel?'The wheel turns on its own.':'Repair the wheel to begin hourly production.';
    const sky=skies[weather];
    const {story,pinned}=tasks.prepare(s),pick=advice(s,time),guide=invitation(s);
    const pins=new Set(pinned.map(a=>a.id)),pickId=pick.id==='logs'?'ask-timber':pick.id;
    const shown=id=>pins.has(id)||pickId===id;
    const schedule='<div class="bwTimes" role="group" aria-label="Time to play">'+[3,10,25].map(n=>
      '<button data-do="time-'+n+'" aria-pressed="'+(n===time)+'">'+n+' min</button>').join('')+'</div>';
    const same=shown(guide.id)||guide.id===story.id;
    const coach=s.hideGuide?'':(same?'<div class="bwVoice">':'<button class="bwVoice" data-do="'+esc(guide.id)+'">')+
      '<canvas width="42" height="42" aria-hidden="true" data-speaker="'+guide.voice+'"></canvas>'+
      '<span><b>'+({nia:'Nia',mara:'Mara',tess:'Tess'}[guide.voice])+' · '+esc(guide.title)+(same?'':' →')+'</b>'+small(guide.line)+'</span>'+(same?'</div>':'</button>');
    const letter=memories(s)[0],recent=lastField(s);
    const inStory=pick.id===story.id||pick.id==='back-story'&&(!s.age.active||!!s.age.results[s.age.active]||story.id==='episode-'+s.age.active);
    const suggestion=inStory?small('Good fit · Continue the main story.'):
      pins.has(pickId)?'':tasks.recommendation(s,pick,time);
    const daily=shown('daily')?'':btn('daily',dailyLabel(b),b.day.done.length?'Lunch earned':'One favor helps');
    const weekly=shown('weekly')?'':btn('weekly',weeklyTitle(b),projectLabel(b));
    const desk=tasks.summary()+label('How long do you have?',schedule)+
      tasks.pins(s,pickId,time)+suggestion+
      waiting({...b,away:shown('return')?null:b.away,run:shown('resume')?null:b.run})+
      (shown('site')?'':discovery(b))+goals(s)+
      (daily&&weekly?'<div class="bwPair">'+daily+weekly+'</div>':daily+weekly)+
      (!b.run&&!shown('ask-timber')?btn('logs','Gather logs with Wisp','Free play · '+haulLabel(s,'timber')):'')+
      btn('town','Back to Bellwater','','plain');
    const region=regionalGuide(s);
    const regional=region?btn('region',region.title+' · '+region.done+'/'+region.total,region.detail,'glow'):'';
    const invite=invitations(s)[0];
    const catchUp=s.car&&!b.service?.recap?btn('retrospect','Catch up · Age I',
      'Your first decisions, what they changed and stories you can still see.','glow'):'';
    const parcels=s.car?worksKeepsakes(s).filter(k=>k.earned&&!s.works?.claimed?.includes(k.id)).length:0;
    const overview=heading(age(s),current+' report')+catchUp+tasks.priority(s)+regional+landscape+
      '<details class="bwWeather"><summary>'+esc(sky.name)+' · '+esc(shift)+'</summary>'+small(sky.detail)+small(stash(s))+'</details>'+
      coach+
      (invite&&invite.key!=='bell1'?btn('feast-'+invite.key,'Invitation · '+invite.title,invite.age+' · '+invite.name+' · Play anytime','glow'):
        s.ending&&!s.almanac.answered&&!shown('celebrate')?btn('celebrate',festivalAction(s),'The first bell unlocked the lantern festival. Tap the towers to hear the reply.','glow'):'')+
      serviceReport(s,ui,shown('discoveries'))+
      btn('works','Production & consumption',rateSummary(s))+
      (s.car?btn('fabrication','Industry workshop'+(parcels?' · Collect '+parcels+(parcels===1?' parcel':' parcels'):''),[worksStock(s),provisionNote(s)||'Make, build and teach']):'')+
      btn('chronicle','The chronicle',letter?letter.title:'Keep the story of your town.','glow')+
      (recent?btn('debrief','Last expedition',recent.title):'')+
      (s.borough.hearing?.eligible?btn('bo-hearing','Revisit earlier votes','Optional · One hearing for this town. Preview without committing.','glow'):'')+
      (s.landing&&s.borough.square?btn('borough','Plan Bellwater','Homes, council and neighbors'):'')+
      btn('upgrades','Stats & upgrades','Search chances, combat, town and unfinished upgrades.')+
      btn('life','Town life','Family, trade and automation')+log(b)+
      '<details><summary>Report settings & play statistics</summary>'+btn('stats','Private play statistics')+
      btn('guide-toggle',s.hideGuide?'Show character hints':'Hide character hints','Gently introduce new activities.')+
      btn('quiet',b.quiet?'Show report on return':'Show only when tapped',b.quiet?'Automatic reports are off.':'First return after a shift each home day.')+'</details>';
    return '<div class="bwReport">'+cols(overview,desk)+'</div>';
  }
  function debrief(s){
    const rec=lastField(s);
    return rec?cols(heading('Field notes',rec.title)+landscape,
      crewReason(rec.captain,ui)+trainingPanel(rec.training,esc,'earned')+ui.fieldLinks(rec)+rec.insights.map(para).join('')+btn('wisp','Follow Wisp')+btn('report','Back to report','','plain')):morning(s,s.board);
  }
  function duration(ms){
    if(ms<60000)return Math.floor(ms/1000)+' sec';
    const min=Math.floor(ms/60000);
    return (min>=60?Math.floor(min/60)+' hr ':'')+min%60+' min';
  }
  function stats(s){
    const a=totals(s,scope);
    const choices=[['both','All'],['river','Age I'],['rail','Age II'],['ridge','Age III']];
    const tabs='<div class="bwTimes">'+choices.map(([id,name])=>'<button data-do="count-'+id+'" aria-pressed="'+(id===scope)+'">'+name+'</button>').join('')+'</div>';
    const leaders=Object.entries(a.leads).sort((x,y)=>y[1]-x[1]);
    const total=a.trails+a.orders;
    const sum=[0,0,0];
    function row(name,values){return '<tr><th scope="row">'+esc(name)+'</th>'+values.map(n=>'<td>'+n+'</td>').join('')+'</tr>'}
    const table='<table class="bwStock"><thead><tr><th>Source</th><th>Flour</th><th>Wood</th><th>Ore</th></tr></thead><tbody>'+
      Object.entries(sources).map(([k,title])=>{
        const n=a.stock[k]||[0,0,0,0,0,0];
        for(let i=0;i<3;i++)sum[i]+=n[i+3];
        return row(title,n.slice(0,3));
      }).join('')+row('Used',sum)+'</tbody></table>';
    return cols(heading('Play statistics · This town',duration(a.ms)+' active')+tabs+
      para(a.jobs+' chapter outcomes · '+a.atlas+' atlas visits · '+a.finds+' field discoveries')+
      tag('Expeditions · '+a.trails+' led · '+a.orders+' sent')+
      (leaders.map(([id,n])=>'<div class="bwLeader"><b>'+esc(nameOf(id))+'</b><meter min="0" max="'+Math.max(total,n)+'" value="'+n+'"></meter><b>'+n+'</b></div>').join('')||small('Your first field report starts the crew record.'))+
      small('Counts completed trails and dispatch reports, including missed searches. Time estimates use gaps of up to 90 seconds between actions in the foreground.'),
      tag('Into stores')+table+small('Shifts count the net change each hour. '+a.shared+' surplus units from led outings went to neighbors.')+
      small('Totals stay with this save and its backups. No separate tracking service. Earlier play cannot be reconstructed.')+
      btn('count-toggle',s.stats.paused?'Resume counting':'Pause counting',s.stats.paused?'Counting is paused.':'Play continues as usual while paused.')+
      btn('count-clear','Clear play statistics','','plain')+btn('report','Back to report','','plain'));
  }
  const clear=()=>heading('Private statistics','Clear the counters for all ages?')+para('This clears play statistics in this town only. Your chronicle, trail records, characters and town stay intact.')+btn('stats','Keep the counters','','prime')+btn('count-erase','Clear statistics permanently');
  function select(s,id){
    if(tasks.select(id))return 'activities';
    if(id==='stats'){collectTime(s);scope='both';return 'stats'}
    if(id==='chronicle')return null;
    if(id==='debrief')return 'debrief';
    if(id==='guide-toggle'){s.hideGuide=!s.hideGuide;return 'report'}
    if(id.startsWith('time-')){minutes=Number(id.slice(5));return 'report'}
    if(!id.startsWith('count-'))return null;
    const next=id.slice(6);
    if(next==='clear')return 'clear';
    if(next==='erase'){
      collectTime(s);s.stats=readStats({paused:s.stats.paused});
    }else if(next==='toggle'){
      collectTime(s);s.stats.paused=!s.stats.paused;
    }else if(['both','river','rail','ridge'].includes(next))scope=next;
    return 'stats';
  }
  function paint(s,body){
    tasks.bind(body,refresh);
    const c=body.querySelector('[data-speaker]');
    if(c){
      if(c.dataset.speaker==='nia')paintNia(c);
      else {c.dataset.company=c.dataset.speaker;paintCompany(c)}
    }
  }
  function snapshot(){
    const state=[minutes,scope],restore=tasks.snapshot();
    return ()=>{[minutes,scope]=state;restore()};
  }
  return {snapshot,review:tasks.review,toggle:tasks.toggle,party:tasks.party,views:{report:morning,activities:tasks.activityPage,debrief,stats,clear},select,paint};
}
