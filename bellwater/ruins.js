// The Drowned Belfry. Draw the static layer once at its native 384 × 180.
export function paintRuins(c) {
  const {sin,round,sqrt,abs} = Math;
  let seed = 417;
  const dice = n => Math.floor((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) * n / 4294967296);
  const pick = list => list[dice(list.length)];
  const ink = '#102436', deep = '#153449', teal = '#21515c', mint = '#83ffdf';
  const gold = '#f4ac49', peach = '#ffda80', cream = '#fffabf', bronze = '#975136';
  const box = (x,y,w,h,color) => {
    c.fillStyle = color;
    c.fillRect(round(x),round(y),round(w),round(h));
  };
  function line(x,y,u,v,color,b=1) {
    const n = Math.ceil(Math.max(abs(x-u),abs(y-v),1));
    for(let i=0;i<=n;i++) box(x+(u-x)*i/n,y+(v-y)*i/n,b,b,color);
  }
  function oval(x,y,rx,ry,color) {
    for(let i=-ry;i<=ry;i++) {
      const w = round(rx*sqrt(1-(i/ry)**2));
      box(x-w,y+i,w*2+1,1,color);
    }
  }
  function glow(x,y,r,color,alpha='b0') {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+alpha); g.addColorStop(1,color+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  function wash(x,y,w,h,...colors) {
    const g=c.createLinearGradient(x,y,x,y+h);
    colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));
    box(x,y,w,h,g);
  }
  function bush(x,y,w,h,lit=false) {
    const shade=lit ? ['#285c56','#467955','#84a952','#c6ce66'] : ['#0b313a','#125449','#237559','#549558'];
    oval(x,y,w,h,shade[0]);
    for(let i=0;i<w*h*.7;i++) {
      const q=dice(w*2+1)-w, u=dice(h+2);
      const high=round(sqrt(1-q*q/(w*w))*h);
      const v=y-high+u;
      box(x+q,v,1+dice(3),1+dice(2),shade[1+dice(u<3?3:2)]);
      if(!u&&dice(6)===0) box(x+q,v-1,1,2,pick([peach,'#ee825f','#eab69b']));
    }
  }
  c.save();
  // Distant forest and riverside village through the eastern doorway.
  wash(0,0,384,120,'#0b1d35','#183a4d','#367374','#17364a');
  wash(257,0,126,119,'#58a29c','#fdd07e','#ffe188','#84bf99');
  glow(338,49,37,'#fff9ba'); oval(338,49,9,9,cream);
  for(let i=0;i<36;i++) box(269+dice(99),25+dice(28),4+dice(23),1+dice(2),'#fff9cd66');
  for(let j=0;j<3;j++) {
    let h=0;
    for(let x=256;x<384;x++){
      h=h*.87+dice(3)-1;
      const y=round(58+j*10+6*sin(.11*x+j*2)+3*sin(x*.26)+h);
      box(x,y,1,120-y,['#d2ad70','#939e72','#4d8871'][j]);
      if(j===2&&dice(3)===0) box(x,y-dice(8),1,10,'#4d8871');
    }
  }
  for(const [x,y,h,w] of [[350,51,34,4],[341,69,20,5],[324,64,22,5],[310,68,15,6],[298,61,23,4],[288,78,16,6],[331,77,13,7],[360,72,19,7]]) {
    box(x-w,y,2*w,h,'#bf8959'); box(x-w,y,w+1,h,'#ffe6a2');
    box(x-w-1,y,2*w+2,2,'#955f41');
    for(let i=0;i<=(h>30?17:w+1);i++) {
      const k=w+1-round(i*(w+1)/(h>30?17:w+1));
      box(x-k,y-i,2*k+1,1,'#904336'); box(x-k,y-i,k+1,1,'#db6d3e');
    }
    for(let i=4;i<h-1;i+=6) box(x-w+1,y+i,2,3,'#795242');
  }
  line(350,34,350,27,'#886143'); box(351,27,5,2,'#d45535');
  for(let i=0;i<25;i++) bush(264+dice(110),87+dice(8),4+dice(8),4+dice(6),true);
  wash(257,92,126,29,'#a3c496','#47a496','#245f69');
  for(let i=0;i<70;i++)box(270+dice(95),92+dice(19),dice(11)+1,1,'#fff6a15e');
  for(let j=0;j<4;j++) {
    const x=279+j*28;
    for(let i=-14;i<=14;i++) box(x+i,86,1,16-sqrt(144-Math.min(144,i*i)),'#426156');
    box(x-14,85,29,2,'#e1b474');
    box(x-14,82,2,4,'#6a7362');
  }
  for(const [x,y] of [[315,38],[308,42],[320,45]]){
    line(x-2,y,x,y+1,'#715441');line(x,y+1,x+2,y-1,'#715441');
  }
  // Inner vaulted halls. Backlit lancets and narrow crossbars.
  for(const x of [16,40,64,88,112,150,170,192,214,234]){
    const bright=x<128;
    const height=round((bright?20:33)+abs(x-(bright?64:192))*.38);
    for(let y=height;y<=100;y++) {
      const a=Math.min(9,round((y-height)*.55));
      box(x-a-2,y,2*a+5,1,bright?'#376069':'#28505a');
      box(x-a-1,y,2*a+3,1,deep);
      const mid=y-height;
      if(mid>4)box(x-a+2,y,2*a-3,1,bright?(mid<29?'#75ccb6':'#54a099'):'#247177');
    }
    box(x-1,height+9,2,91-height,teal);
    for(let y=height+18;y<96;y+=14)box(x-8,y,17,1,teal);
    if(bright){
      glow(x,height+14,24,'#ccffcc');
      box(x,height+11,1,5,'#e7ffe9');
    }
  }
  wash(0,62,256,58,'#16344900','#123845ba',ink);
  for(let j=0;j<10;j++){
    const x=28+dice(83), y=27+dice(16), w=dice(8)+2;
    for(let v=y;v<96;v++)box(x-(v-y)*.65,v,w+(v-y)/15,1,'#f4ffcf17');
  }
  for(let j=0;j<12;j++) {
    const x=56+j*.7, y=51+j*6, w=14+j*2.5;
    box(x-w,y,2*w,7,deep);
    box(x-w,y,w*2,2,j<4?'#73b1a6':'#5b8b85');
    box(x-w+3,y,w*.65,1,'#b0dad0');
    box(x-w+1,y+2,w*1.5,2,'#365a65');
    box(x+dice(w)-w/2,y+2,1,4,'#132f42');
    for(let d of [-1,1]) {
      box(x+d*w-2,y-7,5,13,teal);
      box(x+d*w-3,y-8,7,2,'#89bdb0');
    }
  }
  for(let d of [-1,1]) for(let i=0;i<13;i++) bush(d===-1?20+dice(12):92+dice(18),63+dice(58),6+dice(8),4+dice(7));
  // The seal atop the steps.
  glow(59,59,25,'#53ead2');
  for(const d of [-1,1]) {
    line(59,47,59+d*8,59,mint,2);line(59+d*8,59,59,71,mint,2);
    line(59+d*5,55,59+d*10,50,mint);
  }
  line(59,55,59,64,cream,2);
  box(57,59,6,1,cream);
  // Ancient nave. Draw each arch with an inset moulding and stone voussoirs.
  for(const x of [64,192,320]) {
    const apex=x===192?-13:7;
    for(let i=-64;i<64;i++) {
      const u=abs(i)/52;
      const low=apex+round(50*(1-sqrt(Math.max(0,1-u**1.5))));
      box(x+i,0,1,Math.max(0,low),ink);
      if(u>1)continue;
      const k=i<0?'#3b5859':'#28414e';
      box(x+i,low-14,1,10,k);
      box(x+i,low-3,1,1,i<0?'#789279':'#466969');
      box(x+i,low,1,1,x===320?'#b1a66f':'#426967');
      if(abs(i)%11===0)line(x+i,low-4,x+i*1.13,low-15,ink);
    }
  }
  for(const x of [0,128,256,384]){
    for(let j=0;j<11;j++) {
      const y=j*12-5;
      box(x-12,y,25,12,ink); box(x-11,y,23,11,pick(['#263e4e','#263f4b','#25404b']));
      box(x-10,y+1,3,10,'#436062'); box(x+7,y,2,10,deep);
      box(x+10,y,2,11,x===256?'#97855c':'#475f5d');
      box(x-12,y,24,1,'#405665');
      for(let i=0;i<5;i++)box(x-8+dice(14),y+dice(10),1+dice(4),1,'#162d4288');
    }
    for(const [y,w] of [[42,18],[47,15],[96,14],[101,17],[110,20]]) {
      box(x-w,y,2*w+1,6,ink); box(x-w+1,y+1,w*2,3,'#385562');
      box(x-w+1,y,2*w,1,'#72918a');box(x-w,y,6,4,'#52716e');
    }
    for(let i=0;i<13;i++)bush(x+dice(39)-19,108+dice(13),5+dice(7),2+dice(6));
    for(let i=0;i<6;i++)bush(x+dice(21)-10,40+dice(6),4+dice(6),3+dice(4));
    for(const d of [-1,1]){
      line(x,60,x+d*8,70,ink,2);line(x+d*8,70,x,85,ink,2);
      line(x,60,x+d*8,70,bronze);line(x+d*8,70,x,85,bronze);
    }
    box(x-4,64,9,13,ink);box(x-3,64,7,11,bronze);
    box(x-2,64,5,9,gold);box(x-1,65,3,7,cream);
    box(x-5,62,11,2,ink);box(x-4,62,9,1,gold);
    glow(x,69,23,'#ff9945');box(x,65,1,7,cream);
  }
  // Hanging garden and flowering ivy.
  for(let i=0;i<95;i++){
    const x=dice(384), edge=abs(x%128-64);
    const h=dice(9)+round(3+edge**2/220);
    if(abs(x-192)<25)continue;
    if(edge>23&&dice(3)===0) {
      const k=h+13+dice(30);
      for(let j=0;j<k;j++){
        const v=round(x+sin(j*.24)*2);
        box(v,j,1,1,'#133d39');
        if(j%4===0)box(v-dice(3),j,2,3,pick(['#436d43','#558449','#29745b']));
      }
      if(i%3===0)box(x+1,k,2,2,'#fc9959');
    }
    bush(x,h-6,5+dice(7),5+dice(6));
  }
  for(let i=0;i<45;i++)box(dice(384),dice(111),1,1,pick(['#ffe594','#d6ffcd','#83cbad']));
  // Cast bronze bell with a chased diamond inlay.
  glow(192,45,56,'#ffc771','65');
  for(let y=0;y<19;y++){
    box(188,y,9,1,ink);box(189,y,7,1,bronze);
    box(189+y%4,y,3,1,gold);
  }
  oval(192,20,9,9,ink);oval(192,20,7,7,gold);oval(192,20,4,4,deep);
  for(let j=0;j<42;j++){
    const w=j<10?round(15*sqrt(1-((10-j)/11)**2)):15+round(((j-10)/31)**3*11);
    const y=j+19;
    box(191-w,y,2*w+3,1,ink);box(193-w,y,2*w-1,1,'#753634');
    box(194-w,y,2*w-6,1,'#ad5030');box(195-w,y,w+3,1,'#d47b31');
    box(196-w,y,5,1,gold);box(197-w,y,2,1,peach);box(190+w,y,1,1,'#e79244');
  }
  for(const [y,w] of [[28,16],[32,16],[54,22],[59,27]]) {
    box(191-w,y,2*w+3,3,'#6a3529');
    box(192-w,y,w*2+1,2,'#e48a36');
    box(193-w,y,round(w*1.2),1,peach);
  }
  box(164,62,57,3,ink);box(166,62,53,1,'#e99641');
  oval(192,64,4,3,ink);oval(192,64,3,2,'#db7433');
  for(let j=-10;j<=10;j++) {
    const w=round((10-abs(j))*.85);
    box(191-w,43+j,w*2+3,1,peach);
    box(192-w,43+j,w*2+1,1,'#422f37');
    if(w>2)box(194-w,43+j,w*2-3,1,mint);
  }
  glow(192,43,17,'#71ffce');box(191,40,3,7,'#faffcb');
  // Broken reflections, cooler and darker beneath the playable plane.
  wash(0,119,384,61,'#378b84','#1b6677','#154057','#112b43');
  const frame=c.getImageData(0,0,384,180), pixels=frame.data;
  for(let j=0;j<61;j++){
    const y=118-round(j*1.5);
    const a=.56-j*.006;
    let dx=0;
    for(let x=0;x<384;x++){
      if(x%7===0) dx=round(sin(j*.7)*3)+dice(3+round(j/5))-1-round(j/10);
      const i=(y*384+Math.min(383,Math.max(0,x+dx)))*4;
      const k=((119+j)*384+x)*4;
      for(let ch=0;ch<3;ch++) pixels[k+ch]+=a*(pixels[i+ch]-pixels[k+ch]);
    }
  }
  c.putImageData(frame,0,0,0,119,384,61);
  for(let i=0;i<580;i++) {
    const x=dice(384), y=119+dice(61);
    box(x,y,dice(9)+1,1,pick(['#31636e77','#75d8bf55','#21375899','#0e304688']));
    if(y<148&&dice(5)===0)box(x,y,dice(6)+2,1,x>290?'#ffe086':'#a0efcc');
  }
  for(const x of [0,128,256,384]){
    for(let i=0;i<16;i++){
      const u=x+dice(37)-18,v=120+dice(12);
      oval(u,v,3+dice(4),1,'#1c5447');box(u-2,v-1,4,1,'#87b66d');
      if(i%5===0) { box(u-1,v-2,3,2,'#e27774');box(u-1,v-3,2,1,'#ffd3a8'); }
    }
  }
  c.restore();
}
