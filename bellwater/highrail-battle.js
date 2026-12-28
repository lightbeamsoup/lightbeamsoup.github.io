import {scene,coach,person,track,rose,snow,teal,slate,scarlet,blue} from './highrail-scenes.js';
import {ink,shadow,wood,timber,ivory,gold,sea,mint} from './craft-art.js';
import {drawFighter} from './fighters.js';
import {forecast,heroes,cars,kind,monsters,incoming,open,resting} from './highrail-convoy.js?v=27';
const {cos,sin,round}=Math;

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
  if(hero===3){person(b,x,y,'#82439b',wood,t);return}
  c.save();c.translate(x,y);c.scale(.8,.8);
  drawFighter(c,['mara','orin','tess'][hero],0,0,rest?'guard':'idle',t);
  c.restore();
}
function fight(b,s,ctx,t){
  const {box,disc,label,line,glow,frame}=b;
  const intents=incoming(s);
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
      if(s.mark[i])label(x+36,35,'+'+s.mark[i],mint,12);
      box(x-54,60,108,16,power?'#622f43':teal);
      label(x,69,locked?'LOCK · '+cars[victim]+' '+power:power?cars[victim]+' −'+power:'STOPPED',power?'#ffd7aa':mint,12);
    }else label(x,11,'CLEAR',mint,11);
    const loss=Math.max(0,intents[i]-s.guard[i]),hull=s.hull[i];
    if(target&&friendly)box(x-59,79,118,44,gold);
    box(x-53,83,106,34,ink);
    const scale=96/(s.max+3*s.safety);
    box(x-48,88,96,6,slate);
    box(x-48,88,scale*hull,6,rose);
    box(x-48,88,scale*Math.max(0,hull-loss),6,mint);
    const text=cars[i]+' '+hull+(s.guard[i]?' +'+s.guard[i]:'');
    label(x,105,text,hull<=loss?rose:snow,12);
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
  if(['orders','skill','target'].includes(s.phase)){fight(b,s,ctx,t);return}
  const {box,label,frame,c}=b;
  track(b,153);
  for(let i=0;i<3;i++)coach(b,64+128*i,153,t*.2,i===2?2:i===1&&ctx.town?.car==='freight'?1:0);
  for(let i=0;i<4;i++)crew(b,i,47+i*45,104,s.phase==='lost',t);
  c.save();c.translate(301,100);c.scale(1.4,1.4);
  if(s.phase!=='rest'&&!(s.phase==='end'&&!s.spared))creature(b,kind(s,1),0,0,t,s.spared);
  else if(s.leg===1){person(b,0,0,sea,gold,t);person(b,22,0,scarlet,wood,t)}
  else b.cog(0,-16,11,t*.3);
  c.restore();
  if(s.phase==='review'){
    frame(42,17,300,59,teal);
    label(192,34,'HULL  '+s.max+' / CAR    ·    SPARES  '+s.parts,ivory,13);
    label(192,56,'Read the Hint for your equipment.',mint,12);
  }else{
    frame(33,9,318,22,teal);
    label(192,21,s.phase==='lost'?'Safety siding · Ready to restart':s.phase==='end'?'Clear to the high station':'Escort · '+['The first pack','The linked flame','The incline lift','The watch of the pass'][s.leg],ivory,13);
  }
  box(0,165,384,15,ink);
  for(let i=0;i<4;i++){
    const u=31+i*95;
    label(u+18,173,['Steps','Tarn','Incline','Watch'][i],i===s.leg?gold:i<s.leg?mint:snow,10);
  }
}
