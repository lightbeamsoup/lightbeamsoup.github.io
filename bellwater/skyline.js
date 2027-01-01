// Tiny models belong to the same valley as the full-size expedition art.
// A hanging line appears at entry. Its car first moves after a proven shift.
import {brushes,ink,shadow,wood,gold,ivory,mint,timber} from './craft-art.js';
const {sin,cos,round,abs,sqrt}=Math;
const red='#cf4434',marine='#20516c',jade='#267e77',pearl='#fff3ca';
export const milestones=['lift4','crew4','route5','return5'];
export const skyProgress=a=>milestones.filter(id=>a?.done?.includes(id)).length;
export function routeNote(a){
  const river=a.lane==='river';
  return [
    'The cable is up. The car is still at the works.',
    'The lift runs during the shift. The upper berth is clear.',
    'A crew has proved the circuit. The longer approaches still need a survey.',
    (river?'The sheltered lane follows the river.':'The express crosses the ridge.')+' The return needs a full test.',
    (river?'The river circuit':'The ridge express')+' is proved both ways. Watch the landing lamps answer the quay.'
  ][skyProgress(a)];
}
export function ship(b,x,y,r,accent=jade,dark=false,t=0){
  const {line,box,disc,glow}=b,h=round(r*.36);
  x=round(x);y=round(y);
  for(const side of [-1,1]){
    line(x-r*.6*side,y+h*.7,x-r*.32*side,y+h*1.9,ink);
    line(x-r*.3*side,y+h*.75,x-r*.18*side,y+h*1.9,ink);
  }
  for(let i=-h-1;i<=h+1;i++){
    const w=r*.36*(1-abs(i)/(h+2));
    box(x-r-w,y+i,1+w*2,1,ink);box(x-r-w+1,y+i,w*2-1,1,abs(i)<h*.55?accent:red);
  }
  disc(x,y,r,ink,h);
  for(let j=-h+1;j<h;j++){
    const w=round((r-1)*sqrt(1-(j/h)**2));
    box(x-w,y+j,w*2+1,1,j<-h*.67?pearl:j<-h*.26?gold:j<0?wood:j<h*.45?accent:marine);
    for(const k of [-.75,-.36,.12,.63])box(x+w*k,y+j,1,1,j<0?ivory:gold);
    box(x-w,y+j,1,1,shadow);
  }
  const z=y+round(1.44*h),w=round(.43*r);
  box(x-w,z,2*w+1,h+1,ink);box(x-w+1,z+1,w*2-1,h-1,timber);
  box(x-w,z,2*w+1,1,gold);
  for(let j=-w+2;j<w;j+=4)box(x+j,z+2,2,Math.max(1,h-3),ivory);
  if(dark)glow(x,z+3,r,'#ffe17f93');
  line(x-w,z+2,x-w-4,z+2,ink);
  const f=round(sin(t*9)*h*.5);
  line(x-w-5,z+3-f,x-w-4,z+1+f,pearl);
}

function mast(b,x,y,h,active,accent,t){
  const {box,line,disc,glow}=b;
  for(let i=y+6;i<y+h;i+=7){
    line(x-4,i,x+4,i+7,ink);line(x+4,i,x-4,i+7,timber);
    box(x-5,i,1,7,ink);box(x+4,i,1,7,ink);box(x-4,i,1,7,wood);box(x+3,i,1,7,wood);
  }
  box(x-8,y+5,17,4,ink);box(x-7,y+6,15,1,gold);
  disc(x,y,5,ink);disc(x,y,4,wood);disc(x,y,3,active?mint:gold);box(x-1,y-1,2,2,ink);
  if(active){
    glow(x,y,11,'#87ffd478');
    box(x,y-12,1,8,ink);
    for(let i=0;i<13;i++){
      const v=y-12+sin(t*2+i*.42);
      box(x+i,v,1,5-i*.18,accent);box(x+i,v,1,1,pearl);
    }
  }
}
function cable(b,x,y,u,v,t,stage,pass){
  const {box,line,disc}=b;
  const at=f=>y+(v-y)*f+14*f*(1-f);
  for(let j=x;j<=u;j++){
    const h=at((j-x)/(u-x));
    box(j,h,1,1,ink);box(j,h+2,1,1,timber);
  }
  for(const i of [0,1]){
    const f=stage?.5+(i?-.31:.31)*cos(t*.4):i?.06:.94;
    const cx=round(x+(u-x)*f),cy=round(at(f)+2*i);
    disc(cx,cy,2,ink);disc(cx,cy,1,gold);line(cx,cy,cx,cy+6,ink,2);
    box(cx-6,cy+5,14,9,ink);box(cx-5,cy+6,12,7,pass?jade:red);
    if(i===0&&pass)for(let n=-4;n<5;n+=4)box(cx+n,cy+7,2,4,ivory);
    else for(let n=-3;n<6;n+=5)box(cx+n,cy+6,2,7,gold);
    box(cx-4,cy+13,10,1,ink);
  }
}
function signal(b,x,y,stage,t,river){
  const {box,line,disc,glow}=b,accent=river?mint:gold;
  line(x,y,x,y-26,ink,2);box(x-4,y-17,10,2,ink);
  const lamp=(u,v)=>{
    disc(u,v,4,ink);disc(u,v,3,accent);disc(u,v,1,pearl);
    glow(u,v,11+sin(t*2)*3,accent+'8a');
  };
  lamp(x,y-26);
  if(stage===4){lamp(x-4,y-18);lamp(x+5,y-18)}
}

// A dispatch mast goes up as soon as the agreement is signed, even if
// the player has yet to run the first regional post.
export function riverPost(b,office,t){
  const {box,disc,line}=b;
  const colors=({'Ironfall workshop':[red,gold],'Larkspur workshop':[gold,jade],
    'Shared dispatch office':[jade,red]})[office]||[marine,ivory];
  const x=210,y=35;
  box(x-1,y,4,34,ink);box(x,y,1,34,wood);
  disc(x,y,3,ink);disc(x,y,2,gold);
  for(let j=0;j<2;j++){
    const side=j?1:-1;
    for(let i=1;i<=21;i++){
      const v=y+5+j*8+sin(t*2+i*.35);
      box(x+side*i,v,1,9-i*.36,colors[j]);box(x+side*i,v,1,1,ivory);
    }
  }
  box(x-9,y+19,20,13,ink);box(x-8,y+20,18,11,wood);box(x-6,y+21,14,9,ivory);
  line(x-6,y+21,x+1,y+26,timber);line(x+7,y+21,x+1,y+26,timber);disc(x+1,y+26,1,red);
}

export function highRiver(b,s,id,t,dark){
  const a=s.ascent;
  if(!a)return;
  const n=skyProgress(a),pass=s.age?.results?.cStation?.dedication==='passage',river=a.lane==='river';
  const accent=pass?jade:red;
  const {box,line}=b;
  // The first cable spans the south bank. Other districts see it end at
  // the station, and the winch is visible from the works below.
  const lineSites={quay:[-2,33,110,16,23],station:[115,34,254,14,29],town:[-1,29,123,16,30],foundry:[264,28,377,10,43]};
  if(Object.hasOwn(lineSites,id)){
    const [x,y,u,v,h]=lineSites[id];
    cable(b,x,y,u,v,t,n,pass);
    if(x>0)mast(b,x,y,23,n,accent,t);
    mast(b,u,v,h,n,accent,t);
  }else{
    // A striped wind sock is visible from the school and the exchange.
    const x=id==='mill'?131:81;
    line(x,55,x,16,ink,2);
    if(n){
      b.disc(x,15,5,ink);b.disc(x,15,4,wood);b.disc(x,15,3,mint);
      line(x-6,35,x+6,35,ink,2);box(x-3,36,7,6,gold);box(x-4,41,9,2,ink);
      b.glow(x,15,11,'#9bffdf88');
    }
    for(let j=0;j<26;j++){
      const y=17+sin(t*1.7+j*.21)*2+(26-j)*.2;
      box(x-j,y,1,7-j*.13,j%11<6?pearl:red);
    }
  }
  if(n>=3){
    const [x,y]=({town:[263,91],quay:[365,92],station:[365,99],foundry:[224,75],exchange:[225,90],mill:[368,77]})[id];
    signal(b,x,y,n,t,river);
  }
  if(n>=2){
    const [x,y,r]=({town:[228,18,17],quay:[164,12,20],mill:[232,20,22],
      station:[52,21,27],exchange:[280,20,17],foundry:[108,22,18]})[id];
    ship(b,x+sin(t*.16)*19,y+sin(t*.8)*2,r,accent,dark,t);
    if(n===4&&id==='quay'){
      // The blue cloth comes back on the last landing. Keep it above
      // the quay even after changing the certified lane.
      line(365,65,365,46,ink,2);
      for(let i=0;i<25;i++){
        const top=46+sin(t*2+i*.29)*1.7;
        box(365-i,top,1,12-i*.45,marine);
        box(365-i,top+1,1,9-i*.35,'#57b7ff');
        box(365-i,top,1,1,pearl);
      }
      for(let j=0;j<14;j++)box(x+sin(t*.16)*19-r-5-j,y+sin(t*.8)*2+sin(j*.47+t*3)*2,1,2,river?mint:gold);
    }
  }
}

// The chart uses the same orientation as the town map. The traced lane
// ends at the last proved leg and the airship only appears after its trial.
export function overhead(canvas,s,light){
  const b=brushes(canvas),{box,wash,disc,line,label,glow}=b,a=s.ascent,n=skyProgress(a);
  const late=light.phase==='night'||light.phase==='dusk',snow=light.season==='winter';
  let z=673;
  const rand=m=>Math.floor((((z=Math.imul(z,1664525)+1013904223)>>>0)/4294967296)*m);
  const bank=y=>156+42*cos((y-42)/22)+35*sin(y/24),span=y=>11+y*.156;
  const water=late?'#245185':'#267c91';
  wash(0,0,384,180,snow?'#bddcea':'#8caf7e',snow?'#607d96':'#347b6d');
  for(let i=0;i<2000;i++)box(rand(384),rand(180),rand(8)+2,1,i%3?'#f4ffce29':'#14423830');
  for(let v=0;v<180;v++){
    const x=bank(v),w=span(v);
    for(const [offset,k] of [[5,'#244e45'],[3,'#ecd196'],[0,water]]){
      box(x-w-offset,v,2*(w+offset),1,k);
    }
    box(x+rand(w)-w/2,v,rand(8)+1,1,'#91e1ce95');
  }
  for(let j=0;j<280;j++){
    const x=rand(384),y=rand(165);
    if(Math.abs(x-bank(y))<span(y)+7||x>266&&y>51)continue;
    disc(x,y,3,'#184a44');disc(x,y-1,2,snow?'#cee9ff':rand(2)?'#519764':'#65924b');
    box(x-1,y-3,2,1,snow?ivory:'#bed971');
  }
  for(let i=0;i<9;i++){
    const x=246+(i*63)%164,y=i*7-4,w=25+rand(20);
    for(let j=0;j<w;j++){
      const l=round(j*.64);
      box(x-l,y+j,2*l+1,1,'#404363');
      box(x-l,y+j,l+rand(4),1,'#787688');
      if(j<w*.29)box(x-l,y+j,2*l+1,1,snow?'#fffde5':pearl);
    }
  }
  const bridge=(x,y,u,v)=>{
    line(x-3,y-3,u-3,v-3,ink,7);
    line(x-2,y-2,u-2,v-2,timber,5);
    line(x-2,y-2,u-2,v-2,gold);
    line(x+1,y+1,u+1,v+1,gold);
  };
  bridge(-10,102,85,66);bridge(85,66,190,66);bridge(190,66,303,74);bridge(303,74,383,43);
  bridge(176,102,239,168);
  for(let j=0;j<4;j++){
    const x=96+15*j;
    box(x,61,14,10,ink);box(x+1,62,12,8,s.car==='people'?marine:wood);
    for(let k=0;k<3;k++)box(x+2+k*4,63,2,3,s.car==='people'?pearl:gold);
  }
  function roof(x,y,w,h,color){
    box(x+2,y+3,w,h,shadow);box(x,y,w,h,ink);
    box(x+1,y+1,w-2,h-2,color);box(x+1,y+1,w-2,3,'#ffdd9270');
    box(x+1,y+round(h/2),w-2,1,gold);
    if(w>20){box(x+3,y-3,5,7,shadow);box(x+4,y-4,3,3,ivory)}
  }
  for(const [x,y] of [[24,68],[138,32],[247,94],[315,65],[28,149],[307,149]]){
    for(let j=-2;j<=2;j++)roof(x+j*15,y+12+rand(8),12,8,rand(2)?red:marine);
    roof(x-4,y-8,21,16,red);roof(x+17,y-4,14,12,jade);
  }
  b.cog(61,71,8,.47);
  if(s.age.results.yard?.civic==='glass')roof(264,99,26,13,'#a4d8ba');
  const boat=bank(143);
  disc(boat,144,6,ink,11);disc(boat,142,4,red,8);
  box(boat-4,140,9,4,ivory);line(boat-6,144,boat-13,155,mint);line(boat+6,144,boat+13,155,mint);
  if(late)box(0,0,384,180,'#0d1c51a1');
  const river=a.lane==='river',blue=river?mint:gold;
  const points=[[40,126],[90,105],[148,91],...(river?[[201,112],[230,138],[279,127]]:[[242,65],[286,42]]),[350,45]];
  if(n>=3)for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i];
    line(x-1,y-1,u-1,v-1,'#1d283b9c',3);
    for(let j=0;j<9;j++)disc(x+(u-x)*j/9,y+(v-y)*j/9,1,blue);
    disc(u,v,4,ink);disc(u,v,3,blue);disc(u,v,1,pearl);
    if(n===4)glow(u,v,10,blue+'b0');
  }
  if(n>1)ship(b,163,87,25,jade,late);
  else cable(b,35,126,164,87,2,n,true);
  label(61,42,'Mill Row',pearl,9);label(314,24,'High Station',pearl,9);
  label(43,129,'Quay',pearl,9);label(179,32,'Guildhall',pearl,9);
  label(323,149,'Exchange',pearl,9);label(215,157,'Foundry',pearl,9);
}
