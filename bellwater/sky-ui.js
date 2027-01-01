import {skyProjects,skyStep,sorties,skyCase,mainLine,nextSky,canAscend,unlockedSky} from './sky-stories.js?v=55';
import {beginSky,skyAction,quoteSky,departSky,wing,flightName} from './sky.js?v=55';
import {trailDiagram} from './sky-walk.js?v=55';
import {skyScene} from './sky-scenes.js?v=55';
import {paintSky} from './sky-art.js?v=55';
import {requestMatch} from './board.js?v=55';
import {standards,relics} from './equipment.js';
import {jobsText} from './company.js?v=55';

const labels={ridge:'Ridge express',river:'River circuit',shelter:'Protect the line',speed:'Keep moving',parts:'Winch · 1 part',kits:'Landing frame · 1 kit'};
const kitNames={field:'Read the next gust and take survey shortcuts.',ward:'Catch one bad approach before a restart.',rigging:'Set one lift stop to compensate for drift.'};
const stock=k=>k==='parts'?'machine part':'construction kit';
const access=s=>!!s.ascent||canAscend(s);
const count=a=>mainLine.filter(t=>a.done.includes(t.id)).length;
const credit=(s,t)=>{
  const {daily,weekly}=requestMatch(s,t.job);
  return [jobsText[t.job],daily&&'Daily · '+daily,weekly&&'Weekly · '+weekly].filter(Boolean).join(' · ');
};
export function skyHelp(s){
  const r=s.ascent?.run;
  if(!r)return [[skyStep(s).title,'Select a journey for a forecast. Pick a crew to see whose regular post would go uncovered. Nothing leaves until you depart.'],
    ['A single flight crew','The first four projects train one team. Prove another team on a short trial to transfer command.'],
    ['Return at any time','Side visits and earlier ages remain open. A replay uses a practice load and leaves the original signature intact.']];
  const p=skyScene(r);
  return [[p.goal,p.rule],['Your crew',flightName(r)+' · '+standards[r.tool].name+'. '+(r.aid||'The timetable is fixed for this outing.')],
    ['Stores',r.replay?'Practice supplies cost nothing.':r.paid?'One fitting used. Undo reuses it within this trip. Recall cannot refund it.':r.load?'One '+stock(r.load)+' selected. Only using it spends it. An empty shelf leaves the manual route open.':'You are traveling light. Every stage has a manual solution.'],
    ['Take a break','Close to leave the log open. Undo takes back the last order. Retry returns to this stage. Recall ends the current attempt.']];
}
export function skyPages({btn,cols,heading,tag,small,para,esc}){
  let draft={},id='',last='',hint=0,recall=false,dirty=false,art={},warning='',owner;
  const chip=(key,text,on=false,off=false)=>'<button data-do="sky-'+esc(key)+'" aria-pressed="'+on+'"'+(off?' disabled':'')+'>'+esc(text)+'</button>';
  const bar=body=>'<div class="skyPicks">'+body+'</div>';
  const details=(label,body)=>'<details class="skyMore"><summary>'+esc(label)+'</summary>'+body+'</details>';
  function scene(t,r={},p={}){
    const step=r.index||0;
    art={...t,...p.hud,phase:({shift:'lift',teach:'lesson',trace:'bearing'})[p.kind]||p.kind,lane:r.lane,storm:r.storm,step,progress:step/t.steps.length};
    return '<canvas class="skyVista" role="img" aria-label="'+esc(t.title+' · '+(p.title||t.lead))+'" width="320" height="160"></canvas>';
  }
  function overview(s){
    if(!access(s))return heading('Age IV · Ascension','Finish High Station first.');
    const a=s.ascent,r=s.age.results;
    if(!a)return cols(heading('Age III complete · Next age','Above the river')+scene(mainLine[0])+
      para('Nia rests her cheek on the station window. “From up there, do you think we’d see the path we took to the bell?”'),
      tag('Your first shift')+para('Restore a cable lift without stopping the regular service. Train a flight crew, chart the river and bring everyone home.')+
      small((r.cStation.dedication==='freight'?'Your freight transfer':'Your passenger place')+' stays protected. '+(r.exchange?.office||'Your partner')+' can help with a matching duty.')+
      btn('sky-begin','Begin Age IV · Ascension','See Bellwater change. Your roster, gear, stores and all earlier routes remain available.','prime')+
      btn('chapters','Review earlier work','Optional trips and replays remain open.','plain'));
    if(a.run)return field(s,a.run);
    if(id&&unlockedSky(a,skyCase(id)))return plan(s,quoteSky(s,id,draft));
    const t=nextSky(s),done=count(a),current=skyCase(last||a.last),signed=current&&a.done.includes(current.id);
    const display=signed?current:t||skyCase('return5');
    const left=heading('Age IV · Ascension · '+done+'/18',signed?'Signed · '+display.title:'The flight desk')+
      scene(display,a.records[display.id]||a)+
      (signed?para(display.ending)+small(flightName(a.records[display.id])+' · '+labels[a.records[display.id].lane]+
        (a.records[display.id].used?' · Used 1 '+stock(a.records[display.id].used)+'.':''))+
        (['lift4','crew4','route5','return5'].includes(display.id)?btn('walk','See the change in Bellwater',display.group[3],'glow'):''):
        para(t?t.lead:'The blue pennant is up. The guild can fly a familiar round trip. New situations still come to you.'))+
      (a.records.route5?details('Proven approaches',small(['ridge','river'].map((lane,i)=>labels[lane]+' · '+
        ['calm','crosswind'].map((name,j)=>name+' '+(a.proofs&(1<<(i*2+j))?'✓':'untested')).join(' · ')).join(' / '))+
        small('Lead a new lane or forecast on a return service to teach it. The original chart stays on the wall.')):'')+
      (last==='practice'?small('New flight crew · '+wing(a.crew)):last==='courier'?small('Home safely · '+a.voyages+' repeat services flown.'):'')+
      (a.crew?btn('sky-pick-practice','Flight crew · '+wing(a.crew),'Transfer the qualification through a short trial.','plain'):'');
    const work=t?btn('sky-pick-'+t.id,'Next · '+t.title,t.group[1]+' · '+t.steps.length+' stages · '+credit(s,t),'prime'):
      btn('sky-pick-courier','Wisp · Above the quay','Short return service · new conditions · no extra payment','prime');
    const open=sorties.filter(x=>x.side&&unlockedSky(a,x)&&!a.done.includes(x.id));
    const log=skyProjects.map(([key,name,,,gift],i)=>{
      const entries=sorties.filter(x=>x.project===key&&a.done.includes(x.id));
      const n=entries.filter(x=>!x.side).length,total=i<2?4:5;
      if(!n&&t?.project!==key)return '';
      return details(name+' · '+n+'/'+total,(n===total?small(gift):'')+
        entries.map(x=>btn('sky-pick-'+x.id,(x.side?'Detour · ':'')+x.title,'Replay · '+(x.steps.includes('walk')?(a.records[x.id].trails||0)+'/'+x.steps.filter(k=>k==='walk').length+' maps complete · ':'')+x.ending)).join(''));
    }).join('');
    return cols(left,work+(open.length?tag('Optional · always open')+open.slice(0,2).map(x=>btn('sky-pick-'+x.id,x.title,credit(s,x))).join('')+
        (open.length>2?details((open.length-2)+' more '+(open.length===3?'visit':'visits'),open.slice(2).map(x=>btn('sky-pick-'+x.id,x.title,x.lead)).join('')):''):'')+
        tag('Flight log · '+(a.done.length-done)+'/10 side visits')+log+
        btn('turnings','Bellwater through the ages','Compare earlier views.','plain'));
  }
  function plan(s,q){
    if(!q){id='';return overview(s)}
    const {r,t,teams,impacts,office,pattern,issued,why}=q;
    const rates=[q.parts&&'parts',q.kits&&'kits'].filter(Boolean);
    const opt=r.load,amount=s.works?.[opt]||0;
    const headingText=r.replay?'Free replay':t.side?'Optional visit':t.group?.[1]||'Guild service';
    const air=t.steps.includes('fly'),direct=air||t.steps.includes('manifest');
    const use=r.load?(r.replay?'Free practice fitting.':stock(opt)+' · '+amount+' → '+(amount-1)+' on use. The quay loses access to this fitting. '):'Carry by hand. Leave all supplies in town.';
    const gain=r.load==='parts'?[t.steps.includes('splice')&&'Pin one clutch',r.pending.length>1&&'clear both ground orders'].filter(Boolean).join(' or ')+'.':
      r.load==='kits'?(t.steps.includes('fronts')?'Brace both fronts once.':'Add a second anchor for a protected swing.'):'';

    const left=heading(headingText,t.title)+scene(t,r)+para(t.lead)+
      (r.replay?small('Original signature, crew credit and rewards stay unchanged.'):t.group?small('On first return · '+credit(s,t)):'')+
      tag('At home')+small(impacts.join(' ')||'The station apprentices can train without taking a squad off duty.')+
      (office?bar(chip('partner',(draft.partner===false?'Call ':'Using ')+office,draft.partner!==false)):'')+
      small([r.aid,r.pending.length?r.pending.length+' ground orders remain.':'',r.trained&&t.steps.some(k=>['crossing','fronts','trim','lesson'].includes(k))?'Matching practice · one extra trim order or protected first advance.':''].filter(Boolean).join(' '));
    const noRoom=r.load&&!r.replay&&!amount;
    const tools={field:['fly','walk'],ward:['fly'],rigging:['lift']};
    const applies=k=>t.steps.some(step=>tools[k].includes(step));
    const toolHelp=Object.keys(standards).map(k=>chip('tool-'+k,standards[k].name+(applies(k)?'':' · no task'),k===r.tool)).join('');
    const fit=issued.concat(pattern||[]);
    const overlap=r.tool==='field'?issued.includes('lantern')||issued.includes('seal')||['seal','lantern'].includes(pattern):
      r.tool==='ward'?s.ascent.done.includes('returnSide2')||issued.includes('charm')||issued.includes('lining')||['charm','lining'].includes(pattern):issued.includes('gauge')||pattern==='gauge';
    const method=pattern?' · Pattern '+relics[pattern][5]:'';
    const right=btn('sky-launch',why?'Departure held':'Depart · '+wing(r.team),why||t.steps.length+' stages · close anytime to pause.','prime',!!why)+
      (warning?small(warning):'')+(s.board.run?btn('resume','Return to Wisp'):why&&s.board.away?btn('return','Read the crew report'):'')+
      (why&&s.ascent.crew?btn('company','Review squad seats'):'')+
      (teams.length>1?bar(teams.map(k=>chip('team-'+k,wing(k),k===r.team)).join('')):'')+small(flightName(r))+
      (direct?tag((r.storm?'Crosswind':'Calm air')+' · fixed at departure')+
        bar(['ridge','river'].map(k=>chip('lane-'+k,labels[k],r.lane===k,!!q.force&&k!==q.force)).join(''))+
        small(air?(r.lane==='ridge'?'Three exposed spans. The safe band moves.':'Four sheltered spans. A steadier height, with a handoff.')+(r.certified?' The captain knows these conditions.':' Lead the first test.'):
        r.lane==='ridge'&&!r.storm?'Direct ridge transfer.':'Shared transfer · check ground orders.'):'')+
      (t.steps.includes('fronts')?bar(['shelter','speed'].map(k=>chip('policy-'+k,labels[k],r.policy===k)).join(''))+
        small(r.policy==='speed'?'The captain advances. You must brace the threatened end.':'The captain braces a threatened post while you advance.'): '')+
      (Object.keys(tools).some(applies)?tag('Field issue · this outing only')+bar(toolHelp)+small(!applies(r.tool)?'No use for this issue here. Select another to compare.':
        (r.tool==='field'?[t.steps.includes('walk')&&'Take survey shortcuts.',t.steps.includes('fly')&&'Read the next gust.'].filter(Boolean).join(' '):kitNames[r.tool])+
        (overlap?' Already covered by your gear. No stacking.':'')):small('No special field issue needed here.'))+
      (fit.length?details('Carried from home'+method,small(issued.map(k=>relics[k][1]).join(' · ')+method)+small([r.power?'Cut 3 links on a strike.':'',r.precise?'Gauge on the lift.':'',r.guard?'Catch one bad approach.':'',r.sight?'Read a gust ahead.':''].filter(Boolean).join(' '))):'')+
      (rates.length?tag('One fitting')+bar(chip('load-none','Travel light',!opt)+rates.map(k=>chip('load-'+k,labels[k],opt===k,!r.replay&&!s.works?.[k])).join(''))+
        small((noRoom?'Shelf empty.':use)+' '+gain):'')+
      btn('sky-desk','Flight desk','','plain');
    return cols(left,right);
  }
  function field(s,r){
    const t=skyCase(r.id),p=skyScene(r),stage=Math.min(t.steps.length,r.index+1);
    const hintAction=p.acts.find(a=>a.id===p.best);
    const empty=r.load&&!r.used&&!r.paid&&!r.replay&&!s.works?.[r.load];
    const button=a=>btn('sky-do-'+a.id,a.title,a.tag==='load'&&empty?'Used elsewhere · continue by hand.':a.detail,
      a.tag==='load'?'glow':'',a.tag==='load'&&empty);
    const stops=p.acts.filter(a=>a.tag==='stop'),actions=p.acts.filter(a=>a.tag!=='stop');
    const tips=[p.notice,p.plan,hintAction?'One move · '+hintAction.title+'. '+hintAction.detail:'Both choices work. Keep the outcome you prefer.'];
    const show=r.replay?'Free replay':t.title;
    const text=r.index===t.steps.length?'Ready to sign':stage+' / '+t.steps.length;
    const left=heading(show+' · '+text,p.title)+scene(t,r,p)+
      (p.kind==='walk'?trailDiagram(r,esc):'')+
      (r.note?'<div class="skyNote" role="status">'+esc(r.note)+'</div>':'')+
      (r.aid?small(r.aid):'')+bar(chip('undo','Undo',false,!r.orders.length)+chip('retry','Retry stage',false,!r.orders.length)+chip('recall','Recall'))+
      (recall?btn('sky-leave','Recall the crew and close this attempt',r.paid?'One fitting remains spent. Previous reports stay safe.':'You can start again. Earlier reports stay safe.','glow'):'')+
      details('Crew, supplies & task',para(t.lead)+small(flightName(r)+' · '+standards[r.tool].name)+small(r.load?(r.replay?'Practice · ':r.paid?'Spent · ':'On use · ')+stock(r.load):'Traveling light'));
    const note=r.load&&!r.used&&r.paid?'Fitting already paid for. Reuse once within this attempt.':'';
    const right='<div class="skyGoal"><b>'+esc(p.goal)+'</b>'+small(p.rule)+'</div>'+
      '<div class="skyAid">'+bar(chip('hint',['Hint','Show strategy','Show one move','Hide hint'][hint],hint>0))+
      (hint?'<div role="status">'+esc(tips[hint-1])+'</div>':'')+'</div>'+
      (r.orders.length>=155?small('The log is nearly full. Retry this stage or undo earlier moves to make room.'):'')+
      (warning||note?small(warning||note):'')+
      (stops.length?'<label class="skySlide"><output>Stop '+p.hud.stop+' · cars '+p.hud.car+' and '+(6-p.hud.car)+'</output>'+
        '<input type="range" min="0" max="6" step="1" value="'+p.hud.stop+'" aria-label="Lift stop"></label><div class="skyStops">'+stops.map((a,i)=>chip('do-'+a.id,''+i,i===p.hud.stop)).join('')+'</div>':'')+
      '<div class="skyActions '+(actions.length>3?'paired':'')+'">'+actions.map(button).join('')+'</div>';
    return cols(left,right);
  }
  function select(s,cmd){
    dirty=false;
    if(!access(s)||cmd!=='ascent'&&!cmd.startsWith('sky-'))return null;
    if(cmd==='ascent'||owner!==s){
      owner=s;draft={};id=last=warning='';hint=0;recall=false;
      if(cmd==='ascent')return 'ascent';
    }
    const a=s.ascent,op=cmd.slice(4),r=a?.run;
    warning='';
    if(op==='hint'&&r){hint=(hint+1)%4;return 'ascent'}
    hint=0;
    if(op==='recall'&&r){recall=!recall;return 'ascent'}
    recall=false;
    if(!a)dirty=op==='begin'&&beginSky(s);
    else if(r){
      const key=op.startsWith('do-')?op.slice(3):op;
      dirty=skyAction(s,key);
      if(!dirty)warning='That order is unavailable. Retry the stage or use the manual route.';
      if(!a.run){last=key==='sign'?r.id:'';id='';draft={}}
    }else if(op==='desk'){id=last='';draft={}}
    else if(op.startsWith('pick-')&&unlockedSky(a,skyCase(op.slice(5)))){id=op.slice(5);draft={}}
    else if(op==='launch'&&id){
      dirty=departSky(s,id,draft);
      if(!dirty)warning='Check your crew and stocks before departure.';
    }else if(op==='partner')draft.partner=draft.partner===false;
    else{
      const [key,value]=op.split('-');
      if(['lane','team','load','tool','policy'].includes(key))draft[key]=value;
    }
    return 'ascent';
  }
  function paint(s,body){
    const canvas=body.querySelector('.skyVista');
    if(canvas)paintSky(canvas,art);
    const slide=body.querySelector('.skySlide input');
    if(slide){
      slide.oninput=()=>{
        const stop=Number(slide.value),car=Math.max(0,Math.min(6,stop+art.drift));
        body.querySelector('.skySlide output').textContent='Stop '+stop+' · cars '+car+' and '+(6-car);
        paintSky(canvas,{...art,stop,car});
      };
      slide.onchange=()=>body.querySelector('[data-do="sky-do-stop'+slide.value+'"]').click();
    }
  }
  function snapshot(){
    const prior={id,last,draft:{...draft}};
    return ()=>{id=prior.id;last=prior.last;draft=prior.draft;hint=0;recall=false;warning=''};
  }
  return {views:{ascent:overview},select,paint,dirty:()=>dirty,snapshot};
}
