import { inject } from '@vercel/analytics';
import './style.css';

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

const stage = document.getElementById('trayectoria');
const summary = document.querySelector('.px-summary');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobile = window.matchMedia('(max-width: 767px)');

let animationFrame = 0;
let enabled = false;

function applyProgress(progress) {
  const p = Math.max(0, Math.min(1, progress));
  const s = Math.max(0, Math.min(1, (p - 0.52) / 0.3));
  stage?.style.setProperty('--p', p.toFixed(3));
  stage?.style.setProperty('--s', s.toFixed(3));
  if (summary) summary.style.pointerEvents = s > 0.45 ? 'auto' : 'none';
}

function update() {
  animationFrame = 0;
  if (!stage || !enabled) return;
  const rect = stage.getBoundingClientRect();
  const distance = stage.offsetHeight - window.innerHeight;
  applyProgress(distance > 0 ? -rect.top / distance : 1);
}

function requestUpdate() {
  if (!enabled || animationFrame) return;
  animationFrame = window.requestAnimationFrame(update);
}

function syncMode() {
  enabled = !mobile.matches && !reducedMotion.matches;
  if (enabled) {
    requestUpdate();
  } else {
    applyProgress(1);
  }
}

if (stage) {
  syncMode();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  mobile.addEventListener('change', syncMode);
  reducedMotion.addEventListener('change', syncMode);
}
