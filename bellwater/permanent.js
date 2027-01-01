import {currentForge} from './river-notes.js?v=54';
// Display only. Derive each row from the original choice so a replay or
// a mutually exclusive alternative never appears as unfinished work.
import {currentRecord} from './review-replays.js?v=54';
import {agreements,signedAgreement} from './agreement.js?v=54';
import {meetings,aidLine,names} from './town-votes.js?v=55';
import {localSource} from './search-help.js?v=55';
import {work,tools,leaders,nextProject,activeProject,donation,donationCost,routeBenefit} from './board.js?v=57';
import {available,titles} from './chapters.js?v=58';
import {projects} from './projects.js?v=34';
import {weeklyHelp} from './service-week.js?v=55';
import {currentAge} from './campaign-age.js?v=55';
import {census,contract,groups,motion,plans,quote} from './borough.js?v=55';
import {nations} from './neighbors.js?v=54';
import {offers,councils} from './settlement.js?v=38';
import {familyView} from './family.js?v=25';
import {beneficiary,industryTitle,isBell,melodies,route} from './industry.js?v=54';
import {plans as workshops,investment,priceText} from './fabrication.js?v=55';
import {supplies} from './equipment.js';

export function permanent(s){
  const rows=[];
  // Pin IDs follow the saved decision, so names, actions and groups can change.
  const section=group=>(key,name,done,effect,source,action,step)=>{
    rows.push({id:'per-'+key,group,name,done:!!done,effect,source,action,
      ready:!done&&step.ready,next:done?'':step.next});
  };
  story(s,section('Rediscovery'));
  trails(s,section('Wisp routes'));
  civic(s,section('Weekly projects'));
  town(s,section('Town plan'));
  valley(s,section('Neighbors'));
  household(s,section('Family'));
  if(s.car){
    industry(s,section('Industry'),section('Bell dedications'));
    const add=section('Industry workshop');
    for(const [key,plan] of Object.entries(workshops)){
      if(plan.partner&&currentAge(s)<3)continue;
      const offer=investment(s,'build',key);
      add('workshop-'+key,plan.name,!offer,offer?.effect||plan.effect,
        offer?priceText(offer.price):plan.story,'fab-tab-build',
        gate(offer&&!offer.why,'Review in the workshop.',offer?.why));
    }
  }
  return rows;
}

const gate=(ready,step,blocker)=>({ready:!!ready,next:ready?step:blocker});
function chapter(s,id,blocker){
  return gate(available(s,id),(s.age.files[id]?'Resume ':'Open ')+titles[id]+' in Chapters.',blocker);
}
const payable=fee=>!fee.blocked&&(!fee.reason||fee.help?.ready);
function payStep(fee,step){
  const {help}=fee;
  const cost=help?.ready?'Pay '+help.due+' '+fee.stock+'. '+help.name+' cover '+(fee.n-help.due)+'.':
    fee.n?'Cost · '+fee.price+'.':'Free.';
  const aid=help?' '+work[help.kind][0]+' with Wisp (2 cargo) for help.':'';
  return gate(payable(fee),step+' '+cost,fee.blocked||fee.reason+aid);
}

function story(s,add){
  const r=s.age.results;
  add('mill','Waterwheel',s.wheel,s.wheel?
    (s.wheel==='oak'?'Oak paddles · +3':'Patched rim · +1')+' flour per hour after feeding the village.':
    'Store 3 flour per hour with oak or 1 with a patch. Both free Mara’s mornings.',
    s.wheel?'The millrace':'Repair the millrace. Oak costs 4 timber.','chapters',
    chapter(s,'mill'));
  add('orin','Orin’s ferry',s.orin,'Orin joins the crew. Opens equipment and the Drowned Belfry.',
    'After the wheel turns, bake for Orin with 2 flour in town.','town',
    gate(s.wheel&&s.flour>=2,'Bake for Orin in town with 2 flour.',s.wheel?'Bring 2 flour to the mill.':'Restore the wheel first.'));
  const keeper=s.ending==='keeper';
  add('first','First bell',s.ending,'Unlocks the first drive, the lantern festival and the boatbuilders’ petition.'+
    (s.ending?(keeper?' Pipkin helps the crew.':' A beacon lights the crossing.'):'')+
    (s.car?(keeper?' +1 oil in the galleries.':' +1 sounding in the galleries and +1 flash at the kiln.'):''),
    'After recruiting Orin, finish the Drowned Belfry and choose how to bring the bell home.','chapters',
    gate(s.orin,'Sail to the Drowned Belfry and bring the bell home.','Recruit Orin before sailing for the bell.'));
  const saw='Saw · +2 timber per hour.',winch='Winch · trade 2 surplus flour for 4 timber per hour when there is space.';
  add('drive','First drive',s.machine,s.machine==='saw'?saw:s.machine==='winch'?winch:saw+' '+winch,
    'After the first bell, fit the gears in town.','town',
    gate(s.ending,'Choose the saw or winch in town.','Recover the gears from the Drowned Belfry.'));
  const quay=s.landing==='quay';
  add('landing','Reedbank landing',s.landing,(s.landing?quay?'Quay · +3 ore':'Mill · +2 ore and +1 timber':
    'Mill · +2 ore and +1 timber, or quay · +3 ore')+' per hour. Opens construction and standing orders.',
    'Spend 4 flour and 8 timber in town. Work with Tess on the landing order to fill a shortage.',
    !s.landing&&s.machine&&(s.flour<4||s.timber<8)?'chapters':'town',
    gate(s.machine&&s.flour>=4&&s.timber>=8,'Choose the mill or quay in town for 4 flour and 8 timber.',
      !s.machine?'Fit the first drive.':'Reserve '+Math.min(s.flour,4)+'/4 flour and '+Math.min(s.timber,8)+'/8 timber. The landing order can help.'));
  add('order','The landing order',r.order,r.order?
    '+1 XP each for Mara, Orin and Tess. '+(r.order.favors||0)+'/3 extras · 1 flour and 1 timber each, subject to storage limits. Replay keeps the first delivery.':
    '+1 XP each for Mara, Orin and Tess. Fill up to three extras before delivering the kit for 1 flour and 1 timber each if space allows.',
    'After the first drive, run a shift with Tess. Optional once the landing is built.','chapters',
    chapter(s,'order','Fit the first drive in town.'));
  const charters={freight:'Market freight · +1 timber per hour.',orchard:'Garden produce · +1 flour per hour.',
    school:'School crossing · +1 XP each for Mara, Orin, Tess and Pip.'};
  add('reedbank','Ferry charter',r.reedbank,r.reedbank?
    (charters[r.reedbank.charter]||'The ferry serves Reedbank.')+' A matching booking saves one space on the first train.':
    'Choose +1 timber or +1 flour per hour, or +1 XP for each founding hero.',
    'Help two neighbors at Reedbank, charter a berth for one of them and bring Lysa home.','chapters',
    chapter(s,'reedbank','Reopen the landing to cross the river.'));
  const forge=currentForge(s);
  add('forge','Fen’s foundry',forge,forge?
    (forge.masterwork?'Masterwork · ':'')+(forge.tool==='lens'?'Lens · +'+(forge.masterwork?16:12)+' points to find the station sign by delegation.'+(s.leader?' Search already decided.':''):
      'Brace · +'+(forge.masterwork?6:4)+' seconds of generator progress.')+' Fen can copy signatures.'+
      (forge.commissions?.length===3?' Fen can demonstrate both trades for Jo.':' Replay The apprentice and fill three village orders for both trades.'):
    'Unlock patterns. A lens adds 12 sign search points, or 16 for a masterwork. A brace gives Tess 4 or 6 seconds.',
    'Train Fen at the forge after Reedbank. Pick one tool and finish the clapper.','chapters',
    chapter(s,'forge','Finish Across to Reedbank and bring Lysa home.'));
  add('second','Second bell',s.second,'Pip joins the crew. Opens the valley survey and the search below the river.',
    'Ring the second bell in town after teaching Fen.','town',
    gate(s.taught,'Ring the second bell in town.','Teach Fen at the foundry.'));
  add('survey','Valley chart',r.survey,r.survey?
    (r.survey.both||s.age.riverNotes?.both?'Both routes mapped.':'One route mapped.')+(r.survey.hamlet?' A village address opens a mail spur and earns Pip 1 XP.':s.age.riverNotes?.hamlet?' Lowfern was added on a later survey.':' The crew can investigate the old road.'):
    'Find a route to the railway. An optional village address unlocks a postal connection.',
    'After the second bell, finish The missing road. Follow the letters before filing the map.','chapters',
    chapter(s,'survey','Ring the second bell.'));
  add('key','Signal key',s.tunnel,s.tunnel?
    'Unlocks the riverworks.'+(s.age.riverNotes?.sign?' Pip recovered the sign on a later survey. No salvage.':s.sign?' The recovered sign earned '+s.salvage+' timber and can hang at the station.':' The crew kept the key.'):
    'Unlocks the generator. Finding the station sign can also recover up to 2 timber.',
    'After the survey and first ore haul, lead the tunnel search or assign a scout in town.','town',
    gate(s.second&&(r.survey||s.leader),s.leader?'Continue your search in the tunnel.':s.found?
      'Lead the tunnel search or send a scout.':'Run the first haul in town to reveal the tunnel.','Finish The missing road with Pip.'));
  add('power','River power',s.power,'Opens the signal house. +2 XP for each founding hero.',
    'Use the tunnel key and protect Tess at the riverworks.','chapters',
    gate(s.tunnel,'Protect Tess at Riverworks.','Recover the signal key in the tunnel.'));
  add('signal','District wiring',r.signal,r.signal?
    (Array.isArray(r.signal.lines)?'Linked '+r.signal.lines.join(', ')+'. ':'')+'District connections save space on matching train bookings.'+
      ((r.signal.mail||s.age.riverNotes?.mail)&&s.car?' The mail spur adds a scout to the exchange.':''):
    'Restores the bell circuit and trims matching train bookings by one space.',
    'After restoring power, connect the station, bridge and two districts before the bell.','chapters',
    chapter(s,'signal','Restore power at Riverworks.'));
  add('third','Third bell',s.third,'Opens the railway and releases the ore held for the bell contact.',
    'Bring 2 ore to town after the signal house.','town',
    gate(s.power&&r.signal&&s.ore>=2,'Fit the contact in town for 2 ore.',
      r.signal?'Bring 2 ore to town.':'Connect the districts at the signal house.'));
  add('train','First train',s.car,s.car?(s.car==='people'?'Passenger coach · +1 flour':'Freight wagon · +1 ore')+
    ' on each new Industry assignment report, up to storage limits. '+(s.car==='people'?'Saves 1 flour per machine part.':'Saves 1 timber per construction kit.'):
    'Unlocks Age II, its projects and permanent bell dedications. Your town and guild carry over.',
    'After ringing all three bells, choose a car and run the first service.','chapters',
    chapter(s,'departure','Ring the third bell in town.'));
}

function trails(s,add){
  const run=s.board?.run,free=leaders(s).length>0;
  for(const [kind,[name]] of Object.entries(work)){
    const best=Math.max(...[1,2].map(age=>s.board?.best?.[age+'-'+kind]||0));
    const load=Math.floor(best/2),done=load>=2;
    const source='Best load · '+load+'/3. '+(done?'This route carries across ages.':'Lead a Wisp outing and return with a load of 2 or 3.');
    const effect=routeBenefit(s,kind);
    const current=run?.kind===kind,progress=load?'Best load · '+load+'/3. ':'';
    add('trail-'+kind,name,done,effect,source,run||!free?'wisp':'ask-'+kind,
      gate(current||(!run&&free),current?'Resume the trail and finish with at least 2 cargo.':progress+'Lead with Wisp and return with 2 or 3 cargo.',
        run?'Finish the open trail first.':'Collect the crew report to free a leader.'));
  }
}

function civic(s,add){
  const b=s.board,week=b?.week;
  const currentProject=week?activeProject(b):null;
  const age=currentAge(s),queued=b?nextProject(s):projects.find(p=>p.age===age);
  const chosen=p=>p.choices.find(c=>c.id===b?.built?.[p.id]);
  const supported=new Set(projects.map(p=>chosen(p)?.bonus));
  for(const p of projects){
    if(p.age>age)continue;
    const won=chosen(p),current=week?.id===p.id;
    const left=p.steps.filter(t=>!current||!week.done.includes(t.kind));
    const help=current&&weeklyHelp(s);
    const optionsFor=t=>work[t.kind][0]+(help?.active&&help.to===t.kind?' or '+work[help.from][0]:'');
    const step=left.length?'Jobs left · '+left.map(optionsFor).join(', ')+'. Then choose a dedication.':'Choose a dedication now.';
    const options=p.choices.map(c=>work[c.bonus][0]+(supported.has(c.bonus)?' (covered)':''));
    const effect=won?won.name+' · '+work[won.bonus][0]+'.':'Choose one · '+options.join(', ')+'.';
    const active=current&&!week.closed;
    const nextUp=(!week||week.closed)&&queued?.id===p.id;
    let canWork=false,task=step;
    if(active){
      const jobs=help?.active?[...left,{kind:help.from}]:left;
      const relevant=outing=>jobs.some(t=>t.kind===outing?.kind);
      // Supplying stock also goes through the briefing, which needs a free leader.
      const canBrief=leaders(s).length>0;
      const canStart=canBrief&&(!b.run||!b.away);
      const supply=canBrief&&b.day&&jobs.find(t=>donation(s,t.kind));
      canWork=!left.length||relevant(b.run)||relevant(b.away)||canStart||supply;
      if(relevant(b.away))task='Read the crew report for '+work[b.away.kind][0]+'.';
      else if(relevant(b.run))task='Resume '+work[b.run.kind][0]+' with Wisp.';
      else if(!canStart&&supply)task='Supply '+donationCost(s)+' '+supply.kind+' from stores in Weekly.';
    }
    const blocker=active?'Finish the open trail or read the crew report first.':
      'Finish '+((!week||week.closed?queued:currentProject)?.name||'the earlier projects')+' first.';
    add('project-'+p.id,p.name,won,effect+' +1 starting stamina and +10 search points per supported job. Same-job benefits do not stack.',
      won?'Weekly dedication':(current?'':'Work through earlier weekly projects. ')+step,'weekly',
      gate(canWork||nextUp,nextUp?'Start '+p.name+' in Weekly.':task,blocker));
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
    add('plot-'+group,name,b[group],ids.map(id=>effects[id]).join(' '),
      b[group]?'Town plan · Local search bonuses share one +5 slot with the Atlas.':
        (group==='depot'?'After the first train':'After reopening the landing')+', preview a site and confirm it.'+fee,'bo-group-'+group,
      payStep(offer,'Preview a site, then confirm it.'));
  }
  const petition=councils(s).find(q=>!life[q.id]);
  add('home','Boatbuilders’ home',life.home,(life.home?
    (life.home==='bank'?'The night landing earns the Tide League’s local rate.':'Nell teaches children to shape wood on Mill Row.'):
    'The pilings earn the Tide League’s local rate. Mill Row opens a teaching yard.')+
    ' One more family takes interest once the landing opens.',
    'After the first bell, hear Nell’s petition in Homes & council.','council',
    gate(petition?.id==='home','Vote on Nell’s petition in Homes & council.','Ring the first bell.'));
  for(const m of Object.values(meetings)){
    if(!m.open(s))continue;
    const id=b[m.field];
    add(m.field,m.name,id,id?names[id]+' · '+aidLine(id):m.choices.map(k=>names[k]+' · '+aidLine(k)).join(' '),
      'Town plan · Age '+m.age+' · One service for led trails.','bo-'+m.field,gate(true,m.title));
  }
  if(!s.car)return;
  const heat='Warm glasshouses add 4 food capacity. Late baths give +5 repair search points.';
  add('heat','Return line',life.heat,life.heat?(b.pipe?'Separate pipes heat both halls. ':
    life.heat==='share'?'Both halls share steam. ':'The first hall keeps the steam. ')+heat:
    'Keep the first hall open longer or share steam with both. '+heat,
    'After the cinder lots and Nell’s petition, decide on the last steam in Homes & council.','council',
    gate(petition?.id==='heat','Vote on the return line in Homes & council.',
      !s.age.results.yard?'Choose the first hall in The cinder lots.':'Vote on Nell’s petition first.'));
  function help(k,kind){
    const prior=localSource(s,kind);
    const aid=prior?'Shared +5 from '+prior+'.':'+5 search points when sent.';
    return names[k]+' · '+aidLine(k)+' '+aid;
  }
  const options={evening:help('evening','rescue'),trial:help('trial','ore'),
    pipe:'Separate heat for both halls. '+aidLine('pipe')};
  const votes=Object.keys(options).filter(id=>id==='pipe'||(!life.heat||motion(s,id).yes>=2));
  const motions=votes.map(id=>motion(s,id));
  const availableVote=motions.some(payable);
  add('vote','Workshop vote',b.shift,b.shift?options[b.shift]:'Choose one. '+votes.map(id=>options[id]).join(' '),
    'Settle the return line, then pass one motion with two votes. Local and Atlas help share a +5 limit per job.','bo-floor',
    gate(availableVote,'Choose a motion with at least two votes.',motions[0].reason));
  if(b.shift&&b.shift!=='pipe'){
    const cost=motion(s,'pipe');
    add('pipe','Second pipe',b.pipe,'Keep both halls warm. Your shift benefit stays. No trail valve. '+(life.heat==='share'?'Both wards already have heat.':heat),
      b.pipe?'Workshop vote':'After the heat petition, lay the extra pipe for '+cost.price+'. It can wait until after the vote.','bo-floor',payStep(cost,'Lay the second pipe.'));
  }
}

function valley(s,add){
  const b=s.borough;
  const agreements=offers(s);
  const canSend=t=>s[t.stock]>=t.cost;
  for(const o of agreements){
    const chosen=o.items.find(t=>t.id===s.life[o.key]);
    const options=o.items.map(t=>t.name+' · '+t.cost+' '+t.stock+' for ongoing help. '+t.benefit);
    const ready=o.items.filter(canSend);
    const cost=(ready.length?ready:o.items).map(t=>t.cost+' '+t.stock).join(' or ');
    add('trade-'+o.key,o.title,chosen,chosen?chosen.name+' · '+chosen.benefit:options.join(' '),
      'Neighbors & trade · One shipment buys a permanent agreement.','port-'+o.key,
      gate(ready.length,'Send '+cost+' for a permanent agreement.','Set aside '+cost+'.'));
  }
  if(!s.landing)add('trade-river','A berth on the river',false,'Choose +1 flour per shift below 6, or +1 timber below 12.',
    'Reopen the landing, then offer 5 timber or 4 flour in Neighbors & trade.','neighbors',
    gate(false,'','Reopen the landing to receive offers.'));
  if(s.car&&!s.age.results.gear)add('trade-rail','The workshop siding',false,'Choose +1 ore per shift below 6, or +1 timber below 12.',
    'Complete the second gear, then offer 6 timber or 4 ore in Neighbors & trade.','neighbors',
    gate(false,'','Finish The second gear to receive offers.'));
  const partners={};
  for(const id of nations){
    const p=contract(s,id),river=id==='tide'||id==='orchard';
    if(!river&&!s.car)continue;
    const loan=work[p.kind][0]+' · borrow the '+tools[p.tool][0]+' with an empty slot.'+
      (p.tool===work[p.kind][3]?' +10 tool search points.':' Saves hauling effort. No tool match bonus.');
    const freight='Trade '+p.load.n+' '+p.give+' for 2 '+p.get+' per order.';
    const step=p.known?payStep(p.fee,'Sign with '+p.voice+'.'):gate(false,'',river?'Reopen the landing.':'Open the railway.');
    partners[id]={...step,signed:p.signed};
    add('accord-'+id,p.name,p.signed,p.signed==='gear'?loan:p.signed==='freight'?freight:'Choose a loan or freight. '+loan+' '+freight,
      p.signed?'Agreement with '+p.voice:(p.known?'':'Reopen the landing. ')+'Meet '+p.voice+' and send '+p.fee.price+' at the current rate.','bo-talk-'+id,step);
  }
  const race=(key,name,who,since,builder,steps,destination,step)=>{
    const joint=b[key]==='joint',resolved=b[key]||since;
    const deadline=key==='berth'?'Decided when river power returns.':'Decided when Nia finishes the high pass.';
    add(key,name,resolved,joint?'Shared project · both '+who+' freight routes trade 2 for 2.':resolved?
      builder+' built it first. Both '+who+' freight routes stay at 3 for 2.':'A joint service improves both '+who+' freight rates from 3 for 2 to 2 for 2. '+deadline,
      resolved?'First service recorded · later charters remain available.':steps,resolved?'bo-valley':destination,step);
  };
  // Only the first service is time-sensitive. Securing a partner now
  // does not create the joint route until power or the pass is completed.
  const backed=partners.tide.signed||s.life.river==='tide';
  const canOffer=!s.life.river&&agreements.find(o=>o.key==='river')?.items.some(t=>t.id==='tide'&&canSend(t));
  const trade=canOffer&&!partners.tide.ready;
  race('berth','Public berth','river',s.power,'The Tide League',
    'Before restoring river power, sign a charter with Sella or give the Tide League the river berth.',
    backed?'chapters':trade?'port-river':'bo-talk-tide',backed?
      gate(s.tunnel,'Restore river power to open the joint berth.','Sella is on board. Recover the tunnel key before restoring power.'):
      trade?gate(true,'Give the Tide League the river berth before restoring power.'):partners.tide);
  if(s.car){
    const signed=partners.ironfall.signed||partners.larkspur.signed;
    const depot=quote(s,b.homes==='hill'?'lift':'siding');
    const partner=partners.ironfall.ready?'ironfall':partners.larkspur.ready?'larkspur':null;
    let action,step;
    if(b.depot&&signed){
      action='chapters';
      step=gate(available(s,'pass'),'Finish Nia’s high pass to share the lift.','The depot and charter are ready. Ring the evening bell to open the pass.');
    }else if(!b.depot&&(signed||!partner||payable(depot))){
      action='bo-group-depot';
      step=payStep(depot,'Build the freight depot before the high pass.');
    }else{
      action=partner?'bo-talk-'+partner:'bo-valley';
      step=partner?partners[partner]:gate(false,'','Gather supplies for a charter with Brin or Iven.');
    }
    race('lift','Cliff lift','rail',s.age.results.pass,'Ironfall and Larkspur',
      'Before completing the pass, build the depot and sign a charter with Ironfall or Larkspur.',action,step);
  }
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
    add('family-'+id,name,choice,(choice?choice.label+'.':benefit)+bonus,
      scene?'Visit Family & mentors.':unlock+', then visit Family & mentors.',scene?'scene-'+id:'family',
      gate(scene,'Choose an outcome in Family & mentors.',unlock+'.'));
  }
}

function industry(s,add,bell){
  const r={...s.age.results};
  for(const id of ['seam','yard','apprentice','pass'])r[id]=currentRecord(id,r[id]);
  const effects={
    seam:r.seam?(r.seam.vein==='spring'?'Cistern · +4 hull at the kiln.':'Upper vein · +2 flux for the gear.')+
      (r.seam.oil>=2?' Oil from two galleries grants an extra patch per kiln fight.':''):
      'Choose +4 hull at the kiln or +2 casting flux. Finish two galleries with oil for an extra patch per kiln fight.',
    kiln:r.kiln?(r.kiln.salvage==='wax'?'Wax · Ivo sets the first stamp on each gear mold.':'Flux · +2 corrections for the gear.'):
      'Rescue the boats and cool the kiln. Save the first stamp on each mold or gain 2 flux for corrections.',
    gear:'Both drives run each hour. Save 1 ore on paid parts shipments. Unlocks the ore priority and workshop siding. '+
      (r.gear?(r.gear.drive==='torque'?'Torque saves 1 wear on odd press bells and 1 ore per machine part.':'Speed gives 1 part on bell 2 and every third bell after. Save 2 timber per construction kit.'):'Choose torque to reduce wear or speed for spare parts.'),
    yard:r.yard?(r.yard.civic==='glass'?'Glasshouses · +4 food capacity, +1 part on shift and in the exchange.':
      'Evening baths · +5 repair search points, +1 cover on shift and +1 guard in the exchange.')+
      (r.yard.requests>=3?' Three requests earn an extra part on shift.':''):
      'Choose glasshouses for food and parts or baths for repair searches and protection. Meet three requests for a spare on shift.',
    apprentice:r.apprentice?(r.apprentice.method==='adapt'?'Jo replaces the last part when stock runs out.':'Jo clears 1 extra wear during service.')+
      (r.apprentice.marks>=4?' +1 part on shift.':'')+(r.apprentice.mail?' +1 map on shift.':''):
      'Teach Jo to replace parts or clear extra wear. Four pattern cards earn a spare. Restoring mail adds a map.',
    shift:'Save 1 flour on paid guard shipments. Unlocks automatic lunches for +1 Wisp stamina. '+
      (r.shift?(r.shift.operator==='ivo'?'Ivo · +1 convoy Arc damage.':'Fen · +1 starting steam on the convoy.'):'Choose a convoy boost to Arc or steam.'),
    pass:r.pass?(r.pass.road==='gallery'?'Gallery · +2 hull per convoy car.':'Shelf · +2 starting steam on the convoy.')+
      (r.pass.bearings>6?' Extra bearings give '+(r.pass.bearings-6)+' spare parts.':'')+' Opens Nia’s field lesson.':
      'Choose +2 hull per convoy car or +2 steam. Each third bearing adds a spare. Opens Nia’s field lesson.',
    convoy:r.convoy?(r.convoy.freed?'Guide · +1 section of sight during trials.':'Extra brake shoe · +1 safety stop during trials.')+
      (r.convoy.treaty?' Rescue agreement · +1 spare.':'')+
      (r.convoy.windStar||r.convoy.crosswind?' Crosswind · High Station brake inspection.':' Replay Crosswind for the High Station brake inspection.'):
      'Protect all three cars. The outcome adds sight or a safety stop to the trial runs.',
    trial:'Save 2 timber on paid scout shipments. '+(r.trial?
      (r.trial.link==='ironfall'?'Ironfall':'Larkspur')+' covers the first trip there during the exchange. Save 2 flour on its workshop partnership.':
      'Choose a partner after three runs. Its first trip in the exchange is free.'),
    exchange:r.exchange?(r.exchange.office||'Archived exchange')+' · '+(r.exchange.points?.[0]??'–')+' promises to Ironfall and '+(r.exchange.points?.[1]??'–')+' to Larkspur. '+(agreements[signedAgreement(s)]?.gift||'Both public services stay open.'):
      'Sign after Industry to open Age III. Three promises to one partner open a workshop. Two each open a shared dispatch office.'
  };
  for(const [i,id] of route.entries()){
    const prev=i?industryTitle(route[i-1]):'the first train';
    const step=chapter(s,id,'Finish '+prev+' first.');
    if(isBell(id)){
      const choice=r[id]?.choice;
      const bonus=Object.hasOwn(supplies,choice)?beneficiary(id,choice)[0]+' · +1 '+supplies[choice].name.toLowerCase().slice(0,-1):
        'Choose +1 support point in parts, scouts or guards';
      const impact=bonus+' for '+melodies[id][2]+'.'+(id==='lineBell'?' Completes Industry.':'');
      bell('industry-'+id,industryTitle(id),r[id],impact,'After '+prev+', hear the petitions and ring the bell for one sponsor.','chapters',step);
    }else{
      add('industry-'+id,industryTitle(id),r[id],effects[id],r[id]?'First report filed in Chapters.':'Complete '+prev+', then finish this assignment in Chapters.','chapters',step);
    }
  }
}
