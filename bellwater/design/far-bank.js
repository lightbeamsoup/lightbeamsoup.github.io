// Shared by Connection and its stand-alone trial. Previews, captains,
// practice and live orders ask the same resolver, including on the last hit.
const issue={
  standard:{
    coat:['Watch coat','+2 platform integrity, including the maximum.'],
    rig:['Rigger’s tools','+2 relay integrity, including the maximum.'],
    bag:['Survey satchel','+15 points to scout odds (95% cap). See both attacks one turn ahead.'],
    none:['No standard','Base integrity and normal scouting.']
  },
  pattern:{
    dial:['Pressure dials','First signal lights two lamps instead of one.'],
    tow:['Tow rings','First crossing carries one extra traveler.'],
    dress:['Woven dressings','Mend restores one more to each post.'],
    pins:['Spark pins','+1 damage to Arc and Discharge.'],
    none:['No pattern','Use the standard crew abilities.']
  },
  signature:{
    hook:['Orin · Tidehook','River wall also pulls one traveler to safety.'],
    reed:['Mara · Dawn Reed','+2 Arc damage. Arc still needs a turn to cool.'],
    lining:['Tess · Copper lining','Absorb up to 3 from the first unblocked echo hit.'],
    lamp:['Pip · Last Lantern','Start with the drum marked. A second mark adds nothing.'],
    none:['No signature','Leave the demonstration relic at home.']
  },
  ally:{
    sella:['Sella · Tide League','Pilots ferry two travelers immediately.'],
    iven:['Iven · Larkspur','Answer by cable. Light one lamp and block this echo attack.'],
    brin:['Brin · Ironfall','Fit a brake collar. Mark the drum and stop this guardian attack.'],
    osa:['Osa · Orchard Keepers','A warning graft gives both posts 3 cover this turn.'],
    none:['No ally','Rely on the four guild members alone.']
  }
};
const defaultKit={standard:'coat',pattern:'dial',signature:'hook',ally:'sella',storm:false};
const sites={
  drum:{name:'Lower arch',who:'Mara',odds:80,lead:'A cable jerks against the stone. The lanterns on the platform flicker in time.',
    scene:'Two drums turn under the arch. Mara holds her sleeve between them. Only one tugs the thread toward the lift. A bronze shoe lies loose against the rim.',
    choices:[['mark','Trace the live drum','Pip can skip Mark. Arc hits harder and Tess can reverse the drum with one lamp.'],
      ['shoe','Wedge the bronze shoe','Stop the first guardian attack. The drum remains unmarked.']]},
  ford:{name:'White ford',who:'Orin',odds:75,lead:'A white stripe breaks the water. Orin can hear someone knocking under the dock.',
    scene:'Under the ripples the stripe turns into a flight of steps. A porter is holding a skiff against the current. There’s time to clear one passage.',
    choices:[['steps','Unchain the stair','Carry two people per crossing from the start. Normally the third lamp opens it.'],
      ['porter','Tow the skiff home','One of the six is safe. The porter knows the keeper’s name. Pip can use it once to light a lamp and stop an echo hit.']]},
  cabin:{name:'Signal cabin',who:'Pip',odds:70,lead:'Behind cracked blue glass, a single brass needle keeps pointing toward the river.',
    scene:'Pip finds two wires wound around a child’s slate. One accepts the missing pulse. The other hums with the same high voice as the echo.',
    choices:[['light','Send the first pulse','Start with one lamp lit. The ringing wire can draw the keeper back.'],
      ['ground','Earth the humming wire','Drain 4 of the echo’s 8 strength before it attacks.']]}
};
const labels=Object.fromEntries(Object.values(sites).flatMap(site=>site.choices.map(c=>[c[0],c[1]])));
function odds(kit,id){return Math.min(95,sites[id].odds+(kit.standard==='bag'?15:0))}
function scout(kit,id,seed){
  const roll=1+((seed*37+{drum:27,ford:69,cabin:8}[id])%100);
  return {roll,chance:odds(kit,id),hit:roll<=odds(kit,id)};
}
// The trial borrows one item. A town supplies one signature per founder.
const equipped=(kit,id)=>kit.signature===id||!!kit.signatures?.includes(id);
function deploy(kit,finds=[],daylight=2){
  const has=id=>finds.includes(id);
  const maxL=10+2*Number(kit.standard==='coat')+Number(!!kit.coverL),
    maxR=9+2*Number(kit.standard==='rig')+Number(!!kit.coverR);
  return {kit:{...kit},finds:[...finds],turn:1,maxL,maxR,L:maxL,R:maxR,hp:12,echo:has('ground')?4:8,
    saved:Number(has('porter')),link:Number(has('light')),stairs:has('steps'),marked:has('mark')||equipped(kit,'lamp'),
    cuffs:kit.pattern==='cuffs',name:has('porter'),shoe:has('shoe'),cover:daylight,lining:equipped(kit,'lining'),dials:kit.pattern==='dial',
    rings:kit.pattern==='tow',call:kit.ally!=='none',cut:false,reversed:false,lastL:'',lastR:'',end:''};
}
function incoming(s,next=0){
  const i=(s.turn-1+next)%6;
  const extra=2*Number(!!s.kit.storm)+Math.floor((s.turn-1+next)/6);
  const live=s.hp&&(!s.shoe||next),swing=live&&s.kit.combatRules===2;
  const pull=!!swing&&i%3===0,slam=!!swing&&i%3===2;
  return {left:live?[2,4,3,5,2,4][i]+extra+(slam?3:0):0,right:s.echo?[3,2,4,2,4,3][i]+extra:0,
    surge:!!s.echo&&i%3===1,pull,slam,snag:pull&&snagged(s)};
}
// The relay resolves first. Lighting the last lamp, stopping the drum or
// covering the platform can all free a crossing before Orin starts to pull.
const snagged=s=>!s.stairs&&!s.rings&&!equipped(s.kit,'anchor');
function strength(s){
  const spark=4+Number(s.kit.pattern==='pins');
  return {spark,arc:spark+2*Number(equipped(s.kit,'reed')),heal:2+Number(s.kit.pattern==='dress')+Number(equipped(s.kit,'charm'))};
}
function orders(s,side){
  const {arc,spark,heal}=strength(s),list=[];
  const add=(id,hero,title,detail,why='')=>list.push({id,hero,title,detail,why});
  if(side==='L'){
    const hit=incoming(s);
    if(s.saved<6){
      add('move','Orin','Cross',hit.snag?'Winch pull · use Split ward or open the stair.':
        Math.min(6-s.saved,1+Number(s.stairs)+Number(s.rings))+' to safety'+(s.rings?' · Tow rings':'')+
        (s.stairs?' · stair':hit.pull&&equipped(s.kit,'anchor')?' · Dock ring':''));
    }
    if(s.hp){
      add('arc','Mara','Arc',(arc+2*Number(s.marked))+' hit'+(s.marked?' · marked':'')+(hit.slam?' · soften Slam by 3':'')+' · cools',s.lastL==='arc'?'Cooling for this turn':'');
      add('guard','Orin','River wall','Block 5 · hit 2'+(equipped(s.kit,'hook')&&s.saved<6?' · save 1':''),s.lastL==='guard'?'Cooling for this turn':'');
    }
    if(s.L<s.maxL||s.R<s.maxR)add('heal','Mara','Mend','+'+heal+' both · cools',s.lastL==='heal'?'Cooling for this turn':'');
    if(s.hp)add('cut','Mara','Cut cable','Stop guardian · lose lift');
    if(s.saved===6)add('cover','Orin','Take the line','Relay blocks 3');
  }else{
    if(s.link<3)add('wire','Pip','Signal','+'+Math.min(3-s.link,s.dials?2:1)+' lamp'+(s.dials&&s.link<2?'s · dials':'')+' · 3 opens stair');
    if(s.name&&s.link<3)add('name','Pip','Call “Eira”','+1 lamp · stop echo hit');
    if(s.echo)add('spark','Tess','Discharge',spark+' to echo · block 2');
    if(s.hp&&!s.marked)add('mark','Pip','Mark drum','Arc +2 now · block 2');
    if(s.hp)add('reverse','Tess','Reverse','−1 lamp · stop guardian',!s.marked?'Mark the drum first':!s.link?'Light a lamp first':'');
    if(s.echo||s.hp)add('ward','Tess','Split ward','Both block 3 · cools',s.lastR==='ward'?'Cooling for this turn':'');
    if(!s.echo&&s.hp&&s.link===3)add('lure','Pip','Draw its eye','Platform blocks 2');
    if(!s.echo&&!s.hp)add('guide','Pip','Guide from above','Cross carries +1');
  }
  return list;
}
function available(s,side){return orders(s,side).filter(o=>!o.why).map(o=>o.id)}
function canCall(s){
  if(!s.call)return false;
  const a=s.kit.ally;
  return a==='sella'?s.saved<6:a==='iven'?s.link<3||!!s.echo:a==='brin'?!!s.hp:!!(s.echo||s.hp);
}
function resolve(s,left,right,call=false){
  if(s.end||!pairOK(left,right)||!available(s,'L').includes(left)||!available(s,'R').includes(right)||call&&!canCall(s))throw Error('Unavailable order');
  const t={...s},ally=call?s.kit.ally:'',log=[],{arc,spark,heal}=strength(s);
  let wardL=0,wardR=0;
  if(call){
    t.call=false;
    log.push(issue.ally[ally][0].split(' · ')[0]+' answered');
    if(ally==='sella')t.saved+=2;
    if(ally==='iven'){t.link++;wardR+=99}
    if(ally==='brin'){t.marked=true;wardL+=99}
    if(ally==='osa'){wardL+=3;wardR+=3}
  }
  // Resolve signals before crossings. A fresh mark counts for Arc this turn.
  if(right==='mark'){t.marked=true;wardR+=2}
  if(right==='spark'){t.echo=Math.max(0,t.echo-spark);wardR+=2}
  if(right==='wire'){t.link+=t.dials?2:1;t.dials=false}
  if(right==='name'){t.name=false;t.link++;wardR+=99;log.push('“Eira!” The keeper answers Pip')}
  if(right==='reverse'){t.hp=0;t.reversed=true;t.link--;log.push('Drum reversed · lift intact')}
  if(right==='ward'){wardL+=3;wardR+=3}
  if(right==='lure')wardL+=2;
  t.link=Math.min(3,t.link);
  const threat=incoming(s);
  // A surge shunts only a new unshielded signal. Discharge or the next
  // quiet turn always gives a way through, even without any items.
  if(right==='wire'&&threat.surge&&!wardR&&left!=='cover'&&!s.lining&&!s.cover){
    if(t.cuffs){t.cuffs=false;log.push('Cuffs saved the signal')}
    else{t.link=s.link;t.dials=s.dials;log.push('Surge jammed the signal')}
  }
  if(t.link===3){
    t.stairs=true;
    if(t.echo){log.push('Three lamps quieted the echo');t.echo=0}
  }
  if(t.stairs&&!s.stairs)log.push('Maintenance stair opened');
  const caught=left==='move'&&threat.snag&&!!t.hp&&!wardL&&!t.stairs;
  if(left==='move'){
    if(caught)log.push('Winch held the crossing');
    else t.saved+=1+Number(t.stairs)+Number(t.rings)+Number(right==='guide');
    t.rings=false;
  }
  if(left==='guard'){
    wardL+=5;t.hp=Math.max(0,t.hp-2);
    if(equipped(t.kit,'hook'))t.saved++;
  }
  if(left==='arc'){
    t.hp=Math.max(0,t.hp-arc-2*Number(t.marked));
    if(t.hp&&threat.slam){wardL+=3;log.push('Arc softened the slam by 3')}
  }
  if(left==='heal'){t.L=Math.min(t.maxL,t.L+heal);t.R=Math.min(t.maxR,t.R+heal)}
  if(left==='cover')wardR+=3;
  if(left==='cut'){t.hp=0;t.cut=true;log.push('Lift severed · return on foot')}
  t.saved=Math.min(6,t.saved);
  if(!t.hp&&s.hp&&!t.reversed&&!t.cut)log.push('Guardian stalled · lift intact');
  let l=t.hp?Math.max(0,threat.left-wardL):0,r=t.echo?Math.max(0,threat.right-wardR):0;
  t.shoe=false;
  if(t.lining&&r){r=Math.max(0,r-3);t.lining=false;log.push('Lining absorbed the shock')}
  const relayBraced=t.cover&&right==='wire'&&threat.surge&&!wardR&&!s.lining;
  if(relayBraced){
    t.cover--;r=Math.max(0,r-2);log.push('Brace shielded the signal');
  }
  // One brace per hit. An exposed surge consumes the relay brace above.
  for(const side of (l>=r?['L','R']:['R','L'])){
    if(!t.cover)break;
    if(side==='L'&&l)l=Math.max(0,l-2);
    else if(side==='R'&&r&&!relayBraced)r=Math.max(0,r-2);
    else continue;
    t.cover--;log.push('Brace absorbed a hit');
  }
  t.L=Math.max(0,t.L-l);t.R=Math.max(0,t.R-r);
  t.lastL=left;t.lastR=right;t.turn++;
  if(!t.L||!t.R)t.end='retreat';
  else if(t.saved===6&&t.link===3&&t.hp===0)t.end='count';
  if(t.saved>s.saved)log.push('+'+(t.saved-s.saved)+' safe');
  if(t.link!==s.link)log.push(t.link+'/3 lamps');
  if(s.hp>t.hp&&!t.cut&&!t.reversed)log.push('Guardian −'+(s.hp-t.hp));
  if(s.echo>t.echo&&t.link<3)log.push('Echo −'+(s.echo-t.echo));
  if(l||r)log.push('Hits taken '+l+' / '+r);
  return {after:t,log,l,r,caught};
}
function pairOK(l,r){
  return !(r==='reverse'&&(l==='arc'||l==='cut'));
}
// The captain sees only visible intent and this turn's results. It never
// cuts the lift, commits an ally, or chooses the keeper's fate.
function plan(s,{left='',right='',call=false,style='rescue'}={}){
  const lefts=left?[left]:available(s,'L').filter(id=>id!=='cut');
  const rights=right?[right]:available(s,'R');
  let best;
  for(const a of lefts)for(const b of rights){
    if(!pairOK(a,b))continue;
    const p=resolve(s,a,b,call),t=p.after;
    const pace=style==='rescue',safety=pace?0.69:1.25;
    const cells=Number(!t.hp)*3+Number(!t.echo)*1.8;
    const progress=(t.saved-s.saved)*(pace?4:2.7)+(t.link-s.link)*3.1+
      (s.hp-t.hp)*0.72+(s.echo-t.echo)*0.44+Number(t.marked&&!s.marked)*2;
    const cost=(p.l+p.r)*safety+Math.max(0,4-t.L)*1.75+Math.max(0,4-t.R)*1.75;
    const score=t.end==='retreat'?-1000+t.L+t.R:progress+cells-cost+(t.end==='count'?100:0);
    if(!best||score>best.score)best={left:a,right:b,score,...p};
  }
  return best;
}
function receipt(s,ending){
  if(s.end!=='count'||!['release','watch'].includes(ending))throw Error('Await a safe count');
  return {title:ending==='release'?'The last shift':'A light left burning',
    story:(s.finds.includes('porter')&&!s.name?'“Pip,” says Eira, trying his name in return. ':'')+
      (ending==='release'?'“Six,” Orin calls. Six voices answer. The keeper loosens its hands for the first time in a hundred winters. A seventh voice whispers, “Home.”':
      'Pip isolates the drum. The keeper answers the evening bell and a local crew takes the watch. On the first clear morning a pupil brings it a book.'),
    legacy:ending==='release'?'The keeper comes to the quay. A courier carries future warnings until the chapter learns this circuit.':
      'The tower remains staffed. A lookout can warn the next flight, but one local watch stays here.',
    route:s.cut?'Cable cut · hill trail until the lift is repaired.':s.reversed?'Drum reversed · lift ready for the return.':'Guardian stalled · inspect the brake before the lift reopens.'};
}
export {issue,defaultKit,sites,labels,odds,scout,deploy,incoming,strength,orders,available,canCall,resolve,pairOK,plan,receipt};
