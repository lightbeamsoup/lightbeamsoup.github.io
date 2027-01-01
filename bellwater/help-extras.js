// Help on the quay, at performances, on the two river expeditions and
// at the save gate. Keep this catalog independent of the active save.
const pages={
  overview:[
    ['Find your next step','Use Chapters to continue a story. In Records, tap Replay archive to reread first reports or play past outings. Use Revisit for unfinished discoveries. Expand the age notes below to review your decisions.'],
    ['Check your kit','Field equipment lists the tools and training you have fitted. Choose Guild → Gear or Town → By task → Gear to compare equipment for your next trip.'],
    ['Follow a lead','Open Stores for hourly income and costs. Waterfront lists places to read, sketch or visit for weekly credit.']
  ],
  review:[
    ['Open an age','Each lead groups optional work that this town has unlocked. Check the directions for where to go. Your other choices never count against you.'],
    ['Read your first report','Replays keep the original decisions, rewards and XP. A later outing can still add a memory or a missing page.'],
    ['Older records','Some earlier replays left no trace. A lead means the Journal has no record yet. You can leave it for later.']
  ],
  stores:[
    ['Read one shift','The first number is stock and the second is capacity. The signed hourly rate is the change you’d see after one shift with today’s orders and stock.'],
    ['Trace the total','Tap flour, timber or ore. Each line shows what adds to the supply, what uses it and why a source may be idle. Extra goods beyond capacity won’t fit.'],
    ['Plan a departure','Projects, lunches and shipments can spend stores outside the hourly shift. Check the cost before setting out. Supplies in a puzzle follow that puzzle’s rules.']
  ],
  quay:[
    ['Read a story','Tap a place to visit. A star marks new writing. A place can earn a new star later if something changes there.'],
    ['Earn pennants','A flag means a visit here counts for this round. A check marks a visit this round. Checks reset when a new round begins. Your reading history stays.'],
    ['Follow Nia','Gold rings mark sketch stops. Visit both places to add the page. Open the almanac to see the pair, choose pennant colors or explore festivals.']
  ],
  almanac:[
    ['Look around','Tap a time of day to preview the light. This runs no shifts and advances no quests. The season follows the story.'],
    ['Home time','Daylight follows your device. The daily and Monday calendars use your saved home zone, even when you travel. Changing home keeps your progress.'],
    ['Join a round','Visit the two gold rings for a sketch. Visit distinct places for pennants, then choose colors here. Unfinished rounds can carry over. Open the sketchbook to draw more today.']
  ],
  sketches:[
    ['Draw another','The daily pair is a suggestion. Pick Draw now or Resume and tap both gold rings in Visit. You can finish several drawings today without spending supplies.'],
    ['Find missing pages','Filter by age to see your total and what opens each gap. The check means you have every subject for that age. Some later pages come from signed reports.'],
    ['Compare versions','Nia redraws some subjects as she learns more. Open a collected page to compare its versions. Each subject counts once.']
  ],
  sketch:[
    ['Examine a drawing','Tap the picture to enlarge it. Tap again to return to the note. The arrows move through collected pages.'],
    ['Read the memory','When age buttons appear, switch between them to see what Nia noticed later. The original remains in the book.'],
    ['Keep drawing','Choose All pages to find another pair. The daily suggestion has no bearing on how many pages you can collect.']
  ],
  festivals:[
    ['Find an invitation','Story milestones open editions. A star marks a new invitation. You can play any open age later, even after the star clears.'],
    ['Keep the occasion','The first celebration of an edition adds a keepsake and a stitch to the flags in Visit. No town supplies are required.'],
    ['Try another path','A check marks a keepsake. Open it to see the first celebration or play again with different choices. Replays leave the keepsake intact.']
  ],
  performance:[
    ['Set the scene','Choose the setting and a part. They shape the performance. Before the finale you can undo a choice and try the other version.'],
    ['Take a turn','Play the short game or ask the host to finish. Both let you choose the finale. Nothing on stage spends town stores.'],
    ['Save a memory','Your first finale earns this edition’s keepsake. Play again to see another ending while keeping the original.']
  ],
  firstBellPreview:[
    ['Choose a home','Both paths free the keeper and bring back the gears. The choice decides where Pipkin stays and what Bellwater gains.'],
    ['Look ahead','Show exact effects reveals later story bonuses. Leave it folded to discover them in play.'],
    ['Keep your choice','Use Back to choices to compare the other ending. Confirm records this ending in town. Replaying the expedition preserves that decision.']
  ],
  notebook:[
    ['Read your chart','There are two entries at each of three stops. Lead more than one crossing to search both banks. These six notes are optional.'],
    ['Teach Mara','Reach the tower yourself to chart a course. Send Mara ahead to repeat that route with its advantages.'],
    ['Restart safely','Restart returns the boat to the quay and ends this attempt. Nia keeps your notes and charted course. Cancel to keep going from here.']
  ],
  soundPanel:[
    ['Adjust the score','Use Soundtrack to turn music on or off. Volume sets the level from 0 to 100. Turn the switch on and raise the level to hear it.'],
    ['Where it applies','The switch and level stay on this device across both towns. Tracks follow the scene. A paused fight stays paused when you close this panel.']
  ]
};

const turns={
  bell:['Answer the call','Tap the named instruments in the order shown, from left to right. Checks mark notes you’ve played. There’s no timer.'],
  river:['Read the current','Each stroke combines the next arrow with your rowing direction. Drift lets the arrow move you alone. Stay in the three lanes and finish in the middle.'],
  sparks:['Light the arms','Each tap adds one spark to that arm. A tap at 3 resets it to 0. Reach the target total with at least one spark on every arm.'],
  jubilee:['Punch the tickets','Follow the route from left to right. Tap the matching station for each stop. Each ticket can be punched once per attempt.'],
  rivers:['Return the gifts','Read the current guest’s clue and choose an object that fits their work. Each gift goes to one guest.'],
  invention:['Tune the drum','Every tap adds the number of notches on the button. Count forward from the current dial, wrapping from 7 to 0, until you land on the target.']
};

const voyage={
  quay:[
    ['Lead or send Mara','Lead to search the banks and chart a route. Mara repeats the last route you charted. Without one she goes straight to the tower and finds no notes.'],
    ['Finish Chapter I','Recruit Orin at the mill, break the clamp and choose an ending. Before recruiting him, practice still saves your discoveries.']
  ],
  channel:[
    ['Choose a bank','You can visit one channel per trip. Both lead to the tower. Each has a different aid for the fight and a second, optional note.'],
    ['Read the count','A full count means Nia has both notes. You can still take this route again for its aid. Only the route you sail applies to the fight.']
  ],
  fork:[
    ['Watch the tide','Ride the ebb for nine seconds without the wisp. Entering the tollhouse trades that head start for a chance to learn the keeper’s signal.'],
    ['Chart a course','Arriving at the tower records your route for Mara. Your earlier discoveries stay in the atlas. Nothing advances while you decide.']
  ],
  tower:[
    ['Read your advantage','Your route determines the aid you bring. Its effects work during this fight without consuming a Gear slot or spending town stores.'],
    ['Give orders','Take command to pick targets, time skills and call the keeper yourself. Let Mara finish resolves combat from this point. You still choose the ending.']
  ]
};

const recovery=['Ready skills','Each hero’s two skills share a 7.2 second recovery. A skill costs no town supplies. You can use ready skills while paused. Resume when you’re ready.'];
const command=['Aim and delegate','Tap a foe to direct both heroes’ basic attacks. Let Mara finish resolves the remaining fight with your current health and recovery times. You can undo the handoff.'];
const riverFight=[
  ['Skiff health','Break the clamp before your skiff reaches zero health. Mend restores health. A wisp hit damages the skiff and repairs up to 3 points of the clamp. Guard stops both.'],
  ['Call once','Read the sign if needed, then call to turn one claw strike against the clamp, or two with the tollhouse signal. Calling uses no hero recovery. Rescue remains possible even if you never call in combat.'],
  command,recovery
];
const defense=[
  ['Tess and repairs','Keep Tess above zero health until 42 seconds of work are complete. Mend restores health. Defeated enemies return. Repairs win the fight.'],
  ['Watch the attacks','The hound hits hard. A wisp hit stalls repairs for 1.5 seconds. Guard blocks incoming hits while active. Harpoon delays your chosen foe.'],
  command,recovery
];
function expedition(entry,mode,stop){
  if(entry==='powerhouse'){
    if(mode==='kit')return [
      ['Borrow one relic','Choose one aid for this defense. It takes no permanent Gear slot and costs no stores. You can change it before starting.'],
      ['Pick a tactic','The fork repeats Arc. The shield sends blocked damage back. The wrench turns each kill into two seconds of repair work.'],
      ['Restore power','Find the tunnel key in town to make the defense count toward the campaign. You can practice before then.']
    ];
    if(mode==='report')return [
      ['Read the result','The totals show what the crew and relic contributed during this attempt. They don’t spend town stock. Practice leaves the generator unchanged.'],
      ['Try again','Retry the same wave to test different timing when offered. Change equipment for another relic. Undo handoff returns to the moment Mara took over.']
    ];
    return defense;
  }
  if(mode==='fight')return riverFight;
  if(mode==='choice')return [
    ['Take your time','The clamp has broken. You can bring the keeper home or leave him free at the tower and take the ring. You can still invite him if you missed the sign.'],
    ['Record an ending','After recruiting Orin the first campaign decision gives you a preview. Practice and replay leave the town’s ending unchanged.']
  ];
  if(mode==='report')return [
    ['Read the result','The figures describe this attempt. Nia keeps your discoveries even after a retreat. Practice before recruiting Orin leaves the first bell unrestored.'],
    ['Sail again','Retry a lost fight when offered or sail from the quay to explore another route. A replay keeps your original town ending.']
  ];
  if(['steps','ferry','house'].includes(stop))return [
    ['Look closely','Tap glints in the scene or reveal hints for the same controls. Looking spends no supplies. Find the main discovery to continue.'],
    ['Before sailing','A second detail adds an optional note. Sailing leaves this stop for the rest of the trip. You can return on another crossing.'],
    ['At the tower',stop==='house'?'Learning the signal here lets one call turn two strikes in this fight. Nia remembers the name on later trips.':'The aid you find here works on this route. Nia keeps the entry when you take a different route.']
  ];
  return voyage[stop]||voyage.quay;
}

function gate(title=''){
  if(title==='Sign in'||title==='Sign in again')return [
    ['Open your towns','Use your Wine Rack password. The eye shows or hides your entry. You need a connection to check your cloud save.'],
    ['Return to play','Keep browser storage enabled. Once inside, use the cloud icon to check both towns, switch saves or make a backup.']
  ];
  if(title==='Cloud saves')return [
    ['Before switching devices','Use Save now and check that all changes have synced. Both towns travel together.'],
    ['Manage your towns','Manage saves opens individual slots. Back up or restore handles both towns and their battles in one file.'],
    ['Sign out','Save and sign out clears this device’s towns, undo and recovery copies. Download a backup first if you want a lasting copy.']
  ];
  if(title==='Manage saves')return [
    ['Choose a slot','Playing marks your current town. Open switches to the other town. New game starts a separate campaign in an empty slot.'],
    ['Protect a town','Rename changes the save name. Delete opens a review. Recover uses a previous copy kept on this device until sign-out or replacement.']
  ];
  if(['New game','Rename town','Start over?'].includes(title))return [
    ['Town name','Use 1–32 visible characters. Leave out angle brackets and line breaks.'],
    ['What changes',title==='New game'?'A fresh town starts at the mill in this empty slot. Your other town stays intact.':title==='Rename town'?'Only the name of this save changes. Your progress stays in place.':'This would replace your only town. Review the deletion next, or go back and start a new game in the empty slot to keep both towns.']
  ];
  if(title.startsWith('Delete “')||title.startsWith('Restore “'))return [
    ['Check the slot',title.startsWith('Delete')?'Deleting removes this town and its battles from your device and cloud save. Cancel to keep them.':'Restoring brings back this slot’s local recovery copy. If a town already occupies the slot, its progress becomes the new recovery copy.'],
    ['Protect your progress','The other slot is unchanged. Each slot keeps one local recovery copy until replacement or sign-out. Download a file to keep a copy longer.']
  ];
  if(title==='Campaign backups')return [
    ['Keep a file','Download backup saves both towns and their battles in one JSON file without sign-in details. The star marks the active town.'],
    ['Review first','Restore from file lets you compare before replacing both slots. Undo last restore appears when a previous copy is available here.']
  ];
  if(title==='Undo the restore?'||title==='Restore this backup?')return [
    ['Check both slots','Compare the dated copy with this device. Replace both towns also replaces battles and clears slots that are empty in the selected copy. Changes sync to the cloud.'],
    ['Keep an undo','Cancel leaves the towns alone. This device can undo the last restore until another restore or sign-out.']
  ];
  if(title==='Choose your save'||title.startsWith('Keep the '))return [
    ['Compare both towns','The cloud and device have different progress. The star marks the active town in each copy. Review the details of both slots.'],
    ['Keep one full save','The chosen copy replaces the other as a whole. Download both copies on the comparison screen first if you want to keep both histories.']
  ];
  if(title==='Bellwater is already open')return [
    ['One tab at a time','Return to the tab where you were playing to avoid two copies writing over each other. Close that tab before trying again here.']
  ];
  return [
    ['Keep your progress','Stay on this device and keep site storage intact while resolving a save issue. If offered, download a backup before replacing any progress.'],
    ['Try again','Check your connection and available storage. Before moving to another device, confirm that both towns have synced.']
  ];
}

export function extraHelp(key,{title,tab,performance,playing,entry,mode,stop}={}){
  if(key==='gate')return gate(title);
  if(key==='guide')return entry==='powerhouse'?defense:riverFight;
  if(key==='standalone')return expedition(entry,mode,stop);
  if(key==='journal')return pages[tab]||pages.overview;
  if(key==='performance'&&playing&&turns[performance])return [
    turns[performance],
    ['Rehearse freely','Retries reset just the turn. No supplies are spent. Undo choice takes you back to choosing your part.'],
    ['Share the stage','Let the host finish for the same keepsake. Your own performance changes the applause. You still choose the finale.']
  ];
  return pages[key]||[];
}
