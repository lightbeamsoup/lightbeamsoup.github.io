// The last watch. Look back down the mountain from the signal hut.
// The last page has not been signed yet, so there is no station dedication here.
import {brushes,ink,wood,shadow,timber,ivory,mint,gold} from './craft-art.js';

const frost='#d4ecff',plum='#683442',pine='#194158',red='#c7493e',teal='#329293',golden='#f6883e';
const {sin,round}=Math;
const uniforms={
  Jo:['#793a39','#dc8539','#ffba7b','scarf'],
  Vela:['#f6dfb3','#4c66a8','#d27d5c','scarf'],
  Ida:['#5a3145','#ab5074','#945338','cap'],
  Brin:['#613637','#be5e36','#aa5b39','goggles'],
  Iven:['#dbb46e','#5568a7','#f1b57b','scarf'],
  Nell:['#692c38',teal,'#f1a674','bun'],
  Ren:['#412847','#267385','#e39066','cap'],
  Toma:['#7d3836','#b66339','#ffc18c','goggles'],
  Linn:['#35283f','#854e82','#b97447','bun'],
  escort:['#312a43',pine,'#d28a50','cap'],
  operator:['#b4b2b3','#a6443f','#ec9e6a','cap']
};

// A cached still. Distant lights echo the warm windows of the return car.
export function watchPlatform(canvas){
  const {wash,box,line,disc,glow,board}=brushes(canvas);
  wash(0,0,384,91,'#16204e','#dd7e8c');
  for(let i=1;i<77;i++)box(i*97%384,i*i*13%65,1,1,'#fff0ccaf');
  glow(107,30,45,'#ffce9b92');disc(107,30,16,ivory);disc(101,32,3,'#fbe8af',2);
  for(let j=0;j<14;j++){
    const x=(j*47)%300,y=18+(j*j*13)%37;
    box(x,y,22,2,'#ffc19d30');box(x+8,y-2,11,3,'#ffc19d48');
  }
  for(let layer=0;layer<3;layer++){
    for(let x=0;x<310;x++){
      const ridge=layer*19+52+sin((x+30*layer)*.053)*10+sin((x+18*layer)*.129)*3;
      const y=round(ridge+sin(x*.93)+sin(x*.39)*2);
      box(x,y,1,130-y,['#775782','#43416a','#292e50'][layer]);
      if(!layer)box(x,y,1,Math.max(0,(53-y)*.68),'#ffceb1');
    }
  }
  for(let i=0;i<87;i++)box(i*117%257,76-(i*i%15),1,1,i%3?gold:'#f29b6f');
  // The watchtower above the carriage roofs.
  for(const [x,y] of [[40,42],[192,48]]){
    box(x-14,y,29,38,ink);box(x-11,y,22,37,'#523b59');
    disc(x,y-2,14,ink,16);disc(x,y-3,12,teal,14);disc(x-1,y-3,8,pine,14);
    box(x-13,y,27,15,ink);box(x-11,y,23,14,'#523b59');
    for(let i=-1;i<2;i++){
      box(x+i*7-2,y+4,5,10,plum);box(x+i*7-1,y+5,3,8,i?gold:ivory);
      box(x+i*7-2,y+9,5,1,plum);
    }
    for(let k=0;k<3;k++)box(x-13,y-4*k,27,1,'#829baa');
    box(x-17,y-2,35,5,ink);box(x-16,y-2,33,1,frost);
    line(x,y-17,x,y-27,ink,2);disc(x,y-26,2,ivory);glow(x,y-26,9,'#fca650b0');
    box(x+2,y-24,13,5,red);box(x+2,y-24,9,1,gold);
    if(x===40){
      disc(x,y+21,10,ink);disc(x,y+21,8,gold);disc(x,y+21,7,ivory);
      line(x,y+21,x-4,y+17,shadow);line(x,y+21,x+4,y+21,shadow);disc(x,y+21,1,shadow);
    }
    glow(x,y+9,18,'#ffaa5466');
  }
  // Signal insulators and lines cross the sky.
  for(const x of [9,148,268]){
    box(x-1,37,3,65,ink);box(x,38,1,62,plum);box(x-8,39,17,2,ink);
    for(const k of [-6,5]){box(x+k,34,3,5,ink);box(x+k,34,3,1,frost)}
    if(x>9){
      const span=x===148?139:120;
      for(const k of [-6,5])for(let j=0;j<span;j++){
        const f=j/span;
        box(x+k-j,36+49*f*(1-f),1,1,k===5?ink:'#2d1a3b');
      }
    }
  }
  // Railway carriage, with six windows and a double door.
  wash(0,79,384,48,pine,'#091631');
  box(0,75,217,63,ink);box(0,76,214,55,'#2b554e');
  box(0,79,212,51,teal);box(0,87,213,4,'#183550');
  box(0,73,211,4,frost);box(0,77,216,4,pine);box(0,81,220,3,ink);box(0,84,218,1,gold);
  for(let x=4;x<180;x+=29){
    box(x,88,28,44,pine);box(x+1,90,26,25,ink);
    box(x+2,91,24,21,'#512d42');box(x+3,91,22,3,timber);
    box(x+4,119,20,8,'#1c4e50');box(x+5,120,17,7,'#2a6d65');
    box(x,113,28,2,gold);
  }
  for(const x of [22,78,105,167]){box(x-1,135,2,9,pine);box(x,136,1,3,teal)}
  box(0,129,210,1,gold);box(0,133,216,2,'#65707a');
  box(181,87,31,48,ink);box(183,89,27,43,timber);wash(184,90,25,37,'#ffd57b',plum);
  box(184,99,25,2,wood);box(186,91,1,36,gold);
  for(const x of [29,142]){
    disc(x,136,9,ink);disc(x,136,6,'#526a74');disc(x,136,4,ink);disc(x,136,2,wood);
  }
  box(0,145,254,3,ink);box(0,145,253,1,frost);box(0,148,384,32,ink);
  for(let j=0;j<6;j++){
    const y=147+6*j;
    box(0,y,384,5,j%2?'#6a494e':'#774f50');box(0,y,384,1,'#a26451');
    for(let k=0;k<6;k++){
      const x=(j*23+k*79)%384;box(x,y,2,5,shadow);box(x+3,y+2,2,1,wood);
    }
    box(5+j*6,y,26,1,frost);box(48+j*11,y,36,2,'#8ca1b7');
  }
  for(let j=0;j<4;j++)board(181-j,128+5*j,32+j*2,6);
  // The clerk's post, bell and the last coat hook.
  box(265,43,119,113,ink);
  for(let i=0;i<12;i++){
    const x=269+i*10;
    box(x,48,9,104,i%2?'#744140':'#68353b');box(x,49,1,100,'#915143');
  }
  for(let j=0;j<9;j++){
    box(255+5*j,38-4*j,136,7,ink);box(257+5*j,38-4*j,132,4,pine);box(257+5*j,38-4*j,132,1,teal);
    box(256+5*j,36-4*j,12,3,frost);
    for(let i=0;i<4;i++)box(280+5*j+31*i,38-4*j,1,3,'#15364a');
  }
  board(253,45,140,6);
  box(289,60,61,65,ink);wash(292,63,55,58,'#542640','#ffb34e');
  for(const x of [299,319,340])box(x,63,2,56,timber);
  box(292,82,55,2,timber);box(292,70,55,1,timber);
  glow(320,102,50,'#ffac4e88');
  board(355,66,25,6);line(367,68,367,79,ink,2);line(367,79,370,79,gold,2);box(370,77,2,3,gold);
  for(const x of [267,373]){
    box(x-4,50,9,9,ink);box(x-3,51,7,6,gold);box(x-1,51,2,6,ivory);
    glow(x,54,18,'#ffc06799');
  }
  box(276,26,87,15,ink);box(277,27,85,13,wood);box(278,28,83,11,pine);
  // A signal mast for the return readback.
  box(247,39,5,109,ink);box(248,42,2,103,'#836486');
  box(242,42,15,33,ink);box(243,43,13,31,'#465265');
  disc(249,44,7,ink);disc(249,44,4,wood);
  for(const y of [52,66])disc(249,y,7,ink);
}

function uniform(b,x,y,name,flip=false){
  const {box,disc,line,c}=b;
  const [hair,coat,skin,hat]=uniforms[name]||uniforms.operator;
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);
  disc(0,0,10,ink,2);box(-5,-10,4,10,ink);box(2,-10,4,10,ink);
  box(-7,-21,15,15,ink);box(-6,-20,13,12,coat);box(-6,-11,13,2,timber);
  box(1,-18,1,8,gold);box(2,-17,1,1,ivory);box(2,-14,1,1,ivory);
  box(-8,-33,16,14,ink);box(-7,-32,14,12,skin);box(4,-27,2,3,ink);
  box(-7,-34,15,6,hair);box(-7,-30,4,8,hair);box(-5,-33,6,1,'#ffffff59');
  box(5,-23,2,1,'#bd6341');box(-2,-27,3,2,'#ffffff26');
  if(hat==='bun')disc(-7,-33,5,hair);
  if(hat==='scarf'||hat==='bun'){line(-6,-20,-11,-13,teal,3);box(-7,-21,16,3,mint)}
  if(hat==='cap'){box(-9,-36,17,5,ink);box(-8,-36,15,4,coat);box(-9,-33,20,2,gold)}
  if(hat==='goggles')for(const u of [-2,5]){
    disc(u,-31,4,ink);disc(u,-31,3,gold);disc(u,-31,2,pine);box(u,-32,1,1,mint);
  }
  box(-8,-18,5,9,ink);box(-7,-17,4,7,coat);box(-6,-11,3,3,skin);
  c.restore();
}

function passengers(b,t){
  const {box,line,disc,glow}=b;
  // A lit reading lamp and a V in the brass plate both mark a name checked.
  for(let i=0;i<12;i++){
    const x=12+29*Math.floor(i/2)+11*(i%2),y=102+i%2;
    const counted=i<t.count,hat=[red,teal,golden,'#aa6090'][i%4];
    if(counted){box(x-5,92,10,20,'#ffad5f');glow(x,98,12,'#fff5a066')}
    box(x-5,106,10,6,ink);box(x-4,107,8,5,hat);
    box(x-5,y-5,10,10,ink);box(x-4,y-4,8,8,[ivory,'#f19a6e','#b86b4d'][i%3]);
    box(x-4,y-5,8,2,hat);box(x-5,y-4,10,2,hat);box(x+(i%2?-3:2),y,1,2,ink);
    disc(x,123,4,ink);
    if(counted){line(x-2,123,x,125,mint);line(x,125,x+2,121,mint);box(x,94,2,1,ivory)}
    else box(x-1,123,3,1,'#a67663');
  }
}
function family(b,x,y){
  const {box,disc}=b;
  disc(x,y,13,ink,2);
  for(const [u,h,coat] of [[-6,23,red],[5,17,teal]]){
    box(x+u-3,y-5,6,5,ink);box(x+u-5,y-h+7,10,h-10,ink);box(x+u-4,y-h+8,8,h-12,coat);
    box(x+u-5,y-h-1,10,10,ink);box(x+u-4,y-h,8,8,'#ffbe75');
    box(x+u-5,y-h-2,10,5,shadow);box(x+u-4,y-h-2,8,4,coat);box(x+u-3,y-h+4,1,2,ink);
  }
}
function coat(b,x,y){
  b.box(x-8,y+3,17,19,ink);b.box(x-7,y+4,15,17,red);
  b.box(x-6,y+1,13,3,red);b.box(x-1,y+4,3,17,plum);b.box(x-2,y,5,3,gold);
  for(let j=0;j<3;j++)b.box(x+1,y+6+j*5,2,2,ivory);
}
export function lastWatch(b,t,f,time=0){
  const {box,disc,glow,line,label,board}=b;
  passengers(b,t);
  // Nameplates on the two ends of the platform. The operator keeps the
  // counter until the handover. The deputy waits by the line.
  if(!t.relieved)label(291,168,f.deputy||'Deputy',ivory,10);
  label(320,33,t.relieved?f.deputy||'Deputy':'Watch',t.relieved?mint:ivory,10);
  if(t.cable){
    const x=148+Math.floor(time*39)%120,y=36+49*((x-148)/120)*(1-(x-148)/120);
    glow(x,y,12,'#ffc257aa');disc(x,y,2,ivory);
  }
  for(const y of [52,66]){
    const on=t.cable?y===52:y===66;
    disc(249,y,5,on?(t.cable?golden:mint):'#333449');
    if(on){box(248,y-2,2,4,ivory);glow(249,y,14,t.cable?'#ff963777':'#88ffee88')}
  }
  if(t.relieved)coat(b,367,80);
  uniform(b,318,123,t.relieved?f.deputy:'operator',true);
  for(let j=0;j<5;j++)board(278,114+j*7,82,7);
  const sheet=t.relieved?mint:ivory;
  box(305,111,25,5,shadow);box(306,111,23,4,sheet);box(317,111,1,4,wood);
  if(t.relieved)line(320,114,326,112,pine);
  uniform(b,t.relieved?274:291,158,t.relieved?'operator':f.deputy,true);
  if(!t.relieved)coat(b,278,134);
  if(t.party==='family'){
    family(b,196,127);
    box(187,98,19,1,ivory);glow(195,98,13,'#ffe17870');
  }
  else if(t.party==='escort'){
    board(332,157,59,7);board(340,164,55,7);board(348,171,54,7);
    family(b,363,171);uniform(b,340,162,'escort');
  }else family(b,233,156);
  if(!f.trunks){
    box(197,140,10,6,ink);box(199,142,6,4,gold);
    box(190,144,24,15,ink);box(191,145,22,12,timber);box(191,146,22,3,wood);
    for(const x of [194,207])box(x,145,2,12,gold);
    if(t.tagged){box(203,148,9,6,ink);box(204,148,7,5,ivory);box(205,150,4,1,red)}
  }
}
