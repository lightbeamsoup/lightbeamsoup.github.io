import {brushes,ink,shadow,wood,timber,ivory,gold,mint,sea} from './craft-art.js';
import {keeper} from './sprites.js';

const rust='#b84236',glint='#fff9ea',blue='#184559';
export function bell(b,x,y){
  const {line,box,disc,glow}=b;
  glow(x,y,30,'#ffd878a0');
  disc(x,y+11,4,ink);disc(x,y+11,3,wood);
  disc(x,y-9,5,ink);disc(x,y-9,3,gold);disc(x,y-9,1,ink);
  for(let i=0;i<17;i++){
    const w=[4,6,7,7,8,8,8,8,8,8,8,9,9,10,11,12,13][i];
    box(x-w-1,y-8+i,2*w+3,1,ink);box(x-w,y-8+i,2*w+1,1,wood);
    box(x-w+1,y-8+i,w+2,1,gold);box(x-w+3,y-8+i,2,1,ivory);
  }
  box(x-14,y+8,29,4,ink);box(x-13,y+9,27,2,gold);box(x-8,y-1,17,2,timber);
  box(x-8,y-2,17,1,ivory);line(x-2,y-6,x+2,y-6,glint);
  for(const d of [-1,1]){
    line(x+d*10,y-8,x+d*13,y-12,mint,2);
    line(x+d*12,y-3,x+d*16,y-4,gold,2);
  }
}
export function house(b,x,y){
  const {box,line}=b;
  box(x-12,y-13,25,20,ink);box(x-10,y-12,21,17,wood);
  for(let i=0;i<12;i++){
    box(x-4-i,y-24+i,9+i*2,2,ink);box(x-2-i,y-23+i,5+i*2,1,i%3?rust:wood);
  }
  line(x-14,y-12,x-3,y-23,ivory);
  box(x-4,y-7,9,13,ink);box(x-2,y-6,5,11,timber);box(x+1,y,1,1,ivory);
  for(const d of [-1,1]){
    box(x+d*8-2,y-9,5,8,ink);box(x+d*8-1,y-8,3,6,gold);box(x+d*8-1,y-6,3,1,wood);
  }
}
export function light(b,x,y){
  const {box,glow,disc}=b;
  box(x-2,y+5,5,12,ink);box(x-8,y-10,17,19,ink);
  box(x-6,y-9,13,16,gold);box(x-10,y-11,21,3,timber);
  disc(x,y-14,4,ink);disc(x,y-14,2,gold);
  glow(x,y,19,'#ffd852b2');box(x-3,y-6,7,11,ivory);box(x-1,y-2,3,7,glint);
}
function stars({line,box},x,y){
  for(const [a,h] of [[-13,-11],[12,9],[-13,12],[14,-10]]){
    line(x+a-2,y+h,x+a+2,y+h,ivory);line(x+a,y+h-3,x+a,y+h+3,gold);
    box(x+a,y+h,1,1,glint);
  }
}
export function seal(canvas,art){
  const b=brushes(canvas),{c,wash,cog}=b;
  wash(0,0,42,42,'#152939','#236964');
  if(art==='bench')cog(21,21,13,.2);
  else if(art==='district'||art==='town')house(b,21,29);
  else if(art==='keeper'){
    c.save();c.scale(.54,.54);keeper(c,39,63,'calm');c.restore();
  }else if(art==='lamp'||art==='industry-yardParty'||art.startsWith('atlas-'))light(b,21,21);
  else bell(b,21,20);
  stars(b,21,21);
}

export function engine(b,people){
  const {box,board,disc,cog,glow,line}=b;
  for(let i=0;i<5;i++)disc(89-i*9,16-i*3,4+i*2,'#fff9d089',4+i);
  for(const x of [84,54,139,166])cog(x,61,8,.2);
  board(38,53,141,4);board(31,51,15,6);
  box(75,19,16,20,ink);box(78,20,10,18,wood);box(72,18,22,4,ink);box(73,19,20,2,gold);
  box(37,25,35,29,ink);box(39,27,31,24,rust);box(32,24,45,4,ink);box(33,25,43,1,gold);
  for(const x of [41,56]){box(x,29,13,14,ink);box(x+1,30,11,12,ivory);box(x+5,30,1,12,wood)}
  box(70,31,49,23,ink);box(72,33,45,19,sea);box(72,36,45,4,mint);box(72,47,45,5,blue);
  for(const x of [73,88,102,112])box(x,32,3,21,gold);
  line(54,60,80,62,ink,3);line(54,61,80,63,ivory);
  box(118,39,4,15,ink);box(119,39,2,13,wood);light(b,122,34);glow(124,34,19,'#fff7a061');
  if(people){
    box(139,29,39,25,ink);box(141,31,35,21,wood);
    for(const x of [143,154,165]){box(x,34,10,12,ink);box(x+1,35,8,10,gold)}
    box(136,27,45,4,ink);box(138,28,41,2,rust);
  }else{
    for(const y of [33,43])for(const x of [140,153,166])board(x,y,11,9);
  }
}
export function paintKeepsake(canvas,art,s){
  canvas.width=192;canvas.height=90;
  const b=brushes(canvas),{c,box,line,disc,wash,board,glow,cog}=b;
  wash(0,0,192,55,'#193958','#ec7560');
  disc(147,29,15,'#ffd286');glow(147,29,26,'#ffe88e6a');
  for(let i=0;i<48;i++)box((17*i)%192,(11*i)%36,1,1,ivory);
  for(let i=0;i<26;i++){
    const x=i*8,y=43+Math.floor(6*Math.cos(i*.6));
    disc(x,y,16,i%2?'#425266':'#38455c',8);box(x,y,1,3,gold);
  }
  wash(0,51,192,39,'#387b93',blue);
  for(let i=0;i<54;i++)box((i*43)%192,54+(i*29)%35,5+i%6,1,i%3?'#aadace91':'#ffca79ae');
  if(art==='train'){
    for(let i=0;i<7;i++){
      const x=i*34;
      box(x,69,6,21,ink);box(x,71,3,16,timber);
      line(x+1,76,x+10,69,ink,2);line(x+1,76,x-6,69,ink,2);
    }
    board(0,69,192,5);engine(b,s.car==='people');
  }else{
    for(const x of [11,26,51,141,164,178])house(b,x,53);
    for(let j=0;j<3;j++)board(48-j*6,65+j*6,96+j*12,5);
    if(art==='keeper')keeper(c,96,64,'calm');
    else if(art==='bench'){
      board(65,60,63,7);cog(81,44,16,.2);cog(112,40,13,.6);
    }else if(art==='town')house(b,96,59);
    else{
      c.save();c.translate(96,35);c.scale(2,2);
      if(art==='lamp'||art==='wisp')light(b,0,0);else bell(b,0,0);
      stars(b,0,0);c.restore();
    }
  }
}
