// Reedbank — a town that climbs the hill in terraces. Cache each static
// shoreline, then draw the boat, workbenches, residents and moving water.
import {riverX,riverY,tile,highAt,hazard} from './reedbank-river.js';
import {flow,needs} from './reedbank-jobs.js';
import {boats,waves} from './reedbank-rescue.js';
import {skiff} from './sprites.js';

const {round,floor,sin,cos,max,min,abs,sqrt,PI}=Math;
const ink='#172235',night='#213044',plum='#432d40',red='#ad4939',orange='#e87e40',sun='#ffbb55',
  gold='#ffdc77',ice='#fff6c8',brown='#69373a',oak='#9c5940',tan='#d58d53',flax='#ffce84',
  sky='#84dbff',mint='#82ffcd',teal='#269991',peach='#f7a772',green='#629644',paper='#ffefbf';
const alder=['#12394b','#174852','#28745d','#5fa84e','#b6d157'];
const fruit=['#10394d','#25644e','#4e9545','#8fb847','#e3df69'];
const autumn=['#45283f','#83323e','#bc4838','#ec7e3c','#ffd061'];
const colors=[gold,'#8dd5ff','#ffa8ad',mint,'#d3b0ff'];
let c,seed;
const rng=n=>floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
const pick=a=>a[rng(a.length)];
function box(x,y,w,h,k){c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))}
function line(x,y,u,v,k,b=1){
  const d=max(1,round(abs(x-u)),round(abs(y-v)));
  for(let i=0;i<=d;i++)box(x+(u-x)*i/d,y+(v-y)*i/d,b,b,k);
}
function oval(x,y,w,h,k){
  for(let i=-h;i<=h;i++){
    const dx=round(w*sqrt(1-(i/h)**2));
    box(x-dx,y+i,dx*2+1,1,k);
  }
}
const disc=(x,y,r,k)=>oval(x,y,r,r,k);
function glow(x,y,r,k){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k+'db');g.addColorStop(1,k+'00');
  box(x-r,y-r,r*2,r*2,g);
}
function wash(y,h,...series){
  const g=c.createLinearGradient(0,y,0,y+h);
  series.forEach((k,i)=>g.addColorStop(i/(series.length-1),k));box(0,y,384,h,g);
}
function label(str,x,y,k=ice,size=13){
  c.fillStyle=k;c.strokeStyle=ink;c.lineWidth=3;c.lineJoin='round';
  c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.strokeText(str,x,y);c.fillText(str,x,y);
}
function plaque(x,y,w,h,edge=tan,fill=night){
  box(x-w/2-2,y-h/2-2,w+4,h+4,ink);box(x-w/2,y-h/2,w,h,edge);
  box(x-w/2+1,y-h/2+1,w-2,h-2,fill);
}
function foliage(x,y,w,h,p=alder){
  oval(x,y,w,h,p[0]);
  for(let i=0;i<w*h*.65;i++){
    const dx=rng(2*w+1)-w,dy=rng(h+3),top=y+dy-h*sqrt(1-dx*dx/w/w);
    box(x+dx,top,1+rng(4),1+rng(2),p[dy<3?3+rng(2):1+rng(3)]);
    if(!rng(53))box(x+dx,top,1,2,pick([gold,ice,'#f39392']));
  }
}
function tree(x,y,h,p=alder){
  line(x-2,y,x-1,y-h,ink,5);line(x,y,x+1,y-h,oak,2);
  for(const d of [-1,1]){
    line(x,y-h*.5,x+10*d,y-h,ink,3);
    foliage(x+10*d,y-h+4,16,11,p);
  }
  foliage(x,y-h-6,17,13,p);
}
function post(x,y,h){
  box(x-3,y,7,h,ink);box(x-2,y+1,5,h-2,brown);box(x-2,y+1,2,h-2,oak);
  box(x-2,y+1,5,2,flax);
}
function dock(x,y,w){
  for(let u=x+6;u<x+w;u+=25)post(u,y+3,23);
  box(x-1,y,w+2,15,ink);
  for(let j=0;j<4;j++){
    box(x,y+1+j*3,w,2,j===3?oak:tan);
    for(let i=x+rng(25);i<x+w;i+=24+rng(15))box(i,y+1+j*3,1,2,brown);
  }
  box(x,y+1,w,1,flax);
}
function sunlit(evening=false){
  wash(0,130,...(evening?['#9e5e9c','#ff9a6a','#ffdf97']:['#5bb9d4','#fff4bf','#fac66f']));
  for(let i=0;i<64;i++){
    const x=rng(384),y=rng(77);
    box(x,y,rng(32)+6,1,'#fffadd9c');box(x-3,y+1,19,2,'#fffadd4f');
  }
  glow(168,38,39,gold);disc(168,38,13,ice);
  for(let j=0;j<3;j++){
    for(let x=0;x<384;x++){
      const y=40+j*16-9*sin(x*.043+2*j)-16*cos(x*.03+j)+rng(4);
      box(x,y,1,75,['#859b9d','#547b80','#2d555f'][j]);
    }
  }
}
function lamp(x,y){
  box(x-5,y-7,11,14,ink);box(x-4,y-6,9,11,red);box(x-2,y-4,5,8,gold);
  box(x-1,y-3,3,5,ice);glow(x,y,13,sun);
}
function cabin(x,y,w,h,kind){
  const roof=[['#63273b','#ac3b33','#e96b35','#ffb650'],['#143751','#235373','#48998e','#91d6b3'],['#522a46','#7e4760','#b6675d','#ffbc74']][kind];
  box(x-w/2-1,y-h-2,w+2,h+3,ink);box(x-w/2,y-h,w,h-2,tan);
  box(x-w/2+1,y-h,w*.62,h-3,paper);
  for(let i=-w/2+2;i<w/2;i+=12)box(x+i,y-h,2,h,brown);
  box(x-w/2,y-h+2,w,3,oak);box(x-w/2,y-6,w,3,brown);
  for(let i=-w/2+8;i<w/2-2;i+=12){
    box(x+i-3,y-h+8,7,h-13,ink);
    box(x+i-2,y-h+9,5,h-17,kind===0?gold:'#85d6d3');
    box(x+i,y-h+9,1,h-16,brown);
  }
  const apex=y-h-w*.33;
  for(let i=0;i<w*.34;i++){
    const dx=min(w*.5+6,i*1.7+1);
    box(x-dx-1,apex+i,dx*2+3,2,ink);
    box(x-dx,apex+i,dx*2+1,1,roof[1+Number(i%4<3)]);
    box(x-dx,apex+i,dx+2,1,roof[Number(i%4<3)]);
    box(x+dx-2,apex+i,2,1,roof[3]);
    if(i%4===1)for(let t=-dx+5;t<dx-2;t+=6)box(x+t,apex+i,1,2,roof[0]);
  }
  box(x-w/2-6,y-h-1,w+12,3,ink);box(x-w/2-6,y-h-1,w+12,1,flax);
  post(x,apex-7,9);
  box(x+3,apex-6,11,4,roof[2]);box(x+3,apex-6,11,1,roof[3]);
}
function citizen(x,y,coat,hair=plum,t=0){
  const bob=round(sin(t*2+x)*.6);
  oval(x,y,9,2,'#12243999');
  box(x-4,y-7,3,7,ink);box(x+1,y-7,3,7,ink);
  box(x-6,y-15+bob,13,12,ink);box(x-5,y-14+bob,11,9,coat);
  box(x-4,y-13+bob,2,7,'#fff4d654');box(x-2,y-13+bob,6,2,flax);
  box(x-6,y-8+bob,2,3,peach);box(x+5,y-8+bob,2,3,peach);
  y+=bob;
  disc(x,y-18,6,ink);disc(x,y-18,5,hair);box(x-2,y-20,7,6,peach);
  box(x-2,y-19,6,4,flax);box(x,y-19,1,2,ink);box(x+3,y-19,1,2,ink);
  box(x-3,y-23,5,2,'#fffce745');
}
function water(y){
  wash(y,180-y,'#659d89','#237280','#164462');
  for(let j=0;j<180-y;j++){
    c.globalAlpha=.26;
    const source=max(0,y-j-1);
    c.drawImage(c.canvas,0,source,384,1,rng(6)-2,y+j,384,1);
  }
  c.globalAlpha=1;
  for(let n=0;n<650;n++){
    box(rng(384),y+rng(180-y),rng(9)+1,1,pick(['#0932514f','#75fff243','#fdd68838']));
  }
}
function twinkle(t,count,y){
  for(let i=0;i<count;i++){
    const x=i*137%384,v=y+i*17%(180-y);
    if(sin(t*2.1+i*1.44)>.3)box(x+cos(t+i)*3,v,2+i%5,1,i%3?'#93efd783':gold);
  }
}
function basket(x,y){
  box(x-12,y-14,25,16,ink);box(x-11,y-13,23,14,tan);
  for(let i=0;i<4;i++)box(x-11,y-13+i*4,23,2,oak);
  for(let i=-7;i<10;i+=7)box(x+i,y-13,1,14,brown);
  box(x-11,y-13,23,2,flax);
}
function spindle(x,y,r,t=0){
  disc(x,y,r+1,ink);disc(x,y,r,tan);disc(x,y,r-3,plum);
  for(let j=0;j<6;j++){
    const u=t+PI*j/3;line(x,y,x+cos(u)*(r-2),y+sin(u)*(r-2),tan,2);
  }
  disc(x,y,4,ink);disc(x,y,3,gold);
}
function village(s){
  const sunset=s.page==='boarding'||s.loads.length===3;
  sunlit(sunset);
  for(let i=0;i<11;i++){
    const x=i*40;
    foliage(x,98,30,22,pick([alder,fruit]));
    if(i%3!==1)cabin(x,104,32,24,rng(3));
  }
  for(let j=0;j<6;j++){
    const x=88+j*4;
    box(x,67+j*7,70,38,ink);
    box(x+1,68+j*7,68,35,'#59757b');box(x+1,68+j*7,68,2,'#c9b788');
  }
  tree(97,72,30);cabin(130,69,56,30,1);
  tree(303,92,25,fruit);tree(349,83,44,fruit);tree(380,67,22,autumn);
  for(let i=0;i<3;i++){
    const y=92+i*10;
    box(273,y,111,11,ink);box(275,y+2,109,7,oak);
    for(let x=280;x<384;x+=10)foliage(x,y-2,7,5,fruit);
  }
  for(let x=305;x<369;x+=15)disc(x,55+rng(18),2,orange);
  cabin(45,119,70,36,0);cabin(366,116,31,28,2);
  dock(0,115,384);
  // Build a gantry above the counterweight tracks.
  for(const x of [209,263])post(x,19,98);
  for(let y=28;y<112;y+=22){
    line(210,y,262,y+22,ink,3);line(211,y,263,y+22,oak);
  }
  box(201,16,70,10,ink);box(202,18,68,5,oak);box(202,17,68,1,flax);
  for(let x=216;x<260;x+=3)box(x,24,1,90,'#1f223b66');
  for(const x of [221,250]){spindle(x,24,7);line(x,30,x,110,ink,2)}
  cabin(237,39,31,20,2);
  for(const [j,x,y] of [[0,75,80],[1,317,90],[2,150,44]]){
    if(s.pledges[j]!==null){lamp(x,y);line(x,y-10,x,y-23,ink);box(x,y-22,10,6,mint)}
  }
  water(127);
  dock(10,136,105);dock(266,129,118);
  basket(21,138);basket(100,143);basket(362,135);
  for(let x=0;x<384;x+=14)if(x<43||x>334)foliage(x,178,18,7);
}
function villageLife(s,t){
  twinkle(t,130,129);
  const dy=(s.loads.length===3?sin(t*.95)*26:0);
  for(const [x,y] of [[220,69+dy],[250,82-dy]]){
    basket(x,y);line(x-10,y-14,x,y-23,ink);line(x+10,y-14,x,y-23,ink);
  }
  citizen(64,137,teal,ice,t);citizen(306,118,orange,brown,t);
  citizen(116,66,'#9154a4',sun,t);citizen(267,118,red,ice,t);
  if(s.rescue?.distance.includes(0))citizen(42,138,orange,brown,t);
  if(s.pledges[2]!==null)citizen(143,69,teal,brown,t);
  if(s.pledges[0]===1)citizen(85,133,orange,brown,t);
  if(s.pledges[1]===2)tree(341,132,20,fruit);
  skiff(c,s.page==='boarding'?206:158,167+sin(t*2),-1,s.keepsake);
  for(let n=0;n<4;n++)box(136+sin(t+n)*2,9+(n*11+t*3)%20,5,1,'#fffadd9c');
}
function chartBackground(r){
  const palette=r.index===2?['#252551','#234865','#20728a']:r.index===1?['#246674','#3c9698','#24596f']:['#105771','#257f81','#184a68'];
  wash(0,180,...palette);
  for(let i=0;i<2500;i++){
    const x=rng(384),y=rng(180);
    box(x,y,2+rng(7),1,pick(['#0a2b482f','#88ffdd30','#aeddd416']));
  }
  for(const y of [0,177]){
    const bank=x=>y+sin(.055*x)*5+sin(.135*x)*2;
    for(let x=0;x<384;x++){
      const v=bank(x);
      box(x,v-19,1,39,ink);box(x,v-18,1,37,'#d6aa65');box(x,v-16,1,33,green);
    }
    for(let x=-5;x<400;x+=13+rng(13)){
      const v=bank(x);
      foliage(x,v,16,13,r.index===2?alder:fruit);
      if(!rng(3))foliage(x+6,v+(y?-9:8),10,6,r.index===1?autumn:alder);
    }
  }
  for(let i=0;i<7;i++){
    const x=riverX(i);
    line(x,31,x,157,'#caecc423');
    for(let y=34;y<156;y+=8)box(x,y,1,2,'#e1f8c563');
    if(r.index===2&&i%2)lamp(x,15);
  }
  if(r.index===1){
    for(const x of [48,182,304]){
      box(x,0,22,17,ink);box(x+2,0,18,15,'#788c85');box(x+2,12,18,3,flax);
      spindle(x+11,9,5);
    }
  }
}
function parcel(x,y,k){
  if(k==='P'){
    box(x-3,y-12,7,24,ink);box(x-6,y-6,13,16,ink);box(x-5,y-5,11,14,mint);
    box(x-2,y-4,6,11,teal);box(x-4,y-3,9,7,paper);box(x-3,y-1,6,1,oak);
    box(x-2,y-10,5,6,mint);box(x-3,y-11,6,3,tan);return;
  }
  const col=k==='N'?sky:k==='O'?sun:'#e79dc4';
  box(x-11,y-9,23,18,ink);box(x-9,y-7,19,14,col);box(x-9,y+4,19,3,oak);
  box(x-2,y-7,5,14,paper);
  if(k==='N')disc(x,y-2,5,teal);
  if(k==='O')disc(x,y-2,5,red);
  if(k==='B')disc(x,y-2,5,'#9c4b90');
}
function chart(r,t){
  twinkle(t,130,28);
  for(let i=1;i<=r.col;i++){
    const x=riverX(i),y=riverY(r.trail[i]),v=riverY(r.trail[i-1]);
    for(let j=1;j<=8;j++)disc(x-53*j/8,y+(v-y)*j/8,1,gold);
  }
  for(let i=r.col+1;i<=6;i++)for(let j=0;j<3;j++){
    const x=riverX(i),y=riverY(j),k=tile(r,j,i),danger=hazard(k,highAt(r,i));
    const nearby=i===r.col+1&&abs(j-r.row)<=1;
    const edge=danger?'#ff9680':nearby?gold:mint;
    if(nearby){
      for(let u=1;u<5;u++)disc(x-53*u/5,y+(riverY(r.row)-y)*u/5,1,ice);
      for(const d of [-1,1])for(const h of [-1,1]){
        const a=x+d*21,b=y+h*17;
        line(a,b,a-d*8,b,gold,2);line(a,b,a,b-h*6,gold,2);
      }
    }
    oval(x,y+3,16,6,'#10263577');
    if(k==='#'){
      for(let n=-1;n<=1;n++){disc(x+n*8,y-n*2,6,ink);disc(x+n*8,y-n*2-1,5,'#677886');box(x+n*8-4,y-n*2-4,7,3,'#a9c6af')}
    }else if(k==='A'){
      oval(x,y-2,14,10,ink);oval(x,y-2,13,9,'#859792');
      oval(x,y+2,8,9,ink);oval(x,y+4,6,8,'#196274');box(x-3,y-11,6,4,flax);
    }else if(k==='S'){
      oval(x,y,14,7,ink);oval(x,y-1,13,6,danger?tan:teal);
      box(x-9,y-2,18,2,danger?flax:mint);
    }else if(k==='R'){
      disc(x,y,11,ink);disc(x,y,9,'#39815a');box(x-5,y-2,11,5,ice);box(x-2,y-5,5,11,ice);
    }else if(k==='.') {disc(x,y,5,night);disc(x,y,3,edge);disc(x,y-1,1,ice)}
    else parcel(x,y+sin(x+t*2),k);
    if(danger){
      const a=x+10,b=y-7;
      disc(a,b,7,ink);line(a-3,b-3,a+2,b+2,edge,2);line(a+2,b-3,a-3,b+2,edge,2);
    }
  }
  const x=riverX(r.col),y=riverY(r.row)+sin(t*2);
  oval(x,y+2,18,5,ink);oval(x,y,17,4,brown);box(x-15,y-1,31,2,tan);
  for(let i=-2;i<=2;i++)box(x+14-2*abs(i),y+i,7-abs(i),1,oak);
  for(const [d,k]of [[-6,ice],[5,orange]]){
    box(x+d-4,y-11,9,12,ink);box(x+d-3,y-8,7,7,d===5?red:teal);
    disc(x+d,y-11,5,ink);disc(x+d,y-12,4,k);box(x+d,y-11,4,3,flax);
  }
  line(x+10,y-3,x+2+sin(t*3)*3,y+9,ink,2);
  line(x+10,y-3,x+2+sin(t*3)*3,y+9,flax);
  for(let i=0;i<r.cargo.length;i++)parcel(21+25*i,13,r.cargo[i]);
  if(r.shield)label('♢',360,12,gold,17);
  if(r.flare)lamp(361,13);
  if(r.index)label(r.high?'HIGH':'LOW',191,12,ice,12);
}
function millBank(){
  sunlit(true);
  for(let x=0;x<384;x+=32)foliage(x,11,18,14,fruit);
  water(19);
  cabin(336,37,43,29,0);
  for(let j=0;j<4;j++)post(360,24+j*40,42);
  for(let y=21;y<168;y+=9){
    box(340,y,48,9,ink);box(341,y,45,8,oak);box(341,y,45,2,tan);
    box(344,y+3,2,2,ink);box(370,y+3,2,2,ink);
  }
  for(let j=0;j<3;j++){
    const y=22+45*j;
    dock(310,y+23,42);lamp(364,y+13);
    box(0,y+43,308,1,'#baf4e175');
  }
}
function millRafts(s,t){
  const r=s.rescue;
  twinkle(t,240,24);
  spindle(309,17,16,t);
  for(let j=0;j<3;j++){
    const who=boats[j],coat=[orange,teal,red][j];
    const d=r.distance[j],n=r.hp[j],y=42+j*45;
    const saved=!d,adrift=!n||d&&s.page==='thanks';
    const x=304-d*18;
    if(saved||adrift)citizen(329,y+5,coat,brown,t);
    if(saved)basket(307,y+11);
    if(!adrift&&!saved){
      for(let i=1;i<d;i++)disc(304-i*18,y+9,1,mint);
      line(x+8,y+6,310,y+6,'#ffcf849c');
      const v=y+sin(t*2+j)*2;
      oval(x,v+9,25,5,'#17223580');
      for(let i=0;i<3;i++){
        box(x-23,v+2+3*i,47,4,ink);box(x-22,v+3+3*i,45,2,tan);
      }
      box(x-16,v+2,2,10,brown);box(x+12,v+2,2,10,brown);
      citizen(x-11,v+3,coat,brown,t);basket(x+9,v+4);
      for(let i=0;i<7;i++)box(x-23-rng(14)+sin(t+i)*2,v+3+rng(10),2+rng(5),1,mint);
    }
    plaque(42,y,72,35,saved?mint:tan);
    label(who,42,y-6,ice,13);
    if(saved||adrift)label(saved?'ASHORE':'PILOT',42,y+9,saved?mint:flax,10);
    else{
      for(let i=0;i<r.max;i++)box(42+(i-r.max*.5)*10,y+3,8,8,i<n?mint:plum);
      const loss=waves[r.round][j];
      disc(95,y,13,ink);disc(95,y,11,loss?'#a63d56':'#205a62');
      label(loss?'−'+loss:'0',95,y,loss?'#ffb7cf':mint,13);
      if(loss)for(let k=0;k<loss;k++){
        const xx=114+sin(t*2+j)*2+8*k;
        line(xx,y-7,xx+4,y,ice,2);line(xx+4,y,xx,y+7,ice,2);
      }
    }
  }
  plaque(166,168,264,19,teal);
  label('Hull        Hit        ·        Tow to the dock  →',166,169,ice,12);
}
function liftBackground(){
  sunlit();
  for(let x=12;x<384;x+=34)cabin(x,121,33,20,rng(3));
  for(let x=0;x<400;x+=32)foliage(x,99,19,13,pick([alder,fruit]));
  water(115);dock(0,97,384);
  for(const x of [8,124,260,376]){
    post(x,0,118);post(x+4,0,118);
    box(x-4,20,14,7,brown);box(x-4,21,14,2,flax);
    for(let j=0;j<4;j++)box(x-3,83+j*3,13,2,flax);
  }
  for(const x of [0,252]){
    line(x+10,11,x+116,118,ink,6);line(x+11,12,x+117,118,brown,3);
    line(x+112,12,x+8,118,ink,6);line(x+113,13,x+9,118,oak,3);
    box(x,0,132,14,ink);box(x,2,132,10,brown);box(x,3,132,3,tan);
  }
  for(const x of [146,229])lamp(x,13);
  box(119,0,150,6,ink);box(119,1,150,3,brown);
  for(let y=82;y<124;y+=6)box(138,y,98,5,oak);
  box(156,78,17,24,ink);box(157,79,14,22,brown);box(161,84,8,2,flax);
}
function cage(x,y,n,light){
  line(x,12,x,y-18,ink,3);line(x+1,14,x+1,y-19,flax);
  for(const dx of [-1,1]){
    line(x,y-23,x+dx*40,y-3,ink,3);
    line(x,y-23,x+dx*40,y-3,flax);
    post(x+dx*40,y-4,30);
  }
  plaque(x,y+20,95,10,flax,brown);
  plaque(x,y+2,71,24,light?mint:tan,light?'#185140':plum);
  label(n,x,y+3,light?mint:ice,16);
}
function lift(s,t){
  twinkle(t,80,127);
  const index=s.loads.length;
  const weights=[7,3,5,1,4,2,8,6],n=s.selected.reduce((n,i)=>n+weights[i],0);
  const goal=[9,13,14][index],test=s.page==='lift';
  const delta=test?max(-13,min(13,n-goal)):index===3?13*sin(t):0;
  const balance=n===goal&&s.selected.length===[2,3,3][index];
  for(const [x,k] of [[69,1],[316,-1]])spindle(x,12,10,t*Number(index===3)*k);
  cage(69,63+delta,test?n:'Ore',balance);cage(316,63-delta,test?goal:'Cargo',balance);
  citizen(199,101,red,ice,t);
  if(!test){
    c.save();c.translate(16,0);c.scale(.85,.85);skiff(c,129,193,1,false);c.restore();
    if(s.keepsake||s.page==='drawer'){
      disc(282,132,38,ink);disc(282,132,35,sun);disc(282,132,31,plum);disc(282,132,28,night);
      for(let j=0;j<12;j++){
        const a=j*PI/6;line(282+22*cos(a),132+22*sin(a),282+27*cos(a),132+27*sin(a),flax);
      }
      line(264,147,300,117,orange,3);line(281,131,300,117,mint,3);disc(282,132,4,gold);
    }
    return;
  }
  dock(0,160,384);
  for(let i=0;i<weights.length;i++){
    const on=s.selected.includes(i),x=44+42*i,y=on?144:151;
    if(s.loads.some(row=>row.includes(i))){
      plaque(x,150,28,22,'#8d6852','#553639');label('✓',x,150,mint,14);continue;
    }
    if(on)glow(x,143,29,mint);
    plaque(x,y,34,32,on?ice:tan,on?'#276956':brown);
    box(x-14,y-13,28,2,on?mint:flax);box(x-14,y+11,28,2,on?mint:tan);
    if(on)label('▼',x,119,mint,10);
    label(weights[i],x,y+1,on?mint:ice,16);
  }
}
function workshop(k){
  sunlit();
  if(k===1){
    for(let x=0;x<400;x+=29)tree(x,115,32+rng(24),fruit);
    water(130);
    for(let y=95;y<=167;y+=34){
      box(0,y,384,33,ink);box(0,y+3,384,28,brown);
      for(let i=0;i<25;i++)foliage(i*16,y+1,11,7,alder);
    }
    return;
  }
  // The school desk and net loft look down the same reach of water.
  for(let x=0;x<400;x+=32)foliage(x,96,20,12,pick([alder,fruit]));
  cabin(133,104,42,27,1);cabin(304,101,52,30,0);
  water(104);
  for(const x of [10,370]){post(x,-3,180);post(x+4,-3,180)}
  box(0,0,384,12,ink);box(0,0,384,9,brown);box(0,6,384,2,tan);
  for(const x of [20,356]){line(x,26,x,10,ink,2);lamp(x,31)}
  {
    for(let i=0;i<7;i++){
      const y=108+11*i;box(0,y,384,12,ink);box(0,y+1,384,10,i%2?brown:oak);box(0,y+2,384,1,tan);
      for(let n=0;n<12;n++)box(rng(384),y+4+rng(4),rng(19)+4,1,'#f2b06f5e');
    }
    if(k===2){
      for(const x of [20,313]){
        box(x,11,44,97,ink);box(x+1,13,42,90,brown);
        for(let y=18;y<90;y+=22){
          for(let i=0;i<6;i++){
            const h=11+rng(8);
            box(x+i*6+4,y+18-h,5,h,pick([red,teal,orange,plum]));
            box(x+i*6+4,y+20-h,5,1,paper);
          }
          box(x,y+18,44,3,tan);
        }
      }
    }
    if(k===3){
      for(let j=0;j<7;j++)box(184+j,12,2,64,oak);
      for(let j=0;j<8;j++)box(180-j,61+j*2,16+2*j,3,j>5?orange:sun);
      disc(190,80,3,brown);line(188,50,200,42,ink,2);
    }
  }
}
function net(s,t){
  twinkle(t,36,104);
  for(const v of [20,105]){box(24,v,336,8,ink);box(25,v+1,334,6,brown);box(25,v+1,334,2,flax)}
  for(let i=0;i<5;i++){
    const x=52+i*70;
    for(let j=0;j<15;j++){
      box(x+j*4,38,1,65,'#231f3044');
      box(x,38+j*4,60,1,'#231f3044');
    }
  }
  for(let i=0;i<5;i++){
    const x=52+i*70,u=52+(s.net[i]-1)*70,k=colors[s.net[i]-1];
    line(u-2,28,x-2,101,ink,5);line(u-1,28,x-1,101,k,3);
  }
  for(let i=0;i<5;i++){
    const x=52+i*70;
    for(const [y,j] of [[24,i],[103,s.net[i]-1]]){
      disc(x,y,14,ink);disc(x,y,12,colors[j]);disc(x,y,9,night);label(j+1,x,y,colors[j],15);
    }
    if(s.net[i]===i+1){glow(x+15,91,9,mint);label('✓',x+16,87,mint,13)}
  }
  for(let i=0;i<3;i++){
    const x=91+101*i;
    plaque(x,146,84,34,tan,brown);plaque(x,146,80,30,flax,night);
    label('ABC'[i],x-23,147,gold,15);
    label(['1⇄2','2←4','4⇄5'][i],x+10,147,ice,13);
  }
}
function garden(s,t){
  const n=flow(s.gate);
  box(4,20,376,14,ink);box(5,22,374,10,teal);box(5,24,374,2,sky);
  for(let i=0;i<3;i++){
    const x=73+i*119;
    box(x-8,30,16,68,ink);box(x-6,32,12,66,tan);
    box(x-4,32,8,66,teal);
    for(let j=0;j<6;j++)box(x-3,36+(j*8+t*14)%56,6,2,mint);
    spindle(x,53,19,s.gate[i]*.6);
    label('ABC'[i],x,54,ice,16);label(s.gate[i]+'/'+(i===2?3:4),x+36,53,gold,13);
    const target=needs[s.plot][i],k=target===n[i]?mint:n[i]>target?'#ff917a':ice;
    plaque(x,122,100,64,k,plum);
    const h=n[i]*6;
    box(x-47,151-h,94,h,teal);
    if(h){
      box(x-47,151-h,94,3,sky);
      for(let j=0;j<6;j++)box(x-45+(j*15+t*7)%84,154-h+sin(t*2+j)*2,5,1,mint);
    }
    for(let j=0;j<8;j++)box(x-47+j*12,151-target*6,9,2,gold);
    label(n[i]+' / '+target,x,119,k,17);
    if(n[i]===target)label('✓',x+32,118,mint,14);
    label(['Left','Center','Right'][i],x,166,ice,12);
  }
}
function street(k,t){
  if(k===1){
    tree(45,120,56,fruit);tree(364,90,48,fruit);
    for(let i=0;i<12;i++)disc(30+rng(34),51+rng(14),2,'#f6b342');
    oval(45,122,17,5,ink);oval(45,121,15,4,'#a59679');
    box(42,93,6,28,brown);line(43,103,47,108,plum,2);line(43,100,46,104,flax);
    spindle(195,50,24,t*.25);box(184,76,22,43,ink);box(188,78,14,40,teal);
    dock(264,130,120);
    for(let x=302;x<350;x+=16){basket(x,132);foliage(x,117,9,9,fruit)}
    citizen(143,121,orange,brown,t);return;
  }
  twinkle(t,25,104);
  if(k===0){
    citizen(224,115,teal,ice,t);
    basket(78,121);basket(54,124);
    plaque(306,123,52,34,tan,brown);
    for(let x=285;x<332;x+=4)box(x,108,1,32,flax);
    oval(304,113,13,6,ink);
    box(293,109,20,3,tan);box(299,106,9,3,paper);
    line(297,104,284,124,flax);
    box(271,123,26,4,ink);box(273,123,22,2,sun);
    box(275,126,18,3,ink);box(276,125,16,2,orange);
    line(283,122,283,112,ink,2);
    for(let j=0;j<9;j++)box(285,113+j,j+1,1,ice);
    plaque(180,123,45,22,flax,tan);
    for(let i=0;i<3;i++){oval(170+i*10,121,4,8,teal);box(168+i*10,116,2,2,ice)}
  }
  if(k===2){
    citizen(118,105,'#9856ab',gold,t);
    plaque(192,131,100,49,brown,flax);plaque(192,130,94,44,ice,paper);
    line(185,116,206,116,red);for(let j=0;j<3;j++)box(157,123+j*5,68-7*j,2,oak);
    disc(224,139,8,red);disc(223,139,4,orange);box(219,138,8,2,ice);
  }
  if(k===3){
    citizen(233,107,red,ice,t);
    line(199,76,203,74,brown,2);line(198,75,201,73,flax);
    line(72,10,72,84,brown,3);spindle(73,65,10);
    disc(73,91,10,ink);disc(73,91,8,sun);disc(73,91,5,night);box(75,81,11,11,night);
    plaque(313,129,66,31,brown,paper);box(311,114,2,29,oak);
    for(let i=0;i<4;i++){box(286,118+5*i,19,1,oak);box(318,118+5*i,20,1,brown)}
  }
}
const cache=new WeakMap();
export function paint(canvas,s,ctx,t=0){
  let temp=cache.get(canvas);
  if(!temp){
    const base=document.createElement('canvas');
    base.width=384;base.height=180;
    temp={base,key:null};cache.set(canvas,temp);
  }
  let scene='village',ward=s.job===0?0:s.job;
  if(['launch','brief','river','load','review','reach'].includes(s.page))scene='river';
  if(['bend','towing','magic','thanks'].includes(s.page))scene='rafts';
  if(['tower','drawer','lift','running'].includes(s.page))scene='lift';
  if(['ask','reward','pledge','job','door','delivered','net-end','bed-end'].includes(s.page))scene='street';
  if(s.page==='door'||s.page==='delivered')ward=s.ward===2?3:s.ward;
  const key=scene==='village'?[scene,s.page,s.pledges,s.loads.length].join(':'):scene==='street'?scene+ward:scene+s.river.index;
  seed=2346;
  if(temp.key!==key){
    c=temp.base.getContext('2d');c.save();
    if(scene==='river')chartBackground(s.river);
    else if(scene==='lift')liftBackground();
    else if(scene==='rafts')millBank();
    else if(scene==='street')workshop(ward);
    else village(s);
    c.restore();temp.key=key;
  }
  seed=18773;
  c=canvas.getContext('2d');c.save();c.imageSmoothingEnabled=false;
  c.drawImage(temp.base,0,0);
  if(scene==='river')chart(s.river,t);
  else if(scene==='lift')lift(s,t);
  else if(scene==='rafts')millRafts(s,t);
  else if(scene==='village')villageLife(s,t);
  else if(ward===0&&(s.page==='job'||s.page==='net-end'))net(s,t);
  else if(ward===1&&(s.page==='job'||s.page==='bed-end'))garden(s,t);
  else street(ward,t);
  c.restore();
}
