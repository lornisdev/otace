/**
 * Brújula de #filosofia.
 *
 * La aguja barre 80° (de 28° a -52°) según el avance del bloque visual de
 * #filosofia por el viewport. El cálculo se hace con getBoundingClientRect y se
 * suaviza con una transición CSS; aquí solo se escriben el ángulo y la lectura HUD.
 */
export function initCompass() {
  const section = document.getElementById('filosofia');
  const compassVisual = section?.querySelector('[data-compass-visual]');
  const needle = document.getElementById('compass-needle');
  const azimuthLabel = document.getElementById('azimuth-label');

  if (!section || !compassVisual || !needle || !azimuthLabel) return;

  const START_ANGLE = 28;
  const SWEEP_ANGLE = 80;
  const END_ANGLE = START_ANGLE - SWEEP_ANGLE;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();

  let frameId = 0;
  let lastLabel = '';

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  function setAngle(angle) {
    const normalized = ((angle % 360) + 360) % 360;
    const formatted = normalized.toFixed(1).padStart(5, '0');
    const direction = angle < 0 ? 'N-NW' : 'N-NE';

    needle.style.transform = `rotate(${angle.toFixed(2)}deg)`;

    const nextLabel = `AZIMUTH: ${formatted}° ${direction}`;
    if (nextLabel !== lastLabel) {
      azimuthLabel.textContent = nextLabel;
      lastLabel = nextLabel;
    }
  }

  function update() {
    if (reducedMotion.matches) return;

    const rect = compassVisual.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

    // El bloque visual de #filosofia entra por abajo (85% del viewport) y
    // alcanza su posición de lectura (25%). Así la rotación se ve completa
    // también en móvil, donde la brújula va debajo del texto.
    const startTop = viewportHeight * 0.85;
    const endTop = viewportHeight * 0.25;
    const progress = clamp((startTop - rect.top) / (startTop - endTop), 0, 1);
    setAngle(START_ANGLE + (END_ANGLE - START_ANGLE) * progress);
  }

  function scheduleUpdate() {
    if (reducedMotion.matches || frameId) return;

    frameId = window.requestAnimationFrame(() => {
      frameId = 0;
      update();
    });
  }

  function handleReducedMotionChange() {
    if (reducedMotion.matches) {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
      setAngle(START_ANGLE);
    } else {
      scheduleUpdate();
    }
  }

  // Estado inicial: 028.0° N-NE; la lectura se mantiene aunque el usuario
  // prefiera movimiento reducido.
  setAngle(START_ANGLE);

  window.addEventListener('scroll', scheduleUpdate, {
    passive: true,
    signal: controller.signal,
  });
  window.addEventListener('resize', scheduleUpdate, { signal: controller.signal });
  reducedMotion.addEventListener?.('change', handleReducedMotionChange, {
    signal: controller.signal,
  });

  const cleanup = () => {
    controller.abort();
    if (frameId) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  window.addEventListener('pagehide', cleanup, {
    once: true,
    signal: controller.signal,
  });

  if (import.meta.hot) import.meta.hot.dispose(cleanup);

  scheduleUpdate();
}
