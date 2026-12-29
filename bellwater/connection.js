// Connection uses the river campaign's original order log, slots and receipts.
// A departure snapshots only prior history. It never nests a second save.
import {road} from './connection-road.js?v=30';
import {voices} from './connection-voices.js?v=30';
import {summit} from './connection-summit.js?v=30';
import {paintConnection} from './connection-art.js?v=30';

export const regions=[
  ['Two Letters, One Train','Turn a broken crossing into a stop a captain can run.',3],
  ['The Long Road','Prove both transfers and put the other carrier to work.',4],
  ['The Voices Between','Hear the answering line and bring six travelers back.',4],
  ['A Guild Beyond Home','Give one chapter the right to act without the teacher.',5],
  ['The High Station','Send a warning, hear the reply and bring the watch home.',5]
];
const stops=[...road,...voices,...summit];
export const connectionIds=stops.map(m=>'c'+m.id[0].toUpperCase()+m.id.slice(1));
export const connected=id=>connectionIds.includes(id);
export const nextTrip=s=>s.car&&s.age.results.lineBell&&s.age.results.exchange?
  connectionIds.find(id=>!s.age.results[id]):null;
export const connectionReady=(s,id)=>!!(s.car&&s.age.results.lineBell&&s.age.results.exchange&&connected(id)&&
  connectionIds.slice(0,connectionIds.indexOf(id)).every(k=>s.age.results[k]));
export const connectionStarted=s=>!!(s.age.results[connectionIds[0]]||s.age.files?.[connectionIds[0]]);
export const regionEnds=[2,6,10,15,20].map(i=>connectionIds[i]);
export const stage=s=>regionEnds.filter(k=>s.age.results[k]).length;
export function tripInfo(id){
  const i=connectionIds.indexOf(id);
  if(i<0)return;
  const project=regionEnds.findIndex(k=>connectionIds.indexOf(k)>=i);
  const [name,goal,total]=regions[project];
  const n=i-connectionIds.indexOf(regionEnds[project])+total;
  return {i,name,goal,total,n,project,title:stops[i].title,job:stops[i].job};
}
export function history(s,until){
  const facts={};
  for(const id of connectionIds){
    if(id===until||!s.age.results[id])break;
    const {summary,cart,...rest}=s.age.results[id];
    Object.assign(facts,rest);
  }
  return facts;
}
const loads={
  2:['Prefitted walkway',{timber:6},'Open the stop without replacing the worn spans.','Ren’s reading chest','Fit the landing from sound decking and bring the children their books.'],
  4:['Portable jig',{ore:6},'Keep the fitter at the lift while testing the brake.','Practice axle','Take the brake to the fixed jig and help the apprentice.'],
  7:['Post party meal',{flour:4},'Free Orin to leave the kitchen. Skip baking at the old stop.','School register','Take the missing roll and bake a meal along the way.'],
  13:['Paired posts',{timber:2},'Bring fixed posts for the receiver. Skip this expense if you intend to use a runner.','Deputy’s bench','Deliver the bench and bring back the practice frame.'],
  18:['Field kitchen',{flour:5,timber:8,ore:6},'Keep the cabin warm for one quiet order.','Return trunks','Take the family luggage now. Use the public stove or hand line.']
};
const reserve={flour:3,timber:2,ore:2};
export function cartOptions(s,id){
  const load=loads[connectionIds.indexOf(id)];
  if(!load)return [];
  const [label,price,effect,local,detail]=load,practice=!!s.age.results[id];
  const entries=Object.entries(price);
  const shortage=entries.filter(([k,v])=>s[k]-v<reserve[k]);
  const why=!practice&&shortage.map(([k,v])=>'Need '+(v+reserve[k]-s[k])+' more '+k+' to keep '+reserve[k]+' in reserve.').join(' ');
  return [
    {id:'local',label:local,detail:'Free · '+detail,cost:{}},
    {id:'parts',label,detail:effect+' '+(practice?'Free practice.':entries.map(([k,v])=>k+' '+s[k]+' → '+(s[k]-v)).join(' · '))+ (why?' '+why:''),disabled:!!why,cost:practice?{}:price},
    {id:'none',label:'Leave the cart at home',detail:'Free · Use local equipment. The regular service can carry the household load later.',cost:{}}
  ];
}
function snapshot(s){
  const {seed,ending,sign,wheel,machine,landing,car,borough,company,life,second,third,orin,taught}=s;
  const age={gear:s.age.gear,skills:s.age.skills,results:{}};
  for(const [k,r] of Object.entries(s.age.results)){
    if(connected(k))continue;
    const {dispatch,summary,notes,shifts,build,tickets,stories,...rest}=r;
    age.results[k]=rest;
  }
  const board={built:s.board?.built};
  for(const k of ['run','away'])if(s.board?.[k])board[k]={hero:s.board[k].hero};
  return structuredClone({seed,ending,sign,wheel,machine,landing,car,borough,company,life,second,third,orin,taught,board,age});
}
export function departurePlan(s,id,cart){
  const options=cartOptions(s,id);
  const option=options.find(o=>o.id===cart);
  if(options.length&&(!option||option.disabled)||!options.length&&cart!=='none')return null;
  return {cost:option?.cost||{},ctx:{town:snapshot(s),facts:history(s,id),cart,practice:!!s.age.results[id]}};
}
export function connectionSummary(s){
  const f=history(s),parts=[];
  if(f.stop)parts.push(f.stop==='market'?'Market stop':'Workshop spur');
  if(f.train)parts.push(f.train==='freight'?'Freight train · classroom launch':'Passenger train · freight barge');
  if(f.keeper)parts.push(f.keeper==='watch'?'Eira keeps watch':'Eira came home');
  if(f.captain)parts.push(f.captain+' · '+(f.line==='school'?'school line':f.line==='yard'?'yard line':'runner'));
  if(f.dedication)parts.push(f.dedication==='passage'?'Public passage':'Common freight');
  return parts.join('  /  ');
}
export const connectionEpisodes=Object.fromEntries(stops.map((m,i)=>{
  const id=connectionIds[i],{name,project,n,total}=tripInfo(id);
  return [id,{
    initial:ctx=>m.initial(ctx),job:m.job,
    view(t,ctx){
      const v=m.view(t,ctx);
      return {...v,kicker:'Connection · '+(project+1)+'/5  ·  Outing '+n+'/'+total,
        place:name,quote:v.quote||regions[project][1]};
    },
    act(t,cmd,ctx){
      m.act(t,cmd,ctx);
      if(t.done){
        const result=m.result(t,ctx);
        t.result={summary:m.title,...result,cart:ctx.cart};
      }
    },
    paint(canvas,t,ctx,time){paintConnection(canvas,m,t,ctx,time,i)}
  }];
}));
