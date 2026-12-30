import test from 'node:test';
import assert from 'node:assert/strict';
import {installMenus,showMenu,dismissMenu} from './menus.js';

// Exercise real click capture, the return trail and the two dialog types.
// No browser history, town, service or account is needed for these checks.
function menus(t){
  const doc=new EventTarget();
  const globals={document:doc,window:new EventTarget(),history:{state:{}},MutationObserver:class{observe(){}}};
  for(const [k,v] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
    t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]});
  }
  let active=null,view;
  doc.closest=()=>null;
  doc.querySelector=()=>active;
  doc.querySelectorAll=()=>[];
  function dialog(id){
    const d=Object.assign(new EventTarget(),{
      id,open:false,scrollTop:0,contains:()=>true,querySelectorAll:()=>[],
      querySelector:selector=>selector==='.menuBack'?d.back:null,back:{setAttribute(){}},
      showModal(){active=d;d.open=true},close(){d.open=false;active=null;view=null}
    });
    return d;
  }
  const desk=dialog('desk'),book=dialog('folio');
  installMenus();
  function draw(key,mode){
    const d=key==='gear'?book:desk;
    showMenu(d,key,()=>()=>draw(key),mode)();
    view=key;
  }
  function go(key,mode){
    if(active)doc.dispatchEvent(new Event('click'));
    draw(key,mode);
  }
  return {desk,book,go,back:()=>active.back.onclick(),close:()=>dismissMenu(active),view:()=>view};
}

test('Close returns to the hall across tools and dialogs, Back retraces one link',t=>{
  const m=menus(t);
  m.go('hall');
  m.desk.scrollTop=132;
  m.go('company');
  m.go('member');
  m.back();
  assert.equal(m.view(),'company');
  m.go('atlas','tab');
  m.go('gear');
  m.close();
  assert.equal(m.view(),'hall');
  assert.equal(m.desk.scrollTop,132);
  assert.equal(m.book.open,false);
  m.close();
  assert.equal(m.view(),null);
  m.go('atlas');
  m.go('gear');
  m.close();
  assert.equal(m.view(),null);
});

test('A previous visit to the same tool cannot swallow the hall or replay a report',t=>{
  const m=menus(t);
  m.go('service');
  m.go('hall');
  m.go('service');
  m.close();
  assert.equal(m.view(),'hall');
  m.go('result','travel');
  m.close();
  assert.equal(m.view(),'hall');
  m.back();
  assert.equal(m.view(),'service');
  m.close();
  assert.equal(m.view(),null);
});

test('Switching from the room and long visits keep a single exit back to the room',t=>{
  const m=menus(t);
  m.go('hall');
  m.go('wisp','tab');
  for(let i=0;i<30;i++)m.go('page-'+i);
  m.close();
  assert.equal(m.view(),'hall');
  assert.equal(m.desk.back.hidden,true);
  m.close();
  assert.equal(m.view(),null);
});

test('Back remembers ordinary panels without opening a new story in the same position',t=>{
  const m=menus(t);
  const panel=(open,story)=>({open,classList:{contains:key=>story&&key==='choiceEffects'}});
  let list=[panel(true,false),panel(true,true),panel(true,false)];
  m.desk.querySelectorAll=selector=>selector==='details'?list:[];
  m.go('member');
  m.go('training');
  list=[panel(false,false),panel(false,true),panel(false,true)];
  m.back();
  assert.deepEqual(list.map(item=>item.open),[true,false,false]);
});

test('Close leaves a tool at the district where it opened, then Back restores the town map',t=>{
  const m=menus(t);
  m.go('directory');
  m.go('directory-foundry');
  m.go('fabrication');
  m.go('gear');
  m.close();
  assert.equal(m.view(),'directory-foundry');
  m.back();
  assert.equal(m.view(),'directory');
  m.close();
  assert.equal(m.view(),null);
});
