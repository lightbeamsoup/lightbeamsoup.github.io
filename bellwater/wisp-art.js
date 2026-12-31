// Wisp's trail. The engine owns both the graph and its coordinates. Scenery
// gets a separate random stream so a redraw never spends a roll on the run.
import {brushes,ink,shadow,timber,wood,gold,ivory,mint,sea} from './craft-art.js';
import {trailOpportunity} from './trail-orders.js?v=50';
import {drawFighter} from './fighters.js';
import {patrol,attackLabel} from './wisp-duel.js?v=50';
import {track} from './highrail-scenes.js';
import {weatherAir,weatherSky} from './weather-art.js';

const {sin,cos,round,floor,abs,PI}=Math;
const coral='#ff653e',cherry='#b72d35',white='#ffffe3',yellow='#ffe461',slate='#53637c';
const colors={i:ink,o:'#e55a26',a:'#ff9629',y:yellow,f:ivory,w:white,c:coral,
  g:'#12717b',t:'#25c3a7',m:mint,s:slate,h:'#9fb8bd',r:cherry,b:timber};
const flame=[
  '       ii',
  '      iyai',
  '     iyyai    i',
  '     iyyyai  iai',
  '  i  iyyyyaiaayi',
  ' iaiiyfwyyyyyaai',
  ' iayffwwffyyyyaai',
  ' iaywwwwwwffyyyai',
  'iayffwwwwwwffyyaai',
  'iayffffwwfffffyyai',
  'iayfffffffffffyyai',
  'iayfffffffffffyyai',
  'iayyfffffffffyyyai',
  'ioayccfiffiffccyai',
  ' ioayyyyiiyyyaoi',
  '  ioaaaaaaaaaooi',
  ' iigiiiiiiiiiii',
  'itmgtmmtttttti',
  'iggiggggttgggi',
  'iiiyyyiiiiiyyi',
  '  iaoi    ioai',
  '   ii      ii'
];
const sentry=[
  ' ii             ii',
  ' iai           iai',
  ' iaaiiiiiiiiiiiaai',
  ' issshhhhhhhssssi',
  ' ishssssssssssssi',
  ' isssiiiiiiiisssi',
  'iyiiisssssssiiiiyi',
  'iaiiciiissiiicciai',
  'iaiiywcciiicwyiiai',
  ' iiirrrriirrrriii',
  '  isssiihhiisssi',
  '   iiishhhhsiii',
  '    iwiiiiiiwi',
  '    ihirrrrihi',
  '     iissssii',
  '       iiii'
];
function sprite({box},rows,x,y){
  for(const [j,row] of rows.entries()){
    for(let i=0;i<row.length;i++)if(row[i]!==' ')box(x+i,y+j,1,1,colors[row[i]]);
  }
}
function star({box},x,y,r=2,color=ivory){
  box(x-r,y,r*2+1,1,color);box(x,y-r-1,1,r*2+3,color);box(x,y,1,1,white);
}
function wisp(b,x,y,t,scale=1){
  const {c,box,glow}=b;
  c.save();c.translate(round(x),round(y+scale*1.5*sin(3*t)));c.scale(scale,scale);
  glow(0,0,19,'#ffd64bb0');
  sprite(b,flame,-9,-11);
  for(const u of [-4,3]){
    box(u,0,2,1,ink);
    if(t%3.7<3.5){box(u,-2,2,4,ink);box(u,-2,1,1,white)}
  }
  star(b,-10,-7+sin(t*3),1,yellow);star(b,10,5+sin(t*3+1),1);
  c.restore();
}
export function wispBadge(canvas){
  canvas.width=canvas.height=48;
  const b=brushes(canvas);
  wisp(b,24,24,0,2);
}

// Seasonal grass and canopy colors.
const forests={
  spring:['#418c65','#78b454','#1d5051','#2c7e56','#68b64f','#b1dc63'],
  summer:['#327a61','#699942','#154359','#1a6951','#429451','#8ec653'],
  autumn:['#667d58','#ab904f','#553247','#963e38','#df6935','#ffa742'],
  winter:['#557292','#96c1ca','#20415a','#347184','#92c0cf','#e9faff']
};
function tree({box,disc},x,y,h,p){
  disc(x+2,y,round(h*.38),'#12243466',3);
  box(x-2,y-h,5,h,ink);box(x-1,y-h+2,2,h-3,wood);
  for(let j=2;j>=0;j--){
    const k=y-h+j*floor(h*.2),w=round(h*(.19+j*.058));
    for(let i=0;i<w;i++){
      const v=k+i;
      box(x-i-1,v,2*i+3,3,p[2]);box(x-i,v,2*i+1,2,p[3]);
      box(x-i,v,i+1,1,p[4]);box(x-i,v,2,1,p[5]);
      if(i%4===0)box(x,v,round(i*.8),1,p[4]);
    }
  }
}
function bluff({box,disc},x,y,h,frost){
  disc(x+2,y,round(h*.8),'#10233985',3);
  for(let i=0;i<h;i++){
    const w=floor(i*.67),v=y-h+i;
    box(x-w-2,v,2*w+5,1,ink);
    box(x-w,v,2*w+2,1,'#354661');
    box(x-w,v,w+round(2*sin(i*.45)),1,slate);
    box(x-w,v,i<h*.3?w*1.5+1:2,1,frost?white:'#91acac');
  }
}
const tint={night:['#0d15498f','#0f2548a8'],dawn:['#fbd1aa50','#55215d48'],
  morning:['#ffde8440','#2a46551c'],afternoon:['#fde88d20','#14364739'],dusk:['#ff6f365e','#24184e88']};
function landscape(run,light){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=180;
  const b=brushes(canvas),{box,disc,wash}=b,{kind,kit}=run;
  const p=forests[light.season]||forests.summer;
  let seed=run.seed;
  const rnd=n=>floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  wash(0,0,384,180,p[1],p[0]);
  for(let i=0;i<800;i++){
    const x=rnd(384),y=rnd(180);
    disc(x,y,4+rnd(12),rnd(2)?'#17395819':'#fee79612',3+rnd(5));
  }
  for(let i=0;i<2200;i++)box(rnd(384),rnd(180),rnd(4)+1,1,rnd(2)?'#e9f68953':'#2754514f');
  // A winding channel and tributaries that change with the trip's seed.
  const bends=rnd(200),fork=rnd(3),marsh=kind==='rescue';
  const rivers=marsh?[124,256]:[124+fork*66];
  const bank=(u,y)=>u+12*cos(y*.044+bends+u)+5*sin(y*.115+u);
  for(const u of rivers)for(let y=0;y<180;y++){
    const x=round(bank(u,y)),r=round(13+3*sin(y*.14+u)+rnd(3));
    for(const [w,k] of [[r+4,'#d7bd70'],[r+3,'#764537'],[r+1,ink],[r,'#83dbc3'],
      [r-1,'#359b96'],[r-4,'#22768a'],[r-7,'#1c5f77']])box(x-w,y,2*w+1,1,k);
    box(x-r+rnd(r*2),y,rnd(7)+1,1,'#abfcdf61');
  }
  const field=kind==='flour';
  if(field)for(const x of [3,67,265,330])for(const y of [8,145]){
    box(x,y,51,28,timber);
    for(let i=0;i<50;i++){
      const u=x+i;
      box(u,y,1,28,i%7<2?'#945936':'#d4963d');
      if(i%7>1)for(let j=0;j<6;j++)box(u,y+j*5-rnd(4),1,2,gold);
    }
  }
  const quarry=kind==='ore'||kind==='repair';
  for(let y=0;y<213;y+=4)for(let j=0;j<(kind==='timber'?15:9);j++){
    const x=rnd(394)-5,edge=x<60||x>325||y<20||y>175;
    if((!edge&&rnd(4))||rivers.some(u=>abs(x-bank(u,y))<19))continue;
    if(quarry&&rnd(3))bluff(b,x,y,6+rnd(edge?23:9),light.season==='winter');
    else tree(b,x,y,12+rnd(edge?25:10),p);
  }
  const current=[];
  for(let x=0;x<384;x++){
    const y=round(91+11*sin(x*.037+bends)+4*cos(x*.065));
    const r=round(19+4*sin(x*.082)+rnd(3)+(marsh?9:0));
    const mouth=rivers.some(u=>abs(x-bank(u,y))<14);
    for(const [w,k] of [[r+4,'#dbc77f'],[r+3,'#795043'],[r+1,ink],[r,'#88d8bd'],
      [r-1,'#369d95'],[r-4,'#247c88'],[r-8,'#1c5f77']]){
      if(!mouth||w<r-4)box(x,y-w,1,w*2+1,k);
    }
    box(x,y+rnd(2*r)-r,rnd(6)+1,1,'#cafce35e');
    if(!rnd(7))current.push([x,y+rnd(r)-r/2]);
  }
  if(kit.age===2){
    // The installed line crosses the far bank, visible from any trail.
    track(b,158);
    for(const x of [23,358]){
      b.line(x,164,x,126,ink,4);b.box(x+1,127,1,35,wood);box(x-6,127,16,3,ink);
      for(const u of [x-4,x+6]){box(u,124,2,3,ink);box(u,124,2,1,mint)}
    }
  }
  wash(0,0,384,180,...(tint[light.phase]||tint.morning));
  wash(0,0,384,30,'#11243870','#11243800');
  wash(0,145,384,35,'#11243800','#11243870');
  return {canvas,current};
}

function cargo(b,kind){
  const {line,box,disc,cog}=b;
  if(kind==='timber'){
    for(const [x,y] of [[-2,1],[5,5],[3,-3]]){
      line(x-11,y+1,x-4,y-4,ink,8);line(x-10,y+2,x-4,y-3,wood,6);
      line(x-10,y+2,x-4,y-3,gold);line(x-9,y+5,x-4,y+1,timber,2);
      disc(x,y,5,ink);disc(x,y,4,gold);disc(x,y,2,wood);box(x,y,1,1,ivory);
    }
  }else if(kind==='flour'){
    disc(0,3,9,ink,8);disc(0,3,8,wood,7);disc(-1,2,7,gold,6);
    for(let i=0;i<6;i++){
      box(-6+i*.5,-10+i,13-i,1,ink);box(-4+i*.5,-10+i,9-i,1,gold);
    }
    box(-4,-6,9,3,timber);box(-4,-6,8,1,coral);
    box(0,0,1,8,timber);for(let i=0;i<3;i++){
      box(-2,i*2,2,1,timber);box(1,i*2-1,2,1,timber);
    }
  }else if(kind==='ore'){
    for(const [x,y] of [[0,-3],[-6,4],[5,4]]){
      disc(x,y,6,ink);disc(x,y,5,slate);disc(x-1,y-2,4,'#9cb8c3',2);
      box(x-2,y-4,3,1,white);line(x-3,y+2,x,y,coral,2);box(x-1,y,2,1,gold);
    }
    star(b,6,-8,1);
  }else if(kind==='rescue'){
    disc(0,0,11,ink);disc(0,0,10,ivory);
    for(const i of [-1,1])for(const j of [-1,1])line(i*4,j*4,i*6,j*6,coral,4);
    disc(0,0,6,ink);disc(0,0,5,sea);box(-3,1,5,1,mint);
  }else if(kind==='survey'){
    disc(0,0,11,ink);disc(0,0,10,gold);disc(0,0,8,'#214157');
    for(let i=0;i<4;i++)box(7*cos(i*PI/2),7*sin(i*PI/2),1,1,white);
    for(const x of [-2,0,2]){
      line(x,0,5,-8,coral,2);line(x,0,-5,8,white,2);
    }
    disc(0,0,2,ink);box(0,0,1,1,gold);
  }else cog(0,0,8,0);
}
function camp({line,box,disc,glow},t){
  for(let i=0;i<16;i++){
    box(-11+i*.5,8-i,22-i,1,ink);box(-9+i*.5,8-i,18-i,1,wood);
    box(-9+i*.5,8-i,13-i*.6,1,ivory);
    if(i<10)box(-7+i*.4,8-i,8-i*.8,1,shadow);
  }
  line(-4,-7,-4,-11,ink);box(-3,-11,8,3,coral);
  box(4,7,8,2,timber);disc(7,4,3,coral,3+round(sin(t*5)));disc(7,5,2,yellow);
  glow(7,5,8,'#ff7a3a98');
}
function relic(b,t){
  const {line,box,glow}=b;
  glow(0,0,16,'#55ffe7af');
  for(const d of [-1,1]){
    line(-1,-10*d,-9,0,ink,3);line(-1,-10*d,7,0,ink,3);
    for(let i=0;i<8;i++){
      box(-i,-10*d+1.27*i*d,i+1,2,d>0?'#24a8af':white);
      box(0,-10*d+1.27*i*d,i+1,2,d>0?'#2386a1':mint);
    }
  }
  line(0,-9,0,9,white);line(-7,0,7,0,mint);star(b,7,-7,1+round(sin(t*3)),white);
}
function house({box,disc,glow},age){
  box(-11,-2,23,13,ink);box(-10,-1,21,10,wood);box(-10,7,21,2,timber);
  box(5,-12,5,10,ink);box(6,-11,3,7,slate);
  for(let i=0;i<12;i++){
    box(-i-2,i-12,5+2*i,2,ink);
    box(-i,i-12,2*i+1,1,age===2?sea:cherry);box(-i,i-12,2,1,age===2?mint:coral);
  }
  box(-14,0,29,1,gold);
  box(-3,3,7,8,ink);box(-2,4,5,6,timber);box(1,6,1,1,gold);
  for(const x of [-7,7]){box(x-2,2,5,5,ink);box(x-1,3,3,3,yellow);glow(x,4,7,'#ffbb4cad')}
  disc(0,-4,3,ink);box(-1,-5,3,3,ivory);
}
function marker(b,n,run,open,current,visited){
  const {c,disc,box,glow,line}=b;
  c.save();c.translate(n.x,n.y);
  disc(1,6,18,'#071c32a0',14);
  if(open||current)glow(0,0,28,open?'#ffc33db5':'#45ffdfa0');
  const color=open?yellow:current?mint:n.type==='threat'?'#de604d':'#82afa6';
  disc(0,0,open?19:17,ink);disc(0,0,open?18:16,color);
  disc(0,0,15,n.type==='threat'?'#481f37':open?'#284351':'#18384b');
  if(current&&run.phase==='travel'){
    disc(0,1,12,'#274351');
  }else if(n.type==='cargo')cargo(b,run.kind);
  else if(n.type==='relic')relic(b,0);
  else if(n.type==='threat'){
    sprite(b,sentry,-9,-8);
    for(const d of [-1,1])glow(4*d,0,5,'#ff381873');
    if(run.kit.combat&&patrol(run,run.nodes.indexOf(n)).elite){
      line(-6,-9,6,-9,gold,2);
      for(const x of [-6,0,6])box(x,-12,2,4,gold);
      box(0,-12,2,2,white);
    }
  }else if(n.type==='camp')camp(b,0);
  else if(n.type==='home')house(b,run.kit.age);
  else if(n.type==='duty'){
    if(run.kit.duty===2){
      box(-8,-9,3,18,gold);box(-8,-9,16,3,ivory);box(5,-6,1,9,ivory);box(1,2,9,7,gold);
    }else{
      box(-1,-11,2,22,ivory);box(-9,-8,13,5,gold);box(-4,0,13,5,mint);
      line(-12,-6,-8,-9,gold,2);line(12,2,8,5,mint,2);
    }
  }
  else {box(-5,-9,2,17,gold);box(-4,-9,12,7,coral);box(-4,-9,12,1,ivory)}
  if((open||current&&run.phase!=='travel')&&trailOpportunity(run,n)){
    disc(14,-14,7,ink);
    disc(14,-14,6,'#174b49');
    star(b,14,-14,3,mint);
  }
  if(visited){
    disc(0,0,15,'#15243599');line(-6,0,-2,4,mint,2);line(-2,4,6,-5,mint,2);
  }
  c.restore();
}
function trail(b,a,z,open,visited){
  const {line,box}=b;
  const dx=z.x-a.x,dy=z.y-a.y;
  line(a.x-2,a.y-1,z.x-2,z.y-1,ink,5);
  line(a.x-1,a.y-1,z.x-1,z.y-1,open?gold:visited?mint:'#698c95',3);
  if(open)return;
  for(let j=0;j<8;j++){
    box(a.x+dx*j/8,a.y+dy*j/8,1,1,visited?'#277573':ivory);
  }
}

function fork(b,a,z,t){
  const {line,box}=b;
  const v=20+round(1.6*sin(t*3));
  for(const d of [-1,1]){
    line(z.x+d*(v+3),z.y-3,z.x+d*v,z.y,ivory,2);
    line(z.x+d*(v+3),z.y+3,z.x+d*v,z.y,ivory,2);
  }
  for(let j=0;j<3;j++){
    const f=.31+.12*(j+t*1.6%1);
    box(a.x+(z.x-a.x)*f-1,a.y+(z.y-a.y)*f-1,2,2,white);
  }
  b.c.save();b.c.translate(z.x,z.y);
  if(z.type==='camp')camp(b,t);
  else if(z.type==='relic')relic(b,t);
  b.c.restore();
}

const sky={
  dawn:['#5354a1','#ffcb8c','#a67999','#66527d','#413969'],
  morning:['#4292c5','#ffe3a5','#8cb1bc','#558b98','#264f64'],
  afternoon:['#3379ba','#cbf1d5','#66b5c8','#3885a3','#144664'],
  dusk:['#463577','#ff965e','#af607a','#76446d','#3d3055'],
  night:['#0d1443','#41869e','#304a7e','#203668','#101b3f']
};
function bridge(run,light){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=180;
  const b=brushes(canvas),{wash,box,disc,line,glow,board}=b;
  const night=light.phase==='night',p=sky[light.phase]||sky.morning;
  const sun=light.phase==='dusk'?205:162,offset=run.seed%100;
  wash(0,0,384,105,p[0],p[1]);
  for(let i=0;i<92;i++){
    const x=(i*107+offset)%384,y=i*23%65;
    box(x,y,night?1:6+i%19,1,night?'#fff2bcac':'#ffeed55e');
  }
  glow(sun,46,51,night?'#81d9ffbf':'#ffd984cb');disc(sun,46,16,night?white:ivory);
  weatherSky(box,run.kit.weather);
  for(let j=0;j<3;j++)for(let x=0;x<384;x++){
    const y=63+j*18+sin(x*.031+j+offset)*12+sin(x*.08+j)*4+sin(x*1.7)*2;
    box(x,y,1,118-y,p[j+2]);
    if(j===2)box(x,y-abs(7*sin(x*3.7)),1,8,p[4]);
  }
  wash(0,106,384,74,p[2],p[4]);
  for(let i=0;i<240;i++){
    const x=(i*107+offset)%384,y=108+i*83%70;
    box(x,y,3+i%10,1,abs(x-sun)<13+i%16?'#ffed9b92':'#cefcee3d');
  }
  const trees=forests[light.season]||forests.spring;
  for(const edge of [0,384]){
    disc(edge,131,59,p[4],8);
    disc(edge,129,55,trees[2],7);
    disc(edge,128,53,trees[0],5);
    box(edge-63,139,126,1,'#fff2bc85');
  }
  for(const x of [0,13,37,351,370,384])tree(b,x,130,40+x%37,trees);
  if(run.kit.age===2)track(b,143);
  else{
    for(let x=0;x<384;x+=48){
      box(x,146,9,34,ink);box(x+1,146,6,34,timber);box(x+1,146,2,34,wood);
      line(x+3,170,x+31,146,ink,5);line(x+3,170,x+31,146,wood,2);
    }
    board(0,143,384,9);
  }
  wash(0,96,384,84,'#11243800','#1124387a');
  return canvas;
}
function encounter(b,run,t){
  const {c,box,disc,glow,label}=b;
  for(let i=0;i<40;i++)box((i*63+t*11)%384,109+i*79%31,4+i%5,1,'#fff3c375');
  const exposed=run.intent==='wind',slam=run.intent==='slam';
  const surge=run.intent==='surge',brace=run.intent==='brace';
  const x=slam?283:272;
  glow(x-30,93,62,exposed?'#63ffdd77':'#ff532b99');
  c.save();c.translate(x,143);c.scale(2,2);
  drawFighter(c,'hound',0,0,exposed||brace?'guard':slam?'idle':'strike',t);c.restore();
  if(brace){
    for(let i=0;i<5;i++){
      const y=79+10*i,u=x-71+Math.abs(i-2)*4;
      box(u-2,y-2,10,14,ink);box(u,y,6,10,slate);
      box(u,y,2,10,mint);box(u+2,y+4,4,2,white);
    }
  }else if(surge){
    for(const d of [-1,1]){
      const u=x+d*39;
      glow(u,78,32,'#bc92ffb0');
      for(let j=0;j<6;j++){
        const v=round(5*sin(t*6+2*j));
        b.line(u+v,57+6*j,u+round(5*sin(t*6+2*j+2)),63+6*j,'#f7cafa',2);
      }
    }
  }
  disc(90,141,27,'#162c499f',4);
  for(let i=0;i<7;i++)star(b,93+sin(t+i*1.7)*45,91+cos(t*.82+i)*44,1,yellow);
  wisp(b,90,91,t,3);
  for(let j=0;j<run.foe;j++){
    const u=round(x+12*(j-(run.foe-1)/2));
    box(u-5,38,10,6,ink);box(u-4,39,8,4,coral);box(u-4,39,8,1,gold);
  }
  label(x,25,attackLabel(run),exposed?mint:ivory,13);
  if(run.kit.combat){
    const title=patrol(run).elite?'Elite · ':'';
    label(92,25,title+run.turns+(run.turns===1?' turn left':' turns left'),run.turns===1?gold:ivory,12);
    for(let i=0;i<3;i++){
      box(72+i*14,38,12,6,ink);box(73+i*14,39,10,4,i<run.turns?mint:slate);
    }
  }
}

function waypoints(run,open){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=180;
  const b=brushes(canvas),{c}=b;
  const {nodes,pos,trail:path}=run;
  const here=nodes[pos];
  for(const n of nodes)for(const j of n.next)trail(b,n,nodes[j],false,false);
  path.forEach((j,i)=>{if(i)trail(b,nodes[path[i-1]],nodes[j],false,true)});
  for(const j of open)trail(b,here,nodes[j],true,false);
  nodes.forEach((n,i)=>{
    if(n.col<=here.col&&pos!==i)c.globalAlpha=.72;
    marker(b,n,run,open.includes(i),i===pos,i!==pos&&path.includes(i));
    c.globalAlpha=1;
  });
  return canvas;
}

import {paintDuty} from './wisp-duty.js?v=32';
const cache=new WeakMap();
export function paintRun(canvas,run,t=0,light={}){
  if(run.phase==='duty')return paintDuty(canvas,run,t);
  const {nodes,pos}=run,here=nodes[pos],move=run.phase==='travel',open=move?here.next:[];
  const b=brushes(canvas),{c,box}=b;
  let base=cache.get(canvas);
  const key=[run.seed,run.kind,run.kit.age,run.kit.duty,run.kit.weather,light.season,light.phase].join('/');
  if(base?.key!==key){
    base={key};cache.set(canvas,base);
  }
  if(run.phase==='threat'){
    base.bridge??=bridge(run,light);
    c.drawImage(base.bridge,0,0);
    weatherAir(box,run.kit.weather,t,'bridge');
    return encounter(b,run,t);
  }
  base.map??=landscape(run,light);
  const route=run.trail.join('-')+run.phase+'/'+run.orders.length;
  if(base.route!==route){
    base.graph=waypoints(run,open);
    base.route=route;
  }
  c.drawImage(base.map.canvas,0,0);
  for(const [x,y] of base.map.current)if(sin(t*2+y)>.15)box(x+sin(t+y)*2,y,4,1,'#c9ffecd3');
  weatherAir(box,run.kit.weather,t,'map');
  c.drawImage(base.graph,0,0);
  for(const j of open)fork(b,here,nodes[j],t);
  wisp(b,here.x-(move?0:15),here.y-(move?1:12),t);
}
