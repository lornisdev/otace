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
