// Completed patrols only. These details describe familiar places and
// never imply a new lead, stock transfer, skill award or standing promise.
import {people} from './company.js?v=51';

const demonstrations={
  timber:'how to read the grain in a split beam',
  flour:'how to feel for damp in a flour sack',
  ore:'how a cracked link sounds against a good one',
  rescue:'how to tie a rescue loop with one hand',
  survey:'how to take a bearing from a bell tower',
  repair:'how to hear a loose tooth in a turning gear'
};

export function patrolLine(s,house,role,kind,member){
  const name=people[member]?.name||'The watch',r=s.age?.results||{};
  const high=house==='high',junction=house==='crossing',market=r.cJunction?.stop==='market';
  const station=r.cStation?.dedication;
  const stop=market?'market stalls':r.cJunction?.stop?'workshop doors':'station gates';
  const pass=r.pass?.road==='gallery'?'gallery mouth':r.pass?.road?'shelf road':'pass road';
  const yard=s.machine==='winch'?'winch yard':s.machine==='saw'?'saw shed':'ferry shed';
  if(role==='training'){
    const place=high?'At the pass hut':junction?'By the '+stop:'In the '+yard;
    const lesson=demonstrations[kind]||'how to read the watch slate';
    return place+', '+name+' demonstrated '+lesson+'.';
  }

  const lines=high?{
    supply:station==='freight'?'chalked the sling weights on the crane post.':
      'counted the bundles twice, once with mittens on.',
    maintenance:kind==='repair'?'quieted the rattle in the hut’s signal key.':
      'walked the hand line to the '+pass+' and checked every knot.',
    exploration:r.cSignature?.authority?'checked the sight lines along the agreed diversion.':
      'sketched the last visible cairn from the '+pass+'.',
    community:station==='passage'?'lowered a timetable to the eye level of the smallest travelers.':
      'left dry socks warming on the rail of the pass hut.',
    diplomacy:r.cDesk?.host==='ironfall'?'traded brake songs with the Ironfall fitters.':
      r.cDesk?.host==='larkspur'?'compared the echoes of the pass bell with a Larkspur runner.':
      'practiced the valley greeting with a visiting courier.'
  }:junction?{
    supply:market?'weighed a basket of plums against the market standard.':
      'matched each workshop ticket to its crate on the spur.',
    maintenance:market?'cleared plum stones from the points at the market stop.':
      'oiled the latch on the tool cart. It finally shut quietly.',
    exploration:kind==='survey'?'traced the long bend from the last carriage window.':
      'timed the walk from the '+stop+' to the far platform.',
    community:market?'led a line of schoolchildren through the busy stalls.':
      'hung spare ear covers by the noisiest workshop door.',
    diplomacy:r.cRide?.launch?'took the school launch’s greetings to the platform crew.':
      r.cRide?'matched the barge crew’s hand signals to the junction bells.':
      'wrote the ferry times beside the Reedbank timetable.'
  }:{
    supply:s.car==='freight'?'checked the chalk tallies on the freight wagon.':
      kind==='flour'?'turned the flour sacks so the dates faced the door.':
      'sorted the yard labels by the boats painted on them.',
    maintenance:s.wheel==='oak'?'checked the oak spokes for splits along the grain.':
      s.wheel==='patch'?'tapped the wheel’s old iron brace. It rang true.':
      'coiled the wet lines under the ferry shed roof.',
    exploration:kind==='survey'?'matched the ferry posts to the blue bends in the atlas.':
      'checked the footpath from the '+yard+' to the water.',
    community:s.ending==='keeper'?'helped Pipkin count out places by the fire. He insisted on one extra.':
      'swept the ferry steps before the little boots came down.',
    diplomacy:s.car==='people'?'met the passenger train with a slate of river greetings.':
      'showed the visiting boatmen where to sound the landing bell.'
  };
  return name+' '+(lines[role]||'hung the patrol slate by the door.');
}
