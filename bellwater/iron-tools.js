// Chapter state is rebuilt from legal commands. All weather, patrols and
// deposits are properties of the route, never the clock or the display.
export const button=(id,label,detail='',disabled=false)=>({id,label,detail,disabled});
export const primary=(id,label,detail)=>({...button(id,label,detail),primary:true});
export const spot=(id,label,[x,y],bare=false,w=43,h=39)=>({id,label,x,y,bare,w,h});
export const screen=(place,title,body,quote,actions,spots=[],hint='')=>({place,title,body,quote,actions,spots,hint});
export const cell=i=>[36+52*(i%7),30+40*Math.floor(i/7)];
export const distance=(i,j)=>Math.abs(i%7-j%7)+Math.abs(Math.floor(i/7)-Math.floor(j/7));
export const range=n=>Array.from({length:n},(_,i)=>i);
export function loadout(ctx={}){
  const {kit={},support={},town={},results={}}=ctx;
  const charter=results.reedbank?.charter||'';
  const field=kit.standard==='field',ward=kit.standard==='ward',rig=kit.standard==='rigging';
  const parts=(support.parts||0)+Number(rig);
  const scouts=(support.scouts||0)+Number(field);
  const guards=(support.guards||0)+Number(ward);
  return {kit:{...kit},parts,scouts,guards,charter,keeper:town.ending==='keeper',
    saw:town.machine==='saw',car:town.car||'',seam:results.seam||{},kiln:results.kiln||{}};
}
export function clues(s,items){
  return items.filter(([id])=>!s.found.includes(id)).map(([id,label,x,y])=>spot(id,label,[x,y]));
}
export function find(s,id,items){
  const item=items.find(([key])=>key===id);
  if(!item)return false;
  s.found.push(id);s.note=item[4];
  return true;
}
export const has=(s,id)=>s.found.includes(id);
export function finish(s,result){
  s.result=result;
  s.done=true;
}

// The quartermaster snapshots these effects on dispatch. Show the actual
// loadout on the opening help sheet, including the earlier town decisions.
export function briefing(s){
  const notes=[];
  const standard={field:'Survey satchel adds one scout.',rigging:'Rigger’s tools add one part.',ward:'Watch coat adds one guard.'};
  if(standard[s.kit.standard])notes.push(standard[s.kit.standard]);
  notes.push('Party totals · '+s.parts+' parts · '+s.scouts+' scouts · '+s.guards+' guards');
  const gear=(key,message)=>{if(s.kit[key])notes.push(message)};
  if(s.id==='seam'){
    notes.push('Each part adds a brace. Scouts add soundings and mark the rubbings. Guards carry two marks of oil each.');
    if(!s.saw)notes.push('The winch carries another brace.');
    const trade={orchard:'Orchard oil adds one mark.',school:'The school lends a sounding horn.',freight:'The freight ferry brings another brace.'};
    if(trade[s.charter])notes.push(trade[s.charter]);
    gear('anchor','The dock ring secures another brace.');
    gear('charm','The reed charm filters two more marks of oil from jars.');
    gear('lining','The copper lining saves one mark of oil.');
    gear('seal','The courier seal buys another sounding.');
  }else if(s.id==='kiln'){
    notes.push('Each part adds a patch, each guard adds three hull, and each scout adds a flash and an extra valve turn.');
    if(s.seam.oil>=2)notes.push('Oil from two galleries supplies a patch.');
    if(s.seam.vein==='spring')notes.push('Ironfall’s cistern adds four hull.');
    gear('anchor','The dock ring adds one damage to each shot.');
    gear('reed','The Dawn Reed adds one damage to Arc.');
    gear('charm','The reed charm adds four to every patch.');
    gear('lining','The copper lining adds three hull.');
    gear('lantern','The Last Lantern delays the first volley and adds a valve turn.');
    gear('seal','The courier seal buys another patch.');
  }else{
    notes.push('Parts add flux. Scouts mark placements, bars and cogs. Guards widen the safe heat range, up to three steps.');
    if(s.seam.vein==='yield')notes.push('The upper vein provides two more flux.');
    if(s.kiln.salvage==='flux')notes.push('Ivo brought two more flux.');
    gear('charm','The reed charm widens the safe heat range.');
    gear('lining','The copper lining widens the safe heat range.');
    gear('anchor','The dock ring adds one hoist turn.');
    gear('hook','The Tidehook adds three hoist turns.');
    gear('seal','The courier seal buys one flux.');
    gear('gauge','The gauge adds one flux.');
    gear('lantern','The Last Lantern marks a move at every bench.');
  }
  return notes.join('\n\n');
}
