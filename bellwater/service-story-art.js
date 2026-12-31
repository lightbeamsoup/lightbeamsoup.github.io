// Tiny landscape postcards. A guild member appears at the left of each
// scene, dressed for the weather. The right side shows the current custom.
import {brushes,ink,shadow,wood,timber,ivory,gold,mint,sea} from './craft-art.js';
import {guildPalette} from './company-art.js?v=51';
const dusk=['#733955','#ffaf70','#885267','#613b58'],day=['#438ab1','#ffefae','#76a6a3','#43787d'];
const night=['#102044','#8461a1','#624673','#312e59'],snow=['#415591','#ffbb99','#906b92','#474263'];
const screens={basket:day,knocks:dusk,sleepers:dusk,whistle:night,shelf:day,coats:snow,
  wick:night,pear:day,shoe:dusk,slate:snow,island:dusk,wheel:snow};
const rose='#de4b43',leaf='#33794c',lime='#a5ca55',slate='#306282';
export function paintPostcard(canvas,id,n,member){
  const {box,line,disc,glow,wash,cog,board}=brushes(canvas);
  const p=screens[id],high=p===snow,dark=p===night;
  const v=n?mint:gold;
  const x=26+(Object.keys(screens).indexOf(id)*39)%186;
  wash(0,0,240,72,p[0],p[1]);
  glow(x,21,34,ivory+'97');disc(x,21,10,dark?'#c8fafd':ivory);
  for(let i=0;i<36;i++)box(i*59%238,(i*43%34)+2,dark?1:i%6+3,1,'#fff7df9a');
  for(let j=0;j<2;j++)for(let a=0;a<240;a++){
    const offset=15*Math.sin(a/27+j*5)+7*Math.sin(a/13+j*3)+3*Math.cos(a/8+j);
    const y=42+14*j+offset-(high?13:0);
    box(a,y,1,78-y,p[j+2]);
    if(high&&y<26+j*5)box(a,y,1,2+Math.round((26+j*5-y)/2),ivory);
  }
  function home(x,y,w,roof){
    box(x,y,w,18,shadow);box(x+2,y,w-4,16,timber);
    for(let i=0;i<w/2;i++){
      box(x-2+i,y-i,5+w-i*2,3,ink);box(x-1+i,y-i,3+w-i*2,2,roof);
      if(i%4===0)box(x+i,y-i,w-i*2,1,'#fff9ac40');
    }
    for(let dx=4;dx<w-4;dx+=8){box(x+dx,y+6,4,6,gold);box(x+dx,y+7,2,3,ivory)}
  }
  function lamp(x,y,color=gold){
    box(x-5,y-5,11,13,ink);box(x-6,y-5,13,2,timber);box(x-3,y-3,7,9,color);box(x-1,y-2,3,7,ivory);
    glow(x,y,20,color+'cd');box(x-6,y+6,13,2,ink);
  }
  function tree(x,y,r){
    box(x-2,y-r*2,5,r*2,timber);
    for(const [u,h] of [[-r/2,-r],[r/2,-r],[0,-1.75*r]]){
      disc(x+u,y+h,r,ink);disc(x+u,y+h,r-1,leaf);disc(x+u-2,y+h-2,r-3,'#6ea644');
      disc(x+u-3,y+h-4,r-5,lime);disc(x+u+2,y+h+1,2,gold);box(x+u+1,y+h-1,1,1,ivory);
      for(let k=1;k<=6;k++){
        const xx=x+u+Math.sin(k)*r*.65,yy=y+h+Math.cos(k*3)*r*.65;
        box(xx,yy,4,2,k%2?'#d0d55a':leaf);box(xx-1,yy-2,2,3,k%2?'#d0d55a':leaf);
      }
    }
  }
  function bun(x,y){
    disc(x,y,9,ink,6);disc(x,y,8,wood,5);disc(x,y-1,7,gold,4);
    for(let j=-4;j<=4;j+=4)line(x+j,y-4,x+j-2,y-1,ivory,2);
  }
  function flag(x,y,col){
    box(x,y,2,24,ink);for(let i=0;i<15;i++)box(x+2+i,y+Math.round(i/3),1,11-2*Math.round(i/3),col);
    box(x,y-2,2,2,ivory);
  }
  function person(x,y,[hair,coat,skin],back,key){
    disc(x,y+1,11,'#1c192f55',2);
    for(const a of [-6,2])box(x+a,y-10,6,11,ink);
    disc(x,y-17,11,ink,13);disc(x,y-18,10,coat,11);box(x-8,y-11,18,3,timber);
    box(x+5,y-11,3,3,gold);box(x+5,y-23,2,11,ivory);box(x-10,y-20,5,11,ink);
    disc(x-4,y-12,4,ink);disc(x-4,y-12,3,skin);box(x-7,y-22,6,8,coat);
    disc(x,y-34,12,ink,13);disc(x,y-35,11,hair,11);
    const d=back?-2:3;
    disc(x+d,y-32,8,skin,8);
    for(const a of [-3,4]){box(x+d+a,y-34,2,4,ink);box(x+d+a,y-34,1,1,ivory);box(x+d+a-2,y-29,3,1,rose)}
    box(x+d,y-27,3,1,timber);line(x-9,y-36,x+2,y-42,hair,3);
    if(key==='noll'){
      for(const u of [-6,0,5]){disc(x+u,y-46,6,ink);disc(x+u,y-46,5,ivory)}
      box(x-10,y-44,21,6,ivory);box(x-10,y-40,21,2,gold);
    }else if(key==='mara'||key==='edda'){
      for(let j=0;j<7;j++){disc(x-11,y-37+j*3,3,ink);disc(x-11,y-37+j*3,2,j===5?mint:hair)}
      disc(x-8,y-44,6,ink);disc(x-8,y-44,5,hair);box(x-10,y-47,4,1,ivory);
    }else if(key==='tess'){
      for(const u of [-3,5]){disc(x+u,y-42,5,ink);disc(x+u,y-42,4,gold);disc(x+u,y-42,3,slate);box(x+u,y-43,2,1,mint)}
    }else if(['fen','ida','ivo','sol','joss','tali','nessa','cora'].includes(key)){
      disc(x,y-44,9,ink,6);disc(x,y-43,8,coat,6);box(x-11,y-42,25,3,ink);box(x-10,y-42,23,2,hair);
      if(key==='ivo'){disc(x+3,y-46,4,timber);disc(x+3,y-46,3,gold);glow(x+3,y-46,12,ivory)}
      if(key==='tali')line(x-10,y-51,x-6,y-42,ivory,2);
      if(key==='nessa')disc(x,y-50,3,ivory);
      if(key==='cora')for(let i=-6;i<8;i+=6)box(x+i,y-46,2,2,ivory);
    }else if(key==='kiva'){
      disc(x-7,y-45,5,hair);line(x-14,y-47,x-3,y-43,gold,2);
    }else if(key==='ansel'){
      box(x-7,y-31,3,4,gold);line(x,y-29,x+6,y-29,hair,2);
    }else if(key==='aster'){
      for(const u of [0,7]){disc(x+u,y-33,5,gold);disc(x+u,y-33,4,slate);box(x+u-2,y-34,2,1,mint)}
    }else{
      box(x-10,y-43,20,3,coat);box(x-11,y-41,20,1,ivory);
    }
    box(x-10,y-25,20,4,ink);box(x-9,y-24,18,2,n?mint:gold);box(x-10,y-24,4,8,n?sea:wood);
  }
  for(let i=0;i<4;i++)home(3+i*64,48+(i%2)*2,19+i%2*4,i%2?slate:rose);
  wash(0,65,240,43,dark?'#38608a':high?'#91bccb':sea,ink);
  for(let i=0;i<88;i++)box(i*79%238,65+i*71%42,4+i%9,1,i%3?'#c8faff59':'#ffeb95a5');
  for(let i=0;i<10;i++)box(x-8+Math.sin(i)*4,66+4*i,16-i,1,'#fff1b9c4');

  const indoor=['whistle','shoe','shelf','coats','knocks'].includes(id);
  const pier=['wheel','pear','sleepers','slate'].includes(id);
  if(indoor){
    box(0,0,240,6,ink);
    for(const x of [3,48,92,152,200,230]){box(x-2,0,11,65,ink);box(x,0,7,65,timber);box(x,0,2,65,wood)}
    box(0,32,240,4,shadow);box(0,62,240,46,shadow);
    for(let i=0;i<5;i++)board(0,60+10*i,240,10);
    line(56,0,56,16,ink,2);lamp(57,21);
  }
  if(pier)for(let i=0;i<3;i++)board(0,82+9*i,240,9);
  if(id==='basket'){
    const m=n?40:52;
    line(50,89,100,90,ivory);
    for(let i=0;i<14;i++)box(89+i,80+i,88-i*2,1,i===0||i===13?ink:i<4?gold:timber);
    box(128,m,3,40,ink);flag(128,m-8,v);
    for(let i=0;i<24;i++)box(131,m+7+i,i+3,1,i%6===0?gold:ivory);
    bun(113,75);bun(103,75);bun(109,67);
    if(n){box(196,39,5,70,ink);line(200,39,226,68,wood,4);cog(205,58,9,.4)}
    else {disc(211,84,32,ink,5);disc(214,82,34,leaf,3);tree(213,80,18)}
  }
  if(id==='knocks'){
    box(98,25,105,72,ink);box(101,26,98,68,timber);
    for(let i=0;i<6;i++){
      board(109+i*13,30,13,64);box(111+i*13,33+i%3,2,56-i,wood);
      for(let k=0;k<4;k++)box(116+i*13,35+13*k+i,1,6,timber);
    }
    for(const y of [38,80]){box(104,y,12,5,ink);box(110,y+1,3,3,gold)}

    for(const [u,y,r] of [[149,47,9],[130,75,6]]){
      disc(u,y,r+2,ink);disc(u,y,r+1,gold);disc(u,y,r-2,timber);
    }
    if(n)cog(186,70,13,0);else lamp(196,45);
    lamp(99,38);
  }
  if(id==='sleepers'){
    box(63,25,4,66,ink);disc(65,27,16,ink);disc(65,27,14,gold);disc(65,27,12,ivory);
    line(65,27,65,18,ink,2);line(65,27,72,31,ink,2);
    for(const x of [108,187])box(x,58,5,38,shadow);
    for(let i=0;i<3;i++)board(101,56+i*8,107,7);
    board(98,81,114,7);
    if(n)cog(178,71,10,.3);else {box(121,57,31,20,ivory);for(let i=0;i<4;i++)box(124,61+i*4,24-i%2*7,1,timber)}
  }
  if(id==='whistle'){
    for(let i=0;i<4;i++){
      const h=15+i*9;
      box(90+i*13,h,12,76-h,ink);box(92+i*13,h+2,8,74-h,wood);box(93+i*13,h+2,2,73-h,gold);
      box(89+i*13,h,14,4,shadow);box(91+i*13,h,10,2,gold);
    }
    cog(113,75,14,.2);box(142,72,56,15,ink);box(145,73,48,2,wood);lamp(170,62,n?mint:rose);
    for(let i=0;i<3;i++){disc(150+i*11,32-i*4,3,v,2);box(152+i*11,22-i*4,2,10,v)}
    if(n)cog(151,79,6,1);
  }
  if(id==='shelf'){
    box(75,44,117,51,ink);box(78,46,110,46,rose);
    for(const u of [81,134]){
      box(u,41,51,46,gold);box(u+1,40,49,45,ivory);
      for(let j=0;j<6;j++)box(u+5,46+j*6,28+((j*5)%15),1,timber);
    }
    box(130,39,4,48,wood);
    if(n){line(102,78,133,58,sea,4);line(133,58,166,78,sea,4);box(100,78,69,3,slate)}
    else {bun(118,70);bun(141,73)}
  }
  if(id==='coats'){
    board(73,21,146,9);
    for(let i=0;i<4;i++){disc(91+36*i,25,4,ink);disc(91+36*i,25,2,gold)}
    box(107,39,43,54,ink);box(109,39,39,52,rose);
    for(const d of [-1,1]){line(122+d*10,41,122+d*29,64,ink,12);line(124+d*10,42,124+d*29,66,n?ivory:rose,9)}
    box(114,72,9,10,timber);box(134,72,9,10,timber);
    box(115,73,7,2,gold);box(135,73,7,2,gold);
    box(127,41,3,48,timber);box(114,36,30,8,gold);
    for(let i=0;i<5;i++)box(131,50+i*8,2,2,ivory);
    if(n){board(176,59,34,33);box(180,63,26,25,ivory);line(183,68,197,66,timber);line(197,66,199,80,rose,2);line(199,80,188,83,timber);line(188,83,183,68,timber)}
    else lamp(188,48);
  }
  if(id==='wick'){
    for(let i=0;i<5;i++){const u=88+i*29,y=58+4*i;box(u-1,y,4,16,ink);lamp(u,y,n?gold:'#5bfaff')}
    for(let i=0;i<4;i++)box(i*57,54+i*6,82,3,'#c8f8ff39');
    if(n)flag(176,28,mint);
  }
  if(id==='pear'){
    tree(133,72,22);board(93,69,85,8);
    for(const x of [106,164])cog(x,85,10,0);
    if(n){board(187,46,10,42);for(let j=0;j<6;j++)box(187,51+j*6,5,1,ivory)}
    else{for(let i=0;i<6;i++)disc(100+i*6,32+(i%2)*9,3,rose);bun(168,62)}
  }
  if(id==='shoe'){
    const ring=(x,y,r)=>{
      disc(x,y,r+2,ink);disc(x,y,r,gold);disc(x,y,r-3,timber);disc(x,y,r-5,slate);disc(x,y,r-8,ink);
      for(let j=0;j<8;j++)disc(x+Math.sin(j*.7854)*(r-4),y+Math.cos(j*.7854)*(r-4),1,ivory);
    };
    const parts=(x,y,r)=>{
      ring(x,y,r);
      for(let j=-r-3;j<=r+2;j++)box(x+Math.sign(j)*2+Math.sin(j*.36)*3,y+j,4,1,shadow);
      line(x-5,y-2,x+3,y+1,n?mint:gold,2);
    };
    board(77,84,117,10);
    parts(115,54,27);glow(115,54,33,'#ff8d4a50');
    if(n){cog(157,62,16,.1);cog(178,74,9,.4);lamp(184,31,mint)}
    else{parts(169,66,16);lamp(184,31)}
  }
  if(id==='slate'){
    line(57,0,119,34,ink,2);line(119,34,214,0,ink,2);cog(119,31,9,.4);
    board(80,36,88,50);box(83,39,82,43,ink);
    if(n){disc(123,53,10,ivory);disc(123,53,8,ink);box(112,53,10,14,ink);line(127,61,122,68,ivory,2);disc(123,74,2,ivory)}
    else for(let j=0;j<3;j++){line(89+j*20,70,104+j*20,54-j*4,ivory,2);line(104+j*20,54-j*4,117+j*20,70,mint,2)}
  }
  if(id==='island'){
    disc(148,79,75,shadow,12);disc(148,76,70,leaf,10);disc(148,74,70,lime,8);
    tree(159,68,20);tree(106,73,13);
    if(n){home(184,50,27,rose);flag(199,24,gold)}
    else for(let i=0;i<6;i++)line(140+i*4,76,124+i*8,98-i%2*6,timber,2);
  }
  if(id==='wheel'){
    for(const u of [79,181]){box(u,13,7,80,ink);box(u+2,13,2,78,wood)}
    board(72,11,124,6);
    const h=n?49:27;
    line(102,15,102,h,ink,2);board(87,h,31,29);box(90,h+2,25,23,shadow);
    for(let i=0;i<4;i++)box(93+i*6,h+2,2,23,v);
    cog(156,57,26,n?.7:0);cog(124,77,10,.4);flag(180,24,v);
  }
  if(!indoor&&!pier){for(let j=0;j<2;j++)board(0,90+9*j,73-j*7,9);box(70,84,6,24,ink)}
  const [hair,,coat,skin]=guildPalette[member];
  person(34,91,[member==='noll'?ivory:hair,coat,skin],false,member);
  if(!['wick','basket'].includes(id))person(223,95,['#d08546',n?sea:rose,'#d68b5d'],true);
  if(high)for(let j=0;j<36;j++)box(j*29%240,j*53%90,1,2,ivory);
}
