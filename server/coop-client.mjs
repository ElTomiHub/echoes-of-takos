import { cards, enemies, game, nodeMeta, playableStarterIds, pokemon, relics, relicPrices } from './game-core.mjs';

const account=globalThis.takosAccount;
const app=document.querySelector('#expedition');
const message=document.querySelector('#expedition-message');
const allRooms=document.querySelector('#all-rooms');
const deckKey='spire-of-tacos-named-decks';
const codeFrom=value=>value.toLowerCase().match(/\b[0-9a-f]{14}\b/)?.[0]??'';
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const button=(label,action,value='',style='',attrs='')=>
  `<button type="button" data-action="${action}" data-value="${escape(value)}" class="${style}" ${attrs}>${escape(label)}</button>`;
const statusNames={lobby:'Lobby',closed:'Closed',map:'Route',combat:'Battle',reward:'Rewards',mart:'Poké Mart',
  rest:'Research camp',event:'Supply cache',victory:'Region 1 cleared',defeat:'Expedition ended'};
let code=codeFrom(location.hash), room, rooms=[], waitingInvite=false, busy=false, polling=false, selected=null;
let lobbyStarter='', lobbyDeck='', stageKey='', noticeTimer, loadError='';
const showNotice=value=>{
  clearTimeout(noticeTimer);
  message.textContent=value;
  if(value)noticeTimer=setTimeout(()=>{message.textContent='';},5500);
};
const me=()=>room.players.find(member=>member.uid===room.uid);
const nameOf=uid=>room.players.find(member=>member.uid===uid)?.name??'Trainer';
const signedIn=()=>Boolean(account?.username());
const savedDecks=()=>{
  try{return JSON.parse(account.storage.getItem(deckKey)??'{}')??{};}catch{return {};}
};

function entrance(){
  const intro='<section class="stage hero"><h1>Co-op Expedition</h1><p>Explore The Wilds with one or two friends. Each trainer brings a starter and a deck into the same battles.</p></section>';
  if(!signedIn())return intro+`<section class="panel"><h2>Sign in to play together</h2>
    <p>Your account lets you return to the same room from another device.</p>
    <a class="button primary" href="server/account.html#coop${code?'/'+code:''}">Open account</a></section>`;
  if(waitingInvite)return intro+`<section class="panel"><h2>Join your friends</h2><p>Room code <strong>${code.toUpperCase()}</strong></p>
    ${button('Join expedition','join',code,'primary')}</section>`;
  const list=rooms.length?'<ul class="rooms">'+rooms.map(entry=>{
    const names=entry.players.join(', ');
    const label=entry.status==='lobby'?'Open lobby':['victory','defeat','closed'].includes(entry.status)?'View result':'Resume';
    const progress=Number.isInteger(entry.floor)?' · Marker '+(entry.floor+1):'';
    return `<li><span><strong>${escape(names)}</strong><br><small>${statusNames[entry.status]??'Expedition'}${progress} · ${entry.players.length}/${entry.size}</small></span>
      ${button(label,'open',entry.code)}</li>`;
  }).join('')+'</ul>':'<p class="subtle">Your expeditions will appear here.</p>';
  return intro+`<section class="stage form-grid">
    <form data-form="create"><h2>Host a private room</h2>
      <label>Trainers<select name="size"><option value="2">2 trainers</option><option value="3">3 trainers</option></select></label>
      <button class="primary">Create room</button></form>
    <form data-form="join"><h2>Join a room</h2>
      <label>Invite code or link<input name="code" required autocomplete="off" spellcheck="false" maxlength="260"></label>
      <button>Join expedition</button></form>
  </section><section class="panel"><h2>Your rooms</h2>${list}</section>`;
}

function playerList(){
  return '<ul class="players">'+room.players.map(member=>{
    const choice=member.starter?pokemon[member.starter].name:'Choosing starter';
    const current=room.party?.find(mon=>mon.uid===member.uid);
    let status='';
    if(room.status==='combat'){
      status=current?.ko?'Down':member.ready?'Ready':member.energy+' Energy';
    }else if(['map','event'].includes(room.status))status=member.vote===undefined?'Choosing':'Voted';
    else if(['reward','rest','mart'].includes(room.status))status=member.chosen?'Done':'Choosing';
    else status=member.uid===room.lead?'Middle lane':'';
    return `<li><span><strong>${escape(member.name)}${member.uid===room.uid?' (You)':''}</strong> <small>${escape(current?.name??choice)}</small></span>
      <small class="${member.ready||member.chosen?'ready':''}">${escape(status)}</small></li>`;
  }).join('')+'</ul>';
}

function lobby(){
  const selectedStarter=lobbyStarter||me().starter||'';
  const options=playableStarterIds.map(id=>{
    const taken=room.players.some(member=>member.uid!==room.uid&&member.starter===id);
    return `<option value="${id}" ${selectedStarter===id?'selected':''} ${taken?'disabled':''}>${pokemon[id].name}${taken?' · Taken':''}</option>`;
  }).join('');
  const slots=Array.isArray(savedDecks()[selectedStarter])?savedDecks()[selectedStarter]:[];
  const deckOptions=slots.map((slot,i)=>Array.isArray(slot?.deck)?
    `<option value="${i}" ${lobbyDeck===String(i)?'selected':''}>${escape(slot.name)}</option>`:'').join('');
  const leadOptions=room.players.map(member=>`<option value="${member.uid}" ${room.lead===member.uid?'selected':''}>${escape(member.name)}</option>`).join('');
  const canStart=room.players.length===room.size&&room.players.every(member=>member.starter);
  const invite=new URL('coop.html#'+code,location.href).href;
  return `<section class="stage hero"><h1>Expedition lobby</h1><p>${room.players.length} of ${room.size} trainers joined. Choose different starters before setting out.</p></section>
    <section class="panel">
      <div class="invite"><label>Invite link<input id="invite-link" readonly value="${escape(invite)}"></label>
        ${button('Copy invite','copy','', 'primary')}<strong>${code.toUpperCase()}</strong></div>
      ${playerList()}
      <div class="form-grid"><form data-form="starter">
        <label>Your starter<select name="starter" required><option value="">Choose starter</option>${options}</select></label>
        <label>Starter deck<select name="deck"><option value="">Default deck</option>${deckOptions}</select></label>
        <button class="primary">Confirm starter</button>
      </form>${room.host===room.uid?`<form data-form="lead"><label>Middle lane<select name="lead">${leadOptions}</select></label><button>Set formation</button></form>`:''}</div>
      <p class="subtle">Each starter gets 2 Energy per round. Poké Balls are replaced with starter cards.</p>
      <div class="actions">${room.host===room.uid?button('Start expedition','start','','primary',canStart?'':'disabled'):'<span>Waiting for the host to start.</span>'}
        ${button(room.host===room.uid?'Close lobby':'Leave lobby','leave')}</div>
    </section>`;
}

function recoveryNote(floor){
  const recovery=room.floorRecovery;
  return recovery?.floor===floor&&recovery.party.length
    ?'<p class="subtle">Recovered HP · '+recovery.party.map(({name,hp})=>escape(name)+' +'+hp+' HP').join(' · ')+'</p>':'';
}
function route(){
  const boss=enemies[room.bossId];
  return `<section class="stage hero"><h1>Choose your route</h1><p>Everyone votes. On a tie, the host’s vote breaks it.</p>
    ${boss?'<p><b>Marker 13 boss · '+escape(boss.name)+'</b> · Weak to '+escape(boss.weakness)+'</p>':''}
    ${recoveryNote(room.floor-1)}
    <div class="route-options">${room.routes.map(({type,index})=>button((type==='boss'&&boss?boss.name:nodeMeta[type]?.name??type)+' · Path '+(index+1),'vote',index,
      '','aria-pressed="'+(me().vote===index)+'"')).join('')}</div></section>`;
}

function liveGame(){
  const target=room.foes.findIndex(game.living);
  return {phase:'combat',floor:room.floor,party:room.party,relics:room.relics,
    combat:{...room.combat,turn:room.turn,target,enemies:room.foes,energy:me().energy}};
}

function moveForSelection(){
  if(!selected||room?.hand[selected.index]!==selected.id)return null;
  return cards[selected.id];
}

function enemyIntent(s,enemy){
  const action=game.intent(s,enemy);
  if(action.kind==='swap')return 'Swaps with '+s.combat.enemies[action.partner].name;
  const move=cards[action.move];
  const ally=game.enemyTarget(s,enemy);
  if(action.kind==='attack'&&ally){
    const splash=move?.aoe&&(enemy.legendary||move.allLanes);
    return (move?.name??'Attack')+' → '+(splash?'all allies':ally.name+' ('+game.previewAttack(ally,enemy,action.value,move,s)+' HP)');
  }
  if(action.kind==='attack')return (move?.name??'Attack')+' · Out of reach';
  return move?.name??({reduction:'Damage Reduction',buff:'Strength',dodge:'Dodge',weak:'Weak',burn:'Burn',heal:'Heal'}[action.kind]??action.kind);
}

function statusText(mon){
  return [[mon.weak,'Weak'],[mon.burn,'Burn'],[mon.dodge,'Dodge'],[mon.reduction,'Damage Reduction'],[mon.strength,'Strength']]
    .filter(([value])=>value>0).map(([value,name])=>value+' '+name).join(' · ');
}

function sprite(mon){
  const local={varoom:'varoom.png',revavroom:'revavroom.png',phantump:'phantump.gif',trevenant:'trevenant.gif'};
  const root='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
  if(local[mon.id])return 'assets/'+local[mon.id];
  return root+Number(mon.number)+'.png';
}

function unit(mon,index,team,hint,targetable,to){
  const alive=game.living(mon);
  const tag=targetable?'button':'div';
  const attrs=targetable?`type="button" data-action="${to}" data-value="${to==='enemy'?index:mon.uid}"`:'';
  const passiveTurn={phantump:'hauntingEchoTurn',ralts:'synchronizeTurn'}[mon.passiveId??mon.id];
  const passive=alive&&passiveTurn?
    '<small>'+escape(mon.ability)+' · '+(room.combat?.[passiveTurn]===room.turn?'spent':'ready')+'</small>':'';
  const image=sprite(mon);
  const fallback=image.endsWith('.gif')?'data-fallback="'+image.replace(/\.gif$/,'.png')+
    '" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;delete this.dataset.fallback}"':'';
  return `<${tag} ${attrs} data-lane="${game.lane(team,index)}" class="unit ${mon.uid===room.uid?'is-you':''} ${alive?'':'down'} ${targetable?'targetable':''}">
    <img src="${image}" width="64" height="64" alt="" ${fallback}>
    <span class="unit-info"><strong class="unit-name">${escape(mon.label??mon.name)}</strong>
    <small>${escape(hint)}</small><progress class="health" max="${mon.maxHp}" value="${mon.hp}" aria-label="${escape(mon.name)} HP"></progress>
    <small>${mon.hp}/${mon.maxHp} HP · ${escape(mon.type)}</small>${statusText(mon)?'<small>'+escape(statusText(mon))+'</small>':''}${passive}</span>
  </${tag}>`;
}

function cardFace(move,cost=move.cost){
  const owner=pokemon[move.owner];
  return `<span class="cost" aria-label="${cost} Energy">${cost}</span><span class="card-name">${escape(move.name)}</span>
    <span class="card-art"><img class="move-art" src="assets/moves/${game.cardArt(move)}.svg" alt="" decoding="async"><span class="card-kind">${escape(move.kind)}</span></span>
    <span class="card-effect">${escape(move.text)}</span><span class="card-footer"><span>${escape(owner?.name??move.type)}</span></span>`;
}
const cardClass=move=>'game-card tactile-card type-'+move.type.toLowerCase()+(['Signature','Alpha'].includes(move.kind)?' signature-card':'')+(move.upgraded?' upgraded-card':'');

function handCard(id,index,s,actor){
  const move=cards[id];
  const cost=game.cardEnergy(s,move,actor);
  const allowed=game.living(actor)&&!me().ready&&cost<=me().energy&&game.cardActors(s,move).includes(actor);
  return `<button class="${cardClass(move)}${selected?.index===index?' tap-card-selected':''}${allowed?'':' unplayable'}" type="button" data-action="select" data-value="${index}" data-type="${move.type}"
    aria-pressed="${selected?.index===index}" ${allowed?'':'disabled'}>
    ${cardFace(move,cost)}</button>`;
}

function battle(){
  const s=liveGame();
  const slot=room.party.findIndex(mon=>mon.uid===room.uid);
  const actor=room.party[slot];
  const active=game.living(actor)&&!me().ready;
  const move=active?moveForSelection():null;
  const kind=move&&game.cardTarget(move);
  const allySlots=room.party.map((mon,i)=>({mon,i})).filter(({mon,i})=>i!==slot&&game.living(mon)&&
    Math.abs(game.lane(room.party,slot)-game.lane(room.party,i))===1);
  const players=room.party.map((mon,i)=>game.living(mon)?unit(mon,i,room.party,
    nameOf(mon.uid)+(room.players.find(player=>player.uid===mon.uid).ready?' · Ready':''),
    kind==='ally','ally'):'').join('');
  const visibleFoes=room.foes.map((mon,i)=>game.living(mon)?unit(mon,i,room.foes,enemyIntent(s,mon),
    kind==='enemy'&&game.cardActors(s,move,i).includes(actor),'enemy'):'').join('');
  const targetHelp=move?(kind==='field'?'Play '+move.name+'.':'Choose '+(kind==='enemy'?'an opponent':'an ally')+' for '+move.name+'.'):
    actor.ko?'Your starter is down. It returns after a win.':me().ready?'Waiting for your teammates.':'Choose a card to play.';
  const swap=active&&room.swap?.to===room.uid
    ?`<div class="actions"><p>${escape(nameOf(room.swap.from))} wants to swap lanes.</p>
      ${button('Accept swap','answer','yes')} ${button('Decline','answer','no')}</div>`
    :active&&room.swap?.from===room.uid?'<p class="subtle">Swap request sent.</p>':
      active&&me().energy>=1?'<div class="actions">'+allySlots.filter(({mon})=>!room.players.find(player=>player.uid===mon.uid).ready)
        .map(({mon})=>button('Swap with '+mon.name+' · 1 Energy','swap',mon.uid)).join('')+'</div>':'';
  return `<section><div class="summary"><h1>${escape(nodeMeta[room.node]?.name??'Battle')}</h1><p>Turn ${room.turn}</p></div>
    <div class="arena" aria-label="Battlefield"><div class="squad" aria-label="Party">${players}</div>
      <div class="squad" aria-label="Opponents">${visibleFoes}</div></div></section>
    <section class="panel battle-actions"><div class="summary">
      <p><strong>${me().energy} Energy</strong> · ${escape(targetHelp)}</p><div class="actions">
      ${kind==='field'?button('Play '+move.name,'field','','primary'):''}
      ${move?button('Cancel selection','clear'):''}
      ${game.living(actor)?button(me().ready?'Unready':'Ready','ready','','primary'):''}
    </div></div>
    <div class="hand" aria-label="Your hand">${room.hand.map((id,i)=>handCard(id,i,s,actor)).join('')}</div>
    ${swap}<details data-preserve="log" class="log"><summary>Battle log</summary><ol>${room.log.map(line=>'<li>'+escape(line)+'</li>').join('')}</ol></details></section>`;
}

function relicCard(id,control){
  const item=relics[id];
  return `<article class="panel choice-card"><h3>${escape(item.name)}</h3><p>${escape(item.text)}</p>${control}</article>`;
}

function reward(){
  const choices=me().chosen?'<p>Card choice saved.</p>':'<div class="choices">'+room.cards.map(id=>{
    const card=cards[id];
    return `<article class="coop-card"><div class="${cardClass(card)}" data-type="${card.type}">${cardFace(card)}</div>
      ${button(card.upgraded?'Upgrade '+card.name.slice(0,-1):'Take '+card.name,'reward',id,'primary')}</article>`;
  }).join('')+'</div>'+button('Skip card','reward');
  const team=room.relicOffer?`<h2>Shared relic</h2>${room.host===room.uid?
    '<div class="choices">'+room.relicOffer.map(id=>relicCard(id,button('Take '+relics[id].name,'relic',id))).join('')+'</div>'+button('Skip relic','relic'):
    '<p>The host chooses one relic for the group.</p>'}`:'';
  return `<section class="stage"><h1>Battle won</h1>${recoveryNote(room.floor)}<p>Each trainer chooses one card for their deck.</p>${choices}${team}</section>`;
}

function camp(){
  const mon=room.party.find(mon=>mon.uid===room.uid);
  const evolution=game.evolvedSpecies(mon);
  return `<section class="stage hero"><h1>Research camp</h1><p>Restore 35% of your starter’s maximum HP.</p>
    ${me().chosen?'<p>Camp choice saved.</p>':`<div class="actions">${evolution?button('Evolve into '+pokemon[evolution].name+' and rest','camp','evolve','primary'):''}
      ${button('Rest','camp','','primary')}</div>`}</section>`;
}

function mart(){
  return `<section class="stage"><h1>Poké Mart</h1><p>Shared Gold · ${room.gold}</p>
    <div class="choices">${room.shop.map(id=>{
      const price=relicPrices[relics[id].rarity];
      return relicCard(id,button('Buy · '+price+' Gold','buy',id,'',room.gold<price||me().chosen?'disabled':''));
    }).join('')}</div>
    ${me().chosen?'<p>Ready to leave.</p>':button('Leave shop','leave-mart','','primary')}</section>`;
}

function supplies(){
  return `<section class="stage hero"><h1>Supply cache</h1>
    <h2>Current team</h2><ul class="players">${room.party.map(mon=>`<li><strong>${escape(mon.name)}</strong><span>${mon.hp}/${mon.maxHp} HP</span></li>`).join('')}</ul>
    <p>Whichever option you choose, finishing the Marker restores 10% max HP, up to full health.</p><div class="actions">
    ${button('Heal everyone by 20%','supplies','heal','','aria-pressed="'+(me().vote==='heal')+'"')}
    ${button('Take 30 shared Gold','supplies','gold','','aria-pressed="'+(me().vote==='gold')+'"')}</div></section>`;
}

function inventory(){
  if(!room.deck||room.status==='combat')return '';
  const links=room.relics?.map(id=>{
    const item=relics[id];
    const holder=room.party?.find(mon=>mon.heldRelic===id);
    return `<li><strong>${escape(item.name)}</strong>${holder?' · '+escape(holder.name):''} · ${escape(item.text)}
      ${!holder&&item.kind==='Held'&&!['victory','defeat'].includes(room.status)?button('Equip to your starter','equip',id):''}</li>`;
  }).join('')??'';
  return `<details class="panel" data-preserve="inventory"><summary>Your deck (${room.deck.length}) and expedition gear</summary>
    <ul>${room.deck.map(id=>'<li>'+escape(cards[id].name)+'</li>').join('')}</ul>${links?'<h3>Shared gear</h3><ul>'+links+'</ul>':''}</details>`;
}

function result(){
  const captions={victory:'You and your friends cleared The Wilds.',defeat:'Your party was knocked out. You can start a new expedition from your rooms.',
    closed:'The host closed this lobby.'};
  return `<section class="stage hero"><h1>${statusNames[room.status]}</h1><p>${captions[room.status]}</p>
    ${button('Return to your rooms','back','','primary')}</section>`;
}

function render(){
  const open=[...app.querySelectorAll('details[open]')].map(item=>item.dataset.preserve);
  const focused=document.activeElement?.dataset;
  const focusAction=focused?.action, focusValue=focused?.value;
  const previous=stageKey;
  stageKey=room?code+room.status+(room.floor??''):'entrance';
  allRooms.hidden=!room&&!waitingInvite;
  if(selected&&!moveForSelection())selected=null;
  if(loadError){
    app.innerHTML=`<section class="stage"><h1>Co-op Expedition</h1><p>${escape(loadError)}</p>${button('Retry','retry','','primary')}</section>`;
  }else if(!room)app.innerHTML=entrance();
  else if(room.status==='lobby')app.innerHTML=lobby();
  else{
    const views={map:route,combat:battle,reward,rest:camp,mart,event:supplies};
    const overview=Number.isInteger(room.floor)?`<div class="summary"><strong>The Wilds · Marker ${room.floor+1}/13</strong><span>${room.gold} shared Gold</span></div>`:'';
    app.innerHTML=overview+(views[room.status]??result)()+`<section class="panel"><h2>Trainers</h2>${playerList()}</section>`+inventory();
  }
  for(const item of app.querySelectorAll('details[data-preserve]'))item.open=open.includes(item.dataset.preserve);
  if(previous&&previous!==stageKey){
    const heading=app.querySelector('h1');
    heading?.setAttribute('tabindex','-1');
    heading?.focus({preventScroll:true});
  }else if(focusAction){
    [...app.querySelectorAll('[data-action]')].find(element=>element.dataset.action===focusAction&&element.dataset.value===focusValue)?.focus({preventScroll:true});
  }
}

function setCode(value){
  if(value!==code){room=null;selected=null;lobbyStarter='';lobbyDeck='';}
  code=value;
  waitingInvite=false;
  history.replaceState(null,'',location.pathname+location.search+(code?'#'+code:''));
}

async function refresh(quiet=false){
  if(!signedIn()||polling||busy)return;
  const locationCode=code;
  polling=true;
  try{
    if(code){
      const result=await account.coop('/'+code+(room?'?after='+room.revision:''));
      if(code!==locationCode||busy)return;
      if(!result.status||room&&result.revision<room.revision){
        if(loadError){loadError='';render();}
        return;
      }
      room=result;
      waitingInvite=false;
    }else{
      const result=await account.coop();
      if(code!==locationCode||busy)return;
      rooms=result.rooms;
    }
    loadError='';
    render();
  }catch(error){
    if(code!==locationCode||busy)return;
    if(error.status===404&&code){
      room=null;
      waitingInvite=true;
      loadError='';
      render();
    }else if(!quiet||!room){
      loadError=error.message;
      render();
    }else showNotice('Connection interrupted. Trying again…');
  }finally{
    polling=false;
    if(code!==locationCode&&!busy)refresh(true);
  }
}

async function command(action,values={}){
  if(busy)return;
  busy=true;
  app.setAttribute('aria-busy','true');
  let refreshAfter=false;
  try{
    const data=action==='create'?values:{action,...values,phase:room?.status,floor:room?.floor,turn:room?.turn};
    const result=await account.coop(action==='create'?'':'/'+code,data);
    if(result.left){setCode('');refreshAfter=true;}
    else{
      setCode(result.code);
      room=result;
      if(['play','ready'].includes(action))selected=null;
    }
    loadError='';
    showNotice('');
    render();
  }catch(error){
    showNotice(error.message);
    refreshAfter=Boolean(room);
  }finally{
    busy=false;
    app.removeAttribute('aria-busy');
    if(refreshAfter)refresh(true);
  }
}

async function open(value){
  setCode(value);
  loadError='';
  render();
  await refresh();
}

function join(value){
  const invite=codeFrom(value);
  if(!invite){showNotice('Enter a 14-character invite code or paste the invite link.');return;}
  setCode(invite);
  command('join');
}

app.addEventListener('submit',event=>{
  event.preventDefault();
  if(busy)return;
  const data=new FormData(event.target);
  const form=event.target.dataset.form;
  if(form==='create')command('create',{size:Number(data.get('size'))});
  if(form==='join')join(String(data.get('code')));
  if(form==='lead')command('lead',{uid:data.get('lead')});
  if(form==='starter'){
    const starter=data.get('starter'), slot=data.get('deck');
    const deck=slot!==''?savedDecks()[starter]?.[slot]?.deck:undefined;
    command('starter',{starter,deck});
  }
});

app.addEventListener('change',event=>{
  if(event.target.form?.dataset.form!=='starter')return;
  if(event.target.name==='starter'){
    lobbyStarter=event.target.value;
    lobbyDeck='';
    render();
    app.querySelector('[name="starter"]')?.focus();
  }else if(event.target.name==='deck')lobbyDeck=event.target.value;
});

app.addEventListener('click',event=>{
  const target=event.target.closest('[data-action]');
  if(!target||busy)return;
  const {action,value}=target.dataset;
  if(action==='back')return open('');
  if(action==='open')return open(value);
  if(action==='join')return join(value);
  if(action==='retry')return refresh();
  if(action==='copy'){
    const input=app.querySelector('#invite-link');
    navigator.clipboard?.writeText(input.value).then(()=>showNotice('Invite copied.'),()=>{input.select();showNotice('Copy the selected invite link.');});
    if(!navigator.clipboard)input.select();
    return;
  }
  if(action==='select'||action==='clear'){
    selected=action==='clear'||selected?.index===Number(value)?null:{index:Number(value),id:room.hand[value]};
    return render();
  }
  if(['enemy','ally','field'].includes(action)&&moveForSelection()){
    return command('play',{index:selected.index,card:selected.id,
      enemy:action==='enemy'?Number(value):undefined,ally:action==='ally'?value:undefined});
  }
  const values={vote:{node:Number(value)},ready:{ready:!me().ready},reward:{card:value||null},
    camp:{evolve:value==='evolve'},supplies:{choice:value},relic:{item:value||null},buy:{item:value},
    equip:{item:value},swap:{with:value},answer:{accept:value==='yes'}};
  return command(action==='answer'?'answer-swap':action,values[action]);
});

allRooms.addEventListener('click',()=>open(''));
window.addEventListener('online',()=>refresh(true));
await account?.initialize();
if(signedIn())await refresh();
else render();
setInterval(()=>{
  if(code&&document.visibilityState==='visible'&&!waitingInvite)refresh(true);
},1700);
