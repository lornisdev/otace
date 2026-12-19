import { supabase } from './supabase.js';

export function initContactForm() {
  const form = document.getElementById('lead-form');
  const fallback = document.getElementById('lead-form-fallback');
  const status = document.getElementById('lead-status');
  const submitButton = document.getElementById('lead-submit');

  if (!form) return;

  // Keep the page useful if the Supabase environment variables are not set.
  if (!supabase) {
    form.hidden = true;
    fallback?.removeAttribute('hidden');
    return;
  }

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
      const { error } = await supabase.from('contact_leads').insert(payload);
      if (error) throw error;

      form.reset();
      setStatus('Gracias. Recibimos tu consulta; te escribiremos pronto.', 'success');
    } catch (error) {
      console.error('No se pudo guardar la consulta:', error);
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
