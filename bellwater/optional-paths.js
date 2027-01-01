// First-run boundaries only. Read the live episode and leave its saved
// commands untouched. A review may lead back via an existing legal action.
import {shipments} from './order.js?v=28';
import {oreGrid} from './iron-seam.js?v=46';
import {people} from './reedbank-jobs.js';

const lines=[
  [2,'Locks','light keepers or their lens'],[3,'Post','ridge choir or its organ'],
  [4,'Pump','Fen’s cousins or the mold'],[5,'Crossing','climbing club or its ropes']
];
// When the full explanation gives away a later story or a reward, keep
// the route and its requirements visible in a separate warning.
function skip(short,title,details,back,stay,warning){
  return {short,title,details,back,stay,warning};
}
export function beforeLeaving({id,state:t},cmd){
  switch(id+'-'+cmd){
    case 'order-finish':{
      const left=shipments(t);
      if(!left.length)break;
      const orders=left.map(j=>j.name+' · '+(j.need?'Need '+j.need+' more':'Ready now'));
      return skip('Closes '+left.length+' village '+(left.length===1?'order':'orders'),'Deliver the kit now?',[
        'Sending now records '+t.sent.length+' of 3 extras. Mara, Orin and Tess each earn 1 XP either way.',
        ...orders,
        'Each extra adds 1 flour and 1 timber once, up to storage limits. Keep making supplies without a time limit.'
      ],'See village orders','orders',['You can keep making supplies without a time limit.',...orders]);
    }
    case 'reedbank-next':
      if(t.page==='reach'&&t.river.index===0&&!t.rescue)
        return skip('Leaves the rafts behind','Sail past the floating mill?',[
          'The pilots can bring the crews ashore. Tow a raft yourself for a choice of ferry upgrades from the cargo you save. These last for this voyage.'
        ],'Follow the mill whistle','whistle');
      break;
    case 'reedbank-depart':{
      const missed=t.pledges.indexOf(null),drawer=t.river.mail.length>=2&&!t.keepsake;
      if(missed<0&&!drawer)break;
      return skip('Ends this visit to Reedbank','Before bringing Lysa home',[
        ...(missed<0?[]:['Help '+people[missed]+' to open another charter option. Only one charter takes effect.']),
        ...(drawer?['Two letters open the desk drawer at the lift. Nia can keep the tide compass as a memento.']:[]),
        'Review the charter, then choose Stay in Reedbank to return to the square.'
      ],'Review the charter','charter');
    }
    case 'forge-deliver':{
      const n=t.commissions.length;
      if(n>=3)break;
      return skip('Closes village orders · '+n+'/3 filled','Leave the foundry?',[
        ...(n>=2?['Your masterwork is ready.']:['Two orders earn Tess 1 extra XP and improve the '+(t.tool==='lens'?'lens from +12 to +16 sign points.':'brace from 4 to 6 seconds of repair progress.')]),
        'Three orders teach Fen both trades for later demonstrations. Replay can improve the original tool and teach the second trade. Only your first visit earns XP.'
      ],'Return to the forge','back',[
        n>=2?'Your masterwork is ready.':'Fill two orders for a masterwork.',
        'Fill all three for Fen to learn both trades. A replay keeps your tool and can still add either benefit. Only your first visit earns XP.'
      ]);
    }
    case 'survey-send':{
      const other=t.routes.length<2;
      if(t.hamlet&&!other)break;
      return skip('Closes '+(!t.hamlet?(other?'Lowfern and the other route':'Lowfern'):'the other route'),'File Pip’s chart?',[
        ...(t.hamlet?[]:['Deliver Lowfern’s mail for 1 Pip XP and the chance to wire Ina’s mail spur at the signal house.']),
        ...(other?['Chart '+(t.route==='road'?'Kestrel Ridge':'the flooded road')+' to record both routes and explore the other approach.']:[])
      ],t.hamlet?'Chart the other route':'Deliver Lowfern’s mail',t.hamlet?'other':'village',[
        ...(t.hamlet?[]:['Lowfern is still waiting for its mail.']),
        ...(other?['The chart is missing '+(t.route==='road'?'Kestrel Ridge.':'the flooded road.')]:[])
      ]);
    }
    case 'signal-fix7':{
      const open=lines.filter(([i])=>!t.doneJobs.includes(i));
      const mail=t.mail&&!t.doneJobs.includes(6);
      if(!open.length&&!mail)break;
      return skip('Closes the remaining lines','Leave the switchboard?',[
        ...open.map(([,name,load])=>name+' · Saves one space for the '+load+' on the first train.'),
        ...(mail?['Lowfern · Ina’s mail rides the train. Adds 1 scout at the Industry exchange. This is separate from Post.']:[])
      ],'Keep wiring',undefined,['Unfinished lines · '+[...open.map(([,name])=>name),...(mail?['Lowfern']:[])].join(', ')+'.']);
    }
    case 'seam-climb':
      if(!t.dug.includes(oreGrid(t).indexOf('s')))
        return skip('Leaves a journal behind','Leave this gallery?',[
          'The journal tells part of Ivo’s story. Leaving two galleries with oil earns a separate kiln patch. More digging uses oil.',
          'Keep digging and ask Pip to find the journal. Undo a cut to restore oil.'
        ],'Stay in the gallery',undefined,['Digging costs oil. Ask Pip to help find the journal, or undo a cut to recover oil.']);
      break;
    case 'gear-cool':
      if(t.batch===1)return skip('Skips spare pinions','Take the gear to the mill?',[
        'Casting the spare pinions gives you two extra hoist pulls for this lift only.'
      ],'Cast spare pinions','spare');
      break;
    case 'yard-layout':
      if(t.phase==='found')return skip('Closes the East Annex','Leave the cellar?',[
        'Save at least two crates in the annex to recover the potter’s stamp and a part for this project.'
      ],'Go to the East Annex','annex',['There’s still time to save two crates in the annex.']);
      break;
    case 'apprentice-exam':
      if(t.lesson===2)return skip('Skips the mail route','Start the operator test?',[
        'The fourth trip restores the post line and adds 1 map to the night shift. Eight cards complete Jo’s set.',
        'Pattern cards · '+t.marks+' collected. '+(t.marks>=4?'The shift part is secured.':'Four earn 1 shift part. The mail route has two cards.')
      ],'Restore the post line','another',[
        'The post line still needs a crew. There are two pattern cards on that route. You have '+t.marks+' so far.'
      ]);
      break;
    case 'shift-office':
      if(t.night===2)return skip('Skips the lantern market','Transfer the workshop?',[
        'One optional night remains. The lantern market has the last three service marks. Twelve earn a celebration. Maintenance unlocks either way.'
      ],'Run the lantern market','another');
      break;
    case 'pass-advance':{
      const tracks=!t.found.includes(t.area),flag=t.fixes.length<3;
      if(!tracks&&!flag)break;
      return skip('Leaves '+(tracks&&flag?'tracks and a flag':tracks?'tracks':'a flag'), 'Leave this slope?',[
        ...(tracks?['Tracks · '+['One fewer hound in the first fight.','Each wisp starts with 3 less health.','Pip can learn the watchword before battle. He can also read it during the fight.'][t.area]]:[]),
        ...(flag?['Third flag · One extra spare for the convoy.']:[]),
        ...(t.area===2?['Comparing routes takes you off the last slope.']:[])
      ],'Keep exploring','back',[
        'You can still search this slope.'+(t.area===2?' Comparing routes takes you off the last slope.':'')
      ]);
    }
  }
  return null;
}
