import {currentForge} from './river-notes.js?v=54';
import {currentRecord} from './review-replays.js?v=54';
import {localJourneyIds,localJourney} from './exchange.js?v=54';
import {waterfrontLife,waterfrontLine} from './ambient.js?v=25';
import {residents} from './borough.js?v=54';
import {familyView} from './family.js?v=25';
import {festivalLine,neighbors} from './settlement.js?v=38';
import {stationLife,inheritance,projects,beneficiary,isBell,route} from './industry.js?v=54';
import {placeStatus} from './almanac.js?v=34';
import {projects as civicProjects} from './projects.js?v=34';
import {launchPolicy} from './launch-policy.js?v=42';

export const bellCount=s=>Number(!!s.ending)+Number(s.second)+Number(s.third);
export const firstCar=s=>s.car==='people'?'Passenger coach':'Freight wagon';

const main=['cJunction','cRide','cCount','cSignature','cStation'];
const arrivals={
  mill:'mill',reedbank:'landing',forge:'workshop',survey:'survey',departure:'timetable',
  seam:'landing',kiln:'mill',gear:'drive',yard:'yard',apprentice:'workshop',shift:'workshop',
  pass:'survey',convoy:'watch',trial:'station',exchange:'station',
  cHearthKey:'school',cBrassNetwork:'receiver',cCouncilExchange:'civic',cRidge6:'contour'
};
export function storyStop(id){
  if(isBell(id))return 'traveling';
  if(main.includes(id))return 'regional';
  return Object.hasOwn(arrivals,id)?arrivals[id]:null;
}

// The mine's first return can be opened even by a town whose original
// skiff has since joined the regional service. No new stop or reward.
export function ironfallArrival(s){
  const seam=s.age.results.seam;
  if(!seam)return null;
  const spring=seam.vein==='spring';
  return {label:'Ironfall landing',source:'seam',story:spring?'cistern':'vein',line:spring?
    'An empty water cart rolls off the ferry. Ivo has sent the last one back. The cistern fills overnight now.':
    'Nia rubs the red dust from a casting bar. “Up there it was a whole hill.” Fen saves the cleanest two bars for the new gear.'};
}
export const arrivalPending=s=>!!s.age.results.seam&&!s.almanac.lanternArrival;
export function rememberArrival(s){
  const id=s.age.notice;
  if(!storyStop(id)||!s.age.results[id])return;
  if(id==='seam')delete s.almanac.arrival;
  else s.almanac.arrival=id;
}
export function acknowledgeArrival(s,id='seam'){
  if(id==='seam'&&arrivalPending(s))s.almanac.lanternArrival=true;
  else if(id&&id===s.almanac.arrival)delete s.almanac.arrival;
  else return false;
  return true;
}
export function latestArrival(s,places,unread){
  if(arrivalPending(s))return 'seam';
  const id=s.almanac.arrival,stop=storyStop(id);
  return stop&&places[stop]?.source===id&&unread.includes(stop)?id:null;
}

// Give one place the lead, never a queue of popups. The active report
// leads, then named arrivals in reverse order, then ambient observations.
export function newStories(s,places){
  const order=Object.keys(s.age.results);
  const priority=id=>{
    const {source}=places[id];
    if(!source)return -1;
    const rank=source===s.age.notice?order.length:order.indexOf(source);
    return rank*2+Number(id===storyStop(source));
  };
  return Object.keys(places).filter(id=>placeStatus(s.almanac,id,places[id]).story==='new')
    .sort((a,b)=>priority(b)-priority(a));
}

// Keep the first report readable in the same visit. A vote changes the
// edition, never the location, sketch target, arrival or weekly credit.
function councilEchoes(map,{quayVote,shift,pipe,valleyVote}){
  function add(place,decision,line){
    if(!place)return;
    place.story+='-'+decision;
    place.line+=' '+line;
  }
  if(quayVote==='yard')add(map.home,quayVote,'At Nell’s open yard a child launches a boat patched with seven kinds of wood.');
  if(quayVote==='pilots')add(map.home,quayVote,'Orin’s night pilots notch the stakes so even a wet thumb can read the depth.');
  if(shift==='evening')add(map.yard,shift,pipe?
    'Fen rows the rescue skiff home. Both windows are lit. His supper is still hot.':
    'Fen is first off the bench. The apprentices take the rescue skiff out for the joy of rowing.');
  if(shift==='trial')add(map.yard,shift,pipe?
    '“I still wanted a rest.” Fen grins. Tess has stamped his initial on the safety brake he made.':
    '“I voted for a rest,” says Fen, fitting a brake to Tess’s hoist. “The basket needs one too.”');
  if(shift==='pipe')add(map.yard,shift,'Fen wanted the evening off. His relief valve now lets the fitters shut down one hall at a time.');
  if(valleyVote==='kitchens')add(map.line,valleyVote,'Each valley kitchen adds a handful of grain to the pot. The last stop gets the thickest soup.');
  if(valleyVote==='relays')add(map.line,valleyVote,'A lantern flashes twice. The guard passes a brass key through the carriage window.');
}

// A stop earns pennant credit by location. Its story changes only for a
// distinct scene, independent of its coordinates, weather or copy edits.
export function waterfront(s,light,festival=false){
  const map={};
  const stop=(id,x,y,label,story,line)=>{map[id]={x,y,label,story,line}};
  stop('mill',86,91,'The mill',s.wheel||'spell',s.wheel?'The '+(s.wheel==='oak'?'oak':'patched')+' paddles turn. Each hour the mill sets one sack of flour aside for the village.':'Mara’s palms are green with light. The minute she looks away, the paddles stop.');
  const family=familyView(s),life=waterfrontLife(s,light);
  const scene=!life.mara?'away-'+life.activity:life.activity==='steel'?'steel':family.visitKey;
  stop('family',35,125,'Mara and Nia',scene,waterfrontLine(s,light,family.visit,life));
  if(s.life.home){
    const row=s.life.home==='row';
    stop('home',row?19:323,row?68:157,'The boatbuilders',s.life.home,neighbors(s).find(([name])=>name.includes('Nell'))[1]);
  }
  stop('towers',276,42,'Bell towers','bells-'+bellCount(s),['The towers are silent. Only the bell upriver is ringing.','One bell calls out across the crossing.','Two bells ring. A third note echoes from below.','All three bells ring. The apprentice can hear them even over the sound of the forge.'][bellCount(s)]);
  if(festival){
    map.towers.story=['festival',s.ending,s.age.results.cCount?'viaduct':s.car?'rail':s.second?'foundry':'spoon',s.life.home||'lantern'].join('-');
    map.towers.line=festivalLine(s);
  }
  const {reedbank,survey}=s.age.results,forge=currentForge(s);
  const sponsors=projects.map(({bell})=>{
    const note=s.age.results[bell];
    if(note?.summary)return note.summary.split(' · ')[0];
    const house=note&&beneficiary(bell,note.choice);
    return Array.isArray(house)?house[0]:null;
  }).filter(Boolean);
  if(sponsors.length)stop('traveling',311,83,'The traveling bell','rim-'+sponsors.length,'Names on the rim · '+sponsors.join(' · '));
  if(reedbank)stop('workshop',283,158,'Lysa’s workshop',forge?(forge.masterwork?'master-':'fen-')+(forge.emblem==='handprint'?'hand':'wheel'):'sorting',forge?(forge.masterwork?'Fen has stamped a little star into every masterwork. ':'Fen is running the furnace. ')+(forge.emblem==='handprint'?'A small palm print marks the clapper.':'A tiny wheel turns in the brass.'):'Lysa is sorting the metal by ear. Each piece rings at a different pitch.');
  const mapped=survey?.hamlet||s.age.riverNotes?.hamlet,both=survey?.both||s.age.riverNotes?.both;
  if(survey)stop('survey',353,68,'Pip’s survey',mapped?'hamlet':both?'routes':'chart',mapped?'A tiny fern grows out of the corner of the chart. Lowfern has an address again.':both?'Two ways through the valley, all the way to the signal watch.':'Pip hangs a dry chart by the fire and starts another.');
  if(s.orin)stop('landing',170,145,'The landing',reedbank?.charter||s.landing||(s.ending?'measuring':'loaf'),reedbank?.charter?({freight:'The market ferry is low in the water. Una has sent the timber she promised.',orchard:'The first launch smells of pears and warm flour from Sol’s orchard.',school:'Orin helps the youngest pupils count the rings in his rope. Ren calls them in for their lesson.'})[reedbank.charter]:s.landing?'Another skiff unloads ore at the '+(s.landing==='mill'?'mill landing.':'quay.'):s.ending?'Orin is measuring the landing for a ferry. He marks the length of the new boat with his oar.':'Orin has saved half a loaf for the ride to the belfry.');
  if(s.ending)stop('crossing',335,134,'The crossing',s.ending,s.ending==='keeper'?'Pipkin counts each passenger twice, once with each claw.':'The gold lamp turns river mist into a path of light.');
  // Older towns may have the first train but no detailed expedition log.
  // Keep their sketches reachable without inventing a charter or a booking.
  if(s.car&&!reedbank)stop('workshop',283,158,'The workshop','forge','A row of tiny brass bells hangs above the door. Fen plays a tune on them with the tip of a nail.');
  if(s.car&&!survey)stop('survey',353,68,'Pip’s survey','river','Pip marks the high water line. Nia holds a second map beneath it, turned to face the river.');
  if(s.car||s.age.results.departure){
    const book=s.age.results.departure||{},last=book.delivered?.at(-1);
    const delivery=last?.line?'delivery-'+last.from+'-'+last.id:null;
    stop('timetable',218,105,'The timetable',book.ina||delivery||'first-car',book.ina?'Ina’s post comes by rail now. '+(book.ina==='seat'?'She has a ticket of her own.':'Pip is learning her route.'):last?.line||'The first timetable is still pinned above the steps. Someone has added “Wait for Orin” in green pencil.');
    const stamp=book.stamp||'first-car';
    stop('drawing',244,32,'Nia’s drawing',stamp,({wheel:'A waterwheel and a tiny silver fish. “This is where it started.”',bell:'Three bells. Three lines of ripples, all the way to the far bank.',rail:'The railway runs off the edge of the paper. Nia brings another sheet.'})[stamp]||'Mara holds the paper still while Nia draws the first train. Both their thumbs are green with ink.');
  }
  const r=s.age.results;
  // Keep the same sketch and pennant stops. A new first report can change
  // the story there even after the player has checked it this week.
  if(r.seam){
    const first=ironfallArrival(s);
    map.landing={x:170,y:145,...first};
    if(r.exchange){
      map.landing.story=first.story+'-exchange';
      map.landing.line=r.seam.vein==='spring'?
        'Ironfall’s blue cart returns under the new pennant. The cistern still holds. The cart is full of letters for Larkspur.':
        'A green cord binds two iron bars under the new pennant. Fen is sending the first set of ferry hinges back to Ironfall.';
    }
  }
  if(r.kiln)stop('mill',86,91,'The mill',r.kiln.salvage==='wax'?'kiln-wax':'kiln-flux',r.kiln.salvage==='wax'?
    'Ivo has pressed a little wax tooth into the mill door. Everyone coming in puts a thumb beside it for luck.':
    'Two blue jars stand on the mill sill. In the sun, the crystals throw little squares of light across the rafters.');
  if(r.apprentice){
    const bypass=r.apprentice.method==='adapt',lead=r.shift?.operator;
    const line=lead==='ivo'?'Ivo brings a box for broken parts. By the end of Jo’s watch the box is empty.':
      lead==='fen'?'The third bell sounds. Fen makes a mark in the book. Across the water Jo raises her lamp in reply.':
      bypass?'A belt snaps. Jo slips a spare around the small wheel without missing a stroke. Fen watches from the ferry.':
      'The shuttle falls silent. Jo lifts a bent pin out of the guide and rings the all-clear herself. Fen keeps walking home.';
    stop('workshop',283,158,lead?'The night crew':'Jo’s bench',lead?'shift-'+lead:'jo-'+(bypass?'adapt':'pause'),line);
  }
  if(r.pass){
    const steep=r.pass.road==='gallery',found=currentRecord('pass',r.pass).discoveries||[];
    stop('survey',353,68,'Nia’s high pass',steep?'pass-gallery':'pass-shelf',
      (steep?'Nia draws the last mile in dotted ink. “Here we go under the mountain.”':'The new line clings to the edge of Nia’s map. “We’re above the clouds here.”')+
      (found.includes(2)?' Six letters stand beside the last station. HALLOW.':found.includes(0)?' A paw print crosses the page.':' Pip weights the corners with brass tacks.'));
  }
  if(r.gear)stop('drive',117,45,'The second drive',r.gear.drive,r.gear.drive==='speed'?'The light carts come in pairs now. Nobody runs to catch one anymore.':'A wagon of ore rolls up the bank. The oxen stand in the shade.');
  if(r.yard)stop('yard',225,153,'The cinder lots',r.yard.civic,r.yard.civic==='glass'?'There are tomatoes on the vines in winter. Sol breaks one open for you.':'A long row of work boots stands under the eaves of the evening baths.');
  if(r.yard&&(s.borough?.pipe||s.life.heat==='share'))stop('yard',225,153,'The two halls',s.borough?.pipe?'two-pipes':'shared-heat',
    s.borough?.pipe?'The new pipe knocks twice as both valves open. The late shift passes the baskets of warm tomatoes along the line of boots.':
      'While the night crew wash, Sol checks the return line. By morning there will be steam under the seedlings again.');
  const last=localJourneyIds(r.exchange).at(-1);
  if(last!==undefined){
    const signed=r.exchange.local?.includes(last)&&r.exchange.notes?.[last]?.[2];
    stop('local',103,144,'Local train','train-'+last,signed||localJourney(last).text);
  }
  if(r.convoy)stop('watch',75,53,'The last watch',r.convoy.freed?'free':'brake',r.convoy.freed?'Hallow stands by the empty car. The children have taught the watcher to wave.':'Tess taps the new brake shoes. A glint of blue crosses the iron.');
  if(r.trial&&!r.exchange)stop('station',46,29,'High station',r.lineBell?.choice||r.trial.link,stationLife[r.lineBell?.choice]||inheritance(s)[0]);
  if(r.exchange){
    const office=r.exchange.office;
    const line=office==='Ironfall workshop'?'Brin files a little brass key at the station bench. The teeth fit the workshop at both ends of the line.':
      office==='Larkspur workshop'?'The lift stops at the station window. A child trades a parcel of slates for the first page of tomorrow’s lesson.':
      office==='Shared dispatch office'?'Two inkpots stand on the same desk. The first letter goes up in copper and comes back with a line of green.':
      'The station clock has a new hand. Once a year, when the apples turn red, it points to the first market train.';
    stop('station',46,29,office||'High station','exchange-'+(r.trial?.link||'line'),line+' '+(stationLife[r.lineBell?.choice]||''));
  }
  if(s.sign||s.third||s.borough?.valleyVote)stop('line',153,72,'The old line',s.sign?'sign':s.car||'tracks',s.sign?'Reedbank →  ·  Last train after the third bell.':s.car?firstCar(s)+' · The first car rattles along the ridge.':'Old rails glitter between the trees.');
  for(const r of residents(s,light))stop(r.id,r.x,r.y,r.label,r.story,r.line);
  stop('arch',146,108,'River arch',light.phase,{
    dawn:'The mist gathers beneath the arch. Nia draws the bridge by following the gaps in the white.',
    morning:'Every swallow that dives through the arch seems to bring another one back.',
    afternoon:'The current carries a line of leaves under the bridge. One turns back in the eddy.',
    dusk:'The last sunlight comes all the way through the arch and touches the mill steps.',
    night:'Nia finds a second moon under the arch. The river takes a bite out of it.'
  }[light.phase]);
  const projectsDone=main.map(id=>r[id]);
  const step=projectsDone.findLastIndex(p=>p?.summary)+1;
  if(step){
    const [x,y,label]=[[53,119,'The junction clock'],[151,94,'The other boat'],[149,30,'The answering line'],[36,13,'Chapter pennant'],[242,140,'The first ordinary return']][step-1];
    stop('regional',x,y,label,'regional-'+step,projectsDone[step-1].summary);
  }
  if(r.cHearthKey){
    const chart=r.cHearthKey.hearthHeir==='nia';
    stop('school',107,128,'The day school',chart?'river':'bench',chart?
      'Mara has drawn the river upside down. Nia’s pupil is the first to laugh. “Only if you’re going out,” says Mara.':
      'Jo’s pupil fits a second handle on the school door. Mara tries it from outside and waits for a knock from within.');
  }
  if(r.cBrassNetwork){
    const low=r.cBrassNetwork.brassService==='river';
    stop('receiver',low?191:300,low?99:39,'The listening post',low?'river':'ridge',low?
      'The warning reaches the ferry stove. Orin puts out a lantern for the little survey party.':
      'A copper fan turns before the gust hits. The next trolley clears the exposed track in time.');
  }
  const launch=launchPolicy(s);
  if(launch){
    const clinic=launch==='ward';
    stop('civic',303,143,clinic?'The clinic launch':'The traveling library',clinic?'clinic':'library',clinic?
      'The nurse unrolls a bandage. A child on the dock holds the other end very still.':
      'The library boat docks low in the water. A queue of children waits with books of their own to send back.');
  }
  if(r.cRidge6)stop('contour',205,20,'Wisp’s cairn','snow','Three stones balance on the ridge. A fourth flickers in and out over the snow.');
  for(const p of civicProjects){
    if(!p.place)continue;
    const dedication=p.choices.find(c=>s.board?.built?.[p.id]===c.id);
    if(dedication)stop(...p.place,dedication.name,dedication.id,dedication.visit);
  }
  // A newer signed report can replace the story on the same mooring.
  if(r.mill&&s.wheel)map.mill.source='mill';
  if(r.reedbank?.charter&&map.landing&&!r.seam)map.landing.source='reedbank';
  if(r.reedbank)map.workshop.source=r.forge?'forge':'reedbank';
  if(r.survey)map.survey.source='survey';
  if(r.departure)map.timetable.source=map.drawing.source='departure';
  for(const id of [...route,...main.slice(0,step),'cHearthKey','cBrassNetwork','cCouncilExchange','cRidge6']){
    const place=map[storyStop(id)];
    if(r[id]&&place)place.source=id;
  }
  if(r.exchange&&r.seam)map.landing.source='exchange';
  if(map.local)map.local.source='exchange';
  if(s.borough)councilEchoes(map,s.borough);
  return map;
}
