// Preview a real first decision on a separate town. The board still owns the
// selected draft, charges and final action, including any eligibility recheck.
import {aidLine,measure,meetingFor,passMeasure,shiftCue,laterPipe} from './town-votes.js?v=51';
import {chooseFamily,familyView} from './family.js?v=25';
import {councils,offers,trade,vote} from './settlement.js?v=38';
import {nations,relations} from './neighbors.js?v=26';
import {boroughBonus,build,census,contract,deal,decide,draft,groups,motion,motions,plans,plotJob,quote} from './borough.js?v=51';
import {searchChange,localHelp} from './search-help.js?v=51';
import {tools,work} from './field-sites.js?v=51';
import {jobsText} from './company.js?v=51';
import {resourceLedger} from './resource-ledger.js?v=47';
import {signed} from './resource-ledger-ui.js?v=47';

const join=(...lines)=>lines.filter(Boolean).join(' ');
const stats=keys=>keys.map(kind=>({kind}));
function population(s,after){
  const a=census(s),b=census(after);
  const gains=['homes','food','jobs'].filter(k=>a[k]!==b[k])
    .map(k=>'+'+(b[k]-a[k])+' '+(k==='food'?'food capacity':k));
  if(a.people!==b.people)gains.push('residents '+a.people+' → '+b.people);
  return gains.length?gains.join(' · ')+'.':'';
}
function localRate(s,after,id){
  const before=relations(s,id),next=relations(after,id);
  if(next.signed)return next.voice+'’s charter is already signed.';
  if(!next.familiar)return '';
  const price=before.price===next.price?'already '+next.price:
    (next.known?before.price+' → ':'')+next.price;
  return next.voice+'’s opening charter · '+price+' '+next.give+(next.known?'.':' when the landing opens.');
}
function heating(s,after){
  return ['repair','flour'].filter(kind=>boroughBonus(s,kind)!==boroughBonus(after,kind));
}

function family(s,key){
  const scene=familyView(s,key).scenes.find(c=>c.id===key);
  if(!scene||scene.selected)return;
  const lesson=key==='atlas';
  const options=scene.choices.map(c=>{
    const after=structuredClone(s);
    if(!chooseFamily(after,key,c.id))return null;
    return {id:'chooseFamily-'+key+'-'+c.id,label:c.label,after,detail:c.detail,
      stats:lesson?[{kind:c.id}]:[],extra:lesson?'+5 '+jobsText[c.id]+' search points.':''};
  });
  const note=lesson?'Nia teaches one job. This adds to local or Atlas help on future delegated Wisp and Atlas searches.':
    'Story only. The family keeps this memory. Either choice leaves stats and future lesson options unchanged.';
  return {title:scene.title,note,options,intro:lesson?'Nia has time to teach one lesson. Which job should she pass on?':note};
}

function petition(s,key){
  const q=councils(s).find(c=>!s.life[c.id]);
  if(!q||q.id!==key)return;
  const home=key==='home';
  const options=q.choices.map(c=>{
    const after=structuredClone(s);
    if(!vote(after,key,c.id))return null;
    const jobs=home?[]:heating(s,after);
    const extra=home?(c.id==='bank'?localRate(s,after,'tide'):'The festival gains toy boats on the river.'):
      (c.id==='keep'?'The other hall waits for a second pipe.':'Both halls have heat. The first hall still supports expeditions.');
    return {id:'vote-'+key+'-'+c.id,label:c.name,after,cue:c.detail,detail:c.detail+searchChange(s,after,jobs),
      extra:join(population(s,after),extra),stats:stats(jobs)};
  });
  return {title:q.name,options,spoilers:true,
    intro:home?'Where should the family make a home?':'Keep the first hall open late or share its heat with the other hall.',
    note:home?'Either home draws interest from one more family once the landing opens.':
    'No change to hourly output. Sharing steam also gives the trial hoist both ward votes.'};
}

function shift(s,after){
  const a=resourceLedger(s).stock,b=resourceLedger(after).stock;
  const changes=b.flatMap(({id,delta},i)=>a[i].delta===delta?[]:
    [id+' '+signed(a[i].delta)+' → '+signed(delta)]);
  return changes.length?'Next hour · net '+changes.join(' · ')+'.':'Next hour · net rates unchanged.';
}
function agreement(s,key){
  const offer=offers(s).find(o=>o.key===key);
  if(!offer||s.life[key])return;
  const options=offer.items.map(c=>{
    const id='trade-'+key+'-'+c.id,label=c.name,detail=c.benefit,cue=c.purpose;
    const after=structuredClone(s);
    if(!trade(after,key,c.id))return {id,label,detail,cue,stats:[],disabled:true,
      extra:'Needs '+c.cost+' '+c.stock+' · '+(c.cost-s[c.stock])+' short.'};
    return {id,label,after,detail,cue,stats:[],extra:join(shift(s,after),population(s,after),localRate(s,after,c.id))};
  });
  const joint=key==='river'&&!s.power&&!s.borough.berth&&!s.borough.accords.tide;
  return {title:offer.title,options,spoilers:true,
    intro:'Pay once for one partner on this route.'+(joint?' The Tide League needs a partner here or a charter before power returns to share the freight service.':''),
    note:'Pay once for one partner on this route.'+(joint?
    ' Back the Tide League here or sign its charter before restoring power for 2-for-2 river freight.':'')};
}

// A workshop supplies only a shortfall. When stores can pay, the assisted
// command is no longer offered, even if the matching trail is charted.
const assisted=fee=>!!fee.help?.ready&&!fee.blocked;
const aid=fee=>assisted(fee)?fee.help.name+' supply '+(fee.n-fee.help.due)+' '+fee.stock+' directly.':'';
const action=(fee,key)=>'bo-'+(assisted(fee)?'aid-':'')+key;
function parcels(s,key){
  const group=plans[key]?.key;
  if(!group||s.borough.draft!==key)return;
  const options=[];
  for(const [site,p] of Object.entries(plans)){
    if(p.key!==group)continue;
    const fee=quote(s,site),after=structuredClone(s);
    const other=key!==site;
    if(other&&!draft(after,site))continue;
    if(!build(after,site,assisted(fee)))continue;
    const cold=site==='market'&&s.age.results.yard&&!census(s).warm;
    const jobs=plotJob[site]?[plotJob[site]]:[];
    const gain=cold?' Grain search help waits for nursery heat.':searchChange(s,after,jobs);
    const rate=site==='green'?localRate(s,after,'orchard'):'';
    const text=site==='green'?'Keep the river view.':site==='market'?'Move the stalls into the square.':p.detail;
    options.push({id:action(fee,'build-'+site),label:p.title,disabled:other,after,stats:stats(jobs),
      cue:join(p.cue||p.detail,cold?gain.trim():localHelp(s,plotJob[site]),aid(fee)),detail:text+gain,extra:join(population(s,after),rate,aid(fee))});
  }
  return {title:groups[group],options,spoilers:group==='square',note:options.length>1?
    'Only your draft can be built. Go back to Compare sites to draft the other location.':
    'This is the only open site. Building makes it permanent.'};
}

function ballot(s,key){
  const m=meetingFor(key);
  if(!m||!m.open(s)||s.borough[m.field])return;
  const options=m.choices.map(k=>{
    const after=structuredClone(s),{label,cue,poll}=measure(k);
    passMeasure(after,k);
    return {id:'bo-pass-'+k,label,cue,detail:poll,extra:aidLine(k),stats:[],after};
  });
  return {title:m.title,options,intro:'Both motions have two votes. Choose one permanent service for Wisp’s trails.',
    note:'The service adds one optional action on a matching Wisp trail you lead. Existing trips, search odds and cargo limits stay the same.'};
}

function workshop(s){
  const b=s.borough;
  if(b.pipe||!s.life.heat||!s.age.results.yard)return;
  const options=[];
  for(const [key,[name]] of Object.entries(motions)){
    if(b.shift&&key!=='pipe')continue;
    const label=b.shift?'Install the second pipe':name;
    const text=b.shift?laterPipe:shiftCue[key];
    const fee=motion(s,key),after=structuredClone(s),id=action(fee,'vote-'+key);
    if(!decide(after,key,assisted(fee))){
      options.push({id,label,detail:text,stats:[],disabled:true,extra:join(fee.reason,fee.help?.detail)});
      continue;
    }
    const jobs=key==='pipe'?heating(s,after):[key==='trial'?'ore':'rescue'];
    const change=population(s,after);
    const pipe=key==='pipe'&&!jobs.length&&!change?'Both halls already have heat. Separate lines add no search or food bonus.':'';
    options.push({id,label,after,stats:stats(jobs),cue:join(text,key==='pipe'?pipe:localHelp(s,jobs[0]),aid(fee)),detail:text+searchChange(s,after,jobs),
      extra:join(change,pipe,!b.shift&&aidLine(key),aid(fee))});
  }
  return {title:'The spare shift',options,note:b.shift?
    'A second pipe keeps the earlier vote for '+motions[b.shift][0]+'.':
    'Choose one lasting shift benefit. Only a pipe chosen first gives the trail valve. You can still buy ordinary pipes after either other motion.'};
}

function charter(s,key){
  if(!nations.includes(key))return;
  const p=contract(s,key);
  if(!p.known||p.signed)return;
  const options=['gear','freight'].map(mode=>{
    const after=structuredClone(s);
    if(!deal(after,key,mode,assisted(p.fee)))return null;
    const id=action(p.fee,mode+'-'+key);
    if(mode==='freight'){
      const {load}=contract(after,key);
      return {id,label:p.route,after,stats:[],cue:'Trade '+p.give+' for '+p.get+' when you order a shipment. No automatic deliveries.',
        detail:'Each order trades '+load.n+' '+p.give+' for 2 '+p.get+'. Order separately after signing.',
        extra:load.reason?'First order · '+load.reason:'First order available after signing.'};
    }
    const tool=tools[p.tool],job=jobsText[p.kind];
    const bonus=p.tool!==work[p.kind][3]?'No matching search bonus.':
      s.board?.patterns?.includes(p.tool)?'Pattern already supplies +10. No extra search points.':'+10 '+job+' search points while borrowed.';
    const slot=s.board?.tool===p.tool?'You already carry this tool. Stow it to use the identical loan.':
      s.board?.tool?'Stow your current tool first.':'';
    return {id,label:'Shared workshop',after,stats:[{kind:p.kind}],
      cue:join('Borrow the '+tool[0]+' for '+job+' with an empty slot.',slot),
      detail:'Borrow the '+tool[0]+' for '+job+' with an empty slot. '+tool[1],extra:join(bonus,slot)};
  });
  const service=key==='tide'&&!s.power&&!s.borough.berth?'Either charter earns 2-for-2 river freight when power returns.':
    ['ironfall','larkspur'].includes(key)&&!s.age.results.pass&&!s.borough.lift?
      'Either charter plus a depot before finishing the pass earns 2-for-2 rail freight.':'';
  const deadline=!service?'':key==='tide'?'Sign before power returns to share the river freight service.':
    'For shared rail freight, sign either charter and build a depot before finishing the pass.';
  return {title:p.name,options,spoilers:true,
    intro:join('Choose one charter. Opening cost · '+p.fee.price+'.',aid(p.fee),deadline),note:join('Choose one charter. Opening cost · '+p.fee.price+'.',aid(p.fee),service)};
}

export function townForks(s,id){
  if(typeof id!=='string')return null;
  const [type,key]=id.split('-');
  let view;
  if(type==='chooseFamily')view=family(s,key);
  if(type==='vote')view=petition(s,key);
  if(type==='trade')view=agreement(s,key);
  if(type==='bo'){
    const [,choice,item]=id.match(/^bo-(?:aid-)?(build|vote|gear|freight|pass)-(\w+)$/)||[];
    if(choice==='build')view=parcels(s,item);
    if(choice==='vote')view=workshop(s);
    if(choice==='pass')view=ballot(s,item);
    if(choice==='gear'||choice==='freight')view=charter(s,item);
  }
  return view?.options.some(o=>o?.id===id&&!o.disabled)?view:null;
}
