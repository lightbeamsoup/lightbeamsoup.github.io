// The route is the water between landmarks. Keep selectable edges, the
// clock, targets and supplies independent of the time of day.
import {brushes,ink,ivory,gold,mint,wood,timber,shadow,sea} from './craft-art.js';
import {drawFighter} from './fighters.js';
const {round,sin}=Math;
const green='#71b564',moss='#376741',reed='#c9cd72',scarlet='#d84439',sky='#84c9eb',night='#2d3668';
const palettes={
  mara:[['#126474','#218e88','#6bc4a3'],['#445587','#437e95','#a2bccf']],
  orin:[['#395680','#557a9a','#99d1c5'],['#362f58','#51518d','#95b1d8']],
  tess:[['#463556','#785064','#c98667'],['#602b44','#924943','#fdaa5c']],
  pip:[['#215858','#3c8471','#b8cc73'],['#624264','#a96d52','#f5b75d']]
};
const effects={mara:mint,orin:sky,tess:gold,pip:'#ddaaff'};
const plates=new WeakMap();
function lighthouse(b,x,y,tall){
  const {box,line,disc,glow}=b;
  disc(x,y+8,19,ink,5);disc(x,y+7,17,'#43627d',4);
  if(!tall){box(x-13,y,26,8,ink);box(x-12,y+1,25,6,wood)}
  for(let j=0;j<17;j++){
    const w=5+Math.floor(j/6),k=j<6||j>=12?ivory:scarlet;
    box(x-w-1,y-9+j,2*w+3,1,ink);box(x-w,y-9+j,2*w,1,k);box(x+w-4,y-9+j,4,1,'#673f5c65');
  }
  box(x-8,y-13,17,7,ink);box(x-5,y-12,11,4,gold);box(x-2,y-12,4,4,ivory);
  for(let j=0;j<=5;j++)box(x-j,y-18+j,j*2+1,1,scarlet);
  line(x+7,y+2,x+11,y+2,ink);glow(x,y-11,13,'#ffcc545f');
}
function cottage(b,x,y,chapel){
  const {box,disc,line}=b;
  const wall=chapel?'#94a7b4':'#ffc389';
  disc(x,y+8,20,ink,5);box(x-16,y-4,32,14,ink);box(x-14,y-3,28,12,wall);
  box(x+6,y-15,5,10,timber);box(x+5,y-15,7,2,ink);
  for(let i=0;i<11;i++){
    const w=i*1.8;
    box(x-w-2,y-15+i,2*w+4,2,ink);box(x-w,y-15+i,2*w,1,chapel?sea:scarlet);
  }
  for(const u of [x-11,x+6]){
    box(u,y-1,6,6,ink);box(u+1,y,4,4,gold);box(u+1,y,1,3,ivory);
  }
  box(x-3,y+1,6,8,timber);line(x-7,y-10,x,y-13,ivory);
  if(chapel){box(x-3,y-16,6,8,ink);box(x-2,y-15,4,5,gold)}
}
function obstacle(b,x,y,h,second,i){
  const {box,disc,line,cog}=b;
  if(h==='tess'){
    box(x-21,y-14,42,26,ink);box(x-19,y-12,38,21,shadow);
    for(let j=0;j<4;j++){
      const X=x-17+j*10;
      box(X,y-14,5,25,timber);box(X+1,y-14,2,22,wood);
      box(X-2,y+4,9,6,ink);box(X-1,y+5,7,2,second?gold:sea);
    }
    if(second){cog(x,y-1,11,i);disc(x,y-1,5,scarlet);disc(x,y-1,3,gold)}
    else{line(x-20,y+5,x+18,y-10,ink,5);line(x-19,y+5,x+18,y-10,gold,2)}
    return;
  }
  if(h==='pip'&&second||h==='mara'&&second&&i===3){cottage(b,x,y,h==='mara');return}
  if(h==='orin'&&i%2===0){lighthouse(b,x,y,second);return}
  disc(x,y+6,20,ink,6);disc(x,y+5,19,reed,5);disc(x,y+3,18,moss,5);
  if(h==='mara'){
    for(let j=0;j<11;j++){
      const u=x-15+(j*13+i)%30,v=y+5-(j*7)%6;
      line(u,v,u+1,v-7-j%4,moss,2);box(u,v-8-j%4,2,5,green);box(u,v-12-j%4,2,4,wood);
    }
    for(const u of [x-10,x+5]){disc(u,y+7,6,green,2);box(u,y+3,4,3,ivory)}
    return;
  }
  for(const u of [x-11,x+8,x]){
    const v=u===x?y+2:y+6;
    box(u-1,v-8,3,12,timber);
    for(let n=0;n<3;n++)for(let k=0;k<8;k++){
      const Y=v-19+4*n+k;
      box(u-k-1,Y,2*k+3,2,ink);
      box(u-k,Y,k+1,1,h==='orin'?sky:green);box(u+1,Y,k,1,h==='orin'?sea:moss);
    }
  }
}
function bank(canvas,s,point,hero,dark){
  const key=s.id+s.round+Number(dark);
  const cached=plates.get(canvas);
  if(cached?.key===key)return cached.image;
  const image=document.createElement('canvas');image.width=384;image.height=180;
  const b=brushes(image),{box,disc,wash,glow}=b;
  const [deep,shallow,light]=palettes[hero][s.round];
  wash(0,0,384,180,deep,shallow);
  for(let j=0;j<220;j++){
    const x=(j*173)%384,y=(j*j*31+j*157)%180;
    box(x,y,2+j%9,1,j%3===0?'#11142b35':'#e3ffe41f');
  }
  for(let i=0;i<28;i++){
    const [x,y]=point(i);
    if(s.grid[i]==='#'){obstacle(b,x,y,hero,s.round,i);continue}
    for(const d of [-1,1]){
      for(let k=0;k<2;k++){
        box(x+20*d-3,y+16*d-2*k,7,1,'#ddffdf55');
        box(x+22*d-2*k,y+13*d-3,1,7,'#ddffdf55');
      }
    }
    if(i%3===1&&hero!=='tess'){
      const u=x+(i%2?14:-14);
      disc(u,y+8,5,moss,2);box(u-3,y+7,5,1,green);box(u,y+5,3,2,i%2===1?ivory:reed);
    }
    if(hero==='tess'){
      box(x-26,y+16,52,4,ink);box(x-26,y+16,52,1,wood);
      for(const dx of [-24,-21,22])box(x+dx,y+17,1,1,gold);
    }
  }
  for(const y of [0,175]){
    box(0,y,384,5,ink);box(0,y+1,384,3,light);
    for(let i=0;i<19;i++)box(i*22,y+1,16,3,shallow);
  }
  if(dark){
    box(0,0,384,180,'#1517388c');
    for(let i=0;i<28;i++){
      if(s.grid[i]!=='#')continue;
      const [x,y]=point(i);
      const village=s.round&&(hero==='pip'||hero==='mara'&&i===3);
      const tower=hero==='orin'&&i%2===0;
      if(village||tower){
        for(const offset of tower?[0]:[-9,8]){
          const v=tower?y-10:y+2;
          glow(x+offset,v,14,'#ffaf3ca8');box(x+offset-1,v-2,3,4,ivory);
        }
      }else{
        const u=x+(i%2?12:-13);
        glow(u,y-7,7,'#ddff73a9');box(u,y-7,2,2,gold);
      }
    }
  }
  plates.set(canvas,{key,image});
  return image;
}
function prize(b,x,y,h,t){
  const {disc,box,glow,line}=b;
  glow(x,y,21,'#ffe6a376');
  disc(x,y,13,ink);disc(x,y,11,gold);disc(x,y,10,shadow);
  if(h==='mara'){
    disc(x,y+3,6,scarlet);box(x-5,y-1,11,3,ivory);
    box(x-1,y-9,3,8,ivory);box(x-1,y-9,3,4,scarlet);
  }else if(h==='orin'){
    disc(x,y-5,4,wood);disc(x,y-5,2,ink);
    box(x-5,y-5,11,12,gold);box(x-3,y-4,7,9,'#fff9d6');box(x,y-4,1,9,wood);
    for(const v of [-6,6])box(x-6,y+v,13,2,wood);
  }else if(h==='tess'){
    disc(x,y+3,7,gold,4);disc(x+3,y-3,4,gold);
    box(x+6,y-2,4,2,scarlet);box(x+3,y-4,2,2,ink);
    disc(x-2,y+2,4,wood,2);box(x-3,y+1,4,1,ivory);
  }else{
    box(x-8,y-5,17,11,ivory);line(x-7,y-4,x,y+1,wood);line(x+7,y-4,x,y+1,wood);
    disc(x,y+1,2,scarlet);
  }
  const v=y-12+round(sin(t*4)*1.5);
  box(x-2,v-2,5,5,ink);box(x-3,v,7,1,ivory);box(x,v-3,1,7,ivory);
}
function pilot(b,x,y,h,hp,t){
  const {c,disc,box,line}=b;
  disc(x,y+8,19,ink,5);disc(x,y+7,17,wood,4);disc(x,y+6,14,timber,3);
  if(h==='pip'){
    box(x-6,y-3,12,10,ink);box(x-4,y-3,8,8,'#ae6bc6');
    disc(x,y-7,7,ink);disc(x,y-7,6,gold);
    box(x-4,y-7,10,5,'#ffc180');box(x-3,y-6,2,2,ink);box(x+2,y-6,2,2,ink);
    box(x-7,y-13,13,4,moss);box(x-6,y-10,15,2,mint);
    line(x-5,y-3,x+5,y+4,timber,2);
    box(x-7,y+1,6,6,wood);box(x-6,y+2,4,3,gold);
  }else{
    c.save();c.translate(x,y+7);c.scale(.68,.68);drawFighter(c,h,0,0,'idle',t);c.restore();
  }
  box(x-hp*2-1,y+11,hp*4+2,6,ink);
  for(let j=0;j<hp;j++)box(x-hp*2+j*4,y+12,3,4,hp>1?mint:'#ffaba2');
}
function warden(b,x,y,pinned,marked,bell,t,ram,armored){
  const {box,disc,line,label,glow}=b;
  const tint=pinned?sky:bell?gold:'#ff736b';
  disc(x,y+5,13,ink,7);
  for(const d of [-1,1]){
    line(x+5*d,y+5,x+12*d,y-5+sin(t*4)*2,ink,4);
    box(x+12*d,y-7+sin(t*4)*2,4,6,tint);
  }
  disc(x,y-1,10,ink);disc(x,y-2,8,pinned?night:ram?'#bc6e37':'#9c3941');
  if(ram){
    for(const d of [-1,1]){
      line(x+5*d,y-6,x+9*d,y-11,ink,4);
      line(x+6*d,y-6,x+10*d,y-12,gold,2);
    }
    if(armored){
      box(x-6,y+2,13,7,ink);box(x-5,y+3,11,4,gold);
      line(x,y+2,x,y+7,wood,1);
    }
  }
  box(x-6,y-5,13,6,ink);box(x-5,y-4,11,3,tint);disc(x,y-3,2,ivory);
  for(const d of [-1,1])box(x+d*4,y+4,2,4,wood);
  if(bell&&!pinned){glow(x,y-3,16,'#ffe47f55');label(x,y+10,'×2',gold,10)}
  if(marked===0)label(x+15,y-10,ram&&armored?'◇':'×',gold,15);
  else if(pinned||marked>0){
    box(x+10,y-14,10,10,ink);
    for(const dx of [12,16])box(x+dx,y-12,2,6,sky);
  }
}
export function drawBank(canvas,s,t,{open,point,risk,heavy,job,marked,armored,lane}){
  const b=brushes(canvas),{box,line,label,glow,disc,frame,c}=b;
  const h=job.hero,dark=!!s.night||s.stage==='night';
  c.drawImage(bank(canvas,s,point,h,dark),0,0);
  for(let i=0;i<28;i++){
    const [x,y]=point(i);
    if(s.grid[i]==='#')continue;
    const active=open.includes(i),loss=active?risk(s,i):0;
    if(active){
      const k=s.suggest===i?gold:loss?'#ffb18c':mint;
      box(x-25,y-19,50,38,ink);box(x-24,y-18,48,36,k);box(x-22,y-16,44,32,loss?'#643247':'#184a57');
    }
    if(lane?.(i)){
      box(x-21,y-15,42,30,'#e14a224f');
      for(let j=0;j<4;j++)line(x-20+j*10,y+14,x-10+j*10,y-14,'#ffaf6d80',2);
      label(x-16,y-8,'!',gold,12);
    }
    for(let j=0;j<3;j++)box(x-18+(i*j*13+j*3)%29+sin(t+j)*2,y-9+j*9,5,1,'#e6ffcb42');
    const occupied=s.enemies.includes(i);
    const landmark=occupied&&(s.heal===i||s.grid[i]==='E'||s.goals.includes(i));
    const u=occupied?x-14:x;
    if(s.heal===i){
      glow(u,y,21,'#77ffc48f');disc(u,y,12,ink);disc(u,y,10,mint);
      box(u-7,y-2,15,5,ink);box(u-2,y-7,5,15,ink);
    }
    if(s.grid[i]==='E'){
      box(u-8,y-13,3,26,ink);box(u-7,y-12,1,25,ivory);
      for(let j=0;j<15;j++)box(u-5+j,y-12+j*.35,1,13-j*.7,mint);
      box(u-11,y+10,13,3,timber);
    }
    if(s.goals.includes(i))prize(b,u,y+(occupied?5:0),h,t);
    if(loss)label(x+13,y-8,'−'+loss,'#ffcfb6',12);
    if(occupied)warden(b,x+(landmark?6:0),y,s.pinned.includes(i),marked.indexOf(i),heavy,t,i===s.ram,armored);
    if(s.at===i){glow(x,y,28,effects[h]+'65');pilot(b,x,y,h,s.health,t)}
  }
  if(s.stage!=='travel'){
    const text=s.stage==='offer'?job.job:s.stage==='lost'?'Back to shore':s.stage==='return'?job.prize:s.stage==='night'?'The third bell':'Safe on the bank';
    frame(84,62,216,54,ink);
    label(192,79,text,gold,15);
    label(192,99,s.stage==='night'?'One more warden on each bank':job.maps[s.round][0],ivory,12);
  }
}
