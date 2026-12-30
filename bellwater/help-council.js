// Council resources belong to the current route, manifest or hearing.
// A standing Regional dispatch order runs separately on a first report.
function atlas(t){
  if(t.leg&&t.nodes?.at(-1)===0)return [
    ['Assign the pilots','One crew can cover a single landing after dark. School service prepares the beacon. Nursery service helps with the basket crossing.']
  ]
  return [
    ['Spend six bells','Moving to a neighboring stop costs the number of bells beside it. An unavailable route would miss a handoff or deadline, revisit a stop or block the rescue lane.'],
    t.leg?['Read the return chart','The return begins with six fresh bells and all stops available again. The reserved lane changes with the tide. Check the new list of handoffs.']:
      ['Plan the return','Each stop can be used once on this leg. The evening journey has a fresh allowance, so saving bells here cannot extend the return.']
  ]
}

function cove(t){
  if(!t.ready)return [['Listen for a reply','The pilots are serving another landing. Check what could mask the buoy’s answer. Testing the signal costs no watch bells.']]
  if(t.round===3)return [['Give one crew priority','The school escort frees a courier. The public skiff helps with nursery baskets. One crew has the dusk shift, so compare who else can cover each duty.']]
  return [
    ['Assign both boats','Assign the launch first. Choosing the skiff’s stop sends both boats together. Only the launch can sail into fog. The two boats must serve different stops.'],
    ['Check the flags','If fog and danger share a stop, check the extra escort named in the request. A missed call clears both assignments. Only a successful pair advances the watch.'],
    ['Change your order','Change the launch order before choosing the skiff to start this bell over. Both boats become available again on every new bell.']
  ]
}

function grove(t){
  switch(t.phase){
    case 'mooring':return [['Make room ashore','The tug holds two baskets. Use the weight and the floating end of the gate to prepare a mooring for the last one. Earlier cuttings stay aboard.']]
    case 'permit':return [['Check permission','The Keepers agreed to share water readings. Asking for more permission leaves the cuttings aboard and lets you review what to put on the tag.']]
    case 'vote':return [['Assign the stewards','Moving one steward to the quay gives the dock local help. Keeping both on the islands frees a courier. Both arrangements protect the parent sites.']]
    default:return [
      ['Read the stands','Counts show pear, plum and crab apple in order. Taking a cutting moves one to the raft. Each island needs two kinds left and each variety needs a surviving parent.'],
      ['Return cuttings','Changing islands costs nothing. Return the cuttings to restore both stands and clear this load. A disabled cutting could leave no legal source for a missing variety.'],
      ['Count the baskets',t.auto?'Your earlier pilot agreement supplies a crew for the last basket automatically. Changing islands keeps the same cargo and the same crew.':'Two baskets fit the tug. If the pilots are occupied, you can make another mooring for the last basket without spending town timber.']
    ]
  }
}

function brake(t){
  if(t.phase==='fit')return [['Check the casting','Compare the hot edge with each shoe’s thickness and the order the stamps should press. A jam lets you adjust without repeating the pours.']]
  if(t.phase==='vote')return [['Spend one teaching shift','An inspector can certify a familiar load. A rolling forge supplies a spare collar. Check whether a surplus sale has already paid for one.']]
  return [
    ['Read the fire','Fire shows heat left after exports, including the household reserve. Each tap moves one heat into a mold. Fill each stamped quota exactly.'],
    ['Sell or carry','Freight starts with one extra heat. You can sell that surplus once for a collar. Stamping carries at most one unreserved heat into the next firing.'],
    ['Revise the batch','Pouring again clears both current molds and reverses any sale in this firing. Stamped batches stay finished. Heat here belongs to the furnace alone.']
  ]
}

function wire(t){
  if(!t.fixed)return [['Free a courier','Listen for the length of each group of taps. The school needs a reply in the requested order. Testing the call uses no travel bells.']]
  if(t.sent?.length===4)return [t.day?
    ['Choose a teaching post','A traveling teacher can witness a petition. A speaking wire can serve a night call. The schools keep their hand lines in either case.']:
    ['Change direction','Tomorrow starts at the other end with five fresh bells. Check the new lesson origins before committing the first ride.']]
  return [
    ['Read the clock','Use the displayed bell for your next ride. A lesson can start on its deadline. Each ride takes you to its destination and advances one bell.'],
    ['Save a transfer','Four lessons must fit into five bells. Riding empty spends the same time as teaching. Redrawing the timetable restores this day’s starting point, bells and lessons only.']
  ]
}

function cargo(t){
  if(t.vote)return [['Reserve one seat','Choose who gets priority for a spare berth. The vote leaves shipping paused. Select an order at Regional dispatch to begin regular deliveries.']]
  if(t.run&&!t.spare)return [['Borrow a collar','A loaded pin can bind. Check what is supporting the axle before moving the fitting. The inspector’s loan uses no town ore.']]
  return [
    ['Move a booking','Select a deck and tap an item to place it there. Tap again on the same deck to unload. Selecting the other deck first transfers it.'],
    ['Check the limits','The press and axle need the train’s lifting gear. Keep oil and pitch away from passengers. Each number is space used on the selected vessel.'],
    ['Send both crews','Fill every request before sailing. The next manifest starts with empty decks. Cargo belongs to the carriers and draws nothing from town stores.']
  ]
}

function pact(t){
  if(t.seals?.every(i=>i>=0))return [t.flood<0?
    ['Make room for shelter','Closing a hall takes that office out of the hearing. One claim reopens even if the hall was free. Independent witnesses remain available.']:
    ['Choose late service','An open quay takes visiting crews. A night watch reserves the pilot for calls after dark. Both keep the public rescue route available.']]
  return [
    ['Use local witnesses','Earlier agreements may let a witness back a particular claim. Witnesses use no office, so several eligible delegates can each call their own.'],
    ['Reopen a hearing','Hearing someone else simply changes the speaker. Giving a promised office away reopens its previous claim. Reopening the reading releases all promises but keeps any flood closure.']
  ]
}

function watch(t){
  if((t.selected?.length||0)<2)return [
    ['Choose one per chapter','Each captain knows two procedures and can lead one call per watch. Allies cover matching gaps automatically. Mara can teach a procedure when no ally covers it.'],
    ['Read the guarantees','The night pilot covers piloting, the inspector covers brakes, the speaking wire handles signals and the quay keeper provides shelter. Available help carries through all four watches.']
  ]
  if(t.turn===4)return [['Appoint a host','The host takes the first call when both arrangements work equally well. These captains can cover surveyed routes. Appointing them starts no shipping order.']]
  return [
    ['Direct the watch','Choose west to assign the other captain east. Change orders clears this pair. If Mara is needed, choosing her final missing procedure sends both crews immediately.'],
    ['Let captains choose','Delegating sends both crews immediately. They favor fewer mentor calls, then fewer allies. The totals record how the crews worked. They never limit future calls.']
  ]
}

function locks(t){
  const target=[[4,4,0],[5,5,0],[3,3,3,3]][t.level]
  if(target?.every((n,i)=>t.row?.[i]===n))return [t.level===2?
    ['Place one keeper','Dock duty opens a temporary harbor siding. Mill duty backs a flour note at settlement. The other crew continues by hand.']:
    ['Read the next flight','Water stays in the reach you just balanced. The next flight starts with its own water and different chamber capacities.']]
  return [
    ['Compare the marks','Each chamber shows current water and capacity. Gate labels give the amount that will move. The preview lists every resulting level in the same order.'],
    ['Reuse the water','Every transfer keeps the same total. There is no move limit. Redrawing restores this flight’s original water levels and preserves earlier flights.']
  ]
}

function harbor(t){
  const sorted=['A','B','C'].every((k,i)=>t.stacks?.[i]===k.repeat(t.level+2))
  if(sorted)return [t.level?
    ['Assign the crane','A school lease lends a teacher to the final exchange. Keeping a fitter on the dock offers an inspector. Each arrangement lends one shift.']:
    ['Open the taller holds','The second manifest brings a fresh set of crates. All berths gain a third tier. Your earlier siding arrangement stays in force.']]
  return [
    ['Read each stack','The manifest lists goods from bottom to top. Only the last crate can move. Tap the selected berth again to cancel before choosing a destination.'],
    ['Leave room to lift',t.extra?'Float and Dock are temporary stacks. Each has the same height limit as the other berths. Empty both to complete the manifest.':'Float is the temporary stack and has the same height limit as the other berths. Keep room there to uncover buried crates.'],
    ['Redraw this load','There is no lift limit. Redrawing restores only this manifest and clears the selected crate. Town stores and earlier deliveries are untouched.']
  ]
}

function ledger(t){
  const goal=[[2,3,5],[6,2,4],[5,3,8]][t.level]
  if(goal?.every((n,i)=>t.row?.[i]>=n))return [t.level===2?
    ['Lend a specialist','The factors can spare a clerk for the final trial. The apprentices can supply a pilot. Either seal adds one shift.']:
    ['Close this invoice','Surplus stays with the guild that lent it. The next invoice starts with a separate allotment and a new set of offers.']]
  return [
    ['Read each offer','The three columns show held and owed. Minus means lots surrendered and plus means lots received. Repeat offers while you have enough to pay.'],
    ['Return borrowed lots','All balances must reach or exceed their targets together. If a trade leaves you stuck, reopen this invoice to restore its original lots. Town stores stay unchanged.'],
    ...(t.bond&&t.level===1?[['Mill bond','Your keeper’s flour note adds one flour automatically to this invoice. Reopening restores the same starting balance, including that note.']]:[])
  ]
}

function exchange(t){
  if(t.order?.length===6)return [t.level===2?
    ['Charter one service','A library or clinic adds a free three-stop policy at Regional dispatch. The vote keeps your current orders in force until you choose to replace them.']:
    ['Start a fresh roster','The next trial resets all shift allowances and changes the jobs. Unused shifts stay with the previous watch.']]
  return [
    ['Spend one shift','Each assignment uses one of the office’s remaining shifts across all three rows. A worker serving west cannot serve east until the next row.'],
    ['Recover shifts','Withdraw the last posting to restore one shift. Reopen this trial to clear all six posts and restore the roster. Completed trials stay closed.'],
    ...(t.level===2?[['Borrowed specialists','The crane lease and exchange seal each supply an extra shift automatically. The starting counts already include both loans.']]:[])
  ]
}

const pages={
  cCouncilMap:atlas,cCouncilCove:cove,cCouncilGrove:grove,cCouncilBrake:brake,
  cCouncilWire:wire,cCouncilCargo:cargo,cCouncilPact:pact,cCouncilWatch:watch,
  cCouncilLocks:locks,cCouncilHarbor:harbor,cCouncilLedger:ledger,cCouncilExchange:exchange
}

export function councilTips(id,state,ctx){
  return Object.hasOwn(pages,id)?pages[id](state||{},ctx):[]
}
