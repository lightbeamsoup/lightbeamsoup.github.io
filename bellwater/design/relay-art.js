// Old viaduct, eastern signal post. Animation is cosmetic and uses no game RNG.
function paintRelay(canvas,{link=0,echo=8,stairs=false,guarded=false,pulse=0,fx='',phase=0,done=false}={}){
  if(canvas.width!==288)canvas.width=288;
  if(canvas.height!==108)canvas.height=108;
  const screen=canvas.getContext('2d');
  let g=screen,seed=237;
  const {sin,cos,round,sqrt,PI}=Math;
  const t=pulse*PI/60,frame=Math.floor(pulse/4),burst=sin(phase*PI);
  const random=n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223)>>>0)*n/4294967296);
  const ink='#111c33',coal='#1e253e',steel='#416385',blue='#70a4c6',brass='#ba6347',rust='#823f3c';
  const gold='#ffbc5e',cream='#fff6be',copper='#f08b47',ice='#bafaff',white='#f5ffff',spark='#59ebe7';
  function box(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(round(x),round(y),w,h);
  }
  function stroke(x1,y1,x2,y2,color,size=1){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))));
    for(let i=0;i<=n;i++)box(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n,size,size,color);
  }
  function path(coords,color,size=1){
    for(let j=2;j<coords.length;j+=2)stroke(coords[j-2],coords[j-1],coords[j],coords[j+1],color,size);
  }
  function disc(x,y,w,h,color){
    for(let i=-h;i<=h;i++){
      const span=round(w*sqrt(1-i*i/h/h));
      box(x-span,y+i,2*span+1,1,color);
    }
  }
  function glow(x,y,r,hex){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,hex);light.addColorStop(1,hex.slice(0,7)+'00');
    box(x-r,y-r,r*2,r*2,light);
  }
  function glint(x,y,color,n=2){
    box(x-n,y,2*n+1,1,color);box(x,y-n,1,2*n+1,color);box(x,y,1,1,white);
  }
  function arc(x,y,x2,y2,n){
    const points=[x,y];
    for(let i=1;i<n;i++){
      const dx=x+(x2-x)*i/n,dy=y+(y2-y)*i/n;
      const jitter=sin(i*8.7+frame*2+dx*3)*3;
      points.push(dx+(x2===x?jitter:0),dy+(x2!==x?jitter:0));
    }
    points.push(x2,y2);
    path(points,'#5987ff8c',2);path(points,ice);
  }
  function scenery(){
    const sky=g.createLinearGradient(0,0,0,70);
    sky.addColorStop(0,'#182547');sky.addColorStop(.52,'#597ca9');sky.addColorStop(1,'#c897a2');
    box(0,0,288,108,sky);
    // Gaps in the squall above the snow line.
    glow(102,25,34,'#bacbfa71');disc(102,25,8,8,'#d3e6f9');
    for(let i=0;i<24;i++){
      const x=random(310),y=random(30)-6;
      for(let j=0;j<4;j++)box(x-random(32),y+2*j,14+random(22),2,j===3?'#b1bfde34':'#27365a8c');
    }
    for(let i=0;i<55;i++)box(random(288),random(34),random(9)+1,1,'#aecaff33');
    for(let x=0;x<288;x++){
      const y=round(51+sin((x-33)/26)*8-cos(x/8)*6+sin(x/2)*1.3+random(3));
      box(x,y,1,71,'#495d86');
      if(y<48)box(x,y,1,1+random(3)+round((48-y)/2),'#96aace');
      const near=round(64+sin((x-48)/24)*11+cos(x/9)*5+random(3));
      box(x,near,1,50,'#25365b');
      if(random(6)===0)box(x,near-random(4),1,6,'#25365b');
    }
    // The headland. The far tower's lamp still turns even with the wire cut.
    box(0,81,288,27,'#395b82');
    for(let i=0;i<215;i++){
      const x=random(169);
      box(x,81+random(27),1+random(8),1,x>111&&x<128?gold:random(4)?'#5785a7':'#244368');
    }
    for(let i=0;i<39;i++){
      const x=random(210),y=69+random(7);
      box(x,y,10,81-y,'#192b48');
      path([x-1,y,x+4,y-4,x+9,y],'#192b48',2);
      box(x+2,y+2,2,2,random(3)?'#e39161':'#f3c98c');
      if(i%2)box(x+6,y+2,1,2,'#ed9e53');
    }
    for(let y=0;y<44;y++){
      const w=4+Math.floor(y/12);
      box(119-w,y+33,2*w+1,1,coal);box(116,y+33,w,1,'#566684');
      box(120+w-3,y+33,2,1,'#976765');
    }
    for(let i=0;i<3;i++)box(117,41+i*10,2,4,i===1?ink:gold);
    box(110,33,19,3,ink);box(110,33,19,1,'#b56e57');
    box(113,24,13,9,ink);box(115,26,9,6,cream);box(119,26,1,6,brass);
    box(119,10,1,14,ink);box(117,12,5,1,ink);
    for(let j=0;j<7;j++)box(118-j,18+j,3+j*2,1,j%2?'#4a3855':ink);
    box(110,24,19,1,copper);glow(119,28,14,'#ffae4fb5');
    // Stanchions and two bowed lines in the foreground.
    for(const x of [10,274]){
      box(x-2,17,5,89,ink);box(x,19,1,60,steel);
      for(const y of [14,26]){
        box(x-8,y,17,3,ink);box(x-7,y,15,1,brass);
        for(const dx of [-6,5]){
          box(x+dx,y-4,2,5,ink);box(x+dx-1,y-3,4,2,blue);
        }
      }
      stroke(x-6,28,x,34,ink,2);stroke(x+6,28,x,34,ink,2);
    }
    for(let x=0;x<236;x++){
      const j=x/236;
      box(x,round(12+10*4*j*(1-j)),1,1,ink);
      box(x,round(23-9*j+17*4*j*(1-j)),1,1,coal);
    }
    path([236,13,256,17,279,11,288,9],ink);
    path([236,18,259,25,269,23,288,20],ink);
    // A wet stone parapet, railings and copper wire duct.
    for(let x=89;x<287;x+=17){
      box(x,72,3,17,ink);box(x,72,1,13,steel);
      box(x-1,71,5,2,ink);box(x,71,2,1,blue);
    }
    box(90,75,198,2,ink);box(90,75,198,1,'#647698');
    box(85,88,203,20,ink);box(87,88,201,2,'#708eac');box(89,89,199,1,steel);
    for(let i=0;i<3;i++)for(let x=89+i%2*6;x<288;x+=14){
      box(x,92+6*i,13,5,random(2)?'#203654':'#273e57');
      box(x,92+6*i,11,1,'#324966');
    }
    box(96,96,194,4,ink);box(97,97,193,2,rust);box(98,97,191,1,brass);
    for(let x=97;x<287;x+=26){
      box(x,95,4,6,coal);box(x+1,95,2,5,steel);box(x+1,96,1,1,gold);
    }
    for(const x of [92,275]){
      box(x-5,67,11,24,ink);box(x-6,67,13,3,rust);
      box(x-3,71,7,7,gold);box(x-1,71,3,7,cream);
      box(x-3,81,7,6,steel);box(x-2,82,5,5,coal);
      glow(x,74,13,'#ffb15797');
    }
  }
  // Cache the fixed landscape when a browser canvas is available.
  if(!canvas._relayView&&canvas.ownerDocument){
    const layer=canvas.ownerDocument.createElement('canvas');
    layer.width=288;layer.height=108;
    g=layer.getContext('2d');scenery();canvas._relayView=layer;g=screen;
  }
  if(canvas._relayView)g.drawImage(canvas._relayView,0,0);else scenery();
  if(stairs){
    for(let i=0;i<10;i++){
      box(84-5*i,88+2*i,6,3,ink);
      box(84-5*i,88+2*i,6,1,i%2?copper:gold);
      box(85-5*i,91+2*i,6,19,coal);
    }
    box(92,71,2,7,spark);glow(92,74,13,'#3ef3ce9c');
  }
  // Three hand-wound coils sit between porcelain rings.
  const charge=link===3||done,glowColor=charge?spark:gold;
  box(210,80,53,8,ink);box(212,81,49,3,brass);box(215,82,31,1,gold);
  for(const x of [214,255]){
    box(x,44,4,39,ink);box(x+1,49,2,31,rust);box(x+1,49,1,30,copper);
    box(x-2,41,8,8,ink);box(x-1,42,6,5,steel);box(x,43,3,3,gold);
    stroke(x+1,45,236,30,ink,2);stroke(x+2,44,236,29,brass);
  }
  box(226,27,21,55,ink);box(230,27,12,50,'#2a4661');
  for(let j=0;j<3;j++){
    const y=63-j*15,on=link>j||done;
    box(222,y-2,29,15,ink);
    for(let i=0;i<3;i++){
      const a=y+4*i;
      box(221,a,31,3,rust);box(222,a,28,2,brass);box(224,a,20,2,copper);
      box(227,a,7,1,gold);box(229,a,3,1,cream);
      box(245,a,3,1,rust);
    }
    box(221,y+12,31,1,on?ice:steel);
    box(234,y,10,11,ink);box(235,y+1,8,9,on?'#008a9f':steel);
    box(237,y+2,4,7,on?ice:'#253955');
    if(on){glow(239,y+5,15,'#39e7fc7a');glint(239,y+5,spark);}
  }
  box(219,29,35,4,ink);box(221,29,31,2,brass);box(224,29,24,1,gold);
  box(232,12,9,17,ink);box(234,17,5,10,steel);
  for(let i=0;i<3;i++)box(230,18+4*i,13,2,i===1?blue:ice);
  disc(236,12,6,5,ink);disc(236,12,5,4,brass);disc(235,11,4,3,glowColor);
  glow(236,12,15+link*3,charge?'#49e9edb0':'#ffb35178');
  glint(234,10,cream);
  if(link>0){
    const x=236-((pulse*2)%236),j=x/236;
    glint(x,12+10*4*j*(1-j),spark);
    if(charge||frame%4===0)arc(235,12,204,17,7);
  }
  if(fx==='wire')arc(212,66,235,67-link*14,7);
  // Pip's scarf and lantern point into the wind.
  const px=147-(fx==='spark'?round(burst*3):0);
  function traveler(x,tess){
    const hair=tess?'#9d4140':'#533354',coat=tess?'#d45531':'#637ad8',shade=tess?'#65273a':'#3c366f';
    const scarf=tess?gold:'#63f5cf',skin=tess?'#f3a267':'#e8844b';
    const y=86-round(sin(t*2+x)+.2);
    disc(x,88,12,1,ink);
    for(const d of [-6,2]){
      box(x+d,79,5,9,ink);box(x+d+1,80,3,5,shade);
      box(x+d-2,85,7,3,ink);box(x+d-1,85,5,1,brass);
    }
    box(x-7,y-16,15,12,ink);box(x-6,y-14,13,9,shade);
    box(x-6,y-14,9,7,coat);box(x-6,y-13,2,5,scarf);
    box(x-6,y-7,13,2,coal);box(x-4,y-7,3,2,gold);
    box(x+4,y-12,6,8,ink);box(x+5,y-11,4,5,brass);box(x+6,y-10,2,2,gold);
    disc(x+6,y-23,5,5,ink);disc(x+6,y-23,4,4,hair);
    disc(x,y-21,9,8,ink);disc(x,y-21,8,7,shade);disc(x-1,y-23,7,5,hair);
    box(x-7,y-22,10,8,skin);box(x-8,y-20,3,4,skin);box(x+1,y-22,3,3,skin);
    box(x-7,y-17,7,3,'#ffbb77');box(x-6,y-20,2,3,ink);box(x-6,y-20,1,1,white);
    box(x-4,y-21,5,1,shade);box(x+2,y-24,2,4,hair);
    box(x-7,y-14,14,3,ink);box(x-7,y-14,12,2,scarf);
    if(tess){
      box(x-8,y-26,16,3,ink);
      for(const a of [-6,0]){
        disc(x+a,y-25,3,3,ink);disc(x+a,y-25,2,2,gold);
        box(x+a-1,y-26,3,3,steel);box(x+a-1,y-26,2,1,ice);
      }
      // Open jaw of the spanner.
      stroke(x-7,y-8,x-15,y-21,ink,4);stroke(x-7,y-8,x-15,y-21,blue,2);
      path([x-18,y-23,x-18,y-20,x-15,y-19,x-12,y-22,x-13,y-25],ink,3);
      path([x-18,y-23,x-18,y-20,x-15,y-19,x-12,y-22,x-13,y-25],ice,2);
    }else{
      box(x-9,y-26,18,2,coat);box(x-7,y-26,10,1,ice);
      const end=y-16+round(sin(t*3)*2);
      path([x+4,y-14,x+11,y-14,x+16,end,x+19,end],'#139a9e',3);
      path([x+4,y-14,x+11,y-14,x+16,end,x+19,end],scarf);
      box(x-18,y-13,2,4,ink);box(x-20,y-10,7,8,ink);box(x-19,y-9,5,5,gold);
      box(x-18,y-9,2,5,cream);glow(x-17,y-7,14,'#ffb649a3');
      box(x-21,y-11,9,2,brass);box(x-20,y-12,7,1,ink);
    }
    box(x-11,y-12,8,6,ink);box(x-10,y-11,6,3,coat);
    box(x-(tess?12:16),y-12,tess?4:8,4,ink);
    box(x-(tess?11:15),y-11,tess?3:6,2,skin);
  }
  traveler(px,false);traveler(187,true);
  // Echo. Strands of charge curl around a dark mask and a pair of broken rings.
  if(echo>0&&!done){
    const x=58+round(sin(t)*3),y=48+round(sin(t*2)*3);
    const body=echo<=2?'#d28cff':'#4a9beb',edge=echo<=2?'#ffdbea':ice;
    glow(x,y,42,'#5497ffbe');
    for(const sign of [-1,1]){
      for(let d=0;d<3;d++){
        const tail=[x+sign*6,y+6];
        for(let i=1;i<=9;i++)
          tail.push(x+sign*(6+d*4+i*2+sin(i+t*3)*4),y+6+i*(2-d*2)+cos(i*.62+t*3)*4);
        path(tail,'#354cc5',3);path(tail,body,2);path(tail,edge);
      }
      const tips=[x+sign*9,y-4,x+sign*14,y-11,x+sign*10,y-17,x+sign*15,y-26];
      path(tips,'#3355b8',4);path(tips,body,3);path(tips,edge);
    }
    for(let j=0;j<15;j++){
      const u=j*2+t*2;
      box(x+sin(u)*35,y+cos(u)*28,1+j%2,1,edge);
    }
    disc(x,y,15,14,'#4658b6');disc(x,y-1,14,13,body);disc(x,y,12,11,edge);
    disc(x+1,y+1,11,9,'#243977');disc(x+2,y+2,9,7,'#17264e');
    path([x-8,y-5,x+1,y-8,x+10,y-5],white,2);
    for(const d of [-3,6]){
      box(x+d,y,3,5,spark);box(x+d+1,y,1,4,white);
      glow(x+d+1,y+2,6,'#5af8ebaa');
    }
    for(const dir of [-1,1]){
      path([x+dir*16,y-6,x+dir*19,y+3,x+dir*13,y+13,x+dir*6,y+16],ink,3);
      path([x+dir*16,y-6,x+dir*19,y+3,x+dir*13,y+13,x+dir*6,y+16],gold);
    }
    glint(x,y-10,white,3);
    if(frame%6<3)arc(x-10,y-13,x-21,27,5);
    if(fx==='spark'){
      arc(px-17,79,x+10,y+3,14);
      glow(x,y,31,'#dff7ffbb');
    }
    if(fx==='hit')arc(x+12,y+5,px-6,72,16);
  }else{
    glow(62,48,24,'#4cf9c973');
    for(let i=0;i<7;i++)glint(59+sin(t+i*8)*14,49+cos(t+i*8)*10,ice,1+i%2);
  }
  if(guarded||fx==='guard'){
    seed=215;
    glow(118,68,27,'#4afac050');
    path([117,87,110,75,110,61,118,47,131,41,151,39],spark,2);
    path([115,87,108,75,108,61,116,47,129,41,149,39],white);
    for(let i=0;i<4;i++)glint(110+random(7),52+random(30),ice);
  }
  if(fx==='hit'){
    glow(px,68,round(15+burst*25),'#ff705996');
    glint(px-6,72,white,round(1+burst*7));
  }
  if(done){
    glow(236,12,45,'#87ffed96');
    glow(119,28,25,'#ffd38969');
  }else{
    seed=434;
    for(let i=0;i<89;i++){
      const p=(random(108)+pulse*(1+i%3)*.9)%108;
      const x=(random(320)-p*.35+310)%310;
      stroke(x,p,x-1,p+2,i%4?'#d6ecfd38':'#d6ecfd63');
    }
  }
}
export {paintRelay};
