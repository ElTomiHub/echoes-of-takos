const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Buffer } = require('node:buffer');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const output = path.resolve(root, 'screenshots/theme-check');
const quick = process.argv.includes('--quick');
const widths = [[1440, 900, false], [390, 844, true]];
const encoding = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
const binaries = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const browser = binaries.find(binary => binary && fs.existsSync(binary));

const coopFixtures=new Map();
const accountFixture = `window.takosAccount={initialize:async()=>{},username:()=>"Mira",storage:{getItem:()=>null},coop:async(route='')=>{const response=await fetch('/_theme-test/coop'+route);if(!response.ok){const error=new Error('Unable to load this expedition.');error.status=response.status;throw error;}return response.json();}};`;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if(url.pathname.startsWith('/_theme-test/coop')){
    const fixture=coopFixtures.get(url.pathname.split('/').at(-1));
    return fixture?res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(fixture)):
      res.writeHead(503).end();
  }
  let file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  fs.readFile(file, (error, contents) => {
    if (error) return res.writeHead(404).end();
    if (file === path.join(root, 'index.html') && fs.existsSync(path.join(root, 'trailhead-work', 'sprites'))) {
      const sprites = /https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\//g;
      contents = contents.toString('utf8').replace(sprites, '/trailhead-work/sprites/');
    }
    if(file===path.join(root,'coop.html')&&url.searchParams.has('preview')){
      const fixture=url.searchParams.get('preview')==='loading'?accountFixture.replace('initialize:async()=>{}','initialize:()=>new Promise(()=>{})'):accountFixture;
      contents=contents.toString('utf8').replace('<script src="server/account-client.js" defer></script>','<script>'+fixture+'</script>');
    }
    res.writeHead(200, { 'Content-Type': encoding[path.extname(file)] ?? 'application/octet-stream' }).end(contents);
  });
});

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let chrome, ws;
const calls = new Map();
let message = 0;
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++message;
    calls.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}
async function pageCall(fn, ...args) {
  return evaluate('(' + fn.toString() + ')(...'+JSON.stringify(args)+')');
}

async function until(expression) {
  for (let n = 0; n < 120; n++) {
    if (await evaluate(expression).catch(() => false)) return;
    await delay(50);
  }
  throw Error('Timed out: ' + expression);
}
async function navigate(url, selector) {
  await cdp('Page.navigate', { url });
  await until('Boolean(document.querySelector('+JSON.stringify(selector)+'))');
}
async function pick(id, marker) {
  await pageCall((id, marker) => {
    if (!document.querySelector('.dev-page')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { shiftKey: true, key: 'D' }));
    }
    const markerInput = document.querySelector('[data-dev-option="marker"]');
    if (marker) {
      markerInput.value = marker;
      markerInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
    document.querySelector('[data-action="dev-preview:' + id + '"]').click();
  }, id, marker);
}
const click = (action) => pageCall(action => document.querySelector('[data-action="' + action + '"]').click(), action);
const select = selector => pageCall(selector => document.querySelector(selector).click(), selector);
async function apply(theme) {
  await pageCall(theme => {
    window.dispatchEvent(new StorageEvent('storage', { key: 'takos-theme', newValue: theme }));
  }, theme);
  await until('document.documentElement.dataset.theme===' + JSON.stringify(theme));
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))');
}
async function checkControls(base) {
  await cdp('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'dark' }
  ] });
  await navigate(base + '/#/settings', '[data-theme-choice]');
  await pageCall(() => localStorage.removeItem('takos-theme'));
  await cdp('Page.reload');
  await until('Boolean(document.querySelector("[data-theme-choice]")) && document.documentElement.dataset.theme==="moon"');
  assert.equal(await evaluate('document.querySelector(\'meta[name="theme-color"]\').content.toLowerCase()'), '#0f0c26');
  await pageCall(() => {
    const select = document.querySelector('[data-theme-choice]');
    select.value = 'sun';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.equal(await evaluate('localStorage.getItem("takos-theme")'), 'sun');
  assert.equal(await evaluate('document.querySelector(\'meta[name="theme-color"]\').content.toLowerCase()'), '#1fb5b0');
  await navigate(base + '/#/','[data-theme-toggle]');
  await select('.home-tools [data-theme-toggle]');
  assert.equal(await evaluate('localStorage.getItem("takos-theme")'), 'moon');
  await cdp('Page.reload');
  await until('document.documentElement.dataset.theme==="moon" && Boolean(document.querySelector(".home-tools [data-theme-toggle]"))');
  await navigate(base + '/#/settings', '[data-theme-choice]');
  await pageCall(() => {
    const select = document.querySelector('[data-theme-choice]');
    select.value = 'auto';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await cdp('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }
  ] });
  await until('document.documentElement.dataset.theme==="sun"');
  assert.equal(await evaluate('document.querySelector("[data-theme-choice]").value'), 'auto');
  const init = await cdp('Page.addScriptToEvaluateOnNewDocument', { source:
    'Object.defineProperty(window,"localStorage",{get(){throw new DOMException("Storage unavailable","SecurityError")}});' });
  await navigate(base + '/server/account.html','[data-theme-preference="auto"]');
  assert.equal(await evaluate('document.documentElement.dataset.theme'), 'sun');
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:init.identifier});
  await navigate(base+'/?dev=1#/developer','.dev-page');
  await pick('map');
  await select('.map-tools summary');
  await select('.map-tools-menu [data-theme-toggle]');
  assert.equal(await evaluate('localStorage.getItem("takos-theme")'),'moon');
  await select('.map-tools-menu [data-theme-toggle]');
  assert.equal(await evaluate('localStorage.getItem("takos-theme")'),'sun');
}

function readLayout() {
  return {
    root: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    elements: Array.from(document.body.querySelectorAll('*')).flatMap(element => {
      if (element.closest('[data-theme-toggle]')) return [];
      const r = element.getBoundingClientRect();
      return r.width && r.height ? [[element.tagName, ...[r.x,r.y,r.width,r.height].map(v=>Math.round(v*4)/4)]] : [];
    }),
    sprites: Array.from(document.querySelectorAll('.pokemon-art,.sprite-bob img,.unit-sprite img,.item-sprite'))
      .map(img => getComputedStyle(img).filter)
  };
}

async function contrast(png) {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const pixels = document.createElement('canvas');
  const image = new Image();
  image.src = 'data:image/png;base64,' + png;
  await image.decode();
  pixels.width = image.naturalWidth;
  pixels.height = image.naturalHeight;
  const pixelCtx = pixels.getContext('2d', { willReadFrequently: true });
  pixelCtx.drawImage(image, 0, 0);
  const viewport=visualViewport;
  const bounds={ left:viewport.offsetLeft, top:viewport.offsetTop,
    right:viewport.offsetLeft+viewport.width, bottom:viewport.offsetTop+viewport.height };
  const colorCache = new Map();
  function color(value) {
    if (!colorCache.has(value)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'transparent';
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const [r,g,b,a] = ctx.getImageData(0,0,1,1).data;
      colorCache.set(value, [r,g,b,a/255]);
    }
    return colorCache.get(value);
  }
  function over(fg, bg) {
    const a = fg[3] + bg[3] * (1-fg[3]);
    return fg.slice(0,3).map((v,i)=>a?(v*fg[3]+bg[i]*bg[3]*(1-fg[3]))/a:0).concat(a);
  }
  function luminance(rgb) {
    const v=rgb.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
    return v[0]*.2126+v[1]*.7152+v[2]*.0722;
  }
  function ratio(a,b){
    const x=luminance(a),y=luminance(b);
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  }
  function audit(node, text, rect, placeholder=false) {
    if (!text.trim() || rect.width < 1 || rect.height < 1 || rect.bottom < bounds.top || rect.top >= bounds.bottom || rect.right < bounds.left || rect.left >= bounds.right) return;
    const view = getComputedStyle(node);
    const style = placeholder ? getComputedStyle(node, '::placeholder') : view;
    if (view.visibility !== 'visible' || node.closest('svg,.sr-only,template,script,style,.home-release,.mystery-avatar:has(img:not([hidden]))')) return;
    const x=Math.min(bounds.right-1,Math.max(bounds.left,rect.left+rect.width/2));
    const y=Math.min(bounds.bottom-1,Math.max(bounds.top,rect.top+rect.height/2));
    const layers=[...document.querySelectorAll('[role="tooltip"],.gear-toast')];
    for(const layer of layers){
      const box=layer.getBoundingClientRect();
      if(!layer.contains(node)&&x>box.left&&x<box.right&&y>box.top&&y<box.bottom)return;
    }
    const inTip=layers.some(el=>el.contains(node));
    for(let container=node.parentElement;container;container=container.parentElement){
      const style=getComputedStyle(container);
      if(!/(auto|scroll|hidden|clip)/.test(style.overflowX+' '+style.overflowY))continue;
      const box=container.getBoundingClientRect();
      if(x<box.left||x>=box.left+container.clientWidth||y<box.top||y>=box.top+container.clientHeight)return;
    }
    const hit=document.elementFromPoint(x,y);
    if(!inTip&&(!hit||!(node.contains(hit)||hit.contains(node))))return;
    const fontSize=parseFloat(style.fontSize);
    const large=fontSize>=24||(fontSize>=18.66&&Number(style.fontWeight)>=700);
    const threshold=large?3:4.5;
    const actualFg=color(style.color);
    let opacity=1;
    for(let el=node;el;el=el.parentElement)opacity*=Number(getComputedStyle(el).opacity);
    const inactive=Boolean(node.closest(':disabled,[aria-disabled="true"]'));
    if(opacity===0||actualFg[3]===0)return;
    // Use the CSS color for opaque fills. Sample a glyph-free screenshot where the
    // background comes from an image, gradient or other composited layer.
    let bg=[0,0,0,0], complex=false;
    for(let el=node;el&&bg[3]<.995;el=el.parentElement){
      const layer=getComputedStyle(el);
      complex ||= layer.backgroundImage!=='none'||Number(layer.opacity)!==1;
      bg=over(bg,color(layer.backgroundColor));
    }
    if(complex||bg[3]<.995){
      const px=Math.floor((x-bounds.left)*pixels.width/viewport.width);
      const py=Math.floor((y-bounds.top)*pixels.height/viewport.height);
      const pixel=Array.from(pixelCtx.getImageData(px,py,1,1).data);
      bg=pixel.slice(0,3).concat(pixel[3]/255);
    }
    const fg=over(actualFg.slice(0,3).concat(actualFg[3]*opacity),bg);
    const actual=ratio(fg,bg);
    examined++;
    if(actual>=threshold)return;
    const key=JSON.stringify([node.tagName, node.getAttribute('class'), text.trim().slice(0,75), style.color]);
    if(!failed.has(key)){
      failed.set(key,{ tag:node.tagName, class:node.getAttribute('class')??'', text:text.trim().slice(0,90),
        contrast:Number(actual.toFixed(2)), minimum:threshold, color:style.color, backdrop:bg.slice(0,3).map(Math.round), inactive });
    }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range=document.createRange(), failed=new Map();
  let text, examined=0;
  while((text=walker.nextNode())){
    if(!text.nodeValue.trim())continue;
    range.selectNodeContents(text);
    for(const rect of range.getClientRects())audit(text.parentElement,text.nodeValue,rect);
  }
  for(const input of document.querySelectorAll('input:not([type=hidden]),select,textarea')){
    const text=input.tagName==='SELECT'?input.selectedOptions[0]?.textContent:input.value||input.placeholder;
    if(text)audit(input,text,input.getBoundingClientRect(),!input.value&&input.tagName!=='SELECT');
  }
  return { examined, failures:[...failed.values()] };
}

const results = [];
async function capture(name, width, height) {
  await evaluate('document.fonts.ready.then(() => true)');
  const entry={name,size:width+'x'+height,themes:{}};
  let sun;
  for (const theme of ['sun','moon']) {
    await apply(theme);
    const rects=await pageCall(readLayout);
    if(theme==='sun')sun=rects;
    else {
      entry.layoutMatches=JSON.stringify(rects.root)===JSON.stringify(sun.root)&&
        JSON.stringify(rects.elements)===JSON.stringify(sun.elements);
      entry.spriteFiltersMatch=JSON.stringify(rects.sprites)===JSON.stringify(sun.sprites);
      if(!entry.layoutMatches)entry.layoutSample={sun:sun.root,moon:rects.root,
        firstDifference:sun.elements.findIndex((rect,i)=>JSON.stringify(rect)!==JSON.stringify(rects.elements[i])),
        differing:sun.elements.flatMap((rect,i)=>JSON.stringify(rect)===JSON.stringify(rects.elements[i])?[]:[[rect,rects.elements[i]]]).slice(0,4)};
    }
    const shot=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    const dir=path.join(output,theme,entry.size);
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(shot.data,'base64'));
        // Keep all text boxes in place while sampling their actual painted background.
    await pageCall(()=>{
      const style=document.createElement('style');
      style.id='contrast-only';
      style.textContent='body,body *{-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important}';
      document.head.append(style);
    });
    try{
      const backdrop=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      await pageCall(()=>document.querySelector('#contrast-only').remove());
      entry.themes[theme]=await pageCall(contrast,backdrop.data);
    }finally{
      await pageCall(()=>document.querySelector('#contrast-only')?.remove());
    }
  }
  results.push(entry);
}

async function seedCoop(){
  const {createCoopRoom,applyCoopCommand,coopView}=await import(pathToFileURL(path.join(root,'server/coop-run.mjs')));
  const lead={id:'theme-qa-1',username:'Mira'},guest={id:'theme-qa-2',username:'Kai'};
  const room=createCoopRoom(lead,2);
  const command=(who, action, args={})=>applyCoopCommand(room,who,{action,...args},()=>.42);
  command(guest,'join');
  command(lead,'starter',{starter:'piplup'});
  command(guest,'starter',{starter:'trapinch'});
  const put=(code,extra={})=>coopFixtures.set(code,{...coopView(room,lead),...extra,code});
  put('123456789abc01');
  command(lead,'start');
  put('123456789abc02');
  const index=room.run.route[0].findIndex(node=>node.type==='wild');
  command(lead,'vote',{node:index});
  command(guest,'vote',{node:index});
  put('123456789abc03');
  put('123456789abc04',{status:'reward',cards:['tackle','potion']});
  put('123456789abc05',{status:'mart',shop:['leftovers','wideLens'],gold:175});
  put('123456789abc06',{status:'event'});
  put('123456789abc07',{status:'rest'});
  put('123456789abc08',{status:'victory'});
  coopFixtures.set('coop',{rooms:[]});
}

async function stageSave(scenario,variant){
  await pageCall(async(scenario,variant)=>{
    const {createPreview}=await import('/server/developer-mode.mjs'), {game}=await import('/server/game-core.mjs');
    const {state}=createPreview(scenario);
    if(variant==='awakening'){
      state.combat.enemies[0].phaseShifted=true;
      state.log.unshift('Mythic Awakening · Second phase');
    }
    if(variant==='entry')state.dex.species.starly.caught=1;
    if(variant==='history')localStorage.setItem('takos-run-history-v1',JSON.stringify([
      {id:'theme-qa',outcome:'victory',floor:50,starter:'growlithe',damage:2475,date:'2026-12-08T03:00:00.000Z'}]));
    localStorage.setItem(game.SAVE_KEY,JSON.stringify(state));
  },scenario,variant);
}

async function run() {
  if (!browser) throw Error('Set CHROME_PATH to a Chromium or Chrome executable.');
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'takos-theme-'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  chrome=spawn(browser,['--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--disable-background-networking',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--no-proxy-server','--remote-debugging-port=0',
    '--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
  const debug=path.join(profile,'DevToolsActivePort');
  for(let n=0;n<100&&!fs.existsSync(debug);n++)await delay(100);
  const port=fs.readFileSync(debug,'utf8').split('\n')[0];
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(target=>target.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  ws.addEventListener('message',event=>{
    const response=JSON.parse(event.data),call=calls.get(response.id);
    if(!call)return;
    calls.delete(response.id);
    if(response.error)call.reject(Error(response.error.message));
    else call.resolve(response.result);
  });
  await cdp('Page.enable');
  await checkControls(base);
  await seedCoop();
  for(const [width,height,mobile] of widths){
    await cdp('Emulation.setDeviceMetricsOverride',{ width,height,mobile,deviceScaleFactor:1 });
    await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});
    await navigate(base+'/?dev=1#/developer','.dev-page');
    const ids=await pageCall(async()=> (await import('/server/developer-mode.mjs')).scenarios.flatMap(group=>group.scenarios.map(item=>item.id)));
    const snap=name=>capture(name,width,height);
    await snap('developer');
    const scope=quick?new Set(['home','starter','deck','wishlist','map','boss-1','evolution','reward','mart','event-0-1','event-0-2','trade-hp','trade-curse','dex','achievements']):new Set(ids);
    for(const id of ids.filter(id=>scope.has(id))){
      await pick(id);
      await snap(id);
    }
    const cases=[
      ['settings','home',()=>select('.home-tools [data-action="menu-page:settings"]')],
      ['how-to-play','home',async()=>{await select('.home-tools [data-action="menu-page:settings"]');await click('help');}],
      ['wishlist-pokemon','wishlist',()=>select('[data-planner-tab="captures"]')],
      ['wishlist-held','wishlist',()=>select('[data-planner-tab="held"]')],
      ['wishlist-trainer','wishlist',()=>select('[data-planner-tab="trainer"]')],
      ['region-2-map','map',null,14], ['region-3-map','map',null,27], ['region-4-map','map',null,40],
      ['run-menu','map',()=>select('.map-tools summary')], 
      ['field-journal','map',()=>click('journal')], ['deck-viewer','map',()=>click('deck')],
      ['cancel-run','map',()=>click('cancel-run')], ['bag-trainer','bag',()=>click('bag-tab:trainer')],
      ['battle-menu','boss-0',()=>select('.battle-menu summary')], ['battle-log','boss-0',()=>click('battle-log')],
      ['draw-pile','boss-0',()=>click('pile:draw')],['discard-pile-empty','boss-0',()=>click('pile:discard')],
      ['exhaust-pile-empty','boss-0',()=>click('pile:exhaust')],
      ['intent-tooltip','boss-0',()=>select('.unit-intent[data-intent]')],
      ['trainer-tooltip','bag',async()=>{await click('close');await select('.trainer-rail [data-relic-info]');}],
      ['mart-sell','mart',()=>click('mart-section:sell')], ['mart-remove','mart',()=>click('mart-section:remove')],
      ['evolution-reveal','evolution',()=>select('[data-action^="milestone-evolve:kirlia~"]')],
      ['wish-card-detail','wishlist',async()=>{await select('[data-planner-tab="plannedCards"]');await select('[data-action^="wish-card:"]');}],
      ['pokedex-empty','dex',()=>pageCall(()=>{
        const input=document.querySelector('#dex-search');
        input.value='no-match-theme-check';
        input.dispatchEvent(new Event('input',{bubbles:true}));
      })]
    ];
    for(const [name,id,prepare,marker] of cases){
      if(quick&&!['how-to-play','region-4-map','battle-log','bag-trainer','wish-card-detail'].includes(name))continue;
      await pick(id,marker);
      try{
        if(prepare)await prepare();
        await snap(name);
      }catch(error){
        results.push({name,size:width+'x'+height,error:error.message});
      }
    }
    if(!quick){
      await stageSave('boss-3','awakening');
      await navigate(base+'/?theme-case=awakening#/run','.awakening-banner');
      await snap('boss-phase-change');
      await stageSave('victory','history');
      await navigate(base+'/?theme-case=history#/achievements','.records-page');
      await snap('run-history');
      await stageSave('dex','entry');
      await navigate(base+'/?theme-case=dex#/pokedex','#dex-search');
      await pageCall(()=>{
        const input=document.querySelector('#dex-search');
        input.value='Starly';
        input.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await select('.dex-tile:not(.locked)');
      await until('Boolean(document.querySelector(".modal"))');
      await snap('takodex-entry');
      await navigate(base+'/?dev=1#/developer','.dev-page');
      await pick('faint');
      await click('end');
      await until('Boolean(document.querySelector(".gear-toast"))');
      await snap('item-return-toast');
      for(const [number,label] of ['lobby','route','battle','reward','mart','cache','camp','result','error'].entries()){
        const url=base+'/coop.html?preview='+label+'#123456789abc0'+(number+1);
        await navigate(url,'.expedition');
        await until('Boolean(document.querySelector(".expedition h1"))');
        await snap('co-op-'+label);
      }
      await navigate(base+'/coop.html?preview=loading','.expedition [role="status"]');
      await snap('co-op-loading');
      await navigate(base+'/#/','.home-tools');
      await snap('main-menu');
    }
    await navigate(base+'/coop.html','.expedition');
    await until('Boolean(document.querySelector(".expedition h1"))');
    await snap('co-op');
    await navigate(base+'/server/account.html','#account-console');
    await snap('account');
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
    console.log('Captured',width+'x'+height);
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
  const failures=results.flatMap(s=>Object.entries(s.themes??{}).flatMap(([theme,t])=>t.failures.filter(f=>!f.inactive)
    .map(f=>({name:s.name,size:s.size,theme,...f}))));
  const layout=results.filter(s=>s.layoutMatches===false||s.spriteFiltersMatch===false||s.error);
  console.log('Screens and viewports:',results.length,'active contrast findings:',failures.length,'layout or setup findings:',layout.length);
  if(failures.length){console.log(failures.slice(0,10));process.exitCode=1;}
  if(layout.length){console.log(layout.map(f=>[f.name,f.size,f.error??f.layoutSample??'Sprite filter']).slice(0,20));process.exitCode=1;}
  ws?.close();
  chrome?.kill();
  server.close();
});
