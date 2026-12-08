import { acts, enemies, game, playableStarterIds, pokemon } from './game-core.mjs';

export function previewStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value))
  };
}

function seededRandom() {
  let seed = 2027;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function addTeammate(run, id) {
  const mon = game.makeMon(id);
  run.party.push(mon);
  run.deck.push(...pokemon[id].deck);
  return mon;
}

function equipSampleItems(run) {
  run.relics = ['leftovers', 'charcoal', 'focusSash', 'pokeDollRelic', 'premierBallCase', 'wideLens', 'sootheBell', 'vsSeeker'];
  game.equipRelic(run, 'leftovers', run.party[1].uid);
}

function startEncounter(run, type, rng) {
  const row = run.route[run.floor];
  const index = Math.max(0, row.findIndex(node => node.type === type));
  row[index].type = type;
  game.chooseNode(run, index, rng);
}

function continueFromBattle(run, phase) {
  for (const enemy of run.combat.enemies) enemy.hp = 0;
  game.recoverAfterFloor(run);
  run.phase = phase;
}

const scenarios = [
  { title: 'Menus and story', scenarios: [
    { id: 'home', label: 'Main menu', page: 'home' },
    { id: 'starter', label: 'Trailhead · Starter', page: 'builder' },
    { id: 'deck', label: 'Trailhead · Deck', page: 'deckbuilder' },
    { id: 'wishlist', label: 'Trailhead · Wishlist', page: 'planner' },
    { id: 'opening', label: 'Opening cinematic' },
    { id: 'gift', label: 'Mira’s gift' },
    { id: 'caverns', label: 'Entering Deep Caverns', marker: 14 },
    { id: 'ruins', label: 'Entering Ancient Ruins', marker: 27 },
    { id: 'dex', label: 'Takodex', page: 'dex' },
    { id: 'lab', label: 'Lab', page: 'lab' },
    { id: 'achievements', label: 'Achievements', page: 'achievements' }
  ] },
  { title: 'Route and gear', scenarios: [
    { id: 'map', label: 'Route map', adjustable: true },
    { id: 'wild', label: 'Wild battle', adjustable: true },
    { id: 'capture-test', label: 'Battle with a weakened wild Pokémon', marker: 3 },
    ...acts.map((act, i) => ({ id: 'boss-' + i, label: 'Boss · ' + act.name, marker: act.last })),
    { id: 'articuno-phase-1', label: 'Articuno · Phase 1', marker: 13 },
    { id: 'articuno-phase-2', label: 'Articuno · Phase 2 and lethal forecast', marker: 13 },
    { id: 'articuno-awakening', label: 'Articuno · Trigger awakening', marker: 13,
      hint: 'Play the first attack on Articuno to cross the 50% HP mark.' },
    { id: 'rest', label: 'PokéCenter', marker: 12 },
    { id: 'mart', label: 'Poké Mart', marker: 16 },
    { id: 'bag', label: 'Bag with held and Trainer items', marker: 8 },
    { id: 'faint', label: 'Held item return on faint', marker: 8, hint: 'End the turn to see Leftovers return to the Bag.' },
    { id: 'pc', label: 'Portable PC · stable', marker: 14 },
    { id: 'pc-fault', label: 'Portable PC · HP loss', marker: 27 }
  ] },
  { title: 'Capture, evolution, and rewards', scenarios: [
    { id: 'capture-before-pc', label: 'Capture choice · full party', marker: 7 },
    { id: 'capture-after-pc', label: 'Capture choice · send to PC', marker: 15 },
    { id: 'evolution', label: 'Evolution · Kirlia branch', marker: 29 },
    { id: 'reward', label: 'Card reward', marker: 15 },
    { id: 'relic', label: 'Boss relic reward', marker: 13 },
    { id: 'technique', label: 'Legendary technique', marker: 13 },
    { id: 'victory', label: 'Victory recap', marker: 50 },
    { id: 'defeat', label: 'Defeat recap', marker: 8 }
  ] },
  ...acts.map((act, region) => ({
    title: 'Mystery Events · ' + act.name,
    collapsible: true,
    scenarios: game.encounterEvents.map((event, eventId) => ({
      id: 'event-' + region + '-' + eventId, label: event.scenes[region][0],
      marker: act.events[0], eventId
    }))
  })),
  {
    title: 'Mystery Events · Relic trades',
    collapsible: true,
    scenarios: ['gold', 'hp', 'curse'].map(cost => ({
      id: 'trade-' + cost, label: game.relicEventScene({ relicEvent: { cost } }).title,
      marker: acts[0].events[0], cost
    }))
  }
];

const byId = new Map(scenarios.flatMap(group => group.scenarios.map(scenario => [scenario.id, scenario])));
export { scenarios };

export function createPreview(id, { starter, marker } = {}) {
  const scenario = byId.get(id);
  if (!scenario) return;
  const starterId = playableStarterIds.includes(starter) ? starter : playableStarterIds[0];
  if (scenario.page) {
    const state = game.fresh();
    if (id === 'dex') state.dex = { wins: 0, species: {
      growlithe: { caught: 1 }, ralts: { caught: 1 }, starly: { defeated: 2 }
    } };
    return { state, page: scenario.page, starter: starterId, label: scenario.label };
  }

  const rng = seededRandom();
  const state = game.start(starterId);
  state.route = game.generateRoute(rng);
  const selectedMarker = Number.isInteger(marker) ? Math.min(acts.at(-1).last, Math.max(1, marker)) : 1;
  state.floor = (scenario.marker ?? selectedMarker) - 1;
  state.gold = 175;

  if (id === 'opening' || id === 'gift') {
    state.floor = 0;
    game.offerStarterGift(state, rng);
    if (id === 'opening') state.cinematic = { id: 'opening', beat: 0 };
  } else {
    const teammate = addTeammate(state, 'shellos');
    if (!['faint','capture-test','evolution'].includes(id)) addTeammate(state, id.startsWith('articuno-') ? 'ferroseed' : 'starly');
    teammate.hp = Math.ceil(teammate.maxHp * .63);
    if (id === 'bag' || id === 'faint') equipSampleItems(state);
  }

  let overlay;
  if (scenario.eventId !== undefined || scenario.cost) {
    state.relics = ['pokeDollRelic', 'premierBallCase'];
    if (scenario.eventId === 1) {
      for (const mon of state.party) mon.hp = Math.floor(mon.maxHp * .8);
    }
    startEncounter(state, 'event', rng);
    state.eventId = scenario.eventId ?? 0;
    if (scenario.cost) state.relicEvent = { cost: scenario.cost, id: scenario.cost === 'hp' ? 'assaultVest' : 'wideLens' };
    else delete state.relicEvent;
  } else if (id.startsWith('boss-') || id.startsWith('articuno-')) {
    if (id.startsWith('articuno-')) state.route[state.floor][0].bossId='articuno';
    startEncounter(state, 'boss', rng);
    if (id==='articuno-phase-2' || id==='articuno-awakening') {
      const boss=state.combat.enemies[0];
      boss.hp=Math.ceil(boss.maxHp*game.RAID_AWAKENING_PERCENT/100);
      boss.reduction=0;
      boss.target=0;
      state.party[0].hp=12;
      const attack=starterId==='growlithe'?'growlitheTackle':'tackle';
      if (!state.deck.includes(attack)) state.deck.push(attack);
      const {hand,draw}=state.combat;
      const available=hand.includes(attack)?hand:draw;
      const index=available.indexOf(attack);
      if (index>=0) available.splice(index,1);
      hand.unshift(attack);
      if (id==='articuno-phase-2') game.play(state,0,0,undefined,0);
    }
  } else if (id === 'caverns' || id === 'ruins') {
    state.cinematic = { id, beat: 0 };
  } else if (id === 'rest' || id === 'mart') {
    startEncounter(state, id, rng);
  } else if (id === 'bag') {
    overlay = 'relics';
  } else if (id === 'pc' || id === 'pc-fault') {
    const reserve = game.makeMon('mareep');
    reserve.hp = id === 'pc' ? reserve.maxHp : Math.ceil(reserve.maxHp / 2);
    reserve.storedCards = [...pokemon.mareep.deck];
    state.pcReserves = [reserve];
    overlay = 'pc';
  } else if (id === 'wild' || id === 'capture-test' || id === 'faint') {
    const region = game.currentAct(state);
    if (state.floor + 1 === region.last) state.floor--;
    if (id === 'capture-test' && !state.deck.includes('pokeBall')) state.deck.push('pokeBall');
    startEncounter(state, 'wild', rng);
    if (id === 'capture-test') {
      state.combat.enemies[0].hp = 1;
      const ballIndex = state.combat.draw.indexOf('pokeBall');
      if (!state.combat.hand.includes('pokeBall') && ballIndex >= 0) {
        state.combat.hand.push(...state.combat.draw.splice(ballIndex, 1));
      }
    }
    if (id === 'faint') {
      state.party[1].hp = 1;
      state.combat.enemies = state.combat.enemies.slice(0, 1);
      const enemy = state.combat.enemies[0];
      enemy.pattern = [{ kind: 'attack', value: 10 }];
      enemy.target = 1;
      state.combat.battleItems = { pokeDollRelic: true };
    }
  } else if (id.startsWith('capture-')) {
    startEncounter(state, 'wild', rng);
    const caught = game.makeMon('mareep');
    continueFromBattle(state, 'capture');
    state.combat.captures = [caught];
  } else if (id === 'evolution') {
    addTeammate(state, 'kirlia');
    startEncounter(state, 'elite', rng);
    continueFromBattle(state, 'evolution');
  } else if (id === 'reward' || id === 'relic' || id === 'technique') {
    startEncounter(state, id === 'reward' ? 'wild' : 'boss', rng);
    continueFromBattle(state, 'reward');
    state.reward = game.cardRewards(state, rng);
    if (id === 'relic') {
      state.phase = 'relic';
      state.relicOffer = { source: 'Boss relic', ids: ['lifeOrb', 'choiceBand', 'machoBrace'], next: 'reward' };
    }
    if (id === 'technique') state.techniqueOffer = enemies[game.plannedBoss(state)].technique;
  } else if (id === 'victory' || id === 'defeat') {
    state.phase = id;
    state.runSummary.damage = id === 'victory' ? 2475 : 240;
    state.runSummary.species = { starly: { knockouts: 2, catches: 1 } };
    if (id === 'defeat') for (const mon of state.party) { mon.hp = 0; mon.ko = true; }
  }

  return { state, page: 'run', starter: starterId, overlay, label: scenario.label, hint: scenario.hint };
}
