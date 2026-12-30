// All supplies belong to one outing. An outing's immutable kit also serves
// as a record of what the crew brought, even when town equipment changes.
export const primary=(id,label,detail='')=>({id,label,detail,primary:true});
export const button=(id,label,detail='')=>({id,label,detail});
export const spot=(id,label,x,y,w=40,h=w)=>({id,label,x,y,w,h,bare:true});
export const row=(i,w=5)=>Math.floor(i/w);
export const distance=(i,j,w=5)=>Math.abs(row(i,w)-row(j,w))+Math.abs(i%w-j%w);
export const range=n=>Array.from({length:n},(_,i)=>i);
export const cap=(n,limit=9)=>Math.min(limit,Math.max(n,0));
export const civicName=k=>k==='glass'?'Glasshouses':'Evening baths';
export const supplies=s=>(s.supplyLabel?s.supplyLabel+' · ':'')+'Parts '+s.parts+' · Cover '+s.cover+' · Maps '+s.maps;
export const letter=n=>String.fromCharCode(65+n);
export const loc=(i,w=5)=>letter(i%w)+(row(i,w)+1);
export function provisions(id,ctx){
  const k=ctx.kit||{},a=ctx.support||{},r=ctx.results||{};
  const s={id,phase:'entry',done:false,notice:'',kit:k,
    drive:r.gear?.drive==='speed'?'speed':'torque',
    trade:r.forge?.trade==='smith'?'smith':'caster',both:r.forge?.commissions?.length===3,
    civic:r.yard?.civic||'glass',people:ctx.town?.car!=='freight',
    parts:1+(a.parts||0),cover:1+(a.guards||0),maps:1+(a.scouts||0)};
  const notes=[];
  function benefit(on,name,key){
    if(!on)return;
    s[key]++;
    notes.push(name+' +1 '+key);
  }
  benefit(k.anchor,'Dock ring','parts');
  benefit(k.gauge,'Tess’s gauge','parts');
  benefit(k.lining,'Copper lining','cover');
  benefit(k.charm,'Reed charm','cover');
  benefit(k.lantern,'Last Lantern','maps');
  benefit(k.seal,'Courier seal','maps');
  benefit(k.hook,'Tidehook','maps');
  benefit(k.reed,'Dawn Reed','cover');
  benefit(k.standard==='field','Field kit','maps');
  benefit(k.standard==='ward','Ward kit','cover');
  benefit(k.standard==='rigging','Rigging kit','parts');
  s.equipment=notes.join(' · ');
  return s;
}
export function scene(s,title,body,quote,actions,spots=[],hint='',kicker=''){
  return {
    place:{yard:'Cinder lots',apprentice:'The shuttle shed',shift:'The night works'}[s.id],
    title,body,quote,actions,spots,
    hint:[hint,supplies(s)+'\n'+s.equipment].filter(Boolean).join('\n\n'),
    kicker:kicker||supplies(s)
  };
}
export function finish(s,details,summary){
  s.done=true;
  s.result={...details,summary};
}
