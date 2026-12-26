// Three pilotage charts. P = a letter in a bottle, R = a repair buoy.
// The three useful bundles have their own symbols on Nia’s chart.
export const reaches=[
  {name:'The alder pools',routes:['.P#..N','N...#.','..O.RB'],
    line:'Orin nudges the tiller. “Follow the pale dots. We can’t cut clear across the river in one stroke.”'},
  {name:'The drowned arches',routes:['.A.NSA','SOA.S.','BR#PA.'],
    line:'“The arches go under at high water. The shoals come up at low,” says Mara. “Pick your moment.”'},
  {name:'Glasswater',routes:['BAS.PA','SP#ARS','O.AR.B'],
    line:'Small lanterns move along the far bank. Each light is a family waiting to see what the ferry brings.'}
];
const bundles={
  N:['Net twine','Una can splice half a net with this.'],
  O:['Sealing wax','Sol can seal one leaking basin with this.'],
  B:['School satchel','An address sewn inside gives Ren a lead.']
};
const times=['Low','High'];
export const bundleName=k=>bundles[k]?.[0]||'';
export function newRiver({town,crew,kit}){
  const max=2+Number(town.machine==='saw')+Number(town.landing==='mill');
  const trims=1+Number(kit?.standard==='field')+Number(town.machine==='winch')+Number(crew?.orin?.level>=2);
  const capacity=1+Number(town.landing==='quay');
  return {index:0,col:0,row:1,trail:[1],high:false,trims,left:trims,capacity,
    mail:[],cargo:[],shield:town.ending==='keeper',flare:town.ending==='lamp',
    max,hull:max,repairs:0,message:'',pending:'',crossings:0};
}
export function tile(r,row,col=r.col+1){
  return reaches[r.index].routes[row][col-1]||'.';
}
export function highAt(r,col){
  return (col-r.col-1)%2!==0?!r.high:r.high;
}
export function hazard(k,high){
  return k==='#'||(k==='S'&&!high)||(k==='A'&&high);
}
function name(r,row){
  const k=tile(r,row);
  if(hazard(k,r.high)){
    const hit=r.shield?'Pipkin':r.flare?'Beacon':'−1 hull';
    return (k==='#'?'Rocks':k==='S'?'Shoal':'Arch')+' · '+hit;
  }
  if(bundles[k])return bundleName(k)+(r.cargo.includes(k)?' ✓':'');
  return {'.':'Clear',P:'Letter',R:'Repair',A:'Open arch',S:'Deep water'}[k];
}
export const lanes=['Top','Middle','Bottom'];
const inventory=r=>'Hold '+r.cargo.length+'/'+r.capacity+' · '+(r.cargo.map(bundleName).join(', ')||'Empty');
export function riverView(s,ctx){
  const r=s.river,reach=reaches[r.index];
  const common={place:reach.name,kicker:'Sailing · Reach '+(r.index+1)+' / 3',spots:[]};
  const a=(id,label,detail='',primary=false)=>({id,label,detail,primary});
  const hint='Move one column to the right per stroke. You can hold your lane or move one lane up or down. The next landings have gold outlines. Plan ahead. Red X marks damage at the predicted tide.\n\n'+
    'High water covers shoals but closes arches. The water rises or falls after every move. From the second reach, an oar turn in an eddy flips the forecast without moving. You have '+r.trims+' per reach.\n\n'+
    'The saw and mill dock each add hull. The survey satchel, winch and practiced Orin each add steering. A quay gives a larger hold. '+
    (ctx.town.ending==='keeper'?'Pipkin fends off one impact.':'The beacon warns you off one obstacle.')+
    ' At zero hull Orin patches the skiff with the last bundle in your hold or a piece of his own sail. No one is left behind.\n\n'+
    'Blue twine helps the fish market, orange wax helps the gardens, and a pink satchel helps the school. Two letters reveal a keepsake.\n'+inventory(r);
  if(s.page==='load')return {...common,title:'A full hold',
    body:bundleName(r.pending)+'. '+bundles[r.pending][1],quote:'The ferry can carry '+r.capacity+' '+(r.capacity===1?'bundle.':'bundles.')+' What stays on board?',
    actions:[...r.cargo.map(k=>a('swap-'+k,'Replace '+bundleName(k).toLowerCase())),a('leave','Leave it moored')],hint};
  if(s.page==='reach'){
    const mill=r.index===0&&!s.rescue;
    const reward=r.mail.length>=2?'The letters lead to a keepsake.':r.mail.length?'One more letter could reveal a keepsake.':'Letters float in corked bottles.';
    return {...common,title:['Behind the alders','In the last arch','Reedbank ahead'][r.index],
      body:inventory(r)+'.\n'+reward,
      quote:r.message||reach.line,hint,actions:[
        a('next',r.index===2?'Land at Reedbank':'Sail on',r.index===2?'Find the bell founder.':'Refresh your oar turns.',true),
        a('review','Look back','See your wake and letters.'),
        ...mill?[a('whistle','Follow a mill whistle','Optional · Three rafts adrift')]:[]]};
  }
  if(s.page==='review'){
    const letters=['“Lysa, the spring still turns.”','“Half a compass in your desk.”','“Two letters open the drawer.”'];
    return {...common,title:'Nia’s log',body:r.mail.length?r.mail.map(n=>letters[n]).join(' '):'We found no letters yet. Watch for bottles caught in the reeds.',
      quote:'Hull '+r.hull+'/'+r.max+' · '+inventory(r)+'.',hint,actions:[a('reach','Back to the ferry','',true)]};
  }
  if(s.page==='launch'){
    return {...common,title:'Cast off for Reedbank',body:'Guide the ferry across three reaches. Bundles help the town. Two bottles hold a clue to Lysa’s past.',
      quote:ctx.town.wheel==='oak'?'The mill sent a basket of extra rolls. Ren’s school will be glad of them.':'Nia brings her scrap of spare paddle. “For the school’s new sign,” she says.',
      hint,actions:[a('row','Take the tiller','Read each landing before you row.',true),a('brief','Inspect your ferry','See what Bellwater sent along.')]};
  }
  if(s.page==='brief')return {...common,title:'Your ferry',body:r.max+' hull · '+r.capacity+' cargo · '+r.trims+' oar turns per tidal reach.\n'+(r.shield?'Pipkin can push you off one rock.':'The beacon warns you away from one hazard.'),
    quote:'“Our dock and our machines. I can feel the difference in the water,” says Orin.',hint,actions:[a('row','Take the tiller','',true)]};
  const actions=[];
  for(let j=0;j<3;j++)if(Math.abs(j-r.row)<=1){
    const id='lane-'+j,label=lanes[j]+' · '+name(r,j);
    actions.push(a(id,label));
    common.spots.push({id,label,x:riverX(r.col+1),y:riverY(j),w:46,h:39,bare:true});
  }
  if(r.index&&r.left>0)actions.push(a('eddy','Turn tide · '+r.left+' left'));
  const tide=r.index?times[Number(r.high)]+' water next':'Move right · Avoid rocks';
  return {...common,title:['Steer the ferry','Read the arches','Follow the lanterns'][r.index],body:'Hull '+r.hull+'/'+r.max+' · Cargo '+r.cargo.length+'/'+r.capacity+' · Letters '+r.mail.length+'\n'+tide+' · '+(r.col+1)+'/6',quote:r.message||reach.line,hint,actions};
}
export const riverX=col=>33+col*53;
export const riverY=row=>49+row*43;
export function riverAct(s,id){
  const r=s.river;
  if(id==='brief'){s.page='brief';return}
  if(id==='row'){s.page='river';return}
  if(id==='review'||id==='reach'){s.page=id;return}
  if(id==='next'){
    if(r.index===2){s.page='arrival';return}
    r.index++;r.col=0;r.high=false;r.left=r.trims;r.trail=[r.row];r.message='';s.page='river';return;
  }
  if(id==='eddy'){
    r.high=!r.high;r.left--;
    r.message='Orin backs the oars. The red crosses shift with the tide.';return;
  }
  if(s.page==='load'){
    if(id==='leave')r.message='The next ferry will see the bundle at its mooring.';
    else{
      r.cargo[r.cargo.indexOf(id.slice(5))]=r.pending;
      r.message=bundles[r.pending][1];
    }
    r.pending='';
    s.page=r.col===6?'reach':'river';
    return;
  }
  const next=Number(id.slice(-1)),k=tile(r,next),danger=hazard(k,r.high);
  r.col++;r.crossings++;r.row=next;r.trail.push(next);
  r.high=!r.high;
  r.message='';
  if(danger){
    if(r.shield){r.message='Pipkin shoves the bow clear with his big claw. He heads back to the quay.';r.shield=false}
    else if(r.flare){r.message='The far beacon flashes. Orin slips sideways just in time. The mist closes in.';r.flare=false}
    else{
      r.hull--;r.message='Wood splinters. One hull lost. Find a green repair buoy or choose clear water.';
      if(!r.hull){
        const loss=r.cargo.pop();
        r.message='Orin patches the skiff using '+(loss?'the '+bundleName(loss).toLowerCase():'a piece of sail')+'. The hull is sound again.';
        r.hull=r.max;r.repairs++;
      }
    }
  }else if(k==='R'){
    r.hull=r.max;r.message='A repair kit hangs from the buoy. Orin checks every seam.';
  }else if(k==='P'){
    if(!r.mail.includes(r.index))r.mail.push(r.index);
    r.message=['“Lysa, the spring still turns.” There’s a half compass drawn at the bottom.','“Half a compass in your desk.” Nia tucks the damp paper inside her chart.','“Two letters open the drawer.” A tiny brass tooth fits into the wax seal.'][r.index];
  }else if(bundles[k]){
    if(r.cargo.includes(k))r.message='You already have '+bundleName(k).toLowerCase()+'. You mark the spare on Nia’s chart.';
    else if(r.cargo.length>=r.capacity){r.pending=k;s.page='load';return}
    else {r.cargo.push(k);r.message=bundles[k][1]}
  }else if(k!=='.')r.message=k==='A'?'Nia ducks under the bridge. Water glitters on the keystone.':'The keel clears the sandbar by a finger.';
  else if(r.index>0)r.message=r.index===2?'A low wave rocks the skiff. The next tide will shift the red crosses.':'High water closes arches. Low water uncovers shoals. Turn the tide in an eddy if you need to.';
  if(r.col===6)s.page='reach';
}
