const types=['Fire','Water','Grass','Thunder','Dark','Psychic','Steel','Incolor','Dragon','Fight'];
const pokemon={
 eevee:{"name":"Eevee","number":133,"type":"Incolor","hp":54,"ability":"Tag Team","description":"Restore 2 HP after each victory.","signature":"quickAttack"},
 machop:{"name":"Machop","number":66,"type":"Fight","hp":54,"ability":"Tag Team","description":"Restore 2 HP after each victory.","signature":"karateChop"},
 dratini:{"name":"Dratini","number":147,"type":"Dragon","hp":54,"ability":"Tag Team","description":"Restore 2 HP after each victory.","signature":"dragonRush"},
 aron:{"name":"Aron","number":304,"type":"Steel","hp":54,"ability":"Tag Team","description":"Restore 2 HP after each victory.","signature":"ironDefense"},
 abra:{"name":"Abra","number":63,"type":"Psychic","hp":54,"ability":"Tag Team","description":"Restore 2 HP after each victory.","signature":"focusMind"},
 poochyena:{"name":"Poochyena","number":261,"type":"Dark","hp":54,"ability":"Tag Team","description":"Restore 2 HP after each victory.","signature":"snarl"},
 growlithe:{name:'Growlithe',number:58,type:'Fire',hp:68,ability:'Warm heart',description:'Your first attack each turn restores 2 HP.',signature:'flameWheel'},
 pikachu:{name:'Pikachu',number:25,type:'Thunder',hp:48,ability:'Static charge',description:'Your first attack each turn deals 2 extra damage.',signature:'thunderShock'},
 bulbasaur:{name:'Bulbasaur',number:1,type:'Grass',hp:58,ability:'Overgrow',description:'Heal 2 HP after each victory.',signature:'vineWhip'},
 squirtle:{name:'Squirtle',number:7,type:'Water',hp:62,ability:'Shell armor',description:'Start each turn with 2 Damage Reduction.',signature:'waterPulse'}
};
const cardCatalog={
 quickAttack:{"name":"Quick Attack","type":"Incolor","kind":"Signature","owner":"eevee","cost":1,"damage":5,"draw":1,"text":"Deal 5 damage and draw 1 card."},
 quickAttackDraft:{"name":"Quick Attack Drill","type":"Incolor","kind":"Attack","cost":2,"damage":5,"draw":1,"text":"Deal 5 damage and draw 1 card."},
 karateChop:{"name":"Karate Chop","type":"Fight","kind":"Signature","owner":"machop","cost":1,"damage":8,"strength":1,"text":"Deal 8 damage and gain 1 Strength."},
 karateChopDraft:{"name":"Karate Chop Drill","type":"Fight","kind":"Attack","cost":2,"damage":8,"strength":1,"text":"Deal 8 damage and gain 1 Strength."},
 dragonRush:{"name":"Dragon Rush","type":"Dragon","kind":"Signature","owner":"dratini","cost":1,"damage":10,"strength":1,"text":"Deal 10 damage and gain 1 Strength."},
 dragonRushDraft:{"name":"Dragon Rush Drill","type":"Dragon","kind":"Attack","cost":2,"damage":10,"strength":1,"text":"Deal 10 damage and gain 1 Strength."},
 ironDefense:{"name":"Iron Defense","type":"Steel","kind":"Signature","owner":"aron","cost":1,"reduction":5,"text":"Gain 5 Damage Reduction this turn."},
 ironDefenseDraft:{"name":"Iron Defense Drill","type":"Steel","kind":"Skill","cost":2,"reduction":5,"text":"Gain 5 Damage Reduction this turn."},
 focusMind:{"name":"Focus Mind","type":"Psychic","kind":"Signature","owner":"abra","cost":1,"draw":2,"dodge":1,"exhaust":true,"text":"Draw 2 cards and gain 1 Dodge. Exhaust."},
 focusMindDraft:{"name":"Focus Mind Drill","type":"Psychic","kind":"Skill","cost":2,"draw":2,"dodge":1,"exhaust":true,"text":"Draw 2 cards and gain 1 Dodge. Exhaust."},
 snarl:{"name":"Snarl","type":"Dark","kind":"Signature","owner":"poochyena","cost":1,"damage":5,"weak":2,"text":"Deal 5 damage and apply 2 Weak."},
 snarlDraft:{"name":"Snarl Drill","type":"Dark","kind":"Attack","cost":2,"damage":5,"weak":2,"text":"Deal 5 damage and apply 2 Weak."},
 tackle:{name:'Tackle',type:'Incolor',kind:'Attack',cost:1,damage:6,text:'Deal 6 damage.'},
 leer:{name:'Leer',type:'Incolor',kind:'Skill',cost:1,weak:2,text:'Apply 2 Weak. Enemy attacks deal 25% less damage.'},
 sidestep:{name:'Sidestep',type:'Incolor',kind:'Skill',cost:1,dodge:1,exhaust:true,text:'Gain 1 Dodge: negate the next attack hit. Exhaust.'},
 brace:{name:'Brace',type:'Incolor',kind:'Skill',cost:1,reduction:3,text:'Gain 3 Damage Reduction until your next turn.'},
 ember:{name:'Ember',type:'Fire',kind:'Attack',cost:1,damage:5,burn:2,text:'Deal 5 damage. Apply 2 Burn.'},
 flameWheel:{name:'Flame Wheel',type:'Fire',kind:'Signature',owner:'growlithe',cost:2,damage:13,burn:3,text:'Deal 13 damage. Apply 3 Burn.'},
 howl:{name:'Howl',type:'Fire',kind:'Skill',cost:1,strength:2,exhaust:true,text:'Gain 2 Strength. Exhaust.'},
 fireFang:{name:'Fire Fang',type:'Fire',kind:'Attack',cost:1,damage:9,weak:1,text:'Deal 9 damage. Apply 1 Weak.'},
 blaze:{name:'Blazing Spirit',type:'Fire',kind:'Skill',cost:0,energy:1,burnSelf:2,exhaust:true,text:'Gain 1 Energy. Take 2 Burn. Exhaust.'},
 thunderShock:{name:'Thunder Shock',type:'Thunder',kind:'Signature',owner:'pikachu',cost:1,damage:9,weak:1,text:'Deal 9 damage. Apply 1 Weak.'},
 spark:{name:'Spark',type:'Thunder',kind:'Attack',cost:1,damage:8,draw:1,text:'Deal 8 damage. Draw 1 card.'},
 vineWhip:{name:'Vine Whip',type:'Grass',kind:'Signature',owner:'bulbasaur',cost:1,damage:8,heal:2,text:'Deal 8 damage. Restore 2 HP.'},
 synthesis:{name:'Synthesis',type:'Grass',kind:'Skill',cost:1,heal:6,exhaust:true,text:'Restore 6 HP. Exhaust.'},
 waterPulse:{name:'Water Pulse',type:'Water',kind:'Signature',owner:'squirtle',cost:1,damage:7,weak:2,text:'Deal 7 damage. Apply 2 Weak.'},
 withdraw:{name:'Withdraw',type:'Water',kind:'Skill',cost:1,reduction:4,draw:1,text:'Gain 4 Damage Reduction until your next turn. Draw 1 card.'},
 research:{name:'Professor’s Notes',type:'Incolor',kind:'Supporter',cost:0,draw:2,exhaust:true,text:'Draw 2 cards. Exhaust.'},
 potion:{name:'Potion',type:'Incolor',kind:'Item',cost:1,heal:8,exhaust:true,text:'Restore 8 HP. Exhaust.'},
 campSupplies:{name:'Camp Supplies',type:'Incolor',kind:'Item',cost:1,healAll:4,exhaust:true,text:'Restore 4 HP to every living ally. Exhaust.'}
};
const cards=new Proxy(cardCatalog,{
  get(catalog,key){
    if(typeof key!=='string'||!/[~+]/.test(key))return Reflect.get(catalog,key);
    // "ember+" is the upgraded card and "ember~uid" belongs to one teammate.
    const [name,ownerId]=key.split('~'),upgraded=name.endsWith('+'),id=upgraded?name.slice(0,-1):name;
    if(!Object.hasOwn(catalog,id)||key.includes('~')&&!ownerId)return undefined;
    const card=upgraded?upgradedCard(catalog[id]):catalog[id];
    return card&&(ownerId?{...card,ownerId,bound:true}:card);
  }
});
const upgradedCards=new Map();
function upgradedCard(card){
  if(!['Attack','Skill','Signature','Alpha','Technique'].includes(card.kind)||card.capture||card.unplayable||card.raidOnly)return undefined;
  if(!upgradedCards.has(card)){
    const next={...card,name:card.name+'+',upgraded:true};
    const change=(key,amount,pattern)=>{
      const value=card[key]+amount;
      next[key]=value;
      next.text=next.text.replace(pattern,match=>match.replace(/\d+/,value));
    };
    if(card.damage){
      const amount=card.hits>2?1:card.hits||card.aoe?2:card.cost>1?4:card.cost?3:2;
      change('damage',amount,/Deal \d+/);
      next.text=next.text.replace(/(or |\()(\d+)(?= if (?:the (?:target|caster)|your starter))/g,(match,start,value)=>start+(Number(value)+amount));
    }else{
      const steps=[['weak',1,/[Aa]pply \d+ Weak/],['teamWeak',1,/[Aa]pply \d+ Weak/],['burn',1,/[Aa]pply \d+ Burn/],['reduction',2,/\d+ Damage Reduction/],
        ['heal',3,/\d+ HP/],['healAll',2,/\d+ HP/],['temp',1,/Gain \d+ Strength/],['teamStrength',1,/gain \d+ Strength/],
        ['strength',1,/Gain \d+ Strength/],['partnerStrength',1,/gains \d+ Strength/],['guardAll',1,/gain \d+ Damage/],['healWeakest',2,/\d+ HP/],['nextTurnStrength',1,/Gain \d+ Strength/]].filter(([key])=>card[key]>0).slice(0,2);
      for(const step of steps)change(...step);
      if(!steps.length){
        next.draw=(card.draw||0)+1;
        next.text=card.draw?card.text.replace(/[Dd]raw \d+ cards?/,match=>match.slice(0,5)+next.draw+' cards'):card.text+' Draw 1 card.';
      }
    }
    upgradedCards.set(card,next);
  }
  return upgradedCards.get(card);
}
// These move cards belong to one Pokémon, even when another ally shares its type.
const partnerMoves={
 growlithe:['ember','growlitheTackle','growlitheLeer','growlitheSidestep','growlitheBrace'],
 pikachu:['spark','pikachuTackle'],
 bulbasaur:['bulbasaurTackle','synthesis'],
 squirtle:['squirtleTackle','withdraw'],
 machop:['machopTackle','karateChopDraft'],
 eevee:['eeveeTackle','quickAttackDraft'],
 dratini:['dratiniTackle','dragonRushDraft'],
 aron:['aronTackle','ironDefenseDraft'],
 abra:['abraTackle','focusMindDraft'],
 poochyena:['poochyenaTackle','snarlDraft']
};
const linkedBasics={Tackle:'tackle',Leer:'leer',Sidestep:'sidestep',Brace:'brace'};
for(const [owner,moves] of Object.entries(partnerMoves)){
 for(const id of moves){
  const basic=Object.keys(linkedBasics).find(name=>id===owner+name);
  if(basic) cards[id]={...cards[linkedBasics[basic]]};
  cards[id].owner=owner;
  cards[id].name=cards[id].name.replace(/ Drill$/,'');
 }
 pokemon[owner].moves=moves;
}
// Keep the move IDs and effects stable for saved decks.
cards.growlitheTackle.name='Pounce';
cards.growlitheLeer.name='Warning Growl';
for(const id of ['howl','fireFang','blaze']) cards[id].owner='growlithe';
// Recruits bring two normal moves and one signature into the shared deck.
for(const [id,mon] of Object.entries(pokemon)){
 mon.deck=id==='growlithe'
  ? ['growlitheTackle','growlitheTackle','growlitheTackle','growlitheTackle','growlitheLeer','growlitheSidestep','growlitheBrace','ember','ember',mon.signature]
  : [...mon.moves,mon.signature];
}
// Keep existing signature IDs stable for saved runs, but distinguish the signature from each basic move.
for(const [id,name] of Object.entries({quickAttack:'Quickstep Finale',karateChop:'Mountain Breaker',dragonRush:'Comet Rush',ironDefense:'Iron Bastion',focusMind:'Astral Focus',snarl:'Midnight Howl'})){
 cards[id].name=name;
}
const enemies={
poochyena:{"name":"Poochyena","number":261,"type":"Dark","hp":30,"pattern":[{"kind":"attack","value":8},{"kind":"weak","value":1},{"kind":"attack","value":10}]},
abra:{"name":"Abra","number":63,"type":"Psychic","hp":30,"pattern":[{"kind":"attack","value":8},{"kind":"dodge","value":1},{"kind":"attack","value":10}]},
aron:{"name":"Aron","number":304,"type":"Steel","hp":30,"pattern":[{"kind":"attack","value":8},{"kind":"reduction","value":3},{"kind":"attack","value":10}]},
dratini:{"name":"Dratini","number":147,"type":"Dragon","hp":30,"pattern":[{"kind":"attack","value":8},{"kind":"buff","value":1},{"kind":"attack","value":10}]},
machop:{"name":"Machop","number":66,"type":"Fight","hp":30,"pattern":[{"kind":"attack","value":8},{"kind":"buff","value":1},{"kind":"attack","value":10}]},
eevee:{"name":"Eevee","number":133,"type":"Incolor","hp":30,"pattern":[{"kind":"attack","value":8},{"kind":"buff","value":1},{"kind":"attack","value":10}]},
ponyta:{name:"Ponyta",number:77,type:"Fire",hp:34,pattern:[{kind:"burn",value:2},{kind:"attack",value:10}]},
psyduck:{name:"Psyduck",number:54,type:"Water",hp:33,pattern:[{kind:"attack",value:8},{kind:"heal",value:4}]},
oddish:{name:"Oddish",number:43,type:"Grass",hp:30,pattern:[{kind:"weak",value:1},{kind:"attack",value:9}]},
voltorb:{name:"Voltorb",number:100,type:"Thunder",hp:31,pattern:[{kind:"attack",value:9},{kind:"buff",value:2}]},

 rattata:{name:'Rattata',type:'Incolor',number:19,hp:29,pattern:[{kind:'attack',value:7},{kind:'dodge',value:1},{kind:'attack',value:10}]},
 zubat:{name:'Zubat',type:'Dark',number:41,hp:32,pattern:[{kind:'weak',value:2},{kind:'attack',value:8},{kind:'attack',value:11}]},
 sandshrew:{name:'Sandshrew',type:'Fight',number:27,hp:38,pattern:[{kind:'reduction',value:3},{kind:'attack',value:9},{kind:'buff',value:2}]},
 trainer:{name:'Ace Trainer · Kaia',type:'Steel',label:"Kaia’s Scyther",number:123,hp:70,pattern:[{kind:'attack',value:11},{kind:'buff',value:3},{kind:'attack',value:15},{kind:'reduction',value:4}]},
 boss:{name:'Champion · Sol',type:'Fire',label:"Sol’s Charizard",number:6,hp:125,pattern:[{kind:'attack',value:15},{kind:'weak',value:2},{kind:'attack',value:19},{kind:'buff',value:3}]}
};
for(const id of ['growlithe','pikachu','bulbasaur','squirtle']){
 const {name,number,type}=pokemon[id];
 enemies[id]={name,number,type,hp:32,pattern:[{kind:'attack',value:8},{kind:'attack',value:10}]};
}
for(const [id,mon] of Object.entries(pokemon)){
 const normal=mon.moves.filter(move=>cards[move].damage);
 let next=0;
 enemies[id].pattern=enemies[id].pattern.map(action=>action.kind==='attack'
  ? {...action,move:normal[next++%normal.length]} : action);
}
const floors=[['wild','wild'],['event','wild'],['rest','wild'],['wild','event'],['rest','wild'],['trainer'],['event','wild'],['rest','wild'],['wild','event'],['rest','wild'],['rest'],['boss']];
const acts=[
  {name:'The Wilds',first:1,last:13,elites:[4,9],shops:[5,10],events:[6,11],rest:12,bosses:['moltres','zapdos','articuno']},
  {name:'Deep Caverns',first:14,last:26,elites:[18,23],shops:[16,20],events:[17,22],rest:25,bosses:['regirock','regice','registeel']},
   {name:'Ancient Ruins',first:27,last:39,elites:[29,33,37],shops:[31,35],events:[30,34],rest:38,bosses:['cobalion','terrakion','virizion']},
   {name:'Distortion / Summit',first:40,last:50,elites:[43,47],shops:[45,48],events:[42,46],rest:49,bosses:['dialga','palkia','giratina']}
];
const legacyAct={name:'Ember Highlands',first:1,last:12};
const storyPremise='Professor Mira vanished while studying how Pokémon work together in the Takos region. Follow her field notes and bring her home.';
const expeditionStory=[
  {
    lead:'Follow Professor Mira’s trail into the forest.',
    clueTitle:'A mark on the ridge',
    clue:'Mira’s notebook lies beneath the Legendary Bird’s perch. Her last sketch shows two Pokémon taking turns to call. Their answering echo comes from a cavern far below.'
  },
  {
    lead:'Trace the answering call through the caverns.',
    clueTitle:'The answering echo',
    clue:'Two calls from different tunnels light up the same stone. Mira marked a matching pattern on her map of the ruins. The echo is pointing to a way through.'
  },
  {
    lead:'Find the carved waymark in the ruins.',
    clueTitle:'A voice through the stone',
     clue:'The guardian of the ruins lowers its blade. The waymark lights up and your radio crackles. “I’m alive,” says Mira. “I crossed while the gate was open. Bring your Pokémon. I need them to answer my signal.”'
  },
  {
    lead:'Cross the distortion and follow Mira’s radio signal.',
    clueTitle:'The way home',
    clue:'With the summit guardian down, your Pokémon answer Mira’s signal. A path holds steady long enough for her to cross. Back on solid ground, she asks you to sign the last page of her notebook.'
  }
];
const starterGiftNote='My Echo Receiver picked up a reply beyond the ridge. I’m heading into the Wilds to find out what answered. Take some of my spare gear if you’re coming after me. And mark your trail on the way.';
const expeditionCinematics={
  opening:{label:'Prologue',finish:'Choose a relic',shots:[
    {id:'lab',image:'mira-office.jpg',title:'The empty lab',
      text:'Professor Mira left before dawn. Her chair is empty, and her field journal is open beside the Echo Receiver.'},
    {id:'receiver',image:'mira-office.jpg',title:'Mira’s last recording',
      text:'“Two Pokémon took turns calling across the ridge. After the second call, something answered. I’m going to find out what it was.”'},
    {id:'trail',image:'the-wilds-clearing.jpg',title:'Into the Wilds',
      text:'A ranger marked the trail where Mira was last seen. Take one of her spare relics and follow it with your Pokémon.'}
  ]},
  caverns:{label:'Region 2 · Deep Caverns',finish:'Enter Deep Caverns',shots:[
    {id:'ridge',image:'the-wilds-clearing.jpg',title:'Mira’s notebook',
      text:'Under the Legendary Bird’s perch, you find a sketch of two calls separated by a pause. Mira underlined the pause three times.'},
    {id:'reply',image:'deep-caverns.jpg',title:'The reply from below',
      text:'Your partner calls into the quiet. A second note rises through the stone, right where Mira said the pause would end.'},
    {id:'descent',image:'deep-caverns.jpg',title:'Deep Caverns',
      text:'At the first cavern camp, you find Mira’s Portable PC and a note in her handwriting. “Keep your backup team here. There’s room for three.” You follow her chalk marks deeper into the caves.'}
  ]},
  ruins:{label:'Region 3 · Ancient Ruins',finish:'Enter Ancient Ruins',shots:[
    {id:'rubbing',image:'deep-caverns.jpg',title:'The waymark',
      text:'Your Pokémon answer the echo together. The stone lights up, tracing three lanes just like the rubbing tucked into Mira’s notebook.'},
    {id:'ward',image:'ancient-ruins.jpg',title:'The ward stones',
      text:'Beyond the arch, a golden light steps from the middle lane to the lower lane, then the upper lane. Mira left a note: “Stand in the light when the guardians strike.” The Portable PC flickers. Its diagnostic warns that stored Pokémon will lose 5% of their max HP each Marker.'}
  ]}
};
const researchCampNotes=[
  'The ranger kept a copy of Mira’s notes. She marked the places where calls from different Pokémon fell into a rhythm.',
  'A rubbing on the wall shows where Mira stopped to listen. She circled two spots where calls from separate tunnels met.',
  'Mira’s sketches line the shelter wall. Beside one gate she wrote, “Watch what happens when the second Pokémon moves.”',
  'Your radio catches Mira between bursts of static. “Take a breather. When you’re ready, I’ll call twice so you can follow.”'
];
const nodeMeta={wild:{name:'Wild encounter',icon:'◇'},rest:{name:'PokéCenter',icon:'✚'},event:{name:'Mystery event',icon:'?'},trainer:{name:'Ace trainer',icon:'♜'},boss:{name:'Champion',icon:'♛'}};


const wildRoster=[
 [
  "slugma",
  "Slugma",
  218,
  "Fire",
  42,
  [
   "Lava Plume",
   1,
   {
    "damage": 7,
    "burn": 1
   }
  ],
  [
   "Harden",
   1,
   {
    "reduction": 2
   }
  ],
  [
   "Magma Storm",
   2,
   {
    "damage": 11,
    "burn": 3
   }
  ]
 ],
 [
  "houndour",
  "Houndour",
  228,
  "Fire",
  48,
  [
   "Bite",
   1,
   {
    "damage": 8
   }
  ],
  [
   "Howl",
   1,
   {
    "temp": 2
   }
  ],
  [
   "Dark Flame",
   2,
   {
    "damage": 12,
    "burnWeak": 1
   }
  ]
 ],
 [
  "psyduck",
  "Psyduck",
  54,
  "Water",
  46,
  [
   "Water Pulse",
   1,
   {
    "damage": 7,
    "weak": 1
   }
  ],
  [
   "Disable",
   1,
   {
    "weak": 1,
    "draw": 1
   }
  ],
  [
   "Psychic Splash",
   2,
   {
    "damage": 10,
    "draw": 1,
    "energy": 1
   }
  ]
 ],
 [
  "shellos",
  "Shellos",
  422,
  "Water",
  54,
  [
   "Muddy Water",
   1,
   {
    "damage": 8,
    "weak": 1
   }
  ],
  [
   "Recover",
   1,
   {
    "heal": 7
   }
  ],
  [
   "Tidal Surge",
   2,
   {
    "damage": 9,
    "aoe": true,
    "heal": 4
   }
  ]
 ],
 [
  "oddish",
  "Oddish",
  43,
  "Grass",
  38,
  [
   "Absorb",
   1,
   {
    "damage": 6,
    "heal": 4
   }
  ],
  [
   "Sleep Powder",
   1,
   {
    "weak": 2
   }
  ],
  [
   "Mega Drain",
   2,
   {
    "damage": 10,
    "heal": 6
   }
  ]
 ],
 [
  "ferroseed",
  "Ferroseed",
  597,
  "Grass",
  50,
  [
   "Pin Missile",
   1,
   {
    "damage": 4,
    "hits": 2
   }
  ],
  [
   "Ingrain",
   1,
   {
    "heal": 5,
    "reduction": 1
   }
  ],
  [
   "Gyro Ball",
   2,
   {
    "damage": 13,
    "reduction": 2
   }
  ]
 ],
 [
  "voltorb",
  "Voltorb",
  100,
  "Thunder",
  36,
  [
   "Spark",
   1,
   {
    "damage": 7,
    "draw": 1
   }
  ],
  [
   "Charge",
   0,
   {
    "temp": 2
   }
  ],
  [
   "Discharge",
   2,
   {
    "damage": 10,
    "aoe": true
   }
  ]
 ],
 [
  "electrike",
  "Electrike",
  309,
  "Thunder",
  44,
  [
   "Quick Attack",
   1,
   {
    "damage": 5,
    "hits": 2
   }
  ],
  [
   "Thunder Wave",
   1,
   {
    "damage": 4,
    "weak": 1
   }
  ],
  [
   "Volt Tackle",
   2,
   {
    "damage": 15,
    "recoil": 3
   }
  ]
 ],
 [
  "abra",
  "Abra",
  63,
  "Psychic",
  34,
  [
   "Psybeam",
   1,
   {
    "damage": 8
   }
  ],
  [
   "Calm Mind",
   1,
   {
    "temp": 2,
    "draw": 1
   }
  ],
  [
   "Psyshock",
   2,
   {
    "damage": 12,
    "weak": 1
   }
  ]
 ],
 [
  "drowzee",
  "Drowzee",
  96,
  "Psychic",
  52,
  [
   "Confusion",
   1,
   {
    "damage": 7,
    "weak": 1
   }
  ],
  [
   "Hypnosis",
   1,
   {
    "weak": 2
   }
  ],
  [
   "Dream Eater",
   2,
   {
    "damage": 13,
    "heal": 6
   }
  ]
 ],
 [
  "machop",
  "Machop",
  66,
  "Fight",
  50,
  [
   "Karate Chop",
   1,
   {
    "damage": 9
   }
  ],
  [
   "Bulk Up",
   1,
   {
    "temp": 2,
    "reduction": 1
   }
  ],
  [
   "Cross Chop",
   2,
   {
    "damage": 15
   }
  ]
 ],
 [
  "makuhita",
  "Makuhita",
  296,
  "Fight",
  62,
  [
   "Arm Thrust",
   1,
   {
    "damage": 4,
    "hits": 2
   }
  ],
  [
   "Focus Energy",
   1,
   {
    "temp": 3
   }
  ],
  [
   "Close Combat",
   2,
   {
    "damage": 16,
    "selfWeak": 1
   }
  ]
 ],
 [
  "aron",
  "Aron",
  304,
  "Steel",
  48,
  [
   "Metal Claw",
   1,
   {
    "damage": 8
   }
  ],
  [
   "Iron Defense",
   1,
   {
    "reduction": 3
   }
  ],
  [
   "Iron Tail",
   2,
   {
    "damage": 13,
    "reduction": 2
   }
  ]
 ],
 [
  "klink",
  "Klink",
  599,
  "Steel",
  44,
  [
   "Gear Grind",
   1,
   {
    "damage": 5,
    "hits": 2
   }
  ],
  [
   "Shift Gear",
   1,
   {
    "temp": 2,
    "draw": 1
   }
  ],
  [
   "Gear Up",
   2,
   {
    "damage": 10,
    "teamStrength": 1
   }
  ]
 ],
 [
  "poochyena",
  "Poochyena",
  261,
  "Dark",
  40,
  [
   "Snarl",
   1,
   {
    "damage": 7,
    "weak": 1
   }
  ],
  [
   "Assurance",
   1,
   {
    "damage": 8,
    "bonus": 4
   }
  ],
  [
   "Crunch",
   2,
   {
    "damage": 13,
    "weak": 1
   }
  ]
 ],
 [
  "sableye",
  "Sableye",
  302,
  "Dark",
  46,
  [
   "Shadow Sneak",
   1,
   {
    "damage": 8
   }
  ],
  [
   "Taunt",
   1,
   {
    "weak": 2
   }
  ],
  [
   "Foul Play",
   2,
   {
    "damage": 14
   }
  ]
 ],
 [
  "bagon",
  "Bagon",
  371,
  "Dragon",
  55,
  [
   "Headbutt",
   1,
   {
    "damage": 9
   }
  ],
  [
   "Dragon Dance",
   1,
   {
    "temp": 2,
    "draw": 1
   }
  ],
  [
   "Dragon Claw",
   2,
   {
    "damage": 14
   }
  ]
 ],
 [
  "gible",
  "Gible",
  443,
  "Dragon",
  58,
  [
   "Sand Tomb",
   1,
   {
    "damage": 7,
    "weak": 1
   }
  ],
  [
   "Dragon Breath",
   1,
   {
    "damage": 8,
    "burn": 1
   }
  ],
  [
   "Dragon Rush",
   2,
   {
    "damage": 15,
    "weak": 1
   }
  ]
 ],
 [
  "rattata",
  "Rattata",
  19,
  "Incolor",
  35,
  [
   "Quick Attack",
   1,
   {
    "damage": 6
   }
  ],
  [
   "Tail Whip",
   1,
   {
    "weak": 1
   }
  ],
  [
   "Super Fang",
   2,
   {
    "damage": 12
   }
  ]
 ],
 [
  "snorlax",
  "Snorlax",
  143,
  "Incolor",
  95,
  [
   "Body Slam",
   2,
   {
    "damage": 13
   }
  ],
  [
   "Rest",
   1,
   {
    "heal": 12
   }
  ],
  [
   "Giga Impact",
   2,
   {
    "damage": 18
   }
  ]
 ]
];

// TCG-inspired defaults in the game's ten-type system, with species overrides.
const typeMatchups={
  Fire:['Water'], Water:['Thunder'], Grass:['Fire'], Thunder:['Fight'],
  Dark:['Grass'], Psychic:['Dark','Fight'], Steel:['Fire','Grass'],
  Incolor:['Fight'], Dragon:['Dragon'], Fight:['Psychic']
};
const speciesMatchups={
  poochyena:['Fight','Psychic'], ferroseed:['Fire','Grass'],
  sandshrew:['Grass','Thunder'], zubat:['Thunder','Fight'], zorua:['Fight','Psychic'], trapinch:['Grass',null],
  aggron:['Fire','Grass'], metang:['Fight','Psychic'], metagross:['Fight','Psychic'],
  empoleon:['Thunder','Fire'], flygon:['Grass',null], phantump:['Fire','Fight'],
  gallade:['Psychic',null], hydreigon:['Fight','Psychic']
};

const playableStarterIds=['growlithe','joltik','piplup','zorua','trapinch','varoom','phantump','ralts'];
const pokeBallRules='Wild Pokémon have a 50% catch chance at 50% HP or less and a 75% chance below 25% HP. Alphas have a 50% catch chance at 25% HP or less, or at 50% HP or less in Deep Caverns Alpha and Ruins Guardian encounters. A catch exhausts this copy for the battle. On failure, this copy is lost for the rest of the run.';
cards.pokeBall={name:'Poké Ball',type:'Incolor',kind:'Item',cost:1,capture:true,exhaust:true,text:'Try to catch a weakened Pokémon. Lose this copy for the run if it escapes. Exhaust on catch.'};
cards.superPotion={name:'Super Potion',type:'Incolor',kind:'Item',cost:1,heal:16,exhaust:true,shopOnly:true,text:'Restore 16 HP to an ally. Exhaust for this battle.'};
cards.smokeBall={name:'Smoke Ball',type:'Incolor',kind:'Item',cost:1,dodge:2,exhaust:true,shopOnly:true,text:'Give an ally 2 Dodge. Each Dodge negates one incoming attack hit. Exhaust for this battle.'};
cards.xAttack={name:'X Attack',type:'Incolor',kind:'Item',cost:0,teamStrength:1,exhaust:true,shopOnly:true,text:'All living allies gain 1 Strength for this turn. Exhaust for this battle.'};
cards.pokeDoll={name:'Poké Doll',type:'Incolor',kind:'Item',cost:1,weak:2,allLanes:true,exhaust:true,shopOnly:true,text:'Apply 2 Weak to an enemy in any lane. Exhaust.'};
cards.xDefense={name:'X Defense',type:'Incolor',kind:'Item',cost:0,reduction:4,exhaust:true,shopOnly:true,text:'Give an ally 4 Damage Reduction until your next turn. Exhaust.'};
cards.direHit={name:'Dire Hit',type:'Incolor',kind:'Item',cost:1,strength:2,exhaust:true,shopOnly:true,text:'Give an ally 2 Strength for this battle. Exhaust.'};
cards.ether={name:'Ether',type:'Incolor',kind:'Item',cost:0,energy:1,draw:1,exhaust:true,shopOnly:true,text:'Gain 1 Energy and draw 1 card. Exhaust.'};
nodeMeta.mart={name:'Poké Mart',icon:'🛒'};
nodeMeta.trainer.name='Wild Alpha';
nodeMeta.boss.name='Summit Alpha';
const alphaCards={
  Fire:'alphaFire',Water:'alphaWater',Grass:'alphaGrass',Thunder:'alphaThunder',
  Psychic:'alphaPsychic',Fight:'alphaFight',Steel:'alphaSteel',Dark:'alphaDark',
  Dragon:'alphaDragon',Incolor:'alphaIncolor'
};
for(const [type,name,effect,text] of [
  ['Fire','Alpha Fire · Wildfire',{damage:12,burn:3},'Deal 12 damage. Apply 3 Burn.'],
  ['Water','Alpha Water · Riptide',{damage:12,weak:2},'Deal 12 damage. Apply 2 Weak.'],
  ['Grass','Alpha Grass · Life Bloom',{damage:10,heal:8},'Deal 10 damage. Heal the caster for 8 HP.'],
  ['Thunder','Alpha Thunder · Stormbolt',{damage:16},'Deal 16 damage.'],
  ['Psychic','Alpha Psychic · Mind Crush',{damage:10,weak:3},'Deal 10 damage. Apply 3 Weak.'],
  ['Fight','Alpha Fight · Breakthrough',{damage:13,temp:2},'Deal 13 damage. Gain 2 temporary Strength.'],
  ['Steel','Alpha Steel · Iron Wall',{damage:10,reduction:5},'Deal 10 damage. Gain 5 Damage Reduction.'],
  ['Dark','Alpha Dark · Pursuit',{damage:12,bonus:6},'Deal 12 damage, or 18 if the target has Burn or Weak.'],
  ['Dragon','Alpha Dragon · Dragonfall',{damage:18},'Deal 18 damage.'],
  ['Incolor','Alpha Incolor · Second Wind',{damage:12,heal:5},'Deal 12 damage. Heal the caster for 5 HP.']
]){
  cards[alphaCards[type]]={name,type,kind:'Alpha',cost:2,alphaOnly:true,rosterMove:true,...effect,text};
}
const sameMove=(id,name)=>wildRoster.find(([species])=>species===id).slice(5).find(([move])=>move===name);
const wildsAdditions=[
  ['starly','Starly',396,'Incolor',40,'Thunder',null,
    ['Wing Attack',1,{damage:7,allLanes:true}],['Growl',1,{weak:1}],['Tailwind Rally',1,{teamStrength:1,draw:1}]],
  ['mareep','Mareep',179,'Thunder',46,'Fight',null,
    ['Thunder Shock',1,{damage:7}],['Cotton Guard',1,{reduction:3}],['Static Screen',1,{reduction:5,draw:1}]],
  ['mienfoo','Mienfoo',619,'Fight',50,'Psychic',null,
    ['Drain Punch',1,{damage:7,heal:3}],['Detect',1,{dodge:1,exhaust:true}],['Quick Pivot',1,{damage:8,centerSwap:true}]]
];
const cavernRoster=[
  ['whismur','Whismur',293,'Incolor',52,'Fight',null,
    ['Echoed Voice',1,{damage:7,draw:1}],['Astonish',1,{type:'Psychic',weak:2}],['Sound Check',1,{aoe:true,weak:1,draw:1}]],
  ['ponyta','Ponyta',77,'Fire',52,'Water',null,
    ['Ember Dash',1,{damage:7,burn:1}],['Agility',1,{dodge:1,exhaust:true}],['Blazing Pivot',1,{damage:8,burn:1,centerSwap:true}]],
  ['shroomish','Shroomish',285,'Grass',50,'Fire','Water',
    ['Absorb',1,{damage:6,heal:3}],['Headbutt',1,{damage:8,weak:1}],['Seed Bomb',2,{damage:14,weak:1}]],
  ['numel','Numel',322,'Fire',56,'Water','Grass',
    ['Magnitude',1,{damage:6,aoe:true,allLanes:true}],['Amnesia',1,{reduction:3}],['Lava Surge',2,{damage:13,burn:2}]],
  ['wooper','Wooper',194,'Water',52,'Grass','Fire',
    ['Mud Shot',1,{damage:7,weak:1}],['Yawn',1,{weak:2}],['Mud Bomb',2,{damage:12,weak:2}]],
  ['foongus','Foongus',590,'Grass',50,'Fire','Water',
    ['Giga Drain',1,{damage:7,heal:4}],['Stun Spore',1,{weak:2}],['Spore Cloud',2,{aoe:true,allLanes:true,weak:2,healAll:4}]],
  ['chinchou','Chinchou',170,'Thunder',54,'Grass','Water',
    sameMove('voltorb','Spark'),['Confuse Ray',1,{weak:1,draw:1}],['Signal Flash',2,{damage:11,draw:1,energy:1}]],
  ['bronzor','Bronzor',436,'Psychic',52,'Dark','Steel',
    sameMove('drowzee','Confusion'),sameMove('aron','Iron Defense'),['Extrasensory',2,{damage:12,reduction:2}]],
  ['riolu','Riolu',447,'Fight',48,'Psychic','Dark',
    ['Force Palm',1,{damage:6,hits:2}],['Quick Guard',1,{dodge:1,exhaust:true}],['Vacuum Wave',1,{damage:9,draw:1}]],
  ['mawile','Mawile',303,'Steel',66,'Fire','Dragon',
    sameMove('houndour','Bite'),['Fake Tears',1,{weak:2}],['Play Rough',2,{damage:15,weak:1}]],
  ['zubat','Zubat',41,'Dark',44,'Thunder','Grass',
    ['Wing Attack',1,{damage:7}],['Supersonic',1,{weak:1,dodge:1,exhaust:true}],['Leech Life',1,{damage:7,heal:4}]],
  ['deino','Deino',633,'Dragon',56,'Dragon','Fire',
    ['Dragon Rage',1,{damage:9}],sameMove('makuhita','Focus Energy'),sameMove('poochyena','Crunch')],
  ['teddiursa','Teddiursa',216,'Incolor',52,'Fight',null,
    ['Slash',1,{damage:8}],['Sweet Scent',1,{weak:1,aoe:true,allLanes:true}],['Fury Swipes',1,{damage:4,hits:3}]]
];
const cavernBaseIds=new Set(cavernRoster.map(([id])=>id));
const ruinsRoster=[
  ['baltoy','Baltoy',343,'Psychic',58,'Dark','Fight',
    ['Psybeam',1,{damage:8,weak:1}],['Rapid Spin',1,{type:'Incolor',damage:6,draw:1}],['Relic Pulse',2,{damage:11,weak:2}]],
  ['beldum','Beldum',374,'Steel',62,'Fight','Psychic',
    ['Take Down',1,{damage:10,recoil:2}],['Magnetic Guard',1,{reduction:4,draw:1}],['Magnetic Crash',2,{damage:14,reduction:2}]]
];
const ruinsBaseIds=new Set(ruinsRoster.map(([id])=>id));
const detailedWildIds=new Set([...wildsAdditions,...cavernRoster,...ruinsRoster].map(([id])=>id));
for(const [id,name,number,type,hp,weakness,resistance,...moves] of [...wildsAdditions,...cavernRoster,...ruinsRoster]){
  speciesMatchups[id]=[weakness,resistance];
  wildRoster.push([id,name,number,type,hp,...moves]);
}

const starterIds=[...playableStarterIds,...wildRoster.map(([id])=>id)];
for(const [id,name,number,type,hp,...moves] of wildRoster){
 const regional=detailedWildIds.has(id);
 const deck=moves.map(([name,cost,m],i)=>{
  const cardId=id+'Move'+i;
  const text=[
   m.damage&&('Deal '+m.damage+' damage'+(m.hits?' twice':'')+(m.aoe?' to all enemies':'')+(m.bonus?' ('+(m.damage+m.bonus)+' if the target has Burn or Weak)':'')),
   m.burn&&('Apply '+m.burn+' Burn'),m.weak&&('Apply '+m.weak+' Weak'),m.burnWeak&&'Apply 1 Weak if the target has Burn',
   m.heal&&('Heal '+m.heal+' HP'),m.reduction&&('Gain '+m.reduction+' Damage Reduction this turn'),
   m.temp&&('Gain '+m.temp+' Strength this turn'),m.teamStrength&&'All living allies gain 1 Strength this turn',
   m.draw&&'Draw 1 card',m.energy&&'Gain 1 Energy',m.recoil&&('Take '+m.recoil+' recoil damage'),m.selfWeak&&'Take 1 Weak'
  ].filter(Boolean).join('. ')+'.';
  cards[cardId]={name,cost,type,owner:id,kind:i===2?'Signature':m.damage?'Attack':'Skill',...m,rosterMove:true,text:regional?evolvedMoveText(m):text};
  return cardId;
 });
 pokemon[id]={name,number,type,hp,deck,moves:deck.slice(0,2),signature:deck[2],ability:'',description:''};
 enemies[id]={name,number,type,hp,capturable:true,pattern:(regional?deck:deck.slice(0,2)).map(move=>({kind:'move',move}))};
}

pokemon.growlithe.starterTemplate=['pokeBall','flameWheel','ember','ember','growlitheTackle','growlitheTackle','growlitheLeer','growlitheBrace','fireFang','howl'];

const joltikMoves=['joltikSpark','joltikCharge','joltikThunderFang','joltikPinMissile','joltikStringShot','joltikAgility','joltikChargeBeam','joltikElectroBall'];
pokemon.joltik={
  name:'Joltik',number:595,type:'Thunder',hp:48,ability:'Compound Eyes',abilityType:'Grass',
  description:'Your first attack each turn deals 2 extra damage per hit and ignores target Damage Reduction.',
  moves:joltikMoves,signature:'electroWeb',deck:[...joltikMoves,'electroWeb'],
  starterTemplate:['pokeBall','electroWeb','joltikSpark','joltikSpark','joltikCharge','joltikThunderFang','joltikPinMissile','joltikStringShot','joltikAgility','joltikStringShot']
};
const joltikCard={type:'Thunder',owner:'joltik',rosterMove:true};
Object.assign(cards,{
  joltikSpark:{...joltikCard,name:'Spark',kind:'Attack',cost:1,damage:7,draw:1,text:'Deal 7 damage and draw 1 card.'},
  joltikCharge:{...joltikCard,name:'Charge',kind:'Skill',cost:0,temp:2,text:'Gain 2 Strength this turn.'},
  joltikThunderFang:{...joltikCard,name:'Thunder Fang',kind:'Attack',cost:1,damage:8,weak:1,text:'Deal 8 damage and apply 1 Weak.'},
  joltikPinMissile:{...joltikCard,type:'Grass',name:'Pin Missile',kind:'Attack',cost:1,damage:3,hits:2,text:'Deal 3 damage twice.'},
  joltikStringShot:{...joltikCard,type:'Grass',name:'String Shot',kind:'Skill',cost:1,weak:2,text:'Apply 2 Weak to the target.'},
  joltikAgility:{...joltikCard,name:'Agility',kind:'Skill',cost:0,dodge:1,exhaust:true,text:'Gain 1 Dodge to negate the next attack hit. Exhaust.'},
  joltikChargeBeam:{...joltikCard,name:'Charge Beam',kind:'Attack',cost:1,damage:6,temp:2,draftPts:2,maxCopies:1,text:'Deal 6 damage. Gain 2 Strength this turn.'},
  joltikElectroBall:{...joltikCard,name:'Electro Ball',kind:'Attack',cost:2,damage:13,draw:1,draftPts:2,maxCopies:1,text:'Deal 13 damage. Draw 1 card.'},
  electroWeb:{...joltikCard,name:'Electro Web',kind:'Signature',cost:1,damage:6,weak:1,aoe:true,allLanes:true,draftPts:2,maxCopies:1,
    text:'Deal 6 damage to all enemies and apply 1 Weak to each survivor. Reaches all lanes.'}
});

const piplupMoves=['piplupPeck','piplupWaterGun','piplupGuard','piplupAquaRing','piplupIcyWind','piplupProtect','piplupWhirlpool','piplupAquaJet'];
pokemon.piplup={
  name:'Piplup',number:393,type:'Water',hp:60,ability:'Defiant Pride',
  description:'Draw 1 card when this Pokémon applies Weak to an enemy or a living ally receives Weak. Once per turn while this Pokémon is alive.',
  moves:piplupMoves,signature:'bubbleBeam',deck:[...piplupMoves,'bubbleBeam'],
  starterTemplate:['pokeBall','bubbleBeam','piplupPeck','piplupWaterGun','piplupWaterGun','piplupGuard','piplupAquaRing','piplupIcyWind','piplupWhirlpool','piplupIcyWind']
};
const piplupCard={type:'Water',owner:'piplup',rosterMove:true};
Object.assign(cards,{
  piplupPeck:{...piplupCard,name:'Peck',type:'Incolor',kind:'Attack',cost:1,damage:6,text:'Deal 6 damage.'},
  piplupWaterGun:{...piplupCard,name:'Water Gun',kind:'Attack',cost:1,damage:8,text:'Deal 8 damage.'},
  piplupGuard:{...piplupCard,name:'Guard',kind:'Skill',cost:1,reduction:3,text:'Gain 3 Damage Reduction until your next turn.'},
  piplupAquaRing:{...piplupCard,name:'Aqua Ring',kind:'Skill',cost:1,heal:6,text:'Restore 6 HP to yourself.'},
  piplupIcyWind:{...piplupCard,name:'Icy Wind',kind:'Attack',cost:1,damage:5,weak:1,text:'Deal 5 damage. Apply 1 Weak.'},
  piplupProtect:{...piplupCard,name:'Protect',kind:'Skill',cost:1,dodge:1,reduction:2,exhaust:true,text:'Gain 1 Dodge. Gain 2 Damage Reduction until your next turn. Exhaust.'},
  piplupWhirlpool:{...piplupCard,name:'Whirlpool',kind:'Attack',cost:2,damage:6,weak:1,aoe:true,draftPts:2,maxCopies:1,text:'Deal 6 damage to enemies in reach. Apply 1 Weak to each survivor hit.'},
  piplupAquaJet:{...piplupCard,name:'Aqua Jet',kind:'Attack',cost:0,damage:5,exhaust:true,text:'Deal 5 damage. Exhaust.'},
  bubbleBeam:{...piplupCard,name:'Bubble Beam',kind:'Signature',cost:1,damage:8,weak:2,draftPts:2,maxCopies:1,
    text:'Deal 8 damage and apply 2 Weak to the target.'}
});

const zoruaMoves=['zoruaScratch','zoruaPursuit','zoruaFeintAttack','zoruaTaunt','zoruaDetect','zoruaHoneClaws','zoruaSnarl','zoruaLowSweep'];
pokemon.zorua={
  name:'Zorua',number:570,type:'Dark',hp:56,ability:'Illusion',
  description:'Start each battle with 1 Dodge.',
  moves:zoruaMoves,signature:'illusoryStrike',deck:[...zoruaMoves,'illusoryStrike'],
  starterTemplate:['pokeBall','illusoryStrike','zoruaScratch','zoruaScratch','zoruaPursuit','zoruaPursuit','zoruaFeintAttack','zoruaTaunt','zoruaDetect','zoruaHoneClaws']
};
const zoruaCard={type:'Dark',owner:'zorua',rosterMove:true};
Object.assign(cards,{
  zoruaScratch:{...zoruaCard,name:'Scratch',type:'Incolor',kind:'Attack',cost:1,damage:7,text:'Deal 7 damage.'},
  zoruaPursuit:{...zoruaCard,name:'Pursuit',kind:'Attack',cost:1,damage:9,text:'Deal 9 damage.'},
  zoruaFeintAttack:{...zoruaCard,name:'Feint Attack',kind:'Attack',cost:1,damage:8,ignoreDodge:true,text:'Deal 8 damage. Ignore Dodge.'},
  zoruaTaunt:{...zoruaCard,name:'Taunt',kind:'Skill',cost:1,weak:2,text:'Apply 2 Weak to the target.'},
  zoruaDetect:{...zoruaCard,name:'Detect',kind:'Skill',cost:1,dodge:1,exhaust:true,text:'Gain 1 Dodge. Exhaust.'},
  zoruaHoneClaws:{...zoruaCard,name:'Hone Claws',kind:'Skill',cost:0,temp:2,text:'Gain 2 Strength this turn.'},
  zoruaSnarl:{...zoruaCard,name:'Snarl',kind:'Attack',cost:2,damage:5,weak:1,aoe:true,text:'Deal 5 damage to enemies in reach and apply 1 Weak to each survivor.'},
  zoruaLowSweep:{...zoruaCard,name:'Low Sweep',type:'Fight',kind:'Attack',cost:1,damage:5,weak:1,text:'Deal 5 damage and apply 1 Weak.'},
  illusoryStrike:{...zoruaCard,name:'Illusory Strike',kind:'Signature',cost:1,damage:9,dodgeIfEmpty:true,text:'Deal 9 damage. If you have no Dodge, gain 1 Dodge.'}
});

// Older runs already started with Zoroark may still have its original cards in their decks.
for(const id of zoruaMoves){
  cards[id.replace(/^zorua/,'zoroark')]={...cards[id],owner:'zoroark',legacyStarterCard:true};
}
cards.nightDaze={...cards.illusoryStrike,owner:'zoroark',legacyStarterCard:true,name:'Night Daze',damage:8,
  text:'Deal 8 damage. If you have no Dodge, gain 1 Dodge.'};

const trapinchMoves=['trapinchSandTomb','trapinchBite','trapinchSandAttack','trapinchBurrow','trapinchDig',
  'trapinchMudSlap','trapinchBide','trapinchRockSlide'];
pokemon.trapinch={
  name:'Trapinch',number:328,type:'Fight',hp:56,ability:'Arena Trap',starterOnly:true,
  description:'Your attacks deal 2 extra damage per hit against enemies that already have Weak.',
  moves:trapinchMoves,signature:'pitfallSlam',deck:[...trapinchMoves,'pitfallSlam'],
  starterTemplate:['pokeBall','pitfallSlam','trapinchSandTomb','trapinchSandTomb','trapinchBite','trapinchBite',
    'trapinchSandAttack','trapinchBurrow','trapinchDig','trapinchMudSlap']
};
const trapinchCard={type:'Fight',owner:'trapinch',rosterMove:true,cost:1,draftPts:1,maxCopies:2};
Object.assign(cards,{
  trapinchSandTomb:{...trapinchCard,name:'Sand Tomb',kind:'Attack',damage:6,weak:1,text:'Deal 6 damage. Apply 1 Weak.'},
  trapinchBite:{...trapinchCard,name:'Bite',type:'Dark',kind:'Attack',damage:7,drawIfWeak:1,text:'Deal 7 damage. If the target already has Weak, draw 1 card.'},
  trapinchSandAttack:{...trapinchCard,name:'Sand Attack',kind:'Skill',weak:2,temp:1,text:'Apply 2 Weak to the target. Gain 1 Strength this turn.'},
  trapinchBurrow:{...trapinchCard,name:'Burrow',kind:'Skill',reduction:2,temp:1,text:'Gain 2 Damage Reduction until your next turn. Gain 1 Strength this turn.'},
  trapinchDig:{...trapinchCard,name:'Dig',kind:'Skill',dodge:1,nextTurnStrength:2,exhaust:true,draftPts:2,maxCopies:1,
    text:'Gain 1 Dodge. Gain 2 Strength at the start of your next turn. Exhaust.'},
  trapinchMudSlap:{...trapinchCard,name:'Mud-Slap',kind:'Attack',cost:0,damage:4,weak:1,exhaust:true,maxCopies:1,
    text:'Deal 4 damage. Apply 1 Weak. Exhaust.'},
  trapinchBide:{...trapinchCard,name:'Bide',type:'Incolor',kind:'Skill',reduction:3,draw:1,draftPts:2,maxCopies:1,
    text:'Gain 3 Damage Reduction until your next turn. Draw 1 card.'},
  trapinchRockSlide:{...trapinchCard,name:'Rock Slide',kind:'Attack',cost:2,damage:6,weak:1,aoe:true,draftPts:2,maxCopies:1,
    text:'Deal 6 damage to enemies in reach. Apply 1 Weak to each survivor hit.'},
  pitfallSlam:{...trapinchCard,name:'Pitfall Slam',kind:'Signature',cost:2,damage:14,weak:2,draftPts:2,maxCopies:1,
    text:'Deal 14 damage. Apply 2 Weak.'}
});

const varoomMoves=['varoomNitroCharge','varoomRevUp','varoomMetalClaw','varoomExhaustCloud',
  'varoomGearGrind','varoomMagnetRise','varoomSteelRoller','varoomFuelInjection'];
pokemon.varoom={
  name:'Varoom',number:965,type:'Steel',hp:70,ability:'Redline',abilityType:'Steel',starterOnly:true,
  description:'The first time each turn this Pokémon takes recoil damage from its own card, gain 1 Energy.',
  moves:varoomMoves,signature:'fullThrottle',deck:[...varoomMoves,'fullThrottle'],
  starterTemplate:['pokeBall','fullThrottle','varoomNitroCharge','varoomNitroCharge','varoomRevUp','varoomRevUp',
    'varoomMetalClaw','varoomExhaustCloud','varoomGearGrind','varoomMagnetRise']
};
const varoomCard={type:'Steel',owner:'varoom',rosterMove:true,cost:1,draftPts:1,maxCopies:2};
Object.assign(cards,{
  varoomNitroCharge:{...varoomCard,name:'Nitro Charge',kind:'Attack',damage:8,recoil:1,
    text:'Deal 8 damage. Take 1 recoil damage.'},
  varoomRevUp:{...varoomCard,name:'Rev Up',kind:'Skill',reduction:3,temp:1,
    text:'Gain 3 Damage Reduction until your next turn. Gain 1 Strength this turn.'},
  varoomMetalClaw:{...varoomCard,name:'Metal Claw',kind:'Attack',damage:7,reduction:2,
    text:'Deal 7 damage. Gain 2 Damage Reduction until your next turn.'},
  varoomExhaustCloud:{...varoomCard,name:'Exhaust Cloud',type:'Dark',kind:'Skill',weak:2,
    text:'Apply 2 Weak to the target.'},
  varoomGearGrind:{...varoomCard,name:'Gear Grind',kind:'Attack',damage:5,hits:2,
    text:'Deal 5 damage twice.'},
  varoomMagnetRise:{...varoomCard,name:'Magnet Rise',kind:'Skill',cost:0,dodge:1,exhaust:true,draftPts:2,maxCopies:1,
    text:'Gain 1 Dodge. Exhaust.'},
  varoomSteelRoller:{...varoomCard,name:'Steel Roller',kind:'Attack',cost:2,damage:11,weak:1,draftPts:2,maxCopies:1,
    text:'Deal 11 damage. Apply 1 Weak.'},
  varoomFuelInjection:{...varoomCard,name:'Fuel Injection',kind:'Skill',draw:2,exhaust:true,draftPts:2,maxCopies:1,
    text:'Draw 2 cards. Exhaust.'},
  fullThrottle:{...varoomCard,name:'Full Throttle',kind:'Signature',cost:2,damage:16,recoil:3,draftPts:2,maxCopies:1,
    text:'Deal 16 damage. Take 3 recoil damage.'}
});

const phantumpMoves=['phantumpBranchPoke','phantumpAstonish','phantumpForestsCurse','phantumpHornLeech',
  'phantumpGrowth','phantumpWillOWisp','phantumpHollowGuard','phantumpWoodHammer'];
pokemon.phantump={
  name:'Phantump',number:708,type:'Grass',hp:66,ability:'Haunting Echo',abilityType:'Grass',starterOnly:true,
  description:'Once per turn, when this Pokémon plays a Skill, return its most recently discarded Attack to your hand.',
  moves:phantumpMoves,signature:'phantumpShadowClaw',deck:[...phantumpMoves,'phantumpShadowClaw'],
  starterTemplate:['pokeBall','phantumpShadowClaw','phantumpBranchPoke','phantumpBranchPoke','phantumpForestsCurse',
    'phantumpForestsCurse','phantumpHornLeech','phantumpAstonish','phantumpGrowth','phantumpHollowGuard']
};
const phantumpCard={type:'Grass',owner:'phantump',rosterMove:true,cost:1,draftPts:1,maxCopies:2};
Object.assign(cards,{
  phantumpBranchPoke:{...phantumpCard,name:'Branch Poke',kind:'Attack',damage:8,text:'Deal 8 damage.'},
  phantumpAstonish:{...phantumpCard,name:'Astonish',type:'Dark',kind:'Attack',damage:7,weak:1,
    text:'Deal 7 damage. Apply 1 Weak.'},
  phantumpForestsCurse:{...phantumpCard,name:'Forest’s Curse',kind:'Skill',weak:2,text:'Apply 2 Weak to the target.'},
  phantumpHornLeech:{...phantumpCard,name:'Horn Leech',kind:'Attack',damage:8,heal:3,draftPts:2,maxCopies:1,
    text:'Deal 8 damage. Heal the caster for 3 HP.'},
  phantumpGrowth:{...phantumpCard,name:'Growth',kind:'Skill',temp:2,text:'Gain 2 Strength this turn.'},
  phantumpWillOWisp:{...phantumpCard,name:'Will-O-Wisp',type:'Fire',kind:'Skill',burn:2,text:'Apply 2 Burn to the target.'},
  phantumpHollowGuard:{...phantumpCard,name:'Hollow Guard',type:'Incolor',kind:'Skill',reduction:5,
    text:'Gain 5 Damage Reduction until your next turn.'},
  phantumpWoodHammer:{...phantumpCard,name:'Wood Hammer',kind:'Attack',cost:2,damage:14,recoil:2,draftPts:2,maxCopies:1,
    text:'Deal 14 damage. Take 2 recoil damage.'},
  phantumpShadowClaw:{...phantumpCard,name:'Shadow Claw',type:'Dark',kind:'Signature',damage:9,draftPts:2,maxCopies:1,
    text:'Deal 9 damage.'}
});

const raltsMoves=['raltsConfusion','raltsDisarmingVoice','raltsCalmMind','raltsLightScreen',
  'raltsStoredPower','raltsCharm','raltsShadowSneak','raltsPsyshock'];
pokemon.ralts={
  name:'Ralts',number:280,type:'Psychic',hp:54,ability:'Synchronize',abilityType:'Psychic',starterOnly:true,
  description:'Once per round, when an enemy applies Weak or Burn to this Pokémon, apply 1 stack of that status back to the enemy. The first time each turn it applies Weak or Burn itself, it gains 2 Damage Reduction.',
  moves:raltsMoves,signature:'raltsLifeDew',deck:[...raltsMoves,'raltsLifeDew'],
  starterTemplate:['pokeBall','raltsLifeDew','raltsConfusion','raltsConfusion','raltsDisarmingVoice',
    'raltsDisarmingVoice','raltsCalmMind','raltsLightScreen','raltsShadowSneak','raltsPsyshock']
};
const raltsCard={type:'Psychic',owner:'ralts',rosterMove:true,cost:1,draftPts:1,maxCopies:2};
Object.assign(cards,{
  raltsConfusion:{...raltsCard,name:'Confusion',kind:'Attack',damage:7,text:'Deal 7 damage.'},
  raltsDisarmingVoice:{...raltsCard,name:'Disarming Voice',kind:'Attack',damage:5,weak:1,
    text:'Deal 5 damage. Apply 1 Weak.'},
  raltsCalmMind:{...raltsCard,name:'Calm Mind',kind:'Skill',temp:2,text:'Gain 2 Strength this turn.'},
  raltsLightScreen:{...raltsCard,name:'Light Screen',kind:'Skill',reduction:4,
    text:'Gain 4 Damage Reduction until your next turn.'},
  raltsStoredPower:{...raltsCard,name:'Stored Power',kind:'Attack',cost:2,damage:13,draw:1,draftPts:2,maxCopies:1,
    text:'Deal 13 damage. Draw 1 card.'},
  raltsCharm:{...raltsCard,name:'Charm',kind:'Skill',weak:2,text:'Apply 2 Weak to the target.'},
  raltsShadowSneak:{...raltsCard,name:'Shadow Sneak',type:'Dark',kind:'Attack',damage:7,text:'Deal 7 damage.'},
  raltsPsyshock:{...raltsCard,name:'Psyshock',kind:'Attack',damage:8,pierce:true,draftPts:2,maxCopies:1,
    text:'Deal 8 damage ignoring Damage Reduction.'},
  raltsLifeDew:{...raltsCard,name:'Life Dew',kind:'Signature',heal:4,healLowestAlly:true,draftPts:2,maxCopies:1,
    text:'Heal the caster and the other living ally with the lowest HP percentage for 4 HP each.'}
});

const uniqueMoveArt={'Flame Wheel':'flameWheel','Electro Web':'electroWeb','Bubble Beam':'bubbleBeam','Pitfall Slam':'pitfallSlam','Full Throttle':'fullThrottle','Life Dew':'lifeDew','Guardian Flame':'guardianFlame','Wildfire':'wildfire','Howl':'howl'};
const moveArtGroups={
  beam:'Charge Beam|Dragon Breath|Dragon Pulse|Flash Cannon|Frost Breath|Hydro Cannon|Hydro Pump|Ice Beam|Incinerate|Lock-On Cannon|Mud Shot|Psybeam|Roar of Time|Signal Beam|Water Gun',
  book:'Professor’s Notes',
  boost:'Bulk Up|Dire Hit|Dragon Dance|Ether|Helping Hand|Wind-Up|X Attack',
  charge:'Alpha Thunder · Stormbolt|Charge|Charge Up|Discharge|Lightning Rod|Overload|Parabolic Charge|Power Relay|Spark|Thunder Shock|Thunder Shockwave|Thunder Wave|Thunderbolt|Volt Tackle|Wild Spark',
  claw:'Alpha Dark · Pursuit|Dragon Claw|Fury Swipes|Hone Claws|Metal Claw|Scratch|Shadow Claw|Shadow Sneak|Throat Chop',
  curse:'Rocket Trouble',
  dodge:'Agility|Detect|Endeavor|Mirror Step|Quick Attack|Quick Guard|Quick Pivot|Quickstep Finale|Sidestep|U-turn|Viridian Step',
  drill:'Drill Peck|Gyro Ball|Rapid Spin',
  ember:'Ember|Ember Dash|Ember Trail|Flashpoint|Sacred Ember|Sacred Fire',
  engine:'Burnout|Fuel Injection|Nitro Charge|Overdrive|Rev Up',
  eye:'Foresight',
  fang:'Bite|Bite Down|Crunch|Fire Fang|Hyper Fang|Inferno Crunch|Super Fang|Thunder Fang',
  flames:'Alpha Fire · Wildfire|Blazing Pivot|Blazing Spirit|Eruption|Flame Charge|Flare Blitz|Heat Wave|Inferno|Lava Plume|Lava Surge|Magma Storm|Sky Burn|Stoke Flames|Volcanic Eruption',
  flower:'Alpha Grass · Life Bloom|Petal Blizzard|Petal Dance|Quiver Dance|Sunny Bloom|Sweet Scent|Synthesis',
  gears:'Gear Grind|Gear Shift|Gear Up|Iron Head|Magnet Rise|Magnetic Crash|Magnetic Rally|Shift Gear|Spin Out|Steel Roller',
  glare:'Disable|Fake Tears|Leer|Mind Reader|Nasty Plot|Poké Doll|Taunt',
  heal:'Absorb|Aqua Ring|Camp Supplies|Giga Drain|Leech Life|Mega Drain|Pit Stop|Potion|Recover|Super Potion',
  ice:'Frost Pierce|Glacial Focus|Glacial Pulse|Ice Shard|Ice Wall|Icy Wind|Sheer Blizzard',
  leaves:'Growth|Ingrain|Leech Seed|Magical Leaf|Seed Bomb|Wood Hammer',
  link:'Mind Link',
  mask:'Borrowed Face',
  meteor:'Alpha Dragon · Dragonfall|Comet Rush|Draco Impact|Draco Meteor|Dragon Rage|Dragon Rush|Meteor Crush|Outrage',
  mind:'Alpha Psychic · Mind Crush|Calm Mind|Calm Waters|Confuse Ray|Confusion|Extrasensory|Extrasensory Wave|Focus Energy|Focus Mind|Mind Shatter|Psychic|Psyshock|Psystrike|Stored Power',
  mist:'Amnesia|Haze|Hypnosis|Mist Veil|Nightmare Mist|Yawn',
  moon:'Dream Eater|Lunar Blessing|Moonblast|Night Watch|Rest',
  needles:'Branch Poke|Horn Leech|Peck|Pin Missile',
  notes:'Soothing Song',
  orb:'Aura Sphere|Dark Pulse|Discharge Pulse|Electro Ball|Poké Ball|Relic Pulse|Shadow Pulse|Signal Flash',
  paw:'Pounce',
  punch:'Alpha Fight · Breakthrough|Arm Thrust|Brick Break|Bullet Punch|Close Combat|Drain Punch|Dynamic Punch|Force Palm|Four-Arm Barrage|Mach Punch|Meteor Mash|Mountain Breaker|Triple Barrage',
  quake:'Bulldoze|Bulldoze Trap|Burrow|Dig|Earth Power|Earthquake|Earthshatter|Fault Line|Faultbreaker|Magnitude|Mud Bomb|Mud-Slap|Sand Attack|Sinkhole',
  rift:'Dark Void|Enter the Rift|Gravity Field',
  roar:'Answering Roar|Boomburst|Disarming Voice|Echoed Voice|Growl|Hyper Voice|Midnight Howl|Roar|Snarl|Sonic Boom|Sound Check|Supersonic|Thunderous Roar|Uproar|Warning Growl',
  rocks:'Ancient Power|Power Gem|Rock Slide|Rock Tomb|Sand Tomb|Stone Edge|Stone Sweep|Stonebreaker',
  roots:'Grave Roots',
  screen:'Beacon Guard|Cotton Guard|Light Screen|Magnetic Guard|Mirror Shot|Static Screen|Time Guard|Wool Barrier',
  shield:'Ally Cover|Alpha Steel · Iron Wall|Bide|Brace|Guard|Harden|Hollow Guard|Iron Bastion|Iron Defense|Protect|Protect Shell|Shell Smash|Shelter|Withdraw|X Defense',
  slash:'Air Cutter|Air Slash|Assurance|Cross Chop|Cross Poison|Cross Venom|Dual Chop|Feint Attack|Illusory Strike|Karate Chop|Leaf Blade|Low Sweep|Night Daze|Night Slash|Psycho Cut|Psycut|Pursuit|Slash|Spacial Rend|Sucker Punch',
  smoke:'Exhaust Cloud|Smoke Ball|Smokescreen',
  spores:'Clear Smog|Rage Powder|Sleep Powder|Sludge Bomb|Soothing Spores|Spore Cloud|Spore Strike|Stun Spore',
  stars:'Astral Focus|Charm|Cosmic Power|Dazzling Gleam|Future Sight|Healing Wish|Play Rough|Wish',
  sword:'Counter Cut|Oathguard|Sacred Blade|Sacred Sword|Swords Dance',
  tackle:'Belly Drum Slam|Body Slam|Double Hit|Double Kick|Follow-Through|Giga Impact|Headbutt|Headlong Rush|Heavy Metal|Heavy Slam|High Jump Kick|Nightfall Strike|Stomp|Tackle|Take Down|Tempered Strike|Thrash|Torque Slam|Zen Headbutt',
  wave:'Alpha Water · Riptide|Aqua Jet|Brine|Hydro Volt|Maelstrom|Muddy Water|Psychic Splash|Riptide|Surf|Tidal Surge|Water Pulse|Whirlpool',
  web:'Nest Guard|Paralyzing Web|Sticky Web|String Shot|Thread Volley',
  wheel:'Fire Spin|Sunny Flare',
  whip:'Aqua Tail|Iron Tail|Power Whip|Tail Whip|Vine Whip',
  wind:'Aeroblast|Alpha Incolor · Second Wind|Gust Burst|Ominous Wind|Silver Gale|Tailwind|Tailwind Rally|Vacuum Wave|Whirlwind',
  wing:'Aerial Rally|Brave Rally|Rainbow Feather|Recover Wing|Steel Wing|Wing Attack',
  wisps:'Astonish|Dark Flame|Forest’s Curse|Foul Play|Nightmare|Phantom Grove|Shadow Force|Will-O-Wisp'
};
const moveArtByName=Object.fromEntries(Object.entries(moveArtGroups).flatMap(([motif,names])=>names.split('|').map(name=>[name,motif])));
// Each move has a drawing. Signatures have their own, and the rest share one by kind of move and type.
function cardArt(card){
  if(!card)return '';
  if(['Item'].includes(card.kind))return 'item';
  const name=card.name.replace(/\+$/,'').replace(/ II$/,'');
  if(uniqueMoveArt[name])return uniqueMoveArt[name];
  const motif=moveArtByName[name]??(card.damage?'tackle':card.heal?'heal':card.dodge?'dodge':card.reduction?'shield':'boost');
  return motif+'-'+card.type.toLowerCase();
}
const evolvedRoster=[
  ['kirlia','Kirlia',281,'ralts',68,'raltsLightScreen',
    ['Dazzling Gleam',1,{damage:8,weak:1}],['Healing Wish',1,{heal:5,healLowestAlly:true}]],
  ['trevenant','Trevenant',709,'phantump',94,'phantumpHornLeech',
    ['Shadow Claw',1,{type:'Dark',damage:13}],['Phantom Grove',1,{weak:2,aoe:true}]],
  ['revavroom','Revavroom',966,'varoom',94,'varoomNitroCharge',
    ['Torque Slam',1,{damage:11,reduction:2}],['Spin Out',2,{damage:19,weak:2,recoil:3}]],
  ['vibrava','Vibrava',329,'trapinch',76,'trapinchSandTomb',
    ['Dragon Pulse',1,{type:'Dragon',damage:10,pierce:true}],['Earth Power',2,{damage:14,teamWeak:2}]],
  ["zoroark","Zoroark",571,"zorua",86,"zoruaPursuit",["Night Slash",1,{"damage":13}],["Night Daze",1,{"damage":12,"dodgeIfEmpty":true}]],
  ["arcanine","Arcanine",59,"growlithe",98,"leer",["Flame Charge",1,{"damage":10,"temp":1}],["Flare Blitz",2,{"damage":22,"burn":3,"recoil":3}]],
  ["galvantula","Galvantula",596,"joltik",68,"joltikThunderFang",["Signal Beam",1,{"damage":9,"weak":1}],["Sticky Web",1,{"damage":7,"weak":2,"draw":1,"aoe":true,"allLanes":true}]],
  ["prinplup","Prinplup",394,"piplup",86,"piplupWaterGun",["Metal Claw",1,{"damage":8,"reduction":2}],["Brine",2,{"damage":11,"lowTargetBonus":6,"weak":2}]],
  ["magcargo","Magcargo",219,"slugma",62,0,["Shell Smash",1,{"temp":3,"loseReduction":1,"selfWeak":1}],["Eruption",2,{"damage":14,"aoe":true,"allLanes":true,"burn":2}]],
  ["houndoom","Houndoom",229,"houndour",68,1,["Fire Fang",1,{"damage":9,"burn":2}],["Inferno Crunch",2,{"damage":15,"burnWeak":2}]],
  ["golduck","Golduck",55,"psyduck",68,0,["Zen Headbutt",1,{"damage":10}],["Hydro Pump",2,{"damage":16,"draw":1}]],
  ["gastrodon","Gastrodon",423,"shellos",78,0,["Earth Power",1,{"damage":9,"weak":1}],["Maelstrom",2,{"damage":11,"aoe":true,"allLanes":true,"heal":6}]],
  ["gloom","Gloom",44,"oddish",56,1,["Giga Drain",1,{"damage":8,"heal":5}],["Petal Dance",2,{"damage":6,"hits":3,"selfWeak":1}]],
  ["ferrothorn","Ferrothorn",598,"ferroseed",74,1,["Iron Head",1,{"damage":9,"reduction":2}],["Power Whip",2,{"damage":16,"reduction":3}]],
  ["electrode","Electrode",101,"voltorb",54,0,["Sonic Boom",1,{"damage":9,"pierce":true}],["Overload",2,{"damage":14,"aoe":true,"allLanes":true,"recoil":3}]],
  ["manectric","Manectric",310,"electrike",64,1,["Wild Spark",1,{"damage":6,"hits":2}],["Thunderbolt",2,{"damage":17,"weak":1}]],
  ["kadabra","Kadabra",64,"abra",52,1,["Psycut",1,{"damage":10}],["Psychic",2,{"damage":15,"weak":2}]],
  ["hypno","Hypno",97,"drowzee",74,1,["Nightmare",1,{"damage":8,"weakBonus":5}],["Mind Shatter",2,{"damage":15,"heal":8}]],
  ["machoke","Machoke",67,"machop",72,1,["Brick Break",1,{"damage":11}],["Dynamic Punch",2,{"damage":17,"weak":1}]],
  ["hariyama","Hariyama",297,"makuhita",88,1,["Force Palm",1,{"damage":6,"hits":2}],["Belly Drum Slam",2,{"damage":20,"selfWeak":1}]],
  ["lairon","Lairon",305,"aron",70,1,["Take Down",1,{"damage":11,"recoil":2}],["Heavy Slam",2,{"damage":15,"reduction":3}]],
  ["klang","Klang",600,"klink",64,1,["Mirror Shot",1,{"damage":9,"weak":1}],["Magnet Rise",2,{"damage":12,"teamStrength":2}]],
  ["mightyena","Mightyena",262,"poochyena",60,1,["Sucker Punch",1,{"damage":10}],["Throat Chop",2,{"damage":16,"weak":2}]],
  ["shelgon","Shelgon",372,"bagon",78,1,["Protect Shell",1,{"reduction":4}],["Draco Impact",2,{"damage":16,"reduction":2}]],
  ["gabite","Gabite",444,"gible",80,1,["Dual Chop",1,{"damage":6,"hits":2}],["Outrage",2,{"damage":19,"selfWeak":1}]],
  ["raticate","Raticate",20,"rattata",54,1,["Hyper Fang",1,{"damage":10}],["Endeavor",2,{"damage":15,"lowActorBonus":5}]]
];

const cavernEvolutions=[
  ['loudred','Loudred',294,'whismur',76,0,['Bite Down',1,{type:'Dark',damage:9,weak:1}],['Uproar',2,{damage:9,aoe:true,allLanes:true,weak:1,draw:1}]],
  ['rapidash','Rapidash',78,'ponyta',82,0,['Flame Charge',1,{damage:9,centerSwap:true}],['Fire Spin',2,{damage:15,burn:3}]],
  ['breloom','Breloom',286,'shroomish',80,0,['Mach Punch',1,{type:'Fight',damage:6,hits:2}],['Spore Strike',2,{damage:15,weak:2}]],
  ['camerupt','Camerupt',323,'numel',84,0,['Earth Power',1,{damage:9,weak:1}],['Volcanic Eruption',2,{damage:12,aoe:true,allLanes:true,burn:2}]],
  ['quagsire','Quagsire',195,'wooper',80,0,['Haze',1,{clearStrength:true,reduction:2}],['Earthquake',2,{damage:13,aoe:true,allLanes:true}]],
  ['amoonguss','Amoonguss',591,'foongus',78,1,['Clear Smog',1,{damage:9,draw:1}],['Rage Powder',2,{reduction:4,healAll:6}]],
  ['lanturn','Lanturn',171,'chinchou',82,1,['Parabolic Charge',1,{damage:8,heal:4}],['Hydro Volt',2,{damage:15,draw:2}]],
  ['bronzong','Bronzong',437,'bronzor',80,1,sameMove('ferroseed','Gyro Ball'),['Future Sight',2,{damage:17,reduction:3}]],
  ['lucario','Lucario',448,'riolu',76,0,['Swords Dance',1,{temp:3}],['Aura Sphere',2,{damage:16,pierce:true}]],
  ['golbat','Golbat',42,'zubat',68,0,['Air Cutter',1,{damage:6,aoe:true,allLanes:true}],['Cross Poison',2,{damage:7,hits:2,weak:1}]],
  ['zweilous','Zweilous',634,'deino',82,0,['Double Hit',1,{damage:6,hits:2}],sameMove('gible','Dragon Rush')],
  ['ursaring','Ursaring',217,'teddiursa',86,0,['Roar',1,{weak:2,temp:2}],['Thrash',2,{damage:19,selfWeak:1}]]
];
const cavernEvolvedIds=new Set(cavernEvolutions.map(([id])=>id));
const ruinsEvolutions=[
  ['claydol','Claydol',344,'baltoy',86,0,['Cosmic Power',1,{reduction:4,draw:1}],['Ancient Power',2,{damage:14,temp:2}]],
  ['metang','Metang',375,'beldum',80,1,['Bullet Punch',1,{damage:8,reduction:2}],['Meteor Mash',2,{damage:14,temp:2}]],
  ['metagross','Metagross',376,'metang',100,1,['Gravity Field',1,{type:'Psychic',weak:1,aoe:true,allLanes:true}],['Meteor Crush',2,{damage:17,weakBonus:5,reduction:3}]],
  ['aggron','Aggron',306,'lairon',102,1,['Rock Slide',1,{type:'Fight',damage:7,aoe:true,allLanes:true}],['Heavy Metal',2,{damage:18,reduction:4}]],
  ['empoleon','Empoleon',395,'prinplup',106,1,['Steel Wing',1,{type:'Steel',damage:10,reduction:3}],['Hydro Cannon',2,{damage:17,weak:2,draw:1}]],
  ['flygon','Flygon',330,'vibrava',100,1,['Tailwind',1,{type:'Incolor',draw:1,dodge:1,exhaust:true}],['Dragon Claw',2,{type:'Dragon',damage:16,weakBonus:6}]],
  ['gardevoir','Gardevoir',282,'kirlia',88,1,['Moonblast',1,{damage:10,weak:1}],['Lunar Blessing',1,{heal:6,healLowestAlly:true}]]
];
const wildsEvolutions=[
  ['staravia','Staravia',397,'starly',62,0,['Whirlwind',1,{damage:7,weak:1,allLanes:true}],['Aerial Rally',2,{damage:12,teamStrength:2,allLanes:true}]],
  ['flaaffy','Flaaffy',180,'mareep',70,1,['Power Gem',1,{type:'Fight',damage:8,reduction:2}],['Wool Barrier',1,{reduction:6,draw:1}]],
  ['mienshao','Mienshao',620,'mienfoo',78,0,['U-turn',1,{type:'Fight',damage:9,centerSwap:true}],['High Jump Kick',2,{damage:18,recoil:2}]]
];
const finalEvolutions=[
  ['alakazam','Alakazam',65,'kadabra',76,0,['Mind Reader',1,{weak:2,draw:1}],['Psystrike',2,{damage:17,pierce:true,weakBonus:4}]],
  ['machamp','Machamp',68,'machoke',98,0,['Low Sweep',1,{damage:10,weak:1}],['Four-Arm Barrage',2,{damage:5,hits:4}]],
  ['vileplume','Vileplume',45,'gloom',84,0,['Sludge Bomb',1,{type:'Dark',damage:9,weak:1}],['Petal Blizzard',2,{damage:10,aoe:true,allLanes:true,weak:1}]],
  ['bellossom','Bellossom',182,'gloom',80,0,['Quiver Dance',1,{temp:2,dodge:1,exhaust:true}],['Sunny Bloom',2,{damage:12,healAll:6}]],
  ['crobat','Crobat',169,'golbat',86,0,['Air Slash',1,{type:'Incolor',damage:9,allLanes:true}],['Cross Venom',2,{damage:8,hits:2,weak:1}]],
  ['klinklang','Klinklang',601,'klang',92,0,['Gear Shift',1,{temp:3,draw:1}],['Magnetic Rally',2,{damage:14,teamStrength:2}]],
  ['ursaluna','Ursaluna',901,'ursaring',110,0,['Bulldoze',1,{type:'Fight',damage:9,weak:1}],['Headlong Rush',2,{type:'Fight',damage:20,recoil:3}]],
  ['staraptor','Staraptor',398,'staravia',88,0,['Close Combat',1,{type:'Fight',damage:12,selfWeak:1}],['Brave Rally',2,{damage:17,allLanes:true,teamStrength:2,recoil:2}]],
  ['exploud','Exploud',295,'loudred',94,0,['Hyper Voice',1,{damage:6,aoe:true,allLanes:true}],['Boomburst',2,{damage:12,aoe:true,allLanes:true,weak:1}]],
  ['ampharos','Ampharos',181,'flaaffy',96,0,['Discharge Pulse',1,{damage:10,weak:1}],['Beacon Guard',2,{damage:14,reduction:6,draw:1}]],
  ['salamence','Salamence',373,'shelgon',106,0,['Dragon Breath',1,{damage:10,weak:1}],['Draco Meteor',2,{damage:18,temp:2,allLanes:true,selfWeak:1}]],
  ['garchomp','Garchomp',445,'gabite',110,0,['Dig',1,{type:'Fight',damage:9,dodge:1}],['Earthshatter',2,{type:'Fight',damage:13,aoe:true,allLanes:true}]],
  ['hydreigon','Hydreigon',635,'zweilous',106,0,['Dark Pulse',1,{damage:9,weak:1}],['Triple Barrage',2,{type:'Dragon',damage:7,hits:3,recoil:2}],'Dark'],
  ['gallade','Gallade',475,'kirlia',88,1,['Psycho Cut',1,{type:'Psychic',damage:10,pierce:true}],['Sacred Blade',2,{damage:17,weakBonus:5}],'Fight']
];
const ruinsEvolvedIds=new Set([...ruinsEvolutions,...finalEvolutions].map(([id])=>id));
const stageTwoIds=new Set(['metagross','aggron','empoleon','flygon','gardevoir',...finalEvolutions.map(([id])=>id)]);
evolvedRoster.push(...wildsEvolutions,...cavernEvolutions,...ruinsEvolutions,...finalEvolutions);

function evolvedMoveText(move){
  const {damage,hits,aoe,allLanes,pierce,lowTargetBonus,lowActorBonus,weakBonus}=move;
  const condition=lowTargetBonus?' if the target is at 50% HP or less':lowActorBonus?' if the caster is at 50% HP or less':' if the target has Weak';
  const bonus=lowTargetBonus||lowActorBonus||weakBonus;
  return [
    damage&&('Deal '+damage+' damage'+(hits===2?' twice':hits?' '+hits+' times':'')+
      (aoe?' to all enemies':'')+(pierce?' ignoring Damage Reduction':'')+
      (bonus?', or '+(damage+bonus)+condition:'')),
    move.burn&&'Apply '+move.burn+' Burn'+(hits>1?' per connecting strike':aoe?' to each survivor':''),
    move.weak&&'Apply '+move.weak+' Weak'+(hits>1?' per connecting strike':aoe?(allLanes?' to each survivor':' to each enemy in reach'):''),
    move.teamWeak&&'Apply '+move.teamWeak+' Weak to all enemies',
    move.burnWeak&&'Apply '+move.burnWeak+' Weak if the target has Burn',
    move.heal&&'Heal the caster'+(move.healLowestAlly?' and the other living ally with the lowest HP percentage':'')+
      ' for '+move.heal+(move.healLowestAlly?' HP each':' HP'),
    move.reduction&&'Gain '+move.reduction+' Damage Reduction until your next turn',
    move.temp&&'Gain '+move.temp+' Strength this turn',
    move.teamStrength&&'All living allies gain '+move.teamStrength+' Strength this turn',
    move.centerSwap&&'Swap into the center lane if a living teammate is there',
    move.healAll&&'Heal all living allies for '+move.healAll+' HP',
    move.clearStrength&&'Remove the target’s Strength buffs',
    move.dodge&&'Gain '+move.dodge+' Dodge',
    move.dodgeIfEmpty&&'If you have no Dodge, gain 1 Dodge',
    move.exhaust&&'Exhaust',
    move.energy&&'Gain '+move.energy+' Energy',
    move.draw&&'Draw '+move.draw+(move.draw===1?' card':' cards'),
    move.recoil&&'Take '+move.recoil+' recoil damage',
    move.loseReduction&&'Lose '+move.loseReduction+' Damage Reduction',
    move.selfWeak&&'Apply '+move.selfWeak+' Weak to the caster',
    allLanes&&'Reaches all lanes'
  ].filter(Boolean).join('. ')+'.';
}
// One reward-only move per starter, offered once it has evolved.
const familyMoves={
  growlithe:['Inferno',1,{burn:2,aoe:true,allLanes:true}],joltik:['Paralyzing Web',1,{weak:2,draw:1}],
  piplup:['Surf',2,{damage:10,aoe:true,allLanes:true,heal:4}],zorua:['Nasty Plot',1,{strength:2,exhaust:true}],
  trapinch:['Bulldoze Trap',2,{damage:11,aoe:true,allLanes:true,weakBonus:4}],varoom:['Overdrive',1,{strength:2,recoil:2,exhaust:true}],
  phantump:['Leech Seed',1,{weak:1,heal:6}],ralts:['Wish',1,{healAll:5,draw:1}]
};
for(const [id,[name,cost,effects]] of Object.entries(familyMoves)){
  const area=effects.aoe&&!effects.damage;
  const lines=[...evolvedMoveText(area?{...effects,allLanes:false}:effects).slice(0,-1).split('. '),
    effects.strength&&'Gain '+effects.strength+' Strength for this battle',
    effects.burnReward&&'If the target already has Burn, draw 1 card and gain 1 Energy'].filter(line=>line&&line!=='Exhaust');
  if(effects.exhaust)lines.push('Exhaust');
  cards[id+'Mastery']={name,cost,type:pokemon[id].type,kind:effects.damage?'Attack':'Skill',...effects,owner:id,mastery:true,rosterMove:true,
    draftPts:2,maxCopies:1,text:lines.join('. ').replace(/ to each (?:survivor|enemy in reach)/,area?' to all enemies':'$&')+'.'};
}

// Lab signatures are alternate starting signatures. Each has a stronger form that arrives when its starter first evolves.
const labCardText={
  guardianFlame:c=>`Deal ${c.damage} damage. All living allies gain ${c.guardAll} Damage Reduction until your next turn.`,
  wildfire:c=>`Deal ${c.damage} damage. Double the target’s Burn.`,
  threadVolley:c=>`Deal ${c.damage} damage ${c.hits} times.`,
  nestGuard:c=>`Apply ${c.weak} Weak to all enemies. All living allies gain ${c.guardAll} Damage Reduction until your next turn.`,
  iceWall:c=>`Apply ${c.weak} Weak to the target. Gain ${c.reduction} Damage Reduction until your next turn.`,
  riptide:c=>`Deal ${c.damage} damage to enemies in reach.`,
  mirrorStep:c=>`Gain 1 Dodge. Draw ${c.draw} card${c.draw===1?'':'s'}. Exhaust.`,
  borrowedFace:c=>`Deal ${c.damage} damage, plus half the damage of the last Attack a teammate played this turn.`,
  sinkhole:c=>`Apply ${c.weak} Weak to all enemies.`+(c.temp?` Gain ${c.temp} Strength this turn.`:''),
  faultLine:c=>`Deal ${c.damage} damage, plus ${c.perWeak} for each Weak on the target.`,
  pitStop:c=>`Restore ${c.heal} HP to yourself. Gain 1 Energy next turn.`,
  burnout:c=>`Take ${c.recoil} recoil damage. Gain ${c.strength} Strength for this battle. Exhaust.`,
  nightWatch:c=>`Apply ${c.weak} Weak. Heal the living ally with the lowest HP percentage for ${c.healWeakest} HP.`,
  graveRoots:c=>`Return your last ${c.recoverSkills} discarded Skills to your hand.`,
  mindLink:c=>`All living allies gain ${c.teamStrength} Strength this turn.`,
  foresight:c=>`Draw ${c.draw} cards, then discard 1 card.`
};
const labSignatures={
  growlithe:[['guardianFlame','Guardian Flame',1,{damage:7,guardAll:2},{damage:12,guardAll:3}],
    ['wildfire','Wildfire',2,{damage:11,doubleBurn:true},{damage:19,doubleBurn:true}]],
  joltik:[['threadVolley','Thread Volley',1,{damage:3,hits:3},{damage:5,hits:3}],
    ['nestGuard','Nest Guard',1,{weak:1,aoe:true,allLanes:true,guardAll:2},{weak:2,aoe:true,allLanes:true,guardAll:3}]],
  piplup:[['iceWall','Ice Wall',1,{weak:1,reduction:5},{weak:2,reduction:7}],
    ['riptide','Riptide',2,{damage:10,aoe:true},{damage:15,aoe:true}]],
  zorua:[['mirrorStep','Mirror Step',0,{dodge:1,draw:1,exhaust:true},{dodge:1,draw:2,exhaust:true}],
    ['borrowedFace','Borrowed Face',1,{damage:9,borrow:true},{damage:14,borrow:true}]],
  trapinch:[['sinkhole','Sinkhole',1,{weak:2,aoe:true,allLanes:true,temp:1},{weak:3,aoe:true,allLanes:true,temp:2}],
    ['faultLine','Fault Line',2,{damage:12,perWeak:2},{damage:17,perWeak:3}]],
  varoom:[['pitStop','Pit Stop',1,{heal:6,nextTurnEnergy:1},{heal:8,nextTurnEnergy:1}],
    ['burnout','Burnout',1,{recoil:4,strength:3,exhaust:true},{recoil:4,strength:4,exhaust:true}]],
  phantump:[['nightWatch','Night Watch',1,{weak:1,healWeakest:4},{weak:1,healWeakest:7}],
    ['graveRoots','Grave Roots',0,{recoverSkills:2},{recoverSkills:3}]],
  ralts:[['mindLink','Mind Link',1,{teamStrength:3},{teamStrength:4}],
    ['foresight','Foresight',1,{draw:4,discardOne:true},{draw:5,discardOne:true}]]
};
for(const [owner,options] of Object.entries(labSignatures))for(const [id,name,cost,effects,evolved] of options){
  const base={type:pokemon[owner].type,kind:'Signature',owner,cost,lab:true,rosterMove:true,draftPts:2,maxCopies:1};
  cards['lab_'+id]={...base,...effects,name,evolvedLab:'lab_'+id+'_evolved',text:labCardText[id](effects)};
  cards['lab_'+id+'_evolved']={...base,...effects,...evolved,name:name+' II',labEvolved:true,text:labCardText[id](evolved)};
}
// The first card opens after the Region 1 boss falls to that starter, the second after a win with it.
function labOptions(dex,starterId){
  const stats=dex?.starterRuns?.[starterId];
  return (labSignatures[starterId]??[]).map(([id],index)=>({id:'lab_'+id,open:index?(stats?.wins??0)>0:(stats?.bestFloor??0)>13||(stats?.wins??0)>0}));
}
function labSignature(dex,starterId){
  const chosen=dex?.lab?.signatures?.[starterId];
  return labOptions(dex,starterId).some(option=>option.open&&option.id===chosen)?chosen:pokemon[starterId]?.signature;
}
function chooseLabSignature(s,starterId,cardId){
  if(!pokemon[starterId]||cardId!==pokemon[starterId].signature&&!labOptions(s.dex,starterId).some(option=>option.open&&option.id===cardId))return false;
  s.dex??={wins:0,species:{}};
  ((s.dex.lab??={}).signatures??={})[starterId]=cardId;
  return true;
}
function applyLabSignature(s){
  const from=pokemon[s.runStarter]?.signature,to=labSignature(s.dex,s.runStarter);
  if(from!==to)s.deck=s.deck.map(id=>id===from?to:id);
}
const gearShelf=[
  {species:15,items:['clearAmulet','airBalloon','amuletCoin']},
  {species:30,items:['rockyHelmet','covertCloak','pokeFlute']},
  {species:50,items:['razorClaw','bicycle','eviolite']},
  {species:75,items:['expertBelt','scrambleSwitch','lightClay']}
];
function caughtSpecies(dex){
  return Object.values(dex?.species??{}).filter(entry=>entry?.caught||entry?.evolved).length;
}
function shelfItems(dex){
  const caught=caughtSpecies(dex);
  return gearShelf.filter(shelf=>caught>=shelf.species).flatMap(shelf=>shelf.items);
}
// Echo moves are shared by several wild families. Each one is built to combine with particular starters.
const echoMoves={
  emberTrail:{name:'Ember Trail',type:'Fire',cost:1,burn:2,aoe:true,allLanes:true,text:'Apply 2 Burn to all enemies.',
    families:['slugma','ponyta','numel'],suits:{growlithe:'stacks with Growlithe’s Burn, so every foe loses more HP each round'}},
  flashpoint:{name:'Flashpoint',type:'Dark',cost:1,damage:8,bonus:6,text:'Deal 8 damage (14 if the target has Burn or Weak).',
    families:['houndour','poochyena','sableye'],suits:{growlithe:'hits harder on foes Growlithe has burned',piplup:'hits harder on foes Piplup has weakened',
      zorua:'hits harder after Zorua’s Taunt'}},
  smokescreen:{name:'Smokescreen',type:'Incolor',cost:1,weak:1,aoe:true,allLanes:true,text:'Apply 1 Weak to all enemies.',
    families:['rattata','whismur','zubat','psyduck'],suits:{trapinch:'sets up Arena Trap on every foe at once',joltik:'softens attacks aimed at Joltik’s low HP'}},
  helpingHand:{name:'Helping Hand',type:'Incolor',cost:1,partnerStrength:3,draw:1,text:'Your starter gains 3 Strength this turn. Draw 1 card.',
    families:['starly','teddiursa','snorlax'],suits:{joltik:'adds to each hit of Pin Missile',varoom:'adds to both hits of Gear Grind',zorua:'turns Zorua’s cheap attacks into heavy ones'}},
  allyCover:{name:'Ally Cover',type:'Psychic',cost:0,partnerDodge:1,exhaust:true,text:'Your starter gains 1 Dodge. Exhaust.',
    families:['abra','bronzor','baltoy'],suits:{zorua:'keeps Zorua covered once Illusion is spent',joltik:'protects Joltik’s low HP',ralts:'protects Ralts while it sets up'}},
  soothingSong:{name:'Soothing Song',type:'Water',cost:1,heal:5,healLowestAlly:true,text:'Heal the caster and the other living ally with the lowest HP percentage for 5 HP each.',
    families:['shellos','wooper'],suits:{varoom:'repairs Varoom’s recoil damage',phantump:'keeps Phantump healthy through long fights'}},
  powerRelay:{name:'Power Relay',type:'Thunder',cost:0,energy:1,draw:1,exhaust:true,text:'Gain 1 Energy. Draw 1 card. Exhaust.',
    families:['voltorb','electrike','mareep','chinchou'],suits:{trapinch:'helps pay for Pitfall Slam',varoom:'helps pay for Full Throttle',phantump:'pays for the Attack that Haunting Echo returns'}},
  shelter:{name:'Shelter',type:'Steel',cost:1,guardAll:3,text:'All living allies gain 3 Damage Reduction until your next turn.',
    families:['aron','mawile','beldum','ferroseed'],suits:{ralts:'stacks with the Damage Reduction from Synchronize',varoom:'softens attacks while recoil lowers Varoom’s HP'}},
  followThrough:{name:'Follow-Through',type:'Fight',cost:1,damage:8,drawIfWeak:1,text:'Deal 8 damage. If the target already has Weak, draw 1 card.',
    families:['machop','makuhita','mienfoo','riolu'],suits:{trapinch:'draws cards on foes Trapinch has weakened',piplup:'draws cards on foes Piplup has weakened',
      phantump:'draws cards after Forest’s Curse',ralts:'draws cards after Disarming Voice'}},
  answeringRoar:{name:'Answering Roar',type:'Dragon',cost:1,damage:8,followStarter:5,text:'Deal 8 damage, or 13 if your starter has attacked this turn.',
    families:['bagon','gible','deino'],suits:{growlithe:'answers Growlithe’s opening attack',joltik:'answers Joltik’s boosted first attack',piplup:'answers Piplup’s 0-cost Aqua Jet'}},
  sootheSpores:{name:'Soothing Spores',type:'Grass',cost:1,weak:1,heal:4,healLowestAlly:true,
    text:'Apply 1 Weak. Heal the caster and the other living ally with the lowest HP percentage for 4 HP each.',
    families:['oddish','shroomish','foongus'],suits:{trapinch:'sets up Arena Trap while healing the team',varoom:'repairs recoil damage while weakening a foe'}}
};
const echoByFamily={};
for(const [id,{families,suits,...move}] of Object.entries(echoMoves)){
  cards['echo_'+id]={kind:move.damage?'Attack':'Skill',draftPts:2,maxCopies:1,...move,owner:families[0],families,suits,echo:true,rosterMove:true};
  for(const family of families)echoByFamily[family]='echo_'+id;
}
const inheritedMoveIds={};
for(const [id,name,number,evolvesFrom,hp,carryover,regular,signature,evolvedType] of evolvedRoster){
  const base=pokemon[evolvesFrom],type=evolvedType??base.type;
  const inheritedId=typeof carryover==='number'?base.moves[carryover]:carryover;
  const inherited=cards[inheritedId];
  const owner={owner:id,ownerId:id,rosterMove:true};
  const deck=[id+'Carryover',id+'Move',id+'Signature'];
  cards[deck[0]]={...inherited,...owner};
  inheritedMoveIds[deck[0]]=inheritedMoveIds[inheritedId]??inheritedId;
  for(const [index,[name,cost,effects]] of [regular,signature].entries()){
    cards[deck[index+1]]={name,cost,type,kind:index===1?'Signature':effects.damage?'Attack':'Skill',
      ...effects,...owner,text:evolvedMoveText(effects)};
  }
  pokemon[id]={name,number,type,hp,evolvesFrom,deck,moves:deck.slice(0,2),signature:deck[2],
    ...(base.starterOnly?{starterOnly:true}:{})};
  if(!base.starterOnly)enemies[id]={name,number,type,hp,evolvesFrom,capturable:true,
    pattern:(cavernEvolvedIds.has(id)||ruinsEvolvedIds.has(id)||wildsEvolutions.some(([species])=>species===id)?deck:deck.slice(0,2)).map(move=>({kind:'move',move}))};
}

for(const [id,mon] of [...Object.entries(enemies),...Object.entries(pokemon)]){
  const [weakness,resistance=null]=speciesMatchups[id]??speciesMatchups[mon.evolvesFrom]??typeMatchups[mon.type];
  Object.assign(mon,{weakness,resistance});
}

for(const card of Object.values(cards)){
  const highImpact=card.kind==='Signature'||card.exhaust||card.aoe||card.cost>=2;
  card.draftPts??=highImpact&&!card.capture?2:1;
  card.maxCopies??=card.kind==='Signature'||card.exhaust?1:2;
}


const relics={
  leftovers:{name:'Leftovers',kind:'Held',rarity:'Common',text:'At the end of each round, the holder heals 3 HP.'},
  quickClaw:{name:'Quick Claw',kind:'Held',rarity:'Common',text:'Start combat with up to 2 extra cards from the holder’s moves in your deck.'},
  sootheBell:{name:'Soothe Bell',kind:'Trainer',rarity:'Common',text:'When entering a Poké Mart or PokéCenter, heal each living ally for 8 HP.'},
  wideLens:{name:'Wide Lens',kind:'Trainer',rarity:'Common',text:'Multi-hit attacks and area attacks reaching 3 enemies add 2 damage to the first hit on each target.'},
  eviolite:{name:'Eviolite',kind:'Held',rarity:'Uncommon',text:'If the holder can still evolve, they take 25% less attack damage and get 3 extra Damage Reduction from defensive moves.'},
  rockyHelmet:{name:'Rocky Helmet',kind:'Held',rarity:'Uncommon',text:'After taking damage from a single-target enemy attack, deal 5 damage to the attacker.'},
  expShare:{name:'Exp. Share',kind:'Trainer',rarity:'Uncommon',text:'When an ally KOs an enemy, each other living ally gains 1 Strength for this combat.'},
  clearAmulet:{name:'Clear Amulet',kind:'Held',rarity:'Uncommon',text:'The holder ignores enemy Weak, retaliation damage, and recoil from their own moves. Prevented recoil does not trigger Redline.'},
  shellBell:{name:'Shell Bell',kind:'Held',rarity:'Rare',text:'After attacking, heal for 20% of the HP damage dealt, rounded down. Heals up to 10 HP per turn.'},
  focusSash:{name:'Focus Sash',kind:'Held',rarity:'Rare',text:'Once per combat, survive a lethal hit at 1 HP and ignore further damage for the rest of the round.'},
  sitrusBerry:{name:'Sitrus Berry',kind:'Held',rarity:'Common',text:'Once per battle, restore 8 HP if damage leaves the holder alive at 50% HP or less.'},
  expertBelt:{name:'Expert Belt',kind:'Held',rarity:'Uncommon',text:'When a move hits a weakness, its first strike against that target deals 2 extra damage.'},
  amuletCoin:{name:'Amulet Coin',kind:'Trainer',rarity:'Uncommon',text:'Earn 10 extra gold after each battle won.'},
  townMap:{name:'Town Map',kind:'Trainer',rarity:'Rare',text:'Start the first turn of each battle with 1 extra Energy.'},
  lifeOrb:{name:'Life Orb',kind:'Held',rarity:'Boss',text:'Start each turn with 1 extra Energy. The holder takes 3 damage after playing an attack, including damaging Signatures.'},
  choiceBand:{name:'Choice Band',kind:'Held',rarity:'Boss',text:'Start each turn with 1 extra Energy. The holder’s first attack or skill locks them to that category for the turn.'},
  choiceScarf:{name:'Choice Scarf',kind:'Held',rarity:'Boss',text:'Start each turn with 1 extra Energy. The holder can play skills, items and supporters, but cannot attack.'},
  laggingTail:{name:'Lagging Tail',kind:'Held',rarity:'Boss',text:'Start each turn with 1 extra Energy. The holder can only attack once each turn.'},
  powerAnklet:{name:'Power Anklet',kind:'Held',rarity:'Boss',text:'Start each turn with 1 extra Energy. The holder deals 25% less attack damage.'},
  airBalloon:{name:'Air Balloon',kind:'Held',rarity:'Uncommon',text:'Negate the first incoming attack hit each battle, then pop until the next battle.'},
  assaultVest:{name:'Assault Vest',kind:'Held',rarity:'Rare',text:'Start every turn with 3 Damage Reduction. The holder cannot use non-attacking moves.'},
  blackBelt:{name:'Black Belt',kind:'Held',rarity:'Common',text:'Fight attacks deal 2 extra damage per hit, or 4 against a target at full HP.'},
  charcoal:{name:'Charcoal',kind:'Held',rarity:'Common',text:'When the holder inflicts Burn on an enemy, apply 1 extra Burn.'},
  covertCloak:{name:'Covert Cloak',kind:'Held',rarity:'Uncommon',text:'The holder is immune to Weak and Burn applied by enemies.'},
  flameOrb:{name:'Flame Orb',kind:'Held',rarity:'Rare',text:'At the start of each turn, gain 1 Strength and take 2 damage that ignores Damage Reduction.'},
  heavyDutyBoots:{name:'Heavy-Duty Boots',kind:'Held',rarity:'Uncommon',text:'Ignore the recoil and self-inflicted Burn from the holder’s own moves, and the damage penalty from Weak. Prevented recoil does not trigger Redline.'},
  lightClay:{name:'Light Clay',kind:'Held',rarity:'Uncommon',text:'The first time each turn the holder gains Dodge or Damage Reduction, gain 1 extra stack of that effect.'},
  magnet:{name:'Magnet',kind:'Held',rarity:'Common',text:'Thunder attacks deal 2 extra damage per hit, plus 2 more against a Weakened target.'},
  metronome:{name:'Metronome',kind:'Held',rarity:'Rare',text:'Consecutive repeats of the same card name add 2 damage per hit, up to 6. Repeating a buff card grants 1 Strength per repeat, up to 6 per streak.'},
  mysticWater:{name:'Mystic Water',kind:'Held',rarity:'Common',text:'Water attacks deal 2 extra damage per hit. Each connecting hit against a Water-weak enemy restores 2 HP.'},
  poisonBarb:{name:'Poison Barb',kind:'Held',rarity:'Common',text:'When a single-target enemy attack connects, apply 1 Weak to the attacker per hit.'},
  razorClaw:{name:'Razor Claw',kind:'Held',rarity:'Uncommon',text:'Deal 3 extra damage per hit against Weakened targets. The first such connecting hit each turn draws 1 card.'},
  silkScarf:{name:'Silk Scarf',kind:'Held',rarity:'Common',text:'Incolor attacks deal 2 extra damage per hit. The holder’s first Incolor attack each turn costs 1 less Energy, to a minimum of 0.'},
  bicycle:{name:'Bicycle',kind:'Trainer',rarity:'Uncommon',text:'Gain 1 Energy on Turn 1. Draw 1 extra card on Turn 1 of odd-numbered Markers.'},
  dowsingMachine:{name:'Dowsing Machine',kind:'Trainer',rarity:'Uncommon',text:'Win with your whole starting party alive to earn 12 extra gold, or 20 in Alpha or Boss battles.'},
  luckyEgg:{name:'Lucky Egg',kind:'Trainer',rarity:'Rare',text:'After each of the first 10 wins with this item, each surviving party member gains 2 permanent Max HP.'},
  machoBrace:{name:'Macho Brace',kind:'Trainer',rarity:'Boss',text:'Gain 1 Energy each turn. Enemy attacks deal 1 extra damage per hit.'},
  pokeDollRelic:{name:'Poké Doll',kind:'Trainer',rarity:'Common',text:'Once per battle, negate the first attack hit or harmful enemy status effect that would affect your party.'},
  pokeFlute:{name:'Poké Flute',kind:'Trainer',rarity:'Uncommon',text:'At the start of combat, remove 1 Weak from each ally and apply 1 Weak to a random enemy.'},
  pokeRadar:{name:'Poké Radar',kind:'Trainer',rarity:'Rare',text:'Earn 15 extra gold from Alpha victories and improve their move-card and Elite relic rewards.'},
  premierBallCase:{name:'Premier Ball Case',kind:'Trainer',rarity:'Common',text:'Your first Poké Ball each battle gains 15 percentage points of catch chance. Keep the copy in your deck if that attempt fails.'},
  professorsResearch:{name:'Professor’s Research',kind:'Trainer',rarity:'Uncommon',text:'Draw 2 extra cards at the start of combat, then choose 1 card to discard.'},
  rivalsChallenge:{name:'Rival’s Challenge',kind:'Trainer',rarity:'Rare',text:'Apply 1 Weak to a random enemy at battle start. Enemies gain 1 Strength on Turn 1. Each win earns 15 extra gold.'},
  scrambleSwitch:{name:'Scramble Switch',kind:'Trainer',rarity:'Uncommon',text:'Once per turn, gain 1 Energy when playing a move owned by a different teammate than the previous card played this turn.'},
  trainersWhistle:{name:'Trainer’s Whistle',kind:'Trainer',rarity:'Common',text:'The first time an ally knocks out an enemy each battle, gain 1 Energy.'},
  vsSeeker:{name:'Vs. Seeker',kind:'Trainer',rarity:'Rare',text:'Once per run, reroll Poké Mart relics and Evolution Stones or refresh a post-battle card or relic offer.'},
  strategyGuide:{name:'Strategy Guide',kind:'Trainer',rarity:'Common',text:'The first Skill or Signature each turn that deals damage or applies a status gains 2 damage or 1 extra status stack.'}
};
const relicPrices={Common:45,Uncommon:70,Rare:100};
nodeMeta.elite={name:'Alpha Elite',icon:'✦'};
nodeMeta.doubleElite={name:'Double Alpha',icon:'✦✦'};
cards.rocketCurse={name:'Rocket Trouble',type:'Incolor',kind:'Curse',cost:0,unplayable:true,text:'Unplayable. Takes up a draw until removed from your deck.'};


const legendaryBosses={
  moltres:{name:'Moltres',title:'The Blazing Sovereign',number:146,type:'Fire',hp:185,weakness:'Water',resistance:'Grass',
    ability:'Flame Body',description:'When a single-target attack deals damage to Moltres, apply 1 Burn to its attacker. Triggers once per turn across the party.',
    awakening:'Rebirth Pyre',shift:{heal:5,strength:1},moves:['heatWave','incinerate','stokeFlames'],signature:'skyBurn',technique:'sacredEmber'},
  zapdos:{name:'Zapdos',title:'The Stormbringer',number:145,type:'Thunder',hp:175,weakness:'Fight',resistance:'Steel',
    ability:'Static Pressure',description:'Every third card played each turn deals 2 recoil damage to the Pokémon using that card.',
    awakening:'Overcharged Tempest',shift:{dodge:2},moves:['drillPeck','thunderShockwave','chargeUp'],signature:'thunderousRoar',technique:'lightningRod'},
  articuno:{name:'Articuno',title:'The Frost Monarch',number:144,type:'Water',hp:195,weakness:'Thunder',resistance:'Grass',
    ability:'Permafrost Veil',description:'Starts with 3 Damage Reduction and gains 2 at the start of every even turn.',
    awakening:'Absolute Zero',shift:{reduction:5},moves:['iceShard','mistVeil','frostBreath'],signature:'sheerBlizzard',technique:'glacialFocus'},
  hooh:{name:'Ho-Oh',title:'The Sacred Phoenix',number:250,type:'Fire',hp:250,weakness:'Water',resistance:'Grass',
    ability:'Regenerator Flame',description:'Restores 6 HP at the end of each turn unless it took Water damage that turn.',
    awakening:'Sacred Ash',shift:{heal:25,strength:2},moves:['gustBurst','sunnyFlare','recoverWing'],signature:'raidSacredFire',technique:'rainbowFeather',signatureInterval:2},
  lugia:{name:'Lugia',title:'Guardian of the Abyss',number:249,type:'Psychic',hp:265,weakness:'Dark',resistance:'Fight',
    ability:'Multiscale',description:'Takes 50% less damage from the first attack hit each turn.',
    awakening:'Abyssal Tempest',shift:{reduction:5},moves:['extrasensoryWave','raidWhirlpool','calmWaters'],signature:'aeroblast',technique:'silverGale',signatureInterval:2},
  darkrai:{name:'Darkrai',title:'Lord of Deep Shadows',number:491,type:'Dark',hp:240,weakness:'Fight',resistance:'Psychic',
    ability:'Bad Dreams',description:'At the end of your turn, deals 4 direct damage to each living ally with Weak.',
    awakening:'Endless Eclipse',shift:{teamWeak:2},moves:['shadowPulse','nightmareMist','raidFeintAttack'],signature:'darkVoid',technique:'nightfallStrike',signatureInterval:2},
  regirock:{name:'Regirock',title:'The Faultkeeper',number:377,type:'Fight',hp:275,weakness:'Grass',resistance:'Thunder',
    ability:'Fault Sense',description:'Marks an occupied lane at the start of each turn. Its attacks hit whoever ends the turn in that lane.',
    awakening:'Fractured Seal',shift:{},moves:['regiRockTomb','regiStoneEdge','regiBrace'],signature:'faultLine',technique:'stoneSweep',signatureInterval:2},
  regice:{name:'Regice',title:'The Frozen Archive',number:378,type:'Water',hp:260,weakness:'Steel',resistance:'Water',
    ability:'Frostmark',description:'The last ally to lose HP to a single-target attack takes 4 extra base damage from Regice. That ally clears the mark by damaging Regice.',
    awakening:'Shattered Archive',shift:{},moves:['regiIceBeam','regiIcyWind','regiAmnesia'],signature:'glacialPulse',technique:'frostPierce',signatureInterval:2},
  registeel:{name:'Registeel',title:'The Iron Sentinel',number:379,type:'Steel',hp:280,weakness:'Fire',resistance:'Grass',
    ability:'Tempered Shell',description:'Starts each turn with 3 extra Damage Reduction if it has fewer than 2 Weak stacks. Reaching 2 Weak immediately strips this protection.',
     awakening:'Sentinel Overdrive',shift:{},moves:['regiMetalClaw','regiFlashCannon','regiIronDefense'],signature:'lockOnCannon',technique:'temperedStrike',signatureInterval:2},
   cobalion:{name:'Cobalion',title:'The Duelist',number:638,type:'Steel',hp:335,power:3,weakness:'Fire',resistance:'Grass',
     ability:'Duelist’s Challenge',description:'Counter Cut and Sacred Sword target the ally who dealt it the most card damage this turn. If no ally dealt damage, it keeps its original target.',
     awakening:'Iron Resolve',shift:{},moves:['cobalionIronHead','cobalionCounterCut','cobalionGuard'],signature:'cobalionSacredSword',technique:'oathguard',signatureInterval:2},
   terrakion:{name:'Terrakion',title:'The Heavy Hitter',number:639,type:'Fight',hp:340,power:3,weakness:'Water',resistance:'Thunder',
     ability:'Wind-Up',description:'Spends every other turn winding up for a heavy blow. When Terrakion has Weak, its Faultbreaker hits only the primary target.',
     awakening:'Unbroken Resolve',shift:{},moves:['terrakionWindup','terrakionStoneEdge','terrakionWindup','terrakionStomp'],signature:'terrakionFaultbreaker',technique:'stonebreaker',signatureInterval:4},
   virizion:{name:'Virizion',title:'The Skirmisher',number:640,type:'Grass',hp:320,power:3,weakness:'Fire',resistance:'Fight',
     ability:'Verdant Step',description:'Gains 1 Dodge at the start of every even turn if it has none. Leaf Blade deals 5 extra base damage while Virizion has Dodge.',
     awakening:'Verdant Resolve',shift:{},moves:['virizionMagicalLeaf','virizionDoubleKick','virizionFocus'],signature:'virizionLeafBlade',technique:'viridianStep',signatureInterval:2},
   dialga:{name:'Dialga',title:'Keeper of Time',number:483,type:'Steel',hp:420,power:5,weakness:'Fire',resistance:'Grass',
     ability:'Time Lock',description:'Roar of Time holds aside the last card played if it went to the discard pile. That copy returns to the discard pile after one round.',
     awakening:'Fractured Time',shift:{},moves:['cobalionIronHead','dialgaDragonBreath','dialgaTimeGuard'],signature:'dialgaRoarOfTime',signatureInterval:3},
   palkia:{name:'Palkia',title:'Keeper of Space',number:484,type:'Water',hp:410,power:5,weakness:'Thunder',resistance:'Fire',
     ability:'Folded Space',description:'Spacial Rend strikes two marked lanes. The safe lane rotates each time the move resolves.',
     awakening:'Fractured Space',shift:{},moves:['palkiaAquaTail','palkiaDragonPulse','palkiaAquaRing'],signature:'palkiaSpacialRend',signatureInterval:3},
   giratina:{name:'Giratina',title:'Keeper of the Distortion',number:487,type:'Dark',hp:415,power:5,weakness:'Fight',resistance:'Psychic',
     ability:'Rift Walker',description:'Giratina enters a rift for one round before using Shadow Force. Direct attacks deal no HP damage while it is in the rift. Effects such as Weak and Burn still apply.',
     awakening:'The Rift Opens',shift:{},moves:['giratinaShadowClaw','giratinaDragonClaw','giratinaOminousWind'],signature:'giratinaShadowForce',signatureInterval:3}
};
const raidMoves={
  heatWave:{name:'Heat Wave',type:'Fire',damage:6,aoe:true,burn:1,text:'Deal 6 damage and apply 1 Burn to all allies.'},
  incinerate:{name:'Incinerate',type:'Fire',damage:13,text:'Deal 13 damage to one ally.'},
  stokeFlames:{name:'Stoke Flames',type:'Fire',temp:2,reduction:2,text:'Gain 2 Strength and 2 Damage Reduction until next turn.'},
  skyBurn:{name:'Sky Burn',type:'Fire',damage:9,aoe:true,burn:2,text:'Deal 9 damage and apply 2 Burn to all allies.'},
  drillPeck:{name:'Drill Peck',type:'Incolor',damage:6,hits:2,text:'Deal 6 damage twice to one ally.'},
  thunderShockwave:{name:'Thunder Shockwave',type:'Thunder',damage:7,aoe:true,text:'Deal 7 damage to all allies.'},
  chargeUp:{name:'Charge Up',type:'Thunder',nextAttackStrength:3,text:'Gain 3 Strength for the next attack.'},
  thunderousRoar:{name:'Thunderous Roar',type:'Thunder',damage:16,teamWeak:2,text:'Deal 16 damage to one ally. Apply 2 Weak to all allies.'},
  iceShard:{name:'Ice Shard',type:'Water',damage:11,weak:1,text:'Deal 11 damage and apply 1 Weak to one ally.'},
  mistVeil:{name:'Mist Veil',type:'Water',reduction:3,teamWeak:1,text:'Gain 3 Damage Reduction. Apply 1 Weak to all allies.'},
  frostBreath:{name:'Frost Breath',type:'Water',damage:12,weakBonus:4,text:'Deal 12 damage, or 16 if the target has Weak.'},
  sheerBlizzard:{name:'Sheer Blizzard',type:'Water',damage:8,aoe:true,weak:2,text:'Deal 8 damage and apply 2 Weak to all allies.'},
  gustBurst:{name:'Gust Burst',type:'Fire',damage:14,text:'Deal 14 damage to one ally.'},
  sunnyFlare:{name:'Sunny Flare',type:'Fire',strength:2,teamBurn:1,text:'Gain 2 Strength. Apply 1 Burn to all allies.'},
  recoverWing:{name:'Recover Wing',type:'Fire',reduction:4,text:'Gain 4 Damage Reduction until next turn.'},
  raidSacredFire:{name:'Sacred Fire',type:'Fire',damage:10,aoe:true,burn:3,text:'Deal 10 damage and apply 3 Burn to all allies.'},
  extrasensoryWave:{name:'Extrasensory Wave',type:'Psychic',damage:13,weak:1,text:'Deal 13 damage and apply 1 Weak to one ally.'},
  raidWhirlpool:{name:'Whirlpool',type:'Psychic',damage:8,aoe:true,text:'Deal 8 damage to all allies.'},
  calmWaters:{name:'Calm Waters',type:'Psychic',reduction:3,strength:1,text:'Gain 3 Damage Reduction and 1 Strength.'},
  aeroblast:{name:'Aeroblast',type:'Psychic',damage:18,teamWeak:2,text:'Deal 18 damage to one ally. Apply 2 Weak to all allies.'},
  shadowPulse:{name:'Shadow Pulse',type:'Dark',damage:12,weakBonus:5,text:'Deal 12 damage, or 17 if the target has Weak.'},
  nightmareMist:{name:'Nightmare Mist',type:'Dark',teamWeak:2,text:'Apply 2 Weak to all allies.'},
  raidFeintAttack:{name:'Feint Attack',type:'Dark',damage:13,pierce:true,ignoreDodge:true,text:'Deal 13 damage ignoring Dodge and Damage Reduction.'},
  darkVoid:{name:'Dark Void',type:'Dark',damage:9,aoe:true,energyDrain:1,text:'Deal 9 damage to all allies. They start their next turn with 1 less Energy.'},
  regiRockTomb:{name:'Rock Tomb',type:'Fight',damage:11,weak:1,text:'Deal 11 damage and apply 1 Weak to the marked lane.'},
  regiStoneEdge:{name:'Stone Edge',type:'Fight',damage:15,text:'Deal 15 damage to the marked lane.'},
  regiBrace:{name:'Brace',type:'Incolor',reduction:4,text:'Gain 4 Damage Reduction.'},
  faultLine:{name:'Fault Line',type:'Fight',damage:17,splashDamage:4,text:'Deal 17 damage to the marked lane and 4 to allies in adjacent lanes.'},
  regiIceBeam:{name:'Ice Beam',type:'Water',damage:13,text:'Deal 13 damage to one ally.'},
  regiIcyWind:{name:'Icy Wind',type:'Water',damage:6,aoe:true,text:'Deal 6 damage to all allies.'},
  regiAmnesia:{name:'Amnesia',type:'Water',reduction:4,text:'Gain 4 Damage Reduction.'},
  glacialPulse:{name:'Glacial Pulse',type:'Water',damage:8,aoe:true,text:'Deal 8 damage to each ally. The Frostmarked ally takes 4 extra base damage.'},
  regiMetalClaw:{name:'Metal Claw',type:'Steel',damage:11,reduction:2,text:'Deal 11 damage to one ally. Gain 2 Damage Reduction.'},
  regiFlashCannon:{name:'Flash Cannon',type:'Steel',damage:14,text:'Deal 14 damage to one ally.'},
  regiIronDefense:{name:'Iron Defense',type:'Steel',reduction:4,text:'Gain 4 Damage Reduction.'},
   lockOnCannon:{name:'Lock-On Cannon',type:'Steel',damage:17,weak:1,text:'Deal 17 damage and apply 1 Weak to one ally.'},
   cobalionIronHead:{name:'Iron Head',type:'Steel',damage:12,text:'Deal 12 damage to one ally.'},
   cobalionCounterCut:{name:'Counter Cut',type:'Steel',damage:13,targetsTopAttacker:true,text:'Deal 13 damage to the ally who dealt Cobalion the most card damage this turn.'},
   cobalionGuard:{name:'Quick Guard',type:'Fight',reduction:4,text:'Gain 4 Damage Reduction.'},
   cobalionSacredSword:{name:'Sacred Sword',type:'Fight',damage:16,pierce:true,targetsTopAttacker:true,text:'Deal 16 damage to the ally who dealt Cobalion the most card damage this turn. Ignore Damage Reduction.'},
   terrakionWindup:{name:'Wind-Up',type:'Fight',text:'Prepare a heavy strike for next turn.'},
   terrakionStoneEdge:{name:'Stone Edge',type:'Fight',damage:15,text:'Deal 15 damage to one ally.'},
   terrakionStomp:{name:'Stomp',type:'Incolor',damage:14,weak:1,text:'Deal 14 damage and apply 1 Weak to one ally.'},
   terrakionFaultbreaker:{name:'Faultbreaker',type:'Fight',damage:16,splashDamage:5,splashUnlessWeak:true,text:'Deal 16 damage to one ally. If Terrakion has no Weak, deal 5 damage to allies in adjacent lanes.'},
   virizionMagicalLeaf:{name:'Magical Leaf',type:'Grass',damage:10,text:'Deal 10 damage to one ally.'},
   virizionDoubleKick:{name:'Double Kick',type:'Fight',damage:5,hits:2,text:'Deal 5 damage twice to one ally.'},
   virizionFocus:{name:'Focus Energy',type:'Incolor',nextAttackStrength:3,text:'Gain 3 Strength for the next attack.'},
   virizionLeafBlade:{name:'Leaf Blade',type:'Grass',damage:12,dodgeBonus:5,text:'Deal 12 damage to one ally, or 17 if Virizion has Dodge.'},
   dialgaDragonBreath:{name:'Dragon Breath',type:'Dragon',damage:12,weak:1,text:'Deal 12 damage and apply 1 Weak to one ally.'},
   dialgaTimeGuard:{name:'Time Guard',type:'Steel',reduction:4,text:'Gain 4 Damage Reduction.'},
   dialgaRoarOfTime:{name:'Roar of Time',type:'Dragon',damage:16,timeLock:true,text:'Deal 16 damage to one ally. Hold aside the last card played for one round if it went to the discard pile.'},
   palkiaAquaTail:{name:'Aqua Tail',type:'Water',damage:13,text:'Deal 13 damage to one ally.'},
   palkiaDragonPulse:{name:'Dragon Pulse',type:'Dragon',damage:14,text:'Deal 14 damage to one ally.'},
   palkiaAquaRing:{name:'Aqua Ring',type:'Water',heal:5,text:'Restore 5 HP.'},
   palkiaSpacialRend:{name:'Spacial Rend',type:'Dragon',damage:14,splitLanes:true,text:'Deal 14 damage to allies in the two marked lanes. The safe lane changes after each use.'},
   giratinaShadowClaw:{name:'Shadow Claw',type:'Dark',damage:12,text:'Deal 12 damage to one ally.'},
   giratinaDragonClaw:{name:'Dragon Claw',type:'Dragon',damage:14,text:'Deal 14 damage to one ally.'},
   giratinaOminousWind:{name:'Ominous Wind',type:'Dark',teamWeak:1,text:'Apply 1 Weak to all allies.'},
   giratinaEnterRift:{name:'Enter the Rift',type:'Dark',enterRift:true,text:'Enter the rift for one round. Block direct attack damage and return with Shadow Force next turn.'},
   giratinaShadowForce:{name:'Shadow Force',type:'Dark',damage:16,text:'Return from the rift and deal 16 damage to one ally.'}
};
for(const [id,bird] of Object.entries(legendaryBosses)){
  enemies[id]={...bird,legendary:true,capturable:false,pattern:bird.moves.map(move=>({kind:'move',move}))};
}
for(const [id,move] of Object.entries(raidMoves))cards[id]={...move,kind:'Raid',raidOnly:true,rosterMove:true};
Object.assign(cards,{
  sacredEmber:{name:'Sacred Ember',type:'Fire',kind:'Technique',cost:1,legendaryTechnique:true,damage:10,burnReward:true,text:'Deal 10 damage. If the target already has Burn, draw 1 card and gain 1 Energy.'},
  lightningRod:{name:'Lightning Rod',type:'Thunder',kind:'Technique',cost:1,legendaryTechnique:true,damage:8,hits:2,pierce:true,text:'Deal 8 damage twice. Ignore target Damage Reduction.'},
  glacialFocus:{name:'Glacial Focus',type:'Water',kind:'Technique',cost:1,legendaryTechnique:true,rosterMove:true,reduction:4,weak:2,draw:1,text:'Gain 4 Damage Reduction until next turn. Apply 2 Weak to the target and draw 1 card.'},
  rainbowFeather:{name:'Rainbow Feather',type:'Fire',kind:'Technique',cost:1,legendaryTechnique:true,aoe:true,allLanes:true,healAll:6,burn:2,text:'Heal all living allies for 6 HP and apply 2 Burn to all enemies.'},
  silverGale:{name:'Silver Gale',type:'Psychic',kind:'Technique',cost:1,legendaryTechnique:true,rosterMove:true,aoe:true,allLanes:true,reduction:4,draw:2,weak:1,text:'Gain 4 Damage Reduction until next turn, draw 2 cards and apply 1 Weak to all enemies.'},
  nightfallStrike:{name:'Nightfall Strike',type:'Dark',kind:'Technique',cost:1,legendaryTechnique:true,damage:11,bonus:7,text:'Deal 11 damage, or 18 if the target has Weak or Burn.'},
  stoneSweep:{name:'Stone Sweep',type:'Fight',kind:'Technique',cost:1,legendaryTechnique:true,damage:7,splashDamage:4,text:'Deal 7 damage to one enemy and 4 to enemies in adjacent lanes.'},
  frostPierce:{name:'Frost Pierce',type:'Water',kind:'Technique',cost:1,legendaryTechnique:true,damage:9,pierce:true,text:'Deal 9 damage ignoring Damage Reduction.'},
   temperedStrike:{name:'Tempered Strike',type:'Steel',kind:'Technique',cost:1,legendaryTechnique:true,rosterMove:true,damage:9,reduction:3,text:'Deal 9 damage. Gain 3 Damage Reduction.'},
   oathguard:{name:'Oathguard',type:'Steel',kind:'Technique',cost:1,legendaryTechnique:true,damage:9,pierce:true,weak:1,text:'Deal 9 damage ignoring Damage Reduction. Apply 1 Weak.'},
   stonebreaker:{name:'Stonebreaker',type:'Fight',kind:'Technique',cost:2,legendaryTechnique:true,damage:14,splashDamage:5,text:'Deal 14 damage to a target and 5 to enemies in adjacent lanes.'},
   viridianStep:{name:'Viridian Step',type:'Grass',kind:'Technique',cost:1,legendaryTechnique:true,dodge:1,draw:1,text:'Gain 1 Dodge. Draw 1 card.'}
});

// A move keeps its element across owners, evolutions, and enemy variants.
const moveTypes={
  Protect:'Incolor',Detect:'Incolor','Take Down':'Incolor','Play Rough':'Psychic','Fake Tears':'Incolor',
  Bite:'Dark','Sand Tomb':'Fight',Headbutt:'Incolor','Wing Attack':'Incolor','Leech Life':'Grass',
  Whirlpool:'Water','Iron Defense':'Steel',Aeroblast:'Incolor','Iron Head':'Steel','Clear Smog':'Dark',
  'Sonic Boom':'Incolor','Confuse Ray':'Psychic',Yawn:'Incolor',Recover:'Incolor','Mud Shot':'Fight',
  'Metal Claw':'Steel','Mud Bomb':'Fight','Earth Power':'Fight',Guard:'Incolor',Disable:'Psychic',Howl:'Incolor',
  Magnitude:'Fight',Harden:'Incolor'
};
for(const card of Object.values(cards)){
  if(Object.hasOwn(moveTypes,card.name))card.type=moveTypes[card.name];
}
function matchesMoveType(actor,type){
  return Boolean(type)&&actor.type===type;
}
const game=(()=>{const SAVE_KEY='pokemon-tacos-v1';
function shuffle(a,rng=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function activateRelic(s,id){
  if(!s)return;
  const activations=s.relicActivations??={};
  activations[id]=s.relicActivationSerial=(s.relicActivationSerial??0)+1;
}
function hasRelic(s,id){return s.relics?.includes(id)??false;}
function held(mon,id){return mon?.heldRelic===id;}
function spendRelicTrigger(s,id,scope,member){
  const combat=s.combat;
  const flags=combat[scope]??={};
  const key=member?id+':'+(member.uid??member.id):id;
  if(flags[key])return false;
  flags[key]=true;
  activateRelic(s,id);
  return true;
}
function relicPool(s,rarity){
  return Object.keys(relics).filter(id=>relics[id].rarity===rarity&&!hasRelic(s,id));
}
function rollRelic(s,rng,excluded=[],enhanced=false){
  const roll=rng();
  const order=roll<(enhanced?.45:.15)?['Rare','Uncommon','Common']:
    enhanced||roll<.5?['Uncommon','Common','Rare']:['Common','Uncommon','Rare'];
  for(const rarity of order){
    const pool=relicPool(s,rarity).filter(id=>!excluded.includes(id));
    if(pool.length)return pool[Math.floor(rng()*pool.length)];
  }
}
function canEquipRelics(s){
  return ['map','rest','mart','event','reward','relic','evolution'].includes(s.phase);
}
function returnFaintedHeldItem(s,mon){
  const id=mon.heldRelic;
  if(!id)return;
  delete mon.heldRelic;
  if(!hasRelic(s,id)||relics[id]?.kind!=='Held')return;
  const message=mon.name+' fainted. '+relics[id].name+' returned to your Bag.';
  (s.returnedHeldItems??={})[id]={message};
  log(s,message);
}
function equipRelic(s,id,uid){
  if(!canEquipRelics(s)||!hasRelic(s,id)||relics[id]?.kind!=='Held')return false;
  const next=uid===undefined?null:s.party.find(mon=>mon.uid===uid&&living(mon));
  if(uid!==undefined&&!next)return false;
  const previous=[...s.party,...pcReserves(s)].find(mon=>held(mon,id));
  if(previous===next)return true;
  const displaced=next?.heldRelic;
  if(previous){
    if(next&&displaced&&living(previous))previous.heldRelic=displaced;
    else delete previous.heldRelic;
  }
  if(next){
    next.heldRelic=id;
    if(s.returnedHeldItems)delete s.returnedHeldItems[id];
  }
  return true;
}
function addRelic(s,id){
  if(!relics[id]||hasRelic(s,id))return false;
  (s.relics??=[]).push(id);
  if(relics[id].kind==='Held'){
    const available=s.party.find(mon=>living(mon)&&!mon.heldRelic);
    if(available)available.heldRelic=id;
  }
  log(s,'Obtained '+relics[id].name+'.');
  return true;
}
function offerRelics(s,ids,next,source){
  if(!ids.length)return false;
  s.relicOffer={ids,next,source};
  s.phase='relic';
  return true;
}
function offerStarterGift(s,rng=Math.random){
  const common=shuffle(relicPool(s,'Common'),rng);
  // One of the three gifts comes from Mira's gear shelf once the Lab has stocked it.
  const shelf=shuffle(shelfItems(s.dex).filter(id=>!hasRelic(s,id)),rng)[0];
  return offerRelics(s,shelf?[...common.slice(0,2),shelf]:common.slice(0,3),'map','Starter gift');
}
function chooseRelic(s,id){
  const offer=s.relicOffer;
  if(s.phase!=='relic'||!offer?.ids.includes(id)||!addRelic(s,id))return false;
  s.phase=offer.next;
  delete s.relicOffer;
  if(offer.next==='next-floor')advance(s);
  return true;
}
function stockRelics(s,rng=Math.random,excluded=[]){
  if(!s.martRelics){
    const unavailable=[...excluded,...(s.martSold??[])];
    const first=rollRelic(s,rng,unavailable);
    s.martRelics=[first,rollRelic(s,rng,[...unavailable,first])].filter(Boolean);
    if(isExpedition(s)&&actIndex(s)>=2){
      const rare=shuffle(relicPool(s,'Rare').filter(id=>!unavailable.includes(id)&&!s.martRelics.includes(id)),rng)[0];
      if(rare)s.martRelics.push(rare);
    }
  }
  return s.martRelics;
}
function buyRelic(s,id){
  const price=relicPrices[relics[id]?.rarity];
  if(s.phase!=='mart'||!s.martRelics?.includes(id)||s.martSold?.includes(id)||!price||s.gold<price||!addRelic(s,id))return false;
  s.gold-=price;
  (s.martSold??=[]).push(id);
  return true;
}
function relicSellPrice(id){
  const rarity=relics[id]?.rarity;
  return rarity==='Boss'?75:Math.floor((relicPrices[rarity]??0)/2);
}
function sellRelic(s,id){
  const price=relicSellPrice(id);
  if(s.phase!=='mart'||!price||!hasRelic(s,id))return false;
  if(relics[id].kind==='Held')equipRelic(s,id);
  s.relics=s.relics.filter(owned=>owned!==id);
  if(s.returnedHeldItems)delete s.returnedHeldItems[id];
  if(!s.martSold?.includes(id))(s.martSold??=[]).push(id);
  s.gold+=price;
  log(s,'Sold '+relics[id].name+' for '+price+' gold.');
  return true;
}
const relicEvents=[
  {title:'The sealed field locker',text:'You recognize Mira’s initials on an old supply locker. A ranger can open it for 35 gold, the cost of replacing its broken lock.',cost:'gold'},
  {title:'The ringing waymark',text:'Mira sketched the relic inside this stone. Her notes warn that the Pokémon reaching for it will lose 10 HP.',cost:'hp'},
  {title:'The collector’s bargain',text:'A relic hunter found one of Mira’s missing tools. The price is taking a Curse card into your deck.',cost:'curse'}
];
const relicTradeGold=35,relicTradeHp=10,relicTradeCurse='rocketCurse';
function relicTradePreview(s){
  switch(s.relicEvent?.cost){
    case 'gold': return {kind:'gold',cost:relicTradeGold};
    case 'hp': return {kind:'hp',cost:relicTradeHp,payer:s.party.find(mon=>living(mon)&&mon.hp>relicTradeHp)};
    case 'curse': return {kind:'curse',card:relicTradeCurse};
  }
}
function relicEventCost(s){
  const trade=relicTradePreview(s);
  if(trade?.kind==='gold'&&s.gold<trade.cost)return 'Requires '+trade.cost+' gold';
  if(trade?.kind==='hp'&&!trade.payer)return 'Requires a living ally above '+trade.cost+' HP';
  return '';
}
function resolveRelicEvent(s,take){
  const encounter=s.relicEvent;
  if(s.phase!=='event'||!encounter)return false;
  if(take){
    if(relicEventCost(s)||!addRelic(s,encounter.id))return false;
    const trade=relicTradePreview(s);
    if(trade?.kind==='gold')s.gold-=trade.cost;
    if(trade?.kind==='hp')trade.payer.hp-=trade.cost;
    if(trade?.kind==='curse')s.deck.push(trade.card);
  }
  advance(s);
  return true;
}


function fresh(){return {version:4,phase:'setup',floor:0,party:[],deck:[],gold:0,history:[],log:[],relics:[]};}
function upgradeV1(s){if(s?.version!==1)return s;const ids={guard:'leer',leafGuard:'synthesis'};const convert=a=>a.map(id=>ids[id]||id);s.deck=convert(s.deck);if(s.reward)s.reward=convert(s.reward);for(const p of s.party){delete p.block;p.dodge=0;p.reduction=0;p.ability=pokemon[p.id].ability;p.description=pokemon[p.id].description;}if(s.combat){for(const pile of ['draw','hand','discard','exhaust'])s.combat[pile]=convert(s.combat[pile]);const e=s.combat.enemy;delete e.block;e.dodge=0;e.reduction=0;e.pattern=enemies[e.id].pattern;s.log=['Defense rules updated: Weak, Dodge, Damage Reduction and healing.'];}s.version=2;return s;}
function makeMon(id){return {id,speciesId:id,uid:id,passiveId:id,...pokemon[id],maxHp:pokemon[id].hp,ko:false};}
const MAX_STARTER_CARDS=10;
const MAX_STARTER_POINTS=12;
function getStarterDeckPoints(deckIds){
  return deckIds.reduce((sum,id)=>sum+(cards[id]?.draftPts??Infinity),0);
}
const retiredStarterCards=new Set(['tackle','leer','brace','sidestep']);
function starterCardAllowed(cardId,starterId,allowRetired=false){
  if(!allowRetired&&retiredStarterCards.has(cardId))return false;
  const card=cards[cardId], starter=pokemon[starterId];
  if(!card||!starter||card.mastery||card.lab||card.echo||card.upgraded||card.shopOnly||card.alphaOnly||card.unplayable||card.raidOnly||card.legendaryTechnique)return false;
  if(card.owner)return card.owner===starterId;
  return card.type===starter.type||['Incolor','Neutral'].includes(card.type)||['Item','Supporter'].includes(card.kind);
}
function starterCardProblem(cardId,starterId,deck,allowRetired=false){
  if(!allowRetired&&retiredStarterCards.has(cardId))return 'No longer available to draft';
  if(!starterCardAllowed(cardId,starterId,allowRetired))return 'Outside this starter’s card pool';
  const card=cards[cardId];
  if(deck.filter(id=>id===cardId).length>=card.maxCopies)return 'Copy limit reached';
  if(deck.length>=MAX_STARTER_CARDS)return '10-card limit reached';
  if(getStarterDeckPoints(deck)+card.draftPts>MAX_STARTER_POINTS)return '12-point budget reached';
  return '';
}
function canAddStarterCard(cardId,starterId,currentDeckIds){
  return !starterCardProblem(cardId,starterId,currentDeckIds);
}
function getDefaultStarterDeck(starterId){
  if(!starterIds.includes(starterId))return [];
  const mon=pokemon[starterId], deck=[];
  const preferred=mon.starterTemplate??['pokeBall',mon.signature,...mon.moves,...mon.moves,'potion','campSupplies','research'];
  for(const id of preferred)if(canAddStarterCard(id,starterId,deck))deck.push(id);
  return deck;
}
function start(id='growlithe',deck=getDefaultStarterDeck(id)){
  if(!starterIds.includes(id)||!Array.isArray(deck)||!deck.length)return;
  // Existing saved decks can still use retired cards within the normal limits.
  if(!deck.every((card,index)=>!starterCardProblem(card,id,deck.slice(0,index),true)))return;
  const s=fresh();
  s.party=[makeMon(id)];
  s.runStarter=id;
  s.runSummary={complete:true,damage:0,species:{}};
  s.deck=[...deck];
  s.route=generateRoute();
  s.phase='map';
  return s;
}

function recordStarterRun(s){
  if(!s.runStarter)return;
  s.dex??={wins:0,species:{}};
  s.dex.starterRuns??={};
  const stats=s.dex.starterRuns[s.runStarter]??={runs:0,wins:0,bestFloor:0};
  stats.runs++;
  stats.bestFloor=Math.max(stats.bestFloor,1);
}
function updateStarterRunStats(s,won=false){
  const stats=s.dex?.starterRuns?.[s.runStarter];
  if(!stats)return;
  stats.bestFloor=Math.max(stats.bestFloor,Math.min(totalFloors(s),s.floor+1));
  if(won&&!s.starterRunWon){stats.wins++;s.starterRunWon=true;}
}
function runSummary(s){
  return s.runSummary??={complete:false,damage:0,species:{}};
}
function recordRunSpecies(s,id,field){
  const summary=runSummary(s);
  const species=summary.species[id]??={knockouts:0,catches:0};
  species[field]++;
}
function log(s,t){s.log=[t,...s.log].slice(0,120);}
function statuses(o){delete o.burnSource;o.dodge=0;o.reduction=0;o.burn=0;o.weak=0;o.strength=0;o.tempStrength=0;}
function draw(s,n,recipient){
  const c=s.combat;
  const pile=recipient&&c.trainerPiles&&c.activeTrainer!==recipient.uid?c.trainerPiles[recipient.uid]:c;
  if(!pile)return;
  for(let i=0;i<n;i++){
    if(!pile.draw.length){pile.draw=shuffle(pile.discard);pile.discard=[];}
    if(!pile.draw.length)break;
    pile.hand.push(pile.draw.pop());
  }
}
const trainerFields=['draw','hand','discard','exhaust','energy','researchDiscard'];
function actForTrainer(s,uid,action){
  const c=s.combat;
  const pile=c?.trainerPiles?.[uid];
  if(!pile)return false;
  const shared=trainerFields.map(key=>c[key]);
  c.activeTrainer=uid;
  for(const key of trainerFields)c[key]=pile[key];
  try{return action();}
  finally{
    for(const [index,key] of trainerFields.entries()){
      pile[key]=c[key];
      c[key]=shared[index];
    }
    delete c.activeTrainer;
  }
}
function isSupportEnemy(type,index,count,alpha){
  return !alpha&&(index>0||type==='wild'&&count>1);
}
function supportAttackDamage(value){
  return Math.max(1,Math.ceil(value*.6));
}
function enemyCount(floor, encounter, roll=Math.random(),longRun=false) {
  if(encounter==='boss')return longRun?1:3;
  if(encounter==='doubleElite')return roll<.7?2:3;
  if(encounter==='trainer')return 2;
  if(encounter==='elite')return roll<.18?1:floor>=13&&roll<.65?3:2;
  if(longRun&&floor>=13)return 3;
  if (floor<3) return floor===2 && roll<.2 ? 2 : 1;
  if (floor<8) return floor>=6 && roll<.1 ? 3 : roll<.6 ? 2 : 1;
  return roll<.45 ? 3 : 2;
}
function living(mon) { return mon && !mon.ko && mon.hp>0; }
function upgradeSave(save) {
  const s=upgradeV1(save);
  if(!s)return s;
  delete s.recruitCut;
  s.relics??=[];
  // Revise future nodes in expeditions created before the Caverns overhaul.
  if(s.route?.length===50){
    const updates=[[16,'elite','mart'],[18,'mart','elite'],[20,'elite','mart'],[23,'mart','elite'],[24,'elite','wild']];
    for(const [floor,before,after] of updates){
      if(floor-1<s.floor||(floor-1===s.floor&&s.phase!=='map'))continue;
      const row=s.route[floor-1];
      const node=row.find(node=>node.type===before);
      if(node&&!row.some(node=>node.type===after&&after!=='wild'))node.type=after;
    }
  }
  for(const mon of [...s.party,...pcReserves(s),...(s.combat?.captures??[])]){
    mon.speciesId??=mon.id;
    mon.uid??=mon.id;
    mon.passiveId??=mon.id;
    if(!living(mon))returnFaintedHeldItem(s,mon);
  }
  const opponents=s.combat?.enemies??[];
  if(isExpedition(s))planRouteBosses(s.route,Math.random,s.floor,s.node==='boss'?opponents[0]?.id:undefined);
  for(const [index,enemy] of opponents.entries()){
    if(enemy.id==='moltres'){
      enemy.description=enemies.moltres.description;
      if(Object.keys(s.combat.turnItems??{}).some(key=>key.startsWith('flameBody:')))s.combat.turnItems.flameBody=true;
    }
    enemy.support??=isSupportEnemy(s.node,index,opponents.length,enemy.alpha||enemy.legendary);
    if(!Array.isArray(enemy.resistances))continue;
    enemy.resistance=enemies[enemy.id]?.resistance??enemy.resistance??enemy.resistances[0]??null;
    delete enemy.resistances;
  }
  s.caughtFamilies??=[...new Set([...s.party,...pcReserves(s),...(s.combat?.captures??[])]
    .map(mon=>speciesFamily(mon.id)).filter(id=>!isStarterFamily(id)))];
  if(['map','rest','mart','event','reward','relic','evolution','victory'].includes(s.phase)){
    retireKnockedOut(s);
    pruneUnavailableCards(s);
  }
  if(s.version!==2&&s.version!==3)return s;
  for(const mon of s.party) mon.type=pokemon[mon.id].type;
  if(s.combat?.enemy){
    const c=s.combat;
    c.enemies=[{...c.enemy,...{type:enemies[c.enemy.id].type,label:enemies[c.enemy.id].label},target:s.active}];
    c.target=0;
    c.attackedBy=c.attacked?[s.active]:[];
    delete c.enemy;
    delete c.attacked;
  }
  delete s.active;
  s.version=4;
  return s;
}
function speciesFamily(id){
  while(pokemon[id]?.evolvesFrom)id=pokemon[id].evolvesFrom;
  return id;
}
function isStarterFamily(id){
  return playableStarterIds.includes(speciesFamily(id));
}
const retiredWildFamilies=new Set(['klink','drowzee']);
const encounterWindows={
  starly:[1,8],staravia:[9,12],mareep:[6,12],flaaffy:[14,18],mienfoo:[3,8],mienshao:[9,12],
  whismur:[14,18],loudred:[19,25],ponyta:[14,18],rapidash:[19,25],shroomish:[14,18],breloom:[19,25],
  salamence:[40,49],garchomp:[40,49],hydreigon:[40,49],ursaluna:[40,49]
};
const CAUGHT_FAMILY_WEIGHT=.35;
function totalFloors(s){return s.route?.length??floors.length;}
function isExpedition(s){return totalFloors(s)>floors.length;}
function actList(s){return isExpedition(s)?acts:[legacyAct];}
function actIndex(s){
  const list=actList(s),index=list.findIndex(act=>s.floor+1<=act.last);
  return index<0?list.length-1:index;
}
function currentAct(s){return actList(s)[actIndex(s)];}
function plannedBoss(s,act=currentAct(s)){
  const id=s.route?.[act.last-1]?.find(node=>node.type==='boss')?.bossId;
  return act.bosses?.includes(id)?id:undefined;
}
function cavernWildCount(s,floor,index){
  const cavern=acts[1], offset=floor+1-cavern.first;
  if(!isExpedition(s)||offset<0||floor+1>=cavern.last)return;
  if(offset<3)return 2;
  if(offset<5&&(index===undefined||index===s.route[floor].findIndex(node=>node.type==='wild')))return 2;
  return 3;
}
function isFinalBattle(s){return s.floor+1===totalFloors(s)&&s.node==='boss';}
function isCavernAlpha(s,type=s.node){return type==='elite'&&isExpedition(s)&&acts[1].elites.includes(s.floor+1);}
function isRuinsGuardian(s,type=s.node){return type==='elite'&&isExpedition(s)&&acts[2].elites.includes(s.floor+1);}
function isBossMilestone(s){return s.node==='boss'||!isExpedition(s)&&s.floor===5&&s.node==='trainer';}
function isMilestone(s){return isBossMilestone(s)||isCavernAlpha(s)||isRuinsGuardian(s);}
function battleGold(s){
  return s.combat?.goldEarned??(isFinalBattle(s)?100:s.node==='boss'?75:['elite','doubleElite'].includes(s.node)?40:25);
}
function randomWild(s,base,evolved,rng,stageBias=s.floor<8?.65:.25){
  const roll=rng();
  const baseChance=!base.length?0:evolved.length?stageBias:1;
  const useBase=roll<baseChance;
  const candidates=useBase?base:evolved;
  const fraction=useBase?roll/baseChance:(roll-baseChance)/(1-baseChance);
  const history=new Set(s.caughtFamilies??[]);
  const weights=candidates.map(id=>history.has(speciesFamily(id))?CAUGHT_FAMILY_WEIGHT:1);
  let remaining=fraction*weights.reduce((total,weight)=>total+weight,0);
  for(const [index,id] of candidates.entries()){
    remaining-=weights[index];
    if(remaining<0)return id;
  }
  return candidates.at(-1);
}
function encounterRoster(floor,act,type){
  const available=id=>{
    const family=speciesFamily(id);
    const [first,last]=encounterWindows[id]??[1,Infinity];
    return !isStarterFamily(id)&&!retiredWildFamilies.has(family)&&floor+1>=first&&floor+1<=last;
  };
  const wild=wildRoster.map(([id])=>id).filter(id=>available(id)&&(act===2||!ruinsBaseIds.has(id)));
  const evolved=floor<4?[]:evolvedRoster.map(([id])=>id).filter(id=>available(id)&&
    (act>=2||!ruinsEvolvedIds.has(id))&&(!stageTwoIds.has(id)||act>2||act===2&&floor+1>=acts[2].elites[1])&&
    (id!=='metagross'||type==='wild'));
  return {wild,evolved};
}
function wildPools(floor,act,wild,evolved){
  const lateCavern=act===1&&floor>=18;
  const base=act===1?wild.filter(id=>cavernBaseIds.has(id)):act===2?wild.filter(id=>ruinsBaseIds.has(id)):
    act===0?wild.filter(id=>!cavernBaseIds.has(id)):[];
  const advanced=evolved.filter(id=>act===1?cavernEvolvedIds.has(id)===lateCavern:act>0||!cavernEvolvedIds.has(id));
  if(lateCavern)base.push(...evolved.filter(id=>!cavernEvolvedIds.has(id)));
  return {base,advanced};
}
function captureHabitats(){
  const habitats={};
  for(const [actIndex,act] of acts.entries()){
    for(let floor=act.first-1;floor<act.last-1;floor++){
      const {wild,evolved}=encounterRoster(floor,actIndex,'wild');
      const {base,advanced}=wildPools(floor,actIndex,wild,evolved);
      const candidates=[...base.filter(id=>floor>=2||enemies[id].hp<=48),...advanced];
      for(const id of candidates){
        if(!enemies[id].capturable)continue;
        const locations=habitats[id]??=[];
        if(locations.at(-1)?.act!==actIndex+1)locations.push({act:actIndex+1,floor:floor+1});
        if(encounterWindows[id]?.[1]<act.last-1)locations.at(-1).last=floor+1;
      }
    }
  }
  return habitats;
}
// Later regions gain HP to keep pace with card upgrades.
const regionHpScale=[1,1.2,1.38,1.5];
function beginBattle(s,type,rng=Math.random) {
  pruneUnavailableCards(s);
  const long=isExpedition(s), act=actIndex(s);
  const cavernAlpha=isCavernAlpha(s,type), guardian=isRuinsGuardian(s,type);
  const ruins=long&&act===2, deepRuins=ruins&&s.floor+1>=acts[2].elites[1];
  const roll=rng();
  const wildCount=type==='wild'?cavernWildCount(s,s.floor,s.lane):undefined;
  let count=wildCount??(cavernAlpha||guardian?(roll<.5?2:3):enemyCount(s.floor,type,roll,long));
  if(s.coop&&type==='wild'){
    count=s.coop.size===3&&s.floor>=2&&(count===3||s.floor%2===0)?3:2;
  }
  const {wild,evolved}=encounterRoster(s.floor,act,type);
  const cavern=long&&act===1, lateCavern=cavern&&s.floor>=18;
  const elite=['elite','doubleElite'].includes(type);
  const raid=long&&type==='boss';
  const alphaCount=type==='doubleElite'?2:elite||type==='boss'||type==='trainer'?1:0;
  const bossPool=raid?currentAct(s).bosses.filter(id=>enemies[id]):[];
  const catchable=wild.concat(evolved).filter(id=>enemies[id].capturable);
  const lineup=bossPool.length?[plannedBoss(s)??bossPool[Math.floor(rng()*bossPool.length)]]:[];
  while(lineup.length<count){
    let {base,advanced}=wildPools(s.floor,act,wild,evolved);
    if(cavernAlpha&&lineup.length===0){base=catchable;advanced=[];}
    // Let most regular Ruins encounters draw their lead from the full local encounter pool.
    if(ruins&&lineup.length===0&&(guardian||roll<.35)){
      advanced=guardian?(deepRuins?['aggron','bronzong','claydol']:['claydol','metang','bronzong']):
        evolved.filter(id=>['claydol','metang','bronzong','lairon','ferrothorn','aggron','metagross'].includes(id));
      if(guardian)base=[];
    }
    base=base.filter(id=>!lineup.includes(id));
    advanced=advanced.filter(id=>!lineup.includes(id));
    if(lineup.length<alphaCount&&!cavernAlpha){
      const available=id=>!s.party.some(mon=>mon.id===id);
      if(base.some(available)||advanced.some(available)){base=base.filter(available);advanced=advanced.filter(available);}
    }
    if(s.floor<2&&lineup.length===0)base=base.filter(id=>enemies[id].hp<=48);
    lineup.push(randomWild(s,base,advanced,rng,cavern?(lateCavern?.2:.65):undefined));
  }
  const pack=lineup.map((id,index)=>{
    const template=enemies[id];
    const alpha=index<alphaCount&&!template.legendary;
    const raidLead=raid&&index===0;
    const support=isSupportEnemy(type,index,count,alpha||template.legendary);
    const hpScale=cavernAlpha&&alpha?1:regionHpScale[act];
    const alphaMultiplier=alpha?(cavernAlpha?(s.floor+1===acts[1].elites[0]?1.3:1.55):guardian?1.22:
      raidLead?1.7:type==='boss'?1.55:type==='doubleElite'?1.2:elite?1.4:1.3):1;
    const packMultiplier=long&&elite&&!alpha ? .78 : 1;
    const bossScale=s.coop&&template.legendary?(s.coop.size===3?1.65:1.25):1;
    const hp=template.legendary?Math.ceil(template.hp*bossScale):Math.ceil(template.hp*hpScale*alphaMultiplier*packMultiplier);
    const pattern=support?template.pattern.map(action=>action.kind==='attack'?{...action,value:supportAttackDamage(action.value)}:action):[...template.pattern];
    if(alpha&&!raidLead)pattern.push({kind:'move',move:alphaCards[template.type]});
    const mon={...template,capturable:template.capturable,id,hp,maxHp:hp,pattern,support,step:0,target:0,
      power:template.legendary?template.power??0:cavernAlpha&&alpha?0:act+(raid?1:0),
      ...((cavernAlpha||guardian)&&alpha?{captureHpDivisor:2}:{}),
      ...(alpha?{alpha:true,alphaMultiplier:hpScale*alphaMultiplier,label:(raidLead?'Raid ':'Alpha ')+template.name}: {})};
    if(raidLead)mon.raidSignature=template.legendary?template.signature:pokemon[id]?.signature??alphaCards[template.type];
    statuses(mon);
    return mon;
  });
  for(const mon of s.party){
    statuses(mon);
    delete mon.sashUsed;
    delete mon.sashActive;
    delete mon.sitrusUsed;
    delete mon.balloonPopped;
  }
  s.combat={enemies:pack,target:0,draw:shuffle(s.deck,rng),hand:[],discard:[],exhaust:[],energy:3,turn:1,attackedBy:[],partyOrder:s.party.map(mon=>mon.uid??mon.id)};
  if(s.coop){
    s.combat.trainerPiles=Object.fromEntries(s.party.map(mon=>[mon.uid,
      {draw:shuffle(s.coop.decks[mon.uid],rng),hand:[],discard:[],exhaust:[],energy:0,ready:false}]));
  }
  s.log=[];
  s.phase='combat';
  applyOpeningRelics(s,rng);
  turnStart(s);
  if(s.phase==='combat'&&long&&act===1&&[17,22].includes(s.floor+1)){
    const exposed=s.party.filter(living).sort((a,b)=>a.hp-b.hp)[0];
    if(exposed){exposed.burn++;log(s,'Cavern steam applies 1 Burn to '+exposed.name+'.');}
  }
  log(s,pack.map(mon=>mon.label||mon.name).join(', ')+(pack.length===1?' approaches!':' approach!'));
}
function applyOpeningRelics(s,rng){
  const opponents=s.combat.enemies.filter(living);
  for(const id of ['pokeFlute','rivalsChallenge']){
    if(!hasRelic(s,id))continue;
    if(id==='pokeFlute')for(const mon of s.party.filter(living))mon.weak=Math.max(0,mon.weak-1);
    if(id==='rivalsChallenge')for(const mon of opponents){mon.strength++;mon.rivalOpeningStrength=true;}
    if(opponents.length)applyWeak(s,opponents[Math.floor(rng()*opponents.length)],1);
    activateRelic(s,id);
  }
}
function gainDefense(s,mon,key,amount){
  if(amount<=0||!living(mon))return;
  const extra=held(mon,'lightClay')&&spendRelicTrigger(s,'lightClay','turnItems',mon)?1:0;
  mon[key]=(mon[key]??0)+amount+extra;
  if(extra)log(s,'Light Clay grants '+mon.name+' an extra '+(key==='dodge'?'Dodge.':'Damage Reduction.'));
}
function cardDiscard(s,uid){
  const c=s.combat;
  return c.trainerPiles?.[uid]?.discard??c.discard;
}
function timeLockCandidate(s){
  const last=s.combat.lastPlayedCard;
  return last&&cardDiscard(s,last.uid)[last.index]===last.id?last:null;
}
function sealLastCard(s){
  const last=timeLockCandidate(s);
  const c=s.combat;
  if(!last||c.timeLockedCard)return;
  const [id]=cardDiscard(s,last.uid).splice(last.index,1);
  c.timeLockedCard={id,uid:last.uid,returnTurn:c.turn+2};
  log(s,'Time Lock holds '+cards[id].name+' aside for the next round.');
}
function turnStart(s){
  const c=s.combat;
  log(s,'Turn '+c.turn);
  delete c.lastPlayedCard;
  if(c.timeLockedCard&&c.turn>=c.timeLockedCard.returnTurn){
    const {id,uid}=c.timeLockedCard;
    cardDiscard(s,uid).push(id);
    delete c.timeLockedCard;
    log(s,cards[id].name+' returns to the discard pile.');
  }
  const energyItems=s.party.filter(mon=>living(mon)&&['lifeOrb','choiceBand','choiceScarf','powerAnklet','laggingTail'].includes(mon.heldRelic));
  const trainers=['townMap','bicycle','machoBrace'].filter(id=>hasRelic(s,id)&&(id==='machoBrace'||c.turn===1));
  c.turnEnergy=Math.max(0,3+energyItems.length+trainers.length-(c.nextEnergyDrain??0))+(c.whistleEnergy??0)+(c.nextTurnEnergy??0);
  delete c.nextTurnEnergy;
  for(const id of trainers)activateRelic(s,id);
  delete c.nextEnergyDrain;
  for(const mon of energyItems)activateRelic(s,mon.heldRelic);
  c.energy=c.turnEnergy;
  c.attackedBy=[];
  c.choiceLocks={};
  c.shellHealed={};
  c.cardsPlayed=0;
  c.turnItems={};
  delete c.lastOwnedActor;
  delete c.whistleEnergy;
  delete c.roundEnding;
  for(const enemy of c.enemies){
    if(c.turn>1&&enemy.rivalOpeningStrength){
      enemy.strength=Math.max(0,enemy.strength-1);
      delete enemy.rivalOpeningStrength;
    }
    if(enemy.id==='hooh')enemy.tookWaterDamage=false;
    if(enemy.id==='lugia')enemy.multiscaleSpent=false;
    if(enemy.id==='cobalion')enemy.counterDamage={};
    if(enemy.id==='virizion'&&living(enemy)&&c.turn%2===0&&enemy.dodge===0){
      enemy.dodge=1;
      log(s,'Verdant Step grants Virizion 1 Dodge.');
    }
    if(enemy.id==='articuno')enemy.reduction+=c.turn===1?3:c.turn%2===0?2:0;
    if(enemy.id==='registeel'&&enemy.weak<2){
      enemy.temperedArmor=3;
      enemy.reduction+=enemy.temperedArmor;
    }
  }
  for(const mon of s.party)delete mon.sashActive;
  for(const p of s.party)p.reduction=0;
  for(const mon of s.party.filter(living)){
    const strength=c.nextTurnStrength?.[mon.uid??mon.id];
    if(strength){
      mon.strength+=strength;
      log(s,mon.name+' gains '+strength+' Strength from Dig.');
    }
    if(mon.id==='squirtle')gainDefense(s,mon,'reduction',2);
    if(held(mon,'assaultVest')){
      gainDefense(s,mon,'reduction',3);
      activateRelic(s,'assaultVest');
    }
    if(held(mon,'flameOrb')){
      mon.strength++;
      const damage=takeDamage(mon,2,false,s);
      activateRelic(s,'flameOrb');
      log(s,'Flame Orb: '+mon.name+' gains 1 Strength and takes '+damage+' damage.');
    }
  }
  delete c.nextTurnStrength;
  if(s.party.some(mon=>!mon.ko&&mon.hp<=0))check(s);
  if(s.phase!=='combat')return;
  if(c.turn===1)for(const mon of s.party.filter(living)){
    if(mon.ability!=='Illusion')continue;
    gainDefense(s,mon,'dodge',1);
    log(s,'Illusion grants '+mon.name+' 1 Dodge.');
  }
  const allies=s.party.map((p,i)=>living(p)?i:-1).filter(i=>i>=0);
  c.enemies.forEach((mon,i)=>{
    const reachable=isExpedition(s)&&s.floor>=18?allies.filter(j=>inReach(c.enemies,i,s.party,j)):null;
    mon.target=reachable?.sort((a,b)=>s.party[a].hp-s.party[b].hp)[0]??allies[(c.turn-1+i)%allies.length];
    if(mon.id==='regirock'){
      const occupied=[1,0,2].filter(slot=>allies.some(i=>lane(s.party,i)===slot));
      mon.markedLane=occupied[(c.turn-1)%occupied.length];
    }
  });
  if(isExpedition(s)&&actIndex(s)===1&&s.floor>=18&&s.node==='wild')spreadWildAttacks(s,allies);
  if(c.trainerPiles){
    for(const mon of s.party){
      const pile=c.trainerPiles[mon.uid];
      pile.energy=living(mon)?2:0;
      pile.ready=!living(mon);
      if(living(mon))draw(s,5,mon);
    }
    return;
  }
  const extra=[];
  if(c.turn===1)for(const mon of s.party.filter(mon=>living(mon)&&held(mon,'quickClaw'))){
    let drawn=0;
    for(let index=c.draw.length-1;index>=0&&drawn<2;index--){
      const id=c.draw[index],card=cards[id];
      if(!card||!ownsCard(mon,card)&&!mon.moves?.includes(id))continue;
      extra.push(c.draw.splice(index,1)[0]);
      drawn++;
    }
    if(drawn){
      activateRelic(s,'quickClaw');
      log(s,'Quick Claw: '+mon.name+' draws '+drawn+' extra '+(drawn===1?'card.':'cards.'));
    }
  }
  draw(s,5);
  c.hand.push(...extra);
  if(c.turn===1&&hasRelic(s,'bicycle')&&(s.floor+1)%2===1)draw(s,1);
  if(c.turn===1&&hasRelic(s,'professorsResearch')){
    draw(s,2);
    c.researchDiscard=c.hand.length>0;
    if(c.researchDiscard){
      activateRelic(s,'professorsResearch');
      log(s,'Professor’s Research: choose one card to discard.');
    }
  }
}
function discardResearchCard(s,index){
  const c=s.combat;
  if(s.phase!=='combat'||!c?.researchDiscard||!Number.isInteger(index)||!c.hand[index])return false;
  const [id]=c.hand.splice(index,1);
  c.discard.push(id);
  delete c.researchDiscard;
  const source=c.discardSource??'Professor’s Research';
  delete c.discardSource;
  log(s,source+' discards '+cards[id].name+'.');
  return true;
}
function spreadWildAttacks(s,allies){
  const enemies=s.combat.enemies;
  const attackers=enemies.flatMap((mon,i)=>{
    if(!living(mon)||intent(s,mon).kind!=='attack')return [];
    const reachable=allies.filter(j=>inReach(enemies,i,s.party,j)).sort((a,b)=>s.party[a].hp-s.party[b].hp);
    return reachable.length?[{mon,reachable}]:[];
  }).sort((a,b)=>a.reachable.length-b.reachable.length);
  const assigned={};
  for(const {mon,reachable} of attackers){
    mon.target=reachable.find(i=>(assigned[i]??0)<2)??reachable[0];
    assigned[mon.target]=(assigned[mon.target]??0)+1;
  }
}
const RAID_AWAKENING_PERCENT=50;
function reachedRaidAwakening(enemy){return enemy.hp*100<=enemy.maxHp*RAID_AWAKENING_PERCENT;}
function plannedEnemyAction(s,enemy){
  if(inShadowRift(s,enemy))return {kind:'move',move:enemy.raidSignature,raidSignature:true};
  const shifted=enemy.raidSignature&&(enemy.phaseShifted||!enemy.legendary&&reachedRaidAwakening(enemy));
  const freshShift=enemy.legendary?enemy.signaturePending:!enemy.phaseShifted;
  const signatureReady=shifted&&s.combat.turn-(enemy.signatureTurn??-Infinity)>=(enemy.signatureInterval??1);
  const signature=signatureReady&&(enemy.id==='terrakion'?enemy.step%2===1:freshShift||enemy.step%2===0);
  const pattern=enemy.pattern.filter(action=>!enemy.exhaustedMoves?.includes(action.move));
  if(signature&&enemy.id==='giratina')return {kind:'move',move:'giratinaEnterRift'};
  return signature?{kind:'move',move:enemy.raidSignature,raidSignature:true,phaseShift:!enemy.legendary&&!enemy.phaseShifted}:pattern[enemy.step%pattern.length];
}
function inShadowRift(s,enemy){
  return enemy.id==='giratina'&&enemy.riftReturnTurn!==undefined&&enemy.riftReturnTurn===s?.combat?.turn;
}
function splitAttackLanes(enemy){
  const safe=[0,2,1][(enemy.rendCount??0)%3];
  return [0,1,2].filter(slot=>slot!==safe);
}
function intent(s,enemy=s.combat.enemies[s.combat.target],includeSwap=true) {
  const pair=includeSwap?enemySwapPlan(s):null;
  const index=s.combat.enemies.indexOf(enemy);
  if(pair?.includes(index))return {kind:'swap',partner:pair.find(slot=>slot!==index)};
  const action=plannedEnemyAction(s,enemy);
  if(action.kind!=='move')return action.kind==='attack'?{...action,value:action.value+(enemy.power||0)}:action;
  const move=cards[action.move];
  const hitLanes=move.splitLanes?splitAttackLanes(enemy):undefined;
  const ally=enemyTarget(s,enemy,{...action,hitLanes});
  const baseDamage=moveDamage(move,enemy,ally);
  const value=move.damage
    ?(enemy.support?supportAttackDamage(baseDamage):baseDamage)+(enemy.alpha?2:0)+(enemy.power||0)
    :baseDamage;
  const splashDamage=move.splashUnlessWeak&&enemy.weak>0?0:move.splashDamage;
  return {...action,kind:move.damage?'attack':'move',value,...(splashDamage?{splashDamage}:{}),...(hitLanes?{hitLanes}:{})};
}
function enemySwapPlan(s){
  const c=s.combat;
  if(!c||c.turn<2||c.enemySwapped||c.enemies.some(mon=>mon.raidSignature&&living(mon)))return null;
  const middle=c.enemies.findIndex((mon,i)=>living(mon)&&lane(c.enemies,i)===1);
  if(middle<0)return null;
  const lead=c.enemies[middle];
  const candidates=c.enemies.map((mon,i)=>({mon,i})).filter(({mon,i})=>
    i!==middle&&living(mon)&&Math.abs(lane(c.enemies,middle)-lane(c.enemies,i))===1);
  const reach=i=>s.party.filter((mon,j)=>living(mon)&&inReach(c.enemies,i,s.party,j)).length;
  const partner=candidates.find(({i})=>reach(i)===0&&reach(middle)>0)||
    candidates.find(({mon})=>lead.hp*2<=lead.maxHp&&mon.hp/mon.maxHp>lead.hp/lead.maxHp);
  return partner?[middle,partner.i]:null;
}
function enemyTarget(s,enemy,action){
  if(enemy.id==='regirock')return s.party.find((mon,i)=>living(mon)&&lane(s.party,i)===enemy.markedLane);
  if(enemy.id==='palkia'&&cards[(action??plannedEnemyAction(s,enemy)).move]?.splitLanes){
    const hitLanes=action?.hitLanes??splitAttackLanes(enemy);
    return s.party.find((mon,i)=>living(mon)&&hitLanes.includes(lane(s.party,i)));
  }
  const options=s.party.filter((mon,i)=>living(mon)&&inReach(s.combat.enemies,s.combat.enemies.indexOf(enemy),s.party,i));
  const preferred=options.includes(s.party[enemy.target])?s.party[enemy.target]:options[0];
  if(enemy.id!=='cobalion'||!cards[(action??plannedEnemyAction(s,enemy)).move]?.targetsTopAttacker)return preferred;
  const damage=mon=>enemy.counterDamage?.[mon.uid??mon.id]??0;
  return options.reduce((lead,mon)=>damage(mon)>damage(lead)?mon:lead,preferred);
}
function lane(team,index){
  if(living(team[index])&&(!team.some((mon,slot)=>slot!==index&&living(mon))||index===2&&!living(team[0])))return 1;
  return [1,2,0][index];
}
function splashTargets(team,primary){
  const slot=lane(team,team.indexOf(primary));
  return [primary,...team.filter((mon,i)=>mon!==primary&&living(mon)&&Math.abs(lane(team,i)-slot)===1)];
}
function ruinsWard(s){
  if(s?.phase!=='combat'||actIndex(s)!==2)return;
  const wardLane=[1,2,0][(s.combat.turn-1)%3];
  const member=s.party.find((mon,index)=>living(mon)&&lane(s.party,index)===wardLane);
  return {lane:wardLane,member,amount:4};
}
function inReach(fromTeam,from,toTeam,to){
  return from>=0&&to>=0&&Math.abs(lane(fromTeam,from)-lane(toTeam,to))<=1;
}
function switchAdjacent(s,from,to){return swapAllies(s,from,to,1);}
function swapAllies(s,from,to,cost){
  if(s.phase!=='combat'||s.combat.researchDiscard||s.combat.energy<cost||Math.abs(lane(s.party,from)-lane(s.party,to))!==1||
     !living(s.party[from])||!living(s.party[to]))return false;
  [s.party[from],s.party[to]]=[s.party[to],s.party[from]];
  const swap=i=>i===from?to:i===to?from:i;
  s.combat.attackedBy=s.combat.attackedBy.map(swap);
  for(const enemy of s.combat.enemies)enemy.target=swap(enemy.target);
  s.combat.energy-=cost;
  log(s,s.party[from].name+' and '+s.party[to].name+' swap lanes'+(cost?' for 1 Energy':'')+'.');
  return true;
}
function selectEnemy(s,i){
  if(s.phase==='combat'&&living(s.combat.enemies[i])) s.combat.target=i;
}
function moveCategory(card){
  if(!['Attack','Skill','Signature','Alpha','Technique'].includes(card.kind))return null;
  return card.damage?'Attack':'Skill';
}
function hauntingEchoIndex(s,actor){
  const c=s.combat;
  if(!c||!living(actor)||(actor.passiveId??actor.id)!=='phantump'||c.hauntingEchoTurn===c.turn)return -1;
  return c.discard.findLastIndex(id=>{
    const card=cards[id];
    return card&&ownsCard(actor,card)&&moveCategory(card)==='Attack';
  });
}
function cardActors(s,card,enemySlot,ignoreChoice=false){
  if(card.unplayable)return [];
  const category=moveCategory(card);
  return s.party.filter((mon,i)=>{
    const eligible=card.alphaOnly?mon.alpha&&mon.type===card.type:
      card.owner?ownsCard(mon,card):card.type==='Incolor'||mon.type===card.type;
    if(!living(mon)||!eligible)return false;
    const lock=held(mon,'choiceBand')&&s.combat?.choiceLocks?.[mon.uid??mon.id];
    if(!ignoreChoice&&category){
      if(lock&&category!==lock)return false;
      if(held(mon,'choiceScarf')&&category==='Attack')return false;
      if(held(mon,'assaultVest')&&category==='Skill')return false;
      if(held(mon,'laggingTail')&&category==='Attack'&&s.combat?.attackedBy.includes(i))return false;
    }
    if(card.capture||card.allLanes||!(card.damage||card.burn||card.weak||card.clearStrength)||!s.combat)return true;
    return s.combat.enemies.some((enemy,j)=>living(enemy)&&(card.aoe||enemySlot===undefined||j===enemySlot)
      &&inReach(s.party,i,s.combat.enemies,j));
  });
}
function cardActor(s,card,slot,enemySlot){
  const eligible=cardActors(s,card,enemySlot);
  return slot===undefined?eligible[0]:eligible.find(mon=>mon===s.party[slot]);
}
function scarfDiscount(s,card,actor){
  return held(actor,'silkScarf')&&card.type==='Incolor'&&moveCategory(card)==='Attack'&&
    !s.combat?.turnItems?.['silkScarf:'+(actor.uid??actor.id)];
}
function cardEnergy(s,card,actor){
  return Math.max(0,card.cost-(scarfDiscount(s,card,actor)?1:0));
}
function affordableActors(s,card,enemySlot){
  return cardActors(s,card,enemySlot).filter(mon=>cardEnergy(s,card,mon)<=s.combat.energy);
}
function hasAllyEffect(card){
  return !card.rosterMove&&['heal','dodge','reduction','strength'].some(key=>card[key]>0);
}
function moveDamage(move,actor,target){
  return (move.damage||0)
    +(move.bonus&&(target?.burn||target?.weak)?move.bonus:0)
    +(move.weakBonus&&target?.weak?move.weakBonus:0)
    +(move.lowTargetBonus&&target&&target.hp*2<=target.maxHp?move.lowTargetBonus:0)
    +(move.lowActorBonus&&actor.hp*2<=actor.maxHp?move.lowActorBonus:0)
    +(actor.dodge>0?(move.dodgeBonus??0):0);
}
function attackDamage(actor,n){
  const weakened=actor.weak>0&&!held(actor,'heavyDutyBoots');
  return Math.max(0,Math.floor((n+(actor.strength||0))*(weakened?.75:1)));
}
function arenaTrapBonus(actor,target){
  return actor.ability==='Arena Trap'&&target?.weak>0?2:0;
}
function typeMatchup(target,type){
  const profile=pokemon[target.id]??enemies[target.id]??target;
  if(type&&profile.weakness===type)return 1.5;
  if(type&&profile.resistance===type)return .75;
  return 1;
}
function typedDamage(target,damage,type,actor){
  const sameTypeBonus=matchesMoveType(actor,type)?1.25:1;
  return Math.floor(damage*sameTypeBonus*typeMatchup(target,type));
}
function enemyAttackBase(enemy,target,value){
  return value+(enemy.id==='regice'&&enemy.frostmarkUid===(target.uid??target.id)?4:0);
}
function previewAttack(target,actor,value,move,s){
  const preview={...target};
  const ward=ruinsWard(s);
  if(ward?.member===target)preview.reduction=(preview.reduction??0)+ward.amount;
  const attacker={...actor};
  const forecast={party:[preview],log:[],relics:s?.relics,combat:{battleItems:{...s?.combat?.battleItems}}};
  const bonus=hasRelic(forecast,'machoBrace')?1:0;
  const base=enemyAttackBase(actor,target,value)+(attacker.nextAttackStrength??0);
  for(let hit=0;hit<(move?.hits||1)&&living(preview);hit++){
    const damage=typedDamage(preview,attackDamage(attacker,base),move?.type??attacker.type,attacker);
    const strike=resolveStrike(forecast,preview,damage+bonus,move,undefined,move?.pierce);
    if(strike.connected&&!move?.aoe&&held(preview,'poisonBarb'))attacker.weak=(attacker.weak??0)+1;
  }
  return Math.max(0,target.hp-preview.hp);
}
function eligibleForEviolite(mon){return held(mon,'eviolite')&&Boolean(evolvedSpecies(mon));}
function attackTaken(target,n,ignoreReduction){
  return Math.max(0,Math.floor(n*(eligibleForEviolite(target)?.75:1))-(ignoreReduction?0:target.reduction||0));
}
function takeDamage(target,n,indirect=false,s){
  if(n<=0||target.sashActive)return 0;
  if(indirect&&held(target,'clearAmulet')){
    activateRelic(s,'clearAmulet');
    return 0;
  }
  const before=target.hp;
  if(n>=before&&before>0&&held(target,'focusSash')&&!target.sashUsed){
    target.sashUsed=target.sashActive=true;
    target.hp=1;
    activateRelic(s,'focusSash');
  }else target.hp=Math.max(0,before-n);
  const damage=before-target.hp;
  if(s&&damage>0&&held(target,'sitrusBerry')&&!target.sitrusUsed&&living(target)&&target.hp*2<=target.maxHp){
    const woundedHp=target.hp;
    target.sitrusUsed=true;
    heal(target,8);
    activateRelic(s,'sitrusBerry');
    log(s,'Sitrus Berry restores '+(target.hp-woundedHp)+' HP to '+target.name+'.');
  }
  return damage;
}
function incomingDamage(target,n){
  if(target.dodge>0||target.sashActive||held(target,'airBalloon')&&!target.balloonPopped)return 0;
  return attackTaken(target,n,false);
}
function blockWithPokeDoll(s,target){
  if(!s?.combat||!hasRelic(s,'pokeDollRelic')||(target&&!s.party.includes(target))||
     !spendRelicTrigger(s,'pokeDollRelic','battleItems'))return false;
  log(s,'Poké Doll protects '+(target?.name??'the party')+'.');
  return true;
}
function resolveHit(target,n,ignoreReduction=false,s,ignoreDodge=false){
  if(n<=0||target.sashActive)return 0;
  if(!ignoreDodge&&target.dodge>0){target.dodge--;return 0;}
  if(held(target,'airBalloon')&&!target.balloonPopped){
    target.balloonPopped=true;
    activateRelic(s,'airBalloon');
    if(s)log(s,'Air Balloon pops and protects '+target.name+'.');
    return 0;
  }
  if(blockWithPokeDoll(s,target))return 0;
  if(eligibleForEviolite(target))activateRelic(s,'eviolite');
  let damage=attackTaken(target,n,ignoreReduction);
  if(bossShellClosed(s,target))damage=Math.max(0,damage-3);
  if(target.id==='lugia'&&!target.multiscaleSpent){
    target.multiscaleSpent=true;
    damage=Math.floor(damage*.5);
  }
  return takeDamage(target,damage,false,s);
}
function shareExperience(s,source){
  if(!source)return;
  if(living(source)&&hasRelic(s,'trainersWhistle')&&spendRelicTrigger(s,'trainersWhistle','battleItems')){
    if(s.combat.roundEnding)s.combat.whistleEnergy=1;
    else s.combat.energy++;
    log(s,'Trainer’s Whistle grants 1 Energy.');
  }
  if(!hasRelic(s,'expShare'))return;
  const allies=s.party.filter(mon=>mon!==source&&living(mon));
  for(const mon of allies)mon.strength=(mon.strength??0)+1;
  if(allies.length){
    activateRelic(s,'expShare');
    log(s,'Exp. Share: '+allies.map(mon=>mon.name).join(', ')+' gain 1 Strength.');
  }
}
function dexEntry(s,id){
  s.dex??={wins:0,species:{}};
  return s.dex.species[id]??={caught:0,defeated:0,wins:0,alphaCaught:0};
}
function awakenLegendary(s,enemy){
  const shift=enemy.shift;
  if(!enemy.legendary||!shift||!cards[enemy.raidSignature]||enemy.phaseShifted||
     !living(enemy)||!reachedRaidAwakening(enemy))return;
  enemy.phaseShifted=true;
  enemy.signaturePending=true;
  enemy.weak=0;
  enemy.burn=0;
  delete enemy.burnSource;
  if(shift.heal)heal(enemy,shift.heal);
  enemy.strength+=shift.strength??0;
  enemy.dodge+=shift.dodge??0;
  enemy.reduction+=shift.reduction??0;
  if(shift.teamWeak)for(const ally of s.party.filter(living))applyWeak(s,ally,shift.teamWeak,true,enemy);
  log(s,'Mythic Awakening · '+enemy.awakening+'! '+enemy.name+' unlocks '+cards[enemy.raidSignature].name+'.');
}
function check(s,forecast=false){
  const c=s.combat;
  for(const enemy of c.enemies){
    awakenLegendary(s,enemy);
    if(enemy.hp<=0&&!enemy.captured&&!enemy.dexCounted){
      dexEntry(s,enemy.id).defeated++;
      recordRunSpecies(s,enemy.id,'knockouts');
      enemy.dexCounted=true;
    }
  }
  for(const mon of s.party){
    if(mon.hp<=0)mon.ko=true;
    if(mon.ko)returnFaintedHeldItem(s,mon);
  }
  if(!s.party.some(living)){s.phase='defeat';return;}
  if(!living(c.enemies[c.target])){
    const next=c.enemies.findIndex((mon,i)=>i>c.target&&living(mon));
    c.target=next>=0?next:c.enemies.findIndex(living);
  }
  if(c.target>=0||c.goldEarned!==undefined)return;
  if(forecast){s.phase='reward';return;}
  const wholePartySurvived=s.party.every(living);
  if(s.coop){
    c.goldEarned=battleGold(s)+victoryRelicGold(s,wholePartySurvived);
    s.gold+=c.goldEarned;
    recoverAfterFloor(s);
    for(const mon of s.party.filter(mon=>!living(mon))){
      mon.hp=Math.ceil(mon.maxHp/10);
      mon.ko=false;
      log(s,mon.name+' rejoins the expedition at '+mon.hp+' HP.');
    }
    s.history.push({floor:s.floor,type:s.node});
    s.phase=s.node==='boss'?'victory':'reward';
    return;
  }
  retireKnockedOut(s);
  pruneUnavailableCards(s);
  c.goldEarned=battleGold(s)+victoryRelicGold(s,wholePartySurvived);
  s.gold+=c.goldEarned;
  applyLuckyEgg(s);
  const bossRecovery=s.node==='boss'&&isExpedition(s);
  if(!bossRecovery)recoverAfterFloor(s);
  for(const p of s.party) if(living(p)&&(p.id==='bulbasaur'||p.ability==='Tag Team')) heal(p,2);
  if(bossRecovery)recoverAfterFloor(s,true);
  s.history.push({floor:s.floor,type:s.node});
  const pending=c.captures?.length??0;
  const needsCaptureChoice=pending>0&&(hasPortablePc(s)||s.party.length+pending>3);
  if(needsCaptureChoice){
    restorePartyOrder(s);
    if(!hasPortablePc(s))fillCaptureSlots(s);
  }
  if(isFinalBattle(s)){
    for(const mon of s.party.filter(living))dexEntry(s,mon.id).wins++;
    s.dex.wins++;
    updateStarterRunStats(s,true);
    if(needsCaptureChoice)s.phase='capture';
    else{
      collectCaptures(s);
      finishAlphaEncounter(s);
    }
    return;
  }
  if(needsCaptureChoice){s.phase='capture';return;}
  collectCaptures(s);
  if(isMilestone(s))finishAlphaEncounter(s);
  else rollRewards(s);
}
function alphaEncounter(s){
  return ['elite','doubleElite','trainer'].includes(s.node)||Boolean(s.combat?.enemies?.some(enemy=>enemy.alpha));
}
function radarReward(s){return hasRelic(s,'pokeRadar')&&alphaEncounter(s);}
function victoryRelicGold(s,wholePartySurvived){
  const bonuses=[
    ['amuletCoin',10],['dowsingMachine',wholePartySurvived?(alphaEncounter(s)||s.node==='boss'?20:12):0],
    ['pokeRadar',radarReward(s)?15:0],['rivalsChallenge',15]
  ];
  let total=0;
  for(const [id,amount] of bonuses){
    if(!amount||!hasRelic(s,id))continue;
    total+=amount;
    activateRelic(s,id);
    log(s,relics[id].name+' adds '+amount+' gold.');
  }
  return total;
}
function applyLuckyEgg(s){
  if(!hasRelic(s,'luckyEgg')||(s.luckyEggBonus??0)>=20)return;
  s.luckyEggBonus=(s.luckyEggBonus??0)+2;
  for(const member of s.party.filter(living)){
    member.maxHp+=2;
    member.luckyEggHp=(member.luckyEggHp??0)+2;
  }
  activateRelic(s,'luckyEgg');
  log(s,'Lucky Egg grants 2 Max HP to each surviving teammate.');
}
function rewardSynergy(id,partners){
  const tags=card=>[
    [card.weak||card.teamWeak||card.burnWeak,card.weakBonus||card.drawIfWeak||card.bonus||card.damage&&['trapinch','vibrava'].includes(card.owner)],
    [card.burn,card.burnReward||card.burnWeak||card.bonus],
    [card.teamStrength,(card.hits??1)>1]
  ];
  const candidate=tags(cards[id]);
  return partners.filter(other=>other!==id).reduce((score,other)=>score+tags(cards[other]).filter(([setup,payoff],i)=>
    candidate[i][0]&&payoff||candidate[i][1]&&setup).length,0);
}
function originalMoveId(key){
  const id=key.split('~')[0].replace(/\+$/,'');
  return inheritedMoveIds[id]??id;
}
function deckCardCopies(s,id){
  const offered=cards[id];
  if(!offered)return 0;
  const moveId=originalMoveId(id);
  const owners=offered.owner?s.party.filter(mon=>living(mon)&&ownsCard(mon,offered)):[];
  return s.deck.filter(key=>{
    if(originalMoveId(key)!==moveId)return false;
    const existing=cards[key];
    return existing&&(!offered.owner||owners.some(mon=>ownsCard(mon,existing)));
  }).length;
}
function upgradedKey(key){
  const [id,uid]=key.split('~');
  return id.endsWith('+')?key:id+'+'+(uid?'~'+uid:'');
}
function canUpgradeCard(key){
  return Boolean(cards[key]&&!cards[key].upgraded&&cards[upgradedKey(key)]);
}
// A move already in the deck is offered as an upgrade of that copy.
function repeatUpgrade(s,id){
  const owners=cards[id].owner?s.party.filter(mon=>living(mon)&&ownsCard(mon,cards[id])):[];
  const copy=cards[id].owner&&s.deck.find(key=>originalMoveId(key)===originalMoveId(id)&&canUpgradeCard(key)&&owners.some(mon=>ownsCard(mon,cards[key])));
  return copy?upgradedKey(copy):id;
}
function addRewardCard(deck,id){
  const index=cards[id].upgraded?deck.findIndex(key=>canUpgradeCard(key)&&upgradedKey(key)===id):-1;
  if(index>=0)deck[index]=id;
  else deck.push(id);
}
function recruitsWelcome(s){
  return s.party.length<3||hasPortablePc(s)&&pcReserves(s).length<PC_CAPACITY||!s.deck.includes('pokeBall');
}
function cardRewards(s,rng,excluded=[]){
  const pool=shuffle(rewardPool(s),rng);
  const seen=new Set(excluded.map(originalMoveId));
  const alternatives=pool.filter(id=>!seen.has(originalMoveId(id)));
  const ordered=alternatives.length>=2?alternatives:[...alternatives,...pool.filter(id=>seen.has(originalMoveId(id)))];
  const slots=s.coop||recruitsWelcome(s)?2:3;
  const elite=['elite','doubleElite'].includes(s.node);
  const radar=radarReward(s);
  const rareMoves=(elite||radar)?ordered.filter(id=>cards[id].owner&&cards[id].draftPts===2):[];
  const deck=[...new Set(s.deck)].filter(id=>cards[id]);
  const recruitMoves=[...new Set(s.combat?.recruitRewardCards??[])].filter(id=>deck.includes(id));
  const rank=ids=>ids.map(id=>({id,score:rewardSynergy(id,deck),recruitScore:rewardSynergy(id,recruitMoves)}))
    .sort((a,b)=>b.recruitScore-a.recruitScore||b.score-a.score);
  // A new recruit offers its Echo move first.
  const picks=(s.combat?.recruitEchoes??[]).filter(id=>ordered.includes(id)&&!deckCardCopies(s,id)).slice(0,1);
  for(const id of [...rank(rareMoves.filter(id=>deckCardCopies(s,id)===0)).map(({id})=>id),...rareMoves]){
    if(!picks.includes(id))picks.push(id);
    if(picks.length>=(radar?2:1))break;
  }
  if(picks.length<slots){
    const synergy=rank(ordered.filter(id=>!picks.includes(id)))[0];
    if(synergy?.score>0)picks.push(synergy.id);
  }
  const offers=[...picks,...ordered.filter(id=>!picks.includes(id)).slice(0,slots-picks.length)].map(id=>repeatUpgrade(s,id));
  return slots===2?[...offers,'pokeBall']:offers;
}
function rollRewards(s,rng=Math.random){
  const elite=['elite','doubleElite'].includes(s.node);
  s.reward=cardRewards(s,rng);
  s.phase='reward';
  if(isBossMilestone(s)){
    const pool=relicPool(s,'Boss');
    const options=shuffle(s.floor<=12?pool.filter(id=>['lifeOrb','choiceBand','powerAnklet','machoBrace'].includes(id)):pool,rng);
    offerRelics(s,(options.length>=3?options:pool).slice(0,3),'reward','Boss relic');
  }
  else if(elite){
    const id=rollRelic(s,rng,[],radarReward(s));
    if(id)offerRelics(s,[id],'reward','Elite relic');
  }
}
function rewardPool(s){
  const allies=s.party.filter(living);
  const known=new Set(),pool=[];
  for(const [id,card] of Object.entries(cardCatalog)){
    if(card.legacyStarterCard||card.mastery||card.echo||card.lab)continue;
    if(card.owner?!allies.some(mon=>mon.id===card.owner):!['research','potion','campSupplies'].includes(id))continue;
    pool.push(id);
    if(card.owner)known.add(card.owner+':'+originalMoveId(id));
  }
  // Evolved Pokémon can still relearn moves from their earlier forms.
  for(const mon of allies){
    const evolved=Boolean(pokemon[mon.id]?.evolvesFrom);
    for(let form=pokemon[mon.id]?.evolvesFrom;form;form=pokemon[form].evolvesFrom){
      for(const id of new Set([...pokemon[form].moves,pokemon[form].signature])){
        const key=mon.id+':'+originalMoveId(id);
        if(known.has(key))continue;
        known.add(key);
        pool.push(id+'~'+mon.uid);
      }
    }
    const family=speciesFamily(mon.id);
    if(evolved&&cards[family+'Mastery'])pool.push(family+'Mastery~'+mon.uid);
    if(echoByFamily[family])pool.push(echoByFamily[family]+'~'+mon.uid);
  }
  return pool;
}
function heal(mon,hp){mon.hp=Math.min(mon.maxHp,mon.hp+hp);}
function recoverAfterFloor(s,boss=false){
  if(s.floorRecovery?.floor===s.floor)return;
  const recovery=[];
  for(const mon of s.party.filter(living)){
    const before=mon.hp;
    const passive=Math.ceil(mon.maxHp/10);
    const amount=boss?Math.max(passive,Math.ceil((mon.maxHp-before)*.75)):passive;
    heal(mon,amount);
    const restored=mon.hp-before;
    if(!restored)continue;
    recovery.push({name:mon.name,hp:restored});
    log(s,mon.name+' restores '+restored+' HP after the '+(s.combat?'battle.':'Marker.'));
  }
  for(const mon of pcReserves(s)){
    const loss=pcFloorLoss(s,mon);
    if(!loss)continue;
    mon.hp-=loss;
    log(s,mon.name+' loses '+loss+' HP in the Portable PC.');
  }
  s.floorRecovery={floor:s.floor,party:recovery};
}
function cardTarget(card){
  if(card.aoe) return 'field';
  if(card.capture||card.damage||card.burn||card.weak||card.clearStrength) return 'enemy';
  if(card.rosterMove) return 'field';
  if(hasAllyEffect(card)) return 'ally';
  return 'field';
}
function protectedBall(s){return Boolean(s?.combat&&hasRelic(s,'premierBallCase')&&!s.combat.battleItems?.premierBallCase);}
function captureChance(enemy,s){
  const base=(!enemy.alpha&&enemy.hp*4<enemy.maxHp)?0.75:0.5;
  return Math.min(1,base+(protectedBall(s)?0.15:0));
}
function captureProblem(s,enemy){
  if(enemy?.legendary)return 'Legendary Pokémon cannot be caught';
  if(!living(enemy)||!enemy.capturable)return 'Only wild Pokémon can be caught';
  const team=[...s.party,...(s.combat?.captures??[])];
  if(team.some(mon=>mon.id===enemy.id))return 'That Pokémon is already in your party';
  if(pcReserves(s).some(mon=>mon.id===enemy.id))return 'That Pokémon is already in the Portable PC';
  const divisor=enemy.captureHpDivisor??(enemy.alpha?4:2);
  if(enemy.hp*divisor>enemy.maxHp)return 'Weaken the '+(enemy.alpha?'Alpha':'wild Pokémon')+' to '+(100/divisor)+'% HP or less';
  return '';
}
const positiveStatus=['dodge','reduction','strength','temp','teamStrength'];
function starterAlly(s,fallback){
  return s.party.find(mon=>living(mon)&&mon.uid===s.runStarter)??fallback;
}
function borrowedDamage(s,actor){
  const last=s.combat.lastAttack;
  return last&&last.turn===s.combat.turn&&last.uid!==(actor.uid??actor.id)?Math.floor(last.damage/2):0;
}
function starterHasAttacked(s){
  return s.combat.attackedBy.some(slot=>s.party[slot]&&s.party[slot].uid===s.runStarter);
}
function prepareMove(s,card,actor){
  const c=s.combat, key=actor.uid??actor.id;
  const repeat=c.lastPlayed?.name===card.name&&c.lastPlayed.actor===key?Math.min(7,c.lastPlayed.repeat+1):0;
  c.lastPlayed={name:card.name,actor:key,repeat};
  const ownedActor=card.owner?key:null;
  if(hasRelic(s,'scrambleSwitch')&&ownedActor&&c.lastOwnedActor&&c.lastOwnedActor!==ownedActor&&
     spendRelicTrigger(s,'scrambleSwitch','turnItems'))c.energy++;
  c.lastOwnedActor=ownedActor;
  const status=['weak','burn',...positiveStatus].find(effect=>card[effect]>0);
  const boosted=hasRelic(s,'strategyGuide')&&['Skill','Signature'].includes(card.kind)&&
    (card.damage>0||status)&&spendRelicTrigger(s,'strategyGuide','turnItems');
  const metronome=held(actor,'metronome')&&repeat>0;
  const extraDamage=(boosted&&card.damage?2:0)+(metronome&&card.damage?Math.min(6,repeat*2):0);
  const extraStrength=metronome&&repeat<=6&&!card.damage&&positiveStatus.some(effect=>card[effect]>0)?1:0;
  if(extraStrength)actor.strength+=extraStrength;
  if(extraDamage&&metronome||extraStrength)activateRelic(s,'metronome');
  if(extraDamage)return {...card,damage:card.damage+extraDamage};
  if(boosted&&status)return {...card,[status]:card[status]+1};
  return card;
}
function heldAttackBonus(actor,card,target){
  switch(actor.heldRelic){
    case 'blackBelt': return card.type==='Fight'?(target.hp===target.maxHp?4:2):0;
    case 'magnet': return card.type==='Thunder'?(target.weak>0?4:2):0;
    case 'mysticWater': return card.type==='Water'?2:0;
    case 'razorClaw': return target.weak>0?3:0;
    case 'silkScarf': return card.type==='Incolor'?2:0;
    default: return 0;
  }
}
function play(s,index,actorSlot,allySlot,enemySlot,rng=Math.random,onStrike,onRecoil){
  if(s.phase!=='combat') return false;
  const c=s.combat,id=c.hand[index];
  let card=cards[id];
  if(!card||c.researchDiscard) return false;
  const actors=affordableActors(s,card,enemySlot??c.target);
  const actor=actorSlot===undefined?actors[0]:actors.find(mon=>mon===s.party[actorSlot]);
  if(!actor) return false;
  if(s.coop&&(card.capture||actor.uid!==c.activeTrainer))return false;
  const ally=allySlot===undefined||card.healLowestAlly?actor:s.party[allySlot];
  if(!living(ally)) return false;
  const enemy=c.enemies[enemySlot??c.target];
  if(!living(enemy)) return false;
  if(card.capture&&captureProblem(s,enemy))return false;
  if(enemySlot!==undefined) c.target=enemySlot;
  const burnReward=card.burnReward&&enemy.burn>0;
  const weakDraw=enemy.weak>0?(card.drawIfWeak??0):0;
  const underStaticPressure=c.enemies.some(target=>target.id==='zapdos'&&living(target));
  c.energy-=cardEnergy(s,card,actor);
  if(scarfDiscount(s,card,actor))spendRelicTrigger(s,'silkScarf','turnItems',actor);
  c.hand.splice(index,1);
  c.cardsPlayed=(c.cardsPlayed??0)+1;
  if(card.capture){
    const odds=captureChance(enemy,s);
    const insured=protectedBall(s)&&spendRelicTrigger(s,'premierBallCase','battleItems');
    prepareMove(s,card,actor);
    c.exhaust.push(id);
    if(rng()>=odds){
      const deckIndex=s.deck.indexOf(id);
      if(!insured&&deckIndex!==-1)s.deck.splice(deckIndex,1);
      log(s,(enemy.label||enemy.name)+' broke free. '+(insured?
        'Premier Ball Case saved the Poké Ball.':'The Poké Ball is lost for this run.'));
      return true;
    }
    const caught=makeMon(enemy.id);
    caught.uid=enemy.id+"-"+(s.nextMemberUid=(s.nextMemberUid??0)+1);
    if(enemy.alpha){
      caught.alpha=true;
      caught.label='Alpha '+caught.name;
      caught.maxHp=enemy.maxHp;
      caught.alphaMultiplier=enemy.alphaMultiplier??(isFinalBattle(s)?1.55:1.3);
    }
    caught.hp=enemy.hp;
    statuses(caught);
    (c.captures??=[]).push(caught);
    const entry=dexEntry(s,caught.id);
    entry.caught++;
    recordRunSpecies(s,caught.id,'catches');
    const family=speciesFamily(caught.id);
    s.caughtFamilies??=[];
    if(!s.caughtFamilies.includes(family))s.caughtFamilies.push(family);
    if(caught.alpha)entry.alphaCaught++;
    enemy.captured=true;
    enemy.hp=0;
    log(s,'Caught '+caught.name+'! Review your party after battle.');
    check(s);
    return true;
  }
  card=prepareMove(s,card,actor);
  const category=moveCategory(card);
  if(category&&held(actor,'choiceBand')){
    const locks=c.choiceLocks??={};
    const key=actor.uid??actor.id;
    if(!locks[key])activateRelic(s,'choiceBand');
    locks[key]=category;
  }
  if(card.damage){
    const slot=s.party.indexOf(actor), first=!c.attackedBy.includes(slot);
    const compoundEyes=first&&(actor.passiveId??actor.id)==='joltik';
    const area=card.aoe||card.splashDamage;
    const targets=card.splashDamage?splashTargets(c.enemies,enemy):card.aoe?
      c.enemies.filter((target,i)=>living(target)&&(card.allLanes||inReach(s.party,slot,c.enemies,i))):[enemy];
    const lens=hasRelic(s,'wideLens')&&((card.hits||1)>1||area&&targets.length===3);
    if(lens)activateRelic(s,'wideLens');
    if(held(actor,'powerAnklet'))activateRelic(s,'powerAnklet');
    if(held(actor,'heavyDutyBoots')&&actor.weak>0)activateRelic(s,'heavyDutyBoots');
    let totalDamage=0;
    let knockouts=0;
    for(const target of targets){
      const damageValue=card.splashDamage&&target!==enemy?card.splashDamage:moveDamage(card,actor,target);
      const base=damageValue+(actor.alpha?2:0)+(compoundEyes?2:0)+(card.followStarter&&starterHasAttacked(s)?card.followStarter:0)+
        (card.perWeak?card.perWeak*(target.weak||0):0)+(card.borrow?borrowedDamage(s,actor):0);
      let damage=0;
      const beltBonus=held(actor,'expertBelt')&&typeMatchup(target,card.type)>1?2:0;
      let connectedHits=0;
      for(let hit=0;hit<(card.hits||1)&&living(target);hit++){
        const raw=attackDamage(actor,base+arenaTrapBonus(actor,target))+(first&&actor.id==='pikachu'?2:0);
        const attack=Math.floor(typedDamage(target,raw,card.type,actor)*(held(actor,'powerAnklet')?.75:1));
        const openingBonus=hit===0?(lens?2:0)+beltBonus:0;
        const itemBonus=heldAttackBonus(actor,card,target);
        const strike=resolveStrike(s,target,attack+openingBonus+itemBonus,card,actor,compoundEyes||card.pierce);
        if(strike.connected)registerShellHit(s,target,actor,++connectedHits);
        if(hit===0&&beltBonus&&strike.damage>0)activateRelic(s,'expertBelt');
        if(itemBonus&&strike.connected){
          activateRelic(s,actor.heldRelic);
          if(held(actor,'mysticWater')&&typeMatchup(target,card.type)>1)heal(actor,2);
          if(held(actor,'razorClaw')&&spendRelicTrigger(s,'razorClaw','turnItems',actor))draw(s,1);
        }
        damage+=strike.damage;
        onStrike?.({...strike,strike:hit,target:c.enemies.indexOf(target)});
      }
      if(damage>0&&card.type==='Water'&&target.id==='hooh')target.tookWaterDamage=true;
      if(damage>0&&target.id==='cobalion'){
        const damageByAlly=target.counterDamage??={};
        const uid=actor.uid??actor.id;
        damageByAlly[uid]=(damageByAlly[uid]??0)+damage;
      }
      if(damage>0&&target.id==='regice'&&target.frostmarkUid===(actor.uid??actor.id)){
        delete target.frostmarkUid;
        log(s,actor.name+' sheds the Frostmark.');
      }
      totalDamage+=damage;
      if(!living(target))knockouts++;
      if(damage>0&&!area&&target.id==='moltres'&&!(c.turnItems??={}).flameBody){
        c.turnItems.flameBody=true;
        applyBurn(s,actor,1,target,true);
      }
      log(s,actor.name+' uses '+card.name+' for '+damage+' damage to '+(target.label||target.name)+'.');
    }
    runSummary(s).damage+=totalDamage;
    for(let index=0;index<knockouts;index++)shareExperience(s,actor);
    if(held(actor,'shellBell')){
      const key=actor.uid??actor.id;
      const healed=c.shellHealed??={};
      const before=actor.hp;
      heal(actor,Math.min(10-(healed[key]??0),Math.floor(totalDamage*.2)));
      healed[key]=(healed[key]??0)+actor.hp-before;
      if(actor.hp>before){
        activateRelic(s,'shellBell');
        log(s,'Shell Bell: '+actor.name+' restores '+(actor.hp-before)+' HP.');
      }
    }
    if(first&&(actor.passiveId??actor.id)==='growlithe'){
      const before=actor.hp;
      heal(actor,2);
      if(actor.hp>before) log(s,actor.name+' restores '+(actor.hp-before)+' HP.');
    }
    if(first) c.attackedBy.push(slot);
    if(!card.borrow)c.lastAttack={turn:c.turn,uid:actor.uid??actor.id,damage:card.damage*(card.hits||1)};

  }
  for(const key of ['dodge','reduction'])gainDefense(s,ally,key,card[key]||0);
  ally.strength+=card.strength||0;
  if(card.dodgeIfEmpty&&actor.dodge===0){
    gainDefense(s,actor,'dodge',1);
    log(s,card.name+' grants '+actor.name+' 1 Dodge.');
  }
  const affected=card.aoe?c.enemies.filter((target,index)=>living(target)&&
    (card.allLanes||inReach(s.party,s.party.indexOf(actor),c.enemies,index))):[enemy];
  if(!card.damage)for(const target of affected)applyMoveDebuffs(s,target,card,actor);
  if(card.teamWeak)for(const target of c.enemies)applyWeak(s,target,card.teamWeak,false,actor);
  if(card.doubleBurn&&enemy.burn>0)applyBurn(s,enemy,enemy.burn,actor);
  if(eligibleForEviolite(ally)&&!['Item','Supporter'].includes(card.kind)&&(card.dodge||card.reduction)){
    ally.reduction+=3;
    activateRelic(s,'eviolite');
    log(s,'Eviolite: '+ally.name+' gains 3 Damage Reduction.');
  }
  if(card.temp) grantTemporaryStrength(actor,card.temp);
  if(card.partnerStrength||card.partnerDodge){
    const partner=starterAlly(s,actor);
    if(card.partnerStrength)grantTemporaryStrength(partner,card.partnerStrength);
    if(card.partnerDodge)gainDefense(s,partner,'dodge',card.partnerDodge);
    log(s,card.name+' supports '+partner.name+'.');
  }
  if(card.guardAll)for(const member of s.party.filter(living))gainDefense(s,member,'reduction',card.guardAll);
  if(card.nextTurnStrength){
    const pending=c.nextTurnStrength??={};
    const key=actor.uid??actor.id;
    pending[key]=(pending[key]??0)+card.nextTurnStrength;
  }
  if(card.nextTurnEnergy)c.nextTurnEnergy=(c.nextTurnEnergy??0)+card.nextTurnEnergy;
  if(card.healWeakest){
    const weakest=s.party.filter(living).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0],before=weakest.hp;
    heal(weakest,card.healWeakest);
    if(weakest.hp>before)log(s,weakest.name+' restores '+(weakest.hp-before)+' HP.');
  }
  if(card.loseReduction)actor.reduction=Math.max(0,actor.reduction-card.loseReduction);
  if(card.teamStrength) for(const member of s.party.filter(living))grantTemporaryStrength(member,card.teamStrength);
  const boots=held(actor,'heavyDutyBoots');
  if(boots&&(card.recoil||card.burnSelf))activateRelic(s,'heavyDutyBoots');
  const recoil=boots?0:takeDamage(actor,card.recoil||0,true,s);
  const refund=redlineRefund(s,actor,recoil);
  if(refund){
    c.redlineTurn=c.turn;
    c.energy++;
    log(s,'Redline: '+actor.name+' gains 1 Energy.');
  }
  if(card.recoil)onRecoil?.({recoil,refund});
  if(!boots)applyBurn(s,actor,card.burnSelf||0);
  applyWeak(s,actor,card.selfWeak);
  if(card.heal){
    const recipients=[ally];
    if(card.healLowestAlly){
      const teammate=s.party.filter(mon=>mon!==actor&&living(mon))
        .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
      if(teammate)recipients.push(teammate);
    }
    for(const mon of recipients.filter(living)){
      const previousHp=mon.hp;
      heal(mon,card.heal);
      if(mon.hp>previousHp)log(s,mon.name+' restores '+(mon.hp-previousHp)+' HP.');
    }
  }
  if(card.healAll){
    for(const member of s.party.filter(living)){
      const before=member.hp;
      heal(member,card.healAll);
      if(member.hp>before)log(s,member.name+' restores '+(member.hp-before)+' HP.');
    }
  }
  for(const [key,label,target] of [['dodge','Dodge',ally],['reduction','Damage Reduction',ally],['strength','Strength',ally]]){
    if(card[key]) log(s,(target.label||target.name)+' gains '+card[key]+' '+label+'.');
  }
  c.energy+=(card.energy||0)+(burnReward?1:0);
  const echoIndex=category==='Skill'?hauntingEchoIndex(s,actor):-1;
  if(echoIndex>=0){
    const [recovered]=c.discard.splice(echoIndex,1);
    c.hand.push(recovered);
    c.hauntingEchoTurn=c.turn;
    log(s,'Haunting Echo returns '+cards[recovered].name+' to '+actor.name+'’s hand.');
  }
  const drawCount=(card.draw||0)+(burnReward?1:0)+weakDraw;
  if(drawCount)draw(s,drawCount);
  if(burnReward)log(s,'Sacred Ember: draw 1 card and gain 1 Energy.');
  for(let left=card.recoverSkills??0,at=c.discard.length-1;left>0&&at>=0;at--){
    const recovered=cards[c.discard[at]];
    if(!recovered||recovered.recoverSkills||moveCategory(recovered)!=='Skill')continue;
    c.hand.push(c.discard.splice(at,1)[0]);
    log(s,card.name+' returns '+recovered.name+' to the hand.');
    left--;
  }
  if(card.discardOne&&c.hand.length){
    c.researchDiscard=true;
    c.discardSource=card.name;
  }
  if(c.cardsPlayed%3===0&&living(actor)&&underStaticPressure){
    const loss=takeDamage(actor,2,true,s);
    if(loss)log(s,'Static Pressure deals '+loss+' damage to '+actor.name+'.');
  }
  if(held(actor,'lifeOrb')&&category==='Attack'){
    const loss=takeDamage(actor,3,false,s);
    if(loss){
      activateRelic(s,'lifeOrb');
      log(s,'Life Orb: '+actor.name+' takes '+loss+' damage.');
    }
  }
  if(card.centerSwap)swapAllies(s,s.party.indexOf(actor),0,0);
  (card.exhaust?c.exhaust:c.discard).push(id);
  if(c.enemies.some(target=>target.id==='dialga'&&living(target))){
    c.lastPlayedCard=card.exhaust?null:{id,index:c.discard.length-1,uid:c.activeTrainer};
  }
  check(s);
  return true;
}
function bossShellClosed(s,target){
  return target.id==='shelgon'&&Boolean(target.raidSignature)&&target.shellOpenTurn!==s?.combat?.turn;
}
function registerShellHit(s,target,actor,connectedHits){
  if(!living(target)||!bossShellClosed(s,target))return;
  const c=s.combat;
  if(target.shellHitTurn!==c.turn){
    target.shellHitTurn=c.turn;
    target.shellAttackers=[];
  }
  const key=actor.uid??actor.id;
  if(!target.shellAttackers.includes(key))target.shellAttackers.push(key);
  if(target.shellAttackers.length<2&&!(connectedHits>=2&&s.party.filter(living).length===1))return;
  target.shellOpenTurn=c.turn;
  log(s,'Shelgon’s shell opens for the rest of this turn.');
}
function redlineRefund(s,actor,recoil){
  return recoil>0&&(actor.passiveId??actor.id)==='varoom'&&s.combat.redlineTurn!==s.combat.turn;
}
function previewRecoil(s,actor,card){
  const recoil=held(actor,'heavyDutyBoots')?0:takeDamage({...actor},card.recoil||0,true);
  return {recoil,refund:redlineRefund(s,actor,recoil)};
}
function resolveStrike(s,target,value,move,source,pierce){
  const {hp:before,maxHp,weak,burn,dodge,balloonPopped,sashActive}=target;
  const dollUsed=s.combat.battleItems?.pokeDollRelic;
  const phased=inShadowRift(s,target);
  const damage=phased?0:resolveHit(target,value,pierce,s,move?.ignoreDodge);
  const dodged=target.dodge<dodge;
  const prevented=(!balloonPopped&&target.balloonPopped)||(!dollUsed&&s.combat.battleItems?.pokeDollRelic);
  // Single strikes keep their existing status rules. Multi-hit moves apply
  // their effects once per connecting strike.
  if(move&&!prevented&&((move.hits??1)===1||!dodged))applyMoveDebuffs(s,target,move,source);
  const statuses={dodge:target.dodge,reduction:target.reduction,weak:target.weak,burn:target.burn,
    strength:target.strength,tempStrength:target.tempStrength};
  return {before,after:target.hp,maxHp,damage,dodged,prevented:Boolean(prevented||phased),
    connected:value>0&&!sashActive&&!dodged&&!prevented&&!phased,statuses,weak:(target.weak??0)-(weak??0),burn:(target.burn??0)-(burn??0)};
}
function applyMoveDebuffs(s,target,card,source){
  if(!living(target))return;
  const enemyEffect=!source||s.combat.enemies?.includes(source);
  if(card.clearStrength&&(!enemyEffect||!blockWithPokeDoll(s,target))){
    target.strength=target.tempStrength=target.nextAttackStrength=0;
    delete target.stokeStrength;
    delete target.stokedTurn;
    delete target.rivalOpeningStrength;
    log(s,(target.label||target.name)+' loses all Strength buffs.');
  }
  const weak=(card.weak||0)+(target.burn?card.burnWeak||0:0);
  if(card.burn)applyBurn(s,target,card.burn,source,enemyEffect);
  if(weak)applyWeak(s,target,weak,enemyEffect,source);
}
function resistEnemyStatus(s,target,status){
  const item=held(target,'covertCloak')?'covertCloak':status==='Weak'&&held(target,'clearAmulet')?'clearAmulet':null;
  if(item){
    activateRelic(s,item);
    log(s,relics[item].name+': '+target.name+' resisted '+status+'.');
    return true;
  }
  return blockWithPokeDoll(s,target);
}
function synchronizeGuard(s,source,target){
  const c=s.combat;
  if(!source||(source.passiveId??source.id)!=='ralts'||
    c.synchronizeGuardTurn===c.turn||!living(source)||!s.party.includes(source)||!c.enemies?.includes(target)||c.roundEnding)return;
  c.synchronizeGuardTurn=c.turn;
  gainDefense(s,source,'reduction',2);
  log(s,'Synchronize grants '+source.name+' 2 Damage Reduction.');
}
function synchronizeStatus(s,target,enemy,status){
  const c=s.combat;
  if((target.passiveId??target.id)!=='ralts'||c.synchronizeTurn===c.turn||
    !living(enemy)||!s.party.includes(target)||!c.enemies?.includes(enemy))return;
  c.synchronizeTurn=c.turn;
  if(status==='Weak'){
    enemy.synchronizedWeakTurn=c.turn;
    applyWeak(s,enemy,1,false,target);
  }else{
    applyBurn(s,enemy,1);
    enemy.burnSource=target.uid??target.id;
  }
  log(s,'Synchronize reflects 1 '+status+' to '+enemy.name+'.');
}
function applyBurn(s,target,amount,source,enemyEffect=false){
  if(!(amount>0)||!living(target)||(enemyEffect&&resistEnemyStatus(s,target,'Burn')))return;
  if(!enemyEffect&&held(source,'charcoal')){
    amount++;
    activateRelic(s,'charcoal');
  }
  target.burn=(target.burn??0)+amount;
  if(source&&!enemyEffect)target.burnSource=source.uid;
  log(s,(target.label||target.name)+' gains '+amount+' Burn.');
  if(enemyEffect)synchronizeStatus(s,target,source,'Burn');
  else synchronizeGuard(s,source,target);
}
function applyWeak(s,target,amount,enemyEffect=false,source){
  if(!(amount>0)||!living(target)||(enemyEffect&&resistEnemyStatus(s,target,'Weak')))return;
  target.weak=(target.weak||0)+amount;
  log(s,(target.label||target.name)+' gains '+amount+' Weak.');
  if(target.temperedArmor&&target.weak>=2){
    target.reduction=Math.max(0,target.reduction-target.temperedArmor);
    delete target.temperedArmor;
    log(s,'Weak breaks Registeel’s Tempered Shell.');
  }
  if(enemyEffect)synchronizeStatus(s,target,source,'Weak');
  else synchronizeGuard(s,source,target);
  const c=s.combat;
  const piplup=mon=>living(mon)&&(mon.passiveId??mon.id)==='piplup';
  const outgoing=s.party.includes(source)&&piplup(source)&&c.enemies?.includes(target);
  const incoming=s.party.includes(target)&&s.party.find(piplup);
  if(c.defiantPrideTurn===c.turn||!outgoing&&!incoming)return;
  c.defiantPrideTurn=c.turn;
  draw(s,1,outgoing?source:incoming);
  log(s,'Defiant Pride: Piplup draws 1 card.');
}
function grantTemporaryStrength(mon,amount){
  mon.tempStrength=(mon.tempStrength||0)+amount;
  mon.strength+=amount;
}
function expireStrength(mon){
  mon.strength-=mon.tempStrength||0;
  mon.tempStrength=0;
}
function tickBurn(s,mon){
  if(mon.burn<=0||!living(mon))return;
  const damage=takeDamage(mon,mon.burn,false,s);
  if(mon.burnSource&&s.combat.enemies.includes(mon))runSummary(s).damage+=damage;
  mon.burn--;
  if(!living(mon)&&mon.burnSource)shareExperience(s,s.party.find(ally=>ally.uid===mon.burnSource));
  if(!mon.burn)delete mon.burnSource;
}
const forecastStats=['weak','burn','strength','dodge','reduction','nextAttackStrength'];
function endTurn(s,onAttack,onSwap,onEffects){
  if(s.phase!=='combat'||s.combat.researchDiscard) return;
  const c=s.combat;
  const forecasting=Boolean(onEffects);
  c.roundEnding=true;
  const swap=enemySwapPlan(s);
  const ward=ruinsWard(s);
  if(ward?.member)ward.member.reduction=(ward.member.reduction??0)+ward.amount;
  for(const pile of c.trainerPiles?Object.values(c.trainerPiles):[c]){
    pile.discard.push(...pile.hand);
    pile.hand=[];
  }
  const badDreams=c.enemies.some(enemy=>enemy.id==='darkrai'&&living(enemy));
  for(const mon of s.party.filter(living)){
    tickBurn(s,mon);
    if(badDreams&&living(mon)&&mon.weak>0){
      const damage=takeDamage(mon,4,false,s);
      if(damage)log(s,'Bad Dreams deals '+damage+' damage to '+mon.name+'.');
    }
    expireStrength(mon);
    if(mon.weak>0)mon.weak--;
  }
  check(s,forecasting);
  for(const enemy of c.enemies){
    if(s.phase!=='combat') return;
    if(!living(enemy)) continue;
    const hadWeak=enemy.weak>0;
    let weakenedByBarb=false;
    enemy.reduction=0;
    delete enemy.temperedArmor;
    if(enemy.stokedTurn!==undefined&&enemy.stokedTurn<c.turn){
      enemy.strength-=enemy.stokeStrength??0;
      delete enemy.stokeStrength;
      delete enemy.stokedTurn;
    }
    if(swap?.includes(c.enemies.indexOf(enemy))){
      expireStrength(enemy);
      tickBurn(s,enemy);
      if(enemy.weak>0)enemy.weak--;
      check(s,forecasting);
      continue;
    }
    const tracked=onEffects&&[...s.party,...c.enemies].filter(living).map(mon=>({
      mon,before:Object.fromEntries(forecastStats.map(stat=>[stat,mon[stat]??0]))
    }));
    const action=intent(s,enemy,false), ally=enemyTarget(s,enemy,action);
    const move=cards[action.move];
    if(action.phaseShift&&ally){enemy.phaseShifted=true;log(s,enemy.name+' is enraged and unlocks its signature!');}
    if(action.raidSignature&&(ally||action.hitLanes||enemy.id==='regirock')){
      enemy.signatureTurn=c.turn;
      enemy.signaturePending=false;
    }
    if(move?.timeLock&&ally)sealLastCard(s);
    if(move?.enterRift)enemy.riftReturnTurn=c.turn+1;
    if(action.hitLanes)enemy.rendCount=(enemy.rendCount??0)+1;
    if(action.kind==='attack'&&ally){
      const area=move?.aoe||action.splashDamage||action.hitLanes;
      const targets=action.hitLanes?s.party.filter((mon,i)=>living(mon)&&action.hitLanes.includes(lane(s.party,i))):
        action.splashDamage?splashTargets(s.party,ally):
        move?.aoe&&(enemy.legendary||move.allLanes)?s.party.filter(living):[ally];
      const strength=enemy.nextAttackStrength??0;
      enemy.nextAttackStrength=0;
      for(const target of targets){
        const before=target.hp, valueForLane=action.splashDamage&&target!==ally?action.splashDamage:action.value;
        const base=enemyAttackBase(enemy,target,valueForLane)+strength;
        let damage=0;
        for(let hit=0;hit<(move?.hits||1)&&living(target);hit++){
          const value=typedDamage(target,attackDamage(enemy,base),move?.type??enemy.type,enemy);
          const bonus=hasRelic(s,'machoBrace')?1:0;
          const strike=resolveStrike(s,target,value+bonus,move,enemy,move?.pierce);
          damage+=strike.damage;
          if(strike.connected&&!area&&held(target,'poisonBarb')){
            applyWeak(s,enemy,1);
            weakenedByBarb=true;
            activateRelic(s,'poisonBarb');
          }
          onAttack?.({...strike,enemy:c.enemies.indexOf(enemy),ally:s.party.indexOf(target),raidAction:enemy.step,strike:hit});
        }
        if(damage>0&&enemy.id==='regice'&&!area&&living(target))enemy.frostmarkUid=target.uid??target.id;
        if(damage>0&&!area&&held(target,'rockyHelmet')){
          const returned=takeDamage(enemy,5,true,s);
          runSummary(s).damage+=returned;
          if(returned)activateRelic(s,'rockyHelmet');
          log(s,'Rocky Helmet deals '+returned+' damage to '+enemy.name+'.');
          if(!living(enemy))shareExperience(s,target);
        }
        if(target.sashActive&&target.hp===1&&before>1)log(s,'Focus Sash: '+target.name+' hangs on at 1 HP.');
        log(s,(enemy.label||enemy.name)+(action.move?' uses '+move.name+' for ':' deals ')+damage+' damage to '+target.name+'.');
      }
    }
    if(move?.splitLanes&&!ally)log(s,'Spacial Rend misses. Every living ally is in the safe lane.');
    if(action.move==='giratinaShadowForce')delete enemy.riftReturnTurn;
    if(!living(enemy)){
      onEffects?.(enemy,tracked);
      check(s,forecasting);
      continue;
    }
    expireStrength(enemy);
    if(tracked)tracked.find(entry=>entry.mon===enemy).before.strength=enemy.strength;
    if(move?.rosterMove){
      if(!move.damage&&(move.weak||move.clearStrength)){
        const targets=move.aoe&&move.allLanes?s.party.filter(living):[ally];
        for(const target of targets)applyMoveDebuffs(s,target,move,enemy);
      }
      if(move.exhaust)(enemy.exhaustedMoves??=[]).push(action.move);
      if(move.heal)heal(enemy,move.heal);
      if(move.healAll)for(const member of c.enemies.filter(living))heal(member,move.healAll);
      enemy.dodge+=move.dodge??0;
      enemy.strength+=move.strength??0;
      if(move.teamBurn)for(const member of s.party.filter(living))applyMoveDebuffs(s,member,{burn:move.teamBurn},enemy);
      if(move.energyDrain&&!blockWithPokeDoll(s))c.nextEnergyDrain=(c.nextEnergyDrain??0)+move.energyDrain;
      if(move.reduction)enemy.reduction+=move.reduction;
      if(move.temp){
        if(enemy.legendary){
          enemy.stokedTurn=c.turn;
          enemy.stokeStrength=(enemy.stokeStrength??0)+move.temp;
          enemy.strength+=move.temp;
        }else grantTemporaryStrength(enemy,move.temp);
      }
      if(move.nextAttackStrength)enemy.nextAttackStrength=(enemy.nextAttackStrength??0)+move.nextAttackStrength;
      if(move.teamWeak)for(const member of s.party.filter(living))applyWeak(s,member,move.teamWeak,true,enemy);
      if(move.loseReduction)enemy.reduction=Math.max(0,enemy.reduction-move.loseReduction);
      if(move.recoil)enemy.hp=Math.max(0,enemy.hp-move.recoil);
      if(move.selfWeak)applyWeak(s,enemy,move.selfWeak);
      if(!move.damage)log(s,enemy.name+' uses '+move.name+'.');
    }
    if(action.kind==='reduction') enemy.reduction+=action.value;
    if(action.kind==='dodge') enemy.dodge+=action.value;
    if(action.kind==='buff') enemy.strength+=action.value;
    if(action.kind==='weak'&&ally)applyWeak(s,ally,action.value,true,enemy);
    if(action.kind==='burn'&&ally)applyBurn(s,ally,action.value,enemy,true);
    if(action.kind==='heal') heal(enemy,action.value);
    if(!['attack','weak'].includes(action.kind)){
      const label={heal:'heals',reduction:'gains Damage Reduction',dodge:'gains Dodge',buff:'gains Strength',weak:ally&&'applies Weak to '+ally.name,burn:ally&&'applies Burn to '+ally.name}[action.kind];
      if(label) log(s,(enemy.label||enemy.name)+' '+label+' ('+action.value+').');
    }
    if(!ally&&!action.hitLanes&&['attack','weak','burn'].includes(action.kind))log(s,enemy.name+' has no target in reach.');
    enemy.step++;
    onEffects?.(enemy,tracked);
    check(s,forecasting);
    if(s.phase!=='combat')return;
    tickBurn(s,enemy);
    if(enemy.weak>0&&(hadWeak||!weakenedByBarb&&enemy.synchronizedWeakTurn!==c.turn))enemy.weak--;
    check(s,forecasting);
    if(enemy.id==='hooh'&&living(enemy)&&!enemy.tookWaterDamage&&enemy.hp<enemy.maxHp){
      const before=enemy.hp;
      heal(enemy,6);
      log(s,'Regenerator Flame restores '+(enemy.hp-before)+' HP to Ho-Oh.');
    }
  }
  if(forecasting)return;
  if(s.phase==='combat'&&swap){
    const [a,b]=swap, first=c.enemies[a], second=c.enemies[b];
    if(living(first)&&living(second)){
      [c.enemies[a],c.enemies[b]]=[second,first];
      if(c.target===a)c.target=b;else if(c.target===b)c.target=a;
      c.enemySwapped=true;
      onSwap?.(a,b);
      log(s,first.name+' and '+second.name+' swapped lanes. Both used their action.');
    }else log(s,'The planned enemy swap was interrupted.');
  }
  if(s.phase==='combat'){
    for(const mon of s.party.filter(mon=>living(mon)&&held(mon,'leftovers'))){
      const before=mon.hp;
      heal(mon,3);
      if(mon.hp>before){
        activateRelic(s,'leftovers');
        log(s,'Leftovers: '+mon.name+' restores '+(mon.hp-before)+' HP.');
      }
    }
    c.turn++;
    turnStart(s);
  }
}

function forecastEnemyTurn(s){
  const result={party:s.party.map(()=>({loss:0,statuses:{}})),enemies:[],links:[]};
  if(s.phase!=='combat'||s.combat.researchDiscard)return result;
  const simulation=JSON.parse(JSON.stringify(s));
  const {party,combat:{enemies}}=simulation;
  result.enemies=enemies.map(()=>({statuses:{}}));
  const links=new Map();
  function link(enemy,ally,attack,loss=0){
    const key=enemy+':'+ally;
    const previous=links.get(key);
    links.set(key,{enemy,ally,attack:attack||Boolean(previous?.attack),loss:(previous?.loss??0)+loss});
  }
  endTurn(simulation,hit=>{
    const loss=hit.before-hit.after;
    const forecast=result.party[hit.ally];
    forecast.loss+=loss;
    if(loss&&hit.after===0)forecast.lethal=true;
    link(hit.enemy,hit.ally,true,loss);
  },undefined,(enemy,tracked)=>{
    for(const {mon,before} of tracked){
      if(!living(mon))continue;
      const ally=party.indexOf(mon);
      const forecast=ally>=0?result.party[ally]:result.enemies[enemies.indexOf(mon)];
      for(const stat of forecastStats){
        const delta=(mon[stat]??0)-before[stat];
        if(!delta)continue;
        const total=(forecast.statuses[stat]??0)+delta;
        if(total)forecast.statuses[stat]=total;
        else delete forecast.statuses[stat];
        if(ally>=0&&delta>0)link(enemies.indexOf(enemy),ally,false);
      }
    }
  });
  result.links=[...links.values()];
  result.party.forEach((forecast,index)=>{forecast.loss=Math.max(0,Math.min(s.party[index].hp,forecast.loss));});
  return result;
}

function planRouteBosses(route,rng,from=0,activeBoss){
  for(const act of acts){
    const floor=act.last-1;
    const node=route[floor]?.find(node=>node.type==='boss');
    if(floor<from||!node||act.bosses.includes(node.bossId))continue;
    node.bossId=floor===from&&act.bosses.includes(activeBoss)?activeBoss:act.bosses[Math.floor(rng()*act.bosses.length)];
  }
}
function generateRoute(rng=Math.random){
  const route=acts.flatMap((act,chapter)=>Array.from({length:act.last-act.first+1},(_,index)=>{
    const floor=act.first+index;
    if(floor===act.last)return [{lane:1,type:'boss',next:[]}];
    const count=3+Math.floor(rng()*2);
    const lanes=shuffle([0,.5,1,1.5,2],rng).slice(0,count).sort((a,b)=>a-b);
    const themes=chapter===3?['wild','wild','wild','event']:['wild','wild','rest','event'];
    const types=floor===1?Array(count).fill('wild'):lanes.map(()=>themes[Math.floor(rng()*themes.length)]);
    const featured=act.elites.includes(floor)?(chapter===3?'doubleElite':'elite'):
      act.shops.includes(floor)?'mart':act.events.includes(floor)?'event':floor===act.rest?'rest':null;
    const slot=Math.floor(rng()*count);
    if(featured)types[slot]=featured;
    if(!types.includes('wild'))types[(slot+1)%count]='wild';
    return lanes.map((lane,index)=>({lane,type:types[index],next:[]}));
  }));
  for(let floor=0;floor<route.length-1;floor++){
    const from=route[floor],to=route[floor+1];
    let i=0,j=0;
    while(true){
      from[i].next.push(j);
      const moreFrom=i+1<from.length,moreTo=j+1<to.length;
      if(!moreFrom&&!moreTo)break;
      if(moreFrom&&moreTo&&rng()<.65){i++;j++;continue;}
      if(moreTo&&(!moreFrom||rng()<.5))j++;else i++;
    }
  }
  planRouteBosses(route,rng);
  return route;
}
function expeditionRoute(s){
  return s.route??floors.map(row=>row.map((type,i)=>({type,lane:row.length===1?1:i*2})));
}
function routeLinks(route,floor,index){
  const node=route[floor]?.[index];
  if(Array.isArray(node?.next))return node.next;
  return (route[floor+1]??[]).map((target,i)=>node&&Math.abs(node.lane-target.lane)<=1?i:-1).filter(i=>i>=0);
}
function reachableNodes(s){
  const route=expeditionRoute(s),row=route[s.floor]??[];
  const previous=s.routeTrail?.[s.floor-1];
  return previous===undefined?row.map((_,i)=>i):routeLinks(route,s.floor-1,previous);
}
const encounterEvents=[
  {
    choices:[['supplies','Take a Potion and 20 gold'],['ball','Take a Poké Ball']],
    scenes:[
      ['The ranger’s cache','Mira’s trail ribbon marks a dry box under the roots. A ranger left supplies there for whoever came looking for her.'],
      ['The rope station','Mira’s chalk arrows lead to an old winch. Its supply box is still dry above the flooded tunnel.'],
      ['The survey camp','You find an abandoned survey camp at the foot of a carved arch. Mira left spare supplies under the tarp for the return trip.'],
      ['Lost and found','Your radio leads you to a supply crate caught between two stretches of the same path. Mira calls in to tell you which latch still opens.']
    ]
  },
  {
    choices:[['heal','Rest here · restore 20% max HP to each living ally'],['gold','Search nearby · gain 30 gold']],
    scenes:[
      ['The listening pool','Several wild Pokémon trade calls across a warm spring. Mira drew the scene in the margin of her map. You can rest here or search the bank.'],
      ['The hot seam','A warm current runs through a crack in the cavern. Mira circled this spot as a safe place to rest when the lower paths flood.'],
      ['The sheltered cistern','The old cistern still holds clean water. Mira marked the shallow steps where wild Pokémon came down to drink.'],
      ['The quiet ledge','The same gust keeps passing below you, but the air on this ledge is still. Mira’s voice comes through clearly enough to suggest you stop and rest.']
    ]
  },
  {
    choices:[['gold','Take 30 gold'],['prune','Remove one non-signature card from your deck']],
    scenes:[
      ['The field ranger','A ranger remembers Mira lending out field gear to watch how wild Pokémon use it. The ranger offers you travel money or help sorting your deck.'],
      ['The tunnel guide','A guide saw Mira leave half her equipment behind before squeezing into the next passage. The guide offers you travel money or help sorting your own kit.'],
      ['The stone reader','A ruin surveyor recognized Mira’s drawing of two Pokémon taking turns at a waymark. The surveyor offers travel money or help sorting your deck.'],
      ['A call from camp','A supply box slides across a fissure and your radio comes alive. “I can send you the last of my travel money, or talk you through which card you can spare.”']
    ]
  },
  {
    choices:[['research','Take Professor’s Notes'],['ball','Take a Poké Ball']],
    scenes:[
      ['The satchel in the brambles','Mira’s satchel hangs from a branch above the trail. Inside, a page asks whether one Pokémon can recognize its partner’s call from beyond the ridge.'],
      ['A page above the waterline','A loose page is wedged beside a dry ledge. Mira recorded a second call coming back before the first echo had faded.'],
      ['A rubbing of the gate','Beside an old carving of two Pokémon, you find a fresh rubbing folded around a Poké Ball. Mira drew the order of their moves in the margin.'],
      ['A note on the wrong side','You find a fresh note tucked into a trail marker you passed an hour ago. “If the path folds again, wait for my call. Your Pokémon will hear where it came from.”']
    ]
  }
];
function encounterScene(s){
  const entry=encounterEvents[s.eventId]??encounterEvents[0];
  const [title,text]=entry.scenes[actIndex(s)];
  return {title,text,choices:entry.choices};
}
function relicEventScene(s){
  return relicEvents.find(scene=>scene.cost===s.relicEvent?.cost)??s.relicEvent;
}
function chooseNode(s,index,rng=Math.random){
  if(s.phase!=='map'||!reachableNodes(s).includes(index))return;
  const type=expeditionRoute(s)[s.floor][index].type;
  s.routeTrail??={};
  s.routeTrail[s.floor]=index;
  s.node=type;
  s.lane=index;
  if(['wild','elite','doubleElite','trainer','boss'].includes(type))beginBattle(s,type,rng);
  else{
    s.phase=type;
    if(type==='event'){
      s.eventId=Math.floor(rng()*encounterEvents.length);
      if(isExpedition(s)?currentAct(s).events.includes(s.floor+1):s.floor===4||s.floor===9){
        const id=rollRelic(s,rng);
        if(id)s.relicEvent={cost:relicEvents[Math.floor(rng()*relicEvents.length)].cost,id};
      }
    }
    if(type==='mart'){s.martSold=[];stockRelics(s,rng);stockEvolutionStones(s,rng);if(!s.coop)stockMartCards(s,rng);}
    if((type==='mart'||type==='rest')&&hasRelic(s,'sootheBell')){
      for(const mon of s.party.filter(living)){
        const before=mon.hp;
        heal(mon,8);
        if(mon.hp>before){
          activateRelic(s,'sootheBell');
          log(s,'Soothe Bell: '+mon.name+' restores '+(mon.hp-before)+' HP.');
        }
      }
    }
  }
}
function retireKnockedOut(s){
  const fallen=s.party.filter(mon=>!living(mon));
  if(!fallen.length)return;
  s.party=s.party.filter(living);
  for(const mon of fallen){
    returnFaintedHeldItem(s,mon);
    log(s,mon.name+' left the party after being knocked out.');
  }
}
function pruneUnavailableCards(s){
  const allies=s.party.filter(living);
  s.deck=s.deck.filter(id=>{
    const card=cards[id];
    if(!card)return true;
    if(card.owner)return allies.some(mon=>ownsCard(mon,card));
    if(card.alphaOnly)return allies.some(mon=>mon.alpha&&mon.type===card.type&&(!card.bound||ownsCard(mon,card)));
    return true;
  });
}
function fillCaptureSlots(s){
  while(s.party.length<3&&s.combat.captures.length)addCapture(s,s.combat.captures.shift());
}
function captureKit(s,mon){
  const kit=[...pokemon[mon.id].deck];
  if(mon.alpha)kit.push(alphaCards[mon.type]+(hasPortablePc(s)?'~'+mon.uid:''));
  return kit;
}
function addCapture(s,caught){
  caught.hp=Math.ceil(caught.maxHp/2);
  s.party.push(caught);
  s.deck.push(...captureKit(s,caught));
  (s.combat.recruitRewardCards??=[]).push(...pokemon[caught.id].deck);
  const echo=echoByFamily[speciesFamily(caught.id)];
  if(echo)(s.combat.recruitEchoes??=[]).push(echo+'~'+caught.uid);
}

const PC_CAPACITY=3;
const PC_HP_LOSS_PERCENT=5;
function hasPortablePc(s){return !s.coop&&isExpedition(s)&&s.floor+1>=acts[1].first;}
function pcReserves(s){return hasPortablePc(s)?s.pcReserves??[]:[];}
function pcFloorLoss(s,mon){
  if(!hasPortablePc(s)||s.floor+1<acts[2].first)return 0;
  return Math.max(0,Math.min(mon.hp-1,Math.ceil(mon.maxHp*PC_HP_LOSS_PERCENT/100)));
}
function canManagePc(s){return hasPortablePc(s)&&s.phase==='map'&&!s.cinematic&&!s.evolutionReveal&&!s.techniqueOffer;}
function bindUnassignedAlphaCards(s){
  const activeAlphas=s.party.filter(mon=>living(mon)&&mon.alpha);
  const assigned=new Set(s.deck.map(id=>cards[id]).filter(card=>card?.alphaOnly&&card.bound).map(card=>card.ownerId));
  s.deck=s.deck.map(id=>{
    const card=cards[id];
    if(!card?.alphaOnly||card.bound)return id;
    const matching=activeAlphas.filter(mon=>mon.type===card.type);
    const mon=matching.find(mon=>!assigned.has(mon.uid))??matching[0];
    if(!mon)return id;
    assigned.add(mon.uid);
    return id+'~'+mon.uid;
  });
}
function packMemberCards(s,mon){
  bindUnassignedAlphaCards(s);
  const packed=[];
  s.deck=s.deck.filter(id=>{
    const card=cards[id];
    const owned=card&&(card.owner||card.alphaOnly&&card.bound)&&ownsCard(mon,card);
    if(owned)packed.push(id);
    return !owned;
  });
  return packed;
}
function storePartyMember(s,slot){
  if(!canManagePc(s)||!Number.isInteger(slot)||!living(s.party[slot])||
     s.party.filter(living).length<2||pcReserves(s).length>=PC_CAPACITY)return false;
  const mon=s.party[slot];
  mon.storedCards=packMemberCards(s,mon);
  (s.pcReserves??=[]).push(mon);
  s.party.splice(slot,1);
  log(s,mon.name+' moved to the Portable PC.');
  return true;
}
function deployReserve(s,reserveSlot,partySlot){
  if(!canManagePc(s)||!Number.isInteger(reserveSlot))return false;
  const reserves=pcReserves(s),mon=reserves[reserveSlot];
  if(!living(mon))return false;
  if(partySlot===undefined?s.party.length>=3:!Number.isInteger(partySlot)||!living(s.party[partySlot]))return false;
  const storedCards=mon.storedCards??[];
  if(partySlot===undefined){
    reserves.splice(reserveSlot,1);
    s.party.push(mon);
    log(s,mon.name+' joined the active party.');
  }else{
    const outgoing=s.party[partySlot];
    outgoing.storedCards=packMemberCards(s,outgoing);
    reserves[reserveSlot]=outgoing;
    s.party[partySlot]=mon;
    log(s,mon.name+' swapped in for '+outgoing.name+'.');
  }
  s.deck.push(...storedCards);
  delete mon.storedCards;
  return true;
}
const evolutionBySpecies={};
for(const [id,,,base] of evolvedRoster)(evolutionBySpecies[base]??=[]).push(id);
const evolutionStones=[
  ['fireStone','Fire Stone','Fire'],['waterStone','Water Stone','Water'],
  ['thunderStone','Thunder Stone','Thunder'],['leafStone','Leaf Stone','Grass'],
  ['moonStone','Moon Stone','Incolor'],['sunStone','Sun Stone','Fight'],
  ['shinyStone','Shiny Stone','Psychic'],['duskStone','Dusk Stone','Dark'],
  ['dawnStone','Dawn Stone','Dragon'],['ironStone','Iron Stone','Steel']
].map(([id,name,type])=>({id,name,type,price:145}));
function ownsCard(mon,card){
  return card.bound?mon.uid===card.ownerId:mon.id===card.owner;
}
function evolutionTargets(mon){
  return evolutionBySpecies[mon.speciesId??mon.id]??[];
}
function evolvedSpecies(mon){return evolutionTargets(mon)[0];}
function evolutionOptions(s,type){
  const recruited=[...s.party,...pcReserves(s)];
  return s.party.flatMap(mon=>living(mon)&&(!type||mon.type===type)?
    evolutionTargets(mon).filter(id=>(!stageTwoIds.has(id)||actIndex(s)>=2)&&!recruited.some(other=>other.id===id))
      .map(id=>({mon,id})):[]);
}
function evolutionCandidates(s,type){return [...new Set(evolutionOptions(s,type).map(({mon})=>mon))];}
function evolvePartyMember(s,memberUid,targetId){
  if(!['mart','evolution'].includes(s.phase))return false;
  const option=evolutionOptions(s).find(({mon,id})=>mon.uid===memberUid&&(!targetId||id===targetId));
  if(!option)return false;
  const {mon,id}=option,base=mon.id,evolved=pokemon[id];
  const bonus=mon.luckyEggHp??0;
  const alphaMultiplier=mon.alpha?(mon.alphaMultiplier??(mon.maxHp-bonus===Math.ceil(pokemon[base].hp*1.55)?1.55:1.3)):1;
  const maxHp=Math.ceil(evolved.hp*alphaMultiplier)+bonus;
  const hp=Math.min(maxHp,mon.hp+maxHp-mon.maxHp);
  const bind=(cardId,upgraded=false)=>cardId.split('~')[0]+(upgraded?'+':'')+'~'+memberUid;
  let replaced=false;
  if(hasPortablePc(s)&&mon.alpha&&mon.type!==evolved.type)bindUnassignedAlphaCards(s);
  s.deck=s.deck.flatMap(cardId=>{
    const card=cards[cardId];
    if(card?.alphaOnly&&card.bound&&ownsCard(mon,card))return [bind(alphaCards[evolved.type],card.upgraded)];
    if(!card||!card.owner||!ownsCard(mon,card))return [cardId];
    if(card.kind!=='Signature')return [bind(cardId)];
    if(replaced)return [];
    replaced=true;
    if(card.lab)return [bind(card.evolvedLab??cardId.split(/[+~]/)[0],card.upgraded)];
    return [bind(evolved.signature,card.upgraded)];
  });
  if(!replaced)s.deck.push(bind(evolved.signature));
  s.deck.push(bind(evolved.moves[1]));
  const {hp:baseHp,...profile}=evolved;
  Object.assign(mon,profile,{id,speciesId:id,maxHp,hp});
  if(mon.alpha)mon.label='Alpha '+mon.name;
  dexEntry(s,id).evolved=true;
  s.evolutionReveal={from:base,to:id};
  log(s,pokemon[base].name+' evolved into '+mon.name+'!');
  return true;
}
function stockEvolutionStones(s,rng=Math.random,excluded=[]){
  if(!s.martStones){
    const available=evolutionStones.filter(stone=>!excluded.includes(stone.id)&&!s.martSold?.includes(stone.id));
    const matching=available.filter(stone=>evolutionCandidates(s,stone.type).length);
    const other=available.filter(stone=>!matching.includes(stone));
    const count=matching.length?2:1+Math.floor(rng()*2);
    s.martStones=[...shuffle(matching,rng),...shuffle(other,rng)].slice(0,count).map(stone=>stone.id);
  }
  return s.martStones.map(id=>evolutionStones.find(stone=>stone.id===id)).filter(Boolean);
}
function buyEvolutionStone(s,id,memberUid,targetId){
  if(s.phase!=='mart'||!s.martStones?.includes(id)||s.martSold?.includes(id))return false;
  const stone=evolutionStones.find(item=>item.id===id);
  if(!stone||s.gold<stone.price)return false;
  const eligible=evolutionOptions(s,stone.type);
  const option=memberUid===undefined&&eligible.length===1?eligible[0]:
    eligible.find(({mon,id})=>mon.uid===memberUid&&(!targetId||id===targetId));
  if(!option||!evolvePartyMember(s,option.mon.uid,option.id))return false;
  s.gold-=stone.price;
  (s.martSold??=[]).push(id);
  return true;
}
function finishAlphaEncounter(s){
  if(isExpedition(s)&&s.node==='boss')recoverAfterFloor(s,true);
  const bird=s.combat?.enemies.find(mon=>mon.legendary);
  if(bird?.technique&&!s.deck.includes(bird.technique))s.techniqueOffer=bird.technique;
  if(evolutionCandidates(s).length){s.phase='evolution';return;}
  if(isFinalBattle(s))s.phase='victory';
  else rollRewards(s);
}
function resolveTechnique(s,take){
  const id=s.techniqueOffer;
  if(!cards[id]?.legendaryTechnique||!['reward','relic','map','victory'].includes(s.phase))return false;
  if(take&&!s.deck.includes(id))s.deck.push(id);
  delete s.techniqueOffer;
  return true;
}
function resolveMilestoneEvolution(s,memberUid,targetId){
  if(s.phase!=='evolution'||(memberUid!==undefined&&!evolvePartyMember(s,memberUid,targetId)))return false;
  if(isFinalBattle(s))s.phase='victory';
  else rollRewards(s);
  return true;
}
function resolveCapture(s,choice){
  const queue=s.combat?.captures;
  if(s.phase!=='capture'||!queue?.length)return false;
  const pc=hasPortablePc(s),reserves=pcReserves(s);
  const partySlot=Number.isInteger(choice)&&s.party[choice]?choice:undefined;
  const reserveSlot=typeof choice==='string'&&/^reserve-\d+$/.test(choice)?Number(choice.slice(8)):undefined;
  const storage=pc&&(choice==='store'&&reserves.length<PC_CAPACITY||Boolean(reserves[reserveSlot]));
  const join=pc&&choice==='party'&&s.party.length<3;
  if(choice!==undefined&&partySlot===undefined&&!storage&&!join)return false;
  const caught=queue.shift();
  if(storage){
    caught.hp=Math.ceil(caught.maxHp/2);
    caught.storedCards=captureKit(s,caught);
    (s.pcReserves??=[])[reserveSlot??reserves.length]=caught;
    log(s,caught.name+' was sent to the Portable PC.');
  }else if(join)addCapture(s,caught);
  else if(partySlot!==undefined){
    const outgoing=s.party[partySlot];
    if(pc){
      if(reserves.length<PC_CAPACITY){
        outgoing.storedCards=packMemberCards(s,outgoing);
        (s.pcReserves??=[]).push(outgoing);
      }else bindUnassignedAlphaCards(s);
    }
    s.party.splice(partySlot,1);
    addCapture(s,caught);
    s.party.splice(partySlot,0,s.party.pop());
    pruneUnavailableCards(s);
  }
  if(!queue.length){
    if(isMilestone(s))finishAlphaEncounter(s);
    else rollRewards(s);
  }
  return true;
}
function restorePartyOrder(s){
  const order=s.combat?.partyOrder;
  if(!order)return;
  const ordered=order.map(id=>s.party.find(mon=>mon.uid===id)||s.party.find(mon=>mon.id===id)).filter(Boolean);
  s.party=[...new Set([...ordered,...s.party])];
  delete s.combat.partyOrder;
}
function collectCaptures(s){
  restorePartyOrder(s);
  for(const caught of s.combat?.captures??[]){
    addCapture(s,caught);
  }
  if(s.combat)s.combat.captures=[];
}
function advance(s){
  retireKnockedOut(s);
  if(!s.combat)recoverAfterFloor(s);
  collectCaptures(s);
  pruneUnavailableCards(s);
  s.floor++;
  updateStarterRunStats(s);
  s.phase=s.floor>=totalFloors(s)?'victory':'map';
  if(isExpedition(s)&&s.node==='boss'&&s.floor===acts[0].last)s.cinematic={id:'caverns',beat:0};
  if(isExpedition(s)&&s.node==='boss'&&s.floor===acts[1].last)s.cinematic={id:'ruins',beat:0};
  delete s.combat;
  delete s.martSold;
  delete s.martCardRemoved;
  delete s.martUpgrades;
  delete s.martCards;
  delete s.martStones;
  delete s.martRelics;
  delete s.relicEvent;
  delete s.legendaryReward;
}
const martStock=[
  {id:'potion',price:25},
  {id:'pokeBall',price:30},
  {id:'campSupplies',price:35},
  {id:'smokeBall',price:40},
  {id:'xAttack',price:45},
  {id:'superPotion',price:50},
  {id:'pokeDoll',price:35},
  {id:'xDefense',price:40},
  {id:'direHit',price:55},
  {id:'ether',price:65}
];
const martStaples=['potion','pokeBall','campSupplies','superPotion'];
function stockMartCards(s,rng=Math.random){
  s.martCards??=[...martStaples,...shuffle(martStock.map(item=>item.id).filter(id=>!martStaples.includes(id)),rng).slice(0,2)];
}
// Visits saved before stock rotated keep the original six cards.
function martCards(s){
  const ids=s.martCards??martStock.slice(0,6).map(item=>item.id);
  return martStock.filter(item=>ids.includes(item.id));
}
const martUpgradePrice=60,martUpgradeStep=30;
function upgradePrice(s){return martUpgradePrice+martUpgradeStep*(s.martUpgrades??0);}
function upgradeDeckCard(s,index){
  if(!Number.isInteger(index)||!canUpgradeCard(s.deck[index]))return false;
  const before=cards[s.deck[index]].name;
  s.deck[index]=upgradedKey(s.deck[index]);
  log(s,'Upgraded '+before+'.');
  return true;
}
function buyCardUpgrade(s,index){
  const price=upgradePrice(s);
  if(s.phase!=='mart'||s.coop||s.gold<price||!upgradeDeckCard(s,index))return false;
  s.gold-=price;
  s.martUpgrades=(s.martUpgrades??0)+1;
  return true;
}
function buyMartCard(s,id){
  const item=martCards(s).find(item=>item.id===id);
  if(s.phase!=='mart'||!item||s.gold<item.price||s.martSold?.includes(id))return false;
  s.gold-=item.price;
  (s.martSold??=[]).push(id);
  s.deck.push(id);
  log(s,'Bought '+cards[id].name+' for '+item.price+' gold.');
  return true;
}
const martCardRemovalPrice=50;
function removableDeckCard(s,index){
  const card=cards[s.deck[index]];
  return s.deck.length>1&&Number.isInteger(index)&&card&&card.kind!=='Signature'?card:null;
}
function removeMartCard(s,index){
  if(s.phase!=='mart'||s.coop||s.martCardRemoved||s.gold<martCardRemovalPrice)return false;
  const card=removableDeckCard(s,index);
  if(!card)return false;
  s.deck.splice(index,1);
  s.gold-=martCardRemovalPrice;
  s.martCardRemoved=true;
  log(s,'Removed '+card.name+' from the deck for '+martCardRemovalPrice+' gold.');
  return true;
}
function canReroll(s){
  return hasRelic(s,'vsSeeker')&&!s.vsSeekerUsed&&(s.phase==='mart'||s.phase==='reward'&&s.reward?.length>0||
    s.phase==='relic'&&['Boss relic','Elite relic'].includes(s.relicOffer?.source));
}
function rerollOffers(s,rng=Math.random){
  if(!canReroll(s))return false;
  if(s.phase==='mart'){
    const oldRelics=stockRelics(s,rng);
    const oldStones=stockEvolutionStones(s,rng).map(stone=>stone.id);
    delete s.martRelics;
    delete s.martStones;
    stockRelics(s,rng,oldRelics);
    stockEvolutionStones(s,rng,oldStones);
  }else if(s.phase==='reward'){
    const next=cardRewards(s,rng,s.reward);
    if(next.every(id=>s.reward.includes(id)))return false;
    s.reward=next;
  }else{
    const offer=s.relicOffer;
    if(offer.source==='Boss relic'){
      const pool=shuffle(relicPool(s,'Boss').filter(id=>!offer.ids.includes(id)),rng);
      if(!pool.length)return false;
      offer.ids=[...pool,...offer.ids].slice(0,offer.ids.length);
    }else{
      const found=rollRelic(s,rng,offer.ids,radarReward(s));
      if(!found)return false;
      offer.ids=[found];
    }
  }
  s.vsSeekerUsed=true;
  activateRelic(s,'vsSeeker');
  log(s,'Vs. Seeker refreshes your options.');
  return true;
}
function chooseReward(s,id){if(s.phase!=='reward'||id&&!s.reward.includes(id))return;if(id)addRewardCard(s.deck,id);advance(s);}
function rest(s,option){if(s.phase!=='rest')return;if(option==='heal')s.party.filter(p=>!p.ko).forEach(p=>p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.35)));if(option==='train')s.deck.push('research');if(option?.startsWith('upgrade-')&&!upgradeDeckCard(s,Number(option.slice(8))))return;advance(s);}
function eventHealing(mon){return Math.min(mon.maxHp-mon.hp,Math.ceil(mon.maxHp*.2));}
function event(s,option){
  if(s.phase!=='event')return;
  const scene=encounterScene(s);
  if(option!=='leave'&&!scene.choices.some(([id])=>id===option)&&
    !(scene.choices.some(([id])=>id==='prune')&&option.startsWith('remove-')))return;
  if(option==='ball')s.deck.push('pokeBall');
  else if(option==='supplies'){s.deck.push('potion');s.gold+=20;}
  else if(option==='heal')for(const mon of s.party.filter(living))heal(mon,eventHealing(mon));
  else if(option==='gold')s.gold+=30;
  else if(option==='research')s.deck.push('research');
  else if(option.startsWith('remove-')){
    const index=Number(option.slice(7));
    if(!removableDeckCard(s,index))return;
    s.deck.splice(index,1);
  }else if(option!=='leave')return;
  delete s.eventId;
  advance(s);
}

return {cardArt,floorsInRun:acts.at(-1).last,labOptions,labSignature,chooseLabSignature,applyLabSignature,gearShelf,caughtSpecies,shelfItems,echoMove:id=>echoByFamily[speciesFamily(id)],upgradedKey,canUpgradeCard,addRewardCard,martCards,upgradePrice,buyCardUpgrade,upgradeDeckCard,SAVE_KEY,RAID_AWAKENING_PERCENT,totalFloors,actList,actIndex,currentAct,plannedBoss,cavernWildCount,isFinalBattle,battleGold,relics,relicPrices,canEquipRelics,equipRelic,offerStarterGift,chooseRelic,stockRelics,buyRelic,relicSellPrice,sellRelic,relicEventCost,relicTradePreview,resolveRelicEvent,shuffle,fresh,makeMon,MAX_STARTER_CARDS,MAX_STARTER_POINTS,getStarterDeckPoints,starterCardAllowed,starterCardProblem,canAddStarterCard,getDefaultStarterDeck,start,recordStarterRun,draw,enemyCount,living,upgradeSave,beginBattle,intent,enemySwapPlan,enemyTarget,lane,ruinsWard,captureHabitats,isRuinsGuardian,inReach,switchAdjacent,selectEnemy,cardActors,cardActor,cardEnergy,affordableActors,hasAllyEffect,attackDamage,typeMatchup,previewAttack,incomingDamage,resolveHit,actForTrainer,cardRewards,deckCardCopies,bossShellClosed,inShadowRift,timeLockCandidate,previewRecoil,hauntingEchoIndex,rewardPool,cardTarget,captureProblem,captureChance,protectedBall,resolveCapture,PC_CAPACITY,PC_HP_LOSS_PERCENT,hasPortablePc,pcReserves,pcFloorLoss,canManagePc,storePartyMember,deployReserve,resolveTechnique,evolutionCandidates,evolutionOptions,evolutionTargets,evolvedSpecies,evolutionStones,stockEvolutionStones,buyEvolutionStone,resolveMilestoneEvolution,evolvePartyMember,play,discardResearchCard,endTurn,forecastEnemyTurn,generateRoute,expeditionRoute,routeLinks,reachableNodes,encounterEvents,encounterScene,relicEventScene,chooseNode,advance,recoverAfterFloor,martStock,buyMartCard,martCardRemovalPrice,removableDeckCard,removeMartCard,canReroll,rerollOffers,chooseReward,rest,eventHealing,event};})();

export { types, pokemon, cards, enemies, floors, acts, storyPremise, expeditionStory, starterGiftNote, expeditionCinematics, researchCampNotes, nodeMeta, wildRoster, playableStarterIds, pokeBallRules, alphaCards, evolvedRoster, relics, relicPrices, matchesMoveType, game };
