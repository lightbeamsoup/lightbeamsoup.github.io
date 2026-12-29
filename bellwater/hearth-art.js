// The six family plates share the clothes, keepsakes and colours of the
// older family album. Each live illustration also serves as a playing board.
import {brushes,ink,shadow,wood,timber,gold,sea,ivory,mint} from './craft-art.js';
import {lanes,tilt,chairs,aimed,directions,canLand} from './hearth-rules.js?v=31';
const {round,sin,PI}=Math;
const reed='#85b64b',fern='#297660',pine='#134054',aqua='#42b9ac',peach='#ffba75',
  blush='#ed8357',red='#c73741',rust='#99313c',blue='#374875',sky='#8edfe5',
  ice='#d8fcff',slate='#476783',cream='#ffe286',violet='#64568a';
const faces={
  Mara:[cream,'#da7733',fern,pine,gold],
  Nia:[gold,'#d85b32',aqua,fern,red],
  Jo:['#b54b31','#6e2939',wood,timber,sea],
  Fen:[slate,ink,sea,pine,peach],
  Orin:[red,rust,sea,pine,ice],
  Tess:['#a94039',rust,red,timber,cream],
  Eira:[ice,'#799bd0',violet,blue,mint],
  relief:[slate,blue,blue,ink,gold]
};
// A raised hand, posture, braid, hat and tools distinguish each sitter.
function sitter(b,x,y,name,scale=1,face=1,wave=0){
  const {box,line,disc,c}=b;
  const [hair,low,coat,fold,scarf]=faces[name]||faces.relief;
  c.save();c.translate(x,y);c.scale(scale*face,scale);
  const goggle=name==='Jo'||name==='Tess'||name==='Fen';
  const bun=name==='Mara'||name==='Nia'||name==='Jo';
  disc(0,23,16,ink,18);disc(0,23,14,fold,17);disc(4,23,10,coat,15);
  box(-7,26,18,9,fold);box(-6,28,16,6,coat);
  if(goggle){box(-6,20,17,15,ink);box(-5,21,15,12,blue);box(1,21,1,12,sky)}
  if(name==='Mara'){line(-7,14,2,24,gold,2);line(2,24,9,13,gold,2);disc(3,24,3,ink);disc(3,24,2,mint)}
  line(-9,9,-13,18,ink,5);line(-9,10,-12,17,scarf,3);
  disc(1,12,14,ink,5);disc(1,12,12,scarf,3);box(7,11,4,2,ivory);
  if(bun){
    for(let i=0;i<(name==='Nia'?3:6);i++){
      const u=-11-i%2*2,v=i*5-3;
      disc(u,v,5,ink);disc(u,v,4,low);disc(u-1,v-1,3,hair,2);
    }
    disc(-10,-9,7,ink);disc(-10,-9,6,low);disc(-11,-11,4,hair,3);
    box(-14,-8,5,2,mint);
  }
  disc(0,-2,14,ink,15);disc(0,-2,13,low,14);disc(0,-4,12,hair,11);
  disc(4,1,10,blush,10);disc(5,1,9,peach,9);
  disc(-6,3,3,peach,3);box(-7,3,2,1,blush);box(-7,6,2,2,mint);
  line(-8,-1,2,-10,low,4);line(-8,-3,2,-12,hair,4);
  line(3,-9,10,-5,low,3);line(3,-10,10,-6,hair,3);box(-4,-13,6,1,ivory);
  if(goggle){
    if(name==='Fen'){disc(0,-13,12,ink,5);disc(0,-13,11,sea,4);box(-14,-12,29,5,pine)}
    line(-10,-6,10,-10,ink,3);
    for(const u of [1,10]){
      const v=u===1?-8:-10;
      disc(u,v,5,ink);disc(u,v,4,gold);disc(u,v,3,pine);box(u-2,v-2,3,2,mint);
    }
  }else if(name==='Orin'||name==='relief'){
    disc(0,-11,15,ink,7);disc(0,-12,13,hair,5);box(-10,-8,28,4,ink);box(-10,-8,28,2,gold);
  }else{
    line(-12,-6,-8,-2,fern,2);disc(-7,-2,3,pine);disc(-7,-2,2,mint);box(-7,-3,1,2,ivory);
  }
  for(const u of [1,10]){
    box(u-1,-2,4,1,timber);box(u,1,2,4,ink);box(u,1,1,1,ivory);box(u-2,5,3,1,blush);
  }
  box(5,7,3,1,shadow);box(8,6,1,1,shadow);
  // The nearer sleeve bends towards the centre of the action.
  const u=wave?17:7,v=wave?12+wave:27;
  line(-10,20,-4,26,ink,7);line(-4,26,u,v,ink,6);
  line(-9,21,-3,27,coat,4);line(-3,27,u+1,v+1,coat,4);
  disc(u+3,v+2,4,ink);disc(u+3,v+2,3,peach);box(u+2,v,3,1,ivory);
  c.restore();
}
function sparkle({box,disc,glow},x,y){
  glow(x,y,14,'#ffdc688f');disc(x,y,5,timber);disc(x,y,4,gold);
  box(x-6,y-1,13,3,gold);box(x-1,y-7,3,15,gold);box(x,y-5,1,11,ivory);box(x-4,y,9,1,ivory);
}
function lantern({box,disc,glow,line},x,y,long,lit=true){
  if(long)line(x,y,x,y-long,ink,2);
  disc(x,y-6,4,ink);disc(x,y-6,2,wood);
  box(x-6,y-5,13,14,ink);box(x-5,y-4,11,12,lit?gold:slate);
  box(x-3,y-3,6,10,lit?ivory:blue);box(x+1,y-4,1,10,wood);
  for(const j of [-6,6]){box(x-7,y+j,15,3,ink);box(x-6,y+j,13,1,wood)}
  if(lit)glow(x,y,28,'#ffb83c96');
}
function valley(b,night,xSun=240){
  const {box,wash,glow,disc}=b;
  wash(0,0,384,93,night?'#151f4d':'#4395b6',night?'#9879a5':'#ffd88f');
  for(let i=0;i<55;i++)box(i*57%384,i*83%53,night?1:5+i%21,1,i%2?'#fff9e157':'#d2ffff9a');
  disc(xSun,24,14,night?ice:ivory);glow(xSun,24,52,night?'#afd6ff75':'#ffe785ae');
  for(let j=0;j<3;j++)for(let i=0;i<384;i++){
    const y=round(41+15*j+9*sin(i*.048+j*2)+7*sin(i*.087)+3*sin(i*.218+j)+sin(13*i));
    box(i,y,1,97-y,(night?[violet,blue,'#1e3659']:['#718b98','#386778',pine])[j]);
    if(j===0&&y<39)box(i,y,1,(40-y)*.43,night?'#abc7f3':'#fff1cc');
    if(j===2&&i%3===0)box(i,y-i%9,2,10,night?'#1e3659':pine);
  }
}
function water(b,y,night,time){
  const {wash,box}=b;
  wash(0,y,384,180-y,night?'#36567d':'#218c95',night?'#0e203c':'#194054');
  for(let i=0;i<325;i++){
    const x=(i*113+3*sin(time*.8+i))%386,Y=y+(i*43+i*i*11)%Math.max(2,180-y);
    box(x,Y,2+i%12,1,i%4?'#a4fffc3d':'#07203487');
  }
  box(0,y,384,1,ice+'77');
}
function village(b,x,y,tint,windows=3){
  const {box,line,disc}=b;
  const w=windows*8+4;
  box(x-2,y-16,w+4,17,ink);box(x,y-14,w,13,timber);
  for(let i=0;i<windows;i++){box(x+3+i*8,y-12,5,8,ink);box(x+4+i*8,y-11,3,6,gold)}
  for(let i=0;i<9;i++){
    box(x+5-i,y-24+i,w-10+2*i,2,ink);box(x+6-i,y-24+i,w-12+2*i,1,i%3===2?shadow:tint);
  }
  line(x+w/2,y-24,x+w/2,y-32,ink);box(x+w/2,y-32,7,3,red);disc(x+w/2,y-24,2,gold);
}
function hull({box,disc,line},x,y,width,k){
  const w=round(width*.5);
  disc(x,y+5,w+5,'#adf5e658',3);
  for(let j=0;j<8;j++){box(x-w+j,y-4+j,2*w-2*j,1,ink);box(x-w+2+j,y-4+j,2*w-4-2*j,1,j===1?gold:k)}
  line(x-w-1,y-5,x+w,y-5,ink,2);line(x-w,y-5,x+w-1,y-5,wood);
}
function drift(b,t,ctx,time){
  const {box,line,disc,label}=b;
  valley(b,false,255);water(b,48,false,time);
  for(let i=0;i<5;i++)village(b,113+i*34,48,i%2?sea:red);
  for(let i=0;i<57;i++){
    const x=(i*37)%153,y=(i*i*29)%20;
    disc(x,y,11,i%3?fern:pine,8);box(x,y+5,2,5+i%21,fern);box(x+2,y+3,1,7+i%11,reed);box(x,y-3,5,2,reed);
  }
  b.board(-4,138,121,45);sitter(b,25,65,'Mara',1.55,1,1);sitter(b,75,92,'Nia',1.35);
  b.board(-8,141,112,11);b.board(-4,156,95,9);lantern(b,12,135,0);
  for(const [i,col] of lanes.entries())for(let j=0;j<3;j++){
    const x=140+i*43,y=73+j*38,live=i===t.col,key=col[j];
    if(live){box(x-20,y-17,41,35,ink);box(x-19,y-16,39,33,gold);box(x-17,y-14,35,29,pine)}
    else {box(x-17,y+15,35,1,'#bcf8ea60');box(x-20,y-13,1,24,'#bcf8ea60')}
    if(key==='#'){
      disc(x,y+5,16,ink,6);disc(x,y+4,15,fern,5);
      for(let u=-10;u<12;u+=4){line(x+u,y+3,x+u+2,y-5-u%4,reed,2);box(x+u+2,y-7,2,4,gold)}
    }else if(key==='★'){if(i>=t.col)sparkle(b,x,y)}
    else if(key!=='.')label(x,y,key,ivory,17);
    if(i===5&&j===2){b.board(x-11,y+8,36,7);b.board(x-4,y+1,27,5)}
  }
  const u=97+t.col*43,v=79+t.row*38+sin(time*2);
  hull(b,u,v,32,red);line(u,v-6,u,v-22,ink,2);
  for(let i=0;i<14;i++)box(u+2,v-21+i,2+i,1,ivory);
  for(let i=0;i<t.marks;i++)sparkle(b,u-8+i*15,v-18);
  if(t.done&&ctx.facts.hearthNia==='light')lantern(b,u,v-16,0);
}
function door(b,t,ctx,time){
  const {box,line,disc,wash,frame,label,glow,cog}=b;
  wash(0,0,384,180,'#14253e','#704048');
  for(let j=0;j<12;j++)for(let i=0;i<11;i++){
    const x=i*38-j%2*20,y=j*15;
    box(x,y,36,14,j%2?'#462f45':'#533544');box(x+1,y,34,1,timber);
  }
  // Foundry hearth and turning drive behind Fen's workbench.
  for(let i=0;i<6;i++)disc(279,78,54-4*i,[ink,wood,timber,ink,rust,red][i]);
  box(245,74,68,38,red);
  for(let j=0;j<30;j++){
    const h=round(13+15*(1+sin(time*2+j*2))*.5+j%8);
    box(249+j*2,100-h,3,h,j%3?gold:ivory);
  }
  glow(277,83,83,'#ff8c44b0');
  cog(210,30,27,time*.24);cog(181,61,15,-time*.44);
  for(const x of [175,352])lantern(b,x,20,27);
  sitter(b,337,64,'Fen',2,-1,2);sitter(b,237,85,'Jo',2,-1);
  for(let j=0;j<5;j++)b.board(-3,135+j*10,396,9);
  // A hinged model on the bench. The off-square panel moves under load.
  frame(14,13,133,129,pine);frame(22,21,116,114,'#244151');
  const d=tilt(t)*2;
  for(let i=0;i<98;i++){
    const y=32+round(i*d/98);
    box(30+i,y,1,93,ink);box(30+i,y+2,1,89,i%14?timber:wood);
    if(i%19===1)box(30+i,y+11,1,59,'#c98750aa');
  }
  for(const v of [44,107]){
    box(22,v,28,9,ink);box(22,v+1,26,6,gold);disc(40,v+4,2,ink);
    for(let j=0;j<(v===44?t.top:t.foot);j++)box(22+j*7,v+11,5,6,mint);
  }
  line(38,115,119,40+d,ink,7);line(39,116,120,41+d,wood,4);
  disc(115,82+d,6,ink);disc(115,82+d,4,gold);
  if(t.load){
    for(const x of [93,122])line(115,82+d,x,95+d,ivory,2);
    frame(90,95+d,36,21,red);box(91,96+d,34,6,wood);box(104,100+d,7,7,gold);
  }
  frame(147,113,76,31,ink);label(185,127,d?Math.abs(d/2)+' low': 'CLEAR',d?gold:mint,12);
  for(const [x,n] of [[44,t.top],[113,t.foot]]){
    frame(x-30,152,59,20,ink);label(x,162,(x===44?'Top ':'Foot ')+n);
  }
  for(let i=0;i<3;i++)cog(254+36*i,154,11,i);
  if(t.done&&ctx.facts.hearthJo==='chime')lantern(b,185,90,34);
}
function boat(b,t,ctx,time){
  const {line,box,disc,glow,label}=b;
  valley(b,false,195);water(b,92,false,time);
  for(let i=0;i<11;i++){
    const x=i*38;line(x,90,x,100,ink,3);box(x,86,32,5,wood);
    line(x+1,91,x+17,96,timber,2);line(x+17,96,x+32,90,timber,2);
  }
  // Three distinctive landings on the opposite shore.
  for(const [i,name] of ['School','Oven','Shed'].entries()){
    const x=58+i*134,open=canLand(t,i);
    if(!i){
      box(x-12,23,23,45,blue);box(x-7,27,13,18,ivory);
      for(let j=1;j<17;j++)box(x-j,j+8,2*j,1,red);
      disc(x,35,7,ink);disc(x,35,6,ivory);line(x,35,x,30,timber,2);line(x,35,x+4,34,timber,2);
    }
    if(i===1){
      box(x-10,41,12,31,timber);box(x-11,40,14,5,ink);
      for(let j=0;j<7;j++)disc(x-5+j*3,37-j*4,4+j%4,'#f7fffb8e',3+j%3);
    }
    if(i===2){
      line(x+23,38,x+23,84,ink,5);line(x-9,40,x+44,40,wood,3);line(x+35,41,x+35,68,ink);b.cog(x+35,67,7,0);
    }
    for(let j=0;j<3;j++)village(b,x+j*33-49,84-(j===1?10:1),[red,wood,sea][i]);
    if(!t.done){
      box(x-46,44,92,20,ink);label(x,54,t.landed.includes(i)?name+' ✓':name+' · '+(open?'open':'low'),open?mint:ivory,11);
    }
  }
  // The tilted prow, the ferryman's oar and Nia taking the tiller.
  const y=sin(time*1.8);
  hull(b,158,161+y,279,red);
  for(let j=0;j<3;j++)b.board(31,140+j*6+y,246,6);
  sitter(b,68,95+y,'Orin',1.62);
  sitter(b,156,108+y,'Nia',1.35,1,2);
  line(12,93+y,299,93+y,timber,2);
  for(let j=0;j<90;j++){
    const x=29+j*2,v=73+y+round(5*sin(j*.043));
    box(x,v,2,11,j%12<6?red:cream);box(x,v+10,2,2,ink);
  }
  box(29,77+y,5,68,ink);box(30,81+y,2,60,wood);
  lantern(b,109,104+y,24,t.power);
  line(155,126+y,253,169+y,ink,5);line(155,126+y,253,169+y,wood,3);
  line(244,165+y,269,176+y,timber,6);
  const x=227,v=128+y;
  if(t.aboard===0||t.done)sitter(b,x,v-13,'relief',.81,-1);
  if(t.aboard===1){
    for(let j=0;j<4;j++){disc(x+j*11-15,v,11,ink,8);disc(x+j*11-15,v,9,gold,7)}
    b.board(x-27,v,55,10);
  }
  if(t.aboard===2){line(x-21,v,x+21,v,slate,5);for(const u of [-18,18])b.cog(x+u,v,11,0)}
  b.board(298,142,89,36);box(308,97,8,72,ink);box(310,100,3,68,wood);
  lantern(b,312,105,0);
  if(!t.done){box(316,143,68,26,ink);label(349,156,'Bell '+(t.bell+1),gold,12)}
  glow(85,73,32,'#ff9e4452');
}
function table(b,t,ctx,time){
  const {line,box,disc,wash,frame,label,glow}=b;
  wash(0,0,384,180,'#291e42','#af6145');
  for(let i=0;i<25;i++)box(i*17,0,1,130,timber);
  // Snow against a diamond window, copper saucepan on the range.
  frame(101,2,173,84,blue);frame(108,8,159,71,'#232e5b');
  disc(142,36,13,ice);glow(142,36,31,'#feefff70');
  for(let j=0;j<136;j++)box(109+j*23%155,8+(j*7+time*9+j*j)%69,2,1,'#edffff9d');
  for(let i=0;i<5;i++)village(b,112+i*31,79,i%2?red:sea);
  for(let i=0;i<6;i++)box(107+i*32,4,4,79,timber);
  box(103,45,171,4,timber);
  box(305,17,56,110,ink);box(308,20,50,105,timber);
  for(let j=0;j<4;j++)box(311+j*13,21,11,96,wood);
  disc(348,72,4,gold);box(313,34,42,2,ivory);
  box(32,0,25,45,ink);box(8,48,73,74,ink);
  disc(44,50,36,ink,21);disc(44,64,24,timber);
  for(let j=0;j<20;j++){
    const h=19+sin(time*4+j)*9;
    box(25+j*2,79-h,2,h,j%3?red:gold);
  }
  glow(46,62,65,'#ff923d9e');lantern(b,192,22,38);
  const list=chairs(ctx);
  for(let i=0;i<4;i++){
    const x=60+i*87,seat=t.seats[i],who=list[seat];
    frame(x-28,73,56,58,timber);
    if(who)sitter(b,x,72+(i%2)*7,who,1.6,i<2?1:-1,t.full?2:0);
    else {disc(x,92,15,ink);disc(x,92,13,wood);label(x,92,i+1+'',ivory,15)}
  }
  for(let i=0;i<7;i++)b.board(0,119+i*10,384,9);
  for(let i=0;i<4;i++){
    const x=60+i*87,seat=t.seats[i],who=list[seat],lit=seat!==undefined;
    disc(x,139,25,ink,6);disc(x,135,19,ivory,8);disc(x,132,20,shadow,7);
    disc(x,131,18,lit?gold:blue,5);
    if(lit)for(let j=0;j<9;j++)box(x-7+sin(time*2+j*.6)*3,128-j*2,2,2,'#fff3cb8a');
    if(t.passed?.includes(seat)){
      if(who==='Jo'){
        line(x+16,119,x+28,99,ink,5);line(x+17,120,x+28,100,ice,3);
        line(x+15,121,x+20,114,wood,4);
      }else if(who==='Nia'){
        frame(x+9,101,23,18,ivory);box(x+20,101,1,18,wood);
        for(let j=0;j<4;j++)box(x+11,105+3*j,7,1,slate);
        line(x+22,116,x+30,105,fern,2);
      }else{
        line(x+19,123,x+26,93,pine,4);line(x+20,123,x+26,93,reed,2);
        line(x+24,109,x+15,95,fern,3);line(x+24,113,x+34,98,reed,3);
      }
    }
    if(!t.done)label(x,157,who||'Seat '+(i+1),lit?mint:ivory,11);
  }
  for(const v of [13,371])lantern(b,v,137,0);
  if(t.done){disc(190,155,29,ink,8);disc(190,149,26,wood,11);disc(190,146,21,gold,7);for(let i=0;i<3;i++)line(175+i*11,145,181+i*11,148,ivory,2)}
}
function signal(b,t,ctx,time){
  const {box,line,disc,label,glow,c}=b;
  valley(b,true,81);water(b,90,true,time);
  for(let i=0;i<7;i++)village(b,93+i*32,89,i%2?sea:violet);
  // A glass school tower on the cliff. Its three windows light in sequence.
  for(let j=0;j<79;j++){
    const w=13+j*.15;
    box(284-w,36+j,2*w,1,ink);box(286-w,36+j,2*w-5,1,j%10===0?wood:slate);
  }
  for(let j=1;j<23;j++)box(284-j,4+j,2*j,1,j%4?red:rust);
  for(let j=0;j<3;j++){
    box(274,30+j*24,20,18,ink);box(276,33+j*24,16,13,t.lit?ivory:blue);
    if(t.lit)glow(284,34+j*24,34,'#ffdb5788');
  }
  box(254,45,56,4,ink);box(255,45,55,1,ivory);
  b.board(0,156,381,26);
  sitter(b,35,102,'Jo',1.75,1,1);sitter(b,351,107,'Nia',1.58,-1,3);
  lantern(b,90,142,30);lantern(b,193,149,0);
  const locations=[[149,43],[149,128],[284,128],[284,39]];
  line(92,43,149,43,gold,3);
  let live=true;
  for(let i=0;i<3;i++){
    const [x,y]=locations[i],right=t.angles[i]===aimed[i];
    const [u,v]=locations[i+1];
    line(x,y,u,v,ink,5);
    if(live&&right){line(x+1,y+1,u+1,v+1,gold,3);line(x+1,y+1,u+1,v+1,ivory)}
    live=live&&right;
  }
  for(let i=0;i<3;i++){
    const [x,y]=locations[i],j=t.angles[i],right=j===aimed[i];
    disc(x,y,22,ink);disc(x,y,20,right?gold:slate);disc(x,y,18,pine);
    c.save();c.translate(x,y);c.rotate(j*PI/2);
    box(-2,-10,5,23,right?mint:ivory);
    for(let u=0;u<9;u++)box(-u,-14+u,1+2*u,1,right?mint:ivory);
    c.restore();
    if(!t.done)label(x,y+30,directions[j],ivory,10);
    if(right)glow(x,y,35,'#fddd6686');
  }
  lantern(b,92,43,55);
}
function key(b,t,ctx,time){
  const {box,line,disc,label,glow,c}=b;
  valley(b,false,195);water(b,88,false,time);
  for(let i=0;i<12;i++)village(b,8+i*34,87,i%3?red:sea);
  // Sheltered classroom under the viaduct. A double arch frames the pupils.
  for(const x of [95,287]){
    for(let i=-95;i<=95;i++){
      const y=round(76-Math.sqrt(Math.max(0,95*95-i*i))*.62);
      box(x+i,0,1,y,ink);box(x+i,y-10,1,6,timber);box(x+i,y-4,1,2,gold);
      if(i%15===0)box(x+i,y-10,1,6,ink);
    }
  }
  for(const x of [0,187,374]){box(x,4,10,141,ink);box(x+3,12,2,116,wood)}
  for(const x of [22,359])lantern(b,x,49,52);
  for(const x of [51,330])b.board(x-27,120,52,27);
  sitter(b,58,78,'Mara',2.03,1,2);sitter(b,319,78,ctx.facts.hearthMentor==='orin'?'Orin':'Tess',1.98,-1);
  for(let i=0;i<4;i++)b.board(-9,136+i*13,406,12);
  const jo=t.lead==='jo';
  sitter(b,130,60,jo?'Jo':'Nia',2.1,1,1);
  sitter(b,244,60,jo?'Nia':'Jo',2.1,-1,1);
  const y=77+sin(time*2)*1.4;
  disc(188,y,15,ink);disc(188,y,13,gold);disc(188,y,10,sky);
  for(const d of [-1,1]){
    c.save();c.translate(188+d*8,y+11);c.rotate(-d*.3);
    box(-5,0,11,36,ink);box(-3,0,7,33,gold);box(-1,3,2,28,ivory);
    for(const v of [19,26])box(3,v,7,5,gold);
    c.restore();
  }
  glow(188,y+22,41,'#ffeb784c');
  if(t.done){
    b.frame(96,137,185,32,ink);
    label(188,153,jo?'Jo’s first class':'Nia’s first class',gold,14);
    return;
  }
  if(t.lead){
    b.frame(23,137,334,33,ink);
    for(let i=0;i<3;i++){
      const n=t.work[i],u=82+110*i;
      if(n===undefined){disc(u,153,8,slate);label(u,153,String(i+1));continue}
      label(u,154,(jo?['Outer','Pin','Inner']:['Willow','Mill','Landing'])[n],mint,13);
    }
    return;
  }
  for(const [x,k,name] of [[19,'boat','Boat'],[220,'tower','Tower']]){
    const prep=t.left===k||t.left==='both';
    b.frame(x,138,146,31,prep?sea:ink);
    label(x+33,154,name,ivory,12);
    for(let i=0;i<3;i++){
      disc(x+75+i*26,154,10,timber);disc(x+75+i*26,154,8,i<t[k]?mint:i===t[k]&&prep?gold:shadow);
    }
  }
}
const plates={hearthDrift:drift,hearthDoor:door,hearthBoat:boat,hearthTable:table,hearthSignal:signal,hearthKey:key};
export function illustrate(c,id,t,ctx,time){
  c.save();
  try{plates[id](brushes(c.canvas),t,ctx,time)}finally{c.restore()}
}
