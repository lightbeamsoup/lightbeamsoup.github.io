// The ferry has just nudged the landing. The mentor choice turns Nia
// toward the passenger book or puts the other end of the bell line in her hand.
import {ink,shadow,timber,wood,gold,ivory,mint} from './craft-art.js';
import {weatherSky,weatherAir} from './weather-art.js';
import {keeper} from './sprites.js';

const {round,sin,cos,PI}=Math;
const red='#b53939',coral='#ff7850',honey='#e99446',wine='#692f40',
  skin='#ffbe81',tan='#d67655',green='#178f7d',teal='#165360',foam='#adf6e1';
const tones={
  dawn:['#7260a1','#ffd399','#bd8182','#895577','#664564','#69a7be','#2f456b','#ff8062'],
  morning:['#4d94ca','#ffecbc','#75aaa9','#548898','#325479','#61c9c5','#1a4968','#ffbb6a'],
  afternoon:['#247cc0','#ffebaf','#6ea9b4','#487d94','#2b516e','#5fcfc6','#144262','#ffa15a'],
  dusk:['#563774','#ffae7e','#be6471','#854062','#53375e','#8a90ad','#322b58','#ff8041'],
  night:['#101833','#6264a1','#404d83','#253760','#112641','#477498','#101834','#91eafa']
};

// Fill straight-edged details on the same integer grid as the brushes.
function shapes(b){
  return function fill(k,...p){
    const ys=p.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const cuts=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[i+1],z=p[j+1];
        if((y<a)!==(y<z))cuts.push(round(p[i]+(p[j]-p[i])*(y-a)/(z-a)));
      }
      cuts.sort((a,z)=>a-z);
      for(let i=0;i<cuts.length;i+=2)b.box(cuts[i],y,cuts[i+1]-cuts[i],1,k);
    }
  };
}
function harbor(b,light,rings){
  const {box,line,disc,wash,glow,c}=b;
  const [sky,haze,ridge,far,near,surface,deep,flare]=tones[light.phase]||tones.morning;
  const night=light.phase==='night',snow=light.weather==='snow';
  wash(0,0,384,65,sky,haze);
  for(let i=0;i<42;i++)box(i*83%384,i*11%37,night?1:3+i%21,1,'#ffefd26c');
  glow(185,30,77,flare+'dc');
  disc(185,30,16,night?'#d6fafa':ivory);
  if(night)disc(191,25,11,'#484779');
  else for(const [y,w] of [[27,26],[32,40],[34,24],[40,39]])box(174,y,w,1,'#ffcea6');
  for(let i=0;i<9;i++){
    const x=19+i*52,y=13+i*17%29;
    box(x-26,y,44,2,'#ffe4b676');box(x-15,y-2,26,2,'#ffe4b64a');
    box(x+3,y+4,15,1,'#fff7d872');
  }
  weatherSky(box,light.weather);
  for(let j=0;j<2;j++)for(let x=0;x<384;x++){
    const y=round(40+13*j+11*cos((x-179)*.031)+4*sin(.11*x+j*3)+2*sin(.213*x)+sin(17*x));
    if(!j)box(x,y,1,76-y,ridge);
    else if(y<63)box(x,y,1,63-y,far);
    if(!j&&y<32)box(x,y,1,round((32-y)*.5),snow?ivory:'#ffe5c47a');
    if(j&&x%4===0)line(x,y-3-x%7,x,Math.min(64,y+4),far,2);
  }
  // The light under the viaduct makes the river legible behind the figures.
  box(99,62,175,5,far);box(99,61,175,1,'#ffdcc989');
  for(let i=0;i<7;i++){
    const x=108+i*24;
    box(x,66,4,12,far);line(x+2,66,x+6,66,far,3);line(x+2,72,x+7,66,far,2);
    line(x+19,66,x+24,72,far,2);
    box(x+2,57,2,5,far);
  }
  for(const x of [120,130,232,246,261]){
    const h=x===232?19:7+x%5;
    box(x-5,64-h,11,h,near);
    for(let i=0;i<9;i++)box(x-round(i*.7),55-h+i,1+2*round(i*.7),1,near);
    box(x-2,66-h,4,4,night?gold:haze);box(x,65-h,1,6,near);
    line(x,58-h,x,51-h,near);box(x+1,51-h,6,2,red);
  }
  wash(0,76,384,104,surface,deep);
  for(let i=0;i<440;i++){
    const x=i*89%384,y=76+i*41%103;
    box(x,y,1+i%11,1,i%3?'#8de8f339':'#07234739');
  }
  for(let i=0;i<78;i++){
    const w=5+i*.34;
    box(184+sin(i*5)*w,76+i*1.4,2+(i*7)%13,1,i%3?ivory+'a0':flare+'bc');
  }
  for(const [x,y] of [[150,19],[138,24],[210,36],[219,32]]){
    line(x-4,y-2,x,y,near);line(x,y,x+3,y-3,near);box(x-1,y,3,1,near);
  }
  // A packet boat returning to the western arch, trailed by a curl of wake.
  c.save();c.translate(rings?-45:23,0);
  line(205,61,205,83,near);
  for(let j=0;j<15;j++){
    box(207,64+j,round(j*.7),1,ivory);
    if(j>3)box(204-round(j*.5),64+j,round(j*.5),1,coral);
  }
  box(193,80,24,2,near);box(197,82,18,2,near);
  box(191,84,34,1,foam);box(207,86,24,1,foam);
  c.restore();
}
function string(b,x,y,u,v,drop,k){
  let a=x,d=y;
  for(let i=1;i<=24;i++){
    const t=i/24,X=round(x+(u-x)*t),Y=round(y+(v-y)*t+4*drop*t*(1-t));
    b.line(a,d,X,Y,k);a=X;d=Y;
  }
}
function vessel(b,fill,lit){
  const {box,disc,line,board,glow}=b;
  // Ferry's striped canopy, with a scalloped edge and a stern lantern.
  box(0,0,32,119,shadow);box(12,0,12,112,wood);
  box(18,0,5,114,timber);line(20,54,67,12,ink,7);line(21,55,68,13,wood,4);
  box(0,94,130,17,timber);board(-2,92,128,6);
  box(99,15,8,96,ink);box(101,15,4,96,wood);box(104,17,1,97,gold);
  for(let j=0;j<7;j++){
    const x=j*18-7,y=16+round(4*sin(j*PI/6));
    const stripe=j%2;
    fill(ink,x-20,-2,x+4,-2,x+21,y+4,x-2,y+4);
    disc(x+9,y+3,10,ink,8);disc(x+9,y+2,9,stripe?wood:wine,7);
    fill(stripe?'#ffce78':red,x-16,0,x+2,0,x+19,y+1,x,y+1);
    line(x-14,1,x+2,y,stripe?ivory:coral,2);
    box(x,y,18,2,stripe?gold:coral);
  }
  line(42,24,42,40,ink,2);disc(43,41,8,ink,3);
  box(37,42,13,16,ink);box(38,42,10,13,honey);
  box(40,42,6,12,ivory);box(35,55,16,4,ink);box(37,56,12,1,gold);
  glow(43,49,28,lit?'#ffb440bf':'#ffbd416e');
  for(let i=0;i<4;i++)board(-6,101+i*6,146-3*i,5);
  // The cabin sits above a dark curved hull. The bow carries a brass spiral.
  fill(ink,-1,117,119,117,136,106,147,108,139,138,129,146,111,155,-1,155);
  fill(timber,0,120,120,120,141,111,135,137,117,150,0,150);
  for(const y of [123,133,143]){
    box(0,y,115,2,shadow);line(115,y,140-(y-123)*.28,y-11,shadow,2);
    box(0,y+2,113,1,wood);
  }
  for(const x of [12,41,74,107]){
    box(x,123,6,27,shadow);box(x,123,3,27,honey);
    for(const y of [127,142])box(x,y,2,2,ivory);
  }
  board(-2,115,124,6);line(118,116,143,101,ink,6);line(119,117,145,101,gold,3);
  disc(143,104,7,ink);disc(143,104,5,gold);disc(142,105,3,timber);box(142,104,3,2,ivory);
  for(let i=0;i<42;i++){
    const x=i*4-22,y=155-Math.max(0,x-108)*.5;
    box(x,y+2*sin(i*8),6,2,'#2faaa8');box(x+1,y,3+i%5,1,foam);
    if(x>90)box(x-2,y-3-(i*7%5),2,2,ivory);
  }
}
function bell(b,x,y,r,ring){
  const {box,disc,line,glow}=b;
  line(x-1,11,x-1,y,ink,3);
  disc(x,y-2,4,ink);disc(x,y-2,3,honey);box(x-1,y-4,2,3,shadow);
  disc(x,y+r+8,4,ink);disc(x,y+r+8,3,gold);
  for(const [n,col] of [[2,ink],[0,honey]]){
    disc(x,y+6,r-3+n,col,6+n);
    for(let i=0;i<r;i++){
      const w=r-3+n+round(3*(i/r)**4);
      box(x-w,y+6+i,1+2*w,1,col);
    }
    box(x-r-n-1,y+5+r,r*2+3+2*n,3+n,col);
  }
  box(x-r+5,y+2,5,r+2,gold);line(x-r+6,y+4,x-r+6,y+9,ivory,2);
  box(x+r-7,y+4,4,r+1,timber);box(x-r-1,y+r+5,r*2+3,2,gold);
  box(x-r+4,y+r+5,7,2,ivory);box(x-1,y+r-1,3,3,teal);
  if(ring){
    glow(x,y+10,35,'#ffd5607c');
    for(const n of [r+6,r+10])for(const d of [-1,1]){
      line(x+d*n,y+4,x+d*(n+2),y+10,ivory,2);
      line(x+d*(n+2),y+10,x+d*n,y+15,ivory,2);
    }
  }
}
function quay(b,fill,rings){
  const {box,board,line,disc}=b;
  box(347,0,19,141,ink);box(350,0,12,122,timber);box(350,0,3,122,honey);
  line(353,50,311,9,ink,9);line(354,50,312,10,wood,5);
  for(let j=0;j<3;j++)board(238+j*4,2+j*5,149-j*5,4);
  for(const x of [244,259,291,307,335,359])box(x,2,6,15,ink);
  for(const x of [253,283])bell(b,x,26,x===253?10:8,rings);
  for(let j=0;j<3;j++){
    const x=263+j*44;
    box(x,134,15,43,ink);box(x+2,138,11,35,timber);box(x+3,143,3,28,wood);
    for(let i=0;i<3;i++)box(x-2,144+i*3,19,2,i===2?timber:gold);
    box(x-2,174,21,1,foam);
  }
  fill(ink,232,136,262,110,384,110,384,144,231,144);
  for(let i=0;i<5;i++)board(262-i*6,111+i*5,128+i*6,4);
  board(231,135,155,7);
  box(374,87,14,45,ink);box(377,88,7,42,timber);box(377,91,2,36,wood);
  for(let i=0;i<4;i++)box(371,99+4*i,14,3,i===3?wood:gold);
  // Sloping boards of the gangplank recede toward the ferry.
  fill(ink,118,108,268,116,254,140,105,120);
  fill(wood,122,110,265,118,253,135,110,118);
  for(let i=0;i<15;i++){
    const x=123+i*10,y=110+round(i*.54);
    line(x,y,x-11,118+round(i*1.18),timber,2);
    line(x+2,y,x-9,118+round(i*1.18),gold);
    box(x-4,y+5,2,1,shadow);
  }
  line(109,118,254,136,timber,3);line(109,118,254,136,honey);
}

function arm(b,x,y,u,v,w,z,color,trim=gold){
  const {line,disc,box}=b;
  for(const [d,k] of [[5,ink],[3,color]]){
    line(x-d,y-d,u-d,v-d,k,d*2+1);line(u-d,v-d,w-d,z-d,k,d*2+1);
  }
  line(x-3,y-4,u-3,v-4,trim,2);
  disc(w,z,5,ink,4);disc(w,z,4,tan,3);box(w-3,z-3,6,4,skin);
  box(w-2,z-5,3,3,skin);box(w-4,z-1,2,2,ivory);
}
function orin(b,fill,reading){
  const {box,disc,line,glow}=b;
  const blue='#3065a4',sky='#82deff',navy='#26345e';
  // An oar under his left elbow and a scarf caught in the breeze.
  line(13,176,80,67,ink,6);line(14,176,80,68,honey,4);line(15,176,81,68,gold,2);
  fill(ink,17,150,33,144,33,155,15,176,0,179,0,168);
  fill(wood,17,153,31,147,31,154,14,173,1,177,1,170);line(6,172,30,149,gold,2);
  fill(ink,83,70,66,74,53,89,56,113,96,115,102,86,97,75);
  fill(navy,84,73,67,77,56,91,59,111,96,112,98,85);
  fill(blue,84,73,71,76,68,112,97,112,96,86);
  line(84,78,93,101,sky,2);line(62,103,95,101,shadow,6);
  box(82,101,8,6,gold);box(84,102,4,3,timber);
  arm(b,66,83,64,96,54,110,blue,sky);
  box(48,103,12,4,navy);box(49,104,10,2,ivory);
  arm(b,90,85,103,95,126,88,blue,sky);
  // Wide russet beard, red sash and one laughing eye in profile.
  disc(82,58,21,ink,22);disc(81,57,19,wine,21);disc(81,51,18,'#bd4831',14);
  box(69,53,33,17,wine);box(95,53,11,12,ink);box(96,65,8,12,ink);
  fill(ink,74,61,101,60,102,78,95,84,85,81,76,76);
  fill(wine,75,60,100,61,100,77,95,81,83,77);
  line(77,67,91,77,'#b3432a',3);box(94,76,5,2,'#c75536');
  box(79,49,19,17,tan);box(84,48,16,17,skin);
  box(82,56,5,6,skin);box(96,59,9,6,tan);box(98,59,6,4,skin);
  box(101,60,3,2,ivory);box(98,66,5,4,tan);box(95,66,6,3,ivory);
  box(91,65,4,2,wine);box(74,57,8,7,tan);box(75,58,4,3,skin);box(76,63,2,4,gold);
  box(84,50,10,3,wine);box(91,51,5,2,wine);
  if(reading){line(89,55,95,58,ink,2);box(93,58,3,2,ink)}
  else {line(89,58,92,55,ink,2);line(92,55,96,58,ink,2)}
  box(86,61,7,2,coral);
  fill(ink,55,36,70,43,63,50,50,48,59,45,46,39);
  fill(red,58,39,69,45,60,48,52,41);
  fill(ink,60,43,69,35,92,34,101,40,102,51,58,53);
  fill(red,61,45,70,37,90,36,99,41,100,49,61,51);
  box(62,46,38,3,coral);line(72,37,86,36,coral,2);box(92,45,7,2,ivory);
  box(65,51,11,4,timber);box(69,54,6,2,wine);
  line(66,72,79,79,ink,4);line(67,72,80,79,gold,2);
  glow(88,50,35,'#ffab5421');
}
function ledger(b,fill,reading){
  const {box,line,glow}=b;
  fill(ink,89,80,109,81,116,85,125,80,142,80,135,103,114,109,96,104);
  fill(red,93,83,112,85,116,87,126,83,139,83,133,101,114,107,98,102);
  fill('#ffe197',93,82,107,82,116,86,115,104,106,100,98,100);
  fill(ivory,117,86,126,82,139,82,132,100,124,100,116,104);
  for(let i=0;i<4;i++){
    line(99+i,86+i*3,109+i,88+i*3,timber);box(111,87+i*3,2,1,honey);
    if(i<3)line(121,88+i*3,133-i,86+i*3,wood);
  }
  line(114,103,109,110,red,2);box(102,96,5,3,skin);
  if(reading){glow(130,94,23,'#fff5bf8f');line(120,98,130,96,red,2)}
}
function tess(b,fill,rings){
  const {box,line,disc,cog}=b;
  // She stands with one foot on a coil of mooring cable.
  for(const [x,y] of [[319,121],[343,129]]){
    line(321,93,x-3,y-12,ink,11);line(323,93,x-1,y-12,'#3d4265',6);
    box(x-12,y-7,18,8,ink);box(x-10,y-6,14,5,timber);
    box(x-3,y-8,8,2,wood);box(x-10,y-4,7,1,honey);
  }
  for(let i=0;i<3;i++){
    disc(313,128-i*3,17,ink,3);disc(313,128-i*3,16,honey,2);
    disc(313,127-i*3,11,timber,1);
  }
  fill(ink,310,67,328,66,342,92,336,106,305,104,299,79);
  fill(red,311,69,326,68,339,92,334,103,307,102,302,78);
  fill(timber,311,74,326,74,334,105,307,104);
  box(307,83,22,16,wood);box(307,86,16,6,timber);box(318,86,3,3,gold);
  line(307,74,314,84,gold,2);line(324,74,320,84,gold,2);
  line(305,95,337,93,ink,5);line(306,96,337,94,wine,3);
  cog(316,98,5,.4);
  arm(b,306,78,287,76,282,58,red,coral);
  arm(b,332,76,346,83,335,96,red,coral);
  line(333,91,337,111,ink,5);line(334,92,338,111,'#99bac7',3);
  box(333,107,12,7,ink);box(335,108,8,4,foam);box(339,110,3,4,ink);
  // Copper topknot, bright safety lenses, a smile for Nia.
  disc(320,52,18,ink,19);disc(320,51,16,wine,17);
  disc(329,36,12,ink,10);disc(330,35,10,wine,8);
  disc(331,33,8,'#ce4934',6);line(324,30,333,29,coral,2);
  disc(317,49,16,'#ac3c30',14);line(313,37,324,37,coral,2);
  disc(314,57,14,ink,15);disc(314,57,12,tan,13);
  box(302,50,16,15,skin);box(305,63,11,5,skin);box(299,58,6,5,skin);
  box(314,49,7,8,wine);box(319,54,7,8,tan);box(320,55,3,3,skin);box(321,61,2,4,gold);
  box(304,52,6,2,timber);box(305,55,3,5,ink);box(305,55,1,2,ivory);
  box(309,60,6,2,coral);box(305,64,5,1,wine);box(310,63,2,1,wine);
  line(318,44,335,48,ink,5);line(318,45,335,49,wood,2);
  for(const x of [303,317]){
    disc(x,44,8,ink);disc(x,44,6,gold);disc(x,44,5,teal);
    box(x-3,41,4,2,mint);box(x-3,43,2,2,ivory);box(x+2,46,1,1,mint);
  }
  for(let i=0;i<4;i++){
    disc(331+2*i,59+5*i,5,ink);disc(331+2*i,59+5*i,4,wine);
    box(330+2*i,56+5*i,3,2,coral);
  }
  box(335,74,8,3,gold);
  line(283,43,283,55,ink,2);
  if(rings)for(const x of [274,292]){box(x,51,1,5,ivory);box(x-2,53,5,1,ivory)}
}

function nia(b,fill,f){
  const {box,disc,line,c}=b;
  const rings=f.crossing==='tess',reading=f.crossing==='orin';
  const x=rings?218:reading?158:177;
  const y=rings?126:reading?119:122;
  if(rings){
    string(b,253,44,x+27,y-41,7,ink);
    string(b,253,45,x+27,y-40,7,gold);
    string(b,283,61,x+28,y-40,6,ink);
    string(b,283,62,x+28,y-39,6,gold);
  }
  c.save();c.translate(x,y);if(rings)c.scale(-1,1);
  // A mid-step pose when boarding. Both feet brace for the bell pull.
  disc(0,0,21,'#27203a8c',3);
  for(const d of [-1,1]){
    const h=d===1&&!rings?-5:0;
    line(d-4,-15,10*d-4,-6+h,ink,8);line(d-2,-15,10*d-2,-6+h,ivory,4);
    box(10*d-9,-7+h,14,7,ink);box(10*d-7,-6+h,10,4,timber);
    box(10*d-7,-5+h,5,1,honey);
  }
  fill(ink,-10,-35,6,-37,19,-11,-12,-12);
  fill(teal,-9,-34,4,-35,16,-13,-10,-14);
  fill(green,-9,-34,4,-35,11,-18,-10,-16);
  line(-9,-15,14,-15,mint,2);line(-9,-23,8,-24,ink,3);
  box(-7,-23,4,2,gold);line(3,-32,-6,-18,wood,3);
  box(2,-25,13,12,ink);box(4,-23,9,8,wood);box(4,-22,9,3,honey);box(7,-21,3,3,gold);
  // Scarf, motion of the loose tail, and reaching hand.
  fill(ink,2,-35,22,-40,36,-37,22,-32,5,-30);
  fill(red,6,-34,22,-38,32,-37,22,-34,6,-32);
  line(12,-34,20,-36,coral,2);
  arm(b,0,-29,reading?-10:-13,reading?-21:-25,reading?-27:-25,rings?-40:reading?-25:-31,green,mint);
  if(reading){
    line(-33,-22,-19,-37,ink,3);line(-33,-22,-20,-36,red,2);box(-32,-22,2,2,ivory);
  }
  box(-11,-37,20,6,ink);box(-10,-36,18,4,red);box(-8,-34,13,1,coral);
  disc(-2,-50,16,ink,17);disc(-1,-50,15,honey,15);
  disc(12,-61,9,ink);disc(12,-61,7,honey);disc(13,-63,6,gold,5);
  box(11,-67,5,2,ivory);line(10,-62,15,-57,teal,3);box(10,-62,3,2,mint);
  disc(-4,-48,13,tan,13);disc(-6,-47,11,skin);
  box(-18,-46,6,5,ink);box(-17,-46,6,4,skin);
  box(-13,-51,6,1,wood);box(-13,-49,3,5,ink);box(-13,reading?-47:-49,1,2,ivory);
  box(-9,-44,6,2,coral);box(-14,-40,5,1,wine);box(-10,-41,2,1,wine);box(-14,-41,4,1,ivory);
  disc(-2,-58,14,gold,8);line(-4,-58,4,-47,honey,4);line(-2,-59,5,-50,gold,4);
  box(-12,-61,14,3,ivory);box(-8,-62,6,1,ivory);box(-16,-55,6,4,gold);
  disc(5,-46,4,tan);box(4,-48,3,3,skin);box(5,-43,2,3,mint);
  for(let i=0;i<3;i++){
    disc(13+i*4,-48+i*3,4,ink);disc(13+i*4,-48+i*3,3,honey);
    box(12+i*4,-50+i*3,4,2,gold);
  }
  box(21,-44,3,6,green);box(23,-45,3,4,mint);
  c.restore();
}
function memory(b,fill,f){
  const {box,disc,line,glow}=b;
  if(f.bank==='bread'){
    const x=f.crossing?70:140,y=f.crossing?107:87;
    disc(x,y,12,ink,7);disc(x,y,10,wood,6);disc(x,y-2,9,honey,4);
    for(const i of [-5,0,5])line(x+i-1,y-5,x+i+1,y-2,ivory,2);
    for(let i=0;i<11;i++)box(x+sin(i*.45)*2,y-10-i,2,1,'#ffeaca95');
    glow(x,y,17,'#ffca6650');
  }else if(f.bank==='eddies'){
    box(187,162,45,1,foam);box(191,165,13,1,mint);
    line(209,136,209,156,ink,2);box(207,136,9,3,red);
    fill(ivory,207,139,207,154,193,154);
    fill(mint,212,143,222,154,212,154);
    fill(ink,190,155,228,155,221,162,197,162);
    fill(wood,193,156,225,156,220,160,198,160);
    box(194,156,30,1,gold);
  }
}
function ringLamp(b){
  const {box,disc,glow,line}=b;
  const x=120,y=132;
  for(const [r,k] of [[15,ink],[13,honey],[11,gold],[10,shadow]])disc(x,y,r,k);
  for(let i=0;i<8;i++)box(x+12*cos(i*PI/4)-1,y+12*sin(i*PI/4)-1,2,2,ivory);
  glow(x,y,37,'#ff9e3ac7');
  for(const d of [-1,1]){
    line(x,y,x+d*6,y,ivory,2);line(x,y,x,y+d*9,ivory,2);
  }
  disc(x,y,4,ivory);
  for(let i=0;i<18;i++)box(113+5*sin(i*2),157+i,4+i%6,1,i%2?gold:honey);
}
export function ferry(b,s,light={}){
  const f=s.life?.family||{},fill=shapes(b),rings=f.crossing==='tess',reading=f.crossing==='orin';
  const {c,box,line,disc,glow}=b;
  harbor(b,light,rings);
  string(b,101,-5,262,-6,12,ink);
  for(let j=0;j<6;j++){
    const t=(j+1)/7,x=round(101+161*t),y=round(-5+48*t*(1-t)-t);
    fill([coral,gold,mint][j%3],x-6,y,x+5,y,x+2,y+9);
    line(x-5,y,x+4,y,ivory);
  }
  vessel(b,fill,['night','dusk','dawn'].includes(light.phase));
  quay(b,fill,rings);
  orin(b,fill,reading);
  ledger(b,fill,reading);
  tess(b,fill,rings);
  if(s.ending==='keeper'){
    c.save();c.translate(108,146);c.scale(.84,.84);keeper(c,0,0,'calm');c.restore();
    c.save();if(reading)c.translate(-8,5);
    line(124,135,145,120,ink,5);line(125,136,146,121,honey,3);
    disc(148,120,8,ink,6);disc(148,120,6,honey,5);
    line(144,118,149,114,gold,3);line(149,115,154,115,gold,2);
    line(144,118,151,120,timber,2);
    c.restore();
  }else ringLamp(b);
  nia(b,fill,f);memory(b,fill,f);
  if(!rings){
    line(253,44,253,83,ink,2);line(253,44,253,83,gold);
    disc(253,87,4,ink);disc(253,87,2,coral);
  }
  glow(166,89,66,'#ffc76924');
  weatherAir(box,light.weather,2);
}
