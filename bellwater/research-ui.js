import {studies,devices,questions,evidence,turn,teach,install,prototype,hasParts,canCraft,workshopCost,craft} from './research.js?v=46';
import {studyPreview} from './forecast.js?v=46';

function bench(id,rig){
  const parts=Array(12).fill('<div class="blank" aria-hidden="true"></div>');
  const points=['30 0','60 30','30 60','0 30'],directions=['north','east','south','west'];
  rig.cells.forEach(({ends,pos,lit},i)=>{
    const line='M'+points[ends[0]]+' L30 30 L'+points[ends[1]];
    const label='Turn '+(i+1)+' · '+ends.map(n=>directions[n]).join(' and ')+(lit?' · joined':'');
    parts[pos]='<button class="'+(lit?'lit':'')+'" aria-label="'+label+'" data-do="rs-turn-'+id+'-'+i+'">'+
      '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="'+line+'" stroke="#0a2525" stroke-width="18"/>'+
      '<path d="'+line+'" stroke="currentColor" stroke-width="11"/><path d="'+line+'" stroke="#fff3" stroke-width="4"/>'+
      '<circle cx="30" cy="30" r="12" fill="#143d3c" stroke="currentColor" stroke-width="3"/>'+
      '<text x="30" y="35" text-anchor="middle" fill="#fff3d3">'+(i+1)+'</text></svg></button>';
  });
  const at=c=>(Math.floor(c.pos/4)+.5)*100/3;
  return '<div class="testBench" style="--glow:'+studies[id].color+'"><div class="rig">'+
    '<span class="in" style="top:'+at(rig.cells[0])+'%">➜</span>'+parts.join('')+
    '<span class="out" style="top:'+at(rig.cells.at(-1))+'%">➜</span></div></div>';
}

export function researchPages({btn,cols,heading,tag,para,small,stash,done,toolPreview}){
  let focus='',built='';
  function research(s){
    const r=s.research,current=studies[r.active];
    const method=k=>{
      const t=studies[k];
      if(r.active===k)return done(t.name+' · Installed',t.benefit);
      if(r.known.includes(k))return btn('rs-use-'+k,'Install '+t.name,studyPreview(s,k,t.benefit));
      if(!evidence(s,k))return '<div class="sheetAction locked"><b>'+t.name+'</b>'+small(t.clue)+'</div>';
      return btn('rs-study-'+k,(r.drafts[k]?'Resume · ':'Try · ')+t.name,t.benefit,r.pinned===k?'glow':'');
    };
    const group=n=>questions(s).filter(id=>studies[id].age===n).map(method).join('');
    return cols(heading('Tess’s workshop · '+r.known.length+'/'+questions(s).length,'Rediscovered designs')+
      para('Bring evidence from a chapter or the atlas. Test a model, then teach the town. You can switch the working design for free.')+
      (current?done(current.name,current.benefit)+btn('rs-use-idle','Take the design offline',studyPreview(s,'idle',''),'plain'):small('The workbench is open.'))+
      btn('inventions','Build a rare tool','Use a proven design and an atlas find.','prime')+
      btn('atlas','Open Nia’s atlas','Explore the valley for clues.'),
      (s.age.results.cPostbag?btn('region-1','Age III · The brass threshold','Field trials and shared technology.','glow'):'')+
      (s.car?tag('Age II · Industry')+group(2):'')+
      tag('Age I · Rediscovery')+group(1)+(!s.car?small('Three more designs open with the first train.'):''));
  }
  function model(s){
    if(!focus||!evidence(s,focus))return research(s);
    const t=studies[focus],r=s.research;
    if(r.known.includes(focus))return cols(heading('Proven design',t.name)+para(t.proof)+done('Taught in Bellwater',t.benefit),
      btn('inventions','Build a tool','See the plans at the workbench.','prime')+btn('research','All designs'));
    const rig=prototype(s,focus),i=rig.first;
    const other=studies[r.active];
    return cols(heading('Prototype · Tap a part to turn it',t.name)+bench(focus,rig)+
      small('Join both arrows through the numbered parts in order. A bright pipe carries the flow.'),
      tag('Tess asks')+para(t.question)+tag('When installed')+para(t.benefit)+
      (rig.ready?btn('rs-prove-'+focus,'Teach Bellwater',studyPreview(s,focus,other?'Replaces '+other.name+'. You keep both designs.':'Install this method.'),'prime'):
        btn('rs-turn-'+focus+'-'+i,'Ask Tess to turn part '+(i+1),'She’ll turn it a quarter turn toward the next connection.','glow'))+
      btn('pin-goal-study-'+focus,s.board.goals?.includes('study-'+focus)?'Unpin upgrade':'Pin upgrade to report','','plain')+
      btn('research','All designs','','plain'));
  }
  function inventions(s,b){
    const preview=toolPreview(s);
    const cards=Object.entries(devices).filter(([,d])=>s.car||studies[d.study].age===1).map(([id,d])=>{
      if(b.tools.includes(id))return b.tool===id?done(d.name+' · Equipped',d.detail):btn('tool-'+id,'Equip '+d.name,preview.describe(id));
      const {spend,help,source}=workshopCost(s,id);
      const ready=canCraft(s,id);
      const requirements=[!s.landing?'Open the landing.':'',!s.research.known.includes(d.study)?'Prove '+studies[d.study].name+'.':'',!hasParts(s,id)?d.hint:''].filter(Boolean);
      const available=s[d.stock]-(d.stock==='ore'&&!s.third?2:0);
      if(!help&&available<spend)requirements.push('Gather '+(spend-available)+' more '+d.stock+'.');
      const price=spend+' '+d.stock+(source?' · '+source:'');
      return btn('rs-craft-'+id,(ready?'Build & equip · ':'')+d.name+' · '+price,
        ready?preview.describe(id):'When equipped · '+d.detail+' To unlock · '+requirements.join(' '),'',!ready);
    }).join('');
    return cols(heading('Tess’s workshop · Wisp tools','Field inventions')+
      para('Combine an atlas find with a proven design. Each build equips the new tool and keeps the old one in Tools.')+preview.header+
      (preview.current?small(preview.current):'')+preview.back+
      small('Inventions help while equipped. Only tools recovered at sites can teach permanent patrol patterns in Age II.')+
      small(stash(s))+small('Short on supplies? Bring home 2 or more on a timber or iron trail. Neighbors cover a shortage of that material on one-time builds.')+
      (built?done('Made the '+devices[built].name,b.tool===built?'Equipped for your next trail.':'Stored in Tools.'):'')+
      (Object.keys(b.service?.workshop||{}).length?btn('service','Guild salvage','One part per material. A shortage covered by neighbors leaves the part for later.'):'')+
      btn('kit','Review field tools')+btn('research','All designs','','plain'),
      cards+btn('atlas','Search the atlas','','glow'));
  }
  function select(s,id){
    if(id==='research'||id==='inventions'){built='';return id}
    if(!id.startsWith('rs-'))return null;
    const [,action,k,n]=id.split('-');
    if(action==='use'){install(s,k);return 'research'}
    if(action==='craft'){built=craft(s,k)?k:'';return 'inventions'}
    if(!evidence(s,k))return 'research';
    focus=k;
    if(action==='turn')turn(s,k,Number(n));
    if(action==='prove')teach(s,k);
    return 'model';
  }
  function snapshot(){
    const state=[focus,built];
    return ()=>{[focus,built]=state};
  }
  return {snapshot,views:{research,model,inventions},select};
}
