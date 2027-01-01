import {storyOrder} from './connection-choices.js?v=38';
export const A=(id,label,detail='',disabled=false)=>({id,label,detail,disabled});
export const signed=storyOrder;
export const spot=(id,label,x,y,w=44,h=42)=>({id,label,x,y,w,h,bare:true});
export const places=[
  ['Quay',35,95],['Mill',109,38],['Jetty',107,143],['Landing',189,88],
  ['Beacon',266,39],['Old lock',269,140],['School',351,87]
];
export const edges=[[0,1,2],[0,2,1],[1,3,1],[2,3,2],[1,4,2],[2,5,2],[3,4,1],[3,5,1],[4,6,1],[5,6,2]];
const routeStart=(n)=>({leg:n,nodes:[n?6:0],spent:0,note:''});
const dead=t=>t.leg?[2,5]:[1,4];
const capacity=()=>6;
const goal=t=>t.leg?0:6;
const needs=t=>[3,t.leg?4:2].filter(i=>!t.nodes.includes(i));
function neighbors(t){
  const at=t.nodes.at(-1);
  return edges.filter(([a,b])=>a===at||b===at).map(([a,b,c])=>[a===at?b:a,c]);
}
function step(t,i,cost){
  return {...t,spent:t.spent+cost,nodes:[...t.nodes,i]};
}
const point=(a,b)=>a.every(n=>b.includes(n));
function issue(t,next,cost){
  if(t.nodes.includes(next))return 'Already visited on this leg.';
  if(point(dead(t),[t.nodes.at(-1),next]))return 'The public rescue lane must remain open.';
  const u=step(t,next,cost);
  if(u.spent>capacity(t))return 'Misses the last bell.';
  if(next===goal(t))return needs(u).length?'A required handoff is missing.':'';
  if(!neighbors(u).some(([i,c])=>!issue(u,i,c)))return 'Leaves no route for the remaining transfers.';
  return '';
}
export const chart={
  id:'councilMap',title:'The borrowed atlas',teaser:'Trace the two halves of a public route.',job:'survey',after:'cJunction',
  initial:()=>routeStart(0),
  view(t,{facts:f}){
    const list=neighbors(t).map(([i,c])=>A('node'+i,places[i][0]+' · '+c+' bell'+(c===1?'':'s'),issue(t,i,c),!!issue(t,i,c)));
    const reached=t.nodes.at(-1)===goal(t);
    const missing=needs(t).map(n=>places[n][0]);
    const legs=t.nodes.map(i=>places[i][0]).join(' → ');
    if(reached&&t.leg)return {title:'Two routes, one public seal',body:'Both parties reached home. The pilots can staff one landing after dark. Which route will be their first call?',
      quote:legs,actions:[
        signed('school','Meet the school boat','Pilots watch the beacon.','Cover the first fog signal for the school. At the nursery load the baskets yourself.'),
        signed('grove','Meet the nursery boat','Pilots watch the jetty.','The nursery gets a basket crew. In fog you must light the beacon yourself.')]};
    const view={title:t.leg?'Bring the last crew home':'Send Osa’s cuttings',
      body:t.leg?'Bring the last shift from School to Quay. Visit the Beacon and Landing. The Jetty–Old lock lane is on rescue duty.':
        'Start at Quay. Collect at Jetty, clear the Landing and reach School. Keep Mill–Beacon open for rescues. Drag from Quay, tap stops or use the list.',
      status:[t.spent+'/'+capacity(t)+' bells',missing.length?'Need '+missing.join(' + '):'Handoffs made',f.stop==='spur'?'Workshop spur':'Market steps'],
      quote:legs};
    if(reached)return {...view,title:'The first slate is stamped',actions:[A('return','Trace the evening run','The public rescue channel moves with the tide.')]};
    return {...view,nextMove:list.find(a=>!a.disabled)?.id,strategy:'Leave room for both handoffs. Keep the public rescue lane clear.',hint:'Each stop can be used once.',
      actions:list,spots:list.filter(a=>!a.disabled).map(a=>spot(a.id,a.label,...places[+a.id.at(-1)].slice(1)))};
  },
  act(t,id){
    if(id==='return'){t.out=t.nodes.join('');Object.assign(t,routeStart(1))}
    else if(id.startsWith('node')){
      const i=+id.at(-1);
      Object.assign(t,step(t,i,neighbors(t).find(([n])=>i===n)[1]));
    }else{t.call=id;t.done=true}
  },
  result:t=>({councilOut:t.out,councilBack:t.nodes.join(''),councilFirst:t.call,summary:'Both routes proved. Sella’s crew meets the '+(t.call==='school'?'school at the beacon.':'nursery at the jetty.')})
};

// A watch changes only when the two boats are committed. Each pilot can
// serve one boat and each boat can serve one stop per bell.
export const bells=[
  [['Lamp','Child'],['Fog','School'],['Buoy','Clinic']],
  [['Buoy','Ferry'],['Lamp','Pier'],['Fog','School']],
  [['Fog','Pier'],['Buoy','Child'],['Lamp','Ferry']]
];
const stations=['Beacon','Inner cove','Outer quay'];
export function duty(t){
  const jobs=bells[t.round].map(([gear,name],i)=>({gear,name,place:stations[i],i}));
  const danger=jobs.find(j=>['Child','Pier'].includes(j.name));
  const coast=jobs.find(j=>j.gear==='Fog');
  return {jobs,danger,coast};
}
export const cove={
  id:'councilCove',title:'The white pennant',job:'rescue',after:'cJunction',teaser:'Crew two pilot boats through a succession of fog calls.',
  initial:({facts:f})=>({round:0,ready:f.councilFirst==='school',note:'',pilot:-1,rounds:[],lamp:f.councilFirst==='school'}),
  view(t,{town:s}){
    const {jobs,danger,coast}=t.round<3?duty(t):{};
    const base={title:'Cove watch · '+(t.round+1)+'/3',status:['Launch '+(t.pilot<0?'free':stations[t.pilot]),'Skiff free',t.lamp?'Beacon lit':'Fog bank']};
    if(!t.ready)return {...base,title:'No sound in the harbor',body:'Sella’s pilots are at the nursery jetty. The tug’s boiler masks the answer to our buoy.',
      quote:t.note||'A deckhand holds a white pennant above the rail.',
      actions:t.lamp?[A('light','Open the shutter','Light the beacon and call both boats.')]:[A('bell','Strike the buoy'),A('coast','Bank the fire')]};
    if(t.rounds.length===3)return {title:'The pilots put it to a vote',body:'Two crews, three safe bells. Ren asks for a permanent pilot after dusk. A pilot watching the nursery cannot escort the last school tug.',
      quote:s.borough?.berth==='joint'?'The first joint pier bears Bellwater’s stamp.':'The pilots keep their first stop at Reedbank.',
      actions:[
        signed('tug','Escort Ren at dusk','The school gets first call.','Free Iven’s spare courier at the school. Osa will use the public skiff.'),
        signed('skiff','Staff the public skiff','Osa can send a second basket.','A nursery pilot can shift one cutting for Osa. Ren needs a courier at school.')]};
    const rule='Cover '+danger.name+' first this bell and the '+coast.place+' fog signal. '+(danger===coast?'Both are at one stop. Also escort the Child.':'Each boat to a different stop.');
    const choices=jobs.map(j=>A('s'+j.i,j.place+' · '+j.name,j.gear+(t.pilot===j.i?' · launch assigned':''),t.pilot===j.i));
    const needed=danger===coast?jobs.find(j=>j.name==='Child'):danger;
    return {...base,body:rule+' Only the launch can enter fog.',
      quote:t.note||(t.pilot<0?'Send the launch. The skiff sails second.':'Choose a skiff stop. Both boats will move together.'),
      hint:'Send the launch into fog at '+coast.place+'. Use the skiff at '+needed.place+'.',
      actions:[...choices,...(t.pilot>=0?[A('recall','Change the launch order')]:[])],
      spots:choices.filter(a=>!a.disabled).map(a=>spot(a.id,a.label,68+124*Number(a.id.at(-1)),108,86,72))};
  },
  act(t,id){
    t.note='';
    if(id==='coast')t.lamp=true;
    else if(id==='bell')t.note='White flecks appear on the crest. No second ripple. Silence the fire.';
    else if(id==='light')t.ready=true;
    else if(id==='tug'||id==='skiff'){t.watch=id;t.done=true}
    else if(id==='recall')t.pilot=-1;
    else if(t.pilot<0)t.pilot=+id.at(-1);
    else{
      const {danger,coast,jobs}=duty(t),skiff=+id.at(-1);
      const needed=danger===coast?jobs.find(j=>j.name==='Child'):danger;
      if(t.pilot!==coast.i)t.note='The skiff would be blind in the fog. Redraft both boats.';
      else if(skiff!==needed.i)t.note=needed.name+' still needs the skiff. Try both boats again.';
      else{
        t.rounds.push(t.pilot*3+skiff);t.round++;
        t.note='Both flags down. A new bank of fog rolls in.';
      }
      t.pilot=-1;
    }
  },
  result:t=>({councilPilot:t.watch,summary:'Three watches cleared. '+(t.watch==='tug'?'Ren’s school tug gets a pilot after dusk.':'The public skiff covers the nursery.')})
};

export const beds=[
  ['North island',[2,1,1]],['South island',[1,2,1]],['School raft',[0,0,0]]
];
const fruits=['Pear','Plum','Crab'];
const known=t=>t.beds[2].filter(n=>n>0).length;
const health=row=>row.filter(n=>n>0).length;
const room=t=>t.auto||t.pulled<2;
const root=(t,from,i)=>{
  const left=t.beds[from].slice();
  left[i]--;
  if(!t.beds[from][i])return 'No cutting left.';
  if(t.beds[2][i])return 'Already aboard.';
  if(health(left)<2)return 'Two kinds must grow on each parent island.';
  if(t.beds[0][i]+t.beds[1][i]===1)return 'Keep the last parent on its island.';
  const other=t.beds[1-from];
  // Avoid a silent dead end if each island has lost a different single
  // parent and the last species can no longer travel.
  if(known(t)===1&&health(left)===2&&health(other)===2){
    const last=t.beds[2].findIndex((n,k)=>k!==i&&!n);
    if(left[last]<2&&other[last]<2)return 'Leaves no legal source for '+fruits[last]+'.';
  }
  return '';
};
export const grove={
  id:'councilGrove',title:'A living cargo',teaser:'Propagate three varieties without stripping the parent stands.',job:'flour',after:'cJunction',
  initial:({facts:f})=>({beds:beds.map(([,row])=>[...row]),from:0,pulled:0,auto:f.councilPilot==='skiff'||f.councilFirst==='grove',phase:'grow',note:''}),
  view(t,ctx){
    const status=[t.beds[0].join(' · ')+' north',t.beds[1].join(' · ')+' south',known(t)+'/3 aboard'];
    if(t.phase==='vote')return {title:'Who keeps the third stand?',status,
      body:'The southern and northern stands both survived. Send a steward to the quay or send measurements from the orchard. Either keeps the parent grove private.',
      quote:'Osa · “We promised you the reading. A line on your map is a road to my door.”',
      actions:[signed('quay','Place a keeper at the quay','One steward remains here.','A local keeper opens a covered dock during floods. At council you will need to guarantee the orchard’s claim yourself.'),
        signed('island','Keep both island stewards','Publish only the readings.','Osa can spare a courier at council. The relief desk must find dry storage itself.')]};
    if(t.phase==='permit')return {title:'A question on the return tag',status,body:'A trader offers a second hull in return for the location of the last parent stand. The Keepers agreed to share only the water levels.',
      quote:t.note||'“This is the last map we have,” says Osa.',
      actions:[A('ask','Ask for the Keepers’ consent'),A('publish','Send the water levels','Give the same warning to every port.')]};
    if(t.phase==='mooring')return {title:'One more crossing',status,body:'The last basket needs the jetty. The school pilot is busy with Ren. Nia points to a hinged field gate.',
      quote:t.note||'The narrow end floats, the broad end has a metal shoe.',
      hint:'Put the heavy end downhill and release the narrow end as a float.',
      actions:t.weight?[A('float','Release the narrow end')]:[A('shallow','Push the shoe upstream'),A('weight','Set the shoe downhill')]};
    const chosen=beds[t.from][0],other=t.from===1?0:1;
    const goods=fruits.map((name,i)=>{
      const reason=root(t,t.from,i);
      return A('cut'+i,name+' × '+t.beds[t.from][i],reason||'Take one to the school raft.',!!reason);
    });
    return {title:chosen,status,body:'Collect one pear, one plum and one crab apple. Keep two kinds on each island and one parent of every kind. Count left to right.',
      quote:t.note||(t.auto?'A jetty crew carries the last basket.':'Two baskets fit the tug. Make a mooring for the last.'),
      hint:'Keep one of each kind on an island if possible. Take a spare pear in the north, a spare plum in the south, and one crab apple.',
      actions:[...goods,A('ferry','Go to '+beds[other][0]),A('replant','Return the cuttings','Restore the two stands.',!known(t))],
      spots:goods.filter(a=>!a.disabled).map(a=>spot(a.id,a.label,76+116*+a.id.at(-1),99,91,81))};
  },
  act(t,id,ctx){
    t.note='';
    if(id==='replant')Object.assign(t,grove.initial(ctx));
    else if(id==='ferry')t.from=1-t.from;
    else if(id.startsWith('cut')){
      const i=+id.at(-1);
      t.beds[t.from][i]--;t.beds[2][i]++;t.pulled++;
      t.note=fruits[i]+' aboard.';
      if(!room(t))t.phase='mooring';
      if(known(t)===3)t.phase='permit';
    }else if(id==='weight')t.weight=true;
    else if(id==='float'){t.auto=true;t.phase='grow'}
    else if(id==='shallow')t.note='The shoe drags against the current. Let the water take the light end.';
    else if(id==='ask')t.note='The growers decline. The teacher offers to paint the warning on every boat instead.';
    else if(id==='publish')t.phase='vote';
    else{t.site=id;t.done=true}
  },
  result:t=>({councilSite:t.site,summary:'Three living varieties arrived without uprooting the last parents. '+(t.site==='quay'?'A keeper staffs the quay.':'Both stewards stay on the islands.')})
};

const castSchedules=[
  {stock:5,home:2,need:[2,1],name:'Morning wash'},
  {stock:6,home:3,need:[1,2],name:'Night baths'},
  {stock:5,home:3,need:[1,1],name:'First frost'}
];
export function furnace(t){
  const targets=castSchedules[t.turn];
  if(!targets)return null;
  const n=targets.stock+t.saved,used=t.plan.reduce((x,y)=>x+y,0);
  const short=targets.need.map((k,i)=>Math.max(0,k-t.plan[i]));
  return {...targets,n,short,used,free:n-targets.home-used};
}
export const brake={
  id:'councilBrake',title:'The heat we keep',job:'ore',after:'cRide',teaser:'Balance export orders against three nights of household heat.',
  initial:({facts:f})=>({phase:'stock',turn:0,saved:f.train==='freight'?1:0,batch:0,plan:[0,0],note:'',repair:false}),
  view(t,{facts:f}){
    if(t.phase==='vote')return {title:'The miner’s second mark',
      body:'Brin’s apprentice pressed her own stamp beside his. One shift remains to teach an inspector or furnish a rolling forge.',
      quote:f.train==='freight'?'An apprentice can ride the wagon.':'The barge inspector keeps the crane. A second hand can teach on land.',
      actions:[signed('inspect','Authorize an inspector','Keep a local chapter on brake duty.','An inspector may certify a familiar load on the public line.'+(t.batch?' The extra pour already paid for a collar.':' The cart will need to borrow a spare collar.')),
        signed('forge','Outfit a rolling forge','A spare brake collar on the cart.','A prepared spare makes the cargo run easier. A hill inspection will need a visitor.')]};
    if(t.phase==='fit')return {title:'The split mold',
      body:'A crescent of red metal remains on the right after the wheel cools. The left stamp is still clear. The narrow shoe must bite before the broad one.',
      quote:t.note||'Brin · “On the right, a thick shoe would jam.”',
      hint:'Fit the thin shoe to the hot side on the right. Carry the second stamp by lowering the other shoe.',
      actions:t.right?[A('lower','Press the broad shoe')]:[A('right','Thin shoe on the right'),A('left','Thin shoe on the left')]};
    const d=furnace(t);
    const ready=!d.short.some(Boolean);
    const surplus=d.free>d.short[0]+d.short[1];
    const homes=d.n-d.used;
    return {title:d.name+' · '+(t.turn+1)+'/3',status:['Reserve '+d.home,'Fire '+homes,'Exports '+d.used],
      body:'Fill two mold orders. Keep heat for homes and never exceed the stamped quotas. Leftovers carry one heat into the next firing. Only surplus heat can go to the buyer.',
      quote:t.note||(t.turn===2?'Brin · “Frost comes in at the sill. The last coal stays here.”':'A larger pour cools as one piece. A thin mold takes one unit.'),
      hint:'Fill each mold exactly. The first number is the heat already poured. There is always enough to honor both orders.',
      actions:[...d.need.map((goal,i)=>A('mold'+i,(i?'Collar':'Shoe')+' · '+t.plan[i]+'/'+goal,'Add one heat.',!d.short[i]||d.free<1)),
        A('raw',surplus?'Sell the spare bar':'Hear the ore buyer',t.repair?'A spare collar is paid for.':surplus?
          'Spend the freight train’s one surplus heat on a collar. It won’t carry forward.':
          t.batch?'The one surplus bar has already been sold.':'No surplus after both orders. Only the freight train brings extra heat.',t.repair),
        A('return','Pour the batch again','Clear this shift’s molds.',!d.used&&!t.repair),
        A('cast','Stamp both orders',ready?'Keep '+homes+' for households.':'Both molds must be full.',!ready)]};
  },
  act(t,id){
    t.note='';
    if(id==='forge'||id==='inspect'){t.shop=id;t.done=true}
    else if(id==='right')t.right=true;
    else if(id==='left')t.note='The thick shoe jams against the red edge. Move it to the cool side.';
    else if(id==='lower')t.phase='vote';
    else if(id==='return'){
      if(t.repair)t.saved++;
      t.repair=false;t.plan=[0,0];
    }else if(id==='raw'){
      const d=furnace(t);
      if(d.free>d.short[0]+d.short[1]){t.saved--;t.repair=true;t.note='The extra bar is sold locally. That heat cannot carry to tomorrow.'}
      else t.note='The buyer withdraws. Even one private pour would leave the housing row short after both orders.';
    }else if(id==='cast'){
      t.saved=Math.min(1,furnace(t).free);t.batch+=Number(t.repair);
      t.repair=false;t.plan=[0,0];t.turn++;
      if(t.turn===3)t.phase='fit';
    }else t.plan[+id.at(-1)]++;
  },
  result:t=>({councilShop:t.shop,councilSales:t.batch,summary:'Heat reached every home. '+(t.batch?'The surplus bought a collar. ':'')+(t.shop==='inspect'?'Brin authorizes a brake inspector.':'The chapter takes a portable forge.')})
};
