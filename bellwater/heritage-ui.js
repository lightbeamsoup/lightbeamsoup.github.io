import {person,jobsText} from './company.js?v=55';
import {servicePlan,serviceTitle} from './service.js?v=55';
import {stories} from './service-stories.js?v=55';
import {discoveryPin} from './service-ui.js?v=57';
import {discoveries,openDiscovery,discoveryProgress} from './service-discoveries.js?v=55';
import {landmarks,districtName} from './districts.js?v=57';
import {shelf as sketchesByAge} from './sketchbook.js?v=55';
import {editions,completed,unlocked} from './festivals.js?v=55';
import {familyView} from './family.js?v=25';
import {paintFoundingHall,paintTrophy} from './hall-art.js?v=57';
import {traditions,honors,hallTradition} from './traditions.js?v=55';
import {roundHistory,callOptions,openCall,quarters} from './rounds.js?v=55';
import {ageNames,currentAge} from './campaign-age.js?v=55';
import {civicRule} from './civic-week.js?v=55';

// Read through the same receipts as the hall and the campaign. Do not use
// today's town to infer how an unrecorded Age I encounter played out.
export function riverPages(s){
  const r=s.age?.results||{},pages=[];
  const add=(title,line)=>pages.push({title,line});
  if(s.wheel)add('The first free morning',
    (s.wheel==='oak'?'The oak wheel freed Mara’s hands. A spoke hangs above the fire.':
      'Mara patched the wheel. Its iron brace hangs above the fire.')+
    (r.mill?.memory==='fishing'?' Nia let the silver fish go.':r.mill?.memory==='compass'?' Nia kept the compass.':''));
  if(s.ending)add('The Drowned Belfry',s.ending==='keeper'?
    'You brought Pipkin home. The little stool beside the stove is his now.':
    'You left the keeper free at the tower. A brass lantern shines on the sill.');
  if(s.machine)add('The first drive',s.machine==='saw'?
    'Tess fitted the saw. Look for a saw tooth by the kit rack.':
    'Tess fitted the winch. Its first hook hangs by the kit rack.');
  if(s.landing)add('The landing',(s.landing==='mill'?'Ore boats came to the mill.':'The quay reopened to ore boats.')+
    (Number.isInteger(r.order?.favors)?' Extra orders filled · '+r.order.favors+'/3. That shipment has sailed.':''));
  if(r.reedbank?.summary)add('The Reedbank ferry',r.reedbank.summary);
  if(r.forge?.summary)add('Fen at the forge',r.forge.summary);
  if(r.survey?.summary)add('Beyond the river',r.survey.summary);
  if(s.tunnel||s.sign)add('Beneath the hill',s.sign?'The guild read the station sign. It counts toward The open atlas.':'The guild found the old tunnel.');
  if(r.signal?.lines?.length)add('The last lantern','Power reached '+r.signal.lines.join(', ')+'.');
  if(s.car)add('The first train',(s.car==='people'?'Passengers took the first train.':'Freight went first.')+
    (r.departure?.stamp?' Nia’s '+({rail:'railway',bell:'bell',wheel:'wheel'}[r.departure.stamp]||'first')+' stamp is on the map.':'')+
    (Array.isArray(r.departure?.delivered)?' Delivered · '+r.departure.delivered.length+'.':''));
  return pages;
}

const badges={
  lantern:['...###...','..#...#..','.#######.','..#...#..','..#.#.#..','..#.#.#..','..#####..','.#######.','....#....'],
  compass:['....#....','..##.#.#.','.#...##..','.#..###..','#..###..#','..###..#.','..##...#.','.#.#.##..','....#....'],
  anvil:['....#..#.','..#..#...','.........','#########','.#######.','..#####..','...###...','..#####..','.#######.'],
  table:['...#.#...','..#.#....','.........','.#######.','..#####..','.........','#########','.#.....#.','.#.....#.']
};
function pennant(canvas){
  const ctx=canvas.getContext('2d'),id=canvas.dataset.banner,color=traditions[id].color;
  function block(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  block(0,1,23,2,'#935642');block(0,1,23,1,'#ebc681');
  for(let i=0;i<17;i++){
    const l=3+i,h=17+Math.min(i,16-i);
    block(l,3,1,h,color);block(l,4,1,h-3,i%5===0?'#234353':'#142b3d');
  }
  for(let y=0;y<9;y++)for(let x=0;x<9;x++)if(badges[id][y][x]==='#')block(7+x,7+y,1,1,y<4?'#fff2cc':color);
}
const flag=id=>'<canvas width="23" height="28" data-banner="'+id+'" aria-hidden="true"></canvas>';
const fold=(title,html,open=false)=>'<details class="bwKeeps"'+(open?' open':'')+'><summary>'+title+'</summary>'+html+'</details>';

export function heritagePages(ui){
  const {tag,cols,heading,btn,para,small,esc}=ui;
  function wall(s){
    const all=honors(s),selected=hallTradition(s),busy=!!(s.board.run||s.board.away);
    const options=callOptions(s),call=openCall(s);
    const shelf=landmarks(s);
    const pieces=shelf.map(c=>'<button class="sheetAction trophyLink" data-do="district-'+c.place+'">'+
      '<canvas width="15" height="13" data-trophy="'+c.slot+'" aria-hidden="true"></canvas><span><b>'+
      esc(c.name+' · '+jobsText[c.bonus])+'</b>'+small(ageNames[c.age]+' · '+c.site+' · '+districtName(s,c.place)+' →')+'</span></button>').join('');
    const honorsList=all.map(t=>{
      const raised=selected?.id===t.id;
      const proof=t.marks.length?t.marks.map(esc).join(' · '):'No marks yet';
      const alt=t.jobs.find(k=>k!==call?.kind&&(k!=='ore'||s.hauled));
      const preview=call?(alt?'Adds '+jobsText[alt]+' for “'+call.title+'”.':'No second route for this call yet.'):t.description;
      return '<div class="bwFlag'+(raised?' raised':'')+'">'+flag(t.id)+'<div>'+
        tag(raised?'Flying now':t.earned?'Earned':t.marks.length+' / 2 marks')+'<h3>'+esc(t.name)+'</h3>'+
        small(proof)+small('Banner routes · '+t.jobs.map(k=>jobsText[k]).join(' or '))+
        (t.earned?btn('honor-'+t.id,raised?'Lower banner':selected?'Replace '+selected.name:'Raise banner',
          raised?'Keep the original route only.':preview,raised?'plain':'glow',busy):para(t.description))+
        '</div></div>';
    }).join('');
    return cols(heading('Guildhall · Trophy wall','Guild traditions')+
      para('A decision, a dedication or a different skill used on this tradition’s rounds can leave a mark. Two marks earn a banner forever.')+
      small('Fly one at a time. It opens another way to answer a guild call. The ordinary route and rewards stay the same.')+
      (busy?small('Finish the current trail or read the crew report before changing banners.'):'')+
      btn('rounds',call?.title||'Around the valley',call?'Current routes · '+options.map(k=>jobsText[k]).join(' or '):'Review who is working and where.')+
      (pieces?tag('On the shelves · '+shelf.length)+
        small('Tap a miniature to visit its district. Each job gets one landmark bonus, even with several dedications.')+pieces+
        btn('weekly','Weekly project','See the work behind each landmark.','plain'):'')+
      btn('hall','Visit the Guildhall','','plain'),honorsList);
  }
  function rounds(s){
    const call=openCall(s),history=roundHistory(s),banner=hallTradition(s),rule=civicRule(s);
    const options=callOptions(s),pending=[s.board.run,s.board.away].filter(Boolean);
    const pause=!!call&&pending.some(t=>options.includes(t.kind));
    const answer=options.map((k,i)=>{
      const action=pending.find(t=>t.kind===k);
      const id=action?action===s.board.run?'resume':'return':'ask-'+k;
      const why=i?banner.name+' · '+banner.approach:call.ask;
      return btn(id,(action?id==='resume'?'Resume · ':'Read report · ':i?'Banner · ':'')+jobsText[k],
        why,i?'':'prime');
    }).join('');
    const page=t=>'<div class="bwRound">'+tag(quarters[t.place]+' · '+person(t.member)+(t.guest?' & '+t.guest:''))+
      '<h3>'+esc(t.title)+'</h3>'+para(t.line)+small(t.role+' · '+traditions[t.tradition].name)+small(t.weather)+'</div>';
    const log=history.map((t,i)=>{
      if(t.id===call?.id&&!t.passed&&!t.answer)return '';
      const action=t.answer?'Answered · '+jobsText[t.answer]+(t.via?' · '+traditions[t.via].name:''):
        t.passed?'Left with the guild':'Handled at home';
      return fold(esc(t.title+' · '+action),page(t)+btn('district-'+t.place,'Visit '+quarters[t.place],'','plain'),i===0);
    }).join('');
    return cols(heading(ageNames[currentAge(s)]+' · Guild rounds','Around the valley')+
      (call?tag('Optional call · No deadline')+page(call)+answer+
        small(s.board.day?.callSent?'This daily board’s extra dispatch has been used. Lead again or combine a call with another dispatch.':
          'Lead a trail or send for a call alone once per daily board. A matching outing also counts. You get the usual field rewards and a new ending here.')+
        (pause?small('A matching party is out. Finish its work before leaving this call.'):
          btn('pass-call','Leave this with the guild','Close the call. Keep the work and the mark.','plain')):
        para(history.length?'The last call is settled. A new one can arrive on your next round.':
          'After the wheel turns, recruit a member and complete a dedication or let the guild find a story or a lead. A spare place on a return can then go to a round.'))+
      (call?btn('district-'+call.place,'Visit '+quarters[call.place],'','plain'):'')+
      btn('servicePolicy','Plan guild service','Pin a particular round to put it first.')+
      btn('traditions',banner?.name||'Guild traditions',banner?'Change the banner and preview another approach.':'Earn a banner to open another approach.'),
      tag('The last four rounds')+(log||para(call?'The first invitation is still open.':'Recent work will appear here.'))+
      small('Other work continues while a call waits. Rounds leave marks on the trophy wall. They never add stores, lunches or practice on their own.')+
      (rule?btn('weekly',rule.title,rule.effect):'')+
      btn('hall','Visit the Guildhall','See the latest visitor.')+btn('districts','Town map','','plain'));
  }
  function retrospect(s){
    const pages=riverPages(s),v=s.board.service,options=servicePlan(s).options;
    const earned=honors(s).filter(t=>t.earned),lead=openDiscovery(s);
    const buildings=landmarks(s).filter(c=>c.age===1).map(c=>c.site+' · '+c.name);
    const family=familyView(s).scenes.filter(t=>['bank','crossing','bench'].includes(t.id));
    const occasions=editions.filter(t=>t.era===1&&unlocked(s,t));
    const sketches=sketchesByAge(s)[0];
    const catalog=stories.filter(t=>t.age===1);
    let count=0;
    const work=catalog.map(t=>{
      const key=t.type+'-'+t.id,row=v.stories.book[t.id];
      if(row){
        count++;
        return btn(t.type==='local'?'locals':'exchanges','✓ '+t.title,person(row[0])+' · '+t.turns[row[2]].line);
      }
      const offer=options.find(a=>a.key===key),pinned=key===v.pin;
      const need=!s.company.enlisted.length?'Welcome a recruit first.':t.type==='neighbor'&&!s.landing?'Open the landing first.':
        t.open&&!t.open(s)?'Visit the Belfry first.':'A free member needs '+t.kinds.map(k=>jobsText[k]).join(' or ')+'.';
      return btn('history-pin-'+key,(pinned?'Unpin · ':offer?'Pin · ':'Open later · ')+t.title,
        pinned?'First in line when the right person is home.':offer?person(offer.member)+' · '+jobsText[offer.kind]+(v.pin?' · Replaces '+serviceTitle(v.pin):' · Next eligible return'):need,
        pinned?'glow':'',!pinned&&!offer);
    }).join('');
    const {done,total,open}=discoveryProgress(s,1);
    const trails=discoveries.filter(t=>t.age===1).map(t=>{
      const row=v.finds.find(f=>f.id===t.id);
      if(row?.choice!==undefined)return btn('discoveries','✓ '+t.title,person(row.member)+' · '+t.endings[row.choice][0]);
      if(row)return btn('discoveries',(row.step===undefined?'Investigate · ':'Resume · ')+t.title,
        'Choose and keep an ending to finish this discovery.','glow');
      if(lead)return small('Still to find · '+t.title);
      return discoveryPin(s,t,options,btn,'history-pin-');
    }).join('');
    const advice=done===total?'You kept an ending for each discovery. Revisit both in your Atlas.':lead?
      'Keep an ending for “'+lead.title+'” before another lead can appear.':
      'Pin a search, then finish a Wisp trail with a matching skill at home. Guild service marks the trail for you to investigate.';
    const next=!open&&done<total?btn('discoveries',lead?'Continue · '+lead.title:'Open guild discoveries',lead?ageNames[lead.age]+' · One open lead at a time.':'See every age and plan a trail.','plain'):'';
    const line=p=>'<div class="bwLine"><b>'+esc(p.title)+'</b>'+small(p.line)+'</div>';
    const short=pages.filter((_,i)=>i<3||i===pages.length-1);
    const other=pages.filter(p=>!short.includes(p));
    return cols(heading('Age I · Rediscovery','The ferry shed')+
      '<canvas class="bwFounding" width="384" height="180" data-founding role="img" aria-label="The founding Guildhall, reconstructed from this town’s first decisions"></canvas>'+
      (short.map(line).join('')||para('Mara is still turning the wheel. Your first decisions will leave their mark here.'))+
      (other.length?fold('More from the river · '+other.length,other.map(line).join('')):'')+
      small('Reconstructed from saved decisions. Missing details stay blank. Reading this changes no choices or rewards.'),
      tag('What carried forward')+
      (s.car?btn('turn-2','The first whistle · Age I → Age II','Compare the quay, map and Guildhall.'):'')+
      btn('hall','See the hall today','Look for your keepsakes by the fire, the map and the rack.','glow')+
      btn('traditions','Banners earned · '+earned.length+'/4',earned.map(t=>t.name).join(' · ')||'Past decisions count toward your first tradition.')+
      btn('districts','Explore the town map',buildings.length?buildings:'A dedication will leave a landmark here.')+
      tag('Still available in later ages')+
      fold('Guild discoveries · '+done+'/'+total+(open?' · 1 open':''),small(advice)+trails+next,done<total)+
      fold('Guild stories · '+count+'/'+catalog.length,small('Pin one story to put it first when work returns. Stories and discoveries share one service pin.')+
        work+btn('service','Review guild service','','plain'))+
      (family.length?fold('Family memories · '+family.filter(t=>t.selected).length+'/'+family.length,
        family.map(t=>btn('scene-'+t.id,(t.selected?'✓ ':'Listen · ')+t.title,t.selected?t.headline:'Still open. Choose when you visit.')).join('')):'')+
      (occasions.length?fold('River festivals · '+occasions.filter(t=>completed(s,t)).length+'/'+occasions.length,
        occasions.map(t=>btn('feast-'+t.key,(completed(s,t)?'Replay · ':'Attend · ')+t.title,t.name)).join('')):'')+
      btn('sketches','Nia’s Age I sketches · '+sketches.owned.length+'/'+sketches.ids.length,'View original pages and later drawings.','plain')+
      btn('hb-room-1','Guildhall through the ages','Browse the guild’s illustrated album.')+
      btn('chronicle','Read the chronicle','Revisit the original entries.','plain'));
  }
  function paint(s,body){
    const shelf=landmarks(s);
    for(const canvas of body.querySelectorAll('[data-trophy]')){
      paintTrophy(canvas,shelf.find(c=>c.slot===Number(canvas.dataset.trophy)));
    }
    const past=body.querySelector('[data-founding]');
    if(past)paintFoundingHall(past,s);
    for(const canvas of body.querySelectorAll('[data-banner]'))pennant(canvas);
  }
  return {views:{traditions:wall,rounds,retrospect},select:()=>null,snapshot:()=>()=>{},paint};
}
