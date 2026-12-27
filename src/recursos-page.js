import { supabase } from './supabase.js';

const arcadeBody = document.getElementById('arcade-ranking-body');
const arcadeStatus = document.getElementById('arcade-ranking-status');
const triviaBody = document.getElementById('hub-trivia-body');
const triviaStatus = document.getElementById('hub-trivia-status');
const triviaTopic = document.getElementById('hub-trivia-topic');
const triviaCount = document.getElementById('hub-trivia-count');

const topicNames = {
  all: 'Todos',
  Liderazgo: 'Liderazgo',
  'Agilidad / Kanban': 'Agilidad / Kanban',
  'Sesgos Cognitivos': 'Sesgos Cognitivos',
  Indicadores: 'Indicadores',
};

function formatTime(ms) {
  const secondsTotal = Math.max(0, Number(ms) || 0) / 1000;
  if (secondsTotal < 60) return `${secondsTotal.toFixed(1)} s`;
  const minutes = Math.floor(secondsTotal / 60);
  const seconds = Math.round(secondsTotal % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

async function loadArcadeRanking() {
  if (!arcadeBody || !arcadeStatus) return;
  if (!supabase) {
    arcadeStatus.textContent = 'El ranking no está disponible en este momento.';
    return;
  }

  const { data, error } = await supabase.rpc('get_arcade_leaderboard', { p_limit: 10 });
  if (error) {
    console.error('No se pudo cargar el ranking de Caza-Mitos:', error);
    const missing = /could not find the function|PGRST202/i.test(`${error.code || ''} ${error.message || ''}`);
    arcadeStatus.textContent = missing
      ? 'El ranking de Caza-Mitos estará disponible cuando se aplique su migración.'
      : 'No se pudo cargar el ranking de Caza-Mitos. Inténtalo más tarde.';
    arcadeStatus.dataset.state = missing ? 'info' : 'error';
    return;
  }

  if (!data || data.length === 0) {
    arcadeStatus.textContent = 'Todavía no hay puntajes en el ranking. ¡Anímate a ser el primero!';
    return;
  }

  arcadeBody.innerHTML = '';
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
    arcadeBody.appendChild(tr);
  });
  arcadeStatus.textContent = '';
}

async function loadTriviaRows() {
  if (!triviaBody || !triviaStatus || !triviaTopic) return;
  const topic = triviaTopic.value;
  const count = Number(triviaCount?.value || 6);
  if (!topic) return;
  triviaStatus.textContent = 'Cargando ranking…';

  const { data, error } = await supabase.rpc('get_trivia_leaderboard_period', {
    p_topic: topic,
    p_question_count: count,
    p_period: 'all',
    p_limit: 10,
  });

  if (error) {
    console.error('No se pudo cargar el ranking de trivia:', error);
    triviaBody.innerHTML = '';
    triviaStatus.textContent = 'No se pudo cargar el ranking de trivia.';
    triviaStatus.dataset.state = 'error';
    return;
  }

  triviaBody.innerHTML = '';
  if (!data || data.length === 0) {
    triviaStatus.textContent = 'Todavía no hay participantes en este ranking.';
    return;
  }

  data.forEach((row) => {
    const tr = document.createElement('tr');
    [
      String(row.place),
      row.display_name || 'Participante',
      `${row.score}/${count}`,
      formatTime(row.total_time_ms),
    ].forEach((value) => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });
    if (row.is_current_user) tr.className = 'font-semibold';
    triviaBody.appendChild(tr);
  });
  triviaStatus.textContent = '';
}

async function loadTriviaRanking(session) {
  if (!triviaBody || !triviaStatus || !triviaTopic) return;
  if (!supabase || !session) {
    triviaStatus.textContent = 'Inicia sesión para ver el ranking de la trivia.';
    if (triviaTopic) triviaTopic.disabled = true;
    if (triviaCount) triviaCount.disabled = true;
    return;
  }

  const { data: topics, error } = await supabase
    .from('trivia_topics')
    .select('slug, name')
    .order('sort_order', { ascending: true });

  if (error || !topics || topics.length === 0) {
    console.error('No se pudieron cargar los temas de trivia:', error);
    triviaStatus.textContent = 'No se pudo cargar el ranking de trivia.';
    triviaStatus.dataset.state = 'error';
    return;
  }

  triviaTopic.innerHTML = '';
  topics.forEach((topic) => {
    const option = document.createElement('option');
    option.value = topic.slug;
    option.textContent = topic.name;
    triviaTopic.appendChild(option);
  });
  triviaTopic.disabled = false;
  if (triviaCount) triviaCount.disabled = false;
  triviaTopic.addEventListener('change', loadTriviaRows);
  triviaCount?.addEventListener('change', loadTriviaRows);
  await loadTriviaRows();
}

async function maybeShowActivitiesInvitation(session) {
  if (!supabase || !session) return;
  const uid = session.user?.id;
  if (!uid) return;

  const [triviaResult, arcadeResult] = await Promise.all([
    supabase
      .from('trivia_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', uid),
    supabase
      .from('arcade_scores')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', uid),
  ]);

  if (triviaResult.error || arcadeResult.error) {
    console.error('No se pudo comprobar la participación del miembro:', triviaResult.error || arcadeResult.error);
    return;
  }

  const hasParticipation = Number(triviaResult.count || 0) + Number(arcadeResult.count || 0) > 0;
  if (hasParticipation) return;

  const dialog = document.getElementById('activities-welcome');
  if (!dialog || dialog.open) return;
  if (document.querySelector('dialog[open]')) return;

  document.getElementById('activities-welcome-close')?.addEventListener('click', () => dialog.close(), { once: true });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.showModal();
}

async function initRecursos() {
  const sessionData = supabase ? await supabase.auth.getSession() : null;
  const session = sessionData?.data?.session || null;
  if (!session && supabase) {
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        authListener?.subscription?.unsubscribe?.();
        window.location.reload();
      }
    });
  }
  await Promise.all([loadArcadeRanking(), loadTriviaRanking(session)]);
  await maybeShowActivitiesInvitation(session);
}

initRecursos();
