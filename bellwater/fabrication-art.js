// A postcard from the works. Only stored decisions and the local light
// choose the layers. Keep the steam and brickwork stable while browsing.
import {brushes} from './craft-art.js?v=11';

const ink='#18233b',shadow='#392c45',sienna='#84413c',brick='#bc6142',plank='#c88b55',
  peach='#ffb268',brass='#e6973c',gold='#ffcb65',lit='#fff1b3',pine='#163b45',jade='#20676a',
  tide='#37928b',mint='#85dec0',red='#db4745',paper='#fff5d4',indigo='#37486d',slate='#5e6887';
const palettes={
  night:['#111c41','#554679','#8b6894','#434774','#273253','#254b68','#12243f'],
  dawn:['#695c91','#ff9d83','#ffd690','#ae7587','#575476','#957488','#263558'],
  day:['#3182b2','#9cdddb','#fff6b6','#83b4ba','#527e93','#5ebab1','#1e5a68'],
  dusk:['#69558d','#ed8771','#ffc27e','#a56177','#64476b','#ae6b73','#293f63']
};
const colors=[gold,mint,'#ff907a','#e2a3ff','#88deff','#f78f70','#b5e472','#ffc05a','#c6a2fc'];

// Small version used by the town. Stay clear of map hit targets.
export function paintWorksMark(c,s,x,y){
  const w=s.works,b=w?.built||[];
  if(!s.car||!b.length)return;
  const r=(u,v,a,h,color)=>{c.fillStyle=color;c.fillRect(x+u,y+v,a,h)};
  r(0,20,34,2,ink);r(2,10,28,10,shadow);
  r(3,11,26,8,brick);r(1,9,30,3,ink);
  r(2,9,27,1,peach);
  for(let i=0;i<4;i++){
    r(4+i*6,13,5,6,ink);r(5+i*6,14,3,4,i===1&&b.includes('bench')?mint:gold);
  }
  r(6,2,5,8,shadow);r(7,2,2,6,brick);r(5,1,7,2,ink);r(6,1,5,1,brass);
  if(b.includes('canteen'))for(let i=0;i<6;i++)r(14+i*3,12,3,3,i%2?lit:red);
  if(b.includes('siding')){r(0,16,12,5,ink);r(1,17,10,2,tide);r(1,17,10,1,mint)}
  if(b.includes('ironfall')||b.includes('larkspur')){
    r(20,0,1,10,ink);r(21,1,10,4,b.includes('ironfall')?red:mint);
    if(b.includes('larkspur'))r(21,4,7,3,mint);
  }
}
export function paintWorkshop(canvas,s,rows,light={}){
  const {box:r,line,disc,wash,glow,cog,board}=brushes(canvas),w=s.works||{};
  const built=id=>w.built?.includes(id),open=s.age.results.exchange,night=light.phase==='night';
  const [sky,mid,haze,far,near,water,deep]=palettes[light.phase]||palettes.day;
  let seed=593;
  const roll=n=>Math.floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  const beam=(x,y,u,v,width=3)=>{line(x,y,u,v,ink,width);line(x+1,y,u+1,v,plank,Math.max(1,width-2))};
  const rope=(x1,y1,x2,y2,slack,shade=ink)=>{
    for(let x=x1;x<=x2;x++){
      const f=(x-x1)/(x2-x1);
      r(x,y1+(y2-y1)*f+4*slack*f*(1-f),1,1,shade);
    }
  };
  function pennant(x,y,h,color){
    r(x,y,2,h,ink);r(x,y+1,1,h-1,brass);r(x-1,y,4,2,lit);
    for(let i=0;i<16;i++)r(x+2+i,y+3+Math.round(1.5*Math.sin(.35*i)),1,8-Math.max(0,i-11),color);
    r(x+6,y+5,3,4,lit);r(x+5,y+6,5,2,lit);
  }
  function crates(x,y){
    r(x,y,15,13,ink);r(x+1,y+1,13,11,plank);r(x+2,y+2,11,8,sienna);
    line(x+3,y+2,x+11,y+9,brick,2);line(x+3,y+9,x+11,y+2,peach);
    r(x+1,y+1,13,1,lit);r(x+2,y+11,11,1,brick);
  }
  function steam(x,y,size=6){
    for(let i=0;i<7;i++){
      const radius=size+roll(4);
      disc(x,y,radius,'#ffe3b486',size-1);
      disc(x-1,y-2,radius-1,'#fff3d672',size-2);
      x+=size+roll(4);y-=1+roll(4);
    }
  }
  function person(x,y,shirt,hair,hat=false){
    disc(x,y+1,7,'#1919326b',2);
    r(x-3,y-6,6,7,ink);r(x,y-3,1,4,brick);
    r(x-5,y-10,10,8,ink);r(x-4,y-9,8,6,shirt);r(x-4,y-8,2,4,lit);
    r(x+3,y-6,3,3,peach);r(x-5,y-16,10,8,ink);
    r(x-4,y-15,8,6,peach);r(x-4,y-15,4,6,hair);r(x-5,y-16,10,3,hair);
    r(x+2,y-12,1,2,ink);r(x-4,y-9,8,1,lit);
    if(hat){r(x-5,y-18,9,3,ink);r(x-4,y-17,7,3,shirt);r(x-6,y-15,13,2,ink)}
  }
  function windows(x,y,n){
    for(let i=0;i<n;i++){
      const u=x+i*16;
      r(u,y,13,18,ink);r(u+2,y+2,9,14,brass);r(u+2,y+2,9,8,lit);
      r(u+2,y+2,9,3,gold);r(u+6,y+1,1,16,shadow);r(u+1,y+8,11,2,shadow);
      r(u-1,y+17,15,2,sienna);r(u-1,y+17,15,1,peach);glow(u+6,y+8,13,'#ffa83255');
    }
  }
  wash(0,0,384,49,sky,mid);wash(0,49,384,39,mid,haze);
  if(night)for(let i=0;i<75;i++)r(roll(384),roll(53),1,1,lit);
  glow(286,38,48,'#ffe0a3ad');disc(286,38,16,night?paper:lit);
  for(let i=0;i<21;i++){
    const x=roll(384),y=roll(60),k=night?'#555285':'#ffe4bf80';
    for(let j=0;j<4;j++)r(x+roll(35),y+roll(4),roll(26)+8,roll(2)+1,k);
  }
  for(const [base,color] of [[57,far],[74,near]])for(let x=0;x<384;x++){
    const y=base+Math.sin(x/24)*9+Math.cos(x/11)*4+roll(3);
    r(x,y,1,110-y,color);
    if(base===74&&roll(4)===0)r(x,y-roll(7),2,9,color);
  }
  for(let i=0;i<40;i++){
    const x=roll(384),y=79+roll(19);
    r(x,y,13,15,slate);r(x,y-3,13,4,shadow);r(x+8,y-8,2,5,shadow);
    r(x+3,y+3,2,3,lit);r(x+8,y+3,2,3,peach);
  }
  r(0,78,384,6,indigo);r(0,78,384,1,peach);
  for(let x=0;x<403;x+=38){
    r(x,84,6,27,indigo);
    for(let i=0;i<9;i++){r(x-8+i,84+i,20-2*i,1,indigo);r(x-8+i,84+i,2,1,slate)}
  }
  if(open){
    for(let x=0;x<384;x+=51){
      r(x,61,1,17,ink);r(x-3,63,7,1,shadow);rope(x,61,x+51,61,5,shadow);
    }
  }
  wash(0,104,384,70,water,deep);
  for(let i=0;i<450;i++)r(roll(384),104+roll(70),roll(13)+2,1,i%2?'#92dad657':'#18395263');
  for(let i=0;i<65;i++)r(273+roll(25)-roll(8),104+roll(69),roll(11)+1,1,'#ffd06e84');
  for(let i=0;i<6;i++){
    const x=218+roll(109),y=13+roll(26);
    line(x-3,y-1,x,y+1,ink);line(x,y+1,x+3,y-1,ink);
  }
  // Timber deck and sawtooth works.
  for(let x=0;x<384;x+=31){
    r(x+4,136,8,20,ink);r(x+6,139,2,17,sienna);
    line(x+12,151,x+29,134,shadow,3);
  }
  r(0,126,384,17,ink);wash(0,126,384,12,plank,sienna);
  for(let y=128;y<138;y+=3)r(0,y,384,1,'#703a3b99');
  for(let x=0;x<384;x+=14)r(x,138,11,2,plank);
  for(const [x,y] of [[111,35],[176,27]]){
    steam(x+5,y-4,6);
    r(x,y,13,68,shadow);r(x+2,y,9,64,brick);r(x+2,y,3,64,plank);
    for(let j=0;j<4;j++)r(x+1,y+6+j*9,11,2,sienna);
    r(x-2,y,17,5,ink);r(x-1,y+1,15,2,peach);
  }
  r(72,75,145,52,ink);wash(74,78,141,47,brick,sienna);
  for(let y=80;y<125;y+=6)for(let x=76+y%4*2;x<213;x+=11)r(x,y,8,1,'#feac6260');
  for(let x=74;x<216;x+=24){r(x,76,4,51,ink);r(x,78,1,46,peach)}
  for(let i=0;i<3;i++){
    const x=65+i*49;
    for(let j=0;j<50;j++){
      const y=78-j*.57;
      r(x+j,y,1,80-y,ink);
      if(j>7&&j<45){r(x+j,y+4,1,76-y,tide);r(x+j,y+6,1,74-y,j%7<2?jade:pine)}
    }
    line(x,78,x+49,50,ink,3);line(x,78,x+49,50,mint);
  }
  r(67,79,152,6,ink);r(68,80,150,2,brass);r(68,83,150,1,brick);
  windows(81,89,3);windows(160,89,3);
  r(123,86,36,41,shadow);r(128,94,26,32,ink);
  wash(132,96,18,30,sienna,brass);r(133,119,16,5,lit);glow(141,118,21,'#ff7801c9');
  for(const x of [126,151])r(x,91,3,34,plank);
  cog(141,80,14,Math.PI/6);
  r(139,78,5,5,lit);
  for(let x=78;x<105;x+=15)crates(x,114);
  for(let i=0;i<(w.parts||0);i++){r(172+i*9,117,8,10,ink);r(173+i*9,118,6,7,jade);r(175+i*9,117,3,8,gold)}
  for(let i=0;i<(w.kits||0);i++)crates(95+i%2*14,116-Math.floor(i/2)*12);
  // Crane with a suspended crate.
  beam(25,125,32,48,5);beam(40,125,32,48,5);
  beam(8,67,65,54,5);beam(34,87,58,57);
  line(33,48,63,55,shadow);line(62,57,62,90,ink);
  cog(34,85,6,0);line(62,90,55,97,ink);line(62,90,69,97,ink);crates(55,97);
  if(built('siding')){
    r(0,114,54,15,ink);r(0,116,51,10,jade);r(0,117,51,2,mint);
    for(let x=1;x<49;x+=12){r(x,118,2,8,pine);disc(x+4,129,3,ink);disc(x+4,129,1,peach)}
    crates(1,102);crates(16,102);crates(34,102);
  }
  if(built('ironfall'))pennant(90,43,29,red);
  if(built('larkspur'))pennant(201,36,29,mint);
  if(built('canteen')){
    r(289,83,85,44,ink);wash(291,85,81,40,plank,sienna);windows(300,101,4);
    for(let x=0;x<97;x++){
      const top=68+Math.max(0,Math.abs(48-x)-33);
      r(282+x,top,1,88-top,ink);
      r(282+x,top+2,1,84-top,Math.floor(x/9)%2?sienna:brick);
      r(282+x,top+2,1,1,peach);
      r(282+x,87,1,9,Math.floor(x/9)%2?paper:red);
      r(282+x,96,1,3,ink);
    }
    r(346,58,7,12,shadow);steam(350,55,4);
    person(342,129,jade,gold);person(361,129,red,brick,true);
  }else{
    for(let x=318;x<367;x+=14)crates(x,114);
    crates(334,102);crates(351,102);
  }
  if(built('bench')){
    board(218,112,61,5);r(220,117,5,10,shadow);r(272,117,5,10,shadow);
    r(232,110,29,2,lit);r(232,111,15,1,tide);cog(263,106,4,0);
    r(221,82,34,25,ink);r(224,85,28,19,pine);r(226,87,24,1,mint);
    for(let x=229;x<248;x+=5)r(x,90,2,2+roll(9),mint);
    person(234,129,tide,indigo);person(265,132,red,sienna);
  }else person(225,130,tide,indigo);
  person(159,130,red,sienna,true);
  // Project lanterns hang above the works in the order they entered the book.
  const end=rows.length-1||1;
  const yAt=f=>10+4*f+Math.round(70*f*(1-f));
  line(11,4,11,130,ink,2);line(372,6,372,131,ink,2);
  rope(11,10,372,14,17.5);
  rows.forEach((row,i)=>{
    if(!row.earned)return;
    const f=(i+.32)/(end+.64),x=Math.round(11+361*f),y=Math.round(yAt(f)),color=colors[row.id];
    r(x,y,1,6,ink);r(x-4,y+4,9,4,ink);r(x-5,y+7,11,8,shadow);
    r(x-3,y+8,7,6,color);r(x-1,y+8,3,5,paper);
    r(x-4,y+15,9,2,ink);r(x,y+17,1,3,brass);glow(x,y+11,13,color+'85');
  });
  // A boat in the lower channel carries the latest joint plans.
  const boat=open?239:45;
  for(let n=0;n<9;n++)r(boat+n*2,153+n,64-4*n,n<8?1:2,n===0?peach:n===2?brick:ink);
  r(boat+12,147,40,6,jade);r(boat+10,144,44,3,ink);
  for(let i=0;i<4;i++)r(boat+15+i*9,148,6,4,i===1||!night?gold:lit);
  if(w.ally)pennant(boat+41,127,19,colors[keyColor(w.ally)]);
  for(let i=0;i<24;i++)r(boat+roll(64),164+roll(9),1+roll(4),1,tide);
}
function keyColor(k){
  return ['anchor','charm','reed','seal','lining','gauge','hook','lantern'].indexOf(k)+1;
}
