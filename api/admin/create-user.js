/**
 * Crea una cuenta desde el panel de administración.
 *
 * La identidad y el rol se verifican con el token del usuario que llama.
 * Con service_role crea una cuenta confirmada; sin ella envía una invitación.
 * La service_role nunca se envía al navegador.
 *
 * Variables de entorno:
 *   SUPABASE_SERVICE_ROLE_KEY (o SUPABASE_SECRET_KEY)
 *   SUPABASE_URL / VITE_SUPABASE_URL
 *   SUPABASE_ANON_KEY / VITE_SUPABASE_ANON_KEY
 */

const FALLBACK_SUPABASE_URL = 'https://pclntvdmqotqjhiwjpnm.supabase.co';
const FALLBACK_SUPABASE_KEY = 'sb_publishable_rTSKnFdQyC1l9uHcFW_BrQ_oyI7qt6C';
const ALLOWED_ORIGINS = new Set([
  'https://otace-ten.vercel.app',
  'https://lornisdev.github.io',
]);
const RESERVED_EMAILS = new Set([
  'lornisdev@gmail.com',
  'lhervi@yahoo.com',
  'enriquerivero1974@gmail.com',
]);
const ALLOWED_ROLES = new Set(['user', 'admin', 'super_admin']);

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}

function getEnv() {
  return {
    supabaseUrl: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || FALLBACK_SUPABASE_URL,
    supabaseKey:
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      FALLBACK_SUPABASE_KEY,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '',
  };
}

async function verifyCaller(req, env) {
  const authorization = req.headers.authorization;
  if (!env.supabaseUrl || !env.supabaseKey || !authorization?.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }

  const headers = {
    apikey: env.supabaseKey,
    Authorization: authorization,
    'Content-Type': 'application/json',
  };

  const userResponse = await fetch(`${env.supabaseUrl}/auth/v1/user`, { headers });
  if (!userResponse.ok) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }
  const user = await userResponse.json().catch(() => null);
  if (!user?.id) return { ok: false, status: 401, error: 'unauthorized' };

  const roleResponse = await fetch(`${env.supabaseUrl}/rest/v1/rpc/current_user_role`, {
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

  return { ok: true, userId: user.id, role, token: authorization.slice(7) };
}

export default async function handler(req, res) {
  setCors(req, res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const env = getEnv();
  const caller = await verifyCaller(req, env);
  if (!caller.ok) {
    res.status(caller.status).json({ error: caller.error });
    return;
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const requestedRole = String(body.role || 'user').trim();

  if (name.length < 2 || name.length > 120) {
    res.status(400).json({ error: 'invalid_name' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    res.status(400).json({ error: 'invalid_email' });
    return;
  }
  if (password.length < 8 || password.length > 72) {
    res.status(400).json({ error: 'invalid_password' });
    return;
  }
  if (!ALLOWED_ROLES.has(requestedRole)) {
    res.status(400).json({ error: 'invalid_role' });
    return;
  }

  const isSuper = caller.role === 'super_admin';
  if (!isSuper && requestedRole !== 'user') {
    res.status(403).json({ error: 'forbidden_role' });
    return;
  }
  if (!isSuper && RESERVED_EMAILS.has(email)) {
    res.status(403).json({ error: 'reserved_email' });
    return;
  }

  let created = null;
  let invited = false;

  if (env.serviceKey) {
    const adminHeaders = {
      apikey: env.serviceKey,
      Authorization: `Bearer ${env.serviceKey}`,
      'Content-Type': 'application/json',
    };

    const createResponse = await fetch(`${env.supabaseUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
      }),
    });

    created = await createResponse.json().catch(() => null);
    if (!createResponse.ok) {
      const message = String(created?.msg || created?.message || '');
      if (createResponse.status === 422 || /already|registered|exists/i.test(message)) {
        res.status(409).json({ error: 'email_exists' });
        return;
      }
      if (createResponse.status === 400) {
        res.status(400).json({ error: 'invalid_user_data' });
        return;
      }
      console.error('No se pudo crear el usuario en Auth:', createResponse.status, message);
      res.status(502).json({ error: 'auth_create_failed' });
      return;
    }
  } else {
    // Sin service_role, se envía una invitación por el flujo normal de Auth.
    const existingResponse = await fetch(`${env.supabaseUrl}/rest/v1/rpc/admin_list_users`, {
      method: 'POST',
      headers: {
        apikey: env.supabaseKey,
        Authorization: `Bearer ${caller.token}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (existingResponse.ok) {
      const existing = await existingResponse.json().catch(() => []);
      if (Array.isArray(existing) && existing.some((user) => String(user.email || '').toLowerCase() === email)) {
        res.status(409).json({ error: 'email_exists' });
        return;
      }
    }

    const signupResponse = await fetch(`${env.supabaseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: env.supabaseKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        data: { full_name: name },
        redirect_to: 'https://otace-ten.vercel.app/',
      }),
    });
    const signup = await signupResponse.json().catch(() => null);
    if (!signupResponse.ok || !signup?.user?.id) {
      const signupCode = String(signup?.error_code || '');
      const signupMessage = String(signup?.msg || signup?.message || '');
      if (signupResponse.status === 429 || signupCode === 'over_email_send_rate_limit') {
        res.status(429).json({ error: 'email_rate_limited' });
        return;
      }
      if (signupResponse.status === 400 || signupCode === 'email_address_invalid') {
        res.status(400).json({ error: 'invalid_email' });
        return;
      }
      if (signupResponse.status === 422 || /signups? not allowed/i.test(signupMessage)) {
        res.status(403).json({ error: 'signups_disabled' });
        return;
      }
      console.error('No se pudo invitar al usuario:', signupResponse.status, signupMessage);
      res.status(502).json({ error: 'auth_create_failed' });
      return;
    }
    created = signup.user;
    invited = true;
  }

  if (!created?.id) {
    res.status(502).json({ error: 'auth_create_failed' });
    return;
  }

  let roleAssigned = true;
  let warning = null;
  if (isSuper) {
    const roleResponse = await fetch(`${env.supabaseUrl}/rest/v1/rpc/admin_set_role`, {
      method: 'POST',
      headers: {
        apikey: env.supabaseKey,
        Authorization: `Bearer ${caller.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_user_id: created.id, p_role: requestedRole }),
    });
    if (!roleResponse.ok) {
      roleAssigned = false;
      warning = 'role_assignment_failed';
      console.error('Usuario creado, pero no se pudo asignar el rol:', await roleResponse.text());
    }
  }

  res.status(201).json({
    user: {
      id: created.id,
      email: created.email || email,
      display_name: name,
      role: roleAssigned ? requestedRole : 'user',
    },
    invited,
    role_assigned: roleAssigned,
    warning,
  });
}
