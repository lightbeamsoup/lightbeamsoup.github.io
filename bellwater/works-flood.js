import {scene,spot,button as alt,primary as go,range} from './works-common.js?v=43';

const swells=[
  [[3,1,0],[1,2,2],[0,1,4],[2,3,0],[2,1,2],[0,4,2],[2,0,4]],
  [[2,2,2],[2,3,0],[0,2,4],[3,0,3],[2,3,1],[3,2,0],[2,0,4],[2,4,2]]
];
export const cellars=['The kiln','Archive','Tool store'];
export const floodPhases=['alarm','rush','waterlog','found'];
export function wave(s,i=s.saved.length){
  const tide=swells[s.deep?1:0][i];
  // Predict the same wave in the hint, board and resolver.
  if(s.sump)return [tide[0],Math.max(0,tide[1]-1),tide[2]];
  return tide;
}
const length=s=>swells[s.deep?1:0].length;
const manual='The next wave is marked above the water. Each round, pump one cellar by tapping it or give the crew an order. Water arrives after your action. A cellar above 6 loses a crate. Protect at least two of the four crates to earn the bonus.\n\nOrin drains both outside cellars. Mara softens the whole wave. A spare part can drive three pumps once. One cover catches one overflow. Having maps reveals future waves. You can rewind any order.';
export const pumpStrength=s=>s.drive==='torque'?6:5;
export const outside=s=>s.kit.hook?3:2;
export function startFlood(s,deep){
  s.deep=deep;
  s.reserve={parts:s.parts,cover:s.cover};s.rescued=false;
  s.water=deep?[4,2,5]:[3,3,2];s.saved=[];s.lost=0;s.phase='rush';s.notice='';
}
function order(s,id){
  const surge=wave(s),strength=pumpStrength(s);
  s.saved.push({rescued:s.rescued,water:s.water,parts:s.parts,cover:s.cover,lost:s.lost});
  if(id==='all')s.parts--;
  let overflow=0,blocked=0;
  s.water=s.water.map((n,i)=>{
    const take=id==='pump'+i?strength:id==='all'?4:id==='orin'&&i!==1?outside(s):0;
    const rise=Math.max(0,surge[i]-Number(id==='mara'));
    const next=Math.max(0,n-take)+rise;
    if(next>6){
      if(s.volunteers&&!s.rescued){s.rescued=true;blocked++}
      else if(s.cover){s.cover--;blocked++}
      else{s.lost++;overflow++}
    }
    return Math.min(6,next);
  });
  const helped=s.rescued&&!s.saved.at(-1).rescued;
  s.notice=overflow?'A crate slips away. Rewind to try a different order.':helped?'The kitchen crew pass the crate up the steps without spending cover.':blocked?'A flood board catches the crate. Cover used · '+blocked+'.':'';
  if(s.saved.length===length(s))s.phase='waterlog';
}
export function floodView(s){
  const actions=[],show=(...args)=>scene(s,...args);
  switch(s.phase){
    case 'alarm':return show('The tide comes in',
      'A drain opens under the old pottery. Four crates of patterns are still down there. The crew can save them.',
      'Orin shouts up the stairs. “Get me a lamp. Someone’s left the tide gate open!”',
      [go('respond','Take charge of the pumps')],[],manual);
    case 'rush':{
      actions.push(alt('orin','Orin · Drain sides −'+outside(s)),alt('mara','Mara · Slow wave −1'));
      if(s.parts)actions.push(alt('all','All −4 · Spend 1 part'));
      if(s.saved.length)actions.push(alt('undo','Rewind one wave'));
      const map=range(Math.min(s.maps+1,length(s)-s.saved.length)).map(i=>'Wave '+(s.saved.length+i+1)+' · '+wave(s,s.saved.length+i).join(' / '));
      return show('Hold the tide',(s.sump?'Pump cuts 1 from each rising archive wave. ':s.volunteers&&!s.rescued?'Volunteers catch the first overflow. ':'')+'Tap one cellar to drain '+pumpStrength(s)+' or choose an order. Keep water at 6 or less.',
        s.notice||'Gold shows the incoming wave. Cover '+s.cover+' · Parts '+s.parts+'. The tide falls after '+length(s)+' waves.',
        actions,range(3).map(i=>spot('pump'+i,cellars[i]+' · '+s.water[i]+' rising by '+wave(s)[i],68+124*i,93,117,153)),
        manual+'\n\n'+map.join('\n'),'Wave '+(s.saved.length+1)+' / '+length(s)+' · Crates '+Math.max(0,4-s.lost)+' / 4');
    }
    case 'waterlog':return show('The water recedes',
      'Crates saved · '+Math.max(0,4-s.lost)+' / 4. '+(s.lost<=2?'The patterns can supply one extra part.':'You can still build using Tess’s plans.'),
      'The crew hangs the patterns out to dry on Sela’s line.',
      [go('drain','Climb the stairs'),alt('undo','Rewind one wave'),alt('retry','Run the rescue again')],[],manual);
    case 'found':return show('The potter’s mark',
      'One cellar is still flooded under the East Annex. Jo thinks the potter’s stamp is in there.',
      'The water is rougher on that side. Go after the stamp or start breaking ground.',
      [go('layout','Plan the new works'),alt('annex','East Annex · Optional','Recover the potter’s stamp and a part')],[],manual);
  }
}
export function floodAct(s,id){
  if(id==='undo'){Object.assign(s,s.saved.pop());s.phase='rush';s.notice='';return}
  if(s.phase==='rush')return order(s,id);
  if(id==='retry'){Object.assign(s,s.reserve);startFlood(s,s.deep)}
  if(id==='respond'||id==='annex')startFlood(s,id==='annex');
  if(id==='drain'){
    if(s.lost<=2){s.parts++;if(s.deep)s.stamp=true}
    s.phase=s.deep?'plan':'found';
  }
  if(id==='layout')s.phase='plan';
}
