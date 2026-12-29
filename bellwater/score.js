// A board excursion can temporarily cover a paused story. Keep the two
// selections independent so closing the desk returns to the right music.
export const titles={
  mill:'The Mill Turns', night:'Lanterns in the Mist', rain:'Rain on the Locks',
  rail:'Brass on the Breeze', field:'Wisp on the Water', battle:'Hold the Line',
  river:'Riverhome',sparks:'Night of a Thousand Sparks',jubilee:'Railway Jubilee',
  rivers:'Gathering of Rivers',invention:'Festival of Invention',
  festival:'The Answering Bell', victory:'A Bell Restored', discovery:'Mark It on the Map'
};
export function townMusic({car,phase,weather,festival,visiting,tunnel,current}){
  if(visiting&&festival)return 'festival';
  if(!visiting){
    const id=current?.id,scene=current?.state?.phase||current?.state?.stage;
    if(scene==='fight'||scene==='battle'||scene==='rush'||
      (id==='convoy'&&['orders','skill','target'].includes(scene))||
      (id?.startsWith('job')&&scene==='travel'&&current.state.enemies?.length))return 'battle';
    if(id==='cPosts'&&current.state.s)return 'battle';
    if(id==='cStation')return 'festival';
    if(id==='cStorm'||id==='cRefuge')return 'rain';
    if(id?.endsWith('Bell'))return 'festival';
    if(id?.startsWith('job')||['survey','reedbank','seam','pass','convoy','kiln'].includes(id)||tunnel)return 'field';
    if(['departure','gear','yard','shift','trial','apprentice','exchange'].includes(id))return 'rail';
  }
  if(weather==='rain')return 'rain';
  if(phase==='night'||phase==='dusk')return 'night';
  return car?'rail':'mill';
}
export function boardMusic(page,run){
  if(page==='festival')return 'festival';
  if(page==='run'||page==='quit')return run?.phase==='threat'?'battle':'field';
  if(['atlas','wisp','brief'].includes(page))return 'field';
  return null;
}
export function memoryMusic(memory){
  if(!memory)return null;
  if(memory.rank>=5||['mill','pip','third'].includes(memory.id)||memory.id?.endsWith('Bell'))return 'victory';
  return memory.rank>=3?'discovery':null;
}
export function fightMusic(mode,homecoming){
  if(mode==='fight')return 'battle';
  if(mode==='choice'||homecoming)return 'night';
  return mode==='kit'?'rail':'field';
}
export function preferences(raw){
  const volume=raw?.volume;
  return {enabled:raw?.enabled!==false,volume:Number.isInteger(volume)&&volume>=0&&volume<=100?volume:25};
}
