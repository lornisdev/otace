import { supabase } from './supabase.js';

const body = document.getElementById('arcade-ranking-body');
const status = document.getElementById('arcade-ranking-status');

if (body && status) {
  const topicNames = {
    all: 'Todos',
    Liderazgo: 'Liderazgo',
    'Agilidad / Kanban': 'Agilidad / Kanban',
    'Sesgos Cognitivos': 'Sesgos Cognitivos',
    Indicadores: 'Indicadores',
  };

  if (!supabase) {
    status.textContent = 'El ranking no está disponible en este momento.';
  } else {
    const { data, error } = await supabase.rpc('get_arcade_leaderboard', { p_limit: 10 });
    if (error) {
      console.error('No se pudo cargar el ranking de Caza-Mitos:', error);
      const missing = /could not find the function|PGRST202/i.test(`${error.code || ''} ${error.message || ''}`);
      status.textContent = missing
        ? 'El ranking de Caza-Mitos estará disponible cuando se aplique su migración.'
        : 'No se pudo cargar el ranking de Caza-Mitos. Inténtalo más tarde.';
      status.dataset.state = missing ? 'info' : 'error';
    } else if (!data || data.length === 0) {
      status.textContent = 'Todavía no hay puntajes en el ranking. ¡Anímate a ser el primero!';
    } else {
      data.forEach((row) => {
        const tr = document.createElement('tr');
        const cells = [
          String(row.place),
          row.display_name || 'Participante',
          String(row.score),
          `${row.accuracy}%`,
          topicNames[row.topic] || row.topic || 'Todos',
        ];
        cells.forEach((value, index) => {
          const td = document.createElement('td');
          td.textContent = value;
          if (index === 2) td.className = 'tabular-nums';
          tr.appendChild(td);
        });
        if (row.is_current_user) tr.className = 'font-semibold';
        body.appendChild(tr);
      });
      status.textContent = '';
    }
  }
}
