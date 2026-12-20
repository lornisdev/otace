/**
 * Envía las consultas del formulario a OTACE CA:
 *   - Telegram (grupo de OTACE)
 *   - Email (Resend) a la cuenta configurada
 *
 * Variables de entorno en Vercel:
 *   TELEGRAM_BOT_TOKEN
 *   TELEGRAM_CHAT_ID
 *   RESEND_API_KEY
 *   CONTACT_TO_EMAIL       (opcional; por defecto otace.ca@gmail.com)
 *   CONTACT_FROM_EMAIL     (opcional; por defecto onboarding@resend.dev)
 *
 * Los secretos nunca se exponen al navegador. Vercel recomienda usar una API
 * HTTP para enviar correo en lugar de SMTP directo desde una función.
 */

const ALLOWED_ORIGINS = new Set([
  'https://otace-ten.vercel.app',
  'https://lornisdev.github.io',
]);

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_EMAIL_TO = 'otace.ca@gmail.com';
const DEFAULT_EMAIL_FROM = 'OTACE CA <onboarding@resend.dev>';

const LIMITS = {
  name: 120,
  organization: 160,
  email: 254,
  phone: 40,
  interest: 120,
  message: 4000,
};

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function cleanLine(value, max) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function cleanMessage(value, max) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }

  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }

  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8'));
    } catch {
      return null;
    }
  }

  return null;
}

function buildTelegramText(lead) {
  return [
    'Nueva consulta desde la web de OTACE CA',
    '',
    `Nombre: ${lead.name}`,
    `Organización: ${lead.organization || 'No indicada'}`,
    `Correo: ${lead.email}`,
    `Teléfono / WhatsApp: ${lead.phone || 'No indicado'}`,
    `Interés: ${lead.interest || 'No indicado'}`,
    '',
    'Mensaje:',
    lead.message.slice(0, 3300),
    '',
    `Origen: ${lead.source || 'website'}`,
  ]
    .join('\n')
    .slice(0, 4000);
}

function buildEmailText(lead) {
  return [
    'Nueva consulta desde la web de OTACE CA',
    '',
    `Nombre: ${lead.name}`,
    `Organización: ${lead.organization || 'No indicada'}`,
    `Correo: ${lead.email}`,
    `Teléfono / WhatsApp: ${lead.phone || 'No indicado'}`,
    `Interés: ${lead.interest || 'No indicado'}`,
    '',
    'Mensaje:',
    lead.message,
    '',
    `Origen: ${lead.source || 'website'}`,
  ].join('\n');
}

function buildEmailHtml(lead) {
  const rows = [
    ['Nombre', lead.name],
    ['Organización', lead.organization || 'No indicada'],
    ['Correo', lead.email],
    ['Teléfono / WhatsApp', lead.phone || 'No indicado'],
    ['Interés', lead.interest || 'No indicado'],
  ]
    .map(
      ([label, value]) => `<tr>
<td style="padding:8px 12px 8px 0;color:#42455D;font-size:14px;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
<td style="padding:8px 0;color:#161A30;font-size:14px;vertical-align:top;">${escapeHtml(value)}</td>
</tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px;background:#F7F8FC;font-family:Arial,Helvetica,sans-serif;color:#161A30;">
<div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #D5D8E6;border-radius:12px;overflow:hidden;">
<div style="padding:24px 28px;background:#3C3B6E;color:#FFFFFF;">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;">OTACE CA</p>
<h1 style="margin:0;font-size:22px;line-height:1.3;">Nueva consulta desde la web</h1>
</div>
<div style="padding:24px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">${rows}</table>
<p style="margin:24px 0 8px;color:#42455D;font-size:14px;">Mensaje</p>
<div style="padding:16px;background:#F7F8FC;border:1px solid #E4E7F2;border-radius:8px;color:#161A30;font-size:15px;line-height:1.55;white-space:pre-wrap;">${escapeHtml(lead.message)}</div>
<p style="margin:20px 0 0;color:#42455D;font-size:13px;">Puedes responder directamente a este correo para contactar a ${escapeHtml(lead.name)}.</p>
</div>
</div>
</body>
</html>`;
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

  const rawToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  // Tolerate a pasted 'bot' prefix by mistake without storing it twice in the URL.
  const token = rawToken.replace(/^bot(?=\d)/i, '');
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim() || '-5507254509';

  const resendKey = process.env.RESEND_API_KEY?.trim() || '';
  const emailTo = process.env.CONTACT_TO_EMAIL?.trim() || DEFAULT_EMAIL_TO;
  const emailFrom = process.env.CONTACT_FROM_EMAIL?.trim() || DEFAULT_EMAIL_FROM;

  const hasTelegram = Boolean(token);
  const hasEmail = Boolean(resendKey);

  if (!hasTelegram && !hasEmail) {
    res.status(503).json({ error: 'notifications_not_configured' });
    return;
  }

  const payload = parseBody(req);
  if (!payload) {
    res.status(400).json({ error: 'invalid_json' });
    return;
  }

  // Honeypot: si viene completado, no enviamos nada.
  if (cleanLine(payload.website, 100)) {
    res.status(200).json({ ok: true, skipped: true });
    return;
  }

  const lead = {
    name: cleanLine(payload.name, LIMITS.name),
    organization: cleanLine(payload.organization, LIMITS.organization),
    email: cleanLine(payload.email, LIMITS.email).toLowerCase(),
    phone: cleanLine(payload.phone, LIMITS.phone),
    interest: cleanLine(payload.interest, LIMITS.interest),
    message: cleanMessage(payload.message, LIMITS.message),
    source: cleanLine(payload.source, 40) || 'website',
  };

  if (lead.name.length < 2) {
    res.status(400).json({ error: 'invalid_name' });
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    res.status(400).json({ error: 'invalid_email' });
    return;
  }

  if (lead.message.length < 10) {
    res.status(400).json({ error: 'invalid_message' });
    return;
  }

  const tasks = [];

  if (hasTelegram) {
    tasks.push({
      channel: 'telegram',
      send: async () => {
        const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: buildTelegramText(lead),
            disable_web_page_preview: true,
          }),
        });

        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.ok) {
          throw new Error(data?.description || `Telegram respondió ${response.status}`);
        }
        return data;
      },
    });
  }

  if (hasEmail) {
    tasks.push({
      channel: 'email',
      send: async () => {
        const response = await fetch(RESEND_ENDPOINT, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: emailFrom,
            to: [emailTo],
            reply_to: [lead.email],
            subject: `Nueva consulta web: ${lead.interest || 'Consulta'} — ${lead.name}`.slice(0, 180),
            text: buildEmailText(lead),
            html: buildEmailHtml(lead),
          }),
        });

        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.message || `Resend respondió ${response.status}`);
        }
        return data;
      },
    });
  }

  const results = await Promise.allSettled(tasks.map((task) => task.send()));
  const channels = {};
  const errors = {};

  results.forEach((result, index) => {
    const channel = tasks[index].channel;
    if (result.status === 'fulfilled') {
      channels[channel] = 'sent';
    } else {
      channels[channel] = 'failed';
      errors[channel] = result.reason?.message || 'Error desconocido';
      console.error(`No se pudo notificar por ${channel}:`, errors[channel]);
    }
  });

  if (!results.some((result) => result.status === 'fulfilled')) {
    res.status(502).json({ error: 'notifications_failed', channels, errors });
    return;
  }

  res.status(200).json({ ok: true, channels });
}
