// All comparisons are for a fresh start, before taking an optional shipment.
// Only the loadout is copied. No lesson, search, dispatch or order is saved.
import {outfit,readGear,equip,relics,signature,standards,supplies} from './equipment.js';
import {isAssignment,route,preview,chapterReady} from './industry.js?v=54';
import {fieldKit,stats,roster} from './guild.js?v=54';
import {outingResults,episodes,titles,available} from './chapters.js?v=59';
import {scouts,odds} from './campaign.js?v=59';
import {resources} from './iron-seam.js?v=46';
import {valveTurns} from './iron-kiln.js?v=55';
import {heatTolerance,hoistPulls,guidedRounds} from './iron-gear.js?v=27';
import {outside} from './works-flood.js?v=46';
import {equipment} from './highrail-core.js';
import {forecastTurns,skillbook} from './highrail-convoy.js?v=54';
import {provisions} from './highrail-trial.js?v=46';
import {supportName} from './gear-guide.js?v=54';
import {timetableCount} from './exchange.js?v=54';

import {connected,connectionEpisodes} from './connection.js?v=59';
import {fieldBrief,fieldSummary} from './field-orders.js?v=55';
import {regionalKit,regionalStats,routeSupport} from './connection-gear.js?v=60';
const river=['belfry','reedbank','forge','survey','tunnel','generator'];
const riverTitle={belfry:'The Drowned Belfry',generator:'Protect Tess',tunnel:'Station sign'};
const tripTitle=id=>riverTitle[id]||titles[id];
const supportKey=k=>k&&relics[k][6];

function nextRiver(s){
  if(!s.ending)return 'belfry';
  if(!s.age.results.reedbank&&!s.taught)return 'reedbank';
  if(!s.taught)return 'forge';
  if(!s.age.results.survey&&!s.leader)return 'survey';
  if(!s.tunnel&&!s.leader)return 'tunnel';
  return 'generator';
}
export function comparisons(s,back,choice){
  const r=s.age.results;
  const regional=s.car?Object.keys(connectionEpisodes).filter(id=>(regionalKit[id]||fieldBrief(id).length)&&available(s,id)):[];
  const next=regional.find(id=>!r[id])||(s.car?route.find(k=>isAssignment(k)&&!r[k])||'convoy':nextRiver(s));
  const ids=river.filter(id=>id!=='tunnel'||(!s.tunnel&&!s.leader));
  if(s.car)ids.push(...route.filter(k=>isAssignment(k)&&(chapterReady(s,k)||next===k)));
  ids.push(...regional);
  const id=back||[choice,s.age.active,next].find(k=>ids.includes(k));
  const industrial=isAssignment(id);
  const saved=s.age.files?.[id]?.ctx;
  const replay=id==='generator'?s.power:id==='belfry'?s.ending:r[id];
  const pending=id==='generator'?!s.tunnel:id==='tunnel'?!s.found:id==='belfry'?!s.orin:!available(s,id);
  const label=tripTitle(id);
  let note;
  if(saved){
    const packed=saved.town?.age?.gear||saved.kit;
    const carried=packed?.pattern;
    const original=[standards[packed?.standard]?.name,carried&&relics[carried][5]].filter(Boolean);
    note='Already packed'+(original.length?' · '+original.join(' and '):'')+'. Changes apply only to a new run.';
  }else if(pending&&industrial)note='Preview after the next dedication. Its bell bonus is still undecided.';
  else if(id==='survey')note='This expedition uses a separate field pack chosen on the trail.';
  else if(id==='tunnel')note='Compare the chance for each scout. Leading personally bypasses the roll.';
  else if(industrial)note='Before extra shipments and choices on the way.'+(id==='trial'?' Starting steam caps at 8 after loading.':'');
  else note='Resumed trips keep the gear they started with.';
  if(regionalKit[id])note=(saved?note+' ':'')+regionalKit[id];
  if(id==='cBrassWarden'){
    const a=regionalStats(s,id);
    note+=' '+(saved?'Next run':'With this kit')+' · '+a.Hull+' hull, '+a['Automatic blocks of 3']+' blocks, '+
      a['Arc damage']+' Arc (+2 in the marked lane), '+a['Hull per patch']+' per patch and '+a['Starting charge']+' charge.'+
      (a['First answer free']?' First answer free.':'');
  }
  const status=saved?'Next run':pending?'Preview':replay?'Replay':'New trip';
  const covered=routeSupport(s,id);
  if(covered)note=covered.title+'. '+covered.detail;
  return {id,label,status,note,industrial,covered,options:ids.map(k=>[k,tripTitle(k)])};
}

function convoy(state,ctx){
  const k=equipment(ctx);
  episodes.convoy.act(state,'begin',ctx);
  // Only the third leg has a lift.
  const book=skillbook({...state,leg:2},k);
  const powers=Object.fromEntries(book.flat().map(([id,,,,,value])=>[id,value]));
  return {'Hull per car':state.max,'Starting steam':state.steam,'Spare parts':state.parts,
    'Forecast turns':forecastTurns(k),...!k.discoveries.includes(2)&&{'Read both halves at once':!!(k.lantern||k.seal)},
    'Arc damage':powers.arc,'Gale per foe':powers.storm,
    'Mend':powers.mend,'Hook damage':powers.pull,'Wall':powers.wall,'Sweep targets':powers.sweep,
    'Lift per Crank':powers.crank,'Repair per car':powers.patch,'Snow screen':powers.blind};
}

// Numeric fields have a common direction. Higher means more of that benefit.
// Qualitative perks use booleans so common effects cancel out cleanly.
export function expeditionStats(s,id,extra=null){
  if(connected(id))return regionalKit[id]?regionalStats(s,id):{};
  if(id==='generator'||id==='belfry'){
    const kit=fieldKit(s),a=stats(kit);
    return {'Guard (s)':a.guard/10,'Mend (HP)':a.mend,'Arc per foe':a.arc,
      'Harpoon damage':a.hook,'Harpoon delay (s)':a.delay/10,
      ...id==='generator'&&{'Head start (s)':a.work/10,'Block first stall':!!kit.lining}};
  }
  if(id==='tunnel')return Object.fromEntries(scouts.map(p=>[p.name+' (%)',odds(p,s)]));
  if(id==='survey')return {};
  const ctx={town:s,results:outingResults(s),crew:roster(s),...isAssignment(id)?preview(s,id,extra):{kit:outfit(s)}};
  const m=episodes[id],v=m.initial(ctx);
  switch(id){
    case 'reedbank':return {'Oar turns per tidal reach':v.river.trims};
    case 'forge':return {'Starting wood':v.wood};
    case 'seam':{
      const start=resources(v);
      return {'Starting oil':start.oil,'Braces':start.drills,'Soundings':start.pings,
        'Rubbing hints':v.scouts,'Extra oil per jar':v.kit.charm?2:0};
    }
    case 'kiln':{
      m.act(v,'launch',ctx);
      const f=v.f;
      return {'Hull':f.hull,'Patches':f.kits,'Hull per patch':f.heal,'Flashes':f.slow,
        'Valve turns':valveTurns(v),'Shot damage':f.blast,'Arc damage':f.chain,
        'Delay first volley':!!v.kit.lantern};
    }
    case 'gear':return {'Heat tolerance':heatTolerance(v),'Flux':v.flux,
      'Hoist pulls':hoistPulls(v),'Guided rounds':guidedRounds(v)};
    case 'yard':case 'apprentice':case 'shift':{
      const {parts,cover,maps}=v.resource||v;
      return {Parts:parts,Cover:cover,Maps:maps,...id==='yard'&&{'Outside pumps':outside(v)}};
    }
    case 'pass':return {'Warmth':v.max,'Parts':v.parts,'Sight':v.sight,'Track through fog':v.echo,
      'Free ice crossing':!!v.spikes};
    case 'convoy':return convoy(v,ctx);
    case 'trial':{
      const kit=provisions(v.k);
      return {'Starting steam':kit.steam,'Safety stops':kit.buffer,'Spares':kit.spares,'Sight':kit.sight};
    }
    case 'exchange':return {Parts:v.stock.parts,Scouts:v.stock.scouts,Guards:v.stock.guards,
      'Possible timetables':timetableCount(v)};
  }
}

function delta(before,after){
  const gain=[],loss=[];
  for(const [name,value] of Object.entries(before)){
    const next=after[name];
    if(value===next)continue;
    const text=typeof value==='boolean'?name:name+' '+value+' → '+next;
    (next>value?gain:loss).push(text);
  }
  return {gain,loss};
}
// Compare the actual opening state. A spare support slot is no guarantee
// that another shipment will change a capped stat.
export function shipmentEffect(s,id,key,before=expeditionStats(s,id)){
  const order=preview(s,id,key);
  const projected=order.ok?s:{...s,[order.stock]:order.cost};
  const after=order.full?null:expeditionStats(projected,id,key);
  const sameSchedules=id==='exchange'&&after?.['Possible timetables']===before['Possible timetables'];
  const fullForecast=id==='shift'&&key==='scouts'&&before.Maps>=7;
  const gain=!after||sameSchedules||fullForecast?[]:delta(before,after).gain;
  const capped=!order.full&&!gain.length;
  const limit=fullForecast?'Seven maps already show all eight bells.':sameSchedules?'Extra '+key+' open no new timetables with this kit.':
    capped&&id==='gear'&&key==='scouts'?'The lantern already guides every pour.':
    capped&&id==='gear'&&key==='guards'?'Heat tolerance is already at 3.':'No further benefit with this kit.';
  const {stock,cost,reason}=order;
  const detail=order.full?'Already supplied · 2/2':capped?limit:gain.join(' · ')+' · '+
    (!order.ok?'Need '+(cost-s[stock])+' more '+stock:(cost?s[stock]+' → '+(s[stock]-cost)+' '+stock+' · ':'')+reason);
  const warning=id==='shift'&&key==='scouts'&&!order.full&&!capped?
    ' · See up to '+(after.Maps+1)+' bells. Petitions can fill shorter forecasts.':'';
  return {...order,capped,gain,detail:detail+warning,ok:order.ok&&!capped};
}
export function gearComparison(s,id,command,before=expeditionStats(s,id)){
  const copy={...s,age:{...s.age,gear:readGear(s.age.gear)}};
  if(!equip(copy,command))return null;
  const current=outfit(s),next=outfit(copy);
  const pattern=command==='stow'||command.startsWith('issue-');
  const standard=Object.hasOwn(standards,command);
  const previous=pattern?current.pattern:standard?current.standard:signature(s,relics[command][0]);
  const replaces=previous?(pattern?relics[previous][5]:standard?standards[previous].name:relics[previous][1]):'Empty slot';
  const after=expeditionStats(copy,id);
  const {gain,loss}=delta(before,after);
  const details=[],techniques=[];
  const covered=routeSupport(s,id);
  const packed=covered?[]:fieldSummary(s,id),changed=covered?[]:fieldSummary(copy,id);
  for(const a of changed){
    const prior=packed.find(p=>p.id===a.id);
    if(!prior)techniques.push('Gain “'+a.label+'” · '+a.detail);
    else if(prior.source!==a.source)techniques.push('Keep “'+a.label+'” via '+a.source+'.');
  }
  for(const a of packed)if(!changed.some(b=>b.id===a.id))techniques.push('Lose “'+a.label+'” · '+a.detail);
  const techniqueChanged=techniques.length>0;
  if(id==='exchange'&&(gain.length||loss.length)&&before['Possible timetables']===after['Possible timetables'])
    details.push('Same number of possible timetables · '+before['Possible timetables']+'/81.');
  if(pattern&&!connected(id)){
    const from=supportKey(previous),to=supportKey(next.pattern);
    if(from===to)details.push(from?'Same support · '+supportName(from):'Slot already empty.');
    else if(isAssignment(id)){
      const start=preview(s,id).support,end=preview(copy,id).support;
      for(const key of [from,to].filter(Boolean))details.push(supplies[key].name+' '+start[key]+' → '+end[key]+'/2');
    }else{
      details.push('Age II · '+(from?supportName(from):'Empty')+' → '+(to?supportName(to):'Empty'));
    }
  }
  let same='';
  if(!gain.length&&!loss.length){
    if(pattern&&!isAssignment(id)&&!connected(id))same='Patterns start in Age II.';
    else if(id==='gear'&&before['Heat tolerance']===3&&
      (pattern?supportKey(next.pattern)!==supportKey(previous)&&[supportKey(next.pattern),supportKey(previous)].includes('guards'):
      [command,previous].some(k=>['ward','lining','charm'].includes(k))))same='Heat tolerance stays at the cap of 3.';
    else if(id==='pass'&&['hook','anchor'].includes(command))same='Both give a free ice crossing per slope.';
    else same=techniqueChanged?'No change to opening stats.':'No change on this trip.';
  }
  if(isAssignment(id)){
    const {sponsor}=preview(s,id);
    if(sponsor&&same)details.push(sponsor.house+' · '+supportName(sponsor.choice)+' with either kit.');
    if(id==='gear'&&after['Heat tolerance']===3){
      const {support}=preview(copy,id);
      const protection=[support.guards&&support.guards+' guard support',next.standard==='ward'&&'Ward kit',next.lining&&'Copper lining',next.charm&&'Reed charm'].filter(Boolean);
      if(protection.length)details.push('Heat protection at cap · '+protection.join(' + ')+'.');
    }
  }
  return {replaces,gain,loss,same,details,techniques};
}
