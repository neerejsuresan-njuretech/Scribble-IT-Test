import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyAccessToken } from '../src/verify';

const SECRET = 'test-secret-at-least-32-characters-long!!';
const NOW = 1_800_000_000;

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function sign(payload: Record<string, unknown>, secret = SECRET, alg = 'HS256'): string {
  const header = b64url(JSON.stringify({ alg, typ: 'JWT' }));
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

const valid = {
  typ: 'access', sub: 'u1', sid: 's1', org_id: 'o1', mem_id: 'm1', portal: 'employee',
  iat: NOW - 60, exp: NOW + 600,
};

test('accepts a valid backend access token', async () => {
  const claims = await verifyAccessToken(sign(valid), SECRET, NOW);
  assert.equal(claims.sub, 'u1');
  assert.equal(claims.org_id, 'o1');
});

test('rejects a token signed with another secret', async () => {
  await assert.rejects(verifyAccessToken(sign(valid, 'a-different-secret-entirely-xxxxxx'), SECRET, NOW), /bad signature/);
});

test('rejects an expired token', async () => {
  await assert.rejects(verifyAccessToken(sign({ ...valid, exp: NOW - 1 }), SECRET, NOW), /expired/);
});

test('rejects a refresh token (wrong typ)', async () => {
  await assert.rejects(verifyAccessToken(sign({ ...valid, typ: 'refresh' }), SECRET, NOW), /unexpected token type/);
});

test('rejects a token missing a required claim', async () => {
  const { sid: _omit, ...rest } = valid;
  await assert.rejects(verifyAccessToken(sign(rest), SECRET, NOW), /missing claim sid/);
});

test('rejects alg none and other algorithms', async () => {
  await assert.rejects(verifyAccessToken(sign(valid, SECRET, 'none'), SECRET, NOW), /unsupported algorithm/);
});

test('rejects everything when no secret is configured', async () => {
  await assert.rejects(verifyAccessToken(sign(valid, ''), '', NOW), /secret not configured/);
});
