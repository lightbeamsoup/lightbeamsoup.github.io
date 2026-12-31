import {brushes,ink,timber,wood,gold,ivory,mint} from './craft-art.js';
import {plans,residents} from './borough.js?v=50';
const {sin,cos,round}=Math;
const red='#ed6340',green='#81bb53',pine='#277562',blue='#4091a1';
const bank={green:[13,153],market:[13,153],hill:[207,81],quay:[370,122]};

function tree(b,x,y,small=false){
  const {box,disc,line}=b;
  box(x-2,y-15,4,15,ink);box(x-1,y-14,2,13,wood);
  for(const side of [-1,1])line(x,y-5,x+side*6,y-12,timber,2);
  for(const [u,v] of [[-5,-11],[5,-11],[0,-16]]){
    disc(x+u,y+v,6,ink,5);disc(x+u,y+v,5,pine,4);
    disc(x+u-1,y+v-2,4,green,2);
    box(x+u-2,y+v-4,3,1,'#dddf67');
    if(!small)for(let i=0;i<3;i++)box(x+u-3+i*3,y+v+1,2,4+((u+i)&3),i===1?pine:green);
  }
}
function landmark(b,x,y,type,night=false,t=0){
  const {box,line,disc,glow}=b;
  disc(x+1,y+1,12,'#14243882',2);
  box(x-11,y-1,22,3,ink);box(x-10,y-1,20,1,'#f3cc79');
  if(type==='green'){
    tree(b,x,y-1);
    box(x-10,y-4,7,2,wood);box(x-10,y-4,7,1,gold);
    if(night)glow(x,y-6,8,gold);
  }else if(type==='market'){
    box(x-9,y-13,18,12,ink);box(x-7,y-11,14,8,timber);
    for(let u=-9;u<10;u+=4){
      box(x+u,y-17,3,3,ink);
      box(x+u,y-16,3,2,wood);
    }
    for(let i=0;i<5;i++){
      box(x-11+i*4,y-15,6,6,ink);
      box(x-10+i*4,y-15,4,4,i%2?ivory:red);
      box(x-10+i*4,y-11,4,1,i%2?gold:timber);
      disc(x-8+i*4,y-6+i%2,1,i%2?ivory:gold);
    }
    box(x-9,y-4,18,3,wood);box(x-9,y-4,18,1,gold);
  }else if(type==='homes'){
    box(x-9,y-11,19,11,ink);box(x-8,y-10,17,9,'#edb876');
    box(x+4,y-18,4,9,timber);box(x+5,y-17,2,4,wood);
    for(let i=0;i<9;i++){
      const w=2+i;
      box(x-w-1,y-18+i,2*w+3,2,ink);
      box(x-w,y-18+i,2*w+1,1,i%3?red:wood);
      box(x-w,y-18+i,2,1,gold);
    }
    box(x-2,y-7,5,7,timber);box(x+1,y-4,1,1,gold);
    for(const u of [-6,6]){
      box(x+u-2,y-8,5,5,ink);box(x+u-1,y-7,3,3,night?gold:blue);box(x+u-1,y-7,1,3,ivory);
      if(night)glow(x+u,y-5,4,gold);
    }
  }else if(type==='depot'){
    box(x-8,y-18,5,18,ink);box(x-7,y-17,2,15,wood);
    line(x-5,y-7,x+6,y-17,ink,3);line(x-4,y-7,x+7,y-17,gold);
    box(x-10,y-18,21,4,ink);box(x-9,y-17,19,2,wood);
    const v=y-7+round(2*sin(t*1.8));
    box(x+7,y-15,1,v-y+15,ink);box(x+3,v-2,8,6,ink);box(x+4,v-1,6,4,wood);
    line(x+4,v-1,x+9,v+2,ivory);
    disc(x-5,y-6,5,ink);disc(x-5,y-6,4,gold);disc(x-5,y-6,3,timber);
    line(x-5-cos(t)*3,y-6-sin(t)*3,x-5+cos(t)*3,y-6+sin(t)*3,gold);
  }
}
function figure({box},x,y,color){
  box(x-2,y-8,5,8,ink);
  box(x-2,y-5,5,3,color);box(x-1,y-7,3,2,'#ffc98c');
  box(x-3,y-9,7,2,ink);box(x-2,y-9,5,1,gold);box(x,y-1,1,1,wood);
}
export function paintBorough(canvas,s,t=0,light={}){
  if(!s.borough||!s.landing)return;
  const b=brushes(canvas),night=['night','dusk'].includes(light.phase);
  const {square,homes,depot,pipe}=s.borough;
  b.c.save();
  if(square)landmark(b,...bank[square],square,night,t);
  if(homes)landmark(b,...bank[homes],'homes',night,t);
  if(depot)landmark(b,...bank[depot],'depot',night,t);
  if(pipe&&s.age?.results?.yard){
    b.box(208,156,39,3,ink);b.box(209,157,37,1,gold);
    for(const x of [210,245])b.box(x,154,2,6,ivory);
  }
  for(const person of residents(s,light))figure(b,person.x,person.y,person.id==='commons'?mint:red);
  b.c.restore();
}

// The plan shows the same two banks and the uphill road at a larger scale.
// Gold outlines a saved proposal. No provisional work leaks into Visit mode.
export function paintPlan(canvas,s,light={}){
  const b=brushes(canvas),{c,disc,box,line,label,wash}=b,h=s.borough;
  const draft=plans[h.draft];
  c.save();
  wash(0,0,384,180,'#365e54','#7f955a');
  const river=y=>153+round(24*sin(y*.033+.3));
  for(let y=0;y<180;y++){
    const u=river(y);
    box(u-33,y,66,1,'#c3ad6a');box(u-28,y,56,1,'#86ccb1');box(u-24,y,48,1,'#338c94');
    box(u-20,y,40,1,'#206574');
    if(!(y%3))box(u+((y*31)%31)-12,y,4+y%9,1,'#98ebcf8c');
  }
  for(let i=0;i<84;i++){
    const x=(i*131)%384,y=(i*59)%180;
    if(Math.abs(x-river(y))>36)box(x,y,3+i%4,1,i%2?'#d5e18f66':'#225c4e88');
  }
  for(let i=0;i<19;i++)tree(b,10+(i*41)%383,6+i%4*6,true);
  for(const [x,y] of [[20,116],[100,35],[20,142],[321,51],[345,65],[365,70],[230,138],[205,160],[85,175],[65,184],[369,169]])tree(b,x,y,true);
  for(const [x,y,u,v] of [[62,89,145,72],[145,72,240,54],[240,54,320,124],[240,54,360,17],[62,89,74,176]]){
    line(x-3,y-3,u-3,v-3,timber,7);line(x-2,y-2,u-2,v-2,'#dfc07d',5);
  }
  for(let x=124;x<=201;x+=4){
    const y=round(76-(x-124)*.2);
    box(x,y-6,5,13,ink);box(x+1,y-5,3,11,wood);box(x+1,y-5,3,2,gold);
  }
  for(const [site,x,y,title] of [['square',65,87,'Commons'],['hill',244,54,'Hill'],['quay',310,126,'Quay']]){
    const preview=site==='square'?draft?.key==='square':draft?.site===site;
    const type=site==='square'?(preview?draft.site:h.square):preview?draft.key:h.homes===site?'homes':h.depot===site?'depot':null;
    const tint=preview?gold:type?mint:ivory;
    disc(x,y,41,ink,19);disc(x,y,39,tint,17);disc(x,y,37,preview?'#af7645':'#547556',15);
    if(type){
      c.save();c.translate(x,y+4);c.scale(2,2);landmark(b,0,0,type,light.phase==='night');c.restore();
    }else{
      for(let i=-23;i<=23;i+=6)for(const off of [-6,6])box(x+i,y+off,4,1,ivory);
      label(x,y,'+',ivory,15);
    }
    label(x,y+28,title+(preview?' · Draft':''),tint,13);
  }
  if(s.landing){
    const x=s.landing==='mill'?104:153;
    box(x-10,136,22,4,ink);box(x-8,136,18,2,gold);box(x-1,118,2,18,ink);
    for(let i=0;i<13;i++)box(x-i,119+i,i,1,ivory);
  }
  c.restore();
}
