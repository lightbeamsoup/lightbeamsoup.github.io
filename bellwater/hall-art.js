// Guildhall, looking across the old ferry table towards the viaduct.
// A single image at a time. The scene holds no independent game state.
import {ship,skyProgress,officeColors} from './skyline.js?v=57';
import {brushes} from './craft-art.js?v=11';
import {guildPalette} from './company-art.js?v=51';

const ink='#181c32',edge='#302338',wood='#613747',oak='#9d5646',pine='#d68850',
  gold='#efb656',lit='#ffebac',teal='#339590',foam='#81d5b9',coral='#e45b44',
  navy='#24334c',paper='#eed19a';

// Match the register's coats, hair and hats even at figure scale.
const palette={
  ...guildPalette,
  Osa:['#903b2b','#59202d','#769b51','#c97e5f','straw'],
  Iven:['#dbb46e','#8d6834','#5568a7','#f1b57b','scarf'],
  Brin:['#613637','#3e2c38','#be5e36','#aa5b39','goggles'],
  Sella:['#d4c791','#87634a','#4a8a7e','#d98967','band']
};
const rugs={
  1:['#643a3f','#784242',pine],2:['#733d3d','#874640',paper],
  3:['#255659','#286365',gold],4:['#1a4e58','#255b61',foam]
};
const skies={
  dawn:['#635583','#c2748b','#f7b980','#fff1bf'],
  morning:['#367ba2','#63b4c2','#a4dfd7','#ffefbc'],
  afternoon:['#275d89','#69c0d4','#b1dfde','#efe3aa'],
  dusk:['#2a3660','#755b8a','#e58779','#ffcc7b'],
  night:['#141932','#1e304e','#325272','#6b7b8c']
};

// Also used at larger scale in the trophy wall's key.
function trophy({box:r,disc,line},{project,bonus},x,y){
  const color={timber:'#9cd873',flour:'#ffcb50',rescue:'#ff7660',survey:'#85dbff',ore:'#cfafff',repair:'#5af5c4'}[bonus];
  r(x-7,y-6,15,13,edge);r(x-6,y+5,13,2,gold);r(x-4,y+5,9,1,color);
  switch(project){
    case 'road':
      r(x-1,y-4,2,9,gold);r(x-3,y-4,7,5,color);r(x-4,y-5,9,1,paper);r(x,y-3,1,2,lit);break;
    case 'garden':
      r(x,y-4,1,9,gold);r(x-4,y-2,4,3,color);r(x+1,y-4,4,3,color);r(x-4,y+2,9,2,color);break;
    case 'watch':
      disc(x,y,5,color);disc(x,y,2,edge);r(x-1,y-5,2,3,lit);r(x-1,y+3,2,2,lit);break;
    case 'wire':
      for(const i of [-4,4])r(x+i,y-4,2,9,gold);
      line(x-5,y-4,x,y-1,color,2);line(x,y-1,x+5,y-4,color,2);break;
    case 'launch':
      r(x-5,y+1,11,2,color);r(x-4,y+3,9,1,color);r(x-3,y-2,6,3,lit);r(x,y-5,2,3,gold);break;
    case 'kite':
      for(let j=-3;j<=3;j++)r(x-3+Math.abs(j),y-2+j,7-2*Math.abs(j),1,color);
      line(x,y+1,x+3,y+4,paper);break;
    case 'beacon':
      r(x-2,y-4,5,9,gold);r(x-4,y-4,9,4,color);r(x-1,y-3,3,2,lit);r(x-3,y+2,7,2,paper);break;
    case 'commons':
      r(x-5,y-2,11,7,gold);r(x-3,y-1,7,4,edge);r(x-6,y-4,13,4,color);
      for(let i=-4;i<=4;i+=4)r(x+i,y-4,2,4,lit);
      break;
    case 'archive':
      r(x-5,y-3,11,8,color);r(x-4,y-4,9,7,paper);r(x,y-4,1,9,oak);r(x+2,y-4,2,5,color);break;
  }
}

export function paintTrophy(canvas,site){
  trophy(brushes(canvas),site,7,6);
}

// The insignia match the Guildmaster desk. The bottom braid gains one
// stitch per posted squad, gold for formed teams and indigo for vacancies.
export function paintPennant(canvas,{id,posted,formed,master}){
  const {box:r,line,disc}=brushes(canvas);
  const base={home:'#196963',crossing:'#a04631',high:'#445184'}[id];
  r(0,0,25,3,oak);r(1,0,23,1,gold);
  for(const x of [1,23])disc(x,1,1,lit);
  for(let y=2;y<34;y++){
    const inset=Math.max(0,y-24);
    r(2+inset,y,21-inset*2,1,ink);
    if(y<33)r(3+inset,y,19-inset*2,1,gold);
    if(y<32)r(4+inset,y,17-inset*2,1,base);
  }
  r(5,3,2,20,'#fff0bd29');r(18,3,2,20,'#150e3033');
  for(const x of [5,17])r(x,1,3,4,base);
  if(id==='home'){
    disc(12,12,5,gold);r(7,12,11,4,gold);r(6,16,13,2,lit);
    r(11,5,3,2,lit);r(9,10,2,5,lit);r(11,18,3,2,gold);
  }else if(id==='crossing'){
    r(5,14,15,2,gold);r(6,16,2,3,lit);r(17,16,2,3,lit);
    line(6,13,11,8,lit,2);line(12,8,17,13,lit,2);r(12,9,1,5,gold);
    for(const x of [8,12,16])r(x,18,3,1,foam);
  }else{
    line(5,17,10,10,lit,2);line(10,10,14,17,gold,2);
    line(12,12,15,7,lit,2);line(15,7,19,17,gold,2);
    r(5,18,16,1,lit);r(15,10,2,2,lit);
  }
  for(let i=0;i<posted;i++)r(11-(posted-1)*1.5+i*3,22,2,2,i<formed?lit:ink);
  if(master){disc(12,27,2,ink);disc(12,27,1,foam);r(12,26,1,1,lit)}
}

export function paintHall(canvas,h,t=0){
  const brush=brushes(canvas);
  const {c,box:r,line,disc,glow,cog}=brush;
  const {age,phase,weather}=h;
  const dark=phase==='night',sunset=phase==='dusk'||phase==='dawn';
  const oval=(x,y,w,height,z)=>disc(x,y,w,z,height);
  const shine=(x,y,rad,col='#ffab45')=>glow(x,y,rad,col+'8a');
  let seed=779950;
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function grad(y,height,...colors){
    const g=c.createLinearGradient(0,y,0,y+height);
    colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z));
    r(0,y,384,height,g);
  }
  function light(x,y,blue=false){
    const col=blue?foam:gold;
    r(x-3,y-5,7,10,ink);r(x-2,y-4,5,8,col);r(x-4,y-5,9,2,oak);
    r(x-1,y-2,3,5,lit);r(x-2,y+5,5,1,oak);
    shine(x,y,(dark?22:15)+Math.sin(4*t+x),blue?'#73ffd8':'#ffad38');
  }
  function sky(){
    grad(0,100,...(skies[phase]||skies.afternoon));
    if(dark)for(let i=0;i<70;i++)r(101+rng()*178,rng()*60,1,1,'#ffedb8ac');
    const sun=age===4?215:211;
    oval(sun,48,13,13,dark?'#d9ffff':'#fff1b4');shine(sun,48,36,dark?'#81f3ff':undefined);
    if(dark)oval(sun+5,44,11,11,'#243b59');
    for(let i=0;i<7;i++){
      const x=105+rng()*166,y=30+rng()*28;
      for(let j=0;j<3;j++)oval(x+10*j,y+j%2*2,13,2,'#ffe2c333');
    }
    for(let x=92;x<288;x++){
      const v=63+10*Math.sin(x/15)+Math.cos(x/3)*2;
      r(x,v,1,46,dark?'#293950':sunset?'#826086':'#627798');
      r(x,v,1,2,dark?'#44657a':'#e0ebda');
      r(x,v+12+Math.sin(x/8)*5,1,24,'#2f485e');
    }
    grad(85,15,'#5891a6','#233d59');
    for(let i=0;i<85;i++)r(103+rng()*172,86+rng()*11,1+rng()*7,1,i%3?'#9ce3eb90':'#eeb66b6c');
    if(h.car){
      for(let x=93;x<284;x+=39){
        r(x,79,7,16,navy);
        for(let j=0;j<16;j++){
          const height=Math.max(3,14-4*Math.sqrt(j));
          r(x+7+j,79,1,height,navy);r(x+38-j,79,1,height,navy);
        }
      }
      r(98,76,185,4,ink);r(98,76,185,1,pine);
      // Center the engine in a clear pane in the reduced-motion still.
      const head=-36+Math.floor(10*t+(age===2?91:150))%322;
      // The steam engine survives in the teaching hall. The original
      // car colors still run on the quiet interurban service.
      if(age===2){
        const front=head+108;
        r(front,66,19,10,ink);r(front+1,63,8,8,navy);r(front+3,65,4,4,lit);
        r(front+13,61,4,7,ink);r(front+12,61,6,1,gold);r(front+9,70,10,2,pine);
        for(let i=0;i<5;i++){
          const f=(t*.4+i/5)%1;
          disc(front+14-f*23,60-f*14,Math.round(1+f*3),'#ffe9ce80');
        }
      }
      for(let i=0;i<(age===2?4:5);i++){
        const x=head+i*27;
        r(x,67,25,9,ink);
        if(h.car==='people'){
          r(x+1,69,23,6,teal);
          for(let n=3;n<22;n+=5)r(x+n,70,3,3,lit);
        }else{
          r(x,65,24,9,oak);r(x+2,66,20,1,pine);
          for(let j=0;j<23;j+=7)r(x+j,67,2,7,wood);
        }
      }
    }
    if(h.dedication){
      r(203,89,46,4,wood);
      if(h.dedication==='freight'){
        r(230,62,4,28,edge);line(211,72,231,64,ink,2);r(214,70,1,12,ink);
        r(209,79,10,8,pine);r(209,82,10,2,wood);r(211,80,2,2,lit);r(215,80,2,2,lit);
      }else{
        r(217,83,19,4,teal);r(219,87,2,3,oak);r(232,87,2,3,oak);
        r(210,79,3,11,edge);r(238,79,3,11,edge);
        r(207,76,36,4,teal);r(206,80,38,1,lit);r(224,77,5,2,paper);
      }
    }
    if(h.ascent){
      const n=skyProgress(h.ascent);
      line(98,32,284,41,ink);line(98,34,284,43,oak);
      const cx=n?141+14*Math.cos(t*.38):128,cy=Math.round(32+(cx-98)/21);
      r(cx-1,cy,2,6,ink);r(cx-6,cy+5,12,8,ink);r(cx-5,cy+6,10,6,teal);
      r(cx-4,cy+7,3,3,lit);r(cx+1,cy+7,3,3,lit);
      if(n>=2)ship(brush,192+Math.sin(t*.24)*10,48,13,h.ascent.lane==='ridge'?coral:teal,dark,t);
    }
    if(weather==='mist')grad(60,39,'#9bbfcc11','#efefe5a8','#b3d8e015');
    if(weather==='rain'||weather==='snow'){
      r(94,23,200,74,'#46597856');
      const rain=weather==='rain';
      for(let i=0;i<85;i++){
        const x=93+rng()*188,y=21+(rng()*74+t*(rain?42:15))%74;
        if(rain)line(x,y,x-2,y+5,'#b7eafb96');else r(x+Math.sin(y*.14)*2,y,2,2,'#fffbebc1');
      }
    }
  }
  function beam(x,y,w,h){
    r(x,y,w,h,ink);r(x+1,y+1,w-2,h-3,wood);r(x+2,y+2,w-4,1,oak);r(x+2,y+2,1,h-5,oak);
  }
  function ferryShed(){
    for(let j=0;j<2;j++){
      const x=j?283:0;
      r(x,0,103,119,edge);
      for(let i=0;i<18;i++){
        r(x,i*7,103,6,i%2?wood:'#713d41');
        for(let k=1;k<81;k+=23)r(x+k,i*7+3,8+rng()*10,1,'#b5674b77');
      }
    }
    for(const x of [103,146,191,236,279])beam(x-4,0,9,100);
    beam(99,58,184,6);beam(94,95,195,10);
    for(let x=103;x<280;x+=45){
      line(x,13,x+16,38,ink,5);line(x+44,13,x+28,38,ink,5);line(x,95,x,121,ink,4);
    }
    for(let x=0;x<384;x+=49){
      r(x,102,48,22,wood);r(x+1,103,44,17,edge);r(x+3,106,40,14,'#4d3040');
    }
    for(let i=0;i<9;i++){
      const y=120+i*7;r(0,y,384,7,ink);
      for(let j=-1;j<7;j++){
        const x=j*64+(i%2)*27;
        r(x+1,y,62,6,i%2?'#733e43':'#633541');r(x+1,y,61,1,oak);r(x+4,y+3,rng()*44,1,'#572e3a');
      }
    }
    for(let x of [5,90,284,371])beam(x,0,10,122);
    for(let x of [0,37,340,378]){
      const X=x<200?90:283;
      line(x,-5,X,45,ink,9);line(x,-5,X,45,wood,6);line(x,-5,X,45,oak,1);
    }
    beam(-4,5,392,12);beam(-4,17,392,4);
    for(const x of [13,84,108,149,193,238,276,302,367]){r(x,11,2,2,ink);r(x,10,1,1,gold)}
    // Orin's old mooring ropes, lashed to the square posts.
    for(const x of [9,375]){
      for(let j=0;j<4;j++)line(x-6,88+j*3,x+6,85+j*3,j%2?pine:gold,2);
      for(let j=0;j<3;j++){oval(x,102+j*2,7,9,pine);oval(x,102+j*2,5,7,edge)}
    }
  }
  // The shed's rafters give way to a teaching hall of brick and iron.
  // Keep the same sill, so the old table always faces the same reach.
  function teachingHall(){
    for(const x of [0,281]){
      r(x,0,103,124,'#4c3040');
      for(let row=0;row<15;row++)for(let i=0;i<6;i++){
        const left=(row%2?-11:0)+21*i,start=Math.max(0,left);
        const width=Math.min(103,left+20)-start;
        if(width<1)continue;
        r(x+start,row*8,width,7,['#84403a','#8c493c','#734045'][Math.floor(rng()*3)]);
        r(x+start,row*8,width,1,'#a65f46');
      }
    }
    for(const x of [0,281]){
      // Copper feed line from the steam works.
      for(const k of [0,1]){
        const u=x+(k?85:14);
        r(u,16,5,93,ink);r(u+1,16,3,93,oak);r(u+2,16,1,93,pine);
        for(const y of [24,62,98]){r(u-1,y,7,5,wood);r(u-1,y,7,2,gold)}
      }
    }
    r(0,97,384,26,edge);
    for(let x=1;x<384;x+=30){
      r(x,99,28,20,wood);r(x+2,101,24,16,'#493340');
    }
    for(let y=120;y<180;y+=6){
      r(0,y,384,6,edge);
      for(let x=y%12?-21:0;x<384;x+=58){
        r(x,y+1,57,5,'#784338');r(x,y+1,57,1,'#ab6140');r(x+4,y+3,rng()*45,1,wood);
      }
    }
    const iron='#3c495b',nickel='#788588';
    for(let x=98;x<282;x+=46){
      r(x,0,3,98,ink);r(x+1,0,1,98,iron);
    }
    // Riveted arches span two windows at a time.
    for(const x of [145,237]){
      for(let i=-46;i<=46;i++){
        const y=17+27*(1-Math.sqrt(1-(i/46)**2));
        r(x+i,0,1,y,ink);r(x+i,y-11,1,9,iron);r(x+i,y-4,1,1,nickel);
        if(!(i%7))r(x+i,y-8,1,2,pine);
      }
    }
    for(const x of [0,96,187,279,375]){
      r(x,0,10,121,ink);r(x+1,1,7,119,iron);r(x+2,2,1,117,nickel);
      for(let y=6;y<118;y+=16)r(x+4,y,2,2,pine);
      for(const y of [36,91,114]){r(x-2,y,14,6,ink);r(x-1,y+1,12,2,nickel)}
    }
    r(0,0,384,14,ink);r(0,2,384,10,iron);r(0,10,384,1,nickel);
    for(let x=4;x<384;x+=24){r(x,4,3,3,ink);r(x,4,2,2,pine)}
    for(const y of [14,18]){r(0,y,384,3,wood);r(0,y,384,1,gold)}
    for(let x=11;x<384;x+=42){r(x,13,4,9,oak);r(x+1,13,1,9,gold)}
    beam(95,96,193,7);
  }

  // The clock's two enamel wings match the First Exchange livery.
  function dispatchClock(){
    const [left,right]=officeColors(h.office);
    const x=192,y=age===4?16:19;
    for(const side of [-1,1]){
      for(let i=9;i<33;i++){
        const v=y+(age===4?Math.floor(3*Math.sin(i/7)):0);
        const depth=1+Math.round((33-i)/3);
        r(x+i*side,v-4,1,depth+2,ink);
        r(x+i*side,v-3,1,depth,side<0?left:right);
        r(x+i*side,v-3,1,1,lit);
      }
    }
    disc(x,y,15,ink);disc(x,y,14,pine);disc(x,y,13,gold);disc(x,y,12,wood);disc(x,y,11,lit);
    for(let i=0;i<12;i++)r(x+9*Math.sin(i*Math.PI/6),y+9*Math.cos(i*Math.PI/6),1,1,oak);
    const mins=h.minutes??720;
    line(x,y,x+5*Math.sin(mins*Math.PI/360),y-5*Math.cos(mins*Math.PI/360),edge,2);
    line(x,y,x+8*Math.sin(mins*Math.PI/30),y-8*Math.cos(mins*Math.PI/30),ink);
    disc(x,y,1,coral);
  }

  function publicHall(){
    const flight=age===4;
    const tile=flight?'#46877f':'#235457',deep=flight?'#225259':'#183942';
    const face=flight?'#f0d59d':'#488d81',rim=flight?'#c18a57':'#7fb297';
    // Pale fluted stone for the flight hall. The first chapter room uses
    // lacquered wood panels and a lower, copper-canopied opening.
    for(const x of [0,282]){
      r(x,0,102,123,flight?'#d6ac75':tile);
      for(const start of [x+14,x+53]){
        r(start,10,35,106,deep);r(start+1,11,33,104,rim);
        r(start+2,12,31,102,flight?paper:'#35706a');
      }
    }
    r(0,98,384,26,deep);
    for(let x=1;x<384;x+=32){
      r(x,101,30,19,tile);r(x+2,103,26,15,deep);r(x+3,104,24,13,tile);
    }
    r(0,120,384,60,deep);
    for(let i=0;i<6;i++){
      const y=120+7*i+i*i/2,step=23+i*3;
      for(let x=i%2?-step/2:0;x<384;x+=step){
        r(x,y+1,step-1,7+i,flight?(i%2?'#c69a70':'#d8ae7f'):(i%2?'#436061':'#3d535b'));
        r(x,y+1,step-1,1,flight?'#edce92':'#72827c');
      }
    }
    r(93,94,198,6,ink);r(92,95,200,2,pine);r(94,95,196,1,lit);
    for(const left of [0,88,279,367]){
      r(left,0,17,121,ink);r(left+1,0,15,120,deep);
      r(left+3,0,11,119,face);
      for(const dx of [4,8,12])r(left+dx,12,1,101,rim);
      for(const y of [32,89,114]){
        r(left-1,y,19,7,ink);r(left,y+1,17,5,deep);
        r(left,y+1,17,2,flight?gold:pine);r(left+1,y+1,15,1,lit);
      }
    }
    if(!flight){
      // A copper fanlight over each of the three dispatch windows.
      for(const [x,w] of [[131,27],[192,34],[253,27]])for(let i=-w;i<=w;i++){
        const top=19+24*(1-Math.sqrt(1-(i/w)**2));
        r(x+i,0,1,top,ink);r(x+i,0,1,top-2,tile);
        r(x+i,top-7,1,3,rim);r(x+i,top-4,1,2,gold);
      }
      r(0,0,384,11,deep);r(0,1,384,3,face);r(0,10,384,2,pine);
      for(const x of [157,226]){
        r(x-1,37,4,58,ink);r(x,37,2,58,rim);
        r(x-4,36,11,6,deep);r(x-4,37,11,2,gold);
      }
      for(const x of [49,338]){
        r(x-16,11,33,18,deep);r(x-15,12,31,16,face);
        disc(x,24,11,ink);disc(x,24,10,gold);disc(x,24,9,deep);
        for(const dx of [-5,0,5]){
          const y=dx?24:20;
          r(x+dx-1,y,3,6,teal);r(x+dx-1,y,2,3,foam);
        }
      }
    }else{
      // Swept gilt ribs open a single broad arch onto the flight lane.
      for(let x=0;x<384;x++){
        const d=Math.abs(x-192),u=Math.min(d/103,1);
        const y=d<103?8+34*u**3:16+26*Math.exp(-((d-103)**2)/500);
        r(x,0,1,y,deep);r(x,0,1,y-3,face);
        r(x,y-8,1,5,tile);r(x,y-5,1,2,gold);r(x,y-5,1,1,lit);
      }
      for(const side of [-1,1]){
        const x=192+side*97;
        for(let i=0;i<73;i++){
          const y=6+26*(1-i/73)**2;
          r(x+side*i,y,1,3,deep);r(x+side*i,y+1,1,1,gold);
        }
        for(let j=0;j<3;j++){
          const fx=x+side*(17+j*10),fy=17-j*4;
          oval(fx,fy,4,8,deep);oval(fx,fy,3,6,teal);oval(fx,fy,1,4,foam);
        }
      }
    }
  }

  function room(){
    sky();
    if(age===1)ferryShed();
    else if(age===2)teachingHall();
    else publicHall();
    if(dark)r(0,0,384,180,'#0c15304d');
    if(age>=3)dispatchClock();
    for(const x of [112,272]){
      line(x,14,x,39,ink,2);light(x,38,h.rule?.mode==='passage');
    }
    // Keep all four bell mounts in dedication order through later renovations.
    for(const {slot,kind} of h.bells||[]){
      const x=[126,162,222,260][slot],y=age===4?21:24;
      const ribbon={parts:'#ffba54',scouts:'#84ddfa',guards:'#91ffd1'}[kind];
      r(x-1,7,3,y-7,ink);r(x,8,1,y-8,gold);
      r(x-5,y-7,11,3,edge);r(x-4,y-7,9,2,ribbon);
      disc(x,y+5,2,ink);disc(x,y+5,1,gold);
      disc(x,y,6,edge);disc(x,y,5,pine);r(x-4,y-2,7,6,gold);r(x-3,y-2,2,4,lit);
      r(x-7,y+2,15,4,ink);r(x-6,y+3,13,2,gold);r(x-4,y+3,6,1,lit);
      if(kind==='parts')r(x-2,y-1,5,3,wood);
      if(kind==='scouts'){line(x-2,y+1,x,y-2,navy);line(x,y-2,x+2,y+1,navy)}
      if(kind==='guards'){r(x-2,y-2,5,3,teal);r(x-1,y,3,2,teal)}
    }
    if(age>=3&&(dark||sunset)){
      shine(192,19,26);shine(115,47,32);shine(270,47,32);
    }
  }
  function person({id,x,y,pinned}){
    const [hair,shade,coat,skin,hat]=palette[id]||palette.Sella;
    c.save();c.translate(x,y);c.scale(x>192?-1:1,1);
    oval(0,0,11,2,'#241e35');
    r(-6,-10,5,10,ink);r(1,-10,5,10,ink);r(-6,-2,6,2,oak);r(1,-2,7,2,oak);
    c.translate(0,Math.round(Math.sin(t*1.7+x)*.8));
    r(-7,-21,14,14,ink);r(-6,-20,12,11,coat);r(-5,-19,2,10,'#ffffff35');
    r(-7,-12,14,2,wood);r(2,-12,3,2,gold);
    r(-7,-33,13,13,ink);r(-5,-30,12,9,skin);r(-3,-30,10,7,'#fff3b935');
    r(4,-28,2,Math.floor(t+x)%4===2&&t%1<.17?1:3,ink);r(7,-26,1,2,skin);
    r(-8,-33,15,5,hair);r(-7,-35,11,3,hair);r(-8,-31,5,10,shade);r(-9,-25,4,7,hair);
    r(-4,-30,4,2,hair);r(-5,-34,5,1,'#ffffff46');
    if(hat==='braid'||hat==='braids'){
      for(let i=0;i<5;i++){r(-10-i%2,-23+i*2,4,3,shade);r(-9-i%2,-23+i*2,3,2,hair)}
      r(-11,-14,4,2,coral);
    }
    if(hat==='toque'){
      for(let i=-6;i<8;i+=5)disc(i,-37,5,lit);
      r(-8,-37,17,5,paper);r(-8,-33,17,1,oak);
    }
    if(['straw','band','cap','lamp','visor','kerchief','feather','wool'].includes(hat)){
      const color=hat==='straw'?gold:coat;
      r(-9,-34,15,5,color);r(-9,-31,hat==='band'?17:20,2,hat==='straw'?wood:gold);
      if(hat!=='band')r(-5,-36,10,2,color);
      if(hat==='lamp'){disc(3,-34,3,ink);disc(3,-34,2,lit);shine(3,-34,9)}
      if(hat==='feather')line(-8,-39,-4,-33,lit,2);
      if(hat==='wool')disc(-1,-38,3,lit);
      if(hat==='kerchief')for(let i=-7;i<8;i+=5)r(i,-34,2,2,lit);
    }
    if(hat==='pencil'){disc(-6,-35,4,hair);line(-11,-37,-4,-34,gold,2)}
    if(hat==='earring')r(-4,-26,2,3,gold);
    if(hat==='lens'){r(-7,-29,10,1,gold);disc(5,-28,4,gold);disc(5,-28,3,teal);r(3,-30,2,2,lit)}
    if(hat==='goggles'){
      r(-8,-33,16,2,gold);
      for(const x of [-1,6]){disc(x,-32,3,ink);disc(x,-32,2,teal);r(x,-33,1,2,lit)}
    }
    r(-5,-21,12,3,hat==='scarf'?foam:gold);r(-6,-18,5,7,coat);r(-4,-14,7,3,coat);r(3,-14,3,3,skin);
    if(pinned){r(-2,-17,3,3,gold);r(-1,-16,1,1,lit)}
    c.restore();
  }
  function flag(x,y,col,symbol){
    r(x-12,y,25,4,gold);r(x-10,y+2,21,33,edge);r(x-9,y+3,19,30,col);
    for(let j=0;j<9;j++)r(x-9+j,y+33+j,19-j*2,1,col);
    r(x-8,y+4,1,29,gold);r(x+8,y+4,1,29,gold);
    const k=symbol?ink:lit;
    if(symbol==='anvil'){r(x-6,y+14,13,3,k);r(x-3,y+17,6,5,k);r(x-5,y+22,11,2,k)}
    else if(symbol==='table'){r(x-6,y+17,13,3,k);r(x-5,y+20,2,5,k);r(x+4,y+20,2,5,k);r(x,y+11,2,5,k)}
    else if(symbol==='compass'){disc(x,y+18,6,k);disc(x,y+18,5,paper);line(x-4,y+22,x+4,y+14,k,2)}
    else if(symbol==='lantern'){r(x-4,y+12,9,13,k);r(x-2,y+14,5,8,lit);r(x-6,y+13,13,2,k);r(x,y+9,1,4,k)}
    else{oval(x,y+18,5,5,paper);r(x-6,y+22,13,2,gold);r(x,y+24,2,2,lit);r(x,y+10,1,4,gold)}
  }
  function wall(){
    // The first map, the noticeboard, and the slate become a regional desk.
    r(19,34,61,46,ink);r(21,36,57,42,oak);r(23,38,53,38,paper);
    for(let n=0;n<9;n++)oval(33+rng()*27,46+rng()*24,8,5,'#a2ae76');
    for(let j=0;j<37;j++)r(49+Math.sin(j*.23)*6,39+j,3,1,teal);
    for(let x of [30,43,52,62]){
      let y=44+rng()*26;r(x,y,3,3,h.mapStyle==='survey'?teal:coral);r(x,y,1,1,lit);
    }
    if(h.stamp==='wheel'){disc(68,68,5,oak);disc(68,68,4,paper);line(65,65,71,71,oak);line(65,71,71,65,oak)}
    if(h.stamp==='bell'){disc(68,68,4,oak);r(63,70,11,2,oak);r(68,63,1,2,oak)}
    if(h.stamp==='rail'){for(let x=62;x<75;x+=3)r(x,65,2,8,oak);for(let y of [66,70])r(62,y,12,1,edge)}
    if(h.captain){disc(32,44,6,wood);disc(32,44,5,coral);r(31,41,2,6,lit);r(29,43,6,2,lit)}
    beam(117,48,43,35);r(120,51,37,28,'#71413c');
    for(let i=0;i<3;i++){
      const x=122+i*11,y=55+i%2*4;
      r(x,y,10,14,i<h.requests?foam:paper);r(x+4,y-1,2,3,coral);
      for(let j=0;j<3;j++)r(x+2,y+4+2*j,5,1,oak);
    }
    for(let i=0;i<3;i++)r(127+9*i,76,5,2,i<h.week?gold:ink);
    if(h.rule?.mode==='exchange'){r(139,70,12,6,lit);line(139,70,145,73,oak);line(145,73,151,70,oak)}
    beam(225,48,37,35);r(228,51,31,27,'#21464a');
    if(age===1){
      for(let x of [235,245,252]){line(x,54,x-3,74,lit,2);line(x-2,66,x-3,74,pine,4)}
    }else{
      for(let j=0;j<3;j++)r(231,58+4*j,9,1,lit);
      cog(250,63,6,t*.25);r(231,72,10,1,foam);
    }
    if(h.signed){disc(254,73,4,teal);r(252,72,5,1,lit);r(253,74,3,1,lit)}
    if(h.civic==='glass')for(let x=227;x<262;x+=12){
      r(x,40,9,8,edge);r(x+1,41,7,6,oak);disc(x+4,36,5,'#538e58');r(x+1,35,3,2,gold);
    }
    if(h.civic==='baths')for(let y of [39,44]){
      r(222,y,46,4,wood);r(222,y+1,46,1,gold);r(231,y,3,4,pine);r(252,y,3,4,pine);
    }
    if(age>=3){
      beam(227,85,39,12);
      for(let x=231;x<265;x+=10){r(x,79,3,10,gold);disc(x+1,79,2,foam)}
    }
    if(h.ending==='keeper'){
      const x=73,y=113;
      oval(x,y-5,7,5,ink);oval(x,y-6,6,4,teal);
      r(x-4,y-12,3,4,lit);r(x+2,y-12,3,4,lit);
      for(const d of [-1,1]){
        const lift=Math.round(Math.sin(t*2+d)*2);
        line(x+d*4,y-3,x+d*8,y,ink,2);line(x+d*5,y-4,x+d*10,y-8+lift,oak,2);r(x+d*10-2,y-11+lift,5,5,coral);
      }
    }else if(h.ending==='lamp'){r(71,99,4,14,ink);light(73,96)}
    for(const x of [71,77])r(x,113,3,15,ink);
    beam(65,111,20,6);
    flag(92,21,h.tradition?.color||teal,h.tradition?.id);
    if(age>=3)flag(294,21,h.dedication==='freight'?coral:teal);
    else if(age===2)flag(294,20,coral);
  }
  // The ledger lives behind the old ferry table. It becomes the rail
  // timetable, then a relay console with one keyed lamp per signed post.
  function desk(){
    for(const x of [174,205])beam(x,102,6,16);
    beam(171,97,42,9);r(175,105,34,9,edge);r(177,106,30,6,oak);
    for(const x of [180,191,202]){r(x,108,3,3,wood);r(x,108,3,1,gold)}
    if(age===1){
      // Inkwell and goose quill on the left of the open book.
      r(174,92,7,7,ink);r(175,93,5,4,teal);r(174,92,7,1,gold);
      line(177,93,184,75,pine,2);
      for(let i=0;i<9;i++)r(178+i*.65,86-i,4,2,i===4?pine:paper);
      line(179,87,185,76,lit);
      r(182,95,24,5,edge);r(183,92,21,7,paper);r(193,92,1,7,oak);
      for(let j=0;j<3;j++)for(const x of [185,196])r(x,93+2*j,6,1,pine);
      r(194,98,2,5,coral);
    }else{
      r(174,79,37,22,ink);r(175,80,35,19,pine);r(176,81,33,17,wood);
      if(age===2){
        // One column per rail. The first carriage sets the ticket color.
        r(178,83,29,13,edge);
        for(let j=0;j<3;j++){
          r(179,84+j*4,3,3,j===1?gold:foam);
          for(let k=0;k<3;k++)r(184+5*k,84+4*j,4,3,j===k?paper:oak);
        }
        cog(202,90,3,t*.36);
        r(182,97,18,5,h.car==='freight'?coral:teal);r(192,97,1,4,lit);
      }else{
        const flags=h.banners||[];
        for(let i=0;i<3;i++){
          const post=flags[i],x=181+i*11;
          r(x-4,82,9,15,edge);
          disc(x,87,4,ink);disc(x,87,3,post?.formed?foam:post?gold:wood);
          if(!post)continue;
          r(x-1,85,2,2,lit);r(x-1,92,3,3,gold);
          line(x,93,x+2,91,lit);
          if(post.formed)shine(x,87,9,'#63e9d8');
        }
        // A row of brass marks counts squad postings beneath each lamp.
        for(let i=0;i<flags.length;i++){
          const x=181+i*11;
          r(x-3,98,7,3,navy);
          r(x-2,99,Math.min(5,flags[i].posted),1,lit);
        }
      }
    }
  }
  function hearth(){
    r(12,82,50,50,ink);r(14,84,46,45,'#8f5b54');
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      r(15+j*11,87+i*8,10,6,i%2?wood:edge);
    }
    beam(9,81,56,7);beam(8,127,59,6);
    if(h.wheel==='oak')for(const x of [19,24,29,34,39])line(x,83,x+4,83,pine,2);
    else if(h.wheel==='patch'){r(17,81,18,5,navy);for(const x of [19,31])r(x,82,2,2,lit)}
    r(21,95,32,32,ink);r(24,100,26,24,edge);r(22,123,29,3,oak);
    for(let x=25;x<49;x+=4){
      const n=Math.round(12+5*Math.sin(x*1.2+t*3));
      oval(x,120-n/2,3,Math.floor(n/2),coral);r(x-1,120-n/2,3,n/2,lit);
    }
    shine(37,115,42,'#ffb43a');shine(37,120,25);
    for(let i=0;i<3;i++)r(29+i*6,121-(t*10+i*8)%21,1,2,gold);
    if(h.supper)for(let j=0;j<3;j++)oval(24+j*10,78,5,3,pine);
    else{r(38,76,8,5,navy);r(45,77,3,2,lit)}
  }
  function rack(){
    r(309,33,60,99,ink);r(311,35,56,92,age>=3?'#24444a':wood);
    for(let j=0;j<4;j++){
      const y=34+j*19;
      beam(306,y,65,6);
      if(age>=3){r(307,y+1,63,4,'#2b6360');r(307,y+1,63,1,gold)}
    }
    for(let j=0;j<3;j++){
      const volumes=age===1?12+6*j:age===2?27+5*j:54;
      for(let x=315;x<315+volumes;x+=6){
        const y=34+19*(j+1),v=6+rng()*7;
        r(x,y-v,5,v,[oak,'#477279',pine,'#684041','#934432'][Math.floor(rng()*5)]);
        r(x,y-v+2,4,1,gold);
      }
    }
    // A shelf per age. The miniature identifies the site, its enamel the job.
    for(const site of h.trophies||[]){
      trophy(brush,site,322+site.slot%3*17,46+Math.floor(site.slot/3)*19);
    }
    for(let j=0;j<h.finds.length;j++){
      const x=321+7*j;r(x,92,6,6,paper);r(x+2,93,3,2,teal);
    }
    beam(303,128,71,8);
    if(h.machine==='saw'){
      line(324,98,313,125,paper,3);line(324,96,322,102,oak,5);
      for(let j=0;j<7;j++)r(316+j,124-3*j,3,1,gold);
    }
    if(h.machine==='winch'){
      r(317,98,3,21,pine);disc(318,119,5,paper);disc(318,118,3,wood);r(319,114,5,4,wood);
    }
    if(h.standard==='ward'){
      r(334,101,26,24,'#275068');r(339,97,16,5,teal);
      r(344,101,3,24,lit);r(332,117,30,2,gold);
    }else if(h.standard==='rigging'){
      for(const x of [336,347,358]){
        line(x-3,123,x+2,101,pine,3);r(x-3,102,12,5,paper);r(x-5,122,6,4,ink);
      }
    }else{
      r(333,105,27,19,oak);r(335,107,23,10,pine);r(343,113,6,5,lit);
      for(const x of [335,354])line(x,111,345,99,wood,2);
    }
    if(age>=3){
      r(331,139,35,18,edge);r(333,140,31,13,oak);
      if(h.dedication==='freight'){
        line(333,140,361,151,pine,2);line(331,151,361,140,pine,2);
        r(343,144,4,4,coral);r(351,144,4,4,teal);
      }else{
        beam(321,140,47,8);
        if(h.dedication==='passage'){r(333,138,14,5,foam);r(341,138,1,5,teal)}
      }
    }
  }
  function table(){
    // The guild keeps Orin’s notched tabletop. A larger oval rim
    // extends it on all sides when the chapters take their seats.
    const rug=rugs[age]||rugs[1];
    for(let y=129;y<177;y++){
      const w=94+(y-129)*.74;
      r(192-w,y,2*w,1,y===132||y===172?rug[2]:rug[y%3?0:1]);
      r(199-w,y,2,1,rug[2]);r(186+w,y,2,1,rug[2]);
    }
    if(age===1){
      for(let x=72;x<=312;x+=6)r(x,177,2,3,pine);
    }else if(age===2){
      for(let x=104;x<290;x+=22){
        line(x,170,x+5,166,pine,2);line(x+5,166,x+10,170,pine,2);
      }
    }else{
      for(const side of [-1,1])for(let i=0;i<60;i++){
        const y=age===4?166-6*Math.sin(i/12):166;
        r(192+i*side,y,1,1,gold);
      }
      for(const dx of [-9,0,9]){disc(192+dx,166,4,ink);disc(192+dx,166,2,rug[2])}
    }
    oval(192,154,76,6,'#11143469');
    for(const seat of h.seats.filter(p=>p.y<150))person(seat);
    for(const x of [128,242]){
      beam(x,131,11,23);
      if(age>=2){
        r(x-1,148,13,5,ink);r(x,149,11,2,pine);
        r(x+2,136,7,12,age===2?navy:'#20504d');r(x+3,137,1,11,gold);
      }
    }
    if(age>=3){
      oval(192,138,79,16,ink);oval(192,137,79,16,'#1b4848');
      oval(192,136,79,16,gold);oval(192,135,79,16,'#1b4848');
      oval(192,129,79,16,pine);oval(192,128,79,16,ink);
      oval(192,127,76,14,age===3?oak:paper);
      oval(192,127,69,13,age===3?pine:'#327874');
      oval(192,127,67,12,age===3?oak:'#1a4f4a');
      r(151,115,82,22,wood);r(152,116,80,20,oak);r(152,135,80,1,pine);
      for(const dx of [-8,0,8])disc(192+dx,149,2,gold);
    }else{
      for(let j=0;j<27;j++){
        const w=53+.61*j;
        r(192-w,113+j,2*w,1,j>22?wood:j%6?oak:pine);
      }
      r(120,138,144,3,ink);r(124,135,136,2,pine);
      if(age===2)for(const x of [125,245]){
        r(x,132,14,8,ink);r(x+1,133,12,6,navy);
        for(const dx of [2,9])r(x+dx,135,2,2,gold);
      }
    }
    r(184,135,5,2,wood);r(186,133,1,3,wood);
    r(161,117,59,15,wood);r(163,116,56,15,paper);
    for(let j=0;j<51;j++)r(165+j,123+Math.sin(j*.27)*3,2,2,teal);
    r(176,119,3,3,coral);r(196,126,3,3,coral);r(206,119,3,3,coral);
    r(225,122,13,7,ink);r(227,121,11,6,lit);
    for(let i=0;i<h.orders.length;i++){disc(168+22*i,124,3,ink);disc(168+22*i,123,2,gold)}
    if(h.ascent){
      const n=skyProgress(h.ascent);
      disc(150,128,8,ink);disc(150,128,7,gold);disc(150,128,6,lit);
      const a=h.ascent.lane==='river'?.7:-.6;
      line(150-4*Math.cos(a),128-4*Math.sin(a),150+4*Math.cos(a),128+4*Math.sin(a),coral,2);
      if(n>=3)for(let j=0;j<=12;j++)r(165+4*j,120+Math.sin(j*.8+a)*3,2,2,coral);
      if(n===4)for(const x of [170,214]){disc(x,34,3,ink);disc(x,34,2,foam);shine(x,34,8,'#7effe3')}
    }
    if(h.lead){disc(215,119,4,teal);r(215,117,1,5,lit);r(213,119,5,1,lit)}
    light(age===4?136:147,118,h.rule?.mode==='passage');
    for(const seat of h.seats.filter(p=>p.y>=150))person(seat);
    if(h.latest?.guest)person({x:292,y:170,id:h.latest.guest});
  }
  c.save();
  c.scale(canvas.width/384,canvas.height/180);
  room();wall();desk();hearth();rack();table();
  for(let i=0;i<14;i++){
    const x=rng()*384,y=31+rng()*137+Math.sin(t+i*.3)*2;
    r(x,y,1,1,'#ffefbba8');
  }
  c.restore();
}

// The review is a reconstruction, never a claim about who was present at
// the crossing. Only the original founders and surviving river records appear.
export function paintFoundingHall(canvas,s){
  paintRememberedHall(canvas,s,1);
}

export function paintRememberedHall(canvas,s,age,bells=[]){
  const r=s.age?.results||{};
  const seats=[{id:'mara',x:159,y:119},{id:'tess',x:222,y:119}];
  if(s.orin)seats.push({id:'orin',x:100,y:131});
  if(s.second)seats.push({id:'pip',x:283,y:131});
  if(age>=2&&r.apprentice)seats.push({id:'fen',x:127,y:165},{id:'jo',x:256,y:165});
  paintHall(canvas,{
    age,ascent:age===4?s.ascent:null,phase:['','dusk','morning','night','dawn'][age],wheel:s.wheel,ending:s.ending,machine:s.machine,
    stamp:age>=2?r.departure?.stamp:null,supper:s.life?.family?.bank==='bread',orders:[],built:[],finds:[],seats,
    ...(age>=2?{car:s.car,civic:r.yard?.civic,bells}:{}),
    // Tess stopped the clock at ten past ten for the chapter photograph.
    ...(age>=3?{office:r.exchange?.office,minutes:age===3?610:365,
      captain:r.cSignature?.captain||r.cDesk?.firstCaptain,dedication:r.cStation?.dedication}:{}),
  });
}
