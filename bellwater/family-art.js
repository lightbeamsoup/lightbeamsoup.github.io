// Still illustrations for the family conversations.
import {brushes,ink,shadow,timber,wood,gold,ivory,mint,sea} from './craft-art.js';
import {ferry} from './family-ferry.js?v=21';
import {hinge} from './family-hinge.js?v=21';
import {lesson} from './family-lesson.js?v=21';
import {kitchen} from './family-atlas.js?v=21';
import {weatherAir,weatherSky} from './weather-art.js';
const {sin,cos,PI}=Math;
const cream='#ffdb7b',skin='#ffbf86',peach='#ed885b',berry='#ae3940',jade='#168879';
const outfits={
  mara:[cream,gold,'#277664','#164c51'],
  nia:[gold,'#df773c','#27ac90',jade]
};
function portrait({c,box,line,disc,glow},who,x,y,child){
  const [hair,dark,coat,fold]=outfits[who];
  c.save();c.translate(x,y);c.scale(child?-3:3,3);
  disc(0,23,12,ink,15);disc(0,23,11,fold,14);disc(3,23,8,coat,14);
  box(-8,11,16,4,ink);box(-7,12,16,2,child?berry:gold);
  box(4,15,1,14,mint);box(-7,25,18,2,ink);box(3,25,4,2,gold);
  // Collar, ear, fringe and tied-back hair.
  disc(0,-1,13,ink,14);box(-3,-15,7,2,ink);
  disc(0,-2,12,dark,12);disc(0,-4,11,hair,10);
  disc(-10,-9,6,ink);disc(-10,-9,5,dark);disc(-11,-10,4,hair);box(-13,-13,4,1,ivory);
  box(-12,-6,5,2,jade);box(-11,-6,3,1,mint);
  if(!child)for(let j=0;j<6;j++){
    const u=-12-(j%2),v=j*4-2;
    disc(u,v,3,ink);disc(u,v,2,dark);box(u-1,v-2,3,2,hair);
    if(j===5)box(u-1,v,3,2,gold);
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
  box(-6,-11,7,1,ivory);
  box(-9,-7,8,1,ivory);box(-7,-8,3,3,jade);box(-6,-8,1,2,mint);
  box(-7,5,2,3,mint);glow(-6,6,4,'#79ffdc86');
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
function keepsake(b,s){
  const {box,disc,line,glow}=b;
  const choice=s?.life?.family?.bank;
  if(!choice){
    // The slate for the mill door still has room for Nia’s answer.
    line(165,110,191,94,timber,3);line(191,94,218,110,timber,3);
    box(164,108,57,33,ink);box(166,110,53,29,wood);box(166,110,53,2,gold);
    box(169,113,47,23,shadow);box(170,114,45,21,'#235259');
    for(let i=0;i<3;i++)line(188+i*4,118-i%2,188+i*4,130,ivory);
    line(185,122,201,122,ivory);line(185,127,200,127,ivory);
    for(let i=0;i<2;i++){
      const x=i?208:177;
      disc(x,124,3,mint);disc(x,124,2,'#235259');
      box(x,119,1,11,mint);box(x-4,124,9,1,mint);
    }
    box(197,137,10,2,ivory);
  }else if(choice==='bread'){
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
export const familyCaptions={
  bank:'Mara and Nia share a quiet morning by the mill wheel.',
  crossing:'Nia steps aboard Orin’s ferry beside Tess’s signal bells.',
  bench:'Lysa and Fen compare a crooked hinge with a drawerful of earlier attempts.',
  lesson:'Fen steps back from a stool as Jo shows the runner a brass brake lever in the shuttle shed.',
  atlas:'Mara and Nia trace the road home on a mountain chart beneath the high railway.',
  mill:'The mill wheel turns beside the willow on the riverbank.'
};
const scenes={crossing:ferry,bench:hinge,lesson,atlas:kitchen};
export function paintFamily(canvas,scene,s,light={}){
  const b=brushes(canvas),{box,disc,line,board,glow}=b;
  if(Object.hasOwn(scenes,scene))return scenes[scene](b,s,light);
  bank(b,light);
  if(scene!=='bank')return;
  portrait(b,'mara',126,65,false);
  portrait(b,'nia',260,83,true);
  for(let i=0;i<4;i++)board(0,139+i*12,384,11);
  // Keep the memento from the mill chapter beside the cups.
  const memory=s?.age?.results?.mill?.memory;
  if(memory==='compass'){
    line(87,145,91,160,timber,2);line(91,160,107,165,timber,2);
    disc(116,163,12,ink,9);disc(116,162,11,gold,8);disc(116,162,9,sea,7);
    line(110,165,120,158,ivory,2);line(115,161,120,158,berry,2);
  }else if(memory==='fishing'){
    for(const x of [216,222,228]){
      disc(x,151,4,sea,3);disc(x,150,3,mint,2);box(x-2,149,3,1,ivory);
    }
  }
  keepsake(b,s);
  for(const x of [49,331]){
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
