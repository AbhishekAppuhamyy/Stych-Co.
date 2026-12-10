import { isIP } from 'node:net';
function origin(key: string, fallback: string) {
  const value = process.env[key] ?? (deployed ? '' : fallback);
  if (!URL.canParse(value)) throw new Error(key + ' must be a valid origin.');
  const url = new URL(value);
  if (deployed && url.protocol !== 'https:') throw new Error(key + ' requires HTTPS.');
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    value !== url.origin ||
    url.hostname.includes('*')
  ) {
    throw new Error(key + ' must be an HTTP(S) origin without a path.');
  }
  return url.origin;
}
const mode = process.env.NODE_ENV ?? 'development';
if (!['production', 'staging', 'test', 'development'].includes(mode))
  throw new Error('Invalid NODE_ENV');
const deployed = mode === 'production' || mode === 'staging';
const host = process.env.HOST ?? '127.0.0.1';
if (!isIP(host) && host !== 'localhost') throw new Error('HOST must be an IP address or localhost');
const port = process.env.PORT ?? '5000';
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535)
  throw new Error('Invalid PORT');
export const env = {
  mode,
  host,
  port: Number(port),
  origins: [
    origin('STOREFRONT_URL', 'http://localhost:3000'),
    origin('ADMIN_URL', 'http://localhost:5173'),
  ],
};
