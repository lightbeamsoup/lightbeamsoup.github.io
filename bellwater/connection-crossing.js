// One timetable and lookahead for the live line and the portable rehearsal.
const histories = {
  depot: {label:'Freight wagon · Shared depots',
    detail:'Brin’s crew fits the spare while the freight wagon loads. Spend the depot’s part to move both iron loads at once.'},
  guide: {label:'Passenger coach · Open charts',method:'Send the pump over the pass',
    detail:'Your scout marks a shelf for Iven’s guide. The shared office can shift the pump onto a pack train beside one rail order.'},
  relief: {label:'Seasonal service · Safe passage',method:'Escort the class by water',
    detail:'A guard escorts the pupils and their letters on the local ferry beside one rail order. The public rescue berth stays clear.'},
  own: {label:'Free run · No outside help',detail:'Use only light trains or spend one order repairing the coupling. Both plans work with empty stores.'}
};
const tasks = {
  class:'Seat the class', pump:'Bring the pump', iron:'Haul half the iron',
  fix:'Repair coupling', heavy:'Haul all the iron', depot:'Fit spare and haul both',
  fitters:'Seat the late fitters', signal:'Bring the signal crew'
};
function status(orders) {
  const used=key=>orders.some(x=>x.split('+').includes(key));
  const iron=used('heavy')||used('depot')?2:orders.filter(x=>x.split('+')[0]==='iron').length;
  const pupils=used('class')||used('relief'),pump=used('pump')||used('guide');
  const extra=used('fitters')?'fitters':used('signal')?'signal':null;
  const assisted=used('guide')||used('depot')||used('relief');
  const error=!pupils&&orders.length>=2?'The pupils miss the second bell.':
    !pump&&orders.length>=3?'The pump misses the third bell.':
    orders.length>=4&&iron<2?'The foundry is still waiting for iron.':'';
  return {pupils,pump,iron,extra,fixed:used('fix')||used('depot'),assisted,error,
    complete:!!(pupils&&pump&&iron===2&&!error)};
}
function offers(town,orders){
  const s=status(orders);
  if(s.error||orders.length>=4)return [];
  const options=[];
  if(!s.pupils) options.push('class');
  if(!s.pump) options.push('pump');
  if(s.iron<2&&!s.fixed) options.push('iron');
  if(s.iron===0) {
    options.push(s.fixed?'heavy':'fix');
    if(town==='depot'&&!s.fixed)options.push('depot');
  }
  if(!s.extra)options.push('fitters','signal');
  if(!s.assisted && ((town==='guide'&&!s.pump)||(town==='relief'&&!s.pupils))){
    const other=town==='guide'?'pump':'class';
    options.push(...options.filter(x=>x!==other).map(x=>x+'+'+town));
  }
  return options;
}
function possible(town,orders) {
  if(status(orders).complete)return true;
  return offers(town,orders).some(x=>possible(town,[...orders,x]));
}
// A safe timetable can still fill every seat with required loads. Check
// for an extra crew separately, including a paired transfer this bell.
function guestPossible(town,orders){
  if(status(orders).extra)return possible(town,orders);
  return offers(town,orders).some(id=>guestPossible(town,[...orders,id]));
}
function explain(town,orders){
  const s=status(orders);
  if(s.error)return s.error;
  if(possible(town,orders))return '';
  if(!s.pupils&&orders.length===1)return 'The class needs the next bell. Too few orders remain for the other loads.';
  return 'Too few crossings left for the required loads.';
}
function undoCount(town,orders){
  let n=0;
  while(n<=orders.length&&!possible(town,orders.slice(0,orders.length-n)))n++;
  return n;
}
function describe(id){
  const [rail,side]=id.split('+');
  return tasks[rail]+(side==='guide'?' + pump by pass':side==='relief'?' + class by ferry':'');
}
const through={
  freight:{train:'Ironfall freight',boat:'Classroom launch',partner:'Iven and Sella',
    storm:'The pupils open their heated cabin to stranded travelers. You still need to move the pump.',
    plan:'Take the high road',manual:'Rig a haul line',later:'The launch keeps the school contract. Offer through tickets for the mountain coach.'},
  pupils:{train:'Larkspur pupils',boat:'Ore barge',partner:'Brin and Sella',
    storm:'The barge crane lands the pump. The families on the cold platform still need shelter.',
    plan:'Open the rail shelter',manual:'Escort everyone to the inn',later:'The barge keeps bulk freight. Offer a crane transfer for the last mile.'}
};
function lessons(town,orders){
  const s=status(orders),all={};
  if(s.extra==='signal')all.road='The signal crew marked the high road.';
  else if(town==='guide'&&s.assisted)all.road='The guide recorded the pass.';
  if(s.extra==='fitters')all.shelter='The fitters warmed the shelter.';
  else if(town==='relief'&&s.assisted)all.shelter='The pilots proved the shelter transfer.';
  return all;
}
function diversion(line,town,orders,policy){
  const choice=through[line],proof=lessons(town,orders);
  const needs=line==='freight'?'road':'shelter';
  const known=Boolean(proof[needs] && policy===needs);
  return {known,reason:known?proof[needs]:proof[needs]?'The crew knows this route but needs your approval.':'A new route needs a leader.',
    option:known||proof[needs]?choice.plan:choice.manual};
}
export {histories,tasks,status,offers,possible,guestPossible,explain,undoCount,describe,through,lessons,diversion};
