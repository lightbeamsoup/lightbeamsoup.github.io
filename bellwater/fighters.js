// All five fighters use the native 384 × 180 playfield. Local origin at feet.
const ink='#131c30',coal='#313653',slate='#55617a',silver='#91b3bd',ice='#ddf5e9';
const wine='#53283a',red='#c8362d',coral='#ff6740',rust='#a3472a',bronze='#e18435',
  gold='#ffbf53',cream='#fff4a3',teal='#15616d',jade='#209b87',mint='#72ffe5',peach='#ffc27f',
  skin='#cc7048',violet='#9e5bf4',pink='#eda3ff',hot='#ff3523';
const {round,sin,cos}=Math;

export function drawFighter(c,id,x,y,pose='idle',t=0,gear='') {
  const attack=pose==='strike',guard=pose==='guard',win=pose==='win',hurt=pose==='hurt';
  const step=round(sin(t*3)),blink=cos(t*1.8+x)>.999;
  const box=(x,y,w,h,col)=>{
    c.fillStyle=col;
    c.fillRect(round(x),round(y),w,h);
  };
  const line=(x0,y0,x1,y1,col,w=1)=>{
    const n=Math.max(1,Math.abs(x0-x1),Math.abs(y0-y1));
    for(let i=0;i<=n;i++)box(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,w,w,col);
  };
  const oval=(x,y,a,b,col)=>{
    for(let j=-b;j<=b;j++) {
      const w=round(a*Math.sqrt(1-j*j/b/b));
      box(x-w,y+j,2*w+1,1,col);
    }
  };
  const glow=(x,y,r,col)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'da');g.addColorStop(1,col+'00');
    box(x-r,y-r,r*2,r*2,g);
  };
  function stud(x,y) {
    oval(x,y,3,3,ink);oval(x,y,2,2,bronze);box(x-1,y-1,3,1,gold);box(x,y,1,2,wine);
  }
  function pilot() {
    const isMara=id==='mara',isTess=id==='tess',isOrin=id==='orin';
    const dark=isMara?teal:isOrin?'#3d447d':'#77362b';
    const coat=isMara?jade:isOrin?'#6081c2':'#cf6831';
    const trim=isMara?'#6adeb1':isOrin?'#9bccec':'#ffc766';
    const lift=guard?2:hurt?1:win?-1:step===1?-1:0;
    if(isTess)c.scale(-1,1);
    oval(0,0,11,2,'#082031a0');
    // Split boots. Orin plants his heel when he raises his shield.
    for(const a of [-1,1]) {
      const k=a*(attack||guard?6:4);
      line(a*2-2,-8+lift,k-2,-4,ink,5);box(k-2,-4,7,4,ink);
      box(k-1,-5,3,3,rust);box(k-1,-5,3,1,bronze);box(k+2,-3,2,2,wine);
    }
    c.translate(attack?2:hurt?-2:0,lift);
    if(isMara) {
      // Cape
      line(-6,-17,-10,-8,ink,6);box(-10,-7,10,4,ink);
      line(-5,-16,-9,-7,teal,4);box(-9,-6,9,2,jade);box(-8,-6,5,1,gold);
    }
    box(-6,-18,13,12,ink);box(-5,-17,11,10,dark);
    box(-2,-16,8,9,coat);box(4,-16,2,9,trim);
    if (isTess) {box(-4,-14,10,9,wine);box(-3,-13,8,7,rust);box(2,-16,2,4,bronze)}
    box(-5,-10,11,2,wine);box(3,-10,3,2,gold);
    box(-4,-19,11,4,ink);box(-5,-18,11,2,isOrin?red:gold);
    box(1,-18,3,2,isOrin?coral:cream);
    if(isOrin) {
      line(-6,-27,-12,-24+step,ink,3);
      line(-6,-27,-12,-24+step,red,2);
      line(-5,-27,-11,-28-step,ink,2);line(-5,-27,-11,-28-step,coral);
    }
    // Face
    oval(0,-25,7,7,ink);box(-5,-28,13,10,ink);
    box(-4,-27,11,8,skin);box(0,-27,7,7,peach);
    box(-4,-23,3,3,peach);box(2,-21,2,1,skin);
    if(hurt||blink||win)box(3,-24,3,1,ink);
    else {box(4,-25,2,3,ink);box(4,-25,1,1,coal)}
    if(isMara) {
      // Saffron headband, pale braid and green clasp.
      box(-8,-28,7,12,ink);box(-7,-28,5,11,bronze);
      box(-6,-27,3,9,cream);
      for(let j=0;j<3;j++) {
        const bx=-7-j+step,by=-18+3*j;
        oval(bx,by,3,3,ink);oval(bx,by,2,2,gold);box(bx-1,by-1,3,2,cream);
      }
      box(-11+step,-11,5,2,jade);box(-10+step,-9,3,2,cream);
      oval(0,-29,6,3,'#ffdf90');box(-4,-32,7,2,'#fff7c9');
      box(-4,-27,4,4,gold);box(-4,-27,2,4,cream);box(0,-27,2,2,bronze);
      box(-6,-29,13,1,rust);box(2,-30,3,3,teal);box(3,-30,1,2,mint);
    } else if(isOrin) {
      box(-6,-28,6,5,wine);box(-2,-25,2,5,wine);
      box(-2,-21,9,3,wine);box(2,-20,5,3,wine);
      box(2,-21,4,1,rust);box(-5,-31,10,3,red);box(-7,-29,15,3,ink);
      box(-6,-29,13,3,red);box(0,-29,7,1,coral);box(-8,-28,3,3,'#a92431');
    } else {
      oval(-6,-30,5,5,ink);oval(-6,-30,4,4,red);box(-8,-33,4,2,coral);
      oval(-1,-28,6,4,'#bc3b28');box(-6,-29,4,8,rust);
      box(-5,-30,3,7,'#e85928');box(-4,-31,6,2,coral);box(-8,-29,4,2,coal);
      for(const z of [0,6]){
        oval(z,-28,3,3,ink);oval(z,-28,2,2,gold);
        box(z-1,-29,3,3,teal);box(z-1,-29,2,1,mint);
      }
    }
    // Forearm and equipped tool
    const hx=attack?12:guard?8:9,hy=attack?-14:win?-22:-12;
    line(-3,-16,hx-2,hy-2,ink,5);line(-2,-15,hx-1,hy-1,coat,3);
    box(-4,-15,4,3,trim);box(hx-4,hy-2,3,5,ink);
    box(hx-3,hy-1,2,3,bronze);
    if(isMara) {
      const u=hx+(attack?9:2),v=hy+(attack?-8:-14);
      line(hx-2,hy+8,u-1,v,ink,3);line(hx-1,hy+8,u,v,bronze);
      if(gear==='fork') {
        for(const d of [-1,1]) {
          line(u-1,v+2,u+d*4-1,v-1,ink,3);box(u+d*4-1,v-7,3,8,ink);
          line(u,v+2,u+d*4,v,bronze,2);box(u+d*4-1,v-6,3,6,gold);
          box(u+d*4-1,v-6,2,4,cream);
        }
        line(u-4,v-4,u+4,v-4,mint);
        glow(u,v-4,7,mint);oval(u,v-4,1,2,ice);
      } else {
        oval(u,v,4,5,ink);oval(u,v,3,4,gold);oval(u,v,2,3,teal);
        oval(u,v-1,1,2,mint);glow(u,v,8,mint);box(u,v-2,1,2,ice);
      }
    } else if(isTess) {
      const special=gear==='wrench',u=hx+(attack?8:3),v=hy-(attack?4:9);
      line(hx-2,hy+4,u-2,v,ink,4);line(hx-1,hy+4,u-1,v,special?gold:silver,2);
      oval(u,v,5,5,ink);oval(u,v,4,4,special?bronze:slate);
      if(special) {
        oval(u,v,3,3,teal);oval(u,v,2,2,mint);glow(u,v,9,mint);
        box(u-1,v-1,2,2,ice);
      } else {
        box(u-4,v-4,9,4,silver);box(u-2,v-6,5,6,ink);
      }
    } else {
      const u=attack?29:18,v=attack?-14:-22;
      line(-6,attack?-15:-4,u,v,ink,3);line(-6,attack?-14:-3,u,v+1,bronze);
      for(const d of [-1,1]) {
        line(u-6,v+1+4*d,u+3,v,ink,2);
        line(u-5,v+1+3*d,u+3,v,d===-1?ice:silver);
      }
      line(u-6,v+1,u+2,v+1,silver);
    }
    box(hx-1,hy-2,4,4,skin);box(hx-1,hy-2,4,2,peach);
    if(isOrin&&gear==='shield') {
      const u=guard?11:6,v=guard?-15:-11;
      for(const [w,k] of [[9,ink],[8,gold],[7,rust],[6,bronze],[5,wine],[4,teal]])oval(u,v,w-1,w,k);
      stud(u,v);box(u-1,v-7,3,1,cream);box(u+5,v-1,1,3,cream);
      if(guard)glow(u,v,14,gold);
    }
  }
  function hound() {
    const h=guard?4:hurt?-3:attack?1:step;
    oval(0,0,27,2,'#082031a0');
    // Piston hocks and talons
    for(const side of [-1,1])for(const depth of [1,0]) {
      const hip=12*side+depth*5,foot=hip+(side<0?-5:-2)+(attack&&side<0?-4:0)+depth*5;
      const knee=hip+(side<0?2:6),y=-11+depth;
      line(hip-3,-22+h,knee-3,y,ink,7);line(hip-2,-22+h,knee-2,y,depth?coal:slate,5);
      line(knee-2,y,foot-2,-4,ink,5);line(knee-1,y,foot-1,-4,depth?slate:bronze,3);
      if(!depth)stud(knee,y);
      box(foot-6,-5,10,5,ink);box(foot-5,-4,8,2,depth?coal:slate);
      if(!depth)for(let i=0;i<3;i++)box(foot-5+i*2,-3,1,2,ice);
    }
    c.translate(0,h);
    // Curved segmented tail
    for(let i=0;i<5;i++){
      const u=16+i*3,v=-23+i-0.8*i*i;
      oval(u,v,4,4,ink);oval(u,v,3,3,i===4?hot:i%2?bronze:slate);
    }
    oval(3,-21,19,10,ink);oval(3,-22,18,8,coal);
    oval(11,-21,10,8,slate);oval(11,-21,8,6,ink);
    for(let k=0;k<4;k++) {
      const z=-9+4*k;
      line(z,-31,z-3,-17,ink,5);line(z+1,-30,z-2,-20,k%2?slate:silver,3);
      box(z+1,-31,3,2,gold);box(z-1,-17,2,3,hot);
    }
    function wheel(a,b) {
      oval(a,b,7,7,ink);oval(a,b,6,6,bronze);oval(a,b,5,5,wine);
      for(let i=0;i<6;i++){
        const angle=i*Math.PI/3+t*.7;
        box(a+round(5*cos(angle))-1,b+round(5*sin(angle))-1,2,2,gold);
      }
      oval(a,b,3,3,slate);box(a-1,b-1,3,3,coral);
    }
    wheel(14,-21);wheel(-9,-18);
    // Swept ears and a hinged lower jaw
    c.translate(attack?-5:0,attack?3:0);
    for(const a of [-21,-12]){
      for(let i=0;i<12;i++){
        const w=round(i*.34);
        box(a-w,-41+i,2*w+2,1,ink);if(i>3)box(a-w+1,-41+i,w,1,bronze);
      }
    }
    oval(-17,-26,11,9,ink);oval(-17,-27,10,7,slate);
    line(-22,-33,-13,-33,silver,2);
    const jaw=attack?5:1;
    line(-19,-21,-30,-19+jaw,ink,4);line(-19,-20,-29,-18+jaw,slate,2);
    box(-34,-26,17,7,ink);box(-32,-25,12,3,slate);box(-34,-25,4,3,coal);
    box(-30,-25,7,1,silver); box(-34,-26,4,1,ink);
    for(let i=0;i<3;i++)box(-29+4*i,-21,2,i===0?4:2,cream);
    line(-25,-27,-12,-31,ink,4);line(-25,-27,-16,-29,hot,2);
    line(-22,-26,-18,-27,cream);
    glow(-20,-26,9,hot);box(-21,-27,3,2,cream);
    stud(-11,-26);
  }
  function wisp() {
    oval(0,0,15,2,'#12223c87');
    c.translate(0,-25+round(sin(3*t)*2));
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);
      const flick=round(2*sin(t*5));
      for(const d of [-1,1]){
        const v=d*(12+flick);
        line(4,d*4,18,v,ink,5);
        line(5,d*4+1,19,v+1,bronze,3);
        line(12,v,22,v-d*4,ink,3);line(13,v+1,22,v+1-d*4,gold);
        line(22,v,16,0,violet,2);line(21,v,16,0,pink);
      }
      stud(17,0);c.restore();
    }
    oval(0,0,13,13,ink);oval(0,0,11,11,bronze);oval(0,0,9,9,wine);
    oval(-2,0,8,8,ink);oval(-3,0,7,7,'#552699');oval(-4,0,5,5,violet);
    glow(-5,0,attack?22:12,pink);oval(-5,0,3,4,'#fff1fc');box(-6,-2,2,5,'#7629ac');
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+t*.9;
      box(11*cos(a)-1,11*sin(a)-1,3,3,cream);
    }
    line(-3,-14,3,-14,gold);line(-3,14,3,14,gold);
  }
  c.save();
  c.translate(round(x),round(y));
  c.save();
  if(id==='hound') hound();
  else if(id==='wisp') wisp();
  else pilot();
  c.restore();
  if(hurt) glow(-2,id==='hound'||id==='wisp'?-24:-16,17,hot);
  c.restore();
}
