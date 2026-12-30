import {localLight} from './clock.js';
import {makeTown} from './town.js?v=38';
import {slots,towns,townName} from './towns.js?v=32';
import {snapshot,deletedCopy} from './checkpoint.js?v=13';
import {archive,download} from './backup.js?v=40';
import {readDeleted} from './recovery.js?v=40';

function add(parent,tag,cls,text){
  const element=document.createElement(tag);
  if(cls)element.className=cls;
  if(text)element.textContent=text;
  parent.append(element);
  return element;
}
function button(parent,label,run,cls){
  const b=add(parent,'button',cls,label);
  b.type='button';
  b.onclick=run;
  return b;
}
function picture(card,record){
  const canvas=add(card,'canvas','bw-place');
  canvas.width=384;canvas.height=180;canvas.setAttribute('aria-hidden','true');
  try{
    const state=record?JSON.parse(record):{};
    const light=record?localLight(state):{phase:'dawn',minutes:390,season:'spring'};
    makeTown(canvas)({...state,visit:true},2,light);
  }catch{canvas.remove()} // An older town may lack data for the preview.
}

export function manageSaves(view,back,commit,blocked){
  const action=(label,run)=>({label,run});
  const savesBack=back=>({back,label:'Back to manage saves'});
  function list(slotToFocus,actionToFocus){
    const data=snapshot(localStorage),pair=towns(data);
    const content=view.panel('Manage saves',{back,label:'Back to cloud saves'});
    const panel=add(content,'div','bw-manager');
    const grid=add(panel,'div','bw-slots');
    for(const town of pair){
      const {slot,empty,active,name,detail}=town;
      const card=add(grid,'section','bw-slot'+(empty?' vacant':active?' current':''));
      card.dataset.slot=slot;
      card.setAttribute('aria-label','Slot '+slot+' · '+(empty?'Empty':name));
      picture(card,data[slots[slot-1].key]);
      const wrap=add(card,'div','bw-slotBody');
      add(wrap,'span','bw-slotTag','Slot '+slot+(empty?' · Empty':active?' · Playing':''));
      add(wrap,'h3','',empty?'A new beginning':name);
      add(wrap,'p','',empty?'Start at the mill with Mara. Your other town stays safe.':detail);
      const actions=add(wrap,'div','bw-slotActions');
      if(empty)button(actions,'New game',()=>naming(town,'new'),'solid');
      else{
        if(!active)button(actions,'Open',()=>commit({type:'open',slot}),'solid');
        button(actions,'Rename',()=>naming(town,'rename'),'bw-secondary');
        button(actions,'Delete',()=>pair[2-slot].empty?naming(town,'restart'):review(town,{type:'delete',slot}),'bw-secondary bw-danger');
      }
      if(deletedCopy(localStorage,slot))button(wrap,'Recover',()=>review(town,{type:'recover',slot}),'bw-recover');
    }
    if(slotToFocus){
      const card=grid.querySelector('[data-slot="'+slotToFocus+'"]');
      const source=Array.from(card.querySelectorAll('button')).find(b=>b.textContent===actionToFocus);
      source?.focus({preventScroll:true});
      source?.scrollIntoView({block:'nearest'});
    }
  }
  function naming(town,type,draft){
    const {slot,name}=town,rename=type==='rename',restart=type==='restart';
    const title=rename?'Rename town':restart?'Start over?':'New game';
    const cancel=()=>list(slot,rename?'Rename':restart?'Delete':'New game');
    const content=view.panel(title,savesBack(cancel));
    const panel=add(content,'div','bw-manager bw-naming');
    add(panel,'p','',rename?'Slot '+slot+' · Only the save name will change.':
      restart?'“'+name+'” is your only town. Name a new one to take its place. You’ll review the deletion next.':
        'Slot '+slot+' · Your first morning in Bellwater begins at the mill.');
    const form=add(panel,'form','bw-nameForm');
    add(form,'label','','Town name').htmlFor='bw-town-name';
    const field=add(form,'input');
    field.id='bw-town-name';field.autocomplete='off';field.spellcheck=false;
    field.placeholder='Mara’s Landing';
    field.value=draft??(rename?name:'');
    const note=add(form,'p','bw-nameNote','Up to 32 characters.');
    note.id='bw-name-note';note.setAttribute('role','status');
    field.setAttribute('aria-describedby',note.id);
    const row=add(form,'div','bw-managerFoot');
    button(row,'Cancel',cancel,'bw-secondary');
    const submit=add(row,'button','solid',rename?'Save name':restart?'Continue':'Start new game');
    submit.type='submit';
    form.onsubmit=e=>{
      e.preventDefault();
      const clean=townName(field.value);
      if(!clean){
        field.setAttribute('aria-invalid','true');
        note.textContent='Enter 1–32 visible characters. Leave out angle brackets and line breaks.';
        field.focus();return;
      }
      const job={type,slot,name:clean};
      if(restart)review(town,job);
      else commit(job);
    };
    field.focus({preventScroll:true});
    field.select();
  }
  async function review(town,job){
    const {slot,type}=job,restore=type==='recover',restart=type==='restart';
    const cancel=()=>list(slot,restore?'Recover':'Delete');
    const menu=restart?{back:()=>naming(town,type,job.name),label:'Back to town name'}:savesBack(cancel);
    view.busy('Checking the save…');
    const other=towns(snapshot(localStorage))[2-slot];
    let title,detail,file;
    try{
      let data=snapshot(localStorage);
      if(restore){
        job.copy=deletedCopy(localStorage,slot);
        const prior=await readDeleted(job.copy,slot);
        title='Restore “'+prior.town.name+'”?';
        detail='Backup from '+new Date(prior.createdAt).toLocaleString()+' · '+prior.town.detail+'\n\n'+
          (town.empty?'Reopen this town in slot '+slot+'.':'Replace “'+town.name+'” in slot '+slot+'. Its current progress becomes the new recovery copy.');
        const {key,battles}=slots[slot-1];
        for(const k of [key,...battles])delete data[k];
        data={...data,...prior.data};
      }else{
        title='Delete “'+town.name+'”?';
        detail='Slot '+slot+' · '+town.detail+'\n\nRemove this town and its battles from this device and the cloud. '+
          (restart?'“'+job.name+'” will start at the mill.':'');
      }
      file=await archive(data);
    }catch{
      if(!blocked())view.problem('Backup unavailable','The backup could not be prepared. Your towns are unchanged.',[action('Back to saves',cancel)],menu);
      return;
    }
    if(blocked())return;
    if(!other.empty)detail+=' “'+other.name+'” stays intact.';
    detail+='\n\n'+(restore&&town.empty?'This uses the local recovery copy.':
      'This device keeps one backup per slot until sign-out or the next replacement.');
    if(!restore&&deletedCopy(localStorage,slot))detail+=' This replaces the previous backup for slot '+slot+'.';
    detail+=' Download a copy to keep it longer.';
    view.problem(title,detail,[
      action('Cancel',cancel),
      action(restore?'Download with restored town':'Download backup',()=>download(file)),
      {...action(restore?'Restore town':restart?'Delete & start over':'Delete town',()=>commit(job)),danger:!restore||!town.empty}
    ],menu);
  }
  list();
}
