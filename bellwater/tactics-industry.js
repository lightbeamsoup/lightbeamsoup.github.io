// One source for the workshop brief and the commands shown when the crew
// can act. The log wrapper owns loadout checks, expenditure and rewinding.
import {oreGrid,visible,reaches,countStars,clear} from './iron-seam.js?v=46';
import {stable,jet} from './iron-kiln.js?v=40';
import {charges,blend,wheels,nextCog,advance} from './iron-gear.js?v=27';
import {households,heatCost} from './works-yard.js?v=46';
import {tiles,lessons,exits,path,act as routeStep} from './works-apprentice.js?v=46';
import {nights,act as runShift,counts,workload,schedule} from './works-shift.js?v=46';
import {areas,cell,reveal} from './highrail-pass.js?v=46';
import {incoming,forecast,open,cars} from './highrail-convoy.js?v=38';
import {orders,available} from './exchange.js?v=46';
import {grades,predict,commands} from './highrail-trial.js?v=46';

const move=(id,phase,label,detail,ready,play)=>({brief:{id,phase,label,detail},ready,play});
const parts='load-parts',scouts='load-scouts',guards='load-guards';
const unique=(a,b)=>[...new Set([...a,...b])];
const cells=(map,types)=>[...map].flatMap((t,i)=>types.includes(t)?[i]:[]);
const mine=s=>s.phase==='mine'&&!s.surveying;
const uncover=types=>s=>mine(s)&&cells(oreGrid(s),types).some(i=>!visible(s,i));
const survey=types=>s=>{s.seen=unique(s.seen,cells(oreGrid(s),types))};
function cut(s,list){
  s.dug=unique(s.dug,list);
  s.seen=unique(s.seen,reaches(s));
  s.mark=null;
}
const gas=s=>reaches(s).filter(n=>oreGrid(s)[n]==='!'&&visible(s,n));
const seam=[
  move(parts,'Gallery','Break in from the exit','Open a second digging front at the red door before taking the third sample.',
    s=>mine(s)&&countStars(s)<3&&!s.dug.includes(oreGrid(s).indexOf('E')),
    s=>{cut(s,[oreGrid(s).indexOf('E')]);return 'The crew props open the red door. Dig from either end.'}),
  move(scouts,'Gallery','Trace the chalk marks','Reveal every gas pocket and the journal on this floor. Dig to collect it.',
    uncover('!s'),survey('!s')),
  move(guards,'Gallery','Send in lamp bearers','Empty tunnel cuts on this floor cost no oil. Gas, samples and other finds still cost light.',
    s=>mine(s)&&!clear(s)&&cells(oreGrid(s),'.').some(n=>!s.dug.includes(n)),s=>{s.escort=s.level}),
  move('charm','Low oil','Render a spare brace','At 5 oil or less, trade a brace for 4 fresh oil. Gas will have less protection.',
    s=>mine(s)&&!clear(s)&&s.oil<=5&&s.drills>0,s=>{s.drills--;s.oil=Math.max(0,s.oil)+4}),
  move('anchor','Gallery','Pull the split roof','Spend one brace to open every visible gas pocket on the current digging edge. No oil cost.',
    s=>mine(s)&&s.drills>0&&gas(s).length,s=>{s.drills--;cut(s,gas(s))}),
  move('lining','Gallery','Vent the nearest pocket','Open one visible gas pocket on the digging edge without a brace or oil.',
    s=>mine(s)&&gas(s).length,s=>{cut(s,gas(s).slice(0,1))}),
  move('seal','Gallery','Read the stores ledger','Reveal this floor’s oil jar and journal. Both still need to be reached.',
    uncover('+s'),survey('+s')),
  move('lantern','Gallery','Catch the glint','Reveal all crystals on one floor. Leave the rest of the rock dark.',
    uncover('*'),survey('*'))
];

const fight=s=>s.phase==='fight'&&!s.book&&s.f.hull>0&&!stable(s);
const due=s=>s.f.wait.findIndex((n,i)=>n===1&&s.f.hp[i]>0);
const kiln=[
  move(parts,'Boats or wheels','Fit a capstan','Add 1 to every haul for the rest of this deck. Guarded wheels still need clearing.',
    s=>fight(s)&&s.f.left.some(n=>n>s.f.pull),s=>{s.f.pull++;return 'Each pull now takes '+s.f.pull+' marks on this deck.'}),
  move(scouts,'Battle','Sound a false bell','Bring all living machines to the latest attack time. More room now, a single heavy volley later.',
    s=>fight(s)&&new Set(s.f.wait.filter((_,i)=>s.f.hp[i])).size>1,
    s=>{const f=s.f,t=Math.max(...f.wait.filter((_,i)=>f.hp[i]));f.wait=f.wait.map((n,i)=>f.hp[i]?t:n);return 'Volley in '+t+' beats. Reflect ordinary hits and watch the jet.'}),
  move(guards,'Boats','Launch a relief skiff','Take one mark off every boat still two or more marks from safety. Finish the rescue by hand.',
    s=>fight(s)&&s.round===0&&s.f.left.some(n=>n>1),s=>{s.f.left=s.f.left.map(n=>n>1?n-1:n)}),
  move('charm','Battle','Patch under way','Use one patch to mend the hull without advancing the beat.',
    s=>fight(s)&&s.f.kits>0&&s.f.hull<s.f.limit,s=>{const f=s.f;f.kits--;f.hull=Math.min(f.limit,f.hull+f.heal)}),
  move('anchor','Incoming hit','Pin a vane','Hold the leftmost attacker due now for three more beats. Other lanes keep firing.',
    s=>fight(s)&&due(s)>=0,s=>{const i=due(s);s.f.wait[i]+=3;return 'Lane '+(i+1)+' held. Four beats until it strikes.'}),
  move('lining','Steam jet','Sheath the nozzle','Turn the next charged jet into a normal hit you can reflect. Save Flash but forgo a vent.',
    s=>fight(s)&&jet(s,2),s=>{s.f.jet=false}),
  move('lantern','Valves','Light a second inlet','Start water at the lower right as well. Each color spreads from both ends.',
    s=>s.phase==='water'&&s.wet.length<20&&!s.wet.includes(23),s=>{s.wet=[...s.wet,23];s.mark=null}),
  move('seal','Battle','Trade a patch','Swap one spare patch for a Flash that delays the machines.',
    s=>fight(s)&&s.f.kits>0&&s.f.hp.some(Boolean),s=>{s.f.kits--;s.f.slow++})
];

const firing=s=>s.phase==='fire'&&s.bars.length<4;
const fitting=s=>s.phase==='fit'&&s.angles.some(Boolean);
function switchBar(s){
  const stock=charges[s.batch].stock,i=s.bars.at(-1),j=i^1;
  return {bars:[...s.bars.slice(0,-1),j],heat:s.heat-stock[i][0]+stock[j][0],carbon:s.carbon-stock[i][1]+stock[j][1]};
}
function betterBar(s){
  if(s.phase!=='fire'||!s.bars.length)return false;
  const next=switchBar(s);
  return next.heat>=1-s.buffer&&next.heat<=9+s.buffer&&blend({...s,...next}).cost<blend(s).cost;
}
function isolate(s,last){
  const i=last?s.angles.findLastIndex(Boolean):s.angles.findIndex(Boolean);
  s.angles=s.angles.map((a,j)=>i===j?0:a);s.mark=null;
  return 'Pointer '+(i+1)+' stands upright. The gears mesh again.';
}
const gear=[
  move(parts,'Millrace','Slip the last clutch','Align the rightmost off-center pointer alone while at least two are out.',
    s=>fitting(s)&&s.angles.filter(Boolean).length>1,s=>isolate(s,true)),
  move(scouts,'Furnace','Test the trolleys','Find every next bar that keeps an exact blend possible. Read column and row before pouring.',
    s=>firing(s)&&blend(s).cost===0,s=>{
      const stock=charges[s.batch].stock;
      const good=stock.flatMap(([h,c],i)=>{
        const heat=s.heat+h;
        if(s.bars.some(n=>(n>>1)===(i>>1))||heat<1-s.buffer||heat>9+s.buffer)return [];
        return blend(s,[...s.bars,i],heat,s.carbon+c).cost?[]:[(1+(i>>1))+(i%2?' lower':' upper')];
      });
      return 'Exact next bars · '+good.join(', ')+'.';
    }),
  move(guards,'Furnace','Station a cooling crew','Extend both safe heat limits by 2 for this pour. The targets stay the same.',
    firing,s=>{s.buffer+=2;return 'This ladle is safe from '+(1-s.buffer)+' to '+(9+s.buffer)+' heat.'}),
  move('anchor','Millrace','Lift the first axle','Trade 1 hoist pull to align the leftmost off-center pointer alone while two or more are out.',
    s=>fitting(s)&&s.pulls&&s.angles.filter(Boolean).length>1,s=>{s.pulls--;return isolate(s,false)}),
  move('hook','Millrace','Recover a loose sling','Trade 1 leftover flux for 2 hoist pulls.',
    s=>fitting(s)&&s.flux>0,s=>{s.flux--;s.pulls+=2}),
  move('lining','Furnace','Wrap a hot ladle','If a bar would cross a heat limit, widen the safe range by 1 on both sides for this pour.',
    s=>firing(s)&&charges[s.batch].stock.some(([h],i)=>!s.bars.some(n=>(n>>1)===(i>>1))&&(s.heat+h<1-s.buffer||s.heat+h>9+s.buffer)),
    s=>{s.buffer++}),
  move('gauge','Furnace','Correct a misfeed','Replace the last bar with the other bar on its trolley when this reduces minimum flux.',
    betterBar,s=>{Object.assign(s,switchBar(s));s.mark=null;return 'Bar replaced. Heat '+s.heat+' · Carbon '+s.carbon+'.'}),
  move('lantern','Millrace','Trace the chain','Read up to three turns ahead. Wheel 1 is on the left.',
    fitting,s=>{
      const turns=[],copy={...s};
      while(turns.length<3&&fitting(copy)){
        const i=nextCog(copy);turns.push(i+1);copy.angles=advance(wheels[s.wheel],i,copy.angles);
      }
      return 'Quarter turns, from the left · '+turns.join(' → ')+'.';
    })
];

const homes=Object.keys(households).map(Number);
const flood=s=>s.phase==='alarm'||s.phase==='rush'&&!s.saved.length;
const yard=[
  move(parts,'Flood','Set a running pump','Reduce archive rises by 1 every wave. Keeps running in the optional annex.',
    flood,s=>{s.sump=true}),
  move(scouts,'Walk','Build ash walkways','Cross all remaining ash lots without spending cover. Save it for the flood or opening.',
    s=>s.phase==='walk'&&[2,6,11,14].some(n=>!s.seen.includes(n)),s=>{s.walkways=true}),
  move(guards,'Flood','Call relief volunteers','Catch the first overflow of each rescue, before spending cover. Also protects the annex.',
    flood,s=>{s.volunteers=true}),
  move('lantern','Walk','Follow window lights','Light shortcuts to every unvisited household. Pick which doorstep to visit next.',
    s=>s.phase==='walk'&&homes.some(i=>!s.known.includes(i)&&!s.found.includes(i)),
    s=>{s.known=homes.slice();return 'All the doors are lit. Tap any unvisited home.'}),
  move('anchor','Flood','Drop the counterweight','Spend 1 cover to drain the fullest cellar by 3 before the next wave.',
    s=>s.phase==='rush'&&s.cover>0&&Math.max(...s.water)>=3,s=>{
      const i=s.water.indexOf(Math.max(...s.water));
      s.cover--;s.water=s.water.map((x,j)=>i===j?x-3:x);
    }),
  move('hook','Flood','Catch a drifting crate','Recover one lost crate before the last wave at a cost of 1 part.',
    s=>s.phase==='rush'&&s.lost&&s.parts,s=>{s.parts--;s.lost--}),
  move('seal','Opening','Send word ahead','Move the current delivery to the end of the list. No heat restored or spent.',
    s=>s.phase==='open'&&s.turn+1<s.jobs.length,s=>{
      s.jobs.push(...s.jobs.splice(s.turn,1));
      return 'The next call needs '+heatCost(s,s.jobs[s.turn])+' heat. The old call waits at the end.';
    }),
  move('lining','Opening','Reclaim escaping steam','Trade 1 cover for 2 heat when the current delivery falls short. No turn spent.',
    s=>s.phase==='open'&&s.cover&&s.heat<heatCost(s,s.jobs[s.turn]),s=>{s.cover--;s.heat+=2})
];

// For the card detour, search the same reachable states as Jo’s ordinary
// trip. Stop at one unclaimed card only if the remaining run is still legal.
function cardTrail(s){
  const map=tiles(s),queue=[{pos:s.pos,goal:s.goal,cover:s.cover,steps:[]}],seen=new Set();
  for(const here of queue){
    const {pos,goal,cover,steps}=here,key=[pos,goal,cover].join();
    if(seen.has(key)||goal===4)continue;
    seen.add(key);
    if(map[pos]==='o'&&!s.stars.includes(pos)&&path({...s,pos,goal,cover}))return steps;
    for(const n of exits(s,pos,cover)){
      queue.push({pos:n,goal:goal+Number(map[n]==='ABCE'[goal]),cover:cover-Number(map[n]==='!'),steps:[...steps,n]});
    }
  }
}
const offset=s=>s.dials.map((x,i)=>lessons[s.lesson].target[i]-x);
const tuning=s=>s.phase==='dial'&&offset(s).some(Boolean);
function trim(s,axes){
  const diff=offset(s);
  s.dials=s.dials.map((x,i)=>axes.includes(i)?x+Math.sign(diff[i]):x);
  s.suggest=null;
  return 'Steam, pace, draw · '+s.dials.join(' / ')+'.';
}
const apprentice=[
  move(parts,'Broken rail','Fit a split sleeper','Reopen Jo’s blocked line without using a repair part. Choose the rest of her route.',
    s=>s.phase==='closure',s=>{s.block=-1;s.phase='route'}),
  move(scouts,'Tram route','Run a card detour','Drive to the nearest reachable missing card with a way home. Spend cover for any red rails crossed.',
    s=>s.phase==='route'&&s.stars.length<2&&cardTrail(s)?.length,s=>{
      const before=s.cover;
      for(const n of cardTrail(s))routeStep(s,'go'+n);
      return 'Pattern card · '+s.stars.length+'/2. Detour used '+(before-s.cover)+' cover.';
    }),
  move(guards,'Tram route','Post a crossing guard','Make every red rail safe this lesson. Both Fen and Jo can cross without cover.',
    s=>s.phase==='route'&&tiles(s).includes('!'),s=>{s.insulation=s.lesson}),
  move('hook','Tram route','Reach across the track','Lift one adjacent card from its square without moving the shuttle.',
    s=>s.phase==='route'&&exits(s).some(i=>tiles(s)[i]==='o'&&!s.stars.includes(i)),
    s=>{s.stars.push(exits(s).find(i=>tiles(s)[i]==='o'&&!s.stars.includes(i)));return 'Card clipped to the shuttle · '+s.stars.length+'/2.'}),
  move('seal','Handoff','Send the post back','Spend 1 map to collect the last missing card after Fen or Jo returns with one.',
    s=>['recorded','complete'].includes(s.phase)&&s.stars.length===1&&s.maps>0,
    s=>{s.maps--;s.stars=cells(tiles(s),'o');return 'The post brings the other card. Both are safe.'}),
  move('gauge','Machine','Trim the dials','Nudge each needle 1 toward its mark. No part used.',
    tuning,s=>trim(s,[0,1,2])),
  move('charm','Machine','Steady Jo’s hand','Nudge pace and draw 1 toward their marks while keeping steam fixed.',
    s=>tuning(s)&&offset(s).slice(1).some(Boolean),s=>trim(s,[1,2])),
  move('anchor','Broken rail','Brace the rail','Spend 1 cover instead of a part to reopen the track for Jo.',
    s=>s.phase==='closure'&&s.cover,s=>{s.cover--;s.block=-1;s.phase='route'})
];

const atWork=s=>s.phase==='rota'||s.phase==='send';
const bell=s=>(s.wire||nights[s.night].order)[s.turn];
const shift=[
  move(parts,'On shift','Fit a precision die','Press runs use 1 part instead of 2 tonight. Recovered heat adds a ward favor on even bells if the press runs.',
    atWork,s=>{s.die=true}),
  move(scouts,'Night desk','Reverse the timetable','Reverse tonight’s timetable. Replace the first ash wind with a fair day and reveal all bells.',
    s=>['desk','forecast','strategy'].includes(s.phase),s=>{
      s.wire=nights[s.night].order.slice().reverse();
      s.wire[s.wire.indexOf('grit')]='feast';
      s.phase='forecast';
    }),
  move(guards,'On shift','Staff the vacant post','The cook serves the ward for 1 favor and covers the empty post this bell. Press limits still apply.',
    atWork,s=>{s.reliefAt=s.turn}),
  move('lining','On shift','Shield this bell','Ignore the approaching ash, frost, mud or extra press wear. Keep your cover.',
    s=>atWork(s)&&['grit','mud','ice','crowd'].includes(bell(s)),s=>{s.insulatedAt=s.turn}),
  move('lantern','On shift','Read ahead to dawn','Preview the final rail, ward and wear totals if the crew runs every remaining bell.',
    atWork,s=>{const copy=structuredClone(s);runShift(copy,'auto');return 'Crew projection · '+counts(copy)+'.'}),
  move('seal','On shift','Reroute a carriage','Trade 1 rail kit for 2 ward favors before the next bell.',
    s=>atWork(s)&&s.load[0]>0&&s.load[1]<workload(s)[1],s=>{s.load[0]--;s.load[1]+=2}),
  move('anchor','On shift','Haul an extra kit','Trade 1 ward favor for 2 rail kits before the next bell.',
    s=>atWork(s)&&s.load[1]>0&&s.load[0]<workload(s)[0],s=>{s.load[0]+=2;s.load[1]--}),
  move('gauge','Coached bell','Recenter the drive','Spend 1 part to remove 3 wear before assigning workers.',
    s=>s.phase==='rota'&&s.wear>=2&&s.parts,s=>{s.parts--;s.wear=Math.max(0,s.wear-3)}),
  move('reed','On shift','Fire the reserve press','Spend 1 part and add 2 wear for 2 rail kits. Do this before the bell rings.',
    s=>atWork(s)&&s.parts&&s.wear<5&&s.load[0]<workload(s)[0],s=>{s.parts--;s.wear+=2;s.load[0]+=2})
];

const hiking=s=>s.phase==='map';
const terrain=(s,types)=>cells(areas[s.area].map.join(''),types);
const unbridged=(s,types)=>terrain(s,types).filter(i=>!s.cleared.includes(i));
function bridge(s,types){
  const clear=terrain(s,types);
  s.cleared=unique(s.cleared,clear);
  s.seen=unique(s.seen,clear);
}
function crossTo(s,token){
  s.at=terrain(s,token)[0];s.steps++;s.visits.push(s.at);reveal(s);
}
const pass=[
  move(parts,'Slope','Lay a bridge train','Bridge all gaps on this slope for free. Save carried parts for the next climb.',
    s=>hiking(s)&&unbridged(s,'!').length,s=>bridge(s,'!')),
  move(scouts,'Slope','Send up a kite','Lift all fog and flag a free ice crossing on this slope. Visit bearings and tracks in person.',
    s=>hiking(s)&&(s.seen.length<28||unbridged(s,'~').length>s.ice),
    s=>{s.seen=Array.from({length:28},(_,i)=>i);s.ice++}),
  move(guards,'Slope','Pitch a warming tent','Return to full warmth where you stand at the cost of one step. Vents change phase.',
    s=>hiking(s)&&s.hp<s.max,s=>{s.hp=s.max;s.steps++}),
  move('charm','Slope','Brew a warming draught','Recover up to 3 warmth without taking a step. Vents stay as they are.',
    s=>hiking(s)&&s.hp<s.max,s=>{s.hp=Math.min(s.max,s.hp+3)}),
  move('hook','Slope','Swing to the refuge','Reach an unused refuge in one step, consuming its fire. Restore warmth and reveal nearby terrain.',
    s=>hiking(s)&&unbridged(s,'+').length,
    s=>{crossTo(s,'+');s.cleared.push(s.at);s.hp=s.max}),
  move('seal','After two flags','Ride the post sled','Travel to the railhead in one step. You may still return to the trail before advancing.',
    s=>hiking(s)&&s.fixes.length>=2&&cell(s,s.at)!=='G',s=>{crossTo(s,'G');s.phase='gate'}),
  move('reed','Slope','Thaw the crossing','Use 1 part to melt all ice on this slope. Save warmth for vents and gaps.',
    s=>hiking(s)&&s.parts>0&&unbridged(s,'~').length>s.ice,s=>{s.parts--;bridge(s,'~')}),
  move('lining','Vents','Cap the steam vents','Seal every vent on this slope. Cross on either beat.',
    s=>hiking(s)&&unbridged(s,'v').length,s=>bridge(s,'v')),
  move('anchor','Slope','Belay the nearest gap','Bridge one visible gap before crossing. Save a spare or 3 warmth.',
    s=>hiking(s)&&unbridged(s,'!').some(i=>s.seen.includes(i)),
    s=>{
      const dist=i=>Math.abs(i%7-s.at%7)+Math.abs(Math.floor(i/7)-Math.floor(s.at/7));
      const gaps=unbridged(s,'!').filter(i=>s.seen.includes(i));
      s.cleared.push(gaps.sort((i,j)=>dist(i)-dist(j))[0]);
    })
];

const onDeck=s=>s.phase==='orders';
const target=(s,i)=>s.foes[i]&&(open(s)||i!==1);
const biggest=values=>values.indexOf(Math.max(...values));
const blows=s=>s.foes.map((_,i)=>target(s,i)?forecast(s,i).power:0);
const exposed=s=>incoming(s).map((n,i)=>Math.max(0,n-s.guard[i]));
const cap=s=>s.max+3*s.safety;
const convoy=[
  move(parts,'On deck','Fit a running repair','Refit the weakest damaged car to full hull. Leave steam and both crew orders untouched.',
    s=>onDeck(s)&&s.hull.some(n=>n<cap(s)),
    s=>{const i=s.hull.indexOf(Math.min(...s.hull));s.hull[i]=cap(s);return cars[i]+' repaired to '+cap(s)+' hull.'}),
  move(scouts,'On deck','Signal weak points','Mark every reachable unmarked foe for one hit. Marked foes lose brace and 1 attack, and take 3 extra damage.',
    s=>onDeck(s)&&s.mark.some((n,i)=>!n&&target(s,i)),
    s=>{s.mark=s.mark.map((n,i)=>!n&&target(s,i)?1:n)}),
  move(guards,'On deck','Guard the exposed car','Block the largest unguarded total on one car this turn, including wind. Later changes to attacks can still hurt.',
    s=>onDeck(s)&&exposed(s).some(Boolean),s=>{
      const hits=exposed(s),i=biggest(hits);s.guard[i]+=hits[i];
      return cars[i]+' · +'+hits[i]+' guard this turn.';
    }),
  move('hook','On deck','Snag the strongest foe','Stop the strongest reachable attacker this turn, even through a brace. No damage dealt.',
    s=>onDeck(s)&&blows(s).some(Boolean),s=>{const i=biggest(blows(s));s.stun[i]=true;return 'Lane '+(i+1)+' held for this turn.'}),
  move('charm','On deck','Salvage a spare','Spend 2 steam to turn scrap into a spare for Tess’s repairs.',
    s=>onDeck(s)&&s.steam>=2,s=>{s.steam-=2;s.parts++}),
  move('gauge','Crank cooling','Reset the crank','Spend 1 steam to let Tess crank again this turn.',
    s=>onDeck(s)&&!s.legacy&&s.steam>0&&!s.crew.includes(2)&&s.lastCrank===s.round-1,
    s=>{s.steam--;s.lastCrank=-1}),
  move('reed','On deck','Flash the firebox','Consume 1 spare for 3 steam while the gauge is at 5 or less.',
    s=>onDeck(s)&&s.parts>0&&s.steam<=5,s=>{s.parts--;s.steam+=3}),
  move('lining','On deck','Brace all three cars','Spend 1 spare to add 4 guard to every car this turn.',
    s=>onDeck(s)&&s.parts>0&&exposed(s).some(Boolean),s=>{s.parts--;s.guard=s.guard.map(n=>n+4)}),
  move('anchor','On the incline','Tension the cable','Spend 2 steam for 2 lift before issuing orders. Leave the last push to the crew.',
    s=>onDeck(s)&&s.leg===2&&s.steam>=2&&s.lift<8,s=>{s.steam-=2;s.lift+=2})
];

const driving=s=>s.phase==='drive';
const slope=s=>grades(s)[s.section];
const trimSpeed=s=>{
  const [g,lo,hi]=slope(s),v=s.speed+g;
  return v<lo&&s.speed<7?1:v>hi&&s.speed>0?-1:0;
};
const trial=[
  move(parts,'On a grade','Build a level trestle','Level this section before choosing a control. The speed limits stay the same.',
    s=>driving(s)&&slope(s)[0]!==0,s=>{s.trestle={run:s.run,section:s.section}}),
  move(scouts,'Trial run','Mark the whole grade','Reveal this run’s full chart. Coasting now recovers 2 steam instead of 1, up to 8.',
    driving,s=>{s.sight=grades(s).length;s.charted=true}),
  move(guards,'At the fork','Escort the siding','Serve the siding and gain its spare. The guards take the slow road so your train can take the fast approach. No extra steam.',
    s=>s.phase==='fork',s=>{s.escorted=true;s.branch='spur';s.phase='drive';s.spares++}),
  move('gauge','Trial run','Feather the valve','When coasting would miss, shift speed by 1 toward the safe range before choosing a control.',
    s=>driving(s)&&trimSpeed(s),s=>{s.speed+=trimSpeed(s);return 'Speed adjusted to '+s.speed+'. Choose a control.'}),
  move('lining','Trial run','Fit a brake shoe','Turn 1 spare into a safety stop now. Keep the train moving if you miss a limit.',
    s=>driving(s)&&s.spares,s=>{s.spares--;s.buffer++}),
  move('reed','Trial run','Fire a second boiler','Trade 1 safety stop for 3 steam at 5 steam or less.',
    s=>driving(s)&&s.buffer&&s.steam<=5,s=>{s.buffer--;s.steam+=3}),
  move('lantern','At the fork','Read both approaches','Preview safe first controls for the main line and the siding before taking either route.',
    s=>s.phase==='fork',s=>{
      function safe(branch){
        const copy={...s,branch,steam:s.steam+(branch==='fast'?2:0)};
        return commands.filter(cmd=>(cmd!=='steam'||copy.steam)&&predict(copy,cmd).safe).join(' or ')||'no safe control';
      }
      return 'Siding · '+safe('spur')+'. Main line · '+safe('fast')+'.';
    }),
  move('anchor','Downhill','Drag the brake','Lower speed by 2 before choosing a control on a downhill that would outrun the limit.',
    s=>driving(s)&&s.speed>=2&&slope(s)[0]>0&&trimSpeed(s)<0,s=>{s.speed-=2})
];

const ticket=s=>orders[s.day][s.selected][0];
const paid=s=>s.phase==='review'&&!(s.partner===s.selected&&s.pass);
function parallel(id,phase,label,detail,when){
  return move(id,phase,label,detail,s=>s.phase==='review'&&available(s,s.selected)&&when(s),
    s=>{s.parallel=s.day;return 'A second crew runs the local train today. Confirm a bid to serve both.'});
}
function fareSwap(id,from,to,label,detail){
  return move(id,'Paid bid',label,detail,s=>paid(s)&&ticket(s)===to&&s.stock[from]>0,
    s=>{s.stock[from]--;s.stock[to]++;return 'Fare exchanged. Confirm the bid or save the new supply for later.'});
}
const exchange=[
  parallel(parts,'Parts bid','Couple a local coach','On a parts bid, arrange today’s local trip alongside a foreign service. Pay the usual fare.',
    s=>ticket(s)==='parts'),
  parallel(scouts,'Scouting bid','Open the post road','On a scout bid, send a second crew to cover the local trip too. Pay the usual fare.',
    s=>ticket(s)==='scouts'),
  parallel(guards,'Guard bid','Escort the local train','On a guard bid, cover today’s local trip as well as a partner’s request. Pay the usual fare.',
    s=>ticket(s)==='guards'),
  move('seal','Partner bid','Present a return ticket','After using the first free trip, renew your partner’s waiver for one more trip to their town.',
    s=>s.phase==='review'&&s.partner===s.selected&&!s.pass,s=>{s.pass=true}),
  fareSwap('gauge','scouts','parts','Sell a survey','On a paid parts bid, turn 1 scout into a part. The exchange stands if you change your mind.'),
  fareSwap('charm','parts','guards','Outfit an escort','On a paid guard bid, trade 1 part for a guard. Keep the guard if you switch bids.'),
  fareSwap('lantern','guards','scouts','Light the post road','On a paid scout bid, reassign 1 guard as a scout. Keep the scout if you switch bids.'),
  fareSwap('hook','guards','parts','Recover an axle','On a paid parts bid, send 1 guard for a spare part. Keep the part if you switch bids.')
];

const assignments={seam,kiln,gear,yard,apprentice,shift,pass,convoy,trial,exchange};
export function industryBrief(id){
  return Object.hasOwn(assignments,id)?assignments[id].map(({brief})=>({...brief})):[];
}
export function industryMoves(id,s){
  if(!s||s.done||!Object.hasOwn(assignments,id))return [];
  return assignments[id].filter(m=>m.ready(s)).map(({brief,play})=>({
    ...brief,apply(){
      const text=play(s)||brief.detail;
      if(id==='kiln')s.mark=null;
      if(id==='shift'&&s.phase==='send')s.rota=schedule(s);
      if('notice' in s)s.notice=text;
      else if('line' in s)s.line=text;
      else if('note' in s)s.note=text;
      return text;
    }
  }));
}
