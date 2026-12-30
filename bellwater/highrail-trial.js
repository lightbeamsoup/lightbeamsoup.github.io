import {equipment,button as b,next,spot,index,range} from './highrail-core.js';
export {trialPaint as paint} from './highrail-drive.js?v=46';

export const titles=['Passenger run','Freight run','Joint service'];
const jobs=[
  [['Ina',1,1],['Piano',3,0],['Twins',2,1],['Porter',2,1],['Mail',1,0],['Hikers',3,1]],
  [['Steel',3,0],['Ada',1,1],['Bolts',2,0],['Tools',2,0],['Bread',1,0],['Stone',3,0]],
  [['Choir',2,1],['Crates',2,0],['Fen',1,1],['Gears',3,0],['Herbalist',2,1],['Grain',2,0]]
];
export function manifest(s){
  const run=s.runs[s.run];
  return jobs[run].map(([name,weight,people],i)=>{
    if(run===2&&i===2&&!s.k.fen)return ['Ivo',weight,people];
    if(run===2&&i===1)return [s.k.glass?'Glass':'Soap',weight,people];
    return [name,weight,people];
  });
}
export function weight(s){
  let front=0,rear=0,people=0;
  const cargo=manifest(s);
  s.load.forEach((j,i)=>{
    const [,tons,p]=cargo[j];
    if(i<2)front+=tons;else rear+=tons;
    people+=p;
  });
  return {front,rear,people};
}
function extras(s){
  const run=s.runs[s.run];
  const {front}=weight(s),light=front===3,heavy=front===5;
  const late=s.load.includes(5),early=s.load.includes(4);
  const steam=Number(light)+Number(early&&run===1)+Number(late&&run===2);
  const stops=Number(heavy)+Number(early&&run===2);
  const sight=Number(late&&run===0);
  const parts=Number(early&&run===0)+Number(late&&run===1);
  return {steam,stops,sight,parts};
}
const conditions=['3 seats + 1 parcel','1 seat + 3 parcels','2 seats + 2 parcels incl. gears'];
const offers=[['spare','sight'],['steam','spare'],['stop','steam']];
export function issue(s){
  const {front,rear,people}=weight(s),run=s.runs[s.run];
  if(s.load.length<4)return 'Choose '+(4-s.load.length)+' more.';
  if(people!==[3,1,2][run])return 'Check the mix.';
  if(run===2&&!s.load.includes(3))return 'Missing gears.';
  if(front!==rear)return 'Uneven axles.';
  if(front>5||front<3)return 'Axles outside the safe range.';
  return '';
}
// Within each axle the two tickets are interchangeable. Keep a single
// representative per pair, but accept either picking order in the preview.
const loads=[];
function balancedLoads(s){
  const run=s.runs[s.run];
  if(!loads[run]){
    const pairs=jobs[run].flatMap((_,i)=>jobs[run].flatMap((_,j)=>i<j?[[i,j]]:[]));
    loads[run]=pairs.flatMap(front=>pairs.flatMap(rear=>{
      const load=front.concat(rear);
      return new Set(load).size===4&&!issue({...s,load})?[load]:[];
    }));
  }
  return loads[run];
}
export function ticketPlan(s){
  let plans=balancedLoads(s),kept=0;
  for(const ticket of s.load){
    const start=kept<2?0:2;
    const options=plans.filter(load=>load[start]===ticket||load[start+1]===ticket);
    if(!options.length)break;
    plans=options;
    kept++;
  }
  const undo=s.load.length-kept;
  // Preserve the player's own order in the optional hint.
  const picked=s.load.slice(0,kept);
  // A blocked selection shows the targets left after the suggested rewind.
  // Axle weights alone are insufficient. Some ticket pairs never fit together.
  const cargo=jobs[s.runs[s.run]];
  const weights=[...new Set(plans.map(([a,b])=>cargo[a][1]+cargo[b][1]))].sort();
  return {count:undo?0:plans.length,undo,weights,plans,example:picked.concat(plans[0].filter(t=>!picked.includes(t)))};
}
function gain(s,pack){
  const base=provisions(s.k);
  const names={steam:'steam',buffer:'stop',sight:'sight',spares:'spare'};
  const bonus=Object.keys(names).filter(k=>base[k]<pack[k]).map(k=>'+'+(pack[k]-base[k])+' '+names[k]);
  return bonus.length?bonus.join(', '):'No extra supplies';
}
function benefits(s){
  const pack=provisions(s.k,extras(s));
  const stops=pack.buffer+(pack.buffer===1?' stop':' stops');
  const spares=pack.spares+(pack.spares===1?' spare':' spares');
  return gain(s,pack)+'. Start with '+pack.steam+' steam · '+stops+' · '+pack.sight+' sight · '+spares+'.';
}
function dockPreview(s,list,{plans,weights,undo}){
  const rows=new Set(),steam=provisions(s.k).steam;
  let capped=false;
  for(const load of plans){
    const train={...s,load},extra=extras(train),pack=provisions(s.k,extra);
    if(steam+extra.steam>pack.steam)capped=true;
    const tickets=[4,5].filter(i=>load.includes(i)).map(i=>list[i][0]);
    const bonus=gain(s,pack);
    rows.add(weight(train).front+' per axle'+(tickets.length?' · '+tickets.join(' + '):'')+' → '+bonus);
  }
  const possible=[];
  // A light freight train always carries bread. At seven starting steam
  // these two bonuses share the last notch on the gauge.
  if(weights.includes(3)&&!capped)possible.push('3 per axle +1 steam');
  if(weights.includes(5))possible.push('5 per axle +1 stop');
  for(const i of [4,5]){
    if(plans.some(load=>load.includes(i)))possible.push(list[i][0]+' +1 '+offers[s.runs[s.run]][i-4]);
  }
  if(capped)possible.push('Steam caps at 8');
  return {
    targets:weights.length===3?weights[0]+', '+weights[1]+' or '+weights[2]:weights.join(' or '),
    quote:possible.length?'Possible bonuses · '+possible.join(' · '):'No extra supplies',
    hint:(undo?'After undoing '+undo+', the':'The')+' remaining bonus combinations (steam caps at 8)\n'+[...rows].sort().join('\n')
  };
}
// Grade, lowest and highest acceptable speed at the far end of a section.
const charts=[
  [[1,2,3],[-1,3,4],[0,2,3],[-1,2,3],[1,3,4],[1,2,3],[-1,1,2]],
  [[-1,2,3],[-1,3,4],[1,2,3],[0,3,4],[1,2,3],[-1,2,3],[0,1,2]],
  [[0,3,4],[1,3,4],[-1,2,3],[-1,2,3],[1,1,2],[1,3,4],[-1,2,3],[0,1,2]]
];
export function grades(s){
  const run=s.runs[s.run];
  const v=charts[run].map(x=>x.slice());
  if(s.k.road==='gallery')v[3]=[-2,2,3];else v[3]=[2,2,3];
  if(s.branch==='spur'){
    v[4]=[0,1,2];v[5]=[-1,2,3];
  }
  if(s.branch==='fast'||s.escorted){
    v[4]=[1,3,4];v[5]=[0,3,4];
  }
  // Rebuild on every preview and crossing so the gradient in the chart
  // and the speed on each control always match, including after the fork.
  if(s.trestle?.run===s.run)v[s.trestle.section][0]=0;
  return v;
}
export const commands=['coast','steam','brake'];
export function predict(s,cmd){
  const [grade,min,max]=grades(s)[s.section];
  const gain={coast:0,steam:2,brake:-2}[cmd];
  const speed=Math.max(0,Math.min(7,s.speed+grade+gain));
  return {speed,grade,min,max,safe:speed>=min&&speed<=max};
}
const badge=g=>g>0?'Downhill +'+g:g<0?'Uphill '+g:'Level track';
function load(s){
  s.load=[];s.phase='manifest';s.section=0;s.branch=null;s.line='';
}
function finishRun(s){
  s.records.push({run:s.runs[s.run],load:[...s.load],branch:s.branch,saves:s.saves});
  s.phase='arrived';
}
export function initial(ctx){
  const k=equipment(ctx);
  return {phase:'station',k,runs:k.people?[0,1,2]:[1,0,2],run:0,records:[],
    attempts:0,load:[],section:0,saves:0,spares:0,branch:null,link:null};
}
export function provisions(k,extra={steam:0,stops:0,parts:0,sight:0},help=false){
  return {
    steam:Math.min(8,3+extra.steam+Number(k.rig)+Number(k.torque)+Number(k.gauge)+Number(k.fen)),
    buffer:1+extra.stops+k.guards+Number(k.ward)+Number(k.lining)+Number(!k.freed)+Number(help),
    spares:k.parts+extra.parts+Number(k.charm)+Number(k.treaty),
    sight:2+extra.sight+k.scouts+Number(k.field)+Number(k.freed)+Number(k.lantern)
  };
}
function drive(s,help=false){
  const k=s.k;
  delete s.escorted;delete s.charted;
  Object.assign(s,provisions(k,extras(s),help));
  s.speed=2;s.section=0;s.saves=0;s.branch=null;s.log=[];s.phase='drive';
  s.line=k.freed?'Hallow points out the line of the old embankment. +1 section of sight.':'Tess locks the second brake shoe into place. One extra safety stop.';
}
function driveView(s,base){
  const v=grades(s),[g,min,max]=v[s.section];
  const hint='Enter the next section inside its target speed. Add the grade to your current speed, then coast (+0), feed steam (+2) or brake (−2). Steam costs 1. '+(s.charted?'Braking recovers 1 steam, coasting 2.':'Braking or coasting recovers 1.')+' Amber marks show the target range.\n\n'+
    'If you miss the limit a guard catches the train, using a stop. Without any stops, go back one section, or fit a spare to cross safely. Try this run again at any time from a missed limit.\n\n'+
    'The gauge, rigging, torque and Fen each grant starting steam. The lantern, field standard, scouts and Hallow show more track. Guards, lining, ward and brake shoes supply stops. The charm and the family in the cab add spares.\n\n'+
    'Nia’s chart\n'+v.slice(s.section,s.section+s.sight).map(([g,lo,hi],j)=>(s.section+j+1)+' · '+badge(g)+' · Aim for '+lo+'–'+hi).join('\n');
  return {...base,title:'Speed '+s.speed+' · Aim for '+min+'–'+max,
    body:badge(g)+' · '+(s.section+1)+'/'+v.length+'\nSteam '+s.steam+' · Stops '+s.buffer+' · Spares '+s.spares,
    quote:s.line,hint,
    actions:commands.map((id,i)=>{
      const n=predict(s,id).speed;
      return b(id,['Coast','Use steam','Brake'][i]+' → '+n,[s.charted?'Recover 2 steam':'Recover 1 steam','Spend 1 steam','Recover 1 steam'][i],false,id==='steam'&&!s.steam);
    })};
}
export function supply(s){
  const demands=s.k.glass?[1,1,3,2,1,2]:[2,1,1,3,1,2];
  const max=6;
  let stock=4,spent=0,low=false,high=false;
  const list=demands.map((n,i)=>{
    const add=stock<=s.trigger?s.batch:0;
    stock+=add;spent+=add;
    if(stock>max)high=true;
    stock-=n;
    if(stock<0)low=true;
    return {n,add,stock};
  });
  const safe=!low&&!high&&stock>=2&&spent<=10;
  return {list,stock,spent,low,high,safe};
}
function depot(s,base){
  const owner=s.k.fen?'Fen':'Ivo';
  const v=supply(s);
  const hint='The cabinet begins at 4 parts and holds 6. Before each shift, if stock is at or below the trigger, the drive sends one batch. Then the crew draws the number shown above the shelf. Each column shows the resulting stock.\n\nAvoid a shortage or overfill, finish with at least 2 and use at most 10 new parts. Try a trigger of 3 with a batch of 2.';
  const reason=v.high?'An order overfills the cabinet.':v.low?'The crew run out of parts.':v.stock<2?'Leave at least 2 parts in reserve.':v.spent>10?'The drive can only deliver 10 parts.':'Ready for all six shifts.';
  return {...base,kicker:'Spare parts · '+owner+'’s shift',title:'A cabinet that refills',
    body:'Order a batch before a shift if stock ≤ trigger. '+reason,quote:'Start at 4. Hold up to 6. New parts '+v.spent+'/10. Reserve '+v.stock+'. “I can run this myself,” says '+owner+'.',hint,
    actions:[b('trigger','Trigger · '+s.trigger+'/5','Cycle the stock level.'),b('batch','Batch · '+s.batch+'/4','Cycle the delivery size.'),b('adopt','Hand off to '+owner,'',true,!v.safe)]};
}
export function view(s){
  const run=s.runs[s.run];
  const base={place:titles[run],kicker:'Carriage trial · '+(s.run+1)+' / 3'};
  if(s.phase==='station'){
    const line=['Three passenger tickets, one parcel. The twins travel together on a single ticket.',
      'Three freight orders, one seat. Leave a place for Ada. She knows how to handle the brake.',
      'There’s room for a mixed train. Carry a replacement gear set over the pass with two travelers.'][run];
    return {...base,title:['The first passengers','The freight orders','The last consignment'][run],body:line,
      quote:s.run===0?'The old crew put their familiar car on the line first. “Let’s see how it handles the mountain.”':
        s.run===1?'“We can do that with the other car, too,” Nia says. She hands over a clean page.':'“A train is fine,” says the station keeper. “How do I fix my gate when you’ve gone home?”',
      actions:[next('board','Open the loading dock','Balance two axles and take the grade.')]};
  }
  if(s.phase==='manifest'){
    const {front,rear,people}=weight(s),reason=issue(s),list=manifest(s),plan=ticketPlan(s);
    const {count,undo,example}=plan,dock=dockPreview(s,list,plan);
    const retry='Undo '+undo+' ticket'+(undo===1?'':'s');
    const seats=[3,1,2][run];
    const problem=people>seats?'Too many seats.':s.load.length-people>4-seats?'Too many parcels.':
      run===2&&!s.load.includes(3)&&s.load.length-people===2?'Leave room for gears.':
      !plan.weights.includes(front)?'Front axle out of range.':
      s.load.length===4?reason:'No matching rear load.';
    const quote=undo?problem+' '+retry+' to recover, or tap a ticket to remove it.':
      reason?count+' load'+(count===1?'':'s')+' · '+dock.quote+'.':
      'Balanced · '+benefits(s);
    return {...base,title:'Balance two axles',body:conditions[run]+'. First two in front. Match '+dock.targets+' each. Front '+front+' · Rear '+rear+'.',
      quote,
      actions:[b('run','Take the controls','',!undo,!!reason),
        b('undo','Undo last ticket',s.load.length===4?'New ticket replaces the last.':'Tap a ticket to add or remove it.',!!undo,!s.load.length),
        b('clear','Empty both cars')],
      spots:list.map(([name,n,p],j)=>{
        const slot=s.load.indexOf(j);
        const where=slot<0?s.load.length===4?'Replace last ticket':'Add ticket':slot<2?'Remove from front':'Remove from rear';
        return spot('pick-'+j,name+' · '+(p?'seat':'parcel')+' · '+n+' · '+where,66+j%3*126,61+Math.floor(j/3)*75,118,65);
      }),
      hint:'The first two tickets go over the front axle. The next two go over the rear axle. Match the total weight on both. A group travels on one passenger ticket. Tap again to remove a choice. If full, a new ticket replaces the last one. White marks show possible axle totals. Undo any red tickets first.\n\n'+dock.hint+
       '\n\n'+(undo?retry+'. ':'')+'One working order is '+example.map(i=>list[i][0]).join(', ')+'.'};
  }
  if(s.phase==='drive')return driveView(s,base);
  if(s.phase==='stop')return {...base,title:'At the catch siding',body:'The train is safe. Try again, make a repair or let the crew guide the train on foot.',
    quote:'The station keeper hands Nia a pencil. “Try doing the grade first. Add or take off two after that.”',
    actions:[next('again','Try this section again'),b('fix',s.spares?'Use a spare · '+s.spares:'Walk the train through',s.spares?'Cross and gain 1 steam.':'Cross with no steam recovery.'),b('restart','Restart this run','An extra safety stop.') ]};
  if(s.phase==='fork'){
    const who=['School lane','The timber spur','Station cottages'][run];
    const errand=[s.load.includes(0)?'A class wants to see Ina off.':'A class wants to wave to the twins.','The lumber crew can take the old brake shoes.','The night shift at the station needs supper.'][run];
    return {...base,title:who,body:errand+' Take the spur to help, or remain on the main line.',
      quote:'“There’s a steep grade between here and the sheds,” says Pip. “Give yourself room.”',
      actions:[b('spur','Serve the siding','Slow approach · One spare from the crew.'),b('fast','Stay on the main line','Fast approach · Recover 2 steam.')]};
  }
  if(s.phase==='arrived'){
    return {...base,title:'Clear of the grade',body:'The train arrives with both axles level. Safety stops used · '+s.saves+'. '+(s.branch==='spur'?'The siding is open.':'The main line stays clear.'),
      quote:['The twins ask for the return ticket before anyone has opened the door.','Ada hops off with a bag of new bolts. There’s a row of people waiting to try the car.','“All this equipment,” the keeper says, “and I’m still writing letters to ask for a screw.”'][run],
      actions:[next('record',s.run<2?'Sign the run sheet':'Visit the parts cabinet')]};
  }
  if(s.phase==='depot')return depot(s,base);
  if(s.phase==='council')return {...base,place:'The high platform',kicker:'The first partner',title:'One seat at the table',
    body:'The works can supply one partner first. Their crew will open the next route with Bellwater.',
    quote:s.k.seal?'Pip lays the courier seal between the two letters. Both delegations have sent a second witness.':'A green pennant and a copper one fly over the platform. The crews have waited a long time for this.',
    actions:[b('ironfall','Ironfall','Foundry pact · Reserve a repair crew.'),b('larkspur','Larkspur','Survey pact · Reserve a field guide.')]};
  const iron=s.link==='ironfall';
  return {...base,place:'The high platform',kicker:'Toward Age III · Connection',title:iron?'Ironfall’s repair crew':'Larkspur’s surveyors',
    body:iron?'Ivo puts a set of keys in the station keeper’s hand. A repair crew and its tools take the first berth.':
      'A Larkspur guide turns Nia’s page sideways. Three more valleys fit along the margin. The guides take the berth.',
    quote:'The cabinet clicks. A spare drops into the tray. Nobody leaves the table to fetch it.',
    actions:[next('sign','Sign the agreement','Record Bellwater’s first partner.'),b('rethink','Hear both offers again')]};
}
function cross(s,p){
  if(!p.safe&&!s.buffer){s.phase='stop';s.attempts++;return}
  s.steam=Math.max(0,Math.min(8,s.steam+(p.command==='steam'?-1:p.command==='coast'&&s.charted?2:1)));
  if(!p.safe){
    s.buffer--;s.saves++;s.speed=Math.max(p.min,Math.min(p.max,p.speed));
    s.line='A guard trims the speed. One safety stop used. Add the grade before you choose a control.';
  }else{
    s.speed=p.speed;
    s.line=['A flock of birds lift from the cut. The wheels hold.','The last car clears the marker. “Watch the slope,” calls the driver.','Mara taps the rail twice. The rear whistle answers.'][s.section%3];
  }
  s.log.push(s.speed);
  s.section++;
  s.phase='drive';
  if(s.section===4)s.phase='fork';
  else if(s.section===grades(s).length)finishRun(s);
}
export function act(s,id){
  if(id==='board'){load(s);return}
  if(id.startsWith('pick-')){
    const i=index(id),j=s.load.indexOf(i);
    if(j>=0)s.load.splice(j,1);
    else if(s.load.length===4)s.load[3]=i;
    else s.load.push(i);
  }else if(id==='undo')s.load.pop();
  else if(id==='clear')s.load=[];
  else if(id==='run'||id==='restart')drive(s,id==='restart');
  else if(commands.includes(id))cross(s,{...predict(s,id),command:id});
  else if(id==='again')s.phase='drive';
  else if(id==='fix'){
    const [,min,max]=grades(s)[s.section];const used=s.spares>0;if(used)s.spares--;const steam=s.steam;
    cross(s,{speed:min,min,max,safe:true,command:'repair'});if(!used)s.steam=steam;
  }else if(id==='fast'||id==='spur'){
    s.branch=id;s.phase='drive';
    if(id==='fast')s.steam=Math.min(8,s.steam+2);else s.spares++;
    s.line=id==='spur'?'The siding crew wave you in. One spare aboard.':'The main line is open. +2 steam.';
  }else if(id==='record'){
    if(s.run<2){s.run++;s.phase='station'}
    else{s.phase='depot';s.batch=1;s.trigger=1}
  }else if(id==='trigger')s.trigger=(s.trigger+1)%6;
  else if(id==='batch')s.batch=s.batch%4+1;
  else if(id==='adopt'||id==='rethink')s.phase='council';
  else if(id==='ironfall'||id==='larkspur'){s.link=id;s.phase='treaty'}
  else if(id==='sign'){
    s.done=true;
    const partner=s.link==='ironfall'?'Ironfall':'Larkspur';
    s.result={link:s.link,tickets:s.records.map(r=>r.load.slice()),pledge:s.link==='ironfall'?'repair':'scout',siding:s.records.filter(r=>r.branch==='spur').length,
      rule:{trigger:s.trigger,batch:s.batch},summary:'Three runs certified. Spare parts refill automatically. '+partner+' holds the first berth.'};
  }
}
