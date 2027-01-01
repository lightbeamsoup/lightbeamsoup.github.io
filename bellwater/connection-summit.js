import {agreements,signedAgreement,floodDuty} from './agreement.js?v=54';
// The last five outings share a timetable, but no free passenger, signal or
// inspector. An opening advantage cannot stand in for a witnessed return.
const action=(id,label,detail='',disabled=false,primary=false)=>({id,label,detail,disabled,primary});
const choice=(id,label,detail,confirm)=>({...action(id,label,detail),confirm});
const boat=f=>f.train==='freight'?'Classroom launch':'Barge crane';
const sponsor=(ctx,bell)=>ctx.town.age.results[bell]?.choice;
const hasLift=f=>f.machine==='reversed';
const name=ctx=>ctx.facts.captain||'The captain';
const relief=ctx=>ctx.facts.deputy||'The deputy';
const routeName=id=>id==='arches'?'stone arches':'high switchback';
const gear=ctx=>ctx.town.age.gear?.standard;
function witness(ctx){
  const r=ctx.town.age.results;
  if(r.convoy?.crosswind||r.convoy?.windStar===true)return 'The crosswind escort left a stamped brake test.';
  if(r.trial?.link==='ironfall')return 'Brin’s first berth supplies a brake inspector.';
  if(sponsor(ctx,'ironBell')==='parts')return 'The Foundry sends a tested replacement collar.';
  return '';
}
const vessel={
  id:'vessel',title:'The pressure vessel',job:'ore',
  initial:()=>({inspected:false,bridle:false,loaded:'',inspector:'',raised:false}),
  view(t,ctx){
    const f=ctx.facts,rail=f.train==='freight',inspection=witness(ctx);
    const direct=rail?'Wagon':'Barge',alt=rail?'Launch':'Coach';
    const bridle=f.route==='bypass'||!hasLift(f);
    const base={art:'station',status:[direct+' · heavy',alt+' · return',t.inspected?'Brake tested':'Brake open'],
      quote:'Tess · “Dent that bell and we’ll be reading the weather a week late.”'};
    if(!t.loaded)return {...base,title:'A boiler without a fire',
      body:'Carry the copper vessel in one piece. '+alt+' must return with the families. '+(hasLift(f)?'The lift is running.':'The lift is out. Rig the steep trail or inspect and mend the brake.'),
      hint:'The freight contract decides which carrier has a cradle. The high path is always available by hand.',
      actions:[action('heavy','Cradle on the '+direct.toLowerCase(),'One stamp holds the entire load.',false,true),
        action('split','Split the load','The welded shell must stay in one piece.',true),
        action('passenger',alt+' deck','Reserved for passengers coming down.',true)]};
    if(!t.inspector)return {...base,title:'A second way up',
      body:'The vessel fills the cradle. Brin needs someone at the upper station to sign for it. Keep the return seats free.',
      hint:'An inspector can travel by the service steps no matter who holds the contract.',
      actions:[action('walk','Take the service steps','Send a fitter on foot. Test the brake at the top.'),
        action('inspect','Meet the inspector',inspection||'Needs the crosswind test, Ironfall berth or Foundry.',!inspection,!!inspection),
        action('reserve','Give away a return seat','The last watch would be stranded.',true)]};
    if(t.raised)return {...base,title:'One needle moves',body:'The instrument is on its base. The needle jumps before the first gust. Nia copies the trace onto the back of a ticket.',
      actions:[action('seal','Seal the housing','Return the cradle to '+(rail?'the freight train.':'the barge.'),false,true)]};
    return {...base,title:'Turn the corner',
      body:'The '+routeName(f.route)+' lead to the station. The last span needs a working brake or a team on the switchback.',
      hint:'Make a new line from the hauling rope, then take the path. No metal or timber is needed.',
      actions:[...(!t.inspected?[action('test','Set the pawl and test','Have the fitter lower an empty hook before risking the shell.')]:[]),
        ...(!t.bridle?[action('rig','Lay a haul line',bridle?'The switchback avoids the lift.':'A free alternative to the lift.')]:[]),
        action('lift','Hoist the vessel',!t.inspected?'Test the brake first.':hasLift(f)?'Use the restored lift.':'Refit the lift with the tested collar.',!t.inspected,t.inspected),
        action('path','Haul up the last mile',t.bridle?'Keep the existing lift as it is.':'Lay the line first.',!t.bridle,t.bridle)]};
  },
  act(t,cmd){
    if(cmd==='heavy')t.loaded=cmd;
    if(cmd==='inspect'||cmd==='walk')t.inspector=cmd;
    if(cmd==='inspect'||cmd==='test')t.inspected=true;
    if(cmd==='rig')t.bridle=true;
    if(cmd==='lift'||cmd==='path')t.raised=cmd;
    if(cmd==='seal')t.done=true;
  },
  result:(t,ctx)=>({vessel:t.raised,checked:t.inspected,summary:'The '+(ctx.facts.train==='freight'?'wagon':'barge')+' took the whole shell. '+(t.raised==='path'?'A hauling team walked the last mile.':'A tested brake held the lift.')+' The passenger return stayed open.'})
};

const flood={
  id:'refuge',title:'The flood rehearsal',job:'timber',
  initial:()=>({pump:'',people:'',rig:false,doors:false}),
  view(t,ctx){
    const f=ctx.facts,launch=f.train==='freight',actions=[];
    const proof=f.road||f.proof||f.route==='bypass',ready=f.shelter||f.stop==='market';
    if(!t.people){
      if(launch)actions.push(action('launch','Open the floating classroom','Heated cabin · Start the storm with 2 warmth instead of 1.',false,true));
      if(ready)actions.push(action('hut','Open the shelter',f.shelter?'The fitters proved the stove.':'The market opens its public shelter.'));
      if(!ready&&!t.doors)actions.push(action('key','Fetch the inn key','The keeper leaves it with the baker.'));
      if(t.doors)actions.push(action('inn','Walk the class to the inn','Everyone takes the high footpath.'));
    }
    if(!t.pump){
      if(!launch)actions.push(action('crane','Land the pump by crane','The freight barge keeps the rescue berth clear.',false,true));
      if(proof)actions.push(action('road',f.authority?'Send '+name(ctx)+' by road':'Approve the high road',f.authority?'A proven detour under standing orders.':'One trip only. Leave the regional instruction as signed.'));
      if(!proof&&!t.rig)actions.push(action('lash','Lash a hauling frame','Meet the crew at the old steps.'));
      if(t.rig)actions.push(action('haul','Pull the pump ashore','Use the frame. Leave the launch free.'));
    }
    const key=signedAgreement(ctx.town),duty=floodDuty(key,launch,t);
    if(duty){
      const label=duty==='pump'?'Send a hauling team':'Send the class to the inn';
      const detail=duty==='pump'?'Rig and land the pump.':'Collect the key and walk the class up.';
      actions.push(action('agreement',label,agreements[key].name+' · '+detail+' One trip only.'));
    }
    if(t.people&&t.pump)actions.push(action('drill','Sound the all-clear','Test the pump and return the emergency berth.',false,true));
    return {art:'bridge',title:'An empty berth',body:'Floodwater reaches the low track. Move the school party out of the rain and land the pump without tying up the rescue boat.',
      quote:!t.people?'Storm warmth · '+(launch?'2 aboard the launch, 1 ashore.':'1 ashore.')+' The boiler can always be stoked.':t.people==='launch'?'Heated cabin · 2 starting warmth.':'Ashore · 1 starting warmth. The boiler can still be stoked.',
      status:[boat(f),t.people?'Class sheltered':'Class exposed',t.pump?'Pump ready':'Pump waiting'],
      hint:'The other carrier can take one duty. A walking path and a hauling frame can cover the rest for free.',actions};
  },
  act(t,cmd,ctx){
    if(cmd==='agreement'){
      const key=signedAgreement(ctx.town),duty=floodDuty(key,ctx.facts.train==='freight',t);
      if(!duty)return;
      t.help=key;
      if(duty==='pump'){t.rig=true;t.pump='haul'}
      else{t.doors=true;t.people='inn'}
    }
    if(cmd==='lash')t.rig=true;
    if(cmd==='key')t.doors=true;
    if(['road','crane','haul'].includes(cmd))t.pump=cmd;
    if(['hut','inn','launch'].includes(cmd))t.people=cmd;
    if(cmd==='drill')t.done=true;
  },
  result:(t,ctx)=>({pump:t.pump,refuge:t.people,summary:'The class waited in the '+({hut:'public shelter',inn:'inn',launch:'floating classroom'})[t.people]+'. '+(t.pump==='road'&&ctx.facts.authority?name(ctx)+' moved the pump under orders.':'The pump came by '+({road:'high road',crane:'barge crane',haul:'haul line'})[t.pump]+'.')+' The emergency berth stayed clear.'+(t.help?' '+agreements[t.help].name+' provided a relief trip.':'')})
};

const warmMax=3;
const gust=t=>[false,true,false,true,true,false][t.beat%6];
function stormStart(ctx){
  const f=ctx.facts;
  return {beat:0,warm:f.refuge==='launch'?2:1,stove:ctx.cart==='parts',quiet:false,
    runner:0,answer:'',hand:false,position:0,brake:false,checked:false,warning:'',
    left:'',note:'The refuge is below the ridge. The trolley waits at the bottom.'};
}
function refuge(t,ctx){
  const f=ctx.facts;
  if(!t.warning)return [action('flag','Raise the watch flag',f.keeper==='watch'?'Eira warns both stations.':'The relief hand climbs to the flag.'),
    action('graft','Read the warning bed',f.warning==='bed'?'Osa’s graft marks the closure. Keep the stove lit.':'The graft is on the island. Use the watch flag.',f.warning!=='bed')];
  const list=[action('heat','Stoke the boiler','Warmth rises to 3. A noisy bell hides the buoy.')];
  if(t.answer)return [...list,action('rest','Keep watch','Let the fire fall by one.')];
  if(f.brassService==='river')list.push(action('listen','Listen through the plate','River service · Hear the reply without cooling the boiler.'));
  if(!t.runner)list.push(action('send','Send the brass ring','A runner returns on the following order. The wire stays free.'));
  if(t.runner)list.push(action('read','Read the stamped reply','The runner brings the second cut.'));
  list.push(action('hush','Quiet the boiler','A warm cabin can coast. Listen for Sella’s buoy.',t.warm<1&&!t.stove));
  if(!t.hand)list.push(action('line','Rig the hand line','Keep a physical connection in a gust.'));
  else list.push(action('tug','Pull the answering knot','Works in the wind, even on a cold stove.'));
  return list;
}
function trolley(t,ctx){
  const hard=gust(t),ridge=ctx.facts.brassService==='ridge';
  if(t.position===0)return [action('climb','Climb to the turnout','Stop at the first marker.',hard),
    action('hold','Hold below the rise','Wait for a clear interval.')];
  if(!t.brake)return [action('brake','Set the brake','Clamp the axle before testing.',false,true),
    action('hold','Hold at the marker','No further climb until the brake is set.')];
  if(!t.checked)return [action('test','Test the stopped axle','Tess levers the wheel by hand.'),
    action('collar','Read the collar',t.position&&ctx.facts.checked?'Use the inspected collar to prime the climb.':'Requires a signed brake test on the vessel trip.',!ctx.facts.checked),
    action('hold','Wait on the brake','Keep the line clear.')];
  const fast=t.collar||gear(ctx)==='rigging'||ridge;
  return [action('summit','Pull up to High Station',!t.answer?'First hear the answer from the refuge.':hard&&!fast?'Gust · Hold at the safe turnout.':ridge?'The listening post times the climb between gusts.':fast?'The tested collar or rigging anchors the trolley.':'The track is clear.',!t.answer||hard&&!fast),
    action('hold','Hold at the turnout','Keep the car at the last safe stop.')];
}
function resolve(t,cmd,ctx){
  const left=t.left,log=[];
  if(left==='flag'||left==='graft')t.warning=left;
  if(left==='heat'||left==='graft')t.warm=warmMax;
  else if(left==='hush'&&t.stove){t.stove=false;log.push('The kitchen kept the cabin warm.')}
  else if(left!=='flag'&&left!=='listen')t.warm=Math.max(0,t.warm-1);
  if(left==='line')t.hand=true;
  if(left==='send')t.runner=1;
  if(left==='read'||left==='tug'||left==='hush'||left==='listen')t.answer=left;
  if(cmd==='climb')t.position=1;
  if(cmd==='brake')t.brake=true;
  if(cmd==='test'||cmd==='collar'){t.checked=true;t.collar=cmd==='collar'}
  if(cmd==='summit')t.position=2;
  if(t.warm===0)log.push('The public hut takes the party. Stoke the boiler to bring them back.');
  t.beat++;t.left='';
  if(t.position===2&&t.warm>0)t.done=true;
  if(t.position===2&&!t.done){t.position=1;log.push('No one on the platform. Hold at the turnout.')}
  t.note=log.join(' ')||'Both orders carried out.';
  return t;
}
const storm={
  id:'storm',title:'The third cut',job:'repair',initial:stormStart,
  view(t,ctx){
    const status=['Warn '+(t.warning?'✓':'○')+' · Reply '+(t.answer?'✓':'○')+' · Axle '+(t.checked?'✓':'○'),
      'Warmth '+t.warm+'/3'+(t.stove?' + kitchen':''),'Now '+(gust(t)?'gust':'clear')+' · Next '+(gust({...t,beat:t.beat+1})?'gust':'clear')];
    const first=refuge(t,ctx);
    const pair=cmd=>{
      const next=resolve({...t},cmd.id,ctx);
      return {...cmd,detail:cmd.detail+(cmd.disabled?'':' → '+next.warm+'/3 warmth · '+(next.done?'at summit':next.position?'at turnout':'at base'))};
    };
    const lead=first.find(a=>a.id===t.left);
    return {art:'station',title:lead?'Trolley · '+lead.label:'Refuge · Bell '+(t.beat+1),status,
      body:lead?'Pair this order with the refuge. The trolley moves only on a confirmed pair.':t.note+' Give one order on each side. A gust blocks an unprotected climb.',
      hint:'Flag and climb together. Send the ring and set the brake. Read the reply and test the axle. Stoke the stove and climb at the next clear interval. The public hut keeps everyone safe at zero warmth.',
      quote:!t.beat&&ctx.facts.memory==='map'?'Nia’s thread marks the safe turnout. Hold there through a gust.':
        !t.beat&&ctx.facts.memory==='supper'?'The kitchen answers with two taps. Even with a cold stove the hand line works.':
        (t.position?'Turnout · '+(t.brake?'Brake set':'Set the brake'):'Lower platform')+'   /   '+(t.answer?'The answering cut is bright.':'Listen for a return signal.'),
      actions:lead?[...trolley(t,ctx).map(pair),action('amend','Change refuge order','No time passes.')]:first};
  },
  act(t,cmd,ctx){
    if(cmd==='amend')t.left='';
    else if(!t.left)t.left=cmd;
    else resolve(t,cmd,ctx);
  },
  result:(t,ctx)=>({trunks:ctx.cart==='local',warned:t.warning,reply:t.answer,verified:t.collar?'collar':'hand',stormBells:t.beat,
    summary:'Three cuts lit in '+t.beat+' bells. '+(t.warning==='graft'?'Osa’s graft':'The watch')+' warned us. A '+({hush:'buoy',tug:'hand line',read:'runner',listen:'listening plate'})[t.answer]+' answered. Tess verified the stopped axle.'})
};

const watch={
  id:'relief',title:'The last watch',job:'rescue',
  initial:()=>({count:0,relieved:false,party:'',cable:false}),
  view(t,ctx){
    const f=ctx.facts,short=f.trunks,wire=f.line==='school',who=relief(ctx);
    const status=['Count '+t.count+'/12',t.relieved?'Relief signed':'Watch on duty',t.cable?'Line busy':'Line clear'];
    let actions=[];
    if(t.count<12){
      if(t.cable)actions=[action('clear','Hear the last names','Wait for the return readback.')];
      else actions=[action('walk','Walk the platform','Read six names with the porter.'),action('wire','Ask the school to count',wire?'Both lists return. Wait for readback.':'The school still uses a runner.',!wire)];
    }else if(t.cable)actions=[action('clear','Free the school line','Wait for the class to finish reading back.')];
    else if(!t.relieved)actions=[action('take','Send '+who+' to relieve the watch','Sign over the duty before taking anyone down.',false,true),
      action('leave','Leave the post vacant','Someone must keep the line open.',true)];
    else if(!t.party)actions=[short||t.tagged?
        action('family','Bring the family aboard',short?'You brought their trunks. They can all ride together.':'The porter has the ticket. Seat the family.'):
        action('tag','Write a luggage ticket','The return cart is full. Mark the trunk for the ordinary train so the family can ride now.'),
      action('escort','Escort them down the steps',short?'The trunks are waiting below.':'The porter takes the trunk on the next ordinary departure.')];
    else actions=[action('home','Bring the last watch home','The deputy signs the return for all twelve pupils.',false,true)];
    return {title:'A name at the foot of the page',art:'station',status,actions,
      body:'Twelve pupils signed out below. The last operator has been awake since yesterday. '+who+' is standing by with a spare coat.',
      quote:t.relieved?'The operator touches the empty hook. “That one was mine.”':'“Who tells the last watch it’s safe to come home?”',
      hint:'Count all twelve, release the cable, then hand over to the deputy. Either route home is safe.'};
  },
  act(t,cmd){
    if(cmd==='walk')t.count+=6;
    if(cmd==='wire'){t.count=12;t.cable=true}
    if(cmd==='clear')t.cable=false;
    if(cmd==='take')t.relieved=true;
    if(cmd==='tag')t.tagged=true;
    if(cmd==='family'||cmd==='escort')t.party=cmd;
    if(cmd==='home')t.done=true;
  },
  result:(t,ctx)=>({party:t.party,relieved:true,summary:relief(ctx)+' signed for the watch. All twelve pupils got home. '+(t.party==='family'?'The family rode down together.':'The family walked down with an escort.')+' The last operator left a coat on the hook.'})
};
export const rights={
  passage:['Public passage','A public concourse protects one passenger place across a proven transfer. The guide rides through.','Bring the winch by trail or on the next shipment. The protected place cannot carry bulk cargo.','Add 1 starting energy and raise the cap by 1 on Lantern stairs.'],
  freight:['Common freight','A distribution hall seals one compatible handoff between carriers. The winch travels by crane.','The guide needs local relief or an escort. The seal uses a spare transfer and cannot carry a person.','Add 1 rope in Echo tunnel.']
};
function service(f,id){
  if(id==='passage')return f.train==='freight'?'The teacher rides home from the classroom launch on an iron day.':'The guide keeps a place on the crowded school return.';
  return f.train==='freight'?'The stamped brake transfers from wagon to cliff winch.':'Brin’s load moves from barge to a waiting cart.';
}
const station={
  id:'station',title:'Two coats on the hook',job:'flour',
  initial:()=>({plan:'',fallback:''}),
  view(t,ctx){
    const f=ctx.facts,right=rights[t.plan];
    const actions=!right?Object.entries(rights).map(([key,[title,detail]])=>action(key,'Rehearse · '+title,detail)):
      !t.fallback?[...(t.plan==='freight'?[action('escort','Escort the guide','Orin walks the high path.'),action('local','Call a local guide','Borrow the station guide for this watch.')]:
        [action('trail','Haul the winch by trail','A team takes the switchback.'),action('ship','Send it on the next train','Use the next ordinary shipment.')]),
        action('change','Compare the other station')]:
      [choice('ring','Ring for '+right[0],'Permanent · Commission the regular return.',
        service(f,t.plan)+' Your other obligations and all earlier bells stay in force. This dedication is permanent.'),
        action('change','Rehearse the other station','No charge and no permanent choice yet.')];
    return {title:right?right[0]:'Who keeps the connection?',art:'station',actions,
      body:right?service(f,t.plan)+' '+right[2]:'One teacher and a storm winch need the same connection. Rehearse the first departure under each dedication. Only ringing the bell makes it permanent.',
      quote:right&&t.fallback?'Nia draws two coats on the hook, and a third person coming up the steps. Below the picture '+relief(ctx)+' has written, “I do.”':'The needle moved before the gust. The last answer came from above the ridge.',
      status:['Train · '+(f.train==='freight'?'freight':'passengers'),'Return · '+(t.fallback||'open')],
      hint:'One protected passenger place or one compatible cargo transfer. Choose a fallback for the other need. Neither dedication resets the town.'};
  },
  act(t,cmd){
    if(cmd==='change'){t.plan='';t.fallback=''}
    else if(cmd==='passage'||cmd==='freight')t.plan=cmd;
    else if(cmd==='ring')t.done=true;
    else t.fallback=cmd;
  },
  result:(t,ctx)=>({dedication:t.plan,fallback:t.fallback,
    summary:rights[t.plan][0]+' · '+service(ctx.facts,t.plan)+' '+({local:'A local guide took the watch.',escort:'Orin escorted the guide.',trail:'The winch came up by trail.',ship:'The winch came by ordinary shipment.'})[t.fallback]+' '+relief(ctx)+' wrote “I do.”'})
};
export const summit=[vessel,flood,storm,watch,station];
