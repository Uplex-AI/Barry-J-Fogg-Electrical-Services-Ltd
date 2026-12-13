import { PBKDF2_ITERATIONS, RESET_TTL_MS, SESSION_COOKIE, SESSION_TTL_MS } from './constants';
import type { AppEnv } from './env';

export interface TokenPayload {
  sub: string;
  exp: number;
  pv: string;
  purpose: 'session' | 'reset';
}

let ephemeralSecret: string | null = null;

export function resolveSecret(env: AppEnv): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 16) return env.SESSION_SECRET;
  if (!ephemeralSecret) ephemeralSecret = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
  return ephemeralSecret;
}

export function sessionSecretConfigured(env: AppEnv): boolean {
  return Boolean(env.SESSION_SECRET && env.SESSION_SECRET.length >= 16);
}

export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await deriveBits(password, salt, iterations);
  return `pbkdf2$${iterations}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, rounds, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'pbkdf2' || !rounds || !saltHex || !hashHex) return false;
  const iterations = Number(rounds);
  if (!Number.isFinite(iterations) || iterations < 1 || iterations > 2_000_000) return false;
  if (saltHex.length % 2 !== 0 || hashHex.length % 2 !== 0) return false;
  try {
    const bits = await deriveBits(password, hexToBytes(saltHex), iterations);
    return safeEqual(bytesToHex(new Uint8Array(bits)), hashHex);
  } catch {
    return false;
  }
}

export async function signToken(payload: TokenPayload, secret: string): Promise<string> {
  const body = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await hmac(secret, body);
  return `${body}.${signature}`;
}

export async function verifyToken(token: string, secret: string, purpose: TokenPayload['purpose']): Promise<TokenPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  if (!body || !signature) return null;
  const expected = await hmac(secret, body);
  if (!safeEqual(signature, expected)) return null;
  try {
    const json = JSON.parse(new TextDecoder().decode(base64UrlToBytes(body))) as Partial<TokenPayload>;
    if (json.purpose !== purpose || typeof json.sub !== 'string' || typeof json.pv !== 'string') return null;
    if (typeof json.exp !== 'number' || json.exp < Date.now()) return null;
    return { sub: json.sub, exp: json.exp, pv: json.pv, purpose };
  } catch {
    return null;
  }
}

export function sessionExpiry(now = Date.now()): number {
  return now + SESSION_TTL_MS;
}

export function resetExpiry(now = Date.now()): number {
  return now + RESET_TTL_MS;
}

export function sessionCookie(token: string, secure: boolean, maxAgeSeconds: number): string {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(secure: boolean): string {
  return sessionCookie('', secure, 0);
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (key !== name) continue;
    return decodeURIComponent(part.slice(separator + 1).trim());
  }
  return null;
}

export function readSessionToken(request: Request): string | null {
  const authorization = request.headers.get('authorization');
  if (authorization?.toLowerCase().startsWith('bearer ')) {
    const token = authorization.slice(7).trim();
    if (token) return token;
  }
  return readCookie(request.headers.get('cookie'), SESSION_COOKIE);
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('host');
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function deriveBits(password: string, salt: Uint8Array, iterations: number): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' }, key, 256);
}

const hmacKeys = new Map<string, Promise<CryptoKey>>();

async function hmac(secret: string, value: string): Promise<string> {
  let key = hmacKeys.get(secret);
  if (!key) {
    key = crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    hmacKeys.set(secret, key);
  }
  const signature = await crypto.subtle.sign('HMAC', await key, new TextEncoder().encode(value));
  return bytesToBase64Url(new Uint8Array(signature));
}

function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let index = 0; index < out.length; index += 1) {
    out[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
  return out;
}
