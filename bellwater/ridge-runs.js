// A survey chain and an endless one-leg route. Terrain is fixed at departure.
// Each pass has a walkable spine. Only the cargo bonus needs a detour.
import {brushes,ink,mint,ivory,gold,shadow,wood} from './craft-art.js';

export const trailTools={
  line:'Carry 1 extra rope on every leg.',lamp:'Bring 1 extra light unless the river service covers it.',
  shield:'Start with 1 more energy and raise the cap by 1.',sail:'Cross two lanes without spending rope.',
  grip:'Pick up a spare rope at each gold flag.',cell:'Start each leg with 1 extra energy.',
  probe:'Recover up to 2 energy when you find the optional parcel.'
};
const lanes=['High','Middle','Low'],stocks=['timber','flour','ore'];
const goals=[
  ['Pine needles','timber','Bundle','Find two bundles. Cut across the ridge before the sawmill closes its gate.','#235b51','#61a25d'],
  ['Lantern stairs','rescue','Pupil','Find both pupils. Look for the watch at both crossings.','#5c4059','#cb7055'],
  ['Echo tunnel','ore','Sample','Collect two samples. The first unlocks the central gate.','#233051','#497697'],
  ['The windward oven','flour','Sack','Keep two sacks dry. At the lift a gust reverses the tide.','#8f4f3b','#e49553'],
  ['Two broken spans','repair','Bolt','Gather a bolt for each span. Fit one at each white gate.','#314047','#688580'],
  ['The last contour','survey','Mark','Take a reading on each bank. Cross the turning tide under guard.','#323260','#856fba']
];
const conditions=[
  ['cPostbag','Timber above the mist',[0,1]],
  ['cJunction','Children of the watch',[1,4]],
  ['cRide','The third assay',[2,0,3]],
  ['cCount','The red windmill',[3,2,1]],
  ['cSignature','No bridge at sundown',[4,3,5]],
  ['cStation','An atlas in the snow',[5,4,2]]
];
function random(seed){
  let x=seed;
  return n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x*n/4294967296)};
}
function start(t,ctx){
  const roll=random(t.seed+Math.imul(17539,t.leg)),kind=t.legs[t.leg],tool=ctx.town.board?.tool;
  let y=1;
  const spine=Array.from({length:7},()=>y=Math.max(0,Math.min(2,y+roll(3)-1)));
  const stops=[1,4],sweep=[1,3,5].includes(kind),gates=[2,4,5].includes(kind);
  const map=spine.map((lane,x)=>Array.from({length:3},(_,i)=>{
    if(sweep&&[2,5].includes(x)&&i===(x+kind+t.leg)%3)return 'guard';
    if(gates&&[3,6].includes(x))return 'gate';
    if(stops.includes(x))return lane===i||roll(4)===0?'cargo':roll(2)?'rock':'water';
    if(x===3&&kind===3)return 'gust';
    if(lane===i)return roll(3)?'grass':'fire';
    return ['fire','rock','water','rock','water','grass'][roll(6)];
  }));
  const caches=map.flatMap((col,x)=>col.map((v,i)=>!stops.includes(x)&&i!==spine[x]&&['grass','fire','rock','water'].includes(v)?[x,i]:null)).filter(Boolean);
  const [col,row]=caches[roll(caches.length)];
  map[col][row]='cache';
  const spare=Number(tool==='shield')+Number(ctx.facts.dedication==='passage'&&kind===1);
  const freight=ctx.facts.dedication==='freight'&&kind===2;
  Object.assign(t,{kind,map,x:0,y:1,route:[],items:0,tool,energy:3+spare+Number(tool==='cell'),cap:4+spare,rope:1+Number(tool==='line')+Number(freight),
    tide:roll(2),light:1+Number(tool==='lamp'||ctx.facts.brassService==='river'),mode:'walk',msg:''});
}
function tide(t,x){
  return (t.tide+x+Number(t.kind===3&&x>3))%2;
}
const names={grass:'Trail',fire:'Hearth',rock:'Scree',water:'Ford',guard:'Watch',gate:'Gate',cache:'Parcel',gust:'Gust'};
function move(t,y){
  const tile=t.map[t.x][y],high=tide(t,t.x),gap=t.tool!=='sail'&&Math.abs(y-t.y)>1;
  const cost=tile==='rock'?1:tile==='water'?high*2:0;
  const need=t.x<3?0:t.x<6?1:2;
  const missed=[1,4].includes(t.x)&&tile!=='cargo';
  const reason=missed?'Take a gold flag before leaving this bank':gap&&!t.rope?'No rope to cross two lanes':tile==='gate'&&t.items<need?'You need the gold flag from each bank':
    t.x===6&&t.items<2?'Both finds required to land':cost>t.energy?'Too tired · turn the tide or undo':'';
  const text={cargo:'Take '+goals[t.kind][2].toLowerCase()+' '+(t.items+1)+'/2',fire:'Recover up to 2 energy',
    water:high?'High water · −2 energy':'Low water · dry crossing',rock:'Loose rock · −1 energy',
    guard:'Intercept · use light, energy or rope',grass:'Clear path',gate:t.kind===4?'Fit bolt '+need:'Pass inspection',
    gust:'Next tide reverses',cache:'Optional parcel · +1 carried'}[tile];
  return {id:'lane'+y,label:lanes[y]+' · '+(tile==='cargo'?goals[t.kind][2]:names[tile]),
    detail:reason||text+(gap?' · use rope':''),disabled:!!reason,cost,gap,tile};
}
const help='Walk one column right. Cross two lanes with rope. Gold flags mark both required finds. A parcel is optional. Undo any wrong turn.';
// Check the remaining lane graph on demand. Energy, ropes and light
// are part of the search, so a blocked return can always be explained.
export function crossingHint(t,parcel=false){
  const seen=new Set();
  function find(s){
    if(s.x===7)return !parcel||s.parcels>t.parcels?[]:null;
    const key=[s.x,s.y,s.energy,s.light,s.rope,s.tide,s.parcels,s.mode].join('-');
    if(seen.has(key))return null;
    seen.add(key);
    const options=controls(s).actions.filter(a=>!a.disabled);
    options.sort((a,b)=>Number(b.tile==='cache')-Number(a.tile==='cache')||(a.cost||0)-(b.cost||0));
    for(const a of options){
      const next={...s,route:[...s.route]};
      act(next,a.id);
      const rest=find(next);
      if(rest)return [a.id,...rest];
    }
    return null;
  }
  return find(t);
}
function view(t){
  const v=controls(t);
  if(!['walk','watch'].includes(t.mode))return v;
  const cache=t.map.findIndex(col=>col.includes('cache'));
  const packed=t.route[cache]===t.map[cache].indexOf('cache');
  const extra=!packed&&cache>=t.x&&crossingHint(t,true);
  const route=extra||crossingHint(t);
  if(!route){
    v.quote='No route to both finds from here. Undo to the last fork and save rope or energy.';
    v.hint='Check the next gold flag before crossing. The rope reaches two lanes away. Undo returns the last tool you used.';
  }else{
    v.nextMove=route[0];
    const step=v.actions.find(a=>a.id===route[0]).label;
    const tip=packed?'Parcel aboard.':extra?'For the parcel and both flags,':'Parcel out of reach. Undo to the fork or continue for both flags.';
    v.hint=help+' '+tip+' '+(extra?'try ':'Next · ')+step+'.';
    v.notice=packed?'Parcel aboard.':extra?'The parcel and both flags still fit.':'Parcel missed · Undo to try again.';
    if(!packed&&!extra)v.quote=tip;
    if(cache===t.x&&!packed){
      for(const a of v.actions)if(a.tile&&a.tile!=='cache'&&!a.disabled)a.detail+=' · Pass the parcel';
    }
    if(t.x===6&&!packed&&t.legs.length>1&&t.leg===t.legs.length-1){
      for(const a of v.actions)if(a.tile&&a.tile!=='cache'&&!a.disabled)
        a.confirm='Finish the expedition without this parcel? Undo to try another route before leaving.';
    }
  }
  return v;
}
function controls(t){
  const title=goals[t.kind][0],name=goals[t.kind][2],status=['Leg '+(t.leg+1)+'/'+t.legs.length,'Energy '+t.energy,'Rope '+t.rope,'Light '+t.light,name+' '+t.items+'/2'];
  if(t.mode==='pack')return {title:'Where shall we go?',
    body:'Take both finds for 2 units or detour for a third. Stores top up to 1. Neighbors use the rest.',
    hint:'No fare. The map changes on a successful return.',status:['Trail '+(t.serial+1)],
    actions:stocks.map((k,i)=>({id:k,label:'Bring '+k,detail:goals[t.options[i]][0]+' · '+goals[t.options[i]][3]}))};
  if(t.mode==='pass')return {title:'Over the pass',body:t.msg,quote:'Wisp waits at the cairn. The next ridge catches the last of the light.',status,
    actions:[{id:'cross',label:'Take the next trail',detail:goals[t.legs[t.leg+1]][3],primary:true}]};
  if(t.mode==='watch')return {title:'The watch turns',body:'The sentry covers the crossing. How do you slip past?',status,hint:'Only this lane is guarded. You can undo and take another path.',
    actions:[{id:'flash',label:'Mirror the signal',detail:'Spend 1 light · preserve energy',disabled:!t.light},{id:'duck',label:'Climb underneath',detail:'Spend 1 energy · keep your light',disabled:!t.energy},{id:'loop',label:'Rig a decoy',detail:'Spend 1 rope · gain 1 light',disabled:!t.rope}]};
  const actions=lanes.map((_,i)=>move(t,i));
  for(const a of actions)if(a.tile==='guard'&&!t.light&&!t.energy&&t.rope<=Number(a.gap)){a.disabled=true;a.detail='No light, energy or spare rope'}
  const spots=actions.flatMap((a,i)=>a.disabled?[]:[{id:a.id,label:a.label,x:62+48*t.x,y:38+47*i,w:44,h:42,bare:true}]);
  actions.push({id:'turn',label:'Change the tide',detail:'Spend 1 light · swap high and low water everywhere',disabled:!t.light});
  return {title,body:goals[t.kind][3],quote:t.msg||help,hint:help,status,actions,spots};
}
function advance(t){
  t.route.push(t.y);
  if(++t.x===7){
    t.msg='Both finds safe · '+t.parcels+'/'+t.legs.length+' parcels on board.';
    if(t.leg===t.legs.length-1)t.done=true;
    else t.mode='pass';
  }else t.mode='walk';
}
function act(t,cmd,ctx){
  if(t.mode==='pack'){
    t.stock=cmd;t.legs=[t.options[stocks.indexOf(cmd)]];return start(t,ctx);
  }
  if(cmd==='cross'){t.leg++;return start(t,ctx)}
  if(t.mode==='watch'){
    if(cmd==='loop'){t.rope--;t.light++}
    if(cmd==='duck')t.energy--;
    if(cmd==='flash')t.light--;
    t.msg='The watch returns to its post.';return advance(t);
  }
  if(cmd==='turn'){t.tide=1-t.tide;t.light--;t.msg='The sluice turns. Check the fords ahead.';return}
  const y=Number(cmd.at(-1)),m=move(t,y);
  t.y=y;t.rope-=Number(m.gap);t.energy-=m.cost;t.msg=m.detail+'.';
  if(m.tile==='guard'){t.mode='watch';return}
  if(m.tile==='fire'||m.tile==='cache'&&t.tool==='probe')t.energy=Math.min(t.cap,t.energy+2);
  if(m.tile==='cargo'){t.items++;if(t.tool==='grip')t.rope++}
  if(m.tile==='cache')t.parcels++;
  advance(t);
}
function paint(c,t,ctx,time){
  const {wash,box,line,disc,label,glow}=brushes(c.canvas);
  const [,,,,dark,light]=goals[t.kind];
  wash(0,0,384,180,dark,'#1a2b43');
  for(let i=0;i<43;i++){
    const x=i*9,h=8+Math.sin(i*37)*8;
    for(let j=0;j<19-h;j++)box(x-j,h+j,2*j+1,1,j<3?ivory:light);
    box(x+1,162,2,14,shadow);
    for(let j=1;j<4;j++)disc(x+1,157+j*4,j+1,dark,3);
  }
  if(t.mode==='pack'){
    disc(206,69,37,gold);glow(206,70,72,'#ffc473aa');
    for(let i=0;i<9;i++){
      const x=i*51,y=54+Math.sin(i*7.4)*25;
      for(let a=0;a<50;a++){
        box(x-a,y+a,2*a+1,1,light);
        box(x,y+a,a+1,1,dark);
        if(a<9)box(x-a,y+a,2*a+1,1,ivory);
      }
    }
    for(let i=0;i<2;i++)for(let x=0;x<384;x++)box(x,111+i*31+Math.cos(i+x/40)*17,1,90,i?ink:dark);
    glow(175,99,27,gold);disc(175,98,6,ivory);disc(177,96,2,ink);box(179,90,2,4,ivory);
    label(192,161,'Trail '+(t.serial+1)+'   ·   Choose a load',gold,12);return;
  }
  for(let x=0;x<7;x++)for(let y=0;y<3;y++){
    const a=62+48*x,b=38+47*y,v=t.map[x][y],flag=v==='cargo',active=x===t.x;
    if(x<6)for(let i=Math.max(0,y-1);i<=Math.min(2,y+1);i++)line(a,b,a+48,38+47*i,light);
    box(a-21,b-19,43,40,ink);
    box(a-20,b-18,41,37,active?mint:flag?gold:light);
    box(a-18,b-16,37,33,active?'#1b494d':x<t.x?shadow:dark);
    const col=flag||v==='cache'?gold:v==='guard'?'#ff9184':ivory;
    if(flag){line(a-4,b-12,a-4,b+1,ivory);for(let i=0;i<=9;i++)box(a-3+i,b-12,1,7-i/2,gold)}
    if(v==='water')for(let i=0;i<2;i++)for(let j=0;j<16;j++)box(a-8+j,b-8+3*i+Math.sin(j*.7),1,2,mint);
    if(v==='guard'){disc(a,b-6,8,ink);box(a-6,b-8,13,4,wood);box(a-1,b-9,3,5,gold)}
    if(v==='fire'||v==='cache'){glow(a,b-6,12,gold);disc(a,b-6,3,ivory,5);if(v==='cache')line(a-6,b-6,a+6,b-6,ivory)}
    if(v==='rock')for(let i=0;i<3;i++)disc(a-6+i*5,b-4-3*(i%2),4,'#bcb0ae');
    if(v==='grass'||v==='gust')for(let i=-2;i<=2;i++)line(a+i*2,b-2,a+i*3+2,b-7-Math.abs(i),mint);
    if(v==='gate')for(let i=-1;i<=1;i++)box(a+i*5-1,b-11,3,10,gold);
    label(a,b+8,flag?goals[t.kind][2]:v==='water'?tide(t,x)?'−2':'Dry':names[v],col,9);
  }
  t.route.forEach((y,x)=>line(14+48*x,38+(t.route[x-1]??1)*47,62+48*x,38+y*47,mint,2));
  const x=14+48*(t.x+Number(t.mode==='watch')),y=38+t.y*47+Math.sin(time*3);
  glow(x,y,17,gold);disc(x,y,6,ivory);box(x+2,y-2,2,3,ink);
  label(192,166,'→   '+(t.mode==='pass'?'Pass reached':'Gold flags '+t.items+'/2   ·   Parcels '+t.parcels+'   ·   '+(tide(t,t.x)?'High water':'Low water')),ivory,11);
}
function initial(ctx,legs,i){
  const serial=ctx.serial||0,seed=(Number(ctx.town.seed)||13)+Math.imul(3917,serial+7)+i*9179;
  const t={leg:0,serial,seed,legs,kind:legs[0]??5,parcels:0,mode:'pack'};
  if(legs.length)start(t,ctx);
  else{const r=random(seed);t.options=stocks.map(()=>r(6))}
  return t;
}
const arrivals=['The mill has a dry trail and the watch has the pupils’ names.','Both children cross a mended span.','A ridge sample proves the new oven lining.','The school opens a bread run for storm days.','Both spans carry the survey party before nightfall.','The snow route joins the atlas.'];
export const ridge=conditions.map(([after,title,legs],i)=>({
  id:'ridge'+(i+1),after,title,job:goals[legs[0]][1],
  teaser:legs.map(k=>goals[k][0]).join(' → ')+'. '+goals[legs[0]][3],
  initial:ctx=>initial(ctx,legs,i),view,act,paint,
  result:t=>({summary:arrivals[i]+' '+t.parcels+'/'+legs.length+' extra parcels delivered to the high camps.',['ridgeParcels'+i]:t.parcels})
}));
export const ramble={
  id:'ridgeRamble',title:'Wisp’s high trails',after:'cPostbag',job:'survey',teaser:'Choose a cargo and trace one new trail. Field limits apply.',
  initial:ctx=>initial(ctx,[],6),view,act,paint,
  result:t=>({summary:'Trail '+(t.serial+1)+' · '+goals[t.kind][0]+'.',ridgeStock:t.stock,ridgeLoad:2+t.parcels})
};
