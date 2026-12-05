import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { promisify } from 'node:util';

const hashPassword = promisify(scrypt);
const passwordOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const saveKeys = new Set([
  'pokemon-tacos-v1', 'pokemon-tacos-starter-draft', 'spire-of-tacos-named-decks', 'takos-run-history-v1'
]);
export const bodyLimit = 512 * 1024;
export const tokenLifetime = 30 * 24 * 60 * 60;

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function cleanProgress(progress) {
  if (!object(progress)) throw new RequestError(400, 'Invalid save data.');
  for (const [key, value] of Object.entries(progress)) {
    if (!saveKeys.has(key) || typeof value !== 'string') throw new RequestError(400, 'Invalid save data.');
    let parsed;
    try { parsed = JSON.parse(value); } catch { throw new RequestError(400, 'Invalid save data.'); }
    const valid = key === 'takos-run-history-v1'
      ? Array.isArray(parsed) && parsed.every(record => object(record) && typeof record.id === 'string')
      : object(parsed);
    if (!valid) throw new RequestError(400, 'Invalid save data.');
  }
  return progress;
}

export function credentials(body, signup) {
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = body.password;
  if (!/^[A-Za-z0-9_-]{3,24}$/.test(username) || typeof password !== 'string' || password.length > 128) {
    throw new RequestError(400, signup ? 'Use 3-24 letters, digits, underscores or hyphens and a password of 15-128 characters.' :
      'Enter your username and password.');
  }
  if (signup) validateNewPassword(password);
  return { username, password, login: username.toLowerCase() };
}

export function validateNewPassword(password) {
  if (typeof password !== 'string' || password.length > 128 || [...password].length < 15) {
    throw new RequestError(400, 'Choose a password of 15 to 128 characters.');
  }
}

export function passwordRecord(password, salt = randomBytes(16).toString('hex')) {
  return hashPassword(password, salt, 64, passwordOptions).then(secret => ({ salt, secret: secret.toString('hex') }));
}

export function matchSecret(secret, stored) {
  return timingSafeEqual(Buffer.from(secret, 'hex'), Buffer.from(stored, 'hex'));
}

export function newToken() {
  return randomBytes(32).toString('base64url');
}
