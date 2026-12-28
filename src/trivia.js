import { supabase } from './supabase.js';
import { getAuthState, onAuthChange, refreshAuthState } from './auth.js';

const root = document.getElementById('trivia-app');
const section = document.getElementById('trivia');

let topics = [];
let settingsSeconds = 10;
let loaded = false;
let rankingRows = [];
let rankingPage = 1;
let rankingPageSize = 10;
let rankingQuestionCount = 6;
let lastResult = null;
let pendingTriviaResult = null;
let state = {
  active: false,
  attemptId: null,
  total: 0,
  index: 0,
  score: 0,
  seconds: 10,
  question: null,
  topic: '',
  answerPending: false,
  timerId: null,
  deadline: 0,
  practice: false,
  streak: 0,
  bestStreak: 0,
};

const TRIVIA_BADGES = [
  { id: 'first_game', label: 'Primera trivia', desc: 'Completa tu primera trivia.' },
  { id: 'sharp_eye', label: 'Ojo clínico 85%+', desc: 'Acierta al menos el 85 % de las preguntas.' },
  { id: 'perfect', label: 'Perfecta', desc: 'Acierta todas las preguntas.' },
  { id: 'streak_5', label: 'Racha ×5', desc: 'Consigue cinco respuestas correctas seguidas.' },
  { id: 'ten_hits', label: 'Diez aciertos', desc: 'Consigue diez o más aciertos en una trivia.' },
  { id: 'constant', label: 'Constante', desc: 'Completa tres trivias.' },
  { id: 'practice', label: 'En práctica', desc: 'Completa una trivia en modo práctica.' },
];

function getSelectedMode() {
  return document.querySelector('input[name="trivia-mode"]:checked')?.value === 'practice' ? 'practice' : 'challenge';
}

function readTriviaBadges() {
  try {
    const saved = JSON.parse(localStorage.getItem('otace_trivia_badges_v1') || 'null');
    if (saved && Array.isArray(saved.unlocked)) return saved;
  } catch (error) {
    // Si el almacenamiento local no está disponible, se usan insignias de sesión.
  }
  return { games: 0, practiceGames: 0, unlocked: [] };
}

function awardTriviaBadges(result) {
  const data = readTriviaBadges();
  data.games = Number(data.games || 0) + 1;
  if (result.practice) data.practiceGames = Number(data.practiceGames || 0) + 1;
  const added = [];
  const add = (id) => {
    if (!data.unlocked.includes(id)) {
      data.unlocked.push(id);
      added.push(id);
    }
  };

  add('first_game');
  if (result.total > 0 && result.score === result.total) add('perfect');
  if (result.total > 0 && result.score / result.total >= 0.85) add('sharp_eye');
  if (Number(state.bestStreak || 0) >= 5) add('streak_5');
  if (result.score >= 10) add('ten_hits');
  if (data.games >= 3) add('constant');
  if (result.practice) add('practice');

  try {
    localStorage.setItem('otace_trivia_badges_v1', JSON.stringify(data));
  } catch (error) {
    // Las insignias son locales; no bloquean el resultado si storage falla.
  }
  return { data, added };
}

function renderTriviaBadges({ data, added }) {
  const container = document.getElementById('trivia-result-badges');
  if (!container) return;
  container.innerHTML = '';
  TRIVIA_BADGES.filter((badge) => data.unlocked.includes(badge.id)).forEach((badge) => {
    const chip = document.createElement('span');
    chip.className = 'inline-flex items-center gap-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-1 font-label text-label-md text-light-primary dark:text-dark-primary';
    chip.title = badge.desc;
    chip.textContent = `${added.includes(badge.id) ? '★ ' : ''}${badge.label}`;
    container.appendChild(chip);
  });
}

function formatTime(ms) {
  if (!Number.isFinite(ms)) return '—';
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds % 60).toFixed(1).padStart(4, '0');
  return `${minutes}:${rest}`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function setStatus(element, message, type = 'info') {
  if (!element) return;
  element.textContent = message;
  element.dataset.state = type;
}

function getSelectedCount() {
  return Number(document.querySelector('input[name="trivia-count"]:checked')?.value || 6);
}

function renderShell() {
  if (!root) return;

  root.innerHTML = `
    <div class="flex flex-col gap-gutter-xl">
      <header class="flex flex-col gap-gutter-md max-w-3xl">
        <p class="font-label text-label-md text-light-secondary dark:text-dark-secondary-accent">Área de miembros</p>
        <h2 class="font-headline text-headline-lg text-light-primary dark:text-dark-primary text-balance">Trivia OTACE</h2>
        <p class="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          Pon a prueba tus conocimientos en liderazgo, gestión de proyectos y calidad. Cada partida combina preguntas fáciles, intermedias y difíciles.
        </p>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div class="lg:col-span-5 platform-card flex flex-col gap-gutter-md" id="trivia-start-card">
          <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Antes de empezar</h3>
          <ul class="list-disc pl-5 flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <li>Elige un tema y la cantidad de preguntas: <strong>6, 12 o 20</strong>.</li>
            <li>Cada pregunta tiene <strong>4 alternativas</strong> y solo una es correcta.</li>
            <li>Tienes <strong><span id="trivia-seconds-label">10</span> segundos</strong> por pregunta.</li>
            <li>Si el tiempo termina, la pregunta cuenta como incorrecta.</li>
            <li>El ranking se ordena por respuestas correctas y luego por mejor tiempo total.</li>
            <li>Tu nombre solo aparece si lo activas en <strong>Mi cuenta</strong>.</li>
            <li>Modo práctica: sin límite de tiempo y no entra al ranking.</li>
            <li>También puedes responder con las teclas <strong>1, 2, 3 y 4</strong>.</li>
          </ul>
          <form class="flex flex-col gap-gutter-md" id="trivia-start-form">
            <div class="flex flex-col gap-gutter-xs">
              <label class="form-label" for="trivia-topic">Tema</label>
              <select class="form-control" id="trivia-topic" required>
                <option value="">Selecciona un tema</option>
              </select>
            </div>
            <fieldset class="flex flex-col gap-gutter-sm">
              <legend class="form-label">Cantidad de preguntas</legend>
              <div class="grid grid-cols-3 gap-gutter-sm">
                <label class="trivia-option !min-h-[48px] items-center justify-center cursor-pointer"><input class="mr-2" name="trivia-count" type="radio" value="6" checked/>6</label>
                <label class="trivia-option !min-h-[48px] items-center justify-center cursor-pointer"><input class="mr-2" name="trivia-count" type="radio" value="12"/>12</label>
                <label class="trivia-option !min-h-[48px] items-center justify-center cursor-pointer"><input class="mr-2" name="trivia-count" type="radio" value="20"/>20</label>
              </div>
            </fieldset>
            <fieldset class="flex flex-col gap-gutter-sm">
              <legend class="form-label">Modalidad</legend>
              <div class="grid grid-cols-2 gap-gutter-sm">
                <label class="trivia-option !min-h-[48px] items-center justify-center cursor-pointer"><input class="mr-2" name="trivia-mode" type="radio" value="challenge" checked/>Con ranking</label>
                <label class="trivia-option !min-h-[48px] items-center justify-center cursor-pointer"><input class="mr-2" name="trivia-mode" type="radio" value="practice"/>Práctica</label>
              </div>
            </fieldset>
            <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed" id="trivia-start-button" type="submit">Comenzar trivia</button>
          </form>
          <p class="form-status" data-state="info" id="trivia-start-status" role="status"></p>
        </div>

        <div class="lg:col-span-7" id="trivia-game-card">
          <div class="platform-card flex flex-col gap-gutter-md" id="trivia-placeholder">
            <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Tu partida</h3>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Selecciona un tema y presiona “Comenzar trivia”. Las preguntas aparecerán aquí una por una.</p>
          </div>

          <div class="platform-card flex flex-col gap-gutter-md" hidden id="trivia-game">
            <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div class="flex flex-col gap-0.5">
                <span class="font-label text-label-md text-light-secondary dark:text-dark-secondary-accent" id="trivia-game-topic"></span>
                <span class="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" id="trivia-game-progress"></span>
              </div>
              <div class="text-right">
                <span class="font-label text-label-md text-light-secondary dark:text-dark-secondary-accent block">Aciertos</span>
                <span class="font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums" id="trivia-game-score">0</span>
              </div>
            </div>
            <div class="flex items-center gap-gutter-sm">
              <span class="font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums min-w-[3rem]" id="trivia-timer-label">10 s</span>
              <div class="trivia-progress"><div class="trivia-progress-fill" id="trivia-timer-fill"></div></div>
            </div>
            <p class="font-body text-body-lg text-light-primary dark:text-dark-primary text-pretty" id="trivia-question"></p>
            <div class="flex flex-col gap-gutter-sm" id="trivia-options"></div>
            <div class="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-sm" id="trivia-feedback" hidden aria-live="polite">
              <p class="font-label text-label-lg text-light-primary dark:text-dark-primary" id="trivia-feedback-verdict"></p>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant" id="trivia-feedback-answer"></p>
              <button class="inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-md w-fit" id="trivia-feedback-next" type="button">Siguiente</button>
            </div>
            <p class="form-status" data-state="info" id="trivia-game-status" role="status"></p>
          </div>

          <div class="platform-card flex flex-col gap-gutter-md" hidden id="trivia-result">
            <p class="font-label text-label-md text-light-secondary dark:text-dark-secondary-accent">Partida completada</p>
            <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary" id="trivia-result-title">Resultado</h3>
            <div class="grid grid-cols-2 gap-gutter-md">
              <div><span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">Aciertos</span><span class="font-headline text-headline-md text-light-primary dark:text-dark-primary" id="trivia-result-score"></span></div>
              <div><span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">Tiempo total</span><span class="font-headline text-headline-md text-light-primary dark:text-dark-primary" id="trivia-result-time"></span></div>
            </div>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant" id="trivia-result-date"></p>
            <p class="font-body text-body-md text-light-secondary dark:text-dark-secondary-accent" id="trivia-result-record"></p>
            <div class="flex flex-col gap-gutter-xs">
              <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">Insignias</span>
              <div class="flex flex-wrap gap-gutter-xs" id="trivia-result-badges"></div>
            </div>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant" id="trivia-result-visibility"></p>
            <div class="flex flex-wrap gap-gutter-sm">
              <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg" id="trivia-play-again" type="button">Jugar otra vez</button>
              <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" id="trivia-share" type="button">Compartir resultado</button>
              <a class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" href="#trivia-ranking-card">Ver ranking</a>
            </div>
            <p class="form-status" data-state="info" id="trivia-share-status" role="status"></p>
          </div>
        </div>
      </div>

      <div class="platform-card flex flex-col gap-gutter-md" id="trivia-ranking-card">
        <div class="flex flex-col gap-gutter-xs">
          <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Ranking</h3>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Lista por periodo. Mejor intento por participante; si hay empate en aciertos, gana el menor tiempo total. Cada fila tiene un ojo; solo el dueño de esa cuenta puede decidir si aparece con su nombre o como Anónimo.</p>
        </div>
        <div class="flex flex-wrap items-end gap-gutter-md">
          <div class="flex flex-col gap-gutter-xs min-w-[180px] flex-1">
            <label class="form-label" for="ranking-topic">Tema</label>
            <select class="form-control" id="ranking-topic"></select>
          </div>
          <div class="flex flex-col gap-gutter-xs min-w-[150px] flex-1">
            <label class="form-label" for="ranking-count">Preguntas</label>
            <select class="form-control" id="ranking-count">
              <option value="6">6 preguntas</option>
              <option value="12">12 preguntas</option>
              <option value="20">20 preguntas</option>
            </select>
          </div>
          <div class="flex flex-col gap-gutter-xs min-w-[170px] flex-1">
            <label class="form-label" for="ranking-period">Periodo</label>
            <select class="form-control" id="ranking-period">
              <option value="all">Todos los tiempos</option>
              <option value="year">Este año</option>
              <option value="month">Este mes</option>
            </select>
          </div>
          <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" id="ranking-refresh" type="button">Actualizar</button>
        </div>
        <div class="overflow-x-auto">
          <table class="platform-table">
            <thead><tr><th>#</th><th>Participante</th><th>Aciertos</th><th>Tiempo</th><th>Fecha del test</th></tr></thead>
            <tbody id="ranking-body"></tbody>
          </table>
        </div>
        <div class="ranking-pagination" id="ranking-pagination" hidden>
          <p class="ranking-pagination-summary" id="ranking-pagination-summary"></p>
          <div class="ranking-pagination-controls">
            <button class="inline-flex items-center justify-center min-h-[40px] px-4 rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-md" id="ranking-wizard-open" type="button">Elegir paginación</button>
            <button class="ranking-page-button" id="ranking-page-prev" type="button">Anterior</button>
            <span class="ranking-page-info" id="ranking-page-info"></span>
            <button class="ranking-page-button" id="ranking-page-next" type="button">Siguiente</button>
          </div>
        </div>
        <p class="form-status" data-state="info" id="ranking-status" role="status"></p>
        <p class="form-status" data-state="info" id="ranking-self-note" role="status" hidden></p>
      </div>
      <dialog class="auth-dialog" id="ranking-pagination-wizard">
        <div class="auth-dialog-panel platform-card">
          <div class="flex items-start justify-between gap-gutter-md">
            <div>
              <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Paginar participantes</h3>
              <p class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">Elige cuántos participantes quieres ver por página. Podrás cambiar la página con Anterior y Siguiente.</p>
            </div>
            <button class="auth-dialog-close" id="ranking-wizard-close" type="button" aria-label="Cerrar paginación">×</button>
          </div>
          <div class="mt-gutter-md">
            <label class="form-label" for="ranking-wizard-size">Participantes por página</label>
            <select class="form-control" id="ranking-wizard-size">
              <option value="10">10 por página</option>
              <option value="25">25 por página</option>
              <option value="50">50 por página</option>
            </select>
          </div>
          <div class="flex flex-wrap gap-gutter-sm mt-gutter-lg">
            <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg" id="ranking-wizard-apply" type="button">Aplicar</button>
            <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" id="ranking-wizard-cancel" type="button">Cancelar</button>
          </div>
        </div>
      </dialog>
    </div>
  `;
}

function startCard() {
  return document.getElementById('trivia-start-card');
}

function startForm() {
  return document.getElementById('trivia-start-form');
}

function gamePanel() {
  return document.getElementById('trivia-game');
}

function resultPanel() {
  return document.getElementById('trivia-result');
}

function placeholder() {
  return document.getElementById('trivia-placeholder');
}

function startButton() {
  return document.getElementById('trivia-start-button');
}

function fillTopicOptions() {
  const startSelect = document.getElementById('trivia-topic');
  const rankingSelect = document.getElementById('ranking-topic');
  const options = topics
    .map((topic) => `<option value="${topic.slug}">${topic.name}</option>`)
    .join('');

  if (startSelect) startSelect.innerHTML = `<option value="">Selecciona un tema</option>${options}`;
  if (rankingSelect) rankingSelect.innerHTML = options;
}

async function loadTopics() {
  if (!supabase) return;

  const { data, error } = await supabase
    .from('trivia_topics')
    .select('slug, name, description')
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('No se pudieron cargar los temas de trivia:', error);
    setStatus(document.getElementById('trivia-start-status'), 'No se pudieron cargar los temas.', 'error');
    return;
  }

  topics = data || [];
  fillTopicOptions();
}

async function loadSettings() {
  if (!supabase) return;

  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'trivia')
    .maybeSingle();

  if (!error && data?.value?.question_seconds) {
    settingsSeconds = Number(data.value.question_seconds) || 10;
  }

  const label = document.getElementById('trivia-seconds-label');
  if (label) label.textContent = settingsSeconds;
}

function clearTimer() {
  if (state.timerId) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }
}

function updateTimer() {
  if (state.practice) {
    const fill = document.getElementById('trivia-timer-fill');
    const label = document.getElementById('trivia-timer-label');
    if (fill) fill.style.width = '100%';
    if (label) label.textContent = 'Sin límite';
    return;
  }
  const remaining = Math.max(0, state.deadline - performance.now());
  const fill = document.getElementById('trivia-timer-fill');
  const label = document.getElementById('trivia-timer-label');
  const percentage = state.seconds > 0 ? (remaining / (state.seconds * 1000)) * 100 : 0;

  if (fill) fill.style.width = `${percentage}%`;
  if (label) label.textContent = `${Math.ceil(remaining / 1000)} s`;

  if (remaining <= 0) {
    clearTimer();
    submitAnswer(null, true);
  }
}

function beginTimer(seconds) {
  clearTimer();
  state.seconds = seconds;
  if (state.practice) {
    const fill = document.getElementById('trivia-timer-fill');
    const label = document.getElementById('trivia-timer-label');
    if (fill) fill.style.width = '100%';
    if (label) label.textContent = 'Sin límite';
    return;
  }
  state.deadline = performance.now() + seconds * 1000;
  updateTimer();
  state.timerId = window.setInterval(updateTimer, 60);
}

function disableOptions() {
  document.querySelectorAll('#trivia-options button').forEach((button) => {
    button.disabled = true;
  });
}

function showQuestion(question, meta) {
  state.question = question;
  state.topic = meta.topic || state.topic;
  state.answerPending = false;
  state.total = meta.total;
  state.index = meta.index;
  state.score = meta.score;
  state.seconds = meta.seconds;
  state.practice = Boolean(meta.practice ?? state.practice);
  const feedbackPanel = document.getElementById('trivia-feedback');
  if (feedbackPanel) feedbackPanel.hidden = true;
  const feedbackNext = document.getElementById('trivia-feedback-next');
  if (feedbackNext) feedbackNext.disabled = false;

  if (startForm()) {
    document.querySelectorAll('#trivia-start-form input, #trivia-start-form select, #trivia-start-form button').forEach((control) => {
      control.disabled = true;
    });
  }
  if (placeholder()) placeholder().hidden = true;
  if (resultPanel()) resultPanel().hidden = true;
  if (gamePanel()) gamePanel().hidden = false;

  const topic = topics.find((item) => item.slug === state.topic);
  const topicLabel = document.getElementById('trivia-game-topic');
  const progress = document.getElementById('trivia-game-progress');
  const score = document.getElementById('trivia-game-score');
  const prompt = document.getElementById('trivia-question');
  const options = document.getElementById('trivia-options');
  const status = document.getElementById('trivia-game-status');

  if (topicLabel) topicLabel.textContent = topic?.name || 'Trivia';
  if (progress) progress.textContent = `Pregunta ${meta.index} de ${meta.total}`;
  if (score) score.textContent = String(meta.score || 0);
  if (prompt) prompt.textContent = question.prompt;
  if (status) status.textContent = '';

  if (options) {
    options.innerHTML = '';
    question.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'trivia-option';
      button.textContent = option;
      button.setAttribute('aria-keyshortcuts', String(index + 1));
      button.addEventListener('click', () => submitAnswer(index));
      options.appendChild(button);
    });
  }

  beginTimer(meta.seconds);
  gamePanel()?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetToStart() {
  clearTimer();
  state = {
    active: false,
    attemptId: null,
    total: 0,
    index: 0,
    score: 0,
    seconds: settingsSeconds,
    question: null,
    answerPending: false,
    timerId: null,
    deadline: 0,
    practice: false,
    streak: 0,
    bestStreak: 0,
  };
  pendingTriviaResult = null;
  const feedbackPanel = document.getElementById('trivia-feedback');
  if (feedbackPanel) feedbackPanel.hidden = true;

  if (startForm()) {
    document.querySelectorAll('#trivia-start-form input, #trivia-start-form select, #trivia-start-form button').forEach((control) => {
      control.disabled = false;
    });
  }
  if (gamePanel()) gamePanel().hidden = true;
  if (resultPanel()) resultPanel().hidden = true;
  if (placeholder()) placeholder().hidden = false;
  setStatus(document.getElementById('trivia-game-status'), '');
}

function isMissingRpc(error) {
  return Boolean(error) && (
    error.code === 'PGRST202'
    || /could not find the function|does not exist/i.test(`${error.message || ''}`)
  );
}

function showFeedback(feedback, done) {
  const panel = document.getElementById('trivia-feedback');
  const verdict = document.getElementById('trivia-feedback-verdict');
  const answer = document.getElementById('trivia-feedback-answer');
  const next = document.getElementById('trivia-feedback-next');
  if (!panel || !verdict || !answer || !next) return;

  const correctIndex = Number(feedback?.correct_index);
  const correctText = state.question?.options?.[correctIndex] || '—';
  const selectedIndex = feedback?.selected_index;
  const selectedText = selectedIndex === null || selectedIndex === undefined
    ? ''
    : state.question?.options?.[selectedIndex] || '—';

  if (feedback?.correct) {
    verdict.textContent = '¡Correcto!';
    verdict.className = 'font-label text-label-lg text-light-primary dark:text-dark-primary';
    answer.textContent = `Respuesta correcta: ${correctText}`;
  } else if (selectedIndex === null || selectedIndex === undefined) {
    verdict.textContent = 'Sin respuesta';
    verdict.className = 'font-label text-label-lg text-light-secondary dark:text-dark-secondary-accent';
    answer.textContent = `La respuesta correcta era: ${correctText}`;
  } else {
    verdict.textContent = 'Incorrecto';
    verdict.className = 'font-label text-label-lg text-light-secondary dark:text-dark-secondary-accent';
    answer.textContent = `Tu respuesta: ${selectedText}. La respuesta correcta era: ${correctText}`;
  }

  next.textContent = done ? 'Ver resultado' : 'Siguiente';
  next.disabled = false;
  panel.hidden = false;
}

async function advanceAfterFeedback() {
  if (!state.answerPending) return;
  const nextButton = document.getElementById('trivia-feedback-next');
  if (nextButton?.disabled) return;
  if (nextButton) nextButton.disabled = true;
  const panel = document.getElementById('trivia-feedback');
  if (panel) panel.hidden = true;

  const result = pendingTriviaResult;
  if (result) {
    pendingTriviaResult = null;
    showResult(result);
    return;
  }

  const { data, error } = await supabase.rpc('begin_trivia_question', {
    p_attempt_id: state.attemptId,
  });

  if (error) {
    console.error('No se pudo iniciar la siguiente pregunta:', error);
    if (panel) panel.hidden = false;
    if (nextButton) nextButton.disabled = false;
    setStatus(document.getElementById('trivia-game-status'), 'No se pudo cargar la siguiente pregunta. Inténtalo de nuevo.', 'error');
    return;
  }

  showQuestion(data.question, {
    total: data.total,
    index: data.index,
    score: data.score,
    seconds: data.seconds,
    practice: data.practice,
    topic: state.topic,
  });
}

async function submitAnswer(selectedIndex, timedOut = false) {
  if (!state.attemptId || !state.question || state.answerPending) return;

  state.answerPending = true;
  clearTimer();
  disableOptions();

  const options = document.getElementById('trivia-options');
  if (selectedIndex !== null && options?.children[selectedIndex]) {
    options.children[selectedIndex].dataset.selected = 'true';
  }

  setStatus(
    document.getElementById('trivia-game-status'),
    timedOut ? 'Tiempo agotado.' : 'Registrando respuesta…'
  );

  let response = await supabase.rpc('submit_trivia_answer_feedback', {
    p_attempt_id: state.attemptId,
    p_question_id: state.question.id,
    p_selected_index: selectedIndex,
  });

  if (response.error && isMissingRpc(response.error)) {
    response = await supabase.rpc('submit_trivia_answer', {
      p_attempt_id: state.attemptId,
      p_question_id: state.question.id,
      p_selected_index: selectedIndex,
    });
    if (!response.error) {
      if (response.data.done) {
        state.answerPending = false;
        showResult(response.data);
        return;
      }
      showQuestion(response.data.question, {
        total: response.data.total,
        index: response.data.index,
        score: response.data.score,
        seconds: response.data.seconds,
        topic: state.topic,
      });
      return;
    }
  }

  const { data, error } = response;

  if (error) {
    console.error('No se pudo registrar la respuesta:', error);
    setStatus(
      document.getElementById('trivia-game-status'),
      'No se pudo registrar la respuesta. Revisa tu conexión e inténtalo de nuevo.',
      'error'
    );
    state.answerPending = false;
    document.querySelectorAll('#trivia-options button').forEach((button) => {
      button.disabled = false;
    });
    return;
  }

  const feedback = data.feedback || {
    correct: false,
    correct_index: null,
    selected_index: selectedIndex,
  };
  state.score = Number(data.score ?? state.score);
  if (feedback.correct) {
    state.streak = Number(state.streak || 0) + 1;
    state.bestStreak = Math.max(Number(state.bestStreak || 0), state.streak);
  } else {
    state.streak = 0;
  }

  const scoreEl = document.getElementById('trivia-game-score');
  if (scoreEl) scoreEl.textContent = String(state.score);

  pendingTriviaResult = data.done ? data : null;
  showFeedback(feedback, Boolean(data.done));
  setStatus(
    document.getElementById('trivia-game-status'),
    timedOut ? 'Tiempo agotado.' : 'Respuesta registrada.'
  );
}

async function shareLastResult() {
  const status = document.getElementById('trivia-share-status');
  if (!lastResult) return;
  const topic = topics.find((item) => item.slug === (state.topic || ''))?.name || 'OTACE CA';
  const text = `Hice ${lastResult.score}/${lastResult.total} en la Trivia de ${topic} de OTACE CA. ¿Te animas?`;
  const url = `${window.location.origin}/trivia.html`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Trivia OTACE CA', text, url });
      setStatus(status, 'Resultado compartido.', 'success');
      return;
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    setStatus(status, 'Resultado copiado al portapapeles.', 'success');
  } catch (error) {
    if (error?.name === 'AbortError') return;
    try {
      window.prompt('Copia tu resultado:', `${text} ${url}`);
    } catch (promptError) {
      setStatus(status, 'No se pudo compartir el resultado.', 'error');
    }
  }
}

function showResult(result) {
  lastResult = result;
  const practice = Boolean(result.practice || state.practice);
  clearTimer();
  state.active = false;
  disableOptions();
  if (gamePanel()) gamePanel().hidden = true;
  if (resultPanel()) resultPanel().hidden = false;

  const title = document.getElementById('trivia-result-title');
  const score = document.getElementById('trivia-result-score');
  const time = document.getElementById('trivia-result-time');
  const date = document.getElementById('trivia-result-date');
  const visibility = document.getElementById('trivia-result-visibility');

  if (title) title.textContent = practice ? 'Práctica completada' : 'Resultado';
  if (score) score.textContent = `${result.score} / ${result.total}`;
  if (time) time.textContent = formatTime(result.total_time_ms);
  if (date) date.textContent = `Fecha del test: ${formatDate(result.completed_at)}`;

  const record = document.getElementById('trivia-result-record');
  if (record) {
    const topic = state.topic || 'general';
    const key = `otace_trivia_best_${topic}_${result.total}`;
    let previous = null;
    try {
      previous = JSON.parse(localStorage.getItem(key) || 'null');
    } catch (error) {
      previous = null;
    }
    const isBetter = !previous
      || result.score > Number(previous.score || 0)
      || (result.score === Number(previous.score || 0)
        && Number(result.total_time_ms || 0) < Number(previous.total_time_ms || Number.POSITIVE_INFINITY));
    if (isBetter) {
      try {
        localStorage.setItem(key, JSON.stringify({
          score: result.score,
          total: result.total,
          total_time_ms: result.total_time_ms,
          completed_at: result.completed_at,
        }));
      } catch (error) {
        // La marca personal es opcional.
      }
      record.textContent = `Nuevo récord personal: ${result.score}/${result.total} en este tema.`;
    } else {
      record.textContent = `Tu mejor marca personal en este tema: ${previous.score}/${previous.total}.`;
    }
  }

  renderTriviaBadges(awardTriviaBadges({
    score: result.score,
    total: result.total,
    practice,
  }));

  if (visibility) {
    if (practice) {
      visibility.textContent = 'Modo práctica: este intento no participa en el ranking.';
    } else {
      const profile = getAuthState().profile;
      visibility.textContent = profile?.ranking_visible
        ? 'Tu nombre se mostrará en el ranking. Puedes ocultarlo con el ojo junto a tu nombre o en Mi cuenta.'
        : 'Aparecerás como Anónimo. Puedes mostrar tu nombre con el ojo junto a tu nombre o en Mi cuenta.';
    }
  }

  if (resultPanel()) resultPanel().scrollIntoView({ behavior: 'smooth', block: 'center' });

  const rankingTopic = document.getElementById('ranking-topic');
  const rankingCount = document.getElementById('ranking-count');
  if (rankingTopic) rankingTopic.value = document.getElementById('trivia-topic')?.value || rankingTopic.value;
  if (rankingCount) rankingCount.value = String(result.total || getSelectedCount());
  loadRanking();
}

function getStoredRankingPageSize() {
  const stored = Number(localStorage.getItem('otace_ranking_page_size'));
  return [10, 25, 50].includes(stored) ? stored : null;
}

function openRankingWizard() {
  const dialog = document.getElementById('ranking-pagination-wizard');
  const select = document.getElementById('ranking-wizard-size');
  if (!dialog || !select) return;
  select.value = String(rankingPageSize);
  if (dialog.open) return;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

function appendRankingRow(row, body, status) {
  const tr = document.createElement('tr');

  const placeCell = document.createElement('td');
  placeCell.textContent = String(row.place);
  placeCell.className = 'tabular-nums';
  tr.appendChild(placeCell);

  const nameCell = document.createElement('td');
  const nameWrap = document.createElement('div');
  nameWrap.className = 'ranking-name-cell';

  const name = document.createElement('span');
  name.textContent = row.display_name || 'Participante';
  nameWrap.appendChild(name);

  const isOwner = row.is_current_user === true;
  const currentlyVisible = isOwner
    ? getAuthState().profile?.ranking_visible !== false
    : row.display_name !== 'Anónimo';
  const visibilityButton = document.createElement('button');
  visibilityButton.type = 'button';
  visibilityButton.className = 'ranking-visibility-toggle';
  visibilityButton.disabled = !isOwner;
  visibilityButton.title = isOwner
    ? currentlyVisible ? 'Ocultar' : 'Mostrar'
    : 'Solo el dueño de esta cuenta puede cambiar su nombre';
  visibilityButton.setAttribute(
    'aria-label',
    isOwner
      ? currentlyVisible ? 'Ocultar mi nombre' : 'Mostrar mi nombre'
      : 'Solo el dueño de esta cuenta puede cambiar su nombre'
  );
  visibilityButton.innerHTML = currentlyVisible
    ? '<svg aria-hidden="true" class="w-4 h-4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"></path><circle cx="12" cy="12" r="2.5"></circle></svg>'
    : '<svg aria-hidden="true" class="w-4 h-4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" viewBox="0 0 24 24"><path d="m3 3 18 18"></path><path d="M10.6 5.2A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3.2 4.1"></path><path d="M6.6 6.7C3.8 8.5 2 12 2 12s3.5 7 10 7c1.8 0 3.4-.5 4.8-1.2"></path><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path></svg>';
  if (isOwner) {
    visibilityButton.addEventListener('click', async () => {
      const user = getAuthState().user;
      if (!user) return;
      const current = getAuthState().profile?.ranking_visible !== false;
      visibilityButton.disabled = true;
      const { error: visibilityError } = await supabase
        .from('profiles')
        .update({ ranking_visible: !current })
        .eq('id', user.id);
      if (visibilityError) {
        console.error('No se pudo cambiar la visibilidad del nombre:', visibilityError);
        setStatus(status, 'No se pudo cambiar tu nombre. Inténtalo de nuevo.', 'error');
        visibilityButton.disabled = false;
        return;
      }
      await refreshAuthState();
      await loadRanking();
    });
  }
  nameWrap.appendChild(visibilityButton);

  nameCell.appendChild(nameWrap);
  tr.appendChild(nameCell);

  const scoreCell = document.createElement('td');
  scoreCell.textContent = `${row.score} / ${rankingQuestionCount}`;
  scoreCell.className = 'tabular-nums';
  tr.appendChild(scoreCell);

  const timeCell = document.createElement('td');
  timeCell.textContent = formatTime(row.total_time_ms);
  tr.appendChild(timeCell);

  const dateCell = document.createElement('td');
  dateCell.textContent = formatDate(row.completed_at);
  tr.appendChild(dateCell);

  body.appendChild(tr);
}

function renderRankingPage() {
  const body = document.getElementById('ranking-body');
  const bar = document.getElementById('ranking-pagination');
  const summary = document.getElementById('ranking-pagination-summary');
  const info = document.getElementById('ranking-page-info');
  const prev = document.getElementById('ranking-page-prev');
  const next = document.getElementById('ranking-page-next');
  const status = document.getElementById('ranking-status');
  if (!body) return;

  const total = rankingRows.length;
  if (!total) {
    body.innerHTML = '';
    if (bar) bar.hidden = true;
    return;
  }

  const pages = Math.max(1, Math.ceil(total / rankingPageSize));
  rankingPage = Math.min(Math.max(1, rankingPage), pages);
  const start = (rankingPage - 1) * rankingPageSize;
  const end = Math.min(start + rankingPageSize, total);

  body.innerHTML = '';
  rankingRows.slice(start, end).forEach((row) => appendRankingRow(row, body, status));

  if (bar) {
    const showPagination = total > 10;
    bar.hidden = !showPagination;
    if (showPagination) {
      if (summary) summary.textContent = `Mostrando ${start + 1}–${end} de ${total} participantes · ${rankingPageSize} por página`;
      if (info) info.textContent = `Página ${rankingPage} de ${pages}`;
      if (prev) prev.disabled = rankingPage <= 1;
      if (next) next.disabled = rankingPage >= pages;
    }
  }
}

async function loadRanking({ resetPage = false } = {}) {
  const topicSelect = document.getElementById('ranking-topic');
  const countSelect = document.getElementById('ranking-count');
  const periodSelect = document.getElementById('ranking-period');
  const body = document.getElementById('ranking-body');
  const status = document.getElementById('ranking-status');

  if (!supabase || !topicSelect || !countSelect || !body) return;

  const topic = topicSelect.value;
  const count = Number(countSelect.value);
  const period = periodSelect?.value || 'all';
  if (!topic) return;

  setStatus(status, 'Cargando ranking…');

  let data;
  let error;
  const periodResult = await supabase.rpc('get_trivia_leaderboard_period', {
    p_topic: topic,
    p_question_count: count,
    p_period: period,
    p_limit: 100,
  });

  if (periodResult.error && /could not find the function|PGRST202/i.test(`${periodResult.error.code || ''} ${periodResult.error.message || ''}`)) {
    if (period === 'all') {
      const fallback = await supabase.rpc('get_trivia_leaderboard', {
        p_topic: topic,
        p_question_count: count,
        p_limit: 100,
      });
      data = fallback.data;
      error = fallback.error;
    } else {
      body.innerHTML = '';
      if (document.getElementById('ranking-pagination')) document.getElementById('ranking-pagination').hidden = true;
      setStatus(status, 'El ranking por año y mes estará disponible cuando se aplique la migración del periodo.', 'info');
      return;
    }
  } else {
    data = periodResult.data;
    error = periodResult.error;
  }

  if (error) {
    console.error('No se pudo cargar el ranking:', error);
    body.innerHTML = '';
    rankingRows = [];
    if (document.getElementById('ranking-pagination')) document.getElementById('ranking-pagination').hidden = true;
    setStatus(status, 'No se pudo cargar el ranking.', 'error');
    return;
  }

  const storedPageSize = getStoredRankingPageSize();
  if (storedPageSize) rankingPageSize = storedPageSize;
  if (resetPage) rankingPage = 1;
  rankingRows = data || [];
  rankingQuestionCount = count;

  if (!rankingRows.length) {
    body.innerHTML = '';
    if (document.getElementById('ranking-pagination')) document.getElementById('ranking-pagination').hidden = true;
    setStatus(status, 'Todavía no hay participantes visibles en este ranking. Puedes ser el primero.');
    return;
  }

  const selfNote = document.getElementById('ranking-self-note');
  const hasSelf = rankingRows.some((row) => row.is_current_user === true);
  if (selfNote) {
    if (!hasSelf) {
      const account = getAuthState().profile?.email || getAuthState().user?.email || 'actual';
      selfNote.textContent = `No hay un intento de la cuenta ${account} en este ranking. Las filas visibles son de otras cuentas, aunque tengan el mismo nombre. Si ya jugaste, inicia sesión con la cuenta que hizo el intento; si no, completa una trivia con esta cuenta.`;
      selfNote.hidden = false;
    } else {
      selfNote.hidden = true;
      selfNote.textContent = '';
    }
  }

  renderRankingPage();
  setStatus(status, '');

  if (rankingRows.length > 10 && !storedPageSize) openRankingWizard();
}

async function startTrivia() {
  if (!supabase) return;

  const topic = document.getElementById('trivia-topic')?.value;
  const count = getSelectedCount();
  const mode = getSelectedMode();
  const status = document.getElementById('trivia-start-status');

  if (!topic) {
    setStatus(status, 'Selecciona un tema para comenzar.', 'error');
    return;
  }

  setStatus(status, 'Preparando las preguntas…');
  if (startButton()) startButton().disabled = true;

  const { data, error } = await supabase.rpc('start_trivia', {
    p_topic: topic,
    p_question_count: count,
  });

  if (startButton()) startButton().disabled = false;

  if (error) {
    console.error('No se pudo iniciar la trivia:', error);
    setStatus(
      status,
      error.message?.includes('NOT_ENOUGH_QUESTIONS')
        ? 'Este tema todavía no tiene suficientes preguntas activas.'
        : 'No se pudo iniciar la trivia. Inténtalo de nuevo.',
      'error'
    );
    return;
  }

  if (mode === 'practice') {
    const { error: practiceError } = await supabase.rpc('mark_trivia_practice', {
      p_attempt_id: data.attempt_id,
    });
    if (practiceError) {
      console.error('No se pudo activar el modo práctica:', practiceError);
      setStatus(
        status,
        isMissingRpc(practiceError)
          ? 'El modo práctica estará disponible cuando se aplique la actualización. Por ahora puedes jugar con ranking.'
          : 'No se pudo activar el modo práctica. Inténtalo de nuevo.',
        'info'
      );
      if (startButton()) startButton().disabled = false;
      return;
    }
  }

  setStatus(status, '');
  state.active = true;
  state.attemptId = data.attempt_id;
  state.practice = mode === 'practice';
  state.streak = 0;
  state.bestStreak = 0;
  pendingTriviaResult = null;

  showQuestion(data.question, {
    total: data.total,
    index: data.index,
    score: data.score,
    seconds: data.seconds,
    practice: state.practice,
    topic: data.topic,
  });
}

function bindEvents() {
  const startForm = document.getElementById('trivia-start-form');
  const refresh = document.getElementById('ranking-refresh');
  const rankingTopic = document.getElementById('ranking-topic');
  const rankingCount = document.getElementById('ranking-count');
  const playAgain = document.getElementById('trivia-play-again');

  startForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    startTrivia();
  });

  refresh?.addEventListener('click', () => loadRanking({ resetPage: true }));
  rankingTopic?.addEventListener('change', () => loadRanking({ resetPage: true }));
  rankingCount?.addEventListener('change', () => loadRanking({ resetPage: true }));
  document.getElementById('ranking-period')?.addEventListener('change', () => loadRanking({ resetPage: true }));

  document.getElementById('ranking-wizard-open')?.addEventListener('click', openRankingWizard);
  document.getElementById('ranking-wizard-close')?.addEventListener('click', () => document.getElementById('ranking-pagination-wizard')?.close());
  document.getElementById('ranking-wizard-cancel')?.addEventListener('click', () => document.getElementById('ranking-pagination-wizard')?.close());
  document.getElementById('ranking-wizard-apply')?.addEventListener('click', () => {
    const select = document.getElementById('ranking-wizard-size');
    const size = Number(select?.value);
    if (![10, 25, 50].includes(size)) return;
    rankingPageSize = size;
    rankingPage = 1;
    localStorage.setItem('otace_ranking_page_size', String(size));
    document.getElementById('ranking-pagination-wizard')?.close();
    renderRankingPage();
  });
  document.getElementById('ranking-pagination-wizard')?.addEventListener('close', () => {
    if (!localStorage.getItem('otace_ranking_page_size')) {
      rankingPageSize = 10;
      rankingPage = 1;
      localStorage.setItem('otace_ranking_page_size', '10');
      if (rankingRows.length) renderRankingPage();
    }
  });
  document.getElementById('ranking-page-prev')?.addEventListener('click', () => {
    rankingPage -= 1;
    renderRankingPage();
  });
  document.getElementById('ranking-page-next')?.addEventListener('click', () => {
    rankingPage += 1;
    renderRankingPage();
  });
  document.getElementById('trivia-share')?.addEventListener('click', shareLastResult);
  document.getElementById('trivia-feedback-next')?.addEventListener('click', advanceAfterFeedback);

  window.addEventListener('keydown', (event) => {
    if (!state.active || state.answerPending) return;
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (!['1', '2', '3', '4'].includes(event.key)) return;
    const option = document.getElementById('trivia-options')?.children[Number(event.key) - 1];
    if (!option || option.disabled) return;
    event.preventDefault();
    option.click();
  });

  playAgain?.addEventListener('click', () => {
    resetToStart();
    startForm?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

async function loadForUser() {
  if (loaded) return;
  loaded = true;

  await Promise.all([loadTopics(), loadSettings()]);
  await loadRanking();
}

export function initTrivia() {
  if (!root || !section) return;

  renderShell();
  bindEvents();

  onAuthChange(async (authState) => {
    if (!authState.user) {
      section.hidden = true;
      clearTimer();
      resetToStart();
      return;
    }

    section.hidden = false;
    if (!loaded) await loadForUser();
  });
}
