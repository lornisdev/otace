import { inject } from '@vercel/analytics';
import './style.css';
import './catalog.js';

if (import.meta.env.PROD) inject();

const THEME_KEY = 'otace-theme';
const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');

function getPreferredTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
  return 'dark';
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  root.classList.toggle('dark', isDark);
  themeToggle?.setAttribute('aria-pressed', String(isDark));
  themeToggle?.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
}

applyTheme(getPreferredTheme());

themeToggle?.addEventListener('click', () => {
  const next = root.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // The theme still applies for this visit.
  }
});

// Cierra una ficha cuando el foco o el clic salen de su tarjeta.
document.addEventListener('pointerdown', (event) => {
  document.querySelectorAll('.catalog-course-details[open]').forEach((details) => {
    const card = details.closest('.catalog-course');
    if (!card?.contains(event.target)) details.open = false;
  });
});

document.addEventListener('focusout', (event) => {
  const card = event.target.closest?.('.catalog-course');
  if (!card) return;
  if (card.contains(event.relatedTarget)) return;
  const open = card.querySelector('.catalog-course-details[open]');
  if (open) open.open = false;
});

// Abre la ficha del itinerario cuando se entra por un ancla como #itinerarios.
function openHashTarget() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return;

  let target;
  try {
    target = document.getElementById(decodeURIComponent(raw));
  } catch {
    return;
  }
  if (!target) return;

  const details = target.closest('details.catalog-course-details');
  if (details) details.open = true;

  // Al entrar por el ancla de una ficha (p. ej. #formacion-01), abre su detalle.
  const nestedDetails = target.querySelector('details.catalog-course-details');
  if (nestedDetails) nestedDetails.open = true;

  if (raw === 'inteligencia-artificial') {
    document.querySelector('#formacion-ia .catalog-course-details')?.setAttribute('open', '');
  }

  if (details || nestedDetails || raw === 'inteligencia-artificial') {
    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}

window.addEventListener('hashchange', openHashTarget);
openHashTarget();
