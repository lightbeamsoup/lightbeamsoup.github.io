import {titles,preferences} from './score.js?v=33';

// Only the on/off switch and level persist. Both belong to this device,
// independently of game slots, cloud revisions, and campaign backups.
const key='bellwater.music.1';
const lengths={mill:60,night:64,rain:60,rail:50,field:40,festival:36,river:20,sparks:20,jubilee:20,rivers:20,invention:21,battle:288/7,discovery:1.65,victory:2.28};
export function loopWindow(name,duration){
  // WebKit sometimes includes the MP3 encoder's leading and trailing
  // padding. Chromium already removes both. Source masters are 32 kHz.
  const start=duration-lengths[name]>.03?1105/32000:0;
  return {start,end:Math.min(duration,start+lengths[name])};
}
function read(){
  try{return preferences(JSON.parse(localStorage.getItem(key)))}
  catch{return preferences()}
}

export function createPlayer(){
  let pref=read(),base='mill',desk=null,festival=null,current=null,accent=null;
  let ctx,master,bed,listener=()=>{},suspendTimer,switchTimer;
  let requested=null,retryAt=0,accentRequest=0,closed=false,unlocked=false;
  const buffers=new Map(),positions=new Map();
  const target=()=>festival||desk||base;
  const audible=()=>!closed&&pref.enabled&&pref.volume>0&&!document.hidden&&!document.querySelector('main').hidden;
  function state(){
    return {...pref,title:titles[accent?.name||current?.name||target()],
      playing:!!(current||accent)&&audible()&&ctx?.state==='running'};
  }
  function ramp(node,value,seconds){
    const gain=node.gain,t=ctx.currentTime;
    const now=gain.value;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(now,t);
    gain.linearRampToValueAtTime(value,t+seconds);
  }
  function load(name){
    const prior=buffers.get(name);
    if(prior){buffers.delete(name);buffers.set(name,prior);return prior}
    const promise=fetch(new URL('./music/'+name+'.mp3',import.meta.url),{credentials:'omit',cache:'force-cache'})
      .then(response=>{
        if(!response.ok)throw Error('Track unavailable');
        return response.arrayBuffer();
      }).then(bytes=>ctx.decodeAudioData(bytes));
    buffers.set(name,promise);
    // Bound decoded audio on tablets. Playing sources own their buffers.
    if(buffers.size>3)buffers.delete(buffers.keys().next().value);
    promise.catch(()=>{if(buffers.get(name)===promise)buffers.delete(name)});
    return promise;
  }
  function start(name,buffer,loop){
    const source=ctx.createBufferSource(),level=ctx.createGain();
    const range=loopWindow(name,buffer.duration);
    const duration=range.end-range.start;
    source.buffer=buffer;
    source.loop=loop;
    source.loopStart=range.start;source.loopEnd=range.end;
    source.connect(level);level.connect(loop?bed:master);
    const began=ctx.currentTime,offset=loop?(positions.get(name)||0)%duration:0;
    level.gain.value=0;
    ramp(level,1,loop ? .55 : .012);
    source.onended=()=>{
      source.disconnect();level.disconnect();
      if(accent?.source===source){
        accent=null;ramp(bed,1,.44);listener();
      }
    };
    if(loop)source.start(began,range.start+offset);
    else source.start(began,range.start,duration);
    return {name,source,stop(seconds){
      if(loop)positions.set(name,(offset+ctx.currentTime-began)%duration);
      ramp(level,0,seconds);source.stop(ctx.currentTime+seconds+.01);
    }};
  }
  async function switchTrack(){
    const name=target();
    if(!ctx||!audible()||current?.name===name||requested===name)return;
    requested=name;retryAt=0;
    try{
      const buffer=await load(name);
      if(!audible()||target()!==name||current?.name===name)return;
      const previous=current;
      current=start(name,buffer,true);
      previous?.stop(.6);
      listener();
    }catch{
      // Retry a transient failure on a later tap, never in a polling loop.
      if(target()===name)retryAt=performance.now()+10000;
    }
    finally{if(requested===name)requested=null}
  }
  function select(name,overlay=false){
    const prior=target();
    if(overlay==='festival')festival=name;
    else if(overlay)desk=name;
    else base=name;
    if(prior===target())return;
    clearTimeout(switchTimer);
    if(!ctx||!audible())return;
    // Skip intermediate screens, e.g. a one-tap handoff to Mara.
    switchTimer=setTimeout(switchTrack,name==='battle'?65:230);
  }
  async function cue(name){
    if(!name||!ctx||!audible()||accent?.name==='victory')return;
    const ticket=++accentRequest,at=performance.now();
    try{
      const buffer=await load(name);
      if(ticket!==accentRequest||!audible()||performance.now()-at>2400)return;
      accent?.stop(.04);
      ramp(bed,.16,.09);
      accent=start(name,buffer,false);
      listener();
    }catch{if(!accent&&bed)ramp(bed,1,.1)}
  }
  function quiet(){
    clearTimeout(switchTimer);clearTimeout(suspendTimer);
    ++accentRequest;
    if(!ctx)return;
    if(accent){accent.stop(.04);accent=null;bed.gain.cancelScheduledValues(ctx.currentTime);bed.gain.value=1}
    ramp(master,0,.06);
    const suspend=()=>{if(!audible()&&ctx.state==='running')ctx.suspend().catch(()=>{})};
    if(document.hidden||closed)suspend();
    else suspendTimer=setTimeout(suspend,90);
    listener();
  }
  function resume(){
    if(!audible())return;
    try{
      clearTimeout(suspendTimer);
      if(!ctx){
        ctx=new AudioContext();
        master=ctx.createGain();bed=ctx.createGain();
        master.gain.value=0;
        bed.connect(master);master.connect(ctx.destination);
        ctx.onstatechange=()=>{
          if(ctx.state==='running'){
            if(!audible()){quiet();return}
            unlocked=true;switchTrack();
          }
          listener();
        };
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
      else unlocked=true;
      ramp(master,pref.volume/100,.08);
      switchTrack();
    }catch{ /* The browser may require another trusted gesture. */ }
  }
  function update(next){
    pref=preferences(next);
    try{localStorage.setItem(key,JSON.stringify(pref))}catch{ /* keep this session's settings */ }
    if(audible())resume();else quiet();
    listener();
  }
  function gesture(){
    if(!unlocked||ctx?.state!=='running')resume();
    else if(retryAt&&performance.now()>=retryAt)switchTrack();
  }
  function visible(){
    if(!audible())quiet();
    else if(unlocked)resume();
  }
  function attach(){
    for(const event of ['pointerup','click','keydown','touchend'])
      document.addEventListener(event,gesture,{capture:true,passive:true});
    document.addEventListener('visibilitychange',visible);
    // Silence the game during cloud management and account recovery.
    const observer=new MutationObserver(visible);
    observer.observe(document.querySelector('main'),{attributes:true,attributeFilter:['hidden']});
    window.addEventListener('pagehide',()=>{
      closed=true;observer.disconnect();quiet();
      if(ctx)ctx.close().catch(()=>{});
      buffers.clear();
    },{once:true});
  }
  return {state,select,cue,resume,attach,subscribe(fn){listener=fn},
    setEnabled(enabled){update({...pref,enabled})},setVolume(volume){update({...pref,volume})}};
}

let player;
export function music(name){player?.select(name)}
export function boardScore(name){player?.select(name,true)}
export function festivalScore(name){player?.select(name,'festival')}
export function chime(name){player?.cue(name)}
export function installMusic(){
  player=createPlayer();
  player.attach();
  return player;
}
