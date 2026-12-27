// The road home. Nia’s hand-drawn peaks echo the silhouettes outside.
import {ink,shadow,wood,timber,gold,ivory,mint,sea} from './craft-art.js';
import {weatherAir,weatherSky} from './weather-art.js';

const red='#c03d34',cord='#fb5840',pine='#164854',jade='#259682',
  skin='#ffc083',warm='#e78659',amber='#dd7337',honey='#ffe081',paper='#ffe399';
const {round,sin}=Math;

// Scan across the paper in whole pixels, including folds and irregular edges.
function shape(box,color,points){
  const rows=points.map(p=>p[1]);
  for(let y=Math.min(...rows);y<Math.max(...rows);y++){
    const cuts=[];
    let [u,v]=points.at(-1);
    for(const [x,h] of points){
      if((h>y)!==(v>y))cuts.push(round(u+(x-u)*(y-v)/(h-v)));
      u=x;v=h;
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i+=2)box(cuts[i-1],y,cuts[i]-cuts[i-1],1,color);
  }
}
function pass({box,wash,disc,glow,line},light){
  const night=light.phase==='night',late=light.phase==='dusk'||light.phase==='dawn';
  wash(0,0,384,106,night?'#101e4c':late?'#674687':'#428eba',night?'#6db9d8':late?'#ffbe77':'#ffefbf');
  for(let i=0;i<41;i++)box(150+i*71%225,4+i*23%46,night?1:7+i%14,1,'#fffbc381');
  glow(266,23,49,night?'#89e5ff9f':'#fff5bcbf');
  disc(266,23,11,night?'#dcfaff':ivory);
  weatherSky(box,light.weather);
  for(let i=0;i<10;i++){
    const x=138+25*i,y=29+i*13%23;
    shape(box,'#8185ac',[[x-30,73],[x,y],[x+40,73]]);
    line(x-10,y+13,x,y,'#ebddcf',2);
  }
  function peak(x,y,w){
    const paint=(color,...pts)=>shape(box,color,pts.map(([u,v])=>[x+u,y+v]));
    paint('#405682',[-w,58],[-16,24],[-12,21],[-4,7],[0,0],[6,5],[21,24],[26,25],[w,58]);
    paint('#729ac1',[0,0],[6,5],[21,24],[26,25],[w,58],[12,38],[9,41],[2,22],[-3,18]);
    paint('#acd9ed',[-17,30],[0,0],[15,18],[4,12],[4,18],[-3,10],[-5,21],[-8,19]);
    paint(night?'#c9efff':'#fff0c3',[0,0],[6,5],[21,24],[26,25],[32,33],[13,19],[8,13],[8,16],[1,7],[-4,9]);
    line(x-8,y+25,x-29,y+48,'#5f7fa5',2);
    line(x+9,y+24,x+22,y+39,'#9fb3c7',2);
  }
  peak(210,12,52);peak(325,6,56);peak(301,23,42);
  for(let x=154;x<384;x++){
    const y=57+7*sin(x*.05)+2*sin(x*.18);
    box(x,y,1,82-y,'#2f6684');
    if(x%3===0)box(x,y-3-x%6,1,10,'#2f6684');
  }
  for(let x=157;x<384;x+=19){
    box(x,65,5,20,pine);
    for(let i=1;i<=4;i++)box(x-6+i,65+i,17-2*i,1,pine);
  }
  box(157,64,227,3,ink);box(157,64,227,1,'#9be1e8');
  for(let x=169;x<384;x+=11){
    const y=81-round(8*sin(x*9));
    for(let j=0;j<4;j++)disc(x,y+j*5,j*2+1,'#133952',3);
  }
  // Lit windows on the long span, the green and copper signal flags.
  for(const x of [229,247,265]){
    box(x,57,17,7,ink);box(x+1,58,15,5,timber);
    for(let u=2;u<16;u+=4)box(x+u,58,2,3,gold);
  }
  box(277,53,3,7,ink);
  for(let j=0;j<6;j++)disc(278-j*5,51-j*2,2+j,'#f7f6ed81',2+j%3);
  for(const x of [213,296]){
    box(x,43,2,21,ink);box(x,43,1,15,ivory);
    shape(box,x===213?mint:'#ff9451',[[x+1,43],[x+12,46],[x+1,50]]);
  }
  weatherAir(box,light.weather,0,'bridge');
  if(!night&&late)box(0,0,384,91,'#b3495726');
}

function room(b,light){
  const {box,disc,line,board,glow,wash}=b;
  pass(b,light);
  // The mountain light comes through a deep, copper-framed window.
  for(let i=0;i<7;i++){
    const x=i*26;
    box(x,0,26,100,shadow);box(x+3,0,21,100,'#60333a');box(x+3,0,3,84,'#8f4534');
  }
  for(const x of [168,343,370]){
    box(x,0,14,93,ink);box(x+2,0,8,91,timber);box(x+3,0,2,91,wood);box(x+11,0,1,90,gold);
  }
  for(let i=0;i<7;i++)box(182,4*i,22-i*4,4,shadow);
  board(167,82,221,10);box(167,92,219,18,shadow);box(0,92,384,4,timber);
  board(-5,73,124,9);board(4,0,155,7);
  for(let x=351;x<387;x+=7){
    const y=35+9*sin(x);
    line(365,0,x,y,pine,3);
    for(let i=0;i<8;i++)disc(x+3*(i%2),y-i*5,4,i%2?jade:pine,3);
    disc(x+3,y-10,2,red);disc(x+2,y-11,1,gold);
  }
  // A copper pendant above the bread board.
  box(21,0,4,28,ink);box(22,0,1,24,wood);
  glow(23,46,50,'#ff94459a');
  disc(23,40,14,ink,18);disc(23,40,12,wood,17);disc(23,40,10,gold,15);
  disc(23,44,7,ivory,12);
  for(const y of [27,54]){box(8,y,31,5,shadow);box(10,y,26,2,wood);box(13,y,13,1,honey)}
  for(const x of [14,30])box(x,31,2,23,timber);
  glow(23,43,34,'#ffc75280');
  wash(0,100,384,80,'#783b34','#b2603d');
  for(let y=100;y<180;y+=21){
    box(0,y,384,2,shadow);box(0,y+2,384,1,'#e99e53');
    for(let i=0;i<25;i++)box((i*53+y)%384,y+6+i*7%15,i%23+2,1,i%2?timber:wood);
  }
}

function motherAndDaughter(b){
  const {box,disc,line,glow}=b;
  // Mara leans forward behind Nia, her braid over her left shoulder.
  disc(78,97,47,ink,36);disc(78,98,44,pine,35);disc(85,95,34,'#277765',31);
  line(62,67,79,84,ink,7);line(64,68,79,83,gold,4);
  line(82,84,99,68,ink,7);line(82,84,99,68,gold,4);
  disc(83,86,6,ink);disc(83,86,4,gold);disc(83,86,3,mint);
  for(let j=0;j<6;j++){
    const x=50-j%2*4,y=56+9*j;
    disc(x,y,10,ink,9);disc(x,y,8,amber,8);
    line(x-6,y-5,x+2,y-1,honey,5);box(x-5,y-3,5,2,ivory);
  }
  box(42,105,13,5,ink);box(44,106,10,2,mint);
  disc(59,24,19,ink);disc(59,24,16,amber);disc(56,20,12,honey);
  box(52,10,9,3,ivory);disc(84,42,34,ink,35);disc(84,42,31,amber,32);disc(84,34,30,honey,25);
  disc(93,49,23,warm,24);disc(95,49,21,skin,22);
  disc(69,46,6,warm,8);disc(70,45,5,skin,6);
  line(63,40,81,18,amber,9);line(62,37,81,16,honey,9);
  line(84,20,107,35,amber,5);line(84,17,108,32,honey,6);
  line(75,14,91,13,ivory,3);line(58,26,68,33,pine,6);line(58,26,68,33,jade,3);
  disc(71,31,5,pine);disc(71,31,3,mint);box(69,29,3,3,ivory);
  line(78,42,85,43,timber,2);line(102,46,108,49,timber,2);
  for(const [x,y] of [[81,49],[101,53]]){
    disc(x,y,3,ink,5);box(x-2,y-3,2,2,ivory);
    box(x-5,y+6,7,2,warm);
  }
  line(88,59,92,63,timber,2);line(92,63,98,62,timber,2);
  disc(66,57,4,pine);disc(66,57,2,mint,3);glow(66,57,10,'#7df9d782');

  // Nia has grown into a surveyor's coat, with the red ferry scarf.
  disc(144,108,43,ink,30);disc(146,109,42,pine,29);disc(149,105,38,jade,26);
  disc(148,97,32,ink,10);disc(149,97,29,red,7);
  line(130,96,108,109,ink,9);line(130,96,108,109,red,6);
  line(119,96,146,100,cord,2);
  disc(164,102,5,ink);disc(164,102,3,gold);
  // A high, loose ponytail and the same mint hair clasp.
  disc(118,50,14,ink,15);disc(118,50,12,amber,13);disc(115,47,9,gold,9);
  disc(111,67,11,ink,13);disc(111,67,9,amber,11);disc(107,62,5,gold,9);
  line(107,68,99,78,gold,3);line(112,53,118,54,ink,4);line(112,54,118,54,mint,2);
  disc(148,62,32,ink,33);disc(148,62,30,'#ab4830',31);disc(147,55,29,amber,25);
  disc(146,51,27,gold,20);disc(157,69,22,warm,23);disc(160,69,19,skin,21);
  disc(134,66,6,warm,7);disc(135,66,4,skin,5);
  line(129,60,152,41,'#bf5530',7);line(130,58,152,39,gold,7);
  line(151,42,173,60,amber,5);line(151,40,173,58,gold,5);
  line(133,39,145,35,honey,3);box(139,36,8,2,ivory);
  disc(125,53,5,pine);disc(125,53,3,mint);box(124,51,2,2,ivory);
  disc(133,74,2,mint,3);
  for(const [x,y] of [[150,69],[171,72]]){
    line(x-4,y-8,x+2,y-7,timber,2);
    disc(x,y,3,ink,5);box(x-1,y-4,2,2,'#fffde7');
    box(x-4,y+6,6,2,warm);
  }
  line(153,80,157,84,timber,2);line(157,84,163,83,timber,2);
  for(const x of [143,147,150])box(x,79-x%3,1,1,timber);
}

function chart(b){
  const {box,disc,line}=b;
  // Unrolled parchment, older and darker at both edges.
  for(let i=0;i<71;i++){
    const x=117-round(i*.82),w=192+round(i*1.52);
    box(x-4,110+i,w+10,1,shadow);
    box(x-1,106+i,w+2,1,timber);
    box(x,105+i,w,1,i<4||i>=66?'#da934f':paper);
    box(x+8,105+i,w-16,1,i===6||i===65?wood:i<3||i>67?'#efad56':ivory);
    if(i>5&&i<66){box(x+9,105+i,2,1,wood);box(x+w-11,105+i,2,1,wood)}
  }
  for(let i=0;i<125;i++)box(122+i*37%181,115+i*11%53,2+i%3,1,'#cb7f3939');
  for(let i=0;i<4;i++)line(146+i*43,108,121+i*56,174,'#cf7b3d46',2);
  for(const [x,y,w] of [[103,149,14],[99,152,23],[95,155,17],[96,158,30],[89,161,22],
    [278,157,11],[272,160,17],[268,163,9],[207,167,18],[229,167,26]]){
    box(x,y,w,1,'#cc8744');
  }
  for(let i=0;i<8;i++)box(310+i*2,120+3*i,2,1,timber);
  for(let i=0;i<4;i++)box(213+i*7,161,7,2,i%2?timber:gold);
  for(let i=0;i<13;i++){
    const x=160+11*i,y=118+round(3*sin(i*3));
    line(x-8,y+8,x,y,timber);line(x,y,x+8,y+8,timber);
  }
  for(const [x,y,h] of [[167,142,14],[188,143,25],[212,143,17],[249,141,25],[262,144,17],[279,142,21]]){
    shape(box,'#bb7448',[[x-h, y],[x,y-h],[x+h,y]]);
    shape(box,'#f1b967',[[x-h+2,y],[x,y-h+2],[x-3,y]]);
    line(x-h,y,x,y-h,timber,2);line(x,y-h,x+h,y,timber,2);
    line(x-4,y-h+6,x,y-h+2,ivory,2);line(x,y-h+2,x+5,y-h+7,ivory,2);
    for(let i=0;i<3;i++)line(x+2,y-h/2+i*4,x+3+i*3,y-h/2+i*4,wood);
  }
  // A glacial lake, the course of the river, and the little house on the quay.
  disc(239,144,17,sea,6);disc(235,145,12,'#62bfb2',4);
  for(let i=0;i<107;i++){
    const y=147+i/6+4*sin(i*.128);
    box(244-i,y,2,4,sea);box(244-i,y,1,2,'#6ec8bd');
  }
  for(const x of [166,171,175,203,212,258,264,269,289,294,300,307]){
    const y=148+6*sin(x*.44);
    line(x,y,x,y+5,pine);line(x-2,y+3,x,y,pine,2);line(x+2,y+3,x,y,pine,2);
  }
  box(138,148,15,12,timber);box(140,149,11,10,paper);box(143,152,4,7,timber);
  shape(box,red,[[133,150],[145,138],[157,150]]);
  for(const [x,y] of [[156,148],[162,151],[168,154],[175,154],[182,152],[188,148],[195,146],[202,145],[207,142],[212,138],[219,134],[225,133],[231,130]]){
    box(x,y,4,2,red);
  }
  line(234,129,234,115,timber,2);line(236,115,242,118,red,2);line(236,119,242,118,red,2);
  const x=308,y=151;
  disc(x,y,14,timber);disc(x,y,12,gold);disc(x,y,10,pine);disc(x,y,8,'#29636a');
  for(const i of [-1,1]){
    shape(box,i===1?cord:ivory,[[x-3,y-2],[x+3,y+2],[x+6*i,y-10*i]]);
    line(x-4*i,y-2*i,x-8*i,y-4*i,ivory);
  }
  disc(x,y,2,gold);
}

function arms(b,choice){
  const {box,disc,line}=b;
  // The shared red cord or the sighting card takes the place of the pencil.
  for(const [x,y,u,v,k,w] of [[52,83,72,116,pine,24],[72,116,124,105,pine,21],
    [128,101,145,123,jade,19],[145,123,195,109,jade,17]]){
    for(const [size,color] of [[w+4,ink],[w,k],[w-8,k===pine?'#277765':'#46b698']]){
      const n=Math.max(Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=n;i++)disc(x+i*(u-x)/n,y+i*(v-y)/n,Math.floor(size/2),color);
    }
  }
  for(const [x,y] of [[71,115],[143,118]]){
    line(x-5,y+2,x+4,y+8,pine,2);
    line(x+1,y+3,x+6,y+5,pine,2);
    line(x+12,y-7,x+30,y-12,'#78dfb589',2);
  }
  for(const x of [118,190]){
    line(x-4,98,x+2,115,ink,5);line(x-3,99,x+3,114,gold,3);
    disc(x+14,106,11,ink,8);disc(x+15,106,9,warm,6);disc(x+16,104,8,skin,5);
  }
  if(choice==='rescue'){
    for(let i=0;i<74;i++){
      const x=132+i,y=103+17*sin(i*Math.PI/73);
      box(x,y,2,6,timber);box(x,y,2,4,red);box(x,y,1,2,cord);
    }
    for(const x of [136,164,199]){
      const y=105+17*sin((x-132)*Math.PI/73);
      disc(x,y,5,timber);disc(x,y,4,red);line(x-2,y-2,x+2,y+1,cord,2);
    }
  }else if(choice==='survey'){
    // Two slits in a folded sighting card, held up to both landmarks.
    const x=206,y=76;
    box(x,y,60,28,ink);box(x+2,y+2,56,24,paper);box(x+30,y+2,28,24,'#da914d');
    for(const u of [x+10,x+40]){
      box(u,y+5,9,17,timber);box(u+1,y+6,7,15,pine);box(u+2,y+7,3,8,'#72b9c9');
    }
    line(225,88,244,88,timber,2);line(235,79,235,98,timber);
  }else{
    line(185,81,228,129,ink,6);line(186,82,228,128,gold,4);
    line(185,81,190,87,red,5);line(229,129,232,132,timber,2);
  }
  for(const x of [133,205]){
    disc(x,103,5,warm,6);disc(x+1,102,5,skin,5);box(x+1,100,5,2,paper);
    line(x+1,107,x+4,107,warm);
  }
}

function tea(b,f){
  const {box,line,disc,glow}=b;
  if(f.crossing==='orin'){
    box(8,124,52,46,ink);box(10,123,48,45,timber);box(13,124,42,41,paper);
    for(let i=0;i<5;i++){
      const y=128+i*8;
      box(23,y,16+i*3%12,2,wood);line(16,y,18,y+2,pine);line(18,y+2,22,y-3,pine);
    }
  }else if(f.bank==='eddies'){
    // A bark boat from the willow pool keeps the first lessons nearby.
    disc(36,155,29,shadow,6);box(35,117,3,32,ink);
    shape(box,ivory,[[34,120],[34,143],[13,143]]);
    shape(box,mint,[[39,127],[39,143],[55,143]]);
    shape(box,ink,[[8,144],[64,144],[53,157],[20,157]]);
    shape(box,wood,[[13,146],[60,146],[52,154],[21,154]]);
    line(13,146,59,146,gold,2);box(38,117,10,5,red);
  }else{
    disc(37,151,31,ink,11);disc(37,150,29,sea,10);disc(37,149,25,'#81bcba',8);
    for(const x of [27,45]){disc(x,144,14,timber,10);disc(x,141,12,wood,9);disc(x,139,11,gold,7);
      for(let i=-6;i<7;i+=6)line(x-3+i,133,x+i,139,ivory,2)}
  }
  if(f.crossing==='tess'){
    line(366,2,366,58,timber,3);line(367,0,367,58,red);
    disc(367,58,4,gold);disc(367,68,9,ink,11);disc(367,68,7,gold,10);
    box(356,75,22,4,timber);box(357,75,20,2,honey);disc(367,80,3,wood);
    line(363,63,363,70,ivory,2);glow(367,70,15,'#ffb24365');
  }
  disc(340,121,25,shadow,6);disc(355,107,11,ink);disc(355,107,9,gold);disc(355,107,6,timber);
  box(317,92,34,29,ink);box(319,93,30,26,pine);box(321,94,25,24,sea);
  box(319,110,30,4,mint);box(325,101,4,15,'#ffedaa51');box(320,116,28,2,gold);
  disc(334,92,17,ink,6);disc(334,92,15,ivory,4);disc(334,93,14,timber,3);
  for(let i=0;i<24;i++)box(329+3*sin(i*.34),87-i,3,2,'#fff3bd61');
}
export function kitchen(b,s,light={}){
  const f=s?.life?.family||{};
  room(b,light);
  motherAndDaughter(b);
  chart(b);
  tea(b,f);
  arms(b,f.atlas);
  b.glow(196,121,78,'#ffde7319');
}
