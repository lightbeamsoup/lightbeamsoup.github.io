import {loadout,briefing} from './iron-tools.js?v=27';
import {seamView,seamAct} from './iron-seam.js?v=27';
import {kilnView,kilnAct} from './iron-kiln.js?v=27';
import {gearView,gearAct,gearStart} from './iron-gear.js?v=27';
import {paint} from './iron-art.js?v=27';

function chapter(id,title,describe,apply){
  function initial(ctx){
    const s={...loadout(ctx),id,phase:'start',found:[],note:'',done:false};
    if(id==='seam')s.records=[];
    if(id==='kiln'){s.attempts=0;s.helped=0}
    if(id==='gear')gearStart(s);
    return s;
  }
  function view(s){
    const v=describe(s);
    if(s.phase==='start')v.hint=briefing(s);
    return {...v,kicker:'Industry · '+title};
  }
  function act(s,cmd){
    if(s.done||typeof cmd!=='string')return;
    const {actions,spots}=view(s);
    if(![...actions,...spots].some(a=>a.id===cmd&&!a.disabled))return;
    s.note='';
    apply(s,cmd);
  }
  return {initial,view,act,paint};
}
export const episodes={
  seam:chapter('seam','The Last Lantern',seamView,seamAct),
  kiln:chapter('kiln','The breathing kiln',kilnView,kilnAct),
  gear:chapter('gear','The second gear',gearView,gearAct)
};
