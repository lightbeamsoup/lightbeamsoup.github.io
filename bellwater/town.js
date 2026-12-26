import {keeper} from './sprites.js';

const {abs,cos,sin,round,floor,sqrt,PI,min,max}=Math;
const ink='#14243a',plum='#322a43',beam='#572f37',nut='#95503b',copper='#d67b40';
const gold='#ffbb56',corn='#ffde87',cream='#fff5bd',mint='#82ffdc',peach='#ffbd83';
const pine=['#152e3d','#16504d','#26705a','#529353','#9fbe5a'];
const lime=['#214149','#216757','#568d58','#a5b74b','#d6cf60'];
const maple=['#42223a','#883445','#b95047','#e37539','#ffab49'];
const tiles=['#6d2e43','#aa3d3d','#df5a32','#ffa853'];
const slate=['#23354d','#184b62','#236c77','#62b79e'];

// The same bank from the first spell to the first train. Paint the static
// layers once per change to the skyline, then animate the river and residents.
export function makeTown(canvas){
  const base=document.createElement('canvas');
  base.width=384;base.height=180;
  const view=canvas.getContext('2d');
  let c,seed,skyline;
  const dice=n=>floor(n*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[dice(list.length)];
  function box(x,y,w,h,k){
    c.fillStyle=k;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,u,v,k,width=1){
    const n=max(1,Math.ceil(max(abs(x-u),abs(y-v))));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,width,width,k);
  }
  function disc(x,y,w,k,h=w){
    for(let i=-h;i<=h;i++){
      const r=round(w*sqrt(1-(i/h)**2));
      box(x-r,y+i,r*2+1,1,k);
    }
  }
  function wash(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    box(0,y,384,h,g);
  }
  function glow(x,y,r,k,alpha='ae'){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,k+alpha);g.addColorStop(1,k+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  function star(x,y,r,k){
    box(x-r,y,r*2+1,1,k);box(x,y-r,1,2*r+1,k);
  }
  function bush(x,y,w,h,p=pine){
    disc(x,y,w,p[0],h);
    for(let i=0;i<w*h*.7;i++){
      const u=dice(2*w-1)-w+1;
      const v=round(h*sqrt(1-u*u/w/w)),d=dice(v+4);
      box(x+u,y-v+d,2+dice(3),1+dice(2),p[d<3?3+dice(2):1+dice(2)]);
      if(d<3&&!dice(14))box(x+u,y-v+d,2,1,pick([gold,peach,'#fd7661']));
    }
  }
  function forest(x,y,w,h,p){
    for(let i=0;i<w/5;i++)bush(x+dice(w),y+dice(h),4+dice(7),3+dice(7),p);
  }
  function sky(dusk){
    if(dusk)wash(0,100,'#353474','#86538c','#dc7778','#ffa563','#ffbf62');
    else wash(0,100,'#4b8fb6','#96d3d4','#ffe9a7','#ffc475','#ffac6a');
    const sun=dusk?45:27;
    glow(154,sun,91,dusk?'#ff843b':'#ffda75','d5');
    for(let j=0;j<17;j++){
      const x=dice(380),y=dice(39)-6;
      for(let i=0;i<9;i++){
        const u=x+dice(40)-20,v=y+dice(6);
        box(u,v,dice(21)+9,3,dusk?'#e3787a60':'#fff7cc88');
        box(u-2,v+3,8+dice(16),1,dusk?'#fca57677':'#fff7cc96');
      }
    }
    disc(154,sun,13,'#fffbc1');glow(154,sun,27,'#fffdb9');
    for(let j=0;j<4;j++){
      const p=dusk?['#aa6684','#884e73','#634263','#3e3855']:['#81acc2','#568aa3','#3c717a','#215662'];
      let jitter=0;
      for(let x=0;x<384;x++){
        const ridge=min(abs(x-91)*.8+17,abs(x-117)*1.06+33,abs(x-214)*.92+21,abs(x-358)*.76+16,61);
        jitter=jitter*.78+dice(3)-1;
        const y=round((!j?ridge:j===1?ridge*.6+35:52+j*7+sin(x*.082+j)*6+cos(x*.026+1)*4)+jitter);
        box(x,y,1,95-y,p[j]);
        if(!j&&y<41){
          const lit=x<154?x>91:x<214;
          box(x,y,1,(41-y)*.37+dice(4),lit?dusk?'#fa997b':'#fff0ba':dusk?'#bd7682':'#bfdddd');
        }
        if(j>1&&dice(3)===0)box(x,y-dice(5),1,6,p[j]);
      }
    }
    glow(154,64,64,dusk?'#ff9e55':'#ffdd8a','bd');
    forest(0,69,129,13,lime);forest(199,64,188,17,lime);
  }
  function coping(x,y,w,h){
    box(x,y,w,h,plum);
    for(let j=1;j<h-1;j+=4){
      for(let k=0;k<w;k+=8){
        const u=k+(j%8===1?-4:0);
        box(x+max(u,1),y+j,min(w-1,u+7)-max(u,1),3,pick(['#7b6967','#746368','#565269','#9b8069']));
      }
    }
    box(x,y,w,2,'#dca46c');box(x,y,w,1,corn);
  }
  function viaduct(s){
    // At first the overgrown ledge ends in a sealed rock face.
    for(let j=0;j<3;j++){
      const x=118+j*33;
      for(let i=-17;i<=17;i++){
        const v=round(27-18*sqrt(1-min(1,(i/14)**2)));
        box(x+i,65,1,v,plum);
        box(x+i,65,1,v-3,'#7c5f5f');box(x+i,65,1,2,'#dba96f');
        box(x+i,66+v-6,1,1,'#d9a16e');
      }
      box(x+12,88,10,5,plum);box(x+12,88,10,1,copper);
    }
    for(let i=0;i<16;i++)bush(80+dice(32),68+dice(13),8+dice(10),7+dice(14),pine);
    if(!s.tunnel){
      forest(99,63,30,6,pine);forest(191,60,19,5,pine);
      bush(149,68,9,3,lime);
      return;
    }
    disc(110,56,17,plum);disc(110,56,16,'#ae8b6b');disc(110,56,13,ink);
    box(97,56,27,11,ink);box(94,56,4,11,'#846566');box(122,56,4,11,'#846566');
    for(let j=0;j<=12;j++){
      const a=j*PI/12;
      line(110+13*cos(a),56-13*sin(a),110+16*cos(a),56-16*sin(a),beam);
    }
    box(108,40,5,6,s.third?mint:gold);
    if(s.third){
      box(104,62,109,5,ink);box(104,62,109,1,corn);box(105,65,109,1,copper);
      for(let x=104;x<213;x+=5)box(x,63,2,3,nut);
      for(let x=104;x<213;x+=16){
        box(x,59,2,4,ink);box(x,58,2,2,mint);glow(x,59,5,mint);
      }
      glow(110,43,11,mint);
    }else{
      box(100,57,20,2,beam);line(100,62,118,51,nut,3);
      box(108,54,4,3,gold);
    }
  }
  function stationSign(){
    // Nia hung the enamel sign over the middle arch, under the old track.
    for(const x of [135,169])box(x,66,2,6,beam);
    box(130,69,46,11,ink);box(131,70,44,9,gold);box(132,71,42,7,'#153541');
    const letters={
      R:[6,5,6,5,5],E:[7,4,6,4,7],D:[6,5,5,5,6],B:[6,5,7,5,6],
      A:[2,5,7,5,5],N:[5,7,7,7,5],K:[5,5,6,5,5]
    };
    [...'REEDBANK'].forEach((letter,i)=>{
      letters[letter].forEach((row,j)=>{
        for(let k=0;k<3;k++)if(row&(4>>k))box(134+i*4+k,72+j,1,1,cream);
      });
    });
    box(167,74,5,1,mint);
    line(170,72,172,74,mint);line(170,76,172,74,mint);
  }
  function roof(x,y,w,h,p=tiles){
    box(x-w,y,w*2+1,3,ink);
    for(let i=0;i<h;i++){
      const a=round((h-i)*w/h);
      box(x-a-1,y-i,a*2+3,1,plum);
      box(x-a,y-i,a*2+1,1,i%4?p[1]:p[0]);
      box(x-a,y-i,a+1,1,i%4?p[2]:p[1]);
      box(x-a,y-i,2,1,p[3]);
      if(a>3)box(x-a+dice(a),y-i,2,1,p[3]);
    }
  }
  function house(x,y,w,h,lit,p){
    box(x-w,y-h,w*2+1,h,beam);
    box(x-w+1,y-h,w,h,lit?'#a46053':'#ffd187');
    box(x+1,y-h,w-1,h,lit?'#724059':'#bc6847');
    box(x,y-h,1,h,beam);
    for(let j=4;j<h-2;j+=7){
      for(const u of [x-w+2,x+2]){
        box(u,y-h+j,4,5,beam);box(u+1,y-h+j,2,3,lit?corn:'#465264');
        if(lit)glow(u+2,y-h+j+2,5,gold);
      }
    }
    box(x-2,y-7,5,8,beam);box(x-1,y-6,3,6,nut);
    roof(x,y-h,w+1,w+1,p);
  }
  const towers=[[237,49],[276,38],[315,49]];
  function belfry(x,y,i){
    const ring=['#b27051','#996859','#7c5251'][i];
    box(x-13,y-13,27,51,plum);box(x-12,y-9,25,42,ring);
    box(x-12,y-9,12,42,'#dd965b');box(x-8,y-7,17,17,ink);
    disc(x,y-4,8,ink);
    for(const dx of [-12,9]){
      box(x+dx,y-9,4,30,nut);box(x+dx,y-9,2,30,corn);
      box(x+dx-1,y-10,6,3,'#bd8054');box(x+dx-1,y+8,6,3,gold);
    }
    box(x-14,y+10,29,4,plum);box(x-14,y+10,29,1,corn);
    for(const u of [-5,1]){
      box(x+u,y+16,4,9,plum);box(x+u+1,y+17,2,7,beam);
    }
    roof(x,y-13,16,i===1?19:16,slate);
    box(x-1,y-35,2,8,beam);disc(x,y-35,2,gold);
    if(i===1){
      box(x+1,y-35,10,3,'#c93c35');box(x+1,y-32,6,2,tiles[1]);
    }
  }
  function village(s){
    for(let i=0;i<10;i++)house(226+i*18,78,7,16+dice(13),s.power,tiles);
    for(let i=0;i<towers.length;i++)belfry(...towers[i],i);
    forest(211,78,164,8,pine);
    for(let j=0;j<9;j++)house(216+j*19,93,8,12+dice(11),s.power,j%5?tiles:slate);
    if(s.landing){
      for(let i=0;i<3;i++)house(196+i*16,99,7,12+dice(7),s.power,tiles);
    }
    if(s.second){
      coping(331,43,12,34);box(329,39,16,5,plum);box(330,40,14,1,gold);
      house(342,92,17,21,s.power,slate);
      disc(342,83,7,ink);box(335,83,15,10,ink);
      box(337,86,11,6,'#f1602c');box(339,87,7,5,corn);
      glow(342,88,12,'#ff702c');
    }
    const x=s.landing?185:214;
    coping(x,93,384-x,10);forest(x+5,93,116,3,pine);
    for(let i=0;i<12;i++)box(x+8+i*14,100,2,5,ink);
  }
  function mill(s){
    // Oak frame, a round loft window and the worn iron wheelshaft.
    const x=27;
    coping(0,100,84,13);
    box(0,53,78,47,beam);box(0,56,51,43,s.power?'#b05d43':'#ffd489');
    box(52,56,24,44,nut);
    for(let i=0;i<4;i++){
      const u=i*18-8;
      line(u,56,u+18,77,beam,2);line(u+16,56,u,77,beam,2);
      box(u+1,55,3,45,beam);box(u+4,56,1,44,copper);
      box(u+5,61,11,14,beam);box(u+6,62,9,11,s.power?corn:'#ae6951');
      box(u+10,62,1,11,beam);box(u+6,67,9,1,beam);
      if(s.power)glow(u+10,68,10,gold);
    }
    box(0,78,77,4,beam);box(0,78,76,1,copper);
    box(17,82,18,20,ink);box(18,83,16,18,nut);
    for(let i=0;i<4;i++)box(19+i*4,84,1,17,copper);
    box(28,93,3,2,corn);
    box(51,57,4,42,beam);box(52,59,1,41,copper);
    box(67,56,4,45,beam);
    box(55,16,10,29,beam);box(56,15,5,27,nut);
    for(let i=0;i<4;i++)box(56,19+4*i,7,1,copper);
    box(53,13,14,5,plum);box(53,13,13,1,copper);
    for(let j=0;j<=32;j++){
      const u=x-j, v=x+j;
      box(u,21+j,38+j*2,1,j%4===3?tiles[0]:tiles[1]);
      box(u,21+j,j*2,1,s.power?'#9f5347':'#f2aa60');
      for(let i=0;i<5;i++)box(v+8*i+j%2,21+j,3+dice(4),1,j%4===1?tiles[2]:tiles[0]);
    }
    box(x-1,21,3,31,beam);box(0,45,47,3,beam);
    line(x,19,-4,52,beam,4);line(x,19,57,52,beam,4);
    line(x,19,-4,52,corn,2);line(x,20,57,52,gold,2);
    disc(x,38,8,beam);disc(x,38,6,s.power?corn:'#7d5348');
    box(x-1,32,2,13,beam);box(x-6,38,13,1,beam);
    if(s.power)glow(x,38,15,gold);
    box(0,53,84,5,ink);box(0,54,83,2,copper);
    line(61,107,85,86,ink,6);line(62,108,85,87,nut,3);
    box(58,86,30,10,ink);box(59,87,28,6,nut);box(59,87,28,2,copper);
    for(let i=0;i<6;i++)bush(dice(50),78,4+dice(4),2,pine);
    forest(0,107,55,4,pine);
  }
  function waters(s){
    // Break the reflection into horizontal strips before layering piers over it.
    for(let i=0;i<65;i++){
      c.globalAlpha=.55-i*.007;
      c.drawImage(base,0,max(0,100-round(1.25*i)),384,1,dice(9)-4,106+i,384,1);
    }
    c.globalAlpha=1;
    for(let i=0;i<940;i++){
      const x=dice(384),y=105+dice(76);
      box(x,y,2+dice(12),1,pick(['#1556746b','#71bcaa61','#0f314442','#ffce6c48']));
    }
    for(let i=0;i<104;i++){
      const y=91+dice(89),w=(y-70)*.23;
      box(152+sin(y*4)*w+dice(20)-10,y,4+dice(12),1,s.power?'#ff95698d':'#ffed988d');
    }
  }
  function wharf(x,y,w){
    for(let i=0;i<w;i+=32){
      const u=x+6+i;
      box(u-3,y,7,22,ink);box(u-2,y,5,21,beam);box(u-1,y,2,20,nut);
      line(u,y+17,u+13,y+4,ink,3);line(u,y+17,u+13,y+4,nut);
      box(u-5,y+22,10,1,'#73c3ad');box(u-3,y+23,8,1,'#cace91');
    }
    for(let j=0;j<5;j++){
      box(x,y-13+3*j,w,3,beam);box(x,y-13+3*j,w,2,j%2?copper:nut);
      for(let i=0;i<w/9;i++)box(x+dice(w-6),y-13+3*j,4+dice(3),1,'#ffdb775c');
    }
    box(x,y+1,w,7,ink);box(x+1,y+1,w-2,5,nut);box(x+1,y+1,w-2,1,gold);
    for(let i=0;i<w;i+=32)box(x+5+i,y+3,2,2,beam);
    for(const u of [x+3,x+w-5]){
      box(u-4,y-11,9,20,ink);box(u-3,y-10,7,17,beam);box(u-2,y-10,2,16,nut);
      disc(u,y-11,4,ink,2);disc(u,y-11,3,copper,1);box(u-1,y-11,3,1,beam);
      box(u-3,y-6,7,2,gold);
    }
  }
  function landings(s){
    wharf(-4,122,64);wharf(293,136,94);
    if(s.machine==='winch'||s.landing==='quay')wharf(230,130,67);
    if(s.machine==='saw'||s.landing==='mill')wharf(-3,151,116);
    if(s.landing){
      const mill=s.landing==='mill';
      const x=mill?43:290,y=mill?166:158;
      wharf(mill?-2:215,y,mill?125:172);
      if(mill){
        for(const u of [x-19,x+17])box(u,y-21,3,21,beam);
        box(x-21,y-22,44,7,ink);
        for(let i=0;i<7;i++)box(x-20+i*6,y-23,6,7,i%2?corn:'#bf4530');
        box(x-18,y-7,38,6,beam);box(x-18,y-8,38,2,gold);
        for(const u of [x-11,x+10])box(u,y-12,4,4,cream);
        disc(x,y-11,5,plum);box(x-2,y-17,5,2,copper);
      }else{
        for(let j=0;j<3;j++){
          const u=x-53+j*14,v=y-12;
          box(u,v,13,12,beam);box(u+1,v+1,11,10,nut);
          line(u+1,v+1,u+10,v+10,copper,2);line(u+1,v+10,u+10,v+1,gold);
        }
      }
      const u=mill?105:220,v=mill?141:134;
      box(u,v,2,24,beam);box(u+1,v+1,15,5,'#fc6f33');box(u+1,v+6,10,2,'#b83639');
      box(u+4,v+2,4,3,cream);
    }
  }
  function backdrop(s){
    c=base.getContext('2d');seed=174;
    sky(s.power);
    if(s.power)wash(89,91,'#e29673','#865678','#304162','#1a304d');
    else wash(89,91,'#a0d4b0','#629c95','#316979','#123d54');
    viaduct(s);
    seed=821;village(s);
    seed=102;mill(s);
    seed=914;waters(s);
    if(s.power)box(0,0,384,180,'#28165d19');
    landings(s);
    seed=726;
    // Close shadetrees keep the eye on the strip of river.
    for(let i=0;i<3;i++){
      line(390,95,375-i*10,36,ink,8);line(376-i*10,36,350-i*9,20,ink,5);
      line(386,74,377-i*10,34,beam,3);
    }
    forest(357,27,29,23,pine);forest(333,8,65,19,pine);
    forest(343,2,59,9,maple);
    forest(0,6,31,18,pine);forest(-6,0,46,12,lime);
    for(let i=0;i<24;i++)bush(369+dice(22),103+dice(15),6+dice(9),4+dice(8),i%3?pine:maple);
    for(const x of [0,370]){
      for(let j=0;j<9;j++)bush(x+dice(14),175+dice(10),9+dice(9),6+dice(8),pine);
      for(let j=0;j<17;j++){
        const u=x+dice(15),v=158+dice(27);
        line(u,v,u-6,182,pick(['#a6ae57','#377557','#1a5049']));
        if(!dice(4))box(u,v,2,5,gold);
      }
    }
    c=view;
  }
  function bell(x,y,on,t){
    const u=on?sin(t*2)*1.5:0;
    const brass=on?gold:'#98664a',lit=on?cream:'#d8965d';
    if(on)glow(x,y,25+sin(t*2)*2,'#ffa12d','ba');
    box(x-1,y-10,3,5,brass);disc(x,y-1,5,brass);
    disc(x-u,y+7,2,brass);
    for(let j=0;j<6;j++){
      const w=5+floor(j/4),v=x+u*j/6;
      box(v-w,y-2+j,w*2+1,1,brass);
      box(v+3,y-2+j,2,1,on?copper:'#6b4c48');
      box(v-4,y-2+j,2,1,lit);
    }
    box(x+u-7,y+4,15,2,lit);box(x+u-6,y+6,13,1,on?copper:beam);
    if(on){
      glow(x,y,10,corn);
      star(x-3,y-1,2,cream);
      for(let i=0;i<6;i++){
        const f=(t*.3+i/6)%1;
        box(x+sin(i*6.8+t)*16,y+1-23*f,1,1+(i%2),cream);
      }
    }
  }
  function wheel(type,t){
    const x=86,y=91,theta=!type?0:t*(type==='oak'?.5:.37);
    for(let j=0;j<16;j++){
      const a=theta+PI*j/8,dx=cos(a),dy=sin(a);
      const u=x+24*dx,v=y+24*dy;
      if(!(j%2)){
        line(x-2,y-2,u-2,v-2,ink,5);line(x-1,y-1,u-1,v-1,nut,3);
        line(x-1,y-1,u-1,v-1,copper);
      }
      const p=x+24*cos(a+PI/8),q=y+24*sin(a+PI/8);
      if(type||j!==2&&j!==3){
        line(u-2,v-2,p-2,q-2,ink,6);line(u-1,v-1,p-1,q-1,beam,4);
        line(u,v,p,q,copper);
      }
      if(!type&&[2,3,4,12].includes(j))continue;
      const px=x+28*dx,py=y+28*dy;
      line(u-2,v-2,px-2,py-2,ink,5);
      line(px-3*dy-1,py+3*dx-1,px+3*dy-1,py-3*dx-1,ink,4);
      line(px-3*dy,py+3*dx,px+3*dy,py-3*dx,type==='patch'&&j%3===0?cream:copper,2);
      box(u-1,v-1,2,2,type==='oak'?gold:nut);
    }
    for(const [r,k] of [[9,ink],[7,copper],[6,beam],[4,gold],[2,nut]])disc(x,y,r,k);
    box(x-1,y-2,2,2,cream);
    if(!type)return;
    for(let i=0;i<23;i++){
      const f=(i/23+t*.88)%1;
      box(67+i*1.8+sin(t+i)*4,115+4*f,3+i%6,1,i%3?'#b7e3cf':cream);
      if(i%4===0)box(69+i+8*f,117-7*sin(PI*f),2,2,'#b5e3d7');
    }
  }
  function person(x,y,id){
    const child=id==='nia'||id==='student',orin=id==='orin',mara=id==='mara';
    const coat=orin?'#5177ae':child?'#188979':mara?'#226e66':'#bb503e';
    const hair=orin||id==='student'?nut:child?gold:mara?corn:'#dfbdaa';
    const h=child?9:14;
    disc(x,y,8,'#0f243977',2);
    box(x-4,y-6,3,6,ink);box(x+2,y-6,3,6,ink);
    const v=y-h;
    box(x-6,v-2,13,h-2,ink);box(x-5,v-1,11,h-4,coat);
    box(x-6,y-7,12,2,child?mint:corn);
    box(x-5,v-3,11,4,orin||child?'#bd3433':nut);
    disc(x,v-9,8,ink);disc(x-1,v-9,6,hair);
    box(x,v-10,6,6,peach);box(x+4,v-9,2,2,ink);
    box(x-6,v-13,9,4,hair);
    if(orin){
      box(x-6,v-14,13,4,'#d54c34');box(x-7,v-11,14,1,gold);
      line(x-6,v-12,x-14,v-6,'#ca4036',2);
    }else{
      disc(x-6,v-9,4,nut);disc(x-7,v-10,3,hair);
      box(x-7,v-15,11,2,cream);box(x-7,v-10,2,3,mint);
      if(mara)for(let j=0;j<4;j++)disc(x-7-j%2,v-7+4*j,2,j===3?copper:corn);
    }
    box(x-4,v+1,4,6,coat);box(x-4,v+5,4,3,peach);
  }
  function family(s,t){
    person(15,121,'nia');person(34,121,'mara');
    if(!s.wheel){
      // Held in place by Mara's light until the missing paddles go in.
      line(42,119,47,85,ink,3);line(43,119,48,85,gold);
      box(40,109,5,4,peach);
      disc(48,84,7,ink);disc(48,84,6,gold);disc(48,84,5,'#186565');
      disc(48,84,3,mint);glow(48,84,20,mint);star(48,84,4,cream);
      glow(86,91,22,'#58eacf');
      for(let j=0;j<36;j++){
        const f=j/35,r=6*f;
        const y=84+f*7-7*sin(PI*f)+sin(t*4+f*11)*r;
        box(49+j,y,2,2,mint);
        if(j%3===0)box(49+j,y-cos(f*4+t*3)*7,1,2,cream);
      }
      star(86,91,4,mint);
    }else if(s.machine==='saw'||s.landing==='mill'){
      // A warm loaf to split when the new landing covers their fishing hole.
      disc(43,110,7,beam,4);disc(43,109,6,copper,3);
      for(let i=0;i<3;i++)line(39+3*i,107,40+3*i,109,corn);
      box(39,111,4,2,peach);
    }else{
      line(36,115,54,105,beam,2);line(36,115,54,105,corn);
      line(54,105,69,143,'#f8e9acbc');
      box(39,110,4,3,peach);
      disc(69,143+sin(t*3),3,ink,2);box(67,141+sin(t*3),4,2,'#f45228');
      box(64,144+sin(t*3),10,1,'#b4ead5');
    }
  }
  function boat(t){
    const x=171+sin(t*.75)*3,y=148+sin(t*2.1);
    disc(x,y,36,'#0f213ba0',3);
    box(x-22,y-17,12,7,nut);box(x-23,y-18,14,2,gold);
    line(x-21,y-18,x-12,y-12,copper,2);
    person(x-2,y-7,'orin');
    for(let j=0;j<11;j++){
      const w=33-round(j*.83);
      box(x-w,y-11+j,w*2+1,1,ink);
      if(j<9)box(x-w+2,y-11+j,w*2-3,1,[gold,copper,beam,nut,nut,beam,nut,nut,beam][j]);
    }
    for(let j=-2;j<=2;j++)box(x+j*11,y-10,2,8,copper);
    line(x+24,y-10,x+33,y-17,ink,4);line(x+25,y-10,x+34,y-17,gold,2);
    disc(x+34,y-16,3,gold);disc(x+34,y-16,2,beam);
    line(x+3,y-20,x+18,y+3,ink,3);line(x+4,y-20,x+19,y+3,gold);
    box(x+5,y-20,4,4,peach);
    box(x-26,y,14,1,mint);box(x+23,y+1,9,1,mint);
  }
  function lamp(t){
    const x=335,y=104;
    box(x-4,y+13,9,19,ink);box(x-3,y+13,7,18,nut);box(x-2,y+13,2,18,gold);
    box(x-9,y+29,19,4,beam);box(x-8,y+29,17,1,gold);
    for(const [r,k] of [[17,ink],[16,copper],[15,corn],[13,beam],[11,ink]])disc(x,y,r,k);
    for(let j=0;j<8;j++){
      disc(x+14*cos(PI*j/4),y+14*sin(PI*j/4),2,ink);
      disc(x+14*cos(PI*j/4),y+14*sin(PI*j/4),1,gold);
    }
    for(let j=-9;j<=9;j++){
      const w=round((9-abs(j))*.8);
      box(x-w,y+j,w*2+1,1,gold);
      if(w>2)box(x-w+2,y+j,w*2-3,1,cream);
    }
    glow(x,y,37+sin(t*3)*2,gold,'df');star(x,y,6,cream);
  }
  function equipment(kind,t){
    if(kind==='saw'){
      for(let i=0;i<3;i++){
        const u=60+i*5,v=143-i*4;
        box(u,v,48,5,beam);box(u+2,v+1,45,2,copper);disc(u,v+2,3,ink);disc(u,v+2,2,gold);
      }
      const x=88,y=134;
      for(let j=0;j<12;j++){
        const a=j*PI/6-t*2.4;
        box(x+11*cos(a)-1,y+11*sin(a)-1,3,3,'#b6d7d8');
      }
      disc(x,y,11,ink);disc(x,y,10,'#91b2b4');disc(x,y,8,'#576879');
      disc(x,y,4,nut);disc(x,y,2,gold);
      box(x-16,y+1,32,6,beam);box(x-15,y+1,30,2,gold);
      for(let i=0;i<13;i++){
        const f=(i/13+t*1.5)%1;
        box(96+i+f*4,137-sin(PI*f)*i*.9,1,1,corn);
      }
    }
    if(kind==='winch'){
      box(279,83,7,46,ink);box(280,84,4,43,nut);box(281,84,1,43,copper);
      line(248,89,280,108,ink,5);line(249,90,280,109,nut,3);
      box(237,85,56,7,ink);box(238,86,54,4,nut);box(238,86,54,1,gold);
      const h=12+sin(2*t)*6;
      box(243,90,2,h,ink);box(244,90,1,h,gold);
      box(236,90+h,16,12,beam);box(237,91+h,14,10,copper);
      line(238,92+h,249,99+h,beam,2);line(238,99+h,249,92+h,corn,2);
      for(let i=0;i<10;i++){
        const a=PI*i/5+t;
        box(278+10*cos(a),115+10*sin(a),4,4,beam);
      }
      disc(280,117,10,ink);disc(280,117,9,copper);disc(280,117,7,beam);
      for(let i=0;i<6;i++)line(280,117,280+7*cos(t+i*PI/3),117+7*sin(t+i*PI/3),gold,2);
    }
  }
  function works(s,t){
    const r=s.age?.results;
    if(!r?.firstBell)return;
    // A cluster of flags grows on the bridge. Each color marks a patron.
    for(const [j,id] of ['firstBell','ironBell','crewBell','lineBell'].entries()){
      if(!r[id])continue;
      const x=114+j*26,a=r[id].choice;
      const color=a==='parts'?gold:a==='guards'?mint:'#75bdff';
      for(let i=0;i<11;i++){
        const h=5-Math.floor(i*.5);
        box(x-h-1,65+i,3+h*2,1,ink);
        box(x-h,65+i,1+h*2,1,color);
      }
      disc(x,65,1,cream);
    }
    if(r.gear){
      // Both machines now have power. A short belt runs on the mill roof.
      line(90,45,107,55,ink,4);line(90,45,107,55,gold);
      for(const [x,y,rad,v] of [[91,44,9,1],[106,53,7,-1]]){
        const spin=t*v*(r.gear.drive==='torque'?1.2:2.1);
        for(let j=0;j<10;j++){
          const a=j*PI/5+spin,u=x+cos(a)*rad,w=y+sin(a)*rad;
          box(u-2,w-2,5,5,ink);box(u-1,w-1,3,3,copper);
        }
        disc(x,y,rad,ink);disc(x,y,rad-1,gold);disc(x,y,rad-3,nut);
        for(let j=0;j<4;j++)line(x,y,x+cos(j*PI/2+spin)*(rad-3),y+sin(j*PI/2+spin)*(rad-3),corn);
        disc(x,y,2,ink);disc(x,y,1,mint);
      }
    }
    if(r.yard){
      const glass=r.yard.civic==='glass';
      // A waterfront terrace on pilings. Heat the growing beds or the baths.
      for(const u of [194,204,229,250]){
        box(u,145,5,29,ink);box(u+1,145,2,25,nut);
        box(u,171,6,2,gold);glow(u,165,12,glass?'#5ad397':'#ed8763','70');
      }
      box(187,150,75,12,ink);box(189,152,71,6,copper);
      box(190,156,70,3,beam);box(190,153,69,1,corn);
      for(let j=0;j<2;j++){
        const x=207+j*32;
        box(x-16,131,33,21,ink);
        box(x-14,132,29,18,glass?'#33807c':'#b65437');
        for(let h=0;h<13;h++){
          const w=1+Math.floor(h*1.36);
          box(x-w-1,118+h,w*2+3,2,ink);
          box(x-w,118+h,w*2+1,1,glass?h%4?'#83cbba':'#2a767c':h%4?tiles[1]:tiles[3]);
          box(x-w,118+h,2,1,glass?cream:gold);
        }
        for(let i=-1;i<=1;i++){
          const u=x+i*9;
          box(u-4,134,8,15,beam);box(u-3,135,6,12,glass?'#94d99e':corn);
          if(glass){
            line(u,148,u,138,pine[2]);
            box(u-3,141,3,2,pine[1]);box(u+1,138,2,2,pine[2]);disc(u+2,143,1,tiles[2]);
          }else{
            box(u-3,139,6,1,copper);box(u-1,135,1,12,nut);
          }
        }
        if(!glass){
          box(x+9,115,5,12,beam);box(x+8,114,7,3,copper);
          for(let n=0;n<5;n++){
            const f=(t*.54+j*.5+n/5)%1;
            disc(x+11+3*sin(t+n)+f*8,112-f*20,2+Math.round(f*4),'#fff4e259');
          }
        }else box(x,118,1,13,beam);
      }
      for(let j=0;j<7;j++)box(193+j*10,152,1,3,gold);
      if(r.shift)glow(224,140,23,gold,'65');
    }
    if(r.trial){
      const partner=r.trial.link==='ironfall',color=partner?'#f28e58':'#76e6bc';
      for(let x=0;x<202;x++)box(x,11+6*sin(x/70),1,2,ink);
      if(r.lineBell){
        const gift=r.lineBell.choice;
        const roof=gift==='parts'?copper:gift==='guards'?'#c94a45':'#54bdaf';
        box(30,29,31,14,ink);box(32,30,27,12,beam);
        for(let i=0;i<6;i++)box(28+i,29-i,35-i*2,1,roof);
        for(let i=0;i<3;i++)box(34+i*9,33,5,5,corn);
        if(gift==='parts'){
          for(let j=0;j<3;j++){box(34+j*7,37,7,7,ink);box(35+j*7,38,5,5,copper)}
        }else if(gift==='guards'){
          box(42,26,7,7,cream);box(45,27,1,5,roof);box(43,29,5,1,roof);
          glow(54,35,12,gold,'77');
        }else{
          box(53,15,2,11,ink);box(54,15,8,5,roof);box(56,16,4,1,cream);
        }
      }
      const x=87+68*sin(t*.27);
      const y=10+6*sin(x/70);
      box(x-5,y,10,3,ink);box(x,y,1,7,ink);
      box(x-10,y+6,21,14,ink);box(x-9,y+7,19,11,color);
      for(const i of [-1,0,1]){box(x-2+6*i,y+8,5,6,beam);box(x-1+6*i,y+9,3,3,corn)}
      box(x-11,y+5,23,2,beam);box(x-10,y+5,21,1,gold);
      for(const u of [27,190]){
        box(u,9,3,30,ink);box(u,9,1,30,copper);
        box(u-4,9,12,4,ink);box(u-3,9,10,2,gold);
        box(u+3,13,5,9,color);
      }
    }
  }
  function railway(car,t,offset=0){
    // The rock face and a screen of trees mask both ends of the crossing.
    c.save();c.beginPath();c.rect(105,41,106,22);c.clip();
    const x=(t===0?155:157+(offset?76:59)*sin(t*.32))+offset;
    box(x-18,55,37,5,ink);
    for(const u of [-12,11]){
      disc(x+u,59,3,ink);disc(x+u,59,2,copper);disc(x+u,59,1,beam);
    }
    if(car==='people'){
      box(x-16,44,32,13,beam);box(x-15,45,30,10,'#15847c');
      box(x-18,43,36,3,ink);box(x-17,43,34,1,gold);
      for(let j=-2;j<=2;j++){
        box(x-2+6*j,47,4,5,corn);box(x-1+6*j,50,2,2,nut);
      }
      box(x-15,54,30,1,cream);box(x-11,41,6,2,ink);
      for(const i of [-6,0,12])box(x+i-1,48,2,2,nut);
    }else{
      for(const j of [-1,0,1]){
        const u=x-4+j*10;
        box(u,45,10,9,beam);box(u+1,46,8,7,copper);
        line(u+1,46,u+8,52,corn);line(u+8,46,u+1,52,nut);
      }
      box(x-16,52,32,5,nut);box(x-16,52,32,1,gold);
    }
    for(const u of [-18,17]){
      box(x+u,55,2,2,cream);glow(x+u,56,6,gold);
    }
    c.restore();
  }
  return function draw(s,t=0){
    const key=[s.machine,s.landing,s.second,s.power,s.tunnel,s.third].join('|');
    if(key!==skyline){backdrop(s);skyline=key}
    c.drawImage(base,0,0);
    for(let i=0;i<96;i++){
      const x=45+(i*37.9)%236,y=108+(i*15.7)%69;
      const f=sin(t*1.85+i);
      box(x+4*f,y,4+f*2,1,i%3?'#9be5d976':'#ffea9b96');
      if(f>.95)star(x+4*f,y,1,cream);
    }
    for(let j=0;j<4;j++){
      const x=118+(j*9+t*5)%74,y=17+5*cos(j*5+t*.4),a=1.4+sin(t*3+j)*.95;
      line(x-3,y-a,x,y,beam);line(x,y,x+3,y-a,beam);
    }
    for(let i=0;i<towers.length;i++)bell(...towers[i],[s.ending,s.second,s.third][i],t);
    if(s.third&&s.car){
      const double=!!s.age?.results?.trial;
      railway(s.car,t,double?-18:0);
      if(double)railway(s.car==='people'?'freight':'people',t,21);
    }
    if(s.sign)stationSign();
    if(s.wheel){
      for(let i=0;i<6;i++){
        const f=(t*.55+i/6)%1;
        disc(60+f*10,13-17*f,1+round(f*3),'#fff2ca66');
      }
    }
    wheel(s.wheel,t);family(s,t);
    if(s.orin)boat(t);
    if(s.ending==='keeper')keeper(c,335,134+round(sin(t*2)), 'calm');
    if(s.ending==='lamp')lamp(t);
    if(s.age?.results?.gear){
      equipment('saw',t);equipment('winch',t);
    }else equipment(s.machine,t);
    works(s,t);
    if(s.landing){
      const mill=s.landing==='mill';
      if(s.age?.results?.reedbank||s.taught)person(mill?75:280,mill?164:156,'founder');
      if(s.taught)person(mill?94:300,mill?164:156,'student');
    }
    if(s.power){
      for(const [x,y] of [[33,57],[204,93],[308,110],[364,106]]){
        box(x-1,y,3,6,corn);glow(x,y+3,11,gold);
      }
    }
    const lines=s.age?.results?.signal?.lines;
    if(lines){
      // Each district maintains its own lamp over the river after commissioning.
      for(const [name,x,y] of [['Locks',108,93],['Post',243,87],['Pump',274,105],['Crossing',198,63],['Lowfern',337,83]]){
        if(!lines.includes(name))continue;
        box(x-1,y,2,9,beam);box(x-3,y-4,6,7,ink);box(x-2,y-3,4,5,corn);
        box(x-3,y-5,6,1,copper);box(x-1,y-6,2,1,gold);
        glow(x,y-1,10+sin(t*2+x),gold);
      }
    }
    if(s.visit||s.third){
      for(let i=0;i<29;i++){
        const f=(i/29+t*.068)%1;
        const x=(13+i*97)%380+8*sin(i+t);
        box(x,156-f*107,1,2,i%2?corn:mint);
      }
    }
  };
}
