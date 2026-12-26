// The river and all landmarks share the same coordinates as the tap targets.
// The overview is Nia’s ink chart. Going ashore returns to the local light.
import {brushes,ink,ivory,wood,timber,gold,mint,sea} from './craft-art.js';
import {valley,locations,visit} from './atlas.js?v=12';
import {weatherAir,weatherSky} from './weather-art.js';

const {abs,round,floor,cos,sin,PI}=Math;
const bark='#483039',red='#c44537',teal='#216660',grey='#748b8e',pale='#bed2bc';
const colors=[
  ['#25635a','#4d9258','#91bf55','#c1de74'],
  ['#317d69','#66a75d','#a4c965','#fed377'],
  ['#7a423e','#cc6236','#dd974d','#f8c161']
];
export const points=[[72,68],[307,128],[191,92]];
function stream(n){
  return max=>floor((n=Math.imul(n,1664525)+1013904223>>>0)*max/4294967296);
}
function pine({box,disc},x,y,p,h=5){
  disc(x,y,round(h*.9),'#12324567',2);
  box(x-1,y-h*2,2,h*2,bark);
  for(let j=1;j>=0;j--)for(let i=0;i<h+j;i++){
    const v=y-round(h*2.2)+j*h+i;
    box(x-i,v,2*i+1,2,p[0]);box(x-i,v,i+1,1,p[1]);
    if(i<h*.7)box(x-i,v,i+1,1,p[2]);
  }
}
function roof({box,line},x,y,w,color){
  for(let i=0;i<=w;i++){
    box(x-i-1,y-w+i,2*i+3,2,ink);
    box(x-i,y-w+i,2*i+1,1,color);box(x-i,y-w+i,i+1,1,i%3?wood:timber);
  }
  line(x-w,y,x,y-w,gold);box(x-w,y+1,2*w+1,2,bark);box(x-w,y+1,2*w+1,1,gold);
}
function hall(b,x,y,tower=false){
  const {box,disc}=b,h=tower?21:11;
  box(x-9,y-h,19,h,ink);box(x-8,y-h+1,17,h-2,wood);box(x-7,y-h+1,8,h-2,'#ffd790');
  for(const u of [x-5,x+2]){box(u,y-7,4,6,bark);box(u+1,y-6,2,3,ivory)}
  if(tower){disc(x,y-14,6,ink);disc(x,y-14,4,gold);box(x-4,y-12,9,1,ivory)}
  roof(b,x,y-h,11,tower?sea:red);
}
function sparkle({box,disc,glow},x,y,lit){
  if(lit){disc(x,y,6,ink);disc(x,y,5,mint);box(x-2,y,5,1,teal);return}
  glow(x,y,17,'#ffe877ad');
  for(let i=-7;i<=7;i++){
    const w=round(5-abs(i)*.71);
    box(x-w-1,y+i-1,2*w+3,3,ink);
  }
  for(let i=-6;i<=6;i++){
    const w=round(4-abs(i)*.67);
    box(x-w,y+i,2*w+1,1,gold);
  }
  box(x-3,y,7,1,ivory);box(x,y-4,1,9,ivory);
}
function emblem(b,id,x,y,choice){
  const {box,line,disc,cog,glow}=b;
  if(id==='ring'){
    disc(x,y,12,ink);disc(x,y,10,gold);disc(x,y,7,timber);disc(x,y,6,'#38525b');
    line(x-6,y-6,x-1,y-9,ivory,2);box(x-1,y-2,3,5,mint);
  }else if(id==='orchard'){
    box(x-2,y-1,5,14,timber);
    for(const [dx,dy] of [[-7,3],[7,3],[0,-4]]){
      disc(x+dx,y+dy,8,ink);disc(x+dx,y+dy,7,'#478452');disc(x+dx-1,y+dy-3,4,'#9ebd48',3);
      disc(x+dx-3,y+dy,2,red);box(x+dx-4,y+dy-1,1,1,ivory);
    }
  }else if(id==='yard'){
    line(x-10,y-9,x-10,y+10,ink,4);line(x-10,y-9,x+10,y-9,ink,4);
    line(x-9,y-8,x-9,y+9,gold);line(x-9,y-8,x+10,y-8,wood);
    line(x+6,y-8,x+6,y+8,ink,2);cog(x+6,y+4,6,0);
  }else if(id==='seam'){
    disc(x,y,13,ink);disc(x,y,11,grey);
    box(x-6,y-4,13,16,ink);box(x-8,y-6,17,4,wood);box(x-8,y-6,17,1,gold);
    box(x-4,y+3,8,8,red);glow(x,y+5,11,'#ff8129bd');
  }else if(id==='span'){
    disc(x,y+9,13,ink);disc(x,y+9,11,wood);disc(x,y+9,7,ink);
    box(x-15,y-7,31,6,bark);box(x-15,y-6,31,2,gold);
    for(const u of [-12,9])box(x+u,y-12,3,6,ink);
  }else hall(b,x,y+13,true);
  if(choice!=null){
    const d=choice?1:-1;
    line(x+d*11,y+5,x+d*11,y-16,ink,2);box(x+d*11,y-16,9,5,choice?mint:gold);
    box(x+d*11,y-16,9,1,ivory);
  }
}
function center(bends,y){
  const levels=[-1,39,87,111,142,181];
  const j=levels.findIndex(v=>y<=v);
  return bends[j-1]+(bends[j]-bends[j-1])*(y-levels[j-1])/(levels[j]-levels[j-1]);
}
export function paintAtlas(canvas,s){
  const b=brushes(canvas),{box,disc,wash,line,label}=b;
  const l=valley(s.seed),p=colors[l.variant],random=stream(s.seed);
  wash(0,0,384,180,p[2],p[1]);
  for(let i=0;i<600;i++)disc(random(384),random(180),2+random(13),i%2?'#ffeeae18':'#1038401c',2+random(5));
  for(let y=0;y<180;y++){
    const x=round(center(l.bends,y)+sin(y*.24)),r=l.width+round(2*sin(y*.16))+random(2);
    for(const [w,k] of [[r+4,'#d2b56d'],[r+2,bark],[r+1,'#84dacc'],[r,sea],[r-4,'#18637d']])box(x-w,y,2*w,1,k);
    box(x-r+random(r*2),y,random(7),1,'#cbffff9d');
  }
  for(let y=0;y<187;y+=3)for(let i=0;i<7;i++){
    const x=random(384);
    if(abs(center(l.bends,Math.min(179,y))-x)<l.width+6)continue;
    if(y<51||x<85||x>306||!random(5))pine(b,x,y,p,3+random(6));
    else box(x,y,3,1,ivory);
  }
  const sites=locations(s),home=[36,139];
  for(const [k,j] of [['home','ring'],['home','chain'],['ring','yard'],['yard','seam'],['yard','span'],['chain','span'],['span','orchard']]){
    const [x,y]=l.sites[k]||home,[u,v]=l.sites[j],known=sites.find(r=>r.id===j).known;
    if(known)line(x-1,y-1,u-1,v-1,'#312437bc',3);
    for(let i=0;i<24;i++)if(known||i%2===0)box(x+(u-x)*i/24,y+(v-y)*i/24,2,2,known?ivory:ink);
  }
  for(const [x,y] of [home,[20,144],[51,146]])hall(b,x,y);
  label(41,160,'Bellwater',ivory,10);
  if(s.car){
    const [x,y]=l.sites.span;
    line(x,y,318,37,ink,4);line(x+1,y+1,319,38,gold,2);
    hall(b,314,47);hall(b,333,44);label(325,58,'High station',ivory,10);
  }else{
    const x=327,y=40;
    disc(x,y,22,'#fcdf8a7c');disc(x,y,16,ink);disc(x,y,14,'#eaca85');
    for(let i=-9;i<=9;i++){const w=round(5-abs(i)*.55);box(x-w,y+i,w*2+1,1,i<0?red:teal)}
    label(x,y-23,'N',ivory,10);
  }
  for(const r of sites){
    const [x,y]=l.sites[r.id],active=r.known&&!r.done;
    disc(x,y+6,21,'#20323e63',14);
    disc(x,y,18,ink);disc(x,y,17,r.done?mint:!active?grey:r.returning?'#69d5ff':gold);
    disc(x,y,active?14:15,'#244251');
    if(r.known)emblem(b,r.id,x,y,s.atlas?.log?.[r.page]?.choice);
    else label(x,y,'?',pale,17);
    if(active)sparkle(b,x+14,y-11);
    label(x,y+24,r.known?r.place:'…',active?ivory:r.done?mint:pale,10);
  }
}

function hillside(b,l,light,seed){
  const {box,disc,wash,glow,line}=b,p=colors[l.variant],rand=stream(seed);
  const night=light.phase==='night',twilight=light.phase==='dawn'||light.phase==='dusk';
  wash(0,0,384,124,night?'#13244a':twilight?'#664178':'#519dca',night?'#6586ac':twilight?'#ffa24f':'#ffe395');
  glow(262,32,51,'#ffe184a1');disc(262,32,13,ivory);
  for(let i=0;i<63;i++)box(rand(384),rand(48),night?1:rand(25)+3,1,'#fffedaa0');
  weatherSky(box,light.weather);
  for(let j=0;j<3;j++)for(let x=0;x<384;x++){
    const y=53+j*23+16*sin(x*.035+j+seed)+5*cos(x*.15)+rand(3);
    box(x,y,1,160-y,['#728a95','#456983',teal][j]);
    if(!j&&y<43)box(x,y,1,43-y,light.season==='winter'?ivory:pale);
  }
  for(let x=0;x<389;x+=7)pine(b,x,117,p,6+rand(12));
  wash(0,112,384,68,sea,'#183e5b');
  for(let i=0;i<480;i++)box(rand(384),112+rand(68),rand(12)+2,1,i%3?'#b5faff61':'#ffe6a382');
  for(let x=0;x<229;x++){
    const y=56+round(.0012*x*x+sin(x*.13)*3+rand(3));
    box(x,y,1,96-y+58,ink);box(x,y,1,149-y,l.variant===2?'#874947':'#365063');
    box(x,y,1,16+sin(x*.17)*6,p[0]);box(x,y,1,8+sin(x*.3)*2,p[1]);
    box(x,y,1,2+rand(3),p[2]);
    if(x%4===0)box(x,y+17,rand(6)+4,3,'#d4c08243');
  }
  // Faults in the cliff, damp ledges and hanging moss on the near bank.
  for(let j=0;j<130;j++){
    const x=rand(206),y=round(70+.0012*x*x)+rand(28);
    box(x,y,5+rand(12),2,'#9fae942d');
    if(j%3===0)box(x+7,y+2,4,2,'#18182b41');
  }
  for(let j=0;j<15;j++){
    const x=rand(102),y=95+rand(36);
    box(x,y,4+rand(17),3,ink);box(x,y,7+rand(9),1,grey);
    line(x,y,x-3,y+rand(17),p[0],2);
    box(x,y,2,2,p[2]);
  }
  for(let x=0;x<107;x+=7)pine(b,x,59+rand(8),p,9+rand(14));
  for(let j=0;j<18;j++){
    const x=rand(92),y=149+rand(7);
    line(x,y,x-4,y-rand(17)-4,p[0],2);box(x-4,y-12,2,6,p[2]);
  }
  for(let x=116;x<240;x+=20){
    box(x,119,7,45,ink);box(x+1,120,4,43,timber);box(x+1,121,1,34,gold);
    line(x+2,158,x+22,128,ink,4);line(x+2,158,x+22,128,wood,2);
  }
  b.board(108,117,158,12);
  for(const u of [112,259]){
    box(u,106,6,23,ink);box(u+1,107,4,19,wood);
    box(u+1,108,2,16,gold);box(u,111,6,3,timber);
  }
  if(night||twilight)box(0,0,384,180,night?'#0c164c69':'#91294434');
}
function landmark(b,id,returning,choice){
  const {box,line,disc,glow,cog,board}=b;
  // A different structure occupies each site. The second trip exposes
  // machinery that was out of sight below the original clue.
  if(id==='ring'){
    if(returning){hall(b,154,112);box(146,106,15,8,red);glow(155,108,20,'#ff7d28cc')}
    for(let j=0;j<25;j++){
      const x=115+j*4,y=67+round(11*sin(j*.45));
      box(x,y,2,3,mint);box(x-2,y-1,2,2,ivory);box(x+2,y-1,2,2,ivory);
    }
    line(72,67,193,96,bark,4);line(72,67,193,96,gold);
  }else if(id==='chain'){
    for(let j=0;j<14;j++){
      const x=213+9*j,y=103+sin(j*.24)*22;
      disc(x,y,7,ink,4);disc(x,y,5,gold,3);disc(x,y,4,timber,2);
    }
    if(returning)board(252,132,88,7);
  }else if(id==='orchard'){
    for(let j=0;j<4;j++)emblem(b,id,55+j*28,58+j%2*5);
    box(205,104,15,46,'#65d6d3aa');box(205,109,3,39,'#b3ffedba');
    if(returning)cog(245,111,14,0);
  }else if(id==='yard'){
    for(let x=0;x<384;x++)box(x,43+20*sin(x*.008),1,2,ink);
    line(205,61,206,94,ink,2);
    for(let j=0;j<4;j++){board(105,112-j*7,59,7);disc(106,115-j*7,3,gold)}
    if(returning)for(let j=0;j<3;j++){
      line(239+j*19,63,239+j*19,95,ink,2);box(237+j*19,92,7,7,[red,sea,gold][j]);
    }
  }else if(id==='span'){
    for(let x=0;x<384;x+=47){
      box(x,70,11,58,ink);box(x+1,70,8,55,grey);
      line(x,99,x+24,68,ink,4);line(x+48,99,x+24,68,ink,4);
    }
    board(0,61,384,9);if(returning)hall(b,240,61);
  }else{
    for(let i=0;i<38;i++)box(38+i*4,88+sin(i*.6)*5,5,2,red);
    if(returning)for(let i=0;i<3;i++){box(154+i*12,67,8,44,ink);box(155+i*12,68,5,43,wood)}
  }
  b.c.save();b.c.translate(191,92);b.c.scale(2,2);emblem(b,id,0,0,choice);b.c.restore();
  // A boat marks the lower approach. The upper marker rests on a survey post.
  for(let j=0;j<8;j++)box(274+j*2,136+j,66-j*4,1,j===2?gold:j>4?ink:timber);
  board(280,134,55,4);box(286,113,3,24,ink);box(289,114,14,7,red);box(289,114,8,1,gold);
  line(316,129,332,149,ink,3);line(317,129,333,149,wood,2);box(326,147,14,1,mint);
  box(69,53,6,33,bark);box(70,54,2,31,wood);board(57,62,30,9);
  if(choice!=null){
    const k=choice?mint:gold;
    for(let j=0;j<9;j++){
      const u=choice?204+j*11:80+j*12,v=choice?101+j*3:65+j*3;
      box(u-1,v-1,4,4,ink);box(u,v,2,2,k);
    }
  }
}
export function paintSite(canvas,s,r,id,light={}){
  const b=brushes(canvas),l=valley(s.seed);
  hillside(b,l,light,s.seed+l.sites[r.id][0]);
  const a=s.atlas?.log?.[id]||{};
  landmark(b,r.id,r.id!==id,a.choice??s.atlas?.log?.[r.id]?.choice);
  weatherAir(b.box,light.weather,0,'bridge');
  const v=visit(s,id,light.weather);
  if(!v||v.r.done)return;
  for(const i of [0,1])sparkle(b,...points[i],a.both||a.way===i);
  if(!a.open&&v.ways[a.way]?.via)sparkle(b,...points[2]);
}
