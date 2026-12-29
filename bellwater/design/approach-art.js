// The flooded steps, the cable drum and the abandoned receiving post.
function paintApproach(canvas,{pulse=0,spot='',dark=false}={}){
  const w=480,h=136,{round,cos,sin,sqrt,PI,abs}=Math,t=pulse*PI/60;
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  const out=canvas.getContext('2d');
  out.imageSmoothingEnabled=false;
  // Only ripples, lamp pulses and glints move. Reuse the landscape while the approach is open.
  const base=paintApproach.terrain ??= canvas.ownerDocument?.createElement('canvas');
  let g=out,seed=1847;
  const rnd=n=>Math.floor((seed=(Math.imul(1664525,seed)+1013904223)>>>0)*n/4294967296);
  const ink='#0a1931',rock='#283657',slate='#516184',rim='#9393ac',
    copper='#b26347',amber='#ffad55',sun='#ffe996',white='#fff6d1',sea='#39888b',pine='#14384c';
  function box(x,y,a,b,color){g.fillStyle=color;g.fillRect(round(x),round(y),a,b)}
  function line(x,y,u,v,color){
    const n=Math.max(1,abs(x-u),abs(y-v));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,1,1,color);
  }
  function disc(x,y,a,b,color){
    for(let j=-b;j<=b;j++){
      const l=round(a*sqrt(1-j*j/(b*b)));
      box(x-l,y+j,2*l+1,1,color);
    }
  }
  function wash(x,y,r,color){
    const glow=g.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,r*2,r*2,glow);
  }
  function flare(x,y,d,color){
    box(x-d,y,2*d+1,1,color);box(x,y-d,1,2*d+1,color);box(x,y,1,1,white);
  }
  function fir(x,y,size,color,edge){
    box(x,y-size,1,size,color);
    for(let i=1;i<size*.9;i++){
      const m=round(i*.17*(.76+.29*sin(i*34/size))+.8*rnd(2));
      box(x-m,y-size+i,m*2+1,1,color);
      if(edge&&rnd(2))box(x-m,y-size+i,1+rnd(2),1,edge);
    }
  }
  function lamp(x,y){
    box(x-2,y-3,5,7,ink);box(x-3,y-3,7,1,copper);
    box(x-1,y-2,3,5,amber);box(x,y-2,1,4,white);
    wash(x,y,11,'#ff8a305d');
  }
  function span(x,y,u,v,sag,color){
    for(let i=x;i<=u;i++){
      const f=(i-x)/(u-x);
      box(i,y+(v-y)*f+4*sag*f*(1-f),1,1,color);
    }
  }
  function backdrop(){
    const dusk=g.createLinearGradient(0,0,0,92);
    dusk.addColorStop(0,'#232c67');dusk.addColorStop(.27,'#655193');
    dusk.addColorStop(.5,'#ca7f9b');dusk.addColorStop(.74,'#ffb982');dusk.addColorStop(1,'#ffe5a1');
    box(0,0,w,h,dusk);
    for(let i=0;i<125;i++)box(rnd(w),rnd(39),1,1,rnd(3)?'#d5d3fc92':sun);
    for(let i=0;i<34;i++){
      const x=rnd(w),y=rnd(46);
      for(let j=0;j<6;j++)box(x+rnd(25)-10,y+rnd(6),6+rnd(22),1+rnd(2),y>30?'#f6b18b4d':'#8c81ba40');
    }
    wash(260,17,27,'#ffc28265');disc(260,17,9,9,'#fff2ca');
    disc(257,16,3,2,'#eedab2');disc(262,12,1,1,'#eedab2');disc(260,22,2,1,'#ffdfab');
    box(242,20,34,1,'#e289924d');box(250,24,24,1,'#ffb991a1');
    for(const [x,y] of [[105,20],[240,7],[311,20],[334,6],[184,10]])flare(x,y,1,'#fdefd4');
    for(const [peak,top,width] of [[235,48,62],[187,28,60],[299,23,77],[331,34,59],[133,31,68],[276,44,64],[29,1,84],[420,18,69]]){
      for(let x=-width;x<=width;x++){
        const depth=abs(x)*(87-top)/width+sin(x*.5)*1.3+sin(x*.2)*1.9+rnd(3);
        const y=round(top+depth);
        box(peak+x,y,1,95-y,x>sin(depth)*2?'#65527d':'#8b6186');
        if(depth<13+sin(x*.9)*3)box(peak+x,y,1,2+rnd(3),x>0?'#a090b6':'#f4c6b0');
        else if(rnd(3)===0)line(peak+x,y+1,peak+x-3,y+6,x>0?'#795e87':'#aa788f');
      }
    }
    for(let i=0;i<2;i++)for(let x=0;x<w;x++){
      const y=round(81+i*10-abs(x-227)*.22+sin(x/27+i)*6+sin(x/8+i*5)*3+rnd(3));
      box(x,y,1,110-y,i?'#33446a':'#50517f');
      if(rnd(4)===0)fir(x,y+2,4+rnd(9),i?'#33446a':'#50517f');
    }
    for(let i=0;i<68;i++){
      const x=60+rnd(312),y=87+rnd(12);
      box(x,y,6,13,rock);
      for(let k=0;k<3;k++)box(x+k,y-k,6-2*k,1,rock);
      box(x+1,y+2,1,2,sun);box(x+3,y+2,1,2,amber);
    }
    box(255,72,6,24,rock);box(257,63,1,12,rock);
    for(let i=0;i<6;i++)box(254+round(i*.6),73-i,8-2*round(i*.6),1,rock);
    box(257,75,2,4,sun);wash(257,80,39,'#f5996b5c');
    const water=g.createLinearGradient(0,100,0,136);
    water.addColorStop(0,'#497d96');water.addColorStop(.4,'#315473');water.addColorStop(1,'#152944');
    box(0,100,w,36,water);
    for(let i=0;i<470;i++){
      const x=rnd(w),y=100+rnd(36);
      box(x,y,2+rnd(15),1,rnd(3)?'#79b7c52f':'#102c465e');
    }
    for(const x of [62,118,171,257,311,369,406]){
      for(let i=0;i<23;i++)box(x+rnd(15)-9,102+rnd(28),rnd(8)+1,1,i%2?'#ffbc6a63':'#ffdd8445');
    }
  }
  function arch(x,y,width,height){
    const radius=width/2;
    for(let i=-radius;i<radius;i++){
      const dy=round(height*sqrt(Math.max(0,1-i*i/(radius-9)**2)));
      box(x+i,y,1,106-y-dy,rock);
      if(dy>0){
        box(x+i,101-dy,1,8,ink);
        box(x+i,97-dy,1,4,abs(i)%8?slate:rock);
        box(x+i,96-dy,1,1,rim);
      }else box(x+i,103,1,7,ink);
      for(let j=y+1;j<94-dy;j+=4)if(rnd(6)===0)box(x+i,j,2+rnd(5),3,rnd(2)?'#11173961':'#8c8eaa38');
    }
    box(x-radius,y-4,width,4,ink);box(x-radius,y,width,2,slate);
    for(let i=-radius;i<radius;i+=6)box(x+i,y-3,3,1,'#a46a5a');
  }
  function tower(x){
    box(x-6,43,12,63,ink);box(x-5,44,9,62,slate);box(x-5,46,6,60,rock);
    for(let y=49;y<104;y+=6)box(x-4,y,8,1,'#101a3475');
    for(const y of [47,92,101]){
      box(x-8,y,16,4,ink);box(x-8,y,16,1,rim);
    }
    box(x-10,104,20,4,rock);box(x-10,108,20,2,ink);
    lamp(x,62);
  }
  function drive(){
    for(const x of [99,139]){
      box(x,47,4,48,ink);box(x+1,47,1,35,copper);
      line(x+1,59,121,88,ink);
    }
    for(let j=0;j<4;j++)box(94,95+j*3,53,3,[ink,copper,rock,ink][j]);
    const x=120,y=84;
    disc(x,y,22,22,ink);disc(x,y,20,20,'#874337');
    for(let i=0;i<16;i++){
      const a=PI*i/8;
      box(x+20*cos(a)-2,y+20*sin(a)-2,5,5,ink);
      box(x+20*cos(a)-1,y+20*sin(a)-1,3,3,copper);
    }
    for(const [r,k] of [[19,amber],[18,copper],[16,ink],[14,'#613838'],[12,ink]])disc(x,y,r,r,k);
    for(let j=0;j<8;j++){
      const a=PI*j/4;
      for(let i=0;i<=14;i++){
        box(x+i*cos(a)-1,y+i*sin(a)-1,3,3,copper);
        box(x+i*cos(a),y+i*sin(a)-1,1,1,amber);
      }
      box(x+17*cos(a),y+17*sin(a),1,1,sun);
    }
    disc(x,y,7,7,ink);disc(x,y,5,5,copper);
    disc(x,y,4,4,amber);disc(x,y,3,3,ink);
    box(x-1,y-1,3,3,sun);wash(x,y,12,'#ff690855');
  }
  function viaduct(){
    arch(35,48,66,40);arch(120,48,104,44);tower(68);tower(172);
    for(let x=25;x<181;x+=12){
      if(x<150||x>165)box(x,37,2,8,ink);
      box(x,37,12,1,ink);
    }
    line(178,44,196,50,ink);line(181,44,198,48,ink);
    line(194,49,189,60,rock);line(189,45,184,55,ink);
    box(187,55,3,1,copper);box(183,58,5,1,ink);
    for(const x of [68,172]){
      box(x-3,16,6,30,ink);box(x+1,20,1,24,slate);
      box(x-9,19,18,3,ink);box(x-6,26,12,2,ink);
      line(x-8,20,x,30,ink);line(x+8,20,x,30,ink);
      box(x-2,10,4,7,ink);lamp(x,13);
    }
    for(const [x,u,a] of [[-2,68,7],[68,172,12],[172,367,15]]){
      span(x,20,u,20,a,ink);span(x,21,u,21,a,'#a0787c');
      span(x,26,u,26,a+2,ink);
    }
    // Unoccupied lift car suspended between spans.
    const x=207,y=44;
    line(x,29,x-4,y,ink);line(x,29,x+4,y,ink);
    box(x-3,28,6,3,ink);box(x-9,y,19,14,ink);
    box(x-8,y+2,17,11,'#a14647');box(x-10,y-1,21,2,ink);
    for(let j=-7;j<=5;j+=4)box(x+j,y+3,3,5,sun);
    box(x-8,y+9,17,1,amber);box(x-7,y+13,14,2,ink);
  }
  function steps(){
    for(let i=0;i<16;i++){
      const x=229+i*5,y=112-i*3;
      box(x,y,8,116-y,ink);box(x,y,7,3,slate);box(x,y,6,1,rim);
      if(i%2===0)box(x+2,y+4,5,2,rock);
      if(i%3===0){
        box(x+2,y-8,1,8,ink);line(x+2,y-8,x+17,y-17,ink);
      }
    }
    arch(296,70,50,22);
    for(const x of [244,276,306]){
      const y=110-round((x-229)*.6);
      box(x,y-12,2,16,ink);lamp(x+1,y-13);
    }
    for(let i=0;i<43;i++)box(225+rnd(77),113+rnd(9),1+rnd(9),1,i%3?'#467995':'#8cbfc7');
  }
  function cliff(x,start,end,shade){
    for(let i=0;i<abs(end-x);i++){
      const t=i/(end-x),u=x+i;
      const y=round(start-(sin(i/14)*4+sin(i/4)*2)-rnd(3)-t*14);
      box(u,y,1,118-y,shade);
      box(u,y,1,2,'#3b676d');
    }
  }
  function cabin(){
    cliff(310,77,486,'#1c2746');
    for(let j=0;j<8;j++){
      for(let x=310;x<448;){
        const y=117-j*5-rnd(4),u=6+rnd(16);
        const col=[ink,rock,'#374664','#2e3958'][rnd(4)];
        for(let k=0;k<7;k++)box(x+round(k*.5),y-k,u,1,k===6?slate:col);
        box(x+2,y-6,rnd(6)+4,1,sea);
        x+=u+1;
      }
    }
    for(let x=310;x<480;x+=10)fir(x,72,21+rnd(29),pine,'#28526a');
    box(291,69,128,5,ink);box(291,69,128,1,rim);
    for(let x=291;x<420;x+=4)box(x,71,2,1,copper);
    for(let x=282;x<=331;x+=7)box(x,60,1,9,ink);
    box(282,60,51,1,ink);box(284,64,48,1,ink);
    lamp(328,59);
    for(let x=328;x<415;x+=14){
      box(x,73,4,24,ink);
      line(x,77,x+14,94,ink);line(x+14,77,x,94,ink);
    }
    for(const x of [345,395]){
      box(x,29,6,27,ink);box(x+1,31,3,11,copper);box(x-2,28,10,3,ink);
    }
    box(337,42,67,27,ink);box(340,44,61,23,'#713e44');
    for(let i=0;i<6;i++)box(339,45+4*i,62,1,'#321d38');
    for(const x of [343,354,378,389]){
      box(x-1,48,10,14,ink);box(x,49,8,11,amber);
      box(x+1,50,6,9,sun);box(x+3,49,1,11,copper);box(x,54,8,1,copper);
    }
    for(let i=0;i<17;i++){
      box(331+i,43-i,79-i*2,1,ink);
      box(334+i,43-i,73-i*2,1,i%4===0?pine:i%4===1?'#468a91':'#24606e');
      for(let j=i+6;j<73-i;j+=7)box(331+j,43-i,1,1,pine);
    }
    box(331,43,79,3,ink);box(334,44,73,1,copper);
    box(346,25,48,2,ink);box(346,25,48,1,amber);
    box(363,45,15,24,ink);box(365,48,10,20,'#995240');
    box(366,50,8,8,ink);box(367,51,6,6,sun);box(369,51,1,6,copper);box(372,62,2,1,sun);
    for(let i=0;i<10;i++){
      box(358+i,46-i,25-i*2,1,ink);
      box(361+i,46-i,19-i*2,1,i%3===0?sea:pine);
    }
    lamp(362,53);lamp(378,53);
    for(const x of [370,382]){
      box(x-1,8,3,19,ink);box(x-4,15,9,1,ink);
      for(let j=0;j<3;j++)box(x-3,11+3*j,7,1,copper);
      disc(x,8,2,2,ink);box(x-1,7,3,2,sun);
    }
    line(367,26,367,19,ink);line(367,26,368,19,ink);
    line(370,10,382,10,ink);line(370,17,382,17,ink);line(370,14,361,24,ink);
    line(382,14,391,24,ink);line(367,20,370,17,ink);
    span(382,15,480,0,10,ink);span(382,18,480,7,12,ink);
    wash(372,56,43,'#ff8a293d');
  }
  function skiff(){
    box(190,111,40,3,ink);
    for(let j=0;j<6;j++)box(188+j,109+j,43-2*j,1,[amber,ink,copper,'#874539',ink,ink][j]);
    line(200,100,200,109,ink);lamp(200,100);
    box(211,101,5,8,ink);box(209,104,9,5,'#aa4a43');box(212,99,4,4,copper);
    line(215,105,228,116,'#cba879');line(226,115,231,118,'#ceb08c');
    box(207,109,5,1,amber);box(197,115,21,1,'#55879b');
  }
  if(!base||base.width!==w||base.height!==h){
    if(base){base.width=w;base.height=h;g=base.getContext('2d')}
    backdrop();viaduct();drive();cabin();steps();skiff();
    for(let x=-9;x<76;x+=9)fir(x,110,44+rnd(44),ink,pine);
    for(let x=411;x<493;x+=9)fir(x,125,49+rnd(62),ink,pine);
    for(let i=0;i<145;i++){
      const x=rnd(2)?rnd(96):397+rnd(83),y=102+rnd(34)+round(23*sin(x/29)**2);
      disc(x,y,2+rnd(8),2+rnd(6),i%3?ink:pine);
    }
  }
  if(base){g=out;g.drawImage(base,0,0)}
  seed=271;
  if(dark)box(0,0,w,h,'#0d193745');
  for(let i=0;i<80;i++){
    const y=101+rnd(34),x=75+rnd(327)+round(sin(t+y+i)*3);
    if(x>230&&x<315&&y<115||x>315&&y<123)continue;
    box(x,y,1+rnd(6),1,'#80d6dc57');
  }
  for(const [x,y] of [[68,13],[172,13],[362,53],[200,100],[245,88]]){
    wash(x,y,8+round(2*sin(t*3+x)),'#ffbd6442');
  }
  for(const [name,x,y] of [['drum',120,84],['ford',246,110],['cabin',371,53]]){
    if(spot===name)wash(x,y,28,'#ffc65960');
  }
  for(let i=0;i<8;i++)flare(59+rnd(365),3+rnd(25),sin(t+i)>0.85?2:0,'#ffe9acac');
}
export {paintApproach};
