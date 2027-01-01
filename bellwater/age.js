import {skyStep,nextSky} from './sky-stories.js?v=55';
import {riverLines,currentForge,forgeBenefit} from './river-notes.js?v=54';
import {localJourneyIds,localJourney} from './exchange.js?v=54';
import {exchangeCargo} from './exchange-cargo.js?v=56';
import {orderStrip,openWorkshop} from './field-ui.js?v=56';
import {worksStock} from './fabrication.js?v=55';
import {festivalBook,hangKeepsakes} from './festival-ui.js?v=55';
import {editions,festivalLabel,invitations,unlocked,completed} from './festivals.js?v=55';
import {agreements,signedAgreement} from './agreement.js?v=54';
import {lookBack} from './review-ui.js?v=55';
import {ageLabel} from './guild-library.js?v=55';
import {traceRoute} from './trace.js?v=55';
import {regional,guideText,ridgePack} from './region-guide.js?v=56';
import {returnPage} from './sketch-paths.js?v=55';
import {plates} from './ridge-sketches.js?v=31';
import {freeRun,branchProgress,connected,connectionIds,connectionStarted,connectionSummary,nextTrip,tripInfo,regions,currentFacts} from './connection.js?v=55';
import {pack,confirmOrder,routeStrip,routeJournal} from './connection-ui.js?v=56';
import {riverLayers} from './connection-art.js?v=55';
import {paintStation} from './design/station-art.js';
import {useTownHelp} from './screen-help.js?v=56';
import {showMenu,leaveFor} from './menus.js?v=48';
import {music,chime} from './music.js?v=33';
import {townMusic,memoryMusic} from './score.js?v=33';
import {waterfront,bellCount,firstCar,storyStop,newStories,ironfallArrival,arrivalPending,acknowledgeArrival,rememberArrival} from './waterfront.js?v=55';
import {quayNews} from './quay-news.js?v=55';
import {constraint,guidance} from './field-hints.js?v=56';
import {chapterChoice} from './decisions.js?v=42';
import {bellStatus} from './bell-status.js?v=55';
import {openPavilion} from './pavilion.js?v=56';
import {celebration,partyNotice} from './celebrations.js?v=46';
import {recordChronicle} from './chronicle.js?v=55';
import {celebrate} from './chronicle-ui.js?v=55';
import {festivalLine} from './settlement.js?v=38';
import {forecast} from './weather.js';
import {localLight} from './clock.js';
import {resourceLedger,rateSummary} from './resource-ledger.js?v=55';
import {ledgerHTML} from './resource-ledger-ui.js?v=55';
import {offerForecast} from './forecast.js?v=55';
import {offerDecision,industryLedger,optionalRecord,bellLine} from './industry-choices.js?v=55';
import {paintIndustry} from './industry-art.js?v=55';
import {observe,answerBell,festivalAction,placeStatus,explainVisits,ready as pennantsReady} from './almanac.js?v=34';
import {daybook} from './daybook.js?v=55';
import {campaignStep} from './guidance.js?v=55';
import {unreadStories,featuredStory} from './service-stories.js?v=55';
import {completedFinds} from './service-discoveries.js?v=55';
import {guildBoard} from './board-ui.js?v=55';
import {loadTown,saveTown,townKey,elapse,move,scouts,odds,slot,otherTown,switchTown} from './campaign.js?v=55';
import {titles,openEpisode,play,available,undoTrip} from './chapters.js?v=55';
import {gearGuide} from './gear-guide.js?v=54';
import {blueprint,outfit,newlyFound,relics,standards} from './equipment.js';
import {verbs,projects,nextOrder,industryTitle,commissions,melodies,isAssignment,isBell,stageTitle,opening,inheritance,ageComplete} from './industry.js?v=54';
import {needsTraining,info,guild,chapters,archive,crossings,locker,dispatch} from './folio.js?v=56';
import {jobs} from './assignments.js?v=55';
import {districts,districtName,districtOf,districtList,nextSketch,showMarker,markerPreference,districtLine} from './districts.js?v=42';
import {makeDistricts} from './district-art.js?v=55';
import {visitMandate,schoolPennant} from './mandate-visit.js?v=55';
import {civicRule} from './civic-week.js?v=55';
import {latestRound} from './rounds.js?v=55';
import {hallTradition} from './traditions.js?v=55';
import {makeTown} from './town.js?v=55';
import {makeTunnel} from './tunnel-art.js';
import {tunnelText,tunnelSteps,actions,advanceTunnel} from './tunnel.js';

const $=id=>document.getElementById(id);
const town=makeTown($('hall'));
const districtArt=makeDistricts($('hall'));
const visitWatch=document.createElement('button');
visitWatch.id='visitWatch';
visitWatch.hidden=true;
visitWatch.setAttribute('aria-controls','story');
$('visitWork').after(visitWatch);
let district='quay',districtState,markers=markerPreference();
const still=matchMedia('(prefers-reduced-motion: reduce)');
let s=loadTown(),festival=false,visiting=false,picking=false,tunnel,painted=-100;
let current=s.age.active?openEpisode(s,s.age.active):null;
let scene=null,places,light,festivalHeard=false;
let unread=[],reading=null,lastKeepsake=null,captainNotes=null;
useTownHelp(()=>({s,current,scene,visiting,district,festival,picking,inside:investigating(),celebrating:!!celebrating()}));
const art={
  flour:'M5 21 18 6M16 8q-2-6 6-6-1 7-6 6ZM12 13Q7 11 11 5q4 3 1 8Zm-5 5q-5-2-1-8 4 3 1 8Zm5-5q2 5 9 0-3-4-9 0Zm-5 5q2 6 9 0-4-4-9 0Z',
  timber:'M3 13 13 3c5-4 12 4 8 8L11 21M12 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0M7 17h.1M9 11l7-6m-4 9 6-6',
  ore:'M2 17l4-11 8-3 8 7-3 9-10 2zM6 6l6 4 2-7m-2 7-3 11m3-11h10',
  bell:'M4 18h16l-2-4V9a6 6 0 0 0-12 0v5l-2 4ZM10 21h4M12 3V1',
  wheel:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 2v20M2 12h20M5 5l14 14m0-14L5 19',
  ferry:'M2 13h20l-4 6H6zM12 13V2L4 10h8m-9 12h18',
  forge:'M4 21l10-10m-3-6 6 6 4-4-6-5zM3 12l9 9m-7-4-3 3',
  eye:'M1 12q11-15 22 0-11 15-22 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  guild:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 9a7 7 0 0 1 14 0Zm13-17q9 4 0 8m2 3q5 1 5 6h-3',
  power:'M14 2 4 14h7l-1 8 10-12h-7z',
  train:'M7 18h10q3 0 3-4V6q0-4-4-4H8Q4 2 4 6v8q0 4 3 4ZM4 10h16m-8-8v8M4 22l4-4m12 4-4-4m-9-4h1m8 0h1',
  glint:'M12 1q1 10 11 11-10 1-11 11Q11 13 1 12 11 11 12 1Z',
  flag:'M5 22H3V3C9-1 15 7 22 3L19 9L22 15C15 19 10 11 5 15Z',
  next:'M4 12h16m-6-6 6 6-6 6'
};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+art[k]+'"/></svg>';
const ready=()=>s.flour>=4&&s.timber>=8;
const investigating=()=>s.leader==='self'&&!s.tunnel;
const actor=()=>scouts.find(p=>p.id===s.leader);
const celebrating=()=>partyNotice(s.age.notice);
const save=()=>{
  const memory=recordChronicle(s);
  if(memory){
    // The full-screen scene already announces this page. Leave the illustration visible.
    if(memory.id!==celebrating()?.id)celebrate(memory);
    chime(memoryMusic(memory));
  }
  $('saved').textContent=saveTown(s)?'Saved on this device':'Storage unavailable · Use a browser with local storage';
};
function promenade(lanterns=false,destination='quay'){
  district=lanterns?'quay':destination;
  festival=lanterns&&!!s.ending;
  festivalHeard=false;
  reading=null;
  visiting=true;
  show();
}
const festivities=festivalBook({get:()=>s,save,redraw:show,walk:()=>promenade(true)});
const desk=guildBoard({openFestivals:festivities.open,get:()=>s,save,redraw:show,light:()=>light,training:needsTraining,train:id=>guild(s,start,save,id),promenade,start,returnToTown,
  openGear:focus=>locker(s,start,save,null,focus),
  returnStory:()=>{visiting=picking=false;if(s.age.notice){s.age.notice=null;save()}show()}});
const bookView=daybook({save,walk:lanterns=>promenade(lanterns,districtOf(nextSketch(s,places))),redraw:show});
const arrivals=quayNews({
  titles,
  markers(){
    markers={focus:'all',all:'off',off:'focus'}[markers];
    try{localStorage.setItem('bellwater.visit.markers',markers)}catch{}
    markGlints();
  },
  open(id,earlier){
    readPlace(id,earlier);
  },
  dismiss(source){
    if(acknowledgeArrival(s,source))save();
    tickClock();
  }
});
function describe(kicker,title,text,quote){
  const passage=$('passage');
  if(current&&!visiting&&/\b(parts?|cover|maps?|oil|warmth|steam|armor|hearts?|flux|braces?|rations?|hull|food|cord|water|fuel|heat)\b.*\d/i.test(kicker)){
    const stock=document.createElement('button');
    stock.type='button';stock.dataset.supplies='';stock.textContent=kicker;
    stock.setAttribute('aria-haspopup','dialog');
    passage.replaceChildren(stock);
  }else passage.textContent=kicker;
  $('heading').textContent=title;
  $('narration').textContent=text;
  $('story').textContent=quote;
  $('tip').textContent=kicker+' · '+title;
}
function button(id,title,text='',image='next',kind='primary',chance=null){
  const b=document.createElement('button');
  b.className='option '+kind;b.dataset.act=id;
  b.innerHTML=svg(image);
  const words=document.createElement('span');words.textContent=title;
  for(const line of Array.isArray(text)?text:[text]){
    if(line){const sub=document.createElement('small');sub.textContent=line;words.append(sub)}
  }
  b.append(words);
  if(chance!==null){const badge=document.createElement('b');badge.className='chance';badge.textContent=chance+'%';b.append(badge)}
  b.onclick=()=>act(id,b.dataset.inspect);
  $('actions').append(b);return b;
}
function pin(x,y,title,action){
  const b=document.createElement('button');
  b.className='glint';b.style.setProperty('--x',100*x/384+'%');b.style.setProperty('--y',100*y/180+'%');
  b.setAttribute('aria-label',title);b.title=title;b.innerHTML=svg('glint');
  b.onclick=action;$('markers').append(b);return b;
}
function stores(){
  const {pledges,total,ready}=bellStatus(s);
  const pavilion=$('prestige');
  pavilion.classList.toggle('ready',ready);
  pavilion.querySelector('small').textContent=s.car?pledges+'/'+total:'';
  pavilion.title='Bells · Prestige · '+pledges+' of '+total+' dedications'+(ready?' · Ready to ring':'');
  pavilion.setAttribute('aria-label',pavilion.title);
  const {stock,active}=resourceLedger(s);
  $('stores').innerHTML=stock.map(({id,count,delta})=>{
    const label=id[0].toUpperCase()+id.slice(1);
    return '<span>'+svg(id)+count+'<small>'+label+'</small>'+
      (active?'<em>'+(delta>0?'+':'')+delta+'/h</em>':'')+'</span>';
  }).join('')+'<span class="bells">'+(!s.car?svg('bell')+bellCount(s)+'/3':'')+' <b>›</b></span>';
  $('stores').title='View production and consumption';
  $('stores').setAttribute('aria-label','Stores and hourly rates. '+s.flour+' flour, '+s.timber+' timber, '+s.ore+' ore, '+(pledges?pledges+' dedications. ':bellCount(s)+' bells. ')+rateSummary(s));
}
function supplyTime(){
  const copy=structuredClone(s);
  for(let h=1;h<=24;h++){
    elapse(copy,copy.at+3600000);
    if(copy.flour>=4&&copy.timber>=8){
      const minutes=Math.max(1,Math.ceil((copy.at-Date.now())/60000));
      return (minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60?minutes%60+'m':'');
    }
  }
  return 'a later shift';
}
function launch(id,label,detail,icon='next',kind='primary'){
  const prefix=s.age.results[id]&&id!==freeRun?(s.age.files[id]?'Resume replay · ':'Replay · '):s.age.files[id]?'Resume · ':'';
  button('open-'+id,prefix+label,detail,icon,kind);
}
function reportStory(id,extra){
  const stop=storyStop(id),story=places[stop];
  if(!story||story.source!==id||!unread.includes(stop))return false;
  const visit=button('readStory','✦ New · '+story.label,extra||'Read the waterfront story','eye','pick');
  visit.onclick=()=>readPlace(stop);
  return true;
}
function project(){
  const r=s.age.results;
  if(s.age.legacy){
    describe('Expanded Age I','Welcome back',
      'Your waterfront is safe. Play the full story in a separate town or keep this one and visit new chapters.',
      'Nia opens a second atlas. “Look how much there is between the places we know.”');
    if(!otherTown())button('fresh','Start the expanded story','Keep this town in slot '+slot+'.','ferry');
    button('stay','Continue this town','Play the new chapters from the chapter list.','eye','pick');
  }else if(s.age.notice){
    const id=s.age.notice,report=r[id],gift=newlyFound(id);
    const copied=Object.keys(relics).find(k=>blueprint(k)===id);
    const party=celebrating();
    if(typeof id==='string'&&id.startsWith('river-')&&s.age.riverNotes){
      const entry=id.slice(6),source=['sign','hamlet'].includes(entry)?'survey':entry==='mail'?'signal':entry;
      const n=s.age.riverNotes;
      const words={
        sign:'Pip follows the old chain into the tunnel. The station sign is still on the last hook.',
        hamlet:'Pip adds Lowfern to the chart. Ina can send a letter all the way home.',
        survey:'Pip spreads the new chart over the first one.',
        mail:'Ina hangs her mailbag on the hook. The post will ride the next train.',
        signal:'New signals light the line. They save room on fresh train trips.',
        order:'Three extra deliveries are in the book. The original shipment and supplies stay as recorded.',
        reedbank:'Nia has a new story from the crossing. The original ferry charter still stands.',
        forge:forgeBenefit(s)+(n.commissions?' Fen can demonstrate both trades for Jo.':'')
      };
      describe('Added to the Journal',titles[source],words[entry],
        source==='survey'&&n.hamlet&&!r.signal?.mail&&!n.mail?'Wire the mail spur on a new trip to the signal house.':'Your first report, supplies and XP stay unchanged.');
      button('continue','Back to town');
      return;
    }
    if(typeof id==='string'&&id.startsWith('industry-')){
      const source=id.slice(9);
      const notes={
        seam:'Ivo adds the new gallery work to the ledger. '+optionalRecord('seam',r.seam),
        gear:'Fen has practised casting spare pinions at the mill.',
        yard:'The crew adds the latest visit to the Cinder lots record.',
        apprentice:'Jo’s new lessons are available to the next night shift.',
        pass:'Nia adds a page to the route book. '+optionalRecord('pass',r.pass),
        convoy:'Crosswind star earned. The inspector at High Station will accept this brake test on a new trip.'
      };
      describe('Added to the Journal',titles[source],notes[source],'Your first decisions, rewards and XP stay unchanged.');
      button('continue','Back to town');
      button('reviewMore','Look for other leads','Journal · Revisit','eye','pick').onclick=()=>journal('review');
      return;
    }
    if(id==='localJourneys'&&r.exchange){
      const count=localJourneyIds(r.exchange).length;
      describe('Practice · The first exchange','Local journeys · '+count+'/4',
        'The Journal has new stories. Your original timetable and '+(r.exchange.office||'agreement')+' stay as signed.',
        'The latest local train stops in the Station Quarter.');
      button('continue','Back to town');
      button('readLocal','Read local journeys','Journal · Age II','eye','pick').onclick=openJourneys;
      return;
    }
    if(party&&r[party.source]){
      const first=id!==party.id;
      describe(party.place+' · '+party.goal,party.title,party.story(r[party.source]),party.quote);
      $('hall').setAttribute('aria-label',party.caption);
      button('continue',first?'See the report':'Back to town',first?'Saved in Journal → Town chronicle → Celebrations':'Replay · First choices and rewards unchanged.','bell','pick');
      return;
    }
    if(report&&connected(id)){
      const {name,n,total,branch}=tripInfo(id),main=nextTrip(s),free=id===freeRun;
      const {ready}=branchProgress(s);
      const next=free?id:branch==null?main:ready.find(k=>tripInfo(k).branch===branch)||ready[0]||main;
      const plate=plates.find(([key])=>key===id);
      describe('Age III · '+name+(!free&&n===total?' · ✓ Complete':''),titles[id],report.summary,
        plate?'New sketch · '+plate[1]+returnPage(s,id)+' · Journal → Nia’s sketchbook':free?'Your next trail has fresh terrain.':next?'Up next · '+titles[next]:'The regional lines are running.');
      button('continue','Return to the quay',free?'The latest receipt stays in the work log.':branch!=null?'Signed report · Regional routes → '+name:'The report is in your journal.','bell');
      if(next)launch(next,free?'Run another trail':titles[next],tripInfo(next).goal,'train','pick');
      if(r.cPostbag)button('regional','Regional routes',guideText(s),'next','pick');
      if(!free&&!reportStory(id)&&n===total)button('visit','Visit Bellwater','See what changed at home.','eye','pick');
      return;
    }
    if(report&&copied){
      const g=gearGuide(s,copied);
      describe('Workshop · Pattern learned',g.pattern,
        'Fen keeps the recipe permanently. You keep '+g.name+'.',
        g.selected?g.status+' · One shared pattern.':g.next);
      button('continue','Back to town');
      button('equipment','Review '+g.pattern,[
        (g.selected?'Shared slot':'When selected')+' · '+g.benefit+'.',g.use],'glint','pick').dataset.inspect='recipe-'+copied;
      return;
    }
    if(report&&(isBell(id)||isAssignment(id)||gift)){
      const item=gift&&gearGuide(s,gift);
      const found=item?item.name+' · '+item.state:'';
      const reward=[found,report.delivery].filter(Boolean).join('  ·  ');
      const story=places[storyStop(id)];
      const extra=optionalRecord(id,report);
      const legacy=isBell(id)?bellLine(s,id):id==='apprentice'?'Jo can run the hot bench alone. Fen is a mentor now. Meet Jo in the guildhall.':report.summary;
      if(story)$('hall').setAttribute('aria-label',titles[id]+' · '+legacy);
      describe(isBell(id)?'Dedication · Permanent':isAssignment(id)?'Industry · Report':'Guild · Equipment',
        titles[id],legacy, reward||(id==='lineBell'?'The two towns will share the work. Nobody has to leave home.':'Nia draws one more mark on the traveling bell.'));
      button('continue',id==='lineBell'?'Finish Industry':'Back to town');
      reportStory(id,extra);
      if(item)button('equipment','Inspect '+item.name,[
        item.owner+' · '+(item.equipped?'':'When equipped · ')+item.personal,
        item.patternLine],'glint','pick').dataset.inspect='signature-'+gift;
      return;
    }
    const pays={mill:'The wheel turns on its own. Mara can now travel with Orin.',order:'Each extra adds 1 flour and 1 timber if there’s room. Replays keep this first delivery.',
      reedbank:'Lysa steps onto the dock. Nia rings the little ferry bell. One light answers across the water.',
      forge:'The new clapper is ready. Fen can tend the forge alone.',
      survey:'Pip hands a copy of the chart to the ore crew.',signal:'A tiny green light appears on the third bell.',
      departure:'“Tickets, please.” Nia has cut a little notch out of every one, in the shape of a fish.'};
    describe(report?'Guild journal · Recorded':'Practice · Complete',titles[id]||'Back on the river',
      report?.summary||'Your first outcome and all permanent choices are unchanged.',
      pays[id]||'The crew takes a well-earned rest.');
    button('continue','Back to town');
    if(id==='departure'&&s.car)button('newWorkshop','Tess opens the workshop','Make cargo here or travel light. Automatic production starts off.','wheel','pick').onclick=openWorkshop;
    if(!s.hideGuide&&['mill','reedbank','departure'].includes(id)){
      const [who,title,place]={
        mill:['Nia','Can we go to the river?','family'],
        reedbank:['Tess','Come see the workshop','research'],
        departure:['Mara','Let’s take another look at the valley','atlas']
      }[id];
      const b=button('invitation',who+' · '+title,'Optional · Come back anytime','eye','pick');
      b.onclick=()=>desk.open(place);
    }
    if(needsTraining(s))button('training','Choose specialties','New training is available.','guild','pick');
  }else if(!s.wheel){
    describe('Age I · The three bells','A wheel of its own',
      'Mara holds the mill together with a spell. Replace the broken paddles so she can let go.',
      '“When the wheel turns by itself,” Mara tells Nia, “we’re going fishing.”');
    launch('mill','Inspect the waterwheel','Find the fault and test the current.','wheel');
  }else if(!s.orin){
    describe('First job · First loaves','Mara lets go',
      'The wheel makes '+(s.wheel==='oak'?4:2)+' flour an hour. The village eats 1. Bake a meal for Orin and he’ll lend you his skiff.',
      'Nia gets the first bite. Mara has forgotten how to bait a hook.');
    button('loaves','Bake for Orin','Use 2 flour · Recruit your ferryman','flour');
  }else if(!s.ending){
    describe('First bell · The crossing','A bell upriver',
      'A ferry bell is ringing beyond the bend. Tess needs a pair of gears from its tower to power the landing.',
      '“That bell hasn’t rung since Reedbank lost its ferry.” Orin pushes the skiff off the mud.');
    button('belfry','Sail to the belfry','Lead the expedition or send Mara ahead.','ferry');
    button('equipment','Compare gear · Belfry','','guild','pick');
    if(!r.jobMara)launch('jobMara','Nia’s lost floats','Optional · Reed charm · Mend heals 1 extra HP.','eye','pick');
    if(needsTraining(s))button('training','Train the crew','','guild','secondary');
  }else if(!s.machine){
    describe('Permanent · First drive','Where should Tess fit it?',
      'The ferry needs 4 flour and 8 timber. Households eat first. The rest goes to the landing order.',
      s.ending==='keeper'?'Pipkin waves a claw as Tess opens the crate. Both brass gears are intact.':'The quay lamp burns gold. Under the ring, Tess finds a matched pair of gears.');
    button('saw','Drive the saw','Cut 2 timber every hour.','timber');
    button('winch','Power the winch','Trade 2 extra flour for 4 timber each hour.','ferry','pick');
    if(!s.almanac.answered)button('festival','Join the Answering Bell','The first bell unlocked a lantern festival. Visit anytime.','bell','pick');
  }else if(!s.landing&&!ready()){
    describe('Reedbank · Standing order','Rebuild the landing',
      'Reserved  '+Math.min(s.flour,4)+' / 4 flour  ·  '+Math.min(s.timber,8)+' / 8 timber.\nThe crew will finish in about '+supplyTime()+', even while you’re away.',
      s.machine==='saw'?'The first board slides off the saw. Someone has carved a little bell into the end.':'The winch pulls a timber barge against the tide. Orin gives an approving nod.');
    if(r.order)button('supplies','Gather with Wisp','Top up the reserves or let the mill run.','timber').onclick=()=>desk.open('wisp');
    else launch('order','Work with Tess','Plan shifts and finish the order now.','forge');
    if(!r.jobOrin)launch('jobOrin','The lantern run','Optional · Dock ring · +1 Harpoon damage.','ferry','pick');
  }else if(!s.landing){
    describe('Permanent · Reedbank','Choose the landing',
      'Spend 4 flour and 8 timber to reopen the crossing. The bell founder is waiting on the far bank.',
      'Nia ties a ribbon to the first post. Across the river someone waves a hat.');
    button('mill','Beside the mill','Bring in 1 extra timber each hour.','wheel');
    button('quay','At the quay','Unload 1 extra ore each hour.','ferry','pick');
    if(!r.order)launch('order','Work with Tess','Three extra deliveries. Still available in Chapters after building.','forge','secondary');
  }else if(!r.reedbank&&!s.taught){
    describe('Chapter II · The far bank','A ferry to Reedbank',
      'Lysa has a job she can’t leave. Cross the river to learn what the far bank needs from Bellwater.',
      'Orin checks the ropes. “Remember, the current changes around the islands.”');
    launch('reedbank','Take the ferry','Pack the hold and navigate the narrows.','ferry');
    if(!r.jobOrin)launch('jobOrin','The lantern run','Optional · Dock ring · +1 Harpoon damage.','eye','pick');
  }else if(!s.taught){
    describe('Second bell · Homecoming','The founder returns',
      'The ferry brings Reedbank’s bell founder home. She can repair the second bell if someone learns to run the forge.',
      'Nia rings the little ferry bell. One light answers across the water.');
    launch('forge','Open the foundry','Train Fen and cast the second clapper.','forge');
    if(!r.jobTess)launch('jobTess','Little iron feet','Optional · Copper lining · Block the first generator stall.','guild','pick');
  }else if(!s.second){
    describe('Second bell · Foundry','The missing clapper',
      'Fen keeps the furnace hot while Lysa fits the new clapper. The town gathers under the tower.',
      '“This bell was built to call something bigger than a boat,” she says.');
    button('cast','Ring the second bell','Listen for an answer underground.','bell');
  }else if(!r.survey&&!s.leader){
    describe('Chapter IV · The missing road','Two echoes',
      'Somewhere under the old road, something answered the bells. Pip has two possible routes to the signal watch.',
      'Pip folds a letter into the chart. “No address, just a picture of a fern.”');
    launch('survey','Survey the valley','Explore the flooded road or the ridge.','eye');
    if(!r.jobPip)launch('jobPip','The summer post','Optional · Courier seal · +6 points to find the station sign.','guild','pick');
    if(needsTraining(s))button('training','Train the crew','','guild','secondary');
  }else if(!s.found&&!s.tunnel){
    describe('Two bells restored · Reedbank','A sound underground',
      'The established route brings '+(s.landing==='quay'?3:2)+' ore per hour. The next crew will check the riverbank as they work.',
      'Two notes fade over the river. A third answers from under the towpath.');
    button('haul','Run the first haul now','Bring the ore home and check the bank.','ore');
  }else if(s.found){
    if(investigating()){
      if(!tunnelSteps.includes(s.step))s.step='entry';
      const info=tunnelText(s.step);
      describe('Expedition · Railway tunnel',info.title,info.body,info.quote);
      for(const {id,label,x,y} of actions(s.step)){
        button('tunnel-'+id,label,'',id==='clean'?'eye':'next',id==='enter'&&s.step==='entry'?'pick':'primary');
        pin(x,y,label,()=>act('tunnel-'+id));
      }
    }else if(picking){
      describe('Guild · Choose a scout','Who goes inside?',
        'Everyone can check the line. Skill and luck set the chance of spotting an old sign.',
        'The ore boats keep running while the guild investigates.');
      for(const scout of scouts)button('send-'+scout.id,scout.name+' · '+scout.trait,'Skill '+scout.skill+'  ·  Luck '+scout.luck,'guild','pick',odds(scout,s));
      button('back','Go back','','next','secondary');
    }else{
      describe('New discovery · Awaiting orders','A tunnel in the bank',
        'The ore crew uncovered rails under the towpath. They marked the entrance and went back to work.',
        '“We haven’t gone in,” says the foreman. “That decision’s yours.”');
      button('lead','Lead the search','Examine the tunnel yourself.','eye');
      button('assign','Send someone','Choose a hero or a guild scout.','guild','pick');
    }
  }else if(!s.power){
    const who=actor();
    const extra=who?'Roll '+s.roll+' · Sign chance '+(s.chance??odds(who,s))+'%. ':'';
    describe(who?who.name+'’s field report':'Expedition · Signal room',s.sign?'The Reedbank sign':'A brass signal key',
      extra+(s.age.riverNotes?.sign?'Pip brought the sign back on his return survey. ':s.sign?'The sign is back.'+(s.salvage?' +'+s.salvage+' timber. ':' Stores full. '):'Pip can find the sign on a return survey. ')+'The key fits Tess’s generator.',
      s.sign?'“Last train after the third bell.” Nia marks the railway in her atlas.':'The tag reads “Generator.” Across the river, an old machine stirs.');
    button('generator','Protect Tess','Power the railway signal at the riverworks.','power');
    button('equipment','Compare gear · Riverworks','','guild','pick');
    if(needsTraining(s))button('training','Train the crew','','guild','secondary');
  }else if(!r.signal&&!s.third){
    describe('Chapter V · The signal house','Lines in the dark',
      'The generator hums. Between here and the third bell, a dozen old signals are still dark.',
      '“Remember the first time we let the current through?” says Tess. “Same idea. Bigger wheel.”');
    launch('signal','Restore the signal line','Route power through the districts.','power');
  }else if(!s.third){
    describe('Third bell · Signal works','A spark across the river',
      'The generator lights the line to the third bell. Two pieces of ore will make the missing contact.',
      'Mara steps away from the switch. The current holds.');
    button('ring','Ring all three bells','Fit the contact · Use 2 ore','bell');
  }else if(!s.car){
    describe('Three bells restored · First line','The doors open',
      'The railway lights up all the way to Reedbank. A crowd has gathered by the rails.',
      'Nia has made the very first ticket. She’s folded it exactly in half, so that she and Mara can share.');
    launch('departure','Ride the first train','Plan the first service and meet the valley.','train');
  }else{
    const order=nextOrder(s);
    if(order==='firstBell'){
      describe('Age I complete · Rediscovery','The first departure',opening(s),
        'The mill turns on its own. A small bell has arrived with the return train. Its rim is still blank.');
      launch(order,'Begin Age II · Industry','Choose a dedication and keep your town.','bell');
      button('equipment','Review equipment','','forge','pick');
    }else if(ageComplete(s)){
      const next=nextTrip(s);
      if(!r.exchange){
        describe('Age II complete · Industry','Letters from two towns',
          'Industry is complete. To open the regional line, settle the exchange with Ironfall and Larkspur. Your original berth stays in force.',
          'Ren’s school needs a train. A second letter has no return address.');
        launch('exchange','Sign the first exchange','Begin the handover to Age III. Survey each offer before signing.','train');
      }else if(next){
        const {name,project,n,total,goal}=tripInfo(next);
        describe('Age III · Connection · '+(project+1)+' / 5',name,goal,
          connectionSummary(s)||'Ren’s school needs a train. Brin has sent a sealed metal strip.');
        launch(next,(connectionStarted(s)?'':'Begin Age III · ')+titles[next],'Outing '+n+' of '+total+' · '+(r.exchange.office||'Regional service'),'train');
      }else{
        if(s.ascent){
          const next=skyStep(s);
          describe('Age IV · Ascension',next.title,next.line,
            s.ascent.run?'The pilot has your orders. Nothing advances while you’re away.':nextSky(s)?'“I know that bend,” says Nia. “We’re the little dot beside the wheel.”':'The blue pennant is up. The return watch takes the line.');
          button('ascent',s.ascent.run?'Continue the journey':'Flight desk','Main line, side trips and signed reports.','flag');
        }else{
        describe('Age III · Main line complete','The last watch comes home',r.cStation.summary,
          '“Who tells the last watch it’s safe to come home?” Nia turns the page. “I do.”');
        button('ascent','Preview Age IV · Ascension','Earlier routes stay open. Choose when to begin.','flag');
        }
        button('visit','Visit Bellwater','Your station now runs without you.','eye','pick');
        button('stationBook','High Station','Compare both station designs and the signed service.','bell','pick');
      }
      if(r.cPostbag)button('regional','Regional routes',guideText(s),'next','pick');
      button('legacyBook','Your regional line','First car, bell sponsors and promises.','bell','pick');
    }else if(isBell(order)){
      const m=melodies[order];
      describe('Industry · Project complete',m[1],m[3],
        'The traveling bell is back. A dedication leaves a permanent gift. The town keeps everything it has made.');
      launch(order,'Dedicate the bell','Read the three petitions before deciding.','bell');
      button('visit','Visit Bellwater','','eye','pick');
    }else{
      const [title,body,line]=commissions[order];
      describe('Industry · '+stageTitle(order),title,body,line);
      launch(order,verbs[order],s.age.files[order]?'Continue with the equipment you brought.':'Choose support and send the crew.',order==='convoy'?'train':order==='gear'||order==='shift'?'forge':'next');
      button('equipment','Quartermaster',standards[outfit(s).standard].name+' · Review crew equipment','guild','pick');
    }
  }
}


function visitInfo(id,p){
  const status=placeStatus(s.almanac,id,p);
  const {story,sketch,visited,credit}=status;
  const ring=visiting&&festival&&!festivalHeard&&id==='towers';
  const icon=ring?'♫':story==='new'?'✦':credit?'⚑':visited?'✓':'○';
  const details=[
    districtName(s,districtOf(id)),ring&&'Ring the Answering Bell',
    {new:'New story',read:'Read before',unknown:'Story available'}[story],
    p.source&&titles[p.source]!==p.label&&titles[p.source],
    credit?'Weekly credit':visited?'Visited this round':'Pennants full',
    sketch&&'Sketch stop'
  ].filter(Boolean).join(' · ');
  return {id,p,status,ring,icon,details};
}
function describePlace(b,{p,status,details}){
  Object.assign(b.dataset,status);
  b.title=p.label+' · '+details;
  b.setAttribute('aria-label',b.title);
}
function markGlints(){
  if(!visitWatch.hidden){
    const open=reading?.id==='watchNote';
    visitWatch.classList.toggle('reading',open);
    visitWatch.setAttribute('aria-pressed',String(open));
  }
  const a=s.almanac,{daily,weekly}=a;
  const checked=Object.keys(places).filter(id=>placeStatus(a,id,places[id]).visited).length;
  const map=district==='town',toggle=$('markerToggle');
  toggle.hidden=map||festival;
  const [label,next]={focus:['New + sketch','Show all markers'],all:['All markers','Hide all markers'],off:['No markers','Show new stories and sketch stops']}[markers];
  toggle.textContent=label;
  toggle.title=label+' · '+next;
  toggle.setAttribute('aria-label',toggle.title);
  $('stage').classList.toggle('quietQuay',!map&&!festival&&markers==='off');
  $('stage').classList.toggle('focusedQuay',!map&&!festival&&markers==='focus');
  const stops=new Set(Object.keys(places).filter(id=>placeStatus(a,id,places[id]).sketch).map(districtOf));
  for(const b of document.querySelectorAll('#districtBar [data-district],#markers [data-district]')){
    const id=b.dataset.district;
    const lead=stops.has(id);
    const star=unread.some(uid=>districtOf(uid)===id);
    b.classList.toggle('leadSketch',!!lead);
    b.classList.toggle('newHere',star);
    b.setAttribute('aria-label',districtName(s,id)+(star?' · New story':'')+(lead?' · Sketch stop':''));
  }
  const ferry=$('rideFerry'),dock=s.landing==='mill'?'mill':'foundry';
  ferry.hidden=festival||district!=='quay'||reading?.id!=='landing'||!s.landing;
  ferry.textContent='Ferry to '+districtName(s,dock)+' ›';
  ferry.onclick=()=>promenade(false,dock);
  $('visitGoals').textContent=a.study?'Page '+(a.study.id+1)+' · '+a.study.seen.length+'/2 ›':pennantsReady(weekly)?'Choose pennants ›':
    (daily.seen.length<2?'Sketch '+daily.seen.length+'/2 · ':'')+'Pennants '+weekly.seen.length+'/'+weekly.goal+' ›';
  const service=$('visitService'),count=unreadStories(s,'local')+unreadStories(s,'neighbor');
  service.hidden=festival||!(featuredStory(s,'local')||featuredStory(s,'neighbor')||completedFinds(s).length);
  service.textContent='Guild stories'+(count?' · '+count+' new':'')+' ›';
  service.classList.toggle('invited',!!count);
  const invite=$('visitFestival');
  const fresh=invitations(s);
  invite.hidden=!s.ending;
  if(festival)invite.removeAttribute('aria-haspopup');
  else invite.setAttribute('aria-haspopup','dialog');
  invite.textContent=festival?(festivalHeard?'Leave festival':'Ring the towers'):festivalLabel(s);
  invite.classList.toggle('invited',festival?!festivalHeard:!!fresh.length);
  for(const b of $('markers').querySelectorAll('[data-place]')){
    const id=b.dataset.place,p=places[id];
    if(!p)continue;
    const info=visitInfo(id,p),{status,ring,icon}=info;
    b.hidden=!ring&&!showMarker(markers,status,id===reading?.id);
    describePlace(b,info);
    b.classList.toggle('wanted',status.sketch);
    b.classList.toggle('checked',icon==='✓');
    b.classList.toggle('ring',ring);
    b.classList.toggle('leadStory',!festival&&id===(arrivalPending(s)?'landing':unread[0]));
    b.classList.toggle('reading',id===reading?.id);
    if(b.dataset.icon!==icon){
      b.dataset.icon=icon;
      b.innerHTML=icon==='✦'?svg('glint'):icon==='⚑'?svg('flag'):'';
    }
  }
  $('visitList').textContent='Places '+checked+'/'+Object.keys(places).length+(unread.length?' · '+unread.length+' new':'')+' ›';
}
function readPlace(id,earlier=false){
  if(!visiting||districtOf(id)!==district||festival&&id!=='towers')promenade(false,districtOf(id));
  const place=earlier?ironfallArrival(s):places[id];
  if(!place)return;
  const a=s.almanac,days=a.days,study=a.study?.id,ring=festival&&id==='towers';
  const before=placeStatus(a,id,place);
  const changed=observe(a,earlier?{...places,landing:place}:places,id);
  const acknowledged=storyStop(place.source)===id&&acknowledgeArrival(s,place.source);
  const recovered=study!=null&&!a.study;
  if(recovered||days<a.days)bookView.completed(recovered?study:undefined);
  if(ring)festivalHeard=true;
  const first=ring&&answerBell(s);
  if(changed||first||acknowledged)save();
  reading={id};
  if(changed||ring||acknowledged){tickClock();draw(performance.now())}
  else markGlints();
  const news=recovered||days<a.days?'Nia adds a sketch. ':pennantsReady(a.weekly)?'Choose pennants in the almanac. ':
    before.credit&&before.story!=='new'?'Weekly credit +1 · ':'';
  const origin=titles[place.source];
  $('story').textContent=(ring?'The Answering Bell · ':news+place.label+' · '+(origin&&origin!==place.label?origin+' · ':''))+place.line;
  reading.text=$('story').textContent;
}
function visit(){
  const a=s.almanac;
  const {open,round,banner,civic,watch}=districtState;
  const map=district==='town',bar=$('districtBar');
  bar.replaceChildren();
  const go=id=>id==='hall'?desk.open('hall'):promenade(false,id);
  for(const id of ['town',...open,'hall']){
    const name=districtName(s,id),short={town:'Town map',quay:'Quay',mill:'Mill Row',foundry:'Foundry',station:s.car?'Station':'Railway',exchange:'Exchange',hall:'Guildhall'}[id];
    const link=document.createElement('button');
    link.textContent=short;
    link.dataset.district=id;
    if(id===district)link.setAttribute('aria-current','page');
    link.onclick=()=>{
      go(id);
      if(id!=='hall'){
        const current=map?'#districtBar [aria-current]':id==='town'?'#markers .districtTarget':'#districtBar [aria-current]';
        document.querySelector(current)?.focus({preventScroll:true});
      }
    };
    bar.append(link);
    if(map&&id!=='town'){
      const target=pin(...districts[id].map,name,()=>go(id));
      target.className='districtTarget';
      target.textContent=short;
      if(id==='station'&&s.car||id==='foundry'){
        const full=document.createElement('span');
        full.textContent=name.slice(short.length);
        target.append(full);
      }
      target.dataset.district=id;
    }
  }
  const doors=$('visitWork');
  doors.hidden=festival;
  doors.textContent=map?'Town services ›':({mill:'Mill services',quay:'Quay services',foundry:'Foundry services',station:'Station services',exchange:'Exchange services'}[district]||'Services')+' ›';
  doors.onclick=()=>desk.open('office-'+district);
  const line=(!festival&&districtLine(s,district,round,civic,banner))||(festival?(festivalHeard?'The Answering Bell · '+festivalLine(s):'The Answering Bell · Tap the glowing towers to hear the reply.'):
    pennantsReady(a.weekly)?'Your pennants are ready. Choose their colors in the almanac.':
    a.weekly.hung?'Pennants complete. Open Places to reread a story or switch to All markers to find familiar stops.':
    'Open Places to read any story. Familiar stories can earn pennant credit again each week.');
  $('story').textContent=reading?.text||line;
  visitWatch.hidden=!watch;
  if(watch){
    visitWatch.textContent=watch.label+' ›';
    visitWatch.onclick=()=>{
      reading=reading?.id==='watchNote'?reading.previous:{id:'watchNote',text:watch.text,previous:reading};
      $('story').textContent=reading?.text||line;
      markGlints();
    };
  }
  for(const [id,[x,y]] of Object.entries(districts[district].pins||{})){
    if(!places[id]||festival&&id!=='towers')continue;
    pin(x,y,places[id].label,()=>readPlace(id)).dataset.place=id;
  }
  markGlints();
}
function tickClock(){
  const now=Date.now();
  const previous=light;
  light={...localLight(s,now),weather:forecast(s,now)};
  if(visiting&&districtState&&(previous.minutes!==light.minutes||previous.season!==light.season||previous.weather!==light.weather))districtState={...districtState};
  music(townMusic({car:s.car,phase:light.phase,weather:light.weather,festival,visiting,tunnel:investigating(),current}));
  places=waterfront(s,light,visiting&&festival);
  bookView.update(s,places,light,now);
  unread=newStories(s,places);
  arrivals.update({s,places,unread,visiting,festival,current});
  desk.update(now);
  if(visiting)markGlints();
  if($('journal').open){
    journalStores();
    journalPlaces();
  }
}
function start(id,extra){
  if(!available(s,id))return;
  if(connected(id)&&!s.age.files[id]&&extra===undefined){
    if(tripInfo(id).branch===3){ridgePack(s,id,start,save,()=>locker(s,start,save,id));return}
    const town=s;
    if(pack(s,id,cart=>{if(s===town&&!s.age.files[id])start(id,cart)},()=>locker(s,start,save,id)))return;
  }
  if(isAssignment(id)&&!s.age.files[id]&&extra===undefined){
    dispatch(s,id,start,save);return;
  }
  const next=openEpisode(s,id,extra);
  if(!next)return;
  current=next;visiting=picking=false;s.age.notice=null;
  save();show();
}
// Keep text alternatives to canvas markers separate from passive advice.
function sceneControls(v){
  const spots=v.spots?.filter(p=>!v.actions.some(a=>a.id===p.id));
  if(!spots?.length)return;
  const menu=document.createElement('details'),title=document.createElement('summary');
  menu.className='fieldMenu sceneControls';
  title.textContent='Scene actions · '+spots.length;
  menu.append(title);
  for(const spot of spots){
    const b=document.createElement('button');
    b.className='actionGear';b.disabled=!!spot.disabled;
    b.textContent=spot.label;b.onclick=()=>sceneAction(spot.id);
    menu.append(b);
  }
  $('fieldOrders').hidden=false;
  $('fieldOrders').append(menu);
}
function showScene(){
  const {id,module,state,ctx}=current;
  const v=scene=chapterChoice(id,module.view(state,ctx),!!s.age.results[id]);
  if(jobs[id]&&(state.stage==='offer'||state.stage==='return')){
    const g=gearGuide(s,newlyFound(id));
    if(g.found){
      v.kicker='Practice · '+g.state;
      if(state.stage==='offer')v.body='Replay both crossings with '+g.owner+'. Your first reward and XP are already recorded.';
      else v.actions[0].label='Return to town';
      v.actions[0].detail=g.patternLine;
    }
    if(state.stage==='return')v.quote=g.name+' · '+g.personal;
  }
  if(id==='forge'&&s.age.results.forge){
    const original=currentForge(s),tool=original.tool==='lens'?'lens':'brace';
    const count=state.commissions.length,both=original.commissions?.length===3;
    if(state.phase==='choose'||state.phase==='mentor'){
      v.kicker='Practice · Original choice stands';
      v.body='Try either option here. The first trade, '+tool+' and emblem stay in town.';
      v.quote=both?'Fen already knows both trades.':'Fill three orders and deliver the clapper to teach Fen both trades.';
    }
    if(state.phase==='finish'){
      v.body='Finish to keep new training. The original '+tool+', trade, emblem and XP stay as recorded.';
      v.quote=both?'Both trades learned.':count===3?'Fen can demonstrate both trades for Jo on new trips.':
        count>=2||original.masterwork?'Masterwork secured. Fill all three orders for both trades.':'Two orders improve the original '+tool+'. Three teach both trades.';
    }
  }
  if(id==='survey'&&s.tunnel&&!s.sign){
    if(state.phase==='glass'&&!state.examined.includes('ring'))v.quote='Trace the high ring before the relay. Pip can follow its chain back to the lost station sign.';
    if(state.phase==='report'&&state.routes.some(route=>route.ring))v.body='File the chart to recover the station sign. No extra timber or XP.';
  }
  if(id==='exchange'){
    const {tickets,action}=exchangeCargo(current);
    for(const a of v.actions){
      if(a.id==='pick0'||a.id==='pick1')a.detail=tickets[Number(a.id.at(-1))];
      if(a.id==='restart')a.detail='Reset all four trips and fares. Used loads and gear stay spent.';
      if(a.id==='town')a.detail=state.parallel===state.day?'Local already attached · choose a bid for both':'Local only · free · no promise';
      if(a.id==='local'&&state.parallel===state.day)a.detail='Local only · load stays spent';
      if(a.id==='send')a.detail=a.disabled?tickets[state.selected]:state.parallel===state.day?'Local trip included · +1 promise':
        action?'Bid only · use your load first to include Bellwater.':tickets[state.selected];
    }
  }
  if(id==='exchange'&&s.age.results.exchange){
    const record=s.age.results.exchange,known=localJourneyIds(record);
    if(state.phase==='plan'){
      v.body+=' '+(known.includes(state.day)?'Local story recorded.':'Local story available. Finish the replay to keep it.');
    }else if(state.phase==='agreement'){
      const n=state.local.filter(i=>!known.includes(i)).length;
      v.title='Practice · '+v.title;
      v.body='Your signed agreement stays in place'+(record.office?' · '+record.office:'')+'.';
      v.quote=n?'Add '+n+' local '+(n===1?'story':'stories')+' to the Journal.':'No new local stories this time.';
      v.actions.find(a=>a.id==='sign').label=n?'Keep local stories':'Finish practice';
    }
  }
  const replay=id!==freeRun&&s.age.results[id]&&!v.kicker?.includes('Practice');
  describe((replay?'Replay · ':'')+(v.kicker||titles[id]),v.title,v.body,v.quote);
  $('place').querySelector('h2').textContent=v.place;
  $('place').querySelector('.eyebrow').textContent=titles[id];
  $('hall').setAttribute('aria-label',v.place+' · '+v.quote);
  $('clue').hidden=false;
  v.constraint=constraint(current,v,s.age.files[id]?.orders);
  if(v.constraint){
    const focus=document.createElement('strong');
    focus.className='sceneNotice';focus.textContent=v.constraint;
    $('narration').prepend(focus);
  }
  for(const a of v.actions){
    const b=button('step-'+a.id,a.label,a.detail||'',a.primary?'next':'glint',a.primary?'primary':'pick');
    b.disabled=!!a.disabled;
    if(a.closes)b.dataset.closes='true';
    if((a.id==='hint'||id==='apprentice'&&a.id==='suggest')&&state.suggest==null&&!state.tip){
      b.onclick=()=>$('clue').click();
      b.setAttribute('aria-haspopup','dialog');
    }
    if(connected(id)&&a.confirm){
      const file=current;
      b.setAttribute('aria-haspopup','dialog');
      const mark=document.createElement('small');
      mark.textContent='Review order';b.querySelector('span').append(mark);
      b.onclick=()=>confirmOrder(file,a,()=>{if(current===file)act('step-'+a.id)});
    }
  }
  for(const a of v.spots||[]){
    const b=document.createElement('button');
    b.className=a.bare?'bare':'glint';b.dataset.spot=a.id;
    b.style.setProperty('--x',a.x*100/384+'%');b.style.setProperty('--y',a.y*100/180+'%');
    b.style.width=(a.w||40)*100/384+'%';b.style.height=(a.h||40)*100/180+'%';
    b.setAttribute('aria-label',a.label);b.title=a.label;b.disabled=!!a.disabled;
    if(!a.bare)b.innerHTML=svg('glint');
    b.onclick=()=>sceneAction(a.id);
    $('markers').append(b);
  }
}
function show(){
  const inside=!visiting&&investigating();
  if(!visiting||festival&&!festivalHeard)reading=null;
  tickClock();
  if(visiting){
    districtState={open:districtList(s,places),round:latestRound(s),banner:hallTradition(s),civic:civicRule(s)};
    if(district!=='town'&&!districtState.open.includes(district)){district='town';reading=null}
    if(!festival){
      districtState.watch=visitMandate(s,district);
      districtState.pennant=schoolPennant(s,district);
    }
  }
  $('stage').classList.toggle('visiting',visiting);
  $('stage').classList.toggle('townMap',visiting&&district==='town');
  $('districtBar').hidden=!visiting||festival;
  $('quayBar').hidden=!visiting;
  $('visit').lastElementChild.textContent=visiting?'Return':current?'Pause':'Visit';
  $('guild').classList.toggle('ready',needsTraining(s));
  $('stage').classList.toggle('activity',!!current&&!visiting);
  $('stores').hidden=!!current;
  $('clue').hidden=true;
  $('stage').dataset.chapter=current?.id||'town';
  $('place').querySelector('h2').textContent=inside?'The hidden railway':visiting?districtName(s,district):celebrating()?celebrating().place:s.age.notice==='cStation'?'High Station':s.ascent?'Bellwater · Sky quay':connectionStarted(s)?'Bellwater Junction':s.age.results.firstBell?'The river works':s.third?'Railway bridge':s.landing?'Reedbank crossing':s.ending?'The workshop':s.orin?'Ferry landing':'Mill Row';
  $('place').querySelector('.eyebrow').textContent=visiting?'Visit · '+ageLabel(s):ageLabel(s);
  $('hall').setAttribute('aria-label',visiting?districtName(s,district)+' · '+ageLabel(s):inside?'A flooded railway tunnel with a station sign and lever.':'Bellwater, its mill and ferry. '+bellCount(s)+' of three bells restored.');
  $('markers').replaceChildren();$('actions').replaceChildren();
  stores();
  if(visiting)visit();
  else if(current)showScene();
  else{
    project();
    if(s.age.notice){
      if(lastKeepsake&&s.age.keepsakes?.[lastKeepsake.index]===lastKeepsake.id&&!s.works?.claimed?.includes(lastKeepsake.index)){
        const gift=button('parcel',lastKeepsake.name+' · Workshop keepsake','Choose a free machine part or construction kit in Keepsakes.','bell','pick');
        gift.onclick=()=>desk.open('parcels');
        $('actions').prepend(gift);
      }
      const invitation=editions.find(e=>e.source===s.age.notice&&unlocked(s,e)&&!completed(s,e));
      if(invitation){
        const b=button('festivalBook','Festival · '+invitation.title,invitation.name+' · Play anytime','bell','pick');
        b.onclick=()=>festivities.open(invitation.key);
      }
    }
  }
  $('view').classList.toggle('tracing',!visiting&&current?.id==='cCouncilMap'&&!!scene.spots?.length);
  const rewind=restart=>{
    const next=undoTrip(s,current,restart);
    if(next){current=next;save();show();$('orders').scrollTop=0}
  };
  routeStrip(s,visiting?null:current,scene,rewind);
  orderStrip(visiting?null:current,sceneAction,()=>rewind(false));
  if(current&&!visiting)sceneControls(scene);
  if(!visiting&&!current&&s.age.notice&&captainNotes?.length){
    const box=$('fieldOrders'),menu=document.createElement('details'),head=document.createElement('summary');
    box.hidden=false;menu.className='fieldMenu';
    head.textContent='Captain’s report · '+captainNotes.length+(captainNotes.length===1?' order':' orders');
    menu.append(head);
    for(const line of captainNotes){
      const entry=document.createElement('p');entry.textContent=line;menu.append(entry);
    }
    box.append(menu);
  }
  if(!visiting)offerForecast(s,current,$('actions'));
  if(!visiting)offerDecision(s,current,$('actions'));
  $('actions').classList.toggle('compact',$('actions').childElementCount>=3);
  $('tip').textContent=visiting?'Visit · No orders needed':$('tip').textContent;
  draw(performance.now());
}
// The canvas and the text-only field notes may repeat a chapter button.
// Use its final handler, including the same forecast or last-chance review.
traceRoute($('view'),()=>current,sceneAction);
function sceneAction(cmd){
  const choice=[...$('actions').children].find(b=>b.dataset.act==='step-'+cmd);
  if(choice)choice.click();
  else act('step-'+cmd);
}
function act(id,focus=null){
  if(id.startsWith('step-')&&current){
    if(play(s,current,id.slice(5))){
      lastKeepsake=current.keepsake;
      if(!s.age.active){
        captainNotes=current.captainNotes;current=null;rememberArrival(s);
        const id=s.age.notice;
        if(celebration(id,s.age.results[id]))s.age.notice=id+'Welcome';
      }
      save();show();
      if(connected(current?.id)||current?.id==='exchange')$('orders').scrollTop=0;
    }
    return;
  }
  lastKeepsake=null;captainNotes=null;
  if(id==='visit'&&current&&!visiting){s.age.active=null;current=null;save();show();return}
  if(id.startsWith('open-')){start(id.slice(5));return}
  if(id==='equipment'){
    locker(s,start,save,null,focus);
    return;
  }
  if(id==='regional'){regional(s,start,save);return}
  if(id==='ascent'){desk.open('ascent');return}
  if(id==='stationBook'){openPavilion(s,start,()=>act('book'));return}
  if(id==='legacyBook'){info('Age III · Connection',[connectionSummary(s),...inheritance(s)].filter(Boolean).join('\n\n'));return}
  if(id==='training'){guild(s,start,save);return}
  if(id==='book'){chapters(s,start,returnToTown);return}
  if(id==='fresh'){switchTown();return}
  if(id==='stay'||id==='continue'){
    const party=celebrating();
    s.age.legacy=false;
    s.age.notice=party&&s.age.notice!==party.id?party.source:null;
    save();show();return;
  }
  if(id==='belfry'||id==='generator'){
    leaveFor('./'+id+'.html'+(id==='belfry'&&s.car?'?sail=again':''));
    return;
  }
  if(id==='festival'){promenade(true);return}
  if(id==='visit'){visiting=!visiting;festival=festivalHeard=false;district='town'}
  else if(id==='assign')picking=true;
  else if(id==='back')picking=false;
  else{
    picking=false;
    if(id.startsWith('tunnel-')){
      const next=advanceTunnel(s.step,id.slice(7));
      if(tunnelSteps.includes(next))s.step=next;
      else move(s,next);
    }else move(s,id);
    save();
  }
  show();
}
let shownLedger='';
$('makeGoods').onclick=()=>desk.open('fabrication');
function journalStores(){
  $('makeGoods').hidden=!s.car;
  if(s.car)$('makeGoods').textContent='Industry workshop · '+worksStock(s)+' →';
  const html=ledgerHTML(s)+industryLedger(s);
  if(html===shownLedger)return;
  const box=$('storeLedger');
  const focused=document.activeElement?.closest('#storeLedger [data-stock]')?.dataset.stock;
  const expanded=new Set([...box.querySelectorAll('details[open]')].map(row=>row.dataset.stock));
  box.innerHTML=shownLedger=html;
  for(const row of box.querySelectorAll('details')){
    row.open=expanded.has(row.dataset.stock);
    if(focused===row.dataset.stock)row.querySelector('summary').focus({preventScroll:true});
  }
}
function openJourneys(){
  journal();
  const page=$('log').querySelector('[data-journeys]');
  if(!page)return;
  page.closest('details').open=true;
  page.scrollIntoView({block:'start'});
}
function journal(page='overview'){
  const who=actor();
  const entry=(title,body)=>{
    const p=document.createElement('p');p.textContent=body;
    return '<section><h3>'+title+'</h3>'+p.outerHTML+'</section>';
  };
  const stage1=s.ending?(s.ending==='keeper'?'Pipkin joined the ferry crew.':'The keeper’s ring lights the quay.'):'Free the keeper and recover a pair of gears.';
  const stage2=s.second?'A guild apprentice keeps the forge running.':s.landing?s.age.results.reedbank?'Lysa is home. Train Fen at the foundry.':'Visit Reedbank and bring Lysa home.':'Reopen Reedbank and bring the founder home.';
  const stage3=s.car?firstCar(s)+' · Age I complete.':s.third?'Ride the first train.':s.power?s.age.results.signal?'Fit the signal contact.':'Power two districts at the signal house.':s.second&&!s.age.results.survey&&!s.leader?'Survey the missing road with Pip.':s.second&&!s.tunnel?'Explore the tunnel for the signal key.':'Restore the power at the riverworks.';
  const scouting=who?who.name+' · Skill '+who.skill+' · Luck '+who.luck+'\nRolled '+s.roll+' against a '+(s.chance??odds(who,s))+'% chance. ':'You led the search. ';
  const tunnelLine=s.tunnel?scouting+(s.age.riverNotes?.sign?'The crew found the key. Pip recovered the sign later.':s.sign?'The sign came home with '+s.salvage+' timber.':'The crew brought the key home without the sign.'):
    s.found?'A new tunnel is waiting for orders. Regular hauls continue.':'Familiar routes run on their own. The crew will flag new discoveries.';
  const kit=outfit(s);
  const step=campaignStep(s);
  const brief=step?'Main story · '+step.title+' — '+step.line:s.age.results.cStation?'✓ Age III main line complete · High Station is open.':'✓ Industry complete · Sign the exchange to open Connection.';
  $('log').innerHTML='<p class="nextjob">'+brief+'</p>'+
    entry('The restoration · '+bellCount(s)+' / 3 bells','1 · '+stage1+'\n2 · '+stage2+'\n3 · '+stage3)+
    entry('Field equipment',[
      s.age.results.forge?.summary,
      s.orin?standards[outfit(s).standard].name:'',
      kit.pattern?gearGuide(s,kit.pattern).patternLine:'',
      ...Object.entries(relics).filter(([id])=>kit[id]).map(([id,item])=>item[1]+' · '+gearGuide(s,id).personal)
    ].filter(Boolean).join('\n')||'Take a guild job to earn your first keepsake.')+
    entry('The guild',tunnelLine+'\nScouts have a 14% base chance plus 10 points per skill and 6 per luck. Equipment can improve those odds. A lower roll is better.')+
    entry('When you’re away','Supplies accumulate to their limits. Choices wait, fights pause and unfinished work carries over. Moves save here first. Use the cloud button to save both towns before changing devices.');
  const {signal,departure}=s.age.results;
  function note(heading,content){
    const block=document.createElement('section');
    const h=document.createElement('h3'),p=document.createElement('p');
    h.textContent=heading;p.textContent=content;block.append(h,p);$('log').append(block);
  }
  const early=[...$('log').querySelectorAll('section')];
  if(s.car){
    const ceremonies=document.createElement('button');
    ceremonies.className='solid townAges';
    ceremonies.textContent='Bellwater through the ages · Replay & compare';
    ceremonies.onclick=()=>desk.open('turnings');
    $('log').firstElementChild.after(ceremonies);
  }
  const industryFrom=$('log').children.length;
  if(s.car){
    const r=s.age.results;
    note('Industry · Standing orders',opening(s)+' Small survey shipments and practice are free. Major loads cost extra on a first visit. See Stores for current prices and crew discounts.');
    note('The traveling bell · Dedications',projects.map(p=>industryTitle(p.bell)+' · '+bellLine(s,p.bell)).join('\n'));
    for(const p of projects){
      const history=p.ids.filter(id=>r[id]).map(id=>industryTitle(id)+' · '+r[id].summary+' '+optionalRecord(id,r[id]));
      if(history.length)note(p.name,history.join('\n'));
    }
    if(ageComplete(s))note('To Connection',inheritance(s).join('\n'));
    if(r.exchange){
      const terms=agreements[signedAgreement(s)];
      if(terms){
        note(terms.name,terms.brake);
        const more=document.createElement('details'),toggle=document.createElement('summary');
        toggle.textContent='Show later help · includes story details';
        more.className='journalPast choiceEffects';
        more.append(toggle,terms.chapter+' '+terms.flood+' Departure rehearsal · '+terms.air);
        $('log').lastElementChild.append(more);
      }
      if(Array.isArray(r.exchange.notes))note('The partner letters',r.exchange.notes.flatMap(row=>Array.isArray(row)?row.slice(0,2):[]).join('\n'));
      const ids=localJourneyIds(r.exchange);
      const pages=Array.from({length:4},(_,i)=>{
        const trip=localJourney(i);
        if(!ids.includes(i))return 'Trip '+(i+1)+' · Run the local train on a free replay.';
        const signed=r.exchange.local?.includes(i);
        const text=signed&&r.exchange.notes?.[i]?.[2]||trip.text;
        return trip.title+(signed?' · First timetable':' · Replay')+'\n'+text;
      });
      note('Local journeys · '+ids.length+'/4',pages.join('\n\n'));
      const page=$('log').lastElementChild;
      page.dataset.journeys='';
      if(!current&&ids.length<4&&available(s,'exchange')){
        const replay=document.createElement('button');
        replay.className='solid';
        replay.textContent=(s.age.files.exchange?'Resume':'Replay')+' the first exchange · Free';
        replay.onclick=()=>{$('journal').close();start('exchange')};
        page.append(replay);
      }
    }
  }
  const industry=[...$('log').children].slice(industryFrom).filter(e=>e.tagName==='SECTION');
  if(signal)note('The signal house',signal.summary);
  const additions=riverLines(s);
  if(additions.length)note('Later river journeys',additions.join('\n'));
  if(departure){
    note('The first timetable',departure.summary);
    departure.stories?.forEach((story,i)=>{
      const stops=(departure.delivered||[]).filter(a=>a.to===i+1);
      note(['Locks','Orchard','Ridge','Reedbank'][i],[story,...stops.map(a=>a.line)].join('\n'));
    });
  }
  const collapse=(title,sections)=>{
    if(!sections.length)return;
    const group=document.createElement('details'),summary=document.createElement('summary');
    group.className='journalPast';summary.textContent=title;
    group.append(summary,...sections);$('log').append(group);
  };
  const rest=[...$('log').querySelectorAll('section')].filter(item=>!industry.includes(item)&&!early.includes(item));
  if(s.car)collapse('Age II · Railway, dedications and exchange',industry);
  const firstAge=[early[0],early[2],...rest];
  if(s.car){
    const catchUp=document.createElement('button');
    catchUp.className='solid';catchUp.textContent='Catch up on Age I';
    catchUp.onclick=()=>desk.open('retrospect');
    firstAge.unshift(catchUp);
  }
  collapse('Age I · Three bells and first departure',firstAge);
  collapse('Field equipment',[early[1]]);
  collapse('While you’re away',[early[3]]);
  routeJournal($('log'),s);
  if(page==='review')lookBack($('reviewPage'),s,{
    archive:age=>archive(s,start,age),chapters:()=>chapters(s,start,returnToTown),journeys:openJourneys,records:()=>journal(),quay:()=>journal('quay'),
    sketches:()=>$('journalSketches').click(),festival:()=>festivities.open(),atlas:()=>desk.open('atlas'),
    guild:()=>desk.open('hall'),catchup:()=>desk.open('retrospect'),
    family:()=>desk.open('family'),service:()=>desk.open('service'),research:()=>desk.open('research'),
    inventions:()=>desk.open('inventions'),gear:()=>locker(s,start,save)
  });
  const dialog=$('journal');
  $('guide').textContent=page==='review'?'What you might have missed':page==='quay'?'Waterfront guide':page==='stores'?'Production & consumption':
    ageLabel(s);
  for(const button of $('journalNav').children){
    const active=button.dataset.journal===page;
    button.setAttribute('aria-pressed',String(active));
    $(button.dataset.journal+'Page').hidden=!active;
  }
  journalStores();
  $('readingTip').hidden=page!=='quay'||!explainVisits(s.almanac,places);
  if(!$('readingTip').hidden)save();
  journalPlaces();
  showMenu(dialog,'journal',()=>()=>journal(page),dialog.open?'reset':'link')();
}
let guideSignature;
function journalPlaces(){
  const stops=Object.entries(places).map(([id,p])=>visitInfo(id,p));
  const priority=({id,status:q,ring})=>ring?-1:q.story==='new'?unread.indexOf(id):unread.length+(q.sketch?0:q.credit?1:2);
  stops.sort((a,b)=>priority(a)-priority(b));
  const w=s.almanac.weekly,remaining=w.goal-w.seen.length;
  $('visitHint').textContent='Tap a place to read. Only new stories get a star. Checks last one pennant round. '+
    (remaining?'Each flag earns weekly credit again. '+remaining+' more '+(remaining===1?'place':'places')+' to go.':'Pennants full. You can still read and sketch.');
  const festivalButton=$('journalFestival');
  festivalButton.disabled=!s.ending;
  festivalButton.textContent=s.ending?festivalAction(s)+' · Tap the towers under the lanterns':'The first bell opens the lantern festival';
  // Keep focus and scroll through clock ticks unless the list changes.
  const list=$('quayList');
  $('festivalBook').textContent=s.ending?festivalLabel(s)+'  ·  Invitations & keepsakes':'Festivals · See how to unlock each one';
  arrivals.guide(s);
  const signature=JSON.stringify(stops.map(o=>[o.id,o.p.label,o.details]));
  if(guideSignature===signature)return;
  guideSignature=signature;
  const focused=list.contains(document.activeElement)&&document.activeElement.dataset.stop;
  list.replaceChildren();
  for(const info of stops){
    const {id,p,icon,details}=info;
    const b=document.createElement('button'),note=document.createElement('small');
    b.dataset.stop=id;
    describePlace(b,info);
    b.textContent=icon+' '+p.label;
    note.textContent=details;
    b.append(note);
    b.onclick=()=>{$('journal').close();readPlace(id)};
    list.append(b);
    if(id===focused)b.focus({preventScroll:true});
  }
}
let riverTown,riverCount,riverLaunch,riverFacts;
function riverState(){
  const count=Object.keys(s.age.results).length;
  if(riverTown!==s||riverCount!==count||riverLaunch!==s.borough.launchOverride){
    riverTown=s;riverCount=count;riverLaunch=s.borough.launchOverride;riverFacts=currentFacts(s);
  }
  return riverFacts;
}
function draw(now){
  const t=still.matches?0:now/1000;
  if(current&&!visiting){
    const c=$('hall').getContext('2d');c.save();
    try{current.module.paint($('hall'),current.state,current.ctx,t)}finally{c.restore()}
  }else if(!visiting&&celebrating()){
    const {id}=celebrating();
    if(lastPainting!==id){
      paintIndustry($('hall'),id,s);
      lastPainting=id;
    }
    return;
  }else if(!visiting&&s.age.notice==='cStation'){
    if(lastPainting!==s.age.results.cStation){
      paintStation($('hall'),s.age.results.cStation.dedication==='freight',true);
      lastPainting=s.age.results.cStation;
    }
    return;
  }else if(!visiting&&(isBell(s.age.notice)||isAssignment(s.age.notice))&&s.age.results[s.age.notice]){
    if(lastPainting!==s.age.results[s.age.notice]){
      paintIndustry($('hall'),s.age.notice,s);
      lastPainting=s.age.results[s.age.notice];
    }
    return;
  }else if(!visiting&&investigating()){
    tunnel??=makeTunnel($('hall'));tunnel(s.step,t);
  }else if(visiting&&district!=='quay'){
    districtArt(s,district,t,light,districtState);
  }else{
    town(visiting?{...s,visit:true,festival,district}:s,t,light);
    if(!visiting&&s.age.results.cJunction)riverLayers($('hall'),riverState(),['night','dusk'].includes(light.phase),t);
    if(visiting&&!festival)hangKeepsakes($('hall'),s);
  }
  lastPainting=null;
}
let lastPainting=null;
function frame(now){
  if(!document.hidden&&!still.matches&&!$('festivals').open&&now-painted>=40){draw(now);painted=now}
  requestAnimationFrame(frame);
}
function sync(){
  if($('festivals').open)$('festivals').close();
  if($('folio').open&&$('pages').querySelector('[data-pack],[data-decision],.bellGallery,[data-depart],[data-route],[data-crossings],[data-policy]'))$('folio').close();
  s=loadTown();reading=null;lastKeepsake=null;captainNotes=null;current=s.age.active?openEpisode(s,s.age.active):null;
  if(current)visiting=false;
  picking=false;show();desk.arrive();
}
$('clue').onclick=()=>{
  if(!current||visiting)return;
  info(scene.title,scene.hint,guidance(current,scene,s.age.files[current.id]?.orders),scene.effects);
};
// Gear changes can affect the report underneath the open menu.
$('folio').addEventListener('close',()=>{if(s.age.notice&&!visiting&&!current)show()});
$('townMap').onclick=()=>desk.open('directory');
$('guild').onclick=()=>desk.open('hall');
let swipe;
$('view').addEventListener('pointerdown',e=>{
  swipe=e.isPrimary&&visiting&&!festival&&!e.target.closest('button')?e:null;
});
$('view').addEventListener('pointercancel',()=>{swipe=null});
$('view').addEventListener('pointerup',e=>{
  const start=swipe;
  swipe=null;
  if(!start||start.pointerId!==e.pointerId||!visiting||festival)return;
  const dx=e.clientX-start.clientX;
  if(Math.abs(dx)<44||Math.abs(e.clientY-start.clientY)>Math.abs(dx)*.6)return;
  const ids=['town',...districtState.open];
  promenade(false,ids[(ids.indexOf(district)+ids.length-Math.sign(dx))%ids.length]);
});
function returnToTown(){
  visiting=picking=festival=festivalHeard=false;
  current=null;
  if(s.age.active||s.age.notice){
    s.age.active=s.age.notice=null;
    save();
  }
  show();
}
$('openArchive').onclick=()=>archive(s,start);
$('chapters').addEventListener('archive',e=>archive(s,start,undefined,e.detail?.branch));
$('chapters').addEventListener('crossings',()=>crossings(s,start));
$('chapters').addEventListener('region',e=>regional(s,start,save,e.detail));
$('chapters').onclick=()=>chapters(s,start,returnToTown);
$('prestige').onclick=$('openPavilion').onclick=()=>openPavilion(s,start,()=>chapters(s,start,returnToTown));
$('help').onclick=()=>journal();
$('stores').onclick=()=>journal('stores');
$('storeOrders').onclick=()=>desk.open('works');
$('visitList').onclick=()=>journal('quay');
$('visitService').onclick=()=>desk.open('serviceQuay');
for(const tab of $('journalNav').children)tab.onclick=()=>journal(tab.dataset.journal);
$('journalFestival').onclick=()=>{$('journal').close();promenade(true)};
$('visitFestival').onclick=()=>{
  if(!festival)festivities.open();
  else if(!festivalHeard)readPlace('towers');
  else promenade();
};
$('festivalBook').onclick=$('almanacFestivals').onclick=()=>festivities.open();
$('visit').onclick=()=>act('visit');
window.addEventListener('storage',e=>{if(e.key===townKey&&e.newValue!==JSON.stringify(s))sync()});
window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||document.querySelector('main').hidden)return;
  // Returning from another app must not invalidate open menu callbacks or
  // take the player out of a visit. External writes have a storage listener.
  if(elapse(s))save();
  show();
  if(!visiting&&!picking)desk.arrive();
});
setInterval(()=>{
  if(document.hidden)return;
  if(elapse(s)){save();show();return}
  const before=light;
  tickClock();
  if(still.matches&&(light.minutes!==before.minutes||light.weather!==before.weather))draw(performance.now());
},30000);
save();show();desk.arrive();
requestAnimationFrame(frame);
