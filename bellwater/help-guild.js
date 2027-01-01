// Keys follow the desk views. The statistics tabs and enlarged album have
// separate menu keys. The training filter changes how activity cards work.
import {mandateHelp} from './mandate-ui.js?v=55';
import {methodsHelp} from './methods-ui.js?v=55';
import {flightHelp} from './flight-ui.js?v=55';
import {watchLogHelp} from './watch-log-ui.js?v=57';
export const guildHelp={
  ...mandateHelp,...flightHelp,...methodsHelp,...watchLogHelp,
  operations:[
    ['Start with Bellwater','Put open chapters on rotation or choose a duty for one. Later chapters can specialize independently. A new chapter waits for your orders.'],
    ['Follow a squad','Working shows a field party or a forecast. Routine means on watch. A dated entry records what actually happened. You still decide which leads to follow.'],
    ['Share guild time','A pin goes first. Each chapter can claim one job on a return, up to one, two or three total duties by age. Route support is shared across chapters.']
  ],
  operationHouse:[
    ['Set a duty','Tap a duty to see the next likely job and any displaced work. Apply to save it. At least two free members must be seated together.'],
    ['Keep control','Squad exceptions take precedence. Pause to suspend this chapter. This leaves individual service and earlier orders in place.']
  ],
  operationSquad:[
    ['Make an exception','Follow the chapter, specialize in one duty or reserve this squad. Reserve keeps them free of chapter jobs. Members can still teach or help individually.'],
    ['See the effect','The preview assumes everyone currently at home stays here. Your next field party will sit out the return. Apply saves the duty without sending a party.']
  ],
  command:[
    ['Your rank','Run the first train to become Guildmaster of Bellwater. Chart the high pass for a third squad. The first exchange makes you High Guildmaster and opens chapter orders.'],
    ['Follow the banners','Each captain leads two to four travelers. Tap a squad to review seats. In Age III, tap a chapter to set a shared priority and Master.'],
    ['One guild','The Guildhall table opens Operations. Route assignments grow from one to four. You retain one personal Wisp trail, one dispatch and the final say on discoveries.']
  ],
  commandChapter:[
    ['Set the work','The priority guides managed seats, Auto orders and standing cover. A specific captain order wins. Follow the town restores the priority from your story.'],
    ['One teaching post','Sign a school in Founder schools. Appoint a Master here to reach all squads without individual teachers. A traveling Master keeps the post.'],
    ['Move a squad','Tap its name, then choose another chapter. People on an open trip stay put until the report.']
  ],
  commandSquad:[
    ['Try a lineup','Personal keeps every seat as it is. Assisted keeps your captain and anyone you mark. Auto also chooses the captain. Preview the roster before applying.'],
    ['Volunteers','Managed crews look for relevant skills, different experience and proven pairs. They try to leave hands for other crews and the hall. Founders and pinned members stay assigned or at home.'],
    ['Standing cover','An Auto squad can cover a matching order if another squad in its chapter is unavailable. Only an approved workshop budget can spend a spare on a second request.']
  ],
  directory:[
    ['Find a service','Pick a district and tap a service, or use By task for a list. Close returns to the room. Back retraces one step. Visiting for a story? Take a walk opens the same district.'],
    ['Start by the river','Mill Row has stores, family and the council. Find requests and trade on the Quay. Open the Guildhall for crews and training.'],
    ['As the town grows','Look for research at the Foundry, departures at the Station and regional work at the Exchange. Completed outings live in Journal → Replay archive.']
  ],
  report:[
    ['Choose a pace','Tap 3, 10 or 25 minutes for a suggestion that fits your visit. You can stop whenever you like. Open the weather line to see the last shift and current stores.'],
    ['Follow a few goals','Open All activities or Stats & upgrades and pin a card here. These bookmarks leave the guild’s work order alone.'],
    ['Pick up where you left off','Resume a trail or read a waiting crew report. Under Report settings you can change when this page appears and turn character hints on or off.']
  ],
  activities:[
    ['Choose your next outing','Resume returns to saved work. Reviewing a New card moves it to Ready. Repeat offers familiar jobs and practice. Marking cards seen leaves the work open.'],
    ['Make one trip count','Combine area, age and 2+ goals to find overlapping tasks. The first outing to finish a shared goal gets the credit. Clear filters to see everything again.'],
    ['Keep a reminder','Pin a card to the Report. It stays new until you review it. Pick Training to find work for a particular crew.']
  ],
  'activities-training':[
    ['Find useful practice','Choose a party under Train with, or let the guild suggest a good fit for each job. Seats lets you change who travels.'],
    ['Lead or send','Lead to play the trail yourself. Check lunch costs before leaving. Send is available for eligible requests, weekly steps or a guild call. At a marked site, a sent crew needs a successful recovery to train.'],
    ['Remember the crew','Pin a trip to keep your preferred party on the Report. If no practice appears, clear filters, finish open trips or try different seats.']
  ],
  debrief:[
    ['Read the last return','Review the latest field result, including who traveled and what the party brought home. Reading it again gives no extra rewards.'],
    ['Check the search','Cargo and a clue are separate results. A crew can deliver supplies even when an ordinary search misses. Open Why this call? to review your captain’s decision and check which tip or supplies were spent.'],
    ['Follow the lead','Open a linked site or route to see what the trip made possible. Follow Wisp to plan another outing.']
  ],
  daily:[
    ['Pick one favor','Completing any one request packs a lunch for the next trail you lead. It adds one starting stamina. The guild can hold one lunch at a time.'],
    ['Look for overlap','Lead with Wisp, send a party or finish matching campaign work. A matching weekly step counts too. Giving spare supplies can fill a request without training anyone.'],
    ['Come back when you like','After you help, requests refresh at home midnight. An untouched board waits for you. The other two requests are optional.']
  ],
  weekly:[
    ['Build together','Complete three steps in any order. Matching campaign work counts. Two routes offered for the same step give one credit, whichever you finish first.'],
    ['Choose a dedication','A first dedication is permanent. Check which jobs your landmarks already support. Two landmarks for the same job share one bonus.'],
    ['Set your pace','Unfinished projects carry past Monday. Start another site early when offered. Renewing a finished project keeps its original dedication.']
  ],
  routes:[
    ['Chart a route','Lead a Wisp trail and return with at least two cargo. After the landing opens, pair a charted job with a squad of at least two. Add another at the first train and one per new chapter.'],
    ['When it runs','First eligible assignment wins one free request a day. Move a row up to change priority. A matching weekly step counts too.'],
    ['What counts','An order can trigger mentoring and guild service. Take a field trip for cargo, field experience or shared memories. Cancel the order here to stop future runs.']
  ],
  stats:[
    ['Review this town','Select an age or All to compare completed outings, dispatches and supplies. A crew report counts even if the search missed.'],
    ['Read the totals','Active time estimates short gaps between actions while the game is visible. Shifts show net changes. For current hourly rates, open Stats → Town.'],
    ['Control the record','Pause counting to keep playing without adding statistics. Clear opens a separate confirmation covering every age in this save.']
  ],
  clear:[
    ['Check the scope','Clearing removes this town’s play counters across all ages, even if you were looking at just one age. You cannot reconstruct that history from later play.'],
    ['What stays','The Chronicle, characters, trail records and town progress stay intact. Your choice to pause or resume counting also stays.'],
    ['Keep the history','Choose Keep the counters to go back. To stop recording future play, pause counting on the statistics page.']
  ],
  chronicle:[
    ['Browse your town’s firsts','Choose a section, then a title to see the picture and account. Use Older and Newer to move through long lists. Dates follow your home calendar.'],
    ['Read the details','Open Departure & return when available to see expedition notes. Look under Celebrations for special scenes you earned. Rereading a page leaves the original outcome in place.'],
    ['See the hall change','Open Guildhall through the ages for pictures shaped by this town’s decisions. Use Journal → Replay archive to play a finished outing again.']
  ],
  hall:[
    ['Find your people','Registry opens members and recruitment. Squads lets you seat partners for trips. Service shows what the guild can do while you’re away.'],
    ['Explore the room','Tap the noticeboard for guild jobs, the table for Operations or a portrait for skills. Hide signs moves the controls below the room. In Registry, choose At the door to meet applicants.'],
    ['Look back','Open Objects in the room for the hall album and keepsakes. The trophy wall holds traditions. Find past stories under Service.']
  ],
  hallbook:[
    ['Browse the album','Choose an age to see its room. Tap a title below the picture for another view from that age. Earlier and Later move through the whole album.'],
    ['Look closer','Tap the picture to enlarge it. The notes explain details drawn from your town’s history. Pages appear as you reach the relevant moments.'],
    ['Return to the river','On an Age I page, open River records & open stories for the choices that carried forward and work still available.']
  ],
  'hallbook-picture':[
    ['Study the picture','Look for familiar tools, people and objects. The artist’s name and medium tell you who recorded this moment and how.'],
    ['Read the notes','Tap the picture again or choose Back to album to return to the same page. The notes there explain what the artist noticed.'],
    ['Compare ages','Use the age buttons in the album to compare rooms. Browsing leaves all your decisions and assignments intact.']
  ],
  traditions:[
    ['Earn a banner','Two marks in one tradition earn its banner. Decisions, project dedications and different skills used on guild rounds can leave marks.'],
    ['Choose an approach','Fly one banner at a time to open another way to answer a guild call. The original route and rewards stay available. Finish a trail or read a waiting report before switching.'],
    ['Visit a landmark','Tap a shelf miniature to visit its district. Several dedications supporting the same job still give one landmark bonus.']
  ],
  rounds:[
    ['Meet the guild on its rounds','Spare service places let members help around town. Pin a particular round under Plan guild service. Rounds leave marks toward banners.'],
    ['Answer a call','One invitation can wait without a deadline. Lead a matching outing or use one extra dispatch per daily board. A raised banner may offer another route.'],
    ['Leave it with the guild','Pass on the invitation to close it and keep the work and mark. Complete a matching trip already underway before passing.']
  ],
  retrospect:[
    ['See what survived','The ferry shed and notes reflect your saved Age I decisions. Looking around keeps those choices intact. Earlier work remains available after the first train.'],
    ['Find an open thread','Expand stories or discoveries. A service pin puts one search or story first on an eligible return. Both lists share that pin.'],
    ['Finish a discovery','Choose and keep an ending to free the guild to find another lead. Visit the album or Chronicle to reread the records you already have.']
  ],
  school:[
    ['Follow a founder','Open a portrait to see XP sources, a field trial and three schools. Earlier work counts automatically.'],
    ['Teach a crew','In Age III each named crew can have a Master outside its seats. Choose the crew to appoint or release a teacher.']
  ],
  schoolRecord:[
    ['Field trial','Complete either of the two jobs in the field. Earlier trips count. At 31 XP the founder can spend a gear action on either job when you lead.'],
    ['Found a school','At 38 XP and after the trial, preview a permanent teaching. Gear schools require the original item. A research school requires proven Split light.'],
    ['Beyond level 8','Legacy begins at 40 XP. The guild recognizes trained relief teachers automatically. Later reports still appear in the ledger.']
  ],
  schoolPreview:[
    ['Compare first','Switch between the alternatives, leave undecided or confirm one school for this founder. The choice is permanent.'],
    ['Overlapping lessons','An expedition can add one missing move. The first matching lesson in the briefing wins. A research lesson reads existing rolls on led Wisp trails.']
  ],
  schoolTeam:[
    ['Direct the teachers','Each Master can oversee one crew or one chapter. Change them between trips without changing its seats. A matching Veteran move becomes available on led trails.'],
    ['Train reserves','The guild picks a pupil outside all squads for one of three places. A captain’s explicit teaching request comes first. Every other place follows the normal class rules.'],
    ['Cover absences','At 40 XP the Master’s graduates can demonstrate the trail lesson or teach familiar work when the founder is away.']
  ],
  company:[
    ['Plan a crew','Choose a squad and give it two to four seats. The same group can travel with Wisp, explore Atlas sites or take a standing order. Founders can also travel alone.'],
    ['Build experience','Open Training activities for trips with new practice. Two different jobs together can unlock a lasting technique for partners listed under Shared memories.'],
    ['Leave room at home','Open Members & recruitment for applicants. Recruits can learn from mentors and cover guild duties even while they’re in reserve.']
  ],
  companyList:[
    ['Find a member','Filter by role, then open a record for practice, assignments and skills. The role shows a natural specialty. Members can also use skills they’ve practiced.'],
    ['Welcome applicants','Open a card under At the door and choose Welcome. Recruiting is free. In Age III, managed squads may offer a seat right away.'],
    ['Let mentors help','Returning jobs can teach recruits at home. Expand How lessons work to see how many places are available. Pin favorite people from their records.']
  ],
  companyPerson:[
    ['Read a record','Check this person’s role and current duty. If they’re applying, welcome them for free. A recruit can help at home without a crew seat.'],
    ['Target a skill','Tap a fieldwork job to inspect its effects. Use the practice button to plan a trip or choose a crew. Home lessons also teach practice. Only founders earn character XP.'],
    ['Keep in touch','Pin a member for quick access at the Guildhall. This uses one of four portrait places and leaves assignments and service priorities alone.']
  ],
  companyCrew:[
    ['Choose seats','Seat two to four members. The first is captain and adds four search points on a matching job. Each person can belong to one crew.'],
    ['Captain orders','Open Captain orders to pick what this crew prioritizes on Send. Three different field jobs give its captain earlier judgment in their specialty. Six broaden that judgment. Later, you can choose who advises story expeditions.'],
    ['Cover more jobs','Each distinct job practiced across the crew adds two search points, up to twelve. Look under Train this crew for outings that teach missing skills.'],
    ['Change the lineup','Finish fieldwork or read the waiting report to free locked seats. Unseating someone keeps their skills and shared memories.']
  ],
  companyPractice:[
    ['Find a partner','Choose a crew for the selected job. A recruit needs a seat and at least one partner to go into the field. Everyone aboard practices the same job.'],
    ['Make space','Open a full crew to free a seat. If someone is on duty, finish the trail or read the crew report first.'],
    ['Review before leaving','Seating someone updates the crew. You’ll still review the route and choose how to travel before the expedition begins.']
  ],
  companyBonds:[
    ['Bring partners together','Choose a pair to see their shared jobs. Welcome both members, seat them together and complete two different kinds of fieldwork. You can lead or send them.'],
    ['Make a memory','Once both are home and ready, preview the two techniques. Pick one lasting lesson for the pair. Repeating the same job only counts once.'],
    ['Use the technique','Send both partners together on a matching search for eight extra points. A crew uses one matching pair technique at a time.']
  ],
  companyTeach:[
    ['Choose a teacher','After the first train, welcome Fen and choose a permanent mentor. Compare how each teacher changes Fen’s future Wisp skill before committing.'],
    ['Try the relay','Read the symptoms and test a diagnosis. Mistakes cost no supplies. For the field trial, seat Fen with the mentor and complete a repair job together.'],
    ['Hand over the work','After the independent test, review the abilities Fen will trade when signing. The stamp lets Fen bring the repair bonus to a crew without the mentor.']
  ],
  service:[
    ['Read the plan','After your first recruit, each eligible return can cover one duty in Age I, two in II and three in III. The return preview shows what the people at home can handle.'],
    ['Give the guild a turn','Finish a Wisp trail, settle an Atlas site or finish new chapter work. Standing orders can help too. Teaching here needs a new chapter.'],
    ['Guide the work','Open Priority to favor one duty. Leave someone qualified at home. Check Last service for what actually happened.']
  ],
  servicePolicy:[
    ['Set a standing policy','Balanced rotates work. Other policies favor one kind. Eligible weekly steps and daily follow-ups usually come first. Choosing a policy starts no work.'],
    ['Put one duty first','Open a duty to see its helpers and what would wait. A pin takes the first available place, even ahead of daily or weekly work. Without a qualified member home, the pin waits and other work continues.'],
    ['Time your return','Finish a Wisp trail for ordinary duties. A teaching pin waits for new chapter work. A fulfilled pin clears automatically. Replace or remove it anytime.']
  ],
  locals:[
    ['See who helped','When a qualified member stays home, returning guild work can earn a story. Look for Upcoming work to see which trade or practiced skill would help.'],
    ['Choose a scene','Tap a response to feature that version in Visit. Its duty and skill help the guild choose between similar opportunities. You can change it anytime.'],
    ['Keep a favorite','Expand an earlier story to bring it back. Choose Follow the newest story to let each new local tale take its turn.']
  ],
  exchanges:[
    ['Meet other towns','Open the landing to meet river communities. Later connections bring more neighbors. A qualified member at home can earn an exchange when work returns.'],
    ['Choose what comes back','Select a response to show its scene in Visit. The listed duty and skill help break ties in guild service. Existing trade agreements stay in place.'],
    ['Change the display','Pick a different response anytime or choose Follow the newest story. Open an earlier entry to revisit a past exchange.']
  ],
  serviceQuay:[
    ['Walk the waterfront','See which local and neighbor stories the guild is showing in town. Each picture reflects a member’s work and the scene you’ve chosen.'],
    ['Change a scene','Open Read & choose a scene to pick a different response or follow the newest story. Each collection keeps its own selection.'],
    ['Follow an expedition','When an Atlas memory appears here, open it to read the account. Open Guild discoveries for saved endings and any lead still waiting.']
  ],
  discoveries:[
    ['Find a lead','Pin a search and finish a Wisp trail with a qualified member at home. One lead stays open at a time, even if hidden from the Report. Earlier ages stay available.'],
    ['Investigate','Lead for free retries and a margin note. Send a qualified party for an immediate report. Two different matching skills reveal the note too.'],
    ['Choose the memory','Preview the endings. Before keeping one, you can trace a delegated trail yourself. Saving the ending completes the page and frees the next search.']
  ],
  upgrades:[
    ['Pick a question','Fieldwork compares jobs and leaders. Combat shows your abilities in battle. Town explains supplies, residents and neighborhood needs.'],
    ['Look for a change','Check what contributes to a total before changing gear. A second source can overlap an existing bonus or reach a limit.'],
    ['Choose a goal','Upgrades lists earned and unfinished benefits. Use Ready now to find the next step you can take. Pin it to the Report for later.']
  ],
  'stats-field':[
    ['Compare the same job','Select a job and switch leaders to compare delegated search chances. If everyone is away, finish a trail or read a crew report.'],
    ['Check the limits','Each point adds one percentage point through 70, then each pair adds one up to 95%. Ways to improve shows one change at a time.'],
    ['Decide how to travel','When you lead, your decisions determine discoveries. Check starting stamina, cargo space and equipment before opening Plan to review a trip.']
  ],
  'stats-battle':[
    ['Check the next fight','Read current damage, healing, protection and timing for the encounters shown. Resuming a fight keeps the gear and training you started with.'],
    ['Compare equipment','Open the current kit to inspect what it changes. Check the encounter name before choosing an improvement. Different battles use different parts of the kit.'],
    ['Train a founder','Tap a hero to review XP sources and specialty options. Open See remaining upgrades to find improvements you can still earn.']
  ],
  'stats-town':[
    ['Follow the supplies','Read the production and consumption figures together to see what enters stores each shift. Open the current priority to compare your orders.'],
    ['Find the bottleneck','One household has three residents. Compare food, housing and job capacity with demand to see why families are waiting. More homes alone may leave the same limit.'],
    ['Visit a ward','Read each neighborhood’s explanation, then open its card to plan improvements. Play statistics shows past deliveries and use.']
  ],
  'stats-goals':[
    ['Find an improvement','Search for a bonus, tool or skill. Combine a category with Permanent only to narrow lasting choices. Clear filters if a goal disappears.'],
    ['Read the next step','Ready now means you can start or continue. Open a card to see where to act. Earned includes benefits you own even when another item is equipped.'],
    ['Keep a shortlist','Pin unfinished upgrades to your Report. Use Pinned to review them together. Unpinning removes the reminder and preserves progress.']
  ]
};
