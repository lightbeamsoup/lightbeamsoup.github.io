import {brushes,ink,gold,ivory,mint,wood,timber,shadow,sea} from './craft-art.js';
import {capacity,rooms,flood,edges,samples,agents,residual} from './threshold-gate.js?v=38';
import {attack,lanes,danger} from './threshold-watch.js?v=38';
const {sin,cos}=Math;
export function gallery(c,time){
  const p=brushes(c.canvas),{box,disc,line,glow,wash}=p;
  wash(0,0,384,180,'#172138','#59738a');
  for(let i=0;i<11;i++)for(let j=0;j<8;j++)box(39*i-20*(j%2),16*j,38,15,'#10173967');
  for(const x of [8,100,192,284,376]){
    for(const [r,k] of [[44,'#66738c'],[41,'#374460'],[34,ink],[27,'#13223b']]){
      disc(x,69,r,k);box(x-r,69,2*r+1,68,k);
    }
    for(let j=0;j<12;j++)line(x+35*cos(j*.28),69-35*sin(j*.28),x+44*cos(j*.28),69-44*sin(j*.28),ink,2);
    box(x-2,0,4,45,timber);box(x,0,1,45,wood);
    glow(x,48,35,'#f48327ae');box(x-3,44,7,10,gold);box(x-1,44,3,9,ivory);
  }
  wash(0,127,384,53,'#316584','#142b49');
  for(let i=0;i<153;i++)box((i*77+9*sin(time+i))%384,128+(i*13)%52,i%15+2,1,i%3?'#75edd633':'#ef9b7033');
  return p;
}
export function gateArt(c,t,ctx,time){
  const {disc,box,line,wash,cog,frame,glow,label}=gallery(c,time);
  if(t.phase!=='lock'){
    box(0,118,109,8,timber);box(0,118,108,2,gold);cog(100,121,17,time/4);
    for(const [r,k] of [[67,ink],[63,wood],[60,gold],[58,shadow],[52,timber],[51,ink]]){
      disc(191,87,r,k);box(191-r,87,2*r+1,56,k);
    }
    if(t.phase==='exit'){
      wash(148,77,87,65,ink,sea);
      for(let i=0;i<8;i++)box(187-5*i,86+i*8,i*10+8,4,'#85b5ae');
      glow(191,100,60,'#b1ffff77');return;
    }
    for(let x=151;x<241;x+=14)box(x,55,12,87,timber);
    box(142,103,103,8,wood);cog(243,100,12,.3);disc(191,83,26,gold);disc(191,83,23,shadow);
    for(let i=0;i<4;i++)line(178+7*i,76,179+7*i,89-i,t.print?mint:gold,3);
    for(const [x,y,ok] of [[243,100,t.hinge],[191,83,t.print],[100,121,t.pipe]])glow(x,y,35,ok?'#66ffc488':'#ffaa5566');
    return;
  }
  const cap=capacity[t.k],h=Math.floor(112/cap[0]);
  for(let i=0;i<3;i++){
    const x=66+i*126,y=138-h*cap[i];
    frame(x-39,y-5,78,143-y,ink);box(x-33,y,66,138-y,'#273953');
    if(t.v[i])wash(x-33,138-t.v[i]*h,66,t.v[i]*h,mint,sea);
    for(let j=0;j<=cap[i];j++)box(x-33,138-h*j,j===cap[0]/2&&i<2?66:9,2,j===cap[0]/2&&i<2?ivory:wood);
    label(x,y-15,['Drum','Bell','Cup'][i]);label(x,157,t.v[i]+' / '+cap[i],mint,13);
  }
}
export function mapArt(c,t){
  const {box,label,frame,line}=brushes(c.canvas);box(0,0,384,180,'#12162c');
  const X=i=>48+96*(i%4),Y=i=>22+45*Math.floor(i/4);
  rooms.forEach((name,i)=>{for(const j of edges(i,t.notch))line(X(i),Y(i),X(j),Y(j),wood,4)});
  rooms.forEach((name,i)=>{
    const x=X(i),y=Y(i),a=flood(i,t.notch),here=i===t.tile;
    frame(x-39,y-16,78,32,here?'#835030':a>=0?'#255075':t.seen.includes(i)?'#1f564c':ink);
    label(x,y-6,(t.seen.includes(i)&&!here?'✓ ':'')+name,here?ivory:t.seen.includes(i)?mint:gold,11);
    label(x,y+7,here?'HERE':a>=0?'× '+['low','rising','high'][a]:[0,4,8,10,15].includes(i)?'+ oil':[2,9].includes(i)?'proof':[7,13].includes(i)?'extra':'dry',a===(t.turn+1)%3?'#ff9880':mint,10);
  });
}
export function soundArt(c,t,ctx,time){
  const {disc,line,label,frame,glow,cog}=gallery(c,time);
  if(t.phase!=='listen'){
    for(let i=0;i<4;i++){
      line(32,135-i*5,205,98-i*5,i%2?wood:gold,6);
      cog(89+28*i,123-i*6,12,time/5+i);
    }
    for(const [r,k] of [[73,shadow],[70,gold],[65,wood],[54,timber],[40,shadow],[20,ink]])disc(239,83,r,k,Math.round(.93*r));
    for(let i=0;i<4;i++)disc(239,83,3+i*9,mint,2);
    glow(239,83,70,'#7df9d777');return;
  }
  const dots=(x,y,step,row,k)=>{for(let j=0;j<7;j++)disc(x+step*j,y,row>>j&1?step>20?6:4:1,k)};
  const a=samples(t.sample,t.seed);
  frame(18,10,348,75,ink);
  label(66,30,'Heard');label(66,65,'Seek',mint);
  dots(120,30,35,residual(a,t.bits),gold);dots(120,65,35,a.target,mint);
  a.rows.forEach((row,i)=>{
    const x=66+i%3*126,y=117+Math.floor(i/3)*42;
    frame(x-56,y-18,112,36,t.bits>>i&1?'#426760':ink);
    label(x,y-8,(t.bits>>i&1?'✓ ':'')+agents[i]);dots(x-42,y+7,14,row,gold);
  });
}
export function sentinelArt(c,t,ctx,time){
  const {box,disc,line,glow,label,cog,board}=gallery(c,time);
  const a=attack(t),live=t.shell&&!t.quiet;
  const x=192,y=live?50+Math.round(3*sin(time)):68;
  for(let i=0;i<3;i++){
    const u=64+128*i,damage=danger(t,a,i);
    if(damage){line(241,y-17,u,127,'#fb7759',a.bolt?4:2);glow(u,119,53,'#fa402895')}
    for(const s of [-1,1])box(u+s*21,106,4,44,timber);
    board(u-27,105,54,6);cog(u,96,13,time/5);
    label(u,77,(t.cores>>i&1?'✓ ':'')+lanes[i],t.cores>>i&1?mint:gold);
    const kind=a.sweep?'Sweep':a.bolt?'Bolt':i===a.lane?'Hit':'Spray';
    label(u,166,damage?kind+' '+damage:'Clear',damage?'#ff9984':mint);
    if(i===a.lane&&t.shell)label(u,91,'Arc +2',gold,10);
  }
  for(let i=0;i<2;i++){
    line(x-7+i*16,y,x-21+i*27,94,wood,4);
    line(x-21+i*27,94,x-8+i*29,131,gold,2);
  }
  disc(x,y,39,shadow,19);disc(x,y-3,37,wood,16);
  line(217,y,235,y-23,wood,8);disc(241,y-20,12,gold,9);
  line(247,y-23,286,y-9,wood,4);line(247,y-25,286,y-9,ivory,2);
  disc(242,y-22,5,ink);disc(242,y-22,3,live?'#ff714d':mint);
  for(let i=0;i<5;i++)line(192,y-13+i*6,128+i*7,y-8+i*6,i%2?timber:gold,4);
  cog(x,y,16,live?time:.5);
  const u=64+128*(t.dest??t.hero);
  glow(u,141,39,'#76ffef88');disc(u,144,31,timber,8);board(u-32,137,64,5);
  for(const d of [-9,9]){box(u+d-4,126,9,11,d<0?'#e57047':mint);disc(u+d,123,5,ivory);box(u+d-5,117,11,5,d<0?shadow:wood)}
}
