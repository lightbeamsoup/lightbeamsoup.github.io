import {keeper,skiff} from './sprites.js';

const {round,sqrt,cos,sin,abs,PI}=Math;
const ink='#151e32',slate='#223047',wood='#63333a',maple='#995036',oak='#d9803c';
const gold='#ffbc4c',light='#ffe297',ivory='#fff6c4',mint='#7dffd7';

// Mirror the riverside before adding the jetty. The active layer only paints
// the people, their boat, the turning wheel and a few ripples around them.
export function makeLanding(canvas) {
  const base=document.createElement('canvas');
  base.width=384;base.height=180;
  const view=canvas.getContext('2d');
  let c=base.getContext('2d');
  let seed=755;
  const dice=n=>Math.floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  const pick=list=>list[dice(list.length)];
  function box(x,y,w,h,k) {
    c.fillStyle=k;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,u,v,k,b=1) {
    const n=Math.ceil(Math.max(abs(u-x),abs(v-y),1));
    for(let j=0;j<=n;j++)box(x+(u-x)*j/n,y+(v-y)*j/n,b,b,k);
  }
  function disc(x,y,w,k,h=w) {
    for(let j=-h;j<=h;j++) {
      const r=round(w*sqrt(1-j*j/h/h));
      box(x-r,y+j,r*2+1,1,k);
    }
  }
  function wash(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    box(0,y,384,h,g);
  }
  function glow(x,y,r,k,opacity='be') {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,k+opacity);g.addColorStop(1,k+'00');
    box(x-r,y-r,r*2,r*2,g);
  }
  function spark(x,y,r,k){
    box(x-r,y,r*2+1,1,k);box(x,y-r,1,r*2+1,k);
  }
  const fern=['#112c38','#104143','#1a5e4d','#4a8551','#9eb55a'];
  const willow=['#1b4250','#235857','#427550','#899939','#e3bf52'];
  const fruit=['#321f41','#62344c','#a33e4d','#da6a4c','#ffb052'];
  function leaves(x,y,w,h,p=fern) {
    disc(x,y,w,p[0],h);
    for(let i=0;i<w*h*.8;i++) {
      const u=dice(2*w+1)-w,v=dice(h+4);
      const top=y+v-h*sqrt(1-u*u/w/w);
      box(x+u,top,1+dice(4),1+dice(2),p[v<3?3+dice(2):1+dice(2)]);
      if(dice(43)===0)box(x+u,top,2,2,pick(['#ffaa76','#ffe498','#f47654']));
    }
  }
  // Westward light and the far bank.
  wash(0,100,'#697bb3','#f28a81','#ffbb6b','#ffd597','#ffb779');
  for(let i=0;i<62;i++){
    const x=dice(375),y=dice(44);
    box(x,y,11+dice(18),1+dice(2),'#e87d8188');
    box(x-4,y+2,12+dice(22),1,'#ffc493a1');
    box(x-2,y+3,4+dice(15),1,'#ffdd958d');
  }
  glow(165,40,78,'#ffbf61','f0');disc(165,40,15,'#fff4ae');glow(165,40,28,ivory);
  for(let i=0;i<3;i++) {
    let h=0;
    for(let x=0;x<384;x++) {
      h=h*.85+dice(3)-1;
      const mountain=Math.min(62,24+.88*abs(x-100),34+.93*abs(x-116),20+.82*abs(x-242),37+.88*abs(x-203));
      const y=round(h+(i?52+i*8+3*sin(x*.19)+6*sin(x*.073+i):mountain));
      box(x,y,1,99-y,['#ab6986','#855576','#514c67'][i]);
      if(!i&&y<42)box(x,y,1,1+dice(4)+(42-y)*.45,x<165?'#ed9689':'#ef9d85');
      if(i===2)box(x,y-dice(8),1,9,'#514c67');
    }
  }
  glow(164,51,66,'#ffb754','d0');
  for(const [x,y] of [[126,23],[134,26],[139,20],[192,33],[202,30]]){
    line(x-3,y,x,y+2,'#754154');line(x,y+2,x+3,y,'#754154');
  }
  for(let i=0;i<70;i++)leaves(dice(384),79+dice(14),4+dice(11),4+dice(10),willow);
  function house(x,y,w,h,spire=false){
    box(x-w,y,w*2+1,h,'#8d4c46');box(x-w,y,w+1,h,'#eca368');
    box(x-w,y,2,h,'#ffcd80');box(x-w-1,y,w*2+3,2,'#783343');
    const high=spire?20:w+2;
    for(let i=0;i<=high;i++){
      const u=round((w+2)*(1-i/high));
      box(x-u,y-i,2*u+1,1,'#8e3243');box(x-u,y-i,u+1,1,'#d75536');
      box(x-u,y-i,1,1,'#ffb45a');
    }
    if(w>=7&&!spire){
      box(x-w,y+2,1,h-2,'#964849');box(x,y+2,1,h-2,'#733040');
      box(x-w,y+9,2*w+1,1,'#7f3640');
      line(x-w,y+9,x-1,y+15,'#9e5544');
    }
    for(let j=4;j<h-3;j+=6) {
      box(x-w+2,y+j,2,3,'#6d3a47');box(x+2,y+j,2,3,'#ffcd67');
    }
    if(spire){
      box(x,y-high-7,1,8,wood);box(x,y-high-7,6,2,'#c43039');
      disc(x,y+5,4,wood);disc(x,y+5,3,light);box(x,y+3,1,3,ink);box(x-2,y+5,2,1,ink);
    }
  }
  for(const [x,y,w] of [[221,62,6],[251,59,6],[271,47,8],[293,50,7],[313,43,5],[331,47,8],[355,39,8],[370,38,5]])
    house(x,y,w,91-y);
  house(287,36,7,44,true);
  for(let i=0;i<28;i++)leaves(232+dice(155),67+dice(15),4+dice(7),5+dice(7),willow);
  for(const [x,y,w] of [[204,73,5],[225,67,7],[238,63,9],[255,65,5],[273,70,8],[294,61,8],[312,66,7],[333,58,9],[351,68,8],[367,59,10]])
    house(x,y,w,90-y);
  // Repeating stone arches across the bend, with little lights on the parapet.
  wash(85,95,'#db8670','#a16470','#395970','#1a4759','#0e3747');
  for(let j=0;j<4;j++){
    const x=109+j*34;
    for(let i=-17;i<=17;i++){
      const y=72+abs(x+i-163)*.1;
      const h=round(97-y-14*sqrt(1-Math.min(1,(i/15)**2)));
      box(x+i,y,1,h,'#524052');box(x+i,y,1,h-2,'#946056');
      box(x+i,y,1,2,'#ffb660');box(x+i,y+2,1,1,'#6b4051');
      box(x+i,y+h-4,1,1,'#bc7759');
    }
    const y=round(72+abs(x+17-163)*.1);
    box(x+14,94,7,3,'#62404b');box(x+14,94,7,1,'#bf7455');
    box(x+16,y-6,3,7,wood);box(x+16,y-6,3,3,light);glow(x+17,y-5,7,gold);
  }
  for(let i=0;i<32;i++)leaves(225+dice(168),86+dice(8),6+dice(9),4+dice(5),willow);
  // The timber mill: plaster between oak beams, tiled roof and lit shutters.
  box(0,39,81,57,wood);box(0,39,50,51,'#e19157');
  box(53,42,26,48,'#88444a');box(0,87,85,13,slate);
  for(let j=0;j<3;j++)for(let x=0;x<8;x++){
    box(x*12-j%2*6,88+j*4,11,3,pick(['#485159','#6d5d56','#504457']));
  }
  for(let j=0;j<3;j++) {
    const x=2+j*17;
    box(x,43,3,45,wood);box(x+1,43,1,44,oak);
    line(x,44,x+16,60,wood,2);line(x+16,44,x,60,wood,2);
    box(x+4,49,11,13,wood);box(x+5,50,9,10,gold);
    box(x+6,50,7,7,light);box(x+9,50,1,10,wood);box(x+5,54,9,1,wood);
  }
  box(0,62,80,5,wood);box(0,62,78,1,oak);
  box(17,68,20,20,ink);box(19,69,16,19,maple);
  for(let j=0;j<4;j++)box(20+4*j,70,1,17,wood);
  box(21,72,12,5,gold);box(26,72,1,5,wood);box(31,81,2,2,light);
  for(let j=0;j<4;j++)box(52+j*8,44,3,43,wood);
  box(48,26,9,61,wood);box(48,33,3,54,maple);
  for(let j=0;j<2;j++){
    box(60+j*11,51,9,12,wood);box(61+j*11,52,7,10,gold);box(64+j*11,52,1,10,wood);
  }
  box(60,7,10,22,'#763e43');box(61,8,4,20,'#b96647');box(58,5,14,4,wood);
  for(let y=0;y<=33;y++){
    const x=27-y*.93;
    box(x,11+y,46+y*1.86,1,y%4===3?'#8e3044':'#b64038');
    box(x,11+y,y*1.85,1,'#df9659');
    box(x,11+y,2,1,wood);box(x+46+y*1.86,11+y,2,1,'#f57639');
    if(y%4===1)for(let j=0;j<6;j++)box(x+y*1.85+2+j*7,11+y,3,1,'#ef6534');
  }
  box(24,12,4,32,wood);line(28,10,58,43,wood,4);line(26,10,-5,43,wood,4);
  line(26,10,-5,43,gold,2);line(27,10,60,43,gold,2);
  box(7,35,39,3,wood);disc(26,28,8,wood);disc(26,28,6,'#ffcd61');
  box(25,22,2,13,wood);box(20,27,12,2,wood);
  box(0,44,87,3,wood);box(0,44,83,1,oak);
  for(let j=0;j<6;j++)line(52+j*5,47,57+j*5,51,wood,2);
  box(78,46,4,44,wood);box(80,46,1,44,oak);
  box(61,77,27,8,ink);box(61,78,26,5,wood);box(61,78,26,1,oak);
  line(59,98,83,81,ink,5);line(60,99,84,82,maple,3);
  for(let j=0;j<9;j++)leaves(dice(62),65+dice(4),4+dice(5),2+dice(2),fern);
  for(let j=0;j<18;j++)leaves(dice(61),94+dice(5),4+dice(6),3+dice(6),fern);
  // Rippling sky and bank reflections.
  const frame=c.getImageData(0,0,384,180), pixels=frame.data;
  for(let y=101;y<180;y++){
    const depth=y-101,alpha=.51-depth*.004;
    let drift=0;
    for(let x=0;x<384;x++){
      if(x%8===0)drift=round(sin(y)*4)+dice(5+round(depth/5))-2-round(depth/10);
      const src=4*((98-depth)*384+Math.max(0,Math.min(383,x+drift)));
      const dst=4*(y*384+x);
      for(let k=0;k<3;k++)pixels[dst+k]+=alpha*(pixels[src+k]-pixels[dst+k]);
    }
  }
  c.putImageData(frame,0,0,0,101,384,79);
  for(let j=0;j<720;j++){
    const x=dice(384), y=93+dice(87);
    box(x,y,2+dice(11),1,pick(['#498d972f','#12344c88','#e4a3794b','#78b1ac52']));
  }
  for(let j=0;j<85;j++){
    const y=88+dice(89);
    box(165+dice(18)-9+sin(y)*.3*(y-76),y,3+dice(13),1,y<113?'#ffde8299':'#ffa95755');
  }
  for(let j=0;j<24;j++)box(66+dice(42),109+dice(17),2+dice(10),1,'#44273b6a');
  // Old ferry wharf and its mooring posts.
  for(let j=0;j<5;j++){
    const x=230+j*39;
    box(x-4,128,11,34,ink);box(x-3,141,8,18,wood);box(x-3,141,2,17,maple);
    box(x-5,158,13,1,'#8fc3af');box(x-7,160,7,1,'#76aca7');
    line(x+4,153,x+19,140,ink,4);line(x+5,153,x+20,140,wood,2);
  }
  for(let i=0;i<7;i++){
    const y=117+3*i,x=246-4*i;
    box(x,y,180,3,wood);box(x+1,y,180,2,i%2?'#bb7043':'#dd8746');
    for(let j=0;j<8;j++)box(x+2+dice(142),y+1,4+dice(8),1,'#ffbc5b9d');
  }
  box(221,138,163,8,ink);box(222,138,163,6,maple);box(222,138,163,1,gold);
  for(let i=0;i<5;i++)box(231+i*39,140,2,2,wood);
  for(let x of [225,347,380]){
    box(x-5,127,11,19,ink);box(x-4,127,9,17,wood);box(x-3,127,3,17,maple);
    disc(x,127,6,ink,3);disc(x,126,5,oak,2);disc(x,126,3,wood,1);
    box(x-5,131,11,3,oak);box(x-5,131,11,1,light);
  }
  // Carved Reedbank board. The sheaf matches Orin's find in the tower.
  box(353,93,8,32,ink);box(354,94,6,30,maple);box(355,94,2,30,oak);
  box(336,88,42,20,ink);box(337,89,40,17,oak);box(337,89,40,1,light);box(339,91,36,14,wood);
  box(347,94,1,9,gold);line(344,96,347,100,gold);line(350,96,347,100,gold);
  for(let j=0;j<3;j++)box(354,94+j*3,16-j*2,1,light);
  // An old flowering tree frames the near shore.
  for(let j=0;j<3;j++) {
    line(384,95,362+j*8,54,ink,8);
    line(363+j*8,54,333+j*10,37,ink,6);
    line(382,91,363+j*8,54,wood,3);
    line(363+j*8,54,333+j*10,37,wood,2);
  }
  for(let j=0;j<42;j++){
    const x=310+dice(87),y=7+dice(23)+(x-310)*.26;
    leaves(x,y,8+dice(12),7+dice(11),j%3?fern:fruit);
  }
  for(let j=0;j<12;j++)leaves(364+dice(27),119+dice(7),6+dice(7),3+dice(7),willow);
  for(let j=0;j<18;j++)leaves(dice(72),162+dice(31),7+dice(11),5+dice(9));
  for(let j=0;j<68;j++){
    const x=dice(383),y=165+dice(16);
    if(x>88&&x<320)continue;
    line(x,y,x+dice(9)-5,y-dice(19),pick(['#2d7456','#113444','#1e5650']));
    if(j%5===0)box(x,y-13,2,6,gold);
  }

  c=view;
  function wheel(t) {
    const x=87,y=81;
    for(let j=0;j<16;j++) {
      const a=j*PI/8+t*.42;
      const dx=cos(a),dy=sin(a),u=x+24*dx,v=y+24*dy;
      if(j%2===0){
        line(x-2,y-2,u-2,v-2,ink,5);line(x-1,y-1,u-1,v-1,maple,3);
        line(x-1,y-1,u-1,v-1,oak);
      }
      const ux=x+24*cos(a+PI/8),vy=y+24*sin(a+PI/8);
      line(u-2,v-2,ux-2,vy-2,ink,6);line(u-1,v-1,ux-1,vy-1,wood,4);line(u,v,ux,vy,oak);
      const ax=x+28*dx,ay=y+28*dy;
      line(u-2,v-2,ax-2,ay-2,ink,5);
      line(ax-3*dy-1,ay+3*dx-1,ax+3*dy-1,ay-3*dx-1,wood,4);
      line(ax-3*dy,ay+3*dx,ax+3*dy,ay-3*dx,oak);
      box(u-1,v-1,2,2,gold);
    }
    for(const [r,k] of [[9,ink],[7,oak],[6,wood],[4,gold],[2,maple]])disc(x,y,r,k);
    box(x-1,y-2,2,2,ivory);
    for(let i=0;i<22;i++) {
      const f=(i/22+t*.93)%1;
      box(67+i*1.8+sin(t+i)*4,105+5*f,3+i%6,1,i%3?'#b7e3cf':'#fff2c6');
      if(i%5===0)box(68+i+5*f,107-7*sin(PI*f),2,2,'#b5e3d7');
    }
  }
  function nia(t) {
    const x=246,y=134;
    disc(x,y,10,'#19243f89',2);
    box(x-4,y-5,3,5,ink);box(x+2,y-5,3,5,ink);
    box(x-5,y-12,11,8,ink);box(x-4,y-11,9,6,'#159287');box(x-5,y-7,11,2,mint);
    box(x-5,y-14,11,4,'#b53c36');box(x-4,y-13,8,1,'#ff7836');
    disc(x,y-18,7,ink);disc(x+1,y-18,6,oak);
    box(x-6,y-20,9,6,'#ffb56f');box(x-4,y-19,2,2,ink);
    box(x-4,y-24,9,4,light);box(x,y-22,6,4,gold);
    disc(x+6,y-20,3,wood);disc(x+7,y-21,3,gold);box(x+5,y-20,2,3,mint);
    const v=y-16+round(sin(t*5)*2);
    line(x-4,y-11,x-10,v,ink,4);line(x-4,y-11,x-9,v,'#219084',2);
    box(x-10,v,3,3,'#ffbc79');
  }
  function lantern(t) {
    const x=295,y=91;
    disc(x,135,19,'#251a3680',3);
    box(x-5,y+16,11,28,ink);box(x-3,y+16,7,26,maple);box(x-2,y+16,2,26,gold);
    for(const [v,w] of [[39,8],[42,12],[20,7]]){
      box(x-w,y+v,w*2+1,4,ink);box(x-w+1,y+v,w*2-1,2,oak);box(x-w+1,y+v,2*w-2,1,gold);
    }
    glow(x,y,53,'#ff9d35');
    for(const [r,k] of [[23,ink],[21,oak],[20,gold],[18,wood],[17,ink]])disc(x,y,r,k);
    for(let i=0;i<8;i++){
      const a=PI*i/4;
      disc(x+20*cos(a),y+20*sin(a),3,wood);
      disc(x+20*cos(a),y+20*sin(a),2,gold);
    }
    disc(x,y,15,'#5d392a');
    for(let j=-13;j<=13;j++){
      const w=round((13-abs(j))*.8);
      box(x-w,y+j,2*w+1,1,oak);
      if(w>1)box(x-w+1,y+j,2*w-1,1,gold);
      if(w>4)box(x-w+3,y+j,2*w-5,1,ivory);
    }
    glow(x,y,29+round(3*sin(t*3)),gold,'ee');glow(x,y,16,ivory);
    spark(x,y,7,ivory);
    for(let j=0;j<12;j++){
      const f=(t*.23+j/12)%1;
      box(x+sin(j*4+t*.73)*28,y+6-f*47,1,2,light);
      box(x+sin(j+t)*11,151+2*j,6,1,'#ffc056aa');
    }
  }
  return function draw(outcome,t=0) {
    c.drawImage(base,0,0);
    for(let j=0;j<90;j++){
      const x=14+(j*51.3)%201,y=97+(j*27.4)%82;
      const a=sin(j+t*2);
      box(x+5*a,y,5+2*a,1,j%3?'#77bdbb66':'#ffeb9488');
      if(a>.93&&j%2===0)spark(x+5*a,y,1,ivory);
    }
    wheel(t);
    for(let i=0;i<22;i++){
      const f=(t*.09+i/22)%1;
      const x=369-i*4-40*f+4*sin(i+t*2);
      box(x,26+f*81,1+i%2,2,i%2?gold:'#ff9c56');
    }
    if(outcome==='keeper')keeper(c,294,135+round(sin(t*2)), 'calm');
    else lantern(t);
    nia(t);
    skiff(c,163+sin(t*.74)*4,145+1.5*sin(t*2),1,false);
  };
}
