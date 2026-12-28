import { acts, cards, game, playableStarterIds, pokemon, relics, relicPrices } from './game-core.mjs';
import { RequestError } from './account-validation.mjs';

const fieldRelics=['sitrusBerry','focusSash','eviolite','rockyHelmet','shellBell','expertBelt',
  'covertCloak','amuletCoin','pokeDollRelic','wideLens'];
const trainerIds=['trainer-1','trainer-2','trainer-3'];
const actFloors=acts[0].last;

function requireAction(condition,message='That action is no longer available.'){
  if(!condition)throw new RequestError(409,message);
}

function trainer(room,account){
  return room.players.find(member=>member.accountId===String(account.id));
}

function addTrainer(room,account){
  requireAction(!room.run&&!room.closed&&room.players.length<room.size,'This room is no longer accepting trainers.');
  const uid=trainerIds.find(id=>!room.players.some(member=>member.uid===id));
  room.players.push({uid,accountId:String(account.id),name:account.username});
  return uid;
}

export function createCoopRoom(account,size){
  if(![2,3].includes(size))throw new RequestError(400,'Choose a room for two or three trainers.');
  const room={size,players:[],votes:{},picks:{}};
  room.host=room.lead=addTrainer(room,account);
  return room;
}

function starterDeck(starter,deck){
  const original=deck??game.getDefaultStarterDeck(starter);
  if(!Array.isArray(original)||!original.length||original.length>game.MAX_STARTER_CARDS||
     !original.every((id,index)=>typeof id==='string'&&!game.starterCardProblem(id,starter,original.slice(0,index),true))){
    throw new RequestError(400,'Choose a valid starter deck.');
  }
  const result=original.filter(id=>!cards[id].capture);
  const replacements=[...pokemon[starter].moves,'potion','campSupplies','research'];
  while(result.length<original.length){
    const replacement=replacements.find(id=>game.canAddStarterCard(id,starter,result));
    if(!replacement)break;
    result.push(replacement);
  }
  if(!result.length)throw new RequestError(400,'Choose a starter deck with a playable card.');
  return result;
}

function beginExpedition(room,rng){
  requireAction(room.players.length===room.size&&room.players.every(member=>member.starter),
    'Every trainer must join and choose a starter first.');
  const route=game.generateRoute(rng).slice(0,actFloors);
  const order=[room.lead,...room.players.map(member=>member.uid).filter(uid=>uid!==room.lead)];
  const s=game.fresh();
  s.phase='map';
  s.route=route;
  s.dex={wins:0,species:{}};
  s.party=order.map(uid=>{
    const member=room.players.find(player=>player.uid===uid);
    return {...game.makeMon(member.starter),uid};
  });
  s.coop={size:room.size,decks:Object.fromEntries(room.players.map(member=>[member.uid,member.deck.slice()]))};
  room.run=s;
}

function nextFloor(room){
  const s=room.run;
  if(!s.combat)game.recoverAfterFloor(s);
  s.floor++;
  s.phase='map';
  delete s.combat;
  delete room.offers;
  delete room.relicOffer;
  delete room.shop;
  room.picks={};
  room.votes={};
  delete room.swap;
}

function relicChoices(s,rng){
  return game.shuffle(fieldRelics.filter(id=>!s.relics.includes(id)),rng).slice(0,3);
}

function assignRelic(s,id,uid){
  s.relics.push(id);
  const member=s.party.find(mon=>mon.uid===uid);
  if(relics[id].kind==='Held'&&!member.heldRelic)game.equipRelic(s,id,uid);
}

function beginNode(room,index,rng){
  const s=room.run;
  game.chooseNode(s,index,rng);
  room.votes={};
  if(s.phase==='mart')room.shop=relicChoices(s,rng);
}

function recordVote(room,uid,value,resolve){
  room.votes[uid]=value;
  if(room.players.some(member=>!Object.hasOwn(room.votes,member.uid)))return;
  const votes=Object.values(room.votes);
  const majority=votes.find(option=>votes.filter(vote=>vote===option).length>votes.length/2);
  resolve(majority??room.votes[room.host]);
}

function updateAfterCombat(room,rng){
  const s=room.run;
  if(s.phase==='combat')return;
  delete room.swap;
  if(s.phase!=='reward')return;
  room.offers=Object.fromEntries(s.party.map(mon=>{
    const personal={...s,party:[mon],deck:s.coop.decks[mon.uid]};
    return [mon.uid,game.cardRewards(personal,rng).filter(id=>!cards[id].capture)];
  }));
  if(['elite','doubleElite'].includes(s.node)){
    const choices=relicChoices(s,rng);
    if(choices.length)room.relicOffer=choices;
  }
}

function readyForNextFloor(room){
  if(!room.relicOffer&&room.players.every(member=>Object.hasOwn(room.picks,member.uid)))nextFloor(room);
}

function takeBattleAction(room,uid,command,rng){
  const s=room.run;
  const c=s.combat;
  const slot=s.party.findIndex(mon=>mon.uid===uid);
  const actor=s.party[slot];
  const pile=c.trainerPiles[uid];
  requireAction(game.living(actor),'Your starter is down for this battle.');
  if(command.action==='ready'){
    requireAction(typeof command.ready==='boolean');
    pile.ready=command.ready;
    if(room.swap?.from===uid||room.swap?.to===uid)delete room.swap;
    if(s.party.every(mon=>!game.living(mon)||c.trainerPiles[mon.uid].ready)){
      delete room.swap;
      game.endTurn(s);
      updateAfterCombat(room,rng);
    }
    return;
  }
  requireAction(!pile.ready,'Unready before playing a card or moving.');
  if(command.action==='play'){
    const {index,enemy}=command;
    const ally=command.ally===undefined?undefined:s.party.findIndex(mon=>mon.uid===command.ally);
    requireAction(Number.isInteger(index)&&index>=0&&index<pile.hand.length);
    requireAction(pile.hand[index]===command.card,'Your hand changed. Choose the card again.');
    const move=cards[pile.hand[index]];
    const target=game.cardTarget(move);
    requireAction(!move.capture&&(
      target==='enemy'?ally===undefined&&Number.isInteger(enemy)&&game.living(c.enemies[enemy]):
      target==='ally'?enemy===undefined&&Number.isInteger(ally)&&game.living(s.party[ally]):
      enemy===undefined&&ally===undefined));
    requireAction(game.actForTrainer(s,uid,()=>game.play(s,index,slot,ally,enemy,rng)),
      'That move needs a reachable target and enough Energy.');
    updateAfterCombat(room,rng);
    return;
  }
  if(command.action==='swap'){
    const to=s.party.findIndex(mon=>mon.uid===command.with);
    requireAction(to>=0&&game.living(s.party[to])&&Math.abs(game.lane(s.party,slot)-game.lane(s.party,to))===1&&
      !c.trainerPiles[command.with].ready&&pile.energy>=1,'Choose an adjacent teammate and keep 1 Energy to swap.');
    room.swap={from:uid,to:command.with};
    return;
  }
  if(command.action==='answer-swap'){
    requireAction(room.swap?.to===uid);
    const from=room.swap.from;
    delete room.swap;
    if(command.accept===true){
      const other=s.party.findIndex(mon=>mon.uid===from);
      requireAction(!c.trainerPiles[from].ready&&game.actForTrainer(s,from,()=>game.switchAdjacent(s,other,slot)),
        'The swap is no longer possible.');
    }
    return;
  }
  throw new RequestError(400,'Unknown battle action.');
}

export function applyCoopCommand(room,account,command,rng=Math.random){
  const member=trainer(room,account);
  if(command.action==='join'){
    if(member)return false;
    addTrainer(room,account);
    return true;
  }
  if(!member)throw new RequestError(404,'Room not found.');
  const {uid}=member;
  const host=room.host===uid;
  requireAction(!room.closed,'This room is closed.');
  const s=room.run;
  if(!s){
    if(command.action==='leave'){
      if(host)room.closed=true;
      else{
        room.players=room.players.filter(player=>player.uid!==uid);
        if(room.lead===uid)room.lead=room.host;
      }
    }else if(command.action==='starter'){
      requireAction(playableStarterIds.includes(command.starter),'Choose an available starter.');
      requireAction(!room.players.some(player=>player!==member&&player.starter===command.starter),
        'Another trainer already chose this starter.');
      member.deck=starterDeck(command.starter,command.deck);
      member.starter=command.starter;
    }else if(command.action==='lead'&&host){
      requireAction(room.players.some(player=>player.uid===command.uid));
      room.lead=command.uid;
    }else if(command.action==='start'&&host)beginExpedition(room,rng);
    else throw new RequestError(400,'Unknown lobby action.');
    return true;
  }
  if(s.phase==='combat'){takeBattleAction(room,uid,command,rng);return true;}
  if(command.action==='equip'&&['map','rest','mart','event','reward'].includes(s.phase)){
    requireAction(!s.party.some(mon=>mon.uid!==uid&&mon.heldRelic===command.item),
      'That item is held by another trainer’s Pokémon.');
    requireAction(game.equipRelic(s,command.item,uid));
    return true;
  }
  if(s.phase==='map'&&command.action==='vote'){
    requireAction(game.reachableNodes(s).includes(command.node));
    recordVote(room,uid,command.node,index=>beginNode(room,index,rng));
  }else if(s.phase==='reward'&&command.action==='reward'){
    requireAction(!Object.hasOwn(room.picks,uid)&&(command.card===null||room.offers[uid].includes(command.card)));
    if(command.card!==null)game.addRewardCard(s.coop.decks[uid],command.card);
    room.picks[uid]=true;
    readyForNextFloor(room);
  }else if(s.phase==='reward'&&command.action==='relic'&&host){
    requireAction(room.relicOffer&&(command.item===null||room.relicOffer.includes(command.item)));
    if(command.item!==null)assignRelic(s,command.item,uid);
    delete room.relicOffer;
    readyForNextFloor(room);
  }else if(s.phase==='rest'&&command.action==='camp'){
    requireAction(!Object.hasOwn(room.picks,uid));
    if(command.evolve===true){
      const oldDeck=s.deck;
      s.deck=s.coop.decks[uid];
      s.phase='evolution';
      const evolved=game.evolvePartyMember(s,uid);
      s.coop.decks[uid]=s.deck;
      s.deck=oldDeck;
      s.phase='rest';
      requireAction(evolved,'Your starter cannot evolve here.');
    }
    const mon=s.party.find(ally=>ally.uid===uid);
    mon.hp=Math.min(mon.maxHp,mon.hp+Math.ceil(mon.maxHp*.35));
    room.picks[uid]=true;
    readyForNextFloor(room);
  }else if(s.phase==='mart'&&command.action==='buy'){
    requireAction(!room.picks[uid]&&room.shop.includes(command.item));
    const price=relicPrices[relics[command.item].rarity];
    requireAction(s.gold>=price,'Your group needs more Gold.');
    s.gold-=price;
    room.shop=room.shop.filter(item=>item!==command.item);
    assignRelic(s,command.item,uid);
  }else if(s.phase==='mart'&&command.action==='leave-mart'){
    room.picks[uid]=true;
    readyForNextFloor(room);
  }else if(s.phase==='event'&&command.action==='supplies'){
    requireAction(['heal','gold'].includes(command.choice));
    recordVote(room,uid,command.choice,choice=>{
      if(choice==='gold')s.gold+=30;
      else for(const mon of s.party)mon.hp=Math.min(mon.maxHp,mon.hp+Math.ceil(mon.maxHp*.2));
      nextFloor(room);
    });
  }else throw new RequestError(400,'This choice is not available in the current room.');
  return true;
}

export function coopStatus(room){return room.closed?'closed':room.run?.phase??'lobby';}

export function coopView(room,account){
  const member=trainer(room,account);
  if(!member)throw new RequestError(404,'Room not found.');
  const {uid}=member;
  const s=room.run;
  const c=s?.combat;
  const players=room.players.map(player=>({
    uid:player.uid,name:player.name,starter:player.starter,ready:c?.trainerPiles[player.uid].ready??false,
    energy:c?.trainerPiles[player.uid].energy,vote:room.votes[player.uid],chosen:Boolean(room.picks[player.uid])
  }));
  return {
    uid,host:room.host,lead:room.lead,size:room.size,status:coopStatus(room),players,
    floor:s?.floor,gold:s?.gold,party:s?.party,foes:c?.enemies,turn:c?.turn,node:s?.node,
    hand:s?.phase==='combat'?c.trainerPiles[uid].hand:[],deck:s?.coop.decks[uid]??member.deck,
    log:s?.log.slice(0,14),relics:s?.relics,floorRecovery:s?.floorRecovery,
    bossId:s?.phase==='map'?game.plannedBoss(s):undefined,
    routes:s?.phase==='map'?game.reachableNodes(s).map(index=>({index,...s.route[s.floor][index]})):[],
    cards:room.offers?.[uid],relicOffer:room.relicOffer,shop:room.shop,swap:room.swap,
    combat:c&&{redlineTurn:c.redlineTurn,defiantPrideTurn:c.defiantPrideTurn,hauntingEchoTurn:c.hauntingEchoTurn,
      synchronizeTurn:c.synchronizeTurn,attackedBy:c.attackedBy,
      turnItems:c.turnItems,choiceLocks:c.choiceLocks,enemySwapped:c.enemySwapped}
  };
}
