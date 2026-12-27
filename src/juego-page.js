import '@fontsource-variable/manrope';
import '@fontsource-variable/inter';
import { supabase } from './supabase.js';

/*
 * El juego original usa la API del entorno de NotebookLM para guardar su
 * progreso. En el sitio de OTACE lo conectamos a localStorage para que el
 * récord, las insignias y la configuración sobrevivan a la recarga.
 */
const STORAGE_KEY = 'otace_caza_mitos_state_v1';

window.notebookAppApi = {
  async getAppState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn('No se pudo leer el progreso local de Caza-Mitos:', error);
      return null;
    }
  },

  async setAppState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('No se pudo guardar el progreso local de Caza-Mitos:', error);
    }
  },

  triggerFileDownload({ content, contentType = 'text/plain', encoding = 'UTF-8', filename = 'descarga.txt' }) {
    const blob = new Blob([content], { type: `${contentType};charset=${encoding}` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  notifyAppReady() {},
};


/*
 * J-06: cuando termina una misión en modo desafío, enviamos el puntaje al
 * ranking de Supabase. Si no hay sesión, el progreso local sigue funcionando.
 */
window.otaceArcade = {
  async submitScore(run) {
    const status = document.getElementById('go-ranking-status');
    const setMessage = (message, link = false) => {
      if (!status) return;
      if (link) {
        status.innerHTML = `${message} <a href="./recursos.html#ranking-caza-mitos">Ir al ranking</a>`;
      } else {
        status.textContent = message;
      }
    };

    if (!run || run.mode !== 'challenge') {
      setMessage('Modo práctica: este puntaje no participa en el ranking.');
      return;
    }

    if (!supabase) {
      setMessage('El ranking no está disponible en este momento.');
      return;
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) {
        setMessage('Inicia sesión en Recursos para guardar tu puntaje en el ranking.', true);
        return;
      }

      const { error } = await supabase.from('arcade_scores').insert({
        user_id: user.id,
        score: Number(run.score) || 0,
        accuracy: Number(run.accuracy) || 0,
        mode: 'challenge',
        topic: run.topic || 'all',
        myths_destroyed: Number(run.mythsDestroyed) || 0,
        practices_saved: Number(run.practicesSaved) || 0,
        mistakes: Number(run.mistakes) || 0,
      });

      if (error) {
        console.error('No se pudo guardar el puntaje de Caza-Mitos:', error);
        setMessage('No se pudo guardar el puntaje en el ranking. Tu récord local sigue guardado.');
        return;
      }

      setMessage('Puntaje guardado en el ranking de Caza-Mitos.', true);
    } catch (error) {
      console.error('No se pudo enviar el puntaje de Caza-Mitos:', error);
      setMessage('No se pudo guardar el puntaje en el ranking. Tu récord local sigue guardado.');
    }
  },
};

/* -------------------------------------------------------------------------
 * Apariencia, pestañas y configuración de Caza-Mitos.
 * ---------------------------------------------------------------------- */
window.OTACE_ARCADE_CONFIG = { fall_speed: 0.55, can_edit: false };

const THEME_KEY = 'otace-theme';

function currentTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function updateThemeUI() {
  const isDark = currentTheme() === 'dark';
  const label = document.getElementById('game-theme-label');
  if (label) label.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
  const light = document.getElementById('settings-theme-light');
  const dark = document.getElementById('settings-theme-dark');
  if (light) {
    light.classList.toggle('is-selected', !isDark);
    light.setAttribute('aria-pressed', String(!isDark));
  }
  if (dark) {
    dark.classList.toggle('is-selected', isDark);
    dark.setAttribute('aria-pressed', String(isDark));
  }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  try {
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  } catch (error) {
    // El tema sigue funcionando durante la sesión aunque localStorage no esté disponible.
  }
  if (typeof window.loadPaletteFromTokens === 'function') {
    window.loadPaletteFromTokens();
  }
  updateThemeUI();
}

function setGameTab(name) {
  if (!['play', 'log', 'records', 'guide'].includes(name)) return;
  if (name !== 'play' && window.OTACE_ARCADE_STATE?.phase === 'playing') {
    if (typeof window.togglePause === 'function') window.togglePause();
  }
  document.querySelectorAll('[data-game-tab]').forEach((button) => {
    const active = button.dataset.gameTab === name;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('[data-game-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.gamePanel !== name;
  });
  if (name === 'play' && typeof window.resizeCanvas === 'function') {
    window.resizeCanvas();
  }
}

window.otaceArcade.showTab = setGameTab;

async function loadArcadeConfig() {
  if (!supabase) return;
  try {
    const { data, error } = await supabase.rpc('get_arcade_config');
    if (error) {
      const missing = /could not find the function|PGRST202/i.test(`${error.code || ''} ${error.message || ''}`);
      if (!missing) console.error('No se pudo cargar la configuración de Caza-Mitos:', error);
      return;
    }
    const speed = Number(data?.fall_speed);
    if (Number.isFinite(speed) && speed > 0) {
      window.OTACE_ARCADE_CONFIG.fall_speed = speed;
    }
    window.OTACE_ARCADE_CONFIG.can_edit = Boolean(data?.can_edit);
    const group = document.getElementById('game-speed-group');
    if (group) group.hidden = !window.OTACE_ARCADE_CONFIG.can_edit;
    const range = document.getElementById('game-speed-range');
    const output = document.getElementById('game-speed-value');
    if (range && Number.isFinite(speed)) range.value = String(speed);
    if (output && Number.isFinite(speed)) output.textContent = `${Number(speed).toFixed(2)}×`;
  } catch (error) {
    console.warn('No se pudo cargar la configuración de Caza-Mitos:', error);
  }
}

function syncSoundSettings() {
  const label = document.getElementById('btn-sound-label')?.textContent || 'Sonido: ON';
  const button = document.getElementById('game-settings-sound');
  if (button) button.textContent = label;
}

function bindGameChrome() {
  document.getElementById('game-theme-toggle')?.addEventListener('click', () => {
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });

  document.querySelectorAll('[data-game-tab]').forEach((button) => {
    button.addEventListener('click', () => setGameTab(button.dataset.gameTab));
  });

  document.getElementById('settings-theme-light')?.addEventListener('click', () => applyTheme('light'));
  document.getElementById('settings-theme-dark')?.addEventListener('click', () => applyTheme('dark'));

  const speedRange = document.getElementById('game-speed-range');
  const speedOutput = document.getElementById('game-speed-value');
  speedRange?.addEventListener('input', () => {
    const value = Number(speedRange.value);
    if (speedOutput) speedOutput.textContent = `${value.toFixed(2)}×`;
  });

  document.getElementById('game-speed-save')?.addEventListener('click', async () => {
    const status = document.getElementById('game-speed-status');
    if (!supabase || !speedRange) return;
    const value = Number(speedRange.value);
    if (status) status.textContent = 'Guardando velocidad…';
    try {
      const { data, error } = await supabase.rpc('set_arcade_fall_speed', { p_speed: value });
      if (error) {
        console.error('No se pudo guardar la velocidad de caída:', error);
        if (status) status.textContent = 'No se pudo guardar la velocidad.';
        return;
      }
      window.OTACE_ARCADE_CONFIG.fall_speed = Number(data?.fall_speed ?? value);
      if (status) status.textContent = `Velocidad guardada: ${Number(value).toFixed(2)}×.`;
    } catch (error) {
      console.error('No se pudo guardar la velocidad de caída:', error);
      if (status) status.textContent = 'No se pudo guardar la velocidad.';
    }
  });

  document.getElementById('game-settings-sound')?.addEventListener('click', () => {
    if (typeof window.toggleSound === 'function') window.toggleSound();
    syncSoundSettings();
  });

  const dialog = document.getElementById('game-settings');
  const openSettings = async () => {
    if (window.OTACE_ARCADE_STATE?.phase === 'playing') {
      if (typeof window.togglePause === 'function') window.togglePause();
    }
    await loadArcadeConfig();
    syncSoundSettings();
    updateThemeUI();
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
  };
  const closeSettings = () => dialog?.close();

  document.getElementById('game-settings-open')?.addEventListener('click', openSettings);
  document.getElementById('game-settings-close')?.addEventListener('click', closeSettings);
  document.getElementById('game-settings-done')?.addEventListener('click', closeSettings);
  document.getElementById('game-settings-configure')?.addEventListener('click', () => {
    closeSettings();
    if (typeof window.openSetupScreen === 'function') window.openSetupScreen();
  });

  updateThemeUI();
  loadArcadeConfig();
}

bindGameChrome();
