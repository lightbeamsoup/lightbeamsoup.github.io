import {scene,coach,person,track,rose,snow,teal,slate,scarlet} from './highrail-scenes.js';
import {ink,shadow,wood,timber,ivory,gold,sea,mint} from './craft-art.js';
import {drawFighter} from './fighters.js';
import {braced,forecast,gust,heroes,cars,kind,monsters,incoming,open,resting} from './highrail-convoy.js?v=38';
const {sin,round}=Math;

function keeper(b,x,y,t,awake){
  const {box,line,glow,disc,cog}=b,k=awake?mint:rose;
  const v=y+sin(t*2)*2;
  for(const d of [-1,1]){
    line(x+d*8,v-12,x+d*26,v+2,ink,5);
    line(x+d*9,v-12,x+d*27,v+1,wood,2);
    cog(x+d*25,v-7,9,t*d);
    box(x+d*25-5,v,11,10,ink);box(x+d*25-3,v+1,7,7,timber);
  }
  for(let j=0;j<16;j++){
    box(x-9-j*.6,v-6+j,18+j*1.2,2,ink);
    box(x-7-j*.6,v-6+j,14+j*1.2,1,j%5===0?gold:teal);
  }
  disc(x,v+5,7,ink);disc(x,v+5,5,k);disc(x,v+5,2,ivory);
  box(x-15,v-29,31,22,ink);box(x-13,v-27,27,18,wood);
  box(x-11,v-24,23,11,shadow);box(x-8,v-21,17,3,k);
  disc(x,v-20,4,k);disc(x,v-21,2,snow);
  for(const d of [-1,1]){
    line(x+10*d,v-23,x+17*d,v-34,ink,4);
    line(x+11*d,v-24,x+18*d,v-33,gold,2);
  }
  glow(x,v-19,18,awake?'#82ffe999':'#ff934e8a');
}
function creature(b,id,x,y,t,awake=false){
  if(id===3)keeper(b,x,y-13,t,awake);
  else if(id===2){
    b.cog(x,y-22,18,t*.6);
    b.box(x-9,y-23,18,22,ink);b.box(x-6,y-22,12,17,wood);
    b.disc(x,y-16,5,shadow);b.disc(x,y-16,3,rose);
  }else drawFighter(b.c,id===0?'hound':'wisp',x,y,'idle',t);
}
function crew(b,hero,x,y,rest,t){
  const {c}=b;
  if(hero===3){
    person(b,x,y,'#82439b',gold,t);
    const dy=round(sin(x+t*3)*.55);
    b.box(x-6,y-25+dy,11,5,ink);b.box(x-5,y-24+dy,9,4,sea);b.box(x-6,y-21+dy,14,2,mint);
    b.line(x+4,y-12+dy,x-5,y-6+dy,timber,2);
    b.box(x-8,y-8,7,6,ink);b.box(x-7,y-7,5,4,wood);b.box(x-6,y-6,3,1,ivory);
    return;
  }
  c.save();c.translate(x,y);c.scale(.8,.8);
  drawFighter(c,['mara','orin','tess'][hero],0,0,rest?'guard':'idle',t);
  c.restore();
}
function pennant(b,x,y,t){
  const {box,line}=b;
  line(x,y,x,y-19,ink,3);box(x+1,y-17,1,15,gold);
  for(let i=0;i<17;i++){
    const v=y-18+sin(i*.36-t*4)*1.5;
    box(x+2+i,v,1,11-i*.3,ink);
    box(x+2+i,v+1,1,9-i*.3,i%8<4?scarlet:ivory);
  }
}
const combat=s=>['orders','skill','target','disable'].includes(s.phase);
function scenery(b,s,t){
  const {line,box,disc,cog}=b;
  if(s.leg===1&&combat(s)){
    // The survivors inherit the flame when another fuse goes out.
    const live=[0,1,2].filter(i=>s.foes[i]>0);
    if(live.length>1){
      const y=39;
      for(let x=64+live[0]*128;x<=64+live.at(-1)*128;x++){
        const v=y+sin(x*.07+t*4)*3;
        box(x,v-1,1,4,'#623f9c');box(x,v,1,2,'#ffc4f2');
      }
    }
  }
  if(s.leg===2&&s.phase!=='rest'){
    for(const x of [5,376]){
      box(x-5,0,10,150,ink);box(x-3,0,6,150,timber);
      for(let i=0;i<16;i++)box(x-2,i*10,4,5,wood);
      cog(x,31,8,t*.6);box(x-2,46,5,80,ink);
      const h=Math.min(10,s.phase==='brief'||s.phase==='review'?0:s.lift||0);
      for(let i=0;i<10;i++)box(x-1,117-i*7,3,5,i<h?mint:slate);
    }
  }
  if(s.leg===3&&!['end','rest'].includes(s.phase)){
    for(let j=0;j<3;j++)for(let i=0;i<388;i++){
      const y=23+j*7+9*sin(t*.65+i*.03)+3*sin(t*.78+i*.09);
      box(i,y,1,5+3*sin(i*.15),['#7ee9e04a','#84f2d633','#89bbff22'][j]);
    }
    for(const i of [0,2])if(combat(s)&&s.foes[i]>0){
      const end=i?320:64;
      for(let j=0;j<=12;j++){
        const x=end+(192-end)*j/12,y=41+10*sin(j*Math.PI/12);
        disc(x,y,7,ink,4);disc(x,y,5,gold,3);disc(x,y,3,wood,2);
      }
    }
  }
  if(!s.crosswind&&s.phase!=='wind')return;
  for(let j=0;j<28;j++){
    const u=(j*97+t*63)%420-30,v=20+(j*139)%72;
    line(u,v,u+14+j%13,v-3,'#efffff9c');
  }
  if(s.phase==='wind')for(const x of [15,213,350])pennant(b,x,102,t);
}
function gift(b,s,t){
  const {box,disc,cog,line,glow}=b;
  if(s.leg===0){
    // Hinges, brass cladding and a fitters' lamp at the first siding.
    box(-24,-14,55,16,ink);box(-21,-12,49,11,timber);box(-22,-14,53,3,gold);
    for(let i=0;i<3;i++){
      const x=-16+i*14;
      line(x,-6,x+9,-6,wood,4);disc(x+4,-6,2,ivory);
      cog(x+5,-17-i%2*3,6,t*.55+i);
    }
  }else if(s.leg===1){
    for(const d of [0,6])line(-27,-2+d,7,-2+d,ink,3);
    for(let i=0;i<3;i++){
      const x=-26+10*i,y=-13-4*(i%2);
      box(x,y,12,12,ink);box(x+1,y+1,10,9,wood);box(x+4,y+1,3,9,gold);
    }
    person(b,6,0,sea,gold,t);person(b,22,0,scarlet,wood,t);
    box(16,-27,11,6,teal);box(14,-23,14,2,mint);
  }else if(s.leg===2){
    box(-28,-21,56,22,ink);box(-26,-19,52,18,wood);
    for(const d of [-1,1]){
      box(d*12-10,-18,21,15,ivory);
      for(let j=0;j<4;j++)box(d*12-7,-16+3*j,14-j,1,timber);
    }
    disc(0,-26,6,ink);disc(0,-26,5,gold);disc(0,-26,3,ink);
    box(-1,-22,3,12,gold);box(-1,-13,6,3,gold);glow(0,-18,24,'#fbc94977');
    line(-2,-21,-9,-7,scarlet,2);
  }else{
    for(const d of [-1,1]){
      cog(12*d,-12,10,d*t*.55);
      box(d*12-10,-9,20,7,ink);box(d*12-9,-8,18,4,wood);box(d*12-8,-8,16,1,gold);
    }
  }
}
function fight(b,s,ctx,t){
  const {box,label,glow,frame}=b;
  const intents=incoming(s),wind=gust(s);
  track(b,126,t*.4);
  for(let i=0;i<3;i++){
    const x=64+128*i,k=kind(s,i);
    const {victim,power}=forecast(s,i);
    const locked=i===1&&s.leg===3&&!open(s);
    const live=s.foes[i]>0;
    const target=s.phase==='target',friendly=s.skill==='wall'||s.skill==='mend';
    const focus=target&&!friendly&&live&&!locked;
    if(focus)box(x-59,2,118,75,'#ffd45d57');
    box(x-56,2,112,17,focus?gold:ink);
    coach(b,x,126,t,i===2?2:i===1&&ctx.town?.car==='freight'?1:0);
    if(live){
      if(s.mark[i])glow(x,40,40,'#b568ffaf');
      b.c.save();b.c.translate(x,62);b.c.scale(.87,.87);creature(b,k,0,0,t+i,open(s));b.c.restore();
      label(x,11,monsters[k]+' · '+s.foes[i]+' HP',locked?rose:ivory,12);
      if(braced(s,i)){
        box(x-55,20,55,15,'#794222');label(x-28,28,'BRACED',gold,10);
      }
      if(s.mark[i])label(x+39,31,'×'+s.mark[i],mint,11);
      box(x-54,60,108,16,power?'#622f43':teal);
      label(x,69,!power?'STOPPED':locked?'LOCK · '+cars[victim]+' −'+power:cars[victim]+' −'+power,power?'#ffd7aa':mint,12);
    }else label(x,11,'CLEAR',mint,11);
    const loss=Math.max(0,intents[i]-s.guard[i]),hull=s.hull[i];
    if(target&&friendly)box(x-59,79,118,44,gold);
    if(hull<=loss)box(x-55,81,110,38,scarlet);
    box(x-53,83,106,34,ink);
    if(wind?.victim===i)pennant(b,x-54,54,t);
    const scale=96/(s.max+3*s.safety);
    box(x-48,88,96,6,slate);
    box(x-48,88,scale*hull,6,rose);
    box(x-48,88,scale*Math.max(0,hull-loss),6,mint);
    const text=cars[i]+' '+hull+(loss?' → '+Math.max(0,hull-loss):s.guard[i]?' ✓':'');
    label(x,105,text,hull<=loss?rose:loss?ivory:snow,11);
    if(s.guard[i])label(x,122,'Block '+s.guard[i],mint,10);
  }
  box(0,129,384,51,ink);
  for(let i=0;i<4;i++){
    const x=51+i*94,idle=resting(s,i),used=s.crew.includes(i)||idle,focus=s.actor===i;
    frame(x-43,133,86,42,used?shadow:focus?sea:teal);
    crew(b,i,x-24,170,used,t);
    label(x+12,148,heroes[i],used?'#aeacc4':ivory,12);
    label(x+12,163,idle?'REST':used?'DONE':focus?'ACTING':'READY',used?'#aeacc4':mint,9);
  }
}
export function convoyPaint(canvas,s,ctx,t=0){
  const b=scene(canvas,s.leg,t);
  scenery(b,s,t);
  if(combat(s)){fight(b,s,ctx,t);return}
  const {box,label,frame,c}=b;
  track(b,153);
  for(let i=0;i<3;i++)coach(b,64+128*i,153,t*.2,i===2?2:i===1&&ctx.town?.car==='freight'?1:0);
  for(let i=0;i<4;i++)crew(b,i,47+i*45,104,s.phase==='lost',t);
  c.save();c.translate(301,100);c.scale(1.4,1.4);
  if(s.phase==='rest'||s.phase==='end'&&!s.spared)gift(b,s,t);
  else creature(b,kind(s,1),0,0,t,s.spared);
  c.restore();
  if(s.phase==='review'){
    frame(42,17,300,59,teal);
    label(192,34,'HULL  '+s.max+' / CAR    ·    SPARES  '+s.parts,ivory,13);
    label(192,56,'Read the Hint for your equipment.',mint,12);
  }else{
    frame(33,9,318,22,teal);
    const title=s.phase==='lost'?'Safety siding · Ready to restart':s.phase==='end'?
      (s.spared?'Hallow joins the crew':'The recovered brakes'):s.phase==='rest'?
        ['The fitters’ bench','A family at the siding','The station book'][s.leg]:
        (s.crosswind||s.phase==='wind'?'Crosswind · ':'Escort · ')+['The first pack','The linked flame','The incline lift','The watch of the pass'][s.leg];
    label(192,21,title,ivory,13);
  }
  box(0,165,384,15,ink);
  for(let i=0;i<4;i++){
    const u=31+i*95;
    label(u+18,173,['Steps','Tarn','Incline','Watch'][i],i===s.leg?gold:i<s.leg?mint:snow,10);
  }
}
