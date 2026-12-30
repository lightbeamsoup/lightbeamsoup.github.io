import {scene,person,track,coach,rose,snow,teal,slate,scarlet,blue} from './highrail-scenes.js';
import {ink,shadow,wood,timber,ivory,gold,sea,mint} from './craft-art.js';
import {grades,weight,manifest,supply,titles,ticketPlan} from './highrail-trial.js?v=46';
import {drawFighter} from './fighters.js';
const {sin,cos}=Math;
// Match the names on the manifest. The third run remembers the workshop
// operator and heat vote frozen at departure, including on a saved trail.
const riders={
  Ina:[scarlet,'#eee1af'],Ada:['#a45190',shadow],Fen:[sea,'#643d37'],Ivo:[wood,shadow],
  Porter:[slate,timber],Hikers:['#428658',gold],Twins:['#588ede',wood],
  Choir:['#ac5067',shadow],Herbalist:['#4a9153','#ddd1ac']
};
function ticketArt(b,x,y,name){
  const {box,disc,line,cog}=b;
  const rider=riders[name];
  if(rider){
    const [coat,hair]=rider;
    const group=name==='Choir'?[-8,8,0]:['Twins','Hikers'].includes(name)?[-6,6]:[0];
    for(const offset of group){
      const u=x+offset,v=y+(offset?name==='Choir'?-3:1:0);
      if(name==='Hikers')box(u-8,v-13,9,11,timber);
      person(b,u,v,name==='Twins'&&offset>0?scarlet:coat,hair);
      if(name==='Choir'){
        box(u-5,v-10,11,6,ink);box(u-4,v-9,9,4,ivory);box(u,v-9,1,4,timber);
      }
      if(name==='Hikers'||name==='Herbalist'){
        const band=name==='Hikers'?scarlet:sea;
        box(u-8,v-22,17,2,gold);box(u-4,v-26,10,4,ivory);box(u-5,v-24,12,2,band);
      }
    }
    if(name==='Porter'||name==='Fen'||name==='Ivo'){
      box(x-6,y-25,13,4,coat);box(x-7,y-22,17,2,ink);box(x-2,y-24,5,1,gold);
      if(name==='Ivo'){disc(x+1,y-23,3,ink);disc(x+1,y-23,2,ivory)}
      if(name==='Porter'){box(x+6,y-13,7,6,ink);b.frame(x+5,y-9,9,8,wood)}
    }
    if(name==='Herbalist'){
      line(x+7,y-4,x+12,y-15,mint,2);
      for(let i=0;i<3;i++)disc(x+8+i*3,y-14-i%2*3,2,i?rose:ivory);
    }
    return;
  }
  disc(x,y,14,'#101c3185',2);
  if(name==='Piano'){
    b.frame(x-11,y-21,22,15,shadow);
    box(x-13,y-22,26,2,gold);box(x-2,y-18,5,1,gold);
    box(x-12,y-12,24,6,ivory);
    for(const u of [-10,-7,-1,2,5,10])box(x+u,y-12,2,4,ink);
    for(const u of [-12,9])box(x+u,y-6,3,6,ink);
  }else if(name==='Mail'){
    b.frame(x-12,y-19,25,16,ivory);
    for(const d of [-1,1])line(x+d*12,y-19,x,y-9,timber,2);
    disc(x,y-9,4,scarlet);box(x-1,y-11,3,1,rose);
  }else if(name==='Gears'){
    cog(x-4,y-13,9,.2);cog(x+8,y-6,5,.7);
  }else if(name==='Tools'){
    line(x-9,y-24,x+9,y-4,gold,3);line(x-12,y-21,x-4,y-27,slate,5);
    line(x-11,y-20,x-4,y-26,blue,2);
    line(x-9,y-3,x+10,y-22,snow,3);disc(x+8,y-19,4,blue);
    b.frame(x-12,y-10,25,9,scarlet);box(x-2,y-9,5,4,gold);
  }else if(name==='Glass'||name==='Soap'){
    for(let i=0;i<3;i++){
      const u=x-12+i*4,v=y-12-i*4;
      b.frame(u,v,16,10,name==='Glass'?sea:'#f2bd8c');
      if(name==='Glass')line(u+2,v+8,u+10,v,mint,2);
      else box(u+1,v+1,14,2,ivory);
    }
    if(name==='Soap')for(const d of [-10,-4,0])disc(x+d,y-23+d%3,2,snow);
  }else if(name==='Steel'||name==='Bolts'){
    for(let i=0;i<3;i++){
      const u=x+(i===2?0:i?7:-7),v=y-(i===2?12:2);
      if(name==='Steel'){
        b.frame(u-5,v-7,10,6,slate);box(u-5,v-7,10,2,snow);box(u-5,v-5,2,4,blue);
      }else{
        box(u-2,v-8,5,9,blue);box(u-5,v-11,10,5,ink);box(u-4,v-10,8,3,snow);
        for(let j=0;j<3;j++)box(u-2,v-6+2*j,5,1,slate);
      }
    }
  }else if(name==='Stone'){
    for(const [dx,dy] of [[-7,0],[7,0],[0,-9]]){
      disc(x+dx,y-6+dy,7,ink,6);disc(x+dx,y-7+dy,6,'#8594aa',4);
      box(x+dx-3,y+dy-10,6,2,snow);
    }
  }else if(name==='Grain'){
    disc(x,y-9,10,ink,10);disc(x,y-10,9,gold,9);
    box(x-5,y-23,11,5,ivory);box(x-5,y-20,11,3,wood);
    line(x,y-3,x,y-14,timber);
    for(let i=0;i<3;i++)for(const d of [-1,1])line(x,y-6-i*3,x+d*3,y-8-i*3,timber,2);
  }else if(name==='Bread'){
    for(let i=-1;i<=1;i++){
      const u=x+i*8,v=y-14+2*Math.abs(i);
      disc(u,v,5,timber,11);disc(u,v-1,4,gold,10);
      for(let j=0;j<3;j++)line(u-2,v-6+4*j,u+1,v-8+4*j,ivory);
    }
    b.frame(x-12,y-8,24,7,wood);box(x-12,y-8,24,2,gold);
  }
}
function tickets(b,s){
  const {box,label,frame}=b;
  const {front,rear}=weight(s),{undo,weights}=ticketPlan(s);
  const count=s.load.length;
  frame(6,4,372,20,teal);
  for(const [i,tons] of [front,rear].entries()){
    const x=98+i*186,next=i===Math.floor(count/2),full=count>=2*i+2;
    const invalid=count-undo<2*i+2;
    const color=full?(invalid?rose:mint):(next?gold:ivory);
    label(x-24,14,(i?'Rear':'Front')+' · '+tons,color,13);
    for(let j=0;j<6;j++){
      const u=x+18+9*j,target=weights.includes(j+1);
      box(u,8,8,12,ink);
      box(u+1,9,6,10,j<tons?color:target?sea:slate);
      if(target)box(u,20,8,2,ivory);
    }
  }
  manifest(s).forEach(([name,n,p],i)=>{
    const x=66+i%3*126,y=61+Math.floor(i/3)*75,j=s.load.indexOf(i);
    const retry=undo>0&&j>=count-undo;
    const accent=retry?rose:j<0?gold:j<2?mint:blue;
    frame(x-57,y-30,114,60,retry?'#72323f':j>=0?j<2?teal:'#294c80':p?slate:timber);
    box(x-55,y+8,110,21,ink);box(x-55,y+8,110,1,accent);
    ticketArt(b,x-36,y+2,name);
    label(x+16,y-16,name,ivory,12);
    label(x+16,y-1,(p?'Seat':'Parcel')+' · '+n,snow,11);
    const slot=(j<2?'Front':'Rear')+' '+(j%2+1);
    const action=count===4?'Swap rear 2':count<2?'+ Front':'+ Rear';
    label(x,y+19,j<0?action:retry?'Undo · '+slot:slot+'  ✓',accent,12);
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
  if(s.phase==='manifest'){tickets(b,s);return}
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
