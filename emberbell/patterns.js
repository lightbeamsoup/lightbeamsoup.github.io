// Persisted recipe and route IDs follow array order. Keep existing indices stable.
export const crafts = {weapon:'Smithing', coat:'Tailoring', charm:'Artifice', supply:'Alchemy'}
export const recipes = [
  ['Applewood Blade','weapon',{iron:2,ashwood:1},3,16,'+1 power against the bridge guards.'],
  ['Finch Bow','weapon',{ashwood:2,linen:1},2,16,'Grants Mark. Gather one extra staple at the orchard.'],
  ['Hearth Wand','weapon',{ashwood:1,herb:1},2,12,'Grants Spark to the party.'],
  ['Smith’s Apron','coat',{linen:2,iron:1},2,15,'Grants Guard to the party.'],
  ['Trail Cape','coat',{linen:2},1,11,'+2 power in Glasswing Wood.'],
  ['Copper Bell','charm',{iron:1,linen:1},1,12,'Turns Guard into Ward without losing Guard.'],
  ['Magpie Pin','charm',{iron:1,ashwood:1},0,12,'With Mark, bring back one extra of the first reward material.'],
  ['Honey Tonic','supply',{herb:1},0,7,'Drink to guarantee a clear if short by 1–2 power. Better grades extend the range.'],
  ['Coalheart Saber','weapon',{cinder:2,iron:1},4,38,'Ignites with Spark for +3 power once per party. Rain requires shelter.',0],
  ['Firefly Bow','weapon',{cinder:1,silk:1,ashwood:1},3,36,'Grants both Mark and Spark.',1],
  ['Dewglass Rod','weapon',{dew:1,silk:1,ashwood:1},3,39,'Grants Ward. +2 power with Guard.',2],
  ['Kiln Plate','coat',{cinder:2,linen:1},3,35,'Grants Guard. +2 power with Spark.',3],
  ['Mothsilk Coat','coat',{silk:2,linen:1},2,34,'With Mark, +3 power in the wood or tunnels.',4],
  ['Ember Lantern','charm',{cinder:1,dew:1},1,32,'With Spark, dispel tower darkness and gain +2 power there.',5],
  ['Glasswing Brooch','charm',{silk:1,dew:1},1,32,'With Ward, find an extra dew in the wood or tunnels.',6],
  ['Phoenix Tea','supply',{dew:1,herb:1},0,21,'Drink after a setback to retry once with +3 power. Better grades boost the retry.'],
  ['Tempest Fang','weapon',{stormglass:2,copper:1,iron:1},6,64,'Spark adds +3 power, or +5 in rain.',8,'Storm'],
  ['Beacon Saber','weapon',{stormglass:2,copper:1,iron:1},6,64,'Shelters the party’s fire. Ward adds +3 power.',8,'Harbor'],
  ['Squall Bow','weapon',{stormglass:1,thread:1,ashwood:1},5,60,'Grants Mark and Spark. +2 power in rain.',9,'Storm'],
  ['Salvager’s Bow','weapon',{stormglass:1,thread:1,ashwood:1},5,60,'Grants Mark. Find one extra Tide Copper on a coastal clear.',9,'Harbor'],
  ['Raincaller','weapon',{stormglass:1,copper:1,dew:1},5,62,'Calls rain on any route and grants Spark.',10,'Storm'],
  ['Harbor Crook','weapon',{stormglass:1,copper:1,dew:1},5,62,'Grants Ward. Guard adds +3 power.',10,'Harbor'],
  ['Conductor Plate','coat',{stormglass:1,copper:2,linen:1},5,58,'Grants Guard. Spark adds +3 power in rain.',11,'Storm'],
  ['Breakwater Plate','coat',{stormglass:1,copper:2,linen:1},5,58,'Grants Guard. +2 power when traveling alone.',11,'Harbor'],
  ['Gale Mantle','coat',{stormglass:1,thread:2,linen:1},4,56,'Mark adds +4 power in rain.',12,'Storm'],
  ['Pilot’s Coat','coat',{stormglass:1,thread:2,linen:1},4,56,'Grants Ward. Find one extra Sailthread on a coastal clear.',12,'Harbor'],
  ['Bottled Bolt','charm',{stormglass:1,copper:1,dew:1},2,52,'Grants Spark. Mark adds +2 power.',13,'Storm'],
  ['Storm Lamp','charm',{stormglass:1,copper:1,dew:1},2,52,'Shelters the party’s fire. Guard adds +2 power.',13,'Harbor'],
  ['Cloudwing Pin','charm',{stormglass:1,thread:1,silk:1},2,52,'Grants Mark. Spark adds +2 power.',14,'Storm'],
  ['Anchor Brooch','charm',{stormglass:1,thread:1,silk:1},2,52,'Guard grants Ward. Ward adds +2 power.',14,'Harbor'],
  ['Clearwater Tea','supply',{dew:1,thread:1},0,32,'Drink to clear rain only if it improves your chance. Each grade above Standard adds +1 power when used.'],
  ['Briar Blade','weapon',{briar:2,iron:2,copper:1},7,89,'Thorns add +2 power.',[16,17]],
  ['Foxglove Bow','weapon',{briar:2,ashwood:2,thread:1},7,84,'Grants Mark and Spark.',[18,19]],
  ['Briar Wand','weapon',{briar:2,ashwood:1,dew:1},6,87,'Cast Mend for +2 power once per party.',[20,21]],
  ['Rootbound Plate','coat',{briar:1,iron:2,copper:1},7,81,'Grants Guard. With Thorns, counter once for +3 power.',[22,23]],
  ['Petal Mantle','coat',{briar:1,linen:2,thread:1},5,78,'Grants Ward. Mend adds +2 power.',[24,25]],
  ['Thornseed','charm',{briar:1,herb:1,dew:1},3,75,'Mend grows Thorns. With Guard, counter once for +3 power.',[26,27]],
  ['Bramble Pin','charm',{briar:1,linen:1,thread:1},3,75,'Grants Mark. Guard adds +2 power.',[28,29]],
  ['Vesper Saber','weapon',{moonlace:2,iron:2,briar:1},9,116,'Ward adds +3 power.',31],
  ['Eclipse Bow','weapon',{moonlace:2,ashwood:2,briar:1},9,112,'Grants Mark and Spark.',32],
  ['Moonlace Rod','weapon',{moonlace:2,dew:1,briar:1},8,115,'Cast Moonbeam for +4 power once per party.',33],
  ['Mirror Plate','coat',{moonlace:1,iron:2,briar:1},8,108,'Grants Guard. With Thorns, counter once for +3 power.',34],
  ['Starlit Veil','coat',{moonlace:1,linen:2,briar:1},6,106,'Grants Ward. Echo adds +2 power.',35],
  ['Mirror Bell','charm',{moonlace:1,dew:1,briar:1},4,97,'Grants Echo. Repeat the first spell at half power once per party.',36],
  ['Moonlit Pin','charm',{moonlace:1,linen:1,briar:1},4,97,'Grants Mark and Spark.',37]
].map(([name,slot,cost,power,value,effect,from=null,path=null],i) => {
  const tier=i<8?1:i<16?2:i<31?3:i<38?4:5
  const parents=Array.isArray(from)?from:from===null?[]:[from]
  const unlock=[0,0,2,6,10,14][tier]
  return {name,slot,cost,power,value,effect,parent:parents[0]??null,parents,path,skill:crafts[slot],tier,unlock}
})

export const routes = [
  {name:'Orchard Lane', target:3, reward:{iron:3}, first:'The orchard is free. Neri joins your party and opens the road to Toll Bridge.'},
  {name:'Toll Bridge', target:9, reward:{cinder:2,silk:1}, first:'The last toll falls. The caravan brings eight Cinderweave patterns to your forge.'},
  {name:'Glasswing Wood', target:12, reward:{silk:2,dew:1,cinder:1}, first:'The apothecary reopens. Buy Moonlit dew and refine ingredients at the bench.'},
  {name:'Kiln Tunnels', target:15, reward:{cinder:3,dew:1}, first:'The rescued bellfounder whispers the Warden’s weakness. Bring Ward or a Lantern charged by Spark.'},
  {name:'Bell Tower', target:21, reward:{stormglass:1,cinder:2,silk:2,dew:2}, first:'The Warden falls. Your bell rings across the valley and the first royal seal breaks. Beyond the freed district, lightning reveals the Stormglass Coast.'},
  {name:'Signal Quay', weather:'Dry', target:21, reward:{stormglass:1,copper:1,thread:1}, first:'The harbor smith shares fifteen Stormglass patterns. Reforge Tier II gear along the Storm or Harbor path. Your imprints and training carry forward.'},
  {name:'Drowned Steps', weather:'Rain', target:25, reward:{stormglass:1,copper:2,thread:1}, first:'The first ferry docks in years. Coastal orders arrive, and merchants now sell Tide Copper and Sailthread.'},
  {name:'The Broken Fleet', weather:'Dry', target:28, reward:{stormglass:2,copper:1,thread:2}, first:'The king put out the lighthouse to wreck the relief ships. Take two adventurers to Crown Lighthouse and relight the beacon.'},
  {name:'Crown Lighthouse', weather:'Rain', target:32, reward:{stormglass:2,copper:2,thread:2}, first:'The second royal seal shatters. The fleet sails free. Far inland, the beacon reveals the Walking Forest taking its first step.'},
  {name:'Rootway', weather:'Dry', target:34, reward:{briar:2,dew:1,copper:1}, first:'The forest folds a path to your door. Seven Briarheart patterns are ready at the forge.'},
  {name:'Fern Falls', weather:'Rain', target:39, reward:{briar:2,thread:2,dew:1}, first:'The waterfall runs clear again. Keep Mend and Guard together to counter with Thorns.'},
  {name:'Thorn Maze', weather:'Dry', target:43, reward:{briar:2,copper:2,thread:1}, first:'The maze unfolds into a circle of sleeping trees. Send two adventurers to wake their queen.'},
  {name:'Heartwood Throne', weather:'Dry', target:46, reward:{briar:3,dew:2,thread:2}, first:'The third seal breaks. The forest kneels to let the moon shine on a silver road to Mirror Abbey.'},
  {name:'Silver Road', weather:'Dry', target:46, reward:{moonlace:2,briar:1,dew:1}, first:'Seven Moonlace patterns gleam in the road. A Mirror Bell can echo the first spell cast on a trip.'},
  {name:'Rain Cloister', weather:'Rain', target:50, reward:{moonlace:2,briar:2,thread:1}, first:'The sisters return to their cloister. They teach you to read which spell will echo first.'},
  {name:'Stillwater Choir', weather:'Dry', target:53, reward:{moonlace:2,briar:1,copper:2}, first:'You find the king’s reflection waiting in the high window. Send two heroes to face him.'},
  {name:'Mirror Abbey', weather:'Dry', target:58, reward:{moonlace:3,briar:2,dew:2}, first:'The fourth seal falls. Every mirror shows a different free village. Above them all, the Sky Foundry stirs.'}
]
