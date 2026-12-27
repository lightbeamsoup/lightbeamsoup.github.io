// Jo's first pupil. The old teacher steps out of the pool of lamplight.
import {ink,shadow,timber,wood,gold,ivory,mint} from './craft-art.js';
import {weatherSky} from './weather-art.js';

const dark='#1c2d42',slate='#39516a',steel='#7893a0',silver='#bcd1c8',iron='#203d4a',
  brass='#c1753e',red='#ca4240',rust='#852f3b',peach='#ef8555',skin='#ffbd82';

function shed(b,light,stop){
  const {wash,box,disc,line,cog,glow}=b;
  const night=light.phase==='night'||light.phase==='dusk';
  wash(0,0,384,108,night?'#303257':'#5e9ab7',night?'#dd805c':'#ffe1a1');
  for(let i=0;i<35;i++)box(i*71%314,12+i*19%40,night?1:18,1,'#fff4cfaa');
  weatherSky(box,light.weather);
  for(let i=0;i<2;i++)for(let x=0;x<302;x++){
    const y=59+16*i+Math.sin(.051*x+3*i)*11+Math.sin(.17*x)*3;
    box(x,y,1,100-y,i?'#466577':'#738d99');
  }
  for(const x of [12,54,93,177,236]){
    box(x,62,7,37,slate);box(x-1,62,9,4,iron);
    for(let i=0;i<10;i++)disc(x+4-i*3,56-i*2,4+i*.42,'#ffefce32',4);
  }
  for(let i=0;i<22;i++){
    const x=i*15,y=75+i*7%12;
    box(x,y,18,28,iron);box(x+2,y+2,14,1,steel);
    for(let j=0;j<3;j++)box(x+3+j*4,y+4,2,5,j===i%3?gold:wood);
  }
  // The passing shuttle behind the bank of windows.
  box(0,96,307,48,dark);
  for(let i=0;i<5;i++){
    const x=i*68;
    box(x,87,64,24,shadow);box(x+1,88,62,3,'#9db4ae');
    box(x+1,92,62,16,'#a84639');box(x+1,103,62,2,brass);
    for(let j=0;j<6;j++){
      box(x+5+j*9,93,7,8,dark);box(x+6+j*9,94,5,6,gold);
      box(x+6+j*9,94,5,2,ivory);
    }
    for(const u of [12,51]){disc(x+u,110,6,ink);disc(x+u,110,4,steel)}
  }
  for(const x of [16,92,168,244]){
    box(x,0,5,115,iron);box(x+5,0,1,115,brass);
  }
  box(0,52,306,4,iron);box(0,52,306,1,brass);
  wash(0,10,295,103,'#33284b5e','#d2964240');
  wash(0,115,384,65,'#965044','#482b3d');
  for(const y of [116,122,130,142,158]){
    box(0,y,384,2,shadow);box(0,y+2,384,1,wood);
  }
  for(const x of [8,35,52,66,87,107,133])line(71,116,x,164,shadow,1);
  const girder=(x,y,u,v)=>{
    line(x,y,u,v,ink,13);line(x+2,y+2,u+2,v+2,slate,9);
    line(x+3,y+2,u+3,v+2,steel,2);line(x+3,y+7,u+3,v+7,dark,3);
  };
  girder(-5,62,62,-5);girder(232,-6,310,72);
  girder(73,-9,73,103);girder(-8,-3,383,-3);
  for(let i=0;i<16;i++)box(i*24+3,2,2,2,silver);
  // The cast iron drive and the pulley that lifts the signal arm.
  box(292,0,96,122,dark);
  for(const x of [299,307,315,342,363]){
    box(x,0,7,107,ink);box(x+1,0,5,101,timber);box(x+2,0,1,101,brass);
    for(const y of [8,46]){box(x-1,y,9,6,shadow);box(x,y,7,3,wood)}
  }
  for(const y of [23,32])girder(282,y,384,y);
  cog(359,94,38,0);cog(325,48,16,.5);
  box(329,105,55,47,ink);box(333,107,51,42,slate);
  for(let i=0;i<8;i++)box(335+6*i,111,3,27,dark);
  box(292,0,92,149,'#17132d5e');
  for(const x of [40,266,369]){
    const y=x===40?30:x===266?22:37;
    line(x,1,x,y,ink,3);
    disc(x,y,10,ink,6);disc(x,y,8,brass,5);
    disc(x,y+4,6,gold,7);disc(x,y+5,4,ivory,6);box(x-11,y,23,3,timber);
    box(x-11,y+1,23,1,gold);glow(x,y+4,39,'#ffb846c0');
  }
  box(206,0,6,97,ink);box(207,0,3,97,timber);
  const y=stop?34:14;
  line(205,30,232,y-4,ink,9);line(206,31,233,y-3,red,7);line(226,31+(y-34)*.76,226,37+(y-34)*.76,ivory,3);
  disc(208,34,11,ink);disc(208,34,9,wood);disc(208,34,7,shadow);
  disc(208,34,5,stop?'#ff5341':mint);disc(206,32,2,ivory);
  glow(208,34,21,stop?'#ff382cb8':'#5effd399');
}

function fen({box,line,disc}){
  disc(49,142,40,'#26182fb0',5);
  line(38,118,32,138,ink,8);line(48,118,57,138,ink,8);
  for(const x of [30,55]){box(x,137,15,8,ink);box(x+2,138,11,4,timber)}
  disc(42,111,16,ink,20);disc(42,111,14,'#276980',18);
  box(45,98,10,28,dark);box(47,103,7,21,timber);
  disc(44,81,18,ink,19);disc(44,81,16,slate,17);
  disc(49,86,12,peach,12);disc(51,86,10,skin,10);
  disc(37,86,3,skin);box(39,79,3,7,dark);
  box(46,83,3,4,ink);box(56,83,3,4,ink);
  box(50,91,5,1,shadow);box(55,90,1,1,shadow);
  disc(42,70,17,ink,10);disc(42,70,15,'#26889b',8);
  box(27,73,40,7,ink);box(28,74,37,3,'#48b6af');
  for(const x of [44,56]){
    disc(x,72,6,ink);disc(x,72,5,gold);disc(x,72,3,iron);box(x-1,70,3,2,mint);
  }
  // Fen has let go of the controls and is easing the stool into place.
  for(const x of [67,88]){
    const u=x===67?-5:5;
    line(x,113,x+u,146,ink,6);line(x+1,115,x+u+1,144,brass,3);
  }
  line(66,132,96,132,ink,5);box(68,133,27,2,wood);
  disc(80,116,22,ink,8);disc(80,116,20,timber,6);disc(80,114,19,wood,5);
  disc(80,113,16,gold,3);
  line(31,102,45,115,ink,11);line(45,115,60,110,ink,11);
  line(32,103,46,116,'#359baf',8);line(47,116,59,112,'#359baf',8);
  disc(66,115,6,ink,5);disc(66,115,4,skin,4);
}

function jo({box,disc,line}){
  // One shoulder leans into the lesson. The blue apron is the one in the letter home.
  disc(125,133,35,ink,49);disc(125,133,32,'#b64a31',47);
  disc(139,121,21,'#ec9337',32);
  for(const x of [116,147]){
    box(x,92,8,50,ink);box(x+2,92,4,50,'#38779b');disc(x+4,112,2,gold);
  }
  box(117,116,38,45,ink);box(119,118,34,42,'#275e7d');
  box(122,119,29,2,'#73bac1');box(125,131,22,12,'#224965');
  line(95,114,104,133,shadow,14);line(96,114,104,132,brass,10);
  box(109,91,45,13,ink);box(112,93,41,7,'#1d877c');box(115,94,34,3,mint);
  // Chestnut braid, copper ribbon, and the two lenses of Jo's training goggles.
  for(let i=0;i<6;i++){
    const x=95+(i%2)*4,y=68+i*10;
    disc(x,y,9,ink);disc(x,y,7,'#622939');disc(x-1,y-2,5,'#9e4330',3);
    box(x-2,y-5,6,2,'#d5653b');
  }
  box(92,120,14,4,gold);
  disc(131,61,37,ink,36);disc(131,61,34,'#63263a',34);
  disc(100,44,18,ink,17);disc(100,44,16,'#733038',15);
  disc(99,40,13,'#a6462e',10);box(90,33,9,3,'#ec8945');box(105,32,5,18,'#4ba798');
  disc(143,72,26,ink,25);disc(143,72,24,peach,23);disc(146,73,21,skin,20);
  disc(121,76,7,peach);disc(120,76,5,skin);box(120,75,4,3,timber);
  disc(120,84,3,brass);disc(120,84,2,mint);
  disc(132,49,30,'#7a3237',18);disc(133,46,27,'#a24431',16);
  line(124,57,116,70,'#7a3237',6);line(126,54,119,65,'#bb5333',4);
  line(126,60,143,56,'#7a3237',6);line(149,53,159,58,'#7a3237',7);
  line(110,56,154,39,ink,7);line(110,57,154,40,gold,2);
  for(const [x,y] of [[135,45],[157,40]]){
    disc(x,y,13,ink);disc(x,y,11,gold);disc(x,y,8,'#175365');
    box(x-5,y-4,9,3,mint);box(x-5,y-3,3,6,ivory);box(x+2,y+3,4,2,'#3da99d');
  }
  for(const x of [138,159]){
    box(x-3,66,8,2,timber);box(x,71,5,8,ink);box(x+2,71,3,3,ivory);
    box(x-4,80,7,3,'#f68a61');
  }
  box(145,85,11,2,shadow);box(144,83,2,2,timber);box(156,83,2,2,timber);
}

function pupil({disc,line,box,glow},stop){
  disc(292,145,37,ink,41);disc(292,145,34,rust,38);disc(281,136,23,red,28);
  line(302,115,279,144,shadow,8);line(303,115,280,144,wood,4);
  box(272,105,39,12,ink);box(274,107,35,7,'#e87a38');box(277,107,29,2,gold);
  disc(291,81,34,ink,32);disc(291,81,32,'#54283b',30);
  disc(282,90,24,ink,22);disc(282,90,22,'#d56d49',20);disc(279,90,19,'#ffb376',18);
  disc(304,93,7,peach);disc(305,93,5,skin);box(301,92,4,3,timber);
  // Soot on the cheek, curls below an old miner's lamp.
  for(const [x,y] of [[265,77],[281,76],[299,79],[313,85],[318,93]]){
    disc(x,y,9,'#582236',7);disc(x,y-2,7,'#93412e',6);
  }
  for(const x of [262,281]){
    box(x-1,83,8,2,timber);box(x,88,5,8,ink);box(x,88,3,3,ivory);
  }
  line(290,97,296,94,'#724049',2);box(296,98,2,2,timber);
  if(stop){disc(273,102,4,shadow);box(271,103,5,2,'#ee775b')}
  else {box(270,101,8,2,shadow);box(278,99,2,2,timber)}
  disc(292,60,33,ink,21);disc(292,60,30,brass,19);disc(287,58,25,'#ffad41',16);
  line(280,46,276,67,brass,3);line(283,46,279,67,ivory,2);
  box(254,65,76,10,ink);box(257,66,70,6,wood);box(257,66,70,3,gold);
  disc(270,61,14,ink);disc(270,61,11,'#77433e');disc(270,61,9,gold);
  disc(270,61,6,ivory);box(266,56,6,4,'#fff9da');glow(270,61,25,'#ffca678f');
}

function consoleRail({box,line,disc,glow,board},choice){
  const stop=choice==='stop',swap=choice==='swap';
  for(let i=0;i<3;i++)board(0,149+12*i,384,12);
  // On the working shift Jo runs the line. In the halt drill she pulls the brake.
  const lever=stop?176:swap?190:221;
  line(204,147,lever-4,95,ink,10);line(207,147,lever-1,95,brass,5);line(208,147,lever,95,ivory,2);
  disc(lever,96,12,ink);disc(lever,96,10,rust);disc(lever-1,94,8,red);
  box(lever-5,90,8,3,'#ff9669');box(lever-5,90,4,2,ivory);
  const signal=(x,y,d,coat,lit,point)=>{
    // A raised finger calls the order. The other hand closes round the lever.
    const u=x+d*27;
    line(x-9,y-9,u-9,126,ink,19);line(u-9,126,x+d*45-9,110,ink,19);
    line(x-7,y-7,u-7,128,coat,15);line(u-7,128,x+d*45-7,112,coat,15);
    line(x-5,y-6,u-5,129,lit,6);line(u-5,129,x+d*45-5,113,lit,6);
    const cuff=x+d*45;
    line(cuff-8,111,cuff+2,118,ink,8);line(cuff-6,112,cuff+3,119,gold,5);
    const hand=point?cuff+6*d:lever-3*d;
    line(cuff-6,106,hand-6,98,ink,14);line(cuff-4,108,hand-4,100,peach,10);
    disc(hand,103,10,ink,9);disc(hand,103,8,skin,7);
    if(point){
      const v=hand+d*15;
      if(stop){
        for(const [u,y] of [[-7,83],[-2,80],[3,82],[8,87]]){
          box(hand+u-1,y-2,7,101-y,ink);box(hand+u+1,y,3,99-y,skin);
        }
        box(hand-6,98,17,8,skin);box(hand-6,99,3,5,peach);
        line(hand-7,100,hand-12,93,ink,6);line(hand-6,101,hand-11,95,skin,4);
        for(const [x,y] of [[-6,75],[5,72],[12,77]])line(hand+x,y,hand+x+2,y-6,gold,2);
      }else{
        line(hand-4,93,v-4,92,ink,10);line(hand-2,97,v-2,94,skin,6);
      }
    }else{
      for(const offset of [-4,1,6])box(hand+1,103+offset,5,1,timber);
      line(hand-7,97,hand-2,102,peach,4);
    }
  };
  signal(124,118,1,'#b54a33','#f49e41',!choice);
  signal(289,131,-1,rust,'#e46442',!!choice);
  // The brass instrument box, with two needles and a bankside stop lamp.
  box(130,145,159,35,ink);box(134,147,151,33,iron);
  box(132,149,155,3,brass);box(132,149,155,1,gold);
  for(const x of [155,261]){
    disc(x,162,19,ink);disc(x,162,17,brass);disc(x,162,15,shadow);disc(x,162,13,ivory);
    for(let i=0;i<9;i++){
      const a=3.14+i*.39;
      box(x+11*Math.cos(a),162+11*Math.sin(a),2,2,i>=7?red:shadow);
    }
    line(x,163,x+(stop?8:x===155?4:-5),154,red,2);disc(x,163,3,shadow);
    box(x-6,169,12,3,timber);
  }
  disc(209,150,15,ink);disc(209,150,13,wood);disc(209,150,10,gold);
  disc(209,150,7,timber);disc(209,150,4,ink);line(206,151,210,147,silver,2);
  for(const [x,on,col] of [[185,stop,'#ff513c'],[230,!stop,mint]]){
    disc(x,163,9,ink);disc(x,163,7,brass);disc(x,163,5,on?col:iron);
    if(on){box(x-2,160,4,3,ivory);glow(x,163,19,col+'aa')}
  }
  for(let i=0;i<10;i++)box(187+i*5,174,3,4,slate);
}

function sample({box,disc,line,frame},bench){
  disc(63,171,49,'#311d3c8c',5);
  if(bench==='samples'){
    frame(30,122,64,44,shadow);frame(34,126,32,38,wood);frame(69,126,22,38,timber);
    for(let i=0;i<4;i++)box(37+i*7,128,1,34,timber);
    for(const y of [130,152]){
      box(56,y,23,7,ink);box(58,y+1,20,5,brass);box(61,y+2,2,2,ivory);box(74,y+2,2,2,ivory);
    }
    box(64,124,7,41,ink);box(66,124,3,41,gold);disc(41,144,3,ink);disc(41,143,2,gold);
  }else if(bench==='notes'){
    frame(14,145,93,25,rust);
    for(const x of [18,62]){
      box(x,141,42,26,wood);box(x,141,41,24,ivory);box(x+1,140,37,1,gold);
      for(let i=0;i<4;i++)box(x+4,145+i*4,26+i%3*3,1,wood);
    }
    disc(91,157,5,timber,6);line(60,158,60,176,red,3);
  }else{
    box(22,148,76,16,dark);box(23,149,74,14,steel);box(23,150,74,3,silver);
    for(let i=0;i<9;i++)disc(35+i*6,156,2,ink);
    disc(98,151,12,ink);disc(98,151,10,silver);disc(98,151,7,slate);disc(98,151,4,dark);
  }
}

export function lesson(b,s,light={}){
  const {box,disc,line,glow}=b,family=s?.life?.family||{};
  shed(b,light,family.lesson==='stop');
  fen(b);
  jo(b);
  pupil(b,family.lesson==='stop');
  consoleRail(b,family.lesson);
  sample(b,family.bench);
  // A bucket left by the runner has the same coal dust as their cheek.
  for(let i=0;i<31;i++){
    const x=335+i*23%43,y=142-9*Math.sin((x-334)*.072)+i%6;
    disc(x,y,6,ink,5);box(x-2,y-4,5,2,slate);
  }
  for(const x of [337,346,358,372])line(x-2,142,x+3,139,slate,2);
  for(let i=0;i<30;i++)box(325+.23*i,146+i,59-i*.46,1,i<5?steel:iron);
  box(328,146,51,1,silver);line(329,153,332,172,slate,3);
  line(378,153,375,172,ink,3);
  line(336,167,342,157,brass,2);line(342,157,357,158,brass,2);
  disc(358,158,4,ink);disc(358,158,2,steel);
  box(361,153,10,19,'#17273888');box(352,153,3,19,'#45667566');
  glow(204,111,95,'#ffd26a32');
}
