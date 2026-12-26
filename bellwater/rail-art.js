// The last journey. Each stop has a distant ridge and a nearer, moving bank.
// Cache those two panoramas. The engine, valve gear, river and sky run live.
import {brushes,ink,shadow,timber,wood,gold,ivory,mint,sea} from './craft-art.js';

const {sin,cos,round,floor,PI}=Math;
const names=['Bellwater','Locks','Orchard','Ridge','Reedbank'];
const hues=[
  ['#55bad6','#fff3b6','#90adad','#53858b','#255d64','#185052'],
  ['#53b3e5','#fff1af','#85acc5','#48849c','#32656f','#174554'],
  ['#6dc9d4','#ffe188','#9daba0','#5b8b80','#40665b','#203e42'],
  ['#997fb4','#ffbf77','#b47a85','#865a76','#4a4767','#272f46'],
  ['#513c83','#ff9655','#ac5b72','#643e67','#35345d','#1b2747']
];
const lime=['#133a43','#2e6b50','#74a849','#c1d35a'];
const red=['#58293f','#a5383e','#e75c37','#ffae45'];
const copper='#e78446',flax='#ffd080',teal='#148581',aqua='#54c9ba',ruby='#be3e35';
const cache=new WeakMap();
function layer(){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=180;
  return canvas;
}
function landscape(stop){
  const back=layer(),bank=layer(),colors=hues[stop];
  let seed=9431+stop;
  const dice=n=>floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  const far=brushes(back);
  for(let j=0;j<3;j++){
    for(let x=0;x<384;x++){
      const u=2*PI*x/384;
      const h=sin(u*3+j*2.2+stop)*8+cos(u*5+j*2)*5+cos(u*13+j*4)*2;
      const y=66+13*j+h-(stop===3?11:0)+dice(3);
      far.box(x,y,1,100,colors[2+j]);
      if(stop===3&&j===0&&y<48)far.box(x,y,1,49-y+dice(4),'#ffcfb2');
      if(j&&dice(4)===0)far.box(x,y-1-dice(4),1,6,colors[2+j]);
    }
  }
  const {box,line,disc,wash,glow,cog}=brushes(bank);
  function field(y,depth,k){
    box(0,y,384,depth,k);
    for(let i=0;i<300;i++)box(dice(384),y+dice(depth),2+dice(10),1,i%2?'#fffeb233':'#182c3a22');
  }
  function tree(x,y,h,p=lime){
    box(x-2,y-h,5,h,ink);box(x,y-h+1,2,h-1,timber);
    for(const d of [-1,1])line(x,y-h+8,x+d*6,y-h+3,timber,2);
    for(const d of [-1,1,0]){
      const u=x+d*7,v=y-h+(d?3:-4);
      disc(u,v,10,p[0],9);disc(u,v-2,9,p[1],8);
      for(let i=0;i<80;i++){
        const a=dice(14)-7,b=dice(9)-8;
        box(u+a,v+b,1+dice(4),1+dice(2),p[b< -5?2+dice(2):1+dice(2)]);
      }
    }
  }
  function pine(x,y,h){
    box(x-1,y-h,3,h,ink);
    for(let i=2;i<5;i++){
      const v=y-h+(i-2)*h/5;
      for(let j=0;j<i*3;j++){
        const w=round(j*.65);
        box(x-w,v+j,w*2+1,1,colors[5]);box(x-w,v+j,w,1,colors[4]);
      }
    }
  }
  function home(x,y,w,h,green=false){
    const a=y-h,b=round(w/2);
    box(x-b-1,a,w+2,h+1,ink);box(x-b,a+1,w,h-1,timber);
    box(x-b+2,a+2,w-5,h-6,stop===4?wood:flax);
    for(let j=4;j<w-4;j+=8){
      box(x-b+j,a+5,6,h-10,ink);
      box(x-b+j+1,a+6,4,h-12,stop===4?gold:sea);
      box(x-b+j+3,a+7,1,h-13,timber);
      if(stop===4)glow(x-b+j+2,a+9,9,'#ffbb4647');
    }
    box(x+4,a-b,5,b,ink);box(x+5,a-b+1,3,b,timber);
    for(let j=0;j<=b+3;j++){
      const v=a-round((b+3-j)*.78);
      box(x-j-1,v,j*2+3,2,ink);box(x-j,v,j*2+1,1,green?teal:ruby);
      box(x,v,j+1,1,green?aqua:copper);
      if(j%5===2)box(x-j,v,j*2+1,1,green?sea:timber);
    }
    box(x-b-3,a+1,w+6,2,ink);box(x-b-3,a,w+6,1,flax);
  }
  function tower(x,y){
    box(x-7,y,15,31,ink);box(x-5,y,11,31,timber);box(x-4,y+2,9,19,shadow);
    box(x,y-16,1,18,ink);box(x+1,y-15,10,4,flax);
    for(let j=0;j<=9;j++){
      box(x-j-1,y+j-8,j*2+3,2,ink);box(x-j,y+j-8,j*2+1,1,ruby);
      box(x,y+j-8,j,1,copper);
    }
    disc(x,y+8,3,gold);box(x-3,y+8,7,4,gold);box(x-4,y+11,9,2,ivory);
    disc(x,y+14,1,flax);glow(x,y+10,14,'#ffcb6154');
  }
  if(stop===0||stop===4){
    for(let x=0;x<=384;x+=16)tree(x,104,13+dice(10),dice(4)?lime:red);
    for(let x=16;x<379;x+=26)home(x,106,19+dice(8),18+dice(9),dice(2));
    for(let x=8;x<384;x+=9)box(x,101,2,16,ink);
    box(0,100,384,4,timber);box(0,100,384,1,flax);
    if(stop===0){
      home(36,105,49,29,true);
      for(const [x,y] of [[109,61],[136,55],[162,64]])tower(x,y);
      tree(355,106,34,red);tree(374,108,22);
    }else{
      for(let i=1;i<=3;i++){
        box(0,70+9*i,117-i*22,26,ink);box(0,72+9*i,115-i*22,21,timber);
      }
      home(37,79,36,20,true);
      for(const x of [117,155]){box(x,54,5,53,ink);box(x,54,2,53,wood)}
      box(112,51,53,6,ink);box(112,52,53,2,copper);
      for(const x of [128,148]){cog(x,57,6,0);box(x,61,1,35,ink)}
      box(122,69,14,11,timber);box(123,70,12,7,wood);box(141,81,14,11,wood);
      home(138,58,22,17);tower(356,60);
    }
    field(107,40,stop===4?'#604d79':sea);
  }
  if(stop===1){
    for(let x=5;x<386;x+=17)tree(x,103,11+dice(11));
    field(107,43,sea);
    for(let x=0;x<=384;x+=48){
      box(x,73,48,45,colors[5]);disc(x+24,100,16,ink);
      box(x+8,100,33,18,ink);
      disc(x+24,100,13,sea);box(x+11,100,27,26,sea);
      for(let i=0;i<14;i++)box(x+12+dice(25),96+dice(18),1,5+dice(12),i%2?aqua:mint);
      for(let i=0;i<8;i++)disc(x+11+dice(26),115+dice(3),3,'#b7ffd9a8',2);
      box(x,77,48,4,'#b19e81');box(x,72,48,3,ink);
      for(let j=0;j<48;j+=8)box(x+j,67,2,6,timber);
      box(x,66,48,2,wood);
    }
    for(const x of [24,165,362]){
      box(x-6,57,12,23,timber);cog(x,63,8,.4);
    }
  }
  if(stop===2){
    for(let i=0;i<4;i++){
      const y=83+i*14;
      field(y,15,i%2?'#91ad48':'#689441');
      box(0,y,384,3,wood);box(0,y+3,384,2,shadow);
      for(let x=12+i%2*17;x<379;x+=39){
        tree(x,y,9+dice(7),i===1?red:lime);
        for(let j=0;j<7;j++)disc(x+dice(22)-11,y-9-dice(9),1,i===1?ivory:copper);
      }
    }
    home(145,86,34,22,true);home(182,93,29,24);home(32,104,39,25);
  }
  if(stop===3){
    for(let x=0;x<392;x+=6)pine(x,126,14+dice(12));
    field(120,40,colors[5]);
    for(let i=0;i<6;i++){
      const y=93+8*i;
      for(const x of [0,384])disc(x,y,55+i*8,colors[5],11);
    }
    for(const x of [12,29,56,76,319,334,372])pine(x,113,30+dice(29));
    home(30,91,29,20,true);home(62,92,25,16);
    box(349,47,3,54,ink);box(352,47,19,7,ruby);box(352,48,17,2,gold);
  }
  return {back,bank,stop};
}

function wheels(b,x,y,r,a){
  const {disc,line}=b;
  disc(x,y,r,ink);disc(x,y,r-2,copper);disc(x,y,r-3,timber);
  for(let j=0;j<4;j++){
    const u=a+j*PI/2;
    line(x,y,x+cos(u)*(r-3),y+sin(u)*(r-3),gold);
  }
  disc(x,y,2,ink);disc(x,y,1,ivory);
}
function train(b,s,t,riding){
  const {box,disc,line,glow,c}=b;
  const people=s.car==='people',choose=!s.car,a=riding?t*8:0;
  box(52,116,265,5,ink);
  box(217,119,97,6,ink);
  for(const x of [61,165]){
    box(x,120,35,9,ink);box(x+1,121,33,2,'#465067');box(x+8,126,19,2,timber);
    box(x+7,124,21,1,wood);
  }
  for(const x of [68,88,172,192,222,306])wheels(b,x,130,7,a);
  for(const x of [242,264,286])wheels(b,x,126,11,a);
  const dx=cos(a)*5,dy=sin(a)*5;
  box(240+dx,124+dy,49,5,ink);box(240+dx,125+dy,49,2,flax);
  line(286+dx,126+dy,310,123,ivory,2);
  c.save();
  if(riding)c.translate(0,round(sin(a*2)*.55));
  // Passenger coach or open flatbed. Each bay carries one load.
  if(choose||people){
    c.save();
    if(choose){c.beginPath();c.rect(47,70,83,46);c.clip()}
    box(55,84,149,35,ink);box(57,85,145,30,teal);
    box(60,87,140,3,aqua);box(57,110,145,2,ivory);
    box(51,81,157,6,ink);box(55,81,148,2,gold);box(53,84,152,1,timber);
    for(let i=0;i<4;i++){
      const x=81+i*32,occupied=choose||i<s.load;
      box(x-14,89,27,20,ink);box(x-12,91,23,15,occupied?flax:'#225160');
      box(x-11,92,21,2,occupied?ivory:'#448384');box(x-14,107,28,1,gold);
      if(occupied){
        disc(x,106,6,[ruby,teal,timber,shadow][i],5);
        disc(x,98,5,ink);disc(x,98,4,[gold,copper,ivory,timber][i]);
        box(x-1,97,5,5,'#f8a66d');box(x+2,98,1,2,ink);
        if(i===2)box(x-7,95,13,2,ruby);
        box(x-11,106,22,4,teal);box(x-14,107,28,1,gold);box(x-11,110,22,2,ivory);
      }
    }
    c.restore();
  }
  if(!people){
    c.save();
    if(choose){c.beginPath();c.rect(130,70,80,46);c.clip()}
    for(let i=0;i<4;i++){
      const x=65+i*33;
      if(choose||i<s.load){
        box(x,88,31,29,ink);box(x+2,90,27,25,timber);
        for(let j=0;j<5;j++)box(x+2,90+5*j,27,4,wood);
        line(x+3,92,x+25,113,ink,3);line(x+3,92,x+25,113,flax,2);
        line(x+26,92,x+4,113,flax,2);
        for(const u of [x+3,x+26])box(u,90,2,25,copper);
        box(x+2,89,26,2,gold);
      }
      box(x-2,103,3,14,ink);box(x-2,102,3,2,flax);
    }
    box(55,108,150,11,ink);box(57,110,146,6,timber);box(57,110,146,2,wood);
    for(let i=0;i<9;i++)box(60+i*17,111,2,3,gold);
    c.restore();
  }
  for(const x of [53,211]){box(x,113,145-(x===211?40:0),8,ink);box(x+2,114,x===211?101:141,3,ruby)}
  // Riveted boiler, glazed cab, brass bell and the lantern on the pilot.
  box(218,78,37,36,ink);box(220,80,33,33,teal);box(222,82,28,22,timber);
  box(225,84,22,18,flax);box(225,84,22,3,ivory);
  disc(236,93,4,timber);box(235,92,5,5,copper);box(238,93,1,2,ink);
  box(231,90,11,2,ink);box(232,88,7,3,ink);box(230,97,12,5,teal);
  box(213,75,46,6,ink);box(215,75,42,2,gold);box(215,78,42,1,wood);
  box(221,107,30,2,gold);
  box(284,68,11,29,ink);box(286,72,7,20,timber);
  box(287,71,2,18,copper);box(281,67,17,7,ink);box(282,68,15,2,flax);
  disc(266,86,7,ink);disc(266,86,5,gold);box(260,83,13,2,copper);
  box(250,87,53,28,ink);disc(302,100,13,ink);disc(302,100,10,copper);
  box(253,89,48,23,teal);box(253,91,48,4,aqua);box(253,106,48,6,'#15445a');
  for(const x of [254,273,294]){
    box(x,87,5,26,ink);box(x+1,88,3,24,wood);box(x+1,91,3,6,flax);
  }
  box(255,103,50,1,gold);
  for(let i=0;i<6;i++)box(258+7*i,109,1,1,flax);
  disc(308,99,8,ink);disc(308,99,6,gold);disc(308,99,4,ivory);glow(311,99,21,'#ffdc798e');
  for(let i=0;i<12;i++)box(313,119+i,3+i,1,i%3?ruby:ink);
  box(312,130,16,3,ink);box(311,129,14,1,gold);
  disc(55,110,3,ink);disc(55,110,2,gold);glow(55,110,8,'#ffde788a');
  c.restore();
}
function badges(b,s,t){
  const {box,line,disc,label,glow}=b;
  box(0,0,384,28,'#142238f5');box(0,27,384,1,'#d09458');
  box(41,20,300,2,'#425371');box(41,20,s.stop*75,2,mint);
  for(let i=0;i<5;i++){
    const x=41+i*75,now=i===s.stop;
    const k=now?gold:i<s.stop?mint:'#c6cada';
    label(x,9,names[i],k,12);disc(x,21,now?6:4,ink);
    if(now)glow(x,21,12,'#ffc14d88');
    disc(x,21,now?4:3,k);disc(x,21,now?2:1,now?ivory:ink);
  }
  if(s.phase==='ride'){
    const x=41+75*(Math.max(0,s.stop-1)+(t*.68)%1);
    disc(x,21,3,ink);disc(x,21,2,ivory);
  }
  box(0,154,384,26,'#152539f8');box(0,154,384,1,wood);
  if(!s.car){
    label(192,168,'Passenger coach     ·     Freight wagon',ivory,13);return;
  }
  label(52,168,(s.car==='people'?'Seats':'Cargo')+'  '+s.load+' / 4',ivory,13);
  for(let j=0;j<4;j++){
    const x=106+22*j,full=s.load>j;
    box(x,161,18,13,full?mint:'#74889f');box(x+1,162,16,11,full?teal:ink);
    if(full){
      line(x+4,166,x+7,169,mint,2);
      line(x+7,169,x+12,164,mint,2);
    }
  }
  box(216,159,1,17,'#8b886e');
  const k=s.mail?gold:'#8292a4';
  disc(249,166,7,k);disc(249,166,5,ink);
  box(239,164,21,11,k);box(240,165,19,9,s.mail?timber:ink);
  box(240,165,19,4,s.mail?wood:'#435773');box(248,168,3,4,k);
  label(318,168,s.mail?'Ina’s mail':'No mail',s.mail?ivory:'#a7bac9',12);
}
function scroll(c,layer,dx){
  const x=-round(dx%384);
  c.drawImage(layer,x,0);
  if(x)c.drawImage(layer,x+384,0);
}
export function paint(canvas,s,ctx,t=0){
  let layers=cache.get(canvas);
  if(!layers||s.stop!==layers.stop){
    layers=landscape(s.stop);cache.set(canvas,layers);
  }
  const b=brushes(canvas),{box,line,disc,wash,c,glow,cog}=b;
  const moving=s.phase==='ride',u=moving?t:0;
  const colors=hues[s.stop];
  c.save();
  wash(0,22,384,88,colors[0],colors[1]);
  const sunX=[201,133,207,91,193][s.stop],sunY=[53,49,55,54,62][s.stop];
  glow(sunX,sunY,43,'#ffe09abb');disc(sunX,sunY,13,ivory);
  for(let i=0;i<14;i++){
    const x=402-(i*113+t*2+u*4)%460,y=31+(i*41)%37;
    const color=s.stop===4?'#ffe0c098':'#fff8db70';
    box(x,y,41,1,color);box(x+15,y-2,32,2,color);
    box(x+21,y-3,16,1,color);
  }
  scroll(c,layers.back,u*7);
  for(let i=0;i<4;i++){
    const x=40+(t*8+i*12+u*8)%331,y=45+cos(i+t*.7)*5,dy=2*sin(i+t*3);
    line(x-3,y+dy,x,y+1,ink);line(x,y+1,x+3,y+dy,ink);
  }
  scroll(c,layers.bank,u*31);
  if(s.stop===0){
    const x=(27-round(u*31)%384+384)%384;
    for(const dx of [0,-384])if(x+dx<408&&x+dx>-24)cog(x+dx,102,16,t*.62);
  }
  if([0,1,4].includes(s.stop)){
    for(let i=0;i<90;i++){
      const x=i*139%384+sin(i+t)*2,y=115+i*7%21;
      if(sin(i+2*t)>.18)box(x,y,i%6+1,1,i%3?mint:gold);
    }
  }
  // A truss bridge rolls past beneath the wheels.
  box(0,137,384,7,ink);box(0,137,384,1,ivory);box(0,139,384,2,'#8d8881');
  for(let i=-(round(u*64)%48)-48;i<384;i+=48){
    for(let j=0;j<4;j++)box(i+j*12,141,9,4,timber);
    box(i,145,48,2,wood);box(i,147,48,2,ink);
    for(const v of [0,24]){
      line(i+v,149,i+v+12,156,ink,4);line(i+v,149,i+v+12,156,timber,2);
      line(i+v+20,149,i+v+11,156,ink,4);line(i+v+20,149,i+v+11,156,wood,2);
    }
  }
  // Steam fades as it drifts. Safely freeze it in place for reduced motion.
  for(let j=0;j<16;j++){
    const f=(t*.47+j/16)%1,r=round(2+f*10);
    const x=290-f*(moving?105:51)+2*sin(t+j),y=66-26*Math.sqrt(f)+2*cos(t+j);
    c.globalAlpha=.65*(1-f);
    disc(x,y+2,r,'#e4c9ad',r-1);disc(x,y,r,'#fffada',r-1);
  }
  c.globalAlpha=1;
  train(b,s,t,moving);
  for(let i=-(round(u*91)%72);i<384;i+=72){
    for(let j=0;j<17;j++){
      const x=i+j*2,y=151+3*sin(i+j*11);
      box(x,y,4,10,'#153f42');box(x,y,2,3,j%3?'#4e8754':'#9fb14c');
      if(j===3||j===6)box(x,y-2,2,2,gold);
    }
  }
  badges(b,s,t);
  c.restore();
}
