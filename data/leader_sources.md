# Tournament lists the Tower Leaders' decks start from

Every list is from block constructed events. Most were played before the block's third set came out, so the leader decks
swap a few slots for cards of the missing sets (see `tools/block_decks.py` for the lists used in the game).

- Ice Age: RG Aggro, Olle Rade, 1st, Pro Tour Columbus 1996 (Ice Age + Alliances) - mtgtop8.com/event?e=9251
  7 Forest, 4 Karplusan Forest, 7 Mountain, 4 Deadly Insect, 4 Fyndhorn Elves, 4 Giant Trap Door Spider, 1 Gorilla Shaman, 2 Orcish Cannoneers, 2 Storm Shaman, 4 Woolly Spider, 2 Giant Growth, 4 Incinerate, 1 Jokulhaups, 2 Lava Burst, 3 Pillage, 1 Pyroclasm, 2 Lodestone Bauble, 2 Stormbind, 4 Urza's Bauble
- Mirage: Sumu, Darwin Kastle, top 4, Pro Tour Paris 1997 (Mirage + Visions) - mtgtop8.com/event?e=9164 (the winner, Mike Long's ProsBloom, is a combo deck the AI can't pilot)
  10 Island, 14 Mountain, 4 Cloud Elemental, 4 Frenetic Efreet, 4 Goblin Elite Infantry, 4 Man-o'-War, 4 Suq'Ata Lancer, 4 Fireblast, 4 Incinerate, 4 Kaervek's Torch, 4 Memory Lapse
- Tempest: Deadguy Red, David Price, 1st, Pro Tour Los Angeles 1998 (Tempest) - mtgtop8.com/event?e=12090
  16 Mountain, 4 Wasteland, 4 Canyon Wildcat, 4 Fireslinger, 4 Jackal Pup, 4 Mogg Conscripts, 4 Mogg Fanatic, 4 Mogg Raider, 2 Rathi Dragon, 4 Kindle, 4 Cursed Scroll, 4 Giant Strength, 2 Scalding Tongs
- Urza: Hidden Green, Christian Luhrs, top 8, Pro Tour New York 1999 (Saga + Legacy) - mtg.wiki/page/1999_Pro_Tour_New_York/Decks (the winner, Casey McCarrel's Tinker/Wildfire deck, is an artifact combo the AI can't pilot)
  14 Forest, 4 Gaea's Cradle, 2 Treetop Village, 4 Albino Troll, 2 Elvish Herder, 4 Elvish Lyrist, 4 Pouncing Jaguar, 4 Titania's Chosen, 4 Wild Dogs, 4 Crop Rotation, 2 Might of Oaks, 4 Symbiosis, 4 Hidden Stag, 4 Rancor
- Masques: Rebels, Warren Marsh, 2nd, Pro Tour New York 2000 (Masques + Nemesis) - mtgtop8.com/event?e=9167
  22 Plains, 4 Rishadan Port, 1 Jhovall Queen, 4 Lin Sivvi, Defiant Hero, 2 Ramosian Lieutenant, 3 Ramosian Sergeant, 1 Ramosian Sky Marshal, 4 Steadfast Guard, 3 Voice of Truth, 2 Disenchant, 4 Reverent Mantra, 4 Parallax Wave, 2 Seal of Cleansing, 4 Story Circle
- Invasion: The Solution, Zvi Mowshowitz, 1st, Pro Tour Tokyo 2001 (Invasion + Planeshift) - mtgtop8.com/event?e=9195
  4 Coastal Tower, 10 Island, 10 Plains, 4 Crimson Acolyte, 4 Galina's Knight, 4 Meddling Mage, 4 Stormscape Apprentice, 4 Voice of All, 4 Absorb, 4 Exclude, 4 Fact or Fiction, 4 Repulse
- Odyssey: Blue/Green Madness, Ken Ho, 1st, Pro Tour Osaka 2002 (Odyssey + Torment) - mtgtop8.com/event?e=9201
  13 Forest, 9 Island, 1 Tarnished Citadel, 4 Aquamoeba, 4 Arrogant Wurm, 4 Basking Rootwalla, 3 Werebear, 4 Wild Mongrel, 4 Circular Logic, 4 Roar of the Wurm, 3 Upheaval, 3 Squirrel Nest, 4 Standstill
- Onslaught: Goblins, Tomi Walamies, 2nd, Pro Tour Venice 2003 (Onslaught + Legions) - mtgtop8.com/event?e=9207
  18 Mountain, 4 Forgotten Cave, 4 Goblin Burrows, 4 Clickslither, 4 Gempalm Incinerator, 4 Goblin Goon, 4 Goblin Piledriver, 4 Goblin Sledder, 2 Menacing Ogre, 4 Skirk Prospector, 4 Sparksmith, 4 Shock

## What the game uses

The decks in the game (`tools/block_decks.py`) keep the core of these lists and swap slots for cards of the set the event was too early for,
plus a few choices the AI plays better. Main changes:

- Ice Age: Coldsnap's Skred, Highland Weald, Mouth of Ronom and Stalking Yeti, on snow-covered lands; no Baubles.
- Mirage: Weatherlight's Bogardan Firefiend and Maraxus of Keld.
- Tempest: Stronghold's Mogg Flunkies and Shock, Exodus' Cinder Crawler and Sonic Burst; no Giant Strength or Scalding Tongs.
- Urza: Destiny's Rofellos and Emperor Crocodile, Legacy's Deranged Hermit; no Gaea's Cradle or Crop Rotation.
- Masques: Prophecy's Chimeric Idol and Mageta the Lion; no Story Circle or Reverent Mantra.
- Invasion: Apocalypse's Spectral Lynx and Enlistment Officer; fewer Absorbs, Excludes and Facts or Fictions.
- Odyssey: Judgment's Phantom Centaur, Wonder and Grizzly Fate, Odyssey's Call of the Herd; no Upheaval or Standstill.
- Onslaught: Scourge's Goblin Warchief and Siege-Gang Commander, Onslaught's Rorix Bladewing; no Menacing Ogre.
