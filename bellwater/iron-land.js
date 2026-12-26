// Reuse the quiet layers of each landscape. A fixed seed keeps the masonry,
// pines and clouds still when the game is saved and later reopened.
import {brushes,ink,shadow,timber,wood,gold,mint,ivory,sea} from './craft-art.js';
import {drawFighter} from './fighters.js';
const {floor,abs,sin,cos,round}=Math;
const rust='#ad5238',red='#e24738',stone='#49556e',slate='#303b56',silver='#a4c2c3',dark='#0c1b31',
  leaf='#70ba77',fir='#164452',ice='#ecfff3',flame='#ff8036',blue='#417bb0';
const cache=new WeakMap();

function location(s){
  switch(s.phase){
    case 'mine':case 'assay':case 'water':case 'pattern':case 'fire':return s.phase;
    case 'fit':return 'shaft';
    case 'start':return ({seam:'cliff',kiln:'kiln',gear:'forge'})[s.id];
    case 'fight':return ['quay','dam','heart'][s.round];
    case 'fork':case 'terms':return 'cliff';
    case 'terrace':case 'lamp':return 'cave';
    case 'bridge':case 'platform':return 'pump';
    case 'tower':case 'salvage':return 'spire';
    case 'lift':case 'drive':return 'mill';
    case 'charge':return 'forge';
  }
}
export function scenery(canvas,s,tool,t){
  let layer=cache.get(canvas);
  if(!layer){
    const base=document.createElement('canvas');
    base.width=384;base.height=180;
    cache.set(canvas,layer={base});
  }
  const id=location(s);
  if(layer.id!==id){
    landscape(id,brushes(layer.base));
    layer.id=id;
  }
  const {c,box,line,disc,cog,glow,board}=tool;
  c.drawImage(layer.base,0,0);
  const river=['mill','cliff','kiln','quay','dam','heart'].includes(id);
  const fire=['kiln','quay','dam','heart','spire','forge','fire','shaft'].includes(id);
  if(river){
    for(let i=0;i<75;i++){
      const x=(i*89+12*t+15*sin(t+i))%394,y=(id==='mill'?142:127)+i*19%51;
      box(x,y,2+4*(1+sin(i+t)),1,i%4?'#fffede52':'#09243f73');
    }
    if(id==='cliff'||id==='mill')for(let j=0;j<7;j++){
      const x=(80+j*29+15*t)%470-50,y=32+sin(x*.022)*6+(j%3)*4,v=sin(j+t*4);
      for(const d of [-1,1])line(x,y,x+d*3,y+v*2,ink);
    }
    if(id==='cliff')for(let i=0;i<16;i++)box(145+i%6*3,62+(i*9+t*31)%62,1,5,ice);
  }
  if(fire){
    for(let i=0;i<46;i++){
      const x=(i*43+sin(i+t)*3)%384,y=172-(i*17+t*19)%166;
      box(x,y,i%3?1:2,i%2?2:1,i%3?'#ffc355bc':'#f76921a9');
    }
  }
  if(id==='mill'){
    cog(250,103,36,t*.34);
    if(s.phase==='drive')cog(308,103,22,-t*.54);
    for(let i=0;i<29;i++)line(230+i,121,246+i,150,'#cffdf37b');
  }
  if(id==='cave'){
    cog(86,97,30,t*.36);cog(132,97,16,-t*.8);
    lantern(tool,215,85,t,2);
    for(let i=0;i<28;i++){
      const a=t*.32+i;
      box(195+141*sin(a),79+45*cos(a*i*.125),1+i%2,2,mint);
    }
  }
  if(id==='cliff')lantern(tool,200,74,t,1);
  if(id==='spire'){
    cog(212,65,43,-t*.25);
    for(let j=0;j<=92;j+=7)disc(217,j,4,ink,5);
    for(let j=0;j<=92;j+=7)disc(217,j,2,wood,3);
    for(let j=0;j<42;j++){
      const a=j*.109;
      const x=197+19*cos(a),y=94+19*sin(a);
      disc(x,y,5,ink);disc(x,y,3,gold);
    }
  }
  if(id==='pump')for(const [x,y,r] of [[74,71,25],[130,71,29],[307,108,45]])cog(x,y,r,t*(x===130?-.49:.6));
  if(id==='forge'){
    cog(65,65,34,t*.5);cog(116,65,17,-t);cog(300,56,21,-t);
    for(let i=0;i<38;i++){
      const x=186+sin(i*18+t*3)*25,y=107-(i*17+t*33)%47;
      disc(x,y,1+(i%4),i%3?flame:ivory);
    }
  }
  if(['cliff','cave','kiln','pump','spire','mill','forge'].includes(id)){
    const y=152;
    board(14,y,181,8);
    const hero=s.id==='kiln'?'orin':s.id==='gear'?'tess':'mara';
    drawFighter(c,hero,48,y,'idle',t);
    apprentice(tool,97,y,blue,ivory,t);
    apprentice(tool,148,y,rust,gold,t+.6);
    if(id==='cave')lantern(tool,110,144,t,.65);
  }
}
export function apprentice(p,x,y,coat,cap,t){
  const {box,disc}=p;
  const v=round(y+sin(t*2));
  box(x-9,y-5,7,6,ink);box(x+2,y-5,7,6,ink);
  box(x-10,v-19,20,15,ink);box(x-8,v-18,16,12,coat);box(x-2,v-18,2,11,ivory);
  box(x-11,v-13,4,5,gold);box(x+8,v-13,4,5,gold);
  box(x-9,v-29,18,13,ink);box(x-6,v-26,14,8,'#f3bc8b');
  box(x-2,v-25,2,4,ink);box(x+5,v-25,2,4,ink);
  disc(x,v-30,9,ink,5);disc(x,v-30,8,cap,4);
  box(x-9,v-29,22,3,ink);box(x-8,v-29,20,2,cap);box(x-7,v-17,13,2,gold);
}
export function lantern(p,x,y,t,z){
  const {box,glow,disc}=p;
  glow(x,y,z*(28+sin(t*4)), '#ffe36bd9');
  disc(x,y-13*z,6*z,ink,5*z);
  box(x-8*z,y-11*z,16*z,22*z,ink);
  box(x-6*z,y-9*z,12*z,18*z,wood);
  box(x-5*z,y-7*z,10*z,14*z,gold);box(x-2*z,y-5*z,5*z,11*z,ivory);
  for(const d of [-1,1]){
    box(x-10*z,y+d*9*z,20*z,3*z,ink);
    box(x-9*z,y+d*9*z,18*z,1*z,gold);
  }
  glow(x,y,12*z,'#fff8c88a');
}
function landscape(id,p){
  const {box,line,disc,wash,glow,board}=p;
  let seed=1703;
  const random=n=>floor((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296*n);
  const pick=arr=>arr[random(arr.length)];
  const stonework=(x,y,w,h,light=false)=>{
    box(x,y,w,h,ink);
    for(let j=1;j<h-3;j+=6)for(let i=1+(j%4===1?0:6);i<w-3;i+=12){
      const b=Math.min(11,w-i-1);
      box(x+i,y+j,b,5,pick(light?[stone,'#748692','#617c86']:[slate,stone,'#383a4d']));
      box(x+i,y+j,1+random(b),1,light?silver:'#726c76');
    }
    box(x-2,y-3,w+4,4,ink);box(x-1,y-3,w+2,2,light?silver:stone);
  };
  const bush=(x,y,z)=>{
    for(let i=0;i<z*5;i++){
      const u=x+random(z*2)-z,v=y+random(z)-z;
      disc(u,v,1+random(z*.5),v<y-z*.6?pick([leaf,'#bbd679','#56a06d']):pick([fir,'#225a51']));
    }
  };
  const pine=(x,y,h)=>{
    box(x-1,y-h,3,h,timber);
    for(let j=0;j<h-3;j++){
      const w=round(j*.14+j%(h*.26)*.22+random(2));
      box(x-w,y-h+j,w*2+1,1,dark);
      box(x-w,y-h+j,w+1,1,j<5?silver:pick([sea,fir,'#356757']));
    }
  };
  const stair=(x,y,z)=>{
    stonework(x,y,42,z,true);
    box(x+7,y+8,27,z-12,dark);
    for(let j=0;j<z-19;j+=5)box(x+9,y+j+10,23,2,wood);
  };
  const roof=(x,y,z,k)=>{
    for(let j=0;j<z;j++){
      const w=round(j*1.18+4);
      box(x-w,y+j,w*2,1,ink);
      if(j>3)box(x-w+3,y+j,w*2-6,1,j%5?k:shadow);
      box(x-w+2,y+j,3,1,gold);
    }
    box(x-2,y-5,5,8,ink);box(x-1,y-4,3,5,gold);
  };
  const house=(x,y,w,h,k)=>{
    stonework(x-w/2,y,w,h,true);
    roof(x,y-w*.45,w*.45,k);
    for(let i=-w*.3;i<=w*.31;i+=13){
      box(x+i-4,y+6,9,14,ink);box(x+i-2,y+8,5,10,gold);box(x+i-2,y+8,3,5,ivory);
      box(x+i-2,y+12,5,1,wood);
    }
  };
  const arch=(x,y,r)=>{
    disc(x,y,r,ink);box(x-r,y,r*2,85,ink);
    disc(x,y,r-5,shadow);box(x-r+5,y,r*2-10,74,shadow);
    for(let i=0;i<17;i++){
      const u=cos(i*.196)*(r-2),v=sin(i*.196)*(r-2);
      box(x+u-2,y-v-3,5,6,stone);
    }
  };
  const metal=(x,y,h)=>{
    box(x-5,y,11,h,ink);box(x-3,y,7,h,wood);box(x-2,y,2,h,gold);
    for(let j=3;j<h;j+=28){
      box(x-7,y+j,15,5,ink);box(x-6,y+j+1,13,3,timber);box(x-4,y+j+1,7,1,gold);
    }
  };
  const oven=(x,y,width)=>{
    arch(x,y,width);
    const w=width-9;
    disc(x,y,w,flame);wash(x-w,y,2*w,48,flame,ivory);
    for(let i=2;i<2*w;i+=9)line(x-w+i,y-1,x-w+i,y+45,timber,2);
    box(x-w-4,y,2*w+8,4,dark);
    glow(x,y+17,width*2,'#ff723d7a');
  };
  const water=(y,k)=>{
    wash(0,y,384,180-y,k,dark);
    for(let i=0;i<600;i++){
      const u=random(384),v=random(180-y);
      box(u,y+v,1+random(15),1,pick(['#ecffc638','#30bda559','#0018274c']));
    }
  };
  const sky=(warm)=>{
    wash(0,0,384,111,warm?'#8d405c':'#247e9a',warm?'#ffba68':'#f4f0c2');
    const x=warm?79:267;
    glow(x,46,54,'#fff9a6ae');disc(x,46,19,'#fff3be');
    for(let i=0;i<180;i++)box(random(384),random(47),random(43),1,'#fff7d531');
    for(let k=0;k<3;k++)for(let q=0;q<9;q++){
      const u=q*50+random(20)-15,v=21+random(35)+k*19;
      for(let i=-48;i<48;i++){
        const h=round(v+abs(i)+4*sin(i/7)+random(3));
        if(h>146)continue;
        box(u+i,h,1,152-h,(warm?['#ac6462','#804856','#442f46']:['#7bb4ba','#4e8390','#26515f'])[k]);
        if(!k&&abs(i)<13)box(u+i,h,1,random(7)+1,ivory);
        if(i<0)box(u+i,h,1,random(10),'#fff1c73b');
      }
    }
  };
  box(0,0,384,180,dark);
  if(['mine','water','pattern','assay','shaft','fire'].includes(id)){
    wash(0,0,384,180,id==='assay'?'#7c5849':slate,id==='fire'?timber:dark);
    for(let i=0;i<900;i++)box(random(384),random(180),1+random(9),1,pick(['#00031527','#efdca51b']));
    for(const x of [3,377])metal(x,0,180);
    if(id==='shaft'){
      for(let j=0;j<6;j++)board(0,24*j+14,384,10);
      for(const x of [24,105,189,266,354])metal(x,0,180);
      wash(0,55,384,83,stone,dark);
      box(0,88,384,10,gold);box(0,90,384,7,wood);
    }
    return
  }
  if(id==='mill'||id==='cliff'){
    sky(false);
    for(let i=0;i<46;i++)pine(random(384),119,12+random(47));
    if(id==='mill'){
      stonework(118,116,225,36);
      house(272,50,92,75,timber);house(197,66,57,59,red);
      house(54,88,47,41,sea);water(134,sea);
      stair(328,103,47);
    }else{
      for(const x of [12,70,227,318])house(x,66+random(17),47,67,random(2)?red:sea);
      stonework(0,90,384,39);
      for(let i=0;i<6;i++)arch(29+i*66,118,26);
      water(125,'#389a96');
      for(let j=0;j<21;j++)box(143+j,55,1,76+random(4),pick([sea,'#72cdce',ice]));
      for(let i=0;i<30;i++)disc(135+random(36),129+random(3),1+random(3),ice);
      board(87,48,132,6);
      for(const x of [96,119,178,209])line(x,56,x,92,ink,3);
      stair(260,72,45);
    }
    for(let i=0;i<17;i++)bush(pick([random(45),372-random(37)]),166+random(18),7+random(14));
    return
  }
  if(['kiln','quay','heart','dam'].includes(id)){
    sky(true);
    for(let i=0;i<9;i++){
      const x=i*49+random(9),top=14+random(57);
      stonework(x,top,20,150);
      box(x,top+3,20,3,timber);box(x-2,top-2,24,2,gold);
      for(let j=1;j<15;j++)disc(x+9+round(j*.6),top-2-j*3,j*.3+2,'#47384945');
    }
    stonework(0,79,384,66);
    for(let j=0;j<4;j++)oven(48+96*j,110,34);
    for(const x of [0,96,192,288,384])metal(x,39,105);
    water(129,id==='heart'?rust:'#35677a');
    if(id!=='kiln')box(0,0,384,180,'#150e2b77');
    return
  }
  stonework(0,0,384,180);
  for(let i=0;i<170;i++){
    const x=random(384),y=random(34);
    box(x,0,random(7)+1,y,pick([ink,slate,'#222e44']));
  }
  if(id==='forge'||id==='spire')oven(189,84,47);
  else{
    arch(198,77,70);water(129,sea);
    wash(156,67,84,71,'#153a4f','#2c9a9b');
    for(let j=0;j<8;j++)box(160+j*11,40,4,106,dark);
    glow(192,93,71,'#64efcb79');
  }
  for(const x of [15,119,270,365])metal(x,2,164);
  for(let x=0;x<380;x+=48)board(x,161,48,15);
  for(const x of [24,291])stair(x,119,44);
  for(const x of [39,346])lantern(p,x,72,0,1);
}
