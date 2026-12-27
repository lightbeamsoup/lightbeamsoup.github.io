import {scene,person,track,coach,rose,snow,teal,slate,scarlet,blue} from './highrail-scenes.js';
import {ink,shadow,wood,timber,ivory,gold,sea,mint} from './craft-art.js';
import {grades,weight,manifest,supply,titles} from './highrail-trial.js?v=19';
import {drawFighter} from './fighters.js';
const {sin,cos}=Math;
function tickets(b,s,t){
  const {box,label,line,frame}=b;
  const {front,rear}=weight(s);
  frame(6,4,372,20,teal);
  label(98,14,'Front · '+front,ivory,13);label(285,14,'Rear · '+rear,ivory,13);
  manifest(s).forEach(([name,n,p],i)=>{
    const x=66+i%3*126,y=61+Math.floor(i/3)*75,j=s.load.indexOf(i);
    const color=j>=0?teal:p?slate:timber;
    frame(x-57,y-30,114,60,color);
    box(x-57,y+8,114,1,j>=0?mint:gold);
    if(p)person(b,x-36,y+2,sea,gold,t);
    else{
      box(x-46,y-20,22,22,ink);box(x-44,y-18,18,18,wood);
      line(x-43,y-17,x-29,y-3,gold,2);line(x-29,y-17,x-43,y-3,gold,2);
    }
    label(x+13,y-16,name,ivory,12);
    label(x+13,y-1,(p?'Seat':'Parcel')+' · '+n,snow,11);
    label(x,y+20,j>=0?(j<2?'Front':'Rear')+' '+(j%2+1)+'  ✓':'Load +',j>=0?mint:gold,12);
  });
}
function route(b,s,t){
  const {box,label,frame,line,disc}=b;
  const v=grades(s);
  const points=[0];for(const [g] of v)points.push(points.at(-1)+g);
  const spacing=360/v.length;
  const x=i=>12+i*spacing;
  const y=i=>47+points[i]*7;
  box(0,0,384,82,'#0e2138d8');
  for(const [i,[g,min,max]] of v.entries()){
    const center=x(i)+spacing/2,known=i<s.section+s.sight,current=i===s.section;
    const k=i<s.section?mint:current?gold:known?snow:'#8291ae';
    if(current)box(x(i),0,spacing,82,'#ffbf4533');
    if(known){
      line(x(i),y(i),x(i+1),y(i+1),k,2);
      disc(x(i),y(i),3,k);disc(x(i+1),y(i+1),3,k);
      label(center,12,min+'–'+max,k,13);
      label(center,28,(g>0?'+':'')+g,k,11);
    }else label(center,24,'?',k,12);
  }
  const u=x(s.section);
  box(u-7,y(s.section)-8,16,10,ink);box(u-6,y(s.section)-7,13,6,gold);
  disc(u-3,y(s.section)+1,2,ink);disc(u+4,y(s.section)+1,2,ink);
  track(b,143,s.phase==='drive'?t:0);
  for(let i=0;i<3;i++)coach(b,64+i*128,143,t,i===2?2:s.runs[s.run]===1||s.run===2&&i===1?1:0);
  frame(18,151,348,23,teal);
  label(76,163,'SPEED  '+s.speed,gold,13);label(193,163,'STEAM  '+s.steam,ivory,13);
  label(305,163,'STOPS  '+s.buffer,mint,13);
}
function cupboard(b,s,t){
  const {box,label,frame,cog}=b,v=supply(s);
  for(let i=0;i<19;i++)b.board(0,i*10,384,10);
  frame(7,7,370,166,teal);
  label(192,22,'SPARE PARTS   /   SIX SHIFTS',ivory,13);
  for(let i=0;i<6;i++){
    const x=42+i*60,{n,add,stock}=v.list[i];
    label(x,44,'−'+n,rose,14);
    frame(x-22,60,44,72,shadow);
    for(let j=0;j<6;j++){
      const y=120-j*10;
      box(x-16,y,32,7,j>=stock?slate:mint);
      if(j<stock)box(x-16,y+3,31,3,sea);
    }
    if(stock<0||stock+n>6)label(x,88,'!',rose,24);
    if(add)cog(x+14,60,7,t);
    label(x,147,stock+' left',stock<0?rose:snow,11);
  }
  box(10,160,364,2,gold);
}
export function trialPaint(canvas,s,ctx,t=0){
  const area=s.phase==='council'||s.phase==='treaty'?3:s.run;
  const b=scene(canvas,area,t);
  if(s.phase==='manifest'){tickets(b,s,t);return}
  if(['drive','stop','fork'].includes(s.phase)){route(b,s,t);return}
  if(s.phase==='depot'){cupboard(b,s,t);return}
  const {box,line,label,frame,glow,c}=b;
  const ending=area===3;
  track(b,149);
  for(let i=0;i<3;i++)coach(b,64+i*128,149,0,i===2?2:s.runs[s.run]===1||s.run===2&&i===1?1:0);
  if(ending){
    for(const [x,color,name,key] of [[56,wood,'Ironfall','ironfall'],[279,teal,'Larkspur','larkspur']]){
      box(x-2,25,5,81,ink);
      const selected=s.link===key;
      frame(x,27,83,27,color);
      if(selected)glow(x+44,40,42,'#ffce6d99');
      label(x+42,41,name,selected?gold:ivory,13);
      person(b,x+18,99,color,selected?gold:wood,t);
      if(selected)person(b,x+43,100,color,snow,t);
    }
    for(let j=0;j<7;j++){
      const u=(j*59+t*3)%390,v=77-((t*5+j*11)%74);
      glow(u,v,10,'#ffd26785');box(u-2,v-3,5,6,gold);box(u-1,v,3,3,snow);
    }
  }else{
    frame(80,10,224,24,teal);
    label(192,23,titles[s.runs[s.run]]+' · '+(s.run+1)+' of 3',ivory,13);
  }
  for(const [i,hero] of ['mara','tess','orin'].entries())drawFighter(c,hero,125+i*51,99,s.phase==='arrived'?'win':'idle',t);
  person(b,197,102,'#77479a',gold,t);
  frame(45,154,294,20,teal);
  label(192,165,ending?'The high station    ✦    Bellwater':'Trial crew   ·   '+s.records.length+' runs certified',mint,12);
}
