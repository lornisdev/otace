import { initContactForm } from './contact-form.js';

initContactForm();

const THEME_KEY = 'otace-theme';
const root = document.documentElement;

/* -------------------------------------------------------------------------- */
/* Theme                                                                      */
/* -------------------------------------------------------------------------- */

const themeToggle = document.getElementById('theme-toggle');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function getPreferredTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
  return systemDark.matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  root.classList.toggle('dark', isDark);

  if (themeToggle) {
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    themeToggle.setAttribute('title', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  }
}

function setTheme(theme, persist = true) {
  applyTheme(theme);
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // The visual theme still applies for this visit.
    }
  }
}

applyTheme(getPreferredTheme());

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    setTheme(root.classList.contains('dark') ? 'light' : 'dark');
  });
}

systemDark.addEventListener?.('change', (event) => {
  let hasStoredPreference = false;
  try {
    hasStoredPreference = localStorage.getItem(THEME_KEY) !== null;
  } catch {
    // Keep the current theme.
  }
  if (!hasStoredPreference) applyTheme(event.matches ? 'dark' : 'light');
});

/* -------------------------------------------------------------------------- */
/* Mobile navigation                                                           */
/* -------------------------------------------------------------------------- */

const menuBtn = document.getElementById('mobile-menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');
const iconOpen = document.getElementById('icon-menu-open');
const iconClose = document.getElementById('icon-menu-close');

function setMenuOpen(open) {
  if (!menuBtn || !mobileMenu) return;
  menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  menuBtn.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
  mobileMenu.hidden = !open;
  iconOpen?.classList.toggle('hidden', open);
  iconClose?.classList.toggle('hidden', !open);
}

if (menuBtn && mobileMenu) {
  menuBtn.addEventListener('click', () => {
    setMenuOpen(menuBtn.getAttribute('aria-expanded') !== 'true');
  });

  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      menuBtn.focus();
    }
  });

  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  desktopQuery.addEventListener?.('change', (event) => {
    if (event.matches) setMenuOpen(false);
  });
}

/* -------------------------------------------------------------------------- */
/* Exclusive accordion                                                        */
/* -------------------------------------------------------------------------- */

const allDetails = Array.from(document.querySelectorAll('details[name="otace-exclusive"]'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

allDetails.forEach((detail) => {
  detail.classList.add('otace-details');

  detail.querySelectorAll('li').forEach((item, index) => {
    item.style.setProperty('--item-idx', String(index));
  });

  detail.addEventListener('toggle', () => {
    if (!detail.open) return;

    // JS fallback for browsers without native same-name <details> exclusivity.
    allDetails.forEach((other) => {
      if (other !== detail && other.open) other.open = false;
    });

    if (reducedMotion.matches || !detail.querySelector(':scope > div')?.animate) return;

    const panel = detail.querySelector(':scope > div');
    panel.style.overflow = 'hidden';
    const targetHeight = panel.scrollHeight;
    const animation = panel.animate(
      [
        { maxHeight: '0px', opacity: 0 },
        { maxHeight: `${targetHeight}px`, opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );

    animation.onfinish = () => {
      panel.style.overflow = '';
    };
  });
});

/* -------------------------------------------------------------------------- */
/* Current section in the primary navigation                                  */
/* -------------------------------------------------------------------------- */

const primaryNavLinks = Array.from(document.querySelectorAll('nav[aria-label="Navegación principal"] .nav-link'));
const header = document.querySelector('header');
const sections = ['inicio', 'quienes-somos', 'filosofia', 'formaciones', 'contactanos']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

function updateCurrentSection() {
  if (!primaryNavLinks.length || !sections.length) return;

  const offset = (header?.getBoundingClientRect().height ?? 72) + 96;
  let currentId = sections[0].id;

  for (const section of sections) {
    if (section.getBoundingClientRect().top <= offset) currentId = section.id;
  }

  primaryNavLinks.forEach((link) => {
    if (link.getAttribute('href') === `#${currentId}`) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

let navFrame = 0;
function scheduleNavUpdate() {
  if (navFrame) return;
  navFrame = window.requestAnimationFrame(() => {
    navFrame = 0;
    updateCurrentSection();
  });
}

window.addEventListener('scroll', scheduleNavUpdate, { passive: true });
window.addEventListener('resize', scheduleNavUpdate);
updateCurrentSection();

/* -------------------------------------------------------------------------- */
/* Radar illustration                                                         */
/* -------------------------------------------------------------------------- */

const radarPolygon = document.getElementById('radar-capability-poly');
const radarVertices = document.querySelectorAll('.radar-vertex');
const radarBar = document.getElementById('radar-growth-bar');
const radarTrack = document.getElementById('radar-growth-track');
const radarStageLabel = document.getElementById('radar-stage-label');

if (radarPolygon && radarVertices.length === 6 && radarBar && radarTrack && radarStageLabel) {
  const cx = 230;
  const cy = 195;
  const angles = [-90, -30, 30, 90, 150, 210].map((deg) => (deg * Math.PI) / 180);
  const stages = [
    { name: 'Diagnóstico', progress: 28, radii: [46, 42, 48, 44, 40, 45] },
    { name: 'Formación modular', progress: 54, radii: [72, 66, 74, 68, 64, 70] },
    { name: 'Acompañamiento', progress: 78, radii: [94, 90, 92, 88, 86, 90] },
    { name: 'Excelencia 360', progress: 100, radii: [110, 110, 102, 110, 110, 100] },
  ];

  function renderRadar(radii, progress, labelText) {
    const points = radii.map((radius, index) => {
      const x = (cx + radius * Math.cos(angles[index])).toFixed(1);
      const y = (cy + radius * Math.sin(angles[index])).toFixed(1);
      radarVertices[index].setAttribute('cx', x);
      radarVertices[index].setAttribute('cy', y);
      return `${x},${y}`;
    });

    radarPolygon.setAttribute('points', points.join(' '));
    radarBar.style.width = `${Math.round(progress)}%`;
    radarTrack.setAttribute('aria-valuenow', String(Math.round(progress)));
    radarTrack.setAttribute('aria-valuetext', labelText);
    radarStageLabel.textContent = labelText;
  }

  const finalStage = stages[stages.length - 1];

  if (reducedMotion.matches) {
    renderRadar(finalStage.radii, finalStage.progress, finalStage.name);
  } else {
    const transitionMs = 1400;
    const holdMs = 700;
    const stepMs = transitionMs + holdMs;
    let startedAt = null;

    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function tick(timestamp) {
      if (startedAt === null) startedAt = timestamp;
      const elapsed = timestamp - startedAt;

      if (elapsed >= stepMs * stages.length) {
        renderRadar(finalStage.radii, finalStage.progress, finalStage.name);
        return;
      }

      const index = Math.min(Math.floor(elapsed / stepMs), stages.length - 1);
      const local = elapsed - index * stepMs;
      const from = stages[index];
      const to = stages[Math.min(index + 1, stages.length - 1)];

      if (local <= transitionMs) {
        const t = easeInOut(local / transitionMs);
        const radii = from.radii.map((value, i) => value + (to.radii[i] - value) * t);
        const progress = from.progress + (to.progress - from.progress) * t;
        renderRadar(radii, progress, t > 0.55 ? to.name : from.name);
      } else {
        renderRadar(to.radii, to.progress, to.name);
      }

      window.requestAnimationFrame(tick);
    }

    renderRadar(stages[0].radii, stages[0].progress, stages[0].name);
    window.requestAnimationFrame(tick);
  }
}
