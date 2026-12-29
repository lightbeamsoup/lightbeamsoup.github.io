// Every tool uses the departure snapshot. Nothing here touches a store,
// the wall clock, the crew roster or a receipt from an earlier journey.
export const button=(id,label,detail='',disabled=false,primary=false)=>({id,label,detail,disabled,primary});
export const promise=(id,label,detail,confirm)=>({...button(id,label,detail),confirm});
export const mark=(id,label,x,y,w=40,h=36)=>({id,label,x,y,w,h,bare:true});
export const paper=(title,body,quote,actions,status=[],hint='',spots=[])=>({title,body,quote,actions,status,hint,spots});
export const episode=(id,title,job,teaser,paint,initial,view,act,result)=>
  ({id:'brass'+id,after:'cCount',title,job,teaser,paint,initial,view,act,result});

// A shortest walk from a *current* puzzle, also used for worked hints. Search
// is bounded by the finite arrangement space. No play commands are issued.
export function shortest(start,key,won,neighbors){
  const seen=new Set([key(start)]),q=[{s:start,path:[]}];
  for(let i=0;i<q.length;i++){
    const {s,path}=q[i];
    if(won(s))return path;
    for(const [cmd,next] of neighbors(s)){
      const id=key(next);
      if(!seen.has(id)){seen.add(id);q.push({s:next,path:[...path,cmd]})}
    }
  }
  return null;
}
