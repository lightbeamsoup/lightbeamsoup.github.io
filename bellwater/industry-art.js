// Small, still paintings of the first reports. Paint from the original
// commission record so a practice run can never change an old illustration.
import {brushes,ink,timber,shadow,wood,ivory,gold,sea,mint} from './craft-art.js';
import {bell,engine,house as cottage,light} from './chronicle-art.js?v=40';
import {cabin,pine,person,track,coach,snow,teal,scarlet} from './highrail-scenes.js';
import {skiff} from './sprites.js';
import {wispBadge} from './wisp-art.js?v=57';

const {sin,cos,round,abs}=Math;
const berry='#ba4152',sunset='#fa8256',spruce='#1b5654',ice='#9ee8ee',stone='#495571',brass='#d78332';
const accent=r=>({scouts:ice,guards:mint,parts:gold})[r?.choice]||gold;
function place({c},x,y,scale,draw){
  c.save();c.translate(x,y);c.scale(scale,scale);draw();c.restore();
}
// Tiles catch the light along the river. The little dark roof on the
// journal seal picks up individual rows at this larger size.
function house(b,x,y){
  cottage(b,x,y);
  for(let i=0;i<11;i++){
    b.box(x-2-i,y-23+i,5+i*2,1,i%3===2?timber:berry);
    if(i%3===1)b.box(x-i,y-23+i,i+1,1,sunset);
  }
}
function worker(b,x,y,size,coat,hair,skin='#ffc184'){
  place(b,x,y,size,()=>{
    person(b,0,0,coat,hair);
    b.box(-3,-20,8,7,skin);
    b.box(-4,-20,2,2,hair);b.box(-2,-21,4,2,hair);
    for(const u of [-1,3]){
      b.box(u,-18,1,2,ink);b.box(u,-18,1,1,shadow);
      b.box(u-1,-16,2,1,'#ce51516e');
    }
    b.box(1,-15,2,1,timber);b.box(-3,-24,5,1,'#fffad964');
    b.box(-5,-10,2,4,'#28193a6b');b.box(-5,-7,11,1,shadow);b.box(0,-7,2,1,gold);
    b.box(4,-9,2,2,skin);b.box(-5,-9,2,2,skin);
  });
}
function glint({line,box},x,y,k=ivory){
  line(x,y-3,x,y+3,k);line(x-2,y,x+2,y,k);box(x,y,1,1,snow);
}
function sparks({box,glow},x,y,w,h,k=gold){
  for(let i=0;i<31;i++){
    const a=x+(i*43)%w,b=y+(i*17)%h;
    if(i%5===1)glow(a,b,4,k+'8a');
    box(a,b,1,1+i%2,i%4?k:ivory);
  }
}
function sky(b,night,x,y,top,bottom){
  const {wash,box,disc,glow}=b;
  wash(0,0,192,90,top||(night?'#151c4b':'#294c86'),bottom||(night?'#be72ae':'#ffb87a'));
  for(let i=0;i<59;i++)box(i*89%192,i*13%43,night?1:4+i%21,1,night?'#fff3c9b0':'#f9c0b653');
  glow(x,y,29,night?'#d9faff99':'#ffce67e0');disc(x,y,night?8:12,night?snow:ivory);
  if(night)glint(b,x>100?57:146,12);
}
function ripples({wash,box},y,x,k=gold){
  wash(0,y,192,90-y,sea,'#193558');
  for(let i=0;i<86;i++)box(i*83%192,y+i*23%(90-y),2+i%9,1,i%3?'#a1f7ff5a':'#15223866');
  for(let i=0;i<16;i++)box(x-10+round(9*sin(i*8)),y+2*i,5+i%11,1,k);
}
function distant({box,disc},y,k){
  for(let i=0;i<22;i++){
    const x=i*10,h=y-9+round(6*cos(i*.54));
    disc(x,h,12,k,7);box(x-7,h,16,y-h+2,k);
    box(x,h-5,1,2,gold);
  }
}
function peaks(b,offset,shade,lit){
  const {box}=b;
  for(let x=0;x<192;x++){
    const n=(x+offset)%62-31;
    const y=round(14+abs(n)*.98+11*sin((x+offset)*.083)+2*sin(x*.69)+sin(x*1.67));
    box(x,y,1,90-y,n<0?lit:shade);
    box(x,y,1,Math.max(0,12-abs(n)*.56+3*cos(x)),n<0?snow:ice);
  }
  for(let i=0;i<18;i++)pine(b,i*12,65,14+12*abs(sin(i*3.83)),shade);
}
function post({box,board,line},x,y,h){
  board(x-3,y,6,h);line(x-2,y+1,x-2,y+h-2,brass);
  for(const j of [y+4,y+h-8]){box(x-4,j,8,4,ink);box(x-4,j+1,8,1,gold)}
}
function chain({box},x,y,n){
  for(let i=0;i<n;i++){
    const v=y+5*i;
    box(x-2,v,5,6,ink);box(x-1,v+1,3,4,wood);box(x,v+1,1,3,ink);box(x,v+4,1,3,gold);
  }
}
function ribbon({box,line},x,y,w,k){
  for(let i=0;i<w;i++){
    const h=round(3*sin(i*.22)+i*.14);
    box(x+i,y+h,1,9-(i>w-6?i-w+6:0),berry);box(x+i,y+h,1,3,k);
  }
  line(x,y+1,x,y+8,ivory,2);
}
function steam({disc},x,y,d=1){
  for(let j=0;j<8;j++)disc(x+d*(j+round(3*sin(j))),y-j*4,3+j,'#edffff4a',4+j/2);
}
function bridge({box,line,board},y){
  for(let x=6;x<210;x+=34){
    box(x-2,y,7,90-y,ink);box(x,y,2,90-y,wood);
    for(const d of [-1,1]){
      line(x,y+18,x+d*16,y,ink,4);line(x+1,y+17,x+1+d*16,y,wood);
    }
  }
  board(0,y,192,5);box(0,y,192,1,ivory);
}
function stacks({box,glow},y){
  for(let i=0;i<8;i++){
    const x=i*26-3,h=y-12-i*11%24;
    box(x+3,h-15,7,23,shadow);box(x+2,h-15,9,3,wood);
    box(x,h,29,y-h,ink);
    for(let j=0;j<3;j++)for(let k=0;k<(y-h-2)/8;k++){
      box(x+3+6*j,h+3+7*k,3,4,(j+k+i)%4?gold:timber);
    }
    glow(x+8,h+6,12,'#fd9f4549');
  }
}
function dial({disc,line,box},x,y,r){
  for(const [d,col] of [[0,ink],[2,wood],[3,gold],[4,ink],[6,ivory]])disc(x,y,r-d,col);
  for(let i=0;i<12;i++)box(x+(r-8)*cos(i*Math.PI/6),y+(r-8)*sin(i*Math.PI/6),2,2,timber);
  line(x,y,x+2,y-r+9,ink,2);line(x,y,x-7,y+3,ink,2);disc(x,y,2,berry);
}

// A river crossing under the first dedication, just before sunrise.
function firstBell(b,r){
  const {c,board,box,line}=b;
  sky(b,false,45,33,'#62477a','#ffbc76');
  distant(b,48,'#62465f');ripples(b,49,44);
  for(const x of [2,22,96,114,173])house(b,x,46);
  for(const x of [6,16,26])for(const d of [-1,1])line(x+56,15+x/3,x+56+d*3,13+x/3,ink);
  skiff(c,54,85,1,false);
  for(const x of [116,174]){
    post(b,x,10,80);line(x,32,145,6,ink,4);line(x,32,145,6,wood,2);
  }
  board(106,6,80,7);board(112,71,80,7);
  chain(b,145,10,2);place(b,145,39,1.5,()=>bell(b,0,0));
  ribbon(b,151,16,28,accent(r));box(122,74,42,1,gold);glint(b,125,23);
}
function seam(b,r){
  const {box,disc,glow,wash,board,line}=b;
  const spring=r?.vein!=='yield',ore=spring?mint:sunset;
  wash(0,0,192,90,'#171831',spring?'#117475':'#923944');
  glow(105,42,60,ore+'8a');
  for(let i=0;i<24;i++){
    const x=i*9,y=round(14+7*sin(i*.76))+(abs(x-96)>70?13:0);
    disc(x,0,12,stone,y);disc(x,-3,12,ink,y-1);
    for(let j=0;j<9;j++)box(x-j/2,y-j,j+1,1,teal);
  }
  for(const x of [7,174])post(b,x,0,90);
  if(spring){
    ripples(b,59,95,ice);
    for(let j=0;j<3;j++){
      const x=27+14*j,y=24+9*j;
      box(x,y,11,61-y,sea);box(x+2,y,3,61-y,mint);box(x+7,y+4,1,51-y,snow);
      disc(x+6,61,11,ice,3);glow(x+5,58,15,'#70fff2a0');
    }
    board(20,21,22,4);board(40,30,15,4);board(54,39,17,4);
  }else{
    for(let i=0;i<4;i++){
      const x=24+13*i,y=30+round(sin(i)*9);
      line(x,y,x+12,y+6,berry,5);line(x,y,x+12,y+6,gold,2);glow(x,y,13,'#ff803da1');
    }
    for(const x of [36,61])b.cog(x,77,6,.3);
    for(let i=0;i<14;i++)disc(31+i*3,56-7*sin(i*.68),4,i%3?brass:gold);
    board(23,56,53,15);box(21,55,57,3,ink);line(5,86,86,82,stone,3);
  }
  for(let j=0;j<4;j++)board(80-j*7,67+j*6,122,6);
  chain(b,108,0,4);place(b,108,43,1.5,()=>light(b,0,0));
  worker(b,145,79,2,'#7763bb','#533354','#dc8960');
  sparks(b,56,13,72,46,ore);glint(b,89,34);
}
function furnace(b,x,y,w){
  const {box,disc,glow,line}=b;
  for(const [f,k] of [[0,ink],[3,timber],[6,shadow],[9,scarlet],[11,sunset]]){
    disc(x,y,w-f,k);box(x-w+f,y,2*(w-f)+1,80-y,k);
  }
  for(let j=-4;j<=4;j++){
    const u=x+j*4;
    line(u,77,u+2,50+9*sin(j*7),gold,5);line(u,77,u-3,63+6*cos(j*4),ivory,4);
  }
  glow(x,61,42,'#ff8a399b');
}
function kiln(b,r){
  const {wash,board,disc,box,line,glow}=b;
  wash(0,0,192,90,'#2c233d','#fa5740');
  stacks(b,59);furnace(b,135,42,36);
  for(const x of [96,172]){post(b,x,11,70);b.cog(x,27,8,.1)}
  board(90,7,92,5);ripples(b,69,133,sunset);
  for(const x of [99,171]){
    box(x-4,44,10,26,sea);box(x,45,3,22,mint);disc(x,70,13,ice,2);steam(b,x,64,x>120?1:-1);
  }
  sparks(b,112,11,49,48);
  board(-3,76,82,8);worker(b,23,76,2,'#3576af','#ac532f');
  chain(b,63,0,7);disc(63,36,8,ink);disc(63,36,6,gold);disc(63,36,3,shadow);
  for(const [w,k] of [[8,ink],[5,ice],[2,snow]]){
    line(63,42,74,51,k,w);line(74,51,68,62,k,w);line(68,62,54,58,k,w);line(54,58,52,50,k,w);
  }
  glow(68,58,15,'#61fdef73');glint(b,72,49);
  if(r?.salvage==='flux')for(let j=0;j<4;j++)disc(47+j*7,72-j%2*2,4,j%2?mint:sea);
  else board(47,69,28,6);
}
function gear(b,r){
  const {wash,box,line,cog,board,glow}=b;
  sky(b,false,160,25,'#145575','#eaffd4');distant(b,50,spruce);
  place(b,153,50,1.5,()=>house(b,0,0));
  ripples(b,63,147,ice);
  wash(120,55,32,30,teal,sea);
  for(let i=0;i<10;i++)line(120+i*3,56,127+i*3,79,ice+'a1',2);
  for(let x=7;x<125;x+=28)post(b,x,0,90);
  board(0,7,124,7);board(0,74,124,9);
  for(let i=0;i<2;i++){
    const x=i?96:42,y=i?35:47,radius=i?21:30;
    glow(x,y,42,'#ffbd6099');cog(x,y,radius,i ? .3 : .1);
    b.disc(x,y,8,ink);b.disc(x,y,6,r?.drive==='speed'?mint:gold);b.disc(x,y,3,wood);
  }
  glint(b,27,26);glint(b,105,18);person(b,172,74,sea,'#435472');
}
function ironBell(b,r){
  const {wash,glow,line,disc,cog,board,box}=b;
  wash(0,0,192,90,'#302347','#e25244');stacks(b,55);
  for(const x of [10,166]){
    chain(b,x+8,0,6);cog(x+8,33,15,.2);
    for(let i=0;i<23;i++){
      box(x-5+i*.3,42+i,27-i*.6,1,shadow);box(x-2+i*.3,42+i,21-i*.6,1,timber);
    }
    disc(x+8,43,14,gold,3);glow(x+8,45,23,'#ff673fd7');
  }
  for(let j=0;j<4;j++)board(-1,66+j*6,194,6);
  for(const x of [18,174]){
    const d=x>100?-1:1;
    line(x+d*13,43,x+d*32,67,berry,7);line(x+d*13,42,x+d*32,67,gold,5);
    line(x+d*13,44,x+d*32,67,ivory,2);
  }
  disc(96,73,56,ink,10);disc(96,71,53,sunset,8);disc(96,71,46,gold,6);
  glow(96,64,53,'#ff8b3999');
  for(const x of [77,112])chain(b,x,-3,4);
  board(68,11,56,6);place(b,96,43,2,()=>bell(b,0,0));
  box(80,43,34,2,accent(r));glint(b,76,27);sparks(b,24,11,145,58);
}
// Five households light the old ferry lane. The children have just turned
// back towards the crowd at the railway.
function yardParty(b){
  const {box,disc,line,glow,wash}=b;
  sky(b,true,116,10,'#201e50','#eb7966');
  distant(b,44,'#52416b');
  ripples(b,43,116);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=96+side*(35+24*j),y=47+7*j;
      place(b,x,y,.9+.5*j,()=>house(b,0,0));
      glow(x,y-8,14,'#ffaf6055');
    }
  }
  wash(0,54,192,36,'#533955','#1d213c');
  for(let i=0;i<41;i++){
    const w=12+round(i*1.8);
    box(96-w,49+i,w*2,1,i%5===4?'#634355':'#955b5c');
    for(let j=0;j<5;j++)box(96-w+(j*27+i*19)%(2*w),49+i,3+i%5,1,i%2?'#f9aa7075':'#44295256');
    for(const side of [-1,1])box(96+side*w,49+i,3,1,brass);
  }
  for(const x of [30,162])post(b,x,2,66);
  for(let x=30;x<=162;x++)box(x,5+round(12*sin(Math.PI*(x-30)/132)),1,2,ink);
  for(const x of [44,70,96,122,148]){
    const y=5+round(12*sin(Math.PI*(x-30)/132));
    line(x,y,x,y+6,ink);
    glow(x,y+11,21,'#ffad4985');
    place(b,x,y+11,.58,()=>light(b,0,0));
  }
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=96+side*(28+i*15),y=57+i*7,size=.65+i*.2;
      const sleeve=[teal,berry,brass,spruce,scarlet][(i+side+1)%5];
      worker(b,x,y,size,sleeve,i%2?timber:wood,i%3?'#cd8159':'#fcbb84');
      const a=x-side*round(10*size),h=y-round(17*size);
      line(x-side*4,y-round(10*size),a,h,ink,5);
      line(x-side*4,y-round(10*size),a,h,sleeve,3);
      disc(a,h-1,2,ivory);
    }
  }
  sparks(b,14,27,163,51);
  for(const [x,y,d,color,scarf] of [[109,76,1,teal,mint],[83,83,-1,berry,gold]]){
    disc(x,y,14,'#4326399c',3);
    place(b,x,y,1.25,()=>{
      for(let i=0;i<18;i++)box(d*(i+3),-12-round(i*.32+2*sin(i*.4)),2,3,scarf);
      // Lift one boot and swing the opposite arm ahead.
      line(0,-7,d*7,-4,ink,4);
      line(d*7,-4,d*8,-6,ink,3);
      worker(b,0,-3,1,color,timber);
      box(-d*3-1,-4,4,5,ink);
      box(-5,-17,11,3,scarf);
      box(-4,-24,9,2,scarf);
      line(-d*4,-12,-d*8,-15,ink,4);
      disc(-d*8,-15,2,'#ffbd7b');
    });
  }
  for(const [x,y] of [[57,32],[130,43],[94,71],[46,76]])glint(b,x,y);
}
function yard(b,r){
  const {box,line,glow,disc,board,wash}=b;
  const baths=r?.civic==='baths';
  sky(b,false,36,22,'#a34d67','#fff5b2');
  distant(b,53,'#6f5363');
  for(const x of [9,33,170,190])house(b,x,55);
  ripples(b,62,44);bridge(b,73);
  // The same foundations support either a glasshouse or a bathhouse.
  for(let j=0;j<2;j++){
    const x=71+j*50;
    box(x-25,33,51,35,ink);
    wash(x-23,35,47,31,baths?'#933e37':'#44ab99',baths?'#ffc173':'#baffe2');
    for(let i=0;i<19;i++){
      box(x-7-i,16+i,15+i*2,1,ink);
      box(x-4-i,16+i,9+i*2,1,baths?(i%4?gold:brass):(i%5?ice:sea));
    }
    line(x-25,35,x-7,17,ivory,2);
    for(let i=-2;i<=2;i++){
      const u=x+i*10;
      if(baths){box(u-3,41,7,14,ink);box(u-2,42,5,11,gold)}
      else{
        line(u,63,u+1,47-i*3,spruce,2);
        for(const d of [-1,1])disc(u+3*d,54-3*d-2*i,4,d===1?'#6bb548':spruce,2);
        line(u-4,37,u-4,64,teal);box(u-3,38,1,23,'#dcffea8e');
      }
    }
    if(baths){disc(x,64,23,ink,5);disc(x,62,22,mint,4);steam(b,x,58)}
    else box(x-22,46,45,1,ivory);
    board(x-24,66,49,6);glow(x,42,18,baths?'#ffba466c':'#75ffbb52');
  }
  post(b,39,37,38);light(b,39,35);
  person(b,162,73,berry,gold);person(b,178,73,sea,wood);
  if(!baths)for(const x of [6,16,26]){line(x,90,x-4,78,spruce,3);disc(x-3,78,3,sunset)}
}
function apprentice(b,r){
  const {box,line,board,disc,cog,glow,wash}=b;
  wash(0,0,192,90,'#181f3b','#a5463e');furnace(b,100,37,31);
  for(const x of [6,57,141,186]){
    post(b,x,-3,79);chain(b,x+6,0,3);cog(x+6,17,9,.2);
  }
  board(2,68,190,8);board(2,77,190,11);
  // Jo wears the orange jacket and pale scarf. Fen is just behind her.
  worker(b,39,72,2,sea,'#334869');
  box(24,27,35,4,ink);box(25,28,33,2,ice);
  worker(b,147,76,2.5,'#db7039','#753637');
  disc(130,21,7,ink);disc(130,21,5,'#804238');box(132,20,26,3,sunset);
  box(133,44,27,6,mint);box(153,45,5,12,mint);
  line(130,51,119,58,ink,7);line(130,51,119,58,sunset,5);
  // Cooling press and hammer, silhouetted against the furnace.
  for(let i=0;i<14;i++){
    const w=i<4?25:i>10?15:10;
    box(95-w,53+i,2*w,1,ink);box(97-w,53+i,2*w-5,1,i===0?ice:stone);
  }
  board(74,65,44,7);box(77,50,30,4,gold);box(79,50,19,2,ivory);
  line(118,61,95,24,ink,6);line(120,61,97,23,wood,3);
  line(84,34,104,22,ink,10);line(86,35,106,23,stone,6);line(86,35,105,24,ice,2);
  glow(92,49,23,'#ff9b39a9');sparks(b,65,27,51,24);glint(b,89,48);
  for(let j=0;j<Math.min(4,r?.marks||2);j++){
    const x=18+j*9;
    box(x,62,15,20,ink);box(x+1,63,13,18,ivory);
    for(let a=0;a<3;a++)for(let i=0;i<4;i++)box(x+3+a*3,65+i*4,2,2,(j+a+i)%3?timber:sea);
  }
}
function shift(b,r){
  const {box,board,line,wash,disc,glow}=b;
  sky(b,true,99,18);stacks(b,64);
  for(const x of [0,32,68,123,163,190])post(b,x,0,71);
  board(-3,1,198,6);
  for(let j=0;j<3;j++)board(-2,66+j*8,196,8);
  dial(b,45,33,24);
  const ivo=r?.operator==='ivo';
  worker(b,138,76,2.5,ivo?'#a14e2c':'#349ac7',ivo?'#c4b299':'#435472',ivo?'#d58558':'#ffc184');
  box(117,27,42,4,ink);box(118,28,40,2,ivo?gold:ice);
  if(ivo){disc(147,24,6,ink);disc(147,24,4,ivory);glow(147,24,13,'#ffea8988')}
  // Three shift indicators at the night desk.
  b.frame(49,58,70,23,teal);
  for(let j=0;j<3;j++){
    const x=62+22*j,k=[mint,gold,ice][j];
    disc(x,66,6,ink);disc(x,66,4,k);glow(x,66,11,k+'65');
    box(x-6,75,11,2,ink);box(x-5,75,7-j,1,k);
  }
  light(b,174,59);
  for(let j=0;j<3;j++){
    line(13+j*10,77,18+j*12,62-j*3,ink,4);disc(19+j*12,62-j*3,4,j===2?berry:gold);
  }
}
function crewBell(b,r){
  const {disc,box,line,glow,board}=b;
  sky(b,true,146,22,'#171642','#8860a9');distant(b,55,'#413262');ripples(b,55,143,ice);
  for(const x of [3,24,50,112,133,160,184]){
    if(x===133||x===184)steam(b,x,35,-1);
    house(b,x,50+round(sin(x)*3));
  }
  for(const x of [8,21,37])pine(b,x,82,44+x%11,spruce);
  // Evening shift sheet glowing on the desk beneath a small hand bell.
  board(29,72,102,8);board(16,80,134,10);
  for(let i=0;i<2;i++){
    const x=41+38*i;
    box(x,61,37,23,ink);box(x+1,62,35,21,ivory);
    for(let j=0;j<4;j++){
      box(x+5,65+j*4,22+(i+j)%3,1,stone);box(x+4,65+j*4,2,1,berry);
    }
  }
  box(73,40,6,25,ink);box(75,41,2,22,wood);disc(76,40,7,ink);disc(76,40,5,gold);
  place(b,76,55,1.5,()=>bell(b,0,0));
  glow(87,68,16,'#ffbe5b6b');
  line(99,81,125,56,ink,2);line(117,63,126,48,accent(r),5);line(122,59,133,47,accent(r),3);
  for(const x of [156,172]){person(b,x,83,x===156?sea:berry,x===156?'#445171':wood)}
  for(const x of [46,98,169])glint(b,x,18+x%13,ice);
}
function pass(b,r){
  const {box,line,disc,board,glow}=b;
  sky(b,false,127,14,'#317dc0','#ffe8bb');peaks(b,15,'#344875','#758dbe');
  ripples(b,56,129,ice);
  for(let j=0;j<7;j++)line(j*32,59,j*33-11,75,snow);
  if(r?.road==='shelf')bridge(b,51);
  else{
    disc(153,62,22,stone);disc(153,62,17,ink);disc(153,62,14,'#342845');
    glow(153,62,11,'#ffbd55be');box(145,60,16,4,gold);
    for(const d of [-1,1])line(153+d*5,63,153+d*18,90,ink,3);
  }
  for(const x of [10,29,185])pine(b,x,84,50+x%13);
  // Nia lays her open atlas on the ridge and marks the surveyed bearings.
  worker(b,50,84,2,'#21b795',gold);
  disc(35,43,6,ink);disc(35,43,5,gold);box(43,57,19,4,berry);
  board(59,79,79,8);
  for(let j=0;j<2;j++){
    const x=63+j*34;
    box(x,47,35,34,ink);box(x+1,48,33,32,ivory);
    for(let i=0;i<3;i++){
      const u=x+5+i*9,y=53+(j+i)%2*3;
      line(u-4,y+6,u,y,teal);line(u,y,u+4,y+6,teal);
    }
    line(x+3,69,x+31,74,sea,2);
    for(let i=0;i<8;i++)box(x+3+i*4,65+4*cos(i*.65+j*5),2,2,berry);
  }
  for(const i of [0,1,2])if(r?.discoveries?.includes?.(i))glint(b,72+i*23,65,brass);
  line(64,81,87,58,ink,2);line(65,81,84,61,wood);
  disc(129,73,9,ink);disc(129,73,7,gold);disc(129,73,5,teal);
  line(126,77,132,69,snow,2);
}
function convoy(b,r){
  const {box,disc,glow,cog,line}=b;
  sky(b,true,46,15,'#182455','#9c7bbf');peaks(b,33,'#34346a','#7068a8');
  track(b,76);coach(b,32,76,.2);coach(b,159,76,.2,2);
  // The Last Mile watch, with the dark eye or the restored beacon.
  const on=r?.freed,k=on?mint:'#956c68',x=96,y=on?37:48;
  for(const d of [-1,1]){
    const u=x+d*13;
    box(u-6,53,12,22,ink);box(u-4,55,8,17,teal);box(u-7,70,15,5,ink);
    const a=x+d*31,h=on?49:64;
    line(u,y+4,a,h,ink,7);line(u+2,y+4,a+2,h,wood,3);
    cog(x+d*26,y+5,9,.27);box(a-5,h,15,12,ink);box(a-3,h+2,11,7,timber);
    line(x+d*9,y-13,x+d*19,y-28,ink,5);line(x+d*10,y-13,x+d*20,y-27,gold,2);
  }
  for(let j=0;j<21;j++){
    const w=13+round(j*.34);
    box(x-w,y+j,2*w+1,1,ink);box(x-w+2,y+j,2*w-3,1,j%6?teal:gold);
  }
  disc(x,y+11,8,ink);disc(x,y+11,6,k);disc(x,y+11,3,on?snow:shadow);
  b.frame(x-15,y-19,31,20,wood);b.frame(x-12,y-15,25,11,ink);
  box(x-10,y-10,21,2,k);
  if(on){
    disc(x,y-9,5,mint);disc(x,y-9,3,snow);glow(x,y-9,22,'#72ffdef2');
    glint(b,112,22);
  }
  for(let i=0;i<62;i++)box(i*83%192,i*47%90,1+i%2,1,snow);
}
function trial(b,r){
  const {box,disc,line,glow}=b;
  const east=r?.link==='larkspur';
  sky(b,false,155,18,'#98445e','#ffc369');
  peaks(b,13,'#753853','#ab5f70');ripples(b,59,154,gold);
  bridge(b,69);engine(b,east);
  // Flags on the new through service. Brass for Ironfall, teal for Larkspur.
  for(const x of [8,20]){
    line(x,22+x,x,69,ink,2);disc(x,21+x,2,gold);
    ribbon(b,x,23+x,14,east?mint:gold);
  }
  for(const x of [74,132,181]){
    const y=10+round(5*sin(x));
    box(x-1,y,2,1,ivory);
    line(x-3,y+2,x+3,y+2,ivory);
  }
  glow(128,34,18,'#ffd07d70');glint(b,132,34);
}
function lineBell(b,r){
  const {line,box,board,glow}=b;
  sky(b,false,157,17,'#2b497b','#ffa56c');peaks(b,50,'#514877','#ad7391');
  for(const x of [19,169])cabin(b,x,64,x===19);
  bridge(b,70);
  for(const x of [2,174,188])pine(b,x,76,41);
  // A bell carried on the first partner coach, high above the snowline.
  track(b,77);
  for(const x of [57,135]){
    b.cog(x,69,8,.3);post(b,x,22,40);
  }
  board(39,58,114,6);board(50,17,92,7);
  for(let i=0;i<13;i++){
    box(43+i*8,15+abs(i-6)*.4,10,3,snow);
    const x=18+i*13,y=6+round(5*sin(i*.8));
    line(x-13,6+round(5*sin((i-1)*.8)),x,y,ink);
    for(let j=0;j<7;j++)box(x+j*.5,y+j,8-j,1,i%3===0?accent(r):i%3===1?berry:gold);
  }
  bell(b,96,40);glow(96,39,18,'#ffffb15b');glint(b,84,34);
  person(b,71,58,sea,wood);person(b,122,58,berry,gold);
  b.frame(63,64,65,7,teal);
  for(let i=0;i<6;i++)box(67+i*10,66,7,3,accent(r));
}
function exchange(b,r){
  const {box,line,glow,disc,board,wash}=b;
  sky(b,false,93,33,'#774f8d','#fa974a');distant(b,47,stone);
  const office=typeof r?.office==='string'?r.office:'';
  const joint=office==='Shared dispatch office';
  for(const [j,x] of [23,169].entries()){
    const color=j?sea:berry,lit=joint||office.startsWith(j?'Larkspur':'Ironfall');
    box(x-28,24,56,32,ink);wash(x-25,26,50,30,color,teal);
    for(const u of [-17,-6,6,17]){
      box(x+u-4,31,9,17,ink);box(x+u-3,32,7,12,lit?gold:stone);
      box(x+u,32,1,12,timber);box(x+u-4,36,9,1,timber);
      if(lit)glow(x+u,38,11,'#ffe98855');
    }
    for(let k=0;k<18;k++){
      box(x-12-k,7+k,25+2*k,1,ink);box(x-10-k,7+k,21+2*k,1,k%4?color:shadow);
    }
    board(x-28,23,56,4);
  }
  for(const x of [45,149]){
    post(b,x,0,52);light(b,x,27);
  }
  for(let j=0;j<3;j++)board(-2,52+j*13,196,12);
  // Two waybills, two seals, and the office clock where the routes meet.
  dial(b,96,23,21);
  for(let j=0;j<2;j++){
    const x=49+j*48,k=j?teal:berry;
    box(x,48,47,33,ink);box(x+1,49,45,31,ivory);
    for(let i=0;i<4;i++)box(x+6,54+i*4,26+round(5*cos(i+j)),1,stone);
    for(let i=0;i<4;i++){
      const u=x+7+i*10;
      disc(u,73,4,wood);disc(u,73,3,i<(r?.points?.[j]||0)?k:gold);box(u-1,72,2,1,ivory);
    }
  }
  for(let j=0;j<2;j++){
    const x=26+140*j;
    b.frame(x-11,62,22,13,teal);disc(x,62,8,ink,4);disc(x,61,6,sea,3);
    const d=j?1:-1;
    line(x,62,x+d*13,37,ink,2);
    for(let i=0;i<10;i++)line(x+d*(7+i/2),50-i,x+d*(6+i),43-i,ivory);
  }
  if(joint)glint(b,115,20);
  for(let i=0;i<Math.min(4,r?.local?.length||0);i++)disc(85+i*7,86,2,mint);
}
// Jo holds the apron out by the ties. Each card has its own stitch pattern.
function apronParty(b){
  const {box,wash,line,disc,glow,board,cog}=b;
  wash(0,0,192,90,'#1a233c','#aa5340');
  for(const x of [6,65,130,187])post(b,x,-2,74);
  for(const x of [23,50]){chain(b,x,0,3);cog(x,15,10,.4)}
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(137+16*i,3+j*18,13,16,j?gold:ivory);
  for(let y=0;y<88;y++)box(141-y,y,40+y*.5,1,'#ffcf743b');
  glow(159,13,44,'#ffdf849d');sparks(b,65,1,110,67);
  worker(b,39,82,2.55,sea,'#334869');
  box(22,27,35,4,ink);box(23,28,33,2,ice);
  board(-2,69,196,22);
  for(const [x,k] of [[11,berry],[26,gold],[164,mint],[179,sea]]){
    box(x-4,62,9,15,k);box(x-3,62,2,15,'#ffffff59');
    for(const y of [60,77])board(x-6,y,13,3);
  }
  worker(b,104,88,3.3,'#dd703a','#753637');
  disc(81,15,9,ink);disc(81,15,7,'#803b37');box(83,15,39,4,sunset);
  box(87,44,35,6,mint);
  for(const d of [-1,1]){
    line(104+14*d,48,104+34*d,54,ink,9);line(105+14*d,49,105+34*d,55,sunset,6);
    line(104+9*d,46,104+13*d,56,teal,4);
    disc(107+35*d,58,6,ink);disc(107+35*d,58,5,'#ffc184');
  }
  box(92,49,26,7,teal);box(77,54,56,32,ink);box(79,55,53,29,'#264f78');
  const motifs=[[4,14,31,14,4],[2,6,14,31,14],[14,17,21,17,14],[10,31,31,14,4],
    [4,21,14,4,14],[4,10,17,10,4],[1,3,6,28,16],[4,14,14,31,4]];
  motifs.forEach((rows,i)=>{
    const x=80+13*(i%4),y=i<4?57:70;
    box(x,y,12,12,[sea,berry,stone,brass][(i+(i>>2))%4]);
    for(let j=0;j<4;j++)box(x+1+3*j,y,1,1,ivory);
    rows.forEach((bits,j)=>{for(let a=0;a<5;a++)if(bits&1<<a)box(x+1+2*a,y+2+2*j,2,2,i%2?ivory:gold)});
  });
  glint(b,130,55);glint(b,78,79);
}
function marketParty(b){
  const {box,line,disc,wash,glow,board}=b;
  sky(b,true,163,13,'#30234f','#f87969');distant(b,55,'#6d3856');
  wash(0,56,192,34,'#99465a','#252042');
  for(let j=0;j<6;j++){
    const x=14+j*28;
    box(x-2,12,29,45,ink);box(x,15,25,36,shadow);
    for(let i=0;i<9;i++)box(x+9-i,5+i,7+i*2,1,i%3?berry:wood);
    for(const u of [x+2,x+14]){
      wash(u,17,9,14,ivory,sunset);box(u,27,9,1,brass);glow(u+4,24,14,'#ffb43875');
    }
    board(x,32,25,3);
  }
  for(let j=0;j<3;j++)board(44,71+6*j,106,6);
  for(const [x,d,k] of [[0,1,berry],[139,-1,teal]]){
    for(const u of [x+3,x+50])post(b,u,42,38);
    for(let i=0;i<9;i++){
      const col=i%2?ivory:k,u=x+6*i;
      box(u,38,6,10,col);disc(u+3,48,3,col);
      disc(u+2,67-i%3,4,i%3?sunset:gold);
    }
    board(x,70,54,7);
    place(b,x+26,57,.54,()=>light(b,0,0));
    const u=96-23*d;
    worker(b,u,79,1.72,d===1?berry:sea,d===1?timber:wood);
    // Violin waist, fingerboard, tuning peg, and a pale diagonal bow.
    line(u,57,u+20*d,50,ink,4);line(u,57,u+20*d,50,gold);
    for(const a of [-4,3]){
      disc(u+a*d,58-a*.4,6,ink,5);disc(u+a*d,57-a*.4,5,wood,4);
      disc(u+a*d,56-a*.4,3,sunset,2);
    }
    disc(u+19*d,51,2,brass);disc(u+13*d,55,3,'#ffbc80');
    line(u-12*d,67,u+7*d,43,ink,3);line(u-12*d+1,68,u+7*d+1,44,ivory);
    disc(u-10*d,65,3,'#ffc184');glint(b,u+10*d,41);
  }
  sparks(b,12,33,168,49);glow(97,70,32,'#ffa13361');
  for(const x of [5,19,36,49,143,156,173,187])worker(b,x,101+x%4,1,stone,ink);
}
function relayParty(b){
  const {box,disc,line,glow}=b;
  sky(b,true,115,12,'#181c4c','#be82b4');
  for(let j=0;j<5;j++)for(let x=0;x<192;x++){
    const y=27+j*14+round(6*sin(x*.054+j*2)+3*cos(x*.13));
    box(x,y,1,90-y,['#635891','#435485','#2b4975','#203e60','#192d4c'][j]);
    box(x,y,1,1,'#bceaf54a');
  }
  for(let i=0;i<42;i++)pine(b,i*37%192,36+i*17%54,6+i%8,teal);
  // Trace the relay from the far ridge down to the lantern at our lookout.
  const route=[[13,25],[152,42],[38,70],[163,84]];
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[u,v]=route[i];
    for(let j=0;j<120;j++){
      const t=j/120,a=x+(u-x)*t,h=y+(v-y)*t+3*sin(t*10);
      box(a,h,2,2,brass);box(a,h,1,1,ivory);
      if(j%12===0){glow(a,h,8,'#ffb151c9');disc(a,h,1,ivory)}
    }
  }
  for(const [j,[x,y]] of route.slice(0,3).entries()){
    const scale=.36+j*.22;
    for(let i=0;i<4;i++){
      const a=x+(j===1?i-1:i)*24*scale,h=y+(i%2?5:-2);
      place(b,a,h,scale,()=>house(b,0,0));
      glow(a,h-5*scale,16*scale,'#ffb754ed');disc(a,h-5*scale,1+j,ivory);
      if(i===1)glint(b,a,h-25*scale,gold);
    }
  }
  for(const x of [4,15,115,132,187])pine(b,x,96,24+x%15,spruce);
  post(b,162,63,29);light(b,162,63);glow(162,63,29,'#ffad487b');glint(b,166,58);
}
// The last bag is tied. Wisp keeps the night watch above the snow line.
function parcelParty(b){
  const {c,box,disc,line,glow,wash}=b;
  sky(b,true,39,13,'#111740','#7979c9');
  peaks(b,18,'#233361','#636fa7');
  wash(0,61,192,29,'#c8f2ff','#6486bb');
  for(let i=0;i<51;i++)box(i*43%192,61+i*13%29,2+i%8,1,i%2?'#414a9361':'#efffff94');
  for(const x of [6,18,69,147,177,190])pine(b,x,67+x%9,23+x%17,teal);
  place(b,152,59,.58,()=>cabin(b,0,0));
  place(b,41,64,.88,()=>cabin(b,0,0,true));
  disc(104,84,59,'#29396180',5);
  for(const [x,y,w,h,k] of [[55,70,31,14,sea],[87,68,42,18,wood],[130,72,25,12,berry],[77,58,53,14,brass]]){
    const m=x+round(w*.55);
    box(x-1,y-1,w+2,h+2,ink);box(x,y,w,h,k);box(x,y,w,2,'#fff8bf88');
    box(x,y+4,w,3,timber);box(x,y+4,w,1,ivory);box(m,y,3,h,ink);box(m,y,2,h,ivory);
    for(const d of [-1,1]){
      line(m,y+4,m+5*d,y+1,gold);line(m,y+5,m+6*d,y+2,ivory);
    }
    box(x+4,y+h-6,8,5,ivory);box(x+5,y+h-5,3,3,scarlet);
  }
  glow(105,50,53,'#ffb1358a');
  // Reuse the actual traveler with a local canvas wrapper to preserve the scene size.
  place(b,75,0,1.25,()=>wispBadge({getContext:()=>c}));
  for(const [x,y] of [[16,13],[73,11],[135,24],[152,7],[176,16],[46,74]])glint(b,x,y);
}
const pictures={parcelParty,apronParty,marketParty,relayParty,firstBell,seam,kiln,gear,ironBell,yard,yardParty,apprentice,shift,crewBell,pass,convoy,trial,lineBell,exchange};
export function paintIndustry(canvas,id,s){
  if(!Object.hasOwn(pictures,id))return;
  const c=canvas.getContext('2d');
  c.save();
  try{
    c.scale(canvas.width/192,canvas.height/90);
    pictures[id](brushes(canvas),s?.age?.results?.[id]);
  }finally{c.restore()}
}
