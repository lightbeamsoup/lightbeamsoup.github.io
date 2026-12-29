// One layer behind the regular cast and machinery. All movement follows
// the town clock so reduced motion leaves the same work visible at rest.
const {round,sin,abs}=Math;
const ink='#14243a',wood='#95503b',copper='#d67b40',gold='#ffbb56',cream='#fff5bd';
const red='#ff6447',blue='#6fdfff',green='#65eda1',mint='#82ffdc';
const lamps=[190,210,230,250,270,290];

export function civicArt({box,line,disc,glow,star,shadow}){
  function road(id,t,dark){
    const color=id==='patrol'?red:id==='public'?blue:gold;
    box(186,100,110,3,shadow(wood));
    box(186,100,110,1,shadow('#ffdc83'));
    for(const x of lamps){
      box(x-1,95,3,8,ink);box(x,96,1,6,shadow(copper));
      box(x-3,91,7,6,ink);box(x-4,91,9,1,ink);
      box(x-2,90,5,1,copper);box(x-1,89,3,1,gold);
      box(x-2,92,5,4,color);
      glow(x,94,4+dark*9,color);
      box(x-1,93,2,3,cream);
      for(let j=0;j<2+5*dark;j++){
        box(x-2+sin(j*5+t*3+x)*2,105+j*2,j%2?3:6,1,color+'a0');
      }
    }
  }
  function garden(id,t,dark){
    const y=166+round(sin(t*1.6)),flax=id==='flax',reed=id==='rushes';
    const hue=flax?blue:reed?'#ff8441':gold;
    line(115,159,134,y+2,shadow(copper));
    disc(154,y+6,26,'#0a143896',2);
    box(127,y,54,6,ink);box(128,y+1,52,3,shadow(wood));
    box(129,y+1,50,1,shadow(gold));
    for(let i=0;i<3;i++){
      const u=132+i*16;
      box(u-2,y-3,15,5,ink);box(u-1,y-2,13,3,shadow(copper));
      box(u-1,y-1,13,1,shadow(gold));
      for(let j=0;j<4;j++){
        const x=u+3*j,top=y-(reed?13:flax?8:10)+(i+j)%3,lean=round(sin(t*2+i+j));
        line(x,y-4,x+lean,top,shadow('#87bc55'),2);
        line(x,y-4,x+2,y-6,shadow('#d6cf60'));
        if(flax)star(x+lean,top,1,hue);
        else box(x+lean,top-2,2,reed?4:3,shadow(hue));
        box(x+lean,top-2,1,2,flax?cream:hue);
      }
      if(dark)glow(u+5,y-4,10*dark,hue,'64');
      box(u+sin(t*2+i)*2,y+7,9,1,hue+'80');
    }
  }
  function watch(id,t,dark){
    const color=id==='lifeline'?red:id==='readers'?blue:gold;
    const y=158+round(2*sin(t));
    disc(355,167,13,'#10183780',2);
    box(350,141,7,26,ink);box(351,143,4,22,shadow(cream));
    for(let j=0;j<7;j++)box(351,145+j*3,j%2?2:4,1,shadow(wood));
    box(350,142,14,3,ink);box(351,143,12,1,gold);
    line(362,145,362,y,ink);
    disc(362,y,6,ink);disc(362,y,5,color);
    box(357,y-1,11,2,cream);box(360,y-3,3,1,cream);
    glow(362,y,5+dark*7,color,'90');
    box(359+sin(t*2),168,6,1,color);
  }
  function wire(id,t){
    const color=id==='dispatch'?blue:id==='faults'?green:gold;
    for(const x of [120,205]){
      box(x-1,31,4,33,ink);box(x,32,2,31,shadow(copper));
      box(x-6,33,14,3,ink);box(x-5,34,12,1,shadow(gold));
      for(const pin of [x-4,x+4]){
        box(pin-1,29,4,4,ink);box(pin,30,2,2,color);
      }
    }
    const sag=f=>31+24*f*(1-f);
    for(let i=0;i<=77;i++)box(124+i,sag(i/77),1,1,ink);
    const f=(.42+t*.3)%1,x=124+77*f,y=sag(f);
    glow(x,y,8,color);star(x,y,2,color);box(x,y,1,1,cream);
  }
  function launch(id,t,dark){
    const color=id==='tug'?green:id==='clinic'?red:gold;
    const x=205+round(15*sin(t*.32)),y=116+round(sin(t*2));
    for(let i=0;i<3;i++){
      const f=(t*.9+i/3)%1;
      disc(x-6-f*9,y-14-f*7,1+round(2*f),'#ffffdb84');
    }
    disc(x,y+1,16,'#12204198',2);
    box(x-8,y-14,5,11,ink);box(x-7,y-12,3,4,color);
    box(x-2,y-11,11,8,ink);box(x-3,y-11,13,2,color);
    box(x,y-8,3,3,cream);box(x+5,y-8,2,3,cream);
    box(x-14,y-6,29,3,ink);box(x-12,y-3,25,3,ink);
    box(x-12,y-5,25,2,color);box(x-10,y-3,20,1,shadow(copper));
    box(x-18,y+1,10,1,mint);box(x+8,y+1,7,1,mint);
    glow(x+2,y-7,3+dark*7,gold,'85');
  }
  function kite(id,t,dark){
    const color=id==='grove'?green:id==='sails'?blue:'#ff7432';
    const x=299+round(4*sin(t*.8)),y=12+round(2*sin(t*1.3));
    line(x,y,291,43,'#392641aa');
    for(let j=0;j<=12;j++){
      const u=x+j+sin(t*3+j*.5)*2;
      box(u,y+7+j,1,2,ink);
      if(j%4===2)box(u-1,y+7+j,4,2,color);
    }
    for(let j=-6;j<=8;j++){
      const w=round(6-abs(j)*(j<0?1:.75));
      box(x-w-1,y+j,2*w+3,1,ink);
      box(x-w,y+j,w,1,j>0?cream:color);box(x,y+j,w+1,1,j>0?color:cream);
    }
    if(dark)glow(x,y,11*dark,color,'70');
    star(x,y,1,gold);
  }
  // Connection gives the hill and both banks a distinct civic landmark.
  // Their colors and symbols match the permanent dedication in the book.
  function beacon(id,t,dark){
    const x=355,color=id==='haven'?red:id==='channel'?blue:gold;
    const light=.5+.5*sin(t*2.4);
    for(let i=0;i<21;i++){
      const half=5+Math.floor(i/5);
      box(x-half,25+i,half*2+1,1,ink);
      box(x-half+1,25+i,half*2-1,1,i%9<4?shadow(cream):shadow('#347d84'));
      box(x+half-3,25+i,3,1,'#15294373');
    }
    box(x-8,23,17,4,ink);box(x-7,24,15,1,color);
    box(x-5,14,11,10,ink);box(x-3,15,7,8,color);
    box(x-2,16,4,6,cream);
    for(let n=0;n<5;n++){
      box(x-7+n,14-n,15-2*n,1,ink);
      box(x-6+n,14-n,13-2*n,1,color);
    }
    line(x,8,x,10,ink);box(x-1,7,3,2,gold);
    if(id==='haven'){box(x-3,32,7,3,ink);box(x-1,30,3,7,ink);box(x,31,1,5,cream);box(x-2,33,5,1,cream)}
    else if(id==='channel'){for(const y of [32,36])box(x-3,y,7,1,blue)}
    else{disc(x,34,3,ink);disc(x,34,2,gold);disc(x,34,1,ink)}
    glow(x,19,6+light*(9+7*dark),color);
    star(x,19,1+round(light),cream);
  }
  function fair(id,t,dark){
    const x=58,y=171,cloth=id==='scales'?gold:id==='table'?green:red;
    box(x-15,y-6,31,14,ink);box(x-14,y-5,29,10,shadow(wood));
    for(let i=-2;i<=2;i++){
      const u=x+5*i;
      box(u-2,y-6,4,6,shadow(copper));
      box(u-2,y+1,4,3,shadow(wood));
    }
    for(let n=0;n<7;n++){
      const w=11+Math.floor(n/2);
      box(x-w-1,y-14+n,2*w+3,1,ink);
      for(let i=-w;i<=w;i++)box(x+i,y-14+n,1,1,round(i/5)%2?cream:cloth);
    }
    box(x-16,y-7,33,2,ink);box(x-14,y-7,29,1,cloth);
    box(x-17,y,35,2,ink);box(x-16,y,33,1,cream);
    for(let i=-1;i<=1;i++){
      const u=x+9*i;
      if(id==='table'){disc(u,y-3,4,shadow(wood),2);box(u-2,y-4,5,1,gold)}
      else if(id==='crates'){
        box(u-4,y-5,8,5,ink);box(u-3,y-4,6,3,copper);line(u-3,y-4,u+2,y-2,gold);
      }else{
        box(u-3,y-4,7,4,ink);box(u-2,y-3,5,2,gold);box(u-1,y-5,3,2,cream);
      }
    }
    const flag=round(sin(t*2));
    box(x-1,y-21,2,7,ink);box(x,y-21,7,4,cloth);box(x+6,y-21+flag,2,4,cloth);
    glow(x-10,y-5,4+5*dark,gold,'74');
  }
  function charts(id){
    const x=261,y=77,color=id==='pilots'?blue:id==='relief'?red:green;
    box(x-13,y-6,27,13,ink);box(x-12,y-5,25,11,shadow(wood));
    for(const j of [-11,8])box(x+j,y-4,4,9,cream);
    for(let n=0;n<7;n++){
      const w=5+n;
      box(x-w-2,y-13+n,2*w+5,1,ink);
      box(x-w,y-13+n,2*w+1,1,n===6?gold:shadow('#267d83'));
    }
    disc(x,y-2,8,ink);disc(x,y-2,7,shadow(gold));disc(x,y-2,6,ink);
    const u=id==='pilots'?3:id==='relief'?-4:0,v=id==='pilots'?4:id==='relief'?3:5;
    line(x-1,y-2,x+u,y-2-v,color,2);
    line(x,y-1,x-u,y-2+v,cream);
    disc(x,y-2,1,gold);
  }
  function skiff(t){
    const x=126+round(3*sin(t*.55)),y=133+round(sin(t*2.1));
    box(x-1,y-19,2,17,ink);
    box(x,y-19,7,3,red);box(x+5,y-18,3,1,gold);
    for(let i=0;i<10;i++){
      box(x-2-i,y-15+i,i+1,1,ink);
      if(i>1)box(x-i,y-15+i,i-1,1,i===6?mint:cream);
    }
    box(x-12,y-5,24,3,ink);box(x-9,y-2,18,2,ink);box(x-10,y-4,20,2,copper);
    box(x+5,y-8,3,3,gold);glow(x+6,y-7,6,gold);
    box(x-13,y+1,10,1,mint);box(x+5,y+1,6,1,mint);
  }
  function wisp(t){
    const x=142+round(2*sin(t)),y=117+round(2*sin(t*2));
    glow(x,y,13,gold);
    box(x-2,y-8,4,6,ink);box(x-1,y-7,2,4,gold);
    box(x+3,y-6,3,6,ink);box(x+4,y-5,1,3,gold);
    disc(x,y,6,ink);disc(x,y,5,'#ff9629');disc(x,y,4,cream);
    box(x-2,y-1,1,3,ink);box(x+2,y-1,1,3,ink);
    box(x-5,y+4,10,3,ink);box(x-4,y+4,8,2,'#25c3a7');
    box(x-7,y+5,4,2,mint);star(x+8,y-4,1,cream);
  }
  return function paintProjects({built,lead,away},t,dark){
    if(built?.road)road(built.road,t,dark);
    if(built?.garden)garden(built.garden,t,dark);
    if(built?.watch)watch(built.watch,t,dark);
    if(built?.wire)wire(built.wire,t);
    if(built?.launch)launch(built.launch,t,dark);
    if(built?.kite)kite(built.kite,t,dark);
    if(built?.beacon)beacon(built.beacon,t,dark);
    if(built?.commons)fair(built.commons,t,dark);
    if(built?.archive)charts(built.archive);
    if(away)skiff(t);
    if(lead!=null)wisp(t);
  };
}
