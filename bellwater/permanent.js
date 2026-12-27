// Display only. Derive each row from the original choice so a replay or
// a mutually exclusive alternative never appears as unfinished work.
import {work,tools} from './board.js?v=12';
import {projects} from './projects.js';
import {census,contract,groups,motion,plans,quote} from './borough.js';
import {nations} from './neighbors.js';
import {offers} from './settlement.js?v=11';
import {familyView} from './family.js';
import {beneficiary,industryTitle,isBell,melodies,route} from './industry.js';
import {supplies} from './equipment.js';

export function permanent(s){
  const rows=[];
  const section=group=>(name,done,effect,source,action)=>{
    rows.push({group,name,done:!!done,effect,source,action});
  };
  story(s,section('Rediscovery'));
  trails(s,section('Wisp routes'));
  civic(s,section('Weekly projects'));
  town(s,section('Town plan'));
  valley(s,section('Neighbors'));
  household(s,section('Family'));
  if(s.car)industry(s,section('Industry'),section('Bell dedications'));
  return rows;
}

function story(s,add){
  const r=s.age.results;
  add('Waterwheel',s.wheel,s.wheel?
    (s.wheel==='oak'?'Oak paddles · +3':'Patched rim · +1')+' flour per hour after feeding the village.':
    'Store 3 flour per hour with oak or 1 with a patch. Both free Mara’s mornings.',
    s.wheel?'The millrace':'Repair the millrace. Oak costs 4 timber.','chapters');
  add('Orin’s ferry',s.orin,'Orin joins the crew. Opens equipment and the Drowned Belfry.',
    'After the wheel turns, bake for Orin with 2 flour in town.','town');
  const keeper=s.ending==='keeper';
  add('First bell',s.ending,'Unlocks the first drive, the lantern festival and the boatbuilders’ petition.'+
    (s.ending?(keeper?' Pipkin helps the crew.':' A beacon lights the crossing.'):'')+
    (s.car?(keeper?' +1 oil in the galleries.':' +1 sounding in the galleries and +1 flash at the kiln.'):''),
    'After recruiting Orin, finish the Drowned Belfry and choose how to bring the bell home.','chapters');
  const saw='Saw · +2 timber per hour.',winch='Winch · trade 2 surplus flour for 4 timber per hour when there is space.';
  add('First drive',s.machine,s.machine==='saw'?saw:s.machine==='winch'?winch:saw+' '+winch,
    'After the first bell, fit the gears in town.','town');
  const quay=s.landing==='quay';
  add('Reedbank landing',s.landing,(s.landing?quay?'Quay · +3 ore':'Mill · +2 ore and +1 timber':
    'Mill · +2 ore and +1 timber, or quay · +3 ore')+' per hour. Opens construction and standing orders.',
    'Spend 4 flour and 8 timber in town. Work with Tess on the landing order to fill a shortage.',
    !s.landing&&s.machine&&(s.flour<4||s.timber<8)?'chapters':'town');
  add('The landing order',r.order,r.order?
    '+1 XP each for Mara, Orin and Tess.'+(r.order.favors?' Extra deliveries earned '+r.order.favors+' each of flour and timber.':''):
    '+1 XP each for Mara, Orin and Tess. Earn 1 flour and 1 timber per extra request.',
    'After the first drive, run a shift with Tess. Optional once the landing is built.','chapters');
  const charters={freight:'Market freight · +1 timber per hour.',orchard:'Garden produce · +1 flour per hour.',
    school:'School crossing · +1 XP each for Mara, Orin, Tess and Pip.'};
  add('Ferry charter',r.reedbank,r.reedbank?
    (charters[r.reedbank.charter]||'The ferry serves Reedbank.')+' A matching booking saves one space on the first train.':
    'Choose +1 timber or +1 flour per hour, or +1 XP for each founding hero.',
    'Help two neighbors at Reedbank, charter a berth for one of them and bring Lysa home.','chapters');
  const forge=r.forge;
  add('Fen’s foundry',forge,forge?
    (forge.masterwork?'Masterwork · ':'')+(forge.tool==='lens'?'Lens · +'+(forge.masterwork?16:12)+' points to find the station sign by delegation.':
      'Brace · +'+(forge.masterwork?6:4)+' seconds of generator progress.')+' Fen can copy signatures.':
    'Unlock patterns. A lens adds 12 sign search points, or 16 for a masterwork. A brace gives Tess 4 or 6 seconds.',
    'Train Fen at the forge after Reedbank. Pick one tool and finish the clapper.','chapters');
  add('Second bell',s.second,'Pip joins the crew. Opens the valley survey and the search below the river.',
    'Ring the second bell in town after teaching Fen.','town');
  add('Valley chart',r.survey,r.survey?
    (r.survey.both?'Both routes mapped.':'One route mapped.')+(r.survey.hamlet?' A village address opens a mail spur and earns Pip 1 XP.':' The crew can investigate the old road.'):
    'Find a route to the railway. An optional village address unlocks a postal connection.',
    'After the second bell, finish The missing road. Follow the letters before filing the map.','chapters');
  add('Signal key',s.tunnel,s.tunnel?
    'Unlocks the riverworks.'+(s.sign?' The recovered sign earned '+s.salvage+' timber and can hang at the station.':' The crew kept the key.'):
    'Unlocks the generator. Finding the station sign can also recover up to 2 timber.',
    'After the survey and first ore haul, lead the tunnel search or assign a scout in town.','town');
  add('River power',s.power,'Opens the signal house. +2 XP for each founding hero.',
    'Use the tunnel key and protect Tess at the riverworks.','chapters');
  add('District wiring',r.signal,r.signal?
    (Array.isArray(r.signal.lines)?'Linked '+r.signal.lines.join(', ')+'. ':'')+'District connections save space on matching train bookings.'+
      (r.signal.mail&&s.car?' The mail spur adds a scout to the exchange.':''):
    'Restores the bell circuit and trims matching train bookings by one space.',
    'After restoring power, connect the station, bridge and two districts before the bell.','chapters');
  add('Third bell',s.third,'Opens the railway and releases the ore held for the bell contact.',
    'Bring 2 ore to town after the signal house.','town');
  add('First train',s.car,s.car?(s.car==='people'?'Passenger coach · +1 flour':'Freight wagon · +1 ore')+
    ' on each new Industry assignment report, up to storage limits.':
    'Unlocks Age II, its projects and permanent bell dedications. Your town and guild carry over.',
    'After ringing all three bells, choose a car and run the first service.','chapters');
}

function trails(s,add){
  const help={
    timber:'Carpenters can cover shortages for new homes and timber devices.',
    ore:s.car?'Smiths can help pay for the depot, ore devices and Ironfall’s charter.':'Smiths can cover later building and workshop costs.',
    rescue:'Pilots can cover a shortfall on the Tide League charter.',
    survey:'Surveyors can help pay for the Orchard Keepers charter.',
    repair:s.car?'Fitters can help pay for the second pipe and the Larkspur charter.':'Fitters can cover later heating and trade costs.'
  };
  for(const [kind,[name]] of Object.entries(work)){
    const best=Math.max(...[1,2].map(age=>s.board?.best?.[age+'-'+kind]||0));
    const load=Math.floor(best/2),done=load>=2;
    const source='Best load · '+load+'/3. '+(done?'This route carries across ages.':'Lead a Wisp outing and return with a load of 2 or 3.');
    const effect=(s.landing?'Assign':'After reopening the landing, assign')+' a crew to cover matching requests.'+
      (help[kind]?' '+help[kind]:'');
    add(name,done,effect,source,'ask-'+kind);
  }
}

function civic(s,add){
  const b=s.board,week=b?.week;
  const chosen=p=>p.choices.find(c=>c.id===b?.built?.[p.id]);
  const supported=new Set(projects.map(p=>chosen(p)?.bonus));
  for(const p of projects){
    if(p.age===2&&!s.car)continue;
    const won=chosen(p),current=week?.id===p.id;
    const left=p.steps.filter(t=>!current||!week.done.includes(t.kind));
    const step=left.length?'Jobs left · '+left.map(t=>work[t.kind][0]).join(', ')+'. Then choose a dedication.':'Choose a dedication now.';
    const options=p.choices.map(c=>work[c.bonus][0]+(supported.has(c.bonus)?' (covered)':''));
    const effect=won?won.name+' · '+work[won.bonus][0]+'.':'Choose one · '+options.join(', ')+'.';
    add(p.name,won,effect+' +1 starting stamina and +10 search points per supported job. Same-job benefits do not stack.',
      won?'Weekly dedication':(current?'':'Work through earlier weekly projects. ')+step,'weekly');
  }
}

function town(s,add){
  const {borough:b,life}=s,c=census(s);
  const effects={
    green:'Willow green · +5 survey search points. Osa offers the local rate.',
    market:'Market square · +2 food capacity. '+(s.age.results.yard&&!c.warm?'Warm the nursery to restore the +5 grain search bonus.':'+5 grain search points.'),
    cottages:'Hillside cottages · +6 homes.',
    lofts:'Quayside lofts · +4 homes and +5 rescue search points.',
    siding:'Hillside siding · +5 homes, +4 jobs and +5 salvage search points.',
    lift:'Quay hoist · +5 homes, +4 jobs and +5 timber search points.'
  };
  for(const [group,name] of Object.entries(groups)){
    if(group==='depot'&&!s.car)continue;
    const occupied=group==='homes'?b.depot:b.homes;
    const ids=Object.keys(plans).filter(id=>plans[id].key===group&&
      (b[group]?plans[id].site===b[group]:plans[id].site!==occupied));
    const offer=quote(s,ids[0]);
    const fee=offer.n?' Cost with current research · '+offer.price+'.':' Free to place.';
    add(name,b[group],ids.map(id=>effects[id]).join(' '),
      b[group]?'Town plan · Local search bonuses share one +5 slot with the Atlas.':
        (group==='depot'?'After the first train':'After reopening the landing')+', preview a site and confirm it.'+fee,'bo-group-'+group);
  }
  add('Boatbuilders’ home',life.home,(life.home?
    (life.home==='bank'?'The night landing earns the Tide League’s local rate.':'Nell teaches children to shape wood on Mill Row.'):
    'The pilings earn the Tide League’s local rate. Mill Row opens a teaching yard.')+
    ' One more family takes interest once the landing opens.',
    'After the first bell, hear Nell’s petition in Homes & council.','council');
  if(!s.car)return;
  const heat='Warm glasshouses add 4 food capacity. Late baths give +5 repair search points.';
  add('Return line',life.heat,life.heat?(life.heat==='share'?'Both halls share steam. ':
    b.pipe?'A second pipe heats the other hall. ':'The first hall keeps the steam. ')+heat:
    'Keep the first hall open longer or share steam with both. '+heat,
    'After the cinder lots and Nell’s petition, decide on the last steam in Homes & council.','council');
  const options={evening:'A protected evening · +5 rescue search points.',trial:'Trial hoist · +5 salvage search points.',
    pipe:'Second pipe · heat for both halls.'};
  const votes=Object.keys(options).filter(id=>id==='pipe'||(!life.heat||motion(s,id).yes>=2));
  add('Workshop vote',b.shift,b.shift?options[b.shift]:'Choose one. '+votes.map(id=>options[id]).join(' '),
    'Settle the return line, then pass one motion with two votes. Local and Atlas help share a +5 limit per job.','bo-floor');
  if(b.shift&&b.shift!=='pipe'){
    const cost=motion(s,'pipe');
    add('Second pipe',b.pipe,'Keep both halls warm on separate lines. '+heat,
      b.pipe?'Workshop vote':'After the heat petition, lay the extra pipe for '+cost.price+'. It can wait until after the vote.','bo-floor');
  }
}

function valley(s,add){
  const b=s.borough;
  for(const o of offers(s)){
    const chosen=o.items.find(t=>t.id===s.life[o.key]);
    const options=o.items.map(t=>t.name+' · '+t.cost+' '+t.stock+' for ongoing help. '+t.benefit);
    add(o.title,chosen,chosen?chosen.name+' · '+chosen.benefit:options.join(' '),
      'Neighbors & trade · One shipment buys a permanent agreement.','port-'+o.key);
  }
  if(!s.landing)add('A berth on the river',false,'Choose +1 flour per shift below 6, or +1 timber below 12.',
    'Reopen the landing, then offer 5 timber or 4 flour in Neighbors & trade.','neighbors');
  if(s.car&&!s.age.results.gear)add('The workshop siding',false,'Choose +1 ore per shift below 6, or +1 timber below 12.',
    'Complete the second gear, then offer 6 timber or 4 ore in Neighbors & trade.','neighbors');
  for(const id of nations){
    const p=contract(s,id),river=id==='tide'||id==='orchard';
    if(!river&&!s.car)continue;
    const loan=work[p.kind][0]+' · borrow the '+tools[p.tool][0]+' with an empty slot.'+
      (p.tool===work[p.kind][3]?' +10 tool search points.':' Saves hauling effort. No tool match bonus.');
    const freight='Trade '+p.load.n+' '+p.give+' for 2 '+p.get+' per order.';
    add(p.name,p.signed,p.signed==='gear'?loan:p.signed==='freight'?freight:'Choose a loan or freight. '+loan+' '+freight,
      p.signed?'Agreement with '+p.voice:(p.known?'':'Reopen the landing. ')+'Meet '+p.voice+' and send '+p.fee.price+' at the current rate.','bo-talk-'+id);
  }
  const race=(key,name,who,since,builder,steps)=>{
    const joint=b[key]==='joint',resolved=b[key]||since;
    add(name,resolved,joint?'Shared project · both '+who+' freight routes trade 2 for 2.':resolved?
      builder+' built it first. Both '+who+' freight routes stay at 3 for 2.':'A joint service improves both '+who+' freight rates from 3 for 2 to 2 for 2.',
      resolved?'First service recorded · later charters remain available.':steps,'bo-valley');
  };
  race('berth','Public berth','river',s.power,'The Tide League',
    'Before restoring river power, sign a charter with Sella or give the Tide League the river berth.');
  if(s.car)race('lift','Cliff lift','rail',s.age.results.pass,'Ironfall and Larkspur',
    'Before completing the pass, build the depot and sign a charter with Ironfall or Larkspur.');
}

function household(s,add){
  const scenes=familyView(s).scenes;
  const stories=[
    ['bank','Out for the morning','Restore the wheel','Give Mara and Nia a shared memory at the mill.'],
    ['crossing','A place on the ferry','Ring the first bell','Choose Orin or Tess as Nia’s mentor.'],
    ['bench','The crooked hinge','Teach Fen','Choose what Fen leaves the next apprentice.'],
    ['lesson','Jo’s first pupil','Finish Three sets of hands','Choose a teaching tradition for the next crew.'],
    ['atlas','The road home','Finish Nia’s high pass','Teach +5 search points for either surveys or rescues.']
  ];
  for(const [id,name,unlock,benefit] of stories){
    if(!s.car&&(id==='lesson'||id==='atlas'))continue;
    const scene=scenes.find(v=>v.id===id),choice=scene?.choices.find(v=>v.id===scene.selected);
    const bonus=id==='atlas'?(choice?' +5 search points for '+work[choice.id][0]+'.':''):' Story only.';
    add(name,choice,(choice?choice.label+'.':benefit)+bonus,
      scene?'Visit Family & mentors.':unlock+', then visit Family & mentors.',scene?'scene-'+id:'family');
  }
}

function industry(s,add,bell){
  const r=s.age.results;
  const effects={
    seam:r.seam?(r.seam.vein==='spring'?'Cistern · +4 hull at the kiln.':'Upper vein · +2 flux for the gear.')+
      (r.seam.oil>=2?' Oil from two galleries grants an extra patch per kiln fight.':''):
      'Choose +4 hull at the kiln or +2 casting flux. Finish two galleries with oil for an extra patch per kiln fight.',
    kiln:r.kiln?(r.kiln.salvage==='wax'?'Wax · Ivo sets the first stamp on each gear mold.':'Flux · +2 corrections for the gear.'):
      'Rescue the boats and cool the kiln. Save the first stamp on each mold or gain 2 flux for corrections.',
    gear:'Both drives run each hour. Parts cost 2 ore on paid orders. Unlocks the ore priority and workshop siding. '+
      (r.gear?(r.gear.drive==='torque'?'Torque saves 1 wear on odd press bells.':'Speed gives 1 part on bell 2 and every third bell after.'):'Choose torque to reduce wear or speed for spare parts.'),
    yard:r.yard?(r.yard.civic==='glass'?'Glasshouses · +4 food capacity, +1 part on shift and in the exchange.':
      'Evening baths · +5 repair search points, +1 cover on shift and +1 guard in the exchange.')+
      (r.yard.requests>=3?' Three requests earn an extra part on shift.':''):
      'Choose glasshouses for food and parts or baths for repair searches and protection. Meet three requests for a spare on shift.',
    apprentice:r.apprentice?(r.apprentice.method==='adapt'?'Jo replaces the last part when stock runs out.':'Jo clears 1 extra wear during service.')+
      (r.apprentice.marks>=4?' +1 part on shift.':'')+(r.apprentice.mail?' +1 map on shift.':''):
      'Teach Jo to replace parts or clear extra wear. Four pattern cards earn a spare. Restoring mail adds a map.',
    shift:'Guards cost 2 flour on paid orders. Unlocks automatic lunches for +1 Wisp stamina. '+
      (r.shift?(r.shift.operator==='ivo'?'Ivo · +1 convoy Arc damage.':'Fen · +1 starting steam on the convoy.'):'Choose a convoy boost to Arc or steam.'),
    pass:r.pass?(r.pass.road==='gallery'?'Gallery · +2 hull per convoy car.':'Shelf · +2 starting steam on the convoy.')+
      (r.pass.bearings>6?' Extra bearings give '+(r.pass.bearings-6)+' spare parts.':'')+' Opens Nia’s field lesson.':
      'Choose +2 hull per convoy car or +2 steam. Each third bearing adds a spare. Opens Nia’s field lesson.',
    convoy:r.convoy?(r.convoy.freed?'Guide · +1 section of sight during trials.':'Extra brake shoe · +1 safety stop during trials.')+
      (r.convoy.treaty?' Rescue agreement · +1 spare.':''):
      'Protect all three cars. The outcome adds sight or a safety stop to the trial runs.',
    trial:'Scouts cost 2 timber on paid orders. '+(r.trial?
      (r.trial.link==='ironfall'?'Ironfall':'Larkspur')+' covers the first trip there during the exchange.':
      'Choose a partner after three runs. Its first trip in the exchange is free.'),
    exchange:r.exchange?(r.exchange.office||'Seasonal service')+' · '+(r.exchange.points?.[0]||0)+' promises to Ironfall and '+(r.exchange.points?.[1]||0)+' to Larkspur.':
      'Optional after Industry. Three promises to one partner open a workshop. Two each open a shared dispatch office.'
  };
  for(const [i,id] of route.entries()){
    const prev=i?industryTitle(route[i-1]):'the first train';
    if(isBell(id)){
      const choice=r[id]?.choice;
      const bonus=Object.hasOwn(supplies,choice)?beneficiary(id,choice)[0]+' · +1 '+supplies[choice].name.toLowerCase().slice(0,-1):
        'Choose +1 support point in parts, scouts or guards';
      const impact=bonus+' for '+melodies[id][2]+'.'+(id==='lineBell'?' Completes Industry.':'');
      bell(industryTitle(id),r[id],impact,'After '+prev+', hear the petitions and ring the bell for one sponsor.','chapters');
    }else{
      add(industryTitle(id),r[id],effects[id],r[id]?'First report filed in Chapters.':'Complete '+prev+', then finish this assignment in Chapters.','chapters');
    }
  }
}
