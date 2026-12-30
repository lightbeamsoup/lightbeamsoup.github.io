// The guild can fix a small shortage. Bulk work is reserved for infrastructure.
import {readFamily} from './family.js?v=25';
const choice=(v,ids)=>ids.includes(v)?v:null;
export function readLife(raw){
  return {
    family:readFamily(raw?.family),
    provision:raw?.provision===true,
    home:choice(raw?.home,['row','bank']),
    heat:choice(raw?.heat,['share','keep']),
    river:choice(raw?.river,['orchard','tide']),
    rail:choice(raw?.rail,['ironfall','larkspur']),
    priority:choice(raw?.priority,['flour','timber','ore'])||'mill'
  };
}
export function fieldLimits(s){
  if(s.car)return {timber:1,flour:1,ore:1};
  if(s.landing)return {timber:2,flour:1,ore:1};
  return {timber:6,flour:3,ore:0};
}
export const room=(s,stock)=>Math.max(0,fieldLimits(s)[stock]-s[stock]);
const local={
  timber:'The carpenters brace the ferry steps.',
  ore:'The smith replaces loose rivets on the quay.',
  flour:'The kitchen feeds the returning crews.'
};
export function deposit(s,stock,count){
  const stored=Math.min(count,room(s,stock));
  s[stock]+=stored;
  const shared=count-stored;
  return [stored?'+'+stored+' '+stock+' in store':'',shared?shared+' for neighbors. '+local[stock]:''].filter(Boolean).join(' · ');
}
export const mealPrice=s=>s.research?.active==='heat'?1:2;
export function lunchCost(s){
  const cost=mealPrice(s);
  return s.age.results.shift&&s.life?.provision&&!s.board?.favor&&s.flour>=3+cost?cost:0;
}
export function provision(s){
  if(!s.age.results.shift)return false;
  s.life.provision=!s.life.provision;
  return true;
}
export const priorities={
  mill:['Keep the usual run','Keep all mill, timber and ore production.'],
  timber:['Restock timber','Trade 1 ore for 2 timber on a shift with 10 timber or less.'],
  flour:['Fill the pantry','Hold 9 flour before using the winch. Trade 1 spare ore for 2 flour at 7 or less.'],
  ore:['Feed the foundry','Trade 2 flour for 1 ore on a shift with less than 9 ore.']
};
export function setPriority(s,id){
  if(!s.landing||!Object.hasOwn(priorities,id)||id==='ore'&&!s.age.results.gear)return false;
  s.life.priority=id;
  return true;
}
// The optional observer belongs to the forecast only. A blocked exchange
// records its reason without changing stock.
export function stockChange(s,record,id,amount,source,detail){
  s[id]+=amount;
  record?.(id,amount,source,detail);
}
function partner(s,record,id,name,limit){
  const delivers=s[id]<limit;
  const note=record&&('Adds 1 below '+limit+' '+id+'.'+(delivers?'':' Already at '+s[id]+'.'));
  stockChange(s,record,id,delivers?1:0,name,note);
}
// One exchange at most per genuine shift. Check thresholds after deliveries.
export function standingOrder(s,record){
  if(!s.landing||!s.life)return;
  const {priority:p,river,rail}=s.life;
  if(river==='tide')partner(s,record,'timber','Tide League',12);
  if(river==='orchard')partner(s,record,'flour','Orchard Keepers',6);
  if(s.age.results.gear){
    if(rail==='ironfall')partner(s,record,'ore','Ironfall',6);
    if(rail==='larkspur')partner(s,record,'timber','Larkspur',12);
  }
  if(p==='timber'||p==='flour'){
    const limit=p==='timber'?10:7;
    const trade=s.ore>2&&s[p]<=limit;
    const note=record&&('Trades 1 ore for 2 '+p+'. '+(trade?'Keeps 2 ore.':
      s[p]>limit?'At '+s[p]+' '+p+' after deliveries. Needs '+limit+' or less.':'Needs 3 ore to leave 2 in reserve.'));
    stockChange(s,record,'ore',trade?-1:0,priorities[p][0],note);
    stockChange(s,record,p,trade?2:0,priorities[p][0],note);
  }else if(p==='ore'&&s.age.results.gear){
    const trade=s.flour>=5&&s.ore<9;
    const note=record&&('Trades 2 flour for 1 ore. '+(trade?'Keeps 3 flour.':
      s.ore>=9?'At '+s.ore+' ore after deliveries. Needs less than 9.':'Needs 5 flour to leave 3 in reserve.'));
    stockChange(s,record,'flour',trade?-2:0,priorities[p][0],note);
    stockChange(s,record,'ore',trade?1:0,priorities[p][0],note);
  }
}
export function councils(s){
  const list=[],r=s.age.results;
  if(s.ending)list.push({id:'home',name:'A home for the boatbuilders',
    story:'The ferry can bring a family from Reedbank. Where should Nell and her sons build their first boat?',
    choices:[
      {id:'row',name:'Mill Row',detail:'Put their kitchen above the wheels. The family will teach children to shape wood in the yard.',result:'A little plane curls shavings beneath the kitchen window. The children are making boats.'},
      {id:'bank',name:'On the pilings',detail:'Give them the empty berth beside the quay. The family will run a landing for the night ferry.',result:'A light burns over the new steps. Nell saves a dry seat for the last traveler.'}
    ]});
  if(r.yard){
    const glass=r.yard.civic==='glass';
    list.push({id:'heat',name:'Who gets the last steam?',
      story:(glass?'The glasshouses have the first pipe. The night shift asks for a hot wash.':'The evening baths have the first pipe. The growers ask for heat for their seedlings.')+' Both groups have a plan for the return line.',
      choices:[
        {id:'keep',name:glass?'Heat the seed beds':'Keep the baths open late',detail:glass?'Protect the late crop. The fitters will carry wash water.':'Give every shift a warm bath. The growers will move their trays indoors.',result:glass?'Sol brings early tomatoes. The wash crew are still carrying buckets.':'The last fitter has a warm towel. Seed trays crowd the kitchens.'},
        {id:'share',name:glass?'Divert steam after dusk':'Warm the nursery at dawn',detail:'Share the return line. The first hall will close an hour earlier.',result:glass?'The night wash fills at sunset. Sol stacks blankets over the smallest plants.':'A warm pipe runs under the nursery trays. The bath attendant locks up early.'}
      ]});
  }
  return list;
}
export function vote(s,key,id){
  const q=councils(s).find(q=>q.id===key);
  if(!q||s.life[key]||!q.choices.some(c=>c.id===id))return false;
  s.life[key]=id;
  return true;
}
export function offers(s){
  const r=s.age.results,options=[];
  if(s.landing)options.push({key:'river',title:'A berth on the river',items:[
    {id:'orchard',purpose:'The orchard sends grain when flour runs low.',name:'Orchard Keepers',stock:'timber',cost:5,
      news:s.second?'Sol has planted the higher bank. A second harvest can travel by ferry.':'Sol wants timber for raised beds. The orchard is sending out its first boats.',
      benefit:'The mill gets 1 extra flour each shift below 6.',other:'Sol shares the harvest with a school up the river.'},
    {id:'tide',purpose:'Tugs bring extra timber when the woodpile runs low.',name:'Tide League',stock:'flour',cost:4,
      news:s.second?'A floating school follows the tugs. Ren is teaching on deck.':'The tugs have begun moving timber upriver. They need bread for the journey.',
      benefit:'The ferry brings 1 extra timber each shift below 12.',other:'The tugs carry wood to the floating school instead.'}
  ]});
  if(r.gear)options.push({key:'rail',title:'The workshop siding',items:[
    {id:'ironfall',purpose:'Mine wagons bring ore when the bins run low.',name:'Ironfall',stock:'timber',cost:6,
      news:r.shift?'A night crew has reopened the lower mine. Ivo sends a new wagon list.':'The mine needs pit props to reopen the lower seam.',
      benefit:'The mine sends 1 extra ore each shift below 6.',other:'Ivo signs a contract for the bridge upriver.'},
    {id:'larkspur',purpose:'The cutters send timber when the woodpile runs low.',name:'Larkspur',stock:'ore',cost:4,
      news:r.shift?'The first gang has crossed the ridge. The second needs new steel.':'Surveyors have found a dry slope where the cutters can work.',
      benefit:'The cutters send 1 extra timber each shift below 12.',other:'The cutters send their timber to the hill shelters.'}
  ]});
  return options;
}
export function trade(s,key,id){
  const item=offers(s).find(o=>o.key===key)?.items.find(i=>i.id===id);
  if(!item||s.life[key]||s[item.stock]<item.cost)return false;
  s[item.stock]-=item.cost;
  s.life[key]=id;
  return true;
}
export function neighbors(s){
  const r=s.age.results;
  const rows=[
    ['Mara and Nia',s.wheel?'A free afternoon beside the mill.':'The wheel still needs Mara’s hands.'],
    ...(s.orin?[['Orin’s ferry',s.landing?'The children can cross to school.':'A dry landing would make the ferry easier to board.']]:[]),
    ...(s.life.home?[['Nell and her sons',councils(s)[0].choices.find(c=>c.id===s.life.home)?.result||'Settling into their home.']]:[]),
    ...(r.forge?[['The foundry',r.apprentice?'Jo and Fen share a workbench.':'Fen can cast a bell. The bench has room for an apprentice.']]:[]),
    ...(r.yard?[['Growers and fitters',s.borough?.pipe?'Steam warms both the washroom and the growing beds.':councils(s).find(q=>q.id==='heat').choices.find(c=>c.id===s.life.heat)?.result||'The council has a request for the last of the steam.']]:[])
  ];
  return rows;
}
export function festivalLine(s){
  const voice=s.ending==='keeper'?'Pipkin taps the shell of a little brass bell.':'The keeper’s lamp catches every paper lantern.';
  const echoes=s.age?.results?.cCount;
  const answer=echoes?(echoes.keeper==='home'?'Eira answers with a seventh note from the quay.':'A seventh note travels down from Eira’s watchtower.'):s.car?'A whistle answers from the high line.':s.second?'The foundry answers over the water.':'A child on the far bank rings a spoon against a cup.';
  const hosts=s.life.home==='bank'?'Nell lights the landing.':s.life.home==='row'?'Toy boats float out from Mill Row.':'Nia sets a lantern adrift.';
  return voice+' '+answer+' '+hosts;
}
