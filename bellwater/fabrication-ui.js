import {elapse} from './campaign.js?v=59';
import {currentAge} from './campaign-age.js?v=55';
import {titles,available} from './chapters.js?v=59';
import {connected} from './connection.js?v=59';
import {fieldBrief,loadsFor} from './field-orders.js?v=55';
import {trailGear} from './trail-orders.js?v=55';
import {jobs,jobsText} from './company.js?v=55';
import {supplyReceipt} from './service.js?v=55';
import {hour} from './resource-ledger.js?v=55';
import {relics,outfit,issued,learned} from './equipment.js';
import {worksKeepsakes} from './works-keepsakes.js?v=59';
import {paintWorkshop} from './fabrication-art.js?v=46';
import {readWorks,products,orders,plans,worksLimits,priceText,makeOffer,make,setOrder,produce,
  setProvision,provisionNote,
  patternName,productName,labour,selectedMethod,selectMethod,worksMethods,sharedMethods,investment,invest,collectParcel} from './fabrication.js?v=55';

const tabs={make:'Make',build:'Build',teach:'Teach',supply:'Supply',keeps:'Keepsakes'};
const routesFor=k=>'Wisp · '+jobs.filter(job=>trailGear(job).includes(k)).map(job=>jobsText[job]).join(' · ');
const label=id=>products[id].toLowerCase();
function projectRows(s){
  return worksKeepsakes(s).filter(row=>row.age<=currentAge(s));
}
function forecast(s){
  const order=s.works?.order;
  if(!order||order==='off')return 'Off · Only make goods by hand.';
  // Simulate the same sequence as hour(), stopping just before fabrication
  // to show the actual reason a batch will wait (even after trade).
  const next={...s,works:{...s.works,order:'off'}};
  hour(next);
  next.works.order=order;
  const id=produce(next);
  if(id)return 'Next shift · Make 1 '+label(id)+'. Leaves '+next.flour+' flour, '+next.timber+' timber and '+next.ore+' ore.';
  const targets=order==='both'?Object.keys(products):[order];
  return 'Next shift · Hold. '+targets.map(k=>products[k]+' · '+makeOffer(next,k,true).why).join(' ');
}

// Show only accessible investments and fresh departures. A paused or
// signed outing has already settled its cargo and cannot use shelf stock.
export function workshopUses(s){
  const uses=[];
  if(!s.car)return uses;
  const add=(type,id)=>{
    const offer=investment(s,type,id);
    if(!offer||offer.why)return;
    uses.push({id:'fab-review-'+type+'-'+id,title:offer.title,line:priceText(offer.price)});
  };
  for(const id of Object.keys(plans))add('build',id);
  for(const key of Object.keys(relics)){
    add('teach',key);
    add('share',key);
  }
  for(const [id,title] of Object.entries(titles)){
    if(s.age.results[id]||s.age.files[id]||!available(s,id))continue;
    const costs=loadsFor(s,id).flatMap(load=>{
      const [raw,goods]=load.choices;
      return goods&&!goods.disabled?['1 '+label(goods.stock)+' replaces '+raw.cost+' '+raw.stock]:[];
    });
    if(costs.length)uses.push({id:'episode-'+id,title:'Pack for '+title,line:costs.join(' · or ')});
  }
  return uses;
}

export function fabricationPages({esc,tag,small,btn,light=()=>({})}){
  let page='make',pending=null,message='';
  function select(s,cmd){
    if(cmd==='fabrication'){
      page='make';pending=null;message='';
    }else if(cmd.startsWith('fab-')&&s.car){
      const [,what,type,id]=cmd.split('-');
      message='';
      if(what==='tab'){
        if(!Object.hasOwn(tabs,type))return null;
        page=type;pending=null;
      }else if(what==='review'){
        if(!investment(s,type,id))return null;
        pending={type,id};
      }else if(what==='do'){
        // Catch up using the OLD order, even when the current tap switches it off.
        elapse(s);
        let ok;
        if(type==='accept'&&pending&&cmd==='fab-do-accept-'+pending.type+'-'+pending.id){
          const offer=investment(s,pending.type,pending.id);
          ok=invest(s,pending.type,pending.id);
          if(ok)message=offer.story;
          pending=null;
        }else if(!pending){
          if(type==='make'){ok=make(s,id);if(ok)message='Made 1 '+label(id)+'.'}
          if(type==='order')ok=setOrder(s,id);
          if(type==='supply'&&/^[012]$/.test(id))ok=setProvision(s,Number(id));
          if(type==='method'||type==='ally')ok=selectMethod(s,id,type==='ally');
          if(type==='claim'){
            const project=projectRows(s).find(p=>p.id===Number(cmd.split('-')[4])&&p.earned);
            ok=project&&collectParcel(s,project.id,id);
            if(ok)message=project.name+' · Received 1 '+label(id)+'.';
          }
        }
        if(!ok)message='Check the current stock and try again.';
      }else return null;
    }else return null;
    return 'fabrication';
  }
  function snapshot(){
    const prior=page,review=pending;
    return ()=>{page=prior;pending=review;message=''};
  }
  const key=()=>pending?'fab-review':'fabrication';
  const segments=(items,active,prefix,title)=>'<div class="fabTabs" role="group" aria-label="'+title+'">'+
    Object.entries(items).map(([id,text])=>'<button data-do="'+prefix+id+'" aria-pressed="'+(id===active)+'">'+text+'</button>').join('')+'</div>';
  function stock(s,w){
    const cap=worksLimits(s);
    const values=Object.entries(products).map(([id,title])=>'<div><b>'+w[id]+' / '+cap[id]+'</b>'+title+'s</div>').join('');
    return '<div class="fabStock">'+values+'</div>'+small(s.flour+' flour · '+s.timber+' timber · '+s.ore+' ore');
  }
  function workshop(s,w){
    const rows=Object.keys(products).map(id=>{
      const {price,savings,why}=makeOffer(s,id);
      const left=Object.entries(price).map(([k,n])=>k+' '+s[k]+' → '+(s[k]-n)).join(' · ');
      return btn('fab-do-make-'+id,'Make 1 '+label(id),why?[priceText(price),why]:[priceText(price),left],why?'locked':'',!!why)+
        (savings.length?small(savings.join('. ')+'.'):'');
    }).join('');
    const uses=workshopUses(s);
    const demand='<details class="fabUses"><summary>Use these goods · '+(uses.length?uses.length+' ready':'None ready')+'</summary>'+
      (uses.length?small('Choose one to preview its cost. These options share the same stock.')+
        uses.map(o=>btn(o.id,o.title,o.line)).join(''):
        small('No affordable investments or new loads right now. Keep goods for the next outing. Replays use no stock.'))+
      btn('fab-tab-supply','Crew supplies',provisionNote(s)||'Off · Optional help with a second request.','plain')+'</details>';
    return demand+tag('Make now')+rows+
      '<div class="fabOrders">'+tag('Workshop standing order')+
      segments(orders,w.order,'fab-do-order-','Choose automatic production')+
      small(forecast(s))+small('One item per hour after deliveries. Choose Both to favor the emptier shelf. Full shelves pause automatically.'+
        (s.life?.priority==='flour'?' Fill the pantry protects 9 flour on automatic orders.':''))+'</div>';
  }
  function supply(s,w){
    const current=String(w.supply?.limit||0),last=supplyReceipt(s);
    const line=(id,work)=>{
      const n=w[id];
      return '<div><b>'+products[id]+'</b>'+small(work)+small(n>1?
        'One use · '+n+' → '+(n-1)+' on the shelf.':'Need '+(2-n)+' more to keep 1 in reserve.')+'</div>';
    };
    return tag('Crew supplies · Optional')+
      small('When a Wisp crew fills the first daily request, a practiced helper at home can cover a second. Standing orders count.')+
      (!s.company?.enlisted?.length?btn('company','Recruit a guild member','Crew supplies start with your first hire.','plain'):'')+
      '<div class="fabSupply">'+line('parts','Repair, salvage or survey crew')+
      line('kits','Woodcutting, grain or rescue crew')+'</div>'+
      tag('Weekly spending limit')+
      segments({0:'Off',1:'1 item',2:'2 items'},current,'fab-do-supply-','Choose a weekly limit for crew supplies')+
      small(provisionNote(s)||'Off · The guild leaves both shelves alone.')+
      (last?'<div class="fieldNote">'+esc(last)+'</div>':'')+
      small('At most 1 spare per day. The allowance renews on Monday in your home time zone. Changing settings keeps earlier spending on the books.')+
      btn('daily','Today’s requests →','','plain')+btn('routes','Crew standing orders →','','plain');
  }
  function project(s,type,id){
    const offer=investment(s,type,id);
    if(!offer)return '';
    return btn('fab-review-'+type+'-'+id,offer.title+' ›',[priceText(offer.price),offer.effect,...offer.why?[offer.why]:[]],offer.why?'locked':'');
  }
  function build(s,w){
    const ids=Object.keys(plans).filter(k=>!plans[k].partner||currentAge(s)>=3);
    const list=ids.filter(k=>!w.built.includes(k)).map(k=>project(s,'build',k)).join('');
    const built=w.built.map(k=>'<div class="sheetAction checked"><b>✓ '+plans[k].name+'</b>'+small(plans[k].effect)+small(plans[k].story)+'</div>').join('');
    return (list?tag('Review before building')+list:'')+
      (built?'<details'+(list?'':' open')+'><summary>Built in town · '+w.built.length+'</summary>'+built+'</details>':'');
  }
  // Use the same orders as the expedition, but only after the town has
  // signed a report. A future story or an unfinished trail stays a surprise.
  function examples(s,keys,regional=false){
    const notes=new Map(keys.map(k=>[k,[]]));
    for(const [id,result] of Object.entries(s.age.results)){
      if(!result||!Object.hasOwn(titles,id)||regional&&!connected(id))continue;
      for(const move of fieldBrief(id)){
        notes.get(move.id)?.push('<div><b>'+esc(titles[id])+' · '+esc(move.label)+'</b>'+
          small(move.phase+' · '+move.detail)+'</div>');
      }
    }
    const groups=Array.from(notes,([k,rows])=>rows.length?
      '<div>'+tag(patternName(k))+rows.join('')+'</div>':'').join('');
    return groups?'<details class="fabExamples"><summary>Techniques on completed outings</summary>'+
      groups+btn('archive','Replay archive →','','plain')+'</details>':'';
  }
  function teach(s,w){
    if(!w.built.includes('bench'))return tag('Teach a crew')+project(s,'build','bench')+
      small('Teach a pattern copied in Gear. Assign it for automatic help on matching Wisp dispatches, even while you wear the original.')+btn('gear','Open Gear','','plain');
    const methods=worksMethods(s),allies=sharedMethods(s),key=selectedMethod(s),ally=selectedMethod(s,true);
    const kit=outfit(s),region=currentAge(s)>=3;
    const copy=Object.keys(relics).filter(k=>learned(s,k));
    const missing=Object.keys(relics).filter(k=>issued(s,k)&&!learned(s,k));
    const assigned=(k,a)=>{
      const active=(a?ally:key)===k;
      const [item,stock,n]=labour(k);
      const detail=a?'Extra regional order when this move applies.':'Saves '+n+' '+stock+' per '+label(item)+'.';
      const overlap=!a&&(kit.pattern===k||kit[k])?' Already carried. Assign for production and dispatch.':'';
      return btn('fab-do-'+(a?'ally':'method')+'-'+(active?'off':k),
        (active?'✓ ':'')+patternName(k)+(active?' · Stand down':' · Assign'),[detail+overlap,routesFor(k)],active?'checked':'');
    };
    const base=tag('Crew · '+(key?patternName(key):'None'))+
      small('On a matching Wisp dispatch, your captain can automatically use one assigned method to aid a search, mark a way back or teach a skill. Wearing the item alone gives no automatic help.')+
      small('On story outings, you decide whether to let the captain use a matching order. A crew technique shares your normal order. Switch freely before leaving.')+
      examples(s,copy)+
      methods.map(k=>assigned(k,false)).join('')+
      copy.filter(k=>!methods.includes(k)).map(k=>project(s,'teach',k)).join('')+
      (!copy.length?small('Copy a signature in Gear to teach your first crew.'): '')+
      (missing.length?btn('gear','Copy patterns in Gear',missing.map(patternName).join(' · '),'plain'):'');
    if(!region)return base;
    const hasExchange=w.built.some(k=>plans[k]?.partner);
    return base+'<div class="fabOrders">'+tag('Ally · '+(ally?patternName(ally):'None'))+
      (!hasExchange?btn('fab-tab-build','Open a regional exchange','Trade with Ironfall or Larkspur to share your crew’s lessons.'):
      !methods.length?small('Teach a pattern first.'):small('In Age III, an ally can use their technique alongside a different crew or hero technique. Each move works once.')+
      allies.map(k=>assigned(k,true)).join('')+
      methods.filter(k=>!allies.includes(k)).map(k=>project(s,'share',k)).join(''))+'</div>';
  }
  function keeps(s,w,rows){
    let age='';
    const ready=r=>r.earned&&!w.claimed.includes(r.id);
    const entries=rows.filter(ready).concat(rows.filter(r=>!ready(r)));
    return small('Finish a project outing using a technique or major load. Each project sends one parcel, even if you first earn it on replay.')+
      btn('archive','Replay archive →','','plain')+
      entries.map(r=>{
        const section=ready(r)?'Choose a parcel':'Age '+(r.age===2?'II':'III');
        const title=age!==section?tag(section):'';
        age=section;
        const received=w.claimed.includes(r.id);
        const offers='<div class="fabParcel">'+Object.keys(products).map(k=>{
          const full=w[k]>=worksLimits(s)[k];
          return btn('fab-do-claim-'+k+'-'+r.id,products[k],full?'Shelf full':'Take 1','',full);
        }).join('')+'</div>';
        return title+'<div class="sheetAction '+(r.earned?'checked':'locked')+'"><b>'+(r.earned?'✓ ':'')+esc(r.name)+'</b>'+
          small(r.detail)+(r.earned?small([r.source,received?'Parcel collected':'Choose one gift'].filter(Boolean).join(' · '))+
          (received?'':offers):'')+'</div>';
      }).join('');
  }
  function review(s){
    const {type,id}=pending,offer=investment(s,type,id);
    if(!offer)return btn('fab-tab-'+page,'Back to the workshop');
    return tag('One-time investment')+'<h3>'+esc(offer.title)+'</h3>'+small(offer.effect)+
      (type==='build'?'':small(routesFor(id))+examples(s,[id],type==='share'))+
      '<div class="fieldNote"><b>'+priceText(offer.price)+'</b>'+small(offer.why||offer.after)+'</div>'+
      (offer.why?btn('fab-tab-make','Make supplies'):btn('fab-do-accept-'+type+'-'+id,'Confirm · '+offer.title,'Spend these supplies permanently.','prime'))+
      btn('fab-tab-'+page,'Cancel','','plain');
  }
  function view(s){
    if(!s.car)return small('The first train opens the workshop.');
    const w=readWorks(s.works),rows=projectRows(s);
    const parcels=rows.filter(r=>r.earned&&!w.claimed.includes(r.id)).length;
    const cap=worksLimits(s);
    const full=Object.keys(products).every(id=>w[id]>=cap[id]);
    const title='Industry workshop';
    const content=pending?review(s):({make:workshop,build,teach,supply,keeps})[page](s,w,rows);
    const description='Workshop on the quay. '+w.built.map(k=>plans[k].name).concat(rows.filter(r=>r.earned).map(r=>r.name)).join(', ');
    const notes={
      make:'For a major load, 1 part covers its ore cost or 1 kit covers its timber cost. You can also invest goods here. Recipes protect 3 flour, 2 ore and 4 timber.',
      build:'Each building stays in town. Review the effect and remaining stores before you commit.',
      teach:'A hero brings a signature. The guild copies a pattern. Teach that pattern here to keep its method available when you change gear.',
      supply:'The crew spends a spare only when a free helper can finish another request. This gives daily credit only. No extra lunch, salvage, field practice or discoveries.',
      keeps:'Each lantern on the line comes from an outing. A replay can light a lantern without changing your original story.'
    };
    return '<div class="fabBook"><div class="fabHead"><h2>'+title+'</h2>'+
      segments({...tabs,keeps:tabs.keeps+(parcels?' · '+parcels:'')},page,'fab-tab-','Workshop pages')+'</div>'+
      '<div class="fabLayout"><section class="fabQuay">'+
      '<canvas data-workshop width="384" height="174" role="img" aria-label="'+esc(description)+'"></canvas>'+
      stock(s,w)+(message?'<div class="fieldNote" role="status">'+esc(message)+'</div>':'')+
      small(notes[page])+(parcels&&page!=='keeps'?btn('fab-tab-keeps',full?'Free shelf space to collect · '+parcels+' waiting':'Collect a parcel · '+parcels+' ready','','glow'):'')+
      btn('works','Stores & production','','plain')+'</section><section>'+content+'</section></div></div>';
  }
  function paint(s,body){
    const canvas=body.querySelector('[data-workshop]');
    if(canvas)paintWorkshop(canvas,s,projectRows(s),light());
  }
  return {views:{fabrication:view},snapshot,select,key,paint};
}
