// The quartermaster owns three issue lists and one signature slot per named
// hero. Every other copy belongs to a role, never to a roster of individuals.
export const standards={
  field:{name:'Survey satchel',role:'Scouts',text:'One extra oar turn per reach. Read the ground and look farther ahead in Industry.'},
  rigging:{name:'Rigger’s tools',role:'Fitters',text:'One extra wood at the foundry. Better repairs and machine handling in Industry.'},
  ward:{name:'Watch coat',role:'Wardens',text:'Guard lasts another half second at the Belfry and riverworks. Protect the crew in Industry.'}
};
export const supplies={
  parts:{name:'Parts',stock:'ore',use:'Spare fittings, tools and repairs'},
  scouts:{name:'Scouts',stock:'timber',use:'Route information and early warnings'},
  guards:{name:'Guards',stock:'flour',use:'Extra protection and rescue supplies'}
};
export const relics={
  charm:['mara','Reed charm','jobMara','The lost floats','Mend restores one more health. Helps with field medicine.','Woven dressings','guards'],
  reed:['mara','Dawn Reed','apprentice','Three sets of hands','Arc hits for one more damage. Favors breaking through threats.','Spark pins','parts'],
  anchor:['orin','Dock ring','jobOrin','The lantern run','Harpoon hits for one more damage. Helps with heavy loads.','Tow rings','parts'],
  hook:['orin','Tidehook','kiln','The breathing kiln','Harpoon buys another half second. Reaches across gaps.','Rescue clips','guards'],
  lining:['tess','Copper lining','jobTess','Little iron feet','Blocks the first generator stall. Protects against shocks.','Insulated cuffs','guards'],
  gauge:['tess','Tess’s gauge','yard','The cinder lots','Two seconds of generator progress. Helps fine-tune machinery.','Pressure dials','parts'],
  seal:['pip','Courier seal','jobPip','The summer post','Adds six points to every scout’s sign chance. Helps with negotiations.','Pass books','scouts'],
  lantern:['pip','Last Lantern','seam','The Last Lantern','Reveals traces and hidden routes in Industry.','Field lenses','scouts']
};
export const heroNames={mara:'Mara',orin:'Orin',tess:'Tess',pip:'Pip'};
export const blueprint=id=>'copy'+id[0].toUpperCase()+id.slice(1);
export const issued=(s,id)=>Object.hasOwn(relics,id)&&!!s.age?.results?.[relics[id][2]];
export const newlyFound=id=>Object.keys(relics).find(k=>relics[k][2]===id);
export const learned=(s,id)=>issued(s,id)&&!!s.age.results[blueprint(id)];
export function readGear(data){
  const gear={standard:Object.hasOwn(standards,data?.standard)?data.standard:'field',slots:{},pattern:null};
  for(const [key,[hero]] of Object.entries(relics)){
    if(data?.slots?.[hero]===key)gear.slots[hero]=key;
    if(data?.pattern===key)gear.pattern=key;
  }
  return gear;
}
export function signature(s,hero){
  const k=s.age?.gear?.slots?.[hero];
  if(issued(s,k)&&relics[k][0]===hero)return k;
  return Object.keys(relics).find(id=>relics[id][0]===hero&&issued(s,id));
}
export function outfit(s){
  const gear=readGear(s.age?.gear);
  const kit={standard:gear.standard,pattern:learned(s,gear.pattern)?gear.pattern:null};
  for(const [k,[owner]] of Object.entries(relics))kit[k]=signature(s,owner)===k;
  return kit;
}
export function equip(s,key){
  if(!s.orin)return false;
  const gear=s.age.gear;
  if(Object.hasOwn(standards,key))gear.standard=key;
  else if(issued(s,key))gear.slots[relics[key][0]]=key;
  else if(key==='stow')gear.pattern=null;
  else if(typeof key==='string'&&key.startsWith('issue-')&&learned(s,key.slice(6)))gear.pattern=key.slice(6);
  else return false;
  return true;
}
// The first keepsake fills an empty slot. Discovering a second one never
// silently retires a favorite, regardless of which was found first.
export function receive(s,id){
  const item=newlyFound(id);
  if(item){
    const owner=relics[item][0];
    const prior=Object.keys(relics).find(k=>k!==item&&relics[k][0]===owner&&issued(s,k));
    s.age.gear.slots[owner]=prior||item;
  }
  for(const k of Object.keys(relics)){
    if(id===blueprint(k)&&!s.age.gear.pattern)s.age.gear.pattern=k;
  }
}
