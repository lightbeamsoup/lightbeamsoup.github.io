import {brushes,ink,shadow,timber,wood,gold,mint,ivory,sea} from './craft-art.js';
import {cell,range} from './iron-tools.js?v=27';
import {oreGrid,reaches,visible,tile,relief,lineRuns,castPattern} from './iron-seam.js?v=27';
import {lane,decks,blocked,pipes,dye,flood,tap,jet,impact} from './iron-kiln.js?v=32';
import {molds,bed,tray,options,placed,bar,spent,charges,axle} from './iron-gear.js?v=27';
import {scenery} from './iron-land.js';

const {sin,cos,PI,round}=Math;
const hot='#ff8754',cool='#83ccee',dark='#0d1c31',stone='#465573',silver='#9db5bd',rust='#ab483e',paper='#ffedc9',
  swatches=['#db643f','#58b79e','#ae81ce','#428bc7','#d5a353'];
function target(p,x,y,w,h,t){
  const {box,glow}=p;
  glow(x,y,w*.63,'#ffed6991');
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=x+a*(w/2+sin(4*t)),v=y+b*(h/2+sin(4*t));
    for(let i=0;i<10;i++){
      box(u-a*i-1,v-1,3,3,gold);box(u-1,v-b*i-1,3,3,gold);
      box(u-a*i,v,1,1,ivory);box(u,v-b*i,1,1,ivory);
    }
  }
}
function plaque(p,x,y,text,w,col=ivory){
  p.box(x-w/2,y-9,w,18,dark);
  p.box(x-w/2+1,y-8,w-2,16,ink);
  p.box(x-w/2+1,y+7,w-2,1,stone);
  p.label(x,y,text,col,11);
}
function mine(p,s,t){
  const {box,line,disc,glow,label}=p;
  const map=oreGrid(s),options=reaches(s);
  const stones=[['#947867','#56485a'],['#965341','#4f3540'],['#38667a','#24384c']][s.level];
  for(const i of range(28)){
    const [x,y]=cell(i),v=map[i],dug=s.dug.includes(i),show=visible(s,i);
    const next=s.surveying?!dug:options.includes(i);
    box(x-25,y-19,50,38,dark);
    if(dug){
      box(x-23,y-17,46,34,'#183e4c');
      box(x-18,y-13,36,26,'#1f5764');
    }else{
      box(x-23,y-17,46,34,v==='#'?ink:next?mint:dark);
      box(x-21,y-15,42,30,v==='#'?stone:stones[1]);
      for(let j=0;j<5;j++){
        const a=(i*13+j*17)%29,b=(i*23+j*8)%22;
        box(x-20+a,y-13+b,5+(a%7),4,v==='#'?ink:stones[0]);
        box(x-20+a,y-13+b,4+(a%5),1,v==='#'?silver:'#cd9268');
      }
    }
    if(v==='#'){
      line(x-8,y-8,x+8,y+8,dark,3);line(x-8,y+8,x+8,y-8,dark,3);
    }else if(!show)label(x,y,'?',next?ivory:silver,14);
    else if(v==='*'){
      const color=[ivory,hot,mint][s.level];
      glow(x,y,18,'#ffce6090');
      for(let j=0;j<10;j++){
        box(x-j-1,y+j-11,2*j+3,1,ink);box(x-j-1,y+10-j,2*j+3,1,ink);
        box(x-j,y+j-10,2*j,1,color);box(x-j,y+9-j,2*j,1,color);
        box(x,y+9-j,j,1,wood);
      }
      box(x-4,y-3,3,5,'#fff');
    }else if(v==='s'){
      box(x-8,y-9,16,19,ink);box(x-6,y-7,12,15,ivory);
      box(x-9,y-9,17,3,gold);box(x-7,y+7,17,3,gold);
      for(let j=0;j<3;j++)box(x-4,y-4+j*4,8,1,timber);
    }else if(v==='E'){
      box(x-11,y-11,22,23,dark);box(x-8,y-9,16,21,rust);
      for(let j=0;j<3;j++)box(x-8+j*5,y-8,1,19,wood);
      box(x-1,y,5,3,gold);
    }else if(v==='!'){
      disc(x,y,10,dark);disc(x,y,9,rust);label(x,y,'!',ivory,15);
    }else if(v==='+'){
      disc(x,y+1,9,dark);disc(x,y+1,7,sea);
      box(x-4,y-9,8,4,wood);box(x-1,y-4,3,11,mint);box(x-5,y,11,3,mint);
    }else if(dug){
      disc(x,y,4,dark);disc(x,y,2,mint);
    }
    if(dug&&v!=='.'){
      disc(x+14,y+7,6,ink);line(x+11,y+7,x+13,y+9,mint,2);line(x+13,y+9,x+17,y+4,mint,2);
    }
    if(i===s.mark)target(p,x,y,46,34,t);
  }
  for(let j=1;j<s.dug.length;j++){
    const i=s.dug[j],[x,y]=cell(i);
    for(const a of s.dug.slice(0,j)){
      const [u,v]=cell(a);
      if((x===u&&Math.abs(y-v)===40)||(v===y&&Math.abs(x-u)===52)){
        line((x*4+u*2)/6,(y*4+v*2)/6,(x*2+u*4)/6,(y*2+v*4)/6,'#184651',5);
        line((x*4+u*2)/6,(y*4+v*2)/6,(x*2+u*4)/6,(y*2+v*4)/6,gold);
      }
    }
  }
}
function assay(p,s,t){
  const {box,disc,label,frame}=p;
  const grid=castPattern(s),desired=relief[s.assay].join('');
  frame(12,6,360,168,dark);
  for(let j=0;j<10;j++){
    const line=lineRuns(desired,j),okay=lineRuns(grid,j)===line;
    const x=j<4?46:tile(j-4)[0],y=j<4?tile(j*6)[1]:19;
    box(x-21,y-10,42,20,okay?sea:stone);
    label(x,y,line,okay?mint:ivory,14);
  }
  for(let i=0;i<24;i++){
    const [x,y]=tile(i),on=grid[i]==='#';
    box(x-23,y-17,46,34,ink);box(x-22,y-16,44,32,on?wood:stone);
    box(x-21,y-15,42,30,on?(s.assay?rust:'#d4b780'):ink);
    if(on){
      for(let j=0;j<7;j++)box(x-18+(i*13+j*7)%28,y-13+(i*11+j*5)%21,3+j,3,j%2?ivory:'#65333b4f');
      box(x-21,y-15,42,1,ivory);
    }else disc(x,y,2,silver);
    if(s.mark===i)target(p,x,y,40,29,t);
  }
}
function firefly(p,x,y,type,t,k,closed){
  const {disc,box,line,glow}=p;
  const height=y+sin(t*4+x)*3;
  const claw=type==='Pincer',core=type==='Heart',r=core?21:13;
  for(const d of [-1,1]){
    const x1=x+d*r,x2=x+d*27,x3=x+d*36;
    const y1=height-4,y2=height+(claw?17:4),y3=height+(claw?28:sin(t*7+x)*10-9);
    line(x1,y1,x2,y2,ink,5);line(x2,y2,x3,y3,ink,5);
    line(x1+1,y1+1,x2+1,y2+1,wood,3);line(x2+1,y2+1,x3+1,y3+1,gold,3);
    if(claw)for(let m=0;m<11;m++)box(x3-m*d,y3+sin(m*.44)*5,4,3,gold);
    else line(x2,y2+4,x3-4*d,y3+10,wood,3);
  }
  for(const [a,c] of [[r+3,dark],[r,wood],[r-2,gold],[r-3,shadow],[r-6,ink]])disc(x,height,a,c);
  if(closed){
    for(let j=-12;j<15;j+=6){
      box(x+j-2,height-19,6,38,dark);box(x+j-1,height-18,4,36,stone);box(x+j,height-17,1,34,silver);
    }
  }else{
    glow(x,height,r+9,'#ffa452af');disc(x,height,r-7,k);disc(x,height,3,ivory);
    box(x-1,height-3,2,7,dark);
  }
}
function fight(p,s,t){
  const {box,disc,cog,label,glow}=p;
  const {f,round}=s,d=decks[round];
  for(let i=0;i<4;i++){
    const x=lane(i),y=round===2?84:48;
    if(f.hp[i]){
      const closed=blocked(s,i);
      firefly(p,x,y,d.foes[i],t,f.wait[i]===1?hot:mint,closed);
      plaque(p,x,round===2?38:13,closed?'Shield '+f.hp[i]:d.foes[i]+' '+f.hp[i],81,closed?silver:ivory);
      const due=f.wait[i]===1,steam=jet(s,i);
      if(steam){
        for(let n=0;n<6;n++){
          const rise=(t*21+n*5)%14;
          disc(x+24*(n%2?1:-1)+sin(t*4+n)*2,y-5-rise,2,due?ivory:cool);
        }
      }
      const count=steam&&due?' now':' in '+f.wait[i];
      plaque(p,x,round===2?135:82,(steam?'Jet ':'')+impact(s,i)+count,steam?84:62,due?hot:steam?cool:mint);
      if(s.mark==='hit'+i||steam&&due)target(p,x,y,76,57,t);
    }else if(round===2)plaque(p,x,83,'Quiet',53,mint);
    else plaque(p,x,44,'Clear',49,mint);
    if(!f.left.length)continue;
    const n=f.left[i],v=126+sin(2*t+i)*2,locked=round===1&&!!f.hp[i];
    if(round===1){
      cog(x,125,17,n?.15*n:t*.55);
      if(locked)for(const a of [-1,1]){p.line(x-17*a,109,x+17*a,141,dark,5);p.line(x-17*a+1,110,x+17*a+1,142,hot,2)}
    }else if(n){
      glow(x,v,31,'#236fa478');
      for(let j=0;j<3;j++){
        const u=x-16+j*16;
        box(u-5,v-5,10,15,dark);box(u-4,v-4,8,11,[mint,hot,gold][j]);
        disc(u,v-8,6,dark);disc(u,v-8,5,'#f6b778');box(u-6,v-13,13,4,wood);box(u-4,v-15,8,3,gold);
        box(u-3,v-8,2,3,ink);box(u+2,v-8,2,3,ink);
      }
      for(let j=0;j<13;j++)box(x-31+j,v+4+j,62-j*2,1,j===2?gold:j>2&&j<10?wood:dark);
    }
    const name=n?locked?'Locked':(round?'Wheel ':'Boat ')+n:'Safe';
    plaque(p,x,159,name,68,locked?hot:n?ivory:mint);
    if(s.mark==='haul'+i)target(p,x,133,72,58,t);
  }
}
function valves(p,s,t){
  const {disc,line,box}=p,grid=pipes[s.pipe].join('');
  const future=s.mark?flood(s,s.mark):[];
  const cols=['#3987df','#3bac7a','#f09b35','#eb4f50'];
  for(let i=0;i<24;i++){
    const [x,y]=tap(i),active=s.wet.includes(i),z=dye.indexOf(active?s.color:grid[i]);
    const shade=cols[z];
    for(const n of [i+1,i+6]){
      if(n>=24||(n===i+1&&n%6===0))continue;
      const [a,b]=tap(n);
      line(x-3,y-3,a-3,b-3,ink,7);
      line(x-1,y-1,a-1,b-1,active&&s.wet.includes(n)?mint:wood,3);
    }
    disc(x,y,18,dark);disc(x,y,16,active?mint:wood);disc(x,y,14,ink);disc(x,y,12,shade);
    if(active){
      for(let j=0;j<9;j++)box(x-j*.7,y-8+j,1+j*1.5,1,ice);
      disc(x,y+3,6,ice);disc(x+1,y+2,4,sea);
    }else{
      const n=z+3;
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,b=2*PI*(j+1)/n;
        line(x+7*cos(a),y+7*sin(a),x+7*cos(b),y+7*sin(b),ivory,2);
      }
      if(future.includes(i))target(p,x,y,38,32,t);
    }
  }
}
const ice='#eefff7';
function pattern(p,s,t){
  const m=molds[s.pattern],{box,disc,label}=p;
  for(let i=0;i<24;i++){
    const [x,y]=bed(i),item=s.layers.find(l=>l.cells.includes(i));
    const open=m.open.includes(i);
    box(x-19,y-19,38,38,ink);
    box(x-18,y-18,36,36,item?paper:open?stone:shadow);
    box(x-17,y-16,34,33,item?swatches[item.piece]:open?ink:timber);
    if(!open){
      disc(x,y,8,dark);disc(x,y,5,wood);
    }
    if(item){
      for(let j=0;j<9;j++)box(x-15+(i*21+j*6)%25,y-12+(j*5+i)%26,1+j,2,'#f5edcf34');
      disc(x,y,4,shadow);disc(x,y,2,ivory);
    }
  }
  for(const opt of options(s)){
    const [x,y]=bed(opt.at);
    disc(x,y,9,sea);disc(x,y,5,mint);
    if(s.mark===opt.at){
      target(p,x,y,31,31,t);disc(x,y,10,gold);disc(x,y,7,dark);disc(x,y,4,ivory);
    }
  }
  m.pieces.forEach((turns,i)=>{
    const [x,y]=tray(i),active=i===s.piece;
    box(x-30,y-24,60,48,active?gold:stone);box(x-28,y-22,56,44,dark);
    if(placed(s,i)){label(x,y,'Set',mint);return}
    const pts=turns[active?s.turn:0];
    const w=Math.max(...pts.map(n=>n%6)),h=Math.max(...pts.map(n=>Math.floor(n/6)));
    for(const n of pts){
      const u=x+(n%6-w*.5)*10,v=y+(Math.floor(n/6)-h*.5)*10;
      box(u-4,v-4,9,9,swatches[i]);box(u-4,v-4,9,1,ivory);
      if(n===pts[0])disc(u,v,3,ice);
    }
  });
}
function furnace(p,s,t){
  const {box,label}=p,d=charges[s.batch];
  plaque(p,192,21,'Heat '+s.heat+' / '+d.target+'      Carbon '+s.carbon+' / '+d.carbon,195);
  d.stock.forEach(([heat,carbon],i)=>{
    const [x,y]=bar(i),chosen=s.bars.includes(i),held=spent(s,i);
    const high=s.heat+heat>9+s.buffer||s.heat+heat<1-s.buffer;
    box(x-43,y-28,86,56,ink);
    box(x-41,y-26,82,52,chosen?mint:held?ink:high?rust:wood);
    box(x-39,y-24,78,48,chosen?sea:held?ink:high?shadow:stone);
    if(held&&!chosen){label(x,y,'Spent',silver,11);return}
    label(x,y-11,(heat>0?'+':'')+heat+' heat',gold,12);label(x,y+10,'+'+carbon+' carbon',cool,11);
    if(chosen)label(x-31,y-17,s.bars.indexOf(i)+1,mint,9);
    if(s.mark===i)target(p,x,y,82,53,t);
  });
}
function shaft(p,s,t){
  const {box,disc,line,cog}=p;
  s.angles.forEach((n,i)=>{
    const [x,y]=axle(s,i),a=n*PI*.5-PI/2;
    disc(x,y,36,ink);cog(x,y,31,a+.12*i);
    for(let k=0;k<4;k++){
      const u=x+27*cos(k*PI*.5),v=y+27*sin(k*PI*.5);
      disc(u,v,4,ink);disc(u,v,2,gold);
    }
    const u=x+23*cos(a),v=y+23*sin(a);
    disc(x,y-44,7,ink);disc(x,y-44,5,n?gold:mint);
    line(x-3,y-3,u-3,v-3,ink,7);line(x-1,y-1,u-1,v-1,n?paper:mint,3);
    disc(u,v,6,dark);disc(u,v,5,n?paper:mint);
    if(s.mark===i)target(p,x,y,68,66,t);
    if(n===0)box(x-13,y+38,26,3,mint);
  });
  plaque(p,192,154,s.wheel===2?'Ratchet · right only':'Meshed gears',145,ivory);
}
const overlays={mine,assay,fight,water:valves,pattern,fire:furnace,fit:shaft};
export function paint(canvas,s,ctx,t=0){
  const p=brushes(canvas);
  p.c.save();scenery(canvas,s,p,t);overlays[s.phase]?.(p,s,t);p.c.restore();
}
