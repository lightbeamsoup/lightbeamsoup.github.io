// Distinct experiences, rather than repeated orders, grant the crew experience.
export const members={
  mara:{name:'Mara',role:'Mill mage',wish:'Trace the water all the way to the sea with Nia.',
    paths:[['arc','Stormcaller','Arc deals 5 to each target.'],['mend','Lifebinder','Mend restores up to 10 health.']]},
  orin:{name:'Orin',role:'Ferryman',wish:'Get the children across the river in every season.',
    paths:[['guard','River wall','Guard lasts 4 seconds.'],['hook','Line master','Harpoon delays an attack by 3.5 seconds.']]},
  tess:{name:'Tess',role:'Millwright',wish:'Build a machine anyone in the valley can repair.',
    paths:[['start','Quick fit','Start 3 seconds ahead on the generator.'],['insulate','Insulation','Wisp shocks deal 1 less damage to Tess.']]},
  pip:{name:'Pip',role:'Guild surveyor',wish:'Bring a forgotten village back onto the map.',
    paths:[['track','Trail reader','Pip gets +8 points to find the railway sign.'],['dispatch','Signal runner','Reveal a switch route on each railway trial.']]}
};
export const thresholds=[0,2,5,9,14];
export function roster(s){
  const r=s.age?.results||{}, crew={};
  for(const [id,member] of Object.entries(members)){
    const work=[];
    function add(condition,name,xp=1){if(condition)work.push({name,xp})}
    const river=id==='mara'||id==='orin';
    const shop=id==='tess';
    add(s.wheel&&id==='mara','Letting go',2);
    add(s.orin&&id==='orin','First loaves',2);
    add(s.ending&&river,'The first bell',2);
    add(s.machine&&shop,'Paired gears',2);
    add(r.order&&(river||shop),'A working shift');
    add(r.reedbank,'Reedbank crossing',2);
    add(r.reedbank?.charter==='school','River school');
    add(r.forge,'Foundry trials',shop?4:2);
    add(r.forge?.masterwork&&shop,'Masterwork');
    add(s.second&&id==='pip','The underground note',2);
    add(r.survey,'The missing road',id==='pip'?4:2);
    add(r.survey?.hamlet&&id==='pip','Lowfern');
    add(s.tunnel&&(s.leader===id||s.leader==='self'),'Inside the tunnel',2);
    add(s.power,'Riverworks',2);
    add(s.car,'First departure',2);
    for(const [key,record] of Object.entries(r))if(key.startsWith('job')&&record.hero===id)add(true,record.job,3);
    const xp=work.reduce((n,c)=>n+c.xp,0);
    const level=thresholds.filter(n=>xp>=n).length;
    const skill=level>=2?member.paths.find(p=>p[0]===s.age?.skills?.[id])?.[0]||null:null;
    crew[id]={xp,level,skill,work};
  }
  return crew;
}
export function fieldKit(s){
  const crew=roster(s), r=s.age?.results||{};
  return {
    mara:crew.mara.skill,orin:crew.orin.skill,tess:crew.tess.skill,
    brace:r.forge?.tool==='brace'?(r.forge.masterwork?6:4):0,
    charm:!!r.jobMara,anchor:!!r.jobOrin,lining:!!r.jobTess
  };
}
export function signBonus(s,id){
  const f=s.age?.results?.forge;
  return (s.age?.results?.jobPip?6:0)+(f?.tool==='lens'?(f.masterwork?16:12):0)+(id==='pip'&&roster(s).pip.skill==='track'?8:0);
}
export function kitText(kit,generator=false){
  const pieces=[];
  for(const id of generator?['mara','orin','tess']:['mara','orin']){
    const role=members[id].paths.find(p=>p[0]===kit?.[id]);
    if(role)pieces.push(role[1]);
  }
  if(generator&&kit?.brace)pieces.push('Brace +'+kit.brace+'s');
  if(kit?.charm)pieces.push('Reed charm');
  if(kit?.anchor)pieces.push('Dock ring');
  if(generator&&kit?.lining)pieces.push('Copper lining');
  return pieces.join(' · ');
}

// Values are stored in each battle snapshot so retraining cannot rewrite a fight.
export function stats(k={}){
  return {arc:k.mara==='arc'?5:4,mend:(k.mara==='mend'?10:7)+(k.charm===true?1:0),
    hook:k.anchor===true?6:5,delay:k.orin==='hook'?35:20,guard:k.orin==='guard'?40:30,
    work:(k.tess==='start'?30:0)+([4,6].includes(k.brace)?10*k.brace:0),shock:k.tess==='insulate'?1:0};
}
export function effect(s,id){
  const a=s.stats;
  switch(id){
    case 'arc':return a.arc+' to both'+(['rune','fork'].includes(s.gear)?' + 3 echo':'');
    case 'guard':return (['chain','shield'].includes(s.gear)?'Reflect':'Block')+' all · '+a.guard/10+'s';
    case 'mend':return 'Heal '+(s.approach?'skiff':'Tess')+' for '+a.mend;
    case 'hook':return a.hook+' hit · delay '+a.delay/10+'s';
  }
}
