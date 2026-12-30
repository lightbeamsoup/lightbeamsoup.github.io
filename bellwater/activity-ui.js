import {ageNames,currentAge} from './guild-library.js?v=36';
import {activityPlan,selectActivities,areas,kinds,toggleActivity} from './activity-plan.js?v=36';
import {activityTargets} from './activity-credit.js?v=36';
import {markSeen} from './activities.js?v=36';
import {pinControl} from './upgrades-ui.js?v=36';
import {nameOf,site} from './board.js?v=35';
import {trainingMode,trainingRule} from './training-ui.js?v=35';
import {isCrew,seats,person} from './company.js?v=33';

const initial=()=>({area:'all',age:'all',kind:'all',multi:false,pinned:false,party:''});
const descriptions={
  new:'Review a card to move it to Ready. Pinning keeps it new.',
  resume:'Saved work you can continue.',
  ready:'Choices and reports you can review. Some require supplies.',
  repeat:'Recurring jobs and practice. Goal counts update as work gets done.'
};
const count=n=>n+(n===1?' goal':' goals');
const modeFor=(s,id)=>id==='site'&&site(s.board)?trainingMode(s,site(s.board)[0],true):
  id.startsWith('ask-')?trainingMode(s,id.slice(4)):null;

// The same credit labels appear in the picker, on the report and before departure.
export function targetLines(s,id,targets,esc,total=targets.length){
  if(!targets.length&&total<2)return '';
  const badge=total>1?'<strong>'+count(total)+(id==='site'?' when led':'')+'</strong>':'';
  const lines=targets.map(({label,key})=>{
    const tracked=key&&s.board.goals.includes(key);
    return '<span'+(tracked?' class="tracksUpgrade"':'')+'>'+esc(label)+(tracked?' <em>Pinned upgrade</em>':'')+'</span>';
  });
  return '<span class="activityTargets" data-count="'+total+'">'+badge+lines.join('')+'</span>';
}

export function activityViews({esc,btn,tag,small,para,heading,training},age){
  let filter=initial(),plan,visible=[];
  const prepare=(s,party='')=>{plan=activityPlan(s,training(s),party);visible=plan.rows;return plan};
  const party=id=>plan?.rows.find(a=>a.id===(id==='logs'?'ask-timber':id))?.party;
  function priority(s){
    const a=plan.story;
    return '<section class="bwStory">'+tag('Main story')+'<button class="sheetAction prime" data-do="'+esc(a.id)+'">'+
      '<b>'+esc(a.title)+'</b>'+small(a.line)+(a.targets.length>1||a.targets.some(t=>s.board.goals.includes(t.key))?
        targetLines(s,a.id,a.targets,esc):'')+'</button></section>';
  }
  function directoryHeading(s){
    const a=plan.story;
    const goals=a.targets.length>1?' · '+count(a.targets.length):'';
    return '<div class="activityHeading"><div>'+heading(age(s),'Activities')+'</div>'+
      '<button class="sheetAction prime" data-do="'+esc(a.id)+'">'+
      '<small>Main story'+goals+'</small><b>'+esc(a.title)+' →</b></button></div>';
  }
  function card(s,a,compact=false,pick=''){
    const label=a.id==='site'?'Marked site':areas[!compact&&a.areas.includes(filter.area)?filter.area:a.areas[0]];
    const mode=modeFor(s,a.id);
    const meta=[a.age?ageNames[a.age]:'',label,compact?kinds[a.kind]:'',pick,mode?.mode].filter(Boolean).join(' · ');
    const pin=pinControl({id:a.key,name:a.title},a.pinned,esc,'activity');
    const targets=a.party||a.targets.length>1||a.targets.some(t=>s.board.goals.includes(t.key))||a.id.startsWith('ask-')||a.id==='resume'||a.id==='return'?a.targets:[];
    const leader=a.party?'<span class="tripParty">'+esc(nameOf(a.party))+'</span>':'';
    return '<div class="goalCard activityCard" data-key="'+esc(a.key)+'" data-pinned="'+a.pinned+'">'+
      '<button class="sheetAction goalRow" data-do="'+esc(a.id)+'">'+
      '<span class="goalMeta">'+esc(meta)+'</span><span><b>'+esc(a.title)+'</b>'+leader+'</span>'+small((a.note||'')+a.line)+
      targetLines(s,a.id,targets,esc)+'</button>'+pin+'</div>';
  }
  function partyPicker(s){
    if(filter.area!=='training')return '';
    const options=plan.parties.map(id=>{
      const group=isCrew(id)?' · '+seats(s,id).map(person).join(', '):' · Solo';
      return '<option value="'+id+'"'+(filter.party===id?' selected':'')+'>'+esc(nameOf(id)+group)+'</option>';
    });
    return '<div class="trainingParty"><label for="trainingParty">Train with</label><select id="trainingParty">'+
      '<option value="">Best fit for each job</option>'+options.join('')+'</select><button data-do="company">Seats →</button></div>';
  }
  function history(){
    const prior=plan.pinned.filter(a=>!a.id);
    if(!prior.length)return '';
    return '<details class="activityHistory"><summary>Finished or unavailable · '+prior.length+'</summary>'+
      prior.map(a=>'<div class="goalCard activityCard" data-pinned="true"><div class="goalRow">'+
        '<span class="goalMeta">'+(a.kind==='finished'?'✓ Finished':'No longer on the board')+'</span><b>'+esc(a.title)+'</b></div>'+
        pinControl({id:a.key,name:a.title},true,esc,'activity')+'</div>').join('')+'</details>';
  }
  function filterBar(s,rows,base){
    const controls={all:'All',...kinds};
    const tally=patch=>selectActivities(rows,{...filter,...patch}).length;
    const button=(value,title,on)=>'<button data-do="activity-'+value+'" aria-pressed="'+on+'">'+title+'</button>';
    const tabs=Object.entries(controls).map(([kind,title])=>button(kind,title+' '+tally({kind}),filter.kind===kind));
    const options=Object.entries(areas).map(([area,label])=>
      '<option value="'+area+'"'+(area===filter.area?' selected':'')+'>'+esc(label)+' ('+
      selectActivities(area==='training'?rows:base,{...filter,area}).length+')</option>');
    const ages=['all',...Array.from({length:currentAge(s)},(_,i)=>String(currentAge(s)-i)),'0'];
    const periods=currentAge(s)>1?'<select id="activityAge" aria-label="Activity age">'+ages.map(age=>
      '<option value="'+age+'"'+(filter.age===age?' selected':'')+'>'+(age==='all'?'All ages':ageNames[age])+' ('+tally({age})+')</option>').join('')+'</select>':'';
    const facets='<div class="activityTools"><select id="activityArea" aria-label="Activity area">'+options.join('')+'</select>'+periods+
      button('multi','2+ goals · '+tally({multi:true}),filter.multi)+
      button('pinned','Pinned · '+tally({pinned:true}),filter.pinned)+'</div>';
    return facets+'<div class="bwTimes bwFilters" role="group" aria-label="Activity status">'+tabs.join('')+'</div>';
  }
  function activityPage(s){
    const drills=filter.area==='training';
    const {rows,preferred}=prepare(s,drills?filter.party:'');
    filter.party=preferred;
    visible=selectActivities(rows,filter);
    const limit=filter.age!=='all'||filter.multi||filter.pinned||filter.area!=='all';
    const clear=limit||filter.kind!=='all'?'<button data-do="activity-clear">Clear filters</button>':'';
    const info='<div class="activityInfo" aria-live="polite"><b>'+visible.length+' of '+rows.length+' optional activities</b>'+clear+'<button data-do="archive">Replay archive →</button></div>';
    const panels=Object.entries(kinds).map(([kind,title])=>{
      const group=visible.filter(a=>a.kind===kind);
      if(!group.length)return '';
      const seen=kind==='new'?'<button class="bwSeen" data-do="mark-seen">'+
        (limit?'Mark '+group.length+' seen':'Mark all '+group.length+' new as seen')+'</button>':'';
      const cards=items=>'<div class="bwCards">'+items.map(a=>card(s,a)).join('')+'</div>';
      const groups=filter.age!=='all'||currentAge(s)===1?cards(group):[currentAge(s),0,2,1].filter((n,i,all)=>all.indexOf(n)===i).map(n=>{
        const items=group.filter(a=>a.age===n);
        if(!items.length)return '';
        const label=ageNames[n]+' · '+items.length;
        if(!limit&&filter.kind==='all'&&kind!=='resume'&&n&&n<currentAge(s)&&!items.some(a=>a.pinned||a.key.startsWith('replay-')))
          return '<details class="pastJobs"><summary>'+label+' · Earlier work</summary>'+cards(items)+'</details>';
        return '<h3 class="jobBand">'+label+'</h3>'+cards(items);
      }).join('');
      const contents=(drills?'':small(descriptions[kind]))+groups;
      if(kind==='repeat'&&!limit&&filter.kind==='all'&&!group.some(a=>a.pinned||a.key.startsWith('replay-')))
        return '<details class="bwGroup pastJobs" data-kind="repeat"><summary>Repeat · '+group.length+' · Free play & practice</summary>'+contents+'</details>';
      return '<section class="bwGroup" data-kind="'+kind+'"><div class="activitySection">'+tag(title+' · '+group.length)+seen+'</div>'+contents+'</section>';
    }).join('');
    const help=drills&&!filter.multi&&!filter.pinned&&filter.kind==='all'?
      'No new training here. Finish open trips, check the crew’s seats or choose another party.':filter.age!=='all'&&filter.age!=='0'?'No matching work. Look in Replay archive for completed outings.':'No activities match these filters.';
    const allParties=preferred?activityPlan(s,training(s)).rows:rows;
    return directoryHeading(s)+filterBar(s,rows,allParties)+partyPicker(s)+info+
      (drills?small(trainingRule+' At marked sites a sent party trains only on success. Pin a job to remember the party.')+
        (s.company.enlisted.length?small('These trips target the traveling party. Recruits at home also learn automatically from experienced members. Check the briefing for names.'):''):
        filter.multi?small('Only the first activity to finish a shared goal earns that credit.'):'')+
      (panels||para(filter.pinned?'No active pins match. Use Pin to report on an activity.':help))+
      (drills?btn('atlas','Scout in the Atlas','Successful scouts also train. Chance-based progress is excluded from these totals.','plain'):'')+
      (filter.pinned?history():'')+btn('report','Back to report','','plain');
  }
  function review(s,id){
    return markSeen(s.board,id==='mark-seen'?visible:plan.rows.filter(a=>a.id===id));
  }
  function toggle(s,key){
    return toggleActivity(s,key,plan);
  }
  function select(id){
    if(id==='activities'||id==='activity-clear')filter=initial();
    else if(id==='view-guild')filter={...initial(),area:'guild'};
    else if(id==='view-training')filter={...initial(),area:'training'};
    else if(id==='view-pins')filter={...initial(),pinned:true};
    else if(id==='view-multi')filter={...initial(),multi:true};
    else if(id.startsWith('activity-')){
      const name=id.slice(9);
      if(name==='multi'||name==='pinned')filter[name]=!filter[name];
      else if(name==='all'||Object.hasOwn(kinds,name))filter.kind=name;
    }else return null;
    return 'activities';
  }
  function bind(body,refresh){
    for(const [key,id] of [['age','#activityAge'],['area','#activityArea'],['party','#trainingParty']]){
      const selector=body.querySelector(id);
      if(selector)selector.onchange=()=>{
        filter[key]=selector.value;
        refresh();
        body.querySelector(id)?.focus({preventScroll:true});
      };
    }
  }
  function snapshot(){
    const saved={...filter};
    return ()=>{filter=saved};
  }
  function summary(){
    const total=plan.rows.length,multi=plan.rows.filter(a=>a.targets.length>1).length;
    const label=Object.entries(kinds).map(([key,title])=>{
      const n=plan.rows.filter(a=>a.kind===key).length;
      return n?n+' '+title.toLowerCase():'';
    }).filter(Boolean).join(' · ');
    return '<div class="activityLinks">'+btn('activities','All activities · '+total+' →',label,'glow')+
      (multi?btn('view-multi','2+ goals',multi+' options','glow'):'')+'</div>';
  }
  function pins(s,pick,time){
    const rank=a=>a.id===pick?0:a.id==='return'||a.id==='resume'?1:2;
    const active=plan.pinned.filter(a=>a.id).sort((a,b)=>rank(a)-rank(b));
    if(!plan.pinned.length)return '';
    const render=a=>card(s,a,true,a.id===pick?time+' min pick':'');
    const more=active.slice(3);
    return '<section class="activityPins"><div class="activitySection">'+tag('Pinned activities · '+active.length)+
      '<button data-do="view-pins">View pins →</button></div>'+active.slice(0,3).map(render).join('')+
      (more.length?'<details><summary>More activities · '+more.length+'</summary>'+more.map(render).join('')+'</details>':'')+
      history()+'</section>';
  }
  function recommendation(s,pick,time){
    const id=pick.id==='logs'?'ask-timber':pick.id;
    const a=plan.rows.find(a=>a.id===id);
    const status=a?kinds[a.kind]:'';
    const goals=a?.targets||activityTargets(s,pick.id);
    const hasGoals=goals.length>1||goals.some(t=>t.training||s.board.goals.includes(t.key));
    const line=hasGoals&&id.startsWith('ask-')?modeFor(s,id).label:pick.line;
    return tag(time+' min pick'+(status?' · '+status:''))+
      '<button class="sheetAction glow" data-do="'+esc(pick.id)+'"><b>'+esc(pick.title)+'</b>'+
      (a?.party?'<span class="tripParty">'+esc(nameOf(a.party))+'</span>':'')+small(line)+
      (hasGoals?targetLines(s,pick.id,goals,esc):'')+'</button>';
  }
  return {prepare,toggle,select,review,bind,snapshot,priority,activityPage,pins,summary,recommendation,party};
}
