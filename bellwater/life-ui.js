import {worksStock,orders} from './fabrication.js?v=46';
import {festivalLabel} from './festivals.js?v=42';
import {regionalGuide} from './activities.js?v=46';
import {readShipping} from './council.js?v=46';
import {latestStory} from './service-stories.js?v=46';
import {familyCaptions} from './family-art.js?v=21';
import {familyView,chooseFamily} from './family.js?v=25';
import {fieldLimits,provision,priorities,setPriority,councils,vote,offers,trade,neighbors,festivalLine} from './settlement.js?v=38';
import {forecast,skies} from './weather.js';
import {rateSummary} from './resource-ledger.js?v=46';
import {ledgerHTML} from './resource-ledger-ui.js?v=46';
import {policyPreview,agreementPreview} from './forecast.js?v=46';
import {festivalAction} from './almanac.js?v=34';

export function townPages({btn,cols,heading,tag,para,small,stash,done,landscape,esc,light}){
  let focus='';
  const back=()=>btn('life','Back to town life','','plain');
  const picture=id=>'<canvas data-family="'+esc(id)+'" width="384" height="180" role="img" aria-label="'+
    esc(familyCaptions[id])+'"></canvas>';
  const weather=s=>skies[light().weather||forecast(s)];
  function life(s){
    const family=familyView(s),remaining=family.scenes.filter(c=>!c.selected);
    const council=councils(s).find(c=>!s.life[c.id]),port=offers(s).find(c=>!s.life[c.key]);
    return cols(heading('Life in Bellwater',s.life.home?'A place called home':'Along the river')+
      landscape+tag(weather(s).name+' · '+light().season)+para(weather(s).detail)+
      btn('festivals',festivalLabel(s),'Play any open edition or revisit a keepsake.','glow')+
      (s.ending?btn('festival',festivalAction(s),'Visit the lanterns at the bell towers.'):small('The first bell will bring the lantern festival.')),
      btn('service','Guild service','Occupations, scouting and exchanges.')+
      btn('borough','Plan Bellwater','Homes, public works and neighboring towns','glow')+
      btn('family','Family & mentors',remaining.length?remaining.length+' open · '+remaining[0].title:family.scene?'✓ All current memories recorded':family.headline,remaining.length?'prime':'')+
      btn('works','Stores & automation',rateSummary(s))+
      btn('council','Homes & council',council?.name||neighbors(s).length+' voices on the waterfront')+
      btn('neighbors','Neighbors & trade',port?.title||(s.landing?'Read the latest news':'Reopen the landing to receive offers.'))+
      btn('districts','Visit Bellwater','','plain'));
  }
  function school(s){
    const group=regionalGuide(s,2);
    if(!group)return '';
    const r=s.age.results.cHearthKey;
    const detail=r?.hearthHeir==='nia'?'Nia teaches the river class. Jo keeps the workshop.':
      r?.hearthHeir==='jo'?'Jo teaches at the bench. Nia keeps the school ferry.':group.detail;
    return btn('region-2',group.title+' · '+group.done+'/'+group.total,detail,'glow');
  }
  function dispatchDesk(s){
    const group=regionalGuide(s,0);
    if(!group)return '';
    const open=!!s.age.results.cCouncilCargo;
    const {left}=readShipping(s.age.shipping);
    return btn('region-0',(open?'Regional dispatch':group.title)+' · '+group.done+'/'+group.total,
      (open?(left?left+' orders left. ':'No order active. '):'')+group.detail,'glow');
  }
  function family(s){
    const f=familyView(s,focus);
    const {scene}=f;
    const memory=c=>btn('scene-'+c.id,(c.selected?'✓ ':'')+c.title,['lesson','atlas'].includes(c.id)?'Age II':'Age I',c===scene?'glow':'');
    const past=f.scenes.filter(c=>c.selected);
    const memories=f.scenes.filter(c=>!c.selected).map(memory).join('')+
      (past.length?'<details><summary>Recorded memories · '+past.length+'</summary>'+past.map(memory).join('')+'</details>':'');
    return cols(heading('Family & mentors',f.headline)+picture(scene?.id||'mill')+para(f.intro)+
      '<details><summary>Shared memories</summary>'+f.bonds.map(b=>tag(b.name)+para(b.detail)).join('')+
      (f.legacy?tag('Lessons passed on')+small(f.legacy):'')+'</details>'+
      btn('locals','Around Bellwater',latestStory(s,'local')?.line||'Guild stories from the waterfront.'),
      school(s)+(scene?heading('A moment together',scene.title)+para(scene.body)+
        (scene.selected?done(scene.choices.find(c=>c.id===scene.selected).label,scene.result):
          scene.choices.map(c=>btn('chooseFamily-'+scene.id+'-'+c.id,c.label,c.detail)).join('')+
          small(scene.id==='atlas'?'Nia can teach one lasting lesson to crews you send out. You can decide later.':'A lasting memory. Leave it for later if you like.'))+
        '<div class="moments">'+memories+'</div>':
        tag('Around the mill')+para(f.visit)+small('Restore the wheel to give Mara her first free morning. Family stories unfold as the town grows.'))+
      back());
  }
  function works(s){
    const caps=fieldLimits(s);
    const options=Object.entries(priorities).filter(([id])=>id!=='ore'||s.age.results.gear);
    return cols(heading('Automation','The next shift')+ledgerHTML(s)+
      (s.car?btn('fabrication','Industry workshop · '+(orders[s.works?.order]||'Off'),worksStock(s)):'')+
      para('Field crews can refill stores up to '+caps.timber+' timber, '+caps.flour+' flour and '+caps.ore+' ore. Neighbors use the rest.')+
      small('The mill and established routes fill the rest of the warehouse. A full Wisp load also earns a tip for the next search.')+
      (s.age.results.shift?btn('provision','Automatic lunches · '+(s.life.provision?'On':'Off'),
        'Use the guild lunch first. Otherwise '+(s.age.results.shift.operator==='ivo'?'Ivo':'Fen')+' can pack +1 stamina for '+(s.research?.active==='heat'?1:2)+' flour at departure, leaving at least 3. Tap to turn '+(s.life.provision?'off.':'on.'),s.life.provision?'prime':'glow'):'')+
      btn('wisp','Take a short trail','','plain'),
      tag('Standing order')+(s.landing?small('Tap an order to switch for free. Rates compare your current plan with the next shift under each order.')+
        options.map(([id])=>policyPreview(s,id,btn)).join('')+
        small('Orders use surplus after deliveries. The bell keeps its two ore.'):
        para(s.machine?'Reopen the landing to set a standing order. Work with Tess to finish it right away.':s.wheel?'The mill feeds Bellwater. Restore the first bell to automate timber.':'Repair the wheel for hourly flour. The mill keeps turning while you are away.'))+back());
  }
  function council(s){
    const meetings=councils(s),voices=neighbors(s);
    const next=meetings.find(q=>!s.life[q.id]);
    return cols(heading('Homes & council','Around the quay')+landscape+
      '<details open><summary>'+voices.length+' voices on the waterfront</summary>'+voices.map(([name,copy])=>tag(name)+para(copy)).join('')+'</details>',
      dispatchDesk(s)+(next?heading('An open seat',next.name)+para(next.story)+next.choices.map(c=>btn('vote-'+next.id+'-'+c.id,c.name,c.detail)).join('')+
        small('Your vote lasts. You can decide on a later visit.'):
        para(!s.ending?'The ferry families will bring their first petition after the first bell.':!s.age.results.yard?'The next meeting follows the choice of a civic hall in Industry.':'The council has heard both petitions.'))+
      (s.life.home?btn('bo-quayVote','Quay vote',s.borough.quayVote?'The spare berth · Read the decision':'Decide who gets the spare berth.'):'')+
      (s.life.heat?btn('bo-floor','Workshop vote',s.borough.shift&&!s.borough.pipe?'Second pipe available':'One spare shift. Three voices.'):'')+
      (s.age.results.cPostbag?btn('bo-valleyVote','Valley vote','Meet the last train.'):'')+
      (s.borough.hearing?.eligible?btn('bo-hearing','Revisit earlier votes','Once per town · Preview freely','glow'):'')+
      meetings.filter(q=>s.life[q.id]).map(q=>done(q.name,q.choices.find(c=>c.id===s.life[q.id]).result)).join('')+back());
  }
  function tradePage(s){
    const list=offers(s);
    const current=list.find(o=>o.key===focus)||list.find(o=>!s.life[o.key])||list.at(-1);
    if(!current)return cols(heading('Trade','The river routes')+landscape,dispatchDesk(s)+para('Tugs are moving and the orchards are planting on higher ground. Reopen the landing to negotiate a berth.')+back());
    const chosen=s.life[current.key],other=list.find(o=>o!==current);
    return cols(heading('Neighbors & trade',current.title)+para(stash(s))+
      current.items.map(o=>tag(o.name)+para(chosen&&o.id!==chosen?o.other:o.news)).join('')+
      (other?btn('port-'+other.key,other.title,'View this agreement','glow'):''),
      btn('exchanges','Neighbor exchanges',latestStory(s,'neighbor')?.line||'Share skills with the valley.')+dispatchDesk(s)+tag(chosen?'Standing agreement':'Choose one lasting agreement')+
      current.items.map(o=>chosen?(o.id===chosen?done(o.name,o.benefit):''):
        agreementPreview(s,current.key,o,btn)).join('')+
      small('One shipment secures help during shortages. Each route has room for one partner.')+
      btn('works','Check the next shift','','plain')+back());
  }
  function festival(s){
    return cols(heading('Lantern festival','The Answering Bell')+landscape,
      para(s.almanac.answered?festivalLine(s):'The first bell has come home. Nia has a paper lantern for you. Who will answer from across the river?')+para(s.life.heat==='share'?'The growers and the fitters bring one long table down the hill together.':s.life.heat==='keep'?'The last shift leaves its lanterns at the hall for those still at work.':'When the last bell falls quiet, a ripple of light moves out across the water.')+
      btn('celebrate','Walk among the lanterns','Visit the quay and tap the bell towers.','prime')+
      small('Visit at any hour. The first reply goes in the chronicle. The story changes as Bellwater grows.')+back());
  }
  const views={life,family,works,council,neighbors:tradePage,festival};
  function select(s,id){
    if(Object.hasOwn(views,id)){focus='';return id}
    const [action,key,value]=id.split('-');
    switch(action){
      case 'scene':focus=key;return 'family';
      case 'chooseFamily':focus=key;chooseFamily(s,key,value);return 'family';
      case 'vote':vote(s,key,value);return 'council';
      case 'port':focus=key;return 'neighbors';
      case 'provision':provision(s);return 'works';
      case 'priority':setPriority(s,key);return 'works';
      case 'trade':focus=key;trade(s,key,value);return 'neighbors';
    }
    return null;
  }
  function snapshot(){
    const state=[focus];
    return ()=>{[focus]=state};
  }
  return {snapshot,views,select};
}
