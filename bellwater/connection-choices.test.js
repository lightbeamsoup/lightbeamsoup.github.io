import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionEpisodes} from './connection.js';
import {confirmOrder} from './connection-ui.js';

test('Regional orders lead with people and commitments. Opening the consequences never applies the choice.',t=>{
  const ctx={town:{seed:5,age:{gear:{},results:{}}},facts:{},cart:'none'};
  const gradient=()=>({addColorStop(){}});
  const canvas={createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){},translate(){},scale(){},save(){},restore(){}};
  const node=tag=>({tag,children:[],dataset:{},textContent:'',
    append(child){this.children.push(child)},replaceChildren(){this.children=[]},
    querySelector(){return null},setAttribute(){},getContext(){return canvas},showModal(){this.open=true},close(){this.open=false}});
  const pages=node('section'),parts={pages,folio:node('dialog'),folioTitle:node('h2'),folioKicker:node('p')};
  const prior=globalThis.document;
  t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
  globalThis.document={createElement:node,getElementById:id=>parts[id],querySelector:()=>null};
  const text=e=>[e.textContent,...e.children.map(text)].join(' ');
  const cases=[
    ['cHearthBoat',{checked:true},'orin',/school roll/,/gift order/],
    ['cCount',{phase:'keeper'},'home',/courier covers warnings/,/future flight/],
    ['cFitting',{phase:'choose'},'school',/No fixed service/,/left peg/],
    ['cSignature',{phase:'memory'},'map',/Skip this afternoon with Nia/,/hut signal/],
    ['cContract',{remedy:'day'},'freight',/warm cabin/,/stranded travelers/],
    ['cCouncilGrove',{phase:'vote'},'quay',/One steward/,/covered dock/],
    ['cBrassVoice',{phase:'reader'},'who1',/power in the coil/,/one more charge/],
    ['cBrassBench',{phase:'choose'},'quick',/quicker start/,/2 fewer beats/],
    ['cBrassNetwork',{phase:'sign'},'sign',/permanent.*wind warning/,/final rescue/],
    ['cStation',{plan:'passage',fallback:'ship'},'ring',/This dedication is permanent/,/Lantern stairs.*Echo tunnel/],
    ['cBrassDoor',{phase:'lock',k:0,v:[4,4,0]},'exit',/give up one hull point/]
  ];
  for(const [id,stage,key,stake,spoiler] of cases){
    const module=connectionEpisodes[id],state={...module.initial(ctx),...stage};
    const before=structuredClone({state,ctx});
    const view=module.view(state,ctx),action=view.actions.find(a=>a.id===key);
    let applied=false;
    confirmOrder({id,module,state,ctx},action,()=>{applied=true});
    const more=pages.children.find(e=>e.tag==='details');
    const plain=[view.body,view.quote,...view.actions.map(a=>a.detail),...pages.children.filter(e=>e!==more).map(text)].join(' ');
    assert.match(plain,stake,id);
    if(spoiler){
      assert.doesNotMatch(plain,spoiler,id);
      assert.ok(more&&!more.open,id);
      assert.equal(more.children[0].textContent,'Show exact effects · includes later stories');
      more.open=true;
      assert.match(text(more),spoiler,id);
    }else assert.equal(more,undefined,id);
    assert.deepEqual({state,ctx},before,id);
    assert.equal(applied,false,id);
    pages.children.find(e=>e.dataset.decision===key).onclick();
    assert.equal(applied,true,id);
  }
});
