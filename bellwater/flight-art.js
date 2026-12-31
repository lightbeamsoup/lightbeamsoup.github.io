// Hand-painted at 256 × 120. The launch lifts over the river, then comes
// down on the far platform. All the marks still have a text equivalent.
export function paintFlight(canvas,p){
  const g=canvas.getContext('2d'),storm=p.storm,arrived=p.landed;
  const ridge=p[p.path].direct,pass=p.path==='passage';
  const ink='#22253e',teal='#267071',lit='#fff5bc',brass='#e7a154';
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
  function dot(x,y,c){rect(x,y,1,1,c)}
  function line(x,y,u,v,c){
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let d=0;d<=n;d++)dot(x+(u-x)*d/n,y+(v-y)*d/n,c);
  }
  function disk(x,y,w,h,c){
    for(let j=-h;j<=h;j++){
      const radius=Math.round(w*Math.sqrt(1-(j/h)**2));
      rect(x-radius,y+j,radius*2+1,1,c);
    }
  }
  const grad=g.createLinearGradient(0,0,0,85);
  grad.addColorStop(0,storm?'#28375c':'#3b6795');
  grad.addColorStop(.55,storm?'#657d97':'#f3946a');
  grad.addColorStop(1,storm?'#f8bc77':'#ffe7a7');
  rect(0,0,256,120,grad);
  for(let i=0;i<60;i++){
    const x=i*113%255,y=i*191%52;
    if(i%3===0){rect(x-1,y,3,1,'#fff1ce73');rect(x,y-1,1,3,'#fff1ce73')}
    dot(x,y,'#fffbd3ad');
  }
  disk(172,40,24,24,'#ffc69648');
  disk(172,40,17,17,storm?'#fbdeaf':'#ffe5a9');
  for(let j=0;j<6;j++){
    const x=(91*j+97)%239,y=8+47*j%39;
    const cloud=storm?'#425879':'#90628188';
    for(let a=0;a<5;a++)disk(x+a*8,y,11,(j+a)*7%8+2,cloud);
    rect(x-14,y+4,59,1,'#fcd59c77');
    rect(x+9,y+8,26,1,'#fdd89b96');
  }
  function mountains(points,body,snow){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i];
      for(let k=x;k<u;k++){
        const j=Math.floor(y+(v-y)*(k-x)/(u-x))+Math.floor(Math.sin(k*1.5)+Math.sin(k*.73));
        rect(k,j,1,94-j,body);
        const top=Math.min(y,v);
        if(top<52&&j<top+10+(k%3)){
          rect(k,j,1,Math.ceil((13-j+top)*.42)+k%4,snow);
          if(k%3===1)dot(k,j+9,snow);
        }
      }
    }
  }
  mountains([[0,51],[15,35],[36,55],[68,38],[100,68],[130,42],[144,57],[155,51],[179,71],[214,28],[228,47],[250,32],[256,38]],
    storm?'#536184':'#a25f77','#e5cab8');
  mountains([[0,68],[33,45],[58,71],[76,61],[119,82],[139,69],[161,80],[201,55],[230,71],[247,54],[256,65]],
    storm?'#3a4d70':'#694961','#b8adad');
  rect(0,84,256,36,'#326084');
  for(let j=0;j<16;j++)rect(150+(j*31%17),84+j*2,3+j*11%24,1,'#f0ac70');
  for(let j=0;j<106;j++)rect(j*61%256,84+j*139%36,j*13%17+1,1,j%3===1?'#243a72':'#65a7ae');
  for(let i=0;i<25;i++){
    const x=10*i+5,y=72+(i*7%10);
    rect(x,y,7,84-y,'#2a3a55');line(x-1,y,x+3,y-4,'#2a3a55');line(x+3,y-4,x+7,y,'#2a3a55');
    if(y<81)rect(x+2,y+1,2,2,lit);
  }
  for(let x=3;x<266;x+=19){
    rect(x,83,4,13,ink);
    for(let a=0;a<3;a++)rect(x-a-1,82+a,6+2*(3-a),1,ink);
  }
  rect(0,80,256,4,ink);
  rect(0,80,256,1,'#d28452');
  const freight=p.train==='freight';
  for(let i=0;i<4;i++){
    const x=130-i*15;
    rect(x,75,14,5,ink);
    if(freight){rect(x+1,73,12,5,'#873c32');rect(x+1,73,12,1,brass)}
    else for(let a=0;a<3;a++)rect(x+2+a*4,76,2,2,lit);
  }
  rect(138,71,4,7,ink);rect(137,70,6,2,ink);rect(142,76,2,2,lit);
  function pine(x,y,h){
    rect(x,y,2,h,ink);
    for(let j=2;j<h;j++){
      const a=Math.floor(j/5)+(j%6>>1);
      rect(x-a,y+j,2*a+1,1,ink);
      if(j%2)rect(x+a-2,y+j,3,1,'#335262');
    }
  }
  for(let j=0;j<8;j++){pine(j*6,70+j*17%24,48);pine(254-6*j,50+j*7%32,50)}
  rect(0,107,57,15,ink);rect(185,101,71,19,ink);
  function lamp(x,y){
    disk(x,y,7,7,'#ffa45536');disk(x,y,4,4,'#ffc2203c');rect(x-1,y-1,3,4,'#ffc05b');rect(x,y-1,2,3,lit);
  }
  function station(x,y){
    rect(x-12,y,24,29,ink);rect(x-10,y,20,24,'#7b4340');
    for(let i=0;i<3;i++){
      rect(x-8+i*6,y+5,4,8,ink);lamp(x-7+i*6,y+8);
    }
    for(let j=0;j<15;j++){
      rect(x-j,y-15+j,2*j+1,1,ink);
      if(j>2)rect(x-j+2,y-15+j,j-1,1,'#426879');
    }
    rect(x-14,y,29,2,brass);rect(x,y-24,1,12,ink);lamp(x,y-25);
  }
  station(228,74);station(25,93);
  rect(176,98,80,5,'#83443a');rect(175,97,81,1,brass);
  if(!ridge&&pass){
    for(const x of [187,207]){
      rect(x,72,2,25,ink);
      for(let j=0;j<8;j++)rect(x-10+j,73+j,10-j,1,j<3?'#ffcf74':'#cb4c42');
      lamp(x+1,71);
    }
  }else if(!ridge){
    line(198,98,198,68,ink);line(199,98,199,68,brass);
    line(199,68,176,79,ink);line(199,76,176,79,ink);line(176,79,176,92,ink);
    disk(198,92,7,7,ink);disk(198,92,5,5,brass);disk(198,92,3,3,teal);lamp(176,79);
  }
  if(storm)for(let i=0;i<138;i++){
    const x=29*i%256,y=67*i%118;
    line(x,y,x-1,y+3,'#b7eaff59');
  }
  // Balloon, rear vanes, crossed stays, cabin, medicine chest and running lights.
  const x=arrived?164:p.stage==='approach'?115:83,y=arrived?47:p.stage==='approach'?34:31;
  for(const d of [-28,-16,0,16,28])line(x+d,y+5,x+Math.trunc(d*.52),y+30,ink);
  for(const dy of [-1,1])for(let i=0;i<14;i++){
    rect(x-48+i,y+dy*(16-i),9,1,ink);rect(x-47+i,y+dy*(15-i),7,1,teal);
  }
  disk(x,y,44,18,ink);disk(x,y,42,16,'#914b41');disk(x,y-3,41,13,'#cb6447');
  disk(x,y-6,39,10,brass);disk(x,y-10,32,6,'#ffd687');disk(x-7,y-12,18,3,lit);
  rect(x-42,y-1,85,3,'#92443a');rect(x-42,y-1,85,1,'#ffe89c');
  for(const d of [-34,-23,-12,0,12,23,34]){
    const r=Math.round(15*Math.sqrt(1-(d/43)**2));
    for(let i=-r;i<=r;i++){
      const a=Math.round(d/10*(1-(i/r)**2));
      rect(x+d+a,y+i,2,1,'#754344');dot(x+d+a,y+i,i<0?'#cc7d42':'#fed375');
    }
  }
  disk(x+1,y,8,8,ink);disk(x+1,y,7,7,teal);
  line(x-5,y+3,x+1,y-4,lit);line(x+1,y-4,x+7,y+3,lit);rect(x-2,y+3,7,1,lit);
  rect(x-18,y+26,38,9,ink);rect(x-14,y+35,27,3,ink);
  rect(x-12,y+25,20,8,'#b05a38');rect(x-13,y+24,22,2,ink);
  for(let i=0;i<4;i++)rect(x-10+5*i,y+27,3,4,lit);
  rect(x-17,y+33,35,1,brass);lamp(x+17,y+29);lamp(x+43,y);
  const cx=arrived?215:x+11,cy=arrived?90:y+26;
  rect(cx,cy,6,6,'#cd4a39');rect(cx+2,cy+1,2,4,lit);rect(cx+1,cy+2,4,2,lit);
  line(x-24,y+26,x-24,y+36,ink);rect(x-27,y+30,10,2,ink);
  rect(x-24,y+27,1,8,brass);
}
