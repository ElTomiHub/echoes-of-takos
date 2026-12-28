import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { makeAccountServer } from '../server/accounts.mjs';
import { applyCoopCommand, coopView, createCoopRoom } from '../server/coop-run.mjs';
import { makeCoopService, sqliteCoopStore } from '../server/coop-service.mjs';
import { cards, game } from '../server/game-core.mjs';

const users=['Mira','Sora','Kai'].map((username,i)=>({id:'account-'+i,username}));
const rng=()=>.35;

function roomWithTrainers(size,starters=['piplup','trapinch','varoom']){
  const room=createCoopRoom(users[0],size);
  const command=(seat,action,options={})=>applyCoopCommand(room,users[seat],{action,...options},rng);
  for(let i=0;i<size;i++){
    if(i)command(i,'join');
    command(i,'starter',{starter:starters[i]});
  }
  command(0,'start');
  return {room,command,s:room.run};
}

function startBattle(size,starters){
  const fixture=roomWithTrainers(size,starters);
  const {s,command}=fixture;
  const path=s.route[0].findIndex(node=>node.type==='wild');
  for(let i=0;i<size;i++)command(i,'vote',{node:path});
  return fixture;
}

test('two and three trainers get individual decks, turns and rewards with no captures',()=>{
  for(const size of [2,3]){
    const {room,s,command}=startBattle(size);
    const [piplup,trapinch]=s.party;
    const c=s.combat;
    const hands=c.trainerPiles;
    for(const mon of s.party){
      assert.equal(hands[mon.uid].energy,2);
      assert.equal(hands[mon.uid].hand.length,5);
      assert.ok(s.coop.decks[mon.uid].every(id=>!cards[id].capture));
      assert.equal(s.coop.decks[mon.uid].length,game.getDefaultStarterDeck(mon.id).length);
    }
    assert.equal(c.enemies.length,2);
    const foe=c.enemies[0];
    for(const enemy of c.enemies)enemy.pattern=[{kind:'reduction',value:0}];
    hands[piplup.uid].hand=['bubbleBeam','pokeBall'];
    hands[trapinch.uid].hand=['trapinchBite'];
    const privateView=coopView(room,users[0]);
    assert.deepEqual(privateView.hand,['bubbleBeam','pokeBall']);
    assert.ok(!privateView.players.some(player=>Object.hasOwn(player,'accountId')));
    assert.throws(()=>command(0,'play',{index:1,card:'pokeBall',enemy:0}),/available/);
    command(0,'play',{index:0,card:'bubbleBeam',enemy:0});
    assert.equal(foe.weak,2);
    assert.equal(hands[piplup.uid].energy,1);
    assert.equal(hands[piplup.uid].hand.length,2);
    assert.equal(hands[trapinch.uid].energy,2);
    command(1,'play',{index:0,card:'trapinchBite',enemy:0});
    assert.equal(hands[trapinch.uid].energy,1);
    assert.match(s.log[0],/Trapinch uses Bite/);
    command(0,'ready',{ready:true});
    assert.equal(c.turn,1);
    assert.throws(()=>command(0,'play',{index:0}),/Unready/);
    for(let i=1;i<size;i++)command(i,'ready',{ready:true});
    assert.equal(c.turn,2);
    assert.ok(s.party.every(mon=>!hands[mon.uid].ready&&hands[mon.uid].energy===2));
    trapinch.hp=0;
    trapinch.ko=true;
    for(const [i,enemy] of c.enemies.entries()){
      enemy.hp=1;
      hands[piplup.uid].hand=['piplupWaterGun'];
      command(0,'play',{index:0,card:'piplupWaterGun',enemy:i});
    }
    assert.equal(s.phase,'reward');
    assert.equal(trapinch.hp,Math.ceil(trapinch.maxHp*.1));
    assert.ok(!trapinch.ko);
    for(const [uid,offers] of Object.entries(room.offers)){
      assert.ok(s.party.some(mon=>mon.uid===uid));
      assert.equal(offers.length,2);
      assert.ok(!offers.includes('pokeBall'));
    }
    const first=room.offers[piplup.uid][0];
    command(0,'reward',{card:first});
    assert.ok(s.coop.decks[piplup.uid].includes(first));
    assert.equal(s.coop.decks[piplup.uid].length,game.getDefaultStarterDeck('piplup').length+(cards[first].upgraded?0:1));
    assert.throws(()=>command(0,'reward',{card:null}),/available/);
    assert.equal(s.phase,'reward');
    for(let i=1;i<size;i++)command(i,'reward',{card:null});
    assert.equal(s.phase,'map');
    assert.equal(s.floor,1);
  }
});

test('Ralts can start a co-op and Life Dew heals both living trainers',()=>{
  const {room,s,command}=startBattle(2,['ralts','piplup']);
  const [ralts,piplup]=s.party;
  ralts.hp=25;
  piplup.hp=22;
  const pile=s.combat.trainerPiles[ralts.uid];
  pile.hand=['raltsLifeDew'];
  command(0,'play',{index:0,card:'raltsLifeDew'});
  assert.equal(pile.energy,1);
  assert.equal(ralts.hp,29);
  assert.equal(piplup.hp,26);
  for(const foe of s.combat.enemies)foe.pattern=[{kind:'weak',value:2}];
  command(0,'ready',{ready:true});
  command(1,'ready',{ready:true});
  assert.equal(coopView(room,users[0]).combat.synchronizeTurn,1);
  assert.equal(s.combat.enemies.filter(foe=>foe.weak===1).length,1);
});

test('Phantump can start co-op and Haunting Echo returns its attack to its own hand',()=>{
  const {room,s,command}=startBattle(2,['phantump','piplup']);
  const [phantump,piplup]=s.party;
  const pile=s.combat.trainerPiles[phantump.uid];
  const other=s.combat.trainerPiles[piplup.uid];
  pile.hand=['phantumpShadowClaw','phantumpForestsCurse'];
  s.combat.enemies[0].hp=100;
  command(0,'play',{index:0,card:'phantumpShadowClaw',enemy:0});
  command(0,'play',{index:0,card:'phantumpForestsCurse',enemy:0});
  assert.deepEqual(pile.hand,['phantumpShadowClaw']);
  assert.equal(pile.energy,0);
  assert.ok(!other.hand.includes('phantumpShadowClaw'));
  assert.equal(coopView(room,users[0]).combat.hauntingEchoTurn,s.combat.turn);
});

test('lane swaps need consent and charge the trainer who requested the swap',()=>{
  const {s,command}=startBattle(2);
  const [first,second]=s.party.map(mon=>mon.uid);
  command(0,'swap',{with:second});
  assert.deepEqual(s.party.map(mon=>mon.uid),[first,second]);
  command(1,'answer-swap',{accept:true});
  assert.deepEqual(s.party.map(mon=>mon.uid),[second,first]);
  assert.equal(s.combat.trainerPiles[first].energy,1);
  assert.equal(s.combat.trainerPiles[second].energy,2);
});

test('a camp evolution updates only its trainer’s deck and leaves both trainers in the party',()=>{
  const {s,command}=roomWithTrainers(2);
  const [first,second]=s.party.map(mon=>mon.uid);
  const otherDeck=[...s.coop.decks[second]];
  s.phase='rest';
  s.party[0].hp=10;
  command(0,'camp',{evolve:true});
  assert.equal(s.party[0].name,'Prinplup');
  assert.ok(s.party[0].hp>10);
  assert.ok(s.coop.decks[first].some(id=>cards[id].bound&&cards[id].kind==='Signature'));
  assert.deepEqual(s.coop.decks[second],otherDeck);
  assert.equal(s.phase,'rest');
  command(1,'camp');
  assert.equal(s.phase,'map');
  assert.equal(s.party.length,2);
});

test('co-op teammates recover after a cache even when the team takes Gold',()=>{
  const {s,room,command}=roomWithTrainers(2);
  s.phase='event';
  s.party[0].hp=20;
  s.party[1].hp=s.party[1].maxHp-1;
  command(0,'supplies',{choice:'gold'});
  assert.equal(s.party[0].hp,20);
  command(1,'supplies',{choice:'gold'});
  assert.equal(s.gold,30);
  assert.equal(s.party[0].hp,26);
  assert.equal(s.party[1].hp,s.party[1].maxHp);
  assert.deepEqual(coopView(room,users[0]).floorRecovery.party,[{name:'Piplup',hp:6},{name:'Trapinch',hp:1}]);
});

test('Act 1 co-op ends at the bird boss and scales bosses by trainer count',()=>{
  const hitPoints=[];
  for(const size of [2,3]){
    const {s,command}=roomWithTrainers(size);
    s.floor=12;
    for(let i=0;i<size;i++)command(i,'vote',{node:0});
    const [boss]=s.combat.enemies;
    assert.ok(boss.legendary);
    hitPoints.push(boss.maxHp);
    boss.hp=1;
    s.combat.trainerPiles[s.party[0].uid].hand=['piplupWaterGun'];
    command(0,'play',{index:0,card:'piplupWaterGun',enemy:0});
    assert.equal(s.phase,'victory');
    assert.equal(s.floor,12);
    assert.equal(s.techniqueOffer,undefined);
  }
  assert.ok(hitPoints[1]>hitPoints[0]);
});

test('co-op records span older finished rooms and expose only the signed-in trainer’s results',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const store=sqliteCoopStore(db);
  const call=makeCoopService(store);
  function seed(i,size,outcome,floor,members){
    store.create({
      code:i.toString(16).padStart(14,'0'),revision:0,updated_at:new Date(Date.UTC(2026,0,i)).toISOString(),members,
      data:{size,players:members.map(accountId=>({accountId,starter:'piplup'})),run:{phase:outcome,floor}}
    });
  }
  const [a,b,c]=users.map(user=>user.id);
  for(let i=1;i<=101;i++)seed(i,2,i===1?'victory':'defeat',i===1?12:4,[a,b]);
  seed(102,3,'victory',12,[a,b,c]);
  seed(103,3,'combat',10,[a,b,c]);
  seed(104,2,'victory',12,[b,c]);
  const records=await call({method:'GET',route:'/coop/records',account:users[0]});
  assert.deepEqual(records.bySize,{
    2:{completed:101,wins:1,bestFloor:13},
    3:{completed:1,wins:1,bestFloor:13}
  });
  assert.equal(records.recent.length,12);
  assert.deepEqual(records.recent[0],{
    size:3,starter:'piplup',outcome:'victory',floor:13,date:new Date(Date.UTC(2026,0,102)).toISOString()
  });
});

test('authenticated rooms support private invites, concurrent actions and resume from a second login',async t=>{
  const origin='http://127.0.0.1';
  const server=makeAccountServer({origin,database:':memory:'});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const port=server.address().port;
  const send=(path,body,cookie)=>new Promise((resolve,reject)=>{
    const req=request({hostname:'127.0.0.1',port,path,method:body===undefined?'GET':'POST',
      headers:{Host:'127.0.0.1',Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})}},response=>{
      let raw='';
      response.setEncoding('utf8');
      response.on('data',chunk=>{raw+=chunk;});
      response.on('end',()=>resolve({status:response.statusCode,raw,cookie:response.headers['set-cookie']?.[0]?.split(';')[0]}));
    });
    req.on('error',reject);
    req.end(body===undefined?undefined:JSON.stringify(body));
  });
  const api=async(path,body,cookie)=>{
    const response=await send('/api/account'+path,body,cookie);
    return {...response,data:JSON.parse(response.raw)};
  };
  const login=username=>({username,password:'test-only-long-password-12'});
  const host=(await api('/signup',login('MiraTest'))).cookie;
  const guest=(await api('/signup',login('SoraTest'))).cookie;
  const outsider=(await api('/signup',login('KaiTest'))).cookie;
  assert.ok(host&&guest&&outsider);
  assert.equal((await send('/coop.html')).status,200);
  assert.equal((await send('/server/coop-client.mjs')).status,200);
  assert.equal((await api('/coop')).status,401);
  assert.equal((await api('/coop/records')).status,401);
  assert.deepEqual((await api('/coop/records',undefined,host)).data.recent,[]);
  const created=await api('/coop',{size:2},host);
  assert.equal(created.status,200);
  const path='/coop/'+created.data.code;
  assert.equal((await api(path,undefined,outsider)).status,404);
  assert.deepEqual((await api('/coop',undefined,outsider)).data.rooms,[]);
  const joined=await api(path,{action:'join'},guest);
  assert.equal(joined.data.players.length,2);
  assert.equal((await api(path,{action:'join'},outsider)).status,409);
  const [a,b]=await Promise.all([
    api(path,{action:'starter',phase:'lobby',starter:'piplup'},host),
    api(path,{action:'starter',phase:'lobby',starter:'trapinch'},guest)
  ]);
  assert.equal(a.status,200);
  assert.equal(b.status,200);
  const started=await api(path,{action:'start',phase:'lobby'},host);
  assert.equal(started.data.status,'map');
  assert.equal((await api(path,{action:'start',phase:'lobby'},host)).status,409);
  const otherDevice=(await api('/login',login('SoraTest'))).cookie;
  assert.ok(otherDevice);
  const resumed=await api(path,undefined,otherDevice);
  assert.equal(resumed.data.uid,joined.data.uid);
  assert.equal(resumed.data.status,'map');
  assert.deepEqual((await api(path+'?after='+resumed.data.revision,undefined,otherDevice)).data,
    {code:created.data.code,revision:resumed.data.revision});
});
