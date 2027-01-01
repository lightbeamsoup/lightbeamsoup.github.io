// A second survey can add a place to the map without rewriting anyone's
// first report. Keep this list finite. Nothing here pays stock or XP.
export const districts=['Locks','Post','Pump','Crossing'];
const checks={
  order:{orders:r=>r.favors===3},
  reedbank:{tow:r=>r.rescued>0,neighbors:r=>r.favors===3,drawer:r=>r.keepsake},
  forge:{masterwork:r=>r.masterwork===true||r.commissions?.length>=2,commissions:r=>r.commissions?.length===3},
  survey:{hamlet:r=>r.hamlet,ring:r=>r.ring,both:r=>r.both},
  signal:{mail:r=>r.mail,...Object.fromEntries(districts.map(k=>[k,r=>Array.isArray(r.lines)&&r.lines.includes(k)]))}
};
export function readRiverNotes(s,raw){
  if(!raw||typeof raw!=='object')return;
  const r=s.age.results,n={};
  for(const [id,tests] of Object.entries(checks)){
    if(!r[id])continue;
    for(const [key,has] of Object.entries(tests)){
      if(raw[key]===true&&!has(r[id]))n[key]=true;
    }
  }
  if(!n.hamlet&&!r.survey?.hamlet)delete n.mail;
  if(Object.keys(n).length)s.age.riverNotes=n;
}
// Only a live benefit. Roster XP, Chronicle, charter and emblem always use
// the first report. A full set on a later visit also earns the second tier.
export function currentForge(s){
  const f=s.age?.results?.forge,n=s.age?.riverNotes;
  if(!f)return;
  if(n?.commissions)return {...f,masterwork:true,commissions:['boat','aqueduct','compass']};
  if(!f.masterwork&&(n?.masterwork||checks.forge.masterwork(f)))return {...f,masterwork:true};
  return f;
}
export function forgeBenefit(s){
  const f=currentForge(s);
  if(!f)return '';
  if(f.tool==='lens')return s.leader?'Masterwork lens · Search already decided.':'Masterwork lens · +16 points on a new delegated search.';
  if(f.tool==='brace')return 'Masterwork brace · +6 seconds on a fresh generator run.';
  return 'Fen earned a masterwork.';
}
// Apply only to a fresh, detached departure context. Paused orders must
// continue to use the information the crew actually took with them.
export function addRiverNotes(s,results){
  const n=s.age.riverNotes;
  if(!n)return;
  // Jo reads which benches Fen can demonstrate. Keep the historical XP flag intact.
  if(results.forge&&n.commissions)results.forge.commissions=currentForge(s).commissions;
  if(results.survey){
    if(n.hamlet)results.survey.hamlet=true;
    if(n.ring)results.survey.ring=true;
  }
  if(results.signal){
    if(n.mail)results.signal.mail=true;
    const added=districts.filter(k=>n[k]);
    if(added.length)results.signal.lines=[...(results.signal.lines||[]),...added];
  }
}
export function rememberRiver(s,id,attempt){
  const original=s.age.results[id];
  if(!original||!Object.hasOwn(checks,id))return;
  const n={...s.age.riverNotes},before=Object.keys(n).length;
  for(const [key,has] of Object.entries(checks[id])){
    if(has(attempt)&&!has(original))n[key]=true;
  }
  if(id==='survey'){
    if(!original.both&&original.route&&attempt.route!==original.route)n.both=true;
    if(s.tunnel&&!s.sign&&attempt.ring){
      s.sign=true;
      n.sign=true;
    }
  }
  if(Object.keys(n).length===before)return;
  const addition=['sign','hamlet','mail'].find(key=>n[key]&&!s.age.riverNotes?.[key]);
  s.age.riverNotes=n;
  return 'river-'+(addition||id);
}
export function riverLines(s){
  const n=s.age.riverNotes||{},lines=[];
  if(n.orders)lines.push('Tess filled every extra order on a return shift.');
  if(n.tow)lines.push('Orin saved a raft at the floating mill.');
  if(n.neighbors)lines.push('All three neighbors lent a hand in Reedbank.');
  if(n.drawer)lines.push('Nia found the keepsake in the lift drawer.');
  if(n.masterwork||n.commissions&&!s.age.results.forge?.masterwork)lines.push(forgeBenefit(s));
  if(n.commissions)lines.push('Fen can demonstrate both trades on fresh outings with Jo.');
  if(n.sign)lines.push('Pip followed the high ring’s chain down into the tunnel. He came home with the station sign.');
  if(n.hamlet)lines.push('Lowfern is on the map.'+(!n.mail&&!s.age.results.signal?.mail?' Connect its mail spur on a new trip to the signal house.':''));
  if(n.both)lines.push('Pip has walked both routes.');
  if(n.ring&&!n.sign)lines.push('Nia kept a rubbing of the high ring.');
  if(n.mail)lines.push('Ina’s spur now carries mail on new train trips.');
  const linked=districts.filter(k=>n[k]);
  if(linked.length)lines.push('Extra lines for new bookings · '+linked.join(', ')+'.');
  return lines;
}
