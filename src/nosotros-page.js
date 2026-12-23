import { inject } from '@vercel/analytics';
import './style.css';
import { initCompass } from './compass.js';

if (import.meta.env.PROD) inject();

const THEME_KEY = 'otace-theme';
const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');

function getPreferredTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch (e) {}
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
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
});

initCompass();
