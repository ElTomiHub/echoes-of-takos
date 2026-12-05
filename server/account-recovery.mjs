import { digest, RequestError, validateNewPassword } from './account-validation.mjs';

export const recoveryLifetime = 30 * 60;
export const recoveryCooldown = 10 * 60;
export const recoveryAccepted = 'If that username and recovery email match, a password reset link will arrive shortly.';
export const recoveryUnavailable = 'Password reset emails are temporarily unavailable.';
export const invalidResetLink = 'This reset link is invalid or has expired. Request a new one.';

export function recoveryEmail(value) {
  if (value == null || value === '') return null;
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  const parts = email.split('@');
  const [local, domain] = parts;
  if (parts.length !== 2 || email.length > 254 || local.length > 64 ||
      !/^[a-z0-9!#$%&'*+/=?^_{}|~-]+(?:[.][a-z0-9!#$%&'*+/=?^_{}|~-]+)*$/.test(local) ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(domain)) {
    throw new RequestError(400, 'Enter a valid recovery email address.');
  }
  return email;
}

export function recoveryIdentity(body) {
  const login = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const email = recoveryEmail(body.recoveryEmail);
  if (!/^[a-z0-9_-]{3,24}$/.test(login) || !email) {
    throw new RequestError(400, 'Enter your username and recovery email.');
  }
  return { login, email };
}

export function resetPasswordInput(body) {
  if (typeof body.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(body.token)) {
    throw new RequestError(400, invalidResetLink);
  }
  validateNewPassword(body.password);
  return { hash: digest(body.token), password: body.password };
}

export function createRecoveryMailer({ apiKey, from, fetcher = fetch }) {
  if (!apiKey || !from) return undefined;
  return async ({ email, link }) => {
    const response = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(7000),
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Reset your Echoes of Takos password',
        text: 'Open this link within 30 minutes to choose a new password for Echoes of Takos.\n\n' +
          link + '\n\nIf you did not request this, you can ignore this message.'
      })
    });
    if (!response.ok) throw new Error('Recovery email provider returned status ' + response.status);
  };
}

export function deliverRecovery(send, accountUrl, email, token) {
  const link = new URL(accountUrl);
  link.hash = 'reset=' + token;
  return Promise.resolve().then(() => send({ email, link: link.href })).catch(() => {
    console.error('Unable to deliver a Takos password reset email.');
  });
}
