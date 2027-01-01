// Verifies the backend's HS256 access tokens (app/core/security.py) at the edge.
// Does not check session revocation: the backend still owns that (shortcut: revoked sessions stay valid until token expiry, typically minutes; upgrade by checking sid against the backend).

const REQUIRED_CLAIMS = ['sub', 'sid', 'org_id', 'mem_id', 'portal', 'exp', 'iat', 'typ'] as const;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

export interface AccessClaims {
  sub: string;
  sid: string;
  org_id: string;
  mem_id: string;
  portal: string;
  exp: number;
  iat: number;
  typ: 'access';
}

export async function verifyAccessToken(
  token: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<AccessClaims> {
  if (!secret) throw new Error('JWT secret not configured');

  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('malformed token');
  const [headerB64, payloadB64, signatureB64] = parts;

  const header = JSON.parse(decoder.decode(base64UrlToBytes(headerB64)));
  if (header.alg !== 'HS256') throw new Error('unsupported algorithm');

  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify('HMAC', key, base64UrlToBytes(signatureB64), encoder.encode(`${headerB64}.${payloadB64}`));
  if (!valid) throw new Error('bad signature');

  const claims = JSON.parse(decoder.decode(base64UrlToBytes(payloadB64)));
  for (const name of REQUIRED_CLAIMS) {
    if (!(name in claims)) throw new Error(`missing claim ${name}`);
  }
  if (claims.typ !== 'access') throw new Error('unexpected token type');
  if (typeof claims.exp !== 'number' || claims.exp <= nowSeconds) throw new Error('token expired');
  return claims as AccessClaims;
}
