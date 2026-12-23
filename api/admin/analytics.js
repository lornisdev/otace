/**
 * Devuelve estadísticas de Vercel Web Analytics solo a administradores.
 *
 * Variables de entorno:
 *   VERCEL_ANALYTICS_TOKEN  (token con lectura del proyecto)
 *   VERCEL_PROJECT_ID       (prj_...)
 *   VERCEL_TEAM_ID          (opcional, si el proyecto pertenece a un equipo)
 */

const VERCEL_API = 'https://api.vercel.com';
const FALLBACK_SUPABASE_URL = 'https://pclntvdmqotqjhiwjpnm.supabase.co';
const FALLBACK_SUPABASE_KEY = 'sb_publishable_rTSKnFdQyC1l9uHcFW_BrQ_oyI7qt6C';
const ALLOWED_ORIGINS = new Set([
  'https://otace-ten.vercel.app',
  'https://lornisdev.github.io',
]);

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
}

async function verifyAdmin(req) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || FALLBACK_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    FALLBACK_SUPABASE_KEY;

  const authorization = req.headers.authorization;
  if (!supabaseUrl || !supabaseKey || !authorization?.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }

  const headers = {
    apikey: supabaseKey,
    Authorization: authorization,
    'Content-Type': 'application/json',
  };

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, { headers });
  if (!userResponse.ok) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }

  const roleResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/current_user_role`, {
    method: 'POST',
    headers,
    body: '{}',
  });

  if (!roleResponse.ok) {
    return { ok: false, status: 403, error: 'forbidden' };
  }

  const role = await roleResponse.json().catch(() => null);
  if (role !== 'admin' && role !== 'super_admin') {
    return { ok: false, status: 403, error: 'forbidden' };
  }

  return { ok: true };
}

function normaliseCount(data) {
  if (!data) return { pageviews: 0, visitors: 0 };
  if (Array.isArray(data)) {
    return data.reduce(
      (acc, row) => ({
        pageviews: acc.pageviews + Number(row.pageviews || 0),
        visitors: acc.visitors + Number(row.visitors || 0),
      }),
      { pageviews: 0, visitors: 0 }
    );
  }
  return {
    pageviews: Number(data.pageviews || 0),
    visitors: Number(data.visitors || 0),
  };
}

export default async function handler(req, res) {
  setCors(req, res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const auth = await verifyAdmin(req);
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.error });
    return;
  }

  const token = process.env.VERCEL_ANALYTICS_TOKEN?.trim();
  const projectId = process.env.VERCEL_PROJECT_ID?.trim();
  const teamId = process.env.VERCEL_TEAM_ID?.trim();

  const missing = [];
  if (!token) missing.push('VERCEL_ANALYTICS_TOKEN');
  if (!projectId) missing.push('VERCEL_PROJECT_ID');
  if (missing.length) {
    res.status(503).json({
      error: 'analytics_not_configured',
      missing,
      team_missing: !teamId,
    });
    return;
  }

  const until = new Date();
  const since = new Date(until.getTime() - 30 * 24 * 60 * 60 * 1000);

  const baseParams = new URLSearchParams({
    projectId,
    since: since.toISOString(),
    until: until.toISOString(),
  });
  if (teamId) baseParams.set('teamId', teamId);

  const baseHeaders = { Authorization: `Bearer ${token}` };

  try {
    const [countResponse, topResponse] = await Promise.all([
      fetch(`${VERCEL_API}/v1/query/web-analytics/visits/count?${baseParams}`, {
        headers: baseHeaders,
      }),
      fetch(
        `${VERCEL_API}/v1/query/web-analytics/visits/aggregate?${new URLSearchParams({
          ...Object.fromEntries(baseParams),
          by: 'requestPath',
          limit: '10',
        })}`,
        { headers: baseHeaders }
      ),
    ]);

    if (!countResponse.ok) {
      const error = await countResponse.json().catch(() => null);
      const vercelMessage = error?.error?.message || error?.message || '';
      console.error('Vercel Web Analytics count falló:', countResponse.status, vercelMessage || error);
      res.status(502).json({
        error: 'vercel_analytics_failed',
        vercel_status: countResponse.status,
        vercel_message: String(vercelMessage).slice(0, 300),
        team_missing: !teamId,
      });
      return;
    }

    const countJson = await countResponse.json();
    const totals = normaliseCount(countJson?.data);

    let topPages = [];
    if (topResponse.ok) {
      const topJson = await topResponse.json();
      const rows = Array.isArray(topJson?.data) ? topJson.data : [];
      topPages = rows
        .map((row) => ({
          path: row.requestPath || row.route || '/',
          pageviews: Number(
            row.pageviews ?? row.additionalProperties?.pageviews ?? row.count ?? 0
          ),
          visitors: Number(
            row.visitors ?? row.additionalProperties?.visitors ?? 0
          ),
        }))
        .sort((a, b) => b.pageviews - a.pageviews)
        .slice(0, 10);
    }

    res.status(200).json({
      ok: true,
      since: since.toISOString(),
      until: until.toISOString(),
      totals,
      topPages,
    });
  } catch (error) {
    console.error('No se pudieron consultar las estadísticas de Vercel:', error?.message || error);
    res.status(502).json({ error: 'vercel_analytics_unreachable' });
  }
}
