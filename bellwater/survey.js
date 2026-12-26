import {point,cells,maps,trail,beam,nextMirror,berth,seat,remaining,launch,row,
        vaneNames,vaneSpots,battle,incoming,strike,possibilities,signal} from './survey-field.js';
import {paint} from './survey-art.js';

const action=(id,label,detail='',primary=false)=>({id,label,detail,primary});
const main=(id,label,detail)=>action(id,label,detail,true);
const spot=(id,label,[x,y],bare=false,w=43,h=38)=>({id,label,x,y,w,h,bare});
const scene=(place,title,body,quote,actions,spots=[],hint='')=>({place,title,body,quote,actions,spots,hint});
const roadName='Flooded road',ridgeName='Kestrel Ridge';
const has=(s,k)=>s.fulfilled.includes(k);
const award=(s,k)=>{if(!has(s,k))s.fulfilled.push(k)};
const routeName=s=>s.route==='road'?roadName:ridgeName;
const inspect=(s,id)=>s.examined.includes(id);

export function initial(ctx={}){
  return {phase:'choose',route:null,routes:[],hamlet:false,tool:ctx.results?.forge?.tool||'',
    talent:(ctx.crew?.pip?.level||1)>=2,mara:ctx.crew?.mara?.skill||'',orin:ctx.crew?.orin?.skill||'',pack:null,examined:[],fulfilled:[],
    note:'',flags:[],echoes:[],done:false};
}
function beginRoute(s,id){
  Object.assign(s,{route:id,phase:'pack',pack:null,fulfilled:[],examined:[],path:[maps[id].indexOf('S')],
    marker:null,pier:null,fight:null,flip:[],lit:[],align:null,flags:[],echoes:[],contours:false,losses:0});
}
function mapView(s){
  const road=s.route==='road',ready=has(s,'relay')&&has(s,'rescue');
  const items=[];
  if(!has(s,'rescue'))items.push(['harbor',road?'Lantern ferry':'Cable station',[105,123]]);
  if(!has(s,'relay'))items.push(['glass',road?'The glasshouse':'The sun mill',[210,53]]);
  if(has(s,'rescue')&&!s.hamlet)items.push(['village','Find Lowfern · favor',[163,91]]);
  if(ready&&!has(s,'vanes'))items.push(['watch','Signal watch',[305,113]]);
  if(has(s,'vanes'))items.push(['plot','Map the echoes',[305,113]]);
  return scene(routeName(s),'Pip’s field chart',
    has(s,'vanes')?'Use the two working bells to locate three buried rail posts.':
    ready?'You have the ferryman’s pass and a beam from the relay. The watch is open.':
    'The signal watch needs a ferryman’s pass and a sunbeam from the relay.',
    s.note||'Pip draws a dotted line. “All this way, and nobody marked a single house.”',
    items.map(([id,label],i)=>action(id,label,'',!i)),
    items.map(([id,label,at])=>spot(id,label,at)),
    'Explore the two banks in either order. Each helps you at the watch. You can follow a trail of letters to a missing hamlet before filing your map.');
}

function trailView(s){
  const a=trail(s);
  const complete=a.map[a.at]==='G'&&a.count===3,road=s.route==='road';
  const body='Flags '+a.count+' / 3  ·  '+Math.max(0,a.left)+' dry cord\n'+(a.count<3?'Touch a lit neighbor to visit all three flags.':'Reach the gold gate on the right edge.');
  const hazard=(road?'Floodwater':'A gust')+' moves each step. Red costs '+(s.pack==='line'?2:3)+' cord. Clear ground costs 1.';
  return scene(routeName(s),complete?'A way through':road?'Stepping stones':'Thread the crags',
    complete?(a.left>=0?'The line is dry! Orin gets a spare rescue line.':'The crossing holds. You can try a drier line or carry on.'):body,
    complete?'Pip writes the route in oilcloth. Every new ore crew can follow it.':a.left<0?'The cord is soaked. The survey can continue, but there’s no spare rescue line.':s.note||hazard,
    [complete?main('map','Stake the crossing'):main('safe','Suggest a step'),
     ...s.path.length>1?[action('undo','Back one step'),action('restart','Start a fresh line')]:[]],
    complete?[]:cells.filter(a.can).map(i=>spot('m'+i,'Move · '+a.cost(i)+' cord',point(i),true)),
    hazard+' Your marker is the tiny scout. Move one space at a time. Touch all three red pennants and finish at the gate with at least zero cord for an extra rescue line. There is no penalty for undoing a step, and a soaked line still reaches the pass.');
}

// Smallest remaining walk through all unvisited flags. A free hint never
// strands the player, even if they have run the cord out in a cul-de-sac.
function bestStep(s){
  const a=trail(s),gate=a.map.indexOf('G'),seen=new Set();
  const mask=i=>1<<a.posts.indexOf(i)&7;
  const queue=[[a.at,a.posts.reduce((bits,n)=>s.path.includes(n)?bits|mask(n):bits,0),null]];
  for(let k=0;k<queue.length;k++){
    const [at,flags,first]=queue[k],key=at+32*flags;
    if(seen.has(key))continue;
    seen.add(key);
    if(at===gate&&flags===7)return first;
    const ns=[at-1,at+1,at-7,at+7].filter(i=>a.map[i]&&a.map[i]!=='#'&&
      Math.abs(i%7-at%7)+Math.abs(Math.floor(i/7)-Math.floor(at/7))===1);
    ns.sort((i,j)=>a.cost(i)-a.cost(j));
    for(const n of ns)queue.push([n,flags|mask(n),first??n]);
  }
}
function shelterView(s){
  const p=s.pier;
  if(!remaining(s)){
    return scene('Postal service','Fourteen ashore',
      p.broken.length?'The nets held, though a railing gave way. Everyone’s safe.':'All four rails still stand. Tess gets their spare patch kit.',
      'The ferryman hands Pip his pass and points out a trail. “Lowfern is still up there.”',
      [main('leave','Take the pass'),...p.broken.length?[action('practice','Rehearse a safer rescue')]:[]]);
  }
  const status=p.ward>3?'Ward · '+(p.ward-3)+' left':p.ward?'Ward ready in '+p.ward+' turns':'Cast ward · 2 trips';
  const buttons=[{...action('ward',status,'',!p.ward),disabled:!!p.ward}];
  if(p.lines)buttons.push(action('line',p.armed?'Coil the line':'Throw a line · '+p.lines));
  const place=s.route==='road'?'Lantern ferry':'Cable station';
  const intro=s.route==='road'?'Tap a dock. Row 1 span and take a passenger on arrival.':'Tap a tower. Travel 1 span and lift a passenger on arrival.';
  return scene(place,remaining(s)+' to bring home',p.armed?'Tap any berth to rescue up to two people there.':intro,
    s.note||'Each storm hit breaks two boards. Mara can ward every railing for the next two trips.',buttons,
    p.people.flatMap((n,i)=>n?[spot('b'+i,seat(i)+' · '+n+' passengers',berth(i),true,82,88)]:[]),
    'Each tap moves one span toward a berth. Reach it or tap again there to take one passenger. The storm strikes after pickup, so a vacated berth is safe. A strike takes two of five boards. Broken railings still have nets. Keep all rails intact for a patch kit.\n\nMara wards against two hits, then recovers for three trips. Orin’s line pulls up to two people from any berth in one action. Neither preparing the line nor casting the ward advances the storm.');
}
function mirrorView(s){
  const b=beam(s),lit=s.lit.length;
  const title=['Follow the sun','One plate lit','Both plates lit'][lit];
  const text=['Tap mirrors to steer sunlight to either brass plate. The beam turns at each mirror.',
    'The relay is awake. Light the other plate too for an extra flare at the watch.',
    'Both mirrors at the watch can flash at once. Pip has a spare flare.'][lit];
  return scene('The light relay',title,text,
    s.note||'Mara shades her eyes. “See the gold light? It turns at the polished edges.”',
    [...lit?[main('record','Send the beam')]:[],...lit<2?[action('angle','Highlight a useful turn'),action('reset','Reset mirrors')]:[]],
    lit===2?[]:b.mirrors.map(i=>spot('r'+i,'Rotate mirror '+(i+1),point(i),true)),
    'The gold beam starts at the sun on the left. Tap a silver mirror to switch its angle. A slash reflects a rightward beam up. A backslash reflects it down. Any plate you light stays lit. The second plate is optional. Ask for a highlight whenever you need one.');
}
function combatView(s){
  const f=s.fight,damage=incoming(s);
  if(f.focus<0)return scene('Signal watch','The vanes fold',
    'Pip plants the receiver. Two bell notes cross the valley. Three points on the line answer.',
    '“There’s a sound after the sound,” says Pip. “Those rails are carrying it underground.”',[main('listen','Trace the echoes')]);
  if(!f.hp)return scene('Signal watch','Tripod down',
    'Pip snatches the glass before it hits the ground. Tess repairs the tripod and adds a sturdier foot.',
    'Try Guard when several strikes are due. A flare buys a beat to line them up.',
    [main('again','Try with reinforcement'),action('team','Let the crew defend it')]);
  const foe=f.vanes[f.focus];
  const stuff=f.gearOpen;
  return scene('Signal watch',stuff?'Pip’s satchel':'Hold the receiver',
    'Tripod '+f.hp+'/'+f.limit+' · Incoming '+damage+'\n'+vaneNames[f.focus]+' · '+foe.hp+' hull · strikes in '+foe.wait,
    s.note||'Tap a vane to aim. Its number counts down to a hit. Each attack or repair costs one beat.',
    stuff?[{...action('mend','Patch +'+f.heal+' · '+f.repair),disabled:!f.repair||f.hp===f.limit},
      {...action('flare','Flash · Delay all · '+f.pulse),disabled:!f.pulse},action('kit','Back to the fight')]:
    [main('bolt','Bolt · 4 to target'),
      {...action('arc',f.arc?'Arc · '+f.arc+' beats':'Arc · '+f.zap+' to all'),disabled:!!f.arc},
      {...action('guard',f.guard?'Guard · '+f.guard+' beats':'Guard · Return 3 per hit'),disabled:!!f.guard||!damage},
      action('kit','Patch or flash')],
    f.vanes.flatMap((v,i)=>v.hp?[spot('v'+i,'Target '+vaneNames[i],vaneSpots[i],true,76,94)]:[]),
    'Three old weather vanes strike the survey tripod. Tap a vane to inspect it. One bolt, arc, guard or repair advances one beat. A vane strikes at zero. Guard blocks all hits this beat and returns 3 to each attacker. Flash delays every attacker without spending a beat. Pip will catch the receiver if it falls.');
}

const letters=[
  {who:'A ribbon for my sister',to:0,clue:'“For the woman whose morning work makes the snow white, even in summer.”',opened:'Flour dust floats in the light. The baker uses the ribbon to tie up the next parcel.'},
  {who:'A pair of warm gloves',to:2,clue:'“For the gardener with a thousand singing children and not one lullaby.”',opened:'The beekeeper slips them on. “My little singers have a sweet tooth too.”'},
  {who:'Postage due',to:1,clue:'“For the woman who knows every door, even the ones with no number.”',opened:'Ina sets down a worn satchel. “Thirty years I’ve walked that ridge. Save me a seat, will you?”'}
];
const doors=[[69,107],[192,95],[316,108]];
const houseNames=['Bakery','Post office','Apiary'];
function villageView(s){
  const letter=letters[s.mail];
  if(!letter)return scene('Lowfern','A name on the map','Pip inks the missing village. Ina stamps the corner with the date of her first delivery.',
    letters[2].opened,[main('ink','Add Lowfern to the atlas')]);
  return scene('Lowfern',letter.who,letter.clue,
    s.note||'Pip unties the string. “Three letters. No addresses. Which door do we try?”',
    [action('ask','Look at the door signs'),action('later','Return to the chart')],
    doors.map((xy,i)=>spot('door'+i,'Knock at door '+(i+1),xy)),
    'Deliver the three parcels by matching each note to a household. A chimney sends up flour dust, the red-roofed post office carries every letter, and the hives belong to the beekeeper. A wrong knock costs nothing.');
}
function plotView(s){
  const discovered=s.flags.length;
  const candidates=possibilities(s);
  return scene('The lost railway','Resonance · '+discovered+' / 3',
    discovered===3?'Three stakes outline a sunken line from Lowfern to the river. Pip can mark the roof of the buried junction.':
      'Tap a square. Its number is the distance to a buried post, counting across and down.',
    s.note||'Pip watches two needles swing together. “Zero would mean we’re standing on top of it.”',
    discovered===3?[main('finish','Draw the line')]:[
      action('range',s.contours?'Hide possible squares':'Show possible squares'),
      action('sample','Ask Pip for a reading')],
    discovered===3?[]:candidates.filter(i=>!s.echoes.some(([x])=>x===i)).map(i=>spot('dot'+i,'Sound square '+(i+1),point(i),true)),
    'Each reading counts the distance to the next post in horizontal and vertical steps. Diagonals cost two. For a reading of 1, try the four neighbors. Your chart crosses off impossible spaces. When a post is found, both bells ring and the next search begins. Three marked posts reveal the line.');
}

export function view(s){
  const v=page(s);
  const group={choose:'Survey · The missing road',pack:'Field kit · One slot',map:'Expedition · Open the chart',
    harbor:'Rescue · Search the scene',rescue:'Rescue · Four shelters',glass:'Relay · Search the scene',
    relay:'Relay · Sun mirrors',watch:'Expedition · Signal watch',battle:'Signal watch · Turn based',
    village:'Optional favor · Lowfern',plot:'Pip’s atlas · Two bells',report:'Survey · Return to town'};
  return {...v,kicker:group[s.phase]||'Expedition · Survey'};
}
function page(s){
  const road=s.route==='road';
  const home=routeName(s);
  switch(s.phase){
    case 'choose':
      return scene('Beyond Reedbank','The missing road',
        'Two bells ring through the hills. If Pip can reach the signal watch, their echoes could reveal the buried railway.',
        '“My mother posted letters to Lowfern,” says Pip. “Why is it missing from every chart?”',
        [main('road',roadName,'Follow the old ferry through shifting floods.'),action('ridge',ridgeName,'Climb the windy pass above the cloud line.')],
        [spot('road',roadName,[96,128]),spot('ridge',ridgeName,[242,52])]);
    case 'pack':
      return scene(home,'What fits in the pack?',
        road?'Floodwater has covered the mileposts. An ore boat will need three flags and a clear trail through the marsh.':
          'The wind knocks gravel off the switchback. You need three survey flags and a safe path to the far gate.',
        s.tool==='lens'?'Lysa’s lens can read the first echo for us.':s.tool==='brace'?'Lysa’s brace keeps three extra lengths of cord dry.':'Pip rolls up the chart. “One tool each. I’m carrying the receiver.”',
        [main('line','Throwing line','Cheaper storm steps and one more rescue.'),action('mirror','Signal mirror','Extra flare and clearer search readings.')]);
    case 'trail':return trailView(s);
    case 'map':return mapView(s);
    case 'harbor':
      return scene(road?'Lantern ferry':'Cable station',road?'The escape skiff':'The hanging car',
        road?'Fourteen people on four docks. The ferryman waves a brass pass. A swell is heading for the railings.':
          'Fourteen people shelter in four cable towers. The ferryman has a rescue car. Gusts are tearing at the railings.',
        s.note||'“Look along the bank before we leave,” calls Orin. “A good knot could save us a trip.”',
        [main('launch',road?'Board the skiff':'Board the cable car'),action('map','Return to the chart')],
        sceneSpots(s,[['coil','Salvage cord',[64,125]],['post','Check the satchel',[285,91]]]));
    case 'rescue':return shelterView(s);
    case 'glass':
      return scene(road?'The glasshouse':'The sun mill','A mote of light',
        'A shaft of sunlight enters a relay beneath the roof. One live brass plate will wake the signal watch.',
        s.note||'Pip sees white wings against the cliff. “Moths? At this height?”',
        [main('align','Inspect the relay'),action('map','Return to the chart')],
        sceneSpots(s,[['ring','Trace the high ring',[74,51]],['slate','Read the slate',[287,117]]]));
    case 'relay':return mirrorView(s);
    case 'watch':
      return scene('Signal watch','Three iron birds','Iron vanes dive at anything that rings. You’ll need to defend the tripod while Pip mounts a receiver.',
        s.note||'One bird turns a red eye toward the glass. A brass feather lands at your feet.',
        [main('fight','Defend Pip'),action('map','Return to the chart')],
        sceneSpots(s,[['vine','Search the rubble',[73,120]],['egg','Inspect the nest',[316,76]]]));
    case 'battle':return combatView(s);
    case 'village':return villageView(s);
    case 'plot':return plotView(s);
    case 'report':{
      const other=road?ridgeName:roadName;
      return scene('The lost railway','Under the towpath',
        'Send the ore crew a map, or stay for another discovery before you leave.',
        s.hamlet?'Pip holds up the chart. Lowfern is on it now, and Ina’s mail route is drawn in red.':
          '“One more thing,” says Pip. “Somewhere above that line is a village nobody remembers.”',
        [main('send','File the survey'),...!s.hamlet?[action('village','Deliver Lowfern’s mail')]:[],
          ...s.routes.length<2?[action('other','Also chart '+other)]:[]],
        [],'Filing the map sends the location to the crew. Chart the other bank to reveal a second approach. You can also try the other tool. You can still find Lowfern on either route.');
    }
    default:return scene('Pip’s atlas','Filed','The map is safe.','The railway is marked.',[]);
  }
}
function sceneSpots(s,items){
  return items.filter(([k])=>!inspect(s,k)).map(([k,title,pos])=>spot(k,title,pos));
}
function refresh(s){battle(s);s.fight.hp+=s.losses*5;s.fight.limit=s.fight.hp;if(inspect(s,'vine'))s.fight.repair++}

function earned(s){
  return {route:s.route,relic:s.pack,bonuses:[...s.fulfilled],ring:inspect(s,'ring')};
}
function inspectSite(s,id){
  s.examined.push(id);
  s.note={
    coil:'Orin pulls a coil of silk line from the mud. One extra rescue throw.',
    post:'The satchel holds three letters marked Lowfern. A second strap gives the first shelter two more boards.',
    ring:'A mooring ring, high above the water. The moths around it carry glass sand. Pip takes a rubbing for Nia.',
    slate:'“One plate to wake the watch, two to fight the birds.” A scratched line marks a useful turn.',
    vine:'An intact iron plate. Tess adds a spare patch to Pip’s satchel.',
    egg:'A brass shell reads “Kite 5 · Moth 2 · Ram 7”. The ram hits hardest but has the longest windup.'
  }[id];
}

export function act(s,id){
  if(s.done||typeof id!=='string')return;
  const {actions,spots}=view(s);
  if(!actions.some(a=>a.id===id&&!a.disabled)&&!spots.some(a=>a.id===id))return;
  s.note='';
  if(id==='road'||id==='ridge'){beginRoute(s,id);return}
  if(id==='map'){
    if(s.phase==='trail'&&trail(s).left>=0)award(s,'trail');
    s.phase='map';return;
  }
  if(id==='village'){
    s.back=s.phase;s.phase='village';s.mail??=0;return;
  }
  switch(s.phase){
    case 'pack':s.pack=id;s.phase='trail';return;
    case 'trail':
      s.marker=null;
      if(id==='undo')s.path.pop();
      else if(id==='restart')s.path.length=1;
      else if(id==='safe'){
        s.marker=bestStep(s);
        s.note='The gold ring marks the shortest route. A longer path can keep more cord dry.';
      }else{
        const dest=Number(id.slice(1)),flag=maps[s.route][dest]==='*'&&!s.path.includes(dest);
        s.path.push(dest);
        if(flag)s.note='Pip checks the flag rope. Another marker for the ore crew.';
        else if(maps[s.route][dest]==='G')s.note='This gate leads on once all three flags are in place.';
      }
      return;
    case 'map':
      s.phase=id;
      if(id==='plot'&&s.flags.length===0&&!s.echoes.length)readings(s);
      return;
    case 'harbor':
      if(id==='launch'){
        launch(s);
        if(inspect(s,'coil'))s.pier.lines++;
        if(inspect(s,'post'))s.pier.railing[0]+=2;
        s.phase='rescue';
      }else inspectSite(s,id);
      return;
    case 'rescue':
      if(id==='leave'||id==='practice'){
        if(id==='practice'){s.phase='harbor';return}
        award(s,'rescue');
        if(!s.pier.broken.length)award(s,'rail');
        s.phase='map';s.note='With the pass comes a chance to follow the ferryman’s directions to Lowfern.';
      }else row(s,id);
      return;
    case 'glass':
      if(id==='align'){
        s.phase='relay';
        if(inspect(s,'slate'))s.align=nextMirror(s);
      }else inspectSite(s,id);
      return;
    case 'relay':
      s.align=null;
      if(id==='record'){award(s,'relay');s.phase='map';s.note='A bar of light crosses the rocks. The signal watch reflects a tiny gold star.'}
      else if(id==='angle')s.align=nextMirror(s);
      else if(id==='reset')s.flip=[];
      else{
        const i=Number(id.slice(1));
        s.flip=s.flip.includes(i)?s.flip.filter(x=>x!==i):[...s.flip,i];
        const b=beam(s),at=b.path.at(-1);
        if(b.plates.includes(at)&&!s.lit.includes(at)){s.lit.push(at);s.note='The plate catches. Its light will hold if the beam moves.'}
      }
      return;
    case 'watch':
      if(id==='fight'){refresh(s);s.phase='battle'}
      else inspectSite(s,id);
      return;
    case 'battle':
      if(id==='team'||id==='listen'){
        award(s,'vanes');s.phase='map';
        s.note='Pip lowers the receiver to the stone. The sound of steel reaches him through his boots.';
      }else if(id==='again'){s.losses++;refresh(s)}
      else if(id==='kit')s.fight.gearOpen=!s.fight.gearOpen;
      else {strike(s,id);s.fight.gearOpen=false}
      return;
    case 'village':
      if(id==='later'||id==='ink'){
        s.phase=s.back;
        if(id==='ink'){s.hamlet=true;s.note='Where the chart once said “unsettled”, Pip writes “Lowfern”.'}
      }else if(id==='ask')s.note='Flour smoke on the left. A red postbox in the middle. The hives on the right are humming.';
      else{
        const i=Number(id.slice(4)),letter=letters[s.mail];
        if(i===letter.to){s.mail++;s.note=letter.opened}
        else s.note=houseNames[i]+' · “Lovely to see you, but I don’t think that’s for us.”';
      }
      return;
    case 'plot':
      if(id==='range')s.contours=!s.contours;
      else if(id==='finish'){
        s.routes.push(earned(s));s.phase='report';
      }else{
        const points=possibilities(s);
        signal(s,id==='sample'?points[Math.floor(points.length/2)]:Number(id.slice(3)));
        if(!s.echoes.length&&s.flags.length<3)readings(s);
      }
      return;
    case 'report':
      if(id==='other')beginRoute(s,s.route==='ridge'?'road':'ridge');
      else if(id==='send'){
        const first=s.routes[0],both=s.routes.length===2;
        s.done=true;
        s.result={route:first.route,relic:first.relic,hamlet:s.hamlet,both,ring:s.routes.some(a=>a.ring),
          routes:s.routes,summary:(both?'Both passages':routeName({route:first.route}))+' mapped. '+(s.hamlet?'Pip put Lowfern back on the chart.':'The ore crew knows where to dig.')};
      }
  }
}
function readings(s){
  const note=s.note;
  if(s.pack==='mirror')signal(s,0);
  if(s.tool==='lens')signal(s,6);
  if(s.talent)signal(s,21);
  s.note=note;
}
export const episode={initial,view,act,paint};
