// Nia's loose leaves. Paint from the choices visible in that particular
// drawing. A second visit should even put the ink flecks in the same places.
export function paintHallSketch(canvas,page){
  const c=canvas.getContext('2d');
  const ink='#40332c',umber='#854738',rust='#bf5737',ochre='#df9b48',gold='#f7c355',
    paper='#f8ebca',white='#fff9db',pine='#305e54',leaf='#789257',tide='#6bafb0',blue='#314e60';
  c.save();
  c.scale(canvas.width/384,canvas.height/180);
  c.lineJoin=c.lineCap='round';
  let seed=413709;
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const jitter=n=>(roll()-.5)*n;
  function color(fill,edge,w){
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
  }
  function path(points,fill,edge=ink,w=.88){
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;){
      const v=points[i++];
      if(Array.isArray(v))c.quadraticCurveTo(...v);
      else c.lineTo(v,points[i++]);
    }
    if(fill)c.closePath();
    color(fill,edge,w);
  }
  function line(x,y,u,v,edge=ink,w=.6){
    path([x,y,[(x+u)/2+jitter(1),(y+v)/2+jitter(1),u,v]],null,edge,w);
  }
  function oval(x,y,a,b,fill,edge=ink,w=.75){
    c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);color(fill,edge,w);
  }
  const rect=(x,y,w,h,fill,edge,pen)=>path([x,y,x+w,y,x+w,y+h,x,y+h],fill,edge,pen);
  function wash(x,y,r,shade){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,shade);g.addColorStop(1,shade.slice(0,7)+'00');
    oval(x,y,r,r,g,null);
  }
  function hatch(x,y,w,h,shade='#4a2e2488',spacing=2){
    for(let i=0;i<w;i+=spacing)line(x+i,y+jitter(2),x+i-h*.45,y+h+jitter(2),shade,.48);
  }
  function pencil(x,y,width,height,n,shade){
    // Short, irregular passes rather than a single flat wash.
    c.beginPath();
    for(let i=0;i<n;i++){
      const u=x+roll()*width,v=y+roll()*height,h=roll()*5+2;
      c.moveTo(u,v);c.lineTo(u+h*.65+jitter(1.5),v-h);
    }
    c.strokeStyle=shade;c.lineWidth=.7;c.stroke();
  }
  function scenery(sun,horizon){
    const g=c.createLinearGradient(0,0,0,horizon);
    g.addColorStop(0,'#91b9bd');g.addColorStop(.64,paper);g.addColorStop(1,'#f5ce85');
    rect(0,0,384,horizon,g,null);
    wash(sun,55,52,'#ffda78');oval(sun,55,15,15,white,null);
    for(let i=0;i<55;i++){
      const x=roll()*395,y=roll()*62;
      line(x,y,x-roll()*64,y+jitter(4),'#ffffff72',roll()*2);
    }
    for(const [y,amplitude,col] of [[56,20,'#729294'],[73,13,'#547677'],[84,6,pine]]){
      const ridge=[];
      for(let x=-5;x<396;x+=5){
        const v=y+Math.sin((x-y*4)/39)*amplitude+Math.sin(x/17)*4+jitter(7);
        ridge.push(x,v);
        if(y===84)line(x,v+3,x,v-3-roll()*6,col,1.7);
      }
      path([...ridge,390,horizon,-5,horizon],col,'#42554d',.58);
      for(let i=0;i<ridge.length-2;i+=2)line(ridge[i],ridge[i+1]+1,ridge[i]-7,ridge[i+1]+8+roll()*6,'#fbf6d048',.8);
    }
    for(let i=0;i<7;i++){
      const x=sun-21+roll()*57,y=14+roll()*21,r=2+roll()*2;
      path([x-r,y,[x-1,y,x,y+2],[x+1,y,x+r,y-1]],null,ink,.8);
    }
  }
  function reeds(x,y,n){
    for(let i=0;i<n;i++){
      const dx=jitter(50),h=7+roll()*38,u=x+dx,v=y-h;
      path([x+dx/2,y,[u-5,v+14,u,v],[u-2,v+12,x+dx/2+3,y]],i%2?leaf:pine,ink,.54);
      if(i%6===2)line(u,v,u+2,v-8,umber,2.2);
    }
  }
  function wheel(type){
    c.save();c.translate(78,121);c.scale(.88,1);
    for(const x of [-7,0]){
      for(const [r,col] of [[45,umber],[43,ochre],[39,ink]])oval(x,0,r,r,null,col,r===45?4:2);
    }
    for(let i=0;i<24;i++){
      c.rotate(Math.PI/12);
      if(i%3===0){
        path([-2,0,-3,41,3,41,2,0],ochre);
        line(-1,5,-2,38,umber,1);
      }
      rect(-3,38,6,9,type==='patch'&&i%5===1?blue:umber);
      line(-2,46,2,46,white);
      oval(0,41,1,1,gold);
    }
    oval(0,0,14,14,umber);oval(0,0,11,11,ochre);oval(0,0,6,6,blue);
    for(let j=0;j<8;j++){c.rotate(Math.PI/4);oval(0,8,1,1,white)}
    if(type==='patch'){
      path([-9,-4,28,-32,33,-24,-6,6],blue);line(-4,-3,27,-27,paper);
      for(const x of [0,23])oval(x,-x*.78,2,2,gold);
    }
    c.restore();
  }
  function shed(){
    scenery(294,97);
    rect(0,96,384,84,'#90b7ac',null);
    wash(295,112,66,'#fff0ad');
    for(let j=0;j<180;j++){
      const x=roll()*384,y=97+roll()*85;
      line(x,y,x+jitter(61),y+jitter(2),j%3?'#28667373':white,roll()+.26);
    }
    // The roof dips where a replacement batten used to be.
    for(const x of [98,134,172,220,244])rect(x,91,7,51+jitter(6),umber);
    path([94,61,202,22,247,52,247,115,96,120],'#cf9255');
    for(let x=96;x<247;x+=6){
      const y=x<202?62-(x-94)*.35:22+(x-202)*.7;
      line(x,y,x+jitter(2),116,umber,.86);
      line(x+2,y+4,x+3,112,'#ffe2a490',1.3);
    }
    path([102,60,162,23,197,61,195,119,102,120],'#e3af68');
    pencil(106,66,129,51,322,'#ffdc8e64');
    for(let y=61;y<120;y+=6){line(103,y,195,y-.8);line(107,y+1,161,y+1,white)}
    for(const x of [102,132,164,193])rect(x,59,5,59,umber);
    line(194,64,170,82,umber,4);hatch(106,61,88,10);
    rect(206,13,13,34,umber);rect(203,12,19,5,rust);
    for(let i=0;i<8;i++)oval(213+i*5,9-i,7+i*1.8,3+i,'#fffbe055',null);
    path([161,16,222,22,262,63,196,63],rust);
    for(let j=0;j<8;j++){
      const x=163+j*8;
      line(x,18+j*.68,x+38,63,umber,1.2);
      line(x+2,19+j*.68,x+36,60,'#f1b76f',1.3);
    }
    for(let j=1;j<=5;j++)line(163+j*6,17+j*8,219+j*7,22+j*7);
    path([87,63,154,14,163,15,205,64,193,66,156,25,97,68],umber,ink,1.6);
    line(91,62,154,17,gold,1.3);line(157,18,198,63,ochre,2);
    oval(155,46,11,11,umber);oval(155,46,8,8,gold);
    line(147,46,163,46);line(155,38,155,54);
    rect(135,76,28,42,ink);rect(138,80,20,38,pine);
    oval(154,101,1.4,1.4,gold);
    for(const x of [112,173,211,230]){
      rect(x,75,14,25,umber);rect(x+1,77,12,20,gold);
      line(x+7,77,x+7,97);line(x,86,x+14,86);line(x-2,100,x+16,100,ink,2);
      hatch(x+2,78,10,6,white,3);
    }
    // Bell, rope, bunting and landing.
    line(199,66,199,77,ink,1.4);
    oval(199,88,2,2,ink);
    path([192,87,[197,84,195,79],[199,73,203,79],[202,84,206,87]],gold);
    path([247,65,[287,94,342,61]],null);
    for(let i=0;i<8;i++){
      const x=250+11*i,y=65+Math.sin(i*.42)*12;
      path([x,y,x+4,y+9,x+8,y+1],i%2?rust:gold,ink,.45);
    }
    line(342,51,342,135,ink,5);line(342,51,342,135,umber,3);
    line(341,58,341,127,ochre);oval(342,51,3.2,3.2,gold);
    line(335,137,348,137,white,1.5);
    rect(83,116,173,7,umber);
    for(const x of [127,187,238,278,320]){
      rect(x,108,6,36,umber);oval(x+3,108,3,1.5,paper);
      line(x+1,111,x+1,141,ochre);
    }
    path([117,116,299,116,341,133,104,133],ochre);
    for(let x=120;x<299;x+=11)line(x,116,x+(x-172)/3,133);
    for(let y=118;y<132;y+=3)line(115,y,294,y,umber,.38);
    rect(103,132,238,5,umber);
    pencil(121,126,164,7,122,'#733d2839');
    // Rope railing and a fender over the edge of the landing.
    for(const x of [125,186,245,302]){
      rect(x,123,5,17,umber);oval(x+2.5,123,2.5,1,paper);
      if(x<290)path([x+3,125,[x+33,136,x+62,125]],null,ink,1);
    }
    line(175,131,175,140,ink);oval(175,141,6,6,null,umber,4);
    oval(175,141,6,6,null,ochre,2);
    if(page.wheel){
      rect(76,116,55,10,umber);
      for(const x of [58,97]){
        line(x,161,78,121,ink,10);
        line(x,161,78,121,umber,7);
      }
    }
    if(page.wheel)wheel(page.wheel);
    // A small ferry and its reflection.
    path([190,147,[238,156,296,143],288,155,[238,165,203,158]],pine,ink,1.4);
    line(197,150,286,147,gold,1.6);line(220,140,262,167,ink,2);
    line(254,163,266,170,umber,4);
    for(let j=0;j<34;j++){
      const x=184+roll()*111,y=160+roll()*14;
      line(x,y,x+roll()*28,y+jitter(2),j%2?white:pine,.68);
    }
    if(page.wheel){
      for(let i=0;i<7;i++)line(32+i*8,154+roll()*10,48+i*11,160+roll()*8,white,1.5);
      for(let i=0;i<27;i++){
        const x=47+roll()*58,y=130+roll()*40;
        line(x,y,x-1,y+3+roll()*5,'#e4ffecb3',.9);
      }
    }
    pencil(138,143,153,17,77,'#264d5847');
    reeds(16,180,24);reeds(365,180,23);
    for(let i=0;i<22;i++){
      const x=jitter(76)+22,y=4+roll()*68;
      path([x,-2,[x+11,y*.55,x-8,y]],null,pine,.85);
      for(let j=0;j<5;j++)line(x+3-j,y*j/6,x+8-j*2,y*j/6+8,leaf,2);
    }
  }
  function keeper(){
    c.save();c.translate(287,113);
    for(const d of [-1,1]){
      for(let i=0;i<3;i++){
        const x=d*(22+i*6),y=-9-i*3;
        for(const [w,col] of [[5,ink],[2.6,ochre]]){
          line(d*13,-13,x,y,col,w);line(x,y,x+5*d,-1,col,w);
        }
        oval(x,y,3,3,gold);oval(x+5*d,0,3,1,ink);
      }
    }
    c.save();c.translate(0,-30);
    for(let j=0;j<8;j++){
      c.rotate(Math.PI/4);rect(-2,5,4,4,ochre);
    }
    c.restore();
    oval(0,-30,6,6,ochre);oval(0,-30,2,2,ink);
    oval(0,-16,23,14,rust,ink,1.7);oval(-1,-19,21,11,ochre);
    oval(-5,-22,13,6,gold,null);line(-14,-24,-8,-26,white,2);
    oval(0,-14,20,8,blue,ink,1.7);
    for(const d of [-1,1]){
      const x=9*d;
      path([x-4,-13,[x,-19,x+4,-13]],null,'#baffd9',2);
      c.save();c.scale(d,1);
      path([16,-11,[26,-18,30,-6],[25,4,15,0],[9,-2,10,-8],18,-6],rust,ink,1.4);
      path([18,-10,[22,-14,26,-9]],null,gold,2);
      c.restore();
    }
    c.restore();
  }
  function mara(){
    // Warm light catches Mara’s plait.
    path([10,182,25,123,[29,108,62,102],73,91,99,85,105,119,[134,126,138,154],150,184],pine,ink,1.7);
    pencil(36,137,82,43,191,'#0c272778');
    pencil(68,135,43,39,89,'#f0d59f49');
    path([48,114,72,101,[104,118,123,122],110,142,[88,125,48,114]],rust);
    line(60,113,113,130,gold,1.7);
    path([73,35,[104,27,113,53],112,69,121,80,114,83,[114,107,102,105],92,103,89,113,69,105,68,66],'#f2b477',ink,1.4);
    path([97,67,[103,64,109,67]],null,umber,1.3);
    path([100,74,[106,70,110,71]],null,ink,1.56);
    oval(106,74,1.6,3,ink);line(106,76,108,76,gold);
    oval(100,84,7,4,'#d55d423f',null);
    path([103,87,[107,92,114,88]],null,ink,1);
    path([37,115,[54,97,42,71],[29,27,76,20],[117,12,122,59],[107,60,96,45],
      [96,63,79,72],[87,99,66,97],[60,115,37,115]],ochre,ink,1.7);
    for(let i=0;i<8;i++){
      path([103-i*3,32,[67-i*2,21+i*4,55+i*2,57],[43+i*3,82,57+i,97]],null,i%2?umber:gold,1.1);
    }
    pencil(58,33,40,18,72,'#FFF5BF88');
    path([98,35,[99,70,81,67],[76,69,83,83],[56,70,72,55],[87,48,98,35]],gold);
    path([88,50,[71,59,77,70]],null,umber);
    path([90,27,[113,27,114,46]],null,white,2);
    for(let i=0;i<7;i++){
      const x=55-i*3,y=98+i*12;
      path([x-6,y-3,[x+12,y-1,x+4,y+13],[x-13,y+8,x-6,y-3]],gold);
      path([x+8,y,[x-14,y+6,x-7,y+17],[x+13,y+13,x+8,y]],ochre);
      line(x-4,y+10,x+5,y+4,gold,2);
    }
    path([142,182,[111,156,128,139],147,135,172,170,179,181],pine,ink,1.5);
    hatch(130,148,14,18,'#ede69985');
    line(128,155,153,144,gold,2);
    // A steaming tin cup.
    oval(129,124,10,9,null,ink,4);oval(129,124,10,9,null,ochre,2);
    path([129,106,161,105,157,134,[142,140,133,134]],tide,ink,1.4);
    oval(145,106,16,3,paper);oval(145,107,13,1.5,umber);
    path([130,143,[119,127,125,117],[128,111,136,114],145,113,[150,114,145,118],137,120,
      [157,121,143,126],[154,127,143,132],[153,132,147,137],143,140],'#efaf70');
    for(let i=0;i<2;i++)path([142+i*8,99,[157-i*10,85,143+i*8,80],[134,74,146,65]],null,'#fff2c1ab',1.9);
  }
  function fire(){
    rect(0,0,384,180,'#bf875b',null);
    for(let y=0;y<135;y+=15){
      line(0,y,384,y,umber);
      for(let i=0;i<15;i++){
        const x=roll()*384;
        line(x,y+4,x+roll()*39,y+6+jitter(6),'#6e342993');
      }
    }
    pencil(6,10,367,115,641,'#7740274a');
    rect(0,135,384,46,umber,null);
    pencil(61,143,321,33,195,'#57292370');
    for(let i=0;i<12;i++)line(i*40-60,181,i*24+12,135,ink,1);
    wash(378,172,218,'#43233588');wash(12,12,209,'#42304196');
    // A narrow sash behind the stool.
    rect(243,-6,119,106,umber,ink,2);
    rect(249,-2,106,95,blue);
    for(let i=0;i<75;i++)oval(251+roll()*101,roll()*91,roll()+.2,.68,white,null);
    for(const x of [251,301,351])line(x,-1,x,95,ink,3.7);
    line(251,32,354,32,ink,4);line(251,61,354,61,ink,4);
    rect(241,93,128,8,ochre);
    // Stone courses and arched hearth.
    for(let j=0;j<11;j++){
      const y=j*14-6;
      rect(101,y,150,14,j%2?'#b47b53':'#c08f63',umber);
      for(let x=111+j%2*19;x<251;x+=36){
        line(x,y,x-2,y+14,umber);line(x,y+1,x+24,y+1,'#fbe09888');
      }
    }
    pencil(110,8,135,120,401,'#ffcc8155');
    path([121,136,121,82,[121,49,178,48],[233,49,233,82],233,136],ink,umber,6);
    rect(93,32,165,10,umber,ink,1.6);line(94,33,257,33,gold,2);
    hatch(100,43,151,6);
    for(const x of [149,220,231]){
      const y=x===149?8:16;
      rect(x,y,6,32-y,paper);path([x+3,y,x+1,y-4,x+4,y-10,x+5,y-3],gold);
      wash(x,y-4,17,'#ffdd797d');
    }
    oval(183,18,14,14,ochre);oval(183,18,10,10,paper);
    path([177,14,183,18,185,10],null,ink,1.45);
    wash(177,115,131,'#ffaf347a');
    for(const x of [140,147,157,166,176,186,197,205,215]){
      const y=74+Math.abs(179-x)*.67+roll()*10;
      path([x-6,130,[x-12,115,x,109],[x+7,97,x-2,y],[x+18,107,x+9,130]],rust,ochre,.85);
      path([x-7,130,[x-2,105,x+3,y+10],[x+10,119,x+6,130]],gold,null);
    }
    wash(173,122,44,white);
    for(let i=0;i<42;i++){
      const x=roll()*76+144,y=roll()*51+60;
      line(x,y,x+1,y-2,'#ffd97bb0',.6);
    }
    rect(99,136,151,11,umber);line(107,137,246,137,gold,2);
    for(const [x,y] of [[158,127],[180,129],[199,124]]){
      rect(x,y,21,9,umber);oval(x,y+4,6,5,ochre);oval(x,y+4,3,2,umber);
    }
    // Old oak stool.
    for(const x of [256,282,310]){
      const u=x+(x-284)*.26,v=x===282?147:166;
      line(x,117,u,v,ink,10);line(x,117,u,v,ochre,7);line(x+1,117,u+1,v,umber,2);
    }
    rect(245,112,83,9,umber);oval(286.5,112,41.5,8,'#ce9659');
    if(page.ending==='keeper')keeper();
    if(page.ending==='lamp'){
      // Folded wool on the empty stool.
      path([252,111,267,104,302,106,[315,108,312,139],286,144,282,117],pine);
      for(let i=0;i<4;i++){
        const x=286+i*7;
        line(x,119,x+2,143-i,paper,1.4);line(x+3,140,x+3,146-i,gold,1.4);
      }
      line(262,110,301,114,tide,2);line(285,134,311,130,gold,2);
      wash(312,67,61,'#ffdc86b3');
      oval(312,39,13,14,null,ink,2);
      rect(293,49,38,38,gold,ink,1.6);
      path([288,49,301,39,302,33,321,33,322,39,336,49],ochre,ink,1.5);
      path([292,84,332,84,336,94,288,94],ochre,ink,1.4);
      for(const x of [296,302,323,328])line(x,50,x,83,umber,2);
      line(295,53,330,81,umber);line(295,81,330,53,umber);
      wash(312,68,27,white);oval(312,70,4,9,white,null);
      hatch(296,86,33,6);
    }
    mara();
  }
  function train(){
    scenery(237,90);
    rect(0,90,384,60,'#9ac5b7',null);
    for(let x=0;x<380;x+=8){
      const h=9+roll()*20;
      path([x,96,x+4,91-h,x+9,95],pine,pine);
    }
    for(let x=4;x<384;x+=73){
      path([x,163,x,122,x+70,122,x+70,163,[x+40,117,x+8,161]],'#af6650');
      line(x+2,156,x+3,129,umber,3);
    }
    rect(0,113,384,6,ink);rect(0,120,384,7,umber);
    for(let x=0;x<384;x+=9)line(x,116,x+7,116,ochre,2);
    pencil(51,131,283,14,281,'#6034316b');
    for(let j=26;j>=0;j--){
      const x=83+j*4.8,y=69-Math.sqrt(j)*7.4+jitter(10);
      oval(x,y,4+j*.9,4+j*.41,'#fff8debf','#45637547',.68);
    }
    // Driving rods under the green engine.
    const axle=(x,r)=>{
      const y=113-r;
      for(const [v,col] of [[r,blue],[r-2,rust],[r-3,ink]])oval(x,y,v,v,col);
      for(let i=0;i<10;i++){
        const a=Math.PI*i/5;
        line(x,y,x+(r-2)*Math.cos(a),y+(r-2)*Math.sin(a),ochre);
      }
      oval(x,y,2,2,white);
    };
    rect(53,93,264,9,ink);
    for(const x of [65,79,188,200,285,297])axle(x,6);
    for(const x of [99,120,141])axle(x,10);
    line(98,107,142,107,ink,3.4);line(98,107,142,107,paper,1.85);
    line(72,98,99,107,white,1.6);
    path([46,110,61,94,69,94,61,110],rust);
    for(let j=0;j<4;j++)line(49+j*3,109,61+j*2,97);
    path([65,97,[50,83,65,72],130,72,129,97],pine,ink,1.45);
    line(67,75,129,75,tide,2);line(65,89,126,89,gold,1.3);
    for(const x of [68,85,114])rect(x,72,4,23,ochre,umber);
    path([74,72,73,66,68,55,92,55,86,66,86,72],blue,ink,1.3);
    rect(67,53,26,4,ink);line(73,66,85,66,gold,1.5);
    oval(105,71,7,7,gold);rect(97,70,16,3,ochre);
    rect(125,60,35,36,pine);rect(119,56,47,5,umber);
    for(const x of [129,144]){
      rect(x,65,12,15,ochre);rect(x+2,67,8,11,'#ffea96');
      oval(x+6,73,3,3,ink);line(x+6,76,x+6,78,ink,6);
    }
    line(128,91,157,91,gold,1.6);oval(143,89,6,4,ochre);
    rect(53,89,7,5,ochre);oval(56,85,5,6,white);
    if(page.car==='people'){
      rect(175,65,133,32,rust,ink,1.2);
      path([170,65,[176,56,188,56],294,56,[303,56,313,65]],blue);
      line(177,67,305,67,gold,1.6);line(177,88,305,88,gold,1.65);
      for(let j=0;j<8;j++){
        const x=179+j*16;
        rect(x,70,13,15,ochre);
        rect(x+1,71,11,13,j%3?paper:gold);
        if(j!==4){
          oval(x+6,77+j%3,2.6,2.9,ink);
          line(x+6,80+j%3,x+6,83,blue,5);
          if(j===2||j===6)line(x+8,81,x+11,75,ink,1.5);
        }
      }
      hatch(180,90,124,5,umber);
    }else{
      for(let i=0;i<6;i++){
        const x=179+i*21,y=i%3===1?63:68;
        rect(x,y,21,23,ochre);line(x,y,x+21,y+23,umber,2);
        line(x,y+23,x+21,y,umber,2);line(x,y+1,x+20,y+1,white);
      }
      rect(175,78,133,19,umber);
      for(let i=0;i<4;i++)line(176,80+i*5,307,80+i*5,ochre);
      for(let x=178;x<309;x+=21){
        rect(x,77,4,21,blue);oval(x+2,80,1,1,gold);
      }
    }
    rect(51,95,111,4,rust);
    // Inside the teaching hall, the river through amber window glass.
    for(const d of [1,-1]){
      c.save();
      if(d<0){c.translate(384,0);c.scale(-1,1)}
      path([0,0,150,0,[41,8,39,75],39,165,0,165],umber);
      path([36,161,36,74,[38,5,151,0]],null,ink,5);
      path([36,161,36,74,[38,5,151,0]],null,ochre,3);
      path([31,161,31,74,[30,16,85,0]],null,gold,1);
      hatch(2,5,34,146,'#251f2670',3);
      rect(8,-1,11,155,ochre);line(10,3,10,154,paper);
      for(let j=0;j<5;j++)oval(13,14+j*31,3,3,rust);
      c.restore();
    }
    for(const x of [126,195,261])line(x,-1,x-44,135,'#ffffe126',8);
    rect(0,145,384,35,'#c8874f');line(0,147,384,147,gold,2);
    for(let j=0;j<43;j++){
      const x=roll()*384,y=149+roll()*31;
      line(x,y,x+roll()*43,y+1,umber,.51);
    }
    // A sprig of flowers pressed into a short glass.
    oval(346,165,22,4,'#7345296e',null);
    path([336,141,354,141,358,164,[347,168,333,164]],'#9fd9cc',ink,1.1);
    oval(345,141,9,2,white);line(337,149,335,160,white,2);
    for(let j=0;j<7;j++){
      const x=346+jitter(28),y=100+roll()*33;
      line(345,161,x,y,pine,1);
      path([x,y+8,[x-8,y+12,x-6,y+21],[x,y+18,x,y+8]],leaf,pine);
      for(let i=0;i<5;i++)oval(x+Math.cos(i*1.257)*3,y+Math.sin(i*1.257)*3,2.5,2.5,white,umber,.43);
      oval(x,y,2.1,2.1,gold);
    }
    // Exercise books and a quill on the sill.
    for(let j=0;j<3;j++){
      const x=22+j*7,y=160-j*10;
      rect(x,y,75,10,[pine,umber,blue][j]);rect(x+5,y+2,68,6,paper);
      line(x+7,y+5,x+69,y+5,'#af8966');
    }
    path([280,148,285,144,285,136,302,136,302,144,307,148,308,167,279,167],blue,ink,1.4);
    rect(282,133,22,5,ochre);rect(283,150,21,11,paper);oval(293,155,5,4,rust);
    path([293,133,[285,112,267,111],270,115,[248,93,228,97],[239,122,255,121],252,123,[275,123,293,133]],white);
    for(let j=0;j<14;j++)line(245+j*3,109+j*1.44,240+j*3,102+j*1.52,umber,.6);
    path([236,102,[277,118,294,134]],null,ink,1.2);
  }

  if(page.id==='fire')fire();
  else if(page.id==='train')train();
  else shed();
  // Vary the pressure of the paper tooth without sampling the canvas.
  pencil(0,0,384,188,1550,'#fdecbe17');
  pencil(0,0,384,188,1260,'#4a211817');
  for(const shade of ['#fff8d521','#42232222']){
    c.fillStyle=shade;
    for(let i=0;i<2790;i++)c.fillRect(roll()*384,roll()*180,roll()*1.6,.8);
  }
  c.restore();
}
