const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const index = path.join(__dirname, '..', 'index.html');
const standalone = path.join(__dirname, '..', '..', 'outputs', 'Pokemon-Tacos.html');
const html = fs.readFileSync(fs.existsSync(index) ? index : standalone, 'utf8');
const script = html.match(/<script>([\s\S]+)<\/script>/)[1];
const closure = script.lastIndexOf('})();');

function loadGame(initialHash) {
  const handlers = {};
  const location={hash:initialHash};
  const pages={};
  const setHash=(_state,_title,hash)=>{location.hash=hash;};
  const browser=initialHash===undefined?{}:{location,history:{pushState:setHash,replaceState:setHash},addEventListener:(name,handler)=>{pages[name]=handler;}};
  const root = { addEventListener(name, handler) { handlers[name] = handler; }, querySelector() {}, querySelectorAll() { return []; } };
  const click = action => handlers.click({
    target: { closest: selector => selector === '[data-action]' ? { dataset: { action } } : null }
  });
  const result = vm.runInNewContext(script.slice(0, closure) + '\nreturn { game, cards, card, mainMenu, setState(next) { state=next; render(); } };\n' + script.slice(closure), {
    document: { querySelector: () => root, addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} },
    performance: { now: () => 1000 },
    ...browser
  });
  return { ...result, click, html: () => root.innerHTML, location, visit(hash) { location.hash=hash; pages.hashchange(); } };
}

function defeatAlpha(game, run, floor) {
  run.floor = floor - 1;
  game.chooseNode(run, 0, () => 0);
  for (const enemy of run.combat.enemies) enemy.hp = 1;
  run.combat.hand = run.combat.enemies.map(() => 'tackle');
  while (run.phase === 'combat' && run.combat.hand.length) assert.equal(game.play(run, 0), true);
}

test('Floor 6 evolution keeps the original teammate and its move cards through rewards and reload', () => {
  const { game, cards } = loadGame();
  let run = game.start('growlithe');
  const starterUid = run.party[0].uid;
  defeatAlpha(game, run, 6);
  assert.equal(run.phase, 'evolution');
  assert.equal(game.resolveMilestoneEvolution(run, starterUid), true);
  assert.equal(run.combat.partyOrder, undefined);

  // Recreate a pre-fix reward save that still has Growlithe in its combat order.
  run.combat.partyOrder = ['growlithe'];
  run = game.upgradeSave(JSON.parse(JSON.stringify(run)));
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
  defeatAlpha(game, run, 6);
  assert.equal(game.resolveMilestoneEvolution(run, run.party[0].uid), true);
  game.chooseReward(run);
  assert.equal(run.dex.starterRuns.growlithe.bestFloor, 7);
  defeatAlpha(game, run, 12);
  assert.equal(run.phase, 'victory');
  assert.equal(run.dex.starterRuns.growlithe.runs, 1);
  assert.equal(run.dex.starterRuns.growlithe.wins, 1);
  assert.equal(run.dex.starterRuns.growlithe.bestFloor, 12);
  assert.equal(run.dex.starterRuns.arcanine, undefined);
});

test('New Game opens the deck builder directly and Back returns to the lobby', () => {
  const { mainMenu, click } = loadGame();
  assert.match(mainMenu(), /data-action="builder".*New Game/);
  click('builder');
  assert.match(mainMenu(), /Build your starter deck/);
  click('home');
  assert.match(mainMenu(), /data-action="builder".*New Game/);
});

for (const [floor, type, divisor] of [[1, 'wild', 2], [6, 'trainer', 4]]) {
  test(`Floor ${floor} Poké Ball enforces the HP threshold and consumes a failed copy only`, () => {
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

test('the route screen shows the party and uses map nodes as the only route controls', () => {
  const { click, html } = loadGame();
  click('builder');
  click('launch');
  assert.match(html(), /class="layout route-screen-layout"/);
  assert.match(html(), /Choose your route/);
  assert.match(html(), /Your companions/);
  assert.match(html(), /Growlithe/);
  assert.match(html(), /68\/68 HP/);
  assert.match(html(), /aria-label="Floor 12:/);
  assert.doesNotMatch(html(), /<aside class="sidebar"|route-quick-picks/);
  const open = html().match(/<button class="ascent-node [^"]* open"[^>]*data-action="(node:\d+)"/);
  assert.ok(open);
  click(open[1]);
  assert.match(html(), /class="layout battle-layout"/);
});

test('battle log groups the current and previous turn under team passives', () => {
  const { game, setState, html } = loadGame();
  const run=game.start('growlithe');
  game.chooseNode(run,0,()=>0);
  game.endTurn(run);
  setState(run);
  const page=html();
  assert.doesNotMatch(page, /<aside class="sidebar"|Tacos Battle Colosseum|FLOOR 1 ·/);
  assert.match(page, /<h1>Wild encounter<\/h1>/);
  assert.match(page, /<h2>Battle Log<\/h2>[\s\S]*Team passives[\s\S]*Warm heart[\s\S]*data-log-turn="2" open[\s\S]*data-log-turn="1" ><summary>Turn 1/);
  assert.match(page, /class="damage">[^<]+damage/);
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

test('Potion and Poké Ball retain their artwork and share the Item seal', () => {
  const { card, cards } = loadGame();
  assert.equal(cards.pokeBall.type,'Incolor');
  assert.match(card('pokeBall'), /class="card-art"><svg class="energy-symbol poke-ball-symbol"/);
  assert.match(card('potion'), /class="card-art"><svg class="energy-symbol potion-symbol"/);
  assert.match(card('superPotion'), /class="card-art"><svg class="energy-symbol potion-symbol"/);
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

test('all three starters offer 17 cards with the same draft price spread and a full default deck', () => {
  const { game, cards } = loadGame();
  for (const id of ['growlithe','joltik','piplup']) {
    const pool=Object.keys(cards).filter(key=>game.starterCardAllowed(key,id));
    assert.equal(pool.length,17,id);
    assert.equal(pool.filter(key=>cards[key].draftPts===1).length,9,id);
    assert.equal(pool.filter(key=>cards[key].draftPts===2).length,8,id);
    const deck=game.getDefaultStarterDeck(id);
    assert.equal(deck.length,10,id);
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
  assert.match(html(),/<h1>Lab<\/h1>/);
  visit('#/achievements');
  assert.match(html(),/<h1>Achievements<\/h1>/);
  visit('#/pokedex');
  assert.match(html(),/<h1>Pokédex<\/h1>/);
  assert.doesNotMatch(html(),/class="modal-backdrop"/);
  visit('#/');
  assert.match(html(),/lobby-home/);
});

test('a dedicated run link resumes the same run after visiting Pokédex', () => {
  const { click, html, location, visit } = loadGame('#/run/new');
  assert.match(html(),/Build your starter deck/);
  click('launch');
  assert.equal(location.hash,'#/run');
  assert.match(html(),/Choose your route/);
  click('dex');
  assert.equal(location.hash,'#/pokedex');
  assert.match(html(),/<h1>Pokédex<\/h1>/);
  visit('#/run');
  assert.match(html(),/Choose your route/);
});
