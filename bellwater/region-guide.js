import {showMenu} from './menus.js?v=48';
import {brushes,gold,mint,ivory,ink,wood} from './craft-art.js';
import {kitBrief,majorLoads} from './field-ui.js?v=59';
import {branchProgress,nextBranchUnlock,branches,tripInfo,requires,freeRun,nextTrip,connectionIds,regions} from './connection.js?v=59';
import {councilOrders,setCouncilOrder} from './council.js?v=55';
import {bands,totals} from './playtime.js?v=55';
import {tools} from './board.js?v=57';
import {equipFieldTool} from './field-tools.js?v=57';
import {trailTools} from './ridge-runs.js?v=55';

const $=id=>document.getElementById(id);
function add(root,tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  root.append(el);
  return el;
}
function row(el,label,detail,go,cls=''){
  const b=add(el,go?'button':'section','sheetRow '+cls);
  add(b,'b','',label);
  add(b,'span','',detail);
  if(go)b.onclick=go;
  return b;
}
export function guideText(s){
  const {ready,done,total}=branchProgress(s);
  return done+'/'+total+' optional reports · '+(ready.length?(s.age.files?.[ready[0]]?'Resume · ':'Next up · ')+tripInfo(ready[0]).title:
    done===total?'All four routes covered · Replays available':nextBranchUnlock(s)?.line||'Continue the main line for more routes');
}
// The two recommendations answer different questions. A saved detour can
// never hide a paused story, and a signed station leaves all four routes open.
export function routeChoices(s,index=null){
  const {ready,done,total}=branchProgress(s),r=s.age.results,main=nextTrip(s);
  const group=branches[index],ids=group?.ids;
  const count=list=>list.filter(id=>r[id]).length;
  const first=ids?.find(id=>!r[id]),gate=first&&requires(s,first);
  const optional=group?ready.find(id=>ids.includes(id)):ready[0];
  function choice(id,label,finished,goal,detail){
    const info=id&&tripInfo(id);
    const action=id?(s.age.files?.[id]?'Resume · ':info.branch==null?'Continue · ':'Start · ')+info.title:
      finished===goal?'✓ Complete':'Waiting for the main line';
    return {id,title:label+' · '+finished+'/'+goal,action,detail};
  }
  const story=main&&tripInfo(main);
  const opened=main?branches.filter(b=>{
    const id=b.ids.find(k=>!r[k]);
    return id&&requires(s,id)===main;
  }):[];
  const route=optional&&tripInfo(optional);
  const side=choice(optional,group?.name||'Optional routes',ids?count(ids):done,ids?.length||total,
    route?route.name+' · Outing '+route.n+'/'+route.total:
      gate?'Finish “'+tripInfo(gate).title+'” to continue.':
      done===total?'All four routes are signed.':'More outings open along the main line.');
  const unlock=!group&&!optional&&done<total?nextBranchUnlock(s):null;
  if(!group&&!optional&&r.cPostbag){
    side.browse=true;
    side.action=done===total?'✓ Complete · Browse replays →':'See what opens next →';
    side.detail=unlock?.line||'Revisit a report or take a Wisp trail.';
  }
  return {
    main:choice(main,'Main line',count(connectionIds),connectionIds.length,
      story?'Project '+(story.project+1)+'/'+regions.length+' · '+story.name:r.cStation?'High Station is signed. Your first choice stands.':'Finish Age II to open the main line.'),
    side,unlock,gate,opened:opened.map(b=>b.name)
  };
}
function duration(ms){
  if(!ms)return 'No time recorded';
  if(ms<1000)return '<1 sec';
  if(ms<60000)return Math.floor(ms/1000)+' sec';
  const mins=Math.floor(ms/60000);
  return mins>=60?Math.floor(mins/60)+'h '+mins%60+'m':mins+' min';
}
export function routeTime(s){
  if(!s.stats||s.stats.paused)return null;
  const rows=bands.map((key,i)=>({name:i?branches[i-1].name:'Main line',ms:s.stats.firstTrips?.[key]||0}));
  return {age:duration(totals(s,'ridge').ms),first:duration(rows.reduce((n,t)=>n+t.ms,0)),
    rows:rows.map(t=>t.name+' · '+duration(t.ms))};
}
// One continuous panorama. A window lights on each first report.
function panorama(canvas,s){
  canvas.width=432;canvas.height=94;
  const {disc,box,glow,line,wash,board,cog,label}=brushes(canvas);
  wash(0,0,432,94,'#182c46','#db8761');
  glow(285,24,59,'#ffd47b66');disc(285,24,11,ivory);
  for(let i=0;i<86;i++)box(i*83%431,i*53%56,1,1,ivory);
  for(let i=0;i<432;i++){
    const y=47+Math.sin(i*.048)*11+Math.sin(i*.163)*3;
    box(i,y,1,52,'#42506a');
    box(i,57+Math.sin(i*.054)*6,1,42,'#213d4b');
  }
  wash(0,71,432,24,'#216476','#132736');
  for(let i=0;i<115;i++)box(i*37%431,71+i*31%21,3+i%9,1,i%7?'#42919a':'#de9c57');
  for(const [j,b] of branches.entries()){
    const x=j*108+54,n=b.ids.filter(id=>s.age.results[id]).length;
    board(x-54,65,108,6);
    for(let d=-1;d<=1;d+=2)box(x+36*d,56,4,28,ink);
    if(j===0){
      for(const i of [-1,1]){
        const a=x+16*i;
        box(a,21,2,34,wood);
        for(let h=0;h<27;h++)box(a-(i<0?h*.6:-2),23+h,1+h*.6,1,i<0?ivory:'#d4684d');
        for(let h=0;h<9;h++)box(a-18+h,52+h,36-h*2,1,h<2?gold:ink);
      }
    }else if(j===1){
      disc(x,60,35,ink);disc(x,60,31,'#915039');disc(x,60,25,ink);
      cog(x,46,14,.3);box(x-1,42,3,23,ivory);
    }else if(j===2){
      box(x-24,36,48,30,'#914531');
      for(let i=0;i<24;i++)box(x-i*1.4,14+i,1+i*2.8,1,i<20?'#c05842':ink);
      for(let i=-1;i<=1;i++){box(x+i*15-5,42,11,19,ink);box(x+i*15-3,44,7,10,ivory)}
      disc(x,29,5,gold);
    }else{
      for(let i=0;i<40;i++)box(x-i,18+i,2*i+2,1,i<10?ivory:'#51476a');
      line(x-52,52,x+53,24,ink,2);board(x-4,40,19,12);
      glow(x+6,43,21,gold);disc(x+6,43,5,ivory);box(x+7,41,2,3,ink);
    }
    for(let k=0;k<b.ids.length;k++){
      const u=x+(k-(b.ids.length-1)/2)*7;
      box(u-3,61,7,9,ink);box(u-2,62,5,6,k<n?gold:'#6e7681');if(k<n)glow(u,64,9,'#ffbb5788');
    }
    label(x,82,['Councils','Brass door','School','Ridge'][j]+'  '+n+'/'+b.ids.length,n===b.ids.length?mint:ivory,10);
  }
}
export function regional(s,start,save,index=null,confirm=null){
  const d=$('folio'),el=$('pages'),b=branches[index],r=s.age.results;
  const {main,side,gate,opened,unlock}=routeChoices(s,index);
  const browse=index==='optional';
  const title=browse?side.title:b?.name||'Regional routes';
  $('folioTitle').textContent=title;
  $('folioKicker').textContent='Age III · Connection';
  el.replaceChildren();
  const done=()=>showMenu(d,'routes-'+index,()=>()=>regional(s,start,save,index))();
  const follow=n=>regional(s,start,save,n);
  const enter=id=>{$('folio').close();start(id)};
  const choice=(parent,t,kind)=>{
    const go=t.id?()=>enter(t.id):t.browse?()=>follow('optional'):null;
    const item=row(parent,t.action,t.detail,go,'routeChoice '+kind);
    const label=add(item,'small','',t.title);
    item.prepend(label);
    if(t.id)item.dataset.route=t.id;
  };
  const trip=(id,parent=el)=>{
    const f=tripInfo(id),need=requires(s,id),file=s.age.files[id];
    const prefix=file?'Resume · ':need?'Locked · ':id===freeRun?'Free play · ':'Start · ';
    const why=need?'Finish '+tripInfo(need).title+' first. ':'';
    const detail=f.goal+(id===freeRun?' Separate from the six ridge reports.':'');
    const item=row(parent,prefix+f.title,why+detail,need?null:()=>enter(id),need?'routeLocked':'routeOpen');
    item.dataset.route=id;
  };
  const replay=(branch,parent)=>{
    const signed=branch.ids.filter(id=>r[id]);
    if(!signed.length)return;
    const paused=signed.filter(id=>s.age.files[id]).length;
    const detail=signed.length+' first report'+(signed.length===1?'':'s')+(paused?' · '+paused+' paused':'');
    const link=row(parent,'Replay archive · '+branch.name,detail,
      ()=>$('chapters').dispatchEvent(new CustomEvent('archive',{detail:{branch:branch.branch}})),'archiveLink');
    link.dataset.archive='branch';
  };
  if(browse){
    if(unlock){
      add(el,'p','intro','You’ve finished every optional outing available. Finish these main outings in order to open more.');
      add(el,'h3','group','Next unlock · '+unlock.names.join(' · '));
      const path=add(el,'ol','routeSteps');
      for(const id of unlock.steps)add(path,'li','',tripInfo(id).title);
      choice(el,main,'routeMain');
    }else if(side.id)choice(el,side,'routeSide');
    else add(el,'p','intro','All four routes are complete. Your original choices stay in place.');
    add(el,'h3','group','Play now');
    if(r.cPostbag)trip(freeRun);
    const cards=add(el,'div','regionGrid');
    for(const branch of branches)replay(branch,cards);
    add(el,'p','intro','Replays and free trails leave your first report count unchanged.');
    row(el,'‹ All regional routes',guideText(s),()=>follow(null));
  }else if(!b){
    const canvas=add(el,'canvas','regionPicture');panorama(canvas,s);
    canvas.setAttribute('aria-label','Lights along the four routes show finished outings.');
    canvas.setAttribute('role','img');
    const choices=add(el,'div','regionGrid routeChoices');
    choice(choices,main,'routeMain');
    choice(choices,side,'routeSide');
    add(el,'p','intro',(opened.length?'Next report unlocks · '+opened.join(' · ')+'. ':'')+
      (main.id?'You can finish every optional route after High Station.':
        side.id?'The station is running. Every unfinished outing is still available.':'Replay any signed outing or take a fresh ridge trail.'));
    const time=routeTime(s);
    if(time){
      const stats=add(el,'details','dispatchNews');
      add(stats,'summary','','Age III · '+time.age+' · First outings · '+time.first);
      add(stats,'p','','Age III includes time in town, practice and free runs. First outings count only time with an unsigned outing open, including retries.');
      add(stats,'b','','First outings · time by route');
      for(const line of time.rows)add(stats,'p','',line);
      add(stats,'p','','Only foreground activity up to 90 seconds apart counts. Earlier play cannot be reconstructed. Control counting in Play statistics.');
    }
    const cards=add(el,'div','regionGrid');
    for(const branch of branches){
      const first=branch.ids.find(id=>!r[id]),n=branch.ids.filter(id=>r[id]).length;
      const lock=first&&requires(s,first);
      const note=!first?'✓ Complete':lock?'Opens after '+tripInfo(lock).title:(s.age.files[first]?'Resume · ':'Ready · ')+tripInfo(first).title;
      const card=row(cards,branch.name+' · '+n+'/'+branch.ids.length,branch.line,()=>follow(branch.branch));
      add(card,'small','',note);card.dataset.branch=branch.branch;
    }
    if(r.cPostbag)trip(freeRun);
  }else{
    row(el,'‹ All regional routes',guideText(s),()=>follow(null));
    add(el,'p','intro',b.line+' Replays leave the signed report in place.');
    if(gate&&main.id){
      add(el,'p','intro',side.detail);
      choice(el,main,'routeMain');
    }
    if(index===3){
      trip(freeRun);
      add(el,'p','intro','Field tools apply at departure. Paused outings keep the original kit.');
    }
    if(index===0&&r.cJunction){
      const orders=councilOrders(s);
      add(el,'h3','group',orders.title);
      if(orders.last)add(el,'p','intro','Last report · '+orders.last);
      add(el,'p','intro',orders.detail);
      const news=add(el,'details','dispatchNews');
      add(news,'summary','','What the neighbors are doing');
      for(const item of orders.news)add(news,'p','',item);
      for(const policy of orders.policies){
        const {id,label,detail,disabled,selected}=policy;
        const offer=row(el,(selected?'✓ ':'')+label,detail,disabled?null:()=>regional(s,start,save,index,policy));
        offer.dataset.policy=id;
        if(id===confirm?.id&&confirm.detail===detail&&!disabled){
          const btn=add(el,'button','solid','Confirm · '+label);
          btn.dataset.send=id;
          btn.onclick=()=>{
            const latest=councilOrders(s).policies.find(o=>o.id===id);
            if(latest?.detail===detail&&!latest.disabled&&setCouncilOrder(s,id))save();
            follow(index);
          };
          add(el,'button','reconsider','Cancel').onclick=()=>follow(index);
        }
      }
      add(el,'h3','group','Council outings');
    }
    const upcoming=b.ids.filter(id=>!r[id]);
    for(const id of upcoming.filter(id=>!requires(s,id)))trip(id);
    const locked=upcoming.filter(id=>requires(s,id));
    if(locked.length){
      const later=add(el,'details','archiveGroup');
      add(later,'summary','','Later on this route · '+locked.length);
      for(const id of locked)trip(id,later);
    }
    replay(b,el);
  }
  done();
  if(confirm)el.querySelector('[data-send]')?.scrollIntoView({block:'nearest'});
}

export function ridgePack(s,id,start,save,equip){
  const el=$('pages'),d=$('folio'),b=s.board;
  $('folioTitle').textContent=tripInfo(id).title;
  $('folioKicker').textContent='Wisp · Pack for the ridge';
  el.replaceChildren();
  add(el,'p','intro',tripInfo(id).goal+' Each leg starts with 3 energy, 1 rope and 1 light. Move one lane freely, two with rope. Keep both gold finds.');
  if(id==='cRidge6')add(el,'p','intro','Bring all three parcels home in this survey for a celebration. Hint shows a route with the parcel whenever one is still open.');
  const river=s.age.results.cBrassNetwork?.brassService==='river';
  if(river)add(el,'p','intro','The river service gives an extra light. A second lamp covers the same need.');
  if(s.age.results.cStation?.dedication==='passage')add(el,'p','intro','Public passage adds 1 energy on Lantern stairs.');
  if(s.age.results.cStation?.dedication==='freight')add(el,'p','intro','Common freight adds 1 rope in Echo tunnel.');
  kitBrief(el,s,id,()=>{d.close();equip()});
  const choose=k=>{
    if(equipFieldTool(s,k)){save();ridgePack(s,id,start,save,equip)}
  };
  for(const k of [...(b?.tools||[]),null]){
    const on=(b?.tool??null)===k;
    const pick=row(el,(on?'Equipped · ':'Take ')+(k?tools[k][0]:'No tool'),k?trailTools[k]:'Travel with the basic kit.',on?null:()=>choose(k),on?'achieved':'');
    pick.dataset.ridgeTool=k||'none';
  }
  add(el,'p','intro','Changing gear equips it for future field jobs. Your other departures keep their original kit.');
  const depart=add(el,'button','solid','Depart · Free');
  depart.dataset.depart=id;
  depart.onclick=()=>{d.close();start(id,'none')};
  const review=()=>ridgePack(s,id,start,save,equip);
  majorLoads(el,s,id,code=>start(id,code),'or leave for free',review);
  d.dataset.departure=id;
  showMenu(d,'ridgePack',()=>()=>review)();
}
