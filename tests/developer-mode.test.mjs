import assert from 'node:assert/strict';
import test from 'node:test';
import { createPreview, previewStorage, scenarios } from '../server/developer-mode.mjs';
import { acts, game } from '../server/game-core.mjs';

test('every Mystery Event preview opens its named scene and can advance through the game engine', () => {
  const fixtures = scenarios.filter(group => group.collapsible).flatMap(group => group.scenarios);
  assert.equal(fixtures.length, 19);
  for (const fixture of fixtures) {
    const { state } = createPreview(fixture.id, { starter: 'piplup' });
    const scene = fixture.cost ? game.relicEventScene(state) : game.encounterScene(state);
    assert.equal(state.phase, 'event', fixture.id);
    assert.equal(scene.title, fixture.label);
    assert.equal(state.floor + 1, fixture.marker);
    if (fixture.cost) assert.equal(game.resolveRelicEvent(state, true), true);
    else game.event(state, 'leave');
    assert.equal(state.phase, 'map');
    assert.equal(state.floor + 1, fixture.marker + 1);
  }
});

test('preview storage and changing scenarios use isolated copies', () => {
  const first = previewStorage(), second = previewStorage();
  first.setItem(game.SAVE_KEY, 'test data');
  first.setItem('takos-run-history-v1', 'test history');
  assert.equal(second.getItem(game.SAVE_KEY), null);
  assert.equal(second.getItem('takos-run-history-v1'), null);
  const original = createPreview('map', { starter: 'trapinch', marker: 30 }).state;
  const replay = createPreview('map', { starter: 'trapinch', marker: 30 }).state;
  assert.deepEqual(original, replay);
  original.party[0].hp = 1;
  assert.notEqual(original.party[0].hp, replay.party[0].hp);
  assert.equal(replay.floor + 1, 30);
  for (const [index, region] of acts.entries()) {
    const boss = createPreview('boss-' + index).state;
    assert.equal(boss.floor + 1, region.last);
    assert.ok(boss.combat.enemies[0].legendary);
  }
});
