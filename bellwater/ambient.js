// A foreground tableau is derived from the current shift. No background
// actors, timers or extra household state need to be saved.
export function waterfrontLife(s,light={}){
  const teams=s.company?.teams;
  const absent=h=>{
    const away=s.board?.away?.hero,run=s.board?.run?.hero;
    return h===away||h===run||teams?.[away]?.includes(h)||teams?.[run]?.includes(h);
  };
  const f=s.life?.family,late=light.phase==='dusk'||light.phase==='night';
  const mara=absent('mara')?false:true;
  const tess=s.wheel&&!absent('tess')&&(mara?s.company?.pairing?.steel&&light.phase==='afternoon':f?.crossing==='tess');
  const ferryman=absent('orin')?null:'orin';
  const pip=s.second&&!absent('pip')&&(ferryman?s.company?.pairing?.wake||light.phase==='morning':true);
  const jo=s.age?.results?.apprentice&&!absent('jo');
  const fen=s.taught&&!absent('fen')&&!(late&&s.borough?.shift==='evening');
  const teacher=jo&&(late||s.company?.pairing?.relay)?'jo':s.age?.results?.reedbank||s.taught?'founder':null;
  const signed=fen&&s.company?.pupil?.stage==='signed';
  const bread=f?.bank==='bread'||(!f?.bank&&(s.machine==='saw'||s.landing==='mill'));
  const activity=!mara?(tess?'lesson':'chart'):!s.wheel?'spell':tess?'steel':
    f?.atlas==='rescue'?'cord':f?.atlas==='survey'?'chart':bread?'bread':'fishing';
  return {mara,activity,late,pip:!!pip,ferryman,teacher,fen:!!fen,signed:!!signed,
    rain:light.weather==='rain',snow:light.weather==='snow',mist:light.weather==='mist'};
}

export function waterfrontLine(s,light,original){
  const life=waterfrontLife(s,light);
  if(!life.mara)return life.activity==='lesson'?
    'Tess taps the brass rail. Nia answers twice. “Save that signal for when Mum gets back.”':
    'Mara is out with the guild. Nia draws a little square on her map and writes “Home” so her mother can always find it.';
  if(life.activity==='steel')return 'Mara puts an ear to the railing and Tess taps the other end. Nia gets the note right on the first try.';
  const extra=life.rain?'Raindrops drum on the red umbrella.':life.snow?'A pair of little footprints circles the lamp.':
    life.mist?'Nia counts ferry bells in the mist.':life.late?'A little lantern burns by the steps.':'';
  return extra?original+' '+extra:original;
}

const ink='#14243a',gold='#ffbe5f',rose='#db4930',ivory='#fff3c2',mint='#6ee7d2',nut='#934637';
export function ambientArt({box,line,disc,glow}){
  function lantern(x,y,t){
    glow(x,y,14+1.2*Math.sin(t*2),gold,'a9');
    box(x-4,y-5,9,12,ink);box(x-3,y-4,7,8,gold);box(x-1,y-3,3,6,ivory);
    box(x-2,y-7,5,2,nut);box(x-4,y+5,9,1,nut);
  }
  function home(life,t){
    if(life.activity==='chart'){
      box(15,109,15,10,ink);box(16,109,13,9,ivory);
      line(18,115,26,111,'#428486');box(24,114,3,2,rose);
    }
    if(life.activity==='cord')line(19,115,33,115,rose,2);
    if(life.activity==='lesson'||life.activity==='steel'){
      line(14,115,54,115,ink,3);line(14,115,54,115,gold);
      const x=14+(t*14)%40;
      disc(x,115,2,mint);glow(x,115,6,mint);
    }
    if(life.late||life.mist||life.snow)lantern(5,115,t);
    if(life.rain){
      box(24,82,2,32,ink);box(25,86,1,21,gold);
      disc(24,83,21,ink,7);disc(24,82,20,rose,6);
      for(const x of [7,17,27,37]){disc(x+2,85,5,ink,4);disc(x+2,84,5,rose,4);line(24,77,x+2,85,gold)}
      box(23,74,3,3,ink);
      for(const x of [3,45])box(x,89+((t*22+x)%23),1,2,mint);
    }
  }
  function shop(life,x,y,t){
    if(life.late||life.mist)lantern(x-12,y-8,t);
    if(life.signed){
      box(x+6,y-11,12,9,ink);box(x+7,y-10,10,7,ivory);
      box(x+8,y-9,7,1,nut);box(x+8,y-7,4,1,nut);disc(x+15,y-5,1,rose);
    }
    if(life.teacher&&life.fen){
      const lift=Math.max(0,Math.sin(t*2))*6;
      line(x+5,y-10,x+10,y-13-lift,nut,2);
      box(x+7,y-15-lift,8,4,ink);box(x+8,y-15-lift,6,2,ivory);
      if(lift<1)for(let i=0;i<4;i++)box(x+8+3*i,y-16-(i%2)*3,1,2,gold);
    }
  }
  return {home,shop,lantern};
}
