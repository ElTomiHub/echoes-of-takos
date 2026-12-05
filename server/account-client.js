(() => {
  const settings = globalThis.takosAccountConfig;
  if (!settings?.endpoint) return;
  const historyKey = 'takos-run-history-v1';
  const sessionKey = 'takos-cloud-session';
  let session;
  if (settings.cloud) {
    try { session = JSON.parse(sessionStorage.getItem(sessionKey)); } catch {}
  }
  const keys = ['pokemon-tacos-v1', 'pokemon-tacos-starter-draft', 'spire-of-tacos-named-decks', historyKey];
  let account, conflict, revision = 0, progress = {};
  let dirty = false, timer, saving, ready, message = '';

  async function request(path = '', method = 'GET', data, keepalive = false) {
    const body = data === undefined ? undefined : JSON.stringify(data);
    const headers = body === undefined ? {} : { 'Content-Type': 'application/json' };
    if (settings.cloud && session?.token) headers.Authorization = 'Bearer ' + session.token;
    const response = await fetch(settings.endpoint + path, {
      method, body, credentials: settings.cloud ? 'omit' : 'same-origin', cache: 'no-store', headers,
      signal: settings.cloud && !keepalive ? AbortSignal.timeout(8000) : undefined,
      keepalive: keepalive && new Blob([body ?? '']).size < 60 * 1024
    });
    const result = await response.json();
    if (!response.ok && !(response.status === 409 && path === '/progress')) {
      throw Object.assign(new Error(result.error ?? 'The account service is unavailable.'),{status:response.status});
    }
    return { status: response.status, result };
  }

  function rememberSession(result) {
    if (!settings.cloud) return;
    session = result?.token ? { username: result.username, token: result.token } : undefined;
    if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
    else sessionStorage.removeItem(sessionKey);
  }

  const cacheKey = () => 'takos-account:' + account.toLowerCase();
  function readCache() {
    try { return JSON.parse(localStorage.getItem(cacheKey())); } catch { return null; }
  }
  const sameProgress = (a, b) => keys.every(key => a?.[key] === b?.[key]);
  function remember() {
    try { localStorage.setItem(cacheKey(), JSON.stringify({ revision, progress, dirty })); } catch {}
  }
  function report(text) {
    message = text;
    for (const status of document.querySelectorAll('[data-account-status]')) status.textContent = message;
    const choices = document.querySelector('#sync-conflict');
    if (choices) choices.hidden = !conflict;
  }
  function acceptCloud(snapshot) {
    revision = snapshot.revision;
    progress = snapshot.progress;
    conflict = undefined;
    dirty = false;
    remember();
    report('Synced');
  }

  function initialize() {
    if (ready) return ready;
    ready = (async () => {
      if (settings.cloud && !session?.token) { report('Guest'); return; }
      report('Connecting…');
      try {
        const { result: snapshot } = await request();
        account = snapshot.username;
        if (!account) { rememberSession(); report('Guest'); return; }
        const cached = readCache();
        if (cached?.dirty && !sameProgress(cached.progress, snapshot.progress)) {
          revision = cached.revision;
          progress = cached.progress;
          dirty = true;
          if (revision === snapshot.revision) schedule();
          else {
            conflict = snapshot;
            report('Choose which save to keep');
          }
        } else acceptCloud(snapshot);
      } catch {
        account = session?.username;
        const cached = account && readCache();
        if (cached) ({ revision, progress, dirty } = cached);
        report(cached ? 'Offline · save on this device' : 'Account service unavailable');
      }
    })();
    return ready;
  }

  function schedule() {
    if (conflict) return;
    report('Saving…');
    clearTimeout(timer);
    timer = setTimeout(flush, 350);
  }

  function flush(keepalive = false) {
    if (saving) return saving;
    if (!account || !dirty || conflict) return Promise.resolve(!dirty);
    const requested = { ...progress };
    saving = (async () => {
      try {
        const { status, result } = await request('/progress', 'PUT',
          { username: account, revision, progress: requested }, keepalive);
        if (status === 409 && !sameProgress(result.progress, requested)) {
          conflict = result;
          report('Choose which save to keep');
          return false;
        }
        revision = result.revision;
        dirty = !sameProgress(requested, progress);
        remember();
        if (dirty) schedule();
        else report('Synced');
        return true;
      } catch {
        report('Saved on this device · sync pending');
        return false;
      } finally { saving = undefined; }
    })();
    return saving;
  }

  const storage = {
    getItem(key) { return account ? progress[key] ?? null : localStorage.getItem(key); },
    setItem(key, value) {
      if (!account) { localStorage.setItem(key, value); return; }
      if (progress[key] === value) return;
      progress[key] = value;
      dirty = true;
      remember();
      schedule();
    }
  };

  function renderHistory() {
    const list = document.querySelector('#completed-runs');
    const records = JSON.parse(storage.getItem(historyKey) ?? '[]');
    list.replaceChildren();
    if (!records.length) {
      const empty = document.createElement('li');
      empty.textContent = 'Complete a run to see it here.';
      list.append(empty);
    }
    for (const record of records) {
      const item = document.createElement('li');
      const starter = String(record.starter);
      const date = new Date(record.date);
      item.textContent = [
        record.outcome === 'victory' ? 'Victory' : 'Defeat',
        starter.charAt(0).toUpperCase() + starter.slice(1),
        'Floor ' + record.floor,
        record.damage === null ? null : record.damage + ' damage',
        Number.isFinite(+date) ? date.toLocaleDateString() : null
      ].filter(Boolean).join(' · ');
      list.append(item);
    }
  }

  function guestProgress() {
    return Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)]).filter(([, value]) => value !== null));
  }

  async function setupAccountPage() {
    await initialize();
    const form = document.querySelector('#account-form');
    const password = form.elements.password;
    const toggle = document.querySelector('#password-visibility');
    function setPasswordVisible(visible) {
      password.type = visible ? 'text' : 'password';
      if (toggle) toggle.textContent = visible ? 'Hide password' : 'Show password';
    }
    if (toggle) {
      toggle.addEventListener('click', () => setPasswordVisible(password.type === 'password'));
      toggle.hidden = false;
    }
    document.querySelector('#signed-in').hidden = !account;
    form.hidden = Boolean(account);
    if (account) {
      document.querySelector('#account-name').textContent = account;
      renderHistory();
    }
    form.addEventListener('submit', async event => {
      event.preventDefault();
      setPasswordVisible(false);
      const signup = event.submitter?.value === 'signup';
      const buttons = form.querySelectorAll('button[type=submit]');
      buttons.forEach(button => { button.disabled = true; });
      try {
        const data = { username: form.elements.username.value, password: form.elements.password.value };
        if (signup) {
          const backup = form.elements.backup.files[0];
          if (backup?.size > 480 * 1024) throw new Error('This backup is too large.');
          data.progress = backup ? JSON.parse(await backup.text()).progress : guestProgress();
          if (!data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) {
            throw new Error('Choose a progress backup exported from Echoes of Takos.');
          }
        }
        const { result } = await request(signup ? '/signup' : '/login', 'POST', data);
        rememberSession(result);
        form.reset();
        const coop=location.hash.match(/^#coop(?:\/([0-9a-f]{14}))?$/);
        location.replace(coop?'../coop.html'+(coop[1]?'#'+coop[1]:''):'../');
      } catch (error) {
        document.querySelector('#account-error').textContent =
          error instanceof SyntaxError ? 'This file is not a valid progress backup.' : error.message;
      } finally { buttons.forEach(button => { button.disabled = false; }); }
    });
    document.querySelector('#retry-sync').addEventListener('click', () => { flush(); });
    document.querySelector('#use-cloud').addEventListener('click', () => {
      if (conflict) { acceptCloud(conflict); renderHistory(); }
    });
    document.querySelector('#keep-device').addEventListener('click', () => {
      if (!conflict) return;
      revision = conflict.revision;
      conflict = undefined;
      remember();
      schedule();
    });
    document.querySelector('#logout').addEventListener('click', async () => {
      try {
        await flush();
        await request('/logout', 'POST');
        rememberSession();
        location.replace('../');
      } catch (error) { report(error.message); }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
  });
  window.addEventListener('online', () => { flush(); });
  globalThis.takosAccount = {
    initialize, storage, showStatus: () => report(message), username: () => account,
    async coop(path='',body){
      const {result}=await request('/coop'+path,body===undefined?'GET':'POST',body);
      return result;
    }
  };
  if (document.querySelector('#account-console')) setupAccountPage();
})();
