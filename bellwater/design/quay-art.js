// A still of one illustrative save. These layers are proposals for Visit.
import {makeTown} from '../town.js?v=35';
import {brushes,ink,timber,wood,gold,ivory,mint} from '../craft-art.js';

// Use the town's pixel grid for each addition. Keep the same light for the
// original signal lamps and the new service, even in the twilight study.
function freightCrate({box,line},x,y,w){
  box(x,y,w,w,ink);box(x+1,y+1,w-2,w-2,timber);
  box(x+1,y+1,w-2,1,gold);
  line(x+1,y+2,x+w-2,y+w-2,wood);
  line(x+1,y+w-2,x+w-2,y+2,gold);
}
function clock({box,disc,line},x,y){
  disc(x,y,7,ink);disc(x,y,6,gold);disc(x,y,5,timber);disc(x,y,4,ivory);
  box(x,y-3,1,4,ink);line(x,y,x+2,y+1,ink);
  for(const i of [-1,1])box(x+i*4,y,1,1,wood);
}
function passenger({box,disc},x,y,coat,hat){
  box(x-3,y-6,7,6,ink);box(x-2,y-5,5,3,coat);
  box(x-1,y-1,2,2,wood);disc(x,y-8,4,ink);box(x-2,y-10,5,5,'#ffbd83');
  box(x-4,y-10,9,2,ink);box(x-3,y-12,6,3,hat);box(x-1,y-12,4,1,ivory);
  box(x+1,y-8,1,1,ink);box(x-2,y-5,3,1,ivory);
}
function mast({box,disc},x,y,h){
  box(x-2,y,5,h,ink);box(x-1,y,3,h-1,timber);box(x-1,y,1,h-1,wood);
  box(x-3,y+h-4,7,4,ink);box(x-2,y+h-3,5,1,gold);
  disc(x,y,3,ink);disc(x,y,2,gold);box(x-1,y-1,2,1,ivory);
}
function beacon({box,glow},x,y,color){
  box(x-4,y-4,9,9,ink);box(x-2,y-6,5,2,wood);box(x-3,y-3,7,7,color);
  box(x-1,y-2,3,5,ivory);box(x-4,y-4,9,1,gold);glow(x,y,8,color+'77');
}
function timetable(b,market){
  const {c,box,line,disc,cog}=b;
  c.save();c.translate(3,2);
  for(const x of [34,67])mast(b,x,119,31);
  box(35,121,31,19,ink);box(36,122,29,17,timber);box(37,123,27,15,'#153c47');
  for(let j=0;j<3;j++){
    const y=125+4*j;
    box(39,y,3,2,[gold,mint,ivory][j]);
    box(44,y,9-j*2,1,ivory);box(55,y,3,1,gold);
    line(60,y-1,61,y,gold);line(61,y,60,y+1,gold);
  }
  box(29,116,44,6,ink);
  if(market){
    for(let j=0;j<7;j++){
      const x=33+j*6;
      const color=j%2===0?'#ef5d42':ivory;
      box(x-2,117,6,5,color);disc(x,122,3,ink,2);disc(x,121,3,color,2);
      box(x-1,117,2,3,'#ffffcf66');
    }
    clock(b,50,116);
    box(55,144,11,6,ink);box(56,145,9,4,wood);
    for(let j=0;j<3;j++)disc(57+j*3,144,2,j===1?gold:'#fa614b');
  }else{
    for(let j=0;j<7;j++)line(31+j*5,120,35+j*5,117,gold,2);
    cog(50,117,7,.1);
    freightCrate(b,55,139,11);
  }
  passenger(b,43,150,market?'#ef5d42':'#369f9b',market?gold:'#306c88');
  c.restore();
}
function buoy(b,x,y,color){
  const {box,disc}=b;
  disc(x,y+2,10,'#06153a80',2);
  for(let j=0;j<4;j++)box(x-2+j%2*3,y+5+j*2,6-j,1,color+'97');
  box(x-1,y-10,3,10,ink);
  disc(x,y,7,ink,3);disc(x,y-1,6,color,2);
  box(x-5,y,10,1,ivory);box(x-9,y+3,6,1,mint);box(x+4,y+3,5,1,mint);
  beacon(b,x,y-8,color);
}
function schoolBoat(b,x,y){
  const {box,disc,line,glow}=b;
  box(x-21,y-21,43,14,ink);box(x-19,y-19,39,10,timber);
  for(let i=0;i<4;i++){
    const l=x-18+i*10;
    box(l,y-19,8,9,ink);box(l+1,y-18,6,8,ivory);box(l+1,y-18,6,2,gold);
    disc(l+4,y-15,2,i%2?wood:timber);box(l+3,y-14,3,2,'#ffba73');
    box(l+5,y-14,1,1,ink);box(l+2,y-12,5,2,i%2?'#31868a':'#ce4539');
  }
  for(let j=0;j<6;j++){
    const w=18+j;
    box(x-w-1,y-26+j,2*w+3,3,ink);
    box(x-w,y-26+j,2*w+1,1,['#acfff1','#43c6b9','#148882','#31ada5','#137f7b',mint][j]);
  }
  // An open book hangs above the windows.
  box(x-8,y-29,17,6,ink);box(x-6,y-28,13,7,ink);
  for(const d of [-1,1]){
    line(x+d,y-27,x+6*d,y-28,ivory);line(x+d,y-23,x+6*d,y-24,gold);
    box(x+(d===-1?-6:1),y-27,6,3,ivory);
  }
  passenger(b,x-25,y-8,'#159d97',gold);
  box(x+24,y-20,2,12,ink);box(x+22,y-20,6,2,timber);
  glow(x+7,y-15,15,'#ffb24151');
}
function barge(b,x,y){
  const {box,line,disc,cog}=b;
  box(x-26,y-21,21,14,ink);box(x-24,y-19,17,11,'#cc5733');
  box(x-27,y-22,22,3,ink);box(x-26,y-22,21,1,gold);
  for(const i of [-22,-14]){
    box(x+i,y-18,6,7,ink);box(x+i+1,y-17,4,5,ivory);box(x+i+1,y-16,4,2,gold);
  }
  for(let j=0;j<10;j++){
    disc(x-8+3*j,y-8-(j*7)%4,4,ink);
    disc(x-8+3*j,y-9-(j*7)%4,3,'#657a8b');
    box(x-9+3*j,y-11-(j*7)%4,3,1,'#a3cbc8');
  }
  line(x-3,y-9,x+12,y-29,ink,5);line(x-2,y-10,x+13,y-28,wood,2);
  line(x+12,y-28,x+28,y-25,ink,4);line(x+13,y-27,x+28,y-24,gold);
  line(x+6,y-17,x+29,y-24,ink,2);line(x+6,y-18,x+28,y-25,gold);
  cog(x-2,y-12,6,0);disc(x+14,y-26,3,ink);disc(x+14,y-26,2,gold);
  box(x+28,y-23,1,8,ink);freightCrate(b,x+24,y-17,9);
}
function newHull(b,freight,dusk){
  const {box,disc}=b,x=149,y=110,hue=freight?'#239f99':'#c15135';
  disc(x,y,32,'#08244288',1);
  for(let j=0;j<5;j++)for(let i=0;i<3;i++){
    if(i&&j>0)continue; // Pip and Orin are already in the foreground.
    box(x-24+i*16+(j%3)*2,y+1+j*2,11-j,1,i===1?'#ffc44e94':hue+'92');
  }
  if(freight)schoolBoat(b,x,y);else barge(b,x,y);
  for(let j=0;j<8;j++){
    const w=34-j;
    box(x-w-1,y-9+j,w*2+3,2,ink);
    box(x-w,y-9+j,w*2+1,1,[gold,ink,hue,hue,hue,ivory,hue,timber][j]);
  }
  for(let i=-1;i<=1;i++){
    disc(x+i*23,y-5,3,ink);disc(x+i*23,y-5,2,ivory);disc(x+i*23,y-5,1,timber);
  }
  box(x-40,y,17,1,mint);box(x+18,y,16,1,mint);box(x+29,y+1,10,1,ivory);
  if(dusk)b.glow(x-12,y-14,13,'#ffb86955');
}
function relay(b){
  const {box,disc,line,glow}=b;
  for(const x of [110,205]){
    mast(b,x,21,42);
    line(x-7,27,x,36,ink,2);line(x+7,27,x,36,ink,2);
    box(x-9,25,19,4,ink);box(x-8,26,17,1,gold);
    for(const i of [-7,7]){
      box(x+i-2,21,5,5,ink);box(x+i-1,22,3,3,mint);box(x+i-1,22,2,1,ivory);
    }
  }
  for(let x=117;x<=198;x++){
    const y=23+10*Math.sin((x-117)/81*Math.PI);
    box(x,y,1,3,ink);box(x,y+1,1,1,gold);box(x,y+4,1,1,timber);
  }
  for(const x of [135,149,177]){
    const y=25+Math.round(10*Math.sin((x-117)/81*Math.PI));
    disc(x,y,4,ink);disc(x,y,3,'#15afba');disc(x,y,2,mint);
    glow(x,y,9,'#52ffebcc');box(x-1,y-1,2,2,ivory);
  }
}
function chapter(b,school){
  const {box,line,disc,glow}=b;
  // The home copy of the chapter seal marks the original mill.
  mast(b,28,4,19);
  for(let j=0;j<18;j++){
    const y=6+Math.round(Math.sin(j*.35)*2),cut=Math.max(0,j-13)*2;
    box(30+j,y,1,11-cut,ink);box(30+j,y+1,1,9-cut,'#b73055');box(30+j,y+1,1,1,gold);
  }
  disc(37,12,3,gold);box(36,10,2,4,ivory);line(35,13,39,13,ivory);
  if(school===null)return;
  const x=school?44:267,y=school?79:80;
  box(x-15,y-9,31,16,ink);box(x-14,y-8,29,14,timber);box(x-13,y-7,27,12,'#123947');
  box(x-14,y-8,29,1,gold);box(x-14,y+5,29,1,wood);
  box(x-12,y-1,25,2,wood);
  for(const i of [-9,-3,9]){
    box(x+i-2,y-4,5,7,ink);box(x+i-1,y-3,3,5,mint);
    box(x+i-1,y-3,2,2,ivory);glow(x+i,y-2,6,'#5effcf88');
  }
}
function firstService(b,common){
  const {box,line,disc,cog,glow}=b;
  if(common){
    mast(b,254,104,50);
    line(228,116,253,128,ink,4);line(227,116,252,128,wood,2);
    line(229,116,254,105,ink,2);line(255,105,262,116,ink,2);
    box(217,113,49,7,ink);box(218,114,47,5,timber);
    for(let x=219;x<259;x+=6)line(x,118,x+4,114,gold);
    box(219,114,44,1,gold);
    box(225,120,2,14,ink);box(230,120,1,14,ink);freightCrate(b,220,131,15);
    box(220,135,15,2,ink);box(220,136,15,1,mint);box(226,132,2,13,ink);
    disc(254,132,10,ink);cog(254,132,9,.2);
    beacon(b,261,111,gold);
  }else{
    // Keep the original workshop sign just behind the new canopy.
    b.c.save();b.c.translate(0,4);
    for(const x of [219,262])mast(b,x,118,37);
    box(222,126,39,16,ink);box(223,128,37,13,'#295a61');
    for(let i=0;i<5;i++){
      box(225+i*7,129,5,9,gold);box(225+i*7,130,5,7,ivory);
    }
    for(let j=0;j<12;j++){
      const w=14+j;
      box(241-w-1,111+j,2*w+3,3,ink);
      box(241-w,111+j,2*w+1,1,j===11?gold:['#3abcaa','#2b8985','#155870'][j%3]);
    }
    clock(b,241,114);
    box(222,139,39,15,ink);box(223,140,37,12,timber);box(223,143,37,3,wood);
    box(223,143,37,1,gold);box(223,151,37,1,wood);
    glow(241,136,24,'#ffcb5c55');
    passenger(b,231,151,'#d05655',gold);passenger(b,243,151,'#248b87','#2d6478');
    box(250,145,9,8,ink);box(251,146,7,6,wood);box(253,146,1,6,gold);
    beacon(b,260,128,gold);
    b.c.restore();
  }
}
export function paintQuay(canvas,{stage=5,freight=true,school=true,dusk=false,market=true,common=false}={}){
  canvas.width=384;canvas.height=180;
  const sample={
    wheel:'patch',orin:true,ending:'keeper',machine:'saw',landing:'quay',second:true,tunnel:true,
    power:true,third:true,car:'freight',taught:true,sign:true,visit:true,
    age:{results:{gear:{},apprentice:{},reedbank:{charter:'school'},trial:{},yard:{civic:'glass'},
      signal:{lines:['Locks','Post','Pump','Crossing','Lowfern']}}},
    borough:{homes:'hill',depot:'quay',square:'market',pipe:true},
    almanac:{weeks:4,colors:'iris'},company:{pairing:{wake:true,relay:true}},life:{family:{atlas:'survey'}},
    board:{built:{road:'public',launch:'tug',watch:'readers',garden:'flax'}}
  };
  makeTown(canvas)(sample,0,{minutes:dusk?1110:820,phase:dusk?'dusk':'afternoon',season:'spring',weather:'sun'});
  decorateQuay(canvas,{stage,freight,school,dusk,market,common});
}
// The game paints its own restored town first. The study above supplies
// illustrative history only when explicitly called by the offline prototype.
export function decorateQuay(canvas,{stage,freight,school,dusk,market,common},seconds=0){
  const b=brushes(canvas);
  if(stage>=1){
    timetable(b,market);
    buoy(b,121,130,'#ff6a3e');buoy(b,211,132,'#35cfba');
  }
  if(stage>=2){
    b.c.save();
    b.c.translate(0,Math.round(Math.sin(seconds*2)));
    newHull(b,freight,dusk);
    b.c.restore();
  }
  if(stage>=3){
    relay(b);
    const x=[135,149,177][Math.floor(seconds*2)%3];
    b.glow(x,25+Math.round(10*Math.sin((x-117)/81*Math.PI)),9,'#fffaa6aa');
  }
  if(stage>=4)chapter(b,school);
  if(stage>=5)firstService(b,common);
}
