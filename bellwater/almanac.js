// The almanac belongs to one town. Only its home calendar issues work.
// Lighting, production time and the quest board never advance one another.
import {deviceZone,homeCalendar,validZone} from './clock.js';

export const colors={ember:'Ember',tide:'Tide',iris:'Iris'};
export const festivalAction=s=>s.almanac.answered?'Replay the Answering Bell':'Join the Answering Bell';
export function answerBell(s){
  if(!s.ending||s.almanac.answered)return false;
  s.almanac.answered=true;
  return true;
}

// Each page pairs two places the player can already visit. Save their
// stable IDs so that another bell, language or route cannot move the goal.
export const pages=[
  ['mill','family','The borrowed light','A curl of green ink runs from Mara’s hand to the wheel. Nia has drawn a fishing line over it.'],
  ['arch','towers','Upside-down bells','Below the stone arch are three more towers. Nia turns the page upside down to show you.'],
  ['landing','arch','The long oar','From the bridge, Orin’s wake looks like the feather on a very long pen.'],
  ['crossing','towers','Across the water','The bell’s echo reaches the quay a little late. Nia leaves a beat of white space.'],
  ['workshop','mill','Two kinds of music','Rings for the hammer strokes, long curves for the wheel. The last two marks touch.'],
  ['survey','arch','A second map','Pip marks the old high water line. Nia draws the river the way it must have been.'],
  ['line','towers','A line through the hills','Look carefully at the highest roof. A little thread of track slips behind it.'],
  ['timetable','landing','Connections','The timetable has a new row in green pencil. It reads “Wait for Orin.”'],
  ['drawing','family','A family resemblance','Mara holds the paper still. The hand in the drawing has the same patch of ink on its thumb.'],
  ['drive','mill','Teeth and paddles','Nia traces the two wheels on thin paper. Fold the page and their teeth meet.'],
  ['yard','workshop','Made here','Next to the plans for the new ward, Lysa presses a thumbprint in soot.'],
  ['watch','crossing','On watch','Two small figures face the river. Both have their backs to the artist.'],
  ['station','timetable','The next stop','A ticket stub sits in the fold. There is still a little room beyond the mountains.'],
  ['traveling','towers','The fourth voice','A bright little bell in the margin. It has no tower because it travels.'],
  ['family','arch','Skipping stones','Five rings on the water, one wider than the rest. Mara claims the fifth was hers.'],
  ['mill','towers','The measure of a town','Nia measures the towers in waterwheels. She has to tape a strip of paper to the top.']
];

const ids=new Set(pages.flatMap(([a,b])=>[a,b]).concat('local','home','porter','commons','regional'));
// Store the short edition IDs a player has actually opened. Returning to a
// previous shift or a previous time of day must not announce it again.
const editions=16;
const validEdition=v=>typeof v==='string'&&/^[a-z0-9-]{1,48}$/.test(v);
function readStories(raw){
  const stories={};
  for(const id of ids){
    const saved=raw?.[id];
    if(!Array.isArray(saved))continue;
    const keys=saved.filter(k=>validEdition(k)||(typeof k==='string'&&k.startsWith('?')&&validEdition(k.slice(1))));
    if(keys.length)stories[id]=[...new Set(keys)].slice(-editions);
  }
  return stories;
}
const hasColor=name=>typeof name==='string'&&Object.hasOwn(colors,name);
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const list=(items,allowed)=>Array.isArray(items)?[...new Set(items.filter(i=>allowed.has(i)))]:[];
function dated(record){
  const text=record?.since;
  return typeof text==='string'&&/^\d{4}-\d\d-\d\d$/.test(text)&&Number.isFinite(Date.parse(text));
}
export function readAlmanac(raw){
  const a={
    zone:validZone(raw?.zone)?raw.zone:deviceZone(),
    days:count(raw?.days),weeks:count(raw?.weeks),
    colors:hasColor(raw?.colors)?raw.colors:'ember',
    album:list(raw?.album,new Set(pages.map((_,i)=>i))),
    daily:null,weekly:null,answered:raw?.answered===true,readingTipSeen:raw?.readingTipSeen===true
  };
  const d=raw?.daily,w=raw?.weekly;
  if(dated(d)&&Array.isArray(d.targets)&&d.targets.length===2&&
     pages.some(([x,y])=>x===d.targets[0]&&y===d.targets[1])){
    a.daily={since:d.since,targets:d.targets.slice(),seen:list(d.seen,new Set(d.targets))};
  }
  if(dated(w)&&[4,5].includes(w.goal)){
    const seen=list(w.seen,ids).slice(0,w.goal);
    // Only the first few visits earn pennants. A later story still deserves
    // a check. Older towns may have recorded it as a sketch stop.
    const prior=a.daily?.since>=w.since?a.daily.seen:[];
    const extra=list(w.extra??prior,ids).filter(id=>!seen.includes(id));
    a.weekly={since:w.since,seen,extra,goal:w.goal,hung:seen.length===w.goal&&w.hung===true};
  }
  // Legacy saves may pass through a battle and be saved again before the
  // waterfront is built. Keep the missing field until places are available.
  if(raw?.stories||!(a.daily||a.weekly||a.album.length||a.answered||a.weeks))a.stories=readStories(raw?.stories);
  return a;
}

export const pageIndex=d=>pages.findIndex(([x,y])=>x===d.targets[0]&&y===d.targets[1]);
export function explainVisits(a){
  if(a.readingTipSeen||!Object.values(a.stories||{}).some(keys=>keys.some(k=>k.startsWith('?'))))return false;
  a.readingTipSeen=true;
  return true;
}
export const ready=w=>!w.hung&&w.seen.length===w.goal;
export function placeStatus({daily,weekly,stories},id,place){
  const sketch=daily.targets.includes(id)&&!daily.seen.includes(id);
  const visited=weekly.seen.includes(id)||!!weekly.extra?.includes(id);
  const credit=!visited&&weekly.seen.length<weekly.goal;
  const versions=stories?.[id]||[];
  const story=versions.includes(place.story)?'read':versions.includes('?'+place.story)?'unknown':'new';
  return {story,sketch,visited,credit};
}

// Older towns recorded locations, not the story playing there. A question
// mark applies to this edition only. Later changes can still light up.
function recoverStories(a,places){
  const prior=new Set([...(a.weekly?.seen||[]),...(a.weekly?.extra||[]),...(a.daily?.seen||[])]);
  for(const i of a.album)for(const id of pages[i].slice(0,2))prior.add(id);
  a.stories={};
  for(const [id,p] of Object.entries(places)){
    if(!ids.has(id)||!validEdition(p.story))continue;
    if(prior.has(id)||a.weeks)a.stories[id]=['?'+p.story];
  }
}

// An unfinished page stays even after years away. Once finished it can
// give way to the current period. There is no queue of missed work.
export function refresh(a,places,now=Date.now()){
  const {day,week}=homeCalendar(a.zone,now);
  const {daily:d,weekly:w}=a;
  const legacy=!a.stories;
  if(legacy)recoverStories(a,places);
  if(!d||(d.seen.length===2&&day>d.since)||d.targets.some(id=>!places[id])){
    const choices=pages.map((_,i)=>i).filter(i=>places[pages[i][0]]&&places[pages[i][1]]);
    const fresh=choices.find(i=>!a.album.includes(i));
    const last=d?pageIndex(d):-1;
    const index=fresh??choices.find(i=>i>last)??choices[0];
    a.daily={since:day,targets:pages[index].slice(0,2),seen:[]};
  }
  if(!w||w.hung&&week>w.since){
    a.weekly={since:week,seen:[],extra:[],goal:Math.min(5,Object.keys(places).length),hung:false};
  }
  return legacy||a.daily!==d||a.weekly!==w;
}

export function changeZone(a,zone,now=Date.now()){
  if(!validZone(zone)||zone===a.zone)return false;
  a.zone=zone;
  // Changing settings cannot reroll either quest or pay out twice.
  const {day,week}=homeCalendar(zone,now);
  if(a.daily&&day>a.daily.since)a.daily.since=day;
  if(a.weekly&&week>a.weekly.since)a.weekly.since=week;
  return true;
}

export function observe(a,places,id,now=Date.now()){
  let changed=refresh(a,places,now);
  const {daily:d,weekly:w}=a;
  if(Object.hasOwn(places,id)&&ids.has(id)){
    const key=places[id].story;
    if(validEdition(key)&&!a.stories[id]?.includes(key)){
      const previous=(a.stories[id]||[]).filter(k=>k!=='?'+key);
      a.stories[id]=[...previous,key].slice(-editions);
      changed=true;
    }
    if(d.targets.includes(id)&&!d.seen.includes(id)){
      changed=true;
      d.seen.push(id);
      if(d.seen.length===2){
        a.days++;
        const index=pageIndex(d);
        if(!a.album.includes(index))a.album.push(index);
      }
    }
    if(w.seen.length<w.goal&&!w.seen.includes(id)){
      changed=true;
      w.seen.push(id);
    }else if(!w.seen.includes(id)&&!w.extra?.includes(id)){
      (w.extra??=[]).push(id);
      changed=true;
    }
  }
  return changed;
}

export function hang(a,color){
  if(!ready(a.weekly)||!hasColor(color))return false;
  a.colors=color;
  a.weeks++;
  a.weekly.hung=true;
  return true;
}
