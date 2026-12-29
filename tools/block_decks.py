#!/usr/bin/env python3
"""Adds the decks that no product exists for: the theme decks of the Ice Age and Alliances floors and the Tower Leaders'
decks. Lists live here; sources of the leaders' lists: data/leader_sources.md. Run after tools/forge_block.py."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'data', 'carddata.json')
def L(s): return [[int(x.strip().split(' ', 1)[0]), x.strip().split(' ', 1)[1]] for x in s.split(';') if x.strip()]
DECKS = {
 # --- 1F Ice Age ---
 'kjeldorslegion': L("23 Plains; 4 Kjeldoran Warrior; 4 Order of the White Shield; 3 Kjeldoran Guard; 4 Kjeldoran Skyknight; 3 Kjeldoran Elite Guard; 2 Kjeldoran Skycaptain; 1 Kjeldoran Royal Guard; 2 Arctic Foxes; 1 Blinking Spirit; 1 Snow Hound; 3 Swords to Plowshares; 2 Disenchant; 2 Rally; 1 Battle Cry; 1 Sacred Boon; 1 Armor of Faith; 1 Caribou Range; 1 War Chariot"),
 'limdulsarmy': L("23 Swamp; 4 Knight of Stromgald; 4 Legions of Lim-Dûl; 2 Lim-Dûl's Cohort; 3 Kjeldoran Dead; 3 Moor Fiend; 2 Abyssal Specter; 2 Gangrenous Zombies; 2 Hyalopterous Lemure; 1 Dread Wight; 1 Stromgald Cabal; 4 Dark Banishing; 2 Soul Burn; 2 Mind Ravel; 1 Howl from Beyond; 1 Mind Warp; 1 Withering Wisps; 1 Fear; 1 Skull Catapult"),
 'yavimayawilds': L("12 Forest; 10 Mountain; 1 Karplusan Forest; 4 Fyndhorn Elves; 2 Tinder Wall; 3 Balduvian Bears; 3 Woolly Spider; 2 Woolly Mammoths; 3 Orcish Lumberjack; 3 Gorilla Pack; 2 Giant Trap Door Spider; 1 Centaur Archer; 2 Shambling Strider; 1 Johtull Wurm; 1 Karplusan Yeti; 3 Incinerate; 2 Giant Growth; 1 Stormbind; 2 Lava Burst; 2 Aurochs"),
 'zuranswhispers': L("13 Island; 10 Mountain; 1 Icy Manipulator; 4 Zuran Spellcaster; 2 Balduvian Conjurer; 2 Illusionary Forces; 2 Silver Erne; 2 Wind Spirit; 1 Sibilant Spirit; 2 Flame Spirit; 2 Orcish Cannoneers; 2 Tor Giant; 2 Wall of Lava; 3 Counterspell; 2 Power Sink; 2 Brainstorm; 1 Portent; 1 Ray of Command; 3 Incinerate; 1 Lava Burst; 1 Pyroclasm; 1 Meteor Shower"),
 # --- 2F Alliances (its commons, with Ice Age cards filling the gaps) ---
 'soldeviexcavation': L("22 Island; 1 Soldevi Excavations; 4 Phyrexian War Beast; 4 Aesthir Glider; 3 Soldevi Steam Beast; 2 Shield Sphere; 2 Soldevi Golem; 4 Storm Crow; 3 Soldevi Heretic; 2 Soldevi Sage; 2 Storm Elemental; 1 Phyrexian Devourer; 3 Counterspell; 2 Lat-Nam's Legacy; 2 Foresight; 1 Whirling Catapult; 1 False Demise; 1 Floodwater Dam"),
 'balduvianraiders': L("22 Mountain; 2 Balduvian Horde; 4 Storm Shaman; 4 Enslaved Scout; 3 Balduvian War-Makers; 3 Agent of Stromgald; 2 Gorilla Shaman; 2 Rogue Skycaptain; 2 Balduvian Barbarians; 1 Soldier of Fortune; 1 Varchild's War-Riders; 4 Guerrilla Tactics; 2 Death Spark; 2 Pillage; 2 Bestial Fury; 1 Pyrokinesis; 2 Incinerate; 1 Burnout"),
 'gorillachieftains': L("22 Forest; 1 Heart of Yavimaya; 4 Fyndhorn Elves; 4 Gorilla Chieftain; 3 Gorilla Berserkers; 3 Elvish Ranger; 3 Deadly Insect; 2 Elvish Spirit Guide; 2 Yavimaya Ants; 2 Yavimaya Ancients; 1 Gargantuan Gorilla; 1 Kaysa; 2 Elvish Bard; 2 Whip Vine; 3 Gift of the Woods; 1 Bounty of the Hunt; 2 Giant Growth; 1 Nature's Wrath; 1 Hail Storm"),
 'heroesandghouls': L("12 Plains; 11 Swamp; 3 Royal Herbalist; 3 Wild Aesthir; 3 Kjeldoran Escort; 2 Kjeldoran Home Guard; 2 Carrier Pigeons; 1 Ivory Gargoyle; 1 Juniper Order Advocate; 3 Lim-Dûl's High Guard; 3 Balduvian Dead; 3 Insidious Bookworms; 2 Phantasmal Fiend; 1 Krovikan Horror; 3 Reprisal; 2 Swords to Plowshares; 1 Contagion; 1 Feast or Famine; 1 Kjeldoran Pride; 1 Noble Steeds; 1 Stench of Decay"),
 # --- Tower Leaders ---
 'leader_ice': L("6 Snow-Covered Forest; 6 Snow-Covered Mountain; 4 Karplusan Forest; 4 Highland Weald; 2 Mouth of Ronom; 4 Fyndhorn Elves; 4 Deadly Insect; 4 Giant Trap Door Spider; 3 Woolly Spider; 2 Orcish Cannoneers; 2 Storm Shaman; 2 Stalking Yeti; 1 Karplusan Giant; 4 Incinerate; 4 Skred; 3 Stormbind; 2 Lava Burst; 2 Pillage; 1 Jokulhaups"),
 'leader_mir': L("10 Island; 13 Mountain; 4 Man-o'-War; 4 Suq'Ata Lancer; 4 Frenetic Efreet; 3 Cloud Elemental; 3 Goblin Elite Infantry; 2 Bogardan Firefiend; 1 Maraxus of Keld; 4 Fireblast; 4 Incinerate; 4 Kaervek's Torch; 4 Memory Lapse"),
 'leader_tmp': L("16 Mountain; 4 Wasteland; 4 Jackal Pup; 4 Mogg Fanatic; 4 Canyon Wildcat; 4 Fireslinger; 4 Mogg Flunkies; 2 Mogg Raider; 2 Cinder Crawler; 2 Rathi Dragon; 4 Cursed Scroll; 4 Kindle; 4 Shock; 2 Sonic Burst"),
 'leader_mmq': L("23 Plains; 2 Rishadan Port; 4 Ramosian Sergeant; 4 Steadfast Guard; 3 Ramosian Lieutenant; 2 Defiant Vanguard; 2 Defiant Falcon; 3 Lin Sivvi, Defiant Hero; 1 Ramosian Sky Marshal; 1 Jhovall Queen; 2 Voice of Truth; 4 Chimeric Idol; 1 Mageta the Lion; 4 Parallax Wave; 2 Disenchant; 2 Seal of Cleansing"),
 'leader_inv': L("4 Coastal Tower; 9 Island; 10 Plains; 4 Galina's Knight; 4 Meddling Mage; 4 Stormscape Apprentice; 4 Voice of All; 3 Crimson Acolyte; 3 Spectral Lynx; 2 Enlistment Officer; 3 Absorb; 3 Exclude; 3 Fact or Fiction; 4 Repulse"),
 'leader_ody': L("12 Forest; 10 Island; 4 Wild Mongrel; 4 Basking Rootwalla; 4 Arrogant Wurm; 3 Aquamoeba; 3 Werebear; 2 Phantom Centaur; 2 Wonder; 4 Circular Logic; 4 Roar of the Wurm; 2 Grizzly Fate; 2 Careful Study; 2 Squirrel Nest; 2 Upheaval"),
 'leader_ons': L("17 Mountain; 4 Forgotten Cave; 3 Goblin Burrows; 4 Goblin Piledriver; 4 Goblin Sledder; 2 Skirk Prospector; 4 Gempalm Incinerator; 4 Sparksmith; 4 Goblin Warchief; 3 Siege-Gang Commander; 3 Clickslither; 2 Goblin Goon; 2 Rorix Bladewing; 4 Shock"),
 'leader_usg': L("18 Forest; 3 Treetop Village; 4 Pouncing Jaguar; 4 Wild Dogs; 4 Albino Troll; 2 Elvish Lyrist; 3 Titania's Chosen; 3 Rofellos, Llanowar Emissary; 3 Emperor Crocodile; 2 Deranged Hermit; 4 Rancor; 3 Hidden Stag; 3 Symbiosis; 2 Might of Oaks; 2 Blanchwood Armor"),
}
# Forge's lists of these three Odyssey decks come up short; checked against mtg.wtf (deck/ody/liftoff, one-two-punch, pressure-cooker)
FIXES = {'liftoff': {'Hallowed Healer': 2, "Kirtar's Desire": 3}, 'onetwopunch': {'Reckless Charge': 2}, 'pressurecooker': {'Firebolt': 2}}
if __name__ == '__main__':
    d = json.load(open(P, encoding='utf-8')); bad = 0
    for k, l in DECKS.items():
        n = sum(q for q, _ in l); miss = [x for _, x in l if x not in d['cards']]
        if n != 60 or miss: print(k, n, 'missing:', miss); bad += 1
        d['decks'][k] = l
    for k, fx in FIXES.items():
        for n, q in fx.items():
            row = next((r for r in d['decks'][k] if r[1] == n), None)
            if row: row[0] = q
            else: d['decks'][k].append([q, n])
        if sum(q for q, _ in d['decks'][k]) != 60: print(k, 'still not 60'); bad += 1
    if '--check' not in sys.argv and not bad: open(P, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    print('ok' if not bad else 'fix the lists above')
