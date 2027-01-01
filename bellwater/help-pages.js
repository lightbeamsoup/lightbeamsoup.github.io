import {skyHelp} from './sky-ui.js?v=57';
import {reserves} from './fabrication.js?v=55';
import {guildHelp} from './help-guild.js?v=57';
import {townHelp} from './help-town.js?v=55';
import {missionRows,shipmentRows,trailRows} from './mission-help.js?v=56';
import {extraHelp} from './help-extras.js?v=55';

const menus={
  ...guildHelp,...townHelp,
  bonusReview:[
    ['Compare the offers','Read each option before adopting it. If votes are shown, ✓ means support and × means opposition. The vote count decides whether a motion can pass.'],
    ['Look ahead by choice','Open exact effects to see numbers, overlaps and future benefits. Already supported means another source covers that job.'],
    ['Before you sign','Only the confirmation commits a change. Back lets you reconsider. Treat a permanent decision as final unless the town offers a hearing.']
  ],
  shiftComparison:[
    ['Read one hour','Compare what comes in, what is spent and what fits in storage. A full store or a shortage can change the next hour.'],
    ['Check the cost','Immediate building costs are separate from recurring consumption. The forecast uses current stores and orders.'],
    ['Decide','Review the selected option and its alternatives. Close the comparison to keep things as they are.']
  ],
  industryPreview:[
    ['What will stay','Compare the first report each path would leave behind. Read the optional details to see mechanical effects before you sign.'],
    ['Reconsider','Back out to keep working. Replaying a signed assignment normally keeps the first result.']
  ],
  chapterExit:[
    ['Before moving on','Read which optional tasks still belong to this step. Stay to attempt them on this run, or continue with the result shown.'],
    ['After signing','Replays let you try a different path. They keep your first rewards and permanent choices unless the game explicitly offers another opportunity.']
  ],
  pavilion:[
    ['Follow a bell','Choose a bell to check the work leading to it, see who is sponsoring you or open the next dedication.'],
    ['Keep the town','A dedication is a permanent choice. It carries benefits into later work and leaves your maps, gear and completed projects in place.'],
    ['See it at work','Compare the offers before ringing. For a shipment bonus, check Support already packed when you open the next eligible assignment.']
  ],
  'folio-Guild records':[
    ['Find an old outing','Select an age, open a project and tap a title to read its first report. Resume keeps your saved kit. Replay starts practice.'],
    ['Keep your history','Practice keeps your recorded decisions. Check the listing for exceptions such as an unearned celebration.']
  ],
  'folio-Guild assignments · Age I':[
    ['Choose a crossing','Look through the assignments for each guild member. Two crossings make up a job. Read what the crew learned on each completed trip.'],
    ['Bring something back','The first completion earns personal equipment and training. Practice keeps the original reward. Gear shows the item and the pattern it can teach.']
  ],
  'folio-Reclamation Guild · Training':[
    ['Choose a founder','Look for available training and check how the two specialties change that person’s abilities. Check how the selection applies before confirming.'],
    ['Find more practice','Open the Guildhall for recruits, crew seats and practice. Use Activities → Training to find fieldwork for a particular person.']
  ],
  'folio-Field notes':[
    ['Get a hint','This page can suggest a next move. Closing it returns to the puzzle without spending anything. Selecting a named point can perform that action.'],
    ['Check your supplies','Return to the puzzle and tap Help for its current rules and equipment. A cost listed on an action applies when you take it.']
  ],
  'folio-Reclamation Guild · Equipment':[
    ['Fit the next job','Choose a destination to compare the current kit with a proposed change. A crew standard helps the whole group. A signature belongs to one person.'],
    ['Teach a pattern','Copying keeps the original item. One learned pattern at a time can supply new assignments. A stored signature can still be copied.'],
    ['When it applies','Swap owned equipment freely. An outing in progress keeps its departure kit. Wisp and Atlas field tools have their own slot.']
  ],
  cart:[
    ['Major loads','A workshop load adds one action. Tap the selected price again to leave it behind. Spending raw goods keeps 4 timber, 3 flour or 2 ore in reserve.'],
    ['Load the cart','Where offered, pick one load and check what it does for this mission. A free choice works even with empty stores. A paid load must leave a reserve of 3 flour, 2 timber or 2 ore for each material it uses.'],
    ['What gets spent','Depart confirms your kit and any quoted cost. Practice is free. A restart keeps this load without charging for it again.'],
    ['Equipment','The crew keeps personal gear after the trip. Local supplies belong to this mission. Tap Help during play for each use and refill.']
  ],
  ridgePack:[
    ['Energy · 3 per leg','Scree costs 1 energy and high water costs 2. A hearth restores up to 2.'],
    ['Rope · 1 per leg','Moving one lane is free. Jumping two lanes uses a rope unless the sail covers it. A rope can also pay for a decoy.'],
    ['Light · 1 per leg','Spend a light to signal or change the tide. The lamp and river service share the same extra light.'],
    ['Choose a field tool','Equipment and route bonuses add to these starting amounts. Equipping a tool changes future departures. All trails have a free start. Only a confirmed major load on a new survey costs supplies.']
  ],
  regionalDecision:[
    ['Review the order','Check the immediate result and any optional work you would leave. Open the details for later effects if you want to read ahead.'],
    ['Give the order','Confirm to take this action or close the preview to keep planning. A first signed report carries its decisions into future journeys.']
  ]
};
const chapters=[
  ['Pick a chapter','Follow the next story action or resume a saved trip. Open Earlier work for optional first visits and Chapter list for progress and upcoming milestones.'],
  ['Check optional work','Extra tasks can close when you leave their step. Read a departure warning before moving on. The replay archive holds earlier outings.'],
  ['Track lasting choices','Bells shows which dedications you’ve made. Check Gear before leaving on a fresh expedition.']
];
menus['folio-Age I · Rediscovery']=menus['folio-Bellwater · Campaign']=chapters;

const routes=[
  ['Council work','Review what each neighbor needs. A confirmed standing order covers up to three returns. A first signed regional report can run one order. Send one now uses one immediately. Cancel to stop future shipments.'],
  ['Brass works','Check the report or prerequisite for each stop. Your first decisions shape the tools and help on later visits.'],
  ['The school','Choose an available lesson and see who can teach it. The first report carries the lesson forward. Practice keeps that record.'],
  ['Ridge surveys','Take a numbered survey to progress. Free play offers another short trail. Gear is packed at departure, and each leg refills its own supplies.']
];
function regionalRows(key){
  if(key==='routes-optional')return [
    ['Open more outings','If there’s more to unlock, follow the listed main outings in order. You can pause any of them. There’s no time limit.'],
    ['Play now','The replay archive keeps your first choices. Wisp’s high trails offer new deliveries. Only first reports count toward the 32 optional outings.']];
  return [routes[key.slice(7)]||['Choose a route','Take the main line to advance the campaign. Side routes add their own trips and first reports. You can leave and come back to them.'],
    ['Read the signs','Resume keeps your crew and supplies. An unavailable trip lists its prerequisite. Open a route’s first reports for replays.'],
    ['Local resources','A paid cart draws from Bellwater once. The tools, charges and time on a puzzle belong to that outing. Check Help again after departure for the local rules.']];
}

const discoveries={
  oven:['Welcome plate','Add the listed rounds to reach five exactly. Empty the plate for a fresh attempt if it gets too heavy. The rounds come from the oven.'],
  glass:['The dial','The hands wrap around a twelve-hour clock. One choice advances three hours and another moves back one. Reset restores the opening time.'],
  tide:['Float tanks','Each valve raises one walkway by two and lowers its neighbor by one. Watch both readings. Refilling resets both ends for free.']
};
export function deskRows(key,page,s,{training,discovery,puzzle,ending,supplies}={}){
  if(page==='ascent')return skyHelp(s,key);
  if(page==='turnings')return [
    ['Compare ages','Choose a pair of ages and drag the divider across the scene. Switch places to see the same transition in another view.'],
    ['A record of your town','Opening a ceremony marks it read. Earlier choices and rewards stay as recorded.']
  ];
  if(page==='fabrication')return [
    ['Industry workshop','Make a machine part or construction kit from town stores. One replaces a full load of ore or timber on a fresh departure. You can always travel light.'],
    ['Use these goods','Expand the list in Make for affordable buildings, lessons and cargo on available first visits. Each quote assumes the current stock.'],
    ['Automatic orders','Choose a shelf or both. Each hour the workshop keeps '+reserves.flour+' flour, '+reserves.ore+' ore and '+reserves.timber+' timber after other orders. Full shelves or low stores pause work for free.'],
    ['Teach and share','Teach a copied pattern at the bench. A Wisp captain can automatically use one assigned method on a matching dispatch, even if you wear the item. On story outings you decide whether to hand over an order.'],
    ['Supply a second request','Set a weekly limit in Supply. When a crew handles the first daily, a practiced helper can use one spare part or kit to cover another. Standing orders count. The guild keeps the last of each item.'],
    ['Keepsakes','Finish a trip using a technique or major load. Each project gives one keepsake and one parcel, even if you first do it on a free replay.']
  ];
  if(key==='bonusReview')return menus[key];
  if(key.startsWith('site-'))return Number.isInteger(s.atlas.log[key.slice(5)]?.choice)?menus.note:menus.site;
  if(key.startsWith('note-'))return menus.note;
  if(page==='run'&&s.board.run)return trailRows(s.board.run,supplies);
  if(page==='activities'&&training)return menus['activities-training'];
  if(page==='hearing'&&s.borough.hearing?.before)return menus.hearingRecord;
  if(page==='discoveries'&&(discovery||ending)){
    const step=ending?['One ending','Compare both memories before keeping one. The ending changes the story and releases the next search. Neither spends supplies nor changes a bonus.']:
      puzzle&&discoveries[discovery]||['Follow the evidence','Read the scene and choose the action that fits the observation. A missed attempt gives a clue. You can try again for free.'];
    return [step,['On the trail','These are local conditions. Bellwater’s stores and guild practice stay unchanged.'],menus.discoveries[2]];
  }
  return menus[key]||menus[page];
}

function visitingRows({district,festival,s}){
  if(festival)return [
    ['Answering Bell','Tap the towers or use the festival button to ring the bell. Leave the festival to get the regular waterfront markers back.'],
    ['Visit again','Open Festivals for earlier celebrations, your keepsakes and their newer editions.']
  ];
  return [
    district==='town'?['Find a place',(s?.ascent?'Switch between Map, Air view and By task. ':'')+'Tap a district or its name to go there. Stars point to new stories. Gold marks lead to sketch stops.']:
      ['Read the markers','✦ means a new story. ⚑ means weekly credit is available again. ✓ means visited this pennant round. ○ is a familiar place. A gold ring marks a sketch stop.'],
    ['Town services','Tap Services to work in this district. Opening a service spends no supplies and leaves your reading history alone.'],
    ['Take a walk','Tap places to read their stories. The marker control cycles between all places, new stories and sketch stops, or no markers. Journal → Waterfront lists the stops.'],
    ['Keep drawing','Visit both stops for a sketch. You can start another page the same day. A new pennant round refreshes weekly credit while your reading history stays.']
  ];
}
function projectRows({s,inside,picking,celebrating}){
  if(s.age.notice)return [
    celebrating?['Celebrate','Continue to see the report or return to town. The Town chronicle keeps celebrations for replay.']:
      ['Read the report','This records the outcome. Return to town to see the next step. A first completion can also open a story in Visit or a new assignment.'],
    ['Look back','Check Chapters for unfinished outings and Journal for reports and replays. Replaying keeps the original outcome.']
  ];
  if(inside||picking||s.found&&!s.tunnel)return [
    inside?['Explore the tunnel','Tap a marked detail or use its button. Moving into the signal room closes your chance to inspect the entrance. Looking around spends no supplies.']:
      ['Investigate a new lead','Lead to inspect details yourself. Sending a scout resolves it immediately. Skill and luck affect the chance of noticing an extra sign. Everyone can check the line.'],
    ['Keep the boats running','The established route continues bringing ore while you explore. The new discovery needs your decision.']
  ];
  const step=!s.wheel?['Start at the mill','Inspect the wheel and try the controls. Help changes with each step. Restoring the wheel starts hourly flour production.']:
    !s.orin?['Invite Orin','Baking spends 2 flour once. The mill supplies flour and households eat every hour. Check Journal → Stores to see the balance.']:
    !s.ending?['Cross the river','Sail for the next bell. Lead to explore personally or send Mara. Optional guild assignments can earn equipment before you leave.']:
    !s.machine?['Power a machine','The saw adds timber directly. The winch uses spare flour to cut more timber. Compare the hourly forecast and what happens if flour runs short before choosing.']:
    !s.landing?['Reopen the landing','Keep 4 flour and 8 timber for construction. The mill site brings extra timber and the quay brings extra ore. The landing order offers optional deliveries.']:
    !s.car?['Follow the bells','The main action picks up the current town project. Check Chapters for unfinished work and guild assignments. Compare gear before a new journey.']:
    s.age.results.lineBell?['Connect the region','Follow the next project for the main line. Regional routes lists available side trips and signed reports. A saved outing keeps its original kit.']:
      ['Build the railway','Check the next assignment and compare support before you dispatch. Bells records sponsors. Gear changes future expeditions.'];
  return [step,['Town stores','Flour feeds people, timber builds projects and ore supplies the workshop. Journal → Stores shows production, consumption and space. Mission counters have their own rules.'],
    ['Find a short job','Report shows pins and current requests. Wisp offers quick outings. Guild opens the hall for people and service. Town opens the map and district services. Visit lets you walk around town.']];
}

// Routing follows the live view, including tabs and puzzle phases inside
// shared dialogs. The display text and puzzle actions are never replayed.
export function guide(owner,town,supplies=false){
  const data=owner.dataset,entry=document.querySelector('script[data-entry]')?.dataset.entry;
  const main=owner.tagName==='MAIN';
  const title=owner.querySelector('h2')?.textContent;
  const key=owner.matches('.bw-content')?'gate':main?'standalone':data.menuKey||owner.id||'guide';
  const result=(rows,heading=title,label)=>({title:heading,label,rows});
  if(main&&entry==='age'&&town.s){
    if(town.visiting)return result(visitingRows(town));
    if(town.current)return result(missionRows(town.current,town.scene,supplies),town.scene.title,'Mission help · Rules & supplies');
    return result(projectRows(town),owner.querySelector('#heading')?.textContent);
  }
  if(owner.id==='desk'){
    const action=owner.querySelector('[data-do^="find-"][data-do*="-try-"]')?.dataset.do;
    const rows=deskRows(key,data.page,town.s,{
      supplies,training:!!owner.querySelector('#trainingParty'),discovery:action?.split('-')[1],
      puzzle:!!owner.querySelector('.trailStats'),ending:!!owner.querySelector('[data-do^="find-"][data-do*="-keep-"]')
    });
    if(data.page==='flight'&&rows){
      const {flightFocus,flightStep}=owner.querySelector('[data-flight-focus]')?.dataset||{};
      return {...result(flightFocus?[['This leg',flightFocus],...rows]:rows),answer:flightStep};
    }
    if(rows)return result(rows,title,data.page==='run'?'Wisp · Rules & supplies':null);
  }
  if(key.startsWith('routes-'))return result(regionalRows(key));
  if(key==='cart'){
    const [load,cart,cost,gear]=menus.cart;
    const rows=[['Your kit','Open Details for timing and alternatives. Compare gear lets you change equipment before you leave. You can use one gear technique during the outing.']];
    if(owner.querySelector('[data-cart]'))rows.push(cart);
    if(owner.querySelector('.majorLoads'))rows.push(load);
    return result([...rows,cost,gear]);
  }
  if(menus[key])return result(menus[key]);
  if(key.startsWith('folio-')&&data.departure)return result(shipmentRows(town.s,data.departure),title,'Departure · Support & supplies');
  const rows=extraHelp(key,{
    title,entry,tab:owner.querySelector('[data-journal][aria-pressed="true"]')?.dataset.journal,
    performance:data.performance,playing:!!owner.querySelector('.feMeter'),
    mode:document.querySelector('#stage')?.dataset.mode,stop:document.querySelector('#journey')?.dataset.stop
  });
  if(main&&document.querySelector('#stage')?.dataset.mode==='fight'){
    const text=key=>document.querySelector(key)?.textContent;
    const goal=entry==='powerhouse'?'Tess':'Skiff';
    const gear=[text('#gearBar b'),text('#gearBar span')].filter(Boolean).join(' · ');
    return result([['Paused',goal+' '+text('#health')+' · '+text('#percent')+' complete. Close Help, then resume when ready.'],
      ...gear?[['Your relic',gear]]:[],...rows]);
  }
  return result(rows.length?rows:menus.directory);
}
