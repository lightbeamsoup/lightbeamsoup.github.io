import {meetings,meetingFor,measure,passMeasure,names,aidLine,firstShift,shiftCue,laterPipe} from './town-votes.js?v=46';
import {hearingPages} from './town-hearing-ui.js?v=46';
import {latestStory} from './service-stories.js?v=46';
import {localHelp} from './search-help.js?v=46';
import {census,plans,plotJob,groups,quote,draft,build,motions,motion,decide,contract,deal} from './borough.js?v=46';
import {nations,peoples,race} from './neighbors.js?v=26';
import {paintPlan} from './borough-art.js?v=46';

export function boroughPages({btn,cols,heading,tag,para,small,stash,done,landscape,esc,light}){
  const hearing=hearingPages({btn,cols,heading,tag,para,small,done});
  let group='square',speaker='tide',notice='';
  const back=()=>btn('bo-borough','Back to the town plan','','plain');
  function assistance(fee,op,key,title){
    const h=fee.help;
    if(!h||fee.blocked)return '';
    if(!h.ready)return btn('ask-'+h.kind,'Ask the '+h.name.toLowerCase(),h.detail,'glow');
    return btn('bo-aid-'+op+'-'+key,title+' with the '+h.name.toLowerCase(),h.detail,'glow');
  }
  const detail=(label,text)=>'<details><summary>'+esc(label)+'</summary>'+text+'</details>';
  const home=s=>s.borough.draft?plans[s.borough.draft].key:
    Object.keys(groups).find(k=>!s.borough[k]&&(s.car||k!=='depot'))||'square';
  function map(pins=''){
    return '<div id="trail"><canvas data-borough width="384" height="180" style="display:block;width:100%;image-rendering:pixelated" role="img" aria-label="Bellwater parcels, from the commons to the hill and quay"></canvas>'+pins+'</div>';
  }
  function borough(s){
    const c=census(s),b=s.borough;
    const proposal=b.draft?'Review '+plans[b.draft].title:'Plan a street';
    return cols(heading('Town plan · '+c.families+' households',c.people+' residents')+
      map()+para(c.need)+small('The steward looks after ordinary homes. No one leaves while you are away.'),
      btn('bo-sites',proposal,s.landing?'Commons, homes and a freight depot':'Preview the land. Reopen the landing to build.','prime')+
      btn('bo-families','Households & happiness',c.waiting?c.waiting+' families waiting':c.wards.map(w=>w.name+' · '+w.mood).join(' · '))+
      (b.hearing?btn('bo-hearing',b.hearing.before?'Second hearing · Signed':'Revisit earlier votes',
        b.hearing.before?'Read what changed.':'One hearing for this town. Preview freely before signing.',b.hearing.before?'plain':'glow'):'')+
      newVotes(s)+
      btn('bo-floor','Age II · Workshop vote',s.age.results.yard?(b.shift?names[b.shift]+(b.pipe?' · Both halls connected':' · Second pipe available'):'One spare shift. Three voices.'):'The crews meet after the first heat connection.')+
      btn('bo-valley','The four neighbors','News, joint ventures and freight orders','glow')+
      btn('district-town','Town map','Choose a district','plain')+btn('walk','Visit the waterfront','','plain')+btn('life','Town life','','plain'));
  }
  function families(s){
    const c=census(s);
    const meters=[['Homes',c.homes],['Food',c.food],['Livelihoods',c.jobs]].map(([label,n])=>
      '<div class="stockRow"><b>'+label+'</b><span>'+c.families+' of '+n+'</span><em>+'+(n-c.families)+'</em>'+
      '<meter min="0" max="'+n+'" value="'+c.families+'"></meter></div>').join('');
    return cols(heading('Steward’s book',c.families+' households')+small('Three residents per household · room to spare on the right')+
      meters+para(c.waiting+' families waiting. '+c.need)+
      small('A permanent income, warm rooms and a steady food supply bring whole families home. Visitors and guild hires do not change the count.'),
      c.wards.map(w=>tag(w.name+' · '+w.mood)+para(w.why)).join('')+
      btn('service','Guild service','Neighborhood care and shared stories')+btn('bo-sites','Street plan')+btn('council','Homes & council','Read Nell’s petition and the decision on heat.')+back());
  }
  function parcel(s,id){
    const p=plans[id];
    const cold=id==='market'&&s.age.results.yard&&!census(s).warm;
    return (p.cue||p.detail)+(cold?' Grain crews need heat in the nursery first.':plotJob[id]?' '+localHelp(s,plotJob[id]):'');
  }
  function sites(s){
    const b=s.borough;
    const options=Object.entries(plans).filter(([,p])=>p.key===group);
    const placed=options.find(([,p])=>b[group]===p.site);
    const pins=group==='square'?'':options.filter(([id])=>!quote(s,id).blocked).map(([id,p])=>
      '<button data-do="bo-draft-'+id+'" style="border:2px dashed #ffde85;width:22%;'+
      (p.site==='hill'?'left:63.5%;top:30%':'left:80.7%;top:70%')+'" aria-label="Preview '+esc(p.title)+'"></button>').join('');
    const choose=Object.entries(groups).map(([id,title])=>btn('bo-group-'+id,(b[id]?'✓ ':'')+title,'',group===id?'prime':'')).join('');
    return cols(heading('Street plan',groups[group])+map(pins)+'<div class="moments">'+choose+'</div>'+
      small('Homes and freight share two parcels. The first building fixes the site of the second. Your draft stays until replaced.'),
      tag(placed?'Built':'Choose a plan')+(placed?done(placed[1].title,placed[1].detail):options.map(([id,p])=>{
        const q=quote(s,id);
        return btn('bo-draft-'+id,(b.draft===id?'Draft · ':'')+p.title,parcel(s,id)+' '+(q.blocked||q.price),b.draft===id?'prime':'',!!q.blocked);
      }).join(''))+
      small(stash(s))+(b.draft?btn('bo-review','Review '+plans[b.draft].title,'Preview changes before building.','glow'):'')+back());
  }
  function review(s){
    const b=s.borough,id=b.draft;
    if(!id)return sites(s);
    const p=quote(s,id);
    const preview={...s,borough:{...b,[p.key]:p.site}};
    const before=census(s),after=census(preview);
    const gain=after.people-before.people;
    return cols(heading('Proposed · '+groups[p.key],p.title)+map()+para(parcel(s,id))+
      small('Gold marks the draft. A district and an Atlas route cannot both help the same job.'),
      tag('After construction')+para(gain?gain+' residents can move in together.':after.need)+
      small(stash(s))+btn('bo-build-'+id,'Build · '+p.price,p.reason||'This site is permanent.','prime',!!p.reason)+
      assistance(p,'build',id,'Build')+
      btn('bo-sites','Compare sites','Keep the draft for now.')+btn('bo-clear-draft','Erase this draft','','plain')+back());
  }
  const newVotes=s=>Object.entries(meetings).map(([key,m])=>{
    const selected=s.borough[m.field];
    return m.open(s)?btn('bo-'+key+'Vote','Age '+m.age+' · '+m.name,
      selected?'✓ '+names[selected]:m.title,selected?'':'glow'):'';
  }).join('');
  function meeting(s,key){
    const m=meetings[key],id=s.borough[m.field],ready=m.open(s);
    return cols(heading('Age '+m.age+' · '+m.name,m.title)+para(ready?m.intro(s):m.opens)+
      (id?para(measure(id).story):small('Two votes carry a motion. A no vote has no relationship penalty.')),
      (ready?id?done(names[id],aidLine(id))+btn('wisp','Take a trail with Wisp')+
        btn('chronicle','Read the Chronicle','Town · '+names[id],'plain'):
        m.choices.map(k=>{
          const {label,cue,poll}=measure(k);
          return btn('bo-pass-'+k,label,cue+' '+poll,'glow');
        }).join('')+small('Choose one permanent service. Preview either proposal for details.'):
        (key==='quay'?btn('council','Homes & council'):btn('chapters','Chapters')))+back());
  }
  function floor(s){
    const b=s.borough,hall=s.age.results.yard;
    const ready=!!hall&&s.life.heat,deferred=b.shift&&!b.pipe;
    const intro=!hall?'Fen calls the meeting after the first heat connection.':
      b.pipe?'Both halls have their own heat. The first hall still supplies expeditions.':
      (hall.civic==='glass'?'The glasshouses took the first pipe.':'The baths took the first pipe.')+
      (s.life.heat==='share'?' The wards already share steam on shorter hours. Separate pipes add no extra food or search points.':' The other hall still needs heat.');
    const title=b.pipe?'Both halls connected':deferred?'The second pipe can wait':'Who gets the spare shift?';
    const votes=ready&&!b.shift?para('Mill Row wants heat for seedlings. Foundry Bank wants late baths. Fen wants an evening off.')+
      small('✓ Yes · × No · Two votes pass a motion. A no vote costs no friendship.')+
      para('Choose one permanent shift benefit. You can buy a second pipe later and keep your choice. Only a pipe chosen first gives the repair valve.'):'';
    let options='';
    if(ready&&!b.pipe)for(const [id,[label]] of Object.entries(motions)){
      if(b.shift&&id!=='pipe')continue;
      const m=motion(s,id),support=id==='pipe'?'':localHelp(s,id==='evening'?'rescue':'ore');
      const poll=m.votes.map(([ward,yes])=>ward+(yes?' ✓':' ×')).join(' · ');
      const text=[deferred?laterPipe:shiftCue[id],m.n?m.price+'.':'',
        support,(!deferred?poll:''),m.reason].filter(Boolean).join(' ');
      options+=btn('bo-vote-'+id,deferred?'Install the second pipe':label+' · '+m.yes+'/3',text,m.yes>=2?'glow':'',!!m.reason);
      options+=assistance(m,'vote',id,'Install the second pipe');
    }
    const receipt=b.shift?done(names[b.shift],aidLine(b.shift))+para(firstShift[b.shift]):'';
    return cols(heading('Age II · Workshop vote',title)+para(intro)+votes+receipt+
      (ready&&!b.pipe?small(stash(s)):''),
      (ready?options+(b.pipe?done('The second pipe',b.shift==='pipe'?'Repair crews can use Fen’s valve.':'Both halls stay open. Your original shift benefit remains.'):'')+
        (b.shift?btn('wisp','Take a trail with Wisp','','plain'):small('An Atlas route and a district share a single search bonus. Wisp’s new actions work even when the job already has support.')):
        btn('council','Homes & council',hall?'Decide who uses the return line first.':'Read today’s petitions.'))+
      (b.hearing?.eligible?.includes('shift')?btn('bo-hearing','Revisit earlier votes','One hearing for this town.','plain'):'')+back());
  }
  function valley(s){
    return cols(heading('Diplomacy','Across the valley')+para(race(s,'tide'))+
      (s.car?para(race(s,'ironfall')):small('The first railway will carry letters from the cliff villages.'))+
      btn('exchanges','Neighbor exchanges',latestStory(s,'neighbor')?.line||'See the guild’s visits and returning guests.')+
      btn('neighbors','Standing agreements','Check the river berth and workshop siding.'),
      nations.map(id=>{
        const p=contract(s,id);
        return btn('bo-talk-'+id,p.name,p.signed?(p.signed==='gear'?p.gear+' · On loan':p.route+' · Order freight'):p.news);
      }).join('')+back());
  }
  function embassy(s){
    const p=contract(s,speaker),fee=p.fee;
    const visitor=latestStory(s,'neighbor',p.id);
    const left=heading(p.name,p.voice)+tag('What matters here')+para(p.ambition)+para(p.news)+
      (visitor?btn('exchanges',visitor.title,visitor.line):'')+detail('First service',para(race(s,p.id)))+small(stash(s));
    const home=btn('bo-valley','All four neighbors','','plain')+back();
    if(!p.known)return cols(left,tag('Word from travelers')+para(['tide','orchard'].includes(p.id)?
      'Reopen the ferry landing to send a proposal.':'Open the railway to send a proposal.')+home);
    const loan=p.gear+' · Borrow a '+p.tool+' on '+p.kind+' outings with an empty tool slot.';
    const shipment='Trade '+p.load.n+' '+p.give+' for 2 '+p.get+'. Orders repeat only when requested.';
    return cols(left,p.signed?(p.signed==='gear'?done('Shared workshop',loan):
      done(p.route,shipment)+(notice?para(notice):'')+btn('bo-ship-'+p.id,'Send one shipment',p.load.reason||shipment,'prime',!!p.load.reason))+home:
      tag('Choose one permanent charter')+para(p.reason)+small('Opening shipment · '+fee.price+(fee.reason?' · '+fee.reason:''))+
      btn('bo-gear-'+p.id,'Share a workshop',loan,'',!!fee.reason)+
      (fee.help?.ready?assistance(fee,'gear',p.id,'Sign for tools'):'')+
      btn('bo-freight-'+p.id,'Reserve the '+p.route.toLowerCase(),shipment,'',!!fee.reason)+
      assistance(fee,'freight',p.id,'Sign for freight')+
      small('A joint first service reduces the freight rate for both neighbors to 2 for 2.')+home);
  }
  const views={borough,families,sites,review,floor,valley,embassy,...hearing.views,
    quayVote:s=>meeting(s,'quay'),valleyVote:s=>meeting(s,'valley')};
  function select(s,id){
    if(id==='borough')return id;
    if(!id.startsWith('bo-'))return null;
    const assist=id.startsWith('bo-aid-');
    const [,action,key]=(assist?id.replace('bo-aid-','bo-'):id).split('-');
    notice='';
    if(['hearing','terms','propose','revise','ratify'].includes(action))return hearing.select(s,id)||'hearing';
    if(action==='pass'&&passMeasure(s,key))return meetingFor(key).field;
    if(action==='sites')group=home(s);
    if(Object.hasOwn(views,action))return action;
    if(action==='group'&&Object.hasOwn(groups,key)){group=key;return 'sites'}
    if(action==='draft'&&draft(s,key))return 'review';
    if(action==='build'&&build(s,key,assist))return 'sites';
    if(action==='clear'){draft(s,'clear');return 'sites'}
    if(action==='vote'){decide(s,key,assist);return 'floor'}
    if(nations.includes(key)&&['talk','gear','freight','ship'].includes(action)){
      speaker=key;
      if(action!=='talk'&&deal(s,key,action,assist)&&action==='ship')notice='Delivered 2 '+peoples[key].get+' to Bellwater.';
      return 'embassy';
    }
    return null;
  }
  function paint(s,body){
    const canvas=body.querySelector('[data-borough]');
    if(canvas)paintPlan(canvas,s,light());
  }
  function snapshot(){
    const state=[group,speaker],restore=hearing.snapshot();
    return ()=>{[group,speaker]=state;restore()};
  }
  return {snapshot,views,select,paint};
}
