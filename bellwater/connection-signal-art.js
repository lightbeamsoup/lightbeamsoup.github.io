// Pixel grid 384 × 180. Draw both banks from the same resolved turn. The
// map, line samples and station seal are derived only from saved orders.
import {brushes,ink,gold,mint,ivory,timber,wood,shadow} from './craft-art.js';
import {paintApproach} from './design/approach-art.js?v=30';
import {paintPlatform} from './design/platform-art.js?v=30';
import {paintRelay} from './design/relay-art.js?v=30';
import {incoming} from './design/far-bank.js?v=32';

const {round,sin,cos}=Math;
const layers=new WeakMap();
function atelier(c){
  if(!layers.has(c)){
    const canvas=()=>c.canvas.ownerDocument.createElement('canvas');
    layers.set(c,{wide:canvas(),west:canvas(),east:canvas()});
  }
  return layers.get(c);
}
const pulse=t=>Math.floor(t*14)%120;
function panorama(c,t,x=0,y=0,w=384,h=109,spot='',dark=false){
  const {wide}=atelier(c);
  paintApproach(wide,{pulse:pulse(t),spot,dark});
  c.drawImage(wide,x,y,w,h);
}
function strip(b,x,y,w,n,max,key){
  b.box(x,y,w,5,ink);
  for(let i=0;i<max;i++)b.box(x+1+Math.floor(i*w/max),y+1,Math.floor(w/max)-1,3,i<n?key:'#495374');
}
function lamps(b,x,y,n,active){
  for(let i=0;i<n;i++){
    const a=x+(i-(n-1)*.5)*17;
    b.disc(a,y,6,ink);b.disc(a,y,5,wood);
    b.disc(a,y,4,i<active?mint:'#394467');
    if(i<active){b.glow(a,y,11,'#92ffe25c');b.box(a-1,y-1,3,3,ivory)}
  }
}
export function paintBanks(c,t,ctx,time=0){
  const b=brushes(c.canvas),{label,box,frame}=b;
  const s=t.s;
  b.wash(0,0,384,180,'#2f3456','#12253a');
  if(!s){
    panorama(c,time,0,10,384,109,t.spot,Object.keys(t.visits).length===2);
    box(0,119,384,2,gold);
    for(const [i,id,name] of [[0,'drum','Lower arch'],[1,'ford','White ford'],[2,'cabin','Signal cabin']]){
      const x=66+i*126,done=t.visits[id];
      frame(x-58,128,116,37,id===t.spot?'#704337':'#273553');
      label(x,138,name,id===t.spot?ivory:gold);
      label(x,154,done?({mark:'Drum traced',shoe:'Shoe wedged',steps:'Stair open',porter:'Porter safe',light:'Lamp lit',ground:'Wire grounded'})[done]:
        id in t.visits?'Lead to recover':Object.keys(t.visits).length===2?'Passed by':'Available',done?mint:ivory,10);
    }
    return;
  }
  const {west,east}=atelier(c),info={...s,pulse:pulse(time),done:s.end==='count'};
  paintPlatform(west,info);paintRelay(east,info);
  // Keep intent visible while the player scrolls through both order lists.
  const hit=incoming(s);
  for(const [i,scene,title,hp,max,foe,foeHP,foeMax] of [[0,west,'PLATFORM',s.L,s.maxL,'Guardian',s.hp,12],[1,east,'RELAY',s.R,s.maxR,'Echo',s.echo,8]]){
    const x=i?190:0,xc=i?288:96;
    box(x,0,194,89,ink);
    c.drawImage(scene,i?23:10,0,236,108,x,0,194,89);
    if(!s.end&&foeHP){
      const name=i?hit.surge?'Surge':'Echo':hit.pull?'Winch pull':hit.slam?'Slam':hit.left?'Strike':'Wedged';
      const damage=i?hit.right:hit.left;
      box(xc-51,71,102,18,ink);
      label(xc,80,name+' · '+damage,damage?'#ffb186':mint,11);
    }
    label(xc,101,title+'   '+hp+' / '+max,mint,11);
    strip(b,x+12,110,168,hp,max,mint);
    label(xc,125,foe+'   '+(foeHP||'quiet'),foeHP?gold:ivory);
    strip(b,x+12,133,168,foeHP,foeMax,'#f7926b');
  }
  box(191,0,2,180,ink);
  lamps(b,96,150,6,s.saved);lamps(b,288,150,3,s.link);
  label(96,167,s.saved+' / 6 across');label(288,167,s.link+' / 3 lamps');
}
function bench(c,y=90){
  const b=brushes(c.canvas);
  b.wash(0,y,384,181-y,'#93523a','#412539');
  for(let i=0;i<6;i++){
    b.box(0,y+i*20,384,1,ink);b.box(0,y+i*20+1,384,1,wood);
    for(let j=0;j<13;j++)b.box((j*62+i*17)%384,y+i*20+3+(j*4)%17,13+(j*11)%25,1,j%2?'#52273961':'#fbca6c42');
  }
  b.glow(235,y+18,132,'#ffb86745');
  return b;
}
function envelope(b,x,y,n,opened=false){
  const {box,line,disc}=b;
  box(x-2,y-2,61,42,ink);box(x,y,57,38,ivory);
  box(x,y+34,57,4,'#da9961');
  for(const u of [0,56]){
    line(x+u,y+33,x+28,y+12,'#cf9763',2);
    line(x+u,y,x+28,y+21,wood,2);
  }
  disc(x+28,y+21,7,shadow);disc(x+28,y+20,6,opened?'#228f80':'#bf3e42');
  disc(x+27,y+19,3,opened?mint:'#f98048');
  for(let i=0;i<n;i++)box(x+5+i*5,y+26,3,5,timber);
}
function switchLamp(b,x,y,t){
  const {box,glow,disc}=b;
  box(x-3,y-42,6,33,ink);disc(x,y-7,17,ink,8);box(x-17,y-6,35,5,wood);
  box(x-12,y-1,24,3,timber);disc(x,y+4,6,ivory);
  glow(x,y+6,round(41+3*sin(3*t)),'#ffe080a8');
}
export function paintLetters(c,t,ctx,time=0){
  panorama(c,time,0,0,384,109,'ford');
  const b=bench(c,101),{box,frame,label}=b;
  switchLamp(b,310,36,time);
  for(let i=0;i<3;i++){
    const x=35+123*i;
    frame(x-14,89,86,79,'#453548');envelope(b,x,96,i+1,t.mail||t.marks.includes(['oven','ferry','tower'][i]));
    label(x+28,152,['Bakehouse','Tug','Tower'][i]);
  }
  box(0,13,47,3,shadow);box(31,12,6,84,ink);
  for(let i=0;i<4;i++)box(28+i*4,31+i*3,4,8,gold);
}
export function paintCord(c,t,ctx,time=0){
  panorama(c,time,0,0,384,109,'cabin');
  const b=bench(c,78),{line,box,frame,label,disc,glow}=b;
  switchLamp(b,53,22,time);
  frame(18,63,348,105,'#273950');
  const span=t.index===1?9:6;
  const wet=t.phase==='wet',good=t.peg===[2,3,4][t.index],reply=good&&t.tested&&!wet;
  const x=n=>48+288*n/span;
  for(let i=0;i<=span;i++){
    box(x(i),94,1,40,'#405275');
    box(x(i)-2,100,5,3,i===t.peg?gold:'#b8adc0');label(x(i),89,i+'',i===t.peg?gold:ivory,10);
  }
  const y=n=>112+round((wet?9:3)*sin(n*Math.PI/span));
  for(let i=0;i<288;i++){
    const h=y(i*span/288);
    box(48+i,h,1,4,timber);box(48+i,h,1,2,i%6<2?wood:gold);
  }
  for(const k of [0,t.peg,span]){
    const at=x(k),h=y(k);
    line(at,h-10,at,h+11,ink,4);
    disc(at,h,8,ink);disc(at,h,6,k===t.peg?wood:'#5c766b');disc(at-1,h-1,3,k===t.peg?gold:ivory);
    if(reply)glow(at,h,16,'#98ffe99a');
  }
  if(wet)for(let i=0;i<7;i++)box(63+i*43,126+round((time*17+i*5)%12),2,3,'#8cceee');
  label(192,150,wet?'Wet cord · marks drifting':reply?'Three pulses · reply heard':'First gap '+t.peg+'    /    Second gap '+(span-t.peg),reply?mint:ivory,12);
}
export function paintCount(c,t,ctx,time=0){
  const b=bench(c,0),{box,disc,label}=b;
  const {west}=atelier(c);
  paintPlatform(west,{saved:6,hp:0,cut:ctx.facts.machine==='cut',pulse:pulse(time),done:true});
  c.drawImage(west,48,0,288,108);
  for(let i=0;i<6;i++){
    const x=18+i*60,y=96+(i%2)*6;
    const stamped=t.pairs.length>i%3||t.phase!=='tickets';
    box(x-2,y-2,51,67,ink);box(x,y,47,63,stamped?'#a7f7cc':ivory);
    box(x+2,y+2,43,3,stamped?'#23958b':'#cd663f');
    for(let n=0;n<6;n++)disc(x+4+n*8,y+50,1,wood);
    for(let n=0;n<2;n++)disc(x+n*47,y+37,4,timber);
    const num=[4,1,5,3,6,2][i];
    for(let n=0;n<num;n++)disc(x+9+10*(n%4),y+13+8*Math.floor(n/4),2,ink);
    label(x+23,y+35,stamped?'✓ '+num:String(num),stamped?mint:gold,13);
  }
}
function seal(b,x,y,color,t){
  const {disc,line,box,glow}=b;
  for(const k of [-1,1]){
    line(x+4*k,y+4,x+13*k,y+31,'#511f37',8);
    line(x+4*k,y+4,x+13*k,y+29,'#cf4853',5);
  }
  for(const [r,key] of [[22,ink],[20,gold],[17,timber],[15,color],[12,ink]])disc(x,y,r,key);
  for(let i=0;i<3;i++)box(x-7+i*6,y-2-i*2,3,10,gold);
  glow(x,y,27,'#ffb06640');box(x+round(sin(t)*9),y-12,2,2,ivory);
}
export function paintDesk(c,t,ctx,time=0){
  const {east,west}=atelier(c),f=ctx.facts;
  const host=t.host||f.host;
  const {desk:d}=t;
  const b=brushes(c.canvas),{box,frame,disc,line,board,label}=b;
  if(d==='handoff'){
    paintPlatform(west,{saved:6,hp:0,cut:f.machine==='cut',pulse:pulse(time),done:true});
    c.drawImage(west,0,0,384,144);
    bench(c,123);
    for(let n=0;n<3;n++)envelope(b,57+89*n,129,n+1,n===2&&t.phase==='sign');
    return;
  }
  if(d==='lesson'||d==='fitting'){
    paintRelay(east,{link:d==='lesson'?1:3,echo:0,pulse:pulse(time),done:true});
    c.drawImage(east,0,0,384,144);
  }else panorama(c,time,0,0,384,109);
  for(const x of [0,342]){
    box(x,0,42,108,ink);box(x+5,0,31,108,timber);box(x+8,0,8,108,wood);
    board(x,31,42,7);board(x,87,42,7);
  }
  switchLamp(b,84,31,time);bench(c,96);
  if(d==='lesson'){
    frame(26,79,206,72,'#223753');
    for(const i of [0,1,2,3,4,5])b.disc(53+i*30,109,8,i<2||t.phase==='strong'?mint:'#6d667a');
    label(128,132,t.rule==='ask'?(t.phase==='strong'?'Clear line':'Occupied line'):t.phase==='strong'?'6 tension · 3 needed':'2 tension · 3 needed');
    envelope(b,270,110,1,t.phase==='strong');return;
  }
  if(d==='fitting'){
    frame(46,85,292,72,'#2e3a52');
    const x=t.receiver==='yard'?225:156;
    for(let i=0;i<10;i++){
      const a=87+i*23;
      box(a,98,1,27,'#7c8690');disc(a,109,3,gold);label(a,138,String(i));
    }
    line(87,108,294,108,mint,2);
    for(const a of [87,x,294]){disc(a,109,8,ink);disc(a,109,5,wood);disc(a-1,108,3,gold)}
    return;
  }
  // An open route book preserves the actual host seal and handoff.
  for(const x of [68,194]){
    frame(x,78,121,89,'#efd596');
    for(let i=0;i<8;i++)box(x+12,92+i*9,72+(7*i)%25,1,'#9a6c51');
  }
  if(d==='signature'){
    line(86,135,105,110,timber,2);line(105,110,119,126,timber,2);
    line(119,126,148,99,timber,2);line(148,99,169,119,timber,2);
    for(const [x,y] of [[86,135],[119,126],[169,119]])disc(x,y,5,'#00786d');
    if(t.memory==='supper'){disc(267,128,25,ivory,15);disc(267,128,19,wood,11);disc(266,126,14,gold,8)}
    else label(246,121,f.firstCaptain||'The host',ivory);
    seal(b,317,127,'#bd4e54',time);
  }else{
    label(127,112,host?host[0].toUpperCase()+host.slice(1):'Your desk',ivory);
    if(t.lead)label(127,135,t.lead,mint);
    seal(b,246,117,host==='ironfall'?'#ec824b':host==='larkspur'?'#9587d1':'#49a991',time);
  }
}
