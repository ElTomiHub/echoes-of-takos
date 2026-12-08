(() => {
  if (document.currentScript?.hasAttribute('data-game-account') && new URLSearchParams(location.search).get('dev') === '1') return;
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
  let accountRecoveryEmail;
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
        accountRecoveryEmail = snapshot.recoveryEmail;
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
        'Marker ' + record.floor,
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
    const signedIn = document.querySelector('#signed-in');
    const submit = document.querySelector('#account-submit');
    const modeButton = document.querySelector('#account-mode');
    const forgot = document.querySelector('#forgot-password');
    const recoveryForm = document.querySelector('#password-recovery');
    const resetForm = document.querySelector('#password-reset');
    const resetToken = globalThis.location?.hash.match(/^#reset=([A-Za-z0-9_-]{43})$/)?.[1];
    function setPasswordVisible(visible) {
      password.type = visible ? 'text' : 'password';
      if (toggle) toggle.textContent = visible ? 'Hide password' : 'Show password';
    }
    if (toggle) {
      toggle.addEventListener('click', () => setPasswordVisible(password.type === 'password'));
      toggle.hidden = false;
    }
    function registrationMode(signup) {
      document.querySelector('#registration-fields').hidden = !signup;
      document.querySelector('#account-form-title').textContent = signup ? 'Create account' : 'Sign in';
      submit.value = signup ? 'signup' : 'login';
      submit.textContent = signup ? 'Create account' : 'Sign in';
      modeButton.textContent = signup ? 'Back to sign in' : 'Create account';
      forgot.hidden = signup;
      password.autocomplete = signup ? 'new-password' : 'current-password';
      form.elements.recoveryEmail.disabled = !signup;
      setPasswordVisible(false);
      document.querySelector('#account-error').textContent = '';
    }
    modeButton?.addEventListener('click', () => registrationMode(submit.value === 'login'));
    if (modeButton) registrationMode(false);
    signedIn.hidden = !account || Boolean(resetToken);
    form.hidden = Boolean(account || resetToken);
    if (account) {
      document.querySelector('#account-name').textContent = account;
      renderHistory();
    }
    form.addEventListener('submit', async event => {
      event.preventDefault();
      setPasswordVisible(false);
      const signup = (event.submitter?.value ?? submit?.value) === 'signup';
      const buttons = form.querySelectorAll('button[type=submit]');
      buttons.forEach(button => { button.disabled = true; });
      try {
        const data = { username: form.elements.username.value, password: form.elements.password.value };
        if (signup) {
          data.recoveryEmail = form.elements.recoveryEmail.value;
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
    if (recoveryForm && resetForm) {
      const recoveryMessage = document.querySelector('#recovery-message');
      const resetMessage = document.querySelector('#reset-message');
      const recoverySubmit = recoveryForm.querySelector('button[type=submit]');
      async function showRecovery() {
        resetForm.hidden = true;
        form.hidden = true;
        signedIn.hidden = true;
        recoveryForm.hidden = false;
        recoveryForm.elements.username.value ||= form.elements.username.value || account || '';
        recoveryMessage.textContent = '';
        recoverySubmit.disabled = true;
        try {
          const { result } = await request('/password-recovery');
          recoverySubmit.disabled = !result.enabled;
          if (!result.enabled) recoveryMessage.textContent = 'Password reset emails are temporarily unavailable.';
        } catch (error) { recoveryMessage.textContent = error.message; }
        if (!recoveryForm.hidden) recoveryForm.elements.username.focus();
      }
      forgot.addEventListener('click', showRecovery);
      document.querySelector('#reset-back').addEventListener('click', showRecovery);
      document.querySelector('#recovery-back').addEventListener('click', () => {
        recoveryForm.hidden = true;
        form.hidden = Boolean(account);
        signedIn.hidden = !account;
        if (!account) form.elements.username.focus();
      });
      recoveryForm.addEventListener('submit', async event => {
        event.preventDefault();
        recoverySubmit.disabled = true;
        try {
          const { result } = await request('/password-recovery', 'POST', {
            username: recoveryForm.elements.username.value, recoveryEmail: recoveryForm.elements.recoveryEmail.value
          });
          recoveryMessage.textContent = result.message;
        } catch (error) { recoveryMessage.textContent = error.message; }
        finally { recoverySubmit.disabled = false; }
      });
      if (resetToken) {
        resetForm.hidden = false;
        globalThis.history?.replaceState(null, '', location.pathname + location.search);
        resetForm.elements.password.focus();
      }
      resetForm.addEventListener('submit', async event => {
        event.preventDefault();
        const { password, confirmation } = resetForm.elements;
        if (password.value !== confirmation.value) {
          resetMessage.textContent = 'The passwords do not match.';
          return;
        }
        const resetSubmit = resetForm.querySelector('button[type=submit]');
        resetSubmit.disabled = true;
        try {
          await request('/password-reset', 'POST', { token: resetToken, password: password.value });
          rememberSession();
          account = undefined;
          dirty = false;
          resetForm.reset();
          resetForm.hidden = true;
          registrationMode(false);
          form.hidden = false;
          report('Password changed. Sign in with your new password.');
          form.elements.username.focus();
        } catch (error) { resetMessage.textContent = error.message; }
        finally { resetSubmit.disabled = false; }
      });
    }
    const emailForm = document.querySelector('#recovery-email-form');
    if (emailForm && account) {
      const { recoveryEmail, password } = emailForm.elements;
      const status = document.querySelector('#recovery-email-message');
      recoveryEmail.value = accountRecoveryEmail ?? '';
      emailForm.addEventListener('submit', async event => {
        event.preventDefault();
        const save = emailForm.querySelector('button[type=submit]');
        save.disabled = true;
        try {
          const { result } = await request('/recovery-email', 'PUT', {
            recoveryEmail: recoveryEmail.value, password: password.value
          });
          recoveryEmail.value = result.recoveryEmail ?? '';
          status.textContent = result.recoveryEmail ? 'Recovery email saved.' : 'Recovery email removed.';
        } catch (error) { status.textContent = error.message; }
        finally { password.value = ''; save.disabled = false; }
      });
    }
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
