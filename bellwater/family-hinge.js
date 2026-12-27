// The view from Lysa's drawer of first attempts.
import {ink,shadow,timber,wood,gold,ivory,mint} from './craft-art.js';

const umber='#512638',russet='#8d3b30',copper='#d36235',sun='#ff9939',
  light='#ffda81',skin='#ffc28a',peach='#ed845a',brass='#aa582e',teal='#277e91';
const {ceil,min,max,sin}=Math;

// Sloped edges are scanlines so even the closest plates have hard pixel edges.
function plate({box},color,...points){
  const ys=points.map(p=>p[1]);
  for(let y=min(...ys);y<max(...ys);y++){
    const cuts=[];
    let [u,v]=points.at(-1);
    for(const [x,z] of points){
      if((v>y)!==(z>y))cuts.push(ceil(x+(u-x)*(y-z)/(v-z)));
      u=x;v=z;
    }
    cuts.sort((a,b)=>a-b);
    for(let i=0;i<cuts.length;i+=2)box(cuts[i],y,cuts[i+1]-cuts[i],1,color);
  }
}

function forge(b,night){
  const {box,line,disc,wash,glow}=b;
  wash(0,0,384,180,night?'#242647':'#456073','#d7733b');
  for(let i=0;i<12;i++){
    const x=i*36;
    box(x,0,7,100,shadow);box(x+6,0,2,100,timber);
  }
  box(0,32,384,9,shadow);box(0,39,384,3,wood);
  // A flared bellows hood in riveted courses.
  const hood=(x,w,y,h,color)=>plate(b,color,[x,y],[384-x,y],[384-x+w,y+h],[x-w,y+h]);
  hood(150,42,-5,48,ink);hood(154,40,-5,46,timber);
  for(let i=0;i<5;i++){
    const x=151-i*7;
    box(x,i*8,384-2*x,7,i>2?russet:umber);
    for(let j=x+7;j<377-x;j+=19)box(j,i*8+3,2,2,wood);
  }
  for(const x of [159,224])line(x,0,x<192?129:254,40,shadow,7);
  box(108,39,166,13,ink);box(110,41,162,8,russet);
  box(111,47,160,3,sun);
  for(const x of [146,156,166,219,229,239]){disc(x,45,2,shadow);box(x,44,1,1,gold)}
  box(131,52,128,96,umber);
  for(let i=0;i<9;i++){
    for(let j=0;j<6;j++){
      const x=125-(i%2)*10+j*22,y=52+i*11;
      box(x,y,20,9,i>2?copper:russet);box(x,y+8,20,1,wood);
    }
  }
  disc(191,98,48,ink,44);disc(191,98,42,russet,39);disc(191,98,37,'#e84a22',35);
  glow(194,96,98,'#ff7529e0');glow(188,94,54,'#ffeb6de0');
  for(let i=0;i<15;i++){
    const x=158+i*5,h=7+i*37%18;
    for(let j=0;j<h;j++)box(x+sin(j*.28)*2,94-j,7-j*6/h,2,i%3?sun:gold);
    box(x,95,5,30,sun);
  }
  for(let i=0;i<35;i++)box(146+i*53%88,18+i*31%76,1+i%2,2+i%3,ivory);
}

function goggles({box,disc,line},x,y,r){
  disc(x,y,r+2,ink);disc(x,y,r,wood);disc(x,y-2,r-2,gold);
  disc(x,y,r-3,ink);disc(x,y,r-5,'#1c5263');
  box(x-r+7,y-5,r-2,4,mint);box(x-r+7,y-4,4,8,ivory);
  line(x+2,y+6,x+6,y+3,'#417784',2);
}

function lysa(b){
  const {box,disc,line}=b;
  disc(72,154,69,ink,51);disc(72,154,66,'#a7342a',48);disc(88,149,50,copper,42);
  plate(b,shadow,[66,109],[137,116],[144,145],[72,148]);
  line(80,98,62,138,ink,12);line(81,98,64,138,wood,9);
  line(82,98,65,138,gold,2);disc(72,129,4,ink);disc(72,128,3,gold);
  // Her bun catches on the edge of the drawer as she leans down to laugh.
  disc(54,40,35,ink,30);disc(54,40,32,umber,27);disc(50,32,25,russet,18);
  for(const [x,y] of [[39,23],[53,20],[31,36]])box(x,y,10,3,copper);
  line(32,48,71,27,ink,9);line(32,50,72,29,teal,5);
  for(let i=0;i<6;i++){
    const x=49-(i%2)*8,y=61+i*13;
    disc(x,y,13,ink,12);disc(x,y,11,umber,10);disc(x-2,y-2,8,russet,7);
    line(x-8,y-4,x-3,y-1,copper,2);
  }
  box(33,126,19,6,wood);box(33,127,19,3,gold);
  disc(107,61,59,gold,57);disc(105,61,59,ink,57);disc(105,61,56,umber,54);
  disc(119,82,45,ink,43);disc(119,82,42,peach,40);disc(124,82,37,skin,37);
  disc(69,77,13,ink);disc(69,77,10,peach);disc(70,77,8,skin);
  line(65,73,71,74,wood,3);box(69,77,3,4,peach);
  disc(68,89,6,shadow);disc(68,89,4,gold);disc(68,88,2,ivory);
  disc(106,45,51,russet,37);disc(114,47,46,'#b5482d',33);
  plate(b,skin,[83,87],[112,57],[160,66],[160,84],[150,93]);
  plate(b,russet,[73,63],[114,55],[101,70],[84,80],[85,87],[76,83]);
  line(80,59,95,65,copper,4);line(95,65,108,53,copper,4);
  plate(b,copper,[143,20],[153,29],[160,46],[160,61],[156,52]);
  line(55,40,143,32,ink,10);line(55,42,142,34,wood,5);
  line(56,44,142,36,gold,2);
  goggles(b,99,39,18);goggles(b,137,35,18);
  for(const x of [104,141]){
    line(x-8,74,x+4,72,timber,3);
    line(x-7,88,x-2,82,ink,4);line(x-1,82,x+6,87,ink,4);
    box(x-8,94,13,5,'#f48862');box(x-11,93,3,2,wood);
  }
  box(122,90,5,3,peach);
  disc(123,102,11,umber,7);box(111,94,25,7,skin);
  box(114,100,18,3,ivory);box(119,106,9,2,peach);
}

function fen(b){
  const {disc,line,box}=b;
  disc(299,149,63,ink,45);disc(299,149,60,teal,42);
  disc(289,140,46,'#37a7a9',28);
  line(313,112,326,142,ink,9);line(315,113,328,143,wood,5);
  box(267,117,49,14,ink);box(270,118,42,9,wood);box(271,118,40,3,gold);
  // The apprentice wears the cap and goggles seen later on the night shift.
  disc(279,82,53,gold,46);disc(281,82,53,ink,46);disc(282,82,49,'#24314c',43);
  disc(271,91,42,ink,38);disc(271,90,40,peach,36);disc(266,90,35,skin,35);
  for(const [x,y] of [[298,79],[307,73],[320,80],[322,99],[312,110]]){
    disc(x,y,12,'#24314c',10);disc(x-1,y-3,10,'#425075',7);
  }
  disc(311,94,11,peach);disc(309,93,9,skin);box(307,90,8,4,wood);box(306,93,3,5,peach);
  disc(283,48,50,ink,30);disc(283,48,47,teal,27);disc(279,46,39,'#399eac',22);
  line(263,27,289,25,'#72d1bf',3);box(278,16,10,5,ink);box(279,17,7,3,gold);
  line(297,26,309,54,teal,4);
  plate(b,ink,[230,55],[332,45],[330,59],[227,71],[218,67]);
  plate(b,'#246477',[231,57],[329,48],[327,56],[226,68],[221,66]);
  line(222,66,324,54,'#6ee1c4',2);
  goggles(b,246,50,15);goggles(b,278,46,16);
  for(const x of [243,277]){
    line(x-5,78,x+5,73,timber,3);box(x-3,83,7,11,ink);box(x-2,83,4,4,ivory);
    box(x-4,97,12,4,'#ed8c64');box(x-8,98,2,2,russet);
  }
  box(252,107,15,3,timber);line(265,107,270,102,timber,3);
}

function fitting(b,x,y,size,bend,bright=false){
  const {c,box,line,disc}=b;
  c.save();c.translate(x,y);c.scale(size,size);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const h=side===1?bend:0;
    plate(b,ink,[2,-14],[23,h-14],[27,h-10],[27,h+11],[23,h+14],[2,14]);
    plate(b,bright?gold:wood,[3,-12],[22,h-12],[25,h-9],[25,h+10],[22,h+12],[3,12]);
    line(4,-12,21,h-12,bright?ivory:gold,2);line(4,10,21,h+10,timber,2);
    line(4,-3,21,h-3,bright?light:brass,2);
    for(const u of [-7,5]){
      disc(18,u+h*.7,4,brass);disc(18,u+h*.7,3,ink);box(17,u+h*.7+2,3,1,light);
    }
    c.restore();
  }
  box(-5,-17,11,34,ink);box(-3,-15,7,30,wood);box(-3,-15,5,30,gold);
  box(-2,-15,2,30,ivory);
  for(const u of [-6,5])box(-4,u,9,2,timber);
  c.restore();
}

function drawer(b,bench){
  const {box,disc,line,glow}=b;
  // The ebony sides and lips of the drawer.
  for(const reflect of [false,true]){
    const {c}=b;
    c.save();if(reflect){c.translate(384,0);c.scale(-1,1)}
    for(const [d,color] of [[0,ink],[3,gold],[5,timber],[9,shadow],[15,ink]]){
      plate(b,color,[0,0],[39-d,0],[17-d,24],[24-d,113],[62-d,157],[0,180]);
    }
    for(const y of [27,99]){disc(9,y,5,ink);disc(9,y,3,wood);box(8,y-2,3,2,light)}
    c.restore();
  }
  box(0,0,384,8,ink);box(0,8,384,3,shadow);box(8,11,368,1,wood);
  box(0,141,384,39,ink);box(0,144,384,35,timber);box(0,144,384,2,gold);
  const samples=[[31,143,.9,-6],[69,146,.68,-11],[119,158,1,-7],[280,157,1.1,13],
    [324,140,.65,-13],[364,145,.82,4],[4,170,1,-4],[54,167,1.2,-6],
    [313,174,.94,6],[373,175,1.48,-6]];
  for(const args of samples)fitting(b,...args);
  box(0,132,384,48,'#22163242');
  if(bench==='notes'){
    plate(b,ink,[148,132],[237,132],[252,179],[134,179]);
    for(const x of [151,196]){
      box(x-3,134,44,39,'#a62e39');box(x,132,40,38,light);box(x+1,133,37,33,ivory);
      for(let j=0;j<6;j++)line(x+4,137+j*5,x+28+j%4*2,136+j*5,wood,1);
    }
    box(193,147,3,33,'#ca4344');disc(220,155,7,timber,9);
    box(217,149,5,1,wood);box(216,151,3,1,wood);box(223,158,2,3,wood);
  }else if(bench==='samples'){
    box(146,128,96,48,ink);box(149,131,90,41,wood);box(161,132,56,39,timber);
    for(let j=0;j<6;j++)box(165+8*j,133,1,36,wood);
    box(217,131,3,41,shadow);disc(208,153,4,ink);disc(208,152,3,gold);
    fitting(b,162,140,.56,0,true);fitting(b,162,163,.56,-9,true);
    fitting(b,217,139,.48,0);fitting(b,217,164,.48,0);
  }else{
    fitting(b,165,154,.86,9);fitting(b,223,154,1,-8);fitting(b,190,180,1.3,-6);
  }
  glow(186,129,78,'#ff90412a');
}

export function hinge(b,s,light={}){
  const {box,line,disc,glow}=b;
  forge(b,light.phase==='night'||light.phase==='dusk');
  lysa(b);fen(b);
  // Fen extends his first piece into the blaze, where the bent leaf stands out.
  line(271,130,223,105,ink,24);line(273,132,225,107,teal,20);
  line(273,132,226,107,'#50c2bb',6);
  disc(223,116,18,ink,15);disc(223,115,15,peach,13);disc(221,112,13,skin,10);
  fitting(b,195,106,1,-11,true);
  line(205,100,223,112,ink,12);line(207,102,225,114,skin,9);
  line(224,114,230,114,peach,2);line(222,119,228,119,peach,2);
  glow(193,102,44,'#ffb34750');
  // Lysa's fingertips rest on the drawer rim.
  drawer(b,s?.life?.family?.bench);
  for(let i=0;i<3;i++){
    const x=81+i*11,y=i===1?137:135;
    disc(x,y,8,ink,12);disc(x,y,6,peach,10);disc(x,y-2,5,skin,8);box(x-3,y,6,4,'#ffe1ac');
  }
}
