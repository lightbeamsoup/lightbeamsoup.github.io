import {episodeTips} from './help-episodes.js?v=43';
import {riverTips} from './help-river.js?v=43';
import {industryTips} from './help-industry.js?v=43';
import {regionTips} from './help-region.js?v=43';
import {councilTips} from './help-council.js?v=43';
import {branchTips} from './help-branches.js?v=43';
import {townHelp} from './help-town.js?v=48';
import {benefits,preview} from './industry.js?v=46';
import {supplies} from './equipment.js';
import {masterTitle} from './mastery.js?v=50';
import {tools} from './field-sites.js?v=50';
import {trailNote} from './civic-trail.js?v=42';

// Only show counters in phases where they apply. For instance a return
// to the packing desk can leave the previous run's steam in memory.
function counters(id,s){
  if(s.stage==='travel'&&id.startsWith('job'))return 'Hearts '+s.health+' · Skill '+(s.cd?s.cd+' steps to recharge':'ready');
  switch(id){
    case 'seam':if(s.phase==='mine'&&Number.isFinite(s.oil)&&Number.isFinite(s.drills))return 'Oil '+Math.max(0,s.oil)+' · Braces '+s.drills+' · Soundings '+s.pings;break;
    case 'kiln':if(s.phase==='fight')return 'Hull '+s.f.hull+'/'+s.f.limit+' · Patches '+s.f.kits+' · Flash '+s.f.slow;break;
    case 'gear':
      if(s.phase==='fire')return 'Heat '+s.heat+' · Carbon '+s.carbon+' · Flux '+s.flux;
      if(s.phase==='fit')return 'Hoist pulls '+s.pulls;
      break;
    case 'pass':if(s.phase==='map')return 'Warmth '+s.hp+'/'+s.max+' · Parts '+s.parts;break;
    case 'trial':if(['drive','fork','stop'].includes(s.phase))return 'Steam '+s.steam+'/8 · Stops '+s.buffer+' · Spares '+s.spares+' · Sight '+s.sight;break;
    case 'convoy':if(['orders','skill','target'].includes(s.phase))return 'Steam '+s.steam+'/8 · Parts '+s.parts;break;
    case 'yard':case 'apprentice':return 'Parts '+s.parts+' · Cover '+s.cover+' · Maps '+s.maps;
  }
}

// Stock and equipment come from the saved expedition. Never run an action,
// obtain a new roll or reconstruct the party from today's town to show Help.
export function missionRows({id,state,ctx},scene={},suppliesFirst=false){
  const rows=[];
  const stock=counters(id,state);
  if(stock){
    rows.push(['In play',stock]);
  }else if(Array.isArray(scene.status)&&scene.status.length){
    rows.push(['At this step',scene.status.filter(Boolean).join(' · ')]);
  }
  const river=riverTips(id,state),industry=industryTips(id,state);
  const specific=[...river,...industry,...regionTips(id,state,ctx),...councilTips(id,state,ctx),...branchTips(id,state,ctx)];
  if((!specific.length||id.startsWith('c')&&!id.startsWith('copy'))&&episodeTips[id])rows.push(episodeTips[id]);
  // When a player taps a stock label, lead with what those counters mean.
  if(suppliesFirst&&works[id]){
    const supply=([term])=>/^(Parts|Cover|Maps|Planned reserves|Shift reserves|After bell)\b/.test(term);
    rows.push(...specific.filter(supply),...specific.filter(row=>!supply(row)));
  }else rows.push(...specific);
  if(benefits[id]&&ctx.support){
    const {parts=0,scouts=0,guards=0}=ctx.support;
    rows.push(['Packed at departure','Parts '+parts+' · Scouts '+scouts+' · Guards '+guards+'. These bonuses are already included. Gear adds its own effects. Resuming costs nothing.']);
  }
  if(ctx.fieldPlan&&(ctx.fieldPlan.load||Object.keys(ctx.fieldPlan.tools).length)){
    rows.push(['Field orders','Open Packed gear to see when you can act. Use one personal, pattern or crew technique, one ally technique and one major load if packed. Undo immediately to change your mind.']);
    const m=ctx.fieldPlan.master;
    if(m){
      const taught=ctx.fieldPlan.trained;
      const shared=ctx.captain?.ready&&ctx.captain.keys?.includes(taught)&&ctx.fieldPlan.tools[taught]!=='ally';
      rows.push(['Master’s lesson',masterTitle(m.founder,m.choice)+' · Only you can request this move. It spends your usual technique.'+
        (shared?' Your captain can spend the same charge on a taught technique.':'')]);
    }
  }
  rows.push(['Taking a break','Pause saves this step and returns you to town. Resume from Chapters with the same supplies. Open Hint when available for more direct help.']);
  return rows;
}

const works={
  yard:['Each Part can power pumps or add boiler heat.','Each scout adds 1 Map. Maps locate homes or extend the flood forecast.','Each guard adds 1 Cover against ash or floods. You can also spend Cover to insulate the boiler.'],
  apprentice:['Each Part repairs track or aligns a dial.','Each scout adds 1 Map. Maps can run a route for you. The trip still uses Cover.','Each guard adds 1 Cover. Stepping onto red rails costs 1 Cover.'],
  shift:['Add 1 Part each night to feed the press.','Each scout adds 1 Map per night. Maps extend the weather forecast without being used up.','Each guard adds 1 Cover per night. Cover cancels a shift hazard automatically.']
};
export function shipmentRows(s,id){
  const {support}=preview(s,id);
  const effects=works[id]||benefits[id];
  const rows=Object.entries(supplies).map(([key,item],i)=>{
    const price=preview(s,id,key);
    const charge=price.full?'Already at the limit.':price.cost?'One more costs '+price.cost+' '+price.stock+'.':'One more is free.';
    return [item.name+' · '+support[key]+'/2',effects[i].replace(/\.?$/,'.')+' '+charge];
  });
  return [
    ['Before you depart','Choosing a shipment starts the assignment and pays the listed cost once. Take none to start with the support already shown.'],
    ...rows,episodeTips[id],
    ['Major loads','Replace the small shipment with one special action. Check its price, then confirm. Use it from Packed gear at the right stage. Completed outings let you try it for free.'],
    ['What stays','A bell sponsor and shared pattern can pack free support. Two shipments of each kind fit. Gear bonuses apply separately. Gear and patterns stay yours.']
  ];
}

const trail={camp:'runCamp',cargo:'runCargo',threat:'runFight',relic:'runRelic'};
export function trailRows(r,suppliesFirst=false){
  const {kit}=r;
  const key=r.phase==='duty'?((kit.duty??kit.combat)===3?'runRelay':'runCrane'):trail[r.phase]||'run';
  const stock=[
    ['Stamina · '+r.stamina+'/4','Pay the cost shown for a haul or a move. Sentry hits can also drain stamina. Start each trail with 2, plus 1 each for a matching civic bonus and lunch. Rest can refill it.'],
    ['Cargo · '+r.load+'/3','Loads come home when you finish. Two chart a route, three earn a search tip. A clue takes no space. Save & close preserves the haul. Leave without cargo discards it.'],
    ['Clue · '+(r.find?'found':'open'),'Take one clue per trip, from a cache, a sentry core or another marked opportunity. A brass key gives access to a clue. You still have to collect it.'],
    ['Brass key · '+(r.clue?'held':'none'),'Opens a cache for free or exposes a core immediately on this trip. A prism lamp also does both.'],
    ['Shield · '+(r.shield?'ready':'none'),'Automatically absorbs one damaging sentry hit. A block that prevents all damage keeps the shield. Any spare protection expires after this trail.']
  ];
  if(r.phase==='threat'&&kit.combat){
    const warning={
      brace:'Counter takes 1 damage off a strike. Feint avoids the hit and exposes the core.',
      surge:'Surge hits for 3. Ground the coil to counter it. The price on the move includes any discount from your hook or training.',
      bite:'A Bite hits for 1. Parry it to expose the sentry and its core.',
      slam:'Slam hits for 2. Dodge avoids the hit. A shield blocks damage, but cannot pay for a dodge.',
      wind:'An exposed sentry cannot strike back this turn. Strike deals 1 extra damage.'
    };
    if(warning[r.intent])stock.unshift(['This turn',warning[r.intent]]);
    stock.push(['Guarded cargo','Defending in a fight reduces the prize from two loads to one unless you have the ratchet hook. A core opens at 2 health, when exposed or with a key or lamp.']);
  }
  if(tools[kit.tool])stock.push(tools[kit.tool]);
  if(kit.trailAid)stock.push([r.orders.includes('assist')?'Town help · used':'Town help · once',trailNote(kit.trailAid)]);
  if(kit.passage)stock.push([r.orders.includes('passage')?'Passage · used':'Passage · once','Gain one load instead of resolving a cache or sentry. You need room and must choose before fighting.']);
  return suppliesFirst?[...stock,...townHelp[key]]:[...townHelp[key],...stock];
}
