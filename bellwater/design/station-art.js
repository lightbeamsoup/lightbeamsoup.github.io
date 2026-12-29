// High Station, looking down the line toward the first three bells.
// A study for Visit. Both dedications keep the observatory and the same train.
export function paintStation(canvas,freight=false,dusk=false){
  if(canvas.width!==384)canvas.width=384;
  if(canvas.height!==180)canvas.height=180;
  const c=canvas.getContext('2d'),{abs,round,sqrt,sin,cos,PI,min,max}=Math;
  c.save();
  c.imageSmoothingEnabled=false;
  let seed=711;
  const rand=n=>Math.floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  const tint=(a,b)=>dusk?b:a;
  const ink=tint('#15273a','#0c1733'),deep=tint('#24415a','#202b4c'),stone=tint('#446077','#424c71'),
    frost=tint('#93b6bf','#8388a9'),light=tint('#fff7dc','#ffe6b1'),gold=tint('#ffc15c','#ffb453'),
    wood=tint('#c1713c','#a35243'),rust=tint('#844034','#683347'),shade=tint('#4d303a','#382440'),
    green=tint('#177676','#215377'),teal=tint('#54c1b1','#5493a2'),ice=tint('#e4feff','#96d5ef'),
    mint='#79ffdc',red='#db483b',sun='#fff8b7';
  function box(x,y,w,h,k){c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))}
  function line(x,y,u,v,k,w=1){
    const n=max(abs(round(u-x)),abs(round(v-y)),1);
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,k);
  }
  function oval(x,y,r,h,k){
    for(let j=-h;j<=h;j++){
      const a=round(r*sqrt(1-j*j/(h*h)));box(x-a,y+j,2*a+1,1,k);
    }
  }
  function glow(x,y,r,k){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');box(x-r,y-r,r*2,r*2,g);
  }
  function spark(x,y,r,k){
    box(x-r,y,2*r+1,1,k);box(x,y-r,1,2*r+1,k);box(x,y,1,1,sun);
  }
  function lamp(x,y){
    box(x-3,y-5,7,10,ink);box(x-4,y-5,9,2,ink);box(x-3,y-5,5,1,gold);
    box(x-2,y-3,5,6,gold);box(x-1,y-3,2,5,sun);
    glow(x,y,dusk?19:10,'#ffae4996');box(x-1,y-2,2,4,'#ffffdb');
  }
  function wheel(x,y,r){
    oval(x,y,r,r,ink);oval(x,y,r-2,r-2,wood);oval(x,y,r-3,r-3,deep);
    for(let i=0;i<8;i++)line(x,y,x+(r-3)*sin(PI*i/4),y+(r-3)*cos(PI*i/4),wood);
    oval(x,y,2,2,gold);box(x,y,1,1,ink);
  }
  function plume(x,y,n){
    for(let i=0;i<n;i++){
      const u=x+i*i*.26,v=y-i*3+rand(3),w=3+i;
      oval(u,v,w,3+round(i/2),tint('#fff9e3b0','#dcbbd197'));
      oval(u-1,v-3,w-1,2+round(i/3),tint('#fffdf8da','#fadaccc4'));
    }
  }
  // Light the far side of each ridge with the same low sun.
  const sky=c.createLinearGradient(0,0,0,95);
  sky.addColorStop(0,tint('#297ec5','#101c47'));sky.addColorStop(.43,tint('#85d7eb','#714886'));
  sky.addColorStop(.82,tint('#ffdfac','#ff885c'));sky.addColorStop(1,'#ffc97a');
  box(0,0,384,180,sky);
  for(let i=0;i<103;i++){
    const x=rand(384),y=rand(49);
    if(dusk){box(x,y,1,1,'#effbffbc');if(i%17===0)spark(x,y,1,'#ffe8ab')}
  }
  for(let i=0;i<26;i++){
    const x=rand(415)-46,y=rand(59)+5;
    for(let j=0;j<4;j++)box(x+rand(14),y-j*2,rand(34)+10,2,tint('#fffdee6a','#ef8c8663'));
    box(x-5,y+2,rand(32)+11,1,tint('#fffff6d1','#ffbd9171'));
  }
  glow(157,33,57,tint('#fff1aec7','#ffceb075'));
  oval(157,33,12,12,tint('#fffedc','#ffebbf'));
  if(dusk){oval(162,30,3,2,'#ffd2a7');oval(154,38,2,2,'#ffdab4')}
  glow(157,33,21,'#fff6cb8c');
  for(let layer=0;layer<3;layer++){
    const ridge=layer===0?[[0,61],[85,15],[119,44],[135,33],[163,64],[197,43],[218,17],[249,57],[299,24],[384,50]]:
      layer===1?[[0,21],[57,80],[100,46],[129,71],[147,58],[175,81],[246,33],[308,79],[384,23]]:
      [[0,61],[68,47],[130,83],[163,97],[254,68],[303,81],[384,41]];
    let yNoise=0;
    for(let i=1;i<ridge.length;i++){
      const [a,b]=ridge[i-1],[u,v]=ridge[i];
      const side=(v>b)===(a<157);
      for(let x=a;x<u;x++){
        yNoise=yNoise*.83+rand(3)-1;
        const y=round(b+(v-b)*(x-a)/(u-a)+yNoise+1.3*sin(x*.43));
        const rock=[tint('#6699b7','#645889'),tint('#46778f','#413e70'),tint('#285a70','#2b3157')][layer];
        const face=[tint('#98c1cb','#aa7590'),tint('#6898a1','#744b75'),tint('#367587','#503759')][layer];
        box(x,y,1,130-y,side?face:rock);
        if(layer<2){
          const snow=max(0,round((58-layer*6-y)*(.53+.17*sin(x*.31)) +sin(x*.73)*3+rand(4)-2));
          box(x,y,1,snow,side?tint('#fff7da','#ffc3a2'):tint('#c6e9f7','#ac91bf'));
          if(snow>4)line(x,y+snow,x+(side?1:-1)*3,y+snow+rand(8),face);
          if(rand(4)===0)box(x,y,1,rand(3)+1,side?light:frost);
        }else if(rand(3)===0)box(x,y-rand(5),1,8,rock);
      }
    }
    for(let i=0;i<42;i++){
      const x=rand(416)-35,y=layer*17+53+rand(15);
      box(x,y,13+rand(33),1+rand(2),tint('#f4fbec51','#ffb5a447'));
    }
  }
  for(const [x,y] of [[129,33],[140,40],[175,23],[181,20]]){
    line(x-3,y-1,x,y+1,stone);line(x,y+1,x+3,y-1,stone);
  }
  function spruce(x,y,h,k){
    box(x-1,y-h,2,h,k);
    for(let j=1;j<h;j++){
      const w=round(j*.18*(1+(j%7)/10));
      box(x-w,y-h+j,w*2+1,1,k);
      if(j%7===6)box(x-w,y-h+j+1,w,1,stone);
    }
  }
  for(let i=0;i<65;i++){
    const x=rand(384);
    spruce(x,110,min(93,14+abs(x-155)*.35+rand(18)),i%2?deep:ink);
  }
  // Three unequal incisions in the hanging bronze. The pressure dial sits
  // directly below the bell. A little red wind vane always points uphill.
  function observatory(x){
    box(x-27,54,55,70,ink);box(x-24,54,49,61,stone);
    for(let j=0;j<9;j++)for(let i=0;i<4;i++)
      box(x-24+12*i,56+j*6,11,5,rand(2)?deep:stone);
    box(x-16,52,33,34,ink);oval(x,55,16,12,ink);
    for(const d of [-23,19]){
      box(x+d,48,5,45,shade);box(x+d+1,48,3,45,wood);box(x+d+1,49,1,42,gold);
      for(const y of [50,75,84]){
        box(x+d-1,y,7,5,ink);box(x+d,y,6,3,wood);box(x+d,y,5,1,gold);
      }
    }
    box(x-2,7,5,25,ink);box(x-1,8,2,18,gold);
    line(x-10,12,x+15,12,ink,2);line(x-8,12,x+16,12,gold);
    for(let j=-4;j<=4;j++)box(x+10,12+j,9-2*abs(j),1,gold);
    for(let j=0;j<15;j++)box(x-j-2,9+sin(j/4),1,6-j%3,red);
    oval(x,7,2,2,ink);oval(x,6,2,2,gold);spark(x,5,2,sun);
    for(let y=0;y<27;y++){
      const w=round(26*sqrt(1-((y-26)/27)**2));
      box(x-w-1,18+y,2*w+3,1,ink);
      box(x-w+1,18+y,2*w-1,1,green);box(x-w*.37,18+y,w*1.22,1,teal);
      if(y%6===4)box(x-w,18+y,w*2,1,deep);
      for(const f of [-.72,-.32,.32,.72]){
        box(x+w*f-1,18+y,3,1,deep);box(x+w*f+1,18+y,1,1,ice);
      }
      box(x+w-1,18+y,2,1,light);
    }
    for(const y of [41,87]){
      box(x-31,y,63,7,ink);box(x-29,y+1,59,3,wood);box(x-29,y+1,59,1,gold);
      for(let j=-26;j<=26;j+=8)box(x+j,y+3,3,3,rust);
    }
    box(x-2,44,5,12,wood);oval(x,80,4,5,gold);
    for(let j=0;j<24;j++){
      const n=j<7?round(sqrt(49-(j-7)**2))+1:8+max(0,j-14)*.65;
      box(x-n,53+j,2*n+1,1,rust);box(x-n*.6,53+j,1.6*n,1,wood);
      box(x+n*.35,53+j,n*.5,1,gold);box(x+n*.49,53+j,1,1,sun);
      if(j===6||j===19||j===23)box(x-n,53+j,2*n+1,1,gold);
    }
    box(x-15,76,31,3,gold);box(x-14,77,29,1,light);
    glow(x,68,21,'#ffb33971');
    for(const [u,h] of [[-4,4],[0,8],[4,6]]){
      box(x+u-1,70-h,3,h+1,rust);box(x+u,70-h,1,h,mint);
    }
    for(let i=-1;i<=1;i++)lamp(x+i*17,90);
    oval(x,105,12,12,ink);oval(x,105,10,10,wood);oval(x,105,9,9,light);
    for(let i=-4;i<=4;i++)box(x+sin(i*.5)*7,105-cos(i*.5)*7,1,2,shade);
    line(x,105,x+5,100,red,2);oval(x,105,2,2,deep);
    for(let i=0;i<12;i++)spruce(x-41+rand(21),125,32+rand(39),i%2?deep:ink);
  }
  observatory(44);
  // The local locomotive still works both schedules.
  function train(){
    plume(117,70,9);
    box(86,106,287,6,ink);
    for(let x=176;x<330;x+=54){
      box(x,80,51,29,ink);box(x+2,83,47,21,green);box(x+2,85,47,1,gold);
      box(x+1,101,49,2,teal);
      for(let i=0;i<5;i++){
        box(x+4+i*9,87,7,11,deep);box(x+5+i*9,88,5,8,light);
        box(x+8+i*9,91,2,5,wood);
      }
      box(x-1,79,53,3,ink);box(x,79,51,1,frost);
    }
    box(93,94,79,18,ink);
    for(const x of [103,121,140,159])wheel(x,110,9);
    line(119,109,157,113,ink,3);line(119,109,157,113,gold);
    box(95,83,58,22,ink);box(98,85,49,5,stone);box(98,85,48,1,frost);
    for(const x of [102,127,138]){box(x,83,3,20,wood);box(x,84,1,17,gold)}
    box(114,71,7,16,ink);box(115,72,2,14,stone);box(112,68,11,7,ink);box(113,70,9,2,wood);
    oval(132,82,5,4,ink);box(128,81,9,2,gold);
    box(145,74,26,31,ink);box(147,77,22,25,red);
    box(141,72,34,5,ink);box(142,72,31,1,gold);
    for(const x of [149,159]){
      box(x,80,9,13,shade);box(x+1,81,7,10,light);box(x+1,81,7,2,gold);
    }
    oval(152,87,2,2,stone);box(150,89,5,3,deep);
    box(93,101,81,4,ink);box(94,102,79,2,red);
    box(89,87,8,15,ink);lamp(92,89);glow(93,88,16,'#ffb33e92');
    for(let i=0;i<10;i++)box(94-i,107+i,7+i,1,i%3?rust:red);
    for(const x of [123,130,137])box(x,95,4,2,gold);
  }
  train();
  for(const [y,h,k] of [[117,5,ink],[118,1,gold],[122,35,stone],[154,26,ink]])box(0,y,384,h,k);
  for(let y=122;y<154;y+=5)for(let x=-(y%2)*12;x<384;x+=24){
    box(x,y,23,1,deep);box(x,y,1,5,deep);box(x+2,y+1,12+rand(10),1,frost);
  }
  for(let i=0;i<66;i++)box(rand(384),124+rand(29),rand(16)+2,1,'#f5be7f65');
  if(dusk)for(const x of [44,92,178,210,260,333,375]){
    glow(x,124,21,'#f885502f');
    for(let j=0;j<10;j++)box(x-10+rand(13),122+rand(21),rand(12)+3,1,'#f499553d');
  }
  box(0,153,384,2,wood);box(0,153,384,1,gold);
  for(let x=0;x<384;x+=34){
    box(x,157,33,10,deep);box(x,157,32,1,stone);
    box(x+15,168,33,10,deep);box(x+16,168,31,1,stone);
  }
  for(let x=8;x<384;x+=62){
    box(x,155,18,25,ink);box(x+2,157,14,23,stone);box(x+4,159,10,21,deep);
    for(const d of [4,12])box(x+d,157,2,2,gold);
    box(x+7,165,4,15,ink);
  }
  function traveler(x,y,coat,hair,hat,child=false,wave=false,right=false){
    c.save();c.translate(x,y);
    if(right)c.scale(-1,1);
    if(child)c.translate(0,6);
    oval(0,child?-6:0,9,2,'#0a173979');
    const foot=child?-6:0;
    box(-5,-11,4,11+foot,ink);box(1,-11,4,11+foot,ink);
    box(-6,foot-2,4,2,ink);box(2,foot-2,4,2,ink);
    box(-6,-18,13,11,ink);box(-5,-17,11,9,coat);
    box(-4,-15,1,6,light);box(3,-14,2,6,'#111c4266');
    oval(0,-22,7,6,ink);oval(0,-23,6,5,hair);
    box(-5,-24,9,6,'#ffbb78');box(-5,-24,9,1,'#c57a51');box(-4,-22,2,2,ink);
    box(3,-24,2,4,hair);
    if(hat){
      box(-7,-30,14,6,ink);box(-6,-29,12,4,hat);box(-9,-26,16,3,ink);
      box(-8,-26,14,1,gold);box(-2,-28,3,2,gold);
    }else{
      oval(4,-20,3,6,hair);box(-5,-27,8,2,light);box(5,-18,2,2,gold);
    }
    box(-6,-18,12,3,ink);box(-5,-18,10,2,coat===red?gold:red);
    if(wave){
      line(-6,-15,-11,-22,ink,5);line(-5,-15,-10,-21,coat,3);
      box(-12,-25,5,5,ink);box(-11,-24,3,3,'#ffbb78');
    }else{
      box(-6,-14,4,7,ink);box(-5,-14,3,4,coat);box(-5,-10,3,2,'#ffbb78');
    }
    c.restore();
  }
  function column(x){
    box(x-5,59,11,75,ink);box(x-3,64,7,65,green);box(x-3,65,2,65,teal);
    for(const y of [65,71,111,125]){
      box(x-6,y,13,6,ink);box(x-5,y+1,11,3,wood);box(x-4,y+1,9,1,gold);
    }
    lamp(x,75);
  }
  function concourse(x){
    // A glazed barrel vault and a clock over the arrivals board.
    box(208,62,176,64,'#122046a6');
    for(let u=214;u<380;u+=30){
      oval(u+10,84,12,12,ink);box(u-2,84,25,40,ink);
      oval(u+10,84,10,10,gold);box(u,84,21,25,light);
      for(let j=0;j<3;j++)box(u+1+j*7,84,5,24,tint('#99dfd5','#ffc375'));
      box(u+9,73,2,39,wood);box(u,84,21,2,wood);
      glow(u+10,86,19,'#ffce5370');
    }
    box(211,113,174,9,deep);box(210,112,174,2,gold);
    for(let j=0;j<=42;j++){
      const w=round(sqrt(1-((42-j)/43)**2)*94);
      box(x-w-3,18+j,2*w+7,1,ink);box(x-w,18+j,2*w+1,1,green);
      box(x-w+2,18+j,round(w*1.07),1,tint('#5ac8b7','#3888a4'));
      if(j%8===6)box(x-w,18+j,2*w+1,1,deep);
      if(j%8===7)box(x-w+2,18+j,2*w-4,1,teal);
      for(let f=-4;f<=4;f++){
        const u=x+f*w*.2;
        box(u-2,18+j,5,1,deep);box(u-1,18+j,1,1,light);
      }
      box(x-w,18+j,3,1,ice);box(x+w,18+j,2,1,gold);
    }
    box(x-4,8,9,12,ink);box(x-2,9,5,11,wood);box(x-1,10,2,8,gold);
    spark(x,7,3,light);
    box(x-100,59,201,9,ink);box(x-98,60,197,4,wood);box(x-96,60,193,1,gold);
    for(let u=x-94;u<383;u+=7)box(u,63,3,3,gold);
    for(const u of [208,256,334,380]){
      line(u,85,u-16,67,ink,3);line(u,85,u+16,67,ink,3);
      line(u,83,u-14,67,wood);line(u,83,u+14,67,wood);column(u);
    }
    for(const [r,k] of [[23,ink],[21,gold],[20,wood],[18,shade],[16,light]])oval(x,51,r,r,k);
    for(let i=0;i<12;i++){
      const dx=sin(i*PI/6),dy=cos(i*PI/6);
      line(x+dx*12,51+dy*12,x+dx*15,51+dy*15,ink);
    }
    line(x,51,x-8,45,ink,2);line(x,51,x+6,41,ink,2);oval(x,51,2,2,red);
    glow(x,51,21,'#ffb73749');
    for(const u of [x-27,x+26])box(u,65,2,15,ink);
    box(x-33,77,67,29,ink);box(x-32,78,65,27,wood);box(x-31,79,63,25,deep);
    for(let j=0;j<4;j++){
      const y=81+j*6;
      box(x-30,y,61,5,ink);box(x-28,y+1,3,3,[mint,gold,red,mint][j]);
      for(let u=x-22;u<x-16+rand(11);u+=3)box(u,y+1,2,2,light);
      for(let u=x+9;u<x+29;u+=4)box(u,y+1,3,3,gold);
    }
    for(let j=0;j<3;j++){
      const u=216+j*57;
      box(u,120,32,10,ink);box(u+1,121,30,3,wood);box(u+1,125,30,3,wood);
      for(const d of [3,26])box(u+d,129,3,6,ink);
    }
    traveler(218,138,teal,wood,red,true);
    traveler(240,136,red,shade,deep);
    traveler(327,137,green,ink,green,false,false,true);
    traveler(364,136,wood,ink,red,true);
    traveler(298,144,stone,ink,stone);
  }
  function crate(x,y,w){
    box(x,y-w,w,w,ink);box(x+2,y-w+2,w-4,w-4,wood);
    line(x+2,y-w+2,x+w-4,y-4,rust,2);line(x+2,y-4,x+w-4,y-w+2,gold,2);
    box(x+1,y-w+1,w-2,1,gold);box(x+2,y-3,w-4,1,rust);
  }
  function hall(){
    // The traveling crane spans the ends of two independent lines.
    plume(339,42,9);box(331,38,16,64,ink);box(333,39,12,62,rust);
    for(let y=39;y<72;y+=6)box(333,y,8,2,wood);
    box(328,36,22,6,ink);box(329,37,20,2,wood);
    for(let x=230;x<384;x+=48){
      box(x,82,48,42,shade);box(x+2,84,44,36,rust);
      for(let j=0;j<48;j++){
        const y=round(81-j*.42);
        box(x+j,y,1,86-y,ink);box(x+j,y+1,1,1,gold);
        box(x+j,y+5,1,83-y,stone);
      }
      for(let j=0;j<4;j++){
        const u=x+4+10*j;
        box(u,89,9,19,ink);box(u+1,90,7,16,gold);
        box(u+1,92,7,11,light);box(u+3,90,2,18,rust);box(u,97,9,2,rust);
      }
      box(x,112,48,3,ink);
    }
    for(const x of [222,372]){
      box(x-6,49,13,80,ink);box(x-4,51,9,77,rust);box(x-1,51,3,75,red);
      line(x-3,78,x-25,52,ink,5);line(x+4,78,x+25,52,ink,5);
      line(x-3,78,x-25,52,gold);line(x+4,78,x+25,52,gold);
      for(let y=87;y<=119;y+=7)box(x-4,y,9,2,wood);
      box(x-13,122,26,9,ink);box(x-12,123,24,3,gold);
      for(const u of [-8,8])wheel(x+u,131,6);
      lamp(x,80);
    }
    for(let x=186;x<=366;x+=20){
      line(x,49,x+10,33,ink,4);line(x+10,33,x+20,49,ink,4);
      line(x,49,x+10,33,red,2);line(x+10,33,x+20,49,wood,2);
    }
    for(const y of [29,49]){
      box(180,y,205,7,ink);box(182,y+1,202,4,red);box(183,y+1,200,1,gold);
      for(let x=186;x<385;x+=10)box(x,y+3,2,2,shade);
    }
    for(const x of [186,381]){box(x-2,18,5,11,ink);lamp(x,19)}
    const x=276;
    box(x-26,38,52,20,ink);box(x-24,40,48,15,wood);box(x-24,40,48,2,gold);
    for(let i=0;i<5;i++)box(x-18+i*3,45,2,7,shade);
    box(x-19,58,27,11,ink);box(x-17,58,22,8,red);box(x-17,58,22,2,gold);
    wheel(x+9,44,13);
    for(const u of [-6,5]){box(x+u,61,2,17,ink);box(x+u,63,1,14,gold)}
    oval(x,78,6,6,ink);oval(x,78,4,4,wood);oval(x,78,2,2,gold);
    for(const u of [-21,20]){
      line(x,80,x+u,95,ink,3);line(x,80,x+u,95,gold);
    }
    // Two different seals, one consignment.
    oval(x,137,31,3,'#0c163a82');
    box(x-24,93,49,32,ink);box(x-22,95,45,28,wood);
    for(let j=0;j<6;j++)box(x-22,96+j*5,45,1,rust);
    for(const u of [-19,17]){
      box(x+u,94,4,30,shade);box(x+u+1,94,2,30,gold);
    }
    box(x-15,99,32,20,shade);box(x-14,100,30,18,light);
    oval(x-7,109,6,6,red);box(x-10,108,7,2,light);box(x-8,106,3,6,light);
    for(let j=-6;j<=6;j++)box(x+7-6+abs(j),109+j,13-2*abs(j),1,green);
    line(x+4,110,x+8,106,light);line(x+7,112,x+10,109,light);
    crate(345,131,23);crate(322,133,23);crate(342,110,21);
    traveler(316,139,green,ink,wood,false,true);
    traveler(207,140,red,wood,deep);
    wheel(359,133,14);
  }
  if(freight)hall();else concourse(295);
  // The approach and the people who bring the last watch home.
  for(const x of [69,84,99,114,129,144,159,174]){
    box(x,115,3,16,ink);box(x,117,1,10,wood);
  }
  box(65,117,112,3,ink);box(65,117,112,1,gold);
  for(const x of [70,175]){
    box(x-2,92,5,42,ink);box(x-1,92,1,39,wood);
    box(x-4,127,9,6,ink);box(x-3,128,7,1,gold);lamp(x,92);
  }
  traveler(37,146,wood,shade,green,false,false,true);
  traveler(56,145,green,shade,red,true);
  if(freight){
    crate(83,149,25);crate(101,150,19);wheel(135,137,12);
    traveler(185,148,wood,shade,red,false,true,true);
    crate(246,155,16);crate(226,155,20);
  }else{
    traveler(100,147,red,ink,green,false,false,true);
    traveler(138,147,teal,wood,null,true,true);
    traveler(181,152,green,gold,null);
    for(const x of [111,187,267,344]){
      box(x+2,138,10,6,ink);box(x,141,15,11,ink);box(x+1,142,13,8,wood);
      for(const u of [3,10])box(x+u,142,2,8,gold);
    }
  }
  for(const side of [0,384]){
    for(let i=0;i<17;i++)spruce(side+rand(36)-18,192,20+rand(60),i%2?ink:deep);
    for(let i=0;i<43;i++){
      const x=side+rand(125)-62,y=158+rand(18)+abs(x-side)*.27;
      oval(x,y,7,4,ink);oval(x-2,y-2,5,2,stone);box(x-2,y-4,5,1,ice);
    }
  }
  c.restore();
}
