import {activityPlan,selectActivities,areas,kinds,toggleActivity} from './activity-plan.js?v=21';
import {activityTargets} from './activity-credit.js?v=21';
import {markSeen} from './activities.js?v=21';
import {pinControl} from './upgrades-ui.js?v=21';

const initial=()=>({area:'all',kind:'all',multi:false,pinned:false});
const descriptions={
  new:'Review a card to move it to Ready. Pinning keeps it new.',
  resume:'Saved work you can continue.',
  ready:'Choices and reports you can review. Some require supplies.',
  repeat:'Recurring jobs and practice. Goal counts update as work gets done.'
};
const count=n=>n+(n===1?' goal':' goals');

// The same credit labels appear in the picker, on the report and before departure.
export function targetLines(s,id,targets,esc){
  if(!targets.length)return '';
  const badge=targets.length>1?'<strong>'+count(targets.length)+(id==='site'?' when led':'')+'</strong>':'';
  const lines=targets.map(({label,key})=>{
    const tracked=key&&s.board.goals.includes(key);
    return '<span'+(tracked?' class="tracksUpgrade"':'')+'>'+esc(label)+(tracked?' <em>Pinned upgrade</em>':'')+'</span>';
  });
  return '<span class="activityTargets" data-count="'+targets.length+'">'+badge+lines.join('')+'</span>';
}

export function activityViews({esc,btn,tag,small,para,heading,training},age){
  let filter=initial(),plan,visible=[];
  const prepare=s=>{plan=activityPlan(s,training(s));visible=plan.rows;return plan};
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
    const meta=[label,compact?kinds[a.kind]:'',pick].filter(Boolean).join(' · ');
    const pin=pinControl({id:a.key,name:a.title},a.pinned,esc,'activity');
    const targets=a.targets.length>1||a.targets.some(t=>s.board.goals.includes(t.key))||a.id.startsWith('ask-')||a.id==='resume'||a.id==='return'?a.targets:[];
    return '<div class="goalCard activityCard" data-key="'+esc(a.key)+'" data-pinned="'+a.pinned+'">'+
      '<button class="sheetAction goalRow" data-do="'+esc(a.id)+'">'+
      '<span class="goalMeta">'+esc(meta)+'</span><b>'+esc(a.title)+'</b>'+small(a.line)+
      targetLines(s,a.id,targets,esc)+'</button>'+pin+'</div>';
  }
  function history(){
    const prior=plan.pinned.filter(a=>!a.id);
    if(!prior.length)return '';
    return '<details class="activityHistory"><summary>Finished or unavailable · '+prior.length+'</summary>'+
      prior.map(a=>'<div class="goalCard activityCard" data-pinned="true"><div class="goalRow">'+
        '<span class="goalMeta">'+(a.kind==='finished'?'✓ Finished':'No longer on the board')+'</span><b>'+esc(a.title)+'</b></div>'+
        pinControl({id:a.key,name:a.title},true,esc,'activity')+'</div>').join('')+'</details>';
  }
  function filterBar(rows){
    const controls={all:'All',...kinds};
    const tally=patch=>selectActivities(rows,{...filter,...patch}).length;
    const button=(value,title,on)=>'<button data-do="activity-'+value+'" aria-pressed="'+on+'">'+title+'</button>';
    const tabs=Object.entries(controls).map(([kind,title])=>button(kind,title+' '+tally({kind}),filter.kind===kind));
    const options=Object.entries(areas).map(([area,label])=>
      '<option value="'+area+'"'+(area===filter.area?' selected':'')+'>'+esc(label)+' ('+tally({area})+')</option>');
    const facets='<div class="activityTools"><select id="activityArea" aria-label="Activity area">'+options.join('')+'</select>'+
      button('multi','2+ goals · '+tally({multi:true}),filter.multi)+
      button('pinned','Pinned · '+tally({pinned:true}),filter.pinned)+'</div>';
    return facets+'<div class="bwTimes bwFilters" role="group" aria-label="Activity status">'+tabs.join('')+'</div>';
  }
  function activityPage(s){
    const {rows}=prepare(s);
    visible=selectActivities(rows,filter);
    const limit=filter.multi||filter.pinned||filter.area!=='all';
    const clear=limit||filter.kind!=='all'?'<button data-do="activity-clear">Clear filters</button>':'';
    const info='<div class="activityInfo" aria-live="polite"><b>'+visible.length+' of '+rows.length+' optional activities</b>'+clear+'</div>';
    const panels=Object.entries(kinds).map(([kind,title])=>{
      const group=visible.filter(a=>a.kind===kind);
      if(!group.length)return '';
      const seen=kind==='new'?'<button class="bwSeen" data-do="mark-seen">'+
        (limit?'Mark '+group.length+' seen':'Mark all new as seen')+'</button>':'';
      return '<section class="bwGroup" data-kind="'+kind+'"><div class="activitySection">'+tag(title+' · '+group.length)+seen+
        '</div>'+small(descriptions[kind])+'<div class="bwCards">'+group.map(a=>card(s,a)).join('')+'</div></section>';
    }).join('');
    return directoryHeading(s)+filterBar(rows)+info+
      (filter.multi?small('Only the first activity to finish a shared goal earns that credit.'):'')+
      (panels||para(filter.pinned?'No active pins match. Use Pin to report on an activity.':'No activities match these filters.'))+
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
    const selector=body.querySelector('#activityArea');
    if(selector)selector.onchange=()=>{
      filter.area=selector.value;
      refresh();
      body.querySelector('#activityArea')?.focus({preventScroll:true});
    };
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
    const hasGoals=goals.length>1||goals.some(t=>s.board.goals.includes(t.key));
    const line=hasGoals&&id.startsWith('ask-')?'Finish a Wisp outing.':pick.line;
    return tag(time+' min pick'+(status?' · '+status:''))+
      '<button class="sheetAction glow" data-do="'+esc(pick.id)+'"><b>'+esc(pick.title)+'</b>'+small(line)+
      (hasGoals?targetLines(s,pick.id,goals,esc):'')+'</button>';
  }
  return {prepare,toggle,select,review,bind,snapshot,priority,activityPage,pins,summary,recommendation};
}
