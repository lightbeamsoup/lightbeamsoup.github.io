import {pipes,flow,metals,mix,molds,shape,dyes,pressOptions,hammer,heatName,targets,wax,nextRotation} from './forge-crafts.js';

// The foundry is a set of four work surfaces inside one animated shop.
// Static scenery is lazily painted per canvas, including the sky and rafters.
const ink='#111c2d',navy='#1b3042',slate='#294657',cool='#4a727a',iron='#688997',silver='#aed4cc';
const shadow='#2c1c2b',wood='#603038',cedar='#894334',umber='#be6939',oak='#e8974d';
const gold='#ffbb54',pale='#ffe99c',white='#fff9d7',mint='#80ffdb',aqua='#33d8cd',dark='#146170';
const red='#ff745e',salmon='#ffac81',plum='#352235';
const {round,ceil,floor,max,min,abs,cos,sin,PI,sqrt}=Math;
const stored=new WeakMap();
function studio(canvas){
  const c=canvas.getContext('2d');
  let g=c,t=0,seed=984;
  const rnd=n=>floor(n*(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[rnd(a.length)];
  function box(x,y,w,h,k){
    g.fillStyle=k;g.fillRect(round(x),round(y),round(w),round(h));
  }
  function edge(x,y,w,h,k,d=1){
    box(x,y,w,d,k);box(x,y,d,h,k);box(x+w-d,y,d,h,k);box(x,y+h-d,w,d,k);
  }
  function line(x,y,a,b,k,d=1){
    const steps=max(1,ceil(max(abs(a-x),abs(b-y))));
    for(let i=0;i<=steps;i++)box(x+(a-x)*i/steps,y+(b-y)*i/steps,d,d,k);
  }
  function oval(x,y,r,h,k){
    for(let j=-h;j<=h;j++){
      const w=round(r*sqrt(1-j*j/(h*h||1)));
      box(x-w,y+j,2*w+1,1,k);
    }
  }
  const disk=(x,y,r,k)=>oval(x,y,r,r,k);
  function glow(x,y,r,k,alpha='a5'){
    const gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,k+alpha);gr.addColorStop(1,k+'00');box(x-r,y-r,r*2,r*2,gr);
  }
  function wash(x,y,w,h,...colors){
    const gr=g.createLinearGradient(x,y,x,y+h);
    colors.forEach((k,i)=>gr.addColorStop(i/(colors.length-1),k));box(x,y,w,h,gr);
  }
  function label(x,y,str,size=12,k=white,align='center'){
    g.font='bold '+size+'px sans-serif';
    g.fillStyle=k;g.textAlign=align;g.textBaseline='middle';g.fillText(str,x,y);
  }
  function bolt(x,y,k=gold){
    disk(x,y,2,ink);box(x-1,y-1,3,3,k);box(x-1,y-1,2,1,white);box(x+1,y,1,2,wood);
  }
  function pin(x,y,w,h){
    const k=sin(t*4)<-.5?pale:white;
    edge(x-2,y-2,w+4,h+4,ink,2);edge(x-1,y-1,w+2,h+2,k,2);
    for(const [a,b] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]){
      glow(a,b,8,gold);box(a-4,b,9,1,white);box(a,b-4,1,9,white);
    }
  }
  function gear(x,y,r,a,k=gold,small=false){
    const length=small?8:14;
    const rim=small?3:5;
    for(let i=0;i<length;i++){
      const b=a+i*PI*2/length;
      const u=x+r*cos(b),v=y+r*sin(b);
      disk(u,v,rim,ink);box(u-rim+1,v-rim+1,rim*2-1,rim*2-1,umber);
      box(u-rim+1,v-rim+1,rim*2-1,2,k);
    }
    disk(x,y,r,ink);disk(x,y,r-1,k);disk(x,y,r-2,umber);disk(x,y,r-rim,wood);disk(x,y,r-rim-1,ink);
    for(let i=0;i<6;i++){
      const b=a+i*PI/3,u=x+(r-rim+1)*cos(b),v=y+(r-rim+1)*sin(b);
      line(x-1,y-1,u-1,v-1,cedar,3);line(x,y-1,u,v-1,k);
    }
    disk(x,y,rim+2,shadow);disk(x,y,rim+1,umber);disk(x,y,rim,k);bolt(x,y);
  }
  function lantern(x,y){
    box(x,0,2,y,ink);box(x-5,y-9,12,11,ink);box(x-4,y-8,10,9,gold);
    box(x-2,y-8,5,8,white);box(x-1,y-9,1,9,umber);
    box(x-7,y-10,16,3,ink);box(x-6,y-9,14,1,oak);
    box(x-7,y,16,2,ink);box(x-6,y,14,1,oak);glow(x,y-3,25,'#ff8932');
  }
  function plank(x,y,w,h){
    box(x,y,w,h,shadow);box(x+1,y+1,w-2,h-3,wood);box(x+1,y+1,w-2,1,umber);
    if(h>3)for(let i=0;i<w*.12;i++)box(x+1+rnd(w-8),y+1+rnd(h-3),5,1,rnd(2)?cedar:umber);
  }
  function stone(x,y,w,h){
    const k=pick(['#51404a','#644545','#744a49','#514352','#684544']);
    box(x,y,w-1,h-1,k);box(x,y,w-2,1,'#936459');
    box(x,y,1,h-2,'#77514c');box(x+w-2,y+2,1,h-3,plum);
    box(x+3,y+2,1+rnd(w-5),1,'#3121366e');
  }
  function brick(x,y,w,h){
    box(x,y,w,h,shadow);
    for(let i=0;i<floor(h/7);i++)for(let j=i%2?0:-8;j+16<=w+8;j+=16)stone(x+j,y+i*7,16,7);
  }
  function arch(x,y,w,h,k){
    oval(x,y,w,w,k);box(x-w,y,w*2+1,h,k);
  }
  function bridge(){
    // The whole river is reflected in the gap behind the hammer.
    wash(100,8,180,109,'#50639c','#db8e73','#ffe89c','#ffdda5');
    disk(207,51,15,'#fffbcf');glow(207,52,34,gold);
    for(let j=0;j<3;j++){
      let n=0;
      for(let x=100;x<285;x++){
        n=n*.78+rnd(3)-1;
        const ridge=sin(x*.037+j*2)*11+sin(x*.12)*2+n;
        box(x,54+j*10+ridge,1,47,['#ae7c80','#6e697a','#435269'][j]);
      }
    }
    for(let i=0;i<46;i++){
      const x=109+rnd(157),y=67+rnd(20),r=3+rnd(6);
      oval(x,y,r,r+2,navy);
      oval(x,y-2,r-1,r,'#266162');oval(x+1,y-4,r-2,r-2,pick(['#83a35c','#559064','#c1b45b']));
    }
    for(let i=0;i<11;i++){
      const x=127+i*11,y=63+rnd(14);
      box(x-7,y,15,31,ink);box(x-6,y,13,31,'#ffc178');box(x+1,y,6,31,'#bf5b3f');
      for(let j=0;j<8;j++){
        box(x-j,y-8+j,1+j*2,1,wood);box(x-j,y-8+j,1+j,1,orange);
        box(x-j,y-8+j,1,1,pale);
      }
      box(x-4,y+2,3,5,wood);box(x-4,y+3,2,2,pale);box(x+3,y+3,2,4,wood);
    }
    wash(100,86,180,30,'#297b85','#6ac1af','#33576d');
    for(let i=0;i<100;i++)box(130+rnd(132),87+rnd(25),rnd(8),1,rnd(2)?'#86dac5':slate);
    for(let i=0;i<3;i++){
      const x=148+i*39;
      for(let j=-20;j<=20;j++){
        const h=round(17-sqrt(max(0,17*17-j*j))*.75);
        box(x+j,81,1,h,ink);box(x+j,80,1,h-2,wood);box(x+j,80+h-4,1,1,orange);
        box(x+j,80,1,2,oak);
      }
    }
    for(const x of [143,237]){box(x,8,4,104,shadow);box(x+2,8,1,104,umber)}
    box(120,41,150,4,shadow);box(120,41,150,1,umber);
    glow(190,62,63,'#ffe897','64');
  }
  const orange='#e96e32';
  function bench(x,y,w){
    box(x+3,y+4,w-6,26,ink);
    for(let j=0;j<4;j++)plank(x+6,y+5+5*j,w-12,5);
    for(const a of [x+4,x+w-13]){
      box(a,y+3,9,30,ink);box(a+2,y+3,4,27,cedar);box(a+2,y+3,1,26,umber);
      box(a-1,y+20,11,4,slate);bolt(a+4,y+22);
    }
    plank(x,y,w,7);box(x+1,y+1,w-2,1,oak);
  }
  function brickFloor(){
    for(let i=0;i<9;i++){
      const y=112+8*i;
      for(let j=0;j<=32;j++){
        const x=j*32-(i%2)*16;
        box(x,y,32,8,ink);box(x+1,y+1,30,6,pick(['#734443','#754845','#643d40','#423343','#704745']));
        box(x+1,y+1,29,1,'#ad6148');box(x+22,y+4,7,1,wood);
      }
    }
    wash(0,114,384,66,'#200d24c0','#180e2505','#100f2880');
    for(let x=16;x<384;x+=60){box(x,116,2,60,'#e7985330');box(x+5,116,3,60,'#e7985330')}
  }
  function makeBase(){
    const base=document.createElement('canvas');
    base.width=384;base.height=180;g=base.getContext('2d');
    brick(0,0,384,122);bridge();brickFloor();
    // Timber framing, slanting eaves, copper drive shaft and gear housings.
    for(const x of [0,102,263,373]){
      box(x,0,12,121,ink);box(x+1,0,9,118,wood);
      box(x+1,0,2,118,umber);box(x+7,0,1,118,cedar);
      for(const y of [24,77,108]){
        box(x-2,y,16,7,ink);box(x-1,y+1,14,4,slate);bolt(x+5,y+3);
      }
    }
    for(const [x,y,dx,dy] of [[102,11,149,47],[263,11,220,47],[22,7,72,49],[370,9,323,50]]){
      line(x,y,dx,dy,ink,7);line(x+1,y,dx+1,dy,wood,4);line(x,y,dx,dy,umber,1);
    }
    plank(0,0,384,12);plank(0,13,384,9);
    box(0,18,384,5,ink);box(0,19,384,2,umber);box(0,19,384,1,oak);
    for(let x=2;x<384;x+=26)bolt(x,6);
    // Chimney.
    box(33,22,50,84,ink);brick(39,22,40,59);
    for(let j=0;j<16;j++){
      box(31-j,33+j*2,55+2*j,2,ink);
      box(32-j,33+j*2,53+2*j,1,j%4?wood:umber);
    }
    brick(16,59,83,57);arch(56,93,29,28,ink);arch(56,93,26,28,'#4e2530');
    arch(56,93,23,28,ink);
    for(let j=0;j<15;j++){
      const a=PI+PI*j/14;
      const x=56+29*cos(a),y=93+29*sin(a);
      box(x-3,y-3,7,7,ink);stone(x-3,y-3,7,7);
    }
    plank(7,55,99,6);
    box(16,111,86,12,shadow);plank(15,109,85,7);
    for(let i=0;i<13;i++)box(17+i*6,116,3,4,wood);
    // Far wall, tools and tins.
    for(let i=0;i<7;i++){
      const x=286+i*12;
      box(x,53,3,25,ink);box(x,54,1,22,oak);
      box(x-4,49,12,8,ink);box(x-3,50,10,5,rnd(2)?iron:umber);box(x-2,50,7,1,silver);
    }
    plank(277,42,95,7);
    for(let j=0;j<6;j++){
      const x=281+15*j,y=31+rnd(5);
      box(x,y,12,42-y,ink);box(x+1,y+1,10,40-y,iron);box(x+2,y+1,3,40-y,gold);
      box(x-1,y,14,1,white);
    }
    bench(283,98,88);
    box(103,105,166,4,ink);plank(101,101,169,6);
    for(let i=0;i<20;i++){
      const x=rnd(384);
      box(x,23,1,2+rnd(14),ink);
    }
    lantern(126,65);lantern(248,64);
    // Foreground gives the player a fixed vantage across a working bench.
    bench(-20,157,85);bench(316,154,89);
    for(let j=0;j<6;j++){
      const x=j*9;
      box(x,148-rnd(4),6,9,ink);box(x+1,149,4,6,iron);box(x+2,149,1,6,silver);
    }
    for(let j=0;j<6;j++){
      const x=326+j*9;
      box(x,143+j%2,6,11,ink);box(x+1,144+j%2,4,9,cedar);
      box(x+1,144+j%2,4,3,j%2?mint:gold);
    }
    g=c;return base;
  }
  const base=makeBase();
  function flame(){
    glow(56,89,64,orange);glow(56,101,45,'#ff4b19');
    for(let x=-21;x<=21;x++){
      const h=(1-x*x/460)*(18+sin(x*.53+t*7)*7+cos(t*8+x*2)*3+8*cos(t*6+x*.13));
      for(let j=0;j<3;j++){
        const q=round(h*(1-j*.24));
        box(56+x,108-q,1,q+1,['#ff4c25','#ffa42b','#ffef91'][j]);
      }
    }
    for(let j=0;j<20;j++){
      const f=(j/20+t*.55)%1;
      box(40+j*17%32+sin(j*7+t*1.3)*4,105-f*38,1,2,j%2?white:gold);
    }
    glow(56,99,25,gold);box(22,108,68,2,gold);
    for(let i=0;i<23;i++)box(25+i*3,111,1,2,orange);
  }
  function person(x,y,fen=false,raising=false){
    const h=fen?36:46;
    const hair=fen?'#38455a':'#8e3631',jacket=fen?'#3795a4':'#df6237';
    oval(x,y,13,2,'#100f277e');
    g.save();
    g.translate(round(x),round(y));if(!fen)g.scale(-1,1);
    box(-7,-13,15,12,ink);box(-2,-8,4,8,shadow);
    box(-8,-5,7,4,wood);box(-7,-5,6,1,oak);box(4,-5,7,4,wood);box(4,-5,7,1,oak);
    const u=round(-h+sin(t*2+(fen?1:0)));
    box(-10,u+14,20,h-23,ink);box(-9,u+15,18,h-26,jacket);
    box(-5,u+16,11,h-26,shadow);box(-4,u+17,9,h-28,wood);
    box(-3,u+18,6,h-29,cedar);box(-5,-16,11,2,umber);box(0,-16,3,2,gold);
    disk(0,u+8,11,ink);disk(0,u+7,10,hair);
    if(!fen){
      disk(-8,u-1,6,ink);disk(-8,u-2,5,hair);box(-10,u-5,4,1,oak);
      box(-11,u+5,4,16,wood);box(-10,u+6,2,14,orange);box(-11,u+17,4,2,gold);
    }
    box(-5,u+5,15,9,'#da7651');box(-3,u+5,12,8,'#ffc48b');
    box(-8,u+3,15,3,hair);box(-8,u+3,7,7,hair);
    box(2,u+8,2,3,ink);box(8,u+8,2,3,ink);box(4,u+12,3,1,wood);
    box(-9,u,14,3,ink);box(-7,u+1,12,1,umber);box(-8,u-1,6,2,fen?silver:oak);
    for(const a of [1,7]){
      disk(a,u+1,3,ink);disk(a,u+1,2,gold);box(a-1,u,3,3,dark);box(a,u,2,1,mint);
    }
    const v=raising?u+20+round(sin(t*4)*6):-15;
    line(7,u+17,15,v,ink,5);line(8,u+17,16,v,jacket,3);
    box(15,v-1,4,5,salmon);
    if(raising){
      line(17,v+5,19,v-10,ink,2);line(17,v+4,19,v-10,oak);
      box(13,v-13,14,7,ink);box(14,v-12,12,4,iron);box(14,v-12,12,1,silver);
    }
    g.restore();
  }
  function anvil(x,y){
    oval(x,y+3,31,4,'#100f27b0');
    for(let i=0;i<18;i++){
      const r=round(8+(i-8)**2*.11);
      box(x-r,y-20+i,2*r,1,ink);box(x-r+2,y-20+i,2*r-4,1,slate);
      box(x-r+3,y-20+i,4,1,iron);
    }
    box(x-19,y-5,39,6,ink);box(x-18,y-4,37,3,iron);
    for(let j=0;j<9;j++){
      box(x-36+j*2,y-28+j,58-j*2,1,ink);box(x-33+j*2,y-28+j,53-j*2,1,iron);
    }
    box(x-37,y-27,60,1,silver);box(x-16,y-25,33,3,slate);
  }
  function bell(x,y,glowOn){
    line(288,0,x-5,y-20,shadow,3);line(332,0,x+4,y-20,shadow,3);
    disk(x,y-20,6,ink);disk(x,y-20,4,oak);disk(x,y-20,2,shadow);
    for(let j=0;j<35;j++){
      const r=round(6+9*Math.min(1,sqrt(j/7))+max(0,j-25)**2*.092);
      box(x-r,y-18+j,2*r+1,1,ink);box(x-r+2,y-18+j,2*r-3,1,glowOn?gold:umber);
      box(x-r+3,y-18+j,4,1,glowOn?white:pale);
      box(x+5,y-18+j,r-7,1,j%9===0?gold:cedar);
    }
    for(const j of [-10,4,11,16])box(x-16,y+j,32,2,gold);
    oval(x,y+17,23,4,ink);oval(x,y+17,20,2,wood);box(x-20,y+13,40,1,pale);
    if(glowOn){
      box(x-1,y+15,3,10,gold);disk(x,y+24,5,ink);disk(x,y+24,4,gold);glow(x,y+20,25,orange);
    }
  }
  function flash(x,y,r){
    glow(x,y,r*3,gold);
    for(let j=-r;j<=r;j++){
      const w=round((1-abs(j/r))**4*r);
      box(x-w,y+j,w*2+1,1,abs(j)<3?white:pale);
    }
  }
  function treasure(s){
    // The finished pieces are shown at the same scale as the working dies.
    const x=192,y=76+round(sin(t*2)*2);
    const id=s.phase==='field'?s.tool:s.phase==='receipt'?s.job:'clapper';
    const masterwork=s.commissions.length>=2;
    let name={boat:'Ferry badge',aqueduct:'Fountain spout',compass:'Pip’s compass',
      lens:'Survey lens',brace:'Brass brace',clapper:'Second clapper'}[id];
    box(0,0,384,180,'#16132689');
    glow(x,y,82,'#fe994f','bc');glow(x,y,48,gold);
    if(id==='clapper'){
      for(const [r,c] of [[16,ink],[14,gold],[11,umber],[9,shadow]])disk(x,y-37,r,c);
      box(x-9,y-26,19,52,ink);box(x-7,y-28,15,56,umber);
      box(x-6,y-27,9,53,gold);box(x-6,y-27,3,53,pale);
      disk(x,y+23,26,ink);disk(x,y+23,24,cedar);disk(x,y+21,23,umber);
      disk(x-3,y+19,21,gold);disk(x-3,y+18,19,oak);disk(x-4,y+17,17,gold);
      for(const d of [-27,-20,-5,39]){
        const r=d===39?17:12;
        box(x-r,y+d,r*2,6,ink);box(x-r+1,y+d+1,r*2-2,4,umber);
        box(x-r+2,y+d+1,r*2-6,3,pale);
      }
      if(s.emblem==='wheel')gear(x,y+21,12,.54,umber,true);
      if(s.emblem==='handprint'){
        disk(x,y+25,8,cedar);
        for(let i=0;i<4;i++)box(x-8+i*5,y+9+abs(i-1)*2,4,12,cedar);
        line(x-11,y+17,x-4,y+25,cedar,4);
      }
      flash(x-14,y+6,7);
    }else if(id==='brace'){
      for(const [offset,d,c] of [[-3,16,ink],[-1,12,umber],[0,7,gold],[0,2,white]]){
        line(x-34+offset,y-31+offset,x-34+offset,y+24+offset,c,d);
        for(const j of [-31,24])line(x-34+offset,y+j+offset,x+21+offset,y+j+offset,c,d);
      }
      box(x+15,y-11,10,55,ink);box(x+17,y-10,6,52,iron);
      for(let j=0;j<9;j++)line(x+15,y-6+j*5,x+23,y-9+j*5,silver);
      for(const j of [-21,-10]){
        box(x+5,y+j-4,30,8,ink);box(x+6,y+j-3,28,6,oak);box(x+7,y+j-3,26,2,pale);
      }
      gear(x-29,y-2,13,.17,gold,true);
      box(x+2,y+38,36,4,ink);box(x+3,y+39,33,2,silver);
      for(const d of [3,37])bolt(x+d,y+40);
      flash(x-30,y-30,8);
    }else if(id==='aqueduct'){
      gear(x,y-3,31,.25);
      for(const [r,c] of [[18,ink],[16,oak],[13,gold],[11,cedar],[9,ink]])disk(x,y-4,r,c);
      for(let j=0;j<42;j++)box(x-7-sin(t*4+j*.13),y-3+j,15,1,j%4?dark:aqua);
      for(let i=-5;i<6;i++)box(x+i,y-4+(i*i*4+t*37)%37,1,6,mint);
      for(let j=0;j<13;j++)oval(x,y+36,j*2,round(j/2),j===12?mint:dark);
      flash(x-15,y-22,7);
    }else{
      const lens=id==='lens',u=x-(lens?9:0),v=y-(lens?9:0);
      if(lens){
        line(x,y,x+31,y+31,ink,14);line(x+2,y+2,x+31,y+31,cedar,11);
        line(x+4,y+2,x+33,y+31,oak,6);
        for(const d of [14,32])line(x+d-3,y+d+10,x+d+10,y+d-3,gold,4);
      }else{
        disk(u,v-38,12,ink);disk(u,v-38,10,gold);disk(u,v-38,7,wood);
      }
      for(const [r,c] of [[37,ink],[35,umber],[33,gold],[30,pale],[29,cedar],[27,ink],[25,dark]])disk(u,v,r,c);
      if(lens){
        disk(u,v,23,aqua);disk(u-3,v-4,18,dark);disk(u+4,v+4,16,cool);
        line(u-17,v+4,u+4,v-17,mint,4);line(u-12,v+9,u+9,v-12,silver,2);
        glow(u+6,v+5,19,mint);
      }else if(id==='boat'){
        box(u-1,v-18,3,30,white);
        for(let j=0;j<20;j++)box(u-j+1,v-16+j,j,1,pale);
        for(let j=0;j<7;j++)box(u-19+j,v+6+j,39-j*2,1,j<3?gold:oak);
        for(let j=0;j<7;j++)box(u-14+j*4,v+16+sin(j)*2,4,2,mint);
      }else{
        for(let i=0;i<24;i++){
          const a=i*PI/12;
          line(u+24*sin(a),v+24*cos(a),u+20*sin(a),v+20*cos(a),white,i%6?1:2);
        }
        const a=.57+sin(t*2)*.12;
        for(let j=-20;j<=20;j++){
          const w=round((20-abs(j))/4);
          box(u+j*sin(a)-w,v-j*cos(a),w*2+1,2,j>0?red:white);
        }
        bolt(u,v);
      }
      flash(u-19,v-26,8);
    }
    if(s.phase==='field'&&masterwork){
      flash(x+51,y-31,12);
      name='Masterwork · '+name;
    }
    const w=round(name.length*4.5+14);
    panel(x-w,137,w*2,33);label(x,154,name,14,pale);
    for(const d of [-1,1])bolt(x+d*(w-9),153);
  }
  function shop(s){
    g.drawImage(base,0,0);
    const lit=s.learned.length>0,angle=lit?t:0;
    for(let i=0;i<9;i++)box(135+(i*37)%115+sin(t+i)*2,95+i%5,4,1,'#fff2a478');
    gear(78,23,13,-angle*1.8,oak,true);gear(43,32,21,angle);
    gear(265,26,14,-angle,oak,true);gear(245,16,9,angle*1.6,gold,true);
    if(lit)flame();
    bell(308,66,!!s.emblem);
    if(s.pump){
      for(let i=0;i<5;i++)box(87+i,84,1,20+i%2,i%2?aqua:mint);
      box(81,100,19,4,ink);box(82,101,17,1,mint);
      for(let i=0;i<9;i++)box(81+i*2,101+sin(t*9+i)*3,1,1,mint);
    }
    if(s.commissions.includes('aqueduct')){
      for(let i=0;i<15;i++){
        const f=(t*.7+i/15)%1;
        box(361+f*15,97-34*f*(1-f),2,1,i%2?mint:white);
      }
      box(353,98,29,4,slate);box(354,98,26,1,mint);
    }
    if(s.commissions.includes('boat')){
      box(3,67,15,18,ink);box(4,68,13,15,gold);box(5,69,11,13,dark);
      line(10,71,7,76,white);line(10,71,10,76,white);box(7,76,3,1,white);
      box(6,78,9,2,oak);
    }
    if(s.commissions.includes('compass')){
      disk(172,98,7,ink);disk(172,98,6,gold);disk(172,98,5,dark);
      line(169,101,175,95,white,2);
    }
    person(135,141,true,!!s.trade);
    person(231,140,false,lit&&!s.trade);
    anvil(186,147);
    if(lit){
      box(176,116,25,2,red);box(177,115,23,1,pale);
      glow(181,115,20,orange);
    }
    for(let j=0;j<28;j++){
      const f=(t*.082+j/28)%1,x=34+(j*187)%305;
      box(x+4*sin(5*f),139-f*95,1,2,'#ffe6a4a4');
    }
    glow(125,63,22,orange);glow(248,63,22,orange);
    if(['field','receipt','finish','mark'].includes(s.phase))treasure(s);
  }
  function panel(x,y,w,h,k=navy){
    box(x,y,w,h,ink);edge(x+1,y+1,w-2,h-2,umber,2);box(x+2,y+2,w-4,1,oak);
    box(x+4,y+4,w-8,h-8,k);
  }
  function pipeRun(id,p,tip){
    const {w,source,sinks}=pipes[id],f=flow(id,p.parts);
    const l=158-(w-1)*24;
    wash(0,0,384,180,slate,navy,ink);
    for(let i=0;i<22;i++){
      const x=(i*41)%384;
      box(x,0,7,180,slate);box(x+1,0,2,180,cool);box(x+5,0,1,180,ink);
    }
    panel(l-27,15,w*48+6,150);
    const X=n=>l+n%w*48,Y=n=>42+floor(n/w)*48;
    const side=(a,b,x,y,wet)=>{
      line(a-8,b-8,x-8,y-8,ink,17);
      line(a-7,b-7,x-7,y-7,cedar,15);
      line(a-6,b-6,x-6,y-6,oak,13);
      line(a-4,b-4,x-4,y-4,shadow,9);
      if(wet){line(a-3,b-3,x-3,y-3,dark,7);line(a-2,b-2,x-2,y-2,aqua,5);line(a-1,b-1,x-1,y-1,mint,2)}
    };
    side(1,Y(source),l-22,Y(source),true);
    for(let n=0;n<3*w;n++){
      const x=X(n),y=Y(n),wet=f.wet.has(n);
      box(x-23,y-23,47,47,wet?'#165859':slate);
      box(x-23,y-23,47,1,wet?'#5baf94':iron);box(x-23,y-23,1,47,wet?cool:iron);
      bolt(x-18,y-18,iron);bolt(x+18,y+18,iron);
      for(const [d,dx,dy] of [[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]])if(p.parts[n]&d){
        side(x,y,x+dx*17,y+dy*17,wet);
        if(wet){
          const drift=(t*1.9+n*.7)%1;
          box(x+dx*18*drift,y+dy*18*drift,2,2,white);
        }
        if(f.leaks.some(([v,k])=>v===n&&k===d)){
          const a=x+dx*19,b=y+dy*19;
          disk(a,b,6,shadow);disk(a,b,5,red);box(a-2,b-2,2,2,white);glow(a,b,12,red);
        }
      }
      disk(x,y,11,ink);disk(x,y,10,umber);disk(x,y,9,gold);
      disk(x,y,7,shadow);disk(x,y,5,wet?aqua:slate);disk(x-1,y-2,2,wet?white:iron);
      if(tip==='cell'+n)pin(x-21,y-21,43,43);
    }
    for(const n of sinks){
      const x=X(n),y=Y(n),on=f.live.has(n);
      side(x+31,y,327,y,on);
      gear(332,y,17,on?t*1.4:0,on?gold:iron,true);
      if(on)glow(331,y,18,mint,'80');
    }
    for(let i=0;i<3;i++)line(10+i*5,Y(source)-4,14+i*5,Y(source),white,2),line(14+i*5,Y(source),10+i*5,Y(source)+4,white,2);
  }
  function waxTray(id,p,tip){
    g.drawImage(base,0,0);box(0,0,384,180,'#301322d1');
    panel(15,12,244,157,'#754339');
    panel(264,12,111,157);
    const masks=molds[id].join(''),choices=pressOptions(id,p);
    for(let n=0;n<15;n++){
      const x=49+n%5*44,y=46+floor(n/5)*44,j=p.dies.findIndex(d=>d.includes(n));
      const hidden=masks[n]==='.';
      box(x-21,y-21,43,43,ink);
      if(hidden){
        edge(x-16,y-16,33,33,slate);
        bolt(x,y,slate);continue;
      }
      const color=j===-1?'#875437':dyes[j];
      box(x-19,y-19,39,39,color);box(x-18,y-18,37,2,j===-1?cedar:white);
      box(x-19,y+15,39,5,'#2d1b2a6a');
      if(n in choices){
        const chosen=tip==='cell'+n;
        disk(x,y,10,shadow);disk(x,y,8,pale);disk(x,y,6,white);glow(x,y,18,gold);
        if(chosen)pin(x-18,y-18,37,37);
      }else if(j!==-1){
        if(p.dies[j].includes(n+1)&&n%5!==4)box(x+17,y-17,10,32,color);
        if(p.dies[j].includes(n+5))box(x-17,y+14,35,14,color);
        disk(x,y,3,'#57283755');
      }else{
        box(x-1,y-4,3,9,cedar);box(x-4,y-1,9,3,cedar);
      }
    }
    const count=wax(id).length;
    label(319,33,p.at===count?'Ready':'Piece '+(p.at+1)+' / '+count,14,pale);
    if(p.at<count){
      const cells=shape(id,p.at,p.q);
      const left=min(...cells.map(pt=>pt[0])),right=max(...cells.map(pt=>pt[0])),bottom=max(...cells.map(pt=>pt[1]));
      for(const [a,b] of cells){
        const x=319+(a-(left+right)/2)*24,y=90+(b-bottom/2)*24;
        box(x-11,y-11,23,23,dyes[p.at]);box(x-11,y+8,23,4,'#3317227f');box(x-11,y-11,23,2,white);
        if(a===0&&b===0){disk(x,y,7,ink);disk(x,y,5,white)}
      }
      const leftCount=count-1-p.at;
      if(!leftCount)label(319,147,'Last piece',12,silver);
      else for(let i=0;i<leftCount;i++){
        const j=p.at+i+1;
        const next=shape(id,j,nextRotation(j,id));
        const midX=(min(...next.map(pt=>pt[0]))+max(...next.map(pt=>pt[0])))/2;
        const midY=max(...next.map(pt=>pt[1]))/2;
        const u=319+24*(i-(leftCount-1)/2);
        for(const [a,b] of next)box(u+(a-midX)*6-3,145+(b-midY)*6,5,5,dyes[j]);
      }
    }else{
      gear(319,92,28,t*.4);
    }
  }
  function gauges(id,p,tip){
    const {size,goal,totals,fits}=mix(id,p.counts);
    const colors=[mint,salmon,gold];
    wash(0,0,384,180,plum,shadow,ink);
    panel(4,6,157,168);
    for(let i=0;i<3;i++){
      const y=24+i*41;
      const [lo,hi]=goal[i],n=totals[i];
      const high=max(hi+2,n);
      const w=min(16,132/high);
      label(15,y,['Flow','Strength','Ring'][i],13,colors[i],'left');
      label(149,y,n+' / '+lo+(lo===hi?'':'–'+hi),13,fits[i]?mint:white,'right');
      box(15,y+9,135,12,ink);
      for(let j=0;j<high;j++)box(17+j*w,y+11,w-1,8,j<n?colors[i]:slate);
      edge(16+(lo-1)*w,y+8,(hi-lo+1)*w+1,14,pale,2);
    }
    const count=p.counts.reduce((a,b)=>a+b,0);
    label(81,149,'Pot   '+count+' / '+size,15,white);
    let m=0;for(const [i,n] of p.counts.entries())for(let j=0;j<n;j++)box(82-7*size+m++*14,160,12,4,metals[i].color);
    for(let i=0;i<4;i++){
      const y=27+i*42;
      const mat=metals[i];
      box(166,y-20,215,40,navy);
      box(166,y-20,215,1,cool);
      label(174,y-8,mat.name,13,mat.color,'left');
      for(let j=0;j<3;j++){
        if(!mat.values[j])continue;
        label(185+j*31,y+9,'FSR'[j]+' '+mat.values[j],13,colors[j]);
      }
      label(325,y,p.counts[i],16,white);
      for(const positive of [false,true]){
        const x=positive?360:290;
        const enabled=positive?count<size:p.counts[i];
        box(x-18,y-18,36,36,ink);
        box(x-17,y-17,34,33,enabled?(positive?dark:cedar):slate);
        box(x-17,y-17,34,2,enabled?(positive?mint:oak):cool);
        box(x-8,y-2,17,3,enabled?white:iron);
        if(positive)box(x-1,y-9,3,17,enabled?white:iron);
        if(tip===(positive?'add':'cut')+i)pin(x-17,y-17,35,34);
      }
    }
  }
  function blank(id,p,tip){
    const h=p.heat,hot=h>=7?pale:h>=4?'#ffa143':h?red:iron;
    const {left,possible}=hammer(id,p);
    g.drawImage(base,0,0);box(0,0,384,180,'#170e23b5');
    panel(4,3,376,39);
    label(35,23,'Undo',13,p.undo.length?white:cool);
    edge(9,8,53,29,iron);
    for(let i=0;i<9;i++){
      box(76+i*21,12,18,20,i<h?(i<3?red:i<6?oak:pale):slate);
      box(76+i*21,13,18,2,i<h?white:cool);
    }
    label(318,23,heatName(h)+' '+h,15,hot);
    for(let i=0;i<28;i++){
      box(10+i*3,134+i,344-i*3,1,ink);
      box(15+i*3,134+i,335-i*3,1,i<4?silver:i<7?iron:i<19?slate:navy);
    }
    box(68,119,250,17,ink);box(68,130,250,5,cedar);
    for(let i=0;i<5;i++){
      const x=90+i*51,n=left[i],y=116-n*8;
      const highlight=tip==='cell'+i;
      if(possible[i]){
        const py=56+sin(t*4)*2;
        for(let j=0;j<7;j++)box(x-6+j,py+j,13-j*2,1,highlight?white:gold);
      }
      box(x-25,y-2,51,20+8*n,ink);
      box(x-23,y,47,14+8*n,n?hot:iron);box(x-22,y,45,3,n?white:mint);
      box(x-22,126,45,6,n?orange:cool);
      for(let j=1;j<n;j++)box(x-20,y+j*8,41,1,'#9a422b98');
      if(n&&h)glow(x,y,28,orange);
      if(possible[i])edge(x-24,69,49,67,'#ffe99c99');
      disk(x,94,14,ink);disk(x,94,12,possible[i]?umber:slate);
      label(x,95,n,17,n?white:mint);
      if(highlight)pin(x-23,66,47,70);
    }
    for(let i=0;i<7;i++)bolt(93+i*40,150,iron);
    if(targets[id]){
      box(50,157,284,22,ink);
      label(192,168,p.moves+(p.moves===1?' move':' moves')+'   ·   '+targets[id]+' or fewer saves 1 metal',13,p.moves<=targets[id]?pale:silver);
    }
    if(p.sunk.some(n=>n>0)&&h)for(let i=0;i<22;i++){
      const f=(t*.35+i/22)%1;
      box(73+i*71%248+f*9,135-f*85,1,2,i%2?pale:orange);
    }
  }
  return (s,ctx,now,kind)=>{
    t=now;g.save();
    if(kind==='pipe')pipeRun(s.job,s.work,s.tip);
    else if(kind==='mix')gauges(s.job,s.work,s.tip);
    else if(kind==='wax')waxTray(s.job,s.work,s.tip);
    else if(kind==='hit')blank(s.job,s.work,s.tip);
    else shop(s);
    g.restore();
  };
}
export function drawForge(canvas,s,ctx,t,kind){
  if(!stored.has(canvas))stored.set(canvas,studio(canvas));
  stored.get(canvas)(s,ctx,t,kind);
}
