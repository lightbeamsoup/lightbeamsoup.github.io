// Postcards from the six celebrations. Keep the skyline tied to the edition
// being played, so an old invitation still looks like the town of its day.
import {brushes,ink,wood,timber,gold,mint,ivory,sea} from './craft-art.js';
import {bell,light} from './chronicle-art.js?v=40';
import {keeper,skiff} from './sprites.js';
import {coach} from './highrail-scenes.js';

const {round,floor,sin,cos,abs,PI}=Math;
const snow='#fff9de',peach='#ffbb7d',red='#cd4141',coral='#ff7d51',wine='#7c3446',jade='#187a68',
  leaf='#5fb774',teal='#174759',blue='#55cbff',purple='#624978',brass='#ee993d',dark='#0e1833';
const scenes={
  bell:     ['#0d1640','#5174b4','#434f93','#252f66','#17254f','#407da7','#101339',135],
  river:    ['#584484','#ffbb62','#b66672','#7d4b68','#422e51','#f29a68','#293160',186],
  sparks:   ['#140f32','#aa435c','#74406f','#492c59','#1e1539','#b55b6d','#2e1d45',299],
  jubilee:  ['#4c95c8','#ffe7a1','#888baa','#516c8e','#2b5265','#639c9b','#233d52',78],
  rivers:   ['#1c7fba','#d2fbe2','#69a8be','#3f7f9d','#245770','#58c1b6','#0f4159',192],
  invention:['#111b36','#2b8a9c','#2b617f','#264263','#152d50','#2b8192','#111c39',105]
};
function place({c},x,y,size,draw){
  c.save();c.translate(round(x),round(y));c.scale(size,size);draw();c.restore();
}
function star({box},x,y,k,r=2){
  box(x-r,y,2*r+1,1,k);box(x,y-r,1,2*r+1,k);box(x,y,1,1,snow);
}
function pennant({box,disc},x,y,w,k,t){
  box(x-2,y-3,4,2*w,ink);box(x-1,y-3,1,2*w,brass);disc(x,y-4,2,gold);
  for(let j=0;j<w;j++){
    const v=round(y+sin(j*.16-t*3)*1.5),h=round((w-j)*.48);
    box(x+j,v,1,h+2,ink);box(x+j,v+1,1,h,k);box(x+j,v+1,1,1,gold);
    if(j<3)box(x+j,v+2,1,h-1,gold);
  }
}
function lantern({box,glow},x,y,k=gold){
  box(x-1,y+3,3,4,timber);box(x-3,y-5,7,11,ink);box(x-4,y-3,9,7,ink);
  box(x-2,y-4,5,9,k);box(x-3,y-3,7,7,k);box(x-1,y-3,3,7,ivory);
  glow(x,y,14,k+'ab');box(x,y-2,1,5,snow);
}
function garland(b,x,y,u,v,drop,k,t,lamps=false){
  const arc=f=>y+(v-y)*f+4*drop*f*(1-f);
  for(let i=0;i<u-x;i++)b.box(x+i,arc(i/(u-x)),1,2,ink);
  const n=round((u-x)/16);
  for(let j=1;j<n;j++){
    const h=x+(u-x)*j/n,a=arc(j/n),color=j%2?k:gold;
    if(lamps&&j%2)lantern(b,h,a+5,k);
    else for(let i=0;i<9;i++)b.box(h-4+i,a+1,1,9-2*abs(4-i)+round(sin(t*2+i+j)),color);
  }
}
function deck({box,board,line},x,y,w){
  for(let u=x+7;u<x+w;u+=28){
    line(u,y,u+13,y+18,ink,4);box(u,y,8,24,ink);box(u+1,y,4,19,timber);
    box(u+1,y+3,1,16,wood);box(u-1,y+10,10,3,ink);box(u,y+10,8,1,brass);
  }
  board(x,y,w,6);box(x,y+2,w,1,gold);
}
function flowers({disc,box},x,y,r){
  for(let i=0;i<r;i++){
    const u=x+sin(i*4)*r,v=y+cos(i*5)*r*.55;
    disc(u,v+2,3,i%3?jade:leaf);disc(u,v,2,i%2?coral:snow);box(u,v,1,1,gold);
  }
}

// One static backing per drawing surface. Only water, lights, people and
// festival machinery need fresh paint while a choice is on screen.
const backgrounds=new WeakMap();
function backing(b,id,era){
  const doc=b.c.canvas?.ownerDocument;
  if(!doc)return skyline(b,id,era);
  let layer=backgrounds.get(b.c.canvas);
  if(layer?.id!==id||layer.era!==era){
    const el=doc.createElement('canvas');el.width=384;el.height=180;
    skyline(brushes(el),id,era);
    backgrounds.set(b.c.canvas,layer={id,era,el});
  }
  b.c.drawImage(layer.el,0,0);
}
function skyline(b,id,era){
  const {box,disc,wash,glow,line}=b;
  const [sky,haze,far,mid,near,water,deep,sun]=scenes[id];
  const night=['bell','sparks','invention'].includes(id);
  let seed=sun;
  const dice=n=>floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  wash(0,0,384,84,sky,haze);
  for(let i=0;i<98;i++){
    const x=dice(384),y=dice(60);
    if(night)box(x,y,1,1,i%3?'#d5edff93':ivory);
    else box(x,y,dice(34)+3,1,'#fffde447');
  }
  if(id!=='sparks'&&id!=='rivers'){
    glow(sun,34,72,night?'#84cfef99':'#ffe887dd');
    disc(sun,34,night?14:21,night?'#cff7ff':ivory);
    if(night)disc(sun+6,29,11,'#5583b4');
  }
  for(let i=0;i<11;i++){
    const x=dice(384),y=dice(42)+5;
    for(let j=0;j<5;j++)box(x+dice(30)-15,y+dice(6),16+dice(24),2,night?'#7981b122':'#fff6ca59');
  }
  for(let i=0;i<2;i++)for(let x=0;x<384;x++){
    const u=x*.052+i*5+sun,v=45+i*21+sin(u)*13+cos(u*1.95)*7+sin(u*6)*2+dice(3);
    box(x,v,1,97-v,i?mid:far);
    if(!i&&v<38)box(x,v,1,(38-v)*.66+dice(2),night?'#a7c3f263':'#fff6caae');
  }
  // Industry adds a viaduct and chimney pots. In Connection, a second
  // higher line runs between the stations, with signal lamps at the piers.
  for(let i=1;i<era;i++){
    const y=i===1?70:52;
    box(0,y,384,4,near);box(0,y,384,1,brass);
    for(let j=0;j<8;j++){
      const x=j*54+26*i-36;
      box(x,y,7,42,near);
      for(const d of [-1,1])line(x+2,y+16,x+d*15,y+2,near,3);
      if(i===2){
        box(x+2,y-10,2,10,near);disc(x+2,y-10,2,mint);glow(x+2,y-10,8,'#67ffd998');
      }
    }
  }
  if(id==='jubilee'||id==='rivers'){
    for(let i=0;i<12;i++){
      const x=dice(384),y=51+dice(38);
      for(let j=0;j<21;j++){
        box(x-j*.5,y+j,j+1,1,near);box(x-j*.5+1,y+j,j*.37,1,teal);
        if(j%4===3)box(x-j*.67,y+j,j*1.33,2,near);
      }
    }
  }
  for(let i=0;i<27;i++){
    const x=i*15-5,y=76+dice(15);
    if(era>1&&i%6===4){box(x+7,y-28,5,29,near);box(x+6,y-29,7,3,near);box(x+7,y-28,5,1,gold)}
    box(x,y,17,100-y,near);
    for(let j=0;j<=9;j++)box(x+8-j,y-9+j,1+2*j,2,j<2?brass:near);
    line(x-1,y,x+7,y-8,night?'#b85762':'#e77c58');
    for(let k=0;k<3;k++)if(dice(4)){
      box(x+3+4*k,y+3,2,4,k===0?coral:gold);
      if(k===2)glow(x+9,y+4,10,'#ffc45366');
    }
  }
  wash(0,96,384,84,water,deep);
  for(let i=0;i<420;i++)box(dice(384),96+dice(84),dice(13)+1,1,i%4?'#a2fffa2e':'#1d264e55');
  for(let i=0;i<33;i++)box(sun+sin(i*3.6)*i-7,96+i*2,6+dice(12),1,'#ffe59b8a');
}
// A whistle answers high on the ridge in later editions of Riverhome
// and the Answering Bell. The original first car still leads the visitors.
function train({box,disc,glow},era,town,t){
  const x=round((t*18+145)%486),y=era===3?52:70;
  const freight=town.car==='freight';
  for(let i=0;i<(era===3?3:1);i++){
    const a=x-43-i*22;
    box(a,y-8,20,7,ink);box(a,y-7,19,4,i?sea:freight?wood:red);
    if(i||!freight)for(let j=0;j<4;j++)box(a+2+j*4,y-6,2,3,ivory);
    else for(let j=0;j<3;j++)box(a+2+j*6,y-7,4,4,gold);
  }
  box(x-22,y-9,8,8,ink);box(x-20,y-7,4,3,gold);
  box(x-16,y-6,17,5,ink);box(x-6,y-10,3,6,ink);
  disc(x,y-5,2,gold);glow(x,y-5,8,'#ffe873ae');
  for(let i=0;i<5;i++)disc(x-5-3*i,y-13-i+round(sin(i+t)),2+i%2,'#fff9dde6',1+i%2);
}
function tide({box},t){
  for(let j=0;j<148;j++){
    const y=j*31%84;
    box(j*103%384+sin(t+j)*5,96+y,3+sin(t*2+j)*2+y*.08,1,j%3?'#a2fffa49':'#ffefb786');
  }
}

const costumes={
  mara:[gold,jade,peach],nia:[brass,'#20a489',peach],orin:[timber,'#3576af',peach],
  tess:['#aa4737',red,'#e79c69'],jo:[timber,brass,peach],fen:['#435472',sea,peach],
  brin:['#ffd694',red,'#c27556'],iven:['#392a46',jade,'#ed9b62'],pip:[purple,'#5272c5','#ce7650']
};
function guest(b,x,y,name,t,size=1,flip=false){
  const {box,disc,line,c}=b,[hair,coat,skin]=costumes[name];
  place(b,x,y,size,()=>{
    if(flip)c.scale(-1,1);
    disc(0,0,11,'#101b3c99',2);
    for(const d of [-6,2]){box(d,-9,5,9,ink);box(d,-3,6,2,timber)}
    c.translate(0,round(sin(t*2+x)*.7));
    disc(0,-15,10,ink,11);box(-8,-17,17,11,coat);box(-8,-9,17,3,ink);
    box(-5,-20,10,11,coat);box(-8,-13,17,2,timber);box(2,-13,3,2,gold);
    box(-8,-20,16,3,name==='orin'||name==='nia'?red:gold);
    box(-9,-20,4,7,coat);box(-8,-15,4,4,skin);
    const v=round(-14+sin(t*2)*2);
    line(6,-18,11,v,ink,5);line(6,-17,11,v+1,coat,3);box(11,v,4,4,skin);
    disc(0,-28,11,ink);disc(-1,-29,9,hair);
    disc(2,-26,8,timber);disc(3,-26,7,skin);box(-6,-26,3,4,skin);
    for(const u of [0,6]){
      box(u-1,-28,3,1,timber);box(u,-26,2,3,ink);box(u,-26,1,1,snow);
      box(u-1,-23,3,1,'#de7053');
    }
    box(3,-21,3,1,timber);line(-7,-28,0,-35,hair,3);line(-1,-34,7,-31,hair,3);
    box(-6,-36,8,1,ivory);
    if(name==='nia'||name==='mara'||name==='jo'){
      disc(-9,-34,5,ink);disc(-9,-34,4,hair);box(-10,-37,4,1,ivory);
      box(-10,-30,5,2,mint);
      if(name==='mara')for(let i=0;i<6;i++)disc(-10+(i%2),-26+i*3,2,i===5?mint:gold);
    }else if(name==='tess'){
      box(-9,-34,19,3,ink);
      for(const d of [-1,6]){disc(d,-33,4,ink);disc(d,-33,3,gold);disc(d,-33,2,teal);box(d-1,-34,2,1,mint)}
    }else{
      box(-10,-35,21,4,name==='orin'?red:coat);box(-8,-34,16,1,gold);
      if(name==='fen'){disc(0,-36,9,ink,6);disc(0,-36,8,coat,5);box(-7,-35,20,2,gold)}
    }
  });
}
function tower(b,x,y,t){
  const {box,line,disc,glow,board}=b;
  box(x-26,y-52,52,52,ink);box(x-22,y-47,44,46,'#402b44');
  for(const d of [-1,1]){
    const u=x+d*24;
    board(u-3,y-92,7,93);line(u,y-72,u-d*16,y-90,ink,4);line(u+1,y-72,u-d*16+1,y-90,brass);
    lantern(b,u,y-43,mint);
    box(x+10*d-3,y-30,7,22,ink);box(x+10*d-2,y-29,5,18,gold);
    box(x+10*d,y-28,1,18,timber);
  }
  for(const h of [52,94])board(x-32,y-h,65,6);
  for(let i=0;i<32;i++){
    const w=round(5+i*.69+sin(i*.2)*2);
    box(x-w-2,y-126+i,2*w+5,2,ink);box(x-w,y-126+i,2*w+1,1,i%5?teal:sea);
    box(x-w,y-126+i,w,1,i%5?sea:'#4caaa2');box(x-w,y-126+i,2,1,mint);
  }
  disc(x,y-129,4,ink);disc(x,y-129,3,gold);glow(x,y-129,15,'#ffd05b92');
  bell(b,x+sin(t*2)*1.6,y-71);
}
function votive(b,x,y,boat,k){
  const {box,line,glow}=b;
  if(boat){
    for(let i=0;i<5;i++)box(x-12+i,y+i-5,25-2*i,1,i===0?ivory:i<3?k:timber);
    line(x,y-17,x,y-5,ink,2);
    for(let j=0;j<10;j++)box(x+1,y-16+j,j,1,j%4?ivory:k);
  }else{
    lantern(b,x,y-7,k);box(x-6,y-2,13,2,timber);box(x-5,y-2,11,1,ivory);
  }
  glow(x,y,12,k+'62');box(x-5,y+2,9,1,ivory);box(x-1,y+4,6,1,k);
}
function homecoming(b,x,y,town,t){
  if(town.ending==='keeper')keeper(b.c,x,y+sin(t*2),'calm');
  else{
    b.board(x-3,y-26,7,25);light(b,x,y-28);
    b.glow(x,y-28,39,'#ffe57983');star(b,x,y-28,gold,5);
  }
}
function answering(b,stage,town,t,pick,finale){
  const {box,glow}=b;
  garland(b,-14,14,301,27,39,coral,t,true);
  garland(b,316,42,410,4,14,gold,t,true);
  tower(b,309,151,t);deck(b,230,148,163);
  guest(b,254,149,'nia',t,1.15);guest(b,358,149,'mara',t,1.5,true);
  deck(b,-3,144,103);homecoming(b,47,143,town,t);
  for(const [i,x] of [114,141,173,199].entries())votive(b,x+2*sin(t+i),108+i*3,false,coral);
  for(let i=0;i<Math.min(stage*3,6);i++){
    const x=i<3?124+i*42:123+(i-3)*45,y=i<3?141+i*2:166+sin(i*5)*3;
    votive(b,x+sin(t+i)*3,y+sin(i+t),!pick,i%3?gold:coral);
  }
  if(stage>=2)for(let j=0;j<(stage===3&&finale?23:10);j++){
    const x=15+j*37%257+sin(t+j)*2,y=93-(j*17+t*6)%103;
    lantern(b,x,y,j%3?gold:coral);
  }
  if(stage===3&&!finale)for(const u of [14,48,84,249,288,323,363]){
    votive(b,u+2*sin(u+t),169+3*sin(u+t*.9),true,mint);
  }
  if(stage===3)for(let i=0;i<3;i++){
    const x=275-i*18,y=23-i*7+sin(t+i)*3;
    glow(x,y,16,'#ffda8095');star(b,x,y,ivory);
  }
  for(let i=0;i<29;i++)box(13+i*71%370,109+i*29%67,3,1,'#86d9ff9a');
}
function riverhome(b,stage,town,t,pick,finale){
  const k=stage?(pick?gold:blue):ivory;
  const {box,line,c}=b;
  // The home boat follows the same ferry crew as the crossing adventure.
  const x=184+round(3*sin(t*.7)),y=143+round(sin(t*2));
  place(b,x,y,2,()=>{
    for(const u of [-34,36]){line(u,-17,u,-59,ink,2);pennant(b,u,-62,23,k,t)}
    garland(b,-34,-59,36,-59,11,k,t,true);
    skiff(c,0,0,1,false);
    flowers(b,-28,-15,5);flowers(b,23,-15,5);
    for(let i=-2;i<=2;i++)box(i*10-2,-13,5,4,k);
  });
  deck(b,278,141,113);homecoming(b,320,140,town,t);guest(b,368,142,'pip',t,1.08,true);
  deck(b,-9,133,91);guest(b,20,133,'fen',t);guest(b,56,133,'nia',t,.82);
  for(const u of [6,76,284]){
    line(u,132,u,62,ink,3);pennant(b,u,59,26,k,t);
  }
  for(let i=0;i<stage*2;i++){
    const u=31+63*(i*5%6),v=164+sin(i*3.7)*5;
    votive(b,u+sin(t+i)*2,v+sin(i+t*2),true,i%3?k:coral);
  }
  if(stage===3)for(let i=0;i<(finale?8:57);i++){
    const u=10+sin(i+t)*3+i*47%342,v=153+sin(i+t*.7)*2+(i*i*7+i*37)%20;
    if(finale)votive(b,u,v+1,false,i%2?gold:coral);
    else{
      box(u,v,4,2,i%2?'#ff9581':'#ffcfdb');
      box(u+sin(i*5)*2,v-1,3,1,ivory);box(u-1,v+2,4,1,wine);
    }
  }
  for(let i=0;i<12;i++)box(x-34+i*43%71+sin(i+t)*3,y+3+i%4*2,6+i,1,ivory+'ba');
}

function firework(b,x,y,r,k,t){
  const {box,glow}=b;
  const f=(t+1.1)%3/3,reach=1-(1-f)**3;
  glow(x,y,r*1.4,k+'38');
  for(let i=0;i<44;i++){
    const a=i*PI/22+.1,len=r*(.62+i%3*.19);
    for(let j=0;j<7;j++){
      const d=reach*(1-.074*j);
      const u=x+cos(a)*d*len,v=y+sin(a)*d*len+d*d*f*9;
      box(u,v,j?1:2,j?1:2,j===0?ivory:j<3?k:k+'78');
      if(j===0&&i%5===0)glow(u,v,5,k+'80');
    }
  }
  star(b,x,y,k,4);
}
function sparks(b,stage,town,t,pick,finale){
  const {box,cog,disc,line,glow,board}=b,k=stage?(pick?'#ffad36':mint):'#ffa8df';
  firework(b,134,35,34,k,t);
  if(stage)firework(b,243,42,43,k,t+.95);
  if(stage>1)for(const x of [48,332])firework(b,x,31,27,stage===3?k:coral,t+x);
  // Furnace windows at either end of the shop.
  for(const x of [39,343]){
    box(x-53,86,104,77,ink);board(x-54,83,105,6);
    for(let i=0;i<5;i++){
      const u=x-42+i*18;
      box(u,95,13,38,wine);box(u+1,97,11,27,coral);box(u+2,101,9,23,gold);
      box(u+5,97,2,29,timber);box(u,105,13,2,timber);glow(u+6,116,23,'#ffa72c9e');
    }
    box(x-17,58,17,25,ink);board(x-20,55,23,5);
    for(let i=0;i<29;i++){
      const h=(7*i+t*19)%41;
      box(x-8+sin(i*12+h*.1)*6,55-h,1,2,i%3?gold:coral);
    }
  }
  deck(b,-1,152,386);box(0,170,384,10,dark);
  for(const x of [14,85,295,365]){board(x-4,94,9,61);lantern(b,x,94,k)}
  guest(b,109,151,'tess',t,1.44);guest(b,274,151,'fen',t,1.35,true);
  guest(b,41,151,'jo',t,1.1);guest(b,332,151,'nia',t,1.04,true);
  const pivot=town.age?.results?.gear?.drive==='speed'?1.8:1;
  const a=t*(stage===3?1.24:.5)*pivot;
  board(143,140,98,12);board(157,133,69,7);
  for(const d of [-1,1])cog(192+d*32,125,15,-a*1.55);
  cog(192,110,24,a);
  for(let j=0;j<6;j++){
    const phi=j*PI/3+a,x=192+cos(phi)*28,y=110+sin(phi)*28;
    line(190,108,x-2,y-2,ink,4);line(191,109,x-1,y-1,gold,2);
    disc(x,y,5,ink);disc(x,y,4,k);disc(x-1,y-1,2,ivory);glow(x,y,13,k+'90');
  }
  disc(192,110,9,ink);disc(192,110,7,brass);disc(192,110,5,ivory);glow(192,110,22,k+'e8');
  if(stage===3){
    const radius=38,n=finale?10:24,ahead=finale?0:t*.36;
    // Pick a five-pointed star or a turning wheel of sparks.
    const point=i=>{
      const a=i*PI*2/n-PI/2+ahead;
      const r=finale&&i%2?radius*.48:radius;
      return [192+r*cos(a),109+r*sin(a)];
    };
    for(let i=0;i<n;i++){
      const [x,y]=point(i),[u,v]=point(i+1);
      line(x,y,u,v,k,2);
      if(!finale&&i%3===0)line(x,y,192,109,k);
      if(finale||i%2===0)star(b,x,y,ivory);
    }
  }
  garland(b,0,154,383,154,16,k,t,true);
}

function jubilee(b,stage,town,t,pick,finale){
  const {box,line,disc,board,cog,glow}=b;
  const x=236+round(stage===3?sin(t*.6)*9:0);
  const y=135;
  for(let i=0;i<15;i++){
    const f=(i+t*2)%15;
    disc(x+22-f*6,66-f*2+3*sin(f),5+round(f*.8),'#fff9dd95',5+round(f*.5));
  }
  deck(b,0,y,384);box(0,y+1,384,2,ivory);
  coach(b,x-146,y,t,town.car==='freight'?1:0);
  box(x-83,y-23,173,8,ink);board(x-80,y-20,167,4);
  for(const u of [-54,-29,15,40,66])cog(x+u,y-10,10,t*1.7);
  box(x-69,62,52,51,ink);box(x-66,65,46,44,red);
  for(const u of [-62,-40]){
    box(x+u,67,17,24,ink);box(x+u+1,68,15,20,ivory);box(x+u+8,68,1,20,wood);
  }
  guest(b,x-52,107,'fen',t,.89);
  box(x-66,90,46,22,red);box(x-66,90,46,2,gold);board(x-74,58,62,5);
  box(x+14,59,14,23,ink);box(x+16,60,10,22,timber);board(x+11,56,21,5);
  box(x-26,78,102,35,ink);box(x-24,80,98,28,teal);box(x-24,81,98,14,sea);
  box(x-24,83,98,4,mint);box(x-24,104,98,2,brass);
  for(const u of [-20,6,30,57,69]){box(x+u,79,5,29,gold);box(x+u+1,80,2,7,ivory)}
  box(x+75,89,7,26,ink);light(b,x+79,84);
  line(x-30,123,x+39,123,ink,5);line(x-30,124,x+39,124,gold,2);
  garland(b,-8,0,174,17,28,red,t);garland(b,174,17,392,4,23,jade,t);
  for(const u of [12,368]){
    board(u-3,12,7,153);lantern(b,u,12,gold);glow(u,14,17,'#ffed8080');
  }
  if(stage)for(let j=0;j<10;j++){
    const u=x-194+j*29;
    if(pick)lantern(b,u,111,j%2?coral:gold);else flowers(b,u,108,8);
  }
  if(stage>=2){
    pennant(b,x-55,27,32,pick?gold:coral,t);board(x-74,58,62,5);
  }
  if(stage===3){
    const [rim,cloth]=finale?['#2062b6',blue]:[wood,gold];
    for(const [i,u] of [12,368].entries())for(let j=0;j<56;j++){
      const x=u+(i?-j:j),y=15+j*.77+sin(j*.23+t*2)*4;
      box(x,y,2,10,rim);box(x,y+1,2,7,cloth);box(x,y+1,2,1,snow);
      box(x,y+13,2,4,cloth);
    }
  }
  deck(b,0,165,384);
  for(const [u,who] of [[38,'pip'],[79,'nia'],[322,'jo'],[351,'orin']])guest(b,u,165,who,t,who==='nia'?1:1.22,u>190);
}
function gathering(b,stage,town,t,pick,finale){
  const {c,box,line,disc,cog,board}=b,k=stage?(pick?leaf:red):ivory;
  for(const d of [-1,1]){
    const x=192+d*(120-stage*4)+sin(t+d)*2,y=132+round(1.5*cos(t*2+d));
    const coat=d===-1?red:jade;
    place(b,x,y,1,()=>{
      if(d>0)c.scale(-1,1);
      board(-10,-104,5,95);pennant(b,-7,-112,37,coat,t);
      for(let j=0;j<65;j++){
        const h=sin(j*.048)*13,w=22+j*.91;
        box(-12-w*.5+h,-96+j,w+3,1,ink);
        box(-10-w*.5+h,-96+j,w-1,1,j%61<4?gold:coat);
        box(-9-w*.5+h,-96+j,w*.22,1,d===-1?coral:leaf);
      }
      line(-7,-104,53,-18,timber);line(-7,-104,-63,-18,timber);
      if(d===-1)cog(2,-57,13,.25);
      else{
        for(let j=-1;j<2;j++){
          disc(3+j*6,-56+j*4,6,ivory,3);line(-3+j*6,-56+j*4,9+j*6,-56+j*4,brass);
        }
      }
      guest(b,25,-8,d===-1?'brin':'iven',t,1.15);
      for(let i=0;i<18;i++){
        box(-69+i,-18+i,134-i*2,1,ink);box(-66+i,-18+i,127-i*2,1,i<2?ivory:i%5?timber:wood);
      }
      for(const u of [-51,-29,-7,15,37]){disc(u,-11,5,ink);disc(u,-11,4,coat);disc(u,-11,2,gold)}
      line(46,-17,66,-31,ink,6);line(47,-16,67,-30,gold,3);
      garland(b,-66,-24,60,-26,9,coat,t);
      if(stage===3){
        if(finale)for(const u of [-48,-27,-6,15,36])lantern(b,u,-15,gold);
        else for(const u of [-60,42])pennant(b,u,-66,24,k,t);
      }
      if(town.age?.results?.exchange?.office===(d===-1?'Ironfall workshop':'Larkspur workshop'))star(b,-30,-35,ivory,6);
    });
  }
  deck(b,118,164,148);
  guest(b,155,164,'mara',t,1.2);guest(b,232,164,'pip',t,1.21,true);
  board(188,43,7,120);pennant(b,191,24,43,k,t);
  if(stage>=2){
    garland(b,63,26,191,40,22,k,t,true);garland(b,191,40,332,26,22,k,t,true);
  }
  flowers(b,128,162,8);flowers(b,257,162,8);
}
function invention(b,stage,town,t,pick,finale){
  const {box,disc,line,board,cog,glow}=b,k=stage?(pick?blue:gold):mint;
  box(0,0,384,161,'#0c224056');box(0,109,384,70,'#16223c9b');
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const u=192+d*(52+48*i),v=7+i*8;
      board(u-4,v,8,156-v);
      for(let j=0;j<4;j++)line(u+3*d,v+j*8,u+45*d,v+44+j*8,'#9bdef82c',4);
      line(u+3*d,v,u+52*d,v+8,ink,5);line(u+d,v,u+52*d,v+8,brass,2);
    }
    const x=192+115*d;
    line(x,6,x,54,gold,2);bell(b,x+sin(t*3+d)*2,56);lantern(b,x+d*52,44,k);
    if(stage===3&&d===(finale?1:-1)){
      glow(x,56,52,k+'bd');
      for(let j=0;j<12;j++){
        const a=j*PI/6+t*.5;
        line(x+cos(a)*19,56+sin(a)*19,x+cos(a)*31,56+sin(a)*31,ivory,2);
        star(b,x+cos(a)*32,56+sin(a)*32,k);
      }
    }
    line(x+d*52,39,x+d*52,11,gold);
    cog(192+d*86,139,27,-d*t*.7);
    for(let j=0;j<7;j++)board(192+d*65-4,66+j*12,8,8);
  }
  board(132,4,118,7);deck(b,-1,161,386);
  const heir=town.age?.results?.cHearthKey?.hearthHeir;
  guest(b,46,162,heir==='nia'?'nia':'jo',t,1.45);guest(b,340,162,'tess',t,1.45,true);
  board(129,143,127,16);board(140,130,104,11);
  // Revolving planished drum, held under the resonance rings.
  box(149,95,87,39,ink);box(151,95,83,35,brass);
  for(let i=0;i<82;i++)box(151+i,95,1,35,i<17?wood:i<31?gold:i<39?ivory:i>66?timber:brass);
  for(let i=0;i<9;i++){
    const a=i*PI*2/9+t*.45;
    if(sin(a)<0)continue;
    const x=192+cos(a)*40;
    line(x,98,x,127,timber,2);disc(x,115,4,ink);disc(x,115,3,k);
  }
  for(const y of [130,95]){
    disc(192,y,45,ink,8);disc(192,y-1,42,gold,6);disc(192,y-2,39,timber,5);
    disc(192,y-2,36,y===130?wood:dark,4);
  }
  const river=town.age?.results?.cBrassNetwork?.brassService==='river';
  for(let i=0;i<5;i++){
    const f=(t*.55+i/5)%1,y=93-f*65,r=round((river?22:11)+f*(stage===3?48:32));
    disc(192,y,r,k+'80',7);disc(192,y,r-3,teal+'d9',5);box(192-r+1,y,5,1,ivory);
    glow(192,y,r,k+'30');
  }
  for(let i=0;i<29;i++){
    const u=192+sin(i*6.7+t)*24,v=93-(i*17+t*19)%81;
    if(i%7===0)star(b,u,v,k);else box(u,v,1,1,ivory);
  }
  box(190,42,4,55,k);box(191,45,2,51,ivory);glow(192,71,38,k+'9e');
  if(stage>=2)for(const d of [-1,1])for(let j=0;j<66;j++){
    const x=192+d*(43+j),y=56+sin(t*3+j*.34)*((stage===3?10:6)*sin(PI*j/65));
    box(x,y,1,3,k);if(j%20===0)glow(x,y,10,k+'80');
  }
}

const painters={bell:answering,river:riverhome,sparks,jubilee,rivers:gathering,invention};
export function paintFestival(ctx,id,stage,era,town,t=0,choices=[]){
  ctx.save();
  const b=brushes({getContext:()=>ctx}),seconds=t/1000;
  backing(b,id,era);
  if(era>1&&(id==='bell'||id==='river'))train(b,era,town,seconds);
  tide(b,seconds);
  painters[id](b,stage,town,seconds,choices[0],choices[2]);
  if(stage===3){
    // Each finale scatters paper over the assembled crowd.
    for(let i=0;i<60;i++){
      const x=i*103%384+4*sin(i+seconds*2),y=(i*37+seconds*13)%180;
      b.box(x,y,1+(i%2),1+(i%3),[mint,ivory,coral,gold][i%4]);
    }
  }
  ctx.restore();
}
