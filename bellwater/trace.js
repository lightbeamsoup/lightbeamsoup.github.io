// Dragging is optional. The very same legal actions drive tap, keyboard,
// touch and pen. A canceled stroke leaves the last completed stop saved.
import {places} from './council-banks.js?v=55';

export function traceRoute(surface,get,send){
  let drag=null,skip=false;
  function move(e){
    if(!drag||drag.pointer!==e.pointerId||drag.trip!==get())return;
    const r=surface.getBoundingClientRect();
    const x=384*(e.clientX-r.left)/r.width,y=180*(e.clientY-r.top)/r.height;
    const nearest=places.findIndex(([,u,v])=>Math.hypot(x-u,y-v)<22);
    if(nearest<0)return;
    const trip=drag.trip,cmd='node'+nearest;
    if(trip.module.view(trip.state,trip.ctx).spots?.some(o=>o.id===cmd)){
      send(cmd);skip=true;
    }
  }
  surface.addEventListener('pointerdown',e=>{
    const trip=get();
    if(!surface.classList.contains('tracing')||!e.isPrimary||e.button!==0||trip?.id!=='cCouncilMap')return;
    skip=false;
    const r=surface.getBoundingClientRect(),x=384*(e.clientX-r.left)/r.width,y=180*(e.clientY-r.top)/r.height;
    const [,u,v]=places[trip.state.nodes.at(-1)];
    if(Math.hypot(x-u,y-v)>26)return;
    drag={trip,pointer:e.pointerId};
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',move);
  surface.addEventListener('pointerup',e=>{move(e);drag=null});
  surface.addEventListener('lostpointercapture',()=>{drag=null});
  surface.addEventListener('click',e=>{
    if(skip&&e.detail){e.preventDefault();e.stopPropagation();skip=false}
  },true);
}
