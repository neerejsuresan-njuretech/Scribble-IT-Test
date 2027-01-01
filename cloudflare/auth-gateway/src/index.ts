import { verifyAccessToken } from './verify';

export interface Env {
  JWT_SECRET_KEY: string; // set with `wrangler secret put JWT_SECRET_KEY`; must equal the backend's JWT_SECRET_KEY
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.pathname !== '/api/v1/auth/verify') {
      return json({ error: 'not_found' }, 404);
    }

    const auth = request.headers.get('Authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return json({ error: 'unauthenticated' }, 401);

    try {
      const claims = await verifyAccessToken(token, env.JWT_SECRET_KEY);
      return json({ sub: claims.sub, org_id: claims.org_id, mem_id: claims.mem_id, portal: claims.portal }, 200);
    } catch {
      return json({ error: 'unauthenticated' }, 401);
    }
  },
};
