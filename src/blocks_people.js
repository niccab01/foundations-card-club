'use strict';
// ===================== The duelists of the six Island 1 towers added together: Ice Age, Tempest, Masques, Invasion, Odyssey, Onslaught =====================
// One line per duelist: [deck, colors, DECK NAME, theme, DUELIST, greeting, look]
// look = 'HEAD body hair skin clothes accent' (HEAD: a sprite head from art.js / world2.js; skin: p pale, l light, t tan, o olive, d dark, g goblin green)
// The room they duel in, their sprite, their portrait and the lending counter are all made from these lines.
const BLOCK_DUELISTS = {
  // Ice Age and Alliances never had theme decks, not even online: these eight are the club's own, built from the sets' cards (tools/block_decks.py)
  ice: [
    ['kjeldorslegion', 'W', 'KJELDOR\'S LEGION', 'Knights in the snow', 'EINAR', 'Kjeldor held the line through a thousand winters. You won\'t break it in one duel.', 'SIR_ROLAND armor #b08850 l #d8e0f0 #3060a8'],
    ['limdulsarmy', 'B', 'LIM-DUL\'S ARMY', 'The restless dead of Tresserhorn', 'ISKRA', 'The ground is frozen, so the dead don\'t stay down for long. Care to meet a few?', 'NOX_LONG robe #c8c8d8 p #303048 #70a0c0'],
    ['yavimayawilds', 'GR', 'WILDS OF FYNDHORN', 'Elves, bears & burn', 'BRAM', 'Cold? This? I walked here barefoot. Let\'s see how my bears like you.', 'FERN shirt #8a4820 l #4a7a38 #d8d0b0'],
    ['zuranswhispers', 'UR', 'ZUR\'S WHISPERS', 'Illusions, counterspells & fire', 'RUNA', 'Half of what I play isn\'t there. The other half burns.', 'MARIN dress #a8d0e8 p #3a58a0 #e87040'],
  ],
  all: [
    ['soldeviexcavation', 'U', 'SOLDEVI EXCAVATION', 'Old machines, dug up & restarted', 'FENWICK', 'We dug it out of the ice, we oiled it, and it started walking. What could go wrong?', 'CHRONO shirt #a88858 l #8a7050 #60b0d0'],
    ['balduvianraiders', 'R', 'BALDUVIAN RAIDERS', 'The Balduvian Horde rides out', 'TORVALD', 'Balduvia doesn\'t negotiate. Balduvia arrives!', 'BLAZE armor #d86820 l #8a3828 #e8c060'],
    ['gorillachieftains', 'G', 'GORILLA CHIEFTAINS', 'Big apes, bigger insects', 'MOSSA', 'The chieftain wants to know if you brought any fruit. No? Then we duel.', 'SPORA dress #58402a d #5a8a40 #e8c868'],
    ['heroesandghouls', 'WB', 'HEROES AND GHOULS', 'Herbalists, bookworms & dead soldiers', 'ALARIC', 'Peace makes strange allies. I count both the living and the dead among mine.', 'WARDEN cape #d8d8e0 p #4a4468 #e8e0c0'],
  ],
  csp: [
    ['aurochsstampede', 'GR', 'AUROCHS STAMPEDE', 'Aurochs, and then more aurochs', 'HALVAR', 'One aurochs is dinner. Ten of them are a weather event.', 'BLAZE armor #7a4a20 l #6a7a40 #d0a868'],
    ['beyondthegrave', 'BRG', 'BEYOND THE GRAVE', 'Sacrifice, and dig it up again', 'SIGRUN', 'Nothing rots up here. That makes my kind of magic very economical.', 'NOX_LONG cape #702838 p #38283a #90b060'],
    ['kjeldorancunning', 'WU', 'KJELDORAN CUNNING', 'Soldiers, cantrips & surging spells', 'EDDA', 'The glaciers melted, the enemies multiplied, and Kjeldor learned to think.', 'CELESTE armor #e8d078 l #c8d8f0 #3868b0'],
    ['snowscape', 'UB', 'SNOWSCAPE', 'Snow mana & frozen tricks', 'NILS', 'Look out of the window. That is all mana to me.', 'NOX cape #e0f0f8 p #284870 #a8d8f0'],
  ],
  tmp: [
    ['deepfreeze', 'UW', 'DEEP FREEZE', 'Lock the board, win from the air', 'NERISSA', 'Rath is an unkind place. I just make sure nothing on it can move.', 'CELESTE robe #88b8e0 p #e0e8f0 #3868b8'],
    ['theflamesofrath', 'RW', 'THE FLAMES OF RATH', 'Burn doubled by the Furnace', 'CALDER', 'There is a furnace under this tower. Officially it\'s for the heating.', 'BLAZE shirt #e8a030 t #a83020 #f8e0b0'],
    ['theslivers', 'UB', 'THE SLIVERS', 'What one learns, they all learn', 'XYRA', 'They share everything: wings, claws, appetite. Isn\'t it adorable?', 'VESPA cape #503860 o #584068 #c8b878'],
    ['theswarm', 'GW', 'THE SWARM', 'Growing slivers & Overrun', 'LINDEN', 'I start small. Then I play Overrun. Nobody ever remembers the first part.', 'FERN dress #a06828 l #689848 #f0e8c8'],
  ],
  sth: [
    ['callofthekor', 'WB', 'CALL OF THE KOR', 'En-Kor pass the pain around', 'AVIEL', 'The Kor carry each other\'s wounds. You will find us tiring to hurt.', 'NOX cape #f0f0f0 p #c8c0b0 #6a5878'],
    ['migraine', 'B', 'MIGRAINE', 'Discard, and it hurts', 'MALVEN', 'Every card you throw away gives you a headache. I plan to make you throw away a lot of them.', 'WARDEN robe #484050 p #3a2848 #c04060'],
    ['thesparkler', 'UR', 'THE SPARKLER', 'Say no, then set it on fire', 'SPARX', 'Blue for the "no". Red for the "boom". It\'s a simple life.', 'CHRONO stripes #e85028 l #3858b0 #f8c040'],
    ['thespikes', 'GR', 'THE SPIKES', 'Counters that move from Spike to Spike', 'URCHIN', 'Mind the spikes. They\'re friendly, they just like to share.', 'SPORA shirt #387838 o #7a5a38 #d86838'],
  ],
  exo: [
    ['dominator', 'U', 'DOMINATOR', 'Counter everything, attack from the sky', 'LYSSA', 'You may propose a spell. I\'ll consider it. No.', 'MARIN robe #183878 l #4878c8 #e0f0f8'],
    ['groundbreaker', 'RB', 'GROUNDBREAKER', 'Breaks your lands first', 'RUBBLE', 'Nice lands. Would be a shame if somebody... oh. Too late.', 'FOREMAN armor #3a3030 t #7a5038 #e8a030'],
    ['whiteheat', 'WR', 'WHITE HEAT', 'Shadow soldiers & burn', 'PYRA', 'My soldiers walk in the shadow. My fire doesn\'t bother to hide.', 'CELESTE armor #f0a048 t #f0e8e0 #d84028'],
    ['widowmaker', 'UB', 'WIDOWMAKER', 'Loot, counter, destroy', 'SILKA', 'A web takes patience. So does a graveyard. I have made both.', 'NOX_LONG dress #201830 p #403060 #5890b8'],
  ],
  mmq: [
    ['deepwoodmenace', 'GR', 'DEEPWOOD MENACE', 'Beasts from the Deepwood', 'TANNER', 'The city buys what I hunt. Today they ordered you.', 'FERN armor #6a3a18 t #58703a #c86830'],
    ['disrupter', 'BR', 'DISRUPTER', 'No hand, no lands, no hope', 'RASK', 'Somebody paid me to ruin your day. Business is business.', 'NOX cape #282028 o #702830 #c8a040'],
    ['rebelscall', 'W', 'REBEL\'S CALL', 'One Rebel calls the next', 'ELIAN', 'I came alone. Give me three turns and I\'ll have a regiment.', 'BLAZE shirt #b88040 t #e8e0d0 #3a78a0'],
    ['tidalmastery', 'UW', 'TIDAL MASTERY', 'Merfolk of Saprazzo', 'ODELLA', 'Saprazzo has ruled the coast for centuries. We let the tide do the shouting.', 'MARIN dress #38a0a0 o #e0f0f0 #2868a0'],
  ],
  nem: [
    ['breakdown', 'UG', 'BREAKDOWN', 'Fading creatures, lasting damage', 'OLWEN', 'Everything I play fades away in a few turns. So will you, I expect.', 'CELESTE dress #689868 p #487898 #d0e0a8'],
    ['eruption', 'RW', 'ERUPTION', 'Laccoliths spit fire when blocked', 'CINDER', 'Go ahead, block. Please block. I love it when they block.', 'BLAZE dress #c83018 l #f0d8b8 #e87020'],
    ['mercenaries', 'B', 'MERCENARIES', 'Each one recruits a cheaper one', 'VARGA', 'My people are loyal to a fixed price. I pay on time.', 'CAPTAIN armor #302838 t #484058 #b89038'],
    ['replicator', 'BG', 'REPLICATOR', 'Creatures that bring their twins', 'MYCO', 'Twins. Triplets. Quadruplets! The family photo is going to be tight.', 'SPORA robe #705030 o #486038 #9868a8'],
  ],
  pcy: [
    ['distress', 'BW', 'DISTRESS', 'Every spell is a dilemma', 'MOURN', 'You may pay two mana, or you may not. Either way I\'ll enjoy it.', 'NOX_LONG robe #989098 p #2c2838 #e0d8c8'],
    ['pummel', 'G', 'PUMMEL', 'Bigger is better', 'BOULDER', 'I read a book on strategy once. It said "big creatures". Good book.', 'BLAZE armor #503018 d #4a8a3a #e0c070'],
    ['slither', 'RG', 'SLITHER', 'Keldons & crawling things', 'VIPRA', 'Keld is on the march. I just hold the doors open.', 'VESPA shirt #408040 t #a83828 #e0c850'],
    ['turnaround', 'WU', 'TURNAROUND', 'Mageta the Lion turns the table', 'MAREN', 'I\'ll be losing for a while. Then I won\'t. You\'ll see the exact moment.', 'CELESTE cape #c89058 d #f0e8d0 #3878b8'],
  ],
  inv: [
    ['blowout', 'BR', 'BLOWOUT', 'Kavu, zombies & burn', 'FLINT', 'When the sky opened, I bought a front-row seat.', 'BLAZE cape #181018 t #a02820 #e87830'],
    ['dismissal', 'UB', 'DISMISSAL', 'Recoil: back to your hand, and out of it', 'SABLE', 'You\'re dismissed. No, really: hand, table, the lot.', 'NOX dress #183048 p #284060 #9880b8'],
    ['heavyduty', 'WG', 'HEAVY DUTY', 'Sturdy knights in Armadillo Cloaks', 'HOLT', 'Good boots, a thick cloak and an angel on call. That\'s all a soldier needs.', 'SIR_ROLAND armor #6a4820 l #e8e0c0 #489048'],
    ['spectrum', 'GRUW', 'SPECTRUM', 'Split cards & four colors of kicker', 'IRIS', 'Why choose a color? The coalition needed all five.', 'MARIN stripes #d85098 l #58a0d8 #f0d048'],
  ],
  pls: [
    ['barrage', 'GR', 'BARRAGE', 'Gating kavu & Flametongues', 'CANNON', 'Step one: Flametongue Kavu. There is no step two.', 'FOREMAN shirt #d06020 l #386838 #f0b040'],
    ['comeback', 'UBW', 'COMEBACK', 'Bounce your own creatures, profit', 'RENNER', 'My creatures keep coming back to my hand. On purpose! Mostly on purpose.', 'CHRONO cape #404858 l #506090 #e8e0d0'],
    ['domain', 'GWRUB', 'DOMAIN', 'All five basic land types at once', 'TERRA', 'Plains, Island, Swamp, Mountain, Forest. I collect them. Each one makes this worse for you.', 'FERN robe #986838 d #a07840 #58a070'],
    ['scout', 'GWR', 'SCOUT', 'Battlemages of three colors', 'WREN', 'I\'ve scouted ahead. In four turns you\'re in trouble.', 'CELESTE shirt #a85820 t #588848 #e0d0a0'],
  ],
  apc: [
    ['burial', 'BGW', 'BURIAL', 'Enemies made allies in the grave', 'CRYPTA', 'White, black and green never used to speak to each other. Then the apocalypse came.', 'NOX_LONG cape #586848 p #302c30 #c8d8a0'],
    ['pandemonium', 'GWURB', 'PANDEMONIUM', 'Penumbra creatures, all colors', 'JESTER', 'Kill my creature and its shadow stands up. Kill that and... well, then it\'s dead. But still!', 'CHRONO stripes #a848a8 l #408850 #e8c838'],
    ['swoop', 'GU', 'SWOOP', 'Skyfolk & Mystic Snakes', 'TALON', 'Look up. No, a little to the left. There.', 'VESPA shirt #4888b0 t #48886a #e0e8c0'],
    ['whirlpool', 'UR', 'WHIRLPOOL', 'Swap your whole hand for another', 'EDDY', 'Bad hand? Throw it in the whirlpool and take a new one. It\'s legal, I checked.', 'BLAZE dress #3870c0 l #2860a0 #e86030'],
  ],
  ody: [
    ['liftoff', 'WU', 'LIFTOFF', 'Aven, mystics & card selection', 'ZEPHYR', 'The Order prays with its feet on the ground. I found that limiting.', 'CELESTE robe #d8e0f0 l #f0f0f8 #4888d0'],
    ['onetwopunch', 'GR', 'ONE-TWO PUNCH', 'Flashback: everything happens twice', 'KNOX', 'The first punch gets you. The second one is the same punch. Flashback!', 'BLAZE shirt #584028 d #c83828 #58a048'],
    ['pressurecooker', 'BR', 'PRESSURE COOKER', 'Pit fighters under pressure', 'BOYLE', 'The crowd in the pits pays by the scream. Do your best.', 'FOREMAN armor #202020 t #702820 #d8a040'],
    ['trounceomatic', 'GU', 'TROUNCE-O-MATIC', 'Small beasts, until threshold', 'ACORN', 'See this mongoose? Tiny. Now watch my graveyard. Seven cards... NOT TINY.', 'SPORA shirt #b07030 l #58904a #4888b8'],
  ],
  tor: [
    ['gravedanger', 'UB', 'GRAVE DANGER', 'Psychatog eats the graveyard', 'CORALIE', 'He\'s smiling because he likes you. He\'s got a lot of teeth because he\'s a Psychatog.', 'MARIN cape #286068 p #203048 #68c0b0'],
    ['insanity', 'BG', 'INSANITY', 'Discard it, cast it: madness', 'MADDOX', 'I threw my hand away! ALL of it! And that\'s when it got good!', 'BLAZE stripes #78a838 p #483058 #a8d040'],
    ['sacrilege', 'WB', 'SACRILEGE', 'Buried Alive & grave robbing', 'PRIOR', 'We bury things here so that we know where to find them later.', 'WARDEN robe #b0a898 p #e0d8d0 #581828'],
    ['wakingnightmares', 'BR', 'WAKING NIGHTMARES', 'Nightmares that take your cards', 'NYX', 'I had a dream about you last night. It\'s right behind you.', 'NOX_LONG cape #180818 p #381828 #d04058'],
  ],
  jud: [
    ['airrazers', 'UR', 'AIR RAZERS', 'Flashback fire & birds', 'RAZOR', 'Fire from the front, wings from above. Somebody has to lose, and I\'ve got plans tonight.', 'VESPA cape #c83830 t #305888 #f8a838'],
    ['inundation', 'W', 'INUNDATION', 'A flood of white creatures', 'FAITH', 'The Order\'s numbers are a sermon in themselves. Shall I begin?', 'CELESTE armor #f0d890 l #f8f4e8 #c89838'],
    ['painflow', 'G', 'PAINFLOW', 'Warthogs, wurms & threshold', 'BRAMBLE', 'The forest has decided to go for a walk. Straight through you.', 'FERN armor #387030 d #487a38 #c89048'],
    ['spectralslam', 'WG', 'SPECTRAL SLAM', 'Phantoms that shrug off damage', 'WISP', 'Hit them all you like. They\'re phantoms. They consider it a massage.', 'MARIN robe #e8f8e8 p #a8d8b0 #f0f0d8'],
  ],
  ons: [
    ['baitswitch', 'UB', 'BAIT & SWITCH', 'Shapeshifters of every tribe', 'GUILE', 'Is that a goblin? An elf? A wizard? Attack and find out.', 'NOX cape #405878 l #38405a #b098d0'],
    ['celestialassault', 'WU', 'CELESTIAL ASSAULT', 'Soldiers & birds in formation', 'AURELIO', 'The Daru fight in formation: some of us on the ground, some of us on the wind.', 'SIR_ROLAND armor #d0a840 t #f0e8d8 #3878c0'],
    ['devastation', 'GR', 'DEVASTATION', 'Beasts & the elves who feed them', 'TUSK', 'Never name the beasts, they told me. Anyway, this is Biscuit. Biscuit is hungry.', 'BLAZE armor #8a5828 d #6a4828 #78a848'],
    ['ivorydoom', 'WB', 'IVORY DOOM', 'Clerics of two very different churches', 'VESTAL', 'One of my clerics will heal you. The other one will hold you down while he does it.', 'CELESTE robe #302030 p #f0ece4 #58385a'],
  ],
  lgn: [
    ['elvishrage', 'G', 'ELVISH RAGE', 'Elves, elves & angrier elves', 'SYLVA', 'My people waited in the trees for a hundred years. We have used up the patience.', 'CELESTE armor #58a040 l #387038 #e8d078'],
    ['morphmayhem', 'WU', 'MORPH MAYHEM', 'Face down now, trouble later', 'CHAMEL', 'Three mana, face down, two power, two toughness. Now guess which one\'s going to hurt.', 'CHRONO robe #d8c8a8 t #7888a0 #e8e0c0'],
    ['slivershivers', 'WUG', 'SLIVER SHIVERS', 'The hive wakes up at Riptide', 'KLAX', 'The Riptide wizards rebuilt the slivers from fossils. The Riptide wizards are no longer with us.', 'VESPA cape #88a0a8 o #587878 #d0a860'],
    ['zombiesunleashed', 'B', 'ZOMBIES UNLEASHED', 'Skinthinner & friends', 'ROTGUT', 'They amplify each other. Mostly the smell.', 'WARDEN shirt #586050 o #403c38 #88a048'],
  ],
  scg: [
    ['goblinmob', 'R', 'GOBLIN MOB', 'The Siege-Gang Commander\'s crew', 'SNAGGLE', 'We make plan! Plan is: ALL GOBLINS GO THAT WAY! You stand in that way.', 'FERN stripes #a83020 g #a84828 #e8c040'],
    ['maxattax', 'GB', 'MAX ATTAX', 'Enormous creatures, arriving soon', 'MAXIMUS', 'I only play cards that need their own chair.', 'BLAZE armor #281810 d #385828 #8858a0'],
    ['pulverize', 'RU', 'PULVERIZE', 'Storm, burn & landcycling', 'STORMY', 'Hear the thunder? That was three spells. I\'m about to cast the fourth.', 'CHRONO dress #5080c8 l #c84828 #f0e060'],
    ['stormsurge', 'WU', 'STORM SURGE', 'Copy after copy of every spell', 'GALE', 'The wind repeats everything I say. It repeats everything I cast, too.', 'CELESTE cape #e8e8f8 l #7898c8 #f8f8f8'],
  ],
};
// the leader on the top floor of each Island 1 tower: [deck, colors, DECK NAME, theme, LEADER, greeting, look, title, what they say when you've beaten them]
// Their decks use the whole block and follow real tournament decks: see data/leader_sources.md
const TOWER_LEADERS = {
  ice: ['leader_ice', 'RG', 'STORMBOUND', 'Snow, spiders & Stormbind (after Pro Tour Columbus 1996)', 'BOREAS', 'Twelve of my duelists, and here you are, not even shivering. I have held this tower since the glaciers were young. Come, let me show you a real winter.', 'WARDEN armor #e8f4ff p #38587a #c86838', 'KEEPER OF THE GLACIER', 'So the ice does melt. Wear this medal proudly: I haven\'t had to hand out many.'],
  mir: ['leader_mir', 'UR', 'SUMU', 'Frenetic Efreets & Fireblast (after Pro Tour Paris 1997)', 'SAFIYA', 'The desert taught me one thing: strike like the sun, and vanish like the water you thought you saw. Are you ready for both?', 'NOX_LONG cape #181014 d #1a8078 #e8c040', 'THE BURNING MIRAGE', 'You kept your eyes on what was real. Few people can. The medal of Zhalfir is yours.'],
  tmp: ['leader_tmp', 'R', 'DEADGUY RED', 'Fast, cheap & on fire (after Pro Tour Los Angeles 1998)', 'IGNIS', 'Twelve duels to get up here? Cute. My games don\'t take that long. Four turns. Count them.', 'BLAZE armor #f04818 t #302028 #f08828', 'WARLORD OF THE STRONGHOLD', 'Ha! HA! You\'re still standing! All right, all right. Take the medal before I change my mind.'],
  usg: ['leader_usg', 'G', 'HIDDEN GREEN', 'Wild dogs, trolls & Rancor (after Pro Tour New York 1999)', 'ELOWEN', 'Everybody comes to this tower for the machines. Nobody asks what grew here first. Let me introduce you to Yavimaya.', 'FERN robe #306028 l #58783a #d0a848', 'VOICE OF YAVIMAYA', 'The forest bends and does not break. Today it bent. Take the medal, and mind the roots on your way out.'],
  mmq: ['leader_mmq', 'W', 'LIN SIVVI\'S REBELS', 'One Rebel finds the next (after Pro Tour New York 2000)', 'MARISOL', 'This was a merchant prince\'s penthouse. Then the Rebels moved in. Every one of us was called here by a friend. Who called you?', 'CELESTE armor #d86838 t #e8e0d0 #3a8890', 'CAPTAIN OF THE REBELLION', 'You fight like someone worth recruiting. Take the medal, and if you ever need a crew, whistle.'],
  inv: ['leader_inv', 'WU', 'THE SOLUTION', 'Protection & counterspells (after Pro Tour Tokyo 2001)', 'SOLOMON', 'I have studied every deck in this tower, yours included. For each problem there is an answer. I built my deck out of answers.', 'CHRONO cape #a8a8b8 l #e8e8f0 #3868b8', 'STRATEGIST OF THE COALITION', 'Hm. A question I didn\'t prepare for. That is the highest praise I know. The medal is yours.'],
  ody: ['leader_ody', 'GU', 'THE MADNESS', 'Discard it and cast it anyway (after Pro Tour Osaka 2002)', 'AQUILA', 'In the pits they shout for blood. I prefer a quiet deck: mongrels, wurms and a little madness. Try to keep some cards in your hand. I don\'t.', 'VESPA cape #3898a0 t #487848 #60a0d8', 'CHAMPION OF THE PITS', 'The crowd is on its feet, and for once it isn\'t for me. Enjoy the medal. Champions don\'t last long around here.'],
  ons: ['leader_ons', 'R', 'GOBLIN WARBAND', 'Piledrivers, Warchiefs & Siege-Gangs (after Pro Tour Venice 2003)', 'SKARR', 'Leader say: twelve weak ones down there. SKARR say: SKARR not weak. SKARR have MANY goblins. Goblins have MANY rocks.', 'CAPTAIN armor #b82818 g #7a3820 #e8b838', 'BOSS OF ALL GOBLINS', 'WHAT?! Goblins say you cheat. SKARR count again... no, you win. Take shiny thing. SKARR has other shiny things.'],
};

// ---------- from those lines to decks, people, sprites and portraits ----------
const SET_FLOOR = {};  // set -> { npcs, order } of the floors above
const LEADERS = {};    // tower -> its leader (an npc with .leader = tower)
const EXTRA_NPCS = [];
(() => {
  const SKIN = { p: '#f0e0dc', l: '#f0c8a0', t: '#c89068', o: '#b89868', d: '#7a4a2c', g: '#88b048' };
  const HAIR = { player: 'spiky', BLAZE: 'spiky', CELESTE: 'long', MARIN: 'bob', NOX: 'long', NOX_LONG: 'long', FERN: 'short', SPORA: 'bob', SIR_ROLAND: 'short', CHRONO: 'short', VESPA: 'swept', WARDEN: 'swept', CAPTAIN: 'short', FOREMAN: 'short' };
  const GEAR = { CELESTE: 'circlet', MARIN: 'glasses', FERN: 'leaf', SPORA: 'mushroom', SIR_ROLAND: 'helmet', CHRONO: 'goggles', VESPA: 'crest', BLAZE: 'band' };
  const CLOTHES = { shirt: 'vest', dress: 'collar', robe: 'robe', cape: 'cape', armor: 'armor', stripes: 'jacket' };
  const GIRL = ['CELESTE', 'MARIN', 'NOX_LONG', 'SPORA'], taken = new Set(Object.keys(CHAR));
  const seedOf = (who) => [...who].reduce((t, ch) => t * 31 + ch.charCodeAt(0) >>> 0, 7);
  const face = (who, head, C, col) => {
    const girl = GIRL.includes(head), pick = (l) => l[seedOf(who) % l.length];
    return { hair: HAIR[head] || 'short', h: C.h, s: C.s, eye: hexMix(C.a, '#181828', 0.5), c: C.c, clothes: CLOTHES[C.body], head: GEAR[head], a: C.a, A: C.A || C.a, bg: col, eyes: girl ? 'girl' : pick(['boy', 'sharp', 'boy']), mouth: pick(['smile', 'grin', 'neutral', 'smirk']), brow: girl ? undefined : pick(['bold', 'angry', undefined]) };
  };
  const add = ([deck, cols, name, theme, who, hi, look], set, kind) => {
    if (taken.has(who)) throw new Error('two people called ' + who); taken.add(who);
    const [head, body, h, sk, c, a] = look.split(' '), s = SKIN[sk];
    DECK_INFO[deck] = { col: cols[0], cols: [...cols], name, theme, kind, set };
    HEADS2[who] = HEADS2[head.replace('SIR_ROLAND', 'SIR ROLAND')];
    CHAR[who] = { glasses: head === 'MARIN' && seedOf(who) % 2 === 0, body, h, s, c, p: hexMix(c, '#181420', 0.55), a, A: a, y: '#e8c050', e: '#e8f8ff', o: hexMix(c, '#100c14', 0.8) };
    PORTRAITS[who] = face(who, head, CHAR[who], cols[0]);    const n = { deck, name: who, hi }; EXTRA_NPCS.push(n); return n;
  };
  for (const set in BLOCK_DUELISTS) {
    const l = BLOCK_DUELISTS[set], own = set === 'ice' || set === 'all';
    SET_FLOOR[set] = { npcs: l.map(x => add(x, set.toUpperCase(), own ? 'club deck' : 'theme deck')), order: l.map(x => x[0]) };
  }
  // the Mirage and Urza duelists never got a face of their own (they all showed the default one)
  for (const n of [].concat(NPCS5, NPCS6, NPCS7, NPCS8, NPCS9)) if (!PORTRAITS[n.name]) PORTRAITS[n.name] = face(n.name, Object.keys(HAIR).find(k => HEADS2[k.replace('SIR_ROLAND', 'SIR ROLAND')] === HEADS2[n.name]) || 'FOREMAN', CHAR[n.name], DECK_INFO[n.deck].col);
  for (const t in TOWER_LEADERS) { const x = TOWER_LEADERS[t]; LEADERS[t] = Object.assign(add(x, 'LEADER', 'leader\'s deck'), { leader: t, title: x[7], bye: x[8] }); }
})();
