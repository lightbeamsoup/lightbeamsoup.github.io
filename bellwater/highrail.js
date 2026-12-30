import * as pass from './highrail-pass.js?v=46';
import * as convoy from './highrail-convoy.js?v=38';
import * as trial from './highrail-trial.js?v=46';

// The renderer and log replayer only ever see legal, deterministic orders.
function build({initial,view,act,paint}){
  function play(s,id,ctx){
    if(s.done||typeof id!=='string')return;
    const v=view(s,ctx);
    if([...v.actions,...v.spots||[]].some(x=>x.id===id&&!x.disabled))act(s,id,ctx);
  }
  return {initial,view,act:play,paint};
}
export const episodes={pass:build(pass),convoy:build(convoy),trial:build(trial)};
