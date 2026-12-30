import {orderBook,plannedReserves} from './works-orders.js?v=43';
import {wave,cellars} from './works-flood.js?v=46';
// Canal-side factory, brass training desk and overnight dispatch board.
// The miniature streets share a grid with the town planner and surveyor.
import {range,row,loc,distance} from './works-common.js?v=43';
import {lot,at,valid,works,names,households,pleased,heatCost,clearLanes,ready} from './works-yard.js?v=46';
import {lessons,tiles,levers,gauges,exits} from './works-apprentice.js?v=46';
import {crew,posts,weather,nights,resolve,workload,policy} from './works-shift.js?v=47';

const ink='#101d30',navy='#1a3040',slate='#324c59',iron='#67838c',silver='#b2cbc3';
const brown='#57303a',red='#d26544',rose='#ff9870',brass='#c67b43',gold='#ffbc63',pale='#ffe399',white='#fff8d9';
const spruce='#124c52',jade='#197467',aqua='#57c3a5',mint='#9ff8d2',grass='#629653',leaf='#bdd56f',coal='#322137';
const {sin,cos,round,min,max,sqrt,floor,ceil,abs,PI}=Math;
const stores=new WeakMap();
function render(canvas){
  let c=canvas.getContext('2d'),g=c,t=0,seed=2162;
  const rnd=n=>floor(n*(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(round(x),round(y),round(w),round(h))};
  const edge=(x,y,w,h,k,r=1)=>{
    rect(x,y,w,r,k);rect(x,y,r,h,k);rect(x+w-r,y,r,h,k);rect(x,y+h-r,w,r,k);
  };
  function line(x,y,u,v,k,w=1){
    const n=max(1,ceil(abs(x-u)),ceil(abs(y-v)));
    for(let j=0;j<=n;j++)rect(x+(u-x)*j/n,y+(v-y)*j/n,w,w,k);
  }
  function oval(x,y,r,h,k){
    for(let j=-h;j<=h;j++){
      const w=round(r*sqrt(1-(j/h)**2));
      rect(x-w,y+j,w*2+1,1,k);
    }
  }
  const disk=(x,y,r,k)=>oval(x,y,r,r,k);
  function wash(x,y,w,h,...colors){
    const grad=g.createLinearGradient(x,y,x,y+h);
    colors.forEach((k,i)=>grad.addColorStop(i/(colors.length-1),k));rect(x,y,w,h,grad);
  }
  function light(x,y,r,k){
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,k+'aa');grad.addColorStop(1,k+'00');
    rect(x-r,y-r,r*2,r*2,grad);
  }
  function txt(x,y,str,size=12,k=white,align='center',w=375){
    g.fillStyle=k;g.font='bold '+size+'px sans-serif';g.textAlign=align;g.textBaseline='middle';
    g.fillText(str,x,y,w);
  }
  function panel(x,y,w,h,k=navy,d=brass){
    rect(x,y,w,h,ink);edge(x+1,y+1,w-2,h-2,d);
    rect(x+3,y+3,w-6,h-6,k);rect(x+1,y+1,w-2,1,d===brass?gold:d);
  }
  function bolt(x,y){
    disk(x,y,2,ink);rect(x-1,y-1,3,3,brass);rect(x-1,y-1,2,1,pale);
  }
  function sparkle(x,y){
    const w=round(4+sin(t*3)*2);
    light(x,y,11,gold);rect(x-w,y,w*2+1,1,white);rect(x,y-w,1,w*2+1,white);
  }
  function ring(x,y,r,a){
    for(let i=0;i<10;i++){
      const u=x+cos(a+i*PI/5)*r,v=y+sin(a+i*PI/5)*r;
      rect(u-3,v-3,7,7,ink);rect(u-2,v-2,5,5,brass);rect(u-2,v-2,5,1,gold);
    }
    for(const [j,k] of [[0,ink],[1,brass],[2,gold],[4,brown],[5,navy]])disk(x,y,r-j,k);
    for(let i=0;i<6;i++){
      const b=a+i*PI/3;
      line(x-1,y-1,x-1+cos(b)*(r-3),y-1+sin(b)*(r-3),brass,3);
      line(x,y,x+cos(b)*(r-3),y+sin(b)*(r-3),pale);
    }
    disk(x,y,5,brown);disk(x,y,4,gold);bolt(x,y);
  }
  function smoke(x,y,n,hot=false){
    for(let i=0;i<n;i++){
      const w=(t*.31+i/n)%1;
      disk(x+sin(w*4+2)*5+18*w,y-w*43,round(2+5*w),hot?'#ffce8861':'#cee4dc58');
    }
  }
  function cottage(x,y,w,h,hue,night){
    rect(x,y-h,w,h,ink);rect(x+1,y-h,w-2,h-2,night?slate:brass);
    rect(x+1,y-h,w*.58,h-2,night?'#465264':'#ecae68');
    rect(x+w-8,y-h-10,4,10,brown);
    const aw=round(w/2);
    for(let j=0;j<aw+2;j++){
      rect(x+aw-j,y-h-aw+j,2*j+2,2,ink);rect(x+aw-j+1,y-h-aw+j,2*j,1,hue);
      rect(x+aw-j+1,y-h-aw+j,j,1,night?spruce:jade);
      rect(x+aw-j,y-h-aw+j,1,1,night?iron:pale);
    }
    for(let k=4;k<w-5;k+=8){
      rect(x+k,y-h+5,5,7,brown);rect(x+k+1,y-h+6,3,5,night?gold:white);
      rect(x+k+1,y-h+8,3,1,brown);
    }
    rect(x+w-8,y-10,5,10,brown);
  }
  function tree(x,y,r,night){
    rect(x-1,y-r-2,4,r+5,brown);
    for(let i=0;i<5;i++){
      const u=x+sin(i*3)*r*.7,v=y-r-4+cos(i*5)*r;
      disk(u,v,r,ink);disk(u,v-1,r-1,spruce);disk(u-1,v-2,r-3,night?jade:grass);
      rect(u-2,v-5,4,1,night?aqua:leaf);
    }
  }
  function town(night){
    const buf=document.createElement('canvas');buf.width=384;buf.height=180;g=buf.getContext('2d');
    wash(0,0,384,113,...(night?['#111637','#21446a','#73536c','#fa9063']:['#4690a4','#f6ae74','#ffe080','#ffe9b5']));
    if(night)for(let j=0;j<73;j++)rect(rnd(384),rnd(62),1,1,silver);
    disk(256,36,16,night?white:'#fff6b4');
    light(256,36,34,night?'#a4e3f9':gold);
    for(let i=0;i<2;i++)for(let x=0;x<384;x++){
      const y=round(41+i*10+13*sin(x/27+i*3)+7*sin(x/17)+rnd(3));
      rect(x,y,1,84,night?['#434566','#253e59'][i]:['#ce8475','#7b696a'][i]);
    }
    for(let i=0;i<45;i++)cottage(i*9-6,92,9+rnd(10),17+rnd(12),night?navy:red,night);
    wash(0,87,384,55,night?'#0f4052':jade,night?'#365b6f':aqua,navy);
    for(let j=0;j<165;j++)rect(rnd(384),89+rnd(41),2+rnd(9),1,night?iron:silver);
    for(let i=0;i<6;i++){
      const x=i*63;
      for(let j=0;j<64;j++){
        const h=round(27-sqrt(max(0,27*27-(j-31)**2))*.8);
        rect(x+j,78,1,h,ink);rect(x+j,77,1,h-2,brown);rect(x+j,75+h,1,1,brass);
      }
      rect(x,74,64,4,ink);rect(x,74,64,1,gold);
      for(let j=0;j<8;j++)rect(x+j*8,70,1,5,ink);
      rect(x,70,64,1,slate);
    }
    for(let i=0;i<8;i++)tree(20+i*51,129,11+rnd(5),night);
    for(const [x,w,h] of [[7,48,38],[56,38,57],[91,41,42],[263,50,53],[309,40,44],[342,44,39]]){
      cottage(x,135,w,h,night?spruce:red,night);
      for(let j=0;j<3;j++)rect(x+2,135-h+15+j*10,w-4,1,brown);
    }
    for(const x of [36,99,293]){
      rect(x-5,29,14,71,ink);rect(x-4,28,12,70,brown);rect(x-3,29,5,66,night?slate:red);
      for(let y=30;y<94;y+=6)rect(x-4,y,11,1,night?iron:brass);
      for(const y of [29,50,68]){
        rect(x-7,y,18,4,ink);rect(x-6,y,16,1,gold);
      }
      rect(x-7,24,18,4,ink);rect(x-6,24,16,2,brass);
    }
    for(let j=0;j<6;j++){
      const y=125+j*10;
      rect(0,y,384,10,ink);
      for(let i=-1;i<19;i++){
        const x=i*23+(j%2?12:0);
        rect(x,y,22,9,night?['#353341','#3b3f4c','#3a3744'][rnd(3)]:['#ac6952','#995444','#835546'][rnd(3)]);
        rect(x+1,y,21,1,night?iron:brass);
      }
    }
    for(const x of [137,243]){
      rect(x,67,3,63,ink);rect(x,68,1,60,brass);
      rect(x-4,61,11,15,ink);rect(x-3,63,9,10,gold);rect(x-1,63,4,9,white);light(x,67,22,gold);
    }
    rect(0,117,384,6,ink);rect(0,117,384,2,brass);
    for(let i=0;i<18;i++){rect(i*24,119,3,9,ink);bolt(i*24+1,120)}
    g=c;return buf;
  }
  const day=town(false),nightTown=town(true);
  function person(x,y,i,small=false){
    const suit=['#27aaa3','#d96942','#d59743','#de7e5f'][i],hair=['#365169','#b69983','#6e363c','#82352a'][i];
    const k=small?1:2;
    g.save();g.translate(round(x),round(y));g.scale(k,k);
    if(i===1||i===2)g.scale(-1,1);
    const u=round(sin(t*2+i));
    oval(0,0,10,2,'#110e2e88');
    for(const a of [-5,1]){
      rect(a,-8,5,8,ink);rect(a+1,-3,4,2,brown);rect(a+1,-4,4,1,brass);
    }
    rect(-7,-21+u,15,14,ink);rect(-6,-20+u,13,11,suit);
    rect(-3,-17+u,8,9,brown);rect(-3,-17+u,3,8,brass);
    rect(-6,-11,12,2,coal);rect(0,-11,3,2,gold);
    for(const a of [-8,6]){rect(a,-18+u,4,7,suit);rect(a,-13+u,4,3,rose)}
    disk(0,-24+u,9,ink);disk(0,-25+u,8,hair);
    rect(-2,-26+u,10,9,rose);rect(-1,-26+u,8,7,'#ffc888');rect(-1,-26+u,4,2,hair);
    if(i===1){rect(-4,-20+u,11,5,hair);rect(-1,-17+u,7,4,hair);rect(-3,-18+u,4,2,silver)}
    for(const a of [1,6])rect(a,-23+u,2,3,ink);
    if(i===2||i===3){disk(-6,-31+u,5,ink);disk(-6,-32+u,4,hair);rect(-8,-28+u,5,2,suit)}
    rect(-8,-29+u,16,3,brown);rect(-7,-29+u,15,1,gold);
    for(const a of [0,6]){
      disk(a,-28+u,4,ink);disk(a,-28+u,3,gold);disk(a,-28+u,2,spruce);rect(a-1,-29+u,2,1,mint);
    }
    g.restore();
  }
  function street(s,night=false){
    g.drawImage(night?nightTown:day,0,0);
    for(const x of [36,99,293])smoke(x,24,7);
    const start=(t*27)%460-83;
    for(let j=0;j<3;j++){
      const x=start+j*24;
      rect(x,61,24,11,ink);rect(x+1,62,21,7,red);rect(x+1,62,21,1,gold);
      for(let i=0;i<3;i++)rect(x+i*7+2,64,4,3,pale);
      disk(x+5,71,2,ink);disk(x+17,71,2,ink);
    }
    for(let i=0;i<18;i++){
      const u=(i*43+t*4)%380,v=92+i*11%19;
      rect(u,v,5,1,i%2?silver:gold);
    }
    for(const x of [138,244])light(x,67,14+3*sin(t*3),gold);
    if(s.id==='yard'&&s.phase==='resident'){
      person(158,155,0);person(226,156,s.pos===5?2:1);
    }else{
      person(153,151,0);person(231,151,1);person(193,160,2);
    }
    ring(42,122,24,t*.48);ring(80,109,13,-t*.9);
    ring(328,112,25,-t*.55);
    for(const x of [0,310]){panel(x-4,145,82,39,brown);for(let i=0;i<7;i++)bolt(x+8+i*10,155)}
  }
  function plant(x,y,id){
    if(id==='garden'){
      rect(x-21,y-1,42,12,brown);
      for(let i=0;i<4;i++)tree(x-14+i*10,y+5,6,false);
      return;
    }
    if(id==='lamp'){
      rect(x-2,y-14,5,27,ink);rect(x-2,y-14,2,27,brass);
      rect(x-7,y-13,15,16,ink);rect(x-5,y-12,11,12,gold);rect(x-3,y-11,6,10,white);light(x,y-5,18,gold);
      return;
    }
    if(id==='screen'){
      for(let i=0;i<7;i++){
        const a=x-21+i*6;
        rect(a,y-11,6,19,ink);rect(a+1,y-10,5,17,brass);rect(a+1,y-11,4,2,pale);
      }
      rect(x-22,y+2,44,3,brown);return;
    }
    const tint={glass:jade,baths:brass,lift:red,press:iron,intake:spruce,boiler:brown}[id]||slate;
    rect(x-19,y-5,39,16,ink);rect(x-18,y-5,37,14,tint);rect(x-17,y-5,35,2,white);
    for(let j=0;j<10;j++)rect(x-20+j,y-6-j,41-j*2,1,j%4?tint:gold);
    for(let j=-1;j<=1;j++){
      rect(x-4+j*10,y-1,8,8,ink);rect(x-3+j*10,y,6,6,id==='glass'?mint:gold);
    }
    if(id==='lift'){
      for(const n of [-14,14])rect(x+n,y-14,3,25,ink);
      rect(x-14,y-15,31,4,brass);rect(x,y-13,1,13,ink);bolt(x,y);
    }
    if(id==='boiler'||id==='baths'){rect(x+12,y-17,5,11,brown);rect(x+11,y-18,7,3,gold)}
    if(id==='press'||id==='intake')ring(x,y-3,10,t*1.4);
  }
  function district(s){
    const survey=['walk','ash'].includes(s.phase);
    const lanes=!survey&&s.found.includes(13)&&ready(s)?clearLanes(s.build):[];
    wash(0,0,384,180,spruce,jade,slate);
    for(let i=0;i<38;i++)rect((i*53+t*11)%384,i*7%16,6,1,aqua);
    for(let j=0;j<32;j++)rect(11*j,162,5,18,brown);
    for(const j of [164,174])rect(0,j,384,3,iron);
    for(let i=0;i<5;i++)txt(53+i*61,9,'ABCDE'[i],12,white);
    for(let i=0;i<3;i++)txt(11,41+i*48,i+1,13,white);
    for(let n=0;n<15;n++){
      const x=53+n%5*61,y=41+row(n)*48;
      const on=survey&&(distance(n,s.pos)===1||s.known.includes(n)&&!s.found.includes(n));
      const id=at(s,n);
      const seen=s.seen.includes(n),open=lot(n);
      panel(x-30,y-23,60,47,on?'#536c5c':survey?slate:'#385c55',on?gold:iron);
      if(survey){
        if(s.walkways&&open==='ash'){
          for(let j=0;j<6;j++){
            rect(x-16+5*j,y-11,5,21,ink);
            rect(x-15+5*j,y-10,4,19,brass);
          }
          for(const dy of [-9,6])rect(x-18,y+dy,35,2,gold);
        }else if(open==='home'){
          cottage(x-14,y+12,29,17,s.found.includes(n)?jade:red,false);
          if(s.found.includes(n))txt(x+18,y-10,'✓',14,mint);
          else if(s.known.includes(n))sparkle(x,y-9);
        }else if(!seen){
          if(open==='ash'){
            for(let j=0;j<7;j++){
              const h=5+j*13%14;
              rect(x-15+j*5,y+10-h,5,h,brown);rect(x-15+j*5,y+9-h,4,3,rose);
            }
          }else if(open==='wood')tree(x,y+8,8,false);
          else ring(x,y,9,0);
        }
        if(s.pos===n){person(x,y+15,0,true);edge(x-27,y-20,54,41,mint,2)}
      }else if(id){
        plant(x,y-3,id==='hall'?s.civic:id);
        const ok=valid(s,id);
        rect(x-27,y+6,54,14,ok?spruce:brown);
        txt(x,y+14,id==='hall'?'Hall':names[id],11,ok?white:rose);
        if(!ok)txt(x+19,y-10,'!',16,rose);
        if(id===s.move)edge(x-28,y-21,56,43,white,2);
      }else if(lanes.includes(n%5)){
        rect(x-10,y-23,21,48,spruce);
        for(let j=-21;j<24;j+=6)rect(x-8,y+j,17,4,'#43816e');
        for(const d of [-1,1])rect(x+9*d,y-23,1,48,mint);
        for(let j=0;j<4;j++)rect(x+(j%2?-4:1),y-20+j*12,3,5,pale);
      }else{
        rect(x-5,y,11,2,silver);rect(x-1,y-4,2,11,silver);
      }
    }
    for(let i=0;i<3;i++)tree(355,46+i*49,11,false);
    rect(106,163,153,17,ink);txt(182,172,survey?'Lit lots · Move':lanes.length?'Railway · Lane ✓':'Railway',12,silver);
  }
  function flood(s){
    g.drawImage(nightTown,0,0);
    rect(0,0,384,180,'#101c2fc0');
    for(let i=0;i<3;i++){
      const x=68+i*124,h=s.water[i],surge=wave(s)[i];
      panel(x-60,9,120,161,navy,h+surge>6?rose:gold);
      txt(x,26,cellars[i],14,pale);
      txt(x,49,h+' / 6    +'+surge,16,h+surge>6?rose:white);
      rect(x-52,64,104,69,ink);
      for(let j=0;j<6;j++){
        rect(x-50,121-j*11,100,9,j<h?jade:j<h+surge?brass:slate);
        rect(x-50,121-j*11,100,2,j<h?mint:j<h+surge?gold:iron);
      }
      for(let j=0;j<h*2;j++)rect(x-45+((j*29+t*8)%80),128-(j*11%max(1,h*10)),5,1,mint);
      if(h){
        const y=122-h*11+sin(t*3+i)*2;
        rect(x-12,y-2,24,16,brown);edge(x-11,y-1,22,14,gold,2);
        line(x-9,y,x+7,y+11,brass,2);line(x-9,y+11,x+7,y,brass,2);
      }
      txt(x,150,s.sump&&i===1?'Pump · Auto −1':h+surge>6?'! Overflow':'Pump',13,h+surge>6?rose:mint);
    }
  }
  function ward(s){
    if(s.phase==='rush')return flood(s);
    if(['walk','plan','move','ash'].includes(s.phase))return district(s);
    street(s,['open','report'].includes(s.phase));
    if(s.phase==='select'){
      rect(0,0,384,180,'#10172dd8');
      works.forEach((k,i)=>{
        const x=57+i%4*90,y=49+row(i,4)*80;
        panel(x-43,y-37,86,74,navy,i>=5?gold:iron);
        plant(x,y-8,k==='hall'?s.civic:k);
        txt(x,y+21,k==='hall'?'Hall':names[k],13,s.build[k]!==undefined?iron:pale);
        if(s.build[k]!==undefined)rect(x-40,y-34,80,68,'#0c172b9c');
      });
    }else if(s.phase==='requests'){
      panel(14,9,356,162);
      s.found.forEach((n,i)=>{
        const y=28+i*30;
        txt(37,y,pleased(s,n)?'✓':'·',18,pleased(s,n)?mint:gold);
        txt(54,y,households[n][2],13,white,'left',301);
      });
    }else if(s.phase==='open'){
      panel(11,9,362,50);
      txt(28,26,'Heat',14,gold,'left');
      const cost=heatCost(s,s.jobs[s.turn]);
      for(let j=0;j<7;j++){
        rect(75+j*26,18,22,23,j<s.heat?red:slate);
        if(j<s.heat)rect(75+j*26,18,22,6,gold);
      }
      edge(72,15,cost*26+2,30,pale,2);
      txt(309,30,'Needs '+cost,14,pale);
    }
  }
  function shuttle(s){
    const map=tiles(s),moves=exits(s);
    const X=n=>45+n%6*56,Y=n=>25+row(n,6)*43;
    wash(0,0,384,180,brown,navy,ink);
    for(let j=0;j<18;j++)rect(0,10*j,384,1,coal);
    for(let n=0;n<24;n++){
      const x=X(n),y=Y(n);
      if(map[n]==='#'){
        rect(x-25,y-19,51,39,ink);ring(x,y,14,t*(n%2?1:-1));
        continue;
      }
      rect(x-27,y-20,55,41,'#37424e');
    }
    for(let n=0;n<24;n++){
      if(map[n]==='#')continue;
      const x=X(n),y=Y(n);
      for(const k of [n+1,n+6])if(k<24&&distance(n,k,6)===1&&map[k]!=='#'){
        const dx=k===n+1?0:5,dy=k===n+1?5:0;
        line(x-7,y-7,X(k)-7,Y(k)-7,ink,15);
        for(const d of [-1,1])line(x+dx*d,y+dy*d,X(k)+dx*d,Y(k)+dy*d,iron,2);
      }
    }
    for(let i=0,n=map.indexOf('S');i<s.steps.length;i++){
      const k=s.steps[i];line(X(n),Y(n),X(k),Y(k),mint,3);n=k;
    }
    for(let n=0;n<24;n++){
      const x=X(n),y=Y(n),cell=map[n];
      if(moves.includes(n)){
        edge(x-25,y-19,51,39,gold,2);
        rect(x-22,y-16,45,33,'#ffb84225');
      }
      if('ABCE'.includes(cell)){
        const ok='ABCE'.indexOf(cell)<s.goal,next='ABCE'[s.goal]===cell;
        disk(x,y,16,ink);disk(x,y,14,next?gold:ok?jade:slate);
        txt(x,y+1,cell,18,next?ink:white);
        if(next)sparkle(x+12,y-11);
        if(ok)txt(x+17,y+5,'✓',15,mint);
      }else if(cell==='o'&&!s.stars.includes(n)){
        disk(x,y,11,ink);txt(x,y+1,'★',19,gold);sparkle(x+9,y-8);
      }else if(cell==='!'){
        disk(x,y,10,brown);txt(x,y+1,'!',16,rose);
        rect(x-18,y+11,37,4,red);
      }
      if(n===s.block){
        for(const d of [-1,1]){
          line(x-10,y-d*10,x+10,y+d*10,ink,5);
          line(x-10,y-d*10,x+10,y+d*10,rose,3);
        }
      }
      if(s.suggest===n){edge(x-23,y-17,47,35,white,3);sparkle(x-20,y-14)}
      if(n===s.pos){
        const v=round(sin(3*t));
        rect(x-16,y-7+v,32,19,ink);rect(x-15,y-6+v,30,16,s.repeat?jade:red);
        rect(x-13,y-10+v,25,9,ink);rect(x-11,y-8+v,21,7,gold);rect(x-8,y-8+v,4,7,white);
        for(const d of [-1,1]){
          disk(x+d*9,y+10,6,ink);disk(x+d*9,y+10,4,iron);bolt(x+d*9,y+10);
        }
        rect(x-12,y+1+v,24,3,brass);light(x+12,y-5,10,gold);
      }
    }
    for(let j=0;j<4;j++)txt(375,Y(j*6),j+1,12,silver);
    for(let j=0;j<6;j++)txt(X(j)-17,11,'ABCDEF'[j],10,silver);
  }
  function dial(s){
    wash(0,0,384,180,brown,ink);
    for(let i=0;i<3;i++){
      const x=68+i*124;
      const n=s.dials[i],goal=lessons[s.lesson].target[i];
      panel(x-60,5,120,94,navy,n===goal?mint:brass);
      txt(x,23,gauges[i]+' '+n+' / '+goal,14,n===goal?mint:white);
      for(let j=0;j<=8;j++){
        const u=x-48+12*j;
        rect(u-4,44,10,30,slate);
        if(j<=n)rect(u-3,46,8,26,j===n?gold:brass);
        if(j===goal)edge(u-5,41,12,36,white,2);
      }
      const u=x-48+n*12;
      for(let j=0;j<6;j++)rect(u-j,80+j,2*j+1,1,n===goal?mint:gold);
      bolt(x-50,14);bolt(x+49,14);
    }
    for(let i=0;i<4;i++){
      const x=52+i*93;
      const hot=s.suggest===i;
      panel(x-45,105,90,68,hot?jade:spruce,hot?white:brass);
      txt(x,121,levers[i][0],12,white,'center',82);
      for(let j=0;j<3;j++){
        const v=levers[i][1][j];
        txt(x+26*(j-1),144,(v>0?'+':'')+v,14,v>0?mint:rose);
      }
      rect(x-35,156,70,7,ink);rect(x-32,157,64,4,hot?pale:brass);
      if(hot)sparkle(x+35,114);
    }
  }
  function school(s){
    if(['route','recorded','closure'].includes(s.phase))return shuttle(s);
    if(s.phase==='dial')return dial(s);
    street(s,s.phase==='duty');
    if(s.phase==='school'||s.phase==='duty'){
      panel(62,8,260,50);
      txt(192,23,s.phase==='duty'?'Certified · Operator':'Pattern cards · '+s.marks+'/8',14,pale);
      for(let i=0;i<8;i++)txt(105+i*23+(i>=4?12:0),42,'★',15,i<s.marks?gold:iron);
    }
  }
  function card(x,y,i,j,swap){
    panel(x-60,y-40,120,80,swap?spruce:navy,swap?gold:iron);
    person(x-33,y+8,i,true);
    txt(x+13,y-16,crew[i],14,white);
    txt(x+14,y+2,['Press +1','Service +1','Ward +1'][i],11,silver);
    rect(x-55,y+14,110,21,ink);
    txt(x,y+25,posts[j]+(swap?' ↔':''),13,swap?pale:silver);
  }
  function scheduleBoard(s){
    const log=s.phase==='review',swap=s.phase==='rota';
    const rec=log?s.log[s.review]:s;
    const p=log?rec:resolve(s,s.rota);
    const demand=workload(s);
    street(s,true);rect(0,0,384,180,'#0b112ac4');
    panel(7,3,370,29,navy,iron);
    if(log)txt(192,18,'Bell '+(s.review+1)+' · '+weather[rec.event][0]+(rec.auto?' · Crew orders':' · Coached'),14,pale);
    else txt(192,18,'Parts '+s.parts+'    Cover '+s.cover+'    Wear '+s.wear+' / 6    '+policy(s)+' leads',13,white);
    for(let i=0;i<3;i++)card(68+124*i,77,i,rec.rota[i],swap);
    for(let i=0;i<3;i++){
      const x=68+i*124,name=['Rail','Ward','Wear'][i];
      const goal=i===2?6:demand[i],before=i===2?s.wear:s.load[i],after=i===2?p.wear:p.load[i];
      const color=i===2?after>=6?rose:pale:after>=goal?mint:pale;
      panel(x-60,122,120,53);
      txt(x,139,name+' '+(log?'':before+' → ')+after+(i===2?'':' / '+goal),13,color,'center',111);
      for(let j=0;j<goal;j++){
        const w=104/goal;
        rect(x-52+w*j,151,w-1,13,j<after?color:slate);
        if(j<after&&j>=before&&!log)rect(x-52+w*j,160,w-1,4,brass);
      }
    }
  }
  function factory(s){
    if(['rota','review','send'].includes(s.phase))return scheduleBoard(s);
    street(s,true);
    if(s.phase==='desk'){
      orderBook(s).forEach(([name,,req],i)=>{
        const y=38+52*i,held=s.pledges.includes(i);
        panel(20,y-24,344,48,held?spruce:navy,held?mint:brass);
        txt(39,y,held?'✓':'+',17,held?mint:gold);
        txt(58,y-8,name,14,pale,'left');
        txt(58,y+9,'Parts +'+req[2]+'   Cover +'+req[3]+'   Maps +'+req[4],12,silver,'left');
        txt(292,y,'Rail +'+req[0]+' · Ward +'+req[1],13,white);
      });
    }else if(s.phase==='forecast'){
      panel(23,7,338,166);
      const order=s.wire||nights[s.night].order,knownBells=s.wire?order.length:1+plannedReserves(s).maps;
      for(let i=0;i<order.length;i++){
        const v=order[i],y=20+i*20;
        const known=i<knownBells;
        txt(41,y,i+1,13,gold);
        txt(60,y,known?weather[v][0]:'Fog',13,known?white:iron,'left');
        txt(165,y,known?['+1 part','+2 wear','−1 part','−2 parts','+1 press wear','+1 ward favor'][Object.keys(weather).indexOf(v)]:'No report yet',13,silver,'left');
      }
    }else if(['report','relief'].includes(s.phase)){
      panel(24,7,336,79);
      const goal=workload(s);
      for(let i=0;i<3;i++){
        const v=i===2?s.wear:s.load[i],n=i===2?6:goal[i],ok=i===2?v<6:v>=n;
        const y=25+i*22;
        txt(36,y,['Rail kits','Ward','Wear'][i],13,white,'left');
        for(let j=0;j<n;j++){
          const w=168/n;
          rect(114+j*w,y-7,w-2,12,j<v?ok?mint:rose:slate);
        }
        txt(321,y,i===2?v+' / 6':v+' / '+n,13,ok?mint:rose);
      }
    }
  }
  return (s,time)=>{
    t=time||0;
    g.save();
    if(s.id==='yard')ward(s);
    else if(s.id==='apprentice')school(s);
    else factory(s);
    g.restore();
  };
}
export function paint(canvas,s,ctx,t){
  if(!stores.has(canvas))stores.set(canvas,render(canvas));
  stores.get(canvas)(s,t);
}
