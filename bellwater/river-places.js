import {skiff} from './sprites.js';

const {sin,cos,round,abs,sqrt,PI}=Math;
const ink='#142337',blue='#1f4657',mint='#75ffdb',sun='#fff4b3',amber='#ffc256',
  brass='#d67e36',oak='#955139',wood='#512e35',ivory='#fffde1';
const moss=['#12363c','#125249','#297555','#55a055','#b2d964'];
const willow=['#195356','#28685b','#519254','#9dbc53','#e8db72'];

// Bake the riverbanks and their broken reflections once when the boat arrives.
export function makeRiverPlaces(canvas){
  const view=canvas.getContext('2d');
  const bank=document.createElement('canvas');
  bank.width=384;bank.height=180;
  let c,placeName,revealed,seed;
  const dice=n=>Math.floor((seed=Math.imul(1664525,seed)+1013904223>>>0)*n/4294967296);
  const pick=a=>a[dice(a.length)];
  function box(x,y,w,h,k){
    c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,u,v,k,b=1){
    const n=Math.ceil(Math.max(abs(x-u),abs(y-v),1));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,b,b,k);
  }
  function oval(x,y,w,h,k){
    for(let i=-h;i<=h;i++){
      const a=round(w*sqrt(1-i*i/h/h));
      box(x-a,y+i,a*2+1,1,k);
    }
  }
  const disc=(x,y,r,k)=>oval(x,y,r,r,k);
  function glow(x,y,r,k,alpha='aa'){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,k+alpha);g.addColorStop(1,k+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  function wash(x,y,w,h,...colors){
    const g=c.createLinearGradient(x,y,x,y+h);
    colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));
    box(x,y,w,h,g);
  }
  function sparkle(x,y,r,k=ivory){
    box(x-r,y,2*r+1,1,k);box(x,y-r,1,2*r+1,k);
  }
  function bush(x,y,w,h,p=moss){
    oval(x,y,w,h,p[0]);
    for(let i=0;i<w*h*.65;i++){
      const u=dice(2*w+1)-w,v=dice(h+3),top=y+v-h*sqrt(1-u*u/w/w);
      box(x+u,top,1+dice(4),1+dice(2),p[(v<3?3:1)+dice(2)]);
      if(!dice(39))box(x+u,top-1,2,2,pick([sun,'#ffa877','#f56c67']));
    }
  }
  function ivy(x,y,h,p=moss){
    const curve=dice(6);
    for(let j=0;j<h;j++){
      const u=x+round(2*sin(j*.19+curve));
      box(u,y+j,2,2,p[0]);
      if(j%4)continue;
      const d=j%8?1:-1;
      line(u,y+j,u+3*d,y+j+2,p[1],3);
      line(u,y+j,u+3*d,y+j+1,p[3+dice(2)],2);
      box(u+3*d,y+j+2,2,2,p[2]);
      if(!dice(5))box(u+3*d,y+j+3,2,3,'#ff9579');
    }
  }
  function valley(){
    wash(0,0,384,123,'#4797a7','#98dcc0','#ffeda9','#f4b972');
    for(let j=0;j<58;j++){
      const x=dice(384),y=dice(49);
      box(x,y,dice(30)+6,2,'#fff9cf88');box(x-6,y+2,dice(28)+6,1,'#fff9cf91');
    }
    const sx=placeName==='steps'?174:127;
    glow(sx,36,59,'#ffda7e');disc(sx,36,11,sun);
    for(let i=0;i<3;i++){
      let q=0;
      for(let x=0;x<384;x++){
        q=.82*q+dice(3)-1;
        const peaks=Math.min(53,13+.83*abs(x-55),28+.8*abs(x-93),28+.77*abs(x-199),14+.88*abs(x-221));
        const y=round(q+(i?52+i*10+5*sin(x*.07+i*2)+2*sin(x*.19):peaks));
        const k=['#74a6a4','#42888b','#226872'][i];
        box(x,y,1,102-y,k);
        if(!i&&y<35)box(x,y,1,(35-y)*.46+dice(3),'#d5ddad');
        if(i===2)box(x,y-dice(7),1,8,k);
      }
    }
    glow(sx,46,55,'#ffcf71','cc');
    for(const [x,y] of [[sx-19,28],[sx-13,22],[sx-9,31],[sx+17,20]]){
      line(x-2,y,x,y+2,'#476472');line(x,y+2,x+3,y-1,'#476472');
    }
    for(let x=0;x<384;x+=7)bush(x,80+dice(7),7+dice(6),5+dice(6),willow);
    wash(0,86,384,40,'#77b997','#329a8b','#215b70');
    for(let i=0;i<270;i++)box(dice(384),87+dice(32),2+dice(16),1,pick(['#238477','#ffc77166','#ccf8b477']));
  }
  function river(){
    wash(0,122,384,58,'#57bfa4','#20898a','#135b70','#0c334d');
    const frame=c.getImageData(0,0,384,180),p=frame.data;
    for(let j=0;j<58;j++){
      const row=121-round(j*1.33),a=.63-j*.007;
      let dx=0;
      for(let x=0;x<384;x++){
        if(x%6===0)dx=round(sin(j*1.45)*2)+dice(5+round(j/4))-2-round(j/8);
        const k=4*((j+122)*384+x),src=4*(row*384+Math.max(0,Math.min(383,x+dx)));
        for(let h=0;h<3;h++)p[k+h]+=a*(p[src+h]-p[k+h]);
      }
    }
    c.putImageData(frame,0,0,0,122,384,58);
    for(let i=0;i<540;i++)box(dice(384),122+dice(58),dice(12)+1,1,
      pick(['#17365277','#9aefbf66','#16476488','#6de0d566','#00768677']));
    for(const [x,y] of [[10,136],[45,160],[269,142],[339,158],[374,133],[355,174]]){
      for(let j=0;j<15;j++){
        const u=x+dice(41)-20,v=y+dice(14);
        oval(u,v,6,2,'#124648');oval(u,v-1,5,1,'#549557');
        box(u-4,v-2,5,1,'#a3bf58');
        if(j%5===2){
          box(u-2,v-4,5,3,'#d6536a');box(u-1,v-5,3,3,'#ff9386');box(u,v-5,2,2,'#ffd995');
        }
      }
    }
  }

  // The stair temple. A pierced aqueduct feeds two curtains of water.
  function stone(x,y,w,h){
    box(x,y,w,h,ink);box(x+1,y,w-2,h-1,pick(['#37606b','#3d676d','#315664','#39646a']));
    box(x+1,y,w-2,1,'#6b9081');box(x+1,y+1,2,h-2,'#4e817e');
    for(let i=0;i<5;i++)box(x+2+dice(w-6),y+1+dice(h-3),dice(3)+1,1,'#1c3c4c80');
  }
  function arch(x,y,r){
    for(let j=-r;j<=r;j++){
      const a=y-round(r*sqrt(1-j*j/r/r));
      box(x+j,0,1,a,ink);
      box(x+j,a-14,1,12,j<0?'#467175':'#355664');
      box(x+j,a-3,1,1,'#81aa8b');
      box(x+j,a-16,1,1,'#6b9081');
      box(x+j,a,1,2,'#182e41');
      box(x+j,a+2,1,1,'#b1bf86');
      if(j%8===0)line(x+j,a-1,x+j*1.1,a-15,ink);
    }
    stone(x-6,y-r-15,13,20);
    box(x-1,y-r-10,3,9,'#d7bb72');box(x-3,y-r-7,7,2,'#d7bb72');
  }
  function falls(x,y,w){
    wash(x-w,y,w*2,122-y,'#78d9be','#50ada8','#287f8a','#a1f1d4');
    for(let i=-w;i<w;i++){
      box(x+i,y,1,122-y,pick(['#b9f3d350','#1749694d','#5ccfb068','#c9ffd691']));
      box(x+i,y+dice(122-y),1,2+dice(10),'#b0f5df97');
      box(x+i,y,1,1+dice(3),'#d8ffd6');
      oval(x+i,121-dice(3),dice(3)+2,2,pick(['#59b5af','#b9f7d8','#e6ffc8']));
    }
  }
  function heron(){
    const shadow='#39616a',stone='#9abad0',lit='#fce6a2';
    for(const [a,b,k,w] of [[0,1,ink,4],[1,0,stone,2],[2,0,lit,1]]){
      line(81+a,67+b,87+a,77+b,k,w);line(87+a,77+b,82+a,84+b,k,w);
      line(87+a,70+b,89+a,84+b,k,w);
    }
    oval(83,68,14,8,ink);oval(83,67,13,7,stone);
    for(let i=0;i<5;i++){
      line(85,65+i,68,71+i,shadow,2);
      line(82,65+i,68-i,70+i*2,i%2?stone:lit,2);
    }
    for(const [k,w] of [[ink,8],[stone,6],[lit,3]]){
      line(86,65,81,59,k,w);line(81,59,86,51,k,w);
    }
    oval(90,53,7,5,ink);oval(90,53,6,4,lit);
    box(91,52,2,2,ink);
    line(95,53,109,55,ink,2);line(95,54,109,55,amber);line(79,50,89,49,lit);
  }
  function tablet(open){
    stone(219,60,43,61);stone(215,54,51,8);stone(215,114,51,7);
    box(223,63,35,50,blue);box(225,65,31,46,ink);
    for(const d of [-1,1]){
      line(240,66,240+d*15,89,'#c59356',2);
      line(240,110,240+d*15,89,'#c59356',2);
      ivy(240+d*19,56,43+dice(12));
    }
    if(open){
      glow(240,90,41,'#33dabe');
      for(const d of [-1,1]){
        line(239,71,239+d*12,89,mint,3);line(239+d*12,89,239,106,mint,3);
        line(240,73,240+d*11,89,ivory);
        line(240+d*11,89,240,105,ivory);
      }
      sparkle(240,90,6,mint);sparkle(240,90,3,ivory);
    }else{
      for(let i=-3;i<=3;i++)ivy(240+i*5,59,40+dice(18),willow);
      bush(239,75,14,8,willow);
      glow(240,90,17,mint,'89');sparkle(240,90,3,mint);
    }
  }
  function steps(open){
    for(const [x,w] of [[0,12],[57,51],[216,62],[339,45]]){
      for(let i=0;i<11;i++)stone(x,i*12-9,w,12);
    }
    arch(34,50,26);arch(162,72,55);arch(309,57,31);arch(373,67,28);
    for(const x of [60,107,217,277,341]){
      for(let i=0;i<8;i++)stone(x-8,36+i*11,17,11);
      for(const y of [38,49,99,108,116])stone(x-12,y,25,6);
    }
    for(let i=0;i<11;i++){
      const y=57+i*6,w=27+i*3;
      stone(162-w,y,w*2,7);box(163-w,y,w*2-2,2,i<6?'#b9d8b2':'#86bb99');
      box(164-w,y+2,w*2-4,1,'#60a793');box(162-w+dice(w*2),y+2,1,4,ink);
      for(const d of [-1,1])stone(158+d*w,y-5,9,12);
      const v=140-i*1.5;
      box(v,y,11+i,7,'#69c8b7ae');box(v,y,11+i,2,'#ceffdbcc');
      box(v+dice(7),y,2,7,'#95ffe1ae');
    }
    glow(162,47,53,'#fffab9','70');
    for(let i=0;i<7;i++){
      const x=138+dice(58),w=3+dice(10);
      for(let y=33;y<119;y++)box(x-(y-33)*.54,y,w+(y-33)/11,1,'#fffcc817');
    }
    for(const x of [34,309,374]){
      stone(x-19,61,39,62);falls(x,61,13);
    }
    for(let i=0;i<90;i++){
      const x=dice(384),h=x>105&&x<219?3:dice(20);
      bush(x,h-5,6+dice(13),6+dice(9));
      if((x<105||x>219)&&!dice(3))ivy(x,h,15+dice(35));
    }
    for(const x of [3,60,105,217,269,347])for(let i=0;i<8;i++)bush(x+dice(26)-13,83+dice(37),6+dice(9),4+dice(8));
    stone(74,83,25,38);stone(69,82,35,7);heron();
    for(let i=0;i<11;i++)bush(56+dice(63),110+dice(11),5+dice(8),4+dice(5));
    tablet(open);
    seed=312;
    for(let i=0;i<6;i++)bush(210+dice(61),53+dice(4),5+dice(5),4+dice(5),willow);
  }

  // The ferry landing. A slung brass drive and an old paddle wheel.
  function timber(x,y,w,h){
    box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,wood);
    box(x+1,y+1,w>h?w-2:2,w>h?2:h-2,brass);
    for(let i=0;i<w*h/18;i++)box(x+1+dice(w-3),y+1+dice(h-3),1,2,oak);
  }
  function wheel(x,y,r,crank=false){
    for(let j=0;j<12;j++){
      const a=j*PI/6,u=x+cos(a)*r,v=y+sin(a)*r;
      line(x-2,y-2,u-2,v-2,ink,5);
      line(x-1,y-1,u-1,v-1,crank?brass:oak,3);
      line(x,y,u,v,crank?sun:amber);
      if(!crank){
        const d=cos(a)*5,f=sin(a)*5;
        line(u-f-2,v+d-2,u+f-2,v-d-2,ink,6);
        line(u-f-1,v+d-1,u+f-1,v-d-1,brass,4);
      }
    }
    for(const [k,w] of [[ink,7],[crank?brass:oak,5],[crank?sun:amber,2]]){
      for(let j=0;j<110;j++){
        const a=j*PI/55;
        box(x+cos(a)*(r-3)-3,y+sin(a)*(r-3)-3,w,w,k);
      }
    }
    disc(x,y,7,ink);disc(x,y,6,brass);disc(x,y,4,amber);disc(x,y,2,wood);
  }
  function pennant(){
    timber(95,49,4,57);disc(97,49,3,ink);disc(97,49,2,amber);
    for(let i=0;i<29;i++){
      const y=55+round(2*sin(i*.24)),x=94-i;
      const half=8-Math.max(0,round((i-18)/2));
      for(const offset of [0,16-half]){
        box(x,y+offset,1,half,wood);
        box(x,y+offset+(offset===0?1:0),1,half-1,i<8?'#c03439':'#ff5b39');
      }
      box(x,y+1,1,2,'#ffc452');box(x,y+13,1,1,amber);
    }
    for(let j=-4;j<=4;j++)box(85-4+abs(j),64+j,9-2*abs(j),1,sun);
    box(84,63,3,3,'#dc4740');
  }
  function ferryboat(){
    for(const x of [29,68,115,145])timber(x,72,5,36);
    for(let j=0;j<7;j++)box(20+j*2,72-j,139-j*4,2,j%2?oak:wood);
    for(let j=0;j<5;j++)box(28,77+j*5,102,4,'#724334');
    for(const x of [36,55,80,98]){
      box(x,78,15,17,ink);box(x+1,79,13,15,'#396360');
      box(x+1,79,5,11,'#93b88e');box(x+7,79,2,16,wood);box(x+1,88,13,1,wood);
    }
    for(let j=0;j<19;j++){
      const low=13+round(j*.8),high=173-round(j*.65);
      box(low,103+j,high-low,1,ink);
      if(j<17)box(low+2,103+j,high-low-4,1,[amber,brass,wood,oak,wood,oak,oak,wood,'#385b5c','#307374',ink][Math.min(j,10)]);
    }
    timber(6,97,176,7);wheel(136,97,27);
    for(let i=0;i<8;i++)bush(25+dice(42),69+dice(4),5+dice(4),4);
    pennant();
  }
  function lodge(){
    box(281,40,104,65,wood);box(287,40,71,65,'#f1bd78');
    for(const x of [278,307,331,353,374])timber(x,42,6,62);
    for(const x of [289,315,338]){
      box(x,60,15,19,ink);box(x+1,61,13,17,'#d96838');
      box(x+2,61,11,15,amber);box(x+2,61,4,12,sun);
      box(x+7,61,2,18,wood);box(x+1,68,13,2,wood);glow(x+7,67,13,amber,'80');
    }
    timber(282,79,75,5);
    for(let i=0;i<2;i++){
      line(287+26*i,85,304+26*i,98,wood,3);
      line(287+26*i,85,304+26*i,98,oak);
    }
    for(let j=0;j<38;j++){
      const w=round(j*1.25),x=318-w;
      box(x,10+j,w*2+61,1,wood);
      box(x+3,10+j,w*2-5,1,j>7?'#d89663':wood);
      box(x+w*2,10+j,60,1,['#a54533','#b24c34','#84333a','#642b35'][j%4]);
      box(x+2*w+1,10+j,3,1,'#ff9355');
      box(x,10+j,2,1,amber);
    }
    timber(268,47,116,6);timber(316,16,5,31);
    line(284,43,315,24,wood,3);line(351,43,320,24,wood,3);
    disc(318,32,8,ink);disc(318,32,7,brass);disc(318,32,5,wood);
    box(318,27,1,11,amber);box(313,32,11,1,amber);
    for(let j=0;j<14;j++)bush(336+dice(58),45+dice(7),5+dice(5),3+dice(4));
    for(const x of [367,382,353])ivy(x,47,16+dice(18));
    for(const x of [278,311,348,376])timber(x,89,10,34);
    timber(270,99,114,12);
    for(let i=0;i<12;i++)bush(343+dice(50),97+dice(12),6+dice(8),3+dice(6));
  }
  function windlass(open){
    timber(261,21,13,101);timber(205,25,77,9);
    line(219,32,262,67,ink,7);line(220,32,262,67,oak,5);line(220,33,262,68,amber);
    line(211,28,210,95,ink,2);line(214,29,214,102,oak,2);
    for(const y of [30,60,66,100])timber(258,y,19,5);
    for(const x of [211,264]){
      disc(x,29,7,ink);disc(x,29,5,brass);disc(x,29,3,amber);disc(x,29,1,ink);
    }
    line(215,29,243,85,ink,5);line(217,29,245,85,amber,2);
    timber(233,57,26,49);
    wheel(245,86,21,true);
    const x=open?232:258,y=open?95:75;
    line(245,86,x,y,wood,4);disc(x,y,5,ink);disc(x,y,3,brass);box(x-1,y-2,3,2,sun);
    if(open){
      for(let j=0;j<13;j++){
        const u=212+5*j,v=97+15*sin(j*PI/12);
        oval(u,v,5,4,ink);oval(u,v,4,3,amber);oval(u,v,3,2,wood);
        box(u-3,v-2,4,1,sun);
      }
      glow(245,110,28,amber,'75');
    }else{
      line(212,95,212,120,ink,3);line(212,95,212,120,oak);
      oval(212,121,7,1,'#b4ecca');
    }
  }
  function ferry(open){
    for(let j=0;j<5;j++){
      const x=191+j*27;
      for(let i=-14;i<=14;i++){
        const h=round(18-12*sqrt(Math.max(0,1-i*i/144)));
        box(x+i,71,1,h,'#476764');box(x+i,72,1,1,'#d4b667');
        box(x+i,71+h-2,1,1,'#8f9b78');
      }
      box(x-13,67,2,5,'#5b6353');box(x-13,66,2,2,sun);
    }
    for(let i=0;i<26;i++)bush(dice(47),41+dice(64),8+dice(14),6+dice(12));
    ferryboat();lodge();windlass(open);
    for(let i=0;i<15;i++)bush(dice(25),104+dice(16),6+dice(8),3+dice(7));
    for(let i=0;i<15;i++)bush(348+dice(40),113+dice(10),6+dice(8),4+dice(4));
  }

  return function draw(place,progress,t=0){
    const open=progress>=1;
    if(placeName!==place||revealed!==open){
      placeName=place;revealed=open;seed=371;
      c=bank.getContext('2d');
      valley();
      if(place==='steps')steps(open);else ferry(open);
      seed=804;
      river();
    }
    c=view;
    c.drawImage(bank,0,0);
    for(let i=0;i<64;i++){
      const x=(i*89)%384+sin(t*2+i)*4,y=123+(i*37)%57;
      box(x,y,4+3*cos(4*t+i),1,i%5?'#a7fee388':'#fbf7bbcb');
    }
    if(place==='steps'){
      for(let i=0;i<46;i++){
        const x=[34,309,374][i%3]+(i*13)%25-12;
        box(x,64+(i*19+t*42)%51,1,4+(i%3),'#eeffda80');
        box(x,121-2*sin(t*7+i),3,1,'#efffd6');
      }
      for(let j=0;j<7;j++)box(137+(j*5)%11-j,58+(t*28+j*9)%60,2,2,'#f7ffdaad');
      if(open){
        glow(240,90,18+round(3*sin(t*4)),mint,'8d');sparkle(240,90,4);
        if(progress>=2)for(let j=0;j<2;j++){
          const r=25+(t*14+13*j)%26;
          for(let i=0;i<88;i++){
            const a=2*PI*i/88;
            box(240+r*cos(a),90+r*sin(a),1,1,'#a3ffebda');
          }
        }
      }
    }else if(open){
      const x=244+sin(t*2)*25;
      sparkle(x,112-abs(244-x)*.42,3);
      if(progress>=2)for(let j=0;j<5;j++)sparkle(213+j*14,101+8*sin(j*.78),round(2+sin(5*t+j)),sun);
    }
    for(let i=0;i<23;i++)box(i*67%384+sin(t+i)*6,14+(i*47)%94+sin(t*2+i)*4,1,1,'#fff9adce');
    skiff(c,place==='steps'?112:180,165+sin(t*2)*1.6,1,false);
  };
}
