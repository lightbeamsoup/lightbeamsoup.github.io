import {skiff} from './sprites.js';

const {abs,round,sin,cos,sqrt}=Math;
const ink='#121e32',shadow='#25243a',mahogany='#462739',chestnut='#743a38';
const oak='#a65436',cedar='#d47738',brass='#ed983c',gold='#ffca59',sun='#ffeb99',ivory='#fffbd6';

// The old ticket window faces the ferry lane. The skiff enters under the eaves.
export function makeTollhouse(canvas){
  const view=canvas.getContext('2d');
  const sheet=()=>Object.assign(document.createElement('canvas'),{width:384,height:180});
  const base=sheet();
  let c=base.getContext('2d'),seed=921;
  const dice=n=>Math.floor(n*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[dice(list.length)];
  function box(x,y,w,h,k){
    c.fillStyle=k;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,u,v,k,width=1){
    const n=Math.max(1,Math.ceil(Math.max(abs(x-u),abs(y-v))));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,width,width,k);
  }
  function disc(x,y,w,h,k){
    for(let i=-h;i<=h;i++){
      const r=round(w*sqrt(1-i*i/h/h));
      box(x-r,y+i,2*r+1,1,k);
    }
  }
  function wash(x,y,w,h,...tones){
    const g=c.createLinearGradient(0,y,0,y+h);
    tones.forEach((k,i)=>g.addColorStop(i/(tones.length-1),k));
    box(x,y,w,h,g);
  }
  function glow(x,y,r,k){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,k);g.addColorStop(1,'#fff6b500');
    box(x-r,y-r,r*2,r*2,g);
  }
  function sparkle(x,y,r,k){
    box(x-r,y,r*2+1,1,k);box(x,y-r,1,r*2+1,k);
  }
  const jade=['#0c303b','#13484a','#176456','#389355','#8fbd51'];
  const olive=['#143a40','#29594d','#4f8044','#8ca13e','#e0c653'];
  function tuft(x,y,w,h,p=jade){
    disc(x,y,w,h,p[0]);
    for(let i=0;i<w*h*.85;i++){
      const dx=dice(w*2+1)-w,dy=dice(h+3);
      const v=y-h*sqrt(1-dx*dx/w/w)+dy;
      box(x+dx,v,1+dice(3),1+dice(2),p[dy<3?3+dice(2):1+dice(2)]);
      if(dice(43)===0)box(x+dx,v,2,2,pick(['#f7875d',sun,'#ea6168']));
    }
  }
  function vine(x,y,n){
    for(let i=0;i<n;i++){
      const u=x+sin(i*.25)*2;
      box(u,y+i,1,1,jade[0]);
      if(i%4===0)box(u+(i%8?-3:0),y+i,3,2,pick(jade.slice(1)));
    }
  }
  function beam(x,y,w,h){
    box(x,y,w,h,ink);
    box(x+1,y+1,w-2,h-3,mahogany);
    box(x+2,y+1,w-5,h-4,chestnut);
    for(let i=0;i<w*h/49;i++){
      const u=x+2+dice(w-5),v=y+1+dice(h-4);
      box(u,v,w>h?Math.min(x+w-u-2,3+dice(13)):1,w>h?1:Math.min(y+h-v-2,4+dice(11)),pick([mahogany,'#ae5736a3']));
    }
    if(w>h){
      box(x+1,y+1,w-2,1,cedar);box(x+1,y+2,w-3,1,oak);
    }else{
      box(x+2,y+1,2,h-5,oak);box(x+w-3,y+1,1,h-5,cedar);
    }
  }
  // The tower can already be made out between the rafters.
  wash(0,0,384,110,'#5f9ca2','#9ce3c5','#ffeb94','#ffcf7f');
  for(let i=0;i<38;i++)box(107+dice(259),23+dice(38),5+dice(31),1+dice(2),'#fffac18e');
  glow(146,44,39,'#fffbc6');disc(146,44,10,10,ivory);
  for(let j=0;j<3;j++){
    let n=0;
    for(let x=0;x<384;x++){
      n=n*.9+dice(3)-1;
      const y=round(62+j*10+sin(.057*x+j)*6+2*cos(x*.24)+n);
      const k=['#a7b87c','#5b9c78','#33756d'][j];
      box(x,y,1,107-y,k);
      if(j>0&&dice(4)===0)box(x,y-dice(7),1,8,k);
    }
  }
  for(let j=0;j<4;j++){
    const x=171+j*14;
    for(let i=-7;i<=7;i++){
      box(x+i,78,1,13-8*sqrt(1-Math.min(1,i*i/36)),'#407172');
      box(x+i,77,1,2,'#e6c076');
    }
  }
  box(167,56,12,33,'#567070');box(167,56,4,31,'#b78e60');
  for(let y=0;y<17;y++){
    const w=round((y/16)**1.7*8);
    box(173-w,40+y,w*2+1,1,'#385e68');box(173-w,40+y,1,1,'#c0814c');
  }
  box(173,33,1,10,'#395d6a');box(174,34,7,2,'#c96342');
  box(166,57,14,1,'#f2c570');
  for(const x of [169,172,175])box(x,60,2,5,'#344e5e');
  for(const [x,y] of [[156,39],[160,36],[193,49]]){
    line(x-2,y,x,y+1,'#58827b');line(x,y+1,x+2,y-1,'#58827b');
  }
  for(let j=0;j<57;j++)tuft(dice(384),88+dice(6),5+dice(7),4+dice(7),olive);
  wash(0,91,384,89,'#bdd784','#6cbb93','#288589','#1b6477','#122e49');
  for(let i=0;i<180;i++)box(90+dice(285),91+dice(30),3+dice(9),1,pick(['#fff1a09c','#71eac157','#4c908266']));

  // An open ticket hatch on the left, a pigeonhole wall and a broken rail to the right.
  for(const [x,w] of [[0,117],[211,107],[368,16]]){
    box(x,0,w,113,shadow);
    for(let y=0;y<111;y+=7){
      box(x,y,w,6,pick(['#422a37','#402c3a','#3d2b39']));
      box(x,y,w,1,'#5a3941');
      for(let j=0;j<w/9;j++)box(x+dice(w-12),y+1+dice(5),2+dice(10),1,pick(['#5d343add','#291f34ba']));
    }
  }
  for(const x of [57,82]){
    box(x,21,25,50,ink);box(x+2,24,21,44,chestnut);
    wash(x+3,25,19,41,'#8fbf90','#fee784','#ffe79e','#9f9f57');
    for(let j=0;j<3;j++)tuft(x+5+dice(13),67,5,6,olive);
    box(x+11,24,2,43,chestnut);
    for(const y of [37,51])box(x+1,y,23,2,chestnut);
    for(let i=0;i<3;i++)line(x+2,26+i*14,x+9,34+i*14,'#fff8ca7a');
  }
  beam(49,64,62,7);
  glow(81,43,42,'#ffdb5660');
  beam(3,18,12,78);beam(44,17,10,77);
  for(const y of [47,69,88]){
    beam(12,y,34,7);
    for(let x=16;x<41;x+=6){
      const h=8+dice(7);
      const k=pick(['#29605c','#9a4533','#9e6b3f','#714644','#a25138']);
      box(x,y-h,5,h,k);box(x,y-h+1,4,1,brass);box(x,y-3,5,1,'#eca65692');
      box(x,y-h,1,h,'#281e2f80');
    }
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<6;i++){
      const x=218+15*i,y=25+13*j;
      box(x,y,15,13,ink);box(x+1,y+1,13,11,'#362739');
      if(dice(6)){
        box(x+2,y+2,11,9,pick(['#784035','#653933','#673939']));
        box(x+2,y+2,11,1,oak);
        box(x+5,y+5,5,3,mahogany);box(x+6,y+5,3,2,brass);
      }else{
        for(let k=0;k<2;k++)box(x+2,y+7+2*k,8+dice(4),1,'#b59363');
      }
    }
  }
  beam(204,63,118,7);beam(303,79,81,8);beam(300,91,84,8);
  for(let i=0;i<7;i++)tuft(315+dice(67),93+dice(12),6+dice(7),6,olive);
  for(const x of [111,198,307,368]){
    beam(x,5,13,119);
    for(const d of [-1,1]){
      line(x+3,43,x+3+d*29,14,ink,7);
      line(x+4,43,x+4+d*29,14,chestnut,4);
      line(x+5,44,x+5+d*29,15,oak);
    }
    for(const y of [38,93]){
      box(x-2,y,17,7,ink);box(x-1,y+1,15,4,mahogany);
      box(x,y+1,13,1,brass);box(x+5,y+3,3,2,brass);
    }
  }
  for(let i=0;i<6;i++){
    const y=100+i*3;
    beam(222-i*4,y,162+i*4,6);
  }
  beam(191,116,193,9);
  beam(0,91,127,33);
  for(let x=2;x<121;x+=14)beam(x,94,14,27);
  beam(0,113,130,10);
  box(0,86,130,6,ink);box(0,86,129,4,cedar);box(0,86,128,1,sun);
  for(let i=0;i<22;i++)box(dice(119),86+dice(3),2+dice(10),1,pick([brass,oak]));
  for(let i=0;i<4;i++){
    const x=26+i%2*2,y=82-i*4;
    box(x,y,22,4,mahogany);box(x+1,y+1,19,2,pick([brass,'#c29a60',sun]));
    box(x,y,4,4,i%2?'#a1453c':'#30715f');
  }

  // A wind-up miniature of the keeper left beside the stack of fare books.
  disc(85,86,21,2,'#402635a0');glow(85,76,25,'#ffe37c80');
  for(const d of [-1,1]){
    for(let i=0;i<3;i++){
      line(85+d*7,83-i*2,85+d*(11+3*i),84-i,ink,2);
      box(85+d*(11+3*i),84-i,2,i+2,ink);
      box(85+d*(11+3*i),83-i,1,1,gold);
    }
    const x=85+16*d;
    line(85+d*6,80,x,75,ink,3);
    disc(x,74,5,5,ink);disc(x,74,4,4,'#ed6036');
    box(x-1,69,3,5,ink);box(x-3,71,2,3,sun);box(x+2,71,1,2,gold);
  }
  disc(85,78,12,8,ink);disc(85,77,10,6,'#dc4f2f');disc(84,76,9,5,brass);
  disc(82,74,5,2,sun);disc(85,79,9,3,ink);
  for(const x of [81,89]){
    box(x-1,78,3,2,'#83ffdd');box(x,77,1,1,ivory);
  }
  box(84,67,3,6,ink);disc(85,68,4,4,ink);disc(85,68,3,3,gold);disc(85,68,1,1,chestnut);
  for(let i=0;i<8;i++)tuft(dice(122),110+dice(11),4+dice(9),3+dice(5));

  // Mossy roof beams, a stranded copper lantern and a curtain of ivy.
  beam(-1,-4,386,13);beam(-2,7,388,11);
  for(let i=0;i<12;i++)beam(5+i*34,-2,8,19);
  for(const x of [13,108,202,313,375]){
    for(let i=0;i<10;i++)tuft(x+dice(53)-26,dice(13),7+dice(10),4+dice(7));
    for(let i=0;i<6;i++)vine(x+dice(26)-13,9,12+dice(33));
  }
  box(346,7,2,30,ink);
  for(let i=0;i<6;i++)box(346,11+i*4,1,3,brass);
  disc(346,37,4,4,ink);disc(346,37,2,2,brass);
  box(338,41,17,21,ink);box(340,42,13,18,oak);
  box(341,43,11,15,gold);box(343,44,7,13,sun);
  for(let i=-10;i<=10;i++)box(346+i,36+abs(i)*.6,1,7-abs(i)*.6,mahogany);
  box(336,42,21,1,brass);box(337,59,19,2,brass);
  box(346,43,1,16,oak);glow(346,50,27,'#ffc14dac');
  for(const [x,y,w] of [[64,25,5],[74,25,13],[142,18,12],[168,22,5],[326,24,13],[349,22,5]]){
    for(let j=0;j<107;j++)box(x-j*.58,y+j,w+j*.055,1,'#fff2a918');
  }

  // Draw broken reflections once so the little details survive at phone size.
  const image=c.getImageData(0,0,384,180),pixels=image.data;
  for(let y=125;y<180;y++){
    const depth=y-125;
    let dx=0;
    for(let x=0;x<384;x++){
      if(x%6===0)dx=round(2*sin(y*.8)+dice(5+depth*.16)-2-depth*.08);
      const origin=4*(384*(123-depth)+Math.min(383,Math.max(0,x+dx)));
      const here=4*(384*y+x);
      for(let k=0;k<3;k++)pixels[here+k]+=(pixels[origin+k]-pixels[here+k])*(.52-depth*.005);
    }
  }
  c.putImageData(image,0,0,0,125,384,55);
  for(let i=0;i<450;i++)box(dice(383),125+dice(55),2+dice(11),1,pick(['#65c3ab55','#a8d59d44','#12244077']));
  for(let i=0;i<45;i++)box(155+dice(22)-11,101+dice(75),3+dice(9),1,'#fff19e8c');
  for(const x of [12,112,311,370]){
    beam(x,109,13,34);
    disc(x+6,109,7,3,ink);disc(x+6,109,6,2,cedar);disc(x+6,109,4,1,chestnut);
    for(let y=114;y<=120;y+=3){
      box(x-1,y,15,3,mahogany);box(x-1,y,15,1,brass);
    }
    box(x-5,142,23,1,'#80c6ac');
  }
  for(let i=0;i<64;i++){
    const x=dice(384),y=129+dice(48);
    if(x>79&&x<257)continue;
    const w=3+dice(6);
    disc(x,y,w,2,'#123542');disc(x,y-1,w,2,'#297963');
    box(x-w+2,y-3,w,1,'#b9c95f');box(x+2,y-1,w-1,1,'#194c5a');
    if(i%4===0){
      disc(x,y-4,3,2,'#c75466');box(x-2,y-6,4,2,'#fc9594');box(x,y-7,1,3,sun);
    }
  }
  for(let i=0;i<21;i++)tuft(i%2?dice(47):350+dice(35),169+dice(15),6+dice(9),4+dice(10));
  const letters={
    P:[30,17,17,30,16,16,16], I:[31,4,4,4,4,4,31],
    K:[17,18,20,24,20,18,17], N:[17,25,25,21,19,19,17]
  };
  function board(found){
    beam(248,90,12,40);
    for(let i=0;i<98;i++){
      const x=205+i,y=found?68:74+round(.14*i);
      box(x,y,1,33,ink);
      if(i<2||i>95)continue;
      box(x,y+2,1,28,found?cedar:'#835740');
      box(x,y+2,1,1,found?sun:'#c39962');
      box(x,y+5,1,23,found?mahogany:'#4b3b39');
      box(x,y+6,1,1,chestnut);
      box(x,y+26,1,1,chestnut);
      box(x,y+28,1,1,found?gold:'#c39962');
      if(i===5||i===92)box(x,y+14,2,3,gold);
    }
    if(found){
      [...'PIPKIN'].forEach((letter,i)=>{
        letters[letter].forEach((row,j)=>{
          for(let b=0;b<5;b++)if(row&(16>>b)){
            const x=219+i*12+2*b,y=77+2*j;
            box(x,y+1,2,2,ink);box(x,y,2,2,j<2?sun:gold);
          }
        });
      });
      for(const x of [214,293])sparkle(x,84,2,brass);
      glow(254,82,56,'#ffba361c');
    }else{
      for(let j=0;j<38;j++){
        const x=217+dice(70);
        box(x,81+dice(15)+(x-205)*.14,2+dice(7),1,'#98765abb');
      }
    }
  }
  function reeds(x,y,n){
    for(let j=0;j<n;j++){
      const u=x+dice(23)-11,v=y-dice(25)-12,d=dice(19)-9;
      const k=pick(olive.slice(1));
      line(u,y,u+d,v,ink,2);line(u,y,u+d,v,k);
      line(u+d*.5,y-7,u+d+8,v+9,k,2);
      if(j%4===0){
        box(u+d-1,v-5,3,8,chestnut);box(u+d-1,v-5,2,7,brass);
        box(u+d-1,v-5,1,5,sun);
      }
    }
  }
  // Cache each version of the sign and reeds. Only the dust and water move.
  const layers=[false,true].map(found=>{
    const layer=sheet();
    c=layer.getContext('2d');
    c.drawImage(base,0,0);board(found);
    if(!found){
      for(let j=0;j<5;j++)reeds(214+j*19,113+2*j,14);
    }
    for(const x of [207,302])reeds(x,found?131:121,10);
    for(let i=0;i<13;i++)tuft(199+dice(110),117+dice(7),6+dice(8),4+dice(5),olive);
    return layer;
  });
  c=view;
  return function draw(progress,t=0){
    c.drawImage(layers[progress>=1?1:0],0,0);
    for(let i=0;i<44;i++){
      const f=(i/44+t*.05)%1;
      const x=(i*71)%384+7*sin(i+t)-f*14;
      box(x,19+f*87,1,1,i%2?'#ffe790':'#ffffc5');
    }
    for(let i=0;i<65;i++){
      const x=34+i*113%324+sin(t*1.5+i)*4,y=129+i*19%51;
      box(x,y,3+i%6,1,i%3?'#abffdc62':'#ffe69555');
    }
    glow(346,50,17+2*sin(4*t),'#ffcc517c');
    if(progress===0)sparkle(276,82,2+round(sin(t*3)),ivory);
    if(progress===2){
      glow(254,84,66,'#fbcc453a');
      for(let i=0;i<7;i++){
        const f=(i/7+t*.37)%1;
        sparkle(214+i*13,77-f*24,round(sin(f*Math.PI)*2),sun);
      }
    }
    skiff(c,151+2*sin(t),159+sin(2*t),1,progress>=2);
  };
}
