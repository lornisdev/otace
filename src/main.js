import { inject } from '@vercel/analytics';
import { initContactForm } from './contact-form.js';
import { initTestimonials } from './testimonials.js';
import { initCompass } from './compass.js';
import { initChameleon } from './chameleon.js';
import { initAuthUI } from './auth.js';
import './catalog.js';

if (import.meta.env.PROD) inject();

initAuthUI();
if (document.getElementById('trivia')) {
  import('./trivia.js').then(({ initTrivia }) => initTrivia());
}
if (document.getElementById('admin')) {
  import('./admin.js').then(({ initAdmin }) => initAdmin());
}
initContactForm();
initTestimonials();
initCompass();
initChameleon();

const THEME_KEY = 'otace-theme';
const root = document.documentElement;

/* -------------------------------------------------------------------------- */
/* Catálogo: nueva pestaña en escritorio                                      */
/* -------------------------------------------------------------------------- */

const catalogLinks = document.querySelectorAll('a[data-catalog-new-tab]');
const desktopQuery = window.matchMedia('(min-width: 1024px)');

function syncCatalogLinkTargets() {
  catalogLinks.forEach((link) => {
    if (desktopQuery.matches) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener');
    } else {
      link.removeAttribute('target');
      link.removeAttribute('rel');
    }
  });
}

syncCatalogLinkTargets();
desktopQuery.addEventListener?.('change', syncCatalogLinkTargets);

/* -------------------------------------------------------------------------- */
/* Theme                                                                      */
/* -------------------------------------------------------------------------- */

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
const radarStageLabel = document.getElementById('radar-stage-label');
const radarRange = document.getElementById('radar-control');
const radarModeButton = document.getElementById('radar-scroll-mode');
const radarHint = document.getElementById('radar-hint');
const radarCard = document.getElementById('radar-card');
const heroSection = document.getElementById('inicio');
const heroSticky = document.getElementById('hero-sticky');
const scrollDrivenQuery = window.matchMedia('(min-width: 1024px) and (min-height: 700px), (min-width: 768px) and (min-height: 1000px)');

if (
  radarPolygon &&
  radarVertices.length === 6 &&
  radarStageLabel &&
  radarRange &&
  radarCard &&
  heroSection &&
  heroSticky
) {
  const cx = 230;
  const cy = 195;
  const angles = [-90, -30, 30, 90, 150, 210].map((deg) => (deg * Math.PI) / 180);
  const scrollMin = 28;
  const scrollMax = 100;

  // The same visual path used by the original one-time animation, now mapped
  // to a continuous 0-100 control. The 28 mark is the diagnostic starting point.
  const anchors = [
    { value: 0, radii: [30, 28, 32, 30, 26, 30] },
    { value: 28, radii: [46, 42, 48, 44, 40, 45] },
    { value: 54, radii: [72, 66, 74, 68, 64, 70] },
    { value: 78, radii: [94, 90, 92, 88, 86, 90] },
    { value: 100, radii: [110, 110, 102, 110, 110, 100] },
  ];

  let manualMode = false;
  let radarFrame = 0;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  function stageFor(value) {
    if (value < 34) return 'Diagnóstico';
    if (value < 61) return 'Formación modular';
    if (value < 84) return 'Acompañamiento';
    return 'Excelencia 360';
  }

  function radiiFor(value) {
    const upperIndex = anchors.findIndex((anchor) => anchor.value >= value);
    if (upperIndex <= 0) return anchors[0].radii;

    const lower = anchors[upperIndex - 1];
    const upper = anchors[upperIndex];
    const segment = (value - lower.value) / (upper.value - lower.value);

    return lower.radii.map((radius, index) => {
      const finalRadius = upper.radii[index];
      return radius + (finalRadius - radius) * clamp(segment, 0, 1);
    });
  }

  function renderRadar(radii) {
    const points = radii.map((radius, index) => {
      const x = (cx + radius * Math.cos(angles[index])).toFixed(1);
      const y = (cy + radius * Math.sin(angles[index])).toFixed(1);
      radarVertices[index].setAttribute('cx', x);
      radarVertices[index].setAttribute('cy', y);
      return `${x},${y}`;
    });

    radarPolygon.setAttribute('points', points.join(' '));
  }

  function applyRadarValue(value) {
    const current = clamp(Math.round(value), 0, 100);
    const currentStage = stageFor(current);

    renderRadar(radiiFor(current));
    radarRange.value = String(current);
    radarRange.style.setProperty('--radar-progress', `${current}%`);
    radarRange.setAttribute('aria-valuetext', `${currentStage}, ${current} %`);
    radarStageLabel.textContent = currentStage;
  }

  function progressFromScroll() {
    if (reducedMotion.matches) return scrollMax;

    // Desktop/tablet: the hero is pinned for ~40vh while the graph grows.
    if (scrollDrivenQuery.matches) {
      const scrollableDistance = heroSection.offsetHeight - heroSticky.offsetHeight;

      if (scrollableDistance > 1) {
        const headerHeight = header?.offsetHeight ?? 0;
        const start = heroSection.offsetTop - headerHeight;
        const ratio = clamp((window.scrollY - start) / scrollableDistance, 0, 1);
        return scrollMin + ratio * (scrollMax - scrollMin);
      }
    }

    // Mobile / short viewports: start at the diagnostic mark and reach the
    // complete model while the radar card has risen into the upper viewport.
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const cardTop = radarCard.getBoundingClientRect().top + window.scrollY;
    const end = cardTop - viewportHeight * 0.22;
    if (end <= 1) return scrollMax;
    const ratio = clamp(window.scrollY / end, 0, 1);
    return scrollMin + ratio * (scrollMax - scrollMin);
  }

  function setRadarMode(isManual) {
    manualMode = isManual;

    if (radarModeButton) radarModeButton.hidden = !isManual;
    if (!radarHint) return;

    if (isManual) {
      radarHint.textContent = 'Control manual';
    } else if (reducedMotion.matches) {
      radarHint.textContent = 'Arrastra la barra para explorar el modelo.';
    } else {
      radarHint.textContent = 'Arrastra la barra o baja la página.';
    }
  }

  function updateRadarFromScroll() {
    if (manualMode || reducedMotion.matches) return;
    applyRadarValue(progressFromScroll());
  }

  function scheduleRadarUpdate() {
    if (manualMode || reducedMotion.matches || radarFrame) return;
    radarFrame = window.requestAnimationFrame(() => {
      radarFrame = 0;
      updateRadarFromScroll();
    });
  }

  radarRange.addEventListener('pointerdown', () => {
    setRadarMode(true);
  });

  radarRange.addEventListener('input', () => {
    setRadarMode(true);
    applyRadarValue(Number(radarRange.value));
  });

  radarModeButton?.addEventListener('click', () => {
    setRadarMode(false);
    applyRadarValue(progressFromScroll());
    radarRange.focus();
  });

  window.addEventListener('scroll', scheduleRadarUpdate, { passive: true });
  window.addEventListener('resize', scheduleRadarUpdate);
  scrollDrivenQuery.addEventListener?.('change', scheduleRadarUpdate);
  reducedMotion.addEventListener?.('change', () => {
    if (reducedMotion.matches) {
      setRadarMode(false);
      applyRadarValue(scrollMax);
    } else {
      scheduleRadarUpdate();
    }
  });

  setRadarMode(false);
  applyRadarValue(reducedMotion.matches ? scrollMax : progressFromScroll());
}
