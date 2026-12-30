import {person} from './company.js?v=46';
import {nations,relations,remember,milestone} from './neighbors.js?v=26';
export {milestone as onMilestone};
const pick=(value,choices)=>choices.includes(value)?value:null;
const plots=['hill','quay'];
export function readBorough(raw={}){
  const homes=pick(raw?.homes,plots),depot=pick(raw?.depot,plots);
  const accords={};
  for(const id of nations){
    const deal=pick(raw?.accords?.[id],['gear','freight']);
    if(deal)accords[id]=deal;
  }
  return {square:pick(raw?.square,['green','market']),homes,depot:depot===homes?null:depot,
    draft:pick(raw?.draft,Object.keys(plans)),pipe:raw?.pipe===true,
    shift:pick(raw?.shift,['pipe','evening','trial']),accords,
    quayVote:pick(raw?.quayVote,['yard','pilots']),valleyVote:pick(raw?.valleyVote,['kitchens','relays']),
    launchOverride:pick(raw?.launchOverride,['ward','library']),hearing:null,
    berth:pick(raw?.berth,['joint','league']),lift:pick(raw?.lift,['joint','hearths']),
    events:remember(raw?.events)};
}

export const plans={
  green:{key:'square',site:'green',title:'Willow green',cue:'Keep the river view open for everyone.',detail:'Keep the river view. Osa offers a better rate. Volunteers help survey crews.'},
  market:{key:'square',site:'market',title:'Market square',cue:'Make room for the bakers and feed more families.',detail:'Move stalls into the square. Two more families can count on food. Bakers help grain searches.'},
  cottages:{key:'homes',site:'hill',title:'Hillside cottages',detail:'Six homes on the upper lane. Freight will need to use the quay.'},
  lofts:{key:'homes',site:'quay',title:'Quayside lofts',detail:'Four homes above the shops and a rescue watch at the steps. Leave the hill for the depot.'},
  siding:{key:'depot',site:'hill',title:'Hillside siding',detail:'Route carts up the incline. Help on iron searches. Homes must go above the shops.'},
  lift:{key:'depot',site:'quay',title:'Quay hoist',detail:'Unload timber at the pier. Help on timber searches. Leave the hill for cottages.'}
};
export const plotJob={green:'survey',market:'flour',lofts:'rescue',siding:'ore',lift:'timber'};
export const groups={square:'The commons',homes:'New homes',depot:'Freight depot'};
const reserve={flour:3,timber:2,ore:2};
const cap={flour:24,timber:48,ore:24};
// Only a one-time commission may draw on neighbors' labor. Their goods go
// straight into the building or agreement and never enter tradeable stores.
const helpers={
  timber:['Carpenters','gather logs'],flour:['Bakers','bring grain'],ore:['Smiths','salvage iron'],
  rescue:['Pilots','guide a rescue'],survey:['Surveyors','scout a trail'],repair:['Fitters','mend a crossing']
};
function price(s,stock,n,kind){
  const floor=stock==='ore'&&s.third?0:reserve[stock];
  const short=Math.max(0,n-Math.max(0,s[stock]-floor));
  let help=null;
  if(short&&kind){
    const [name,job]=helpers[kind];
    const ready=[1,2].some(age=>s.board?.best?.[age+'-'+kind]>=4);
    help={kind,ready,due:n-short,name,detail:ready?
      'Spend '+(n-short)+' '+stock+'. '+name+' supply '+short+' directly from their workshop. Your trail record stays.':
      'Lead Wisp to '+job+' with a load of 2 or 3. '+name+' can cover the shortfall.'};
  }
  return {stock,n,price:n?n+' '+stock:'No supplies needed',
    help,reason:short?'Short by '+short+' '+stock+(floor?' after reserves.':'.'):''};
}
function pay(s,offer,assist){
  if(offer.blocked||(assist?!offer.help?.ready:offer.reason))return false;
  s[offer.stock]-=assist?offer.help.due:offer.n;
  return true;
}
export function quote(s,id){
  const p=plans[id],b=s.borough,active=s.research?.active;
  const fee=p.key==='depot'?price(s,'ore',active==='power'?4:5,'ore'):
    price(s,'timber',p.key==='square'?0:active==='masonry'?2:4,'timber');
  const occupied=p.key==='homes'?b.depot:b.homes;
  const blocked=b[p.key]?'Already placed.':!s.landing?'Reopen the landing to build.':
    p.key==='depot'&&!s.car?'Open the railway first.':
    p.site===occupied?'This parcel is occupied. The other site is clear.':'';
  return {...p,...fee,blocked,reason:blocked||fee.reason};
}
export function draft(s,id){
  if(id==='clear'){s.borough.draft=null;return true}
  if(!Object.hasOwn(plans,id)||quote(s,id).blocked)return false;
  s.borough.draft=id;
  return true;
}
export function build(s,id,assist=false){
  const b=s.borough;
  if(!Object.hasOwn(plans,id)||b.draft!==id)return false;
  const p=quote(s,id);
  if(!pay(s,p,assist))return false;
  milestone(s);
  b[p.key]=p.site;
  b.draft=null;
  return true;
}

// Capacity and interest only increase. Families move together, once their
// long-term needs can be met. An outing or a temporary shortage cannot evict.
export function census(s){
  const b=s.borough,r=s.age.results,glass=r.yard?.civic==='glass';
  const landing=Number(!!s.landing),train=Number(!!s.car),hall=Number(!!r.yard);
  const warm=!!(r.yard&&(glass||b.pipe||s.life.heat==='share'));
  const late=!!(r.yard&&(!glass||b.pipe||s.life.heat==='share'));
  const homes=24+4*landing+7*train+(b.homes==='hill'?6:b.homes?4:0)+(b.depot?5:0);
  const food=24+4*landing+10*train+(b.square==='market'?2:0)+(r.reedbank?2:0)+
    (s.life.river==='orchard'?2:0)+(warm?4:0);
  const jobs=24+4*landing+10*train+(s.taught?2:0)+(b.depot?4:0);
  const interest=24+2*landing+Number(!!s.life.home)*landing+Number(!!r.reedbank)+
    Number(!!s.second)*2+10*train+4*hall;
  const families=Math.min(homes,food,jobs,interest);
  const need=families===interest?'All interested families have homes.':
    families===homes?(!b.homes?'Open homes on one of the two parcels.':!b.depot?'A freight depot can supply the upper terraces.':'The last safe site is occupied.'):
    families===food?(r.yard&&!warm?'Connect the glasshouses to support the waiting families.':'Food routes are full. The growers need another steady supply.'):
    'The workshop needs more places for apprentices.';
  const wards=[
    {name:'Mill Row',mood:r.yard&&!warm?'Under strain':b.square?'Flourishing':'Settled',
      why:r.yard&&!warm?'The nursery is cold. Growers skip the seed exchange. A second pipe restores it.':
      b.square==='green'?'Surveyors meet under the willow after work.':b.square==='market'?'Bakers set aside grain for the market stalls.':'The mill feeds the original households.'},
    {name:'Foundry Bank',mood:r.yard&&!late?'Under strain':b.pipe||b.shift==='evening'?'Flourishing':'Settled',
      why:r.yard&&!late?'Eight night households miss the baths. Fitters need a hot wash before volunteering.':
        b.pipe?'Both halls have their own heat. Fitters can volunteer again.':b.shift==='evening'?'The late crew can sit down with their families.':
        r.yard?'The last crew can wash after work.':s.taught?'Fen teaches at the forge.':'The workbench closes before supper.'}
  ];
  const care=s.board?.service?.ward;
  for(const [i,key] of ['mill','bank'].entries()){
    const worker=care?.[key]?.member;
    if(!worker)continue;
    const ward=wards[i];
    if(ward.mood==='Settled')ward.mood='Flourishing';
    const short=ward.mood==='Under strain';
    if(short)ward.mood='Supported';
    ward.why+=' '+person(worker)+(i?' set up a hand pump for the late shift.':' opened a covered kitchen.')+
      (short?' The guild eases the strain. Only heat restores the full service.':'');
  }
  return {homes,food,jobs,interest,families,people:families*3,waiting:interest-families,need,warm,late,wards};
}

export const motions={
  evening:['Protect an evening','Give apprentices an evening off. They help rescue searches.'],
  trial:['Test Tess’s design','Use the shift for an ore hoist. The crew helps iron searches.'],
  pipe:['Connect both halls','Send the fitters to lay a second pipe. Keep both halls open.']
};
export function motion(s,id){
  const b=s.borough,c=census(s);
  const fee=price(s,'ore',id==='pipe'?(s.research?.active==='heat'?3:5):0,'repair');
  const votes=[['Mill Row',c.warm||id==='pipe','Heat for the nursery'],
    ['Foundry Bank',c.late||id==='pipe','Baths after the last shift'],
    ['Fen',id==='evening','An evening off']];
  const yes=votes.filter(v=>v[1]).length;
  const blocked=!s.age.results.yard?'Choose the first hall at the cinder lots.':
    !s.life.heat?'Settle the return line at Homes & council.':
    id==='pipe'&&b.pipe?'Both halls are connected.':id!=='pipe'&&b.shift?'The shift is committed.':
    yes<2?'Motion falls short. Another pipe would win both wards.':'';
  return {...fee,yes,votes,blocked,reason:blocked||fee.reason};
}
export function decide(s,id,assist=false){
  if(!Object.hasOwn(motions,id)||!pay(s,motion(s,id),assist))return false;
  const b=s.borough;
  if(!b.shift)b.shift=id;
  if(id==='pipe')b.pipe=true;
  return true;
}

export function contract(s,id){
  const p=relations(s,id);
  const fee=price(s,p.give,p.price,p.kind);
  const joint=['tide','orchard'].includes(id)?s.borough.berth==='joint':s.borough.lift==='joint';
  const load=price(s,p.give,joint?2:3);
  if(s[p.get]+2>cap[p.get])load.reason='Make room for both '+p.get+' before ordering.';
  return {...p,fee,load};
}
export function deal(s,id,mode,assist=false){
  if(!nations.includes(id)||!['gear','freight','ship'].includes(mode))return false;
  const p=contract(s,id);
  if(!p.known)return false;
  if(mode==='ship'){
    if(assist||p.signed!=='freight'||!pay(s,p.load))return false;
    s[p.get]+=2;
    return true;
  }
  if(p.signed||!pay(s,p.fee,assist))return false;
  milestone(s);
  s.borough.accords[id]=mode;
  return true;
}
export function boroughTool(s,kind){
  if(!s.borough)return null;
  return nations.map(id=>relations(s,id)).find(p=>p.known&&p.signed==='gear'&&p.kind===kind)?.tool||null;
}
export function boroughBonus(s,kind){
  const b=s.borough;
  if(!b)return null;
  const c=census(s);
  if(kind==='survey'&&b.square==='green')return 'Willow surveyors';
  if(kind==='flour'&&b.square==='market'&&(!s.age.results.yard||c.warm))return 'Seed exchange';
  if(kind==='timber'&&b.depot==='quay')return 'Quay hoist';
  if(kind==='rescue'&&(b.homes==='quay'||b.shift==='evening'))return b.homes==='quay'?'Loft watch':'Off-duty apprentices';
  if(kind==='ore'&&(b.depot==='hill'||b.shift==='trial'))return b.depot==='hill'?'Hill siding':'Trial hoist';
  if(kind==='repair'&&c.late)return 'Volunteer fitters';
  return null;
}

export function residents(s,light={}){
  const b=s.borough;
  if(!s.landing||!b)return [];
  const night=['night','dusk'].includes(light.phase);
  const list=[];
  if(b.square)list.push({id:'commons',label:'Mina at the commons',x:night?25:14,y:157,
    story:b.square+(night?'-night':'-day'),
    line:b.square==='market'?(night?'Mina wraps the last warm roll for the boatbuilders.':'Mina sets out tiny loaves stamped with a bell.'):
      (night?'Mina hangs a candle among the willow leaves.':'Mina lays a survey chain under the willow. “Hold this end?”')});
  if(b.homes||b.depot){
    const dock=b.homes==='quay'||b.depot==='quay';
    const here=night&&b.homes?b.homes:dock?'quay':'hill';
    list.push({id:'porter',label:'Kit the carter',x:here==='quay'?371:201,y:here==='quay'?127:78,
      story:night&&b.homes?'boots':b.depot===here?(b.lift==='joint'?'brake':'cart'):'baskets',
      line:night&&b.homes?'Kit sets muddy boots outside the door. Three little pairs are lined up beside them.':
        b.depot===here?(s.borough.lift==='joint'?'Kit traces the three marks on the lift brake.':'Kit runs a loaded cart over the boards. The wheels barely make a sound.'):
        'Kit stacks empty baskets for the morning boat. Upstairs someone is practicing the flute.'});
  }
  return list;
}
