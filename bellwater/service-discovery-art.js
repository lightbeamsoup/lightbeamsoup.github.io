// Nia’s field pages. The preview and signed memory share a drawing, with
// a different foreground for each ending. Nothing is saved as an image.
import {brushes,ink,timber,wood,gold,ivory,mint,sea,shadow} from './craft-art.js';

const red='#c74835',sage='#75ad6a',pine='#296365',pale='#a9d6df',slate='#567487';
const {sin,round,abs}=Math;

function roof({box,line},x,y,w,k){
  for(let i=0;i<w;i++){
    const h=round((w/2-abs(w/2-i))*.63);
    box(x+i,y-h,1,h+3,ink);
    if(h>1)box(x+i,y-h+2,1,h,k);
  }
  line(x-1,y,x+w/2,y-w*.315,gold,2);
}
function lamp({box,glow},x,y){
  box(x-4,y-6,9,13,ink);box(x-2,y-4,5,8,gold);box(x-1,y-3,2,6,ivory);
  glow(x,y,18,'#ffad3788');
}
function house(b,x,y,w,k){
  const {box}=b;
  box(x,y-w,2*w,w,ink);box(x+2,y-w+2,w*2-4,w-2,k);
  for(let i=4;i<w*2-4;i+=8){
    box(x+i-1,y-w+4,5,w-5,ink);box(x+i,y-w+5,3,w-8,ivory);
  }
  roof(b,x-3,y-w,w*2+6,k===timber?red:pine);
}

function coast(b,id){
  const {box,disc,glow,line,wash}=b,evening=id==='reed',night=id==='tide';
  wash(0,0,288,86,evening?'#815678':night?'#1f2758':'#398dae',evening?'#ffbc76':night?'#72a2b8':'#feefb1');
  const sun=id==='road'?55:230;
  glow(sun,25,36,'#fff1a573');disc(sun,25,13,ivory);
  for(let i=0;i<27;i++)box((i*73)%288,6+(i*31)%40,night?1:8+i%21,1,'#fff5c694');
  for(let n=0;n<3;n++){
    for(let x=0;x<288;x++){
      const y=round(45+11*n+9*sin(.043*x+2*n)+4*sin(.082*x+n)+2*sin(.71*x));
      box(x,y,1,88-y,[night?'#36466d':'#7a8799',slate,pine][n]);
      if(!n&&y<38)box(x,y,1,38-y,pale);
    }
  }
  for(let i=0;i<17;i++)house(b,i*19-10,80,9+(i*17)%6,i%2?timber:slate);
  box(0,80,288,3,ink);
  wash(0,83,288,43,night?'#245377':sea,ink);
  for(let i=0;i<230;i++){
    const x=i*61%288,y=83+(i*31%43);
    box(x,y,i%9+1,1,abs(x-sun)<i%25?'#ffdb8688':'#a0efff44');
  }
  for(let i=0;i<3;i++){
    const x=98+i*14,y=20-(i%2)*7;
    line(x-4,y,x,y+3,ink);line(x,y+3,x+3,y,ink);
  }
}

function skiff({box,line,disc},x,y,k){
  disc(x,y+1,28,ink,2);
  for(let i=0;i<10;i++)box(x-29+i,y-9+i,58-2*i,1,i>7?ink:i===0?gold:k);
  box(x-2,y-33,3,24,ink);
  line(x+1,y-32,x+1,y-11,wood);box(x+1,y-33,12,6,k);box(x+2,y-32,9,2,ivory);
}
function book({box,line},x,y,k){
  box(x-1,y-1,29,17,ink);
  box(x,y,27,15,k);
  for(const i of [0,26])line(x+i,y,x+13,y+9,timber);
  box(x+11,y+7,5,5,red);
}
function reed(b,choice){
  const {box,disc,line,glow}=b;
  for(let i=0;i<82;i++){
    const left=i%2===0,x=left?i%73:221+i%67,y=108+i%19,h=16+(i*23)%55;
    line(x,y,x+7,y-h,left?pine:ink,3);line(x+1,y,x+8,y-h,sage);
    box(x+6,y-h-5,4,10,wood);box(x+6,y-h-5,2,7,gold);
  }
  for(const x of [84,166]){
    box(x,31,10,80,ink);box(x+2,31,6,78,timber);box(x+3,37,2,66,wood);
    lamp(b,x+5,26);
  }
  b.board(76,32,107,7);
  line(89,64,119,38,ink,4);line(138,38,168,64,ink,4);
  // Polished bell suspended just over the flood.
  disc(130,87,9,ink);disc(130,87,6,wood);box(126,38,7,12,ink);
  for(let i=0;i<37;i++){
    const w=round(9+Math.min(8,i)+Math.max(0,i-23)*.72);
    box(130-w,45+i,w*2,1,ink);box(132-w,45+i,2*w-4,1,timber);
    box(132-w,45+i,w,1,wood);box(137-w,45+i,4,1,gold);
  }
  b.board(101,79,58,6);box(116,59,29,3,gold);box(116,63,29,1,ivory);
  glow(116,66,18,'#ffc96050');
  skiff(b,197,109,choice===1?red:pine);
  if(choice===0){
    house(b,26,111,22,timber);lamp(b,48,100);
  }else if(choice===1){
    skiff(b,78,118,red);lamp(b,87,103);lamp(b,205,94);
  }
}

function road(b,choice){
  const {box,disc,line,board}=b;
  for(let x=0;x<288;x++){
    const y=round(73-0.17*x+4*sin(x*.07));
    box(x,y,1,127-y,slate);box(x,y,1,9,sage);
  }
  for(let i=0;i<135;i++)box(i*41%288,83+i*13%48,i%10+1,2,pine);
  for(let i=0;i<72;i++)box(120+i*41%166,56+i*7%43,i%10+2,2,'#9ac4b758');
  for(const [r,k] of [[43,ink],[40,pale],[37,slate],[29,ink],[24,shadow]]){
    disc(181,87,r,k);box(181-r,87,2*r+1,22,k);
  }
  for(let i=0;i<9;i++){
    const y=95+i*4,w=25+i*5,x=181-i*6;
    box(x-w,y,w*2,4,ink);
    for(let u=1;u<2*w-4;u+=10+i)box(x-w+u,y,9+i,3,i%2?'#a89e8c':'#c5b896');
  }
  for(let x=3;x<295;x+=29){
    line(x,56-.12*x,x+3,43-.12*x,ink,4);
    line(x,54-.12*x,x+20,43-.12*(x+20),ink,2);
  }
  for(const j of [0,10])line(-4,44+j,295,8+j,ink,4);
  line(-4,44,295,8,gold,2);
  line(-4,48,295,12,wood,2);
  for(const x of [139,222])lamp(b,x,79);
  if(choice===0){
    board(62,83,6,37);board(42,70,48,17);
    for(let i=0;i<3;i++)box(50+12*i,75,5,6,ivory);
    house(b,220,110,27,timber);
  }else{
    for(const x of choice===1?[69,99,129]:[79]){
      disc(x,95,15,ink);disc(x,95,12,wood);disc(x,95,9,timber);
      for(let a=-1;a<=1;a++)line(x-10,95-a*8,x+10,95+a*8,gold);
      line(x,85,x,105,gold);
    }
  }
}

function interior(b,id,choice){
  const {box,disc,wash,glow,line,frame,cog,board}=b;
  wash(0,0,288,126,ink,timber);
  for(let i=0;i<13;i++)for(let j=-1;j<11;j++)box(j*30+(i%2?15:0),10*i,28,8,i%2?'#472d39':'#58343a');
  for(const x of [10,87,210,270])board(x,0,7,118);
  for(let i=0;i<4;i++)board(0,100+i*7,288,7);
  if(id==='oven'){
    for(const [r,k] of [[64,ink],[60,wood],[54,timber],[44,ink]]){
      disc(136,82,r,k);box(136-r,82,2*r+1,23,k);
    }
    for(let i=0;i<60;i++){
      const x=106+i,h=8+round(12*Math.sin(i*.24)**2+6*Math.sin(i*7.7));
      box(x,102-h,1,h,red);box(x,102-h*.6,1,h*.6,gold);
    }
    glow(136,87,55,'#ffc24394');
    for(let i=0;i<3;i++){
      frame(100+i*27,28,21,17,timber);
      for(let j=0;j<=i;j++)line(106+i*27+5*j,40,108+i*27+5*j,32,ivory,2);
    }
    for(let i=0;i<3;i++){
      const x=46+i*27;
      disc(x,107,13,timber,8);disc(x,105,12,gold,6);
      for(let j=0;j<=2;j++)line(x-7+j*5,105,x-4+j*5,101,ivory,2);
    }
    if(choice===1){
      for(let i=0;i<3;i++)book(b,207+i*8,101-16*i,ivory);
    }else{
      disc(222,108,26,ink,7);disc(222,106,24,pale,5);
      if(choice===0)lamp(b,226,91);
    }
  }else{
    frame(22,17,47,62,pale);
    wash(22,17,47,62,'#526991','#ffa960');
    disc(35,60,10,ivory);
    box(45,17,3,62,wood);box(22,48,47,3,wood);
    cog(199,48,30,.9);cog(240,87,20,.3);cog(170,91,14,.25);
    for(const [x,y] of [[102,40],[108,94],[179,75]]){
      disc(x,y,16,ink);disc(x,y,14,wood);disc(x,y,12,pale);
      line(x-8,y+3,x+2,y-7,ivory,3);
      glow(x,y,28,'#ffcf807a');
    }
    const path=[[35,60],[102,40],[108,94],[179,75],[278,choice===1?12:105]];
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i];
      line(x,y,u,v,'#ffbc4e89',6);line(x+1,y+1,u+1,v+1,ivory,2);
    }
    if(choice===0)disc(278,105,9,gold);
  }
  for(const x of [12,273])lamp(b,x,28);
}

function exchange(b,id,choice){
  const {box,disc,line,board,cog}=b;
  if(id==='mail'){
    for(let i=0;i<3;i++){
      const x=56+i*87,y=88+i*6;
      skiff(b,x,y,[sea,sage,red][i]);book(b,x+3,y-24,ivory);
    }
    board(18,109,257,14);
    for(let i=0;i<3;i++){
      const x=105+i*40;
      disc(x,101,18,ink);disc(x,101,15,[sea,sage,red][i]);disc(x,101,9,ivory);
      if(!i){
        for(let j=-7;j<=7;j++)box(x+j,100+2*sin(.6*j),1,3,sea);
      }else if(i===1){
        box(x-1,98,3,10,timber);disc(x,98,5,sage,4);
      }else{
        box(x-4,96,8,11,red);box(x-7,96,14,4,red);box(x-6,105,12,3,red);
      }
    }
    if(choice===0){
      line(0,10,287,23,ink,2);
      for(let i=0;i<13;i++)box(6+22*i,12+i,13,12,[sea,sage,red][i%3]);
    }else if(choice===1)for(let i=0;i<3;i++)book(b,35+i*18,99-i*6,ivory);
  }else{
    for(const x of [67,222]){
      box(x-23,71,46,48,ink);box(x-21,73,42,43,slate);
      box(x-17,75,34,39,pine);box(x-13,74,5,38,mint);
      for(const y of [77,99,110])board(x-24,y,48,4);
      cog(x,65,19,.5);lamp(b,x,39);
    }
    for(const y of [48,81])line(67,y,222,129-y,gold,2);
    for(const x of [72,95,118,141,164,187,210])box(x,82,3,23,wood);
    for(const y of [82,104])board(17,y,254,7);
    if(choice!==undefined){
      box(117,54,46,27,ink);box(120,57,40,22,ivory);
      if(choice===0){
        box(136,59,8,18,red);box(131,64,18,8,red);
      }else for(let i=0;i<5;i++)box(123+i*7,60+i%3,5,16,[pine,red,wood][i%3]);
    }
  }
}

function instrument({box,line,disc},id,n){
  if(id==='oven'){
    for(let i=0;i<n;i++){
      const x=207+14*(i%3),y=104-8*Math.floor(i/3);
      disc(x,y,7,timber,6);disc(x,y-2,6,gold,5);
      line(x-3,y-2,x,y-5,ivory);
    }
  }else if(id==='glass'){
    const angle=i=>i*Math.PI/6;
    disc(199,48,25,ink);
    for(let i=0;i<12;i++){
      disc(199+20*sin(angle(i)),48-20*Math.cos(angle(i)),i%3?1:2,i?gold:ivory);
    }
    line(198,47,198+19*sin(angle(n)),47-19*Math.cos(angle(n)),mint,3);
    disc(199,48,3,gold);
  }else if(id==='tide'){
    const a=Math.floor(n/10),b=n%10;
    for(const [x,value] of [[67,2*a-b],[222,2*b-a]]){
      box(x-22,87,44,35,ink);
      for(let i=-2;i<=2;i++)box(x-16,102-6*i,32,4,i===value?gold:i===2?mint:slate);
      box(x+17,90,4,4,mint);
    }
  }
}
export function paintFind(canvas,id,choice,reading){
  const b=brushes(canvas);
  if(id==='kite')return kite(b,choice);
  if(id==='loft')return loft(b,choice,reading);
  if(id==='oven'||id==='glass')interior(b,id,choice);
  else{
    coast(b,id);
    if(id==='reed')reed(b,choice);
    else if(id==='road')road(b,choice);
    else exchange(b,id,choice);
  }
  if(reading!==undefined)instrument(b,id,reading);
}

// The line leads to the same reel in all three views. The school and ferry
// keep different records after Nia closes the page.
function kite(b,choice){
  const {box,line,disc,board,cog}=b;
  coast(b,'kite');
  function flying(x,y,r,hue){
    for(let j=-r;j<=r;j++){
      const w=round(.73*(r-abs(j)));
      box(x-w,y+j,w*2+1,1,ink);
      if(w>1){box(x-w+1,y+j,w-1,1,j<0?ivory:hue);box(x+1,y+j,w-1,1,j<0?hue:gold)}
    }
    for(let i=0;i<25;i++){
      const u=x+sin(i*.31)*6;
      box(u,y+r+i,2,1,timber);
      if(i%7===2)box(u-3,y+r+i,8,3,hue);
    }
  }
  line(64,54,173,23,ink,2);line(64,54,173,23,ivory);
  for(let i=0;i<37;i++)box(114+i,40+sin(i*.29)*2,1,5,'#3587cd');
  flying(173,23,21,red);
  board(0,115,288,10);
  box(37,43,54,72,ink);box(40,46,48,69,timber);
  for(let i=0;i<8;i++)for(let j=0;j<2;j++)box(42+j*22,48+i*8,20,6,(j+i)%2?wood:'#aa4835');
  board(30,41,68,7);
  line(65,45,65,89,ivory,2);
  cog(65,89,22,.4);
  disc(65,89,12,ink);disc(65,89,9,gold);disc(65,89,5,timber);
  line(65,88,88,98,ivory,3);disc(89,99,5,ink);disc(89,99,3,wood);
  if(choice===0){
    house(b,208,115,26,timber);
    line(234,79,251,32,ink);flying(251,32,13,pine);
    book(b,197,115,ivory);
  }else if(choice===1){
    board(116,104,160,8);
    line(126,82,280,45,ink,2);
    for(let i=0;i<9;i++){
      const x=132+17*i,y=81-4*i;
      box(x,y,14,19,ivory);
      for(let j=0;j<5;j++)box(x+2+2*j,y+11-j%2*6,1,5+j%2*6,red);
    }
  }
}
function loft(b,choice,n){
  const {box,line,disc,glow,board,cog,wash}=b;
  wash(0,0,288,126,shadow,timber);
  for(let i=0;i<18;i++)board(i*17,0,15,124);
  for(const i of [0,71,218,279])box(i,0,8,126,shadow);
  disc(180,31,31,ink);disc(180,31,27,pale);disc(186,34,18,ivory);
  box(178,4,5,56,timber);box(152,29,56,5,timber);glow(188,40,63,'#fff69ca8');
  for(let i=0;i<49;i++)box(158+i,27,1,77,'#fff6823d');
  for(const i of [36,252]){
    cog(i,24,15,.3);
    for(let j=0;j<8;j++){disc(i,41+6*j,4,ink);disc(i,41+6*j,2,gold)}
  }
  board(16,92,258,10);
  for(let i=0;i<7;i++){
    const x=36+36*i;
    box(x-2,95,5,7,i===4?mint:ink);
    if(choice===1){
      for(let j=-3;j<=3;j++){
        const top=51+6*sin(i+j);
        line(x+4*j,84,x+4*j+j,top,sage,2);
        disc(x+4*j+j,top,2,gold,6);
      }
    }
  }
  const u=36+(n??(choice===undefined?0:4))*36;
  if(choice===1)board(20,83,250,8);
  else{
    for(const x of [u-9,u+9]){disc(x,87,5,ink);disc(x,87,3,gold)}
    board(u-16,72,32,10);box(u-13,67,26,5,shadow);
    if(choice===0)for(let i=0;i<4;i++){
      const x=86+i*38;
      board(x,74,26,14);
      for(let j=0;j<4;j++){line(x+j*6,73,x+j*6-4,63,sage,2);disc(x+j*6-4,62,4,mint,2)}
    }
  }
  board(0,119,288,7);lamp(b,8,77);lamp(b,280,77);
}
