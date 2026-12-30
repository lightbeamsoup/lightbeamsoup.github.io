import {openDiscovery,discoverySummary} from './service-discoveries.js?v=37';
import {currentAge,ageTitles} from './campaign-age.js?v=32';
import {localSource as covered} from './search-help.js?v=34';
import {atlasInsights,routes,locations,valley,visit,pages,atlasFinds,inspect,trace,sendAtlas,settleAtlas} from './atlas.js?v=28';
import {paintAtlas,paintSite,points} from './atlas-art.js?v=28';
import {boroughTool} from './borough.js?v=34';
import {work,tools} from './field-sites.js?v=34';
import {equipFieldTool} from './field-tools.js?v=37';
import {canWork,jobsText as names} from './company.js?v=33';
import {devices,studies} from './research.js?v=34';
import {fieldTraining} from './field-training.js?v=33';
import {trainingPanel,trainingSummary} from './training-ui.js?v=37';

const evidenceAt={ring:'optics',orchard:'sluice',yard:'masonry',pulley:'power',signal:'relay',kiln:'heat'};
function bonus(s,k){
  const source=covered(s,k);
  return names[k]+(source?' · +0 extra. Existing +5 from '+source+'.':' · +5 search points.');
}
const searchHelp='Routes and districts share one +5 per job. It helps future delegated Wisp and Atlas searches. Leading in person uses no search roll.';

// A return can scout a different job, but its physical approach still
// uses the original site's tool. Charter loans only help the scout roll.
function toolOffer(s,v,delegate,sky){
  const b=s.board,{kind,r,record}=v;
  if(!b||record.open||r.done)return null;
  const match=work[delegate?kind:r.kind][3],name=tools[match][0];
  const equipped=b.tool===match,owned=b.tools?.includes(match);
  if(delegate){
    const pattern=b.patterns?.includes(match),loan=boroughTool(s,kind)===match;
    if(pattern)return {info:name+' pattern · +10 search points with any tool.'};
    if(loan&&!b.tool)return {info:'Borrowed '+name+' · +10 search points with an empty slot.'};
    if(equipped)return {action:'stow',info:name+' adds 10 search points.',
      effect:loan?'Keep +10 with a loan.':'Lose 10 search points.'};
    if(loan)return {action:'stow',borrow:true,effect:'Borrow '+name+' for +10 search points.'};
    if(owned)return {action:match,effect:'+10 search points before caps.'};
    return {info:name+' would add 10 search points. You can send a scout without it.'};
  }
  const free=visit({...s,board:{...b,tool:null}},r.page,sky).ways;
  const blocked=record.way===undefined?free.find(w=>!w.via):!free[record.way].via&&free[record.way];
  if(!blocked)return null;
  const route='“'+blocked.label+'”';
  if(equipped)return {action:'stow',info:name+' lets you use '+route+' alone.',effect:'You’ll need both clues for that approach.'};
  const info='You can always inspect both clues for free.';
  if(owned)return {action:match,effect:'Use '+route+' as your only clue.',info};
  return null;
}

export function atlasPages({btn,cols,heading,tag,para,small,done,esc,light,scouts,field,scouted}){
  let focus=null,sending=false,receipt='',report='';
  // Scout credit happens on return. A later choice, change of seats or
  // town switch must never reconstruct the old party from today's roster.
  const earned=new WeakMap();
  const progress=record=>earned.has(record)?trainingPanel(earned.get(record),esc,'earned'):'';
  const personal=(s,kind)=>field&&canWork(s,'mara')?fieldTraining(s,'mara',kind):null;
  const preview=(training,mode)=>trainingSummary(training,mode)||
    (training.members.length?names[training.kind]+' already practiced.':'No guild practice.');
  const weather=()=>light()?.weather||'sun';
  const chart=()=>btn('atlas','Back to the valley','','plain');
  function toolCard(s,offer){
    if(!offer)return '';
    const {action,info,effect}=offer;
    if(!action)return small(info);
    const current=s.board.tool,slot=current?tools[current][0]:'Empty';
    const label=action==='stow'?'Stow '+slot:'Equip '+tools[action][0];
    return '<div class="taskTools">'+tag('Field tool · '+slot)+(info?small(info):'')+
      btn('at-tool-'+action,label,effect,action==='stow'&&!offer.borrow?'':'glow')+
      small('Your choice stays equipped for future trips.')+'</div>';
  }
  function study(s,id){
    const key=evidenceAt[id],t=studies[key];
    const plans=Object.entries(devices).filter(([,d])=>d.finds.includes(id));
    const proven=s.research?.known||[];
    const evidence=t&&!proven.includes(key)?btn('rs-study-'+key,'Study · '+t.name,t.benefit,'glow'):'';
    const workshop=plans.map(([tool,d])=>{
      const own=s.board?.tools?.includes(tool);
      const how=own?'Already built. Review it in Tools.':!s.landing?'Part found. Reopen the landing.':
        !proven.includes(d.study)?'Part found. Prove '+studies[d.study].name+' to use it.':'Part found. Check costs in the workshop.';
      const action=own?'kit':!s.landing?'chapters':!proven.includes(d.study)?'research':'inventions';
      return btn(action,d.name,how);
    }).join('');
    return evidence+workshop;
  }
  function pin([x,y],id,text){
    return '<button type="button" style="left:'+x*100/384+'%;top:'+y*100/180+'%" aria-label="'+esc(text)+'" title="'+esc(text)+'" data-do="at-'+esc(id)+'"></button>';
  }
  function art(title,pins){
    return '<div id="trail"><canvas data-valley width="384" height="180" style="display:block;width:100%;height:auto;image-rendering:pixelated" role="img" aria-label="'+esc(title)+'"></canvas>'+pins+'</div>';
  }
  function overview(s){
    const d=openDiscovery(s);
    const land=valley(s.seed),sites=locations(s),found=atlasFinds(s);
    const open=sites.filter(r=>r.known&&!r.done);
    const list=sites.filter(r=>!r.known);
    const finished=sites.filter(r=>r.done);
    const pins=sites.map(r=>pin(land.sites[r.id],'site-'+r.page,r.place)).join('');
    const marker=r=>s.atlas?.log?.[r.page]?'Resume':r.returning?'Age II investigation':'First visit';
    const opportunities=r=>{
      const kinds=r.returning?[s.atlas.log[r.id].choice?r.kind:r.next]:[r.kind,r.next];
      const fresh=kinds.filter(k=>!covered(s,k));
      return fresh.length?'New +5 available · '+fresh.map(k=>names[k]).join(' or '):'Story & evidence · No extra search points';
    };
    return cols(heading('Nia’s atlas · '+ageTitles[currentAge(s)],land.name)+art(land.name,pins)+
      small('Tap a place · Gold leads · Blue returns · Green routes')+
      para(land.trace)+tag(found.length+' / '+(s.car?12:6)+' investigations')+
      (s.age.results.cPostbag?btn('region','Age III · Regional routes','Explore the four routes beyond the valley.','glow'):'')+
      btn('discoveries','Guild discoveries',[discoverySummary(s),d?d.title+' · '+d.notice:'Extra trails marked by members at home.'],d&&!d.quiet?'glow':'')+
      btn('sketches','Nia’s sketchbook','Earlier visits stay open. Draw as many available pages as you like.','plain')+
      small(searchHelp)+
      btn('research','Research & equipment','','plain'),
      tag(open.length?'Follow a lead':'Known routes')+
      open.map(r=>btn('at-site-'+r.page,r.place,[marker(r)+' · '+pages[r.page].title,opportunities(r)],r.returning?'glow':'')).join('')+
      (list.length?tag('Further afield')+list.map(r=>btn('at-site-'+r.page,r.place,r.hint+' or take a '+names[r.kind].toLowerCase()+' trail','locked')).join(''):'')+
      (finished.length?'<details><summary>✓ Known routes · '+finished.length+'</summary>'+finished.map(r=>btn('at-site-'+r.page,'✓ '+r.place,'Review · '+pages[r.page].choices[s.atlas.log[r.page].choice][1])).join('')+'</details>':'')+
      btn('wisp','Explore with Wisp','','plain'));
  }
  function memory(s,id){
    const r=routes.find(r=>r.id===id||r.again===id);
    const prior=s.atlas.log[r.id].choice,choice=s.atlas.log[id].choice;
    const kind=id===r.id?(prior?r.next:r.kind):(prior?r.kind:r.next);
    const [name,benefit,line]=pages[id].choices[choice];
    const other=covered(s,kind,id);
    const next=id===r.id&&s.car&&s.atlas.log[r.again]?.choice===undefined;
    const later=names[prior?r.kind:r.next];
    return cols(heading(r.place,pages[id].title)+art(r.place,'')+para(line),
      done(name,benefit+' · '+names[kind]+' approach learned')+
      small('+5 '+names[kind]+' search points '+(other?'total, shared with '+other+'.':'on future delegated searches.'))+
      progress(s.atlas.log[id])+
      (report?para(report):'')+
      atlasInsights(s,id).map(small).join('')+
      (next?btn('at-site-'+r.again,'Return for '+later,pages[r.again].lead,'prime'):
        !s.car?small('Return in Age II to learn '+later+'. This story stays as you chose it.'):
        id===r.again?btn('at-read-'+r.id,'Read the first visit',pages[r.id].title):'')+
      study(s,id)+chart());
  }
  function atlas(s){
    if(receipt&&atlasFinds(s).includes(receipt))return memory(s,receipt);
    const r=locations(s).find(r=>r.page===focus);
    if(!r)return overview(s);
    if(!r.known)return cols(heading('Rumor · '+r.place,pages[focus].title)+art(r.place,'')+para(pages[focus].lead),
      tag('A way in')+para(r.hint+' in the campaign. A guild outing can find the trail earlier.')+
      btn('ask-'+r.kind,'Follow Wisp · '+names[r.kind],'Bring a shortcut back to the atlas.','prime')+chart());
    if(r.done)return memory(s,focus);
    const sky=weather(),v=visit(s,focus,sky),{page,record:a,ways,kind,prior}=v;
    const start=a.way===undefined;
    const choiceKind=i=>r.returning?kind:i?r.next:r.kind;
    const path=i=>'at-look-'+i;
    const pathDetail=i=>ways[i].route+' · '+(ways[i].via||'Needs both clues')+' · '+bonus(s,choiceKind(i));
    const unseen=i=>!a.both&&a.way!==i;
    const canTrace=!start&&!a.open&&ways[a.way].via;
    const pins=ways.map((w,i)=>unseen(i)?pin(points[i],'look-'+i,w.label):'').join('')+
      (canTrace?pin(points[2],'trace-'+focus,page.object):'');
    const previous=r.returning?small('First visit · '+pages[r.id].choices[prior][2]):'';
    const won=a.scout&&a.roll<=a.odds;
    const choosingScout=sending&&start&&!a.scout;
    const offer=toolOffer(s,v,choosingScout,sky);
    const showLead=!choosingScout&&!won&&field;
    const lead=showLead&&personal(s,kind);
    const lesson=lead?preview(lead,'preview'):showLead?'Mara is on duty and won’t practice here.':'';
    const left=heading((r.returning?'Return · ':'')+r.place,page.title)+art(r.place,pins)+
      progress(a)+(a.scout&&!won?small('No crew practice on a missed search.'):'')+
      (lesson?small('Lead in person · '+lesson):'')+
      (a.scout?atlasInsights(s,focus).map(small).join(''):'')+
      (start?para(page.lead)+previous:ways.map((w,i)=>unseen(i)?'':done(w.label,w.text)).join(''));
    if(choosingScout){
      const group=scouts(s,kind);
      const switchTo=offer?.action;
      const next=switchTo?scouts({...s,board:{...s.board,tool:switchTo==='stow'?null:switchTo}},kind):[];
      const forecast=h=>{
        const other=next.find(c=>c.id===h.id);
        if(!other)return '';
        const delta=switchTo==='stow'?'If stowed':'With '+tools[switchTo][0];
        return delta+' · '+other.odds+'%'+(other.odds===h.odds?' (unchanged)':'');
      };
      return cols(left,tag('Delegate · '+names[kind])+para('One search. Success opens both approaches and counts for training. On a miss, you can still lead. You make the final call.')+
        (group.length?toolCard(s,offer):'')+
        group.map(h=>btn('at-send-'+h.id,'Send '+h.name+' · '+h.odds+'%',
          [forecast(h),preview(fieldTraining(s,h.id,kind),'scout')].filter(Boolean))).join('')+
        (!group.length?small('No available scouts. Lead this one yourself.'): '')+
        btn('at-self','Lead instead','','plain')+chart());
    }
    let right=tag(a.open?'Choose one lasting outcome':start?'Lead · Tap a glint':'Trace the evidence');
    right+=toolCard(s,offer);
    if(a.open){
      const fresh=[r.kind,r.next].filter(k=>!covered(s,k));
      const priority=r.returning?'Both endings teach '+names[kind]+'. Pick the story you prefer.':
        fresh.length===1?'Only '+names[fresh[0]]+' adds search points now.':
        fresh.length?'Favor the job you delegate most.':'Both jobs have +5. Pick the story you prefer.';
      right+=para(priority)+small('You can’t change this ending. '+
        (r.returning?'':(s.car?'Return next':'Return in Age II')+' to learn the other job. ')+
        'Either ending gives the same evidence and '+names[kind]+' job credit.');
      if(!a.both)right+=btn(path(1-a.way),'Compare both endings for free',
        ways[1-a.way].label+' · '+bonus(s,choiceKind(1-a.way)),'glow');
      right+=page.choices.map(([label,detail],i)=>{
        const k=choiceKind(i);
        return unseen(i)?'':btn('at-set-'+i,label,[bonus(s,k),detail],covered(s,k)?'':'prime');
      }).join('');
    }
    if(canTrace)right+=btn('at-trace-'+focus,'Reach the '+page.object.toLowerCase(),ways[a.way].via+' · Use this clue alone for '+names[choiceKind(a.way)]+'. You can still look across.','prime');
    else if(!start&&!a.open&&!offer)right+=para('The path stops short. Come around from the other bank.');
    if(!a.open)right+=ways.map((w,i)=>unseen(i)?btn(path(i),w.label,pathDetail(i)):'').join('');
    if(start&&!a.scout)right+=btn('at-crew','Send a scout or crew','See search odds and who can train. Inspecting a clue yourself closes this option.','glow');
    if(start&&(r.returning||!offer))right+=small(r.returning?'Both clues lead to the remaining route. They change the story you leave on the map.':
      'Inspect both banks to compare both choices. A shortcut lets you reach the site after just one clue.');
    return cols(left,right+'<details><summary>How search points work</summary>'+small(searchHelp)+
      small('Above 70 points each pair adds 1 percentage point, up to 95%. Stamina, cargo and hourly production stay the same.')+'</details>'+chart());
  }
  function select(s,id){
    if(id==='atlas'){focus=receipt=report='';sending=false;return 'atlas'}
    if(!id.startsWith('at-'))return null;
    const [_,cmd,k]=id.split('-');
    const current=focus&&visit(s,focus,weather());
    switch(cmd){
      case 'site':focus=k;receipt=report='';sending=false;break;
      case 'read':receipt=k;report='';break;
      case 'self':sending=false;break;
      case 'crew':sending=true;break;
      case 'tool':{
        const delegate=sending&&current&&current.record.way===undefined&&!current.record.scout;
        if(!receipt&&current&&k&&toolOffer(s,current,delegate,weather())?.action===k)
          equipFieldTool(s,k==='stow'?null:k);
        break;
      }
      case 'send':
        if(sending&&current&&sendAtlas(s,focus,scouts(s,current.kind).find(h=>h.id===k))){
          const record=s.atlas.log[focus];
          if(record.roll<=record.odds){
            const trained=scouted?.(s,k,current.kind);
            if(trained)earned.set(record,trained);
          }
        }
        sending=false;break;
      case 'look':inspect(s,focus,Number(k));sending=false;break;
      case 'trace':if(focus===k)trace(s,focus,weather());break;
      case 'set':
        if(settleAtlas(s,focus,Number(k),(town,leader,kind,found)=>{
          const trained=!leader&&personal(town,kind);
          report=field?.(town,leader,kind,found)||'';
          if(trained)earned.set(town.atlas.log[focus],trained);
        }))receipt=focus;
        break;
      default:return null;
    }
    return 'atlas';
  }
  function paint(s,body){
    const c=body.querySelector('[data-valley]');
    if(!c)return;
    const id=receipt||focus,r=routes.find(r=>r.id===id||r.again===id);
    if(!r)paintAtlas(c,s);
    else paintSite(c,s,r,id,light());
  }
  function snapshot(){
    const state=[focus,sending,receipt,report];
    return ()=>{[focus,sending,receipt,report]=state};
  }
  return {snapshot,focus:()=>focus,key:()=>sending?'scouts':receipt?'note-'+receipt:focus?'site-'+focus:'atlas',views:{atlas},select,paint};
}
