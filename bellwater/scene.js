import {paintRuins} from './ruins.js';
import {skiff,keeper} from './sprites.js';
import {drawFighter} from './fighters.js';

const {floor,sin,cos,PI,round}=Math;

export function makeScene(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const base=document.createElement('canvas');
  base.width=384;
  base.height=180;
  paintRuins(base.getContext('2d'));
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const ink='#162334', gold='#f7b24f', light='#ffedac', bronze='#a05432', water='#81e8d1';
  function box(x,y,w,h,k) {
    c.fillStyle=k;
    c.fillRect(round(x),round(y),w,h);
  }
  function line(x,y,u,v,k,b=1) {
    const d=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
    for(let i=0;i<=d;i++) box(x+(u-x)*i/d,y+(v-y)*i/d,b,b,k);
  }
  function circle(x,y,r,k) {
    for(let i=-r;i<=r;i++){
      const w=round(Math.sqrt(r*r-i*i));
      box(x-w,y+i,w*2+1,1,k);
    }
  }
  function halo(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'ef');
    g.addColorStop(1,color+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  function sparkle(x,y,z,k) {
    box(x,y-z,1,z*2+1,k);
    box(x-z,y,z*2+1,1,k);
  }
  function gear(x,y,r,t) {
    circle(x,y,r,ink);circle(x,y,r-1,gold);circle(x,y,r-3,bronze);circle(x,y,r-4,ink);
    for(let i=0;i<8;i++){
      const angle=i*PI/4+t, u=cos(angle),v=sin(angle);
      line(x-1,y-1,x-1+u*(r-1),y-1+v*(r-1),bronze,2);
      box(x-2+u*r,y-2+v*r,4,4,gold);
    }
    circle(x,y,4,bronze);circle(x,y,2,light);
  }
  const violet='#ce8eff', red='#ff7355', sky='#a5eeff', white='#fffbdc';
  let fx=[];
  // Travel is visual only. Rapidly tapping another spot redirects the boat immediately.
  let boatX=92,departX=92,dockX=92,departTime=0;
  function scoutPosition(spot,now,still){
    const destination={rune:55,chain:154,sign:331}[spot]||92;
    if(destination!==dockX){
      departX=boatX;dockX=destination;departTime=now;
    }
    const progress=still?1:Math.min(1,(now-departTime)/(250+Math.abs(dockX-departX)*2));
    const ease=progress*progress*(3-2*progress);
    boatX=departX+ease*(dockX-departX);
    return boatX;
  }
  function add(events,now) {
    for(const e of events) fx.push({...e,start:now});
  }
  function label(x,y,text,k) {
    c.font='bold 12px sans-serif';
    c.textAlign='center';c.lineWidth=3;c.lineJoin='round';
    c.strokeStyle=ink;c.fillStyle=k;
    c.strokeText(text,round(x),round(y));c.fillText(text,round(x),round(y));
  }
  function ring(x,y,r,h,k,z=1) {
    for(let i=0;i<64;i++)box(x+r*cos(i*PI/32),y+h*sin(i*PI/32),z,z,k);
  }
  function bolt(x,y,u,v,k,t) {
    let p=x,q=y;
    for(let i=1;i<=17;i++) {
      const X=x+(u-x)*i/17,Y=y+(v-y)*i/17+(i<17?sin(i*45.2+t*31)*6:0);
      line(p-1,q-1,X-1,Y-1,k,3);line(p,q,X,Y,white);p=X;q=Y;
    }
  }
  function sparks(x,y,k,p) {
    for(let i=0;i<16;i++){
      const a=i*2.4,r=p*(22+9*cos(i*17.35));
      box(x+cos(a)*r,y+sin(a)*r+11*p*p,2,2,k);
    }
  }
  function heart(x,y) {
    for(const [j,w] of [9,11,11,11,9,7,5,3,1].entries()){
      if(!j){box(x-4,y,3,1,light);box(x+2,y,3,1,light)}
      else box(x-(w-1)/2,y+j,w,1,j===1?'#ffc28a':'#ff6955');
    }
    box(x-3,y+1,2,2,white);
  }
  function rune(t,live) {
    halo(60,60,18+round(3*sin(t*4)),water);
    for(const d of [-1,1]) {
      line(59,45,59+10*d,60,ink,3);
      line(59,74,59+10*d,60,ink,3);
      line(59,46,59+10*d,60,water,2);
      line(59,73,59+10*d,60,water,2);
    }
    sparkle(60,60,6,white);sparkle(60,60,3,water);
    if(live)sparkle(71,49+sin(t*2),2,white);
  }
  function sign(read,t) {
    for(const x of [289,321]){
      box(x-2,97,5,23,ink);box(x-1,98,3,21,bronze);box(x,100,1,18,gold);
    }
    box(280,83,51,25,ink);box(282,85,47,21,bronze);box(283,86,45,18,'#653934');
    for(const y of [85,104])box(282,y,47,1,gold);
    for(const x of [284,326])for(const y of [87,101])box(x,y,2,2,gold);
    line(292,89,292,100,gold,2);
    for(const d of [-1,1]){
      line(292,97,292+d*4,93,light);line(292,94,292+d*2,91,light);
    }
    for(let j=0;j<3;j++)box(300,90+j*4,21-j*2,2,read?water:light);
    if(!read)sparkle(328,84,round(2+sin(t*4)),white);
    else {line(318,100,320,102,water,2);line(320,102,325,95,water,2)}
  }
  function clamp(t,warning,hit,cx,cy) {
    const metal=hit?white:warning?red:gold;
    // Articulated links down from the bell and along the keeper's tether.
    for(let i=0;i<3;i++){
      box(189+i%2,66+i*4,6-i%2*2,6,ink);box(190+i%2,67+i*4,4-i%2*2,4,metal);
      box(191,68+i*4,2,2,bronze);
    }
    const links=Math.max(2,Math.ceil(Math.hypot(cx-197,cy-132)/5));
    for(let i=0;i<=links;i++){
      const x=197+(cx-197)*i/links,y=95+(cy-132)*i/links+sin(PI*i/links)*3;
      box(x-3,y-3,7,7,ink);box(x-2,y-2,5,5,i%2?gold:bronze);box(x-1,y-1,3,3,ink);
    }
    circle(192,85,15,ink);circle(192,85,13,bronze);circle(192,84,12,metal);
    circle(192,85,9,ink);circle(192,85,7,'#583538');
    for(const d of [-1,1]){
      const x=192+d*14;
      box(x-3,80,7,11,ink);box(x-2,81,5,9,bronze);
      box(x-2,81,5,2,metal);box(x-1,85,3,3,light);
    }
    circle(192,83,3,metal);box(191,84,3,6,metal);
    if(warning)halo(192,85,22,red);
    sparkle(183,75,2+round(sin(t*3)),white);
  }
  function target(s,id,x,y,t) {
    const foe=s.foes[id],focus=id===s.focus;
    const w=focus?48:38;
    box(x-w/2-1,y,w+2,6,ink);box(x-w/2,y+1,w,4,'#582933');
    box(x-w/2,y+1,Math.ceil(w*foe.hp/foe.max),4,focus?light:red);
    if(foe.wait<=15) {
      const n=Math.max(0,Math.min(1,foe.wait/15));
      box(x-w/2-1,y+6,w+2,3,ink);box(x-w/2,y+6,Math.ceil((1-n)*w),2,id==='clamp'&&s.turning?water:red);
    }
    if(focus) {
      const v=y-58+round(sin(t*4));
      for(let i=0;i<9;i++){
        box(x-9+i,v+i,19-2*i,1,ink);
        if(i>0&&i<7)box(x-7+i,v+i,15-2*i,1,light);
      }
    }
  }
  function draw(s,now,active) {
    const still=media.matches,t=still?1:now*.001;
    const won=s.end==='choice',scout=!active&&!s.end;
    fx=fx.filter(e=>now-e.start<850);
    const recent=(kind,id,ms)=>fx.some(e=>e.type===kind&&e.id===id&&now-e.start<ms);
    const claw=fx.find(e=>(e.type==='hurt'||e.type==='block')&&e.id==='clamp'&&now-e.start<425);
    const leap=claw&&!s.turning&&!still?sin(PI*(now-claw.start)/425):0;
    const cx=(won?254:234)-leap*45,cy=154+sin(t*2)-leap*16;
    const bx=scout?scoutPosition(s.inspected,now,still):78;
    const crossing=scout?Math.max(0,1-Math.abs(cx-bx)/85):0;
    const by=155+sin(t*2.5)+(scout?6+13*crossing:0);
    const flight=330+sin(t*1.8)*3;
    c.drawImage(base,0,0);
    for(let i=0;i<38;i++) {
      const x=(i*133+sin(t*.8+i)*5+380)%384;
      const y=12+(i*53%101)+sin(t+i)*3;
      if(sin(t*.9+3*i)>.45)box(x,y,i%3?1:2,1,'#fefcb699');
    }
    for(let i=0;i<56;i++) {
      const x=(i*107+7*sin(t+i)+384)%384,y=120+(i*17)%59;
      box(x,y,2+floor(2+sin(t*2+i)*2),1,i%4?'#95d9c959':'#ffe9a65f');
    }
    if(scout||s.gear==='rune')rune(t,scout);
    if(scout||won)sign(s.known,t);
    if(won) {
      halo(192,83,38,'#fab849');
      gear(179,85,12,t*.5);gear(205,85,11,-t*.5+.4);
      sparkle(164,72,3,light);sparkle(217,96,2,light);
    } else clamp(t,active&&!s.turning&&s.foes.clamp.wait<=15,recent('hit','clamp',240),cx,cy);
    if(active&&s.foes.wisp.hp>0) {
      if(s.foes.wisp.wait<=15)halo(flight,91,26,violet);
      drawFighter(c,'wisp',flight,116,recent('hit','wisp',190)?'hurt':'idle',t);
      target(s,'wisp',330,115,t);
    }
    if(s.gear==='chain')for(let i=0;i<13;i++){
      const u=bx-38-i*3,v=by-8+round(12*sin(i*.13));
      box(u,v,4,4,ink);box(u,v,3,2,gold);
    }
    keeper(c,cx,cy,s.turning||won?'calm':claw?'strike':'ready');
    if(s.called||won)heart(cx+28,cy-(s.turning||won?43:66)+sin(t*3)*2);
    if(s.turning&&!won)ring(cx,cy+1,46,6,water,2);
    const dir=scout&&dockX<boatX?-1:1;
    if(scout&&Math.abs(dockX-boatX)>2){
      for(let i=0;i<9;i++)box(bx-dir*(36+i*3),by-5+i%4+sin(t*15+i)*2,4,1,water);
    }
    skiff(c,bx,by,scout&&bx===331?-1:dir,s.known);
    if(active&&s.foes.clamp.hp>0)target(s,'clamp',192,104,t);
    if(won||!active)return;
    if(s.guard) {
      const k=s.gear==='chain'?gold:water;
      for(let i=-32;i<=32;i++){
        const h=136-16*(i/32)**2;
        box(h,129+i,3,1,k);
        box(h-6,129+i,6,1,'#57e7e982');
      }
      halo(129,129,20,k);
    }
    for(const e of fx){
      const f=(now-e.start)/850,lift=still?0:round(f*21);
      const wisp=e.id==='wisp',x=wisp?330:192,y=wisp?91:85;
      c.globalAlpha=Math.min(1,(1-f)*4);
      if(e.type==='hit') {
        const {source}=e;
        const magic=['arc','echo','mara'].includes(e.source);
        const k=magic?water:source==='call'||source==='reflect'?light:gold;
        let a=magic?bx-2:bx+26,b=magic?by-38:by-24;
        if(source==='call'){a=cx-24;b=cy-18}
        if(source==='reflect'){a=135;b=119}
        if(source==='echo'){a=60;b=60}
        if(source==='echo'&&f<.6)ring(a,b,12+28*f,12+28*f,water,2);
        if(!still&&f<.26){
          if(['arc','echo','call'].includes(e.source))bolt(a,b,x,y,k,t);
          else if(e.source==='hook')line(a,b,x,y,k,2);
          else {
            const u=a+(x-a)*f*4,v=b+(y-b)*f*4;
            line(u+(x>a?-9:9),v+2,u,v,k,2);halo(u,v,7,k);
          }
        }
        if(!still&&f>.12&&f<.48)sparks(x,y,k,(f-.12)*2.77);
        const text={echo:'Echo ',reflect:'Reflect ',hook:'Hook ',call:'Pipkin '}[e.source]||'';
        label(x+(text?4:-9),y-10-lift-(text?15:0),text+'−'+e.n,k);
      }else if(e.type==='hurt'||e.type==='block'){
        const block=e.type==='block',a=block?135:88,b=block?119:121;
        if(!still&&f<.27){
          if(wisp)bolt(x,y,a,b,violet,t);
          else for(let j=0;j<3;j++)line(a+29,b-12+j*7,a,b+j*7,block?sky:red,2);
        }
        if(!still&&f<.38)sparks(a,b,block?sky:red,f*2.6);
        label(a,b-16-lift-(wisp?15:0),block?'Block '+e.n:'−'+e.n,block?sky:red);
      }else if(e.type==='repair'){
        halo(192,85,21,violet);label(192,74-lift,'Weld +'+e.n,violet);
      }else if(e.type==='heal'){
        halo(bx,by-23,22,water);label(bx-18,99-lift,'+'+e.n,water);
      }else if(e.type==='call') {
        if(!still)ring(bx,by-30,45*f,45*f,light);
        label(cx,78-lift,'Pipkin!',light);
      }else if(e.type==='guard')label(bx,91-lift,'Guard',sky);
      else if((e.type==='arrive'||e.type==='kill')&&f<.65&&!still)sparks(x,y,wisp?violet:gold,f*1.6);
      c.globalAlpha=1;
    }
  }
  return {draw,add,clear(){fx=[]}};
}
