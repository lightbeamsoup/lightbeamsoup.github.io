import {waterfrontLife,waterfrontLine} from './ambient.js?v=25';
import {residents} from './borough.js?v=27';
import {familyView} from './family.js?v=25';
import {festivalLine,neighbors} from './settlement.js?v=27';
import {stationLife,inheritance,projects} from './industry.js?v=30';

export const bellCount=s=>Number(!!s.ending)+Number(s.second)+Number(s.third);
export const firstCar=s=>s.car==='people'?'Passenger coach':'Freight wagon';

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
    map.towers.story=['festival',s.ending,s.car?'rail':s.second?'foundry':'spoon',s.life.home||'lantern'].join('-');
    map.towers.line=festivalLine(s);
  }
  const {reedbank,forge,survey}=s.age.results;
  const sponsors=projects.flatMap(p=>s.age.results[p.bell]?.summary?[s.age.results[p.bell].summary.split(' · ')[0]]:[]);
  if(sponsors.length)stop('traveling',311,83,'The traveling bell','rim-'+sponsors.length,'Names on the rim · '+sponsors.join(' · '));
  if(reedbank)stop('workshop',283,158,'Lysa’s workshop',forge?(forge.masterwork?'master-':'fen-')+(forge.emblem==='handprint'?'hand':'wheel'):'sorting',forge?(forge.masterwork?'Fen has stamped a little star into every masterwork. ':'Fen is running the furnace. ')+(forge.emblem==='handprint'?'A small palm print marks the clapper.':'A tiny wheel turns in the brass.'):'Lysa is sorting the metal by ear. Each piece rings at a different pitch.');
  if(survey)stop('survey',353,68,'Pip’s survey',survey.hamlet?'hamlet':survey.both?'routes':'chart',survey.hamlet?'A tiny fern grows out of the corner of the chart. Lowfern has an address again.':survey.both?'Two ways through the valley, all the way to the signal watch.':'Pip hangs a dry chart by the fire and starts another.');
  if(s.orin)stop('landing',170,145,'The landing',reedbank?.charter||s.landing||(s.ending?'measuring':'loaf'),reedbank?({freight:'The market ferry is low in the water. Una has sent the timber she promised.',orchard:'The first launch smells of pears and warm flour from Sol’s orchard.',school:'Orin helps the youngest pupils count the rings in his rope. Ren calls them in for their lesson.'})[reedbank.charter]:s.landing?'Another skiff unloads ore at the '+(s.landing==='mill'?'mill landing.':'quay.'):s.ending?'Orin is measuring the landing for a ferry. He marks the length of the new boat with his oar.':'Orin has saved half a loaf for the ride to the belfry.');
  if(s.ending)stop('crossing',335,134,'The crossing',s.ending,s.ending==='keeper'?'Pipkin counts each passenger twice, once with each claw.':'The gold lamp turns river mist into a path of light.');
  if(s.age.results.departure){
    const book=s.age.results.departure;
    const last=book.delivered.at(-1);
    stop('timetable',218,105,'The timetable',book.ina||'delivery-'+last.from+'-'+last.id,book.ina?'Ina’s post comes by rail now. '+(book.ina==='seat'?'She has a ticket of her own.':'Pip is learning her route.'):last.line);
    stop('drawing',244,32,'Nia’s drawing',book.stamp,({wheel:'A waterwheel and a tiny silver fish. “This is where it started.”',bell:'Three bells. Three lines of ripples, all the way to the far bank.',rail:'The railway runs off the edge of the paper. Nia brings another sheet.'})[book.stamp]);
  }
  const r=s.age.results;
  // Keep the same sketch and pennant stops. A new first report can change
  // the story there even after the player has checked it this week.
  if(r.seam){
    const spring=r.seam.vein==='spring';
    stop('landing',170,145,'Ironfall landing',spring?'cistern':'vein',spring?
      'An empty water cart rolls off the ferry. Ivo has sent the last one back. The cistern fills overnight now.':
      'Nia rubs the red dust from a casting bar. “Up there it was a whole hill.” Fen saves the cleanest two bars for the new gear.');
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
    const steep=r.pass.road==='gallery',found=r.pass.discoveries||[];
    stop('survey',353,68,'Nia’s high pass',steep?'pass-gallery':'pass-shelf',
      (steep?'Nia draws the last mile in dotted ink. “Here we go under the mountain.”':'The new line clings to the edge of Nia’s map. “We’re above the clouds here.”')+
      (found.includes(2)?' Six letters stand beside the last station. HALLOW.':found.includes(0)?' A paw print crosses the page.':' Pip weights the corners with brass tacks.'));
  }
  if(r.gear)stop('drive',117,45,'The second drive',r.gear.drive,r.gear.drive==='speed'?'The light carts come in pairs now. Nobody runs to catch one anymore.':'A wagon of ore rolls up the bank. The oxen stand in the shade.');
  if(r.yard)stop('yard',225,153,'The cinder lots',r.yard.civic,r.yard.civic==='glass'?'There are tomatoes on the vines in winter. Sol breaks one open for you.':'A long row of work boots stands under the eaves of the evening baths.');
  if(r.yard&&(s.borough?.pipe||s.life.heat==='share'))stop('yard',225,153,'The two halls',s.borough?.pipe?'two-pipes':'shared-heat',
    s.borough?.pipe?'The new pipe knocks twice as both valves open. The late shift passes the baskets of warm tomatoes along the line of boots.':
      'While the night crew wash, Sol checks the return line. By morning there will be steam under the seedlings again.');
  if(r.exchange?.local?.length)stop('local',103,144,'Local train','train-'+r.exchange.local.at(-1),r.exchange.notes[r.exchange.local.at(-1)].at(-1));
  if(r.convoy)stop('watch',75,53,'The last watch',r.convoy.freed?'free':'brake',r.convoy.freed?'Hallow stands by the empty car. The children have taught the watcher to wave.':'Tess taps the new brake shoes. A glint of blue crosses the iron.');
  if(r.trial)stop('station',46,29,r.exchange?.office||'High station',r.lineBell?.choice||r.trial.link,stationLife[r.lineBell?.choice]||inheritance(s)[0]);
  if(r.exchange){
    const office=r.exchange.office;
    const line=office==='Ironfall workshop'?'Brin files a little brass key at the station bench. The teeth fit the workshop at both ends of the line.':
      office==='Larkspur workshop'?'The lift stops at the station window. A child trades a parcel of slates for the first page of tomorrow’s lesson.':
      office==='Shared dispatch office'?'Two inkpots stand on the same desk. The first letter goes up in copper and comes back with a line of green.':
      'The station clock has a new hand. Once a year, when the apples turn red, it points to the first market train.';
    stop('station',46,29,office||'High station','exchange-'+(r.trial?.link||'line'),line+' '+(stationLife[r.lineBell?.choice]||''));
  }
  if(s.sign||s.third)stop('line',153,72,'The old line',s.sign?'sign':s.car||'tracks',s.sign?'Reedbank →  ·  Last train after the third bell.':s.car?firstCar(s)+' · The first car rattles along the ridge.':'Old rails glitter between the trees.');
  for(const r of residents(s,light))stop(r.id,r.x,r.y,r.label,r.story,r.line);
  stop('arch',146,108,'River arch',light.phase,{
    dawn:'The mist gathers beneath the arch. Nia draws the bridge by following the gaps in the white.',
    morning:'Every swallow that dives through the arch seems to bring another one back.',
    afternoon:'The current carries a line of leaves under the bridge. One turns back in the eddy.',
    dusk:'The last sunlight comes all the way through the arch and touches the mill steps.',
    night:'Nia finds a second moon under the arch. The river takes a bite out of it.'
  }[light.phase]);
  const projectsDone=[r.cJunction,r.cRide,r.cCount,r.cSignature,r.cStation];
  const step=projectsDone.filter(Boolean).length;
  if(step){
    const [x,y,label]=[[53,119,'The junction clock'],[151,94,'The other boat'],[149,30,'The answering line'],[36,13,'Chapter pennant'],[242,140,'The first ordinary return']][step-1];
    stop('regional',x,y,label,'regional-'+step,projectsDone[step-1].summary);
  }
  return map;
}
