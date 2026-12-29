const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const index = path.join(__dirname, '..', 'index.html');
const standalone = path.join(__dirname, '..', '..', 'outputs', 'Pokemon-Tacos.html');
const html = fs.readFileSync(fs.existsSync(index) ? index : standalone, 'utf8');
const app = html.match(/<script type="module">[\s\S]*?await globalThis\.takosAccount\?\.initialize\(\);\s*([\s\S]+)<\/script>/)[1];
const core = fs.readFileSync(path.join(__dirname, '..', 'server', 'game-core.mjs'), 'utf8').replace(/^export \{.*\};$/m, '');
const script = app.replace('(()=>{', () => '(()=>{\n' + core);
const closure = script.lastIndexOf('})();');

test('relic choices put all three selection buttons in aligned card footers', () => {
  const { game, setState, html, click } = loadGame();
  const run=game.start('joltik');
  run.phase='relic';
  run.relicOffer={source:'Starter Gift',ids:['quickClaw','leftovers','wideLens']};
  setState(run);
  const buttons=html().match(/<div class="relic-cta"><button[^>]+data-action="take-relic:[^"]+"/g);
  assert.equal(buttons.length,3);
  click('take-relic:wideLens');
  assert.ok(run.relics.includes('wideLens'));
});

function loadGame(initialHash, dom={}) {
  const handlers = {};
  const listeners = {};
  const location={hash:initialHash};
  const pages={};
  const setHash=(_state,_title,hash)=>{location.hash=hash;};
  const browser=initialHash===undefined?{}:{location,history:{pushState:setHash,replaceState:setHash},addEventListener:(name,handler)=>{pages[name]=handler;}};
  const root = { addEventListener(name, handler) { handlers[name] = handler; (listeners[name]??=[]).push(handler); }, querySelector() {}, querySelectorAll() { return []; }, ...dom.root };
  const click = action => handlers.click({
    target: { closest: selector => selector === '[data-action]' ? { dataset: { action } } : null }
  });
  const result = vm.runInNewContext('"use strict";\n' + script.slice(0, closure) + '\nreturn { game, cards, card, mainMenu, battleSpriteSize, pokemonHeightDm, pokemon, enemies, setState(next) { state=next; render(); } };\n' + script.slice(closure), {
    document: { querySelector: () => root, addEventListener() {}, createElement: dom.createElement },
    localStorage: dom.storage ?? { getItem: () => null, setItem() {} },
    takosAccount: dom.account,
    developerTools: null,
    performance: { now: () => 1000 },
    matchMedia: dom.matchMedia,
    ...browser
  });
  return { ...result, click, dispatch: (name,event)=>listeners[name].forEach(handler=>handler(event)), html: () => root.innerHTML, location, visit(hash) { location.hash=hash; pages.hashchange(); } };
}

test('Achievements renders solo records, legacy starter stats, and account-only co-op totals',async()=>{
  const history=[
    {id:'clear',starter:'piplup',outcome:'victory',floor:50,damage:1200,date:'2026-12-05T12:00:00.000Z'},
    {id:'loss',starter:'piplup',outcome:'defeat',floor:7,damage:null,date:'2026-12-04T12:00:00.000Z'},
    {id:'loss',starter:'piplup',outcome:'defeat',floor:7,damage:null},
    {id:'abandoned',starter:'piplup',outcome:'map',floor:8}
  ];
  const storage={getItem:key=>key==='takos-run-history-v1'?JSON.stringify(history):null,setItem() {}};
  let finishLoad;
  const account={storage,username:()=> 'Trainer',showStatus(){},coop(path){
    assert.equal(path,'/records');
    return new Promise(resolve=>{finishLoad=resolve;});
  }};
  const {game,setState,html}=loadGame('#/achievements',{account});
  const run=game.fresh();
  run.dex={starterRuns:{varoom:{runs:3,wins:1,bestFloor:17}}};
  setState(run);
  assert.match(html(),/<dt>Finished<\/dt><dd>2<\/dd>/);
  assert.match(html(),/<dt>Win rate<\/dt><dd>50%<\/dd>/);
  assert.match(html(),/<dt>Best Marker<\/dt><dd>50<\/dd>/);
  assert.match(html(),/Varoom<\/th><td>3<\/td>\s*<td>1<\/td><td>17<\/td>/);
  assert.match(html(),/Loading co-op records/);
  finishLoad({
    bySize:{2:{completed:3,wins:2,bestFloor:13},3:{completed:0,wins:0,bestFloor:0}},
    recent:[{starter:'trapinch',size:2,outcome:'victory',floor:13,date:'2026-12-06T12:00:00.000Z'}]
  });
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(html(),/2 trainers<\/th><td>3<\/td><td>2<\/td>\s*<td>67%<\/td><td>13<\/td>/);
  assert.match(html(),/Trapinch<\/th><td>2 trainers<\/td>\s*<td class="record-win">Region 1 cleared<\/td>/);
  const guest=loadGame('#/achievements',{storage});
  guest.setState(guest.game.fresh());
  assert.match(guest.html(),/Sign in to see your two- and three-trainer records/);
  assert.match(guest.html(),/<dt>Finished<\/dt><dd>2<\/dd>/);
});

function defeatAlpha(game, run, floor) {
  run.floor = floor - 1;
  game.chooseNode(run, 0, () => 0);
  for (const enemy of run.combat.enemies) enemy.hp = 1;
  run.combat.hand = run.combat.enemies.map(() => 'tackle');
  while (run.phase === 'combat' && run.combat.hand.length) assert.equal(game.play(run, 0), true);
}

test('Marker 6 evolution keeps the original teammate and its move cards through rewards and reload', () => {
  const { game, cards } = loadGame();
  let run = game.start('growlithe');
  delete run.route;
  const starterUid = run.party[0].uid;
  defeatAlpha(game, run, 6);
  assert.equal(run.phase, 'evolution');
  assert.equal(game.resolveMilestoneEvolution(run, starterUid), true);
  assert.equal(run.combat.partyOrder, undefined);

  // Recreate a pre-fix reward save that still has Growlithe in its combat order.
  run.combat.partyOrder = ['growlithe'];
  run = game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.equal(run.phase,'relic');
  assert.equal(run.relicOffer.ids.length,3);
  assert.ok(game.chooseRelic(run,run.relicOffer.ids[0]));
  game.chooseReward(run);
  assert.equal(run.phase, 'map');
  assert.equal(run.floor, 6);
  assert.equal(run.party.length, 1);
  assert.equal(run.party[0].speciesId, 'arcanine');
  assert.equal(run.party[0].uid, starterUid);
  assert.equal(game.cardActor(run, cards['ember~' + starterUid]), run.party[0]);
  assert.ok(run.deck.includes('arcanineSignature~' + starterUid));
});

test('run history counts launches and assigns summit wins to the original starter', () => {
  const { game } = loadGame();
  const run = game.start('growlithe');
  game.recordStarterRun(run);
  defeatAlpha(game, run, 13);
  assert.equal(game.resolveMilestoneEvolution(run, run.party[0].uid), true);
  assert.equal(run.phase,'relic');
  assert.equal(run.relicOffer.ids.length,3);
  assert.ok(game.chooseRelic(run,run.relicOffer.ids[0]));
  game.chooseReward(run);
  assert.equal(run.dex.starterRuns.growlithe.bestFloor, 14);
  defeatAlpha(game, run, 50);
  assert.equal(run.phase, 'victory');
  assert.equal(run.dex.starterRuns.growlithe.runs, 1);
  assert.equal(run.dex.starterRuns.growlithe.wins, 1);
  assert.equal(run.dex.starterRuns.growlithe.bestFloor, 50);
  assert.equal(run.dex.starterRuns.arcanine, undefined);
});

test('New game opens Trailhead and Begin ascent is available only in Wishlist', () => {
  const { mainMenu, click } = loadGame();
  assert.match(mainMenu(), /data-action="builder".*New game/);
  click('builder');

  assert.match(mainMenu(), /Choose your starter/);
  assert.doesNotMatch(mainMenu(), /data-action="launch"/);
  click('launch');
  assert.match(mainMenu(), /Choose your starter/);
  click('starter-select:piplup');
  click('trail-step:deckbuilder');
  assert.match(mainMenu(), /Build your starter deck/);
  assert.doesNotMatch(mainMenu(), /data-action="launch"/);
  click('trail-step:planner');
  assert.match(mainMenu(), /id="plan-tab-plannedCards"[^>]*aria-pressed="true"/);
  assert.match(mainMenu(), /data-action="launch"/);
  click('trail-step:deckbuilder');
  assert.match(mainMenu(), /Piplup/);
  click('trail-step:builder');
  assert.match(mainMenu(), /data-action="starter-select:piplup" aria-pressed="true"/);
  click('home');
  assert.match(mainMenu(), /data-action="builder".*New game/);
});

for (const [floor, type, divisor] of [[1, 'wild', 2], [6, 'trainer', 4]]) {
  test(`Marker ${floor} Poké Ball enforces the HP threshold and consumes a failed copy only`, () => {
    const { game } = loadGame();
    const run = game.start('growlithe');
    run.floor = floor - 1;
    game.beginBattle(run, type, () => 0);
    const combat = run.combat;
    const enemy = combat.enemies[0];
    const originalMax = enemy.maxHp;
    const hp = Math.floor(originalMax / divisor);
    run.deck = ['pokeBall', 'pokeBall', 'ember'];
    combat.hand = ['pokeBall', 'pokeBall'];
    combat.draw = ['ember'];
    enemy.hp = hp + 1;
    assert.equal(game.play(run, 0, undefined, undefined, 0, () => assert.fail('Invalid throws must not roll')), false);
    assert.equal(combat.energy, 3);
    assert.equal(combat.hand.length, 2);

    enemy.hp = hp;
    assert.equal(game.play(run, 0, undefined, undefined, 0, () => 0.5), true);
    assert.equal(combat.energy, 2);
    assert.equal(enemy.hp, hp);
    assert.equal(enemy.captured, undefined);
    assert.equal(combat.captures?.length ?? 0, 0);
    assert.equal(run.deck.filter(id => id === 'pokeBall').length, 1);
    assert.equal(game.upgradeSave(JSON.parse(JSON.stringify(run))).deck.filter(id => id === 'pokeBall').length, 1);
    assert.match(run.log[0], /broke free/);

    assert.equal(game.play(run, 0, undefined, undefined, 0, () => 0.499), true);
    assert.equal(enemy.captured, true);
    assert.equal(combat.exhaust.filter(id => id === 'pokeBall').length, 2);
    assert.equal(run.deck.filter(id => id === 'pokeBall').length, 1);
    assert.equal((combat.captures?.[0] ?? run.party[1])?.maxHp, originalMax);
  });
}

test('the route screen previews a connected path before entering the encounter', () => {
  const { click, html } = loadGame();
  click('builder');
  click('trail-step:deckbuilder');
  click('trail-step:planner');
  click('launch');
  assert.match(html(), /The empty lab/);
  assert.match(html(), /Skip cinematic/);
  click('cinematic-skip');
  assert.match(html(),/Mira’s gift/);
  click(html().match(/data-action="(gift-select:\w+)"/)[1]);
  click(html().match(/data-action="(take-relic:\w+)"/)[1]);
  assert.match(html(), /class="capture-planner trailhead route-redesign"/);
  assert.match(html(), /Choose your path/);
  assert.match(html(), /aria-label="Party"/);
  assert.match(html(), /Growlithe/);
  assert.match(html(), /68\/68 HP/);
  assert.match(html(), /aria-label="Marker 12:/);
  assert.doesNotMatch(html(), /<aside class="sidebar"|route-quick-picks/);
  const reachable=[...html().matchAll(/class="map-pin open"[^>]*data-action="node-preview:(\d+)"/g)];
  assert.ok(reachable.length>1);
  const index=reachable[1][1];
  click('node-preview:'+index);
  assert.match(html(), /Marker 1 of 50/);
  assert.match(html(), new RegExp('data-action="node:'+index+'"[^>]*>Go here'));
  click('node:'+index);
  assert.match(html(), /class="layout battle-layout"/);
});

test('Battle Log opens on demand and groups turns under team passives', () => {
  const { game, setState, html, click } = loadGame();
  const run=game.start('growlithe');
  game.chooseNode(run,0,()=>0);
  game.endTurn(run);
  setState(run);
  const page=html();
  assert.doesNotMatch(page, /<aside class="sidebar"|Tacos Battle Colosseum|FLOOR 1 ·/);
  assert.match(page, /<h1>Wild encounter<\/h1>/);
  assert.match(page, /data-action="battle-log"/);
  assert.doesNotMatch(page, /class="chronicle-feed"/);
  click('battle-log');
  assert.match(html(), /role="dialog"[^>]*aria-label="Battle Log"/);
  assert.match(html(), /<h2>Battle Log<\/h2>[\s\S]*Team passives[\s\S]*Warm heart[\s\S]*data-log-turn="2" open[\s\S]*data-log-turn="1" ><summary>Turn 1/);
  assert.match(html(), /class="damage">[^<]+damage/);
  click('close');
  assert.doesNotMatch(html(), /class="chronicle-feed"/);
});

test('selecting a card switches the targeting guide while keeping the hand and card order', () => {
  const { game, setState, click, html } = loadGame();
  const run=game.start('growlithe');
  game.chooseNode(run,0,()=>0);
  run.combat.hand=['ember','tackle'];
  setState(run);
  assert.doesNotMatch(html(), /class="command-dock choosing-target"/);
  click('play:0');
  assert.match(html(), /class="command-dock choosing-target"/);
  assert.match(html(), /Tap an opponent/);
  assert.match(html(), /class="hand"[\s\S]*Ember[\s\S]*Tackle/);
  click('tap-cancel');
  assert.doesNotMatch(html(), /class="command-dock choosing-target"/);
});

test('a selected card aims from its linked Pokémon and calls out super-effective hits', () => {
  const nodes=new Map();
  const node=(left,top)=>{
    const attributes=new Map();
    return {
      attributes,dataset:{},style:{},children:[],classList:{add(){}},
      contains:()=>false, append(child){this.children.push(child);},
      getBoundingClientRect:()=>({left,top,width:100,height:30,bottom:top+30}),
      setAttribute:(key,value)=>attributes.set(key,value), removeAttribute:key=>attributes.delete(key)
    };
  };
  const arrow=node(0,0), path=node(), badge=node(), message=node(), selected=node(160,400);
  arrow.getBoundingClientRect=()=>({left:0,top:0,width:620,height:480});
  selected.dataset.preview='0';
  arrow.querySelectorAll=()=>[path];
  arrow.querySelector=()=>badge;
  nodes.set('.card-target-arrow',arrow);
  nodes.set('.aim-message',message);
  nodes.set('[data-preview="0"]',selected);
  nodes.set('.combatant[data-ally="0"]',{querySelector:()=>node(60,120)});
  nodes.set('.combatant[data-ally="1"]',{querySelector:()=>node(70,220)});
  const createElement=()=>node();
  const {game,click,dispatch,setState,html}=loadGame('#/run',{
    root:{querySelector:selector=>nodes.get(selector)},createElement
  });
  const run=game.start('piplup');
  run.party.push(game.makeMon('growlithe'));
  run.floor=5;
  run.node='wild';
  game.beginBattle(run,'wild',()=>.1);
  run.combat.hand=['ember'];
  const before=JSON.stringify(run);
  const variants=[['Fire',null,'weakness',9],['Water','Fire','resistance',4],['Grass',null,'neutral',6]];
  setState(run);
  click('play:0');
  assert.match(html(),/class="aim-callout"[\s\S]*?<text[^>]*>Super effective!<\/text>/);
  for(const [i,[weakness,resistance,style,damage]] of variants.entries()){
    const index=i%2;
    const mon=run.combat.enemies[index];
    Object.assign(mon,{id:'aim-test-'+index,name:'Opponent '+index,weakness,resistance});
    const unit=node(350,130+index*70), plate=node(350,140+index*70), label=node(), health=node();
    unit.dataset.action='target:'+index;
    unit.closest=selector=>selector==='.combatant.enemy'?unit:null;
    unit.querySelector=selector=>({'.unit-plate':plate,'.unit-sprite':unit,'.health':health})[selector];
    plate.querySelector=()=>label;
    nodes.set('.combatant[data-action="target:'+index+'"]',unit);
    dispatch('pointerover',{target:unit,relatedTarget:null});
    assert.equal(arrow.dataset.matchup,style);
    assert.equal(health.children.length,1);
    assert.equal(label.children[0].textContent,'−'+damage);
    assert.match(message.textContent,new RegExp(damage+' HP damage.*STAB ×1.25'));
    assert.match(path.attributes.get('d'),/^M 172 241 C/);
    assert.ok(path.attributes.get('d').endsWith('347 '+(151+index*70)));
    if(style==='weakness')assert.match(badge.attributes.get('transform'),/^translate\(259\.5 [\d.]+\)$/);
  }
  assert.equal(run.combat.energy,JSON.parse(before).combat.energy);
  assert.deepEqual(Array.from(run.combat.hand),['ember']);
  assert.ok(run.combat.enemies.every(mon=>mon.hp>0&&mon.burn===0));
  const last=nodes.get('.combatant[data-action="target:0"]');
  dispatch('pointerout',{target:last,relatedTarget:null});
  assert.equal(arrow.attributes.get('hidden'),'');
});

test('Potion and Poké Ball retain their artwork and share the Item seal', () => {
  const { card, cards } = loadGame();
  assert.equal(cards.pokeBall.type,'Incolor');
  assert.match(card('pokeBall'), /class="card-art"><img class="move-art" src="assets\/moves\/item\.svg"[^>]*><svg class="energy-symbol poke-ball-symbol"/);
  const effect=card('pokeBall').match(/<span class="card-effect" title="([^"]+)">([\s\S]*?)<\/span>/);
  assert.match(effect[1],/75% chance below 25% HP/);
  assert.match(effect[1],/Deep Caverns Alpha and Ruins Guardian encounters/);
  assert.equal(effect[2],'Try to catch a weakened Pokémon.<br>Lose this copy for the run if it escapes. <strong>Exhaust</strong> on catch.');

  assert.match(card('potion'), /class="card-art"><img class="move-art" src="assets\/moves\/item\.svg"[^>]*><svg class="energy-symbol potion-symbol"/);
  assert.match(card('superPotion'), /class="card-art"><img class="move-art" src="assets\/moves\/item\.svg"[^>]*><svg class="energy-symbol potion-symbol"/);
  for(const [id,definition] of Object.entries(cards)){
    const seal=/<span class="type-seal" aria-label="Item"><svg class="energy-symbol item-symbol"/;
    if(definition.kind==='Item')assert.match(card(id),seal,id);
    else assert.doesNotMatch(card(id),seal,id);
  }
  assert.doesNotMatch(card('tackle'),/poke-ball-symbol/);
});

test('clicking a reward card adds it once and returns directly to the map', () => {
  const { game, setState, click, html, card } = loadGame();
  const run=game.start('growlithe');
  game.chooseNode(run,0,()=>0);
  run.phase='reward';
  run.reward=['ember','tackle','potion'];
  const before=run.deck.filter(id=>id==='ember').length;
  setState(run);
  assert.match(html(),/class="layout route-screen-layout reward-layout"/);
  assert.match(html(),/Your companions/);
  assert.doesNotMatch(html(),/<aside class="sidebar"|data-action="inspect:ember"|Choose Ember/);
  assert.equal((html().match(/<button class="game-card[^"]*" data-action="reward:/g)??[]).length,3);
  assert.match(html(), new RegExp(before+' in deck'));
  assert.match(card('ember'), /data-action="inspect:ember"/);
  click('reward:ember');
  assert.equal(run.phase,'map');
  assert.equal(run.deck.filter(id=>id==='ember').length,before+1);
  click('reward:ember');
  assert.equal(run.deck.filter(id=>id==='ember').length,before+1);
});

test('reward counts include a teammate’s bound copies of the same inherited move', () => {
  const {game,html,setState,click}=loadGame();
  const run=game.start('ralts');
  const [member]=run.party;
  run.phase='evolution';
  assert.ok(game.evolvePartyMember(run,member.uid));
  run.floor=26;
  assert.ok(game.evolvePartyMember(run,member.uid));
  delete run.evolutionReveal;
  const other=game.makeMon('kirlia');
  run.party.push(other);
  run.deck.push('gardevoirCarryover','kirliaMove~'+other.uid,'tackle','tackle');
  run.phase='reward';
  run.reward=['gardevoirCarryover','gardevoirMove','tackle'];
  setState(run);
  const offers=html().split('<div class="reward-offer">').slice(1);
  assert.match(offers[0],/reward:gardevoirCarryover[\s\S]*2 in deck/);
  assert.match(offers[1],/reward:gardevoirMove[\s\S]*1 in deck/);
  assert.match(offers[2],/reward:tackle[\s\S]*2 in deck/);
  click('reward:gardevoirCarryover');
  assert.equal(game.deckCardCopies(run,'gardevoirCarryover'),3);
  assert.equal(game.deckCardCopies(run,'kirliaMove~'+other.uid),1);
});

test('starters offer 13 cards with the same draft price spread and a full default deck', () => {
  const { game, cards } = loadGame();
  for (const id of ['growlithe','joltik','piplup','trapinch','varoom']) {
    const pool=Object.keys(cards).filter(key=>game.starterCardAllowed(key,id));
    assert.equal(pool.length,13,id);
    assert.equal(pool.filter(key=>cards[key].draftPts===1).length,6,id);
    assert.equal(pool.filter(key=>cards[key].draftPts===2).length,7,id);
    for(const key of ['tackle','leer','brace','sidestep']){
      assert.equal(game.canAddStarterCard(key,id,[]),false,key);
      assert.ok(game.start(id,[key]),key);
    }
    const deck=game.getDefaultStarterDeck(id);
    assert.equal(deck.length,10,id);
    assert.ok(deck.every(key=>!['Tackle','Leer'].includes(cards[key].name)),id);
    assert.equal(game.getStarterDeckPoints(deck),12,id);
    assert.ok(game.start(id,deck),id);
  }
});

for (const [starter,evolved,retained,oldSignature] of [
  ['growlithe','arcanine','fireFang','flameWheel'],
  ['joltik','galvantula','joltikPinMissile','electroWeb'],
  ['piplup','prinplup','piplupWhirlpool','bubbleBeam']
]) {
  test(evolved+' keeps starter cards and swaps in its evolved signature', () => {
    const { game, cards } = loadGame();
    const run=game.start(starter);
    const owner=run.party[0].uid;
    run.phase='evolution';
    assert.ok(game.evolvePartyMember(run,owner));
    assert.equal(run.party[0].passiveId,starter);
    assert.ok(run.deck.includes(retained+'~'+owner));
    assert.ok(!run.deck.some(id=>id.split('~')[0]===oldSignature));
    assert.ok(run.deck.includes(evolved+'Signature~'+owner));
    assert.ok(run.deck.includes(evolved+'Move~'+owner));
    assert.equal(game.cardActor(run,cards[retained+'~'+owner]), run.party[0]);
  });
}

test('the lobby exposes distinct deep links for Pokédex, Lab, and Achievements', () => {
  const { click, html, location, visit } = loadGame('');
  assert.equal(location.hash,'#/');
  assert.match(html(),/href="#\/pokedex"/);
  assert.match(html(),/href="#\/lab"/);
  assert.match(html(),/href="#\/achievements"/);
  click('menu-page:lab');
  assert.equal(location.hash,'#/lab');
  assert.match(html(),/<h1>Mira’s Lab<\/h1>/);
  visit('#/achievements');
  assert.match(html(),/<h1>Achievements<\/h1>/);
  visit('#/pokedex');
  assert.match(html(),/<h1>Pokédex<\/h1>/);
  assert.doesNotMatch(html(),/class="modal-backdrop"/);
  visit('#/');
  assert.match(html(),/lobby-home/);
});

test('a dedicated run link resumes the same run after visiting Pokédex', () => {
  const { click, html, location, visit } = loadGame('#/run/deck');
  assert.match(html(),/Build your starter deck/);
  click('trail-step:planner');
  click('launch');
  click('cinematic-next');
  assert.match(html(), /Mira’s last recording/);
  visit('#/pokedex');
  visit('#/run');
  assert.match(html(), /Mira’s last recording/);
  click('cinematic-next');
  assert.match(html(), /Into the Wilds/);
  click('cinematic-next');
  assert.match(html(),/Mira’s gift/);
  click(html().match(/data-action="(gift-select:\w+)"/)[1]);
  click(html().match(/data-action="(take-relic:\w+)"/)[1]);
  assert.equal(location.hash,'#/run');
  assert.match(html(),/Choose your path/);
  click('dex');
  assert.equal(location.hash,'#/pokedex');
  assert.match(html(),/<h1>Pokédex<\/h1>/);
  visit('#/run');
  assert.match(html(),/Choose your path/);
});

function relicBattle(game,id,starter='growlithe'){
  const run=game.start(starter);
  run.node='wild';
  if(id)run.relics=[id];
  if(game.relics[id]?.kind==='Held')game.equipRelic(run,id,run.party[0].uid);
  game.beginBattle(run,'wild',()=>0);
  const enemy=run.combat.enemies[0];
  Object.assign(enemy,{hp:100,maxHp:100,pattern:[{kind:'attack',value:8}]});
  return {run,enemy,holder:run.party[0]};
}

test('Trapinch can draft shared cards and starter-exclusive lines stay out of wild and Alpha pools', () => {
  const {game,cards,pokemon,click,mainMenu}=loadGame();
  click('builder');
  assert.match(mainMenu(),/data-action="starter-select:trapinch"/);
  click('starter-select:trapinch');
  assert.match(mainMenu(),/Arena Trap/);
  assert.match(mainMenu(),/Vibrava/);
  const deck=game.getDefaultStarterDeck('trapinch');
  assert.equal(deck.length,10);
  assert.equal(game.getStarterDeckPoints(deck),12);
  assert.equal(deck.filter(id=>id==='pokeBall').length,1);
  assert.equal(deck.filter(id=>cards[id].owner==='trapinch').length,9);
  for(const id of ['pokeBall','potion','campSupplies','research']){
    assert.ok(game.canAddStarterCard(id,'trapinch',[]),id);
  }
  for(const id of ['trapinchMudSlap','trapinchBide','trapinchRockSlide']){
    assert.ok(game.canAddStarterCard(id,'trapinch',[]),id);
    assert.equal(game.canAddStarterCard(id,'growlithe',[]),false,id);
  }
  const legacyDeck=deck.map(id=>id==='pokeBall'?'trapinchBurrow':id==='trapinchMudSlap'?'trapinchSandAttack':id);
  assert.ok(game.start('trapinch',legacyDeck));
  assert.equal(pokemon.trapinch.weakness,'Grass');
  assert.equal(pokemon.vibrava.weakness,'Grass');
  assert.equal(pokemon.trapinch.resistance,null);
  assert.equal(pokemon.vibrava.resistance,null);
  for(const floor of [1,7,18,23,31,44]){
    for(const roll of [0,.25,.5,.75,.99]){
      for(const node of ['wild','elite']){
        const run=game.start('growlithe');
        run.floor=floor-1;
        game.beginBattle(run,node,()=>roll);
        assert.ok(run.combat.enemies.every(mon=>!['trapinch','vibrava','varoom','revavroom'].includes(mon.id)));
      }
    }
  }
});

test('Arena Trap boosts a weakened target before STAB and type modifiers, and Dark Bite draws conditionally', () => {
  const {game,run,target,play}=itemFixture([],undefined,'trapinch');
  target.weakness='Fight';
  run.combat.hand=[];
  assert.ok(play('trapinchSandTomb'));
  assert.equal(target.hp,189);
  assert.equal(target.weak,1);
  assert.ok(play('trapinchSandTomb'));
  assert.equal(target.hp,174);
  run.combat.draw=['trapinchSandAttack','trapinchDig'];
  assert.ok(play('trapinchBite'));
  assert.equal(target.hp,165);
  assert.equal(run.combat.hand.length,1);
  target.weak=0;
  run.combat.energy=1;
  assert.ok(play('trapinchBite'));
  assert.equal(target.hp,158);
  assert.equal(run.combat.hand.length,1);
  assert.equal(game.cardActor(run,{owner:'trapinch',type:'Dark',kind:'Attack'}),run.party[0]);
});

test('Dig exhausts and grants its delayed Strength once after reloading', () => {
  const {game,run,target,actor,play}=itemFixture([],undefined,'trapinch');
  target.pattern=[{kind:'reduction',value:1}];
  assert.ok(play('trapinchDig'));
  assert.equal(actor.dodge,1);
  assert.equal(actor.strength,0);
  assert.ok(run.combat.exhaust.includes('trapinchDig'));
  const reloaded=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  game.endTurn(reloaded);
  assert.equal(reloaded.party[0].strength,2);
  game.endTurn(reloaded);
  assert.equal(reloaded.party[0].strength,2);
});

test('Trapinch can play Mud-Slap, Bide, and Rock Slide with their catalog effects', () => {
  const {run,actor,target,play}=itemFixture([],undefined,'trapinch');
  run.combat.hand=[];
  run.combat.energy=3;
  assert.ok(play('trapinchMudSlap'));
  assert.equal(run.combat.energy,3);
  assert.equal(target.hp,195);
  assert.equal(target.weak,1);
  assert.ok(run.combat.exhaust.includes('trapinchMudSlap'));

  run.combat.draw=['pokeBall'];
  assert.ok(play('trapinchBide'));
  assert.equal(actor.reduction,3);
  assert.deepEqual(run.combat.hand,['pokeBall']);

  const second={...target,id:'secondOpponent',hp:200,weak:0};
  run.combat.enemies.push(second);
  assert.ok(play('trapinchRockSlide'));
  assert.equal(run.combat.energy,0);
  assert.equal(target.hp,185);
  assert.equal(target.weak,2);
  assert.equal(second.hp,193);
  assert.equal(second.weak,1);
});

test('A Sun Stone keeps Trapinch’s linked cards and gives Vibrava both evolved moves', () => {
  const {game,cards}=loadGame();
  const run=game.start('trapinch');
  const [mon]=run.party;
  const {uid}=mon;
  mon.hp=40;
  run.phase='mart';
  run.martStones=['sunStone'];
  run.gold=145;
  assert.ok(game.buyEvolutionStone(run,'sunStone'));
  assert.equal(run.gold,0);
  assert.equal(mon.hp,60);
  assert.equal(mon.maxHp,76);
  assert.equal(mon.ability,'Arena Trap');
  assert.equal(mon.uid,uid);
  assert.equal(mon.speciesId,'vibrava');
  assert.ok(run.deck.includes('trapinchBite~'+uid));
  assert.ok(!run.deck.some(id=>id.startsWith('pitfallSlam')));
  game.beginBattle(run,'wild',()=>0);
  const target=run.combat.enemies[0];
  const allyOfTarget={...target,hp:100,maxHp:100};
  Object.assign(target,{hp:100,maxHp:100,reduction:0,weak:0,weakness:null,id:'trialTarget'});
  run.combat.enemies.push(allyOfTarget);
  run.combat.hand=['vibravaSignature~'+uid,'vibravaMove~'+uid];
  assert.equal(game.cardActor(run,cards['vibravaSignature~'+uid]),mon);
  assert.ok(game.play(run,0,0,undefined,0));
  assert.equal(target.hp,83);
  assert.equal(target.weak,2);
  assert.equal(allyOfTarget.hp,100);
  assert.equal(allyOfTarget.weak,2);
  target.reduction=99;
  assert.ok(game.play(run,0,0,undefined,0));
  assert.equal(target.hp,71);
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.equal(saved.party[0].ability,'Arena Trap');
  assert.equal(saved.party[0].uid,uid);
});

test('The first Act Boss milestone can evolve Trapinch', () => {
  const {game}=loadGame();
  const run=game.start('trapinch');
  run.floor=12;
  game.chooseNode(run,0,()=>0);
  assert.equal(run.phase,'combat');
  run.combat.enemies[0].hp=1;
  run.combat.hand=['trapinchSandTomb'];
  assert.ok(game.play(run,0));
  assert.equal(run.phase,'evolution');
  assert.ok(game.resolveMilestoneEvolution(run,run.party[0].uid));
  assert.equal(run.party[0].id,'vibrava');
});

test('Incoming damage and status previews use real strikes and leave the live run alone', () => {
  const {game,cards,setState,html}=loadGame('#/run');
  const {run,enemy,holder}=relicBattle(game);
  const move=Object.keys(cards).find(id=>cards[id].name==='Cross Poison');
  enemy.pattern=[{kind:'move',move}];
  holder.dodge=1;
  holder.reduction=1;
  const before=JSON.stringify(run);
  const forecast=game.forecastEnemyTurn(run);
  assert.equal(JSON.stringify(run),before);
  assert.equal(forecast.links.length,1);
  assert.equal(forecast.links[0].ally,0);
  assert.ok(forecast.links[0].attack);
  assert.equal(forecast.party[0].statuses.weak,1);
  const resolved=JSON.parse(before);
  game.endTurn(resolved);
  assert.equal(forecast.party[0].loss,holder.hp-resolved.party[0].hp);
  setState(run);
  assert.match(html(),/data-intent-enemy="0" data-intent-ally="0"/);
  assert.match(html(),/class="hp-preview hp-loss enemy-forecast"/);
  assert.match(html(),/class="unit-status-chip status-dodge"/);
  assert.match(html(),/class="pending-status-chip status-weak enemy-forecast" title="Incoming: \+1 Weak"/);
  assert.match(html(),/data-status="dodge"[^>]+>[\s\S]*?<\/button><span class="status-change status-dodge enemy-forecast" title="Incoming: −1 Dodge"/);
  assert.equal(forecast.party[0].statuses.dodge,-1);
  holder.weak=2;
  setState(run);
  assert.match(html(),/data-status="weak"[^>]+>[\s\S]*?<\/button><span class="status-change status-weak enemy-forecast" title="Incoming: \+1 Weak"/);
  assert.doesNotMatch(html(),/pending-status-chip status-weak/);
});

test('Forecast assigns status-only intents, enemy buffs, and retargeting after a knockout', () => {
  const {game,setState,html}=loadGame();
  const {run,enemy,holder}=relicBattle(game);
  const second={...enemy,target:0};
  run.combat.enemies.push(second);
  run.party.push({...game.makeMon('piplup'),burn:0,weak:0,strength:0,dodge:0,reduction:0});
  holder.hp=1;
  let forecast=game.forecastEnemyTurn(run);
  assert.deepEqual(Array.from(forecast.links,link=>[link.enemy,link.ally]),[[0,0],[1,1]]);
  assert.equal(forecast.party[0].loss,1);
  assert.ok(forecast.party[1].loss>0);
  assert.deepEqual(Array.from(forecast.links,link=>link.loss),[1,forecast.party[1].loss]);
  enemy.pattern=[{kind:'weak',value:2}];
  second.pattern=[{kind:'reduction',value:3}];
  forecast=game.forecastEnemyTurn(run);
  assert.equal(forecast.links.length,1);
  assert.equal(forecast.links[0].attack,false);
  assert.equal(forecast.links[0].loss,0);
  assert.equal(forecast.party[0].loss,0);
  assert.equal(forecast.party[0].statuses.weak,2);
  assert.equal(forecast.enemies[1].statuses.reduction,3);
  assert.equal(run.party[0].weak,0);
  setState(run);
  assert.match(html(),/<span class="unit-status"><span class="unit-status-group"><span class="pending-status-chip status-weak enemy-forecast" title="Incoming: \+2 Weak"/);
  assert.match(html(),/<span class="unit-status"><span class="unit-status-group"><span class="pending-status-chip status-reduction enemy-forecast" title="Planned: \+3 Damage Reduction"/);
});

test('both teams keep a center lane as their formation shrinks', () => {
  const {game,setState,html}=loadGame();
  const run=game.start('growlithe');
  run.floor=8;
  run.node='wild';
  run.party.push(game.makeMon('piplup'),game.makeMon('joltik'));
  game.beginBattle(run,'wild',()=>.1);
  const enemies=run.combat.enemies;
  const slots=team=>Array.from(team,(mon,index)=>game.living(mon)?game.lane(team,index):null);
  assert.deepEqual(slots(enemies),[1,2,0]);
  assert.deepEqual(slots(run.party),[1,2,0]);
  assert.equal(game.inReach(run.party,1,enemies,2),false);
  enemies[0].hp=1;
  run.combat.hand=['ember','ember'];
  assert.ok(game.play(run,0,0,undefined,0));
  assert.deepEqual(slots(enemies),[null,2,1]);
  assert.equal(game.inReach(run.party,1,enemies,2),true);
  setState(run);
  assert.match(html(),/--slot:1;--stagger:1" data-action="target:2"/);
  enemies[1].hp=1;
  assert.ok(game.play(run,0,0,undefined,1));
  assert.deepEqual(slots(enemies),[null,null,1]);
  run.party[0].hp=0;
  assert.deepEqual(slots(run.party),[null,2,1]);
  run.party[2].hp=0;
  assert.deepEqual(slots(run.party),[null,1,null]);
  enemies[2].target=1;
  assert.ok(game.forecastEnemyTurn(run).links.every(link=>link.enemy===2&&link.ally===1));
  setState(run);
  assert.match(html(),/data-alone="true" style="--slot:1;--stagger:0" data-action="target:2"/);
});

test('starter relic is saved and held gear transfers between living allies outside combat', () => {
  const {game}=loadGame();
  let run=game.start();
  game.offerStarterGift(run,()=>0);
  assert.equal(run.relicOffer.ids.length,3);
  assert.ok(run.relicOffer.ids.every(id=>game.relics[id].rarity==='Common'));
  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  const heldId=run.relicOffer.ids.find(id=>game.relics[id].kind==='Held');
  assert.ok(game.chooseRelic(run,heldId));
  assert.equal(run.party[0].heldRelic,heldId);
  run.party.push(game.makeMon('piplup'));
  assert.ok(game.equipRelic(run,heldId,'piplup'));
  assert.equal(run.party[0].heldRelic,undefined);
  assert.equal(run.party[1].heldRelic,heldId);
  game.beginBattle(run,'wild',()=>0);
  assert.equal(game.equipRelic(run,heldId,'growlithe'),false);
});

test('relic routes offer Elites, Poké Marts and mystery trades in both halves', () => {
  const {game}=loadGame();
  for(const rng of [()=>0,()=>.999,Math.random]){
    const route=game.generateRoute(rng);
    for(const [floor,type] of [[3,'elite'],[4,'mart'],[5,'event'],[15,'mart'],[17,'elite'],[19,'mart'],[22,'elite'],[16,'event'],[42,'doubleElite'],[44,'mart'],[41,'event']]){
      assert.ok(route[floor].some(node=>node.type===type));
      assert.ok(route[floor].some(node=>node.type==='wild'));
    }
  }
  const run=game.start();
  run.floor=3;
  const elite=run.route[3].findIndex(node=>node.type==='elite');
  game.chooseNode(run,elite,()=>.3);
  assert.equal(run.combat.enemies.length,2);
  run.combat.enemies.forEach(enemy=>{enemy.hp=1;});
  run.combat.hand=['tackle','tackle'];
  assert.ok(game.play(run,0));
  assert.ok(game.play(run,0));
  assert.equal(run.phase,'relic');
  assert.equal(run.relicOffer.ids.length,1);
  assert.notEqual(game.relics[run.relicOffer.ids[0]].rarity,'Boss');
});

test('Poké Mart relics charge once and Soothe Bell heals on arrival', () => {
  const {game}=loadGame();
  const run=game.start();
  run.relics=['sootheBell'];
  run.floor=4;
  run.gold=150;
  run.party[0].hp=20;
  game.chooseNode(run,run.route[4].findIndex(node=>node.type==='mart'),()=>.8);
  assert.equal(run.party[0].hp,28);
  const stock=game.stockRelics(run);
  assert.equal(stock.length,2);
  assert.notEqual(stock[0],stock[1]);
  const price=game.relicPrices[game.relics[stock[0]].rarity];
  assert.ok(game.buyRelic(run,stock[0]));
  assert.equal(game.buyRelic(run,stock[0]),false);
  assert.equal(run.gold,150-price);
});

test('Poké Mart sells held, trainer, and Boss relics exactly once and saves the proceeds', () => {
  const {game,setState,click,html}=loadGame();
  const run=game.start();
  const owned=['leftovers','amuletCoin','pokeRadar','lifeOrb','vsSeeker'];
  run.relics=[...owned];
  run.gold=30;
  assert.ok(game.equipRelic(run,'leftovers',run.party[0].uid));
  assert.equal(game.sellRelic(run,'leftovers'),false);
  run.phase='mart';
  run.martRelics=['leftovers','wideLens'];
  setState(run);
  click('mart-section:sell');
  assert.match(html(),/Sell Leftovers for 22 gold/);
  assert.match(html(),/Equipped by Growlithe/);
  assert.match(html(),/Sell Amulet Coin for 35 gold/);
  assert.match(html(),/Sell Poké Radar for 50 gold/);
  assert.match(html(),/Sell Life Orb for 75 gold/);
  assert.equal(game.sellRelic(run,'potion'),false);
  assert.equal(game.sellRelic(run,'wideLens'),false);
  for(const id of owned.slice(0,-1))click('relic-sell:'+id);
  assert.equal(run.party[0].heldRelic,undefined);
  assert.equal(run.gold,212);
  assert.match(html(),/Sold Life Orb for 75 gold/);
  assert.doesNotMatch(html(),/data-action="relic-sell:leftovers"/);
  click('mart-section:buy');
  assert.match(html(),/data-action="relic-buy:leftovers" disabled/);
  const reloaded=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.equal(game.sellRelic(reloaded,'lifeOrb'),false);
  assert.equal(game.buyRelic(reloaded,'leftovers'),false);
  assert.ok(game.rerollOffers(reloaded,()=>0));
  assert.ok(reloaded.martRelics.every(id=>!owned.includes(id)));
  assert.equal(reloaded.gold,212);
  setState(reloaded);
  click('mart-section:sell');
  click('relic-sell:vsSeeker');
  assert.match(html(),/no relics to sell/i);
  assert.equal(game.canReroll(reloaded),false);
  click('mart-leave');
  assert.equal(reloaded.martSold,undefined);
});

test('mystery relic trades enforce their costs and Curse is unplayable', () => {
  const {game,cards}=loadGame();
  for(const [roll,cost] of [[0,'gold'],[.5,'hp'],[.99,'curse']]){
    const run=game.start();
    run.floor=5;
    const slot=run.route[5].findIndex(node=>node.type==='event');
    game.chooseNode(run,slot,()=>roll);
    assert.equal(run.relicEvent.cost,cost);
    if(cost==='gold')assert.equal(game.resolveRelicEvent(run,true),false);
    run.gold=50;
    assert.ok(game.resolveRelicEvent(run,true));
    assert.equal(run.phase,'map');
    assert.equal(run.relics.length,1);
    if(cost==='gold')assert.equal(run.gold,15);
    if(cost==='hp')assert.equal(run.party[0].hp,65);
    if(cost==='curse'){
      assert.ok(run.deck.includes('rocketCurse'));
      assert.equal(game.cardActors(run,cards.rocketCurse).length,0);
    }
  }
});

test('Leftovers heals at round end, and Quick Claw draws only existing cards', () => {
  const {game,cards}=loadGame();
  const quick=relicBattle(game,'quickClaw');
  assert.equal(quick.run.combat.hand.length,7);
  assert.ok(quick.run.combat.hand.slice(-2).every(id=>cards[id].owner==='growlithe'));
  assert.equal(quick.run.combat.hand.length+quick.run.combat.draw.length,quick.run.deck.length);
  const left=relicBattle(game,'leftovers');
  left.enemy.pattern=[{kind:'reduction',value:1}];
  left.holder.hp=20;
  game.endTurn(left.run);
  assert.equal(left.holder.hp,23);
});

test('Eviolite adds reduction and only protects Pokémon that can still evolve', () => {
  const {game}=loadGame();
  const {run,holder}=relicBattle(game,'eviolite');
  run.combat.hand=['growlitheBrace'];
  assert.ok(game.play(run,0));
  assert.equal(holder.reduction,6);
  assert.equal(game.resolveHit(holder,12),3);
  const final=game.makeMon('arcanine');
  final.heldRelic='eviolite';
  final.dodge=0;
  assert.equal(game.resolveHit(final,12),12);
});

test('Rocky Helmet reflects once per attack and Clear Amulet prevents enemy Weak', () => {
  const {game}=loadGame();
  const rocky=relicBattle(game,'rockyHelmet');
  rocky.enemy.pattern=[{kind:'move',move:'ferroseedMove0'}];
  game.endTurn(rocky.run);
  assert.equal(rocky.enemy.hp,95);
  const clear=relicBattle(game,'clearAmulet','piplup');
  clear.enemy.pattern=[{kind:'weak',value:2}];
  game.endTurn(clear.run);
  assert.equal(clear.holder.weak,0);
  assert.equal(clear.run.combat.defiantPrideTurn,undefined);
});

test('Wide Lens adds 2 once per target and Exp. Share buffs the other living allies', () => {
  const {game}=loadGame();
  const lens=relicBattle(game,'wideLens','joltik');
  lens.run.combat.hand=['joltikPinMissile'];
  lens.enemy.id='rattata';
  assert.ok(game.play(lens.run,0));
  assert.equal(lens.enemy.hp,88);
  const share=relicBattle(game,'expShare');
  share.run.party.push(game.makeMon('joltik'),game.makeMon('piplup'));
  share.run.party[2].hp=0;
  share.enemy.hp=1;
  share.run.combat.hand=['ember'];
  assert.ok(game.play(share.run,0));
  assert.equal(share.run.party[1].strength,1);
  assert.equal(share.holder.strength,0);
  assert.equal(share.run.party.length,2);
});

test('Shell Bell caps actual healing at 10 and Focus Sash stays active through the round', () => {
  const {game}=loadGame();
  const shell=relicBattle(game,'shellBell');
  shell.holder.hp=20;
  shell.holder.strength=45;
  shell.enemy.hp=1000;
  shell.run.combat.hand=['ember','ember'];
  assert.ok(game.play(shell.run,0));
  assert.ok(game.play(shell.run,0));
  assert.equal(shell.holder.hp,32);
  const sash=relicBattle(game,'focusSash');
  sash.holder.hp=6;
  assert.equal(game.previewAttack(sash.holder,sash.enemy,10),5);
  assert.equal(sash.holder.hp,6);
  assert.equal(game.resolveHit(sash.holder,10),5);
  assert.equal(game.resolveHit(sash.holder,10),0);
  game.endTurn(sash.run);
  assert.equal(game.resolveHit(sash.holder,10),1);
});

test('Life Orb charges attack recoil and Choice Band resets the holder category lock each turn', () => {
  const {game,cards}=loadGame();
  const orb=relicBattle(game,'lifeOrb');
  orb.run.combat.hand=['ember','growlitheBrace'];
  assert.equal(orb.run.combat.energy,4);
  assert.ok(game.play(orb.run,0));
  assert.equal(orb.holder.hp,65);
  assert.ok(game.play(orb.run,0));
  assert.equal(orb.holder.hp,65);
  const band=relicBattle(game,'choiceBand');
  band.run.combat.hand=['ember','growlitheBrace'];
  assert.ok(game.play(band.run,0));
  assert.equal(game.play(band.run,0),false);
  game.endTurn(band.run);
  assert.ok(game.cardActor(band.run,cards.growlitheBrace));
  assert.equal(band.run.combat.energy,4);
});

test('new expeditions have four connected acts and two Double Alpha encounters in Distortion', () => {
  const {game}=loadGame();
  const run=game.start();
  assert.equal(run.route.length,50);
  assert.equal(game.actList(run).map(act=>act.last).join(','),'13,26,39,50');
  assert.deepEqual(Array.from(run.route.entries()).filter(([,row])=>row.some(node=>node.type==='boss')).map(([i])=>i+1),[13,26,39,50]);
  assert.equal(run.route.flat().filter(node=>node.type==='doubleElite').length,2);
  for(let floor=0;floor<49;floor++){
    assert.ok(run.route[floor].every(node=>node.next.length>0));
    assert.equal(new Set(run.route[floor].flatMap(node=>node.next)).size,run.route[floor+1].length);
  }
  for(const roll of [0,.99]){
    run.floor=42;run.phase='map';run.routeTrail={};
    const index=run.route[42].findIndex(node=>node.type==='doubleElite');
    game.chooseNode(run,index,()=>roll);
    assert.equal(run.combat.enemies.filter(mon=>mon.alpha).length,2);
    assert.equal(run.combat.enemies.length,roll===0?2:3);
  }
});

function selectTestBoss(game,run,roll){
  const pool=game.currentAct(run).bosses;
  run.route[run.floor].find(node=>node.type==='boss').bossId=pool[Math.floor(roll*pool.length)];
}

function birdFight(game,roll){
  const run=game.start();
  run.floor=12;
  selectTestBoss(game,run,roll);
  game.chooseNode(run,0,()=>roll);
  return {run,bird:run.combat.enemies[0],ally:run.party[0]};
}

test('the milestone evolution shows both forms, survives reload, and leads back to the boss rewards', () => {
  const {game, setState, html, click, dispatch}=loadGame('#/run');
  let {run,bird}=birdFight(game,0);
  bird.hp=1;
  run.combat.hand=['growlitheTackle'];
  assert.ok(game.play(run,0));
  setState(run);
  click('milestone-evolve:'+run.party[0].uid);
  assert.equal(run.party[0].id,'arcanine');
  assert.equal(run.phase,'relic');
  assert.match(html(),/Growlithe is evolving…/);
  assert.match(html(),/evolution-before[^>]*><img[^>]*official-artwork\/58\.png/);
  assert.match(html(),/evolution-after[^>]*><img[^>]*official-artwork\/59\.png/);
  assert.doesNotMatch(html(),/Choose a relic/);

  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  setState(run);
  dispatch('animationend',{animationName:'evolution-arrival',target:{matches:selector=>selector==='.evolution-after'}});
  assert.match(html(),/Growlithe evolved into Arcanine!/);
  click('evolution-continue');
  assert.equal(run.evolutionReveal,undefined);
  assert.match(html(),/Learn Sacred Ember\?/);
  click('skip-technique');
  assert.match(html(),/Choose a relic/);
});

test('Marker 13 selects from three solo, uncatchable birds at their specified base HP', () => {
  const {game,cards,html,setState}=loadGame();
  const specs=[[0,'moltres',185,'Water','Grass','Steel'],[.5,'zapdos',175,'Fight','Steel','Thunder'],[.9,'articuno',195,'Thunder','Grass','Water']];
  for(const [roll,id,hp,weakness,resistance,removed] of specs){
    const {run,bird}=birdFight(game,roll);
    assert.equal(run.combat.enemies.length,1);
    assert.equal(bird.id,id);
    assert.equal(bird.hp,hp);
    assert.equal(game.captureProblem(run,bird),'Legendary Pokémon cannot be caught');
    assert.equal(game.typeMatchup(bird,weakness),1.5);
    assert.equal(bird.resistance,resistance);
    assert.equal(game.typeMatchup(bird,resistance),.75);
    assert.equal(game.typeMatchup(bird,removed),removed===weakness?1.5:1);
    const old=JSON.parse(JSON.stringify(run));
    delete old.combat.enemies[0].resistance;
    old.combat.enemies[0].resistances=[removed,resistance];
    const resumed=game.upgradeSave(old).combat.enemies[0];
    assert.equal(resumed.resistance,resistance);
    assert.equal(resumed.resistances,undefined);
    assert.equal(game.intent(run,bird).move,bird.moves[0]);
    setState(run);
    const shownIntent=html().match(/raid-intents[^>]*>[\s\S]*?<span class="intent-name">([^<]+)<\/span>/);
    assert.equal(shownIntent?.[1],cards[bird.moves[0]].name);
  }
});

test('the Region 1 boss rewards lead to a resumable and skippable Deep Caverns cinematic', () => {
  const {game,html,setState,click}=loadGame('#/run');
  let {run,bird}=birdFight(game,0);
  bird.hp=1;
  run.combat.hand=['growlitheTackle'];
  assert.ok(game.play(run,0));
  assert.ok(game.resolveMilestoneEvolution(run));
  setState(run);
  click('skip-technique');
  click('take-relic:'+run.relicOffer.ids[0]);
  assert.equal(run.phase,'reward');
  click('reward:');
  assert.equal(run.floor,13);
  assert.match(html(), /Mira’s notebook/);
  assert.doesNotMatch(html(), /Choose your path/);
  click('node:0');
  assert.equal(run.phase,'map');
  click('cinematic-next');
  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  setState(run);
  assert.match(html(), /The reply from below/);
  assert.match(html(), /assets\/deep-caverns\.jpg/);
  click('cinematic-skip');
  assert.equal(run.floor,13);
  assert.equal(run.cinematic,undefined);
  assert.match(html(), /Choose your path[\s\S]*Deep Caverns/);
  setState(game.upgradeSave(JSON.parse(JSON.stringify(run))));
  assert.doesNotMatch(html(), /Skip cinematic/);
});

test('Moltres plays one card per turn, including its all-lane attack and awakened signature', () => {
  const {game}=loadGame();
  const run=game.start();
  run.party.push(game.makeMon('joltik'),game.makeMon('piplup'));
  run.floor=12;
  selectTestBoss(game,run,0);
  game.chooseNode(run,0,()=>0);
  const bird=run.combat.enemies[0], attacks=[];
  const forecast=game.forecastEnemyTurn(run);
  const hpBefore=run.party.map(mon=>mon.hp);
  assert.equal(forecast.links.length,3);
  assert.ok(forecast.party.every(mon=>mon.statuses.burn===1));
  game.endTurn(run,attack=>attacks.push(attack));
  assert.equal(attacks.length,3);
  assert.equal(new Set(attacks.map(hit=>hit.ally)).size,3);
  assert.equal(bird.step,1);
  assert.equal(game.intent(run,bird).move,bird.moves[1]);
  assert.ok(run.party.every(mon=>mon.burn===1));
  run.party.forEach((mon,i)=>assert.equal(forecast.party[i].loss,hpBefore[i]-mon.hp));
  bird.hp=94;bird.burn=4;bird.weak=2;
  run.combat.hand=['growlitheTackle'];
  const before=run.party[0].burn;
  assert.ok(game.play(run,0));
  assert.equal(bird.hp,93);
  assert.equal(bird.weak,0);
  assert.equal(bird.burn,0);
  assert.equal(bird.strength,1);
  assert.equal(run.party[0].burn,before+1);
  assert.equal(game.intent(run,bird).move,'skyBurn');
  assert.match(run.log[0],/Mythic Awakening.*Rebirth Pyre/);
  attacks.length=0;
  game.endTurn(run,attack=>attacks.push(attack));
  assert.equal(bird.step,2);
  assert.equal(attacks.length,3);
  assert.equal(bird.signaturePending,false);
});

test('Zapdos applies Static Pressure every third card and Articuno gets its even-turn veil', () => {
  const {game}=loadGame();
  const zap=birdFight(game,.5);
  zap.run.combat.hand=['growlitheBrace','growlitheBrace','growlitheBrace'];
  assert.ok(game.play(zap.run,0));
  assert.ok(game.play(zap.run,0));
  assert.equal(zap.ally.hp,68);
  assert.ok(game.play(zap.run,0));
  assert.equal(zap.ally.hp,66);
  zap.bird.hp=88;zap.bird.weak=1;
  zap.run.combat.energy=1;zap.run.combat.hand=['growlitheTackle'];
  assert.ok(game.play(zap.run,0));
  assert.equal(zap.bird.dodge,2);
  assert.equal(zap.bird.weak,0);
  assert.equal(game.intent(zap.run,zap.bird).move,'thunderousRoar');
  game.endTurn(zap.run);
  assert.equal(zap.run.combat.cardsPlayed,0);

  const ice=birdFight(game,.9);
  assert.equal(ice.bird.reduction,3);
  game.endTurn(ice.run);
  assert.equal(ice.bird.reduction,2);
  assert.equal(game.intent(ice.run,ice.bird).move,'mistVeil');
  ice.bird.hp=98;ice.bird.burn=2;
  ice.ally.weak=0;
  ice.run.combat.hand=['growlitheTackle'];
  assert.ok(game.play(ice.run,0));
  assert.equal(ice.bird.reduction,7);
  assert.equal(ice.bird.burn,0);
  assert.equal(game.intent(ice.run,ice.bird).move,'sheerBlizzard');
});

test('Legendary rewards heal missing HP, offer a type-locked Technique and present three relics', () => {
  const {game,cards}=loadGame();
  const {run,bird,ally}=birdFight(game,0);
  ally.hp=20;
  bird.hp=1;
  run.combat.hand=['growlitheTackle'];
  assert.ok(game.play(run,0));
  assert.equal(ally.hp,57);
  assert.ok(!run.deck.includes('sacredEmber'));
  assert.ok(game.resolveMilestoneEvolution(run));
  assert.ok(game.resolveTechnique(run,true));
  assert.equal(game.resolveTechnique(run,true),false);
  assert.equal(run.deck.filter(id=>id==='sacredEmber').length,1);
  assert.equal(run.relicOffer.ids.length,3);
  assert.ok(game.chooseRelic(run,run.relicOffer.ids[0]));
  game.chooseReward(run);
  assert.equal(run.floor,13);

  game.beginBattle(run,'wild',()=>0);
  let target=run.combat.enemies[0];
  target.hp=100;target.burn=1;
  run.combat.hand=['sacredEmber'];
  const energy=run.combat.energy,draw=run.combat.draw.length;
  assert.ok(game.play(run,0));
  assert.equal(run.combat.energy,energy);
  assert.equal(run.combat.draw.length,draw-1);
  assert.ok(!game.cardActors(run,cards.lightningRod).length);
  assert.equal(game.starterCardAllowed('sacredEmber','growlithe'),false);

  for(const [id,type] of [['lightningRod','joltik'],['glacialFocus','piplup']]){
    const trainer=game.start(type);
    game.beginBattle(trainer,'wild',()=>0);
    target=trainer.combat.enemies[0];
    target.id='rattata';target.hp=100;target.reduction=30;
    trainer.combat.hand=[id];
    assert.ok(game.play(trainer,0));
    if(type==='joltik')assert.equal(target.hp,76);
    else{
      assert.equal(trainer.party[0].reduction,4);
      assert.equal(target.weak,2);
      assert.equal(trainer.combat.hand.length,2);
    }
  }
});

test('the battlefield labels Held Items beside their owners and Trainer Items above the arena', () => {
  const {game,html,setState}=loadGame();
  const {run}=relicBattle(game,'quickClaw');
  run.relics.push('wideLens','sootheBell');
  setState(run);
  assert.match(html(), /class="held-item-badge"><button[^>]*data-relic-info="quickClaw" aria-label="Growlithe holds Quick Claw"/);
  assert.match(html(), /class="trainer-items"[^>]*aria-label="Trainer Items">[\s\S]*data-relic-info="wideLens"[\s\S]*data-relic-info="sootheBell"/);
  assert.ok(run.relicActivations.quickClaw>0);
});

test('relic pulses are recorded for actual effects and can repeat on a later round', () => {
  const {game}=loadGame();
  const {run,enemy,holder}=relicBattle(game,'leftovers');
  enemy.pattern=[{kind:'reduction',value:1}];
  game.endTurn(run);
  assert.equal(run.relicActivations?.leftovers,undefined);
  holder.hp=20;
  game.endTurn(run);
  const previous=run.relicActivations.leftovers;
  assert.ok(previous>0);
  game.endTurn(run);
  assert.ok(run.relicActivations.leftovers>previous);

  const lens=relicBattle(game,'wideLens','joltik');
  lens.run.combat.hand=['joltikPinMissile'];
  assert.ok(game.play(lens.run,0));
  assert.ok(lens.run.relicActivations.wideLens>0);
});

test('selecting a Poké Ball shows catch odds for each eligible target', () => {
  const {game,html,click,setState}=loadGame();
  for(const [alpha,hp,legendary,expected] of [
    [false,20,false,'50% catch chance'],
    [false,10,false,'50% catch chance'],
    [false,9,false,'75% catch chance'],
    [true,10,false,'50% catch chance'],
    [true,11,false,'Cannot catch'],
    [false,9,true,'Cannot catch']
  ]){
    const {run,enemy}=relicBattle(game);
    Object.assign(enemy,{hp,maxHp:40,alpha,legendary});
    run.combat.hand=['pokeBall'];
    setState(run);
    click('play:0');
    assert.ok(html().includes('aria-hidden="true">'+expected+'</span>'));
    if(legendary)assert.match(html(),/title="Legendary Pokémon cannot be caught"/);
    assert.deepEqual(Array.from(run.combat.hand),['pokeBall']);
    click('tap-cancel');
    assert.doesNotMatch(html(),/unit-intent catch-odds/);
  }
});

test('a normal Poké Ball catch rises to 75% strictly below one-quarter HP', () => {
  const {game}=loadGame();
  for(const [alpha,hp,roll,chance,caught] of [
    [false,20,.5,.5,false],
    [false,10,.5,.5,false],
    [false,9,.5,.75,true],
    [false,9,.749,.75,true],
    [false,9,.75,.75,false],
    [true,9,.5,.5,false]
  ]){
    const {run,enemy}=relicBattle(game);
    Object.assign(enemy,{hp,maxHp:40,alpha});
    run.combat.hand=['pokeBall'];
    assert.equal(game.captureChance(enemy),chance);
    assert.ok(game.play(run,0,undefined,undefined,0,()=>roll));
    assert.equal(enemy.captured===true,caught);
    assert.equal(run.deck.includes('pokeBall'),caught);
  }
});

test('route markers and legend share encounter kinds, with clear current and preview states', () => {
  const {game,html,setState,click}=loadGame();
  const run=game.start();
  setState(run);
  const map=html();
  for(const kind of ['wild','rest','event','mart','elite','doubleElite','legendary','boss']){
    assert.match(map,new RegExp('class="route-key" data-map-kind="'+kind+'"'));
  }
  assert.match(map,/class="map-marker-number"[^>]*aria-current="step">1/);
  assert.match(map,/class="map-pin open"[^>]*data-map-kind="wild"/);
  assert.match(map,/data-map-kind="legendary"[^>]*aria-label="Marker 13: (?:Moltres|Zapdos|Articuno)"/);
  assert.match(map,/class="potential"/);
  click('act-preview:3');
  assert.match(html(),/aria-label="Distortion \/ Summit route\./);
  assert.match(html(),/data-map-kind="doubleElite"[^>]*aria-label="Marker 43: Double Alpha"/);
  assert.doesNotMatch(html(),/class="map-pin open"/);
  click('act-preview:0');
  assert.match(html(),/class="map-pin open"/);
});

test('route companions show equipped items with the battle tooltip control', () => {
  const {game,html,setState}=loadGame();
  const run=game.start('joltik');
  run.relics=['quickClaw'];
  assert.ok(game.equipRelic(run,'quickClaw',run.party[0].uid));
  setState(run);
  assert.match(html(),/class="map-held"><button[^>]*data-relic-info="quickClaw" aria-label="Joltik holds Quick Claw"/);
  assert.ok(game.equipRelic(run,'quickClaw'));
  setState(run);
  assert.doesNotMatch(html(),/class="map-held"/);
});

test('raid HUD follows the real HP threshold and announces an observed awakening once', () => {
  const {game,html,setState,click}=loadGame();
  const {run,bird}=birdFight(game,.9);
  setState(run);
  assert.match(html(),/combatant enemy raid-boss/);
  assert.match(html(),/data-affinity-type="Water" style="--sprite-size:85%"/);
  assert.match(html(),/aria-valuemax="195" aria-valuenow="195"/);
  assert.match(html(),/Phase 1 · Permafrost Veil/);
  assert.match(html(),/Signature at 50%/);
  assert.match(html(),/Weak to Thunder/);
  assert.match(html(),/Resists Grass/);
  assert.doesNotMatch(html(),/class="raid-aura"|class="boss-phase-dialog"/);

  bird.hp=98;
  bird.reduction=0;
  run.combat.hand=['tackle'];
  assert.ok(game.play(run,0));
  setState(run);
  assert.match(html(),/combatant enemy raid-boss raid-awakened/);
  assert.match(html(),/class="raid-aura" aria-hidden="true"/);
  assert.match(html(),/Phase 2 · Absolute Zero/);
  assert.match(html(),/Signature unlocked/);
  assert.match(html(),/The Frost Monarch awakens/);
  assert.match(html(),/Gains 5 Damage Reduction/);
  assert.match(html(),/Sheer Blizzard unlocked/);
  assert.match(html(),/class="battle-stage" inert/);
  const turn=run.combat.turn;
  click('end');
  assert.equal(run.combat.turn,turn);
  click('boss-awakening-close');
  setState(run);
  assert.doesNotMatch(html(),/class="boss-phase-dialog"/);
  const resumed=loadGame();
  resumed.setState(JSON.parse(JSON.stringify(run)));
  assert.match(resumed.html(),/Phase 2 · Absolute Zero/);
  assert.doesNotMatch(resumed.html(),/class="boss-phase-dialog"/);
});

test('a lethal raid forecast depends on actual resolved damage and protection', () => {
  const {game,html,setState}=loadGame();
  const {run,ally}=birdFight(game,.9);
  ally.hp=1;
  setState(run);
  assert.ok(game.forecastEnemyTurn(run).party[0].lethal);
  assert.match(html(),/Lethal!<\/strong> −1/);
  ally.dodge=1;
  setState(run);
  assert.equal(game.forecastEnemyTurn(run).party[0].lethal,undefined);
  assert.doesNotMatch(html(),/data-lethal-forecast/);
});

test('the run recap uses run-local damage, knockouts and catches with no sidebar or footer', () => {
  const {game,html,setState}=loadGame();
  let {run,enemy}=relicBattle(game);
  enemy.hp=5;
  run.combat.hand=['growlitheTackle'];
  assert.ok(game.play(run,0));
  game.chooseReward(run);
  game.beginBattle(run,'wild',()=>0);
  enemy=run.combat.enemies[0];
  enemy.hp=1;
  run.combat.hand=['pokeBall'];
  assert.ok(game.play(run,0,undefined,undefined,0,()=>0));
  game.chooseReward(run);
  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  run.phase='defeat';
  setState(run);
  const page=html();
  assert.match(page,/<h1>Your party fainted<\/h1>/);
  assert.match(page,/<dt>Knockouts<\/dt><dd>1<\/dd>/);
  assert.match(page,/<dt>Damage dealt<\/dt><dd>5<\/dd>/);
  assert.match(page,/<dt>Pokémon caught<\/dt><dd>1<\/dd>/);
  assert.match(page,/Encounters by species[\s\S]*1 KO · 1 caught/);
  assert.match(page,/alt="Echoes of Takos main menu"/);
  assert.doesNotMatch(page,/<aside class="sidebar"|<footer|data-action="cancel-run"/);
});

test('Cancel Run remains available from the map menu and keeps its confirmation', () => {
  const {game,html,setState,click}=loadGame();
  setState(game.start());
  assert.match(html(),/<details class="map-tools">[\s\S]*data-action="cancel-run"[\s\S]*<\/details>/);
  assert.doesNotMatch(html(),/<footer|<aside class="sidebar"/);
  click('cancel-run');
  assert.match(html(),/Cancel this run\?/);
  click('confirm-cancel');
  assert.match(html(),/class="lobby-home"/);
  assert.doesNotMatch(html(),/data-action="cancel-run"/);
});

function cavernFight(game,floor,type,roll,starter='growlithe'){
  const run=game.start(starter);
  run.floor=floor-1;
  run.node=type;
  if(type==='boss')selectTestBoss(game,run,roll);
  game.beginBattle(run,type,()=>roll);
  return run;
}

test('Deep Caverns fills the roster, stages the encounters and preserves single weaknesses', () => {
  const {game,cards}=loadGame();
  const families=[['numel','camerupt'],['wooper','quagsire'],['foongus','amoonguss'],
    ['chinchou','lanturn'],['bronzor','bronzong'],['riolu','lucario'],['zubat','golbat'],
    ['deino','zweilous'],['teddiursa','ursaring'],['mawile'],
    ['whismur','loudred'],['ponyta','rapidash'],['shroomish','breloom']];
  for(const [base,evolution] of families){
    for(const id of [base,evolution].filter(Boolean)){
      const mon=game.makeMon(id);
      assert.equal(typeof mon.weakness,'string',id);
      assert.equal(game.typeMatchup(mon,mon.weakness),1.5,id);
      if(mon.resistance)assert.equal(game.typeMatchup(mon,mon.resistance),.75,id);
      assert.equal(mon.deck.length,3,id);
      assert.equal(cards[mon.signature].kind,'Signature',id);
    }
    assert.equal(game.evolvedSpecies(game.makeMon(base)),evolution);
  }
  const baseIds=families.map(([id])=>id), evolvedIds=families.map(([,id])=>id);
  const early=[0,.95].flatMap(roll=>Array.from(cavernFight(game,14,'wild',roll).combat.enemies));
  assert.ok(early.some(mon=>baseIds.includes(mon.id)));
  assert.ok(early.some(mon=>mon.evolvesFrom&&!evolvedIds.includes(mon.id)));
  const late=cavernFight(game,19,'wild',.95).combat.enemies;
  assert.equal(late.length,3);
  assert.ok(late.every(mon=>evolvedIds.includes(mon.id)));
  assert.ok(cavernFight(game,10,'wild',.95).combat.enemies.every(mon=>![...baseIds,...evolvedIds].includes(mon.id)));
});

test('Cavern Alphas draw across the catchable roster, with exact bonuses and an evolution reward', () => {
  const {game,cards}=loadGame(), leads=new Set();
  for(const [floor,multiplier] of [[18,1.3],[23,1.55]]){
    for(let i=0;i<100;i++){
      const run=cavernFight(game,floor,'elite',i/100);
      const [lead]=run.combat.enemies;
      leads.add(lead.id);
      assert.equal(run.combat.enemies.filter(mon=>mon.alpha).length,1);
      assert.ok([2,3].includes(run.combat.enemies.length));
      assert.equal(lead.maxHp,Math.ceil(game.makeMon(lead.id).hp*multiplier));
      for(let step=0;step<lead.pattern.length;step++){
        lead.step=step;
        const intent=game.intent(run,lead);
        const move=cards[intent.move];
        if(move?.damage&&!move.bonus&&!move.lowActorBonus&&!move.lowTargetBonus&&!move.weakBonus)
          assert.equal(intent.value,move.damage+2);
      }
    }
    const run=cavernFight(game,floor,'elite',.6);
    const [lead,...support]=run.combat.enemies;
    for(const mon of support)mon.hp=0;
    lead.hp=Math.floor(lead.maxHp/2)+1;
    assert.match(game.captureProblem(run,lead),/50% HP/);
    lead.hp--;
    assert.equal(game.captureProblem(run,lead),'');
    run.combat.hand=['pokeBall'];
    assert.ok(game.play(run,0,undefined,undefined,0,()=>0));
    assert.equal(run.phase,'capture');
    assert.ok(game.resolveCapture(run,'party'));
    assert.equal(run.phase,'evolution');
    assert.ok(run.deck.some(id=>cards[id].alphaOnly&&cards[id].type===lead.type));
    assert.ok(game.resolveMilestoneEvolution(run,run.party[0].uid));
    assert.equal(run.party[0].id,'arcanine');
    assert.equal(run.relicOffer.source,'Elite relic');
  }
  for(const id of ['numel','camerupt','wooper','ursaring'])assert.ok(leads.has(id),id);
});

function resumeFormerRuinsRaid(game,enemies,id,starter){
  const run=cavernFight(game,39,'boss',0,starter);
  const {hp,signature}=enemies[id];
  run.combat.enemies=[{...run.combat.enemies[0],power:0,...enemies[id],id,maxHp:hp,raidSignature:signature}];
  return game.upgradeSave(JSON.parse(JSON.stringify(run)));
}

test('A saved Ho-Oh raid heals unless hit by Water and enters Sacred Ash once', () => {
  const {game,enemies}=loadGame(), run=resumeFormerRuinsRaid(game,enemies,'hooh','piplup');
  const [boss]=run.combat.enemies;
  assert.equal(boss.id,'hooh');
  assert.equal(boss.maxHp,250);
  boss.hp=220;
  game.endTurn(run);
  assert.equal(boss.step,1);
  assert.equal(boss.hp,226);
  run.combat.hand=['piplupWaterGun'];
  assert.ok(game.play(run,0));
  const wounded=boss.hp;
  game.endTurn(run);
  assert.equal(boss.hp,wounded);
  boss.hp=126;
  boss.reduction=0;
  boss.burn=2; boss.weak=2;
  run.combat.hand=['piplupWaterGun'];
  assert.ok(game.play(run,0));
  assert.equal(boss.hp,136);
  assert.equal(boss.burn,0);
  assert.equal(boss.weak,0);
  assert.equal(game.intent(run,boss,false).move,'raidSacredFire');
});

test('A saved Lugia raid halves its first hit every round and still offers its rewards', () => {
  const {game,enemies,html,setState,click}=loadGame(), run=resumeFormerRuinsRaid(game,enemies,'lugia');
  const [boss]=run.combat.enemies;
  assert.equal(boss.id,'lugia');
  assert.equal(boss.hp,265);
  assert.equal(game.captureProblem(run,boss),'Legendary Pokémon cannot be caught');
  run.combat.hand=['tackle','tackle'];
  assert.ok(game.play(run,0));
  assert.equal(boss.hp,262);
  assert.ok(game.play(run,0));
  assert.equal(boss.hp,256);
  game.endTurn(run);
  assert.equal(boss.multiscaleSpent,false);
  run.party[0].hp=8;
  boss.reduction=0;
  boss.hp=1;
  run.combat.hand=['tackle'];
  assert.ok(game.play(run,0));
  assert.equal(run.phase,'evolution');
  assert.ok(game.resolveMilestoneEvolution(run));
  assert.equal(run.party[0].hp,54);
  assert.ok(!run.deck.includes('silverGale'));
  assert.equal(run.relicOffer.ids.length,3);
  assert.equal(run.phase,'relic');
  setState(run);
  assert.match(html(),/Silver Gale/);
  assert.match(html(),/No living teammate has that type/);
  click('skip-technique');
  assert.ok(!run.deck.includes('silverGale'));
  click('take-relic:'+run.relicOffer.ids[0]);
  assert.equal(run.phase,'reward');
  game.chooseReward(run);
  assert.equal(run.phase,'map');
  assert.equal(run.floor,39);
  assert.equal(game.currentAct(run).name,'Distortion / Summit');
});

test('A saved Darkrai raid retains its Weak, Feint Attack, and Energy drain mechanics', () => {
  const {game,enemies}=loadGame(), run=resumeFormerRuinsRaid(game,enemies,'darkrai');
  const [boss]=run.combat.enemies, ally=run.party[0];
  assert.equal(boss.id,'darkrai');
  assert.equal(boss.hp,240);
  ally.hp=ally.maxHp=200;
  ally.weak=1; ally.dodge=3; ally.reduction=10;
  boss.step=2;
  game.endTurn(run);
  assert.equal(ally.hp,180);
  assert.equal(ally.dodge,3);
  ally.dodge=0;
  ally.weak=0;
  boss.hp=121;
  run.combat.hand=['tackle'];
  assert.ok(game.play(run,0));
  assert.equal(ally.weak,2);
  assert.equal(game.intent(run,boss,false).move,'darkVoid');
  game.endTurn(run);
  assert.equal(run.combat.energy,2);
  game.endTurn(run);
  assert.equal(run.combat.energy,3);
});

test('Marker 39 rolls one Unova Legendary and offers its Technique before Region 4', () => {
  const {game,html,setState}=loadGame('#/run');
  for(const [roll,id,signature,technique] of [
    [0,'cobalion','cobalionSacredSword','oathguard'],
    [.5,'terrakion','terrakionFaultbreaker','stonebreaker'],
    [.95,'virizion','virizionLeafBlade','viridianStep']
  ]){
    const run=cavernFight(game,39,'boss',roll,'phantump');
    const [boss]=run.combat.enemies;
    assert.equal(run.combat.enemies.length,1);
    assert.equal(boss.id,id);
    assert.equal(game.captureProblem(run,boss),'Legendary Pokémon cannot be caught');
    boss.hp=Math.floor(boss.maxHp/2)+1;
    run.combat.hand=['tackle'];
    assert.ok(game.play(run,0));
    assert.equal(boss.phaseShifted,true);
    if(id==='terrakion'){
      assert.equal(game.intent(run,boss).move,'terrakionWindup');
      game.endTurn(run);
    }
    assert.equal(game.intent(run,boss).move,signature);
    setState(run);
    assert.match(html(),/class="boss-mechanic"/);
    if(id!=='terrakion')game.endTurn(run);
    else assert.equal(boss.step,1);
    boss.hp=1;
    boss.reduction=boss.dodge=0;
    run.combat.hand=['tackle'];
    assert.ok(game.play(run,0));
    if(run.phase==='evolution')assert.ok(game.resolveMilestoneEvolution(run));
    assert.equal(run.techniqueOffer,technique);
    assert.ok(game.resolveTechnique(run,true));
    assert.ok(run.deck.includes(technique));
    assert.ok(game.chooseRelic(run,run.relicOffer.ids[0]));
    game.chooseReward(run);
    assert.equal(game.currentAct(run).name,'Distortion / Summit');
  }
});

test('Cobalion’s counter follows the highest damage dealer and Sacred Sword respects Dodge', () => {
  const {game,html,setState}=loadGame('#/run');
  const run=cavernFight(game,39,'boss',0);
  const [boss]=run.combat.enemies;
  const lead=run.party[0], teammate=game.makeMon('aron');
  run.party.push(teammate);
  boss.step=1;
  assert.equal(game.enemyTarget(run,boss),lead);
  run.combat.hand=['tackle','ember'];
  assert.ok(game.play(run,0,1));
  assert.equal(game.enemyTarget(run,boss),teammate);
  assert.ok(game.play(run,0,0));
  assert.equal(game.enemyTarget(run,boss),lead);
  assert.ok(game.switchAdjacent(run,0,1));
  assert.equal(game.enemyTarget(run,boss),lead);
  boss.phaseShifted=boss.signaturePending=true;
  lead.reduction=100;
  assert.ok(game.forecastEnemyTurn(run).party[1].loss>0);
  setState(run);
  assert.match(html(),/data-ally="1"[^>]*data-boss-mark="counter"/);
  lead.dodge=1;
  assert.equal(game.forecastEnemyTurn(run).party[1].loss,0);
  game.endTurn(run);
  assert.equal(lead.dodge,0);
  assert.equal(boss.step,2);
  assert.equal(Object.keys(boss.counterDamage).length,0);
});

test('Terrakion telegraphs Faultbreaker and Weak stops its forecast splash', () => {
  const {game,html,setState}=loadGame('#/run');
  const run=game.start('growlithe');
  run.party.push(game.makeMon('aron'),game.makeMon('baltoy'));
  run.floor=38;
  run.node='boss';
  selectTestBoss(game,run,.5);
  game.beginBattle(run,'boss',()=>.5);
  const [boss]=run.combat.enemies;
  boss.phaseShifted=boss.signaturePending=true;
  assert.equal(game.intent(run,boss).move,'terrakionWindup');
  assert.equal(game.forecastEnemyTurn(run).links.length,0);
  game.endTurn(run);
  boss.target=0;
  assert.equal(game.intent(run,boss).move,'terrakionFaultbreaker');
  assert.equal(game.forecastEnemyTurn(run).links.length,3);
  run.combat.hand=['leer'];
  assert.ok(game.play(run,0));
  const forecast=game.forecastEnemyTurn(run);
  assert.equal(forecast.links.length,1);
  setState(run);
  assert.match(html(),/Weak stops the splash/);
  const before=run.party.map(ally=>ally.hp);
  game.endTurn(run);
  assert.deepEqual(Array.from(run.party,(ally,i)=>before[i]-ally.hp),Array.from(forecast.party,ally=>ally.loss));
  assert.equal(game.intent(run,boss).move,'terrakionWindup');
});

test('Virizion grants Dodge on even turns and Leaf Blade loses its bonus when Dodge is spent', () => {
  const {game}=loadGame(), run=cavernFight(game,39,'boss',.95);
  const [boss]=run.combat.enemies;
  const [ally]=run.party;
  ally.hp=ally.maxHp=100;
  assert.equal(boss.dodge,0);
  game.endTurn(run);
  assert.equal(boss.dodge,1);
  boss.phaseShifted=boss.signaturePending=true;
  assert.equal(game.intent(run,boss).value,20);
  const enhanced=game.forecastEnemyTurn(run).party[0].loss;
  const before=boss.hp;
  run.combat.hand=['tackle'];
  assert.ok(game.play(run,0));
  assert.equal(boss.hp,before);
  assert.equal(boss.dodge,0);
  assert.equal(game.intent(run,boss).value,15);
  assert.ok(game.forecastEnemyTurn(run).party[0].loss<enhanced);
  game.endTurn(run);
  assert.equal(boss.dodge,0);
  game.endTurn(run);
  assert.equal(boss.dodge,1);
});

test('Cavern status-only AoE and Haze execute through the normal card flow', () => {
  const {game}=loadGame(), run=cavernFight(game,19,'wild',.95);
  const fungus=game.makeMon('foongus'), quagsire=game.makeMon('quagsire');
  run.party.push(fungus,quagsire);
  fungus.reduction=quagsire.reduction=0;
  fungus.hp-=8;
  const targets=run.combat.enemies;
  targets[0].strength=5;
  targets[0].tempStrength=2;
  run.combat.hand=[fungus.signature,quagsire.moves[1]];
  assert.ok(game.play(run,0));
  assert.ok(targets.every(mon=>mon.weak===2));
  assert.equal(fungus.hp,fungus.maxHp-4);
  assert.ok(game.play(run,0));
  assert.equal(targets[0].strength,0);
  assert.equal(targets[0].tempStrength,0);
  assert.equal(quagsire.reduction,2);
});

test('old routes migrate future cavern nodes without changing links or visited battles', () => {
  const {game,html,click,setState}=loadGame(), run=game.start();
  const old=[[16,'mart','elite'],[18,'elite','mart'],[20,'mart','elite'],[23,'elite','mart'],[24,'wild','elite']];
  for(const [floor,before,after] of old)run.route[floor-1].find(node=>node.type===before).type=after;
  const links=JSON.stringify(run.route.map(row=>row.map(node=>node.next)));
  run.floor=16;
  game.upgradeSave(run);
  assert.ok(run.route[15].some(node=>node.type==='elite'));
  assert.ok(run.route[17].some(node=>node.type==='elite'));
  assert.ok(run.route[19].some(node=>node.type==='mart'));
  assert.ok(run.route[22].some(node=>node.type==='elite'));
  assert.ok(!run.route[23].some(node=>node.type==='elite'));
  assert.equal(JSON.stringify(run.route.map(row=>row.map(node=>node.next))),links);
  setState(run);
  click('act-preview:1');
  assert.match(html(),/data-map-kind="legendary"[^>]*aria-label="Marker 26: (?:Regirock|Regice|Registeel)"/);
});

test('battle HUD uses threshold colors, a symbol for Alphas, and separate intent lines', () => {
  const {game,setState,html}=loadGame();
  const run=cavernFight(game,19,'wild',.95);
  const [healthy,low,critical]=run.combat.enemies;
  Object.assign(healthy,{id:'klang',name:'Klang',evolvesFrom:'klink',hp:51,maxHp:100,weak:1,
    pattern:[{kind:'move',move:'aronMove1'}],step:0});
  Object.assign(low,{alpha:true,hp:50,maxHp:100});
  Object.assign(critical,{hp:24,maxHp:100});
  setState(run);
  assert.match(html(),/data-hp-band="healthy" style="width:51%"/);
  assert.match(html(),/data-hp-band="low" style="width:50%"/);
  assert.match(html(),/data-hp-band="critical" style="width:24%"/);
  assert.match(html(),/class="unit-alpha" role="img" aria-label="Alpha"/);
  assert.doesNotMatch(html(),/↑ Evolved/);
  assert.match(html(),/Iron Defense<\/span>[\s\S]*?<span class="intent-detail">Gain 3 Damage Reduction/);
  assert.match(html(),/class="unit-status-chip status-weak".*aria-label="Weak: 1"/);
  critical.hp=25;
  setState(run);
  assert.match(html(),/data-hp-band="low" style="width:25%"/);
});

test('Joltik keeps its Grass Bug moves and records each strike through Dodge and defense', () => {
  const {game,cards}=loadGame();
  const {run,enemy}=relicBattle(game,undefined,'joltik');
  assert.equal(cards.joltikPinMissile.type,'Grass');
  assert.equal(cards.joltikStringShot.type,'Grass');
  assert.ok(game.getDefaultStarterDeck('joltik').includes('joltikPinMissile'));
  assert.ok(game.getDefaultStarterDeck('joltik').includes('joltikStringShot'));
  Object.assign(enemy,{id:'rattata',dodge:1,reduction:2});
  run.combat.attackedBy=[0];
  run.combat.hand=['joltikPinMissile'];
  const strikes=[];
  assert.ok(game.play(run,0,undefined,undefined,0,undefined,hit=>strikes.push(hit)));
  assert.deepEqual(strikes.map(hit=>[hit.dodged,hit.damage,hit.after]),[[true,0,100],[false,1,99]]);
  assert.equal(enemy.reduction,2);
});

test('Enemy multi-hit moves report each hit and apply Weak to connecting strikes', () => {
  const {game,cards}=loadGame();
  const {run,enemy,holder}=relicBattle(game);
  const move=Object.keys(cards).find(id=>cards[id].name==='Cross Poison');
  enemy.pattern=[{kind:'move',move}];
  holder.dodge=1;
  const attacks=[];
  game.endTurn(run,hit=>attacks.push(hit));
  assert.deepEqual(attacks.map(hit=>[hit.dodged,hit.weak]),[[true,0],[false,1]]);
  assert.equal(holder.weak,1);
});

test('Winning removes knocked-out teammates and returns their held items to the Bag', () => {
  const {game}=loadGame();
  const {run,enemy}=relicBattle(game);
  const fallen=game.makeMon('joltik');
  run.party.push(fallen);
  run.relics=['quickClaw'];
  fallen.heldRelic='quickClaw';
  fallen.hp=0;
  enemy.hp=1;
  run.deck.push('joltikPinMissile');
  run.combat.hand=['ember'];
  assert.ok(game.play(run,0));
  assert.deepEqual(Array.from(run.party,mon=>mon.id),['growlithe']);
  assert.ok(!run.deck.includes('joltikPinMissile'));
  assert.ok(run.relics.includes('quickClaw'));
  assert.ok(game.equipRelic(run,'quickClaw',run.party[0].uid));
});

test('Bag supports drag to equip, swap, and return items, with a tap equivalent', () => {
  const {game,click,dispatch,setState,html}=loadGame();
  const run=game.start();
  const [first]=run.party;
  const second=game.makeMon('joltik');
  run.party.push(second);
  run.relics=['lifeOrb','quickClaw','wideLens'];
  setState(run);
  click('relics');
  assert.match(html(),/aria-label="Bag"/);
  assert.match(html(),/sprites\/items\/life-orb\.png/);
  assert.doesNotMatch(html(),/data-bag-drag="wideLens"/);
  const drag=(id,target)=>{
    const dataTransfer={setData(){}};
    dispatch('dragstart',{target:{closest:()=>({dataset:{bagDrag:id}})},dataTransfer});
    dispatch('drop',{target:{closest:()=>({dataset:{bagDrop:target},classList:{remove(){}}})},preventDefault(){}});
  };
  drag('lifeOrb',first.uid);
  click('bag-select:quickClaw');
  click('equip-relic:quickClaw~'+second.uid);
  assert.equal(first.heldRelic,'lifeOrb');
  assert.equal(second.heldRelic,'quickClaw');
  drag('lifeOrb',second.uid);
  assert.equal(first.heldRelic,'quickClaw');
  assert.equal(second.heldRelic,'lifeOrb');
  drag('lifeOrb','');
  assert.equal(second.heldRelic,undefined);
  assert.match(html(),/Life Orb<\/b><small>Boss · In Bag/);
});

test('a fainted Pokémon returns its held item once and the Bag marks it Back',()=>{
  const {game,html,setState,click}=loadGame('#/run');
  const run=game.start('growlithe');
  const shellos=game.makeMon('shellos');
  run.party.push(shellos);
  run.relics=['leftovers'];
  assert.ok(game.equipRelic(run,'leftovers',shellos.uid));
  game.chooseNode(run,0,()=>.2);
  run.combat.enemies=run.combat.enemies.slice(0,1);
  const [enemy]=run.combat.enemies;
  enemy.target=1;
  enemy.pattern=[{kind:'attack',value:10}];
  shellos.hp=1;
  const before=JSON.stringify(run);
  game.forecastEnemyTurn(run);
  assert.equal(JSON.stringify(run),before);
  game.endTurn(run);
  assert.equal(shellos.ko,true);
  assert.equal(shellos.heldRelic,undefined);
  assert.ok(run.relics.includes('leftovers'));
  const message='Shellos fainted. Leftovers returned to your Bag.';
  assert.deepEqual(Array.from(run.log).filter(line=>line===message),[message]);
  assert.equal(run.returnedHeldItems.leftovers.message,message);
  setState(run);
  assert.match(html(),/class="gear-toast" role="status"[\s\S]*Shellos fainted\. Leftovers returned to your Bag\./);
  click('relics');
  assert.match(html(),/class="bag-back-flag"[^>]*>Back/);
  assert.doesNotMatch(html(),/data-bag-drag="leftovers"/);
  const resumed=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.equal(resumed.returnedHeldItems.leftovers.message,message);
  assert.equal(Array.from(resumed.log).filter(line=>line===message).length,1);
  resumed.phase='map';
  assert.ok(game.equipRelic(resumed,'leftovers',resumed.party[0].uid));
  assert.equal(resumed.returnedHeldItems.leftovers,undefined);
  assert.equal(resumed.party[0].heldRelic,'leftovers');
  const oldSave=JSON.parse(before);
  oldSave.party[1].hp=0;
  oldSave.party[1].ko=true;
  assert.equal(game.upgradeSave(oldSave).party[1].heldRelic,undefined);
  assert.equal(oldSave.returnedHeldItems.leftovers.message,message);
});

test('Trainer item rail and Bag share the current trigger status and trainer count',()=>{
  const {game,html,setState,click}=loadGame('#/run');
  const run=game.start();
  run.relics=['pokeDollRelic','premierBallCase','wideLens','sootheBell','vsSeeker','leftovers'];
  setState(run);
  assert.match(html(),/class="map-top"[\s\S]*class="trainer-rail"[\s\S]*Open all 5 Trainer items[\s\S]*class="map-body"/);
  assert.match(html(),/data-relic-info="pokeDollRelic"[^>]*data-item-status="Ready"/);
  click('bag-tab:trainer');
  assert.match(html(),/class="modal bag-modal"[^>]*aria-label="Bag"/);
  assert.match(html(),/data-action="bag-tab:trainer"[^>]*aria-pressed="true"[\s\S]*<span>Trainer items<\/span> <b>5<\/b>/);
  assert.doesNotMatch(html(),/class="bag-held-grid"/);
  click('close');
  game.chooseNode(run,0,()=>.2);
  run.combat.battleItems={pokeDollRelic:true};
  setState(run);
  assert.match(html(),/class="battle-top"[\s\S]*class="trainer-rail"[\s\S]*class="battle-stage"/);
  assert.match(html(),/data-relic-info="pokeDollRelic"[^>]*data-item-status="Spent"/);
  assert.match(html(),/data-relic-info="wideLens"[^>]*data-item-status="Passive"/);
  click('relics');
  assert.match(html(),/class="bag-trainer-row" data-item-status="Spent"[\s\S]*<h3>Poké Doll<\/h3>/);
  click('bag-tab:held');
  assert.match(html(),/class="bag-held-grid"[\s\S]*<b>Leftovers<\/b>/);
  assert.doesNotMatch(html(),/data-bag-drag/);
});

test('handheld dialogue renders battle messages, card targeting and PokéCenter options', () => {
  const { game, setState, click, html } = loadGame();
  const run = game.start('growlithe');
  game.chooseNode(run, 0, () => 0);
  run.combat.hand = ['ember'];
  run.log = ['Turn 2', 'Growlithe found <an opening>.'];
  setState(run);
  assert.match(html(), /class="dialogue-frame battle-dialogue"[\s\S]*Growlithe found &lt;an opening>/);
  click('play:0');
  assert.match(html(), /Ember · Tap an opponent/);
  assert.match(html(), /data-action="tap-cancel"/);
  run.phase = 'rest';
  setState(run);
  assert.match(html(), /class="dialogue-frame scene-dialogue"[\s\S]*PokéCenter/);
  assert.match(html(), /data-action="rest:heal"/);
});

test('a newly caught Pokémon joins at half HP based on its own maximum', () => {
  const {game}=loadGame();
  for(const alpha of [false,true]){
    const {run,enemy}=relicBattle(game);
    const species=game.makeMon(enemy.id);
    Object.assign(enemy,{alpha,hp:1,maxHp:101});
    run.combat.hand=['pokeBall'];
    assert.ok(game.play(run,0,undefined,undefined,0,()=>0));
    game.chooseReward(run,'');
    const recruit=run.party.find(mon=>mon.id===species.id);
    assert.equal(recruit.maxHp,alpha?101:species.maxHp);
    assert.equal(recruit.hp,Math.ceil(recruit.maxHp/2));
  }
});

test('post-battle rewards and supply events can add another Poké Ball', () => {
  const {game}=loadGame();
  const {run,enemy}=relicBattle(game);
  assert.equal(run.deck.filter(id=>id==='pokeBall').length,1);
  enemy.hp=1;
  run.combat.hand=['ember'];
  assert.ok(game.play(run,0));
  assert.equal(run.phase,'reward');
  assert.equal(run.reward.length,3);
  assert.equal(run.reward.filter(id=>id==='pokeBall').length,1);
  game.chooseReward(run,'pokeBall');
  assert.equal(run.deck.filter(id=>id==='pokeBall').length,2);
  run.phase='event';
  run.eventId=game.encounterEvents.findIndex(scene=>scene.choices.some(([id])=>id==='ball'));
  game.event(run,'ball');
  assert.equal(run.deck.filter(id=>id==='pokeBall').length,3);
});

test('starter profiles show their evolution sprites, card changes and retained passives', () => {
  const {click,html}=loadGame('#/run/new');
  assert.match(html(), /\/animated\/58\.gif/);
  assert.match(html(), /\/animated\/393\.gif/);
  for(const [id,number,name,move,signature,passive] of [
    ['growlithe',59,'Arcanine','Flame Charge','Flare Blitz','Warm heart'],
    ['joltik',596,'Galvantula','Signal Beam','Sticky Web','Compound Eyes'],
    ['piplup',394,'Prinplup','Metal Claw','Brine','Defiant Pride']
  ]){
    click('starter-select:'+id);
    assert.ok(html().includes('/animated/'+number+'.gif'));
    assert.ok(html().includes('<figcaption>'+name+'</figcaption>'));
    assert.ok(html().includes('Gain <strong>'+move+'</strong>'));
    assert.ok(html().includes('becomes <strong>'+signature+'</strong>'));
    assert.ok(html().includes('<strong>'+passive+'</strong> carries over.'));
  }
});

test('draft filters and saved decks open on demand and keep card filtering active', () => {
  const {click,dispatch,html}=loadGame('#/run/deck');
  assert.match(html(), /id="filters" aria-label="Card filters" hidden/);
  assert.match(html(), /id="saved-decks" aria-label="Saved decks" hidden/);
  assert.match(html(), /10 \/ 10 cards<\/b><b>12 \/ 12 pts/);
  click('draft-panel:filters');
  assert.match(html(), /data-action="draft-panel:filters" aria-expanded="true"/);
  dispatch('change',{target:{dataset:{draftView:'type'},value:'Fire'}});
  assert.match(html(), /Filters \(1\)/);
  click('draft-panel:saved-decks');
  assert.match(html(), /data-action="draft-panel:saved-decks" aria-expanded="true"/);
  assert.match(html(), /id="filters" aria-label="Card filters" hidden/);
  assert.match(html(), /id="named-deck-slot"/);
  assert.doesNotMatch(html(), /data-action="draft-add:pokeBall"/);
});

test('the redesigned home links to the existing destinations and offers Continue for a saved run', () => {
  const account={showStatus(){}};
  const { game, html, click, setState, location } = loadGame('#/',{account});
  assert.doesNotMatch(html(), /<header>|data-action="resume"/);
  assert.match(html(), /class="home-release">Beta · v0.9.2<\/span>/);
  assert.match(html(), /<h1 id="home-title">Echoes <span>of Takos<\/span><\/h1>/);
  assert.match(html(), /src="assets\/mira-home\.webp"/);
  assert.match(html(), /class="home-button home-primary"[^>]*data-action="builder"/);
  assert.match(html(), /href="coop.html"/);
  assert.match(html(), /href="server\/account\.html"/);

  click('menu-page:settings');
  assert.match(html(), /<h1>Settings<\/h1>/);
  assert.match(html(), /class="brand-mark" src="assets\/takos-emblem\.svg"/);
  click('help');
  assert.match(html(), /aria-label="How to play"/);
  click('home');
  const run=game.start('joltik');
  setState(run);
  assert.match(html(), /class="home-button home-primary"[^>]*data-action="resume"/);
  assert.match(html(), /class="home-button home-new"[^>]*data-action="builder"/);
  click('resume');
  assert.equal(location.hash,'#/run');
});

test('the field journal reveals completed act clues after reload and keeps the summit ending hidden', () => {
  const { game, setState, html, click } = loadGame();
  const run = game.start('growlithe');
  game.offerStarterGift(run, () => 0);
  setState(run);
  assert.match(html(), /Professor Mira’s field log/);
  assert.match(html(), /assets\/mira-home\.webp/);
  assert.match(html(), /My Echo Receiver picked up a reply/);
  click('gift-select:' + run.relicOffer.ids[0]);
  click('take-relic:' + run.relicOffer.ids[0]);
  click('journal');
  assert.match(html(), /<h2>Field journal<\/h2>/);
  assert.doesNotMatch(html(), /A voice through the stone/);
  click('close');
  run.floor = 39;
  setState(game.upgradeSave(JSON.parse(JSON.stringify(run))));
  click('journal');
  assert.match(html(), /A mark on the ridge[\s\S]*The answering echo[\s\S]*A voice through the stone/);
  assert.match(html(), /Cross the distortion and follow Mira’s radio signal/);
  assert.doesNotMatch(html(), /The way home|Professor Mira found/);
});

test('act-specific events use the same saved choice IDs and relic trades keep their costs', () => {
  const { game, setState, html, click } = loadGame();
  const run = game.start('joltik');
  run.floor = 29;
  run.phase = 'event';
  run.eventId = 3;
  const balls = run.deck.filter(id => id === 'pokeBall').length;
  setState(run);
  assert.match(html(), /A rubbing of the gate/);
  click('event:ball');
  assert.equal(run.deck.filter(id => id === 'pokeBall').length, balls + 1);
  run.phase = 'event';
  run.gold = 40;
  run.relicEvent = {title:'Abandoned Silph Co. Lab',text:'Old text',cost:'gold',id:'leftovers'};
  setState(game.upgradeSave(JSON.parse(JSON.stringify(run))));
  assert.match(html(), /The sealed field locker/);
  click('relic-event:take');
  assert.match(html(), /Choose your path/);
  assert.match(html(), /◈ 5 gold|◈ 5<\/span>/);
});

test('defeating the summit guardian resolves the search on the victory recap', () => {
  const { game, setState, html } = loadGame();
  const run = game.start('growlithe');
  defeatAlpha(game, run, 50);
  if (run.phase === 'evolution') assert.ok(game.resolveMilestoneEvolution(run));
  assert.equal(run.phase, 'victory');
  setState(run);
  assert.match(html(), /Professor Mira found[\s\S]*your Pokémon answer Mira’s signal/);
});

test('floor 50 rolls one uncapturable Sinnoh Legendary and preserves saved summit raids', () => {
  const {game,enemies}=loadGame();
  for(const [roll,id] of [[0,'dialga'],[.5,'palkia'],[.95,'giratina']]){
    const run=cavernFight(game,50,'boss',roll);
    const [boss]=run.combat.enemies;
    assert.equal(run.combat.enemies.length,1);
    assert.equal(boss.id,id);
    assert.equal(game.captureProblem(run,boss),'Legendary Pokémon cannot be caught');
    const [ally]=run.party;
    ally.hp=ally.maxHp=150;
    boss.hp=Math.floor(boss.maxHp/2)+1;
    run.combat.hand=['tackle'];
    assert.ok(game.play(run,0));
    assert.equal(boss.phaseShifted,true);
    game.endTurn(run);
    assert.equal(boss.step,1);
    if(id==='giratina')game.endTurn(run);
    boss.hp=1;
    run.combat.hand=['tackle'];
    assert.ok(game.play(run,0));
    if(run.phase==='evolution')assert.ok(game.resolveMilestoneEvolution(run));
    assert.equal(run.phase,'victory');
    assert.equal(run.dex.wins,1);
    assert.equal(run.techniqueOffer,undefined);
  }
  const saved=cavernFight(game,50,'boss',0);
  const state=saved.combat.enemies[0];
  saved.combat.enemies=[{...state,...enemies.shelgon,id:'shelgon',legendary:false,raidSignature:'shelgonSignature'}];
  const resumed=game.upgradeSave(JSON.parse(JSON.stringify(saved)));
  assert.equal(resumed.combat.enemies[0].id,'shelgon');
  assert.equal(game.bossShellClosed(resumed,resumed.combat.enemies[0]),true);
});

test('Roar of Time holds one exact discarded copy for a round without changing the deck', () => {
  const {game,html,setState}=loadGame('#/run');
  let run=cavernFight(game,50,'boss',0);
  const [boss]=run.combat.enemies;
  boss.hp=146;
  run.combat.hand=['tackle','ember'];
  run.combat.discard=['tackle','leer'];
  run.combat.draw=Array(15).fill('ember');
  const savedDeck=Array.from(run.deck);
  assert.ok(game.play(run,0));
  assert.equal(game.intent(run,boss).move,'dialgaRoarOfTime');
  setState(run);
  assert.match(html(),/Tackle will be held for one round/);
  game.forecastEnemyTurn(run);
  assert.deepEqual(Array.from(run.combat.discard),['tackle','leer','tackle']);
  game.endTurn(run);
  assert.deepEqual(Array.from(run.combat.discard),['tackle','leer','ember']);
  assert.equal(run.combat.timeLockedCard.id,'tackle');
  assert.equal(run.combat.timeLockedCard.returnTurn,3);
  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  game.endTurn(run);
  assert.equal(run.combat.timeLockedCard,undefined);
  assert.equal(run.combat.discard.filter(id=>id==='tackle').length,2);
  assert.deepEqual(Array.from(run.deck),savedDeck);

  const exhaustRun=cavernFight(game,50,'boss',0);
  const dialga=exhaustRun.combat.enemies[0];
  dialga.hp=146;
  exhaustRun.combat.hand=['tackle','sidestep'];
  assert.ok(game.play(exhaustRun,0));
  assert.ok(game.play(exhaustRun,0));
  game.endTurn(exhaustRun);
  assert.equal(exhaustRun.combat.timeLockedCard,undefined);
  assert.ok(exhaustRun.combat.exhaust.includes('sidestep'));
  assert.ok(exhaustRun.combat.discard.includes('tackle'));
});

test('Spacial Rend forecasts the current occupants, honors the safe lane, and rotates it', () => {
  const {game,html,setState}=loadGame('#/run');
  const run=game.start('piplup');
  run.party.push(game.makeMon('aron'),game.makeMon('baltoy'));
  run.floor=49;
  run.node='boss';
  selectTestBoss(game,run,.5);
  game.beginBattle(run,'boss',()=>.5);
  const [boss]=run.combat.enemies;
  boss.hp=141;
  run.combat.hand=['tackle'];
  assert.ok(game.play(run,0));
  assert.deepEqual(Array.from(game.intent(run,boss).hitLanes),[1,2]);
  const protectedAlly=run.party[0];
  assert.ok(game.switchAdjacent(run,0,2));
  const forecast=game.forecastEnemyTurn(run);
  assert.equal(forecast.links.length,2);
  assert.equal(forecast.party[2].loss,0);
  setState(run);
  assert.match(html(),/Upper lane safe/);
  assert.match(html(),/data-ally="2"[^>]*data-boss-mark="safe"/);
  const before=run.party.map(mon=>mon.hp);
  game.endTurn(run);
  assert.deepEqual(Array.from(run.party,(mon,i)=>before[i]-mon.hp),Array.from(forecast.party,row=>row.loss));
  assert.equal(protectedAlly.hp,before[2]);
  assert.equal(boss.rendCount,1);

  const solo=cavernFight(game,50,'boss',.5);
  const [palkia]=solo.combat.enemies;
  palkia.phaseShifted=palkia.signaturePending=true;
  palkia.rendCount=2;
  assert.deepEqual(Array.from(game.intent(solo,palkia).hitLanes),[0,2]);
  assert.equal(game.forecastEnemyTurn(solo).links.length,0);
  const hp=solo.party[0].hp;
  game.endTurn(solo);
  assert.equal(solo.party[0].hp,hp);
  assert.equal(palkia.rendCount,3);
  assert.equal(palkia.signaturePending,false);
});

test('Giratina spends one action entering its rift, then returns with a dodgeable Shadow Force', () => {
  const {game,html,setState}=loadGame('#/run');
  const run=cavernFight(game,50,'boss',.95);
  const [boss]=run.combat.enemies;
  boss.hp=143;
  run.combat.hand=['tackle'];
  assert.ok(game.play(run,0));
  assert.equal(game.intent(run,boss).move,'giratinaEnterRift');
  assert.equal(game.forecastEnemyTurn(run).links.length,0);
  game.endTurn(run);
  assert.equal(boss.step,1);
  assert.equal(game.intent(run,boss).move,'giratinaShadowForce');
  setState(run);
  assert.match(html(),/In the Rift/);
  assert.match(html(),/data-shadow-rift/);
  const hp=boss.hp;
  run.combat.hand=['ember','sidestep'];
  assert.ok(game.play(run,0));
  assert.equal(boss.hp,hp);
  assert.equal(boss.burn,2);
  assert.ok(game.play(run,0));
  assert.equal(game.forecastEnemyTurn(run).party[0].loss,0);
  game.endTurn(run);
  assert.equal(boss.step,2);
  assert.equal(boss.hp,hp-2);
  assert.equal(game.inShadowRift(run,boss),false);
  run.combat.hand=['tackle'];
  assert.ok(game.play(run,0));
  assert.equal(boss.hp,hp-8);
});

test('combat sprite sizes track Pokédex height across the roster', () => {
  const { game, html, setState, battleSpriteSize, pokemonHeightDm, pokemon, enemies } = loadGame();
  const run = game.start('piplup');
  run.party.push(game.makeMon('ferrothorn'), game.makeMon('aron'));
  game.chooseNode(run, 0, () => 0);
  setState(run);

  const sizes = [595, 393, 304, 598, 59, 249].map(battleSpriteSize);
  assert.ok(sizes[0] < sizes[1]);
  assert.equal(sizes[1], sizes[2]);
  assert.ok(sizes[2] < sizes[3] && sizes[3] < sizes[4] && sizes[4] < sizes[5]);
  for (const [type, size] of [['Water', sizes[1]], ['Steel', sizes[2]], ['Grass', sizes[3]]]) {
    assert.ok(html().includes('data-affinity-type="' + type + '" style="--sprite-size:' + size + '%"'));
  }
  for (const { number } of [...Object.values(pokemon), ...Object.values(enemies)]) {
    assert.ok(Object.hasOwn(pokemonHeightDm, number), 'Missing height for Pokémon #' + number);
  }
});

test('Acts 1 and 2 use their illustrated battlefields and keep each combatant actionable', () => {
  const { game, setState, html } = loadGame();
  const run = game.start('piplup');
  run.party.push(game.makeMon('ferrothorn'), game.makeMon('aron'));
  game.chooseNode(run, 0, () => 0);
  setState(run);
  assert.match(html(), /data-act="1"><div class="act-landscape"/);
  assert.match(html(), /assets\/arena-route\.svg/);
  assert.match(html(), /class="battle-region">The Wilds<\/span>/);
  assert.match(html(), /class="battle-turn-count">Turn 1<\/span>/);
  assert.match(html(), /class="dock-energy" aria-label="3 of 3 Energy"/);
  assert.equal((html().match(/data-action="swap:\d"/g) ?? []).length, 3);
  assert.match(html(), /data-action="target:0"/);
  run.floor = 13;
  run.node = 'wild';
  game.beginBattle(run, 'wild', () => 0);
  setState(run);
  assert.match(html(), /data-act="2"><div class="act-landscape"/);
  assert.match(html(), /assets\/arena-cavern\.svg/);
  assert.equal((html().match(/data-action="swap:\d"/g) ?? []).length, 3);
  assert.doesNotMatch(html(), /assets\/arena-route\.svg/);
});

test('Region 3 opens with a saved, skippable cinematic and uses its illustrated battlefield', () => {
  const {game,html,setState,click}=loadGame('#/run');
  let run=cavernFight(game,26,'boss',0);
  game.advance(run);
  setState(run);
  assert.equal(run.floor,26);
  assert.match(html(),/The waymark/);
  click('cinematic-next');
  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  setState(run);
  assert.match(html(),/The ward stones/);
  assert.match(html(),/assets\/ancient-ruins\.jpg/);
  click('cinematic-skip');
  assert.equal(run.cinematic,undefined);
  assert.match(html(),/Choose your path[\s\S]*Ancient Ruins/);
  game.beginBattle(run,'wild',()=>0);
  setState(run);
  assert.match(html(),/data-act="3"><div class="act-landscape"/);
  assert.match(html(),/Ruins Ward · Middle/);
  assert.match(html(),/\+4 Damage Reduction for Growlithe/);
  assert.equal(html().match(/data-ruins-ward(?=\s|>)/g).length,1);
});

test('Ruins Ward follows the occupied lane and matches the forecast and resolved hits', () => {
  const {game}=loadGame();
  const run=game.start('growlithe');
  run.party.push(game.makeMon('aron'),game.makeMon('ferroseed'));
  run.floor=26;
  run.node='wild';
  game.beginBattle(run,'wild',()=>0);
  const enemy=run.combat.enemies[0];
  run.combat.enemies=[enemy];
  enemy.pattern=[{kind:'attack',value:10}];
  enemy.target=0;
  const original=run.party[0];
  assert.equal(game.ruinsWard(run).member,original);
  assert.ok(game.switchAdjacent(run,0,1));
  const protectedMon=run.party[0];
  assert.equal(protectedMon.id,'aron');
  assert.equal(game.ruinsWard(run).member,protectedMon);
  assert.equal(enemy.target,1);
  enemy.target=0;
  const forecast=game.forecastEnemyTurn(run);
  const unwarded=JSON.parse(JSON.stringify(run));
  unwarded.floor=13;
  assert.equal(game.forecastEnemyTurn(unwarded).party[0].loss-forecast.party[0].loss,4);
  assert.equal(protectedMon.reduction,0);
  const before=protectedMon.hp;
  game.endTurn(run);
  assert.equal(before-protectedMon.hp,forecast.party[0].loss);
  assert.equal(protectedMon.reduction,0);
  assert.equal(game.ruinsWard(run).member,original);
  run.party[2].hp=0;
  game.endTurn(run);
  assert.equal(game.ruinsWard(run).lane,0);
  assert.equal(game.ruinsWard(run).member,undefined);
});

test('Ruins Guardians offer evolutions and new species have the intended encounter windows', () => {
  const {game}=loadGame();
  const late=new Set(['aggron','metagross']);
  const earlier=new Set(['baltoy','claydol','beldum','metang',...late]);
  let foundWildMetagross=false;
  for(let seed=0;seed<100;seed++){
    const roll=seed/100;
    assert.ok(cavernFight(game,23,'elite',roll).combat.enemies.every(mon=>!earlier.has(mon.id)));
    assert.ok(cavernFight(game,27,'wild',roll).combat.enemies.every(mon=>!late.has(mon.id)));
    const guardian=cavernFight(game,33,'elite',roll);
    const lead=guardian.combat.enemies[0];
    assert.ok(['aggron','bronzong','claydol'].includes(lead.id));
    assert.ok(guardian.combat.enemies.every(mon=>mon.id!=='metagross'));
    foundWildMetagross||=cavernFight(game,33,'wild',roll).combat.enemies.some(mon=>mon.id==='metagross'&&!mon.alpha);
    assert.equal(guardian.combat.enemies.filter(mon=>mon.alpha).length,1);
    lead.hp=Math.floor(lead.maxHp/2);
    assert.equal(game.captureProblem(guardian,lead),'');
    assert.equal(game.captureChance(lead,guardian),.5);
    lead.hp++;
    assert.match(game.captureProblem(guardian,lead),/50%/);
  }
  assert.ok(foundWildMetagross);
  const run=cavernFight(game,29,'elite',0,'piplup');
  for(const enemy of run.combat.enemies)enemy.hp=1;
  run.combat.hand=['tackle','tackle'];
  assert.ok(game.play(run,0));
  assert.ok(game.play(run,0));
  assert.equal(run.phase,'evolution');
});

test('regular Ruins encounters favor the wider wild pool', () => {
  const {game}=loadGame();
  for(const [roll,id] of [[.34,'lairon'],[.35,'ferrothorn'],[.60,'ferrothorn']]){
    const run=game.start('growlithe');
    run.floor=26;
    run.node='wild';
    const rolls=[roll,.4];
    game.beginBattle(run,'wild',()=>rolls.shift()??.45);
    assert.equal(run.combat.enemies[0].id,id);
  }
});

test('new wild lines obey capture windows and retired families remain usable in saves', () => {
  const {game,pokemon}=loadGame();
  const habitats=game.captureHabitats();
  const windows={
    starly:[1,8],staravia:[9,12],mareep:[6,12],flaaffy:[14,18],mienfoo:[3,8],mienshao:[9,12],
    whismur:[14,18],loudred:[19,25],ponyta:[14,18],rapidash:[19,25],shroomish:[14,18],breloom:[19,25]
  };
  const encountered=new Set();
  const retired=['drowzee','hypno','klink','klang','klinklang'];
  for(const [id,[first,last]] of Object.entries(windows)){
    assert.equal(habitats[id][0].floor,first);
    assert.equal(habitats[id][0].last??[12,25,38,49][habitats[id][0].act-1],last);
  }
  for(const id of retired)assert.equal(habitats[id],undefined);
  for(const floor of [1,3,6,8,9,12,14,17,18,19,24,25,33,40]){
    for(let seed=0;seed<100;seed++){
      const run=cavernFight(game,floor,'wild',seed/100);
      for(const {id} of run.combat.enemies){
        assert.ok(!retired.includes(id),id);
        if(!windows[id])continue;
        const [first,last]=windows[id];
        assert.ok(floor>=first&&floor<=last,`${id} at floor ${floor}`);
        encountered.add(id);
      }
    }
  }
  assert.equal(encountered.size,12);
  const run=game.start('growlithe');
  run.phase='evolution';
  run.floor=32;
  run.party.push(game.makeMon('klang'));
  run.deck.push(...pokemon.klang.deck);
  const reloaded=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.ok(game.evolvePartyMember(reloaded,'klang','klinklang'));
  assert.equal(reloaded.party[1].id,'klinklang');
});

test('every final form unlocks in Region 3 and the branched forms can be chosen separately', () => {
  const {game,pokemon,html,click,setState}=loadGame('#/run');
  const expected={
    gloom:['vileplume','bellossom'],kirlia:['gardevoir','gallade'],kadabra:['alakazam'],machoke:['machamp'],
    shelgon:['salamence'],gabite:['garchomp'],golbat:['crobat'],zweilous:['hydreigon'],ursaring:['ursaluna'],
    staravia:['staraptor'],loudred:['exploud'],flaaffy:['ampharos'],klang:['klinklang']
  };
  for(const [base,ids] of Object.entries(expected)){
    const run=game.start('growlithe');
    run.party=[game.makeMon(base)];
    run.deck=[...pokemon[base].deck];
    run.phase='evolution';
    run.floor=25;
    assert.equal(game.evolutionOptions(run).length,0,base);
    run.floor=26;
    assert.deepEqual(Array.from(game.evolutionOptions(run),({id})=>id),ids);
    for(const id of ids){
      const copy=game.upgradeSave(JSON.parse(JSON.stringify(run)));
      assert.ok(game.evolvePartyMember(copy,base,id),id);
      assert.equal(copy.party[0].id,id);
      assert.ok(copy.deck.includes(pokemon[id].signature+'~'+base));
      assert.equal(game.evolvePartyMember(copy,base,id),false);
    }
  }
  const run=game.start('ralts');
  run.phase='evolution';
  assert.ok(game.evolvePartyMember(run,'ralts','kirlia'));
  delete run.evolutionReveal;
  run.floor=26;
  run.phase='evolution';
  run.node='elite';
  setState(run);
  assert.match(html(),/milestone-evolve:ralts~gardevoir/);
  assert.match(html(),/milestone-evolve:ralts~gallade/);
  click('milestone-evolve:ralts~gallade');
  assert.equal(run.party[0].id,'gallade');
  assert.equal(run.party[0].passiveId,'ralts');
  assert.equal(run.party[0].type,'Fight');

  const shop=game.start('growlithe');
  shop.floor=26;
  shop.phase='mart';
  shop.party=[game.makeMon('gloom')];
  shop.gold=300;
  shop.martStones=['leafStone'];
  setState(shop);
  click('stone-buy:leafStone');
  assert.match(html(),/stone-confirm:gloom~vileplume/);
  assert.match(html(),/stone-confirm:gloom~bellossom/);
  assert.equal(game.buyEvolutionStone(shop,'leafStone','gloom','gallade'),false);
  assert.equal(shop.gold,300);
  click('stone-confirm:gloom~bellossom');
  assert.equal(shop.party[0].id,'bellossom');
  assert.equal(shop.gold,155);
});

test('pivot moves switch a living side-lane ally into the center for the card cost', () => {
  const {game}=loadGame();
  const run=game.start('growlithe');
  run.party.push(game.makeMon('mienfoo'));
  run.deck.push('mienfooMove2');
  game.beginBattle(run,'wild',()=>0);
  run.combat.hand=['mienfooMove2'];
  assert.equal(game.play(run,0,1),true);
  assert.equal(run.party[0].id,'mienfoo');
  assert.equal(run.combat.energy,2);
  assert.deepEqual(Array.from(run.combat.attackedBy),[0]);
});

test('Marker 26 selects one Regi, awakens at half HP, and awards its Technique', () => {
  const {game,html,setState}=loadGame('#/run');
  for(const [roll,id,maxHp,signature,technique,weakness,resistance] of [
    [0,'regirock',275,'faultLine','stoneSweep','Grass','Thunder'],[.5,'regice',260,'glacialPulse','frostPierce','Steel','Water'],
    [.95,'registeel',280,'lockOnCannon','temperedStrike','Fire','Grass']
  ]){
    const run=cavernFight(game,26,'boss',roll,'piplup');
    const [boss]=run.combat.enemies;
    assert.equal(run.combat.enemies.length,1);
    assert.equal(boss.id,id);
    assert.equal(boss.maxHp,maxHp);
    assert.equal(boss.weakness,weakness);
    assert.equal(boss.resistance,resistance);
    assert.equal(game.typeMatchup(boss,weakness),1.5);
    assert.equal(game.typeMatchup(boss,resistance),.75);
    if(id==='regirock')assert.equal(game.typeMatchup(boss,'Water'),1);
    assert.match(game.captureProblem(run,boss),/Legendary Pokémon cannot be caught/);
    boss.hp=Math.floor(maxHp/2)+1;
    run.combat.hand=['tackle'];
    assert.ok(game.play(run,0));
    assert.ok(boss.phaseShifted);
    assert.equal(game.intent(run,boss).move,signature);
    setState(run);
    assert.match(html(),/class="boss-mechanic"/);
    game.endTurn(run);
    assert.equal(boss.step,1);
    assert.notEqual(game.intent(run,boss).move,signature);
    boss.hp=1;
    boss.reduction=0;
    run.combat.hand=['tackle'];
    assert.ok(game.play(run,0));
    assert.equal(run.techniqueOffer,technique);
    assert.equal(run.phase,'evolution');
    assert.ok(game.resolveMilestoneEvolution(run,run.party[0].uid));
    assert.equal(run.phase,'relic');
    assert.ok(game.resolveTechnique(run,true));
    assert.ok(run.deck.includes(technique));
  }
});

test('Fault Sense survives lane swaps and Fault Line forecasts splash in adjacent lanes', () => {
  const {game,html,setState}=loadGame('#/run');
  const run=game.start('piplup');
  run.party.push(game.makeMon('aron'),game.makeMon('baltoy'));
  run.floor=25;
  run.node='boss';
  selectTestBoss(game,run,0);
  game.beginBattle(run,'boss',()=>0);
  const [boss]=run.combat.enemies;
  assert.equal(game.enemyTarget(run,boss).id,'piplup');
  assert.ok(game.switchAdjacent(run,0,1));
  assert.equal(game.enemyTarget(run,boss).id,'aron');
  boss.phaseShifted=boss.signaturePending=true;
  const forecast=game.forecastEnemyTurn(run);
  assert.equal(forecast.links.length,3);
  assert.ok(forecast.party[0].loss>forecast.party[1].loss);
  setState(run);
  assert.match(html(),/Fault Sense · Middle/);
  assert.match(html(),/data-ally="0"[^>]*data-boss-mark="fault"/);
  const before=run.party.map(mon=>mon.hp);
  game.endTurn(run);
  assert.deepEqual(Array.from(run.party,(mon,index)=>before[index]-mon.hp),Array.from(forecast.party,x=>x.loss));
  assert.equal(boss.markedLane,0);
});

test('Frostmark increases forecast damage only for its holder and clears when they deal damage', () => {
  const {game}=loadGame();
  const run=game.start('piplup');
  run.party.push(game.makeMon('aron'));
  run.floor=25;
  run.node='boss';
  selectTestBoss(game,run,.5);
  game.beginBattle(run,'boss',()=>.5);
  const [boss]=run.combat.enemies;
  const marked=game.enemyTarget(run,boss);
  game.endTurn(run);
  assert.equal(boss.frostmarkUid,marked.uid);
  boss.phaseShifted=boss.signaturePending=true;
  const comparison=JSON.parse(JSON.stringify(run));
  delete comparison.combat.enemies[0].frostmarkUid;
  const extra=game.forecastEnemyTurn(run).party.map(({loss},slot)=>loss-game.forecastEnemyTurn(comparison).party[slot].loss);
  assert.ok(extra[run.party.indexOf(marked)]>0);
  assert.ok(extra.every((value,slot)=>slot===run.party.indexOf(marked)||value===0));
  run.combat.hand=['tackle','tackle'];
  assert.ok(game.play(run,0,run.party.findIndex(ally=>ally!==marked)));
  assert.equal(boss.frostmarkUid,marked.uid);
  assert.ok(game.play(run,0,run.party.indexOf(marked)));
  assert.equal(boss.frostmarkUid,undefined);
});

test('Tempered Shell drops only its own protection when Weak reaches two stacks', () => {
  const {game}=loadGame();
  const run=cavernFight(game,26,'boss',.95);
  const [boss]=run.combat.enemies;
  assert.equal(boss.reduction,3);
  boss.reduction+=2;
  run.combat.hand=['leer'];
  assert.ok(game.play(run,0));
  assert.equal(boss.weak,2);
  assert.equal(boss.reduction,2);
  assert.equal(boss.temperedArmor,undefined);
  game.endTurn(run);
  assert.equal(boss.weak,1);
  assert.equal(boss.temperedArmor,3);
  assert.equal(boss.reduction,5);
});

test('Stone Sweep targets a lane and splashes only its adjacent lanes', () => {
  const {game,cards}=loadGame();
  const run=cavernFight(game,33,'wild',.5,'trapinch');
  const targets=run.combat.enemies;
  assert.equal(targets.length,3);
  run.combat.hand=['stoneSweep'];
  assert.equal(game.cardTarget(cards.stoneSweep),'enemy');
  const before=targets.map(mon=>mon.hp);
  assert.ok(game.play(run,0,0,undefined,2));
  assert.ok(targets[2].hp<before[2]);
  assert.ok(targets[0].hp<before[0]);
  assert.equal(targets[1].hp,before[1]);
});

test('Trailhead groups wild evolution families and saves five capture targets per plan', () => {
  const key='pokemon-tacos-starter-draft';
  const data=new Map();
  const storage={getItem:id=>data.get(id),setItem:(id,value)=>data.set(id,value)};
  const {game,html,click,location}=loadGame('#/run/new',{storage});
  assert.match(html(),/Trailhead/);
  assert.equal((html().match(/data-action="starter-select:/g)??[]).length,8);
  click('starter-select:trapinch');
  click('trail-step:deckbuilder');
  click('trail-step:planner');
  click('planner-category:captures');
  assert.equal(location.hash,'#/run/plan');
  assert.match(html(),/data-family="poochyena"[^>]*>(?:(?!<\/div>)[\s\S])*planner-entry:poochyena(?:(?!<\/div>)[\s\S])*planner-entry:mightyena/);
  click('planner-entry:baltoy');
  click('planner-scope:all');
  assert.match(html(),/Psybeam sets up Trapinch’s Arena Trap/);
  const targets=['baltoy','metagross','aggron','poochyena','ferroseed'];
  for(const id of [...targets,'psyduck'])click('plan-toggle:'+id);
  assert.match(html(),/<b>Pokémon<\/b>\s*<small>5\/5/);
  assert.deepEqual(JSON.parse(data.get(key)).plans.trapinch.plans[0].captures,targets);
  assert.match(html(),/title="In plan"[^>]*>★/);
  assert.match(loadGame('#/run/plan',{storage}).html(),/<b>Pokémon<\/b>\s*<small>5\/5/);
  assert.equal(game.captureHabitats().metagross[0].floor,33);
  assert.equal(game.captureHabitats().regice,undefined);
  assert.equal(game.captureHabitats().empoleon,undefined);
});

test('capture plans mark every later evolution, share slots, and retain the selection after reload', () => {
  const key='pokemon-tacos-starter-draft';
  const data=new Map([[key,JSON.stringify({capturePlans:{growlithe:['vileplume','bellossom','aron','mareep','starly']}})]]);
  const storage={getItem:id=>data.get(id),setItem:(id,value)=>data.set(id,value)};
  const {html,click}=loadGame('#/run/plan',{storage});
  click('planner-entry:gloom');
  click('planner-scope:all');
  assert.match(html(),/data-action="plan-toggle:gloom"[^>]*aria-pressed="false"[\s\S]*?<span>Add to wishes<\/span>/);
  click('plan-toggle:gloom');
  const saved=()=>JSON.parse(data.get(key)).plans.growlithe.plans[0].captures;
  assert.deepEqual(saved(),['aron','mareep','starly','gloom']);
  assert.match(html(),/<b>Pokémon<\/b>\s*<small>4\/5/);
  click('planner-scope:planned');
  for(const id of ['vileplume','bellossom']){
    const control=html().match(new RegExp('data-action="planner-entry:'+id+'"[^>]*>[\\s\\S]*?</button>'))?.[0];
    assert.match(control,/title="In plan via Gloom"[^>]*>★/);
  }
  assert.doesNotMatch(html(),/planner-entry:oddish/);
  click('planner-entry:bellossom');
  click('planner-scope:planned');
  assert.match(html(),/aria-label="Remove Gloom from wishes"/);
  assert.match(html(),/Included through Gloom\./);
  const restored=loadGame('#/run/plan',{storage});
  restored.click('planner-scope:planned');
  assert.match(restored.html(),/title="In plan via Gloom"/);
  click('plan-toggle:bellossom');
  assert.deepEqual(saved(),['aron','mareep','starly']);
  assert.doesNotMatch(html(),/planner-entry:vileplume|planner-entry:bellossom/);
});

test('the planner considers moves from later evolutions of targeted teammates for synergy', () => {
  const {html,click}=loadGame('#/run/plan');
  click('draft-clear');
  click('plan-toggle:mareep');
  click('planner-entry:alakazam');
  click('planner-scope:all');
  assert.match(html(),/Discharge Pulse applies Weak for Psystrike/);
});

test('How to play describes capture planning, both evolution branches, and the updated deck rules', () => {
  const {html,click}=loadGame('#/run/plan');
  click('help');
  assert.match(html(),/role="dialog"[^>]+aria-label="How to play"/);
  assert.match(html(),/capture target also marks its later evolutions with a star/);
  assert.match(html(),/Final forms in three-stage lines unlock in Region 3/);
  assert.match(html(),/Gloom can become Vileplume or Bellossom, and Kirlia can become Gardevoir or Gallade/);
  assert.match(html(),/adds one new move, and replaces the old Signature/);
  assert.match(html(),/remove one non-Signature card per visit for 50 Gold/);
  click('close');
  assert.doesNotMatch(html(),/role="dialog"[^>]+aria-label="How to play"/);
});

test('capture details show the plan action, matchups, wild windows, and move cards', () => {
  const {html,click}=loadGame('#/run/plan');
  const detail=id=>{
    click('planner-entry:'+id);
    click('planner-scope:all');
    return html().slice(html().indexOf('<aside class="planner-detail"')).split('</aside>')[0];
  };
  const golduck=detail('golduck');
  assert.match(golduck,/planner-detail-heading[\s\S]*?planner-detail-body[\s\S]*?capture-wish-actions[\s\S]*?plan-toggle:golduck/);
  assert.match(golduck,/data-relation="type" data-affinity-type="Water"/);
  assert.match(golduck,/data-relation="weakness" data-affinity-type="Thunder"/);
  assert.match(golduck,/data-relation="resistance" data-affinity-type=""[\s\S]*?None/);
  assert.equal((golduck.match(/class="capture-window"/g)??[]).length,1);
  assert.match(golduck,/From Marker 5<\/b><small>Region 1 · The Wilds onward/);
  assert.match(golduck,/data-move-kind="Signature"[\s\S]*?<h4>Hydro Pump<\/h4>/);
  const baltoy=detail('baltoy');
  assert.match(baltoy,/From Marker 27<\/b><small>Region 3 · Ancient Ruins only/);
  assert.match(baltoy,/data-relation="resistance" data-affinity-type="Fight"/);
  const psyduck=detail('psyduck');
  assert.match(psyduck,/From Marker 1<\/b><small>Region 1 · The Wilds only/);
  assert.match(psyduck,/data-move-kind="Skill"[\s\S]*?<h4>Disable<\/h4>/);
  click('plan-toggle:psyduck');
  assert.match(detail('psyduck'),/aria-label="Remove Psyduck from wishes"[\s\S]*?<span>Remove wish<\/span>/);
});

test('Trailhead combines the category controls and wish slots above Wishlist filters', () => {
  const {html,click}=loadGame('#/run/plan');
  for(const category of ['captures','plannedCards','held','trainer']){
    click('planner-category:'+category);
    const filters=html().split('<div class="planner-sticky">')[1]?.split('<div id="planner-panel"')[0];
    assert.match(filters,/class="wish-categories"/);
    assert.match(filters,/class="planner-controls/);
    assert.equal((filters.match(/class="trail-wish-slots"/g)??[]).length,4);
    assert.equal((filters.match(/class="trail-wish-empty"/g)??[]).length,20);
  }
  click('trail-plan-menu');
  assert.match(html(),/class="plan-creator"/);
  assert.doesNotMatch(html(),/id="capture-starter"/);
  click('trail-step:deckbuilder');
  assert.match(html(),/class="draft-workspace"/);
  assert.doesNotMatch(html(),/class="wish-categories"|data-action="launch"/);
});

test('Trailhead filters, sorts, and limits each catalog independently', () => {
  const key='pokemon-tacos-starter-draft';
  const data=new Map([[key,JSON.stringify({starter:'trapinch',capturePlans:{trapinch:['baltoy']}})]]);
  const storage={getItem:id=>data.get(id),setItem:(id,value)=>data.set(id,value)};
  const {html,click,dispatch}=loadGame('#/run/plan',{storage});
  const change=(name,value)=>dispatch('change',{target:{dataset:{plannerFilter:name},value}});
  change('type','Steel');
  change('stage','Stage 2');
  change('act','3');
  change('sort','dex');
  click('planner-scope:all');
  assert.match(html(),/planner-entry:metagross/);
  assert.match(html(),/planner-entry:aggron/);
  assert.ok(html().indexOf('planner-entry:aggron')<html().indexOf('planner-entry:metagross'));
  assert.doesNotMatch(html(),/planner-entry:baltoy|planner-entry:registeel/);
  click('planner-category:plannedCards');
  click('wish-type:');
  change('category','Battle item');
  click('planner-scope:all');
  assert.match(html(),/class="wish-card-grid"/);
  assert.match(html(),/plan-toggle-plannedCards:potion/);
  assert.doesNotMatch(html(),/planner-detail|plan-toggle-plannedCards:leafStone/);
  click('plan-toggle-plannedCards:potion');
  assert.equal(html().match(/class="wish-heart" data-action="plan-toggle-plannedCards:([^"]+)"/)[1],'potion');
  assert.doesNotMatch(html(),/planner-targets|planner-open-slot/);
  click('plan-toggle-plannedCards:potion');
  const sets={
    plannedCards:['potion','pokeBall','xAttack','superPotion','smokeBall','ether'],
    held:['lifeOrb','leftovers','blackBelt','charcoal','magnet','razorClaw'],
    trainer:['lifeOrb','leafStone','bicycle','luckyEgg','pokeFlute','dowsingMachine','vsSeeker']
  };
  for(const [category,ids] of Object.entries(sets)){
    click('planner-category:'+category);
    for(const id of ids)click('plan-toggle-'+category+':'+id);
    assert.match(html(),/Plan full/);
    assert.doesNotMatch(html(),/class="planner-detail"/);
  }
  const saved=JSON.parse(data.get(key)).plans.trapinch.plans[0];
  assert.deepEqual(saved.captures,['baltoy']);
  assert.deepEqual(saved.plannedCards,sets.plannedCards.slice(0,5));
  assert.deepEqual(saved.held,sets.held.slice(0,5));
  assert.deepEqual(saved.trainer,sets.trainer.slice(1,6));
  click('planner-scope:planned');
  assert.match(html(),/Leaf Stone[\s\S]*145 gold/);
  click('plan-toggle-trainer:leafStone');
  assert.equal(JSON.parse(data.get(key)).plans.trapinch.plans[0].trainer.includes('leafStone'),false);
});

test('held and trainer items show wished hearts and can be removed from their category box', () => {
  const {html,click}=loadGame('#/run/plan');
  for(const [category,id] of [['held','lifeOrb'],['trainer','bicycle'],['trainer','leafStone']]){
    click('planner-category:'+category);
    const action='plan-toggle-'+category+':'+id;
    const itemButton=()=>html().match(new RegExp('class="wish-heart" data-action="'+action+'"[^>]+>'))?.[0];
    assert.match(itemButton(),/aria-pressed="false"/);
    click(action);
    assert.match(itemButton(),/aria-pressed="true"/);
    const slot='wish-slot:'+category+'~'+id;
    assert.ok(html().includes('data-action="'+slot+'" data-wish-slot'));
    click(slot);
    assert.match(itemButton(),/aria-pressed="false"/);
  }
});

test('named run plans preserve legacy targets and launch the selected deck', () => {
  const key='pokemon-tacos-starter-draft';
  const held=['lifeOrb','leftovers','blackBelt','charcoal','magnet','razorClaw'];
  const data=new Map([[key,JSON.stringify({starter:'growlithe',deck:['ember','pokeBall'],
    capturePlans:{growlithe:['poochyena']},plannerGear:{growlithe:{relics:[...held,'bicycle'],items:['potion','leafStone']}}})]]);
  const storage={getItem:id=>data.get(id),setItem:(id,value)=>data.set(id,value)};
  const {game,html,click,dispatch,location}=loadGame('#/run/new',{storage});
  const saved=()=>JSON.parse(data.get(key)).plans.growlithe;
  const select=index=>dispatch('change',{target:{id:'plan-active',value:String(index)}});
  const write=value=>dispatch('input',{target:{id:'plan-editor-input',value}});
  click('trail-plan-menu');
  assert.match(html(),/Imported targets 2/);
  click('plan-creator:rename');
  write('Burn <setup>');
  click('plan-creator:save');
  click('plan-creator:notes');
  write('Use Ember first.');
  click('plan-creator:save');
  assert.match(html(),/Burn &lt;setup>/);
  assert.match(html(),/Use Ember first/);
  assert.deepEqual(saved().plans[0].plannedCards,['potion']);
  assert.deepEqual(saved().plans[0].trainer,['bicycle','leafStone']);
  assert.deepEqual(saved().plans[1].held,['razorClaw']);
  click('plan-creator:duplicate');
  click('draft-remove:ember');
  click('plan-creator:clear');
  click('plan-creator:save');
  assert.equal(saved().plans.length,3);
  assert.deepEqual(saved().plans[2].deck,['pokeBall']);
  assert.deepEqual(saved().plans[2].held,[]);
  assert.deepEqual(saved().plans[0].held,held.slice(0,5));
  assert.deepEqual(saved().plans[0].deck,['ember','pokeBall']);
  click('plan-creator:new');
  assert.equal(saved().plans.length,4);
  assert.equal(saved().plans[3].deck.length,10);
  select(2);
  click('trail-step:deckbuilder');
  click('trail-step:planner');
  click('planner-category:trainer');
  click('launch');
  assert.equal(location.hash,'#/run');
  assert.deepEqual(JSON.parse(data.get(game.SAVE_KEY)).deck,['pokeBall']);
  const restored=loadGame('#/run/new',{storage});
  restored.click('trail-plan-menu');
  assert.match(restored.html(),/option value="2" selected>Burn &lt;setup> copy/);
});

test('Region 3 unlocks third forms while keeping the starter’s identity, passive, and deck ownership', () => {
  const {game,cards}=loadGame();
  for(const [starter,second,third] of [
    ['piplup','prinplup','empoleon'],['trapinch','vibrava','flygon'],
    ['aron','lairon','aggron'],['beldum','metang','metagross']
  ]){
    const run=game.start(starter==='beldum'?'growlithe':starter);
    if(starter==='beldum')run.party=[game.makeMon(starter)];
    run.phase='evolution';
    const mon=run.party[0];
    const passive=mon.ability;
    const uid=mon.uid;
    assert.ok(game.evolvePartyMember(run,uid));
    assert.equal(mon.id,second);
    assert.equal(game.evolvePartyMember(run,uid),false);
    run.floor=26;
    assert.ok(game.evolvePartyMember(run,uid));
    assert.equal(mon.id,third);
    assert.equal(mon.passiveId,starter);
    assert.equal(mon.ability,passive);
    assert.equal(mon.uid,uid);
    assert.ok(run.deck.some(id=>cards[id].owner===third&&cards[id].ownerId===uid&&cards[id].kind==='Signature'));
    assert.ok(run.deck.some(id=>cards[id].owner===second&&cards[id].ownerId===uid&&cards[id].kind!=='Signature'));
    assert.ok(!run.deck.some(id=>cards[id].owner===second&&cards[id].kind==='Signature'));
  }
});

test('Poké Mart stocks new relics and previous consumable cards remain valid in saves', () => {
  const { game, cards, setState, html, click } = loadGame();
  let run=game.start('growlithe');
  run.floor=4;
  run.gold=200;
  const mart=run.route[4].findIndex(node=>node.type==='mart');
  const rollFor=id=>{
    const pool=Object.keys(game.relics).filter(key=>game.relics[key].rarity===game.relics[id].rarity);
    return (pool.indexOf(id)+.5)/pool.length;
  };
  const rolls=[.2,rollFor('amuletCoin'),.01,rollFor('townMap')];
  game.chooseNode(run,mart,()=>rolls.shift()??.8);
  setState(run);
  for(const id of ['amuletCoin','townMap']){
    assert.ok(html().includes('data-action="relic-buy:'+id+'"'));
    click('relic-buy:'+id);
    assert.ok(run.relics.includes(id));
  }
  assert.equal(run.gold,30);
  for(const id of ['pokeDoll','xDefense','direHit','ether']){
    assert.doesNotMatch(html(),new RegExp('data-action="mart-buy:'+id+'"'));
    assert.equal(game.buyMartCard(run,id),false);
    assert.equal(cards[id].kind,'Item');
    run.deck.push(id);
  }
  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.ok(run.deck.includes('ether'));
  assert.ok(run.relics.includes('townMap'));
});

function itemFixture(trainers=[],heldItem,starter='growlithe',floor=0){
  const harness=loadGame();
  const {game,cards}=harness;
  const run=game.start(starter);
  run.floor=floor;
  run.node='wild';
  run.relics=[...trainers,...(heldItem?[heldItem]:[])];
  if(heldItem)run.party[0].heldRelic=heldItem;
  game.beginBattle(run,'wild',()=>0);
  const target={id:'itemFixtureTarget',name:'Test opponent',type:'Incolor',hp:200,maxHp:200,
    strength:0,weak:0,burn:0,dodge:0,reduction:0,step:0,target:0,pattern:[{kind:'attack',value:8}]};
  run.combat.enemies=[target];
  const actor=run.party[0];
  const play=(id,slot,random=()=>0)=>{
    run.combat.hand.unshift(id);
    return game.play(run,0,slot,undefined,0,random);
  };
  const move=(name,extra={})=>{
    cards[name]={name,type:'Incolor',kind:'Attack',cost:0,damage:5,text:'Test move.',...extra};
    return name;
  };
  return {...harness,run,actor,target,play,move};
}

test('move types are consistent across owners, inherited cards, and raid variants', () => {
  const {cards,pokemon,game}=loadGame();
  const expected={
    Protect:'Incolor',Detect:'Incolor','Take Down':'Incolor','Play Rough':'Psychic','Fake Tears':'Incolor',
    Bite:'Dark','Sand Tomb':'Fight',Headbutt:'Incolor','Wing Attack':'Incolor','Leech Life':'Grass',
    Whirlpool:'Water','Iron Defense':'Steel',Aeroblast:'Incolor','Iron Head':'Steel','Clear Smog':'Dark',
    'Sonic Boom':'Incolor','Confuse Ray':'Psychic',Yawn:'Incolor',Recover:'Incolor','Mud Shot':'Fight',
    'Metal Claw':'Steel','Mud Bomb':'Fight','Earth Power':'Fight',Guard:'Incolor',Disable:'Psychic',Howl:'Incolor',
    Magnitude:'Fight',Harden:'Incolor'
  };
  for(const [name,type] of Object.entries(expected)){
    const variants=Object.values(cards).filter(card=>card.name===name);
    assert.ok(variants.length,name);
    for(const card of variants)assert.equal(card.type,type,card.owner+' '+name);
  }
  assert.equal(pokemon.joltik.type,'Thunder');
  assert.equal(pokemon.joltik.abilityType,'Grass');
  const run=game.start('piplup');
  run.party.push(game.makeMon('growlithe'));
  assert.equal(run.party[0].type,'Water');
  assert.deepEqual(Array.from(game.cardActors(run,cards.piplupProtect),mon=>mon.id),['piplup']);
  assert.equal(game.starterCardAllowed('piplupProtect','piplup'),true);
  assert.equal(game.starterCardAllowed('piplupProtect','growlithe'),false);
});

test('STAB adds 25% damage per hit before rounding and reduction, with no bonus on off-type attacks or healing', () => {
  const {run,target,actor,move,play}=itemFixture([],undefined,'piplup');
  const water=move('matchingMove',{damage:8,type:'Water',owner:'piplup'});
  const steel=move('offTypeMove',{damage:8,type:'Steel',owner:'piplup'});
  assert.ok(play(water));
  assert.equal(target.hp,190);
  assert.ok(play(steel));
  assert.equal(target.hp,182);
  target.weakness='Water';
  target.reduction=2;
  assert.ok(play(water));
  assert.equal(target.hp,169);
  target.weakness='Fight';
  target.resistance='Water';
  assert.ok(play(water));
  assert.equal(target.hp,164);
  actor.hp=30;
  assert.ok(play('piplupAquaRing'));
  assert.equal(actor.hp,36);
  assert.equal(run.phase,'combat');
});

test('enemy intent previews and actual attacks agree when a move does or does not match the attacker type', () => {
  for(const type of ['Water','Steel']){
    const {game,cards,run,target,actor,move}=itemFixture([],undefined,'piplup');
    const attack=move('enemyElementTest',{type,damage:8,hits:2});
    target.type='Water';
    target.pattern=[{kind:'attack',value:8,move:attack}];
    const hp=actor.hp;
    const preview=game.previewAttack(actor,target,8,cards[attack],run);
    game.endTurn(run);
    assert.equal(hp-actor.hp,type==='Water'?20:16);
    assert.equal(preview,hp-actor.hp);
  }
});

test('wild groups and Alpha escorts use support damage in both forecasts and combat', () => {
  const {game,cards}=loadGame();
  const attack='supportTestAttack';
  cards[attack]={name:'Test attack',kind:'Attack',type:'Incolor',damage:10};
  for(const [node,floor,roll,expected] of [
    ['wild',0,.4,[10]],
    ['wild',2,.1,[6,6]],
    ['elite',3,.4,[12,6]],
  ]){
    const run=game.start('piplup');
    run.floor=floor;
    run.node=node;
    game.beginBattle(run,node,()=>roll);
    for(const enemy of run.combat.enemies){
      enemy.pattern=[{kind:'move',move:attack}];
      enemy.type='Fire';
      delete enemy.support;
    }
    const resumed=game.upgradeSave(JSON.parse(JSON.stringify(run)));
    assert.deepEqual(Array.from(resumed.combat.enemies,enemy=>game.intent(resumed,enemy,false).value),expected);
    const forecast=game.forecastEnemyTurn(resumed);
    const ally=resumed.party[0], hp=ally.hp;
    game.endTurn(resumed);
    assert.equal(forecast.party[0].loss,expected.reduce((sum,hit)=>sum+hit,0));
    assert.deepEqual(Array.from(forecast.links,link=>link.loss),expected);
    assert.equal(hp-ally.hp,forecast.party[0].loss);
  }
});

test('item expansion registers 14 held and 14 trainer items in their priced rarity pools', () => {
  const {game}=loadGame();
  assert.equal(Object.values(game.relics).filter(item=>item.kind==='Held').length,28);
  assert.equal(Object.values(game.relics).filter(item=>item.kind==='Trainer').length,19);
  const run=game.start('growlithe');
  run.phase='mart';
  run.gold=215;
  run.martRelics=['blackBelt','bicycle','luckyEgg','machoBrace'];
  for(const id of ['blackBelt','bicycle','luckyEgg'])assert.ok(game.buyRelic(run,id));
  assert.equal(run.gold,0);
  assert.equal(game.buyRelic(run,'machoBrace'),false);
  assert.equal(game.relics.machoBrace.rarity,'Boss');
});

test('elemental held items check the actual move type and each strike’s target state', () => {
  for(const [item,type,weak,expected] of [
    ['blackBelt','Fight',0,16],['magnet','Thunder',1,18],['silkScarf','Incolor',0,14],['razorClaw','Incolor',1,16]
  ]){
    const {move,play,target,run}=itemFixture([],item);
    target.weak=weak;
    const hit=move('elementalTest',{type,hits:2,owner:'growlithe'});
    assert.ok(play(hit));
    assert.equal(200-target.hp,expected,item);
    if(item==='razorClaw'){
      assert.equal(run.combat.hand.length,6);
      assert.ok(play(hit));
      assert.equal(run.combat.hand.length,6);
    }
  }
  const {move,play,target,actor,run}=itemFixture([],'mysticWater');
  target.weakness='Water';
  actor.hp=40;
  run.combat.attackedBy=[0]; // Isolate the item from Warm Heart.
  assert.ok(play(move('waterTest',{type:'Water',owner:'growlithe',hits:2})));
  assert.equal(200-target.hp,18);
  assert.equal(actor.hp,44);
});

test('Silk Scarf shows and spends the discount, then resets it on the next turn', () => {
  const {game,cards,run,actor,move,play,setState,html}=itemFixture([],'silkScarf');
  const id=move('scarfTest',{cost:1});
  run.combat.energy=0;
  run.combat.hand=[id];
  setState(run);
  assert.match(html(),/aria-label="0 Energy">0<\/span>/);
  assert.ok(game.play(run,0));
  assert.equal(run.combat.energy,0);
  assert.equal(play(id),false);
  game.endTurn(run);
  assert.equal(game.cardEnergy(run,cards[id],actor),0);
  assert.ok(play(id));
  assert.equal(run.combat.energy,3);
});

test('Assault Vest, Light Clay, and Flame Orb apply their turn effects and handle a lethal Orb tick', () => {
  const vest=itemFixture([],'assaultVest');
  const block=vest.move('vestTest',{kind:'Skill',damage:0,reduction:4});
  assert.equal(vest.actor.reduction,3);
  assert.equal(vest.play(block),false);
  assert.ok(vest.play('ember'));
  vest.game.endTurn(vest.run);
  assert.equal(vest.actor.reduction,3);
  const clay=itemFixture([],'lightClay');
  const guard=clay.move('clayTest',{kind:'Skill',damage:0,reduction:2});
  assert.ok(clay.play(guard));
  assert.equal(clay.actor.reduction,3);
  assert.ok(clay.play(guard));
  assert.equal(clay.actor.reduction,5);
  clay.game.endTurn(clay.run);
  assert.ok(clay.play(guard));
  assert.equal(clay.actor.reduction,3);
  const orb=itemFixture([],'flameOrb');
  assert.equal(orb.actor.hp,orb.actor.maxHp-2);
  assert.equal(orb.actor.strength,1);
  orb.target.pattern=[{kind:'dodge',value:1}];
  orb.actor.hp=2;
  orb.game.endTurn(orb.run);
  assert.equal(orb.run.phase,'defeat');
});

test('Charcoal adds Burn and Boots suppress move recoil, self-Burn, and the Weak damage penalty', () => {
  const charcoal=itemFixture([],'charcoal');
  assert.ok(charcoal.play('ember'));
  assert.equal(charcoal.target.burn,3);
  const boots=itemFixture([],'heavyDutyBoots');
  const id=boots.move('bootsTest',{damage:8,recoil:3,burnSelf:2});
  boots.actor.weak=2;
  assert.ok(boots.play(id));
  assert.equal(boots.target.hp,192);
  assert.equal(boots.actor.hp,boots.actor.maxHp);
  assert.equal(boots.actor.burn,0);
});

test('Air Balloon, Covert Cloak, Poké Doll, and Poison Barb respect connecting strikes and status timing', () => {
  for(const [held,trainers] of [['airBalloon',[]],[undefined,['pokeDollRelic']]]){
    const f=itemFixture(trainers,held);
    const move=f.move('incomingTest',{weak:2,hits:2,type:'Fire'});
    f.target.pattern=[{kind:'attack',value:8,move}];
    const hits=[];
    f.game.endTurn(f.run,hit=>hits.push(hit));
    assert.deepEqual(hits.map(hit=>[hit.prevented,hit.damage,hit.weak]),[[true,0,0],[false,8,2]]);
    f.game.endTurn(f.run,hit=>hits.push(hit));
    assert.equal(hits[2].prevented,false);
  }
  const cloak=itemFixture([],'covertCloak');
  const status=cloak.move('cloakTest',{burn:2,weak:2});
  cloak.target.pattern=[{kind:'attack',value:8,move:status}];
  cloak.game.endTurn(cloak.run);
  assert.deepEqual([cloak.actor.burn,cloak.actor.weak],[0,0]);
  const doll=itemFixture(['pokeDollRelic']);
  doll.target.pattern=[{kind:'weak',value:2},{kind:'burn',value:3}];
  doll.game.endTurn(doll.run);
  assert.equal(doll.actor.weak,0);
  doll.game.endTurn(doll.run);
  assert.equal(doll.actor.burn,3);
  const barb=itemFixture([],'poisonBarb');
  barb.target.pattern=[{kind:'attack',value:8,move:barb.move('barbTest',{hits:2})}];
  const damage=[];
  barb.game.endTurn(barb.run,hit=>damage.push(hit.damage));
  assert.deepEqual(damage,[10,7]);
  assert.equal(barb.target.weak,2);
});

test('Metronome caps repeats across saved turns and Strategy Guide boosts the first eligible move', () => {
  const {game,run,play,move,target,actor}=itemFixture([],'metronome');
  const a=move('repeat',{name:'Repeated Move'});
  const b=move('repeatCopy',{name:'Repeated Move'});
  for(const id of [a,b,a,b,a])assert.ok(play(id));
  assert.equal(target.hp,157);
  const copy=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  copy.combat.hand=[b];
  assert.ok(game.play(copy,0));
  assert.equal(copy.combat.enemies[0].hp,146);
  const buff=move('repeatBuff',{kind:'Skill',damage:0,dodge:1});
  assert.ok(play(buff));
  assert.ok(play(buff));
  assert.equal(actor.strength,1);
  const guide=itemFixture(['strategyGuide']);
  const weak=guide.move('guideWeak',{kind:'Skill',damage:0,weak:1});
  const signature=guide.move('guideSignature',{kind:'Signature'});
  assert.ok(guide.play(weak));
  assert.equal(guide.target.weak,2);
  assert.ok(guide.play(signature));
  assert.equal(guide.target.hp,195);
  guide.game.endTurn(guide.run);
  assert.ok(guide.play(signature));
  assert.equal(guide.target.hp,188);
});

test('Bike, Macho Brace, Professor’s Research, Poké Flute, and Rival’s Challenge trigger at the right time', () => {
  const f=itemFixture(['bicycle','machoBrace','professorsResearch','pokeFlute','rivalsChallenge']);
  f.game.beginBattle(f.run,'wild',()=>0);
  const enemy=f.run.combat.enemies[0];
  assert.equal(f.run.combat.energy,5);
  assert.equal(f.run.combat.hand.length,8);
  assert.equal(enemy.weak,2);
  assert.equal(enemy.strength,1);
  f.setState(f.run);
  assert.match(f.html(),/Select a card to discard/);
  const discarded=f.run.combat.hand[0];
  assert.equal(f.game.play(f.run,0),false);
  f.game.endTurn(f.run);
  assert.equal(f.run.combat.turn,1);
  f.click('play:0');
  assert.equal(f.run.combat.hand.length,7);
  assert.deepEqual([...f.run.combat.discard],[discarded]);
  enemy.pattern=[{kind:'attack',value:8}];
  const hits=[];
  f.game.endTurn(f.run,hit=>hits.push(hit.damage));
  assert.equal(hits[0],8);
  assert.equal(enemy.strength,0);
  assert.equal(f.run.combat.energy,4);
  assert.equal(f.run.combat.hand.length,5);
  const even=itemFixture(['bicycle'],undefined,'growlithe',1);
  assert.equal(even.run.combat.energy,4);
  assert.equal(even.run.combat.hand.length,5);
});

test('Premier Ball Case adds 15 percentage points and saves only the first failed ball across reload', () => {
  const {game,run,target,play}=itemFixture(['premierBallCase']);
  Object.assign(target,{id:'slugma',capturable:true,hp:20,maxHp:42});
  run.deck.push('pokeBall');
  const prior=run.deck.filter(id=>id==='pokeBall').length;
  assert.equal(game.captureChance(target,run),.65);
  assert.ok(play('pokeBall',undefined,()=>.8));
  assert.equal(run.deck.filter(id=>id==='pokeBall').length,prior);
  assert.equal(game.captureChance(target,run),.5);
  const copy=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  copy.combat.hand=['pokeBall'];
  assert.ok(game.play(copy,0,undefined,undefined,0,()=>.8));
  assert.equal(copy.deck.filter(id=>id==='pokeBall').length,prior-1);
});

test('Scramble Switch and Trainer’s Whistle track actors and respect their separate limits', () => {
  const {game,run,target,play,move}=itemFixture(['scrambleSwitch','trainersWhistle']);
  run.party.push(game.makeMon('piplup'));
  Object.assign(run.party[1],{strength:0,dodge:0,reduction:0,weak:0,burn:0});
  const first=move('switchFirst',{owner:'growlithe'}),second=move('switchSecond',{owner:'piplup'});
  assert.ok(play(first,0));
  assert.ok(play(second,1));
  assert.ok(play(first,0));
  assert.equal(run.combat.energy,4);
  target.hp=1;
  assert.ok(play(first,0));
  assert.equal(run.combat.energy,5);
  assert.equal(run.phase,'reward');
});

test('wild victories recover 10% of each survivor’s max HP once and report the actual healing', () => {
  const {game,html,setState}=loadGame();
  const run=game.start('piplup');
  run.node='wild';
  run.party.push(game.makeMon('growlithe'),game.makeMon('joltik'));
  game.beginBattle(run,'wild',()=>0);
  const [piplup,growlithe,joltik]=run.party;
  const enemy=run.combat.enemies[0];
  piplup.hp=20;
  growlithe.hp=growlithe.maxHp-1;
  joltik.hp=0;
  run.combat.hand=['piplupWaterGun','piplupWaterGun'];
  assert.ok(game.play(run,0,0));
  assert.equal(run.phase,'combat');
  assert.equal(piplup.hp,20);
  enemy.hp=1;
  assert.ok(game.play(run,0,0));
  assert.equal(run.phase,'reward');
  assert.equal(piplup.hp,26);
  assert.equal(growlithe.hp,growlithe.maxHp);
  assert.equal(joltik.hp,0);
  assert.ok(!run.party.includes(joltik));
  assert.equal(run.log.filter(message=>message==='Piplup restores 6 HP after the battle.').length,1);
  const reloaded=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  setState(reloaded);
  assert.match(html(),/Recovered HP · Piplup \+6 HP · Growlithe \+1 HP/);
  game.chooseReward(reloaded);
  assert.equal(reloaded.phase,'map');
  assert.equal(reloaded.party[0].hp,26);
});

test('wild and elite victories both round up floor recovery', () => {
  const {game}=loadGame();
  for(const node of ['wild','elite']){
    const run=game.start('growlithe');
    run.floor=node==='wild'?0:3;
    run.node=node;
    game.beginBattle(run,node,()=>0);
    const actor=run.party[0];
    actor.hp=20;
    run.combat.enemies[0].hp=1;
    run.combat.hand=['pokeBall','ember'];
    if(node==='wild'){
      assert.ok(game.play(run,0,0,undefined,0,()=>0));
      assert.equal(run.phase,'reward');
      assert.equal(run.combat.captures.length,0);
      assert.equal(run.party.length,2);
    }else{
      run.combat.attackedBy=[0];
      assert.ok(game.play(run,1,0));
      assert.equal(run.phase,'relic');
    }
    assert.equal(actor.hp,27);
  }
});

test('mystery events show team HP and non-combat floors heal once after resolving the choice',()=>{
  const {game,html,setState,click}=loadGame('#/run');
  const run=game.start('piplup');
  run.party[0].hp=20;
  run.phase='event';
  run.eventId=game.encounterEvents.findIndex((_,index)=>game.encounterScene({...run,eventId:index}).choices.some(([id])=>id==='heal'));
  assert.ok(run.eventId>=0);
  setState(run);
  assert.match(html(),/Current team[\s\S]*Piplup[\s\S]*20 → 32\/60 HP/);
  assert.match(html(),/recover 10% of max HP after this Marker/);
  click('event:leave');
  assert.equal(run.party[0].hp,26);
  assert.equal(run.floor,1);
  assert.match(html(),/Recovered HP · Piplup \+6 HP/);
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  setState(saved);
  assert.equal(saved.party[0].hp,26);
  saved.phase='mart';
  setState(saved);
  click('mart-leave');
  assert.equal(saved.party[0].hp,32);
  saved.phase='rest';
  game.rest(saved,'heal');
  assert.equal(saved.party[0].hp,59);
});

test('victory items honor survivor and Alpha conditions, and Lucky Egg HP persists through evolution', () => {
  const f=itemFixture(['dowsingMachine','luckyEgg','pokeRadar','rivalsChallenge']);
  f.run.node='elite';
  f.target.hp=1;
  assert.ok(f.play('ember'));
  assert.equal(f.run.gold,40+20+15+15);
  assert.ok(f.run.reward.slice(0,2).every(id=>f.cards[id].draftPts===2));
  assert.equal(f.actor.maxHp,70);
  assert.equal(f.actor.luckyEggHp,2);
  const saved=f.game.upgradeSave(JSON.parse(JSON.stringify(f.run)));
  saved.phase='evolution';
  assert.ok(f.game.evolvePartyMember(saved,saved.party[0].uid));
  assert.equal(saved.party[0].maxHp,100);
  const lost=itemFixture(['dowsingMachine','luckyEgg']);
  const fallen=lost.game.makeMon('piplup');
  fallen.hp=0;
  lost.run.party.push(fallen);
  lost.run.luckyEggBonus=20;
  lost.target.hp=1;
  assert.ok(lost.play('ember'));
  assert.equal(lost.run.gold,25);
  assert.equal(lost.actor.maxHp,68);
});

test('Vs. Seeker refreshes shop or victory choices once per run while retaining sold stock and reward rules', () => {
  const shop=itemFixture(['vsSeeker']);
  shop.run.phase='mart';
  shop.run.martSold=['potion','fireStone'];
  shop.run.martStones=['fireStone','waterStone'];
  shop.run.martRelics=['leftovers','wideLens'];
  shop.setState(shop.run);
  assert.match(shop.html(),/Vs\. Seeker · Refresh shop/);
  assert.ok(shop.game.rerollOffers(shop.run,()=>0));
  assert.ok(shop.run.martRelics.every(id=>!['leftovers','wideLens'].includes(id)));
  assert.ok(shop.run.martStones.every(id=>!['fireStone','waterStone'].includes(id)));
  assert.deepEqual(shop.run.martSold,['potion','fireStone']);
  assert.equal(shop.game.rerollOffers(shop.game.upgradeSave(JSON.parse(JSON.stringify(shop.run)))),false);
  const reward=itemFixture(['vsSeeker']);
  reward.target.hp=1;
  assert.ok(reward.play('ember'));
  const old=[...reward.run.reward];
  const gold=reward.run.gold;
  assert.ok(reward.game.rerollOffers(reward.run,()=>0));
  assert.ok(reward.run.reward.slice(0,2).every(id=>!old.includes(id)));
  assert.equal(reward.run.reward.at(-1),'pokeBall');
  assert.equal(reward.run.gold,gold);
});

test('Sitrus Berry heals only a surviving holder once per battle and resets for the next battle', () => {
  const { game } = loadGame();
  const {run,holder}=relicBattle(game,'sitrusBerry');
  holder.hp=40;
  game.endTurn(run);
  assert.equal(holder.hp,38);
  assert.equal(holder.sitrusUsed,true);
  const activation=run.relicActivations.sitrusBerry;
  assert.ok(activation>0);
  game.endTurn(run);
  assert.equal(holder.hp,28);
  assert.equal(run.relicActivations.sitrusBerry,activation);
  game.beginBattle(run,'wild',()=>0);
  assert.equal(holder.sitrusUsed,undefined);

  const lethal=relicBattle(game,'sitrusBerry');
  lethal.holder.hp=6;
  game.endTurn(lethal.run);
  assert.equal(lethal.run.phase,'defeat');
  assert.equal(lethal.run.relicActivations?.sitrusBerry,undefined);
});

test('Expert Belt increases the opening strike only when the move matches weakness', () => {
  const { game } = loadGame();
  const {run,enemy}=relicBattle(game,'expertBelt','piplup');
  enemy.id='slugma';
  run.combat.hand=['piplupWaterGun','piplupPeck'];
  const hp=enemy.hp;
  assert.equal(game.play(run,0),true);
  assert.equal(hp-enemy.hp,17);
  const activation=run.relicActivations.expertBelt;
  assert.ok(activation>0);
  assert.equal(game.play(run,0),true);
  assert.equal(run.relicActivations.expertBelt,activation);

  const multi=relicBattle(game,'expertBelt','joltik');
  multi.enemy.id='psyduck';
  multi.run.combat.attackedBy=[0];
  multi.run.combat.hand=['lightningRod'];
  const strikes=[];
  assert.equal(game.play(multi.run,0,undefined,undefined,0,()=>0,hit=>strikes.push(hit.damage)),true);
  assert.deepEqual(strikes,[17,15]);
});

test('Town Map boosts the opening turn and Amulet Coin is included in the actual victory reward', () => {
  const { game, setState, html } = loadGame();
  const {run,enemy}=relicBattle(game,'townMap');
  run.relics.push('amuletCoin');
  assert.equal(run.combat.energy,4);
  const opening=run.relicActivations.townMap;
  assert.ok(opening>0);
  game.endTurn(run);
  assert.equal(run.combat.energy,3);
  assert.equal(run.relicActivations.townMap,opening);
  enemy.hp=1;
  run.combat.hand=['ember'];
  const previous=run.gold;
  assert.equal(game.play(run,0),true);
  assert.equal(run.phase,'reward');
  assert.equal(run.gold-previous,35);
  assert.ok(run.relicActivations.amuletCoin>0);
  setState(game.upgradeSave(JSON.parse(JSON.stringify(run))));
  assert.match(html(),/ENCOUNTER COMPLETE · \+35 GOLD/);
});

test('Varoom is selectable with its Steel matchup, starter deck, and Revavroom evolution', () => {
  const {game,pokemon,cards,html,visit,click}=loadGame('#/');
  visit('#/run/new');
  click('starter-select:varoom');
  assert.match(html(),/data-action="starter-select:varoom" aria-pressed="true"/);
  assert.match(html(),/<b>Redline<\/b>/);
  assert.match(html(),/<b>Full Throttle<\/b>/);
  assert.match(html(),/class="battle-pixel" src="assets\/varoom\.png"/);
  assert.match(html(),/class="battle-pixel" src="assets\/revavroom\.png"/);
  assert.match(html(),/official-artwork\/965\.png/);
  assert.match(html(),/official-artwork\/966\.png/);
  assert.match(html(),/<strong>Spin Out<\/strong>/);
  assert.doesNotMatch(html(),/shuffle\/icons\/varoom\.png/);
  const run=game.start('varoom');
  assert.equal(run.party[0].maxHp,70);
  assert.ok(run.deck.includes('pokeBall'));
  assert.equal(pokemon.varoom.weakness,'Fire');
  assert.equal(pokemon.varoom.resistance,'Grass');
  assert.equal(cards.varoomExhaustCloud.type,'Dark');
  assert.equal(game.start('revavroom'),undefined);
  assert.equal(game.canAddStarterCard('fullThrottle','growlithe',[]),false);
});

test('Redline refunds Energy only for actual recoil, once per turn across a reload', () => {
  const {game,run,actor,target,play,setState,html}=itemFixture([],undefined,'varoom');
  target.pattern=[{kind:'reduction',value:1}];
  assert.ok(play('varoomRevUp'));
  assert.equal(run.combat.energy,2);
  assert.equal(actor.reduction,3);
  assert.equal(actor.tempStrength,1);
  setState(run);
  assert.match(html(),/Redline · ready/);
  assert.ok(play('varoomNitroCharge'));
  assert.equal(run.combat.energy,2);
  assert.equal(actor.hp,69);
  setState(run);
  assert.match(html(),/Redline · spent/);
  const resumed=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  resumed.combat.hand=['varoomNitroCharge'];
  assert.ok(game.play(resumed,0));
  assert.equal(resumed.combat.energy,1);
  assert.equal(resumed.party[0].hp,68);
  game.endTurn(resumed);
  resumed.combat.hand=['fullThrottle'];
  assert.ok(game.play(resumed,0));
  assert.equal(resumed.combat.energy,2);
  assert.equal(resumed.party[0].hp,65);
  assert.equal(resumed.combat.redlineTurn,resumed.combat.turn);
  for(const item of ['heavyDutyBoots','clearAmulet']){
    const protectedRun=itemFixture([],item,'varoom');
    assert.ok(protectedRun.play('varoomNitroCharge'));
    assert.equal(protectedRun.actor.hp,70,item);
    assert.equal(protectedRun.run.combat.energy,2,item);
    assert.equal(protectedRun.run.combat.redlineTurn,undefined,item);
  }
});

test('selected recoil cards show the Energy refund, or the item that prevents it', () => {
  for(const [item,expected] of [
    [undefined,/1 HP recoil · Redline \+1 Energy/],
    ['heavyDutyBoots',/0 recoil · blocked by Heavy-Duty Boots · no Redline refund/],
    ['clearAmulet',/0 recoil · blocked by Clear Amulet · no Redline refund/]
  ]){
    const {run,setState,click,html}=itemFixture([],item,'varoom');
    run.combat.hand=['varoomNitroCharge'];
    setState(run);
    click('play:0');
    assert.match(html(),expected);
  }
});

test('Piplup applying Weak shares the Defiant Pride draw limit with the party receiving Weak', () => {
  const {game,run,actor,target,play}=itemFixture([],undefined,'piplup');
  target.pattern=[{kind:'weak',value:1}];
  assert.ok(play('bubbleBeam'));
  assert.equal(target.weak,2);
  assert.equal(run.combat.defiantPrideTurn,1);
  assert.ok(play('piplupIcyWind'));
  game.endTurn(run);
  assert.equal(actor.weak,1);
  assert.equal(run.log.filter(line=>line.includes('Defiant Pride')).length,1);
  assert.ok(play('piplupIcyWind'));
  assert.equal(run.combat.defiantPrideTurn,2);
  assert.equal(run.log.filter(line=>line.includes('Defiant Pride')).length,2);
  const incoming=itemFixture([],undefined,'piplup');
  incoming.target.pattern=[{kind:'weak',value:1}];
  incoming.game.endTurn(incoming.run);
  assert.equal(incoming.run.combat.defiantPrideTurn,1);
});

test('ordinary card rewards include a payoff or setup for the current deck', () => {
  const {game,run,target,play,cards}=itemFixture([],undefined,'varoom');
  run.party.push(game.makeMon('klink'));
  run.deck=['varoomGearGrind','pokeBall'];
  target.hp=1;
  assert.ok(play('varoomGearGrind'));
  assert.equal(run.phase,'reward');
  assert.equal(cards[run.reward[0]].name,'Gear Up');
  assert.equal(run.reward[2],'pokeBall');
  assert.equal(new Set(run.reward).size,3);
});

test('normal captures add the full recruit kit before rolling synergy rewards', () => {
  const {game,pokemon,run,target,play,html,setState}=itemFixture();
  const existing=['growlitheTackle','growlitheTackle','flameWheel','pokeBall'];
  run.deck=[...existing];
  run.combat.captures=[game.makeMon('klink')];
  target.hp=1;
  assert.ok(play('growlitheTackle'));
  assert.equal(run.phase,'reward');
  assert.equal(run.party.at(-1).id,'klink');
  assert.deepEqual(Array.from(run.deck),[...existing,...pokemon.klink.deck]);
  assert.ok(run.reward.some(id=>/^klinkMove[02]\+?$/.test(id)));
  game.chooseReward(run);
  assert.equal(run.phase,'map');
  assert.ok(run.party.some(mon=>mon.id==='klink'));
  assert.deepEqual(Array.from(run.deck),[...existing,...pokemon.klink.deck]);
  assert.equal(run.recruitCut,undefined);
  setState(run);
  assert.match(html(),/Choose your path/);
  assert.doesNotMatch(html(),/Make room for your recruit/);
});

test('Mira’s Portable PC unlocks with the Deep Caverns and offers storage even with open party slots', () => {
  const {game,pokemon,html,click,setState}=loadGame('#/run');
  const run=game.start();
  run.floor=12;
  assert.equal(game.hasPortablePc(run),false);
  setState(run);
  assert.doesNotMatch(html(),/data-action="pc-open"/);
  run.node='boss';
  game.advance(run);
  setState(run);
  assert.equal(game.hasPortablePc(run),true);
  assert.equal(game.canManagePc(run),false);
  click('cinematic-skip');
  assert.match(html(),/data-action="pc-open"><b>Mira’s PC<\/b><span>0\/3/);
  run.node='wild';
  game.beginBattle(run,'wild',()=>0);
  const [target,...others]=run.combat.enemies;
  for(const enemy of others)enemy.hp=0;
  target.hp=1;
  run.combat.hand=['pokeBall'];
  assert.ok(game.play(run,0,0,undefined,0,()=>0));
  assert.equal(run.phase,'capture');
  assert.equal(run.party.length,1);
  setState(run);
  assert.match(html(),/data-action="capture-choice:party"/);
  assert.match(html(),/data-action="capture-choice:store"/);
  click('capture-choice:store');
  assert.equal(run.phase,'reward');
  const stored=run.pcReserves[0];
  assert.equal(stored.hp,Math.ceil(stored.maxHp/2));
  assert.ok(pokemon[stored.id].deck.every(id=>stored.storedCards.includes(id)&&!run.deck.includes(id)));
  assert.equal(game.deployReserve(run,0),false);
  game.chooseReward(run);
  setState(run);
  click('pc-open');
  click('pc-select:0');
  click('pc-deploy:0');
  assert.equal(run.party.at(-1).id,stored.id);
  assert.equal(run.pcReserves.length,0);
  assert.ok(pokemon[stored.id].deck.every(id=>run.deck.includes(id)));
});

test('storage damage ticks once before swaps and starts on the first completed floor of Region 3', () => {
  const {game,html,setState,click}=loadGame('#/run');
  const run=game.start();
  const reserve=game.makeMon('camerupt');
  reserve.hp=31;
  reserve.storedCards=[...reserve.deck];
  run.pcReserves=[reserve];
  run.floor=25;
  run.node='boss';
  run.phase='reward';
  game.advance(run);
  assert.equal(reserve.hp,31);
  assert.equal(run.floor,26);
  setState(run);
  click('cinematic-skip');
  click('pc-open');
  assert.match(html(),/Storage fault/);
  assert.match(html(),/26 HP after this Marker/);
  assert.equal(reserve.hp,31);
  click('close');
  run.node='wild';
  game.beginBattle(run,'wild',()=>0);
  const newcomer=game.makeMon('ponyta');
  run.combat.captures=[newcomer];
  for(const [i,enemy] of run.combat.enemies.entries())enemy.hp=i===0?1:0;
  run.combat.hand=['flameWheel'];
  assert.ok(game.play(run,0,0,undefined,0,()=>0));
  assert.equal(run.phase,'capture');
  assert.equal(reserve.hp,26);
  const reloaded=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.ok(game.resolveCapture(reloaded,'store'));
  assert.equal(reloaded.pcReserves[1].hp,Math.ceil(newcomer.maxHp/2));
  game.chooseReward(reloaded);
  assert.equal(reloaded.pcReserves[0].hp,26);
  assert.equal(reloaded.pcReserves[1].hp,Math.ceil(newcomer.maxHp/2));
  reloaded.phase='rest';
  game.rest(reloaded,'train');
  assert.equal(reloaded.pcReserves[0].hp,21);
  assert.equal(reloaded.pcReserves[1].hp,Math.ceil(newcomer.maxHp/2)-3);
  reloaded.pcReserves[0].hp=2;
  game.recoverAfterFloor(reloaded);
  game.recoverAfterFloor(reloaded);
  assert.equal(reloaded.pcReserves[0].hp,1);
});

test('PC swaps retain earned and evolved cards, legacy Alpha cards, HP and held items across saves', () => {
  const {game,pokemon}=loadGame();
  const run=game.start();
  run.floor=27;
  const active=game.makeMon('starly');
  const alternate=game.makeMon('rattata');
  active.alpha=true;
  active.alphaMultiplier=1.3;
  active.maxHp=Math.ceil(active.maxHp*active.alphaMultiplier);
  active.hp=17;
  const evolvedHp=active.hp+Math.ceil(pokemon.staravia.hp*active.alphaMultiplier)-active.maxHp;
  active.heldRelic='magnet';
  run.relics.push('magnet');
  alternate.storedCards=[...alternate.deck];
  run.party.push(active);
  run.pcReserves=[alternate];
  run.deck.push(...active.deck,active.deck[0],'alphaIncolor');
  run.phase='evolution';
  assert.ok(game.evolvePartyMember(run,active.uid,'staravia'));
  run.phase='map';
  delete run.evolutionReveal;
  const learned=Array.from(run.deck.filter(id=>id.endsWith('~starly')));
  assert.ok(learned.includes(pokemon.staravia.signature+'~starly'));
  assert.ok(game.deployReserve(run,0,1));
  assert.ok(learned.every(id=>!run.deck.includes(id)));
  assert.ok(!run.deck.includes('alphaIncolor'));
  assert.equal(run.pcReserves[0].heldRelic,'magnet');
  assert.equal(run.pcReserves[0].hp,evolvedHp);
  const reopened=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.ok(game.deployReserve(reopened,0,1));
  assert.equal(reopened.party[1].id,'staravia');
  assert.equal(reopened.party[1].heldRelic,'magnet');
  for(const id of learned){
    assert.equal(reopened.deck.filter(key=>key===id).length,learned.filter(key=>key===id).length);
  }
  assert.ok(reopened.deck.includes('alphaIncolor~starly'));
  assert.ok(game.storePartyMember(reopened,1));
  assert.equal(game.storePartyMember(reopened,0),false);
  assert.ok(game.equipRelic(reopened,'magnet','growlithe'));
  assert.equal(reopened.pcReserves.at(-1).heldRelic,undefined);
  assert.equal(reopened.party[0].heldRelic,'magnet');
});

test('the Portable PC has three slots and rejects invalid storage choices without losing the catch', () => {
  const {game,enemies}=loadGame();
  const run=game.start();
  run.floor=13;
  run.party.push(game.makeMon('ponyta'),game.makeMon('mareep'));
  run.pcReserves=['shroomish','starly','abra'].map(game.makeMon);
  assert.equal(game.storePartyMember(run,0),false);
  assert.equal(game.deployReserve(run,0),false);
  const duplicate={...enemies.starly,id:'starly',hp:1,maxHp:40};
  assert.match(game.captureProblem(run,duplicate),/already in the Portable PC/);
  run.phase='capture';
  run.combat={captures:[game.makeMon('whismur')]};
  assert.equal(game.resolveCapture(run,'store'),false);
  assert.equal(game.resolveCapture(run,'party'),false);
  assert.equal(game.resolveCapture(run,'reserve-3'),false);
  assert.equal(run.combat.captures.length,1);
  assert.ok(game.resolveCapture(run,'reserve-1'));
  assert.equal(run.pcReserves.length,3);
  assert.equal(run.pcReserves[1].id,'whismur');
  run.pcReserves.pop();
  run.phase='capture';
  run.combat={captures:[game.makeMon('abra')]};
  const outgoing=run.party[1];
  run.deck.push(...outgoing.deck);
  assert.ok(game.resolveCapture(run,1));
  assert.equal(run.party[1].id,'abra');
  assert.equal(run.pcReserves[2],outgoing);
  assert.ok(outgoing.storedCards.every(id=>!run.deck.includes(id)));
  const coop={...run,coop:{size:2}};
  assert.equal(game.hasPortablePc(coop),false);
});

test('Caverns opens with pairs, then marks an easier route beside larger wild packs', () => {
  const {game,html,setState}=loadGame('#/run');
  for(const [floor,indices,sizes] of [[14,[0,1],[2,2]],[16,[0,1],[2,2]],[17,[0,1],[2,3]],[18,[0,1],[2,3]],[19,[0,1],[3,3]]]){
    indices.forEach((index,slot)=>{
      const run=game.start();
      run.floor=floor-1;
      run.route[run.floor].forEach(node=>{node.type='wild';});
      setState(run);
      assert.match(html(),new RegExp('Marker '+floor+': Wild encounter · '+sizes[slot]+' opponents'));
      game.chooseNode(run,index,()=>.8);
      assert.equal(run.combat.enemies.length,sizes[slot]);
    });
  }
});

test('the act map previews the scheduled boss and older battles keep their opponent on resume', () => {
  const {game,enemies,html,setState,click}=loadGame('#/run');
  const run=game.start();
  const itinerary=Array.from(game.actList(run),act=>game.plannedBoss(run,act));
  assert.ok(itinerary.every((id,index)=>game.actList(run)[index].bosses.includes(id)));
  setState(run);
  assert.ok(html().includes('Marker 13 boss · '+enemies[itinerary[0]].name));
  assert.ok(html().includes('Weak to '+enemies[itinerary[0]].weakness));
  click('act-preview:3');
  assert.ok(html().includes('Marker 50 boss · '+enemies[itinerary[3]].name));
  const restored=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.deepEqual(Array.from(game.actList(restored),act=>game.plannedBoss(restored,act)),itinerary);
  restored.floor=12;
  game.chooseNode(restored,0,()=>.97);
  assert.equal(restored.combat.enemies[0].id,itinerary[0]);
  delete restored.route[12][0].bossId;
  delete restored.route[25][0].bossId;
  game.upgradeSave(restored);
  assert.equal(game.plannedBoss(restored),itinerary[0]);
  assert.equal(restored.combat.enemies[0].id,itinerary[0]);
  assert.ok(game.plannedBoss(restored,game.actList(restored)[1]));
});

test('the Poké Mart sells one card removal per visit and saves the purchase', () => {
  const {game,html,click,setState}=loadGame('#/run');
  const run=game.start();
  Object.assign(run,{phase:'mart',floor:4,gold:80,deck:['flameWheel','growlitheTackle','growlitheTackle']});
  setState(run);
  assert.equal(game.removeMartCard(run,0),false);
  click('mart-section:remove');
  assert.match(html(),/Remove one card for 50 gold/);
  assert.doesNotMatch(html(),/data-action="mart-remove:0"/);
  click('mart-remove:1');
  assert.equal(run.gold,30);
  assert.deepEqual(Array.from(run.deck),['flameWheel','growlitheTackle']);
  assert.match(html(),/Card removed. This service is available once per visit/);
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  saved.gold=80;
  assert.equal(game.removeMartCard(saved,1),false);
  click('mart-leave');
  assert.equal(run.martCardRemoved,undefined);
  assert.equal(run.phase,'map');
});

test('saved runs waiting on the former recruit cut continue without changing their deck', () => {
  const {game}=loadGame();
  const run=game.start('growlithe');
  run.party.push(game.makeMon('klink'));
  run.deck=['growlitheTackle','growlitheTackle','flameWheel','pokeBall','klinkMove0'];
  run.recruitCut={remaining:1,original:['growlitheTackle'],recruits:[]};
  const saved=new Map([[game.SAVE_KEY,JSON.stringify(run)]]);
  const storage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)};
  const {html,click}=loadGame('#/run',{storage});
  assert.match(html(),/Choose your path/);
  assert.doesNotMatch(html(),/Make room for your recruit/);
  click('node:0');
  const resumed=JSON.parse(saved.get(game.SAVE_KEY));
  assert.equal(resumed.phase,'combat');
  assert.deepEqual(resumed.deck,run.deck);
  assert.equal(resumed.recruitCut,undefined);
});

test('Moltres retaliates against only the first attacker to land a hit each turn', () => {
  const {game,run,actor,target,play,move}=itemFixture();
  const ally=game.makeMon('klink');
  run.party.push(ally);
  Object.assign(target,{id:'moltres',pattern:[{kind:'reduction',value:0}]});
  const attack=move('flameBodyTest');
  assert.ok(play(attack,0));
  assert.ok(play(attack,0));
  assert.ok(play(attack,1));
  assert.equal(actor.burn,1);
  assert.equal(ally.burn??0,0);
  game.endTurn(run);
  const existing=actor.burn;
  assert.ok(play(attack,0));
  assert.equal(actor.burn,existing+1);
});

test('late Deep Caverns wild attacks spread when three attackers can reach the most wounded ally', () => {
  const {game}=loadGame();
  const run=game.start('growlithe');
  run.party.push(game.makeMon('klink'),game.makeMon('poochyena'));
  run.party[0].hp=20;
  run.floor=19;
  run.node='wild';
  game.beginBattle(run,'wild',()=>.3);
  for(const enemy of run.combat.enemies){
    enemy.target=0;
    enemy.pattern=[{kind:'attack',value:1}];
  }
  game.endTurn(run);
  const targets=Array.from(run.combat.enemies,mon=>mon.target);
  assert.equal(targets.filter(slot=>slot===0).length,2);
  for(const [index,target] of targets.entries())assert.ok(game.inReach(run.combat.enemies,index,run.party,target));
});

test('Shelgon’s raid shell opens on two teammates’ hits or a solo multi-hit and resets each turn', () => {
  for(const solo of [false,true]){
    const {game,run,target,play,move,setState,html}=itemFixture();
    if(!solo)run.party.push(game.makeMon('klink'));
    Object.assign(target,{id:'shelgon',raidSignature:'shelgonSignature',pattern:[{kind:'reduction',value:0}]});
    const single=move('shellSingle');
    const double=move('shellDouble',{hits:2});
    assert.ok(play(single,0));
    assert.equal(target.hp,198);
    assert.equal(game.bossShellClosed(run,target),true);
    assert.ok(play(solo?double:single,solo?0:1));
    assert.equal(target.hp,solo?194:196);
    assert.equal(game.bossShellClosed(run,target),false);
    setState(run);
    assert.match(html(),/Shell open/);
    assert.ok(play(single,0));
    assert.equal(target.hp,solo?189:191);
    game.endTurn(run);
    assert.equal(game.bossShellClosed(run,target),true);
  }
});

test('every playable starter can reach its standard final evolution', () => {
  const {game,pokemon,enemies,html,click}=loadGame('#/run/new');
  const lines={
    growlithe:['arcanine'],joltik:['galvantula'],piplup:['prinplup','empoleon'],zorua:['zoroark'],
    trapinch:['vibrava','flygon'],varoom:['revavroom'],phantump:['trevenant'],ralts:['kirlia','gardevoir']
  };
  for(const [starter,evolutions] of Object.entries(lines)){
    const run=game.start(starter);
    const [mon]=run.party;
    const ability=mon.ability;
    run.phase='evolution';
    for(const [index,id] of evolutions.entries()){
      assert.equal(game.evolvedSpecies(mon),id);
      if(index===1){
        assert.equal(game.evolvePartyMember(run,mon.uid),false);
        run.floor=26;
      }
      assert.equal(game.evolvePartyMember(run,mon.uid),true);
      assert.equal(mon.id,id);
      assert.equal(mon.maxHp,pokemon[id].hp);
      assert.equal(mon.ability,ability);
      assert.ok(run.deck.includes(pokemon[id].signature+'~'+mon.uid));
    }
    assert.equal(game.evolvedSpecies(mon),undefined);
  }
  for(const id of ['ralts','kirlia','gardevoir']){
    assert.equal(enemies[id],undefined);
    assert.equal(game.captureHabitats()[id],undefined);
  }
  const deck=game.getDefaultStarterDeck('ralts');
  assert.equal(deck.length,10);
  assert.equal(game.getStarterDeckPoints(deck),12);
  click('starter-select:ralts');
  assert.match(html(),/Synchronize/);
  assert.match(html(),/Life Dew/);
});

test('Life Dew heals its caster and the ally with the lowest HP percentage', () => {
  const {game,run,actor,play}=itemFixture([],undefined,'ralts');
  actor.hp=25;
  assert.ok(play('raltsLifeDew'));
  assert.equal(actor.hp,29);
  const piplup={...game.makeMon('piplup'),hp:20};
  const arcanine={...game.makeMon('arcanine'),hp:25};
  run.party.push(piplup,arcanine);
  assert.ok(play('raltsLifeDew'));
  assert.equal(actor.hp,33);
  assert.equal(arcanine.hp,29);
  assert.equal(piplup.hp,20);
  arcanine.hp=0;
  arcanine.ko=true;
  assert.ok(play('raltsLifeDew'));
  assert.equal(arcanine.hp,0);
  assert.equal(piplup.hp,24);
});

test('Synchronize reflects one status per round, keeps reflected Weak, and honors resistance', () => {
  const {game,run,actor,target,setState,html}=itemFixture([],undefined,'ralts');
  const other={...target,name:'Second opponent',pattern:[{kind:'burn',value:2}]};
  run.combat.enemies.push(other);
  target.pattern=[{kind:'weak',value:2}];
  setState(run);
  assert.match(html(),/Synchronize · ready/);
  assert.equal(game.forecastEnemyTurn(run).enemies[0].statuses.weak,1);
  game.endTurn(run);
  assert.equal(target.weak,1);
  assert.equal(actor.weak,2);
  assert.equal(actor.burn,2);
  assert.equal(other.hp,200);
  assert.equal(run.combat.synchronizeTurn,1);
  target.pattern=[{kind:'burn',value:2}];
  other.pattern=[{kind:'reduction',value:1}];
  game.endTurn(run);
  assert.equal(target.hp,199);
  assert.equal(run.combat.synchronizeTurn,2);
  assert.match(run.log.join(' '),/Synchronize reflects 1 Burn/);
  const guarded=itemFixture([],'covertCloak','ralts');
  guarded.target.pattern=[{kind:'weak',value:2}];
  guarded.game.endTurn(guarded.run);
  assert.equal(guarded.actor.weak,0);
  assert.equal(guarded.target.weak,0);
  assert.equal(guarded.run.combat.synchronizeTurn,undefined);
});

test('Phantump is a Grass starter with a legal deck and a starter-only evolution line', () => {
  const {game,pokemon,enemies,cards,html,click}=loadGame('#/run/new');
  const deck=game.getDefaultStarterDeck('phantump');
  assert.equal(deck.length,10);
  assert.equal(game.getStarterDeckPoints(deck),12);
  assert.ok(['pokeBall','phantumpShadowClaw','phantumpForestsCurse','phantumpHornLeech'].every(id=>deck.includes(id)));
  assert.equal(cards.phantumpShadowClaw.cost,1);
  assert.equal(cards.phantumpShadowClaw.type,'Dark');
  assert.equal(cards.phantumpShadowClaw.damage,9);
  assert.equal(game.start('phantump').party[0].maxHp,66);
  assert.equal(pokemon.phantump.type,'Grass');
  assert.equal(game.evolvedSpecies({id:'phantump'}),'trevenant');
  assert.equal(game.start('trevenant'),undefined);
  for(const id of ['phantump','trevenant']){
    assert.equal(enemies[id],undefined);
    assert.equal(game.captureHabitats()[id],undefined);
  }
  click('starter-select:phantump');
  assert.match(html(),/Haunting Echo/);
  assert.match(html(),/assets\/phantump\.gif/);
  assert.match(html(),/assets\/trevenant\.gif/);
  assert.match(html(),/assets\/phantump\.gif/);
  assert.match(html(),/assets\/varoom\.png/);
});

test('Haunting Echo recovers one owned attack per turn and supports the three-card opening combo', () => {
  const {game,run,target,setState,html}=itemFixture([],undefined,'phantump');
  const c=run.combat;
  c.hand=['phantumpShadowClaw','phantumpForestsCurse'];
  c.discard=[];
  setState(run);
  assert.match(html(),/Haunting Echo · ready/);
  assert.ok(game.play(run,0));
  assert.ok(game.play(run,0));
  setState(run);
  assert.match(html(),/Haunting Echo · spent/);
  assert.equal(target.weak,2);
  assert.deepEqual(Array.from(c.hand),['phantumpShadowClaw']);
  assert.deepEqual(Array.from(c.discard),['phantumpForestsCurse']);
  assert.ok(game.play(run,0));
  assert.equal(target.hp,182);
  assert.equal(c.energy,0);
  const resumed=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  resumed.combat.energy=1;
  resumed.combat.hand=['phantumpGrowth'];
  assert.ok(game.play(resumed,0));
  assert.equal(resumed.combat.hand.length,0);
  game.endTurn(resumed);
  resumed.combat.discard=['phantumpHornLeech','phantumpForestsCurse','tackle'];
  resumed.combat.hand=['phantumpHollowGuard'];
  assert.ok(game.play(resumed,0));
  assert.deepEqual(Array.from(resumed.combat.hand),['phantumpHornLeech']);
  assert.ok(resumed.combat.discard.includes('tackle'));
});

test('Trevenant retains Haunting Echo and Phantom Grove Weakens only enemies in reach', () => {
  const {game,cards,setState,html,click}=loadGame('#/run');
  const run=game.start('phantump');
  run.phase='mart';
  run.gold=145;
  run.martStones=['leafStone'];
  setState(run);
  click('stone-buy:leafStone');
  assert.match(html(),/Phantump is evolving/);
  click('evolution-skip');
  assert.match(html(),/Phantump evolved into Trevenant!/);
  click('evolution-continue');
  const [evolved]=run.party;
  assert.equal(evolved.maxHp,94);
  assert.equal(evolved.ability,'Haunting Echo');
  assert.ok(run.deck.includes('phantumpHornLeech~phantump'));
  assert.ok(!run.deck.includes('phantumpShadowClaw'));
  const echoAttack=run.deck.find(id=>cards[id].name==='Shadow Claw');
  const signature=run.deck.find(id=>cards[id].name==='Phantom Grove');
  assert.equal(cards[echoAttack].owner,'trevenant');
  assert.equal(cards[echoAttack].ownerId,evolved.uid);
  run.party.push(game.makeMon('piplup'));
  run.floor=30;
  run.node='wild';
  game.beginBattle(run,'wild',()=>.5);
  assert.ok(game.switchAdjacent(run,0,1));
  assert.equal(run.combat.enemies.length,3);
  run.combat.hand=[signature];
  run.combat.discard=[echoAttack];
  assert.ok(game.play(run,0,1));
  assert.deepEqual(Array.from(run.combat.enemies,x=>x.weak),[2,2,0]);
  assert.deepEqual(Array.from(run.combat.hand),[echoAttack]);
  setState(run);
  assert.match(html(),/Haunting Echo · spent/);
});

test('Iron Stone reveals Revavroom and keeps its deck and Redline intact', () => {
  const {game,cards,setState,html,click}=loadGame('#/run');
  const run=game.start('varoom');
  run.phase='mart';
  run.gold=145;
  run.martStones=['ironStone'];
  setState(run);
  click('stone-buy:ironStone');
  assert.equal(run.gold,0);
  assert.match(html(),/Varoom is evolving…/);
  click('evolution-skip');
  assert.match(html(),/Varoom evolved into Revavroom!/);
  click('evolution-continue');
  assert.match(html(),/Evolution Stones/);
  const [evolved]=run.party;
  assert.equal(evolved.id,'revavroom');
  assert.equal(evolved.maxHp,94);
  assert.equal(evolved.ability,'Redline');
  assert.equal(evolved.weakness,'Fire');
  assert.equal(evolved.resistance,'Grass');
  assert.ok(run.deck.includes('varoomNitroCharge~varoom'));
  assert.ok(run.deck.includes('revavroomMove~varoom'));
  assert.ok(!run.deck.some(id=>id.startsWith('fullThrottle')));
  assert.ok(run.deck.includes('revavroomSignature~varoom'));
  game.beginBattle(run,'wild',()=>0);
  const target=run.combat.enemies[0];
  target.hp=target.maxHp=100;
  run.combat.hand=['revavroomSignature~varoom'];
  assert.ok(game.play(run,0));
  assert.equal(evolved.hp,91);
  assert.equal(run.combat.energy,2);
  assert.equal(target.weak,2);
  assert.equal(cards.revavroomSignature.damage,19);
});

test('reduced motion reveals the selected stone evolution immediately', () => {
  const {game,setState,html,click}=loadGame('#/run',{
    matchMedia:query=>({matches:query==='(prefers-reduced-motion: reduce)'})
  });
  const run=game.start('varoom');
  run.party.push(game.makeMon('aron'));
  run.phase='mart';
  run.gold=145;
  run.martStones=['ironStone'];
  setState(run);
  click('stone-buy:ironStone');
  assert.match(html(),/Choose a Steel teammate/);
  click('stone-confirm:'+run.party[1].uid);
  assert.equal(run.party[0].id,'varoom');
  assert.equal(run.party[1].id,'lairon');
  assert.match(html(),/Aron evolved into Lairon!/);
  assert.doesNotMatch(html(),/Skip animation/);
  click('evolution-continue');
  assert.match(html(),/Evolution Stones/);
});

test('Zorua is the Dark starter and the original five choices show Gen 5 sprites', () => {
  const { game, cards, html, visit, click }=loadGame('#/');
  const deck=game.getDefaultStarterDeck('zorua');
  assert.equal(deck.length,10);
  assert.equal(game.getStarterDeckPoints(deck),12);
  assert.ok(deck.includes('illusoryStrike'));
  assert.equal(game.starterCardAllowed('illusoryStrike','piplup'),false);
  assert.equal(game.starterCardAllowed('illusoryStrike','zorua'),true);
  assert.equal(cards.illusoryStrike.kind,'Signature');
  assert.equal(game.start('zoroark'),undefined);
  visit('#/run/new');
  click('starter-select:zorua');
  assert.match(html(),/data-action="starter-select:zorua" aria-pressed="true"/);
  assert.doesNotMatch(html(),/data-action="starter-select:zoroark"/);
  for(const number of [58,595,393,570,328]){
    assert.ok(html().includes('/animated/'+number+'.gif'),number);
  }
  assert.match(html(),/animated\/570\.gif/);
  assert.match(html(),/animated\/571\.gif/);
  assert.match(html(),/<b>Illusion<\/b>/);
  assert.match(html(),/<b>Illusory Strike<\/b>/);
  assert.match(html(),/<strong>Night Daze<\/strong>/);
  click('trail-step:deckbuilder');
  click('trail-step:planner');
  click('launch');
  click('cinematic-skip');
  assert.match(html(),/Mira’s gift/);
  const run=game.start('zorua');
  assert.equal(run.party[0].maxHp,56);
  assert.equal(game.typeMatchup(run.party[0],'Fight'),1.5);
  assert.equal(game.typeMatchup(run.party[0],'Psychic'),.75);
});

test('Illusion starts each battle with one Dodge and Illusory Strike replenishes it for Zorua only', () => {
  const { game }=loadGame();
  let run=game.start('zorua');
  run.node='wild';
  run.party.push(game.makeMon('piplup'));
  game.beginBattle(run,'wild',()=>0);
  let holder=run.party[0];
  assert.equal(holder.dodge,1);
  assert.equal(run.party[1].dodge,0);
  run.combat.hand=['illusoryStrike'];
  const enemy=run.combat.enemies[0];
  enemy.pattern=[{kind:'attack',value:8}];
  const hp=enemy.hp;
  assert.equal(game.play(run,0,0,1,0),true);
  assert.equal(hp-enemy.hp,11);
  assert.equal(holder.dodge,1);
  game.endTurn(run);
  assert.equal(run.combat.turn,2);
  assert.equal(holder.dodge,0);

  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  holder=run.party[0];
  run.combat.hand=['illusoryStrike'];
  assert.equal(game.play(run,0,0,1,0),true);
  assert.equal(holder.dodge,1);
  assert.equal(run.party[1].dodge,0);
  game.beginBattle(run,'wild',()=>0);
  assert.equal(holder.dodge,1);
});

test('Zorua can evolve and keep Illusion and its owned deck', () => {
  const { game, cards, setState, html, visit, click }=loadGame('#/run');
  const run=game.start('zorua');
  run.floor=4;
  run.gold=145;
  const mart=run.route[4].findIndex(node=>node.type==='mart');
  game.chooseNode(run,mart,()=>.8);
  const holder=run.party[0];
  holder.hp=40;
  assert.equal(game.buyEvolutionStone(run,'duskStone'),true);
  assert.equal(holder.id,'zoroark');
  assert.equal(holder.uid,'zorua');
  assert.equal(holder.maxHp,86);
  assert.equal(holder.hp,70);
  assert.equal(holder.ability,'Illusion');
  assert.ok(run.deck.includes('zoruaPursuit~zorua'));
  assert.ok(run.deck.includes('zoroarkMove~zorua'));
  assert.ok(run.deck.includes('zoroarkSignature~zorua'));
  assert.equal(cards.zoroarkSignature.damage,12);
  assert.equal(cards.zoroarkSignature.dodgeIfEmpty,true);
  assert.ok(!run.deck.includes('illusoryStrike'));
  assert.ok(!game.rewardPool(run).includes('nightDaze'));
  setState(run);
  visit('#/pokedex');
  click('dex-entry:zoroark');
  assert.match(html(),/Passive<\/b> Illusion/);

  game.beginBattle(run,'wild',()=>0);
  assert.equal(holder.dodge,1);
  holder.dodge=0;
  run.combat.hand=['zoroarkSignature~zorua'];
  assert.equal(game.play(run,0),true);
  assert.equal(holder.dodge,1);
});

test('existing Zoroark runs retain their original cards and Illusion', () => {
  const { game }=loadGame();
  let run=game.start('zorua');
  run.runStarter='zoroark';
  Object.assign(run.party[0],{id:'zoroark',speciesId:'zoroark',uid:'zoroark',passiveId:'zoroark',
    name:'Zoroark',number:571,hp:52,maxHp:52});
  run.deck=['nightDaze','zoroarkPursuit','pokeBall'];
  run=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  assert.ok(run.deck.includes('nightDaze'));
  game.beginBattle(run,'wild',()=>0);
  assert.equal(run.party[0].dodge,1);
  run.combat.hand=['nightDaze'];
  assert.equal(game.play(run,0),true);
});

test('Wishlist recommends starter and Incolor cards, groups Alpha cards, and previews a wished-for card', () => {
  const {click,html}=loadGame('#/run/new');
  click('starter-select:piplup');
  click('trail-step:deckbuilder');
  click('trail-step:planner');
  assert.match(html(),/data-action="wish-type:recommended" aria-pressed="true"[^>]*>Water \+ Incolor/);
  assert.match(html(),/<section class="wish-alpha" aria-label="Alpha cards">/);
  assert.doesNotMatch(html(),/<li class="wish-card-tile"[^>]*data-affinity-type="(?:Fire|Fight)"/);
  click('wish-type:Fire');
  assert.match(html(),/<li class="wish-card-tile"[^>]*data-affinity-type="Fire"/);
  assert.doesNotMatch(html(),/<li class="wish-card-tile"[^>]*data-affinity-type="Water"/);
  click('wish-type:');
  click('wish-card:potion');
  assert.match(html(),/aria-label="Card details"/);
  assert.match(html(),/wish-card-detail[\s\S]*?card-name">Potion/);
  click('plan-toggle-plannedCards:potion');
  assert.match(html(),/data-wish-slot[^>]*aria-label="Remove Potion from wishes"/);
  assert.match(html(),/data-action="plan-toggle-plannedCards:potion" aria-pressed="true"/);
  click('close');
  assert.doesNotMatch(html(),/aria-label="Card details"/);
  click('plan-toggle-plannedCards:potion');
  assert.doesNotMatch(html(),/aria-label="Remove Potion from wishes"/);
});

test('Mira’s gift shows the existing choices and grants only the confirmed item', () => {
  const {game,html,setState,click}=loadGame('#/run');
  const run=game.start('piplup');
  run.phase='relic';
  run.relicOffer={source:'Starter gift',next:'map',ids:['pokeDollRelic','premierBallCase','wideLens']};
  setState(run);
  assert.match(html(),/Mira’s gift/);
  assert.equal((html().match(/data-action="gift-select:/g)??[]).length,3);
  assert.match(html(),/disabled>Choose an item/);
  click('gift-select:pokeDollRelic');
  click('gift-select:premierBallCase');
  assert.match(html(),/data-action="take-relic:premierBallCase"[^>]*>Take Premier Ball Case/);
  assert.deepEqual(Array.from(run.relics),[]);
  click('take-relic:pokeDollRelic');
  assert.equal(run.phase,'relic');
  click('take-relic:premierBallCase');
  assert.equal(run.phase,'map');
  assert.deepEqual(Array.from(run.relics),['premierBallCase']);
  assert.match(html(),/Choose your path/);
});

test('Wishlist card faces reuse the deck layout and show the owner for same-name moves', () => {
  const {click,dispatch,html}=loadGame('#/run/plan');
  click('planner-category:plannedCards');
  click('wish-type:');
  dispatch('input',{target:{id:'capture-search',value:'Absorb'}});
  click('planner-scope:all');
  const tiles=html().match(/<li class="wish-card-tile"[\s\S]*?<\/li>/g);
  assert.equal(tiles.length,3);
  for(const owner of ['Oddish','Shroomish','Breloom']){
    const tile=tiles.find(markup=>markup.includes('<span>'+owner+'</span>'));
    assert.ok(tile,owner);
    assert.match(tile,/class="cost" aria-label="1 Energy"/);
    assert.match(tile,/class="card-art"/);
    assert.match(tile,/class="card-footer"/);
    assert.match(tile,/class="wish-heart"/);
  }
  click('trail-step:builder');
  click('starter-select:trapinch');
  assert.match(html(),/class="trail-header" data-affinity-type="Fight"/);
});

test('0.7 boss tuning gives the late legendaries more HP and attack power', () => {
  const {game,enemies}=loadGame();
  for(const id of ['cobalion','terrakion','virizion'])assert.equal(enemies[id].power,3);
  for(const id of ['dialga','palkia','giratina']){
    assert.equal(enemies[id].power,5);
    assert.ok(enemies[id].hp>=380);
  }
  const run=cavernFight(game,50,'boss',0);
  const [boss]=run.combat.enemies;
  assert.equal(boss.id,'dialga');
  assert.equal(boss.power,5);
  assert.equal(game.intent(run,boss).value,enemies.dialga.power+game.intent({...run,combat:{...run.combat,enemies:[{...boss,power:0}]}},{...boss,power:0}).value);
  assert.equal(enemies.moltres.power,undefined);
});

test('battle text matches the number of opponents', () => {
  const {game}=loadGame(), run=game.start();
  game.chooseNode(run,0,()=>0);
  assert.equal(run.combat.enemies.length,1);
  assert.match(run.log[0],/ approaches!$/);
});

test('first battle tips follow the turn, and can be hidden for good', () => {
  const saved={};
  const storage={getItem:key=>saved[key]??null,setItem:(key,value)=>{saved[key]=value;}};
  const {game,setState,html,click}=loadGame('#/run',{storage});
  const run=game.start();
  run.dex={wins:0,species:{},starterRuns:{growlithe:{runs:1,wins:0,bestFloor:1}}};
  game.chooseNode(run,0,()=>0);
  run.combat.hand=['growlitheTackle','pokeBall'];
  setState(run);
  assert.match(html(),/class="battle-tip"[\s\S]*Your first battle/);
  run.combat.enemies[0].hp=5;
  setState(run);
  assert.match(html(),/class="battle-tip"[\s\S]*Catch it[\s\S]*75% chance/);
  run.combat.hand=[];
  setState(run);
  assert.match(html(),/class="battle-tip"[\s\S]*End your turn/);
  click('battle-tips-off');
  assert.doesNotMatch(html(),/class="battle-tip"/);
  assert.equal(saved['takos-battle-tips'],'off');
  const veteran=loadGame('#/run'), later=veteran.game.start();
  later.dex={wins:0,species:{},starterRuns:{growlithe:{runs:2,wins:0,bestFloor:9}}};
  veteran.game.chooseNode(later,0,()=>0);
  veteran.setState(later);
  assert.doesNotMatch(veteran.html(),/class="battle-tip"/);
});

test('Quick start begins a run with the selected starter and protects a saved run', () => {
  const {game,setState,html,click}=loadGame('#/run/new');
  setState(game.fresh());
  assert.match(html(),/data-action="quick-start"/);
  click('starter-select:piplup');
  click('quick-start');
  assert.match(html(),/Skip cinematic/);
  click('cinematic-skip');
  assert.match(html(),/Mira’s gift/);
  const busy=loadGame('#/run/new'), run=busy.game.start('joltik');
  busy.setState(run);
  busy.click('quick-start');
  assert.match(busy.html(),/Begin a new journey\?/);
  assert.equal(run.runStarter,'joltik');
});

test('the Pokédex lists only obtainable species, plus starters and anything already recorded', () => {
  const {game,setState,html}=loadGame('#/pokedex');
  const run=game.fresh();
  setState(run);
  assert.match(html(),/0 \/ 103 unlocked/);
  for(const id of ['growlithe','ralts','gallade','garchomp'])assert.match(html(),new RegExp('dex-entry:'+id+'"'));
  for(const id of ['drowzee','hypno','klink','klang','klinklang'])assert.doesNotMatch(html(),new RegExp('dex-entry:'+id+'"'));
  run.dex={wins:0,species:{drowzee:{caught:1,defeated:0,wins:0,alphaCaught:0}},starterRuns:{piplup:{runs:1,wins:0,bestFloor:2}}};
  setState(run);
  assert.match(html(),/2 \/ 104 unlocked/);
  assert.match(html(),/dex-entry:drowzee"/);
});

test('the evolution choice previews HP and new moves without changing the run', () => {
  const {game,setState,html}=loadGame('#/run');
  const run=game.start('growlithe');
  run.phase='evolution';
  const before=JSON.stringify(run);
  setState(run);
  assert.match(html(),/Growlithe → Arcanine/);
  assert.match(html(),/Max HP 68 → 98/);
  assert.match(html(),/New signature · Flare Blitz/);
  assert.equal(run.party[0].id,'growlithe');
  assert.equal(JSON.parse(before).deck.length,run.deck.length);
});

test('every upgraded card improves its effect and says so in its text', () => {
  const {cards}=loadGame();
  let checked=0;
  for(const id of Object.keys(cards)){
    const before=cards[id],after=cards[id+'+'];
    if(!after)continue;
    checked++;
    const changed=Object.keys(after).filter(key=>after[key]!==before[key]&&!['name','text','upgraded'].includes(key));
    assert.ok(changed.length,id);
    assert.equal(after.name,before.name+'+');
    for(const key of changed){
      assert.ok(after[key]>(before[key]??0),id+' '+key);
      assert.match(after.text,new RegExp('\\b'+after[key]+'\\b'),id+' '+key);
    }
    assert.equal(cards[id+'++'],undefined);
  }
  assert.ok(checked>400);
  assert.equal(cards['potion+'],undefined);
  assert.equal(cards['pokeBall+'],undefined);
  assert.equal(cards['ember+~mon-1'].ownerId,'mon-1');
});

test('repeat rewards upgrade the owned copy and the deck keeps its size', () => {
  const {game,cards}=loadGame(), run=game.start('growlithe');
  run.phase='reward';
  run.reward=game.cardRewards(run,()=>.4);
  const offer=run.reward.find(id=>cards[id].upgraded);
  assert.ok(offer);
  const base=offer.replace('+',''),size=run.deck.length,copies=run.deck.filter(id=>id===base).length;
  game.chooseReward(run,offer);
  assert.equal(run.deck.length,size);
  assert.equal(run.deck.filter(id=>id===base).length,copies-1);
  assert.ok(run.deck.includes(offer));
});

test('evolved Pokémon are offered earlier moves and a family move they can play and keep', () => {
  const {game,cards}=loadGame(), run=game.start('growlithe');
  run.phase='evolution';
  assert.ok(game.resolveMilestoneEvolution(run,'growlithe'));
  const pool=Array.from(game.rewardPool(run));
  assert.ok(pool.includes('growlitheTackle~growlithe'));
  assert.ok(pool.includes('growlitheMastery~growlithe'));
  assert.ok(pool.length>=12);
  assert.equal(game.starterCardAllowed('growlitheMastery','growlithe'),false);
  assert.ok(!Array.from(game.rewardPool(game.start('growlithe'))).some(id=>id.includes('Mastery')));
  run.phase='reward';
  run.reward=['growlitheMastery~growlithe'];
  game.chooseReward(run,'growlitheMastery~growlithe');
  assert.ok(run.deck.includes('growlitheMastery~growlithe'));
  game.chooseNode(run,game.reachableNodes(run)[0],()=>0);
  assert.equal(game.cardActors(run,cards['growlitheMastery~growlithe']).length,1);
});

test('evolution keeps an upgraded signature upgraded', () => {
  const {game}=loadGame(), run=game.start('growlithe');
  const slot=run.deck.indexOf('flameWheel');
  assert.ok(game.upgradeDeckCard(run,slot));
  assert.equal(game.upgradeDeckCard(run,slot),false);
  run.phase='evolution';
  game.resolveMilestoneEvolution(run,'growlithe');
  assert.ok(run.deck.includes('arcanineSignature+~growlithe'));
});

test('Mart upgrades rise in price during a visit and stock rotates', () => {
  const {game,setState,html,click}=loadGame('#/run'), run=game.start('growlithe');
  run.phase='mart';
  run.gold=160;
  run.martRelics=[];run.martStones=[];
  run.martCards=['potion','pokeBall','campSupplies','superPotion','ether','direHit'];
  setState(run);
  assert.match(html(),/mart-buy:ether/);
  assert.doesNotMatch(html(),/mart-buy:smokeBall/);
  click('mart-section:upgrade');
  assert.match(html(),/Upgrade · 60 gold/);
  assert.match(html(),/Damage 5 → 8/);
  click('mart-upgrade:'+run.deck.indexOf('ember'));
  assert.equal(run.gold,100);
  assert.ok(run.deck.includes('ember+'));
  assert.match(html(),/Upgrade · 90 gold/);
  click('mart-upgrade:'+run.deck.indexOf('ember'));
  assert.equal(run.gold,10);
  assert.equal(game.buyCardUpgrade(run,run.deck.indexOf('growlitheTackle')),false);
  game.advance(run);
  assert.equal(game.upgradePrice(run),60);
  assert.equal(run.martCards,undefined);
});

test('PokéCenter training upgrades one card instead of resting', () => {
  const {game,setState,html,click}=loadGame('#/run'), run=game.start('growlithe');
  run.phase='rest';
  run.party[0].hp=20;
  setState(run);
  click('rest-train');
  assert.match(html(),/data-action="rest:upgrade-/);
  click('rest:upgrade-'+run.deck.indexOf('howl'));
  assert.ok(run.deck.includes('howl+'));
  assert.equal(run.phase,'map');
  assert.ok(run.party[0].hp<20+Math.ceil(68*.35));
});

test('the Region 2 boss now gives an evolution, a Boss relic, and a card reward', () => {
  const {game}=loadGame(), run=cavernFight(game,26,'boss',0,'growlithe');
  const [boss]=run.combat.enemies;
  boss.phaseShifted=true;boss.signaturePending=false;boss.hp=1;boss.reduction=0;
  run.combat.hand=['growlitheTackle'];
  assert.ok(game.play(run,0));
  assert.ok(game.resolveTechnique(run,false)||run.techniqueOffer);
  assert.equal(run.phase,'evolution');
  assert.ok(game.resolveMilestoneEvolution(run,run.party[0].uid));
  assert.equal(run.phase,'relic');
  game.chooseRelic(run,run.relicOffer.ids[0]);
  assert.equal(run.phase,'reward');
  game.chooseReward(run);
  assert.equal(run.cinematic.id,'ruins');
});

test('Synchronize guards Ralts once per turn when it weakens an enemy', () => {
  const {run,actor,play}=itemFixture([],undefined,'ralts');
  assert.ok(play('raltsDisarmingVoice'));
  assert.equal(actor.reduction,2);
  assert.ok(play('raltsDisarmingVoice'));
  assert.equal(actor.reduction,2);
  assert.ok(run.combat);
});

test('each Echo move is shared by several wild families and suits at least two starters or a clear partner', () => {
  const {game,cards}=loadGame();
  const echoes=Object.keys(cards).filter(id=>cards[id].echo);
  assert.equal(echoes.length,11);
  const covered={};
  for(const id of echoes){
    const move=cards[id];
    assert.ok(move.families.length>=2,id);
    for(const family of move.families)assert.equal(game.echoMove(family),id);
    for(const starter of Object.keys(move.suits))covered[starter]=(covered[starter]??0)+1;
  }
  for(const starter of ['growlithe','joltik','piplup','zorua','trapinch','varoom','phantump','ralts'])assert.ok(covered[starter]>=3,starter);
  assert.equal(game.echoMove('garchomp'),game.echoMove('gible'));
  assert.equal(game.echoMove('growlithe'),undefined);
  assert.equal(cards.echo_answeringRoar.name+'+',cards['echo_answeringRoar+'].name);
  assert.match(cards['echo_answeringRoar+'].text,/Deal 11 damage, or 16 if your starter/);
});

test('a new recruit offers its Echo move, which supports the starter', () => {
  const {game,run,target,play}=itemFixture([],undefined,'joltik');
  run.runStarter='joltik';
  run.combat.captures=[Object.assign(game.makeMon('starly'),{uid:'starly-9'})];
  target.hp=1;
  assert.ok(play('joltikSpark'));
  assert.equal(run.phase,'reward');
  assert.ok(run.reward.includes('echo_helpingHand~starly-9'));
  game.chooseReward(run,'echo_helpingHand~starly-9');
  run.node='wild';
  game.beginBattle(run,'wild',()=>0);
  run.combat.hand=['echo_helpingHand~starly-9'];
  const [joltik]=run.party;
  assert.ok(game.play(run,0));
  assert.equal(joltik.tempStrength,3);
});

test('Answering Roar hits harder after the starter attacks, and Shelter guards the party', () => {
  const damage=[];
  for(const starterFirst of [false,true]){
    const {game,run,target}=itemFixture([],undefined,'growlithe');
    run.runStarter='growlithe';
    run.party.push(Object.assign(game.makeMon('gible'),{uid:'gible-1'}),Object.assign(game.makeMon('aron'),{uid:'aron-1'}));
    run.combat.energy=5;
    target.hp=target.maxHp=400;
    if(starterFirst){run.combat.hand=['growlitheTackle'];assert.ok(game.play(run,0));}
    const before=target.hp;
    run.combat.hand=['echo_answeringRoar~gible-1'];
    assert.ok(game.play(run,0));
    damage.push(before-target.hp);
    run.combat.hand=['echo_shelter~aron-1'];
    assert.ok(game.play(run,0));
    assert.ok(run.party.every(mon=>mon.reduction===3));
  }
  assert.ok(damage[1]>damage[0]);
});

test('the planner puts Pokémon that suit the chosen starter first and explains why', () => {
  const {game,setState,html,click}=loadGame('#/run/plan');
  setState(game.fresh());
  click('planner-entry:starly');
  setState(game.fresh());
  assert.doesNotMatch(html(),/Suits Growlithe<\/h3>/);
  click('planner-entry:slugma');
  setState(game.fresh());
  assert.match(html(),/Suits Growlithe<\/h3><p>Ember Trail stacks with Growlithe’s Burn/);
  assert.match(html(),/Echo move[\s\S]*Ember Trail[\s\S]*Shared by Slugma, Ponyta, Numel/);
  const order=[...html().matchAll(/data-family="([a-z]+)"/g)].map(match=>match[1]);
  assert.ok(game.echoMove(order[0]));
  assert.ok(['slugma','ponyta','numel','houndour','poochyena','sableye','bagon','gible','deino'].includes(order[0]));
});

test('every card points to a drawing that ships with the game', () => {
  const {game,cards}=loadGame();
  for(const [id,card] of Object.entries(cards)){
    if(card.name)assert.ok(fs.existsSync(path.join(__dirname,'..','assets','moves',game.cardArt(card)+'.svg')),id);
  }
  assert.equal(game.cardArt(cards['ember+']),game.cardArt(cards.ember));
});

test('Lab signatures unlock from starter records, replace the default card, and grow on evolution', () => {
  const {game,cards,pokemon}=loadGame();
  const run=game.start('growlithe');
  assert.equal(game.chooseLabSignature(run,'growlithe','lab_guardianFlame'),false);
  run.dex={wins:0,species:{},starterRuns:{growlithe:{runs:1,wins:0,bestFloor:13}}};
  assert.deepEqual(Array.from(game.labOptions(run.dex,'growlithe'),option=>option.open),[false,false]);
  run.dex.starterRuns.growlithe.bestFloor=14;
  assert.deepEqual(Array.from(game.labOptions(run.dex,'growlithe'),option=>option.open),[true,false]);
  assert.equal(game.chooseLabSignature(run,'growlithe','lab_wildfire'),false);
  assert.equal(game.chooseLabSignature(run,'joltik','lab_guardianFlame'),false);
  assert.ok(game.chooseLabSignature(run,'growlithe','lab_guardianFlame'));
  game.applyLabSignature(run);
  assert.ok(run.deck.includes('lab_guardianFlame'));
  assert.ok(!run.deck.includes('flameWheel'));
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(run)));
  saved.phase='evolution';
  assert.ok(game.evolvePartyMember(saved,'growlithe'));
  assert.ok(saved.deck.includes('lab_guardianFlame_evolved~growlithe'));
  assert.ok(!saved.deck.some(id=>cards[id].name==='Flare Blitz'));
  assert.ok(game.chooseLabSignature(run,'growlithe',pokemon.growlithe.signature));
  assert.equal(game.labSignature(run.dex,'growlithe'),'flameWheel');
  for(const [id,card] of Object.entries(cards)){
    if(card.lab)assert.equal(game.canAddStarterCard(id,card.owner,[]),false,id);
  }
});

function labFight(starterId,cardId,extra=[]){
  const loaded=loadGame(),{game}=loaded;
  const run=game.start(starterId);
  run.party.push(game.makeMon('starly'),game.makeMon('shellos'));
  run.deck=[cardId,...extra,...run.deck];
  game.beginBattle(run,'wild',()=>0);
  const foe=run.combat.enemies[0];
  Object.assign(foe,{hp:200,maxHp:200,reduction:0,dodge:0,weak:0,burn:0,weakness:null,resistance:null});
  run.combat.hand=[cardId,...extra];
  run.combat.energy=9;
  return {...loaded,run,foe,actor:run.party[0],play:index=>game.play(run,index??0,undefined,undefined,0)};
}

test('Lab signatures resolve their effects', () => {
  let f=labFight('growlithe','lab_guardianFlame');
  assert.ok(f.play());
  assert.deepEqual(Array.from(f.run.party,mon=>mon.reduction),[2,2,2]);
  f=labFight('growlithe','lab_wildfire');
  f.foe.burn=4;
  assert.ok(f.play());
  assert.equal(f.foe.burn,8);
  f=labFight('trapinch','lab_faultLine');
  assert.ok(f.play());
  const plain=200-f.foe.hp;
  f=labFight('trapinch','lab_faultLine');
  f.foe.weak=3;
  assert.ok(f.play());
  assert.ok(200-f.foe.hp>=plain+6);
  f=labFight('varoom','lab_pitStop');
  f.actor.hp=20;
  assert.ok(f.play());
  assert.equal(f.actor.hp,26);
  f.game.endTurn(f.run);
  assert.equal(f.run.combat.energy,4);
  f=labFight('phantump','lab_nightWatch');
  f.run.party[1].hp=5;
  assert.ok(f.play());
  assert.equal(f.run.party[1].hp,9);
  assert.equal(f.foe.weak,1);
  f=labFight('phantump','lab_graveRoots');
  f.run.combat.discard=['phantumpGrowth','phantumpBranchPoke','phantumpHollowGuard','phantumpForestsCurse'];
  assert.ok(f.play());
  assert.ok(['phantumpHollowGuard','phantumpForestsCurse'].every(id=>f.run.combat.hand.includes(id)));
  assert.ok(!f.run.combat.hand.includes('phantumpGrowth'));
  f=labFight('ralts','lab_foresight');
  assert.ok(f.play());
  assert.equal(f.run.combat.hand.length,4);
  assert.equal(f.run.combat.researchDiscard,true);
  assert.ok(f.game.discardResearchCard(f.run,0));
  assert.equal(f.run.combat.hand.length,3);
  assert.match(f.run.log[0],/^Foresight discards/);
  f=labFight('zorua','lab_borrowedFace');
  f.run.combat.lastAttack={turn:1,uid:'starly',damage:10};
  assert.ok(f.play());
  const borrowed=200-f.foe.hp;
  f=labFight('zorua','lab_borrowedFace');
  f.run.combat.lastAttack={turn:1,uid:'zorua',damage:10};
  assert.ok(f.play());
  assert.ok(borrowed>200-f.foe.hp);
});

test('the gear shelf adds one unlocked item to Mira’s starting gift', () => {
  const {game,relics}=loadGame();
  const run=game.start('piplup');
  game.offerStarterGift(run,()=>0);
  assert.ok(run.relicOffer.ids.every(id=>game.relics[id].rarity==='Common'));
  const species=Object.fromEntries(Array.from({length:15},(_,i)=>['species'+i,{caught:1}]));
  run.dex={wins:0,species};
  assert.deepEqual(Array.from(game.shelfItems(run.dex)),['clearAmulet','airBalloon','amuletCoin']);
  game.offerStarterGift(run,()=>0);
  assert.equal(run.relicOffer.ids.length,3);
  assert.equal(run.relicOffer.ids.filter(id=>game.relics[id].rarity==='Uncommon').length,1);
});

test('the Lab shows progress, locks cards by milestone, and saves the chosen signature', () => {
  const store=new Map(),storage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)};
  const {game,html,click,setState,location,visit}=loadGame('#/lab',{storage});
  const run=game.fresh();
  run.dex={wins:0,species:{},starterRuns:{growlithe:{runs:2,wins:0,bestFloor:20}}};
  setState(run);
  assert.match(html(),/Guardian Flame/);
  assert.match(html(),/data-action="lab-signature:lab_guardianFlame"/);
  assert.doesNotMatch(html(),/data-action="lab-signature:lab_wildfire"/);
  assert.match(html(),/Best: Marker 20 of 50/);
  click('lab-signature:lab_guardianFlame');
  assert.match(html(),/data-action="lab-signature:lab_guardianFlame" aria-pressed="true"/);
  assert.ok([...store.values()].some(value=>value.includes('lab_guardianFlame')));
  click('lab-tab:shelf');
  assert.match(html(),/15 species/);
});

test('every page asks for the files of its own release', () => {
  const root = path.join(__dirname, '..');
  const version = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/Beta · v([\d.]+)/)[1];
  for (const page of ['index.html', 'coop.html', 'server/account.html']) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const files = [...html.matchAll(/<(?:link rel="stylesheet" href|script src)="(?!https?:)([^"]+)"/g)].map(match => match[1]);
    assert.ok(files.length, page);
    for (const file of files) assert.ok(file.endsWith('?v=' + version), page + ' loads ' + file);
    if (page !== 'server/account.html') assert.ok(html.includes('game-core.mjs?v=' + version), page + ' maps the rules file');
  }
});

test('selecting a card leaves the battle layout in place', () => {
  const root = path.join(__dirname, '..');
  const css = fs.readFileSync(path.join(root, 'assets', 'poke.css'), 'utf8');
  assert.match(css, /\.battle-dialogue\{box-sizing:border-box;[^}]*height:\d+px;min-height:0/);
  assert.match(css, /\.battle-tip\{box-sizing:border-box;[^}]*height:\d+px/);
  const tip = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/function battleTip\(forecast\)\{[\s\S]*?\r?\n\}/)[0];
  assert.doesNotMatch(tip, /tapCardIndex|pendingCast/);
});
