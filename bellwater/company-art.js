import {brushes,ink,timber,shadow,wood,gold,ivory,mint} from './craft-art.js?v=11';

// Palette and silhouette of each guild portrait. The same people take the
// captain's seat at the workbench and appear in the little register seals.
export const guildPalette={
  mara:['#ffdc78','#db772d','#1b977a','#ffbf86','braid'],
  orin:['#c05a30','#7c3335','#3576af','#ffae73','band'],
  tess:['#9d4140','#582940','#cc4c30','#e79c69','goggles'],
  pip:['#533354','#232143','#6578c1','#ce7650','scarf'],
  rue:['#633744','#312431','#2d998c','#e99464','band'],
  noll:['#713a28','#46273a','#c85d40','#f6b283','toque'],
  sol:['#e7bc60','#ad5c30','#738d3e','#bb6843','straw'],
  fen:['#435472','#242935','#399bbb','#ffbc81','cap'],
  ida:['#5a3145','#251b2f','#ab5074','#945338','cap'],
  ivo:['#c4b299','#705759','#a14e2c','#d58558','lamp'],
  jo:['#793a39','#492d35','#dc8539','#ffba7b','scarf'],
  vela:['#f6dfb3','#bf8d71','#4c66a8','#d27d5c','scarf'],
  kiva:['#d86139','#72282b','#387766','#9a573b','pencil'],
  joss:['#463351','#261b32','#cc483c','#e8a15d','visor'],
  cora:['#4e2726','#321f33','#6a9641','#b57042','kerchief'],
  ansel:['#eee0ba','#7b755e','#265473','#8a472f','earring'],
  tali:['#562837','#251929','#c34368','#ffd3a2','feather'],
  edda:['#cd853e','#642b25','#4653a0','#efaf8a','braids'],
  nessa:['#264047','#20223b','#178591','#ce704d','wool'],
  aster:['#a87ea2','#563758','#742e64','#f6b384','lens']
};
function portrait(p,key,x,y,flip){
  const {c,box,line,disc,glow}=p;
  const [hair,shade,coat,skin,hat]=guildPalette[key]||guildPalette.ida;
  c.save();c.translate(x,y);c.scale(flip?-1:1,1);
  disc(0,18,13,ink,12);disc(0,18,12,shade,11);
  disc(2,18,9,coat,10);
  line(-6,11,5,22,ink,3);line(-5,11,6,22,wood,2);
  box(-8,9,17,3,ink);box(-7,9,15,2,hat==='scarf'?mint:gold);
  disc(0,-1,12,ink,13);disc(0,-1,11,shade,12);disc(0,-4,10,hair,9);
  if(['braid','goggles','scarf'].includes(hat)){
    disc(-8,-7,6,ink);disc(-8,-7,5,shade);disc(-8,-8,4,hair);
    if(hat==='braid')for(let i=0;i<6;i++){
      disc(-10-i%2,4+i*3,3,ink);disc(-10-i%2,4+i*3,2,i===5?mint:hair);
    }
  }
  disc(3,2,9,shade,9);disc(3,2,8,skin,8);
  box(-6,1,4,4,skin);box(-5,2,1,2,shade);
  for(const u of [0,7]){
    box(u-1,-1,4,1,shade);
    box(u,1,2,4,ink);box(u,1,1,1,ivory);box(u-1,5,3,1,'#b3494b99');
  }
  box(3,7,3,1,shadow);box(6,6,1,1,shadow);
  line(-8,0,-2,-8,shade,2);line(-8,-2,-3,-9,hair,3);
  line(-4,-8,8,-5,hair,3);box(-3,-10,7,1,ivory);
  if(hat==='band'||hat==='scarf'){
    box(-11,-10,21,4,coat);box(-10,-9,19,1,ivory);box(-13,-7,5,3,coat);
  }else if(hat==='goggles'){
    box(-10,-9,22,3,ink);
    for(const u of [0,8]){
      disc(u,-7,4,ink);disc(u,-7,3,gold);disc(u,-7,2,'#225a6c');box(u-1,-8,2,1,mint);
    }
  }else if(hat==='toque'){
    for(const u of [-8,-2,5]){disc(u,-12,6,ink);disc(u,-12,5,ivory)}
    box(-10,-13,19,6,ivory);box(-11,-7,21,1,gold);
  }else if(['straw','cap','lamp'].includes(hat)){
    const color=hat==='straw'?gold:coat;
    disc(0,-10,10,ink,6);disc(0,-10,9,color,5);
    box(-13,-8,27,3,ink);box(-12,-7,25,1,color);
    box(-9,-11,18,2,timber);box(-7,-14,5,1,ivory);
    if(hat==='lamp'){disc(5,-11,4,ink);disc(5,-11,3,gold);glow(5,-11,10,'#ffed92dc');disc(5,-11,2,ivory)}
  }
  if(hat==='braid'){disc(-8,6,2,mint);glow(-8,6,7,'#7df9d7ac')}
  if(hat==='pencil'){
    disc(-7,-11,6,ink);disc(-7,-11,5,hair);box(-9,-15,4,1,ivory);
    line(-14,-14,-3,-9,ink,3);line(-14,-14,-3,-9,gold,2);box(-3,-9,2,1,ink);
  }else if(hat==='visor'){
    box(-12,-12,22,6,ink);box(-11,-11,20,4,coat);box(-10,-11,18,1,ivory);
    box(-9,-8,24,4,ink);box(-7,-8,21,2,coat);box(0,-10,4,2,gold);
  }else if(hat==='kerchief'){
    disc(-11,-9,5,ink);disc(-11,-9,4,coat);line(-10,-7,-14,-2,coat,3);
    disc(-1,-10,11,ink,6);disc(-1,-10,10,coat,5);box(-11,-7,21,2,ivory);
    for(let x=-8;x<=6;x+=6)box(x,-11,2,2,ivory);
  }else if(hat==='earring'){
    disc(-11,-6,4,ink);disc(-11,-6,3,hair);
    box(-7,4,4,4,gold);box(-6,5,2,2,ink);box(-7,4,2,1,ivory);
    line(0,6,3,5,hair,2);line(5,5,8,6,hair,2);
  }else if(hat==='feather'){
    disc(-3,-10,11,ink,5);disc(-3,-10,10,coat,4);box(-10,-7,20,2,shade);
    line(-10,-16,-5,-9,ink,3);line(-10,-16,-5,-9,ivory,2);box(-6,-11,2,4,mint);
  }else if(hat==='braids'){
    for(const x of [-9,11])for(let i=0;i<5;i++){
      disc(x+i%2,2+i*3,3,ink);disc(x+i%2,2+i*3,2,i===4?mint:hair);
    }
    box(-10,-8,20,2,mint);
  }else if(hat==='wool'){
    disc(-2,-15,4,ink);disc(-2,-15,3,ivory);
    disc(0,-9,11,ink,6);disc(0,-9,10,coat,5);
    box(-12,-9,24,5,ink);box(-11,-8,22,3,mint);
    for(let x=-10;x<=9;x+=4)box(x,-8,1,3,coat);
  }else if(hat==='lens'){
    line(-8,1,-3,1,gold);
    for(const x of [0,8]){
      disc(x,2,5,ink);disc(x,2,4,gold);disc(x,2,3,'#29455c');
      box(x-2,1,2,1,ivory);box(x,0,1,1,mint);
    }
    line(-8,-10,-3,-10,gold,2);box(-6,-12,2,6,gold);
  }
  c.restore();
}
export function paintCompany(canvas){
  const p=brushes(canvas),{c,box,line,disc,glow,wash,board,cog}=p;
  const ids=canvas.dataset.company.split(',').filter(id=>Object.hasOwn(guildPalette,id));
  if(canvas.width===42){
    wash(0,0,42,42,'#143340','#409284');portrait(p,ids[0],20,20);return;
  }
  wash(0,0,240,84,'#17293f','#88453c');
  for(let j=0;j<5;j++){
    const x=9+j*48;
    box(x-3,0,36,53,shadow);
    wash(x,1,30,46,'#fb9861','#ffe7ac');
    box(x,31,30,16,'#79bfd1');
    for(let i=0;i<6;i++)box(x+(i*7)%24,34+i*2,4,1,ivory);
    box(x+14,0,2,47,timber);box(x,19,30,2,timber);
    board(x-3,47,36,5);glow(x+16,22,30,'#fcc16968');
  }
  for(const x of [48,192]){box(x,0,2,11,ink);box(x-4,10,10,12,ink);box(x-3,11,8,10,gold);glow(x,16,21,'#ffca609c');box(x-1,14,3,6,ivory)}
  for(const [i,id] of ids.entries()){
    const x=120+(i-(ids.length-1)/2)*58;
    c.save();c.translate(x,43);c.scale(2,2);
    portrait(p,id,0,0,x>120);c.restore();
  }
  board(-1,72,242,14);
  for(const x of [28,190]){box(x,67,24,5,ink);box(x+1,68,22,3,ivory);box(x+2,65,20,2,timber)}
  cog(8,72,10,0);cog(231,72,8,.2);
  for(const x of [58,169]){
    line(x,75,x+14,73,gold,2);box(x+6,70,8,3,ink);box(x+7,67,6,6,'#276777');box(x+8,67,3,1,mint);
  }
}
