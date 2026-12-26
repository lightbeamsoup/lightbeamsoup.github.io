// The old pumping hall. Coordinates are in native 384 × 180 pixels.
const {round, sqrt, cos, sin, abs, PI} = Math;
const ink='#101d30', deep='#142e41', teal='#19616a', jade='#3ba493';
const plum='#472e41', oxide='#8e4933', brass='#d88437', gold='#ffbf54', cream='#ffe9a0', aqua='#86ffe5';

function brushes(c) {
  function rect(x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,u,v,color,b=1) {
    const n=Math.max(1,abs(x-u),abs(y-v));
    for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,b,b,color);
  }
  function disc(x,y,r,color,h=r) {
    for(let i=-h;i<=h;i++) {
      const w=round(r*sqrt(1-i*i/h/h));
      rect(x-w,y+i,w*2+1,1,color);
    }
  }
  function glow(x,y,r,col,alpha='ad') {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+alpha);g.addColorStop(1,col+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  function wash(x,y,w,h,...cols) {
    const g=c.createLinearGradient(x,y,x,y+h);
    cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));
    rect(x,y,w,h,g);
  }
  return {rect,line,disc,glow,wash};
}

export function paintFoundry(c) {
  c.save();
  const {rect,line,disc,glow,wash}=brushes(c);
  let seed=67;
  const dice=n=>Math.floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  const pick=options=>options[dice(options.length)];
  function foliage(x,y,w,h,lit=false) {
    const colors=lit?['#235253','#356854','#799055','#c4ae5e']:['#0e303b','#124947','#206254','#377753'];
    disc(x,y,w,colors[0],h);
    for(let j=0;j<w*h*.75;j++){
      const u=dice(2*w)-w,v=dice(h+3);
      const a=y-round(h*sqrt(1-u*u/w/w))+v;
      rect(x+u,a,1+dice(3),1+dice(2),colors[1+dice(v<2?3:2)]);
      if(!v&&dice(8)===0)rect(x+u,a-1,1,2,pick([gold,'#ff8964','#ffa079']));
    }
  }
  // A late summer evening in the valley beyond the spillway.
  wash(0,0,384,112,'#395c89','#cb7290','#ffa15f','#ffde85','#f7cea1');
  for(let j=0;j<38;j++){
    const x=88+dice(206),y=15+dice(38);
    rect(x,y,3+dice(24),1+dice(2),'#ffc5819c');
    rect(x-4,y+2,8+dice(21),1,'#ffe89480');
  }
  glow(174,46,55,'#ffce65','ff');disc(174,45,13,'#fff3a5');
  glow(173,45,21,'#fffcc1');
  // Three ridges, with snow on the shoulders of the highest summit.
  for(let j=0;j<3;j++){
    let offset=0;
    for(let x=70;x<303;x++){
      offset=offset*.78+dice(3)-1;
      const ridge=Math.min(62,25+abs(x-127)*.83,40+abs(x-110)*.85,37+abs(x-238)*.9,46+abs(x-213)*.6);
      const top=j===0?ridge:63+j*6-abs(x-175)*.17+sin(x*.12+j*3)*5;
      const y=round(top+offset);
      rect(x,y,1,105-y,['#ac6881','#805478','#554768'][j]);
      if(!j&&y<42){
        rect(x,y,1,Math.max(1,(42-y)*.44+dice(4)),x>125?'#f5b893':'#d48388');
      }
      if(j===2)rect(x,y-dice(6),1,9,'#554768');
    }
  }
  glow(174,55,58,'#ffb15c','b0');
  for(const [x,y] of [[146,27],[154,31],[161,26],[205,40]]){
    line(x-3,y-1,x,y+1,'#714055');line(x,y+1,x+3,y-1,'#714055');
  }
  for(let i=0;i<46;i++){
    const x=76+dice(216), y=81-Math.abs(x-170)*.1;
    foliage(x,y,4+dice(8),2+dice(6),true);
  }
  function house(x,y,w,h,tower=false){
    rect(x-w,y,w*2+1,h,'#834d4c');rect(x-w,y,w+2,h,'#e69765');
    rect(x-w,y+1,2,h-1,'#ffc077');
    rect(x-w-1,y,w*2+3,2,'#703748');
    const height=tower?17:w+2;
    for(let i=0;i<=height;i++) {
      const a=round((w+2)*(height-i)/height);
      rect(x-a,y-i,a*2+1,1,'#842d3e');
      rect(x-a,y-i,a+1,1,'#cf4a31');
      rect(x-a,y-i,1,1,'#ffad63');
    }
    for(let j=4;j<h-1;j+=6){
      rect(x-w+3,y+j,2,3,'#743d47');rect(x+3,y+j,2,3,'#ffc95b');
    }
    if(tower){
      rect(x,y-22,1,6,plum);rect(x+1,y-22,6,2,'#bc3929');
      disc(x,y+5,3,'#86412d');disc(x,y+5,2,cream);rect(x,y+3,1,3,plum);
    }
  }
  house(127,59,5,19,true);house(118,66,6,14);house(139,70,6,9);
  house(234,51,6,25,true);house(252,64,8,15);house(215,68,6,11);house(249,70,7,9);
  for(let i=0;i<21;i++) {
    const x=pick([104,202])+dice(62);
    foliage(x,80,4+dice(5),2+dice(3),true);
  }
  wash(83,80,218,30,'#f19b68','#b96568','#4e526a','#1d4455');
  for(let j=0;j<145;j++)rect(90+dice(180),80+dice(23),2+dice(10),1,pick(['#ffc07391','#66395776','#24435699']));
  for(let j=0;j<25;j++)rect(174-dice(j+5),80+j,4+dice(8+j),1,'#fff09788');
  // Millhouse on the near bank, its paddles just dipping into the river.
  rect(209,69,61,19,'#65434a');rect(216,69,42,16,'#ac6051');
  for(let j=0;j<9;j++)rect(210+j*6,69,2,18,'#513848');
  for(let i=0;i<13;i++){
    rect(205+i,69-i,62-i*2,1,'#713143');
    rect(206+i,69-i,30-i,1,i%3?'#b03f33':'#973735');
    rect(206+i,69-i,2,1,'#ed8053');
  }
  for(let j=0;j<6;j++)rect(219+j*6,72,3,5,'#ffbd60');
  rect(207,86,62,4,plum);
  const wheelX=197,wheelY=78;
  for(let i=0;i<16;i++){
    const a=i*PI/8;
    const dx=cos(a),dy=sin(a);
    if(i%2===0)line(wheelX,wheelY,wheelX+15*dx,wheelY+15*dy,'#603545',2);
    const x=wheelX+15*dx,y=wheelY+15*dy;
    line(x,y,wheelX+15*cos(a+PI/8),wheelY+15*sin(a+PI/8),'#533044',3);
    line(x,y,wheelX+15*cos(a+PI/8),wheelY+15*sin(a+PI/8),'#d77a4c');
    rect(x-1,y-1,4,4,'#5b3342');rect(x-1,y-1,3,1,'#ec9654');
  }
  disc(wheelX,wheelY,5,plum);disc(wheelX,wheelY,3,brass);disc(wheelX,wheelY,1,cream);
  for(let j=0;j<15;j++)rect(183+dice(24),92+dice(5),1+dice(6),1,'#feba82');
  wash(92,76,170,32,'#1c385000','#10374c85');
  // Interior wall and two stone piers framing the large central opening.
  for(let j=0;j<12;j++)for(let i=-1;i<18;i++){
    const x=i*23+(j%2)*11,y=j*10;
    if(x>76&&x<261)continue;
    rect(x,y,23,10,ink);rect(x+1,y+1,22,9,pick(['#253f51','#1c344a','#20384e']));
    rect(x+1,y+1,22,1,'#31515d');rect(x+2+dice(14),y+3+dice(5),6,1,'#142d4377');
  }
  for(let i=-90;i<=90;i++){
    const u=abs(i)/90, y=8+round(58*(1-sqrt(1-u*u)));
    rect(175+i,0,1,y,ink);
    rect(175+i,y-17,1,12,'#264655');rect(175+i,y-9,1,2,'#375461');
    rect(175+i,y-4,1,1,'#ae643d');rect(175+i,y,1,1,'#dda461');
    if(i%13===0)line(175+i,y-5,175+i*1.13,y-18,ink,2);
  }
  for(const x of [85,265]){
    for(let i=0;i<10;i++){
      rect(x-9,7+i*11,19,11,ink);rect(x-8,8+i*11,17,10,'#284354');
      rect(x-6,8+i*11,3,10,'#365661');rect(x+(x===85?8:-8),8+i*11,1,10,'#c98054');
    }
    for(const [y,w] of [[49,14],[53,12],[92,12],[96,14]]){
      rect(x-w,y,2*w+1,5,ink);rect(x-w+1,y,2*w-1,3,'#4d6464');rect(x-w,y,2*w+1,1,'#d89954');
    }
  }
  // Riveted brass and verdigris conduits in the penumbra.
  function pipe(x,y,end,r,vertical,coated=false){
    const colors=coated?[ink,'#18404c','#276366','#4b8b7d','#beba70']: [ink,plum,'#82432e','#ab673e','#e9994a'];
    const n=end-y;
    function band(u,v,w,h,col){
      if(vertical)rect(x+u,y+v,w,h,col);
      else rect(y+v,x+u,h,w,col);
    }
    for(let i=0;i<4;i++)band(-r+i,0,r*2+1-i*2,n,colors[i]);
    band(-r+3,0,1,n,colors[4]);band(r-3,0,2,n,colors[2]);
    for(let j=8;j<n-3;j+=31) {
      band(-r-2,j,2*r+5,6,ink);band(-r-1,j+1,2*r+3,3,colors[2]);
      band(-r-1,j+1,2*r+2,1,colors[4]);band(-r+1,j+1,2,2,colors[4]);
    }
  }
  pipe(16,-10,107,8,true);pipe(41,0,104,10,true,true);pipe(62,-20,93,5,true);
  pipe(72,-12,80,6,false);pipe(70,265,395,6,false,true);pipe(87,259,385,5,false);
  pipe(297,0,108,8,true);pipe(370,-12,108,8,true,true);
  for(let i=0;i<4;i++) {
    const x=318+i*10;
    rect(x,1,5,63,deep);rect(x+1,3,3,57,'#457776');
    rect(x-1,51,7,7,'#91513a');rect(x,51,6,1,gold);
  }
  // Ivy above the arch and on the sill.
  for(let i=0;i<60;i++){
    const x=dice(384),h=abs(x-175)<75?dice(6):dice(18);
    foliage(x,h-3,5+dice(9),4+dice(5));
    if(h>7&&dice(2)===0) {
      const end=h+dice(35);
      for(let y=h;y<end;y++) {
        const u=x+round(2*sin(y*.35));
        rect(u,y,1,1,'#1e5b52');
        if(y%4===0)rect(u-dice(3),y,2,3,pick(['#48824e','#387b58']));
      }
    }
  }
  for(let j=0;j<40;j++) {
    const x=pick([0,255])+dice(124);
    foliage(x,102+dice(5),5+dice(8),5+dice(5));
  }
  // Lamps on long chains.
  for(const [x,y] of [[71,25],[102,50],[252,47],[351,65]]){
    rect(x-1,0,2,y,ink);
    for(let j=3;j<y;j+=4)rect(x-1,j,2,1,brass);
    rect(x-4,y-2,9,15,ink);rect(x-3,y,7,10,oxide);
    rect(x-2,y+1,5,8,gold);rect(x-1,y+1,3,7,cream);
    rect(x-5,y-1,11,2,plum);rect(x-3,y-1,7,1,gold);
    glow(x,y+5,20,'#ff883b','ae');rect(x,y+2,1,5,'#fffbc3');
  }
  // Heavy flagstones on iron joists, with a clear foreground for the crew.
  rect(0,106,384,64,ink);
  rect(0,106,384,2,'#926551');rect(0,107,384,1,'#f0a465');
  for(let i=0;i<4;i++){
    const top=[110,119,130,143][i], h=[9,11,13,15][i];
    for(let j=0;j<h-1;j++){
      rect(0,top+j,384,1,j===0?'#738683':j===1?'#566e70':'#3a5362');
      const w=32+(top+j-110)*.47;
      for(let k=-7;k<=7;k++){
        const x=195+(k+(i%2)*.5)*w;
        rect(x,top+j,2,1,'#203649');rect(x+2,top+j,1,1,'#557277');
      }
    }
    for(let k=0;k<45;k++)rect(dice(384),top+2+dice(h-4),2+dice(7),1,pick(['#1c324942','#719c9126']));
  }
  for(let i=0;i<6;i++){
    const x=106+dice(98),w=1+dice(16);
    for(let y=0;y<112;y++)rect(x-y*.42,45+y,w+y*.07,1,'#ffce6d0f');
  }
  for(let j=0;j<55;j++)rect(dice(384),dice(110),1,1,pick(['#ffd174','#f3ad59','#ffc192']));
  wash(0,135,384,23,'#1a324100','#10324788');
  rect(0,158,384,2,'#7f6d5a');rect(0,160,384,4,'#324c58');
  wash(0,168,384,12,'#164356','#0f263f');
  for(let j=0;j<115;j++)rect(dice(384),169+dice(11),3+dice(12),1,pick(['#549a8869','#4877807f','#11243e99']));
  for(let x=0;x<=384;x+=48) {
    rect(x-5,158,10,12,ink);rect(x-4,158,8,9,'#774536');
    rect(x-4,158,8,2,'#d98a4b');rect(x-1,162,2,2,gold);
    rect(x-2,170,6,9,'#cb743832');
  }
  c.restore();
}

// The stationary accumulator supplies a flywheel that spins up under power.
export function generator(c,progress,powered,t) {
  c.save();
  const {rect,line,disc,glow}=brushes(c);
  const p=powered?1:Math.min(1,Math.max(0,progress));
  const light=powered?aqua:gold;
  disc(40,129,37,'#0e192cc0',5);
  // Cast feet and three copper bands on the turquoise accumulator.
  rect(8,114,64,16,ink);rect(11,115,58,12,oxide);
  for(const x of [15,52]){
    rect(x-1,121,16,12,ink);rect(x,122,14,8,plum);rect(x,123,14,2,brass);
  }
  disc(40,56,20,ink,14);disc(40,56,18,teal,12);
  rect(20,56,41,65,ink);rect(22,55,37,64,teal);
  rect(26,49,6,63,jade);rect(52,51,6,63,'#104251');
  for(const y of [44,53,110]){
    rect(17,y,47,6,ink);rect(19,y+1,43,3,oxide);
    rect(19,y+1,29,2,brass);rect(23,y+1,12,1,cream);
  }
  rect(30,35,21,11,ink);rect(32,36,17,7,oxide);rect(34,36,7,7,brass);
  rect(28,34,25,4,ink);rect(29,35,23,2,brass);rect(34,35,9,1,gold);
  // Twin brass pump pistons, connected to the rim.
  for(const d of [-1,1]){
    const x=40+d*29;
    rect(x-6,54,13,66,ink);rect(x-4,52,9,65,oxide);
    rect(x-3,53,5,64,brass);rect(x-2,53,2,63,gold);
    rect(x-5,57,11,15,deep);rect(x-3,58,7,13,teal);
    rect(x-2,58,1,12,'#3f9d92');
    const level=round(p*11);
    rect(x-3,70-level,7,level,aqua);rect(x-2,70-level,5,1,cream);
    for(const y of [51,71,104,112]){
      rect(x-7,y,15,5,ink);rect(x-6,y+1,13,3,oxide);rect(x-6,y+1,12,1,gold);
      rect(x-4,y+1,3,2,brass);
    }
    rect(x-6,80,13,21,ink);rect(x-4,79,9,21,oxide);
    for(let i=0;i<5;i++)rect(x-4,80+i*4,10,2,brass);
  }
  // The dial and the glowing flywheel are intentionally readable at 1×.
  disc(40,50,10,ink);disc(40,50,8,brass);disc(40,50,7,cream);
  for(let i=0;i<5;i++)rect(40-5*cos(i*PI/4),50-5*sin(i*PI/4),1,1,oxide);
  line(40,50,40-5*cos(p*PI),50-5*sin(p*PI),plum,2);disc(40,50,2,oxide);
  const a=powered?t*1.9:p*PI+.07*sin(t*2);
  const cx=40,cy=88;
  for(let i=0;i<12;i++){
    const q=a+i*PI/6,u=cx+27*cos(q),v=cy+27*sin(q);
    rect(u-4,v-4,9,9,ink);rect(u-2,v-2,5,5,brass);rect(u-2,v-2,4,1,gold);
  }
  for(const [r,k] of [[28,ink],[26,oxide],[24,brass],[23,gold],[22,plum],[20,ink],[18,deep]])
    disc(cx,cy,r,k);
  for(let i=0;i<8;i++){
    const q=a+i*PI/4,u=cx+23*cos(q),v=cy+23*sin(q);
    line(cx-3,cy-3,u-3,v-3,ink,6);line(cx-2,cy-2,u-2,v-2,oxide,4);
    line(cx-1,cy-1,u-1,v-1,gold,2);disc(u,v,3,plum);disc(u,v,2,brass);
    rect(u-1,v-1,2,2,cream);
    const b=q+PI/8,bx=cx+16*cos(b),by=cy+16*sin(b);
    if(i<round(8*p)){
      disc(bx,by,2,aqua);glow(bx,by,9,aqua);
    }else disc(bx,by,2,teal);
  }
  disc(cx,cy,12,ink);disc(cx,cy,10,brass);disc(cx,cy,9,oxide);
  disc(cx,cy,8,deep);disc(cx,cy,6,powered?'#23cbbd':'#b66731');
  for(let j=-5;j<=5;j++){
    const r=round((5-abs(j))*.8);
    rect(cx-r,cy+j,2*r+1,1,light);
  }
  glow(cx,cy,round((powered?34:13)+2*sin(t*3)),light);
  rect(cx-1,cy-3,2,6,'#fffbe3');
  rect(24,118,33,8,ink);rect(26,120,29,4,teal);rect(26,120,round(29*p),4,aqua);
  for(let i=0;i<3;i++)rect(32+i*8,120,2,4,deep);
  if(powered){
    glow(40,122,23,aqua,'80');
    for(let i=0;i<8;i++){
      const f=(i/8+t*.7)%1;
      rect(40+28*sin(i*23+f),113-73*f,1,2,aqua);
    }
  }
  c.restore();
}
