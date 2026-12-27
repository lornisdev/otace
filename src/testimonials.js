/*
  TESTIMONIOS DEL PROTOTIPO
  ------------------------------------------------------------------
  Edita quote, name y role cuando tengas el testimonio real.
  Cambia placeholder a false cuando el testimonio sea real y tenga
  autorización para publicarse. Si todos son reales, el aviso y los
  asteriscos desaparecen automáticamente.
*/
export const testimonials = [
  {
    quote:
      'Nos ayudó a ordenar conversaciones que teníamos pendientes. Salimos con acuerdos más claros y un lenguaje común.',
    name: 'Ana M.',
    role: 'Gerente de operaciones',
    placeholder: true,
  },
  {
    quote:
      'La sesión se sintió práctica y cerca de nuestro día a día. Revisamos casos reales y cada persona se llevó una acción concreta.',
    name: 'Carlos R.',
    role: 'Líder de proyecto',
    placeholder: true,
  },
  {
    quote:
      'Escucharon primero y ajustaron el taller a nuestra forma de trabajar. Eso hizo que la participación fuera más natural.',
    name: 'Laura P.',
    role: 'Coordinadora de equipos',
    placeholder: true,
  },
];

function initials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function initTestimonials() {
  const container = document.getElementById('testimonials-list');
  if (!container) return;

  const note = document.getElementById('testimonials-note');
  const asterisk = document.getElementById('testimonials-asterisk');
  const hasPlaceholders = testimonials.some((item) => item.placeholder);

  if (note) note.hidden = !hasPlaceholders;
  if (asterisk) asterisk.hidden = !hasPlaceholders;

  container.innerHTML = '';
  testimonials.forEach((item) => {
    const figure = document.createElement('figure');
    figure.className = 'testimonial-card';

    const quote = document.createElement('blockquote');
    quote.className = 'testimonial-quote';
    quote.textContent = `“${item.quote}”`;

    const caption = document.createElement('figcaption');
    caption.className = 'testimonial-author';

    const avatar = document.createElement('span');
    avatar.className = 'testimonial-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = initials(item.name);

    const meta = document.createElement('span');
    meta.className = 'testimonial-meta';

    const name = document.createElement('span');
    name.className = 'testimonial-name';
    name.textContent = item.name;

    if (item.placeholder) {
      const mark = document.createElement('sup');
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = '*';
      name.appendChild(mark);
    }

    const role = document.createElement('span');
    role.className = 'testimonial-role';
    role.textContent = item.role;

    meta.append(name, role);
    caption.append(avatar, meta);
    figure.append(quote, caption);
    container.appendChild(figure);
  });
}
