/**
 * SCRIBBLE-IT 14-Day Trial Manager — Cloudflare Worker
 *
 * Manages self-serve 14-day Cloud SaaS trials at the edge using Cloudflare KV
 * and Web Crypto HMAC-SHA256 tokens until live Razorpay Payment Pages are active.
 *
 * Routes:
 *   GET  /health
 *   POST /api/trials/start
 *   GET  /api/trials/status?tenantId=... | ?email=...
 *   POST /api/trials/extend          (Bearer ADMIN_API_SECRET)
 *   POST /api/trials/convert         (Bearer ADMIN_API_SECRET)
 *   GET  /api/trials/admin/list      (Bearer ADMIN_API_SECRET)
 *   POST /api/trials/webhook/razorpay (X-Razorpay-Signature HMAC-SHA256)
 */

export interface Env {
  TRIALS_KV: KVNamespace;
  TRIAL_DAYS: string;
  DEFAULT_PLAN_CODE: string;
  ALLOWED_ORIGINS: string;
  TRIAL_SIGNING_SECRET?: string;
  ADMIN_API_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
}

export type TrialStatus = 'trialing' | 'expired' | 'converted' | 'revoked';

export interface TrialRecord {
  tenantId: string;
  email: string;
  organizationName: string;
  companyCode?: string;
  planCode: string;
  status: TrialStatus;
  trialDays: number;
  startedAt: string;
  expiresAt: string;
  convertedAt?: string;
  convertedPlanCode?: string;
  razorpayPaymentId?: string;
  extensionsCount: number;
  updatedAt: string;
}

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const encoder = new TextEncoder();

function parseTrialDays(env: Env): number {
  const parsed = Number.parseInt(env.TRIAL_DAYS || '14', 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 90 ? parsed : 14;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function resolveCorsOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  const allowlist = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (allowlist.includes('*')) return origin;
  return allowlist.includes(origin) ? origin : null;
}

function jsonResponse(
  body: unknown,
  status: number,
  corsOrigin: string | null
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (corsOrigin) {
    headers.set('Access-Control-Allow-Origin', corsOrigin);
    headers.set('Vary', 'Origin');
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function hexFromBytes(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return hexFromBytes(sig);
}

async function signTrialToken(record: TrialRecord, secret?: string): Promise<string | null> {
  if (!secret) return null;
  const payload = btoa(
    JSON.stringify({
      tid: record.tenantId,
      plan: record.planCode,
      exp: record.expiresAt,
      st: record.status,
    })
  ).replace(/=+$/g, '');
  const sig = await hmacSha256Hex(secret, payload);
  return `${payload}.${sig}`;
}

function requireAdmin(request: Request, env: Env): boolean {
  const secret = env.ADMIN_API_SECRET?.trim();
  if (!secret) return false;
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  return constantTimeEqual(auth.slice(7).trim(), secret);
}

function computeTrialView(record: TrialRecord, nowMs = Date.now()) {
  const expiresMs = Date.parse(record.expiresAt);
  const effectiveStatus: TrialStatus =
    record.status === 'trialing' && expiresMs <= nowMs ? 'expired' : record.status;
  const remainingMs = Math.max(0, expiresMs - nowMs);
  return {
    ...record,
    status: effectiveStatus,
    isActive: effectiveStatus === 'trialing' || effectiveStatus === 'converted',
    daysRemaining: effectiveStatus === 'trialing' ? Math.ceil(remainingMs / MS_PER_DAY) : 0,
    hoursRemaining: effectiveStatus === 'trialing' ? Math.ceil(remainingMs / MS_PER_HOUR) : 0,
    serverTime: new Date(nowMs).toISOString(),
  };
}

async function putTrial(env: Env, record: TrialRecord): Promise<void> {
  const payload = JSON.stringify(record);
  await env.TRIALS_KV.put(`tenant:${record.tenantId}`, payload);
  await env.TRIALS_KV.put(`email:${normalizeEmail(record.email)}`, record.tenantId);
}

async function getTrialByLookup(
  env: Env,
  tenantId?: string | null,
  email?: string | null
): Promise<TrialRecord | null> {
  let resolvedId = tenantId?.trim() || '';
  if (!resolvedId && email) {
    resolvedId = (await env.TRIALS_KV.get(`email:${normalizeEmail(email)}`)) || '';
  }
  if (!resolvedId) return null;
  const raw = await env.TRIALS_KV.get(`tenant:${resolvedId}`);
  if (!raw) return null;
  return JSON.parse(raw) as TrialRecord;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const corsOrigin = resolveCorsOrigin(request, env);
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    if (method === 'OPTIONS') {
      const headers = new Headers({
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Razorpay-Signature',
        'Access-Control-Max-Age': '86400',
      });
      if (corsOrigin) {
        headers.set('Access-Control-Allow-Origin', corsOrigin);
        headers.set('Vary', 'Origin');
      }
      return new Response(null, { status: 204, headers });
    }

    try {
      // Health check
      if (method === 'GET' && url.pathname === '/health') {
        return jsonResponse(
          {
            ok: true,
            service: 'scribble-it-trial-worker',
            trialDays: parseTrialDays(env),
            webhookEnabled: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
            timestamp: new Date().toISOString(),
          },
          200,
          corsOrigin
        );
      }

      // Start (or idempotently retrieve) a 14-day trial
      if (method === 'POST' && url.pathname === '/api/trials/start') {
        const body = (await request.json().catch(() => null)) as {
          tenantId?: string;
          email?: string;
          organizationName?: string;
          companyCode?: string;
          planCode?: string;
        } | null;

        const email = body?.email ? normalizeEmail(body.email) : '';
        const orgName = (body?.organizationName || '').trim();
        if (!email || !email.includes('@') || !orgName) {
          return jsonResponse(
            { error: 'Valid email and organizationName are required.' },
            400,
            corsOrigin
          );
        }

        // Prevent duplicate free trials per email (idempotent return)
        const existing = await getTrialByLookup(env, body?.tenantId, email);
        if (existing) {
          const token = await signTrialToken(existing, env.TRIAL_SIGNING_SECRET);
          return jsonResponse(
            {
              created: false,
              trial: computeTrialView(existing),
              trialToken: token,
            },
            200,
            corsOrigin
          );
        }

        const trialDays = parseTrialDays(env);
        const nowMs = Date.now();
        const tenantId =
          body?.tenantId?.trim() ||
          `trial-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
        const allowedPlans = new Set(['starter', 'growth', 'enterprise']);
        const requestedPlan = (body?.planCode || env.DEFAULT_PLAN_CODE || 'growth').toLowerCase();
        const planCode = allowedPlans.has(requestedPlan) ? requestedPlan : 'growth';

        const record: TrialRecord = {
          tenantId,
          email,
          organizationName: orgName,
          companyCode: body?.companyCode?.trim().toUpperCase() || undefined,
          planCode,
          status: 'trialing',
          trialDays,
          startedAt: new Date(nowMs).toISOString(),
          expiresAt: new Date(nowMs + trialDays * MS_PER_DAY).toISOString(),
          extensionsCount: 0,
          updatedAt: new Date(nowMs).toISOString(),
        };
        await putTrial(env, record);
        const token = await signTrialToken(record, env.TRIAL_SIGNING_SECRET);

        return jsonResponse(
          {
            created: true,
            trial: computeTrialView(record, nowMs),
            trialToken: token,
          },
          201,
          corsOrigin
        );
      }

      // Check trial status
      if (method === 'GET' && url.pathname === '/api/trials/status') {
        const tenantId = url.searchParams.get('tenantId');
        const email = url.searchParams.get('email');
        if (!tenantId && !email) {
          return jsonResponse({ error: 'Provide tenantId or email query parameter.' }, 400, corsOrigin);
        }
        const record = await getTrialByLookup(env, tenantId, email);
        if (!record) {
          return jsonResponse({ error: 'Trial record not found.' }, 404, corsOrigin);
        }
        return jsonResponse({ trial: computeTrialView(record) }, 200, corsOrigin);
      }

      // Extend trial (Admin only)
      if (method === 'POST' && url.pathname === '/api/trials/extend') {
        if (!requireAdmin(request, env)) {
          return jsonResponse({ error: 'Unauthorized.' }, 401, corsOrigin);
        }
        const body = (await request.json().catch(() => null)) as {
          tenantId?: string;
          email?: string;
          days?: number;
        } | null;
        const days = Number(body?.days ?? 7);
        if (!Number.isFinite(days) || days < 1 || days > 90) {
          return jsonResponse({ error: 'days must be between 1 and 90.' }, 400, corsOrigin);
        }
        const record = await getTrialByLookup(env, body?.tenantId, body?.email);
        if (!record) {
          return jsonResponse({ error: 'Trial record not found.' }, 404, corsOrigin);
        }
        const baseMs = Math.max(Date.now(), Date.parse(record.expiresAt));
        record.expiresAt = new Date(baseMs + days * MS_PER_DAY).toISOString();
        record.status = 'trialing';
        record.extensionsCount += 1;
        record.updatedAt = new Date().toISOString();
        await putTrial(env, record);
        return jsonResponse({ trial: computeTrialView(record) }, 200, corsOrigin);
      }

      // Mark trial converted to paid (Admin only)
      if (method === 'POST' && url.pathname === '/api/trials/convert') {
        if (!requireAdmin(request, env)) {
          return jsonResponse({ error: 'Unauthorized.' }, 401, corsOrigin);
        }
        const body = (await request.json().catch(() => null)) as {
          tenantId?: string;
          email?: string;
          planCode?: string;
          razorpayPaymentId?: string;
        } | null;
        const record = await getTrialByLookup(env, body?.tenantId, body?.email);
        if (!record) {
          return jsonResponse({ error: 'Trial record not found.' }, 404, corsOrigin);
        }
        const nowIso = new Date().toISOString();
        record.status = 'converted';
        record.convertedAt = nowIso;
        record.convertedPlanCode = body?.planCode || record.planCode;
        record.razorpayPaymentId = body?.razorpayPaymentId;
        record.updatedAt = nowIso;
        await putTrial(env, record);
        return jsonResponse({ trial: computeTrialView(record) }, 200, corsOrigin);
      }

      // List all trials (Admin only)
      if (method === 'GET' && url.pathname === '/api/trials/admin/list') {
        if (!requireAdmin(request, env)) {
          return jsonResponse({ error: 'Unauthorized.' }, 401, corsOrigin);
        }
        const listed = await env.TRIALS_KV.list({ prefix: 'tenant:', limit: 500 });
        const nowMs = Date.now();
        const items = [];
        for (const key of listed.keys) {
          const raw = await env.TRIALS_KV.get(key.name);
          if (!raw) continue;
          items.push(computeTrialView(JSON.parse(raw) as TrialRecord, nowMs));
        }
        const summary = {
          total: items.length,
          trialing: items.filter(t => t.status === 'trialing').length,
          expiringWithin3Days: items.filter(t => t.status === 'trialing' && t.daysRemaining <= 3).length,
          expired: items.filter(t => t.status === 'expired').length,
          converted: items.filter(t => t.status === 'converted').length,
        };
        return jsonResponse({ summary, items }, 200, corsOrigin);
      }

      // Razorpay webhook auto-conversion (HMAC-SHA256 verified)
      if (method === 'POST' && url.pathname === '/api/trials/webhook/razorpay') {
        const secret = env.RAZORPAY_WEBHOOK_SECRET?.trim();
        if (!secret) {
          return jsonResponse({ error: 'Razorpay webhook secret not configured.' }, 503, corsOrigin);
        }
        const sig = (request.headers.get('X-Razorpay-Signature') || '').trim().toLowerCase();
        const rawBody = await request.text();
        const expected = await hmacSha256Hex(secret, rawBody);
        if (!sig || !constantTimeEqual(expected, sig)) {
          return jsonResponse({ error: 'Invalid webhook signature.' }, 403, corsOrigin);
        }

        const event = JSON.parse(rawBody) as {
          event?: string;
          payload?: {
            payment?: {
              entity?: { id?: string; email?: string; notes?: Record<string, string> };
            };
          };
        };
        if (event.event === 'payment.captured') {
          const entity = event.payload?.payment?.entity;
          const tenantId = entity?.notes?.organization_id || entity?.notes?.tenantId;
          const record = await getTrialByLookup(env, tenantId, entity?.email);
          if (record) {
            const nowIso = new Date().toISOString();
            record.status = 'converted';
            record.convertedAt = nowIso;
            record.convertedPlanCode = entity?.notes?.plan_code || record.planCode;
            record.razorpayPaymentId = entity?.id;
            record.updatedAt = nowIso;
            await putTrial(env, record);
          }
        }
        return jsonResponse({ status: 'ok', event: event.event || 'ignored' }, 200, corsOrigin);
      }

      return jsonResponse({ error: 'Not found.' }, 404, corsOrigin);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal worker error';
      return jsonResponse({ error: msg }, 500, corsOrigin);
    }
  },

  // Daily midnight UTC cron: materialize expired status on trials past expiresAt
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const listed = await env.TRIALS_KV.list({ prefix: 'tenant:', limit: 1000 });
    const nowMs = Date.now();
    let expiredCount = 0;
    for (const key of listed.keys) {
      const raw = await env.TRIALS_KV.get(key.name);
      if (!raw) continue;
      const record = JSON.parse(raw) as TrialRecord;
      if (record.status === 'trialing' && Date.parse(record.expiresAt) <= nowMs) {
        record.status = 'expired';
        record.updatedAt = new Date(nowMs).toISOString();
        await env.TRIALS_KV.put(key.name, JSON.stringify(record));
        expiredCount += 1;
      }
    }
    console.log(`scribble-it-trial-worker cron sweep: expired ${expiredCount} trial(s).`);
  },
};
