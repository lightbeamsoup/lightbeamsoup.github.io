import {latestArrival,storyStop,ironfallArrival} from './waterfront.js?v=34';
import {placeStatus} from './almanac.js?v=34';

// An arrival stays on screen until acknowledged. It has no timer and
// doesn't draw a hit target over the painting or interrupt a chapter.
export function quayNews({open,dismiss,titles}){
  const $=id=>document.getElementById(id);
  const banner=document.createElement('div');
  banner.id='quayArrival';
  banner.hidden=true;
  banner.setAttribute('role','group');
  banner.setAttribute('aria-label','Waterfront news');
  banner.innerHTML='<button id="readArrival"><span></span><span></span></button>'+
    '<button id="dismissArrival" title="Dismiss this notice. Find stories in Journal → Waterfront." aria-label="Dismiss notice">×</button>';
  $('story').after(banner);
  const next=document.createElement('button');
  next.id='nextQuayStory';
  next.hidden=true;
  $('visitList').before(next);
  const toggle=document.createElement('button');
  toggle.id='markerToggle';
  toggle.setAttribute('aria-controls','markers');
  $('timepiece').before(toggle);
  function markers(hidden){
    $('stage').classList.toggle('quietQuay',hidden);
    toggle.textContent=hidden?'Show markers':'Hide markers';
  }
  toggle.onclick=()=>markers(!$('stage').classList.contains('quietQuay'));
  const memory=document.createElement('button');
  memory.id='landingMemory';
  memory.hidden=true;
  $('quayList').before(memory);
  function read(id,earlier){
    markers(false);
    open(id,earlier);
    $('markers').querySelector('[data-place="'+id+'"]')?.focus({preventScroll:true});
  }
  let source;
  $('readArrival').onclick=()=>read(storyStop(source),source==='seam');
  $('dismissArrival').onclick=()=>{
    dismiss(source);
    (next.hidden?$('visit'):next).focus({preventScroll:true});
  };
  memory.onclick=()=>{$('journal').close();read('landing',true)};

  function guide(s){
    memory.hidden=!(s.age.results.seam&&s.age.results.exchange);
    if(!memory.hidden){
      const read=placeStatus(s.almanac,'landing',ironfallArrival(s)).story==='read';
      memory.textContent='Age II · The Last Lantern · '+(read?'Revisit':'Read')+' the first arrival at Ironfall landing ›';
    }
  }

  function update({s,places,unread,visiting,festival,current}){
    const visit=$('visit'),count=unread.length,id=unread[0];
    const atHome=!current&&!visiting;
    toggle.hidden=!visiting||festival;
    if(toggle.hidden||!toggle.textContent)markers(false);
    visit.classList.toggle('newStories',atHome&&count>0);
    visit.dataset.news=count;
    visit.title=atHome&&count?'Visit · '+count+' new '+(count===1?'story':'stories')+' · '+places[id].label:'';
    visit.setAttribute('aria-label',visit.title||(visiting?'Return':current?'Town':'Visit'));
    // On a first report the chapter already links to its new story.
    // Back in town an old landing check never suppresses this invitation.
    source=latestArrival(s,places,unread);
    const report=s.age.notice,early=source==='seam';
    const visible=early&&visiting||atHome&&(!report||report==='seam'&&!unread.includes('landing'));
    banner.hidden=!source||festival||!visible;
    if(!banner.hidden){
      const story=early?ironfallArrival(s):places[storyStop(source)];
      const read=early&&placeStatus(s.almanac,'landing',story).story==='read';
      const title=titles[source];
      $('readArrival').firstElementChild.textContent=story.label===title?'New story':title;
      $('readArrival').lastElementChild.textContent=(read?'Revisit':'Read')+' · '+story.label+' ›';
      $('dismissArrival').setAttribute('aria-label','Dismiss '+title+' notice');
    }
    next.hidden=!visiting||festival||!count||!banner.hidden;
    if(!next.hidden){
      next.textContent='✦ Read · '+places[id].label+' ›';
      next.setAttribute('aria-label','Read new story at '+places[id].label);
      next.onclick=()=>read(id);
    }
  }
  return {update,guide};
}
