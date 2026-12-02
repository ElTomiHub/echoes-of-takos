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

function loadGame() {
  const root = { addEventListener() {}, querySelector() {}, querySelectorAll() { return []; } };
  return vm.runInNewContext(script.slice(0, closure) + '\nreturn { game, cards };\n' + script.slice(closure), {
    document: { querySelector: () => root, addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} }
  });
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
