const el=id=>document.getElementById(id),game=el('game'),modal=el('modal');
const btn=(id,text,cls='',attrs='')=>'<button type="button" data-do="'+id+'" class="'+cls+'" '+attrs+'>'+text+'</button>';
const small=(id,text)=>btn(id,text,'small ghost');
const pressed=v=>'aria-pressed="'+!!v+'"';
const disabled=v=>v?'disabled':'';
const opt=(k,name,selected)=>'<option value="'+k+'"'+(selected===k?' selected':'')+'>'+name+'</option>';
const pick=(id,name,options,value)=>'<select id="'+id+'" aria-label="'+name+'">'+Object.entries(options).map(([k,n])=>opt(k,n,value)).join('')+'</select>';
const canvas=(id,w,h,alt)=>'<canvas id="'+id+'" width="'+w+'" height="'+h+'" role="img" aria-label="'+alt+'"></canvas>';
const bothArt=()=>'<div class="sideart">'+canvas('platform',288,108,'Mara and Orin on the lift platform')+canvas('relay',288,108,'Pip and Tess at the signal post')+'</div>';
const describeOrder=(s,side,id)=>orders(s,side).find(x=>x.id===id)?.title||'Choose';
const kitNames={standard:'Crew standard',pattern:'Shared pattern',signature:'Signature on loan',ally:'Regional ally'};
const modes={lead:'You lead',rescue:'Captain · Rescue',guard:'Captain · Protect'};
const postNames={L:'Platform',R:'Relay'};
let page='explore',kit={...defaultKit},seed=1,visits=[],spot='',note='',fight,fx,record=[],history=[],batch=null;
let captain={L:'lead',R:'lead'},draft={L:'',R:'',call:false},brief='',signed=null;
let timer=0,arrow=0;
const daylight=()=>2-visits.length;
const finds=()=>visits.map(v=>v.find).filter(Boolean);
const camp=()=>deploy(kit,finds(),daylight());
const scouting=()=>visits.map(v=>sites[v.id].name+' · '+(labels[v.find]||'Scout missed')).join(' / ')||'Direct approach';
const itemName=(key,kit)=>issue[key][kit[key]][0];
const shorten=n=>n.split(' · ')[0];
function notice(text){el('live').textContent=text}
function dialog(title,content){
  modal.innerHTML='<div class="bar"><h2 id="modalTitle">'+title+'</h2>'+small('close','Close ×')+'</div><div class="pad stack">'+content+'</div>';
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
modal.addEventListener('close',()=>{if(!modal.open){modal.replaceChildren();spot='';paint()}});
modal.onclick=e=>{if(e.target===modal){
  const b=modal.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();
}};
function top(title,tag,text){
  return '<div class="bar intro"><div class="stretch"><span class="kicker">'+tag+'</span><h1>'+title+'</h1><p>'+text+'</p></div></div>';
}
function mapArt(){
  const places=[[25,56],[51,78],[77,32]];
  return '<div class="scene">'+canvas('approach',480,136,'Cable drum, skiff and signal house below the Old viaduct')+
    Object.entries(sites).map(([id,site],i)=>{
      const visited=visits.some(v=>v.id===id);
      return btn('site-'+id,(visited?'✓ ':i+1+' · ')+site.name,visited?'explored':'',
        'aria-label="'+site.name+'" data-num="'+(i+1)+'" style="left:'+places[i][0]+'%;top:'+places[i][1]+'%"');
    }).join('')+'</div>';
}
function explore(){
  const cards=Object.entries(sites).map(([id,site],i)=>{
    const visit=visits.find(v=>v.id===id);
    return btn('site-'+id,'<span class="label">'+(visit?(visit.find?'✓ Found':'Scout missed'):(daylight()?'Approach '+(i+1):'Passed by'))+'</span><b>'+site.name+'</b><small>'+
      (visit?.find?site.choices.find(x=>x[0]===visit.find)[2]:site.lead)+'</small>','sitecard');
  }).join('');
  return '<article class="board">'+top('The reply from the far bank','The Old viaduct &nbsp; / &nbsp; Field expedition',
    'Six travelers are trapped above the river. A bronze guardian is winding the lift cable tight. Across the gorge, a voice keeps calling for help.')+
    mapArt()+'<div class="pad stack"><div class="spread"><h2>'+(daylight()?'Where will you stop?':'The last light fades')+'</h2>'+
    '<span class="gold">'+daylight()+' of 2 daylight left</span></div>'+
    '<p>Inspect up to two sites or leave early. Each unused daylight blocks up to 2 damage from a hit at either post.</p>'+
    '<div class="three">'+cards+'</div>'+
    (note?'<div class="summary"><p class="mint">'+note+'</p></div>':'')+
    '</div><div class="nav"><div class="row">'+small('gear','Kit & ally')+(visits.length?small('undoVisit','Undo stop'):small('drill','Captain’s trial'))+'</div>'+
    btn('ready',daylight()===2?'Go straight to briefing →':'Brief the crews →','primary')+'</div></article>';
}
function inspect(id,inside=false){
  spot=id;
  const site=sites[id],previous=visits.find(v=>v.id===id);
  const tag='<span class="kicker">'+site.who+' · '+daylight()+' daylight left</span>';
  const choiceButtons=site.choices.map(([key,title,detail])=>btn('find-'+key,'<b>'+title+'</b><small>'+detail+
    (key==='mark'&&kit.signature==='lamp'?' Already covered by the Last Lantern.':'')+'</small>','sitecard')).join('');
  let body='';
  if(previous&&!inside){
    body='<p class="serif">'+(previous.find?site.scene:'The scout lost the trail. You can retrace this stop yourself.')+'</p><p>'+previous.line+'</p>'+
      (previous.find?'<p>'+site.choices.find(x=>x[0]===previous.find)[2]+'</p>':btn('retrySite','Take over this stop · no extra daylight','primary'));
  }else if(!daylight()&&!inside){
    body='<p>'+site.lead+'</p><p>Both stops have been used. Undo a stop to change the route.</p>'+btn('undoVisit','Undo last stop');
  }else if(!inside){
    const target=site.choices[0];
    body='<p class="serif">'+site.lead+'</p><p>A stop uses one daylight. Lead to inspect both discoveries and choose one, or send '+site.who+' for a quick attempt at the first.</p>'+
      btn('enter','Lead the search · choose your find','primary')+
      btn('scout','Send '+site.who+' · '+odds(kit,id)+'%<small>'+target[1]+'. A miss leaves a manual search. The roll stays fixed for this route.</small>')+
      '<p class="note">Survey satchel adds up to 15 points. Current standard · '+itemName('standard',kit)+'.</p>'+small('gear','Review gear first');
  }else{
    body='<p class="serif">'+site.scene+'</p><p>Choose one action before you move on.</p>'+choiceButtons;
  }
  dialog(site.name,tag+body);
  paint();
}
function stop(id,find,delegated=false){
  const site=sites[id],roll=scout(kit,id,seed);
  const line=(delegated?site.who+' rolled '+roll.roll+' against '+roll.chance+'%. ':'')+(find?labels[find]+'.':'Missed. Reopen '+site.name+' to lead the search.');
  visits.push({id,find,line});note=line;spot='';modal.close();render();notice(line);
}
function loadout(){
  return '<div class="gear">'+Object.entries(issue).map(([key,set])=>{
    const entries=Object.fromEntries(Object.entries(set).map(([k,v])=>[k,v[0]]));
    const overlap=key==='signature'&&kit.signature==='lamp'&&finds().includes('mark');
    return '<label><span class="label">'+kitNames[key]+'</span>'+pick('kit-'+key,kitNames[key],entries,kit[key])+
      '<small'+(overlap?' class="warn"':'')+'>'+(overlap?'Already marked at the arch. Choose another relic.':set[kit[key]][1])+'</small></label>';
  }).join('')+'</div>';
}
function packDialog(){
  dialog('Expedition kit','<p>Each item replaces the selection in its slot. One borrowed signature for this trial. Change it freely before battle.</p>'+
    '<div class="pack">'+loadout()+'</div><p class="gold">'+(brief||'Changing a tool keeps earlier scouting results.')+'</p>'+btn('close','Keep this kit','primary'));
}
function drill(){
  dialog('Captain’s trial','<p class="serif">“If the platform is clear, why can’t we ring the all-clear?” asks Pip. “Try listening to the other bank,” says Tess.</p>'+
    '<p>Start in a hard storm with one stop at the lower arch. The crew marks the drum and uses the remaining daylight to brace the posts. Bring a Watch coat, Pressure dials, Tidehook and Iven.</p>'+
    '<p>Leave both captains on Rescue and choose <strong>Run to safety</strong>. They pause before a retreat. See what one call to Iven changes, or take over earlier. For a second run, keep the same kit and switch both to Protect.</p>'+
    btn('startDrill','Load this briefing →','primary')+small('close','Back to the map'));
}
function startLine(s){
  return 'Platform '+s.maxL+' · Relay '+s.maxR+' · '+s.saved+'/6 safe · '+s.link+'/3 lamps · '+s.cover+(s.cover===1?' brace':' braces')+(s.marked?' · Drum marked':'')+(s.shoe?' · First strike stopped':'')+(s.stairs?' · Stair open':'')+(s.echo===4?' · Echo weakened':'')+(s.name?' · Pip can call Eira once':'');
}
function ready(){
  const s=camp();
  return '<div class="board">'+top('Take your posts','Expedition briefing',
    'Get six travelers across, light all three lamps and stop the guardian. Keep both posts above zero. Each side gives one order per turn.')+
    bothArt()+'<div class="pad stack">'+
    '<div class="spread"><h2>Who’s coming?</h2>'+small('bare','Try without gear or allies')+'</div>'+loadout()+
    '<div class="well stack"><strong class="gold">'+startLine(s)+'</strong><p>'+scouting()+'</p>'+
    (brief?'<p class="note mint">'+brief+'</p>':'')+'</div>'+
    '<div class="pair">'+['L','R'].map(side=>'<label class="spread"><b>'+postNames[side]+'</b>'+pick('cap'+side,postNames[side],modes,captain[side])+'</label>').join('')+'</div>'+
    '<div class="spread">'+btn('weather',kit.storm?'Hard storm · +2 to hostile hits':'Standard storm · change difficulty','ghost small',pressed(kit.storm))+
    '<small>Swap captains or take over between turns.</small></div></div>'+
    '<div class="nav">'+btn('map','← Change approach','ghost')+btn('fight','Start rescue →','primary')+'</div></div>';
}
function propose(){
  const L=captain.L==='lead',R=captain.R==='lead';
  const left=L?draft.L:'',right=R?draft.R:'';
  if(L&&R&&(!left||!right))return {left,right};
  if(!pairOK(left,right))return {left,right};
  const p=plan(fight,{left,right,call:draft.call,style:(L?captain.R:captain.L)});
  // When the two captains disagree the platform captain commits first.
  const q=!L&&!R&&captain.L!==captain.R?plan(fight,{left:p.left,style:captain.R,call:draft.call}):p;
  if(L&&!left)return {left,right:q.right};
  if(R&&!right)return {left:q.left,right};
  return q;
}
function meter(label,value,max,enemy=false){
  return '<div class="meter '+(enemy?'vital':'')+'"><div class="spread"><span>'+label+'</span><span>'+value+'/'+max+'</span></div><div class="track"><div style="width:'+100*value/max+'%"></div></div></div>';
}
function front(side,p){
  const s=fight,L=side==='L',here=L?'left':'right',name=postNames[side],chosen=p[here],lead=captain[side]==='lead';
  const selected=describeOrder(s,side,chosen),foe=L?'Guardian':'Echo';
  const hit=incoming(s)[here],next=incoming(s,1)[here],surge=!L&&incoming(s).surge;
  const hp=L?s.hp:s.echo;
  const description=hit?(L?['Chain lash','Crushing blow','Cable sweep'][(s.turn-1)%3]:surge?'Surge · jams Signal':'Echo shock')+' · '+hit+' damage':hp?'Wedged · no attack':'Threat stopped';
  const actions=orders(s,side).map(o=>{
    const id=o.id;
    let hint=o.why||o.detail;
    if(id==='wire'&&surge&&!s.cover&&!s.lining&&!(draft.call&&['iven','osa'].includes(kit.ally))&&p.left!=='cover')hint='Jammed · shield or wait';
    if(id==='arc'&&!s.marked&&p.after?.marked&&!o.why)hint=(strength(s).arc+2)+' hit · new mark';
    if(id==='move'&&chosen===id&&p.after)hint='+'+(p.after.saved-s.saved)+' safe together';
    return btn('order-'+side+'-'+id,'<i>'+o.hero+'</i><b>'+o.title+'</b><small>'+hint+'</small>',id==='cut'?'cut':'',pressed(id===chosen)+' '+disabled(o.why));
  }).join('');
  const cause=lead?'':captain[side]==='guard'?'Minimize damage while advancing.':'Favor evacuation and lamps.';
  return '<section class="front"><div class="frontHead"><h2>'+name+'</h2>'+pick('cap'+side,name+' command',modes,captain[side])+'</div>'+
    canvas(L?'platform':'relay',288,108,L?'Mara and Orin guarding six travelers':'Tess and Pip fighting the echo')+
    '<div class="meterRow">'+meter('Integrity',s[side],L?s.maxL:s.maxR)+meter(foe,hp,L?12:8,true)+'</div>'+
    '<div class="threat '+(!hit?'safe':'')+'">'+description+(s.kit.standard==='bag'&&hp?' · next '+next+(!L&&incoming(s,1).surge?' surge':''):'')+'</div>'+
    (lead?'<div class="moves">'+actions+'</div>':'<div class="pad stack"><h3>Captain · '+selected+'</h3><p>'+orders(s,side).find(o=>o.id===chosen)?.detail+'</p><small>'+cause+' Rechecks your other order.</small>'+btn('take-'+side,'Take over '+name.toLowerCase(),'ghost small')+'</div>')+'</section>';
}
function callImpact(t,base){
  return [['saved','safe'],['link','lamp'],['L','platform'],['R','relay'],['cover','brace'],['lining','lining']].map(([k,label])=>{
    const delta=t[k]-base[k];
    return delta?(delta>0?'+':'')+delta+' '+label+(Math.abs(delta)>1&&['link','cover'].includes(k)?'s':''):'';
  }).concat(t.marked&&!base.marked?'Drum marked':'',t.hp<base.hp?'Guardian −'+(base.hp-t.hp):'',
    t.echo<base.echo?'Echo silenced':'',t.stairs&&!base.stairs?'Stair open':'').filter(Boolean).join(' · ');
}
function fightView(){
  const s=fight,p=propose(),t=p.after;
  const human=captain.L==='lead'||captain.R==='lead';
  const urgent=t?.end==='retreat',risk=p.left==='cut';
  const benefit=draft.call&&t?resolve(s,p.left,p.right,false).after:null;
  const impact=benefit?callImpact(t,benefit):'',wasted=benefit&&!impact;
  const title=!pairOK(p.left,p.right)?'Reverse stops the guardian. Pick a different platform order.':
    !t?'Choose '+(!p.left&&!p.right?'one order at each post':!p.left?'a platform order':'a relay order')+'.':
    wasted?'Your ally adds nothing this turn. Cancel the call.':urgent?'Retreat ahead · '+(!t.L?'Platform':'Relay')+' will fall.':
    risk?'Cut cable · the return lift will be lost.':t.end?'Ready for the head count.':
    p.log.includes('Surge jammed the signal')?'Surge will jam Signal. Use a shield or change orders.':
    describeOrder(s,'L',p.left)+' + '+describeOrder(s,'R',p.right);
  const result=t?'Safe '+t.saved+'/6 · Lamps '+t.link+'/3 · Platform '+t.L+' · Relay '+t.R+' · Guardian '+t.hp+' · Echo '+t.echo:'Orders resolve together. You may change either before committing.';
  const ally=issue.ally[kit.ally],can=canCall(s);
  return '<div class="combat stack"><div class="spread"><div class="row"><span class="kicker">Turn '+s.turn+'</span><b class="mint">'+s.saved+'/6 safe</b><b class="gold">'+s.link+'/3 lamps</b><span class="tag">'+(s.hp?'Stop guardian':'✓ Guardian stopped')+'</span></div>'+
    '<div class="row">'+(s.cover?'<span class="tag">'+s.cover+(s.cover===1?' brace':' braces')+'</span>':'')+(s.marked&&s.hp?'<span class="tag">Drum marked</span>':'')+(s.stairs?'<span class="tag">Stair open</span>':'')+(kit.storm?'<span class="tag warn">Hard storm</span>':'')+'</div></div>'+
    '<div class="cols">'+front('L',p)+front('R',p)+'</div>'+
    '<div class="summary"><div class="stretch"><b class="gold">'+(kit.ally==='none'?'No ally':ally[0])+'</b> <small>'+(impact?'With this call · '+impact:s.call?(can?ally[1]:'No target left.'):kit.ally==='none'?'Four guild members on duty.':'Call used.')+'</small></div>'+
    (can?btn('call',draft.call?'✓ Calling · cancel':'Call once','small',pressed(draft.call)):'')+
    (human?small('assist','Suggest orders'):btn('run',batch?'Pause crew':draft.call?'Resolve call first':urgent?'Review retreat':'Run to safety','small ghost',disabled(!batch&&(draft.call||urgent))))+
    (human&&!s.hp&&!s.echo&&!draft.call?small('complete','Crew finish crossing'):'')+'</div>'+
    '<div class="nav forecast"><div class="stretch"><h3 class="'+(urgent||risk?'warn':'')+'">'+title+'</h3><p>'+result+'</p></div>'+
    btn('commit',urgent?'Confirm retreat':risk?'Cut & resolve':'Resolve turn →',risk||urgent?'danger':'primary',disabled(!t||wasted))+'</div>'+
    '<div class="spread"><p class="note stretch">'+(record.at(-1)?.summary||(s.name?'The porter calls after Pip. “Her name is Eira. Tell her the watch is over.”':s.marked?'“Found the drum,” says Mara. “Give Tess a lamp and we can reverse it.”':'Mara hears the cable tighten. “Wait for Pip’s mark.”'))+'</p>'+small('log','Log · '+record.length)+'</div></div>';
}
function recap(){
  const s=fight,failed=s.end==='retreat',title=failed?'Back to the siding':signed?signed.title:'Six voices, then a seventh';
  const past=history.at(-1);
  const line=failed?'The '+(!s.L?'platform':'relay')+' gave way. The safety net held. Everyone is back at the siding.':
    signed?signed.story:'Orin counts six travelers. The seventh voice belongs to the keeper in the drum. It has waited a century for someone to answer.';
  const actions=failed?'<div class="pair">'+btn('fight','Retry this approach','primary')+btn('ready','Change kit and crew')+'</div>':
    signed?'<div class="pair"><div class="box pad stack"><h3 class="gold">In the valley</h3><p>'+signed.legacy+'</p><p>'+signed.route+'</p></div>'+
    '<div class="box pad stack"><h3 class="gold">New route · under the arch</h3><p>The water has dropped. A brass threshold appears beneath the stair. It waits for you or a scout.</p><small>End of this expedition trial</small></div></div>':
    '<div class="pair">'+btn('finish-release','<b>Bring the keeper home</b><small>Release it from duty. The quay gains a resident. A courier carries warnings until the chapter learns the circuit.</small>','sitecard')+
      btn('finish-watch','<b>Keep a manual watch</b><small>Isolate the drum. A local watch stays here to send early warnings to the next flight.</small>','sitecard')+'</div>';
  const compare=past&&(signed||failed)?'<section class="box pad stack"><h3 class="gold">Compare the last two attempts</h3>'+history.map((h,i)=>'<div><strong>'+(i?'This run':'Previous')+' · '+h.title+'</strong><p>'+h.line+'</p><small>'+h.context+'</small></div>').join('')+'</section>':'';
  const counts=outcomeLine();
  return '<article class="board">'+top(title,failed?'Retreat':signed?'Field report':'Head count · your decision',line)+bothArt()+
    '<div class="pad stack"><strong class="mint">'+counts+'</strong>'+actions+
    (compare||'<p class="note">'+contextLine()+'</p>')+'</div><div class="nav"><div class="row">'+small('log','Review orders')+small('intel','Kit & rules')+'</div>'+
    (signed?'<div class="row">'+btn('ready','Replay with new kit','ghost')+btn('again','Try another approach','primary')+'</div>':failed?btn('again','Explore again','ghost'):'<small>Only you can sign the report.</small>')+'</div></article>';
}
function outcomeLine(){
  return record.length+' turns · '+fight.saved+'/6 safe · '+fight.link+'/3 lamps · Platform '+fight.L+'/'+fight.maxL+' · Relay '+fight.R+'/'+fight.maxR+' · '+
  (fight.cut?'Cable cut':fight.reversed?'Drum reversed':fight.hp?'Guardian active':'Guardian stalled');
}
function contextLine(){
  const calls=record.findIndex(r=>r.call);
  const counts=Object.entries({lead:'personal',rescue:'Rescue',guard:'Protect'}).map(([mode,label])=>{
    const n=record.reduce((sum,r)=>sum+r.crew.filter(x=>x===mode).length,0);
    return n?n+' '+label:'';
  }).filter(Boolean).join(', ');
  return scouting()+' · '+['standard','pattern','signature'].map(k=>itemName(k,kit)).join(' / ')+' · '+
    (calls<0?'No ally called':shorten(itemName('ally',kit))+' on turn '+(calls+1)+' ('+record[calls].impact+')')+' · Orders · '+counts+(kit.storm?' · Hard storm':'');
}
function remember(title){
  history.push({title,line:outcomeLine(),context:contextLine()});
  history=history.slice(-2);
}
function guide(){
  const s=fight;
  const bag=Object.keys(kitNames).map(k=>'<p><strong>'+itemName(k,kit)+'</strong> · '+issue[k][kit[k]][1]+'</p>').join('');
  dialog('Field guide','<h3 class="gold">Three objectives</h3><p>Get all six travelers across, light three lamps and stop the guardian. Keep both posts above zero. There is no timer. The storm hits harder every six turns.</p>'+
    '<h3>Pair your orders</h3><p>Mark + Arc hits harder immediately. Signaling the third lamp opens the stair before Cross, and silences the echo. An open stair stays open. The marked drum can be reversed with a lamp. Relight it afterward. A direct attack can stall the guardian. Cutting the cable stops it instantly but costs the ride home.</p>'+
    '<p><strong>Surge</strong> jams an exposed Signal every third turn starting on turn two. Protect it with a brace, Copper lining, Take the line, Iven or Osa. Discharge hits the echo and blocks 2. A stopped foe deals no damage. Blue-green bars belong to your crew.</p>'+
    '<p>Unused daylight gives a brace against each of the first hits, 2 damage apiece. Braces favor a Signal under surge, then the larger hit. Equipment and ally protection apply first. The call preview compares the same two orders with and without the ally.</p>'+
    '<h3>Delegation</h3><p>Choose a captain for either side. Rescue favors people and lamps. Protect values remaining integrity. Orders recalculate when you pick the other side. Two captains can run together. They never spend your one ally call, sever the cable or choose the ending on their own. If the forecast says retreat, try a call or take over. Confirming retreat returns you to the siding.</p>'+
    '<hr><h3 class="gold">Current kit</h3>'+bag+'<hr><p>'+scouting()+'</p>'+
    (s?'<p>'+startLine(camp())+' at departure.</p>':'')+btn('close','Return','primary'));
}
function showLog(){
  dialog('Order book',record.length?'<ol>'+record.map(r=>'<li><strong>'+r.orders+'</strong><p>'+r.summary+'</p><small>'+r.stats+'</small></li>').join('')+'</ol>':'<p>No orders yet. Choose one action per side.</p>');
}
function pause(){clearTimeout(timer);timer=0;batch=null}
function blank(){draft={L:'',R:'',call:false}}
function setPage(next){
  pause();spot='';brief='';note='';page=next;
  if(next==='fight'){fight=camp();fx=null;record=[];signed=null;blank()}
  if(next==='explore'||next==='ready'){fight=null;fx=null}
  render();window.scrollTo(0,0);
}
function resetSite(){visits=[];signed=null;setPage('explore')}
function applyTurn(auto=false){
  if(page!=='fight'||fight.end)return;
  const p=propose(),s=fight;
  if(!p.after||el('game').querySelector('[data-do="commit"]')?.disabled){pause();render();return}
  if(auto&&(p.after.end==='retreat'||draft.call||p.left==='cut')){pause();render();notice('Captain paused for your order.');return}
  const l=describeOrder(s,'L',p.left),r=describeOrder(s,'R',p.right);
  fight=p.after;
  const impact=draft.call?callImpact(fight,resolve(s,p.left,p.right).after):'';
  const summary=p.log.join(' · ')||'Both posts held.';
  const by=side=>captain[side]==='lead'?'':modes[captain[side]]+' · ';
  const orders=by('L')+l+' / '+by('R')+r;
  record.push({summary,orders,stats:'Platform '+fight.L+' · Relay '+fight.R+' · '+fight.saved+' safe · '+fight.link+' lamps',
    call:draft.call,impact,crew:[captain.L,captain.R]});
  fx={time:performance.now(),L:p.left,R:p.right,l:p.l,r:p.r};
  blank();
  if(fight.end){pause();page='end';if(fight.end==='retreat')remember('Retreat');window.scrollTo(0,0)}
  else if(auto&&batch&&record.length>=batch.stop)pause();
  render();notice(orders+'. '+summary);
  if(auto&&batch)timer=setTimeout(()=>applyTurn(true),960);
}
function render(){
  el('tools').innerHTML=(page==='fight'?small('replay','Restart'):page==='ready'?small('map','Explore'):page==='explore'?small('newTrail','New trail'):'')+small('intel',page==='fight'?'Kit & rules':'Guide');
  game.innerHTML=page==='explore'?explore():page==='ready'?ready():page==='fight'?fightView():recap();
  paint();
}
function paint(){
  const time=performance.now(),pulse=quiet?0:Math.floor(time/72)%120;
  if(page==='explore'){
    paintApproach(el('approach'),{spot,pulse,dark:daylight()===0});
    return;
  }
  const s=fight||camp(),phase=fx&&!quiet?Math.min(1,(time-fx.time)/530):1;
  const left=phase===1?'':phase>.55&&fx.l?'hit':({guard:'guard',heal:'guard',move:'move',arc:'arc',cut:'cut'}[fx.L]||'');
  const right=phase===1?'':phase>.55&&fx.r?'hit':({wire:'wire',name:'wire',reverse:'wire',mark:'wire',spark:'spark',ward:'guard'}[fx.R]||'');
  const info={...s,pulse,phase,done:s.end==='count'};
  paintPlatform(el('platform'),{...info,fx:left,guarded:left==='guard'||right==='guard'});
  paintRelay(el('relay'),{...info,fx:right,guarded:right==='guard'});
}
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate(time){
  if(!document.hidden&&time-arrow>66&&(!modal.open||page==='explore')){paint();arrow=time}
  requestAnimationFrame(animate);
}
function updateField(e){
  const {id,value}=e.target;
  if(id.startsWith('kit-')){
    const key=id.slice(4),was=kit[key];
    kit[key]=value;brief=(was==='none'?'':'Lose '+issue[key][was][0]+' · '+issue[key][was][1]+' ')+(value==='none'?issue[key][value][1]:'Gain '+issue[key][value][0]+' · '+issue[key][value][1]);
    if(modal.open)packDialog();
    render();
  }else if(id.startsWith('cap')){
    pause();const side=id.slice(-1);captain[side]=value;draft[side]='';render();
  }
  el(id)?.focus({preventScroll:true});
}
function click(e){
  const b=e.target.closest('[data-do]');
  if(!b||b.disabled)return;
  const id=b.dataset.do;
  if(batch){pause();render();if(id==='run')return}
  if(id==='close'){modal.close();return}
  if(id==='intel'){guide();return}
  if(id==='log'){showLog();return}
  if(id==='gear'){packDialog();return}
  if(id==='drill'){drill();return}
  if(id==='replay'||id==='newTrail'){
    const start=id==='replay';
    dialog(start?'Restart the rescue?':'Change the scouting roll?',
      '<p>'+(start?'Keep the discoveries and pick a new kit. This clears the current battle.':'This clears the two stops and gives your scouts a new roll. Replay uses the same rolls until you change the trail.')+'</p>'+
      btn(start?'ready':'reroll',start?'Restart at briefing':'Start a new trail','primary')+small('close','Cancel'));return;
  }
  if(id.startsWith('site-')){inspect(id.slice(5));return}
  if(id==='enter'){inspect(spot,true);return}
  if(id==='retrySite'){inspect(spot,true);return}
  if(id==='undoVisit'){visits.pop();note='';modal.close();render();return}
  if(id.startsWith('find-')){visits=visits.filter(v=>v.id!==spot);stop(spot,id.slice(5));return}
  if(id==='scout'){stop(spot,scout(kit,spot,seed).hit?sites[spot].choices[0][0]:null,true);return}
  if(modal.open)modal.close();
  if(id==='startDrill'){
    kit={...defaultKit,storm:true,ally:'iven'};captain={L:'rescue',R:'rescue'};
    visits=[{id:'drum',find:'mark',line:labels.mark+'.'}];setPage('ready');return;
  }
  if(id==='ready'||id==='fight'){setPage(id);return}
  if(id==='map'){setPage('explore');return}
  if(id==='again'||id==='reroll'){if(id==='reroll')seed++;resetSite();return}
  if(id==='bare'){
    kit={...kit,standard:'none',pattern:'none',signature:'none',ally:'none'};
    brief='No gear or allied call. All four heroes keep their core abilities.';render();return;
  }
  if(id==='weather'){kit.storm=!kit.storm;render();return}
  if(id.startsWith('finish-')){
    signed=receipt(fight,id.slice(7));remember(signed.title);
    render();window.scrollTo(0,0);return;
  }
  if(id==='commit'){
    if(propose().left==='cut'){
      dialog('Sever the lift cable?','<p>The guardian stops immediately. Everyone returns by the hill trail. You can still bring the keeper home.</p>'+
        btn('sever','Cut & resolve','danger')+small('close','Keep planning'));return;
    }
    applyTurn();return;
  }
  if(id==='sever'){applyTurn();return}
  if(id.startsWith('order-')){
    const [,side,key]=id.split('-');
    draft[side]=draft[side]===key?'':key;
  }
  if(id.startsWith('take-')){const side=id.slice(5);captain[side]='lead';draft[side]=''}
  if(id==='call')draft.call=!draft.call;
  if(id==='assist'){
    const p=plan(fight,{call:draft.call,style:captain.L==='guard'||captain.R==='guard'?'guard':'rescue'});
    if(captain.L==='lead')draft.L=p.left;
    if(captain.R==='lead')draft.R=p.right;
  }
  if(id==='complete'){
    captain={L:'rescue',R:'rescue'};blank();render();
  }
  if(id==='run'||id==='complete'){
    if(draft.call){notice('Resolve or cancel the ally call first.');return}
    batch={stop:record.length+16};applyTurn(true);return;
  }
  render();
  if(!e.detail)game.querySelector('[data-do="'+id+'"]')?.focus({preventScroll:true});
}
document.addEventListener('change',updateField);
document.addEventListener('click',click);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&batch){pause();render()}});
render();
if(!quiet)requestAnimationFrame(animate);
