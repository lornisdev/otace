import '@fontsource-variable/manrope';
import '@fontsource-variable/inter';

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
