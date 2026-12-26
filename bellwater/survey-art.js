import {point,cells,maps,trail,beam,berth,seat,danger,remaining,vaneNames,vaneHealth,vaneSpots,possibilities} from './survey-field.js';
import {drawFighter} from './fighters.js';

const {round,sin,cos,floor,abs,min,max,sqrt,PI}=Math;
const ink='#172439',slate='#38435a',tile='#617686',fog='#aac7c4',mist='#e9fad9',
  gold='#ffbd59',light='#fff3ad',white='#fffdef',red='#e9513f',hot='#ff8661',
  bronze='#a35e36',oak='#78422e',walnut='#532e30',mint='#8aead0',blue='#377ca4',
  moss='#28635a',pine='#133f49',green='#519354',lime='#bad369',tan='#edb56f';
const sunset=['#715881','#d06c68','#ffc271','#fff2bc'];
const dawn=['#3b7b9b','#7ecfce','#ffe7a6','#fff7cb'];
const palette=(frost)=>frost?['#1c4550','#2c6d71','#5f9891','#adcbc1']:['#1e4d4d','#31715a','#66a24d','#b7d85d'];
const fall=['#7f4142','#b7492b','#eb7236','#ffbf4f'];
const caches=new WeakMap();
export function paint(canvas,s,ctx,t){
  if(!caches.has(canvas))caches.set(canvas,renderer(canvas));
  caches.get(canvas)(s,t);
}
function renderer(canvas){
  const view=canvas.getContext('2d');
  const base=document.createElement('canvas');
  base.width=384;base.height=180;
  let c,seed,cacheKey,ridge;
  const dice=n=>floor(n*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[dice(list.length)];
  function r(x,y,w,h,k){c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))}
  const dot=(x,y,k,z=1)=>r(x,y,z,z,k);
  function line(x,y,u,v,k,w=1){
    const n=max(1,abs(u-x),abs(v-y));
    for(let i=0;i<=n;i++)dot(x+(u-x)*i/n,y+(v-y)*i/n,k,w);
  }
  function oval(x,y,w,h,k){
    h=round(h);
    for(let i=-h;i<=h;i++){
      const d=round(w*sqrt(1-(i/h)**2));
      r(x-d,y+i,2*d+1,1,k);
    }
  }
  const disk=(x,y,z,k)=>oval(x,y,z,z,k);
  function ring(x,y,w,h,k,size=1){
    for(let i=0;i<160;i++)dot(x+w*cos(i*PI/80),y+h*sin(i*PI/80),k,size);
  }
  function gradient(x,y,w,h,...colors){
    const g=c.createLinearGradient(x,y,x,y+h);
    colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));r(x,y,w,h,g)
  }
  function glow(x,y,w,k,amount='b5'){
    const g=c.createRadialGradient(x,y,0,x,y,w);
    g.addColorStop(0,k+amount);g.addColorStop(1,k+'00');
    r(x-w,y-w,w*2,w*2,g);
  }
  function caption(x,y,text,col=white,size=12){
    c.save();
    c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=3;c.strokeStyle=ink;
    c.strokeText(text,round(x),round(y));c.fillStyle=col;c.fillText(text,round(x),round(y));
    c.restore();
  }
  function plaque(x,y,text,col=white,size=12){
    const w=round(text.length*size*.31)+5;
    r(x-w-1,y-9,2*w+2,18,ink);r(x-w,y-8,2*w,16,'#22384a');r(x-w,y+7,2*w,1,bronze);
    caption(x,y,text,col,size);
  }
  function spark(x,y,k,t){
    const g=round(2+sin(t*3+x));
    r(x-g,y,2*g+1,1,k);r(x,y-g,1,2*g+1,k);dot(x,y,white);
  }
  function gear(x,y,w,t){
    for(let i=0;i<16;i++){
      const a=i*PI/8+t,u=x+w*cos(a),v=y+w*sin(a);
      const k=round(w/6);
      r(u-k,v-k,2*k,2*k,ink);r(u-k+1,v-k+1,2*k-2,2*k-2,bronze);
      if(!(i%2))line(x,y,u,v,ink,3);
    }
    for(const [z,col] of [[1,ink],[.96,bronze],[.88,gold],[.84,oak],[.76,ink]])ring(x,y,w*z,w*z,col,2);
    for(let i=0;i<8;i++){const a=i*PI/4+t;line(x,y,x+w*.8*cos(a),y+w*.8*sin(a),bronze,2)}
    disk(x,y,w*.29,ink);disk(x,y,w*.22,gold);disk(x,y,w*.13,bronze);
  }
  function tree(x,y,z,frost=ridge){
    const high=pick(palette(frost));
    r(x-1,y-z,3,z,walnut);
    for(let i=0;i<z;i++){
      const w=round((i%max(2,floor(z*.26))*.2+i*.17)+dice(2));
      r(x-w,y-z+i,w*2,1,pine);
      r(x-w,y-z+i,w+1,1,i<z*.16?fog:high);
    }
    for(let i=0;i<z*.35;i++){
      const v=dice(z*.83),u=x-dice(1+v*.18);
      r(u,y-z+v,dice(2)+1,1,pick(palette(frost).slice(1)));
    }
  }
  function clump(x,y,w,k){
    const [a,b,d,e]=k;
    disk(x,y,w,a);
    for(let i=0;i<w*3;i++)disk(x+dice(2*w)-w,y+dice(w*1.5)-w,max(1,dice(w/2)+1),i%2?b:a);
    for(let i=0;i<w*w/2;i++){
      const u=dice(2*w)-w,v=dice(2*w)-w*1.5;
      const hue=u+v<-w*.65?e:u+v<0?d:b;
      dot(x+u,y+v,hue,1+dice(3));
    }
  }
  function grass(x,y,w,h,k){
    for(let i=0;i<w*h*.23;i++)r(x+dice(w),y+dice(h),dice(3)+1,1,pick(k));
  }
  function wall(x,y,w,h){
    r(x,y,w,h,ink);
    for(let j=2;j<h-3;j+=6){
      for(let i=j%4?2:6;i<w-5;i+=11){
        r(x+i,y+j,min(w-i-1,10),5,pick([tile,slate,'#4b596c']));
        r(x+i,y+j,5+dice(4),1,'#9aaba7');
      }
    }
    r(x-1,y-2,w+2,5,ink);r(x,y-2,w,3,fog);r(x,y-2,w,1,mist);
  }
  function planks(x,y,w,h){
    r(x,y,w,h,ink);
    for(let i=x+1;i<x+w-3;i+=7){
      r(i,y+1,6,h-2,pick([bronze,oak,'#955138']));r(i,y+1,6,1,tan);dot(i+3,y+3,ink);
      if(dice(2))r(i+2,y+h-5,1,3,walnut);
    }
  }
  function sky(sunX,sunY,warm,snow){
    gradient(0,0,384,100,...warm?sunset:dawn);
    glow(sunX,sunY,56,light);disk(sunX,sunY,16,'#fff4b1');
    for(let j=0;j<24;j++){
      const x=dice(430)-40,y=dice(47);
      for(let k=0;k<13;k++){const u=dice(42);r(x+u,y-dice(6),3+dice(23),1,pick(['#f6f4d633','#fceec564','#ffffff35']))}
      r(x,y,45+dice(24),1,'#fffbd485');
    }
    for(let j=0;j<3;j++){
      const dark=warm?['#af7881','#835f74','#4d5268']:['#729aa0','#557f8c','#395e74'];
      const lit=warm?['#f5b48d','#d78b77','#9b676b']:['#b5c9ad','#749995','#547d83'];
      for(let i=0;i<=8;i++){
        const a=i*60-24+dice(30),top=abs(a-sunX)<42?64+j*14:17+j*18+dice(25);
        for(let x=-53;x<53;x++){
          const y=round(top+abs(x)*(.68+j*.09)+2*sin(x*.33)+2*sin(x*1.2)+dice(3));
          const sunny=(a<sunX&&x>0)||(a>sunX&&x<0);
          if(y<118)r(a+x,y,1,118-y,sunny?lit[j]:dark[j]);
          if(y<118&&j<2&&snow&&top<57&&abs(x)<14)r(a+x,y,1,dice(5)+3,white);
          if(sunny&&dice(5)===0)line(a+x,y+3,a+x-(a<sunX?-4:4),y+8,dark[j]);
        }
      }
    }
    for(let j=0;j<80;j++)tree(dice(384),99+dice(12),12+dice(21),snow);
  }
  function water(y,warm=false){
    gradient(0,y,384,180-y,...warm?['#e8ad7e','#905f65','#354d61']:['#86d3b5','#2d8888','#184257']);
    for(let i=0;i<850;i++){
      const x=dice(384),v=y+dice(180-y);
      r(x,v,1+dice(9),1,pick(['#fffbc830','#efffc735','#09466364','#11283927']));
    }
    for(let i=0;i<175;i++){
      const x=176+dice(35)+dice(31)-30,y0=y+dice(180-y);
      r(x,y0,2+dice(8),1,pick(['#fff2ad89','#ffed8564','#ffffff88']));
    }
  }
  function birds(t){
    for(let i=0;i<6;i++){
      const x=84+i*9+sin(t*.5)*20,y=29-2*i+sin(t*.8+i)*3;
      const flap=round(2*sin(t*4+i));
      line(x-3,y+flap,x,y+1,ink);line(x,y+1,x+3,y+flap,ink);
    }
  }
  function ripples(t){
    for(let i=0;i<49;i++){
      const x=(i*43+sin(t+i)*4+364)%384,y=118+(i*29)%60;
      if(cos(i+t*1.4)>.53)r(x,y,3+2*sin(t+i),1,'#faffbf93');
    }
  }
  function house(x,y,w,h,indigo=false){
    const top=y-h;
    r(x-w,top,2*w,h,ink);r(x-w+2,top+2,2*w-4,h-4,'#deb46b');
    r(x-w+2,top+2,w/2,h-4,bronze);
    for(let i=0;i<2;i++)r(x-w+3,top+i*h/2,2*w-6,2,walnut);
    for(const d of [-1,1]){
      const cx=x+d*(w-7);r(cx-4,top+6,8,min(12,h-7),walnut);
      r(cx-3,top+7,6,min(8,h-10),light);r(cx,top+7,1,min(8,h-10),bronze);
      glow(cx,top+8,9,gold);
      r(x+(w-2)*d-1,top,2,h,walnut);
    }
    r(x-4,y-14,9,14,ink);r(x-3,y-12,7,11,oak);dot(x+2,y-6,gold);
    for(let i=0;i<w+5;i++){
      r(x-i,top-w+i-3,i*2+1,1,ink);
      if(i>1)r(x-i+2,top-w+i-3,i*2-3,1,(indigo?[pine,blue,moss]:[walnut,'#af4536','#c8673c'])[i%3]);
      if(i>4)dot(x-i+2,top-w+i-3,indigo?mint:gold);
    }
    r(x-w-4,top+1,w*2+9,2,ink);
    if(w>12){disk(x,top-w/2,4,ink);disk(x,top-w/2,3,light)}
  }
  function person(x,y,coat,cap=gold){
    oval(x,y+1,6,2,'#101b3070');
    r(x-4,y-10,9,10,ink);r(x-3,y-10,7,8,coat);r(x-4,y-5,8,1,tan);r(x,y-3,1,3,walnut);
    r(x-5,y-17,11,9,ink);r(x-4,y-16,9,7,'#ffc48d');dot(x+2,y-12,ink,2);
    r(x-6,y-18,13,4,ink);r(x-4,y-20,9,5,ink);r(x-3,y-19,7,5,cap);r(x-5,y-17,11,2,cap);
  }
  function pip(x,y,t){
    const u=round(sin(3*t));
    oval(x,y,13,3,'#101b3070');
    r(x-6,y-10,6,10,ink);r(x+1,y-10,6,10,ink);
    r(x-8,y-22+u,17,16,ink);r(x-7,y-20+u,15,12,'#276877');r(x-1,y-16+u,8,7,moss);
    r(x-7,y-11+u,15,2,bronze);r(x-5,y-22+u,12,4,gold);
    r(x-13,y-22+u,7,13,ink);r(x-12,y-21+u,5,11,bronze);
    r(x-9,y-34+u,18,14,ink);r(x-6,y-30+u,14,9,'#eea16b');r(x-8,y-31+u,7,10,walnut);
    r(x+1,y-28+u,9,5,ink);dot(x+2,y-27+u,mint,3);dot(x+7,y-27+u,mint,3);
    r(x-12,y-34+u,25,5,ink);r(x-10,y-33+u,22,3,'#f7b744');r(x-8,y-38+u,15,6,ink);
    r(x-7,y-37+u,13,5,bronze);r(x-6,y-37+u,7,2,gold);r(x-8,y-34+u,16,2,red);
    line(x+11,y-25,x+14,y-1,ink,3);line(x+12,y-25,x+15,y-1,tan);
    disk(x+12,y-26,5,ink);disk(x+12,y-26,4,gold);disk(x+12,y-26,3,moss);dot(x+11,y-28,mint,2);
  }
  function ledge(x,y,w,h){
    r(x,y,w,h,ink);grass(x,y,w,h,[tile,slate,'#23344b']);
    for(let i=x;i<x+w;i+=3){const q=dice(8);
      r(i,y+1,3,5+q,green);r(i,y,3,3,lime);
      if(!dice(3))r(i,y,1,q+7,gold);
    }
    for(let i=x+3;i<x+w-5;i+=6)dot(i,y+dice(7),pick([lime,gold,white,red]));
  }
  function chart(s){
    sky(190,28,ridge,true);water(99,ridge);
    for(let i=0;i<5;i++){
      const x=i*41+101;
      wall(x,65,11,45);
      r(x,64,47,8,slate);r(x,63,47,2,tan);
      for(let j=0;j<32;j++){
        const h=round(21-sqrt(1-((j-15.5)/16)**2)*21);
        r(x+10+j,71,1,h,slate);dot(x+10+j,71+h,tan);
      }
    }
    for(let i=0;i<64;i++){
      const x=dice(384);
      if(x<97||x>290)tree(x,123-dice(17),13+dice(38));
    }
    for(const [x,y,w] of [[0,130,122],[286,120,102],[133,104,58],[190,69,53]]){
      ledge(x,y,w,14);
      for(let i=0;i<7;i++)tree(x+dice(w),y+3,10+dice(22));
    }
    for(const [x,y] of [[31,128],[68,129],[147,104],[176,104],[307,119],[360,121]])house(x,y,13,16,x%2);
    house(216,69,15,22,true);
    wall(294,64,24,57);house(306,73,16,24);
    for(let i=0;i<2;i++)clump(i?374:10,140,22,i?fall:palette(false));
    planks(40,146,96,9);r(45,154,5,27,oak);r(125,154,5,27,oak);
    for(let i=0;i<24;i++)clump(dice(384),183+dice(8),9+dice(8),pick([fall,palette(false)]));
  }
  function village(){
    sky(220,20,true,true);water(130,true);
    for(let i=0;i<28;i++)tree(dice(384),124,15+dice(44));
    ledge(0,122,384,19);
    for(let i=0;i<19;i++)clump(dice(384),115,9+dice(10),dice(3)?palette(false):fall);
    wall(39,49,12,38);house(69,121,35,50);
    house(192,122,42,56,true);house(316,121,34,46);
    for(let i=0;i<3;i++){
      const x=275+i*30;
      for(let j=0;j<5;j++){r(x-7,109+j*3,16,3,ink);r(x-6,109+j*3,14,2,gold)}
      r(x-2,117,5,4,ink);
    }
    for(let i=0;i<3;i++){oval(38+i*16,117,8,5,walnut);oval(38+i*16,116,7,4,gold);dot(38+i*16,114,white,2)}
    r(212,100,11,24,ink);r(213,101,9,18,red);r(214,105,7,2,ink);r(215,111,5,4,white);
    planks(84,145,156,12);r(96,157,5,23,oak);r(221,157,5,23,oak);
    for(let i=0;i<8;i++)clump(i<4?dice(28):363+dice(20),108+dice(31),9+dice(11),fall);
  }
  function rescue(){
    sky(190,40,ridge,ridge);
    if(!ridge)water(88);
    else{
      gradient(0,100,384,80,'#4e5771','#2c405c','#18384d');
      for(let j=0;j<90;j++)tree(dice(384),180,10+dice(42));
    }
    for(let i=0;i<4;i++){
      const [x,y]=berth(i);
      if(ridge){
        ledge(x-22,y+24,46,180-y);
        r(x-4,y-47,9,68,ink);r(x-2,y-46,4,63,oak);
        r(x-22,y-43,45,5,ink);
        for(const d of [-1,1]){line(x,y-26,x+d*16,y-41,bronze,3);disk(x+d*20,y-43,5,ink);disk(x+d*20,y-43,3,gold)}
      }else{
        for(const d of [-1,1]){
          r(x+d*26,y,5,41,ink);r(x+d*26+1,y,2,39,oak);
          oval(x+2+d*26,y+42,8,1,'#f2f5b65b');
        }
      }
      planks(x-37,y+16,74,11);
      for(const u of [x-34,x+32]){r(u,y-9,5,29,walnut);r(u,y-10,5,3,gold)}
      if(i&&ridge)line(x-96,berth(i-1)[1]-43,x,y-43,ink,2);
    }
  }
  function glass(){
    sky(142,42,false,true);water(125);
    for(let j=0;j<13;j++)tree(dice(384),129,20+dice(38));
    for(const [x,w] of [[-5,57],[87,24],[258,24],[328,61]]){
      wall(x,12,w,125);
      for(let i=0;i<4;i++){r(x-5,18+i*32,w+10,5,ink);r(x-4,19+i*32,w+8,2,bronze)}
    }
    wall(0,0,384,21);wall(0,139,384,42);
    ring(74,51,18,18,ink,5);ring(74,51,18,18,gold,3);ring(74,51,17,17,bronze,2);
    planks(265,93,52,44);
    for(let j=0;j<5;j++){r(271,100+j*6,20+dice(18),2,light)}
    for(let i=0;i<55;i++){
      const x=dice(384),y=dice(18);
      clump(x,y,3+dice(10),palette(false));
      if(dice(3))continue;
      for(let j=y;j<y+14+dice(38);j++){
        const u=x+sin(j*.3)*3;
        dot(u,j,green);if(j%5===1)dot(u+1,j,lime,3);
      }
    }
    for(let i=0;i<26;i++)clump(dice(384),166+dice(18),3+dice(14),palette(false));
    for(const a of [0,1,2]){
      const k=a*2*PI/3+.5;
      line(187,79,188+65*cos(k),80+65*sin(k),ink,8);
      line(190,82,191+65*cos(k),83+65*sin(k),tan,2);
    }
  }
  function watch(){
    sky(190,31,true,true);gradient(0,105,384,75,'#8b6e7c','#f8b686');
    for(let i=0;i<15;i++)tree(dice(370),153,20+dice(38));
    wall(0,147,384,35);
    for(const [x,w,h] of [[-7,49,151],[107,23,44],[188,27,28],[298,32,39],[353,36,116]]){
      wall(x,145-h,w,h);
      for(let i=0;i<3;i++)clump(x+dice(w),145-h,4+dice(6),palette(true));
    }
    for(let j=0;j<8;j++)clump(340+dice(48),151,4+dice(11),fall);
    for(const d of [-1,1])line(194,88,195+d*22,152,ink,4);
    line(195,88,195,149,bronze,3);r(182,89,26,13,ink);r(185,90,20,6,bronze);
    r(182,98,26,2,tan);
    line(195,92,212,76,gold,3);disk(213,76,6,ink);disk(213,76,4,mint);
  }
  function board(){
    gradient(0,0,384,180,...ridge?['#c88762','#805764','#455375','#244154']:['#23536c','#2c9198','#47a5a0','#225569']);
    for(let j=0;j<860;j++){
      const x=dice(384),y=dice(180);
      r(x,y,dice(7)+1,1,pick(['#713d3321','#f8ffc334','#9ac3ca2e']));
    }
    if(ridge)for(let i=0;i<40;i++)tree(dice(384),180,8+dice(46));
    for(const i of cells){
      const [x,y]=point(i);
      if(x<350){
        if(ridge){line(x,y,x+52,y,ink,2);line(x+3,y+3,x+51,y+3,ink)}
        else{r(x,y-3,52,7,oak);for(let j=0;j<52;j+=5)r(x+j,y-2,4,5,bronze)}
      }
      if(y<130){
        if(ridge){line(x-2,y,x-2,y+40,ink,2);line(x+3,y,x+3,y+40,ink)}
        else{r(x-3,y,7,40,oak);for(let j=0;j<40;j+=5)r(x-2,y+j,5,4,bronze)}
      }
    }
    for(const i of cells){
      const [x,y]=point(i);
      const blocked=maps[ridge?'ridge':'road'][i]==='#';
      if(ridge)ledge(x-19,y-8,38,16);
      else{oval(x,y+2,21,13,ink);oval(x,y,20,12,moss);oval(x,y-2,18,11,green)}
      grass(x-13,y-6,25,10,[green,moss,lime]);
      if(blocked){
        for(let j=0;j<4;j++)tree(x-9+dice(19),y+6,14+dice(17));
        clump(x+6,y+4,6,palette(ridge));
      }
    }
  }
  function mirrors(s){
    gradient(0,0,384,180,'#173744','#26334a','#152839');
    const b=beam(s);
    for(const i of cells){
      const [x,y]=point(i);
      r(x-25,y-19,50,38,ink);r(x-24,y-18,48,36,slate);
      r(x-23,y-17,46,34,b.clear.includes(i)?'#284551':walnut);
      r(x-22,y+15,44,1,ink);
      for(const a of [-1,1])for(const d of [-1,1])dot(x+a*20,y+d*14,tan,2);
      if(!b.clear.includes(i))gear(x,y,11,i);
      if(b.mirrors.includes(i)){
        disk(x,y,16,ink);disk(x,y,14,bronze);disk(x,y,12,'#0d2634');
      }
    }
  }
  function land(){
    gradient(0,0,384,180,'#d3a960','#feebae','#f4d693','#d08a56');
    grass(0,0,384,180,['#fffcc827','#8f4b2918','#81492924']);
    for(let i=0;i<=384;i++){
      const y=85+sin(i*.019)*32+cos(i*.04)*6;
      const w=13+sin(i*.05)*4;
      r(i,y-w,1,w*2,bronze);r(i,y-w+2,1,w*2-4,'#64afa1');
      if(dice(3)===2)r(i,y+dice(w)-w/2,5,1,'#f4ebb066');
    }
    for(let j=0;j<90;j++){
      const x=dice(384),y=dice(180);
      if(abs(y-85-sin(x*.019)*32)<30)continue;
      if(y<53){
        for(let i=0;i<10;i++)r(x-i,y+i,2*i+1,1,i%2?'#bb7f425f':'#88482e48');
      }else{
        line(x,y,x+4,y-10,'#78492485');line(x+4,y-10,x+8,y,'#78492485');
      }
    }
    for(let i=0;i<8;i++)r(10+i*52,10,1,160,'#583923a1');
    for(let i=0;i<5;i++)r(10,10+i*40,365,1,'#583923a1');
    for(const [x,w] of [[0,384],[4,376]]){
      r(x,x,w,2,walnut);r(x,178-x,w,2,walnut);
      r(x,x,2,180-x*2,walnut);r(382-x,x,2,180-x*2,walnut);
    }
  }
  function drawChart(s,t){
    ripples(t);birds(t);
    pip(75,148,t);
    for(let j=0;j<4;j++){
      const v=(j*.25+t*.45)%1;
      r(205+v*15,26-v*32,5,3,'#fff7d45b');
    }
    if(s.phase==='choose'||s.phase==='pack'){
      plaque(95,81,'Flooded road',!ridge||s.phase==='choose'?light:fog,12);
      plaque(282,20,'Kestrel Ridge',ridge||s.phase==='choose'?light:fog,12);
    }else{
      const open=s.fulfilled.includes('rescue');
      for(const [x,y,txt,id] of [[105,123,ridge?'Cable car':'Ferry','rescue'],[210,53,'Relay','relay'],[305,113,'Watch','vanes']]){
        const checked=s.fulfilled.includes(id);
        if(checked){
          ring(x,y,9,9,ink,2);disk(x,y,8,moss);
          line(x-5,y,x-1,y+4,mint,2);line(x-1,y+4,x+5,y-5,mint,2);
        }
        plaque(x,y+(id==='relay'?-32:32),txt,checked?mint:light);
      }
      if(open)plaque(171,130,s.hamlet?'Lowfern':'Mail',s.hamlet?mint:gold,11);
    }
  }
  function weather(t){
    for(let j=0;j<32;j++){
      const x=(j*57+t*27)%400,y=(j*43+sin(t*2+j)*3)%178;
      r(x,y,ridge?5:2,1,'#fff7d898');
    }
  }
  function pennant(x,y,k,t){
    r(x-1,y-8,3,20,ink);r(x,y-8,1,18,tan);
    for(let u=0;u<14;u++)r(x+u,y-9+sin(t*4+u*.35),1,10-floor(u/3),k);
    dot(x-1,y-10,light,3);
  }
  function trailBoard(s,t){
    const a=trail(s);
    const color=['',mint,hot,hot];
    for(const [j,i] of s.path.entries())if(j>0){
      const [x,y]=point(s.path[j-1]),[u,v]=point(i);
      line(x,y,u,v,ink,3);line(x+1,y+1,u+1,v+1,gold);
    }
    for(const i of cells){
      const [x,y]=point(i);
      if(a.map[i]==='#')continue;
      const near=a.can(i),cost=a.cost(i);
      if(near){
        ring(x,y,21,14,ink,2);ring(x,y,21,14,color[cost]);
        disk(x-16,y+8,8,ink);
        caption(x-16,y+9,cost,color[cost],11);
      }
      if(a.map[i]==='G'){
        for(const u of [x-10,x+6]){r(u,y-13,6,23,ink);r(u+1,y-11,3,20,tan)}
        r(x-13,y-14,28,6,ink);r(x-12,y-13,26,3,gold);
        if(a.count===3)glow(x,y,18,light);
      }
      if(a.posts.includes(i))pennant(x-4,y,s.path.includes(i)?mint:red,t);
      if(i===a.at){
        person(x,y+6,blue,gold);
        for(let j=0;j<6;j++)r(x-6+j,y-25+j,13-j*2,1,light);
      }
      if(i===s.marker){
        glow(x,y,22,gold);ring(x,y,18,11,light,2);
      }
    }
    weather(t);
  }
  function evac(s,t){
    if(!ridge)ripples(t);
    const p=s.pier;
    const active=s.phase==='rescue'&&remaining(s);
    for(let i=0;i<4;i++){
      const [x,y]=berth(i);
      const n=p?.people[i]??(i%2?4:3);
      for(let j=0;j<n;j++)person(x-24+j*15,y+15,[blue,red,green,bronze][j],[gold,mint,hot,light][j]);
      if(!active)continue;
      if(!n){plaque(x,y-11,'Safe',mint);continue}
      const target=danger(s)===i,near=danger(s,1)===i;
      if(target||near){
        glow(x,y,40,p.ward>3?mint:hot);
        plaque(x,y-35,target?(near?'Next ×2':'Next'):'Then',p.ward>(target?3:4)?mint:hot,11);
      }
      plaque(x,y-13,seat(i)+' · '+n,white,13);
      r(x-22,y+28,45,8,ink);
      for(let j=0;j<Math.max(p.railing[i],5);j++)r(x-20+8*(j%5),y+30,7,4,j>=5?gold:p.railing[i]>j?mint:slate);
      if(p.armed)ring(x,y,40,34,light,2);
    }
    if(s.phase==='harbor'){
      if(!s.examined.includes('coil')){
        for(let i=4;i<10;i+=2)ring(63,125,i,i*.5,gold,2);
      }
      if(!s.examined.includes('post')){
        r(275,82,20,14,ink);r(276,83,18,12,tan);
        line(276,83,285,91,walnut);line(285,91,293,83,walnut);
      }
    }
    const x=berth(p?.boat??(ridge?3:0))[0],y=153+sin(t*3);
    if(ridge){r(0,122,384,2,ink);r(x-2,120,4,22,ink);r(x-27,y-20,54,4,walnut)}
    person(x-7,y-3,moss,light);person(x+8,y-3,blue,red);
    for(let j=0;j<11;j++){
      r(x-30+j,y-6+j,60-j*2,1,ink);
      if(j&&j<9)r(x-27+j,y-6+j,54-j*2,1,j===2?gold:bronze);
    }
    if(active&&p.ward>3)ring(x,y-6,36,20,mint,2);
    if(!active)birds(t);
  }
  function optics(s,t){
    const a=beam(s);
    for(let j=1;j<a.path.length;j++){
      const [x,y]=point(a.path[j-1]),[u,v]=point(a.path[j]);
      line(x-2,y-2,u-2,v-2,'#fa99438b',5);line(x-1,y-1,u-1,v-1,gold,3);line(x,y,u,v,white);
      const f=(t*2)%1;spark(x+(u-x)*f,y+(v-y)*f,light,t);
    }
    for(const i of a.mirrors){
      const [x,y]=point(i),d=a.slash(i)?-10:10;
      if(s.align===i){glow(x,y,24,light);ring(x,y,17,17,gold,2)}
      if(a.path.includes(i))ring(x,y,14,14,mint);
      line(x-12,y-d-2,x+8,y+d-2,ink,5);
      line(x-11,y-d-1,x+9,y+d-1,blue,3);
      line(x-11,y-d-1,x+9,y+d-1,white,2);
    }
    for(const i of [a.source,...a.plates]){
      const [x,y]=point(i),on=s.lit.includes(i),sun=i===a.source;
      disk(x,y,14,ink);disk(x,y,12,gold);disk(x,y,9,sun?white:on?mint:oak);
      if(on||sun){glow(x,y,22,on?mint:gold);spark(x,y,light,t)}
      else{ring(x,y,5,5,light);dot(x-1,y-1,gold,3)}
    }
  }
  function defend(s,t){
    const f=s.fight;
    drawFighter(c,'mara',83,148,'idle',t);
    drawFighter(c,'orin',124,148,f?.guard===2?'guard':'idle',t);
    pip(164,147,t);drawFighter(c,'tess',233,149,'idle',t);
    if(!f){
      if(!s.examined.includes('vine')){gear(66,136,9,1);ring(66,136,5,5,light)}
      if(!s.examined.includes('egg')){disk(318,83,9,bronze);disk(318,82,7,gold);spark(318,82,light,t)}
    }
    for(const [i,[x,v]] of vaneSpots.entries()){
      const foe=f?.vanes[i];
      if(foe&&!foe.hp)continue;
      const y=v+sin(i+t*2)*4,hotHit=foe?.wait===1,focus=f?.focus===i;
      if(hotHit){
        line(x,y,198,112,'#ff662282');glow(x,y,23,red);
      }
      for(const d of [-1,1]){
        const wing=sin(i*3+t*5)*7;
        for(let j=0;j<3;j++){
          const u=x+d*(33-5*j),w=y+wing-15+j*8;
          line(x,y,u,w,ink,5);line(x+1,y+1,u+1,w+1,j===1?bronze:gold,3);
        }
      }
      gear(x,y,10,t);disk(x,y,8,ink);disk(x,y,5,hotHit?red:mint);
      dot(x-2,y-2,light,3);
      if(!f)continue;
      if(focus)ring(x,y,23,18,light,2);
      plaque(x,y-26,vaneNames[i]+' '+foe.wait,hotHit?hot:light,11);
      r(x-19,y+14,40,6,ink);r(x-18,y+15,38*foe.hp/vaneHealth[i],4,focus?mint:gold);
    }
    if(f){
      plaque(192,164,'Tripod '+f.hp+' / '+f.limit,f.hp<8?hot:mint);
      glow(210,76,15,mint);
    }
  }
  function echoMap(s,t){
    const candidates=possibilities(s);
    for(const i of cells){
      const [x,y]=point(i),pin=s.echoes.find(([at])=>at===i);
      if(s.flags.includes(i)){
        pennant(x-4,y,red,t);glow(x,y,17,gold);
      }else if(pin){
        disk(x,y,12,ink);caption(x,y,pin[1],white,15);
      }else if(candidates.includes(i)&&s.flags.length<3){
        if(s.contours){r(x-23,y-18,47,36,'#31795e8f');ring(x,y,13,13,moss,2)}
        disk(x,y,3,ink);dot(x-1,y-1,light,3);
      }else{
        r(x-25,y-19,51,39,'#5449383c');
        line(x-3,y-3,x+3,y+3,oak);line(x+3,y-3,x-3,y+3,oak);
      }
    }
    for(let i=1;i<s.flags.length;i++){
      const [x,y]=point(s.flags[i-1]),[u,v]=point(s.flags[i]);
      line(x,y,u,v,ink,3);line(x+1,y+1,u+1,v+1,gold);
    }
    if(s.flags.length===3)plaque(192,93,'Buried junction',light);
  }
  const scenes={
    choose:'chart',map:'chart',pack:'chart',report:'chart',
    harbor:'rescue',watch:'watch',battle:'watch',trail:'board',relay:'mirrors',plot:'land'
  };
  const backgrounds={chart,rescue,glass,watch,board,mirrors,land,village};
  return (s,t)=>{
    const kind=scenes[s.phase]||s.phase;
    ridge=s.route==='ridge';
    const key=kind+'-'+ridge;
    if(cacheKey!==key){
      c=base.getContext('2d');seed=ridge?13177:412;
      r(0,0,384,180,ink);
      backgrounds[kind](s);
      cacheKey=key;
    }
    c=view;c.save();c.drawImage(base,0,0);
    switch(kind){
      case 'chart':drawChart(s,t);break;
      case 'board':trailBoard(s,t);break;
      case 'rescue':evac(s,t);break;
      case 'mirrors':optics(s,t);break;
      case 'watch':defend(s,t);break;
      case 'land':echoMap(s,t);break;
      case 'village':{
        pip(132,145,t);birds(t);
        if(s.mail>0)person(75,125,red,light);
        if(s.mail>1)person(325,130,moss,gold);
        if(s.mail>2)person(192,128,bronze,red);
        for(let i=0;i<6;i++){
          const f=(i*.17+t*.29)%1;
          disk(46+sin(f*7)*4,46-f*27,round(2+f*5),'#fff9d469');
        }
        break;
      }
      case 'glass':{
        gear(190,82,44,t/4);disk(190,82,29,ink);disk(190,82,26,moss);disk(190,82,22,mint);
        disk(185,76,15,white);glow(190,82,48,mint);
        line(0,31,190,80,'#fff8b2a4',4);
        for(let i=0;i<8;i++)spark(74+25*sin(i+t),54+12*cos(i*8+t*2),white,t);
        pip(103,152,t);
        break;
      }
    }
    c.restore();
  };
}
