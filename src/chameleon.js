/**
 * Camaleón de #formaciones.
 *
 * Replica el efecto del demo adjunto: la foto se recolorea por oleadas desde
 * la cabeza y el halo del panel pasa de cian a rojo. El canvas conserva las
 * escamas porque solo se transforman los píxeles con color y brillo.
 */
export function initChameleon() {
  const figure = document.querySelector('[data-chameleon]');
  const panel = document.getElementById('chameleon-panel');
  const canvas = document.getElementById('chameleon-canvas');

  if (!figure || !panel || !canvas) return;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const slider = document.getElementById('chameleon-intensity');
  const percent = document.getElementById('chameleon-percent');
  const excite = document.getElementById('chameleon-excite');
  const relax = document.getElementById('chameleon-relax');

  if (!ctx || !slider || !percent || !excite || !relax) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const SPREAD = 0.45;
  const IMAGE_SRC = './assets/formaciones/chameleon.webp';
  const HUE_MAP = [
    [0, 12],
    [40, 30],
    [60, 46],
    [100, 50],
    [150, 48],
    [172, 2],
    [200, -3],
    [260, -4],
    [360, 12],
  ];

  const image = new Image();
  let W = 0;
  let H = 0;
  let base;
  let out;
  let idx;
  let H0;
  let S0;
  let V0;
  let HT;
  let ST;
  let VT;
  let M;
  let DL;
  let P = 0;
  let ready = false;
  let rafId = 0;
  let autoTimer = 0;
  let isVisible = false;
  let hasAutoPlayed = false;

  const ss = (a, b, x) => {
    x = (x - a) / (b - a);
    x = x < 0 ? 0 : x > 1 ? 1 : x;
    return x * x * (3 - 2 * x);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  function hash(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function valueNoise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);

    return lerp(
      lerp(hash(xi, yi), hash(xi + 1, yi), u),
      lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
      v
    );
  }

  function fbm(x, y) {
    return 0.55 * valueNoise(x, y) + 0.3 * valueNoise(x * 2.1, y * 2.1) + 0.15 * valueNoise(x * 4.3, y * 4.3);
  }

  function targetHue(h) {
    for (let i = 1; i < HUE_MAP.length; i += 1) {
      if (h <= HUE_MAP[i][0]) {
        return lerp(HUE_MAP[i - 1][1], HUE_MAP[i][1], (h - HUE_MAP[i - 1][0]) / (HUE_MAP[i][0] - HUE_MAP[i - 1][0]));
      }
    }
    return 12;
  }

  function setControlsDisabled(disabled) {
    excite.disabled = disabled;
    relax.disabled = disabled;
    slider.disabled = disabled;
  }

  function render() {
    if (!ready) return;

    const o = out.data;
    const pw = P * (1 + SPREAD);

    for (let k = 0; k < idx.length; k += 1) {
      const i = idx[k];
      const mask = M[i];

      let t = (pw - DL[i]) / SPREAD;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      t = t * t * (3 - 2 * t);

      let h = lerp(H0[i], HT[i], t);
      let s = lerp(S0[i], ST[i], t);
      let v = lerp(V0[i], VT[i], t);
      h = ((h % 360) + 360) % 360;

      const c = v * s;
      const hp = h / 60;
      const x = c * (1 - Math.abs((hp % 2) - 1));
      const m = v - c;
      let r = 0;
      let g = 0;
      let b = 0;

      if (hp < 1) {
        r = c;
        g = x;
      } else if (hp < 2) {
        r = x;
        g = c;
      } else if (hp < 3) {
        g = c;
        b = x;
      } else if (hp < 4) {
        g = x;
        b = c;
      } else if (hp < 5) {
        r = x;
        b = c;
      } else {
        r = c;
        b = x;
      }

      const factor = t > 0 ? mask : 0;
      const j = i * 4;
      o[j] = lerp(base.data[j], (r + m) * 255, factor);
      o[j + 1] = lerp(base.data[j + 1], (g + m) * 255, factor);
      o[j + 2] = lerp(base.data[j + 2], (b + m) * 255, factor);
    }

    ctx.putImageData(out, 0, 0);

    const e = ss(0, 1, P);
    panel.style.setProperty(
      '--chameleon-glow',
      `${Math.round(lerp(20, 205, e))},${Math.round(lerp(150, 55, e))},${Math.round(lerp(190, 30, e))}`
    );
    slider.value = Math.round(P * 1000);
    percent.textContent = `${Math.round(P * 100)} %`;
  }

  function initialize() {
    W = image.naturalWidth;
    H = image.naturalHeight;
    if (!W || !H) return;

    canvas.width = W;
    canvas.height = H;
    ctx.drawImage(image, 0, 0);

    base = ctx.getImageData(0, 0, W, H);
    out = ctx.createImageData(W, H);
    out.data.set(base.data);

    const d = base.data;
    const list = [];
    const hx = 0.36 * W;
    const hy = 0.2 * H;
    const maxD = Math.hypot(W, H) * 0.85;

    H0 = new Float32Array(W * H);
    S0 = new Float32Array(W * H);
    V0 = new Float32Array(W * H);
    HT = new Float32Array(W * H);
    ST = new Float32Array(W * H);
    VT = new Float32Array(W * H);
    M = new Float32Array(W * H);
    DL = new Float32Array(W * H);

    for (let i = 0; i < W * H; i += 1) {
      const x = i % W;
      const y = (i / W) | 0;
      const r = d[i * 4] / 255;
      const g = d[i * 4 + 1] / 255;
      const b = d[i * 4 + 2] / 255;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      const df = mx - mn;
      const v = mx;
      const s = mx ? df / mx : 0;
      let h = 0;

      if (df) {
        if (mx === r) h = ((g - b) / df) % 6;
        else if (mx === g) h = (b - r) / df + 2;
        else h = (r - g) / df + 4;
        h *= 60;
        if (h < 0) h += 360;
      }

      const m = Math.max(ss(0.3, 0.55, s), ss(0.5, 0.75, v)) * ss(0.1, 0.2, v);
      if (m < 0.01 || d[i * 4 + 3] < 10) continue;

      H0[i] = h;
      S0[i] = s;
      V0[i] = v;
      M[i] = m;

      const lw = 1 - ss(0.12, 0.28, s);
      let ht = targetHue(h);
      let st = Math.min(1, s * 0.4 + 0.62);
      let vt = v * (1 - 0.1 * ss(150, 175, h));

      if (lw > 0) {
        const cream = v > 0.6;
        ht = lerp(ht, cream ? 48 : 8, lw);
        st = lerp(st, cream ? 0.55 : 0.72, lw);
        vt = lerp(vt, cream ? v : v * 0.85, lw);
      }

      HT[i] = ht;
      ST[i] = st;
      VT[i] = vt;

      const nx = x / W;
      const ny = y / H;
      const n = fbm(nx * 5 + 3, ny * 5 + 7);
      DL[i] = Math.min(1, Math.hypot(x - hx, y - hy) / maxD) * 0.7 + n * 0.3;
      list.push(i);
    }

    idx = Int32Array.from(list);
    ready = true;
    panel.classList.add('is-ready');
    setControlsDisabled(false);
    render();
    maybeAutoPlay();
  }

  function play(target) {
    if (!ready) return;

    window.cancelAnimationFrame(rafId);
    const from = P;
    const duration = Math.max(600, Math.abs(target - from) * 9000);
    const t0 = performance.now();

    if (reducedMotion.matches) {
      P = target;
      render();
      return;
    }

    function step(now) {
      const k = Math.min(1, (now - t0) / duration);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      P = lerp(from, target, e);
      render();
      if (k < 1) rafId = window.requestAnimationFrame(step);
      else rafId = 0;
    }

    rafId = window.requestAnimationFrame(step);
  }

  function maybeAutoPlay() {
    if (hasAutoPlayed || reducedMotion.matches || !ready || !isVisible) return;

    hasAutoPlayed = true;
    autoTimer = window.setTimeout(() => {
      autoTimer = 0;
      play(1);
    }, 800);
  }

  function takeManualControl() {
    hasAutoPlayed = true;
    window.clearTimeout(autoTimer);
    autoTimer = 0;
  }

  function handleReducedMotionChange() {
    if (reducedMotion.matches) {
      window.clearTimeout(autoTimer);
      autoTimer = 0;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else {
      maybeAutoPlay();
    }
  }

  setControlsDisabled(true);
  image.addEventListener('load', initialize, { once: true, signal: controller.signal });
  image.decoding = 'async';
  image.src = IMAGE_SRC;

  excite.addEventListener(
    'click',
    () => {
      takeManualControl();
      play(1);
    },
    { signal: controller.signal }
  );
  relax.addEventListener(
    'click',
    () => {
      takeManualControl();
      play(0);
    },
    { signal: controller.signal }
  );
  slider.addEventListener(
    'input',
    () => {
      if (!ready) return;
      takeManualControl();
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      P = Number(slider.value) / 1000;
      render();
    },
    { signal: controller.signal }
  );

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        isVisible = entry.isIntersecting;
        if (isVisible) maybeAutoPlay();
      }
    },
    { threshold: 0.45 }
  );
  visibilityObserver.observe(figure);

  reducedMotion.addEventListener?.('change', handleReducedMotionChange, { signal: controller.signal });

  const cleanup = () => {
    controller.abort();
    visibilityObserver.disconnect();
    window.clearTimeout(autoTimer);
    autoTimer = 0;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  window.addEventListener('pagehide', cleanup, { once: true, signal: controller.signal });
  if (import.meta.hot) import.meta.hot.dispose(cleanup);
}
