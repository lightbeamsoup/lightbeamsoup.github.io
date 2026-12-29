import {brushes,ink,shadow,timber,wood,ivory,mint,gold,sea} from './craft-art.js';
import {drawFighter} from './fighters.js';

// Power is shared by both machines. Each batch spells out its actual cost.
// Optional shipments draw from the same shift as the protected ferry order.
const days=[
  ['Thaw',5,'Shallow water. The banks are full of usable driftwood.',1,0],
  ['Market',7,'Market day. The baker lends us a finer stone.',0,1],
  ['Spring tide',9,'High water. Tess can run both machines at full speed.',0,0],
  ['Drizzle',6,'Damp timber. A second sawyer will save a lot of waste.',-1,0],
  ['Fair wind',8,'The ferry has a following wind. The shelves are filling up.',1,0]
];
const wants=[
  ['The bakehouse',4,0,'“One more tray for the families across the water?”'],
  ['School benches',0,6,'“The younger ones have to stand on the desks to see the river.”'],
  ['Emergency kits',3,4,'“Food and dry wood. They’ll make a miserable crossing bearable.”']
];
const cap=(x,n)=>Math.max(0,Math.min(x,n));
const ready=s=>s.flour>=4&&s.timber>=8;
export const shipments=s=>wants.flatMap(([name,a,b],i)=>{
  if(s.sent.includes(i))return [];
  const need=[a+4-s.flour,b+8-s.timber].map((n,j)=>n>0?n+(j?' timber':' flour'):'').filter(Boolean);
  const goods=[a&&a+' flour',b&&b+' timber'].filter(Boolean).join(' + ');
  return [{id:'send'+i,name,goods,need:need.join(' + ')}];
});
function initial({town}){
  return {day:0,flour:Math.min(4,town.flour),timber:Math.min(8,town.timber),mills:0,yard:0,person:0,
    stage:'plan',sent:[],active:0,line:'Tess sets five brass weights on the table. “Each weight buys one turn of the shaft.”'};
}
export function forecast(s,{town}){
  const [name,water,weather,woodBonus,grainBonus]=days[s.day%5];
  const trade=town.machine==='winch',oak=town.wheel==='oak';
  const used=s.mills*(oak?3:2)+s.yard*(trade?2:3);
  const made=s.mills*(oak?4:2)+(s.mills?grainBonus+(s.person===0?1:0):0);
  const fee=trade?s.yard*2:0;
  const flour=s.flour+made-fee;
  const timber=s.timber+s.yard*(trade?4:3)+(s.yard?woodBonus+(s.person===1?2:0):0);
  const extra=s.person===2?2:0;
  const over=used>water+extra;
  return {name,water:water+extra,weather,trade,used,made,fee,flour,timber,over,valid:!over&&flour>=0&&used>0};
}
const btn=(id,label,primary=false)=>({id,label,primary});
function view(s,ctx){
  const f=forecast(s,ctx),h=['Mara · Extra flour','Orin · Extra timber','Tess · Extra power'];
  const v={place:'Tess’s workshop',kicker:'Landing order · Shift '+(s.day+1),quote:s.line,
    title:f.name,body:'Aim for 4 flour and 8 timber. '+(f.trade?'Each tow trades 2 flour for 4 timber.':'The saw cuts 3 timber per batch.'),
    actions:[],spots:[],
    hint:'Tap each batch to add one. A fourth tap clears that station. Choose a helper to adjust the forecast. The green totals include your starting stock. Stay within the power available and keep flour at zero or higher. Fill any village requests before delivering the landing kit. Take as many shifts as you like.\n\n'+f.weather+'\n\nMara adds 1 flour to a running mill. Orin adds 2 timber when the yard runs. Tess adds 2 power. Three extra village shipments are possible. The landing order can never expire.'};
  if(s.stage==='plan'){
    v.actions=[btn('mill','Mill × '+s.mills+'  ·  '+(ctx.town.wheel==='oak'?3:2)+' power each'),btn('yard',(f.trade?'Tow':'Saw')+' × '+s.yard+'  ·  '+(f.trade?2:3)+' power each'),btn('helper',h[s.person]),btn('run',f.valid?'Run this shift':'Check the plan',true)];
    if(f.used===0&&s.day>0)v.quote=f.weather;
  }else if(s.stage==='board'){
    const left=shipments(s),available=left.filter(job=>!job.need).length;
    v.title=ready(s)?'Landing kit ready':'Ferry storehouse';
    v.kicker=s.day+' shifts · '+s.sent.length+' favors';
    v.body='Stores · '+s.flour+' flour, '+s.timber+' timber. '+(left.length?
      'Each extra earns 1 flour and 1 timber for town on first delivery, up to storage limits.':'All village orders filled.');
    v.actions=[ready(s)?btn('finish','Deliver the landing kit',true):btn('next','Plan the next shift',true)];
    if(s.sent.length<3){
      v.actions.push(btn('orders','Village orders · '+available+' ready · '+left.length+' left'));
      if(ready(s))v.actions.push(btn('next','Make extra supplies'));
    }
  }else{
    v.title='The order board';v.body='Spare after the kit · '+Math.max(0,s.flour-4)+' flour, '+Math.max(0,s.timber-8)+' timber. Keep making supplies for as many shifts as you like.';
    v.kicker='Extra work · Shift '+s.day;
    for(const {id,name,goods,need} of shipments(s))
      v.actions.push({...btn(id,name+' · '+goods),detail:need?'Short by '+need:'Ready to send'});
    v.actions.push(btn('board','Back to the stores',true));
  }
  return v;
}
function act(s,id,ctx){
  if(s.done||!view(s,ctx).actions.some(a=>a.id===id))return;
  if(id==='mill')s.mills=(s.mills+1)%4;
  if(id==='yard')s.yard=(s.yard+1)%4;
  if(id==='helper')s.person=(s.person+1)%3;
  const f=forecast(s,ctx);
  if(s.stage==='plan'){
    s.line=f.over?'The shaft will stall. Reduce a batch or put Tess on power.':f.flour<0?'The winch needs more flour for trade. Add a batch at the mill.':
      !f.used?'Add a mill or yard batch. Tap past 3 to reset it.':f.weather;
    if(id==='run'&&f.valid){
      s.line='Finished · '+f.made+' flour milled, '+f.fee+' traded and '+(f.timber-s.timber)+' timber stacked.';
      s.flour=f.flour;s.timber=f.timber;s.day++;s.mills=s.yard=0;s.stage='board';
    }
    return;
  }
  if(id==='finish'){
    s.done=true;
    s.result={favors:s.sent.length,shifts:s.day,summary:'Tess supplied the landing in '+s.day+' shifts. Extra orders filled · '+s.sent.length+'/3.'};
  }
  if(id==='next')s.stage='plan';
  if(id==='orders'||id==='board')s.stage=id;
  if(id.startsWith('send')){
    const k=Number(id.at(-1)),[name,a,b,line]=wants[k];
    if(s.flour<4+a||s.timber<8+b){s.line=name+' needs '+(4+a)+' flour and '+(8+b)+' timber in stores, including the protected kit.';return}
    s.flour-=a;s.timber-=b;s.sent.push(k);s.line=line;
    if(s.sent.length===3)s.stage='board';
  }
}
function paint(canvas,s,ctx,t){
  const {box,line,disc,wash,cog,frame,board,label}=brushes(canvas);
  const f=forecast(s,ctx),plan=s.stage==='plan';
  wash(0,0,384,180,'#182937','#552e38');
  for(let i=0;i<31;i++)board(i*13,25,10,122);
  box(0,0,384,180,'#1a183475');
  for(const x of [10,136,261]){
    frame(x,31,112,65,shadow);
    wash(x+3,34,106,59,'#409093','#ffcc78');
    for(let i=0;i<10;i++){
      const u=x+4+i*10;
      box(u,73-8*Math.sin(i*2),10,18,'#224751');
      line(u,68,u+8,64,'#536964',2);
    }
    for(let i=0;i<6;i++)box(x+3,86+i,106,1,i%2?sea:'#3a9c9a');
    for(const u of [35,71])board(x+u,32,5,61);
    board(x+3,51,105,4);
  }
  for(let i=0;i<8;i++)board(-2,98+i*9,389,9);
  for(const x of [4,125,250,376])board(x,2,6,124);
  const a=t*(f.over?.2:1);
  for(const y of [62,82])line(70,y,315,y,ink,4);
  for(const [x,r,q] of [[75,29,s.mills],[315,30,s.yard],[190,19,1]]){
    cog(x,73,r,q?a:0);
    label(x,36,x===75?'MILL':x===190?'DRIVE':f.trade?'WINCH':'SAW');
    if(x!==190)label(x,75,'× '+q,ivory,14);
  }
  for(let i=0;i<cap(s.flour,9);i++){
    const x=25+(i%3)*18,y=132-15*Math.floor(i/3);
    disc(x,y,10,ink,12);disc(x,y,8,ivory,10);box(x-6,y-2,13,4,'#d08c43');box(x-2,y-12,4,4,gold);
  }
  for(let i=0;i<cap(s.timber,15);i++)board(272+24*(i%4),130-7*Math.floor(i/4),23,6);
  drawFighter(canvas.getContext('2d'),['mara','orin','tess'][s.person],187,136,'idle',t);
  frame(5,4,374,19,ink);
  if(plan){
    label(57,13,'Power '+f.used+' / '+f.water,f.over?'#ff856e':ivory);
    for(let i=0;i<f.water;i++)box(113+i*22,9,18,9,i<f.used?f.over?'#ff856e':mint:'#466169');
  }else label(192,13,'Landing reserve    ·    4 flour   +   8 timber');
  for(const [x,name,n,d] of [[97,'Flour',f.flour,4],[286,'Timber',f.timber,8]]){
    frame(x-90,149,180,26,ink);label(x,162,(plan?'Forecast  ·  ':'')+name+'  '+n+' / '+d,n>=d?mint:ivory);
  }
}
export const episode={initial,view,act,paint};
