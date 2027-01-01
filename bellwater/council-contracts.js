import {launchStory} from './launch-policy.js?v=42';
import {A,signed,spot} from './council-banks.js?v=55';

// A hint is a path from the current position, also used for determining
// whether a local reset is required. These games have small bounded boards.
const cache=new Map();
function firstMove(board,code,end,next){
  const origin=code(board);
  if(cache.has(origin))return cache.get(origin);
  const todo=[[board,'']],seen=new Set([origin]);
  let clue='';
  for(const [at,first] of todo){
    if(end(at)){clue=first;break}
    for(const [id,u] of next(at)){
      const key=code(u);
      if(!seen.has(key)){seen.add(key);todo.push([u,first||id])}
    }
  }
  if(cache.size>180)cache.clear();
  cache.set(origin,clue);
  return clue;
}
const lockNames=['Upland','Mill','Bypass','Quay'];
const lockTables=[
  {caps:[8,5,3],start:[8,0,0],end:[4,4,0],line:'Split the headwater for two public mills.'},
  {caps:[10,7,3],start:[10,0,0],end:[5,5,0],line:'The workshop gets a larger lock. Divide the ten marks evenly.'},
  {caps:[12,8,5,3],start:[12,0,0,0],end:[3,3,3,3],line:'Open the lower quay. All four crews need equal water.'}
];
const equal=(a,b)=>a.join(',')===b.join(',');
function flows(row,level){
  const {caps}=lockTables[level],moves=[];
  for(let i=0;i<row.length;i++)for(let j=0;j<row.length;j++){
    if(i===j||row[i]===0||row[j]===caps[j])continue;
    const copy=row.slice(),n=Math.min(row[i],caps[j]-row[j]);
    copy[i]-=n;copy[j]+=n;moves.push(['gate'+i+j,copy,n]);
  }
  return moves;
}
const pumpStart=level=>({level,row:lockTables[level].start.slice(),moves:0});
const locks={
  id:'councilLocks',title:'A river lent three times',after:'cSignature',job:'repair',
  teaser:'Balance three lock systems using only full transfers.',
  initial:({facts:f})=>({...pumpStart(0),foreman:f.councilHost||'Mara',past:[]}),
  view(t){
    const d=lockTables[t.level],status=t.row.map((n,i)=>lockNames[i]+' '+n+'/'+d.caps[i]);
    if(equal(t.row,d.end)){
      if(t.level<2)return {title:'Both crews have water',body:'The pilots copy your marks. Upstream they have changed the size of the chambers.',status,
        actions:[A('next','Walk to the next flight','The water stays in this reach.')]};
      return {title:'Where will the lock keeper sleep?',body:'Three reaches balanced. One keeper can take permanent duty near the public landing or the mill. The other crew operates by hand.',
        actions:[signed('dock','Keep the dock staffed','Open a spare siding at the port.','One more landing for the harbor puzzle. The mill settles its own bills.'),
          signed('mill','Keep the mill staffed','Back the millers’ bond.','A miller backs a flour note during settlement. One harbor siding stays shut.')]};
    }
    const options=flows(t.row,t.level),key=row=>'l'+t.level+'|'+row.join(',');
    const best=firstMove(t.row,key,row=>equal(row,d.end),row=>flows(row,t.level));
    const gates=options.map(([id,row,n])=>{
      const a=+id[4],b=+id[5];
      return A(id,lockNames[a]+' → '+lockNames[b]+' · '+n,'Leaves '+row.join(' / ')+'.');
    });
    return {title:'Flight '+(t.level+1)+' · '+t.moves+' transfers',body:d.line+' A gate runs until its source empties or its destination fills. The marks cannot be stopped halfway.',
      status,quote:t.foreman+' · “The water comes back when you redraw this flight.”',
      nextMove:best||'back',hint:best?'From here, try '+gates.find(a=>a.id===best).label+'.':'This route is dry. Redraw this flight.',
      actions:[...gates,A('back','Redraw this flight','Only this reach resets.',!t.moves)]};
  },
  act(t,id){
    if(id==='dock'||id==='mill'){t.keeper=id;t.done=true}
    else if(id==='next'){t.past.push(t.moves);Object.assign(t,pumpStart(t.level+1))}
    else if(id==='back')Object.assign(t,pumpStart(t.level));
    else{t.row=flows(t.row,t.level).find(e=>e[0]===id)[1];t.moves++}
  },
  result:t=>({councilKeeper:t.keeper,councilGates:t.past.reduce((a,b)=>a+b,t.moves),
    summary:'Three reaches share the same headwater. '+t.foreman+' leaves a keeper at the '+t.keeper+'.'})
};

const bayStart=(level,extra)=>({
  level,top:-1,lifts:0,stacks:[...(level?['ABC','CAB','BCA','']:['AB','BC','CA','']),...(extra?['']:[])]
});
const goods={A:'Apples',B:'Books',C:'Copper'};
const berth=i=>['Grove','School','Foundry','Float','Dock'][i];
function shifts(stacks,level){
  const choices=[];
  stacks.forEach((v,i)=>{
    if(!v)return;
    stacks.forEach((dest,j)=>{
      if(i===j||dest.length>=level+2)return;
      const copy=[...stacks];copy[i]=v.slice(0,-1);copy[j]+=v.at(-1);
      choices.push(['lift'+i+j,copy]);
    });
  });
  return choices;
}
// Prefer moves that bury fewer wrong crates. The fifth bay makes a
// full breadth-first pass too expensive for a phone. Only the next
// move is requested, so a nonoptimal route is perfectly valid.
function craneHint(stacks,level){
  const code=u=>'b'+level+'|'+u.join('/');
  if(cache.has(code(stacks)))return cache.get(code(stacks));
  const seen=new Set([code(stacks)]),queue=[];
  const add=(row,path)=>{
    let wrong=0;
    row.forEach((s,i)=>{
      const goal='ABC'[i];
      for(let j=0;j<s.length;j++){
        if(s[j]!==goal){wrong+=s.length-j;break}
      }
    });
    const priority=wrong*4+path.length;
    (queue[priority]??=[]).push([row,path]);
  };
  add(stacks,[]);
  while(seen.size<18000){
    const bucket=queue.find(b=>b?.length);
    if(!bucket)break;
    const [row,path]=bucket.pop();
    if(sorted(row,level)){
      if(cache.size>220)cache.clear();
      for(const [key,order] of path)cache.set(key,order);
      return path[0][1];
    }
    for(const [id,r] of shifts(row,level)){
      const key=code(r);if(seen.has(key))continue;
      seen.add(key);add(r,[...path,[code(row),id]]);
    }
  }
  return '';
}
const sorted=(stacks,n)=>['A','B','C'].every((k,i)=>stacks[i]===k.repeat(n+2));
const cranes={
  id:'councilHarbor',title:'Last on, first off',after:'cSignature',job:'timber',
  teaser:'Clear mixed freight with a single crane and one or two empty sidings.',
  initial:({facts:f})=>({...bayStart(0,f.councilKeeper==='dock'),extra:f.councilKeeper==='dock'}),
  view(t){
    const ready=sorted(t.stacks,t.level),limit=t.level+2;
    if(ready){
      if(!t.level)return {title:'The hold is empty',body:'One last ship arrives with taller crates and no stowage plan. Brin opens a third tier on every berth.',
        actions:[A('next','Open the tall holds')]};
      return {title:'The first private manifest',body:'An owner wants to keep a public crane after hours. Which group controls it? Each promises one service.',
        actions:[signed('books','Give the class the crane','The school interprets the exchange.','The school can provide a teacher in the final exchange. The fitter must work in person.'),
          signed('copper','Leave a fitter on the dock','Brin outfits a spare axle.','The final exchange can borrow an inspector. It will need a teacher on the line.')]};
    }
    const first=craneHint(t.stacks,t.level);
    const legal=t.stacks.map((st,i)=>{
      const reason=t.top<0&&!st?'Empty.':t.top>=0&&i!==t.top&&st.length===limit?'Full.':'';
      const name=t.top===i?'Cancel lift':t.top<0?'Lift from ':'Set on ';
      return A('bay'+i,name+(t.top===i?'':berth(i)),reason||(st?'Bottom ↑ '+[...st].map(x=>goods[x]).join(' · '):'Empty berth.'),!!reason);
    });
    const arrow=first?berth(+first[4])+' → '+berth(+first[5]):'Redraw this manifest';
    return {title:'Manifest '+(t.level+1)+' · '+t.lifts+' lifts',body:'Stack Apples at Grove, Books at School and Copper at Foundry. Only top crates move. Float'+(t.extra?' and Dock are':' is')+' temporary space. Tap two berths to move a crate.',
      status:['Height '+limit,t.top<0?'Crane ready':goods[t.stacks[t.top].at(-1)],t.extra?'Dock staffed':'Dock closed'],
      quote:t.top<0?'Choose a source berth.':'Choose a destination or tap the same berth to cancel.',
      nextMove:first?'bay'+(t.top<0?first[4]:t.top===+first[4]?first[5]:t.top):'reset',
      hint:(first&&t.top>=0&&t.top!==+first[4]?'Cancel the lift first. ':'')+arrow+'.',
      actions:[...legal,A('reset','Redraw this manifest','Restore only these crates.',!t.lifts&&t.top<0)],
      spots:legal.flatMap((a,i)=>a.disabled?[]:[spot(a.id,a.label,(i+.5)*384/t.stacks.length,107,68,127)])};
  },
  act(t,id){
    if(id==='next'||id==='reset')Object.assign(t,bayStart(id==='next'?1:t.level,t.extra));
    else if(id.startsWith('bay')){
      const j=+id.at(-1);
      if(t.top===j)t.top=-1;
      else if(t.top<0)t.top=j;
      else{t.stacks=shifts(t.stacks,t.level).find(v=>v[0]==='lift'+t.top+j)[1];t.top=-1;t.lifts++}
    }else{t.crane=id;t.done=true}
  },
  result:t=>({councilCrane:t.crane,summary:'The school, orchard and foundry each have their cargo. '+(t.crane==='books'?'The school':'Brin')+' holds the public crane lease.'})
};

// These are borrowed guild lots. No inventory moves in a commission.
const lots=['Flour','Wood','Ore'];
const offers=[
  ['Tide League',[-2,2,0]],['Orchard',[2,-3,0]],['Ironfall',[0,-2,2]],['Larkspur',[1,0,-1]],
  ['Roof tiles',[0,1,-2]],['School bond',[-2,0,1]]
];
const days=[
  {start:[7,5,0],goal:[2,3,5],allowed:[0,2,3,5]},
  {start:[2,9,3],goal:[6,2,4],allowed:[0,1,2,3,4]},
  {start:[11,4,2],goal:[5,3,8],allowed:[0,1,2,3,4,5]}
];
const rowText=v=>v.map((n,i)=>lots[i]+' '+n).join(' · ');
const ledgerStart=(level,backed)=>{
  const d=days[level],row=d.start.slice();
  if(level===1&&backed)row[0]++;
  return {level,row,trades:0};
};
const meets=(row,goal)=>row.every((n,i)=>n>=goal[i]);
function credits(row,level){
  return days[level].allowed.map(i=>{
    const bill=offers[i][1],next=row.map((v,j)=>v+bill[j]);
    return ['note'+i,next];
  });
}
const exchangeText=v=>v.map((n,i)=>n?(n>0?'+':'')+n+' '+lots[i].toLowerCase():'').filter(Boolean).join(' · ');
const ledger={
  id:'councilLedger',title:'The debt between neighbors',after:'cSignature',job:'ore',
  teaser:'Settle three competing invoices without borrowing Bellwater’s goods.',
  initial:({facts:f})=>({...ledgerStart(0,false),bond:f.councilKeeper==='mill',saved:0}),
  view(t){
    const d=days[t.level],status=t.row.map((n,i)=>lots[i]+' '+n+' / '+d.goal[i]);
    if(meets(t.row,d.goal)){
      if(t.level<2)return {title:'The invoices match',body:'Every debt is covered. Tomorrow a different delegation will come to the table. Extra lots stay with the guild that brought them.',status,
        actions:[A('next','Seal today’s invoice','Extra notes cannot be carried.')]};
      return {title:'Who will arbitrate?',body:'The local factors want a seat on the next exchange. The apprentices ask for a turn instead.',
        actions:[signed('factors','Give the factors a seal','They cover a warehouse shift.','A warehouse accepts an early delivery at the final exchange. The apprentices will need supervision.'),
          signed('learners','Appoint the apprentices','A pair of junior pilots.','The new pilots can crew a second launch in the final exchange. Warehouse hours stay fixed.')]};
    }
    const options=credits(t.row,t.level);
    const valid=v=>v.every(n=>n>=0);
    const id=firstMove(t.row,u=>'n'+t.level+'|'+u.join(','),v=>meets(v,d.goal),
      v=>credits(v,t.level).filter(([,next])=>valid(next)));
    const actions=options.map(([key,next])=>{
      const [name,diff]=offers[+key[4]];
      return A(key,name+' · '+exchangeText(diff),valid(next)?rowText(next):'These lots are not in the room.',!valid(next));
    });
    return {title:'Invoice '+(t.level+1)+' · '+t.trades+' trades',body:'Reach or exceed all three targets at once. These are borrowed lots and never affect town stores. Every offer is repeatable. An unfavorable round trip can leave you short.',
      status,quote:!id?'This invoice cannot be settled from here. Reopen it to recover all three lots.':t.level===1&&t.bond?'Your miller backs one extra flour note.':'Each column shows held / owed.',
      nextMove:id||'reset',hint:id?'Next trade · '+actions.find(a=>a.id===id).label+'.':'Reopen this invoice. No town goods are lost.',
      actions:[...actions,A('reset','Reopen this invoice','Return all borrowed lots.',!t.trades)]};
  },
  act(t,id){
    if(id==='next'||id==='reset'){
      if(id==='next')t.saved+=t.trades;
      Object.assign(t,ledgerStart(id==='next'?t.level+1:t.level,t.bond));
    }else if(id.startsWith('note')){
      t.row=credits(t.row,t.level).find(([k])=>k===id)[1];t.trades++;
    }else{t.seal=id;t.done=true}
  },
  result:t=>({councilSeal:t.seal,councilTrades:t.saved+t.trades,
    summary:'Three invoices settled without drawing on town stores. The '+(t.seal==='learners'?'apprentices':'factors')+' hold the exchange seal.'})
};

// Matching two fronts over three watches. The ferry, warehouse, school
// and smithy can each handle two watches, but cannot staff both fronts.
const offices=['Pilot','Clerk','Teacher','Fitter'];
const schedules=[
  [['Ferry',[0,1]],['Foundry',[1,3]],['Class',[2,0]],['Registry',[1,2]],['Boiler',[3]],['Tug',[0]]],
  [['Quay',[0,3]],['Late class',[2,1]],['Wagon',[1,3]],['Night run',[0,2]],['Roll call',[2]],['Clinic',[1]]],
  [['Transfer',[0,1]],['Repair',[3,2]],['School',[2,1]],['Watch',[0,3]],['Stamp',[1,3]],['Rescue',[0,2]]]
];
function exchangeStart(level,lease,seal){
  const limits=level===0?[2,1,1,2]:level===1?[1,2,2,1]:[1,1,1,1];
  if(level===2){limits[lease==='books'?2:3]++;limits[seal==='learners'?0:1]++}
  return {level,limits,order:[]};
}
const worker=(k,i)=>offices[k]+' · '+i;
function fit(t,order){
  if(order.length===6)return [];
  const p=order.length,list=schedules[t.level][p][1];
  for(const i of list){
    if(p%2&&order[p-1]===i||order.filter(k=>k===i).length>=t.limits[i])continue;
    const tail=fit(t,[...order,i]);
    if(tail)return [i,...tail];
  }
}
const exchange={
  id:'councilExchange',title:'A day without Bellwater',after:'cStation',job:'survey',
  teaser:'Cover both fronts of the exchange, then charter a new civic service.',
  initial:({facts:f})=>({...exchangeStart(0),lease:f.councilCrane||'books',seal:f.councilSeal||'factors',lead:f.councilHost||'Mara'}),
  view(t,ctx){
    const p=t.order.length,plan=schedules[t.level],status=t.limits.map((n,i)=>worker(i,n-t.order.filter(j=>j===i).length));
    if(p===6){
      if(t.level<2)return {title:'Both fronts covered',body:t.level?'The last trial draws on the crane lease and the exchange seal. Each lends a single specialist.':'Night changes the duty roster. The school and clinic each need a guaranteed last shift.',
        actions:[A('next','Post the next watch')]};
      return {title:'The first day without our help',body:'The four councils staffed both fronts for nine watches. Choose one new standing service for Regional dispatch. Existing orders remain in force until you change them.',
        quote:t.lead+' · “When the light changes, someone will already be here.”',
        actions:[signed('library','Open a traveling library','Free · Share the school’s lesson route.'+launchStory(ctx?.town,'library'),'Unlock a free three-stop library policy. Clinics keep local service. No goods move.'),
          signed('ward','Charter a clinic launch','Free · Send a nurse with each pilot.'+launchStory(ctx?.town,'ward'),'Unlock a free three-stop mobile clinic policy. Books stay in the schools. No goods move.')]};
    }
    const answer=fit(t,t.order),[site,list]=plan[p],free=i=>t.limits[i]-t.order.filter(j=>j===i).length;
    const extra=t.level===2?' · '+(t.lease==='books'?'Teacher':'Fitter')+' and '+(t.seal==='learners'?'Pilot':'Clerk')+' lent':'';
    return {title:'Trial '+(t.level+1)+' · '+site+' · '+(p%2?'east':'west'),status,
      body:'Cover the six posts from left to right, one row per watch. Each office can work once per row. Numbers show shifts left across all rows. Reserve specialists for later calls.',
      quote:answer?'Watch '+(1+(p>>1))+' of 3'+extra:'A later call will go uncovered. Step back or reopen this trial.',
      nextMove:answer?'post'+answer[0]:'back',hint:answer?'At '+site+', appoint the '+offices[answer[0]]+'.':'Step back until the uncovered warning clears. Try a different office.',
      actions:[...list.map(i=>{
        const why=!free(i)?'No shifts left.':p%2&&t.order[p-1]===i?'Already working west.':'Covers '+site+'.';
        return A('post'+i,offices[i],why,!free(i)||!!(p%2&&t.order[p-1]===i));
      }),A('back','Withdraw the last posting','Return one shift.',!p),A('reset','Reopen this trial','Clear these six posts.',!p)]};
  },
  act(t,id){
    if(id==='back')t.order.pop();
    else if(id==='next'||id==='reset')Object.assign(t,exchangeStart(id==='next'?t.level+1:t.level,t.lease,t.seal));
    else if(id.startsWith('post'))t.order.push(+id.at(-1));
    else{t.service=id;t.done=true}
  },
  result:t=>({councilService:t.service,summary:'Eighteen posts covered. The '+(t.service==='ward'?'clinic launch':'traveling library')+' is available at Regional dispatch. Select it to begin.'})
};
export const commissions=[locks,cranes,ledger,exchange];
export const sheets={lockTables,lockNames,berth,goods,days,schedules,offices};
