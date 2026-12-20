import { supabase } from './supabase.js';

export function initContactForm() {
  const form = document.getElementById('lead-form');
  const status = document.getElementById('lead-status');
  const submitButton = document.getElementById('lead-submit');

  if (!form) return;

  const notifyEndpoint =
    import.meta.env.VITE_NOTIFY_ENDPOINT ||
    (window.location.hostname.endsWith('github.io')
      ? 'https://otace-ten.vercel.app/api/notify'
      : '/api/notify');

  const notifyLead = async (payload) => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(notifyEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || `No se pudo notificar (${response.status}).`);
      }

      return response.json().catch(() => ({ ok: true }));
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const fields = {
    name: document.getElementById('lead-name'),
    organization: document.getElementById('lead-organization'),
    email: document.getElementById('lead-email'),
    phone: document.getElementById('lead-phone'),
    interest: document.getElementById('lead-interest'),
    message: document.getElementById('lead-message'),
    consent: document.getElementById('lead-consent'),
    website: document.getElementById('lead-website'),
  };

  const setStatus = (message, state = 'info') => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
  };

  Object.values(fields).forEach((field) => {
    field?.addEventListener('input', () => {
      if (field.setCustomValidity) field.setCustomValidity('');
      if (status) status.textContent = '';
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!submitButton || submitButton.disabled) return;

    const payload = {
      name: fields.name.value.trim(),
      organization: fields.organization.value.trim() || null,
      email: fields.email.value.trim().toLowerCase(),
      phone: fields.phone.value.trim() || null,
      interest: fields.interest.value || null,
      message: fields.message.value.trim(),
      source: 'website',
      consent: true,
    };

    // Bots tend to complete every field, including the hidden one.
    if (fields.website.value.trim()) {
      form.reset();
      setStatus('Gracias. Recibimos tu consulta; te escribiremos pronto.', 'success');
      return;
    }

    if (payload.name.length < 2) {
      fields.name.setCustomValidity('Escribe tu nombre completo.');
    }
    if (payload.message.length < 10) {
      fields.message.setCustomValidity('Cuéntanos un poco más sobre tu necesidad.');
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const originalLabel = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Enviando…';
    form.setAttribute('aria-busy', 'true');
    setStatus('Enviando tu consulta…');

    try {
      const databaseRequest = supabase
        ? supabase.from('contact_leads').insert(payload)
        : Promise.resolve({ error: null });
      const [databaseResult, notifyResult] = await Promise.allSettled([
        databaseRequest,
        notifyLead(payload),
      ]);

      const databaseOk =
        databaseResult.status === 'fulfilled' && !databaseResult.value?.error;
      const notifyOk = notifyResult.status === 'fulfilled';

      if (!databaseOk) {
        console.error(
          'No se pudo guardar la consulta:',
          databaseResult.status === 'fulfilled'
            ? databaseResult.value?.error
            : databaseResult.reason
        );
      }

      if (!notifyOk) {
        console.error('No se pudo notificar la consulta:', notifyResult.reason);
      }

      if (!databaseOk && !notifyOk) {
        throw new Error('No se pudo guardar ni notificar la consulta.');
      }

      form.reset();
      setStatus('Gracias. Recibimos tu consulta; te escribiremos pronto.', 'success');
    } catch (error) {
      console.error('No se pudo enviar la consulta:', error);
      setStatus(
        'No pudimos enviar tu consulta. Inténtalo de nuevo o escríbenos por WhatsApp.',
        'error'
      );
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalLabel;
      form.removeAttribute('aria-busy');
    }
  });
}
