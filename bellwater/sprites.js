// The ferryman and the mill mage. All coordinates are local to the waterline.
const ink='#141f31', umber='#502832', copper='#99402b', rust='#c55d27';
const brass='#e78d30', gold='#ffc552', glint='#fff19c', mint='#85ffe0';
const face='#ffbe80', warm='#d27847';

function pens(c) {
  function box(x,y,w,h,col) {
    c.fillStyle=col;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function disc(x,y,w,h,col) {
    for(let i=-h;i<=h;i++) {
      const span=Math.round(w*Math.sqrt(1-i*i/h/h));
      box(x-span,y+i,2*span+1,1,col);
    }
  }
  function line(x,y,u,v,col,w=1) {
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1);
    for(let i=0;i<=n;i++) box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,col);
  }
  function glow(x,y,r,col) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'cf');
    g.addColorStop(1,col+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  return {box,disc,line,glow};
}

export function skiff(c,x,y,dir,sign) {
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.scale(dir===-1?-1:1,1);
  const {box,disc,line,glow}=pens(c);
  disc(-1,0,44,3,'#0c203aba');
  disc(0,-13,41,5,ink);
  disc(0,-13,38,3,'#633531');

  function crew(cx,coat,shade) {
    // Coat, belt and collar.
    box(cx-7,-25,15,15,ink); box(cx-6,-24,11,13,shade);
    box(cx-3,-23,9,9,coat); box(cx-5,-17,11,2,umber); box(cx+2,-17,3,2,gold);
    box(cx-3,-25,9,3,shade); box(cx-3,-24,8,1,glint);
    disc(cx,-31,8,8,ink); box(cx-4,-34,12,10,ink);
    box(cx-5,-34,12,9,warm); box(cx,-33,7,7,face);
    box(cx+4,-32,2,3,ink); box(cx+2,-28,2,1,'#e08559');
    box(cx-3,-26,3,1,'#b0563d');
  }

  // Mara's long pale braid and amber hairband.
  crew(-15,'#218575','#165366');
  box(-23,-35,9,13,ink); box(-25,-27,6,9,ink);
  box(-22,-34,7,11,'#d69149'); box(-24,-26,4,7,brass);
  box(-23,-28,3,8,'#ffcf71'); box(-24,-20,5,2,'#218575');
  box(-24,-18,4,3,glint);
  disc(-15,-35,7,4,'#ffe09a'); box(-20,-39,9,2,'#fff3bd');
  box(-21,-34,5,6,'#ffdd88'); box(-21,-33,2,6,glint);
  box(-16,-33,3,3,'#ffa84b');
  line(-20,-35,-8,-35,copper); box(-12,-36,3,3,'#196961'); box(-11,-36,1,2,mint);
  // The luminous fork remains visible against bright water.
  box(-11,-22,8,5,ink); box(-11,-21,6,3,'#20ac8e');
  line(-6,-12,-3,-36,ink,3); line(-5,-12,-2,-36,brass);
  box(-6,-22,4,3,face);
  disc(-2,-38,5,6,ink);disc(-2,-38,4,5,brass);disc(-2,-39,3,4,'#138780');
  for(let j=-3;j<=3;j++) {
    const w=2-Math.floor(Math.abs(j)*.67);
    box(-2-w,-39+j,2*w+1,1,mint);
  }
  glow(-2,-38,11,mint);box(-3,-40,2,3,'#f5fff1');

  // Orin leans forward, scarf tails lifting towards the stern.
  crew(14,'#527aba','#363b69');
  box(7,-34,5,7,umber);box(9,-37,10,5,umber);box(10,-33,3,4,umber);
  box(11,-26,9,2,umber); box(14,-27,8,2,umber);
  box(9,-39,10,3,ink); box(6,-37,16,4,ink);
  box(9,-38,10,3,'#bf362e'); box(7,-36,14,3,'#d94532');
  box(12,-36,9,1,'#ff8145'); box(5,-35,4,4,'#a72526');
  line(6,-33,1,-30,ink,3);line(6,-33,1,-30,'#e14b32',2);
  box(11,-23,9,2,'#b7312b');
  box(16,-24,9,5,ink);box(17,-23,6,3,'#799acd');

  // Hull, carved prow, bright gunwale and a ring at the bow.
  for(let i=0;i<15;i++) {
    const left=-45+Math.round(i*.8), right=45-Math.round(i*.7);
    box(left,-15+i,right-left,1,ink);
    if(i<13) box(left+2,-15+i,right-left-5,1,
      [brass,gold,'#a34b29',umber,copper,rust,copper,umber,copper,'#a94728',copper,umber,'#713329'][i]);
  }
  box(-42,-15,80,1,'#ffe28a');
  line(32,-13,44,-21,ink,5);line(33,-13,44,-20,brass,3);line(34,-14,44,-20,gold);
  disc(44,-19,4,4,ink);disc(44,-19,3,3,gold);disc(44,-19,1,1,copper);
  for(const x of [-34,-17,0,17,34]) {
    box(x-1,-13,3,10,umber);box(x,-12,1,8,brass);box(x,-11,1,1,glint);
  }
  line(21,-26,39,-5,ink,4);line(22,-25,40,-4,brass,2);
  line(33,-12,39,-5,ink,5);line(34,-11,40,-4,rust,3);line(34,-11,40,-4,gold);
  box(22,-24,4,4,warm);box(22,-24,4,2,face);
  if(sign) {
    // The Reedbank board, with its carved sheaf and gilt lettering.
    box(-42,-26,17,13,ink);box(-41,-25,15,11,copper);box(-40,-24,13,9,'#64362c');
    box(-40,-25,13,1,gold);box(-40,-15,13,1,brass);
    line(-37,-22,-37,-17,gold);
    for(const d of [-1,1])line(-37,-19,-37+d*2,-21,gold);
    box(-33,-22,5,1,glint);box(-33,-20,4,1,gold);box(-33,-18,5,1,gold);
  }
  box(-39,0,16,1,'#acedce'); box(22,0,16,1,'#84d8c1');
  box(-28,2,9,1,'#6cbab4');box(38,-2,6,1,'#91e0c7');
  c.restore();
}

export function keeper(c,x,y,pose) {
  c.save();
  c.translate(Math.round(x),Math.round(y));
  const {box,disc,line,glow}=pens(c);
  const calm=pose==='calm', strike=pose==='strike';
  const by=strike?-14:calm?-17:-19;
  const eye=calm?mint:'#ff6427';
  disc(0,0,37,2,'#102339c0');
  // Six articulated legs.
  for(const d of [-1,1])for(let j=0;j<3;j++) {
    const u=15+7*j, v=by+9-j*3;
    const foot=d*(u+4);
    line(d*10-2,by+6,u*d-2,v,ink,5);
    line(u*d-2,v,foot-2,-4,ink,5);
    line(d*10,by+7,u*d,v+1,brass,2);
    line(u*d,v+1,foot,-3,rust,2);
    disc(foot,-1,3,1,ink);
    disc(u*d,v+1,3,3,ink); disc(u*d,v+1,2,2,gold);box(u*d,v,1,2,copper);
  }
  // Lacquered brass carapace and visor.
  disc(0,by,24,15,ink);disc(0,by,22,13,copper);disc(0,by-3,21,9,rust);
  disc(-2,by-4,18,8,brass);disc(-6,by-6,12,4,gold);
  box(-13,by-9,8,2,glint);
  disc(0,by+2,20,7,ink); box(-15,by-4,31,13,ink);
  box(-4,by+10,9,2,umber);
  for(let i=-1;i<2;i++)box(i*3,by+10,1,2,brass);
  // Wind-up wheel.
  for(let j=0;j<8;j++) {
    const a=j*Math.PI/4;
    box(6*Math.cos(a)-2,by-15+6*Math.sin(a)-2,5,5,ink);
    box(6*Math.cos(a)-1,by-15+6*Math.sin(a)-1,3,3,brass);
  }
  disc(0,by-15,6,6,ink);disc(0,by-15,5,5,brass);disc(0,by-15,4,4,copper);
  disc(0,by-15,2,2,gold);box(0,by-16,1,2,glint);
  for(const d of [-1,1]) {
    const ex=9*d;
    if(calm) {
      line(ex-3,by+3,ex,by,mint,2);line(ex,by,ex+3,by+3,mint,2);
    } else {
      disc(ex,by+2,4,4,'#d12e1f');disc(ex,by+2,3,3,eye);
      box(ex-1,by,3,3,glint);
    }
    glow(ex,by+2,8,eye);
    // Same claw geometry, with reach and opening determined by the pose.
    c.save();
    c.scale(d,1);
    const u=calm?20:strike?34:32, v=calm?-8:strike?-12:-29;
    line(17,by,u-2,v,ink,7);line(18,by+1,u-1,v+1,rust,4);
    disc(u,v,10,9,ink);disc(u,v,8,7,copper);disc(u-1,v-2,7,5,brass);
    if(!calm) {
      c.translate(u,v);
      if(strike)c.rotate(Math.PI);
      for(const side of [-1,1]) {
        const edge=side*7;
        for(let i=0;i<12;i++) {
          const w=Math.floor(i*.3);
          box(edge-1-w,-14+i,3+w*2,1,ink);
          if(i>1)box(edge-w,-14+i,1+w*2,1,side>0?brass:gold);
        }
        line(edge,-10,edge-side*2,-6,glint);
      }
      box(-6,-3,13,2,gold);
      box(-4,1,9,2,copper);
    } else {
      line(u-6,v-3,u+5,v,gold,2);line(u-6,v,u+4,v+3,umber);
    }
    c.restore();
  }
  c.restore();
}
