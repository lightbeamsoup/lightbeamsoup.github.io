// Three valleys at different hours. Static snowfields get painted once per
// canvas. All motion is cosmetic and can be frozen by the shell.
import {brushes,ink,timber,wood,ivory,gold,mint,shadow,sea} from './craft-art.js';
const {floor,round,sin,cos,PI}=Math;
export const snow='#edffff',rose='#ff977b',slate='#30496a',teal='#145163',blue='#7edbff',scarlet='#b4393a';
const ranges=[
  ['#448cca','#ffd69f','#879eae','#476785','#294760'],
  ['#335588','#78dcde','#568fa7','#426183','#263f66'],
  ['#49346b','#ff8a68','#a65376','#614473','#37315d'],
  ['#18234d','#8e81bd','#535c9e','#393777','#1f2857']
];
const cache=new WeakMap();
export function cabin(b,x,y,red=false){
  const {box,line,glow}=b;
  box(x-17,y-21,35,22,ink);box(x-15,y-20,31,18,timber);
  for(let j=0;j<4;j++)box(x-15,y-18+4*j,31,3,wood);
  box(x+7,y-36,6,19,ink);box(x+8,y-35,4,10,timber);
  for(let j=0;j<=20;j++){
    box(x-j-1,y-36+j,2*j+3,2,ink);box(x-j,y-35+j,2*j+1,1,red?scarlet:sea);
    box(x-j,y-36+j,4,2,snow);box(x+j-3,y-36+j,3,1,snow);
  }
  for(const d of [-9,1,9]){
    box(x+d-4,y-14,8,13,ink);
    box(x+d-3,y-13,6,7,gold);box(x+d,y-13,1,7,timber);
    glow(x+d,y-10,11,'#ffc45366');
  }
}
export function pine(b,x,y,h,p=teal){
  const {box}=b;
  box(x-1,y-h,3,h,timber);
  for(let j=0;j<4;j++){
    const w=round(h*.15+j);
    for(let k=0;k<w;k++){
      const Y=y-h+j*h*.17+k;
      box(x-k,Y,k*2+1,1,ink);box(x-k,Y,k,1,p);
      if(k<w*.65)box(x-k,Y,2*k,1,k<w*.35?snow:'#85b6ca');
    }
  }
}
function panorama(area){
  const base=document.createElement('canvas');base.width=384;base.height=180;
  const b=brushes(base),{box,disc,wash,glow}=b,p=ranges[area];
  let seed=9324+area;
  const dice=n=>floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  wash(0,0,384,100,p[0],p[1]);
  box(0,99,384,81,p[1]);
  const x=[268,176,107,300][area];
  glow(x,39,53,'#ffed9dba');disc(x,39,16,area===3?snow:ivory);
  for(let j=0;j<80;j++){
    const x=dice(388),y=dice(65);
    if(area===3)box(x,y,1,1,snow);
    else box(x,y,dice(35)+3,1,'#ffffee65');
  }
  for(let j=0;j<3;j++){
    for(let x=0;x<384;x++){
      const u=2*PI*x/384;
      const y=46+j*23+sin(3*u+j*2+area)*17+cos(6*u+j)*9+cos(12*u+area)*3+dice(3);
      box(x,y,1,180-y,p[2+j]);
      const h=45+j*17-y+sin(u*30)*2;
      if(h>1&&j<2)box(x,y,1,h*.63+j,area===3?'#9eabd4':j?'#9cc0d0':snow);
      if(j===2)box(x,y-dice(6),1,6,p[4]);
    }
  }
  wash(0,106,384,74,area===3?'#526697':'#72c4d5',slate);
  for(let i=0;i<460;i++)box(dice(384),106+dice(75),dice(7)+1,1,'#acfeff52');
  for(const x of [13,39,57,83,348,368,381])pine(b,x,126,36+dice(39),p[4]);
  cabin(b,318,110,area!==1);cabin(b,52,118);
  return base;
}
export function scene(canvas,area,t){
  let scenes=cache.get(canvas);
  if(!scenes){scenes=[];cache.set(canvas,scenes)}
  scenes[area]??=panorama(area);
  const b=brushes(canvas);
  b.c.drawImage(scenes[area],0,0);
  for(let j=0;j<72;j++){
    const x=(j*139+t*6+sin(t+j)*3)%384,y=(j*31+t*(8+j%3))%175;
    b.box(x,y,j%3===0?2:1,1,'#efffffaf');
  }
  return b;
}
export function person(b,x,y,coat=teal,hair=gold,t=0){
  const {box,disc}=b,dy=round(sin(x+t*3)*.55);
  disc(x,y,8,'#19283896',2);
  for(const u of [-4,1])box(x+u,y-6,4,6,ink);
  box(x-7,y-15+dy,14,11,ink);box(x-5,y-14+dy,10,9,coat);box(x-1,y-10+dy,2,3,ivory);
  disc(x,y-18+dy,7,ink);disc(x,y-19+dy,6,hair);
  box(x-3,y-20+dy,8,7,'#ffc184');box(x-1,y-18+dy,1,2,ink);box(x+3,y-18+dy,1,2,ink);
  box(x-5,y-13+dy,11,2,gold);box(x-6,y-13+dy,3,6,scarlet);
}
export function track(b,y,t=0){
  const {box,line}=b;
  for(let j=-(round(t*38)%40)-40;j<384;j+=40){
    box(j,y,40,9,ink);box(j,y,40,2,ivory);
    for(const u of [0,10,20,30])box(j+u,y+4,8,3,wood);
    box(j,y+6,40,4,timber);box(j,y+6,40,1,gold);
    for(let d=0;d<2;d++){
      const u=j+d*40;
      line(u,y+9,j+20,y+29,ink,5);line(u,y+9,j+20,y+29,wood,2);
    }
  }
}
export function coach(b,x,y,t,type=0){
  const {box,disc,line,glow}=b;
  for(const u of [-42,-28,29,43]){
    disc(x+u,y-7,7,ink);disc(x+u,y-7,5,timber);
    const dx=4*cos(t*4),dy=4*sin(t*4);
    line(x+u-dx,y-7-dy,x+u+dx,y-7+dy,gold);
  }
  box(x-63,y-18,128,6,ink);box(x-56,y-20,112,6,scarlet);
  if(type===1){
    for(let j=-1;j<=1;j++){
      const u=x-16+j*33;
      box(u,y-43,32,25,ink);box(u+2,y-41,28,21,timber);
      line(u+3,y-40,u+26,y-22,wood,2);line(u+3,y-22,u+26,y-40,gold,2);
    }
    return;
  }
  box(x-57,y-47,114,30,ink);box(x-55,y-44,110,25,type===2?timber:teal);
  box(x-57,y-46,114,2,gold);box(x-55,y-23,110,2,mint);
  for(let j=-3;j<=3;j++){
    const u=x+j*15;
    box(u-6,y-42,12,16,ink);box(u-5,y-40,10,12,gold);
    box(u-4,y-39,7,5,ivory);box(u,y-40,1,12,timber);
    if(j%2===0){disc(u,y-32,3,shadow);box(u-3,y-30,7,3,shadow)}
  }
  if(type===2){
    box(x-24,y-41,73,17,ink);box(x-22,y-40,68,15,sea);
    for(let i=0;i<4;i++)box(x-15+i*15,y-40,4,16,gold);
    disc(x+55,y-34,6,ink);disc(x+55,y-34,4,ivory);glow(x+55,y-34,16,'#fffab779');
  }
}
