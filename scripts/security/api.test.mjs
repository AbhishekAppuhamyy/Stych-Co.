import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { errorHandler } from '../../apps/api/dist/middleware/error-handler.js';
let server, base;
before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.STOREFRONT_URL = 'http://localhost:3000';
  process.env.ADMIN_URL = 'http://localhost:5173';
  const { app } = await import('../../apps/api/dist/app.js');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});
test('public status, security headers and CORS', async () => {
  for (const origin of [
    'http://localhost:3000',
    'http://localhost:5173',
    'https://unlisted.example',
  ]) {
    const response = await fetch(base + '/api/v1/status', { headers: { Origin: origin } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      success: true,
      data: { service: 'stychco-api', status: 'running', part: '01' },
    });
    assert.equal(
      response.headers.get('access-control-allow-origin'),
      origin.startsWith('http:') ? origin : null,
    );
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(response.headers.get('strict-transport-security'), null);
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.ok(response.headers.has('ratelimit'));
    const preflight = await fetch(base, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' },
    });
    assert.equal(
      preflight.headers.get('access-control-allow-origin'),
      origin.startsWith('http:') ? origin : null,
    );
  }
});
test('unknown resources and JSON validation use public errors', async () => {
  const missing = await fetch(base + '/missing');
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'NOT_FOUND');
  for (const [body, status] of [
    ['{', 400],
    [JSON.stringify({ note: 'x'.repeat(33 * 1024) }), 413],
  ]) {
    const response = await fetch(base, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), {
      success: false,
      error: { code: 'INVALID_REQUEST', message: 'The request could not be processed.' },
    });
  }
});
test('unexpected errors omit private details', () => {
  const res = {
    status(code) {
      assert.equal(code, 500);
      return this;
    },
    json(body) {
      assert.deepEqual(body, {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
      });
    },
  };
  errorHandler(new Error('internal fixture'), {}, res, () => assert.fail());
});
test('invalid environment fails and valid deployed configuration loads', () => {
  for (const [patch, valid] of [
    [{ PORT: '0' }, false],
    [{ HOST: 'host name' }, false],
    [{ NODE_ENV: 'unknown' }, false],
    [{ STOREFRONT_URL: '' }, false],
    [{ ADMIN_URL: 'http://localhost:5173' }, false],
    [{}, true],
  ]) {
    const result = spawnSync(process.execPath, ['apps/api/dist/config/env.js'], {
      env: {
        ...process.env,
        NODE_ENV: 'production',
        PORT: '5000',
        HOST: '127.0.0.1',
        ADMIN_URL: 'https://admin.example',
        STOREFRONT_URL: 'https://shop.example',
        ...patch,
      },
    });
    assert.equal(result.status === 0, valid);
  }
});
test('occupied port fails without announcing readiness', async () => {
  const result = spawnSync(process.execPath, ['apps/api/dist/server.js'], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      HOST: '127.0.0.1',
      PORT: String(server.address().port),
    },
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout, /API listening/);
  assert.match(result.stderr, /API listener failed/);
});
