import {drawFighter} from './fighters.js';

const {round,sqrt,sin,cos,abs,PI}=Math;
const ink='#0e1a2e',slate='#283a51',brick='#704046',oak='#96513a',copper='#df843b',
  wood='#63353a',brass='#c87738',
  gold='#ffc258',cream='#fff5b0',mint='#86ffe1',red='#ec412b';

// Everything on the banks, including the changed signal, is baked into one
// reflected background. Only the crew, drifting dust and water move each frame.
export function makeTunnel(canvas){
  const view=canvas.getContext('2d'),base=document.createElement('canvas');
  base.width=384;base.height=180;
  let c,seed,shown;
  const roll=n=>Math.floor((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296);
  const pick=a=>a[roll(a.length)];
  function rect(x,y,w,h,k){
    c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,u,v,k,b=1){
    const n=Math.ceil(Math.max(1,abs(x-u),abs(y-v)));
    for(let i=0;i<=n;i++)rect(x+i*(u-x)/n,y+i*(v-y)/n,b,b,k);
  }
  function oval(x,y,r,k,h=r){
    for(let j=-h;j<=h;j++){
      const w=round(r*sqrt(1-j*j/h/h));
      rect(x-w,y+j,w*2+1,1,k);
    }
  }
  function glow(x,y,r,col,a='af'){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+a);g.addColorStop(1,col+'00');rect(x-r,y-r,2*r,2*r,g);
  }
  function wash(x,y,w,h,...cols){
    const g=c.createLinearGradient(x,y,x,y+h);
    cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));rect(x,y,w,h,g);
  }
  function cross(x,y,r,k=cream){
    rect(x-r,y,2*r+1,1,k);rect(x,y-r,1,2*r+1,k);
  }
  function rivet(x,y){
    oval(x,y,2,ink);oval(x,y,1,copper);rect(x,y-1,1,1,cream);
  }
  function chain(x,y,h){
    for(let j=0;j<h;j+=4){
      rect(x-2,y+j,5,6,ink);rect(x-1,y+j+1,3,4,oak);rect(x,y+j+2,1,2,gold);
    }
  }
  function lamp(x,y,r){
    glow(x,y,34,'#ff8435','85');
    rect(x-r-2,y-r-3,2*r+5,r*2+7,ink);
    rect(x-r-1,y-r-1,r*2+3,r*2+3,copper);
    rect(x-r,y-r,r*2+1,2*r+1,gold);
    rect(x-1,y-r+1,3,2*r-1,cream);
    for(const d of [-1,1])rect(x-r-1,y+d*(r+2),2*r+3,1,'#fb9f38');
    glow(x,y,17,gold);rect(x,y-r,1,2*r,'#fffdcf');
  }
  function ivy(x,y,h){
    for(let j=0;j<h;j++){
      const u=x+sin(j*.21)*3;
      rect(u,y+j,2,1,'#0a333d');
      if(j%4===0){
        const d=j%8?-1:1;
        line(u-2,y+j,u-2+d*4,y+j+2,'#0e323d',4);
        line(u-1,y+j,u-1+d*4,y+j+2,pick(['#16564b','#246154','#3b794e']),3);
        rect(u+d*3,y+j,2,2,pick(['#6c984b','#348357','#5eb864']));
      }
    }
  }
  function masonry(){
    rect(0,0,384,180,ink);
    for(let j=0;j<17;j++)for(let i=0;i<24;i++){
      const x=i*18-j%2*9,y=j*8-4;
      rect(x,y,17,7,pick(['#29344b','#273349','#243348','#263046']));
      rect(x+1,y,15,1,'#394356');
      rect(x+3+roll(9),y+2+roll(4),3,1,'#1e273e');
    }
    for(const x of [8,16,125,305,377]){
      rect(x-4,0,8,121,ink);rect(x-3,0,6,121,'#633944');
      rect(x-2,0,2,121,'#ad633c');
      for(let j=0;j<5;j++){
        rect(x-5,j*27+8,10,6,ink);rect(x-4,j*27+9,8,3,oak);
        rect(x-4,j*27+9,8,1,copper);
      }
    }
    // Nested iron ribs shrink towards a glimpse of the other bank.
    const centre=171;
    for(const [r,y,v,k] of [[91,82,7,'#122138'],[68,84,6,'#11293e'],[49,85,5,'#173e50'],
        [35,86,3,'#215861'],[24,86,2,'#398584']]){
      for(let j=-r;j<=r;j++){
        const top=y-round(sqrt(r*r-j*j)),x=centre+j;
        rect(x,top,1,120-top,k);
        rect(x,top-v-2,1,v+2,ink);
        rect(x,top-v,1,v,r>55?'#435368':'#488582');
        rect(x,top-2,1,1,'#65867f');
        if(j%12===0)line(x,top-1,x+j*.11,top-v-3,ink);
      }
      for(const d of [-1,1]){
        const x=centre+(r+v/2)*d;
        rect(x-v/2,y-8,v,45,'#33455e');rect(x-v/2,y-8,2,45,'#4e737b');
        rect(x-v,y-9,v*2,4,ink);rect(x-v,y-9,v*2,1,copper);
        if(r>30){
          const u=centre+d*(r-v),b=90+(r-30)*.17;
          glow(u,b,11,gold,'99');rect(u-1,b-3,3,5,gold);rect(u,b-2,1,3,cream);
          for(let j=0;j<6;j++){
            const a=(j+.5)*PI/12;
            rivet(centre+d*cos(a)*(r+v*.5),y-sin(a)*(r+v*.5));
          }
        }
      }
    }
    for(let x=-17;x<=17;x++){
      const y=84-round(sqrt(17*17-x*x));
      rect(centre+x,y,1,93-y,'#a8e2bb');
      rect(centre+x,81+sin(x*.22)*2+roll(3),1,10,'#5fb89b');
    }
    glow(171,79,45,'#86ffe0','aa');glow(171,81,19,cream,'ed');
    for(let i=0;i<6;i++){
      const x=154+roll(30);
      for(let y=70;y<129;y++)rect(x-(y-70)*.26,y,1+(y-70)*.08,1,'#e6ffd518');
    }
    for(let i=0;i<25;i++){
      const x=roll(384);
      if(abs(x-171)>76)ivy(x,-roll(7),11+roll(35));
    }
  }
  function pool(){
    wash(71,90,206,90,'#3c968c','#227478','#13495d','#0c223d');
    const image=c.getImageData(0,0,384,180),p=image.data;
    for(let j=0;j<90;j++){
      let dx=0;
      const w=23+j*1.8;
      for(let x=Math.max(0,round(171-w));x<=171+w;x++){
        if(x%7===0)dx=round(sin(j*1.9)*2+roll(5)-2);
        const src=4*((89-round(j*.75))*384+Math.max(0,x+dx)),out=4*((90+j)*384+x);
        for(let h=0;h<3;h++)p[out+h]+=(p[src+h]-p[out+h])*(.58-j*.005);
      }
    }
    c.putImageData(image,0,0,0,90,384,90);
    for(let i=0;i<18;i++){
      const w=26+i*2;
      rect(71,90+i,100-w,1,ink);
      rect(171+w,90+i,106-w,1,ink);
      for(const d of [-1,1])rect(171+w*d,90+i,4,1,'#438586');
    }
    for(let j=0;j<660;j++){
      const y=90+roll(90),x=171+roll((y-78)*3)-(y-78)*1.5;
      rect(x,y,2+roll(14),1,pick(['#37a59f66','#092e4a78','#1a506388','#69e3cf44']));
    }
    for(const y of [92,94,97,101,106,113,121,132,146,163,184]){
      const w=round((y-83)*1.7),h=1+round((y-90)*.078);
      rect(171-w,y,2*w,h,'#0c2539c9');rect(171-w,y,2*w,1,'#55a99880');
      rect(171-w+1,y+1,w*2-2,h*.55,'#33525d99');
    }
    for(const d of [-1,1]){
      for(let j=0;j<90;j++){
        const x=171+d*(7+j*1.04),y=90+j,w=1+round(j*.065);
        rect(x-w,y,w*2+1,1,'#0e2035');rect(x-w+1,y,w+1,1,'#57727a');
        rect(x-w+1,y,1+round(j/52),1,'#8dc9bb');rect(x+1,y,1,1,'#c3945c');
      }
    }
    for(let j=0;j<95;j++){
      const x=roll(270)+35,y=108+roll(61);
      rect(x,y,1+roll(15),1,pick(['#24647b99','#10344cda','#84eac98a']));
    }
    for(const d of [-1,1])for(let y=99;y<180;y++){
      const x=171+d*(53+(y-99)*1.62);
      rect(d===1?x:0,y,d===1?384-x:x,1,'#112538');
      rect(x-2,y,5,1,'#45656a');
    }
  }
  function platform(x,w,y){
    rect(x,y,w,17,ink);rect(x,y+1,w,3,copper);
    rect(x,y+4,w,7,oak);rect(x,y+8,w,3,wood);
    for(let i=x+7;i<x+w;i+=17){
      rect(i,y+2,1,9,ink);rivet(i-6,y+6);
      for(let j=0;j<7;j++)rect(i-7+roll(12),y+16+roll(10),3+roll(7),1,'#e38f4d66');
    }
  }
  // A hand-set five by seven alphabet keeps the old nameboard legible at 1×.
  const glyphs={
    R:[30,17,17,30,20,18,17],E:[31,16,16,30,16,16,31],D:[30,17,17,17,17,17,30],
    B:[30,17,17,30,17,17,30],A:[14,17,17,31,17,17,17],N:[17,25,25,21,19,19,17],
    K:[17,18,20,24,20,18,17]
  };
  function sign(clean){
    chain(32,6,42);chain(105,0,48);
    rect(15,45,107,43,ink);rect(17,47,103,39,copper);rect(18,48,101,37,gold);
    rect(20,50,97,33,'#153541');rect(21,51,95,1,'#2d7464');
    rect(21,81,95,1,'#2d7464');
    if(clean){
      [...'REEDBANK'].forEach((k,i)=>{
        for(const [j,bits] of glyphs[k].entries())for(let b=0;b<5;b++){
          if(bits&(16>>b))rect(24+i*9+b,57+j*2,1,2,cream);
        }
      });
      rect(97,63,15,2,gold);line(106,58,112,63,gold,2);line(106,69,112,64,gold,2);
      for(let i=0;i<3;i++)for(let j=0;j<4;j++)rect(37+i*21+j*4,74,3+roll(2),2,'#c6a75f');
      glow(63,65,44,gold,'28');
    }else{
      for(let i=0;i<95;i++){
        const x=24+roll(87),y=54+roll(25);
        rect(x,y,2+roll(4),1,pick(['#716550','#8c7750','#364449','#172633']));
        if(i%9===0)rect(x,y,1,4,'#766751');
      }
      for(let i=0;i<8;i++)ivy(26+roll(88),47,6+roll(20));
      rect(92,64,16,2,'#a88247');line(102,60,109,64,'#b59458');line(102,69,109,65,'#b59458');
    }
    for(const x of [20,116])for(const y of [50,82])rivet(x,y);
    for(const x of [8,126])lamp(x,90,4);
  }
  function signalCabin(pulled){
    rect(254,43,127,96,ink);
    for(let i=0;i<12;i++){
      const x=257+i*10;
      rect(x,48,9,88,pick([wood,brick,'#543340','#683741']));
      rect(x,49,1,87,'#a85e3ce0');
    }
    for(const x of [263,291,318,362]){
      rect(x-3,49,7,91,ink);rect(x-2,49,4,89,oak);rect(x-2,49,1,89,copper);
    }
    for(const x of [266,294]){
      rect(x,57,21,37,ink);rect(x+2,59,17,33,'#25787a');
      for(let i=0;i<14;i++)rect(x+2+roll(15),60+roll(25),2,4,'#93e4b75e');
      rect(x+9,58,3,35,wood);rect(x,74,20,3,wood);
      rect(x,94,21,4,copper);
    }
    rect(248,40,136,12,ink);rect(249,41,135,3,copper);rect(249,44,135,4,wood);
    for(let i=0;i<14;i++)rect(248+i*10,44,2,3,brass);
    rect(249,50,134,1,oak);
    // An arm, cable, pulleys and a counterweight across the drawer.
    line(250,37,343,37,ink,4);line(250,38,343,38,gold);
    for(const x of [250,343]){
      oval(x,38,8,ink);oval(x,38,7,copper);oval(x,38,5,wood);rivet(x,38);
    }
    rect(239,36,15,103,ink);rect(242,36,9,103,copper);rect(245,37,5,97,wood);
    rect(242,37,2,97,gold);
    for(let j=0;j<5;j++)rivet(246,82+j*11);
    const x=246,y=61;
    const a=pulled?PI*1.24:PI,u=x+57*cos(a),v=y+57*sin(a);
    line(x-6,y-6,u-6,v-6,ink,13);
    line(x-5,y-5,u-5,v-5,gold,11);
    line(x-4,y-4,u-4,v-4,red,9);
    rect(x+33*cos(a)-4,y+33*sin(a)-4,9,9,cream);
    for(let i=0;i<4;i++)rect(u-3+i,v+3-i,5,1,cream);
    oval(x,y,15,ink);oval(x,y,13,copper);oval(x,y,11,gold);oval(x,y,10,'#34223b');
    const lit=pulled?mint:'#ff6b35';
    oval(x,y,7,lit);glow(x,y,29,lit,'d0');oval(x-2,y-2,2,cream);
    rect(262,128,46,9,ink);rect(264,129,42,5,copper);
    const leverX=pulled?260:285,leverY=pulled?113:116;
    line(272,129,leverX-2,leverY,ink,6);line(274,129,leverX,leverY,gold,2);
    oval(leverX,leverY,6,ink);oval(leverX,leverY,5,red);oval(leverX-1,leverY-2,2,'#ffaa5a');
    rivet(275,131);
    rect(324,74,38,43,ink);rect(325,75,36,41,copper);rect(327,77,32,37,wood);
    rect(329,80,28,32,'#262234');
    chain(343,44,pulled?6:30);
    const weightY=pulled?50:73;
    rect(328,weightY,30,31,ink);rect(330,weightY+1,26,28,'#55626a');
    rect(331,weightY+2,24,2,'#a77747');rect(331,weightY+26,24,2,copper);
    for(let i=0;i<5;i++)rect(332,weightY+6+i*4,22,1,slate);
    if(pulled){
      rect(325,112,36,6,ink);rect(326,112,34,3,gold);rect(332,83,2,15,red);
      line(333,83,343,87,red,2);
      oval(343,91,6,gold);oval(343,91,3,wood);rect(341,97,4,11,gold);rect(341,97,1,11,cream);
      for(let i=0;i<3;i++)rect(344,101+3*i,4,2,gold);
      glow(343,96,23,gold);
    }else{
      rect(327,103,32,9,oak);rect(327,104,32,1,gold);
      rect(339,107,9,3,ink);rect(339,107,9,1,cream);
    }
    chain(369,51,60);lamp(369,117,5);
  }
  function nia(){
    const x=91,y=114;
    oval(x,y,10,'#0a172463',2);rect(x-4,y-5,3,5,ink);rect(x+2,y-5,3,5,ink);
    rect(x-6,y-15,13,11,ink);rect(x-5,y-13,11,8,'#168779');rect(x-5,y-6,11,2,mint);
    rect(x-5,y-14,11,4,red);oval(x,y-19,7,ink);oval(x,y-19,6,copper);
    rect(x-3,y-21,9,6,'#ffb56f');rect(x+2,y-20,2,2,ink);rect(x-5,y-24,8,4,gold);
    rect(x-3,y-25,7,2,cream);oval(x-6,y-21,3,wood);oval(x-7,y-22,3,gold);rect(x-5,y-21,2,3,mint);
    rect(x+4,y-13,11,9,wood);rect(x+5,y-12,9,6,cream);rect(x+9,y-12,1,6,brass);rect(x+4,y-9,3,3,'#ffb56f');
  }
  return function draw(step,t=0){
    const clean=['sign','charted','ribbon','marked'].includes(step);
    const pulled=['ribbon','key','marked','plain'].includes(step);
    if(shown!==step){
      shown=step;seed=441;c=base.getContext('2d');
      masonry();pool();platform(0,104,113);sign(clean);
      for(let i=0;i<3;i++){
        rect(20+i*19,92,17,20,wood);rect(22+i*19,93,14,17,brick);
        line(21+i*19,93,34+i*19,109,oak,2);
        line(21+i*19,109,34+i*19,93,oak,2);
      }
      lamp(37,104,4);
      seed=716;
      for(let i=0;i<14;i++)ivy(1+roll(36),105,10+roll(25));
      platform(232,152,139);platform(268,116,154);platform(296,88,168);
      signalCabin(pulled);nia();
    }
    c=view;c.drawImage(base,0,0);
    for(let i=0;i<54;i++){
      const y=93+(i*59)%87,x=171+sin(i*8)*(y-85)+4*sin(2*t+i);
      rect(x,y,2+2*(1+sin(i+t*3)),1,i%3?'#64d7c999':'#d1ffc384');
    }
    for(let i=0;i<36;i++){
      const x=123+(i*97)%119+sin(t+i)*4,y=18+(i*43)%79+cos(t+i)*3;
      rect(x,y,1,1,i%3?'#c7ffe492':'#f7c765');
    }
    if(clean)glow(71,60,39,gold,'26');
    if(pulled)cross(347,89,3+round(sin(t*4)));
    if(step==='sign')cross(108,62,3+round(sin(t*3)));
    drawFighter(c,'tess',316,165,'idle',t);
  };
}
