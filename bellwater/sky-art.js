// Above the river. The cable car, ferry and airship share the same valley.
// All motion comes from frame or the current order. Drawing never advances time.
import {brushes,ink,wood,timber,gold,ivory,mint,shadow} from './craft-art.js';

const {round,cos,sin,PI,max,min,abs,sqrt}=Math;
const pine='#1b4852',jade='#24706b',fern='#42916e',sea='#228690',aqua='#7bd7c6',
  plum='#573547',ruby='#b83f3a',red='#ef6244',honey='#ff9e42',linen='#ffdfa0';

const light={
  // sky, clouds, horizon, far crags, snow, middle ridge, near bank, water, glint
  morning:['#4088a3','#ffcf98','#fff4bd','#b88482','#ffe7be','#77617a','#3c5065','#34778e','#ffa682'],
  high:['#21618e','#c3edea','#ffde92','#7297a1','#eefaf5','#437190','#215466','#147180','#a6ead2'],
  dusk:['#634d8a','#fd906a','#ffe6a1','#b65d64','#ffc98c','#6c4266','#39375e','#254e7b','#ffd369'],
  stars:['#162354','#4d538b','#fc9d80','#6b5182','#d6abbf','#37396a','#202752','#193561','#ffd194'],
  rain:['#142246','#37506c','#c29c96','#565477','#afb7d7','#343e65','#203556','#1b4d65','#9edfcc']
};
const hours={
  lift:['morning','high','dusk','stars','dusk','high'],
  crew:['high','morning','dusk','stars','morning','dusk'],
  route:['morning','high','dusk','high','stars','stars','morning','dusk'],
  return:['stars','morning','dusk','stars','morning','high','dusk','stars']
};

export function paintSky(canvas,p={}){
  if(canvas.width!==320)canvas.width=320;
  if(canvas.height!==160)canvas.height=160;
  const {box,disc,line,wash,glow,board,cog}=brushes(canvas);
  const project=p.project||'lift',side=p.side??p.id?.includes('Side'),n=p.number||Number(p.id?.at(-1))||1;
  const {phase}=p;
  const liftHeight=phase==='lift'&&Number.isFinite(p.car)?p.car/6:null;
  const i=n-1+(side?(project==='lift'||project==='crew'?4:5):0);
  const key=(side?-1:1)*n,storm=!!p.storm,river=p.lane==='river';
  const time=storm?'rain':hours[project][i]||'morning',dark=time==='stars'||storm;
  const [sky,cloud,edge,rock,snow,mid,bank,water,glint]=light[time];
  const step=p.step||0,t=(p.frame||0)+step*8,progress=min(1,max(0,p.progress??step/5));
  const serial=i+1+Object.keys(hours).indexOf(project)*10;
  let seed=2267+serial;
  const rand=m=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*m);
  const dot=(x,y,k)=>box(x,y,1,1,k);
  function flare(x,y,k=gold,r=8){
    glow(x,y,r,k+'99');disc(x,y,r>9?2:1,k);dot(x,y,ivory);
    if(r>9){
      box(x-4,y,9,1,ivory+'9a');box(x,y-4,1,9,ivory+'9a');
    }
  }
  function pennant(x,y,h=28,k=red){
    box(x-1,y-h,2,h,ink);box(x,y-h,1,h,gold);
    const wave=sin(.32*t+x);
    for(let a=0;a<17;a++){
      const b=round(sin(a*.34+wave)*1.5),w=round((17-a)*.4);
      box(x-a-1,y-h+b+3,1,w+2,plum);box(x-a-1,y-h+b+3,1,w,k);
      dot(x-a-1,y-h+b+3,linen);
    }
    disc(x,y-h,2,ink);flare(x,y-h);
  }
  function cable(x,y,u,v,d,k){
    const len=max(1,abs(u-x),abs(v-y));
    for(let j=0;j<=len;j++){
      const q=j/len;
      dot(x+(u-x)*q,y+(v-y)*q+4*d*q*(1-q),k);
    }
  }
  function peaks(points,hue,lit){
    for(let a=1;a<points.length;a++){
      const [x,y]=points[a-1],[u,v]=points[a];
      for(let X=x;X<u;X++){
        const z=(X-x)/(u-x),height=y+(v-y)*z;
        const Y=round(height+sin(X*.71)+1.2*sin(X*.22)+rand(3)-1);
        box(X,Y,1,120-Y,hue);
        if(!lit)continue;
        const cold=max(0,52+sin(X*.15)*4-height+rand(5));
        const slope=v>y?1:.25;
        if(v>y)box(X,Y,1,1+(u-X)*.48,'#ffdcbd35');
        if(cold>0)box(X,Y,1,cold*slope,lit);
        if(cold>3&&X%6===0)box(X,Y+cold*slope+2,1,3,lit);
      }
    }
  }
  function heavens(){
    const x=[192,96,207,139,102,167,244,83][i]||167;
    const y=dark?31:40;
    wash(0,0,320,68,sky,edge);
    if(dark)for(let a=0;a<78;a++){
      const X=rand(320),Y=rand(48);
      if(a%8===1){
        box(X-1,Y,3,1,ivory+'a8');box(X,Y-1,1,3,ivory+'a8');
      }else dot(X,Y,'#fefeee99');
    }
    glow(x,y,54,dark?'#ffd28379':'#ffc667a3');
    disc(x,y,20,'#ffda8e44');disc(x,y,15,dark?'#ffedc8':'#fff9d4');
    if(dark){
      disc(x-4,y+6,4,'#ffca8b72',2);disc(x+8,y+1,3,'#ffce9d7a');
    }
    // Long fluted clouds pick up sunlight on their lower edges.
    for(let j=0;j<13;j++){
      const X=rand(376)-36,Y=rand(56),size=rand(9)+2;
      if(abs(X-x)<34&&Y<y)continue;
      for(let a=0;a<8;a++){
        const h=rand(size)+1;
        disc(X+a*6,Y-h,9,storm?'#233652a3':dark?'#655e9aaa':cloud+'b5',h);
      }
      box(X-15,Y,68,1,cloud);box(X+7,Y+3,52,1,edge+'b9');
      box(X-26,Y-3,19,1,cloud+'bb');
    }
    if(storm){
      const u=key===4?194:86;
      line(u+16,0,u,23,'#bcefff');line(u,23,u+8,23,'#bcefff');
      line(u+8,23,u-11,46,'#eafaff');glow(u,23,23,'#c4f4ff77');
    }else{
      const u=224-i*23;
      for(let j=0;j<4;j++){
        const X=u+j*9,Y=27+j%3*5+round(sin(t*.2+j));
        line(X-2,Y-1,X,Y,mid);line(X,Y,X+2,Y-1,mid);
      }
    }
    const shift=serial*47%108-54;
    const chain=[[-100,56],[-32,28],[12,50],[47,23],[64,41],[75,34],[127,66],[153,49],[172,58],[215,29],[230,40],[254,19],[295,56],[310,38],[344,52],[391,26]];
    peaks(chain.map(([X,Y])=>[X+shift,Y]),rock,snow);
    peaks([[-1,61],[38,44],[99,74],[113,68],[144,76],[167,68],[179,74],[241,46],[293,63],[323,43]],mid);
    wash(0,49,320,40,'#fbcf9e00','#fbd89946');
    for(let j=0;j<38;j++)box(rand(322),46+rand(31),10+rand(22),1,edge+'42');
    if(!dark){
      for(let q=0;q<4;q++){
        const u=x-20+q*11;
        for(let j=0;j<92;j++)box(u-j*.58,j,3+q,1,'#ffeeaa27');
      }
    }
    return x;
  }
  function pineTree(x,y,h,k=ink,lit=pine){
    box(x-1,y-h,2,h,k);
    for(let j=3;j<h*.91;j++){
      const w=round(j*.19*(.65+.4*sin(j*5/h*PI*2)))+1;
      box(x-w,y-h+j,w*2+1,1,k);
      if(x%3)box(x+w*.4,y-h+j,w*.7,1,lit);
    }
  }
  function wheel(x,y,r){
    for(const [a,k] of [[r+1,ink],[r,wood],[r-2,shadow]])disc(x,y,a,k);
    for(let j=0;j<10;j++){
      const a=j*PI/5+t*.061,u=x+cos(a)*(r-1),v=y+sin(a)*(r-1);
      line(x,y,u,v,wood);box(u-1,v,3,1,gold);
    }
    disc(x,y,3,ink);disc(x,y,2,honey);dot(x,y,ivory);
  }
  function roofs(x,y,w,h,tile,tall=false){
    box(x-w,y-h,w*2,h,bank);box(x-w,y-h,w,h,mid);
    const pitch=tall?h*.8:w*.85;
    for(let j=0;j<=pitch;j++){
      const r=round(j*(w+2)/pitch);
      box(x-r,y-h-pitch+j,2*r+1,1,bank);
      box(x-r,y-h-pitch+j,r+1,1,tile);
      if(j%4===1)dot(x-r,y-h-pitch+j,linen);
    }
    box(x-w-1,y-h,w*2+3,2,ink);
    for(let j=-w+2;j<w-2;j+=4){
      box(x+j,y-h+3,2,3,(j+x)%3?gold:ivory);
      if(h>9)box(x+j,y-4,2,2,j%3?honey:gold);
    }
    if(tall){box(x,y-h-pitch-5,1,7,bank);flare(x,y-h-pitch-5)}
  }
  function train(y){
    // Steam winds away from the moving engine.
    const X=20+((120+serial*41+t*2)%284);
    for(let j=0;j<11;j++){
      const a=X-j*4,b=y-11-round(3*sin(j*.52+t*.19)+j*.9);
      disc(a,b,3+(j>>1),'#ffedd995',2+round(j*.25));
    }
    for(let j=0;j<6;j++){
      const x=X-j*16;
      box(x-15,y-6,15,6,ink);box(x-14,y-5,13,3,j%2?ruby:jade);
      if(!j){
        box(x-4,y-10,2,6,ink);box(x-5,y-10,4,2,wood);
        flare(x,y-3,gold,6);
      }else{
        for(let k=2;k<13;k+=4)box(x-k,y-4,2,2,linen);
      }
    }
  }
  function ferry(x,y,cargo){
    disc(x,y+3,22,'#81dbe953',2);
    for(let j=0;j<3;j++)box(x-16-j*8,y+j*2,13+j*7,1,j===1?glint:ivory);
    for(let j=0;j<6;j++)box(x-18+j,y-2+j,38-j*2,1,j===1?wood:ink);
    box(x-12,y-10,16,9,wood);box(x-14,y-11,20,2,ink);box(x-13,y-12,18,1,honey);
    for(let j=-10;j<3;j+=4)box(x+j,y-8,3,4,linen);
    if(cargo)box(x+7,y-8,8,6,wood);
    box(x-9,y-16,3,5,ink);flare(x+14,y-3);
  }
  function valley(){
    const x=heavens();
    const shore=project==='return'?91:84;
    for(let j=0;j<137;j++){
      const u=rand(320),h=12+sin(u*.033+serial)*8+rand(6);
      pineTree(u,shore,round(h),bank,bank);
    }
    wash(0,shore,320,160-shore,water,'#112e50');
    for(let j=0;j<240;j++){
      const u=rand(320),y=shore+rand(160-shore);
      box(u,y,rand(14)+2,1,j%3?'#81e5ff47':'#18254d60');
    }
    for(let j=0;j<45;j++){
      const w=10+j*.25;
      box(x+rand(w*2)-w,shore+j*1.55,rand(17)+2,1,glint+'bc');
    }
    for(let j=0;j<32;j++){
      const X=j*10+rand(4);
      roofs(X,shore+2,rand(5)+5,rand(7)+6,j%4?plum:wood);
      box(X,shore+3,1,rand(7)+1,honey+'8e');
    }
    const belfry=serial%3===1?192:102;
    for(let j=-1;j<=1;j++)roofs(belfry+j*14,shore,6,j?13:19,sea,true);
    const mill=belfry===102?213:72;
    roofs(mill,shore+7,12,17,ruby);wheel(mill+11,shore,10);
    const bridge=shore+18;
    for(let a=-1;a<12;a++){
      const u=a*30+7;
      box(u,bridge,5,14,ink);box(u+3,bridge,2,14,bank);
      box(u-2,bridge+13,10,2,ink);
      for(let k=0;k<9;k++){
        const r=round(15-sqrt(170-(10-k)**2));
        box(u-r,bridge+k,r*2+5,1,ink);
        dot(u-r,bridge+k,mid);
      }
      box(u-4,bridge+16,13,1,glint+'94');
      box(u,bridge+18,6,4,ink+'68');
    }
    box(0,bridge-3,320,4,ink);box(0,bridge-3,320,1,honey);
    train(bridge-3);
    ferry(93+((t+serial*47)%124),bridge+27,project==='return');
  }

  function crate(x,y,s=12,urgent=false){
    box(x,y-s,s,s,ink);box(x+1,y-s+1,s-2,s-2,urgent?ruby:wood);
    if(urgent){
      box(x+s/2-1,y-s+2,3,s-4,ivory);box(x+2,y-s/2-1,s-4,3,ivory);
    }else{
      line(x+2,y-3,x+s-3,y-s+2,timber,2);line(x+2,y-s+2,x+s-3,y-3,gold);
      box(x+1,y-s+1,s-2,1,linen);box(x+1,y-2,s-2,1,timber);
    }
  }
  function person(x,y,who=0,d=1,gesture=false){
    // Watch cap, pilot goggles, braided surveyor or field hood.
    const [coat,shade,hair,skin]=[
      [sea,pine,timber,'#ffd798'],[red,ruby,plum,'#df895f'],
      [fern,pine,gold,'#ffbf86'],['#9880c8','#5e4a7c',shadow,'#b96e46']
    ][who];
    box(x-4,y-14,9,14,ink);box(x-5,y-2,11,2,ink);
    box(x-3,y-11,7,7,shade);box(x-2+d,y-12,5,7,coat);
    box(x-2,y-7,6,1,gold);
    box(x-5,y-18,11,7,ink);box(x-4,y-19,9,9,ink);
    box(x-4,y-17,9,6,hair);box(x-3+d,y-17,7,6,skin);
    box(x+2*d,y-16,1,2,ink);box(x+4*d,y-14,1,2,skin);
    box(x-4,y-11,9,2,who===1?aqua:honey);
    if(who===0){
      box(x-5,y-20,11,4,ink);box(x-5+d,y-19,11,2,sea);
      box(x-5+d,y-17,12,1,ink);box(x+d,y-19,2,2,gold);
    }else if(who===1){
      box(x-4,y-20,8,3,hair);box(x-5,y-19,11,3,ink);
      for(let j=0;j<2;j++)box(x+(j*5-2)*d-1,y-19,3,2,aqua);
    }else if(who===2){
      box(x-4,y-19,9,3,gold);disc(x-4*d,y-19,3,wood);
      box(x-5*d-1,y-18,3,8,honey);box(x-6*d,y-16,1,4,gold);
    }else{
      box(x-4,y-20,9,3,shade);box(x-3,y-20,7,1,coat);box(x-4*d-1,y-17,3,7,shade);
    }
    box(x-4*d-1,y-10,3,4,coat);box(x-4*d,y-6,2,2,skin);
    if(gesture){
      const a=y-12-round(sin(.34*t)*2);
      line(x+3*d,y-9,x+7*d,a,ink,3);
      line(x+3*d,y-9,x+7*d,a,coat,2);box(x+8*d,a-1,2,3,skin);
    }
  }
  function platform(x,y,w){
    for(let a=x+4;a<x+w;a+=17){
      box(a,y+2,6,42,ink);box(a+1,y+2,2,42,timber);
      line(a,y+21,a+16,y+5,ink,3);line(a+2,y+21,a+16,y+7,wood);
      box(a-1,y+9,8,3,plum);dot(a+1,y+10,gold);
    }
    board(x,y,w,7);
    box(x+1,y-1,w-1,1,linen);
  }
  function railing(x,y,w){
    for(let j=0;j<=w;j+=12){
      box(x+j-1,y-15,3,15,ink);box(x+j,y-12,1,9,wood);
      box(x+j-1,y-15,3,2,gold);
    }
    box(x,y-13,w,2,ink);box(x,y-13,w,1,wood);
  }
  function cliff(x,y,w){
    for(let j=x;j<x+w;j++){
      const v=y+rand(6)+round(3*sin(j*.37));
      box(j,v,1,160-v,ink);
      box(j,v,1,7+rand(5),pine);
      if(j%6===2)box(j,v+13,4,rand(17),bank);
      box(j,v,1,2+rand(4),fern);
    }
  }
  function headHouse(x,y,lit=true){
    box(x-18,y-34,36,37,ink);box(x-15,y-32,30,34,plum);
    for(let j=-1;j<=1;j++){
      const a=x+j*10;
      box(a-4,y-29,9,22,ink);
      for(let b=0;b<2;b++){
        box(a-3,y-27+b*10,7,8,lit?gold:jade);
        box(a-3,y-27+b*10,7,3,lit?ivory:aqua);
        box(a,y-27+b*10,1,8,wood);
      }
      box(a-5,y-8,2,7,wood);
    }
    for(let j=0;j<23;j++){
      box(x-j,y-57+j,1+j*2,1,ink);
      if(j>2){
        box(x-j+2,y-57+j,2*j-3,1,j%5?pine:jade);
        box(x-j+2,y-57+j,j-1,1,j%5?jade:sea);
      }
    }
    box(x-22,y-35,45,2,wood);box(x-22,y-35,45,1,gold);
    disc(x,y-40,5,ink);disc(x,y-40,4,gold);disc(x,y-40,3,ivory);
    line(x,y-40,x,y-42,ink);line(x,y-40,x+2,y-39,ink);
    box(x-1,y-67,2,11,ink);
    if(lit)flare(x,y-67,gold,12);
  }
  function hoist(x,y,d){
    box(x-4,y-54,8,54,ink);box(x-2,y-52,4,50,wood);
    line(x,y-54,x+d*39,y-37,ink,4);line(x,y-53,x+d*39,y-36,gold);
    line(x,y-31,x+d*39,y-37,ink,4);line(x,y-30,x+d*39,y-36,wood);
    line(x,y-32,x+d*12,y-46,timber,2);line(x+d*12,y-46,x+d*24,y-34,timber,2);
    cog(x+39*d,y-35,5,t*.08);flare(x,y-53);
    const u=x+39*d,v=y-10-round(progress*14);
    box(u,y-34,1,35+v-y,ink);crate(u-6,v+10);
    cog(x,y-10,10,-t*.08);
  }
  function car(x,y,cargo){
    for(const a of [-18,18]){
      line(x+a,y-30,x,y-46,ink,2);box(x+a,y-31,2,30,ink);
    }
    cog(x,y-44,5,t*(cargo?.09:-.09));
    box(x-21,y-31,43,4,ink);box(x-20,y-30,41,1,gold);
    box(x-16,y-27,34,24,cargo?'#46202c93':'#1535529e');
    if(cargo){
      crate(x-15,y-4,13);crate(x+4,y-4,11);
      if(key===2||key===-2)cog(x,y-14,9,.2);
      else if(key===3)crate(x-3,y-14,10);
    }else{
      person(x-7,y-3,0);person(x+7,y-3,key===-1?2:3,-1,step%2===1);
    }
    box(x-19,y-10,39,10,ink);box(x-17,y-9,35,6,cargo?ruby:jade);
    box(x-17,y-9,35,1,cargo?red:aqua);box(x-18,y-2,37,1,wood);
    for(const a of [-15,15])box(x+a,y-7,2,2,gold);
    flare(x,y-6,cargo?gold:mint);
    for(const a of [-17,17])box(x+a,y,3,3,ink);
  }
  function lift(){
    const l=key===-1?18:51,r=key===-1?182:257;
    const a=l+47,b=r-47;
    const top=16;
    const H=round(55*(liftHeight??progress)),left=141-H,right=86+H;
    // Two crossed braces to each wooden pier support the high pulley beam.
    for(const x of [l,r]){
      for(let y=top+5;y<159;y+=18){
        line(x-9,y,x+7,y+18,ink,3);line(x-8,y,x+8,y+18,wood);
        line(x+9,y,x-7,y+18,timber,2);
      }
      for(const d of [-9,9]){
        box(x+d-2,top,5,155,ink);box(x+d-1,top+2,2,154,timber);
        box(x+d+1,top,1,154,wood);
        for(let j=top+10;j<159;j+=18)box(x+d-2,j,5,2,ink);
      }
      box(x-13,top,27,5,ink);box(x-13,top,27,1,gold);flare(x,top-3,gold,11);
    }
    cable(l,top,r,top,8,ink);cable(l,top+2,r,top+2,8,wood);
    if(key!==-1){
      for(let j=0;j<8;j++){
        const x=l+17+j*21,y=top+4+j*(7-j)*.46;
        for(let k=0;k<7;k++)box(x+k,y,2,8-abs(3-k)*2,j%2?red:jade);
      }
    }
    if(key===1||key===4)headHouse(287,92);
    if(key===-1)headHouse(286,92);
    const wheelY=top+13;
    for(const [x,Y,d] of [[a,left,-1],[b,right,1]]){
      line(x+d*48,top+34,x+d*11,wheelY,ink,4);line(x+d*48,top+35,x+d*11,wheelY+1,wood);
      box(x-1,wheelY,2,Y-42-wheelY,ink);box(x+1,wheelY,1,Y-42-wheelY,gold);
      box(x-7,wheelY,1,Y-43-wheelY,ink);
      board(x-18,wheelY-2,36,4);
      cog(x,wheelY,10,d*t*.09);
    }
    box(a,wheelY-10,b-a,2,ink);box(a,wheelY-10,b-a,1,gold);
    for(const [x,h] of [[a+24,left],[b-24,right]]){
      for(let j=0;j<=6;j++){
        const level=141-round(j/6*55);
        const current=h===level;
        box(x-3,level-1,7,3,ink);box(x-2,level,5,1,current?mint:gold);
        if(current)flare(x,level,mint,7);
        if(phase==='lift'&&Number.isFinite(p.target)){
          const first=x===a+24,d=first?1:-1;
          if(j===(first?p.target:6-p.target)){
            const edge=x+d*5;
            box(edge-(first?0:14),level-1,15,4,ink);
            box(edge-(first?0:14),level-1,15,1,current?mint:gold);
            box(edge+d*13,level-9,2,10,ink);
            flare(edge+d*13,level-9,current?mint:gold,8);
          }
          if(first&&j===p.stop){
            box(x-7,level-1,3,3,ink);dot(x-6,level,red);
          }
        }
      }
    }
    car(a,left,false);car(b,right,true);
    if(key===-1){
      platform(203,140,117);
      person(252,139,2,-1,true);person(228,139,0,1);
      railing(217,140,94);
    }else{
      const x=key===2?30:287;

      if(key===2||key===-2)hoist(x,145,x<60?1:-1);
      if(key===3){
        for(const x of [27,284]){
          for(let j=0;j<8;j++){
            const y=83+j*7,w=j%2?1:4;
            disc(x,y,w,ink,5);disc(x,y,w-1,j===4?mint:gold,4);
            if(w>1)disc(x,y,w-2,shadow,3);
          }
        }
      }
    }
    platform(-2,144,a+27);platform(b-26,144,352-b);
    if(key!==-1)platform(-5,89,a-14);
    platform(b+22,89,315-b);
    if(key!==-1){
      person(68,143,1,1,true);person(242,143,0,-1,key===4);
      if(key===4){person(14,143,2);person(31,143,3);}
      if(key===-2){crate(248,144,15);crate(264,144);}
    }
    if(key===4)pennant(37,89,31);
    if(key===1){
      // The little bell sounds below the boarding floor.
      box(27,92,1,10,ink);disc(27,116,4,gold);disc(27,105,7,ink);
      box(20,106,15,8,ink);box(17,112,21,4,ink);
      disc(27,106,5,honey);box(22,106,11,8,honey);box(19,113,17,2,gold);
      box(24,104,2,7,linen);
      if(step||phase==='echo'){
        for(let i=0;i<2;i++)for(const d of [-1,1]){
          const x=27+d*(12+i*4);
          line(x-d*2,104-i*2,x,109,ivory);line(x,109,x-d*2,114+i*2,ivory);
        }
      }
    }
    if(key===-2){
      for(let j=0;j<9;j++)board(282+j*5,140-j*6,42,4);
      cog(291,118,9,t*.035);
    }
  }

  // Coordinates for the pennant, nacelle and rear rudder are relative to the
  // center of the envelope. A small craft still carries the crew's wheel crest.
  function airship(cx,cy,size=1,d=1,rig=false,medical=false){

    const X=a=>round(cx+d*a*size),Y=a=>round(cy+a*size);
    function rect(a,b,w,h,k){box(min(X(a),X(a+w)),Y(b),max(abs(X(a+w)-X(a)),1),max(1,Y(b+h)-Y(b)),k)}
    function stroke(a,b,c,e,k,w=1){line(X(a),Y(b),X(c),Y(e),k,w)}
    function spot(a,b,r,k,h=r){disc(X(a),Y(b),max(1,round(r*size)),k,max(1,round(h*size)))}
    // Teal tailplanes, hinged brass rudder and wind ribbons.
    for(let j=0;j<26;j++){
      const u=-82+j*.7;
      for(let s of [-1,1]){
        rect(u,s*(26-j),13+j*.5,1.6,ink);rect(u+2,s*(26-j),10+j*.5,1,sea);
        if(j>4)rect(u+4,s*(26-j),4,1,j%8?jade:gold);
      }
    }
    for(let a=-2;a<=2;a+=4){
      for(let j=0;j<24;j++)rect(-83-j,a+sin((j+t)*.3)*1.8,1,2,a<0?ruby:gold);
    }
    for(let j of [-48,-26,0,28,49]){
      stroke(j,13,j*.56,44,ink);
      stroke(j+1,13,j*.56+1,44,wood);
    }
    // Variegated sailcloth panels, dark shell, alternating warm and cool shadow.
    const r=round(65*size);
    for(let j=-r;j<=r;j++){
      const a=j/r,b=sqrt(1-a*a);
      const u=round(cx+d*j),m=round(cy),h=round(size*28*b);
      const palette=Math.floor((a+1)*9)%2?
        [ivory,'#ffd47b','#ff9d42','#d2653a','#9f4438','#6f3940']:
        ['#ffe9a5','#ffc75f','#ec823c','#bd4e38','#81373b','#4e3242'];
      box(u,m-h-1,1,2*h+3,ink);
      if(!rig||a<progress*1.65-.58||a<-.62||a>.8){
        const heights=[-1,-.76,-.47,-.08,.45,.72,1];
        for(let k=0;k<6;k++){
          const y1=round(h*heights[k]),y2=round(h*heights[k+1]);
          if(y2>y1)box(u,m+y1,1,y2-y1,palette[k]);
        }
      }else{
        box(u,m-h,1,2*h,pine);
        for(let b=-2;b<=2;b++)dot(u,m+round(h*b*.44),wood);
      }
    }
    for(const a of [-57,-45,-30,-14,0,14,30,45,57]){
      const h=round(28*sqrt(1-(a/65)**2));
      for(let j=-h;j<=h;j++){
        const u=a+a*.11*(1-(j/h)**2);
        rect(u,j,2,1,plum);rect(u+1,j,1,1,j<-6?wood:gold);
      }
    }
    rect(-65,-2,131,5,ink);rect(-65,-1,131,2,wood);rect(-65,-2,131,1,linen);
    rect(-65,2,132,1,honey);
    spot(0,0,14,ink);spot(0,0,12,gold);spot(0,0,10,pine);spot(0,0,8,sea);
    stroke(-6,2,0,-6,ivory,2);stroke(0,-6,6,2,ivory,2);
    rect(-6,3,13,2,ivory);rect(-2,5,5,2,ivory);
    spot(0,-5,2,ivory);flare(X(65),Y(0),gold,9);
    // The keel slopes up at both ends.
    for(let j=0;j<15;j++){
      const a=j*j*.044;
      rect(-32+a,42+j,71-a*2,1,ink);
      if(j>1&&j<13)rect(-30+a,42+j,67-a*2,1,j<7?wood:timber);
      if(j===5||j===11)rect(-32+a,42+j,71-a*2,1,j===5?linen:honey);
    }
    rect(-23,34,34,12,ink);rect(-24,33,36,2,wood);rect(-16,31,25,2,ink);
    for(let j=-21;j<9;j+=6){
      rect(j,36,4,7,j%3?linen:gold);rect(j,36,4,3,ivory);
      rect(j,39,4,1,wood);rect(j,44,4,1,aqua);
    }
    if(medical){
      rect(15,30,12,12,ruby);rect(16,30,10,1,red);
      rect(20,32,3,8,ivory);rect(17,35,9,2,ivory);
    }else{
      rect(14,35,19,1,ink);rect(14,37,19,1,wood);
      for(let a=14;a<35;a+=6)rect(a,35,1,9,ink);
    }
    for(const a of [-17,17]){
      rect(a,56,3,3,ink);rect(a-5,59,13,2,ink);rect(a-4,58,11,1,wood);
    }
    // Rotating screw, running lights and bridge pennant.
    const angle=t*.7,u=sin(angle)*4,v=cos(angle)*10;
    stroke(-39-u,47-v,-39+u,47+v,ink,3);stroke(-39-u,47-v,-39+u,47+v,gold);
    rect(-41,45,12,5,ink);spot(-38,47,3,honey);spot(-38,47,1,ivory);
    flare(X(36),Y(43),mint,10);
  }

  function rigging(x,y,h,d){
    for(let j=y;j-19>=y-h;j-=19){
      line(x,j,x+d*14,j-19,ink,3);line(x,j,x+d*14,j-19,wood);
      line(x+d*14,j,x,j-19,timber,2);
    }
    for(const a of [x,x+d*14]){
      box(a-2,y-h-8,5,h+8,ink);box(a,y-h-7,2,h+6,wood);
      for(let j=y-4;j>y-h;j-=17)box(a-2,j,5,2,plum);
    }
    box(x+(d===1?-5:-25),y-h-2,30,4,ink);
    box(x+(d===1?-5:-25),y-h-2,30,1,gold);
    flare(x,y-h-8,gold,10);
  }
  function crew(){
    const loft=key===1||key===2||key===-2;
    if(loft){
      rigging(22,144,115,1);rigging(298,144,115,-1);
      for(let j=0;j<2;j++)cable(22,25+j*5,298,25+j*5,13+j*4,ink);
      if(key===-2){
        cable(22,41,298,41,21,wood);cable(22,42,298,42,21,ink);
        for(let a=0;a<9;a++){
          const x=41+a*30,y=42+84*((x-22)/276)*(1-(x-22)/276);
          flare(x,y,gold,10);
        }
      }
      platform(0,144,320);railing(0,144,320);
      for(const x of [53,267]){
        box(x-5,123,10,21,ink);box(x-3,127,6,14,timber);cog(x,122,7,t*.035);
        cable(x,119,150+(x-160)*.47,105,4,timber);
      }
    }
    if(key===1){
      airship(160,59,1.15,1,progress<.9);
      hoist(28,140,1);
      for(const x of [197,223])box(x,133,3,11,timber);
      board(193,127,37,5);box(210,120,7,6,ink);box(211,122,5,3,aqua);
      person(102,143,1,1,true);person(125,143,0,-1);
    }else if(key===2){
      airship(185,55,1.07);pennant(86,141,42,jade);pennant(236,141,42);
      for(let j=0;j<2;j++){
        person(85+20*j,143,j);person(209-20*j,143,3-j,-1,j);
      }
      cog(149,135,8,t*.1);
    }else if(key===-2){
      for(const [x,y,r] of [[110,60,35],[55,82,14],[160,94,11]]){
        const bottom=y+r;
        cable(x,bottom,206,133,7,ink);
        for(let j=-r;j<=r;j++){
          const k=round((r-abs(j))*.58);
          box(x-k-1,y+j,k*2+3,1,ink);
          box(x-k,y+j,k,1,j>0?jade:gold);
          box(x+1,y+j,k,1,j>0?linen:red);
        }
        box(x,y-r,1,2*r,wood);box(x-.57*r,y,1.14*r,1,wood);
        for(let j=0;j<29;j++){
          const a=x-j*.61;
          box(a+sin((t+j)*.37)*3,bottom+j,2,2,j%7?red:linen);
        }
      }
      hoist(283,144,-1);pennant(193,143,49,jade);
      person(224,143,3,-1,true);person(195,143,1);crate(157,144,17);
    }else if(key===-1){
      // At the apprentice's bench the scale model hangs on two brass chains.
      platform(0,137,206);headHouse(42,137);rigging(22,137,110,1);
      cable(32,28,188,28,8,ink);box(184,26,6,111,ink);
      airship(116,49,.68);
      platform(46,111,74);wheel(74,102,8);cog(97,103,7,t*.1);
      person(173,136,1,-1,true);person(141,136,2);box(157,126,2,10,wood);
      pennant(185,77,52,jade);
    }else{
      const final=key===4;
      const x=final?201-progress*85:118+progress*72;
      airship(x,50+sin(t*.21)*2,final?.91:1.15,final?-1:1);
      if(final){
        platform(191,137,136);headHouse(294,136);pennant(244,137,52);
        person(210,136,0,-1,true);person(227,136,2,-1);
        flare(254,92,mint,10);
      }else{
        platform(-1,135,104);railing(1,135,98);rigging(8,135,100,1);
        person(77,134,1,1,true);person(56,134,0);
        pennant(37,134,38,jade);
        cliff(274,136,56);pineTree(294,151,73);
      }
    }
  }

  // High above Bellwater. Follow the familiar S bend past the mill and the
  // railway, which come together downstream under the three bell towers.
  function overhead(){
    heavens();
    const bend=key===-1?-1:1;
    const center=y=>180+bend*(59*sin(.048*y)+31*sin(.097*y));
    wash(0,68,320,92,mid,dark?'#21364c':'#35645a');
    for(let i=0;i<510;i++){
      const x=rand(320),y=rand(93)+68;
      box(x,y,rand(10)+3,rand(5)+1,[jade+'99',mid+'7e',fern+'73',bank+'99'][i%4]);
      dot(x,y,linen+'55');
    }
    for(let y=67;y<160;y++){
      const w=(y-56)*.51,x=center(y),r=round(w*(1+.17*sin(y*.07)));
      box(x-r-4,y,2*r+9,1,bank);box(x-r-2,y,2*r+5,1,dark?jade:fern);
      box(x-r,y,2*r,1,dark?'#297089':sea);
      box(x-r+1,y,3,1,aqua);
      const light=rand(r+3);
      box(x-light,y,rand(light+1)+1,1,y%5?aqua+'9c':ivory);
      if(y%7===0)box(x+r-11,y,10,1,ivory);
    }
    const home=bend===1?97:245,yard=bend===1?218:129;
    for(let j=0;j<58;j++){
      const X=rand(320),Y=rand(63)+78;
      if(abs(X-center(Y))>(Y-58)*.75)pineTree(X,Y,6+rand(11),bank,pine);
    }
    for(let j=0;j<60;j++){
      const Y=rand(49)+86,X=home-44+rand(82);
      if(abs(X-center(Y))>(Y-58)*.72)roofs(X,Y,2+rand(3),rand(4)+4,j%3?plum:ruby);
    }
    for(let j=-1;j<=1;j++)roofs(home+j*9,113,4,j?10:16,sea,true);
    for(let j=-1;j<=1;j++)roofs(yard+j*13,111+abs(j)*4,6,10,ruby);
    wheel(yard-11*bend,111,7);
    const y=120,x=round(center(y));
    for(let j=-3;j<=3;j++){
      const u=x+j*14;
      box(u,y,4,12,ink);box(u-1,y+12,6,2,ink);
      box(u-3,y+14,11,1,glint);
    }
    box(0,y,320,4,ink);box(0,y,320,1,wood);train(y);
    const f=round(center(149));
    ferry(f,145,key===-2);
    if(!dark){
      for(let a=0;a<8;a++)disc(3+a*7,69+rand(12),14,'#fff2d53b',7);
    }
  }
  function crag(x,y,w,snowy){
    for(let j=-w;j<=w;j++){
      const X=x+j,Y=y+round((j/w)**4*w*.6+sin(j*.5)*2);
      if(Y>=160)continue;
      box(X,Y,1,max(1,160-Y),ink);box(X,Y,1,rand(12)+3,pine);
      if(snowy)box(X,Y,1,rand(4)+1,snow);
      else box(X,Y,1,rand(5)+1,fern);
      if(j%6===0){
        box(X,Y+13,2,rand(24),bank);
        box(X-3,Y+21,3,rand(43),pine);
      }
    }
  }
  function spyglass(x,y,d){
    line(x,y-13,x-6,y,ink,2);line(x,y-13,x+6,y,ink,2);line(x,y-13,x,y,gold);
    line(x-9*d-2,y-11,x+12*d-2,y-20,ink,5);
    line(x-9*d-1,y-11,x+12*d-1,y-20,wood,3);
    for(let a=0;a<14;a+=6)line(x+(a-2)*d,y-12-.43*a,x+(a-6)*d,y-15-.43*a,gold,2);
    disc(x+13*d,y-18,5,ink);disc(x+13*d,y-18,4,sea);disc(x+13*d,y-19,2,aqua);
    flare(x+14*d,y-20,mint);
  }
  function watch(x,y,on){
    box(x-5,y-44,11,45,ink);box(x-3,y-43,7,43,wood);
    for(let j=0;j<4;j++)box(x-5,y-15-j*7,11,3,plum);
    box(x-10,y-53,21,19,ink);box(x-8,y-51,17,14,on?jade:plum);
    for(const j of [-1,0,1])box(x+j*6-1,y-48,4,9,on?mint:honey);
    for(let j=0;j<13;j++){
      box(x-j,y-65+j,j*2+1,1,ink);box(x-j+1,y-65+j,j,1,sea);
    }
    box(x-12,y-54,25,2,wood);box(x-12,y-54,25,1,gold);
    flare(x,y-44,on?mint:honey,14);
  }
  function route(){
    if(key===1||key===-2){
      crag(72,135,82,false);pineTree(18,149,113);pineTree(43,132,54);
      platform(43,130,98);
      person(90,129,2,1);spyglass(110,129,1);
      person(65,129,key===-2?3:0,1,true);
      if(key===-2){
        pennant(54,131,59);airship(222,38,.59);
      }else{
        crag(299,90,31,true);watch(301,93,progress>.67);
      }
      pineTree(305,161,key===1?53:101);
      for(let j=0;j<28;j++){
        const X=rand(105),Y=146+rand(14);
        dot(X,Y,fern);box(X+1,Y-2,2,2,j%3?honey:mint);
      }
    }else if(key===2||key===-1){
      airship(100+progress*36,35,key===2?.83:.61);
      if(key===-1){
        crag(27,130,46,false);watch(26,130,true);person(47,129,2);
        pennant(12,129,36);
      }else{
        crag(301,137,47,true);spyglass(278,137,-1);person(298,136,0,-1);
      }
    }else if(key===3){
      crag(282,116,66,true);pennant(277,114,63);
      platform(211,112,109);cog(248,102,9,t*.071);
      const u=104+65*progress;
      airship(u,42,.81);
      cable(u+21,84,248,101,10-progress*8,ink);
      cable(u+21,85,248,102,10-progress*8,gold);
      person(225,111,1,-1,true);pineTree(308,135,109);
      for(let j=0;j<9;j++){
        const x=(t*3+72*j)%344,y=23+27*(j%4);
        box(x,y,33,1,'#d4f4ffb5');box(x+5,y+4,16,1,ivory+'a0');
      }
    }else if(key===4||key===-3){
      crag(22,121,53,false);pineTree(21,124,92);pineTree(51,129,66);
      const shelter=key===-3;
      platform(169,135,156);headHouse(283,135,shelter||step>0);railing(254,135,60);
      person(241,134,3,-1,true);
      if(shelter){
        person(217,134,1);person(181,134,0);
        watch(308,133,progress>.3);
        disc(207,91,9,ink);disc(207,91,7,gold);disc(207,91,4,pine);
        cable(207,91,138,146,12,ink);
        box(192,102,11,6,red);box(192,102,11,1,gold);
        ferry(118+progress*25,146,false);
      }else{
        airship(98+progress*73,52,.93);
        hoist(177,136,1);crate(186,135,12);crate(197,135,13);
      }
    }else{
      // Lighting both approach beacons represents the journey back.
      crag(27,111,47,true);crag(287,130,58,false);
      watch(33,111,river||progress>.6);watch(292,128,!river||progress>.6);
      pennant(270,129,36,jade);airship(107+progress*91,river?57:35,.74);
      platform(200,137,71);person(216,136,0,-1,true);person(237,136,2,-1);
    }
  }
  function homebound(){
    if(key===1){
      platform(-3,133,179);headHouse(30,133);
      person(60,132,3,1,true);person(111,132,0,-1);
      crate(79,132,19,true);pennant(148,133,53);
      airship(202+progress*26,53,.93);
      crag(314,148,34,false);pineTree(303,150,59);
    }else if(key===2||key===-3){
      const local=key===2;
      platform(-4,131,134);railing(0,131,132);headHouse(23,131);
      watch(73,132,progress>.3);
      platform(203,145,120);person(220,144,0,-1,true);
      person(106,130,3,1,progress>.4);
      if(local){
        hoist(286,144,-1);crate(264,145,13,true);
        airship(184,45,.78);
      }else{
        headHouse(291,145);pennant(240,145,46,jade);
        person(256,144,1,-1,true);
        cable(73,72,292,76,28,ink);
        for(let j=0;j<9;j++){
          const u=j/8;
          flare(73+219*u,72+4*u+112*u*(1-u),progress>u?mint:honey,7);
        }
      }
    }else if(key===3){
      crag(296,96,38,true);watch(298,96,progress>.7);
      crag(18,127,63,false);pennant(41,124,47,jade);
      airship(118+progress*67,river?60:39,1.11,1,false,true);
      pineTree(10,141,111);
      if(river)ferry(261,142,true);
    }else if(key===4||key===-1){
      const x=103+83*progress,y=44+15*progress;
      const sidePost=key===-1;
      crag(296,127,122,true);platform(164,128,157);
      watch(295,127,progress>.55);
      person(176+round(progress*22),127,2,-1,true);person(268,127,1,-1);
      if(sidePost){
        rigging(320,128,94,-1);hoist(212,129,1);
        crate(235,127,15,true);
      }else{
        pennant(207,127,39);cog(242,117,9,t*.16);
      }
      airship(x,y,.85,1,false,!sidePost);
      cable(x+25,y+39,sidePost?216:242,117,13-progress*11,ink);
      cable(x+25,y+40,sidePost?216:242,118,13-progress*11,gold);
      cable(x-17,y+42,42,111,11-progress*10,ink);
      cable(x-17,y+43,42,112,11-progress*10,aqua);
      platform(-2,145,60);pennant(42,145,42,jade);
      person(21,144,0,1,true);
    }else if(key===-2){
      airship(235-progress*43,43,.7,-1);
      crag(22,147,38,false);pineTree(17,152,98);
      platform(26,145,84);person(65,144,0);person(86,144,2,-1);
      crate(39,144,14);crate(45,130,12);pennant(99,144,56,jade);
    }else{
      // Dawn return. The bell towers pick up an answering series of lights.
      const u=237-progress*114,v=35+progress*22;
      airship(u,v,.9,-1);
      platform(-2,137,163);headHouse(24,137);pennant(65,136,39,jade);
      person(88,136,2,1,true);person(109,136,1);person(132,136,0,1,true);
      crag(309,141,59,false);pineTree(289,133,91);pineTree(314,153,123);
      cable(62,128,157,128,5,ink);
      for(let j=0;j<7;j++)flare(62+j*15,128+(j*(6-j))*.56,j/7<progress?mint:gold,7);
      if(progress>.6)for(let j=0;j<36;j++){
        const X=rand(280)+8,Y=rand(57)+39;
        box(X,Y,2,3,[gold,red,mint,linen][j%4]);
      }
    }
  }

  function sentry(x,y){
    // The broken cable and two fan-like stabilizers ride the same guide line.
    for(const d of [-1,1]){
      for(let j=0;j<4;j++){
        const u=x+d*(35-j*4),v=y-7+j*6+round(1.5*sin(t*.38));
        line(x+d*9,y-7+j*4,u,v,ink,5);
        line(x+d*9,y-7+j*4,u,v,j%2?wood:sea,3);
        line(x+d*11,y-6+j*4,u,v+1,j%2?honey:aqua);
      }
      cog(x+d*12,y+3,6,t*.13);
    }
    disc(x,y-2,15,ink,11);disc(x,y-3,13,plum,10);
    disc(x,y-5,12,wood,8);disc(x,y-8,9,gold,4);
    box(x-12,y-6,25,9,ink);box(x-10,y-4,21,5,ruby);
    disc(x,y-1,6,ink);flare(x,y-1,red,16);
    for(let a=0;a<8;a++){
      const u=x+round(a*sin((t+a)*.35));
      disc(u,y+11+a*4,a%2?1:3,ink,3);dot(u+1,y+10+a*4,gold);
    }
    const u=x+round(7*sin((t+7)*.35));
    line(u,y+41,u+5,y+48,ink,3);line(u,y+41,u+5,y+48,gold);
    box(u-1,y+48,9,2,ink);box(u-2,y+46,3,3,ink);
    flare(u+3,y+46,honey);
  }
  function crossing(){
    const high=project==='route'&&key!==4;
    const x=j=>64+j*48,y=j=>109+round(20*(1-((j-2)/2)**2));
    const traveler=p.cliff??0,hp=p.sentry??p.hp??3,intent=p.intent||0;
    if(project==='lift'){
      rigging(5,127,97,1);rigging(309,142,103,-1);
      cable(14,35,299,30,8,ink);car(260,103,true);
    }else if(project==='return'||project==='crew'){
      airship(87,35,.53,1,false,project==='return');
    }else if(high){
      pineTree(22,119,90);pineTree(301,96,69);
    }else{
      roofs(281,101,18,23,red);
    }
    crag(12,114,62,high);crag(310,112,61,high);
    platform(-2,110,78);platform(244,110,76);
    pennant(34,109,45,red);pennant(281,109,46,jade);
    // Five secure footholds and a bridge of loose hanging boards.
    for(let side=0;side<=1;side++){
      cable(64,109-21*side,256,109-21*side,20,ink);
      cable(64,111-21*side,256,111-21*side,20,wood);
    }
    for(let j=0;j<17;j++){
      const u=x(j/4),v=y(j/4);
      board(u-5,v,11,4);
      if(j%4===0){
        box(u-2,v-21,4,23,ink);box(u-1,v-20,1,20,wood);
        flare(u,v+4,j/4<=traveler?mint:gold,7);
      }
    }
    person(x(traveler)-5,y(traveler)-1,2,1,true);
    if(project==='return')crate(x(traveler)+2,y(traveler),10,true);
    else person(x(traveler)+7,y(traveler)-1,1);
    // The changing angle of the cable telegraphs a pull, gust, windup or dive.
    if(hp>0){
      const u=x(traveler)+(traveler<2?1:-1)*[45,62,49,21][intent];
      const v=y(traveler)-[84,89,96,73][intent];
      if(intent===0){
        line(u,v+42,x(traveler)+16,y(traveler),ink,2);
        line(u,v+42,x(traveler)+16,y(traveler),gold);
      }else if(intent===1){
        for(let j=0;j<5;j++)box(u-j*11,v+j*8,50,1,ivory+'ca');
      }else if(intent===3)glow(u,v,23,'#ff775580');
      sentry(u,v);
      for(let j=0;j<hp;j++)flare(u+(j-(hp-1)/2)*8,v-18,red,6);
    }
    box(10,123,35,18,ink);box(11,124,33,16,pine);
    for(let j=0;j<3;j++){
      const u=17+j*10;
      disc(u,132,4,j<(p.line??3)?mint:shadow,6);disc(u,132,2,pine,4);
    }
  }
  function trim(){
    // The plumb bob always hangs vertically. The beam and its loads show the tilt.
    const v=p.pitch??0,h=round((project==='crew'?3:2)*v),cx=162;
    const floor=x=>round(126+(x-cx)*h/84);
    platform(-2,148,325);
    if(project==='crew'){
      airship(164,30,.85,1,key===1&&step<2);
    }else if(project==='return')airship(159,36,.72,1,false,true);
    else{
      rigging(10,149,131,1);rigging(290,149,131,1);
      cable(12,18,290,18,7,ink);
      for(const x of [87,236])cog(x,24,9,t*.07);
    }
    for(const x of [77,247]){
      box(x,project==='lift'?24:0,2,floor(x)-(project==='lift'?24:0),ink);
      box(x,project==='lift'?24:0,1,floor(x)-(project==='lift'?24:0),wood);
      flare(x,floor(x)-4,gold);
    }
    for(let x=68;x<256;x++){
      box(x,floor(x),1,9,ink);box(x,floor(x)+1,1,4,wood);dot(x,floor(x)+1,gold);
    }
    const u=round(v*10);
    board(cx-30,137,60,5);
    for(let j=-3;j<=3;j++)box(cx+j*10,138,1,4,j===0?mint:ink);
    line(cx+u,118,cx+u,138,ink,2);line(cx+u,118,cx+u,138,gold);
    disc(cx+u,138,4,ink);disc(cx+u,138,2,v===0?mint:gold);
    person(44,147,1,1,true);person(277,147,3,-1);
    if(project==='crew'&&key===1){
      for(const x of [92,123])box(x,floor(x)-13,4,14,timber);
      line(89,floor(89)-15,129,floor(129)-15,ink,5);
      line(89,floor(89)-15,129,floor(129)-15,wood,3);
      box(105,floor(105)-22,7,6,ink);box(106,floor(105)-21,5,4,aqua);
    }else{
      crate(91,floor(99),17,project==='return');crate(106,floor(113),13);
    }
    crate(201,floor(211),20);crate(222,floor(228),12);
    if(v>0)crate(204,floor(211)-20,14);
    if(v<0){
      const h=key===1&&project==='crew'?34:17;
      crate(95,floor(97)-h,11);
    }
    if(phase==='solo'||phase==='lesson'){
      person(138,floor(138)-2,0,1,true);person(177,floor(177)-2,1,-1,phase==='lesson');
    }
  }
  function flight(){
    const outbound=project!=='return'||key!==5;
    const x=outbound?111+progress*70:210-progress*70;
    if(project==='route'||project==='return'){
      crag(297,129,55,!river);
      watch(285,122,progress>.6);pennant(255,128,40,jade);
      if(river)ferry(76,146,project==='return');
    }else{
      rigging(308,146,102,-1);
      platform(263,145,62);person(280,144,0,-1,true);
      if(key===-2){
        for(const [u,v] of [[50,52],[29,63]]){
          for(let j=-12;j<=12;j++)box(u-7+abs(j)*.55,v+j,15-abs(j)*1.1,1,j<0?gold:jade);
          cable(u,v+11,22,148,7,ink);
        }
      }
    }
    const h=p.altitude??3;
    if(p.band){
      const [lo,hi]=p.band;
      box(229,72-hi*6,3,(hi-lo)*6+7,ink);
      box(230,73-hi*6,1,(hi-lo)*6+5,mint);
    }
    for(let j=0;j<7;j++){
      const y=75-6*j;
      box(234,y-1,10,3,ink);box(235,y,j===h?8:4,1,j===h?mint:gold);
      if(j===h)flare(239,y,mint);
    }
    airship(x,75-h*6,.94,outbound?1:-1,false,project==='return'&&key<=3&&key>0);
    for(let j=0;j<5;j++){
      const X=(serial*3+t*2+j*53)%312,Y=12+j*24;
      line(X,Y,X+17,Y-(p.gust||0)*4,'#ffebbe9e');line(X+12,Y+3,X+30,Y+3-(p.gust||0)*4,'#bedaff7f');
    }
  }
  function fronts(){
    const g=p.ground??0,a=p.air??0,goal=storm?4:3;
    const x=80+round(a*22),y=33+round(a*7);
    const dock=210+round(g*6);
    platform(182,139,138);watch(288,138,g>=goal);
    if(key===5||key===-3){
      ferry(147,148,false);pennant(281,141,39,jade);
    }else{
      crag(17,91,37,true);watch(18,96,a>=goal);
    }
    for(let j=0;j<goal;j++){
      // The tower and ground party acknowledge one another with paired lights.
      box(25+j*13,137,9,10,ink);box(25+j*13,144,9,2,wood);
      flare(29+j*13,141,j<g?mint:wood,7);
      box(25+j*13,118,9,10,ink);box(25+j*13,125,9,2,wood);
      flare(29+j*13,122,j<a?gold:wood,7);
    }
    box(19,147,64,4,ink);box(19,128,64,4,ink);
    if(p.threat)flare(74,p.threat==='ground'?141:122,red,8);
    for(const u of [19,79])box(u,114,4,46,ink);
    cog(263,129,9,t*.1);person(dock,138,1,-1,true);person(190,138,2,-1);
    airship(x,y,.83,key===-1?-1:1);
    cable(x-9,y+43,dock-5,125,13-3*g,ink);
    cable(x-9,y+44,dock-5,126,13-3*g,gold);
    cable(x+17,y+42,262,128,17-3*a,ink);
    cable(x+17,y+43,262,129,17-3*a,linen);
    const v=round((y+42+128)/2+17-3*a);
    crate((x+17+262)/2-7,v+10,13,key===4);
  }
  function clutch(){
    // The handles are in the same order as the four teeth in the controls.
    platform(-1,141,322);rigging(20,141,110,1);rigging(301,141,110,-1);
    board(65,81,195,40);board(60,66,205,9);
    for(let j=0;j<4;j++){
      const x=91+j*46,y=99,k=p.mask&(1<<j)?red:mint;
      line(x,y,x,y-43,ink,4);line(x+1,y,x+1,y-43,gold);
      cog(x,y,19,j%2?.2:0);
      disc(x+1,y-44,9,ink);disc(x+1,y-44,6,k);flare(x,y-46,k);
      if(k===red){
        line(x-4,y-4,x+4,y+4,ink,3);line(x-4,y+4,x+4,y-4,ink,3);
        line(x-3,y-3,x+4,y+4,linen);line(x-3,y+4,x+4,y-3,linen);
      }else{
        line(x-5,y,x-1,y+4,ink,3);line(x-1,y+4,x+5,y-5,ink,3);
        line(x-4,y,x,y+4,mint);line(x,y+4,x+6,y-5,mint);
      }
      if(j!==3){
        cable(x+1,55,x+47,55,7,ink);cable(x+1,56,x+47,56,7,gold);
      }
    }
    cable(91,51,230,51,-30,ink);cable(91,50,230,50,-30,gold);
    person(48,141,1,1,true);person(272,141,2,-1);
  }
  function compass(){
    // Red end of the surveying needle sits inside the fixed brass sight.
    // Green marks the requested bearing. The paper chart remains visible.
    const x=74,y=91,need=p.target??0,current=p.needle??0;
    platform(0,142,157);rigging(7,141,104,1);
    board(41,117,71,18);
    disc(x,y,46,ink);disc(x,y,43,gold);disc(x,y,41,timber);
    disc(x,y,39,ink);disc(x,y,36,pine);disc(x,y,31,sea);
    for(let j=0;j<32;j++){
      const a=j*Math.PI/16,r=j%4?34:29;
      line(x+r*cos(a),y+r*sin(a),x+36*cos(a),y+36*sin(a),j%4?linen:ivory);
    }
    for(let j=0;j<4;j++){
      const a=(j-1)*PI/2,u=round(cos(a)),v=round(sin(a));
      const target=j===need,needle=j===current;
      if(target){
        disc(x+u*42,y+v*42,6,ink);
        disc(x+u*42,y+v*42,4,mint);
        flare(x+u*42,y+v*42,mint,12);
      }
      const size=needle?29:21;
      for(let n=0;n<size;n++){
        const w=round(6*(size-n)/size),cx=x+n*u,cy=y+n*v;
        line(cx+w*v,cy-w*u,cx-w*v,cy+w*u,ink);
        if(w>1)line(cx+(w-1)*v,cy-(w-1)*u,cx-(w-1)*v,cy+(w-1)*u,needle?red:ivory);
      }
    }
    disc(x,y,5,ink);disc(x,y,3,gold);dot(x,y,ivory);
    person(135,141,2,-1,true);spyglass(153,141,1);
    if(key!==1)airship(224,34,.61);
    else{
      crag(300,135,57,false);
      watch(286,137,current===need);
    }
  }
  function answer(){
    // The brass pins record exactly the bells already sounded.
    const tones=p.played||[];
    platform(69,147,190);
    for(const x of [80,236])rigging(x,148,86,x===80?1:-1);
    for(let j=0;j<3;j++){
      const x=113+j*45,w=16-j*3,y=85-j*7;
      const last=tones.at(-1)===j;
      box(x-1,48,3,y-48,ink);box(x,49,1,y-50,gold);
      disc(x,y+w+4,4,wood);disc(x,y,1+w,ink);disc(x,y,w-1,wood);
      for(let k=-w+2;k<=w;k++){
        const v=y+k,r=w-1-round(max(0,-k)**2/(2*w));
        box(x-r,v,2*r+1,1,ink);box(x-r+2,v,2*r-3,1,wood);
        box(x-r+3,v,r-2,1,gold);
      }
      board(x-w-2,y+w-2,2*w+5,4);
      if(last)flare(x,y+w+4,gold,19);
    }
    board(69,46,179,7);
    board(112,112,97,31);
    for(let j=0;j<4;j++){
      const x=125+j*22;
      for(let k=0;k<3;k++){
        const y=136-k*9;
        box(x-6,y-4,14,7,ink);
        if(tones[j]===k){box(x-5,y-3,12,5,jade);flare(x,y,mint);}
        else box(x-3,y-2,7,3,plum);
      }
    }
    person(99,146,0,1,true);person(218,146,1,-1);
  }
  if((project==='route'&&(key===2||key===-1||key===5))||(project==='return'&&(key===3||key===-2)))overhead();
  else valley();
  if(phase==='bearing')compass();
  else if(phase==='echo'&&Array.isArray(p.played))answer();
  else if(phase==='crossing')crossing();
  else if(phase==='trim'||phase==='solo'||phase==='lesson')trim();
  else if(phase==='splice'&&Number.isFinite(p.mask))clutch();
  else if(phase==='fly')flight();
  else if(phase==='fronts')fronts();
  else if(phase==='lift'||project==='lift')lift();
  else if(project==='crew')crew();
  else if(project==='route')route();
  else homebound();
  if(storm){
    for(let j=0;j<226;j++){
      const x=(rand(320)+320-(t%160)*2)%320,y=(rand(160)+t*3)%160;
      line(x,y,x-2,y+4,j%4?'#98dcff65':'#dffaff95');
    }
  }
}
