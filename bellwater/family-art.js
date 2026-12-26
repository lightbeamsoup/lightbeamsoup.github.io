// Still illustrations for the family conversations.
import {brushes,ink,shadow,timber,wood,gold,ivory,mint,sea} from './craft-art.js';
import {weatherAir,weatherSky} from './weather-art.js';
const {sin,cos,PI,round}=Math;
const cream='#ffdb7b',skin='#ffbf86',peach='#ed885b',berry='#ae3940',jade='#168879';
const outfits={
  mara:[cream,gold,'#277664','#164c51'],
  nia:[gold,'#df773c','#27ac90',jade],
  lysa:['#aa4432','#682c32','#e17139','#9e3434'],
  fen:['#425576','#242935','#39a6b2','#1d6386'],
  jo:['#773a39','#4d2333','#e39b46','#b24c32'],
  runner:['#99553b','#5b2939','#d86649','#923940']
};
function portrait({c,box,line,disc,glow},who,x,y,child){
  const [hair,dark,coat,fold]=outfits[who],shop=!['nia','mara'].includes(who);
  c.save();c.translate(x,y);c.scale(child?-3:3,3);
  disc(0,23,12,ink,15);disc(0,23,11,fold,14);disc(3,23,8,coat,14);
  box(-8,11,16,4,ink);box(-7,12,16,2,child?berry:gold);
  if(shop){
    box(-5,15,14,18,shadow);box(-3,16,11,16,timber);
    for(const u of [-4,7]){box(u,12,2,7,wood);box(u,18,2,2,gold)}
  }else{
    box(4,15,1,14,mint);box(-7,25,18,2,ink);box(3,25,4,2,gold);
  }
  // Collar, ear, fringe and tied-back hair.
  disc(0,-1,13,ink,14);box(-3,-15,7,2,ink);
  disc(0,-2,12,dark,12);disc(0,-4,11,hair,10);
  if(!['fen','runner'].includes(who)){
    disc(-10,-9,6,ink);disc(-10,-9,5,dark);disc(-11,-10,4,hair);box(-13,-13,4,1,shop?gold:ivory);
    box(-12,-6,5,2,shop?wood:jade);box(-11,-6,3,1,shop?gold:mint);
    if(!child)for(let j=0;j<6;j++){
      const u=-12-(j%2),v=j*4-2;
      disc(u,v,3,ink);disc(u,v,2,dark);box(u-1,v-2,3,2,hair);
      if(j===5)box(u-1,v,3,2,gold);
    }
  }
  disc(3,2,9,peach,9);disc(4,2,8,skin,8);
  box(-7,0,4,5,peach);box(-7,0,3,3,skin);box(-5,1,2,2,wood);
  for(const u of [0,8]){
    box(u-1,0,4,1,timber);box(u,2,2,4,ink);box(u,2,1,1,'#ffffff');
    box(u-2,6,3,1,peach);
  }
  box(4,8,3,1,timber);box(3,7,1,1,timber);box(7,7,1,1,timber);
  line(-7,0,1,-7,dark,3);line(-8,-2,1,-8,hair,4);
  line(2,-8,9,-5,hair,4);box(-6,-10,10,2,hair);
  box(-6,-11,7,1,shop?dark:ivory);
  if(shop){
    box(-11,-9,22,3,ink);box(-10,-8,19,1,timber);
    for(const u of [0,7]){
      disc(u,-8,4,ink);disc(u,-8,3,gold);disc(u,-8,2,'#184959');
      box(u-1,-9,3,1,mint);box(u-1,-8,1,1,ivory);
    }
  }else{
    box(-9,-7,8,1,ivory);box(-7,-8,3,3,jade);box(-6,-8,1,2,mint);
    box(-7,5,2,3,mint);glow(-6,6,4,'#79ffdc86');
  }
  // Both hands meet over the small object on the table.
  const v=child?14:20;
  for(const [offset,size,k] of [[0,7,ink],[1,5,coat],[1,2,fold]]){
    line(-9+offset,17+offset,1+offset,v+2+offset,k,size);
    line(1+offset,v+2+offset,10+offset,v-2+offset,k,size);
  }
  line(9,v,11,v+3,gold,2);
  disc(15,v,4,ink,3);disc(15,v,3,peach,2);box(13,v-2,5,3,skin);
  c.restore();
}
const sky={
  dawn:['#6657ae','#ffcc88','#976889','#4c4b75'],
  morning:['#55a8d3','#ffe7ad','#6a96a5','#356773'],
  afternoon:['#3a8ccc','#f4edb5','#73afbb','#1b6482'],
  dusk:['#493878','#ff9169','#a65770','#3d405d'],
  night:['#132044','#568ec4','#293b6d','#132e55']
};
function bank(b,light){
  const {box,line,disc,glow,wash}=b,p=sky[light.phase]||sky.morning;
  wash(0,0,384,110,p[0],p[1]);
  glow(214,36,64,'#ffe399ac');disc(214,36,15,light.phase==='night'?'#bceaff':ivory);
  for(let j=0;j<60;j++)box(j*59%384,j*17%52,light.phase==='night'?1:10+j%36,1,'#fffedd85');
  weatherSky(box,light.weather);
  for(let j=0;j<2;j++)for(let x=0;x<384;x++){
    const y=56+23*j+14*sin(x*.037+j)+7*sin(x*.12)+2*sin(x*9);
    box(x,y,1,108-y,p[j+2]);
    if(!j&&y<40)box(x,y,1,(41-y)*.6,ivory);
  }
  wash(0,98,384,82,p[2],p[3]);
  for(let j=0;j<450;j++)box(j*89%384,99+j*37%68,j%16,1,j%2?'#e8fff26a':'#98edd95a');
  for(let j=0;j<45;j++)box(207+sin(j*8)*j*.63,98+j*1.5,9+j%14,1,'#fff6aa8e');
  // The wheel and its paddles just beyond the mill's open window.
  box(0,37,46,73,timber);box(2,39,39,57,'#f9ae5d');
  for(let i=0;i<4;i++)box(4+i*11,38,4,63,timber);
  for(let i=0;i<7;i++){
    box(-12,9+i*4,49+i*4,4,berry);box(-9,9+i*4,47+i*4,2,wood);
  }
  for(let i=0;i<16;i++){
    const a=PI*i/8,x=55+40*cos(a),y=77+40*sin(a);
    if(i%2===0){line(54,76,x-2,y-2,ink,5);line(55,77,x-1,y-1,wood,3)}
    const u=55+40*cos(a+PI/8),v=77+40*sin(a+PI/8);
    line(x-4,y-4,u-4,v-4,ink,9);line(x-3,y-3,u-3,v-3,timber,6);
    line(x-1,y-1,u-1,v-1,gold,2);box(x-3,y-3,6,6,wood);
  }
  disc(55,77,10,ink);disc(55,77,8,wood);disc(55,77,5,gold);disc(55,77,3,timber);
  for(let j=0;j<28;j++)box(27+j*2,117+sin(j*51)*3,4,1,mint);
  const leaves=light.season==='winter'?['#afdbef','#5d9ab7']:light.season==='autumn'?['#e9743b','#b8443c']:['#66a644','#246859'];
  line(378,104,357,31,ink,10);line(364,46,313,9,timber,8);
  for(let j=0;j<108;j++){
    const x=272+j*31%122,y=j*17%31;
    disc(x,y,8+j%6,leaves[j%2],7);
    if(j%4===0)line(x,y,x-3,y+12+j%36,leaves[j%2],2);
    box(x-2,y-5,5,2,light.season==='spring'?'#ffd6d0':cream);
  }
  if(light.phase==='night'||light.phase==='dusk')box(0,0,384,180,'#1b1d5057');
  weatherAir(box,light.weather,0,'bridge');
}
function workshop(b){
  const {box,line,cog,board,glow,disc}=b;
  box(0,102,384,42,shadow);
  for(let i=0;i<17;i++){
    box(i*24,0,24,112,shadow);box(i*24+1,0,22,110,timber);
    box(i*24+2,0,3,110,wood);
  }
  box(102,8,183,108,ink);box(108,13,171,100,'#def4e7');
  for(let x=108;x<279;x++){
    const y=86+sin(x*.086)*11+sin(x*.27)*3;
    box(x,y,1,112-y,'#95c7c1');
  }
  for(const x of [142,190,238])box(x,13,6,95,timber);
  board(106,104,172,9);board(109,50,165,5);
  board(0,5,384,9);board(0,74,89,8);board(293,74,90,8);
  for(const x of [12,45,319,352]){
    box(x,27,5,39,ink);box(x+1,27,3,37,wood);
    box(x-9,24,23,11,ink);box(x-7,25,19,6,'#859ba7');box(x-7,25,18,2,ivory);
  }
  for(const x of [62,294]){
    line(x,0,x,38,ink,3);disc(x,42,9,ink);disc(x,42,7,gold);glow(x,42,34,'#ffc557d1');
    box(x-3,39,7,7,ivory);
  }
  cog(28,103,26,.1);cog(352,108,24,.6);
}
function keepsake(b,scene,s){
  const {box,disc,line,glow,cog}=b;
  if(scene==='bench'||scene==='lesson'){
    for(const x of [175,196]){
      box(x,118,18,23,ink);box(x+2,120,14,19,wood);
      for(const y of [123,134]){box(x+5,y,6,4,ink);box(x+6,y,4,2,gold)}
    }
    box(191,114,7,29,ink);box(193,116,3,25,gold);
    cog(306,157,13,.2);cog(336,161,9,.6);
  }else if(scene==='atlas'){
    box(109,143,167,31,shadow);box(107,140,167,31,ivory);
    for(let j=0;j<158;j++)box(111+j,155+6*sin(j*.11)+3*cos(j*.21),1,3,sea);
    for(let j=0;j<8;j++){
      const x=111+j*19,y=152+sin(j)*8;line(x,y,x+6,y-5,timber);line(x+6,y-5,x+11,y,timber);
    }
    line(178,122,206,150,ink,4);line(178,122,206,150,gold,2);
    for(let i=0;i<14;i++)box(127+i*5,158+sin(i*.7)*5,2,2,berry);
    disc(246,157,9,timber);disc(246,157,7,gold);disc(246,157,5,ink);line(243,161,249,153,ivory);
  }else if(s?.life?.family?.bank==='bread'){
    for(const x of [182,202]){
      disc(x,130,13,timber,10);disc(x,128,12,wood,9);disc(x,125,11,gold,6);
      for(const u of [-5,0,5])line(x+u-2,121,x+u,125,ivory,2);
    }
  }else{
    line(192,100,192,132,ink,3);
    box(195,101,12,6,berry);box(195,101,11,2,gold);
    for(let i=0;i<24;i++){
      box(191-i*.67,102+i,i*.67,1,ink);box(190-i*.67,103+i,i*.67,1,ivory);
      if(i<16)box(195,109+i,i*.75,1,mint);
    }
    for(let i=0;i<10;i++)box(170+i,127+i,47-i*2,1,i===1?gold:i<4?wood:timber);
    glow(192,125,26,'#ffed7c70');
  }
}
export function paintFamily(canvas,scene,s,light={}){
  const b=brushes(canvas),{box,disc,line,board,glow}=b;
  const shop=scene==='bench'||scene==='lesson';
  bank(b,light);
  if(shop)workshop(b);
  else if(scene==='atlas')for(const x of [0,45,329,376])board(x,0,8,126);
  portrait(b,shop?scene==='lesson'?'jo':'lysa':'mara',126,65,false);
  portrait(b,shop?scene==='lesson'?'runner':'fen':'nia',260,83,true);
  for(let i=0;i<4;i++)board(0,139+i*12,384,11);
  keepsake(b,scene,s);
  for(const x of [49,shop?91:331]){
    disc(x,156,18,'#20213684',4);
    disc(x+11,146,8,ink);disc(x+11,146,5,wood);
    box(x-12,136,24,21,ink);box(x-10,137,20,18,sea);box(x-10,145,20,3,mint);
    disc(x,136,12,ink,4);disc(x,136,10,timber,3);line(x-8,138,x+8,138,gold);
    for(let j=0;j<15;j++)box(x+sin(j*.4)*2,132-j,3,2,'#fff7db75');
  }
  glow(193,135,81,'#ffe88d2e');
}

export function paintNia(canvas){
  const b=brushes(canvas);
  b.wash(0,0,42,42,'#194644','#347e69');
  b.c.save();
  b.c.scale(1/3,1/3);
  portrait(b,'nia',65,62,true);
  b.c.restore();
}
