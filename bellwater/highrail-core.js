export const button=(id,label,detail='',primary=false,disabled=false)=>({id,label,detail,primary,disabled});
export const next=(id,label,detail='')=>button(id,label,detail,true);
export const spot=(id,label,x,y,w=40,h=40,bare=true)=>({id,label,x,y,w,h,bare});
export const range=n=>Array.from({length:n},(_,i)=>i);
export const index=id=>Number(id.slice(-1));
export function equipment(ctx){
  const k=ctx.kit||{},r=ctx.results||{},s=ctx.support||{};
  return {
    charm:false,reed:false,anchor:false,hook:false,lining:false,gauge:false,seal:false,lantern:false,
    ...k,field:k.standard==='field',rig:k.standard==='rigging',ward:k.standard==='ward',
    mage:ctx.crew?.mara?.skill||'',pilot:ctx.crew?.orin?.skill||'',
    engineer:ctx.crew?.tess?.skill||'',surveyor:ctx.crew?.pip?.skill||'',
    parts:s.parts||0,guards:s.guards||0,scouts:s.scouts||0,
    people:ctx.town?.car==='people',torque:r.gear?.drive==='torque',
    fen:r.shift?.operator==='fen',glass:r.yard?.civic==='glass',
    road:r.pass?.road||'gallery',discoveries:r.pass?.discoveries||[],
    extras:Math.max(0,(r.pass?.bearings||0)-6),
    treaty:r.convoy?.treaty||false,freed:r.convoy?.freed||false
  };
}
