import * as yard from './works-yard.js?v=39';
import * as apprentice from './works-apprentice.js?v=40';
import * as shift from './works-shift.js?v=40';
import {paint} from './works-art.js?v=40';

function episode(m){
  return {initial:m.initial,view:m.view,paint,
    act(s,id,ctx){
      if(s.done||typeof id!=='string')return;
      const v=m.view(s,ctx);
      if([...v.actions,...v.spots].some(a=>a.id===id&&!a.disabled))m.act(s,id,ctx);
    }};
}
export const episodes={yard:episode(yard),apprentice:episode(apprentice),shift:episode(shift)};
