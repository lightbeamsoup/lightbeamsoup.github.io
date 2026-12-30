import {earlier,names,reviewOptions,describeChange,hearingPreview,confirmHearing,chosen} from './town-votes.js?v=46';

// No draft lives in a town save. A ballot is signed only on the second page,
// using the same reviewed terms and eligibility as the first page.
export function hearingPages({btn,cols,heading,tag,para,small,done}){
  let state=null;
  const back=()=>btn('bo-borough','Return to the town plan','','plain');
  const options=s=>s.borough.hearing?.eligible;
  function opened(s){
    if(state?.town!==s)state={town:s,draft:reviewOptions(s)};
    return state;
  }
  function record(s){
    const before=s.borough.hearing?.before;
    return cols(heading('Town council',before?'The second hearing':'No earlier votes to revisit')+
      para(before?'The council signed the changes below. You can still read the original decisions in the Chronicle.':
        'This hearing covers only decisions made before the new votes arrived.'),
      (before?Object.entries(before).map(([k,id])=>done(earlier[k][0],names[id]+' → '+names[chosen(s,k)])).join(''):'')+back());
  }
  function hearing(s){
    if(!options(s))return record(s);
    const {draft,warning}=opened(s),base=reviewOptions(s),p=hearingPreview(s,draft);
    if(!p)return record(s);
    const choices=Object.keys(base).map(key=>{
      const [label,...ids]=earlier[key];
      return '<section class="hearingRow">'+tag(label)+ids.map(id=>
        btn('bo-propose-'+key+'-'+id,(draft[key]===id?'✓ ':'')+names[id]+(base[key]===id?' · Current':''),
          describeChange(s,key,id),draft[key]===id?'prime':'')).join('')+'</section>';
    }).join('');
    return cols(heading('Returning towns · Once per save','A second hearing')+
      para('Revisit any or all of these earlier decisions together. Only signing uses the hearing, including for choices you leave as they are.')+
      small('New votes are separate. Trips underway, signed charters and original chapter reports stay as recorded.')+
      (warning?para(warning):'')+tag('Proposed changes')+p.lines.map(small).join('')+
      (p.blocked?para(p.blocked):'')+
      btn('bo-terms','Review changes','Check the whole proposal before signing.','prime',!!p.blocked)+
      btn('bo-hearing','Reset proposal','Keep the hearing available.','plain')+back(),choices);
  }
  function terms(s){
    if(!options(s))return record(s);
    const current=opened(s),p=hearingPreview(s,current.draft);
    if(!p||p.blocked||p.check!==current.check)return hearing(s);
    return cols(heading('Final review · Once per save','Sign the council record?')+
      p.lines.map(para).join(''),
      tag('One hearing for this whole town')+
      para('Signing makes the listed changes permanent and closes the hearing for all earlier decisions. Everything else stays as it is.')+
      btn('bo-ratify','Sign once and apply changes','This uses your only second hearing.','prime')+
      btn('bo-revise','Edit proposal','','plain')+
      btn('bo-borough','Leave without signing','Come back anytime.','plain'));
  }
  function select(s,id){
    if(id==='bo-hearing'){state=null;return 'hearing'}
    if(!options(s))return;
    const current=opened(s);
    if(id.startsWith('bo-propose-')){
      const [,,key,value]=id.split('-');
      if(!Object.hasOwn(current.draft,key)||!earlier[key].slice(1).includes(value))return;
      state={town:s,draft:{...current.draft,[key]:value}};
      return 'hearing';
    }
    if(id==='bo-revise'){state={town:s,draft:current.draft};return 'hearing'}
    if(id==='bo-terms'){
      const p=hearingPreview(s,current.draft);
      if(!p||p.blocked)return 'hearing';
      state={...current,check:p.check};
      return 'terms';
    }
    if(id==='bo-ratify'){
      if(current.check&&confirmHearing(s,current.draft,current.check)){state=null;return 'hearing'}
      state={town:s,draft:current.draft,warning:'The terms changed. Review the current offer before signing.'};
      return 'hearing';
    }
  }
  function snapshot(){
    const copy=state;
    return ()=>{state=copy};
  }
  return {select,snapshot,views:{hearing,terms}};
}
