/**
 * Envía las consultas del formulario al grupo de Telegram de OTACE.
 *
 * Requiere en Vercel:
 *   TELEGRAM_BOT_TOKEN
 *   TELEGRAM_CHAT_ID
 *
 * El token nunca se expone al navegador. El endpoint queda preparado para
 * añadir email más adelante.
 */

const ALLOWED_ORIGINS = new Set([
  'https://otace-ten.vercel.app',
  'https://lornisdev.github.io',
]);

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

  if (!token) {
    res.status(503).json({ error: 'telegram_not_configured' });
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

  const name = cleanLine(payload.name, LIMITS.name);
  const organization = cleanLine(payload.organization, LIMITS.organization);
  const email = cleanLine(payload.email, LIMITS.email).toLowerCase();
  const phone = cleanLine(payload.phone, LIMITS.phone);
  const interest = cleanLine(payload.interest, LIMITS.interest);
  const message = cleanMessage(payload.message, LIMITS.message);

  if (name.length < 2) {
    res.status(400).json({ error: 'invalid_name' });
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'invalid_email' });
    return;
  }

  if (message.length < 10) {
    res.status(400).json({ error: 'invalid_message' });
    return;
  }

  const text = [
    'Nueva consulta desde la web de OTACE CA',
    '',
    `Nombre: ${name}`,
    `Organización: ${organization || 'No indicada'}`,
    `Correo: ${email}`,
    `Teléfono / WhatsApp: ${phone || 'No indicado'}`,
    `Interés: ${interest || 'No indicado'}`,
    '',
    'Mensaje:',
    message.slice(0, 3300),
    '',
    `Origen: ${cleanLine(payload.source, 40) || 'website'}`,
  ]
    .join('\n')
    .slice(0, 4000);

  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    });

    const telegramData = await telegramResponse.json().catch(() => null);

    if (!telegramResponse.ok || !telegramData?.ok) {
      console.error(
        'Telegram rechazó el mensaje:',
        telegramResponse.status,
        telegramData?.description || 'sin detalle'
      );
      res.status(502).json({
        error: 'telegram_failed',
        detail: telegramData?.description || 'sin detalle',
      });
      return;
    }

    res.status(200).json({ ok: true });
  } catch (error) {
    console.error('No se pudo contactar con la API de Telegram:', error?.message || error);
    res.status(502).json({ error: 'telegram_unreachable', detail: error?.message || 'sin detalle' });
  }
}
