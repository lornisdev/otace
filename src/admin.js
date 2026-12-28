import { supabase } from './supabase.js';
import { enhancePasswordFields, getAuthState, getRoleLabel, onAuthChange } from './auth.js';

const root = document.getElementById('admin-app');
const section = document.getElementById('admin');

const DIFFICULTY_LABELS = { easy: 'Fácil', medium: 'Intermedio', hard: 'Difícil' };
const ROLE_OPTIONS = [
  ['user', 'Usuario'],
  ['admin', 'Administrador'],
  ['super_admin', 'Superadministrador'],
];

let initialized = false;
let shellReady = false;
let activeTab = 'users';
let topics = [];
let questions = [];
let currentUser = null;
let currentRole = null;
let questionDialog;
let questionForm;
let editingQuestionId = null;

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatShortDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDuration(value) {
  const total = Math.max(0, Number(value) || 0);
  const minutes = Math.floor(total / 60000);
  const seconds = Math.round((total % 60000) / 1000);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function setStatus(element, message, type = 'info') {
  if (!element) return;
  element.textContent = message;
  element.dataset.state = type;
}

function makeTable(headers) {
  const table = document.createElement('table');
  table.className = 'platform-table';
  const thead = document.createElement('thead');
  const tr = document.createElement('tr');
  headers.forEach((header) => {
    const th = document.createElement('th');
    th.textContent = header;
    tr.appendChild(th);
  });
  thead.appendChild(tr);
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  table.appendChild(tbody);
  return { table, tbody };
}

function renderShell() {
  if (!root || shellReady) return;
  shellReady = true;

  root.innerHTML = `
    <div class="flex flex-col gap-gutter-xl">
      <header class="flex flex-col gap-gutter-md max-w-3xl">
        <p class="font-label text-label-md text-light-secondary dark:text-dark-secondary-accent">Administración</p>
        <h2 class="font-headline text-headline-lg text-light-primary dark:text-dark-primary text-balance">Panel de administración</h2>
        <p class="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          Gestiona usuarios, consultas, accesos y el banco de preguntas de trivia de OTACE CA.
        </p>
      </header>

      <div aria-label="Secciones de administración" class="platform-tabs" role="tablist">
        <button aria-selected="true" class="platform-tab" data-admin-tab="users" role="tab" type="button">Usuarios</button>
        <button aria-selected="false" class="platform-tab" data-admin-tab="leads" role="tab" type="button">Leads</button>
        <button aria-selected="false" class="platform-tab" data-admin-tab="trivia" role="tab" type="button">Trivia</button>
        <button aria-selected="false" class="platform-tab" data-admin-tab="history" role="tab" type="button">Historial</button>
        <button aria-selected="false" class="platform-tab" data-admin-tab="analytics" role="tab" type="button">Accesos</button>
        <button aria-selected="false" class="platform-tab" data-admin-tab="settings" role="tab" type="button">Configuración</button>
      </div>

      <div data-admin-panel="users">
        <div class="flex flex-col gap-gutter-lg">
          <div class="platform-card flex flex-col gap-gutter-md">
            <div class="flex flex-col gap-gutter-xs">
              <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Añadir usuario</h3>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Crea una cuenta con correo y contraseña temporal. Los administradores crean usuarios; solo el superadministrador puede asignar roles distintos de «Usuario».</p>
            </div>
            <form class="flex flex-col gap-gutter-md" id="admin-create-user-form">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <div class="flex flex-col gap-gutter-xs">
                  <label class="form-label" for="admin-new-name">Nombre y apellido</label>
                  <input autocomplete="name" class="form-control" id="admin-new-name" maxlength="120" minlength="2" required type="text"/>
                </div>
                <div class="flex flex-col gap-gutter-xs">
                  <label class="form-label" for="admin-new-email">Correo electrónico</label>
                  <input autocomplete="email" class="form-control" id="admin-new-email" maxlength="254" required type="email"/>
                </div>
                <div class="flex flex-col gap-gutter-xs">
                  <label class="form-label" for="admin-new-password">Contraseña temporal (mínimo 8 caracteres)</label>
                  <input autocomplete="new-password" class="form-control" id="admin-new-password" minlength="8" required type="password"/>
                </div>
                <div class="flex flex-col gap-gutter-xs" hidden id="admin-new-role-field">
                  <label class="form-label" for="admin-new-role">Rol</label>
                  <select class="form-control" id="admin-new-role">
                    <option value="user">Usuario</option>
                    <option value="admin">Administrador</option>
                    <option value="super_admin">Superadministrador</option>
                  </select>
                </div>
              </div>
              <div class="flex flex-col sm:flex-row sm:items-center gap-gutter-md">
                <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg disabled:opacity-60 disabled:cursor-not-allowed" id="admin-create-user-submit" type="submit">Crear usuario</button>
                <p class="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">El usuario podrá iniciar sesión con esta contraseña y cambiarla con «¿Olvidaste tu contraseña?». Si recibe una invitación, deberá confirmar el correo antes de entrar.</p>
              </div>
              <p class="form-status" data-state="info" id="admin-create-user-status" role="status"></p>
            </form>
          </div>
          <div class="platform-card flex flex-col gap-gutter-md">
            <div class="flex flex-col gap-gutter-xs">
              <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Usuarios</h3>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Cuentas registradas. Los administradores pueden añadir usuarios; solo el superadministrador puede cambiar roles.</p>
            </div>
            <div class="overflow-x-auto" id="admin-users-table"></div>
            <p class="form-status" data-state="info" id="admin-users-status" role="status"></p>
          </div>
        </div>
      </div>

      <div data-admin-panel="leads" hidden>
        <div class="platform-card flex flex-col gap-gutter-md">
          <div class="flex flex-col gap-gutter-xs">
            <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Leads</h3>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Consultas recibidas desde el formulario del sitio.</p>
          </div>
          <div class="overflow-x-auto" id="admin-leads-table"></div>
          <p class="form-status" data-state="info" id="admin-leads-status" role="status"></p>
        </div>
      </div>

      <div data-admin-panel="trivia" hidden>
        <div class="flex flex-col gap-gutter-lg">
          <div class="platform-card flex flex-col gap-gutter-md">
            <div class="flex flex-col gap-gutter-xs">
              <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Banco de preguntas</h3>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Edita preguntas, alternativas, respuesta correcta y estado. También puedes importar o exportar el banco en JSON.</p>
            </div>
            <div class="flex flex-wrap items-end gap-gutter-md">
              <div class="flex flex-col gap-gutter-xs min-w-[160px]">
                <label class="form-label" for="admin-trivia-topic-filter">Tema</label>
                <select class="form-control" id="admin-trivia-topic-filter"><option value="">Todos</option></select>
              </div>
              <div class="flex flex-col gap-gutter-xs min-w-[150px]">
                <label class="form-label" for="admin-trivia-difficulty-filter">Dificultad</label>
                <select class="form-control" id="admin-trivia-difficulty-filter">
                  <option value="">Todas</option>
                  <option value="easy">Fácil</option>
                  <option value="medium">Intermedio</option>
                  <option value="hard">Difícil</option>
                </select>
              </div>
              <div class="flex flex-col gap-gutter-xs min-w-[220px] flex-1">
                <label class="form-label" for="admin-trivia-search">Buscar</label>
                <input class="form-control" id="admin-trivia-search" placeholder="Texto de la pregunta" type="search"/>
              </div>
              <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg" id="admin-add-question" type="button">Nueva pregunta</button>
              <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" id="admin-export-questions" type="button">Exportar JSON</button>
              <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" id="admin-import-questions" type="button">Importar JSON</button>
              <input accept=".json,application/json" class="sr-only" id="admin-import-file" type="file"/>
            </div>
            <div class="overflow-x-auto" id="admin-trivia-table"></div>
            <p class="form-status" data-state="info" id="admin-trivia-status" role="status"></p>
          </div>
        </div>
      </div>

      <div data-admin-panel="history" hidden>
        <div class="platform-card flex flex-col gap-gutter-md">
          <div class="flex flex-wrap items-start justify-between gap-gutter-md">
            <div class="flex flex-col gap-gutter-xs">
              <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Historial de trivia</h3>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Intentos de todos los participantes, incluidos los abandonados. Este historial es interno y no cambia la visibilidad del ranking público.</p>
            </div>
            <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" id="admin-history-refresh" type="button">Actualizar</button>
          </div>
          <div class="overflow-x-auto" id="admin-history-table"></div>
          <p class="form-status" data-state="info" id="admin-history-status" role="status"></p>
        </div>
      </div>

      <div data-admin-panel="analytics" hidden>
        <div class="platform-card flex flex-col gap-gutter-md">
          <div class="flex flex-col gap-gutter-xs">
            <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Accesos del sitio</h3>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Datos de Vercel Web Analytics de los últimos 30 días.</p>
          </div>
          <div id="admin-analytics-content"></div>
          <p class="form-status" data-state="info" id="admin-analytics-status" role="status"></p>
        </div>
      </div>

      <div data-admin-panel="settings" hidden>
          <div class="platform-card flex flex-col gap-gutter-md">
            <div class="flex flex-col gap-gutter-xs">
              <h3 class="font-headline text-headline-md text-light-primary dark:text-dark-primary">Configuración de trivia</h3>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Tiempo máximo para responder cada pregunta. Afecta las partidas nuevas.</p>
            </div>
            <form class="flex flex-wrap items-end gap-gutter-md" id="admin-trivia-settings-form">
              <div class="flex flex-col gap-gutter-xs">
                <label class="form-label" for="admin-trivia-seconds">Segundos por pregunta</label>
                <input class="form-control w-32" id="admin-trivia-seconds" max="120" min="3" required type="number"/>
              </div>
              <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg" type="submit">Guardar</button>
            </form>
            <p class="form-status" data-state="info" id="admin-trivia-settings-status" role="status"></p>
          </div>
      </div>
    </div>
  `;

  bindAdminEvents();
  enhancePasswordFields();
}

function bindAdminEvents() {
  document.querySelectorAll('[data-admin-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      const tab = button.dataset.adminTab;
      activeTab = tab;

      document.querySelectorAll('[data-admin-tab]').forEach((item) => {
        item.setAttribute('aria-selected', String(item.dataset.adminTab === tab));
      });
      document.querySelectorAll('[data-admin-panel]').forEach((panel) => {
        panel.hidden = panel.dataset.adminPanel !== tab;
      });

      loadTab(tab);
    });
  });

  document.getElementById('admin-trivia-settings-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = document.getElementById('admin-trivia-seconds');
    const status = document.getElementById('admin-trivia-settings-status');
    const seconds = Number(input?.value);

    if (!Number.isInteger(seconds) || seconds < 3 || seconds > 120) {
      setStatus(status, 'Usa un número entero entre 3 y 120 segundos.', 'error');
      return;
    }

    const { error } = await supabase
      .from('app_settings')
      .update({ value: { ...((await getTriviaSettings()) || {}), question_seconds: seconds }, updated_at: new Date().toISOString() })
      .eq('key', 'trivia');

    if (error) {
      setStatus(status, 'No se pudo guardar el tiempo.', 'error');
      return;
    }

    setStatus(status, `Guardado: ${seconds} segundos por pregunta.`, 'success');
  });

  document.getElementById('admin-add-question')?.addEventListener('click', () => openQuestionDialog());
  document.getElementById('admin-export-questions')?.addEventListener('click', exportQuestions);
  document.getElementById('admin-import-questions')?.addEventListener('click', () => {
    document.getElementById('admin-import-file')?.click();
  });
  document.getElementById('admin-import-file')?.addEventListener('change', importQuestions);

  ['admin-trivia-topic-filter', 'admin-trivia-difficulty-filter', 'admin-trivia-search'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderTriviaTable);
    document.getElementById(id)?.addEventListener('change', renderTriviaTable);
  });

  document.getElementById('admin-create-user-form')?.addEventListener('submit', handleCreateUser);
  document.getElementById('admin-history-refresh')?.addEventListener('click', loadHistory);

  createQuestionDialog();
}

async function getTriviaSettings() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'trivia')
    .maybeSingle();

  return !error ? data?.value || null : null;
}

async function loadTab(tab) {
  if (!supabase) return;
  if (tab === 'users') await loadUsers();
  if (tab === 'leads') await loadLeads();
  if (tab === 'trivia') await loadTrivia();
  if (tab === 'history') await loadHistory();
  if (tab === 'analytics') await loadAnalytics();
  if (tab === 'settings') await loadSettingsPanel();
}

async function loadSettingsPanel() {
  const settings = await getTriviaSettings();
  const secondsInput = document.getElementById('admin-trivia-seconds');
  if (secondsInput) secondsInput.value = settings?.question_seconds || 10;
}

async function loadUsers() {
  const container = document.getElementById('admin-users-table');
  const status = document.getElementById('admin-users-status');
  if (!container) return;

  setStatus(status, 'Cargando usuarios…');
  const { data, error } = await supabase.rpc('admin_list_users');

  if (error) {
    console.error('No se pudieron listar usuarios:', error);
    container.innerHTML = '';
    setStatus(status, 'No se pudo cargar la lista de usuarios.', 'error');
    return;
  }

  const { table, tbody } = makeTable(['Nombre', 'Correo', 'Rol', 'Proveedor', 'Registro', 'Último acceso']);
  container.innerHTML = '';
  container.appendChild(table);

  const isSuper = currentRole === 'super_admin';
  const roleField = document.getElementById('admin-new-role-field');
  if (roleField) roleField.hidden = !isSuper;

  (data || []).forEach((user) => {
    const tr = document.createElement('tr');

    const name = document.createElement('td');
    name.textContent = user.display_name || '—';
    tr.appendChild(name);

    const email = document.createElement('td');
    email.textContent = user.email || '—';
    tr.appendChild(email);

    const roleCell = document.createElement('td');
    if (isSuper && user.id !== currentUser?.id) {
      const select = document.createElement('select');
      select.className = 'form-control !min-h-[36px] !py-1';
      ROLE_OPTIONS.forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        option.selected = user.role === value;
        select.appendChild(option);
      });
      select.addEventListener('change', async () => {
        const newRole = select.value;
        setStatus(status, 'Actualizando rol…');
        const { error: roleError } = await supabase.rpc('admin_set_role', {
          p_user_id: user.id,
          p_role: newRole,
        });
        if (roleError) {
          console.error('No se pudo cambiar el rol:', roleError);
          setStatus(status, 'No se pudo cambiar el rol.', 'error');
          await loadUsers();
          return;
        }
        setStatus(status, `Rol actualizado: ${getRoleLabel(newRole)}.`, 'success');
        await loadUsers();
      });
      roleCell.appendChild(select);
    } else {
      roleCell.textContent = getRoleLabel(user.role);
    }
    tr.appendChild(roleCell);

    const provider = document.createElement('td');
    provider.textContent = user.provider || 'email';
    tr.appendChild(provider);

    const created = document.createElement('td');
    created.textContent = formatShortDate(user.created_at);
    tr.appendChild(created);

    const last = document.createElement('td');
    last.textContent = formatDate(user.last_sign_in_at);
    tr.appendChild(last);

    tbody.appendChild(tr);
  });

  setStatus(status, '');
}


async function handleCreateUser(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const status = document.getElementById('admin-create-user-status');
  const submit = document.getElementById('admin-create-user-submit');
  const name = document.getElementById('admin-new-name')?.value.trim() || '';
  const email = document.getElementById('admin-new-email')?.value.trim() || '';
  const password = document.getElementById('admin-new-password')?.value || '';
  const roleSelect = document.getElementById('admin-new-role');
  const isSuper = currentRole === 'super_admin';
  const role = isSuper ? roleSelect?.value || 'user' : 'user';

  if (name.length < 2) {
    setStatus(status, 'Escribe el nombre completo.', 'error');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setStatus(status, 'Escribe un correo válido.', 'error');
    return;
  }
  if (password.length < 8) {
    setStatus(status, 'La contraseña temporal debe tener al menos 8 caracteres.', 'error');
    return;
  }

  if (submit) submit.disabled = true;
  setStatus(status, 'Creando usuario…');

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      setStatus(status, 'Tu sesión venció. Vuelve a iniciar sesión.', 'error');
      return;
    }

    const response = await fetch('/api/admin/create-user', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ name, email, password, role }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errors = {
        unauthorized: 'Tu sesión venció. Vuelve a iniciar sesión.',
        forbidden: 'No tienes permiso para añadir usuarios.',
        forbidden_role: 'Solo el superadministrador puede asignar ese rol.',
        reserved_email: 'Ese correo está reservado para cuentas de administración.',
        email_exists: 'Ya existe un usuario con ese correo.',
        invalid_name: 'El nombre no es válido.',
        invalid_email: 'El correo no es válido o el dominio no es aceptado por Supabase.',
        invalid_password: 'La contraseña debe tener entre 8 y 72 caracteres.',
        invalid_role: 'El rol no es válido.',
        invalid_user_data: 'Supabase rechazó los datos del usuario.',
        email_rate_limited: 'Supabase limitó temporalmente el envío de correos. Intenta más tarde o configura SUPABASE_SERVICE_ROLE_KEY.',
        signups_disabled: 'El registro público está deshabilitado. Configura SUPABASE_SERVICE_ROLE_KEY para altas directas.',
        service_role_not_configured: 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en Vercel.',
        auth_create_failed: 'No se pudo crear el usuario en Supabase.',
      };
      setStatus(status, errors[result.error] || 'No se pudo crear el usuario.', 'error');
      return;
    }

    form.reset();
    if (roleSelect) roleSelect.value = 'user';
    if (result.warning === 'role_assignment_failed') {
      setStatus(status, 'Usuario creado, pero no se pudo aplicar el rol. Ajusta el rol manualmente.', 'error');
    } else if (result.invited) {
      setStatus(status, `Invitación enviada a ${email}. Debe confirmar el correo antes de entrar. Comparte la contraseña temporal.`, 'success');
    } else {
      setStatus(status, `Usuario creado: ${email} (${getRoleLabel(result.user?.role || role)}). Comparte la contraseña temporal.`, 'success');
    }
    await loadUsers();
  } catch (error) {
    console.error('No se pudo crear el usuario:', error);
    setStatus(status, 'No se pudo crear el usuario. Revisa la conexión.', 'error');
  } finally {
    if (submit) submit.disabled = false;
  }
}

async function loadHistory() {
  const container = document.getElementById('admin-history-table');
  const status = document.getElementById('admin-history-status');
  if (!container) return;

  setStatus(status, 'Cargando historial…');
  const [attemptsResult, usersResult, topicsResult] = await Promise.all([
    supabase
      .from('trivia_attempts')
      .select('id, user_id, topic_slug, question_count, score, total_time_ms, status, started_at, completed_at')
      .order('started_at', { ascending: false })
      .limit(200),
    supabase.rpc('admin_list_users'),
    supabase.from('trivia_topics').select('slug, name'),
  ]);

  const error = attemptsResult.error || usersResult.error;
  if (error) {
    console.error('No se pudo cargar el historial de trivia:', error);
    container.innerHTML = '';
    setStatus(status, 'No se pudo cargar el historial de participantes.', 'error');
    return;
  }

  const users = new Map((usersResult.data || []).map((user) => [user.id, user]));
  const topicNames = new Map((topicsResult.data || []).map((topic) => [topic.slug, topic.name]));
  const attempts = attemptsResult.data || [];

  const { table, tbody } = makeTable(['Participante', 'Tema', 'Preguntas', 'Aciertos', 'Tiempo', 'Estado', 'Inicio', 'Finalización']);
  container.innerHTML = '';
  container.appendChild(table);

  if (attempts.length === 0) {
    setStatus(status, 'Todavía no hay intentos de trivia registrados.');
    return;
  }

  attempts.forEach((attempt) => {
    const user = users.get(attempt.user_id);
    const tr = document.createElement('tr');
    const statusLabel = attempt.status === 'completed' ? 'Completado' : attempt.status === 'practice' ? 'Práctica' : attempt.status === 'abandoned' ? 'Abandonado' : 'En curso';
    const values = [
      user?.display_name || user?.email || 'Participante',
      topicNames.get(attempt.topic_slug) || attempt.topic_slug || 'Trivia',
      String(attempt.question_count),
      `${attempt.score}/${attempt.question_count}`,
      formatDuration(attempt.total_time_ms),
      statusLabel,
      formatDate(attempt.started_at),
      formatDate(attempt.completed_at),
    ];
    values.forEach((value) => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  setStatus(status, `${attempts.length} intentos registrados.`);
}

async function loadLeads() {
  const container = document.getElementById('admin-leads-table');
  const status = document.getElementById('admin-leads-status');
  if (!container) return;

  setStatus(status, 'Cargando leads…');
  const { data, error } = await supabase
    .from('contact_leads')
    .select('id, created_at, name, organization, email, phone, interest, message, status')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    console.error('No se pudieron listar leads:', error);
    container.innerHTML = '';
    setStatus(
      status,
      error.code === '42P01'
        ? 'La tabla contact_leads no existe todavía. Ejecuta su migración en Supabase.'
        : 'No se pudo cargar la lista de leads.',
      'error'
    );
    return;
  }

  const { table, tbody } = makeTable(['Fecha', 'Nombre', 'Correo', 'Teléfono', 'Interés', 'Mensaje', 'Estado']);
  container.innerHTML = '';
  container.appendChild(table);

  (data || []).forEach((lead) => {
    const tr = document.createElement('tr');
    const values = [
      formatDate(lead.created_at),
      lead.name || '—',
      lead.email || '—',
      lead.phone || '—',
      lead.interest || '—',
      lead.message || '—',
      lead.status || '—',
    ];
    values.forEach((value, index) => {
      const td = document.createElement('td');
      td.textContent = value;
      if (index === 5) td.className = 'min-w-[260px] whitespace-pre-wrap';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  setStatus(status, data?.length ? '' : 'No hay leads todavía.');
}

async function loadTrivia() {
  if (!supabase) return;

  const settings = await getTriviaSettings();
  const secondsInput = document.getElementById('admin-trivia-seconds');
  if (secondsInput) secondsInput.value = settings?.question_seconds || 10;

  const [topicsResult, questionsResult] = await Promise.all([
    supabase.from('trivia_topics').select('slug, name, description').order('sort_order', { ascending: true }),
    supabase
      .from('trivia_questions')
      .select('id, topic_slug, difficulty, prompt, options, correct_index, active')
      .order('topic_slug', { ascending: true })
      .order('difficulty', { ascending: true })
      .order('id', { ascending: true }),
  ]);

  if (topicsResult.error || questionsResult.error) {
    console.error('No se pudo cargar la trivia:', topicsResult.error || questionsResult.error);
    setStatus(document.getElementById('admin-trivia-status'), 'No se pudo cargar el banco de preguntas.', 'error');
    return;
  }

  topics = topicsResult.data || [];
  questions = questionsResult.data || [];

  const topicFilter = document.getElementById('admin-trivia-topic-filter');
  if (topicFilter) {
    topicFilter.innerHTML = '<option value="">Todos</option>';
    topics.forEach((topic) => {
      const option = document.createElement('option');
      option.value = topic.slug;
      option.textContent = topic.name;
      topicFilter.appendChild(option);
    });
  }

  renderTriviaTable();
}

function renderTriviaTable() {
  const container = document.getElementById('admin-trivia-table');
  const status = document.getElementById('admin-trivia-status');
  if (!container) return;

  const topicFilter = document.getElementById('admin-trivia-topic-filter')?.value || '';
  const difficultyFilter = document.getElementById('admin-trivia-difficulty-filter')?.value || '';
  const search = (document.getElementById('admin-trivia-search')?.value || '').toLowerCase();

  const filtered = questions.filter((question) => {
    if (topicFilter && question.topic_slug !== topicFilter) return false;
    if (difficultyFilter && question.difficulty !== difficultyFilter) return false;
    if (search && !question.prompt.toLowerCase().includes(search) && !question.id.toLowerCase().includes(search)) return false;
    return true;
  });

  const { table, tbody } = makeTable(['ID', 'Tema', 'Dificultad', 'Pregunta', 'Correcta', 'Activa', '']);
  container.innerHTML = '';
  container.appendChild(table);

  filtered.forEach((question) => {
    const tr = document.createElement('tr');

    const id = document.createElement('td');
    id.textContent = question.id;
    id.className = 'font-mono text-[0.7rem]';
    tr.appendChild(id);

    const topic = document.createElement('td');
    topic.textContent = topics.find((item) => item.slug === question.topic_slug)?.name || question.topic_slug;
    tr.appendChild(topic);

    const difficulty = document.createElement('td');
    difficulty.textContent = DIFFICULTY_LABELS[question.difficulty] || question.difficulty;
    tr.appendChild(difficulty);

    const prompt = document.createElement('td');
    prompt.textContent = question.prompt;
    prompt.className = 'min-w-[260px] max-w-[420px]';
    tr.appendChild(prompt);

    const correct = document.createElement('td');
    correct.textContent = (question.options || [])[question.correct_index] || '—';
    correct.className = 'min-w-[180px]';
    tr.appendChild(correct);

    const active = document.createElement('td');
    active.textContent = question.active ? 'Sí' : 'No';
    tr.appendChild(active);

    const actions = document.createElement('td');
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'font-label text-label-md text-light-secondary dark:text-dark-secondary-accent underline underline-offset-2';
    edit.textContent = 'Editar';
    edit.addEventListener('click', () => openQuestionDialog(question));
    actions.appendChild(edit);
    tr.appendChild(actions);

    tbody.appendChild(tr);
  });

  setStatus(status, filtered.length ? `${filtered.length} pregunta(s).` : 'No hay preguntas con esos filtros.');
}

function createQuestionDialog() {
  if (questionDialog) return;

  questionDialog = document.createElement('dialog');
  questionDialog.className = 'auth-dialog';
  questionDialog.id = 'trivia-question-dialog';
  questionDialog.innerHTML = `
    <div class="auth-dialog-panel rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface">
      <header class="flex items-start justify-between gap-gutter-md">
        <div class="flex flex-col gap-gutter-xs">
          <p class="font-label text-label-md uppercase tracking-wide text-light-secondary dark:text-dark-secondary-accent">Trivia</p>
          <h2 class="font-headline text-headline-md" id="question-dialog-title">Nueva pregunta</h2>
        </div>
        <button aria-label="Cerrar editor" class="auth-dialog-close" id="question-dialog-close" type="button">×</button>
      </header>
      <form class="auth-form mt-4" id="question-form">
        <input id="question-id" type="hidden"/>
        <label class="form-label" for="question-topic">Tema</label>
        <select class="form-control" id="question-topic" required></select>
        <label class="form-label" for="question-difficulty">Dificultad</label>
        <select class="form-control" id="question-difficulty" required>
          <option value="easy">Fácil</option>
          <option value="medium">Intermedio</option>
          <option value="hard">Difícil</option>
        </select>
        <label class="form-label" for="question-prompt">Pregunta</label>
        <textarea class="form-control" id="question-prompt" maxlength="1000" required rows="3"></textarea>
        <label class="form-label" for="question-option-0">Alternativa 1</label>
        <input class="form-control" id="question-option-0" required type="text"/>
        <label class="form-label" for="question-option-1">Alternativa 2</label>
        <input class="form-control" id="question-option-1" required type="text"/>
        <label class="form-label" for="question-option-2">Alternativa 3</label>
        <input class="form-control" id="question-option-2" required type="text"/>
        <label class="form-label" for="question-option-3">Alternativa 4</label>
        <input class="form-control" id="question-option-3" required type="text"/>
        <label class="form-label" for="question-correct">Respuesta correcta</label>
        <select class="form-control" id="question-correct" required>
          <option value="0">Alternativa 1</option>
          <option value="1">Alternativa 2</option>
          <option value="2">Alternativa 3</option>
          <option value="3">Alternativa 4</option>
        </select>
        <label class="auth-check"><input id="question-active" type="checkbox" checked/> Pregunta activa</label>
        <div class="flex flex-wrap gap-gutter-sm">
          <button class="auth-submit" type="submit">Guardar pregunta</button>
          <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-lg" id="question-dialog-cancel" type="button">Cancelar</button>
          <button class="auth-logout" id="question-delete" type="button" hidden>Eliminar pregunta</button>
        </div>
        <p class="form-status" data-state="info" id="question-status" role="status"></p>
      </form>
    </div>
  `;
  document.body.appendChild(questionDialog);

  questionForm = questionDialog.querySelector('#question-form');
  questionForm.addEventListener('submit', saveQuestion);
  questionDialog.querySelector('#question-dialog-close')?.addEventListener('click', () => questionDialog.close());
  questionDialog.querySelector('#question-dialog-cancel')?.addEventListener('click', () => questionDialog.close());
  questionDialog.querySelector('#question-delete')?.addEventListener('click', deleteQuestion);
  questionDialog.addEventListener('click', (event) => {
    if (event.target === questionDialog) questionDialog.close();
  });
}

function fillQuestionTopicSelect() {
  const select = questionDialog?.querySelector('#question-topic');
  if (!select) return;
  select.innerHTML = '';
  topics.forEach((topic) => {
    const option = document.createElement('option');
    option.value = topic.slug;
    option.textContent = topic.name;
    select.appendChild(option);
  });
}

function openQuestionDialog(question = null) {
  if (!questionDialog) return;
  editingQuestionId = question?.id || null;
  fillQuestionTopicSelect();

  const title = questionDialog.querySelector('#question-dialog-title');
  if (title) title.textContent = question ? 'Editar pregunta' : 'Nueva pregunta';

  questionDialog.querySelector('#question-id').value = question?.id || '';
  questionDialog.querySelector('#question-topic').value = question?.topic_slug || topics[0]?.slug || '';
  questionDialog.querySelector('#question-difficulty').value = question?.difficulty || 'medium';
  questionDialog.querySelector('#question-prompt').value = question?.prompt || '';

  [0, 1, 2, 3].forEach((index) => {
    questionDialog.querySelector(`#question-option-${index}`).value = question?.options?.[index] || '';
  });
  questionDialog.querySelector('#question-correct').value = String(question?.correct_index ?? 0);
  questionDialog.querySelector('#question-active').checked = question ? Boolean(question.active) : true;
  questionDialog.querySelector('#question-delete').hidden = !question;
  setStatus(questionDialog.querySelector('#question-status'), '');

  questionDialog.showModal();
  questionDialog.querySelector('#question-prompt').focus();
}

async function saveQuestion(event) {
  event.preventDefault();
  const status = questionDialog.querySelector('#question-status');
  const prompts = [0, 1, 2, 3].map((index) => questionDialog.querySelector(`#question-option-${index}`).value.trim());

  if (prompts.some((option) => !option)) {
    setStatus(status, 'Completa las cuatro alternativas.', 'error');
    return;
  }

  const existing = questions.find((item) => item.id === editingQuestionId);
  const id = editingQuestionId || `custom-${crypto.randomUUID()}`;

  const payload = {
    id,
    topic_slug: questionDialog.querySelector('#question-topic').value,
    difficulty: questionDialog.querySelector('#question-difficulty').value,
    prompt: questionDialog.querySelector('#question-prompt').value.trim(),
    options: prompts,
    correct_index: Number(questionDialog.querySelector('#question-correct').value),
    active: questionDialog.querySelector('#question-active').checked,
    ...(existing ? {} : {}),
  };

  const { error } = await supabase.from('trivia_questions').upsert(payload);
  if (error) {
    console.error('No se pudo guardar la pregunta:', error);
    setStatus(status, 'No se pudo guardar. Revisa los campos e inténtalo de nuevo.', 'error');
    return;
  }

  questionDialog.close();
  await loadTrivia();
}

async function deleteQuestion() {
  if (!editingQuestionId) return;
  const confirmed = window.confirm('¿Eliminar esta pregunta? Esta acción no se puede deshacer.');
  if (!confirmed) return;

  const status = questionDialog.querySelector('#question-status');
  const { error } = await supabase.from('trivia_questions').delete().eq('id', editingQuestionId);

  if (error) {
    console.error('No se pudo eliminar la pregunta:', error);
    setStatus(status, 'No se pudo eliminar. Es posible que ya tenga intentos registrados; puedes desactivarla.', 'error');
    return;
  }

  questionDialog.close();
  await loadTrivia();
}

async function exportQuestions() {
  if (!questions.length) await loadTrivia();
  const exportPayload = {
    exported_at: new Date().toISOString(),
    questions: questions.map((question) => ({
      id: question.id,
      topic_slug: question.topic_slug,
      difficulty: question.difficulty,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correct_index,
      active: question.active,
    })),
  };
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'otace-trivia-banco.json';
  link.click();
  URL.revokeObjectURL(url);
}

async function importQuestions(event) {
  const input = event.target;
  const file = input.files?.[0];
  const status = document.getElementById('admin-trivia-status');
  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());
    const rawQuestions = Array.isArray(parsed) ? parsed : parsed.questions;
    const rootSlug = parsed.slug || parsed.topic_slug || null;

    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      throw new Error('El JSON no contiene preguntas.');
    }

    const payload = rawQuestions.map((item, index) => {
      const difficulty = item.difficulty;
      const options = item.options;
      const correctIndex = item.correctIndex ?? item.correct_index;
      const topicSlug = item.topic_slug || rootSlug;
      const prompt = item.prompt || item.question;
      const id = item.id || `custom-${crypto.randomUUID()}`;

      if (!['easy', 'medium', 'hard'].includes(difficulty)) {
        throw new Error(`Dificultad inválida en la pregunta ${index + 1}.`);
      }
      if (!Array.isArray(options) || options.length !== 4) {
        throw new Error(`La pregunta ${index + 1} debe tener 4 alternativas.`);
      }
      if (!Number.isInteger(Number(correctIndex)) || Number(correctIndex) < 0 || Number(correctIndex) > 3) {
        throw new Error(`Respuesta correcta inválida en la pregunta ${index + 1}.`);
      }
      if (!topicSlug) throw new Error('El JSON no indica el tema (slug o topic_slug).');
      if (!prompt) throw new Error(`Falta el texto de la pregunta ${index + 1}.`);

      return {
        id,
        topic_slug: topicSlug,
        difficulty,
        prompt,
        options,
        correct_index: Number(correctIndex),
        active: item.active !== false,
      };
    });

    setStatus(status, `Importando ${payload.length} preguntas…`);
    const { error } = await supabase.from('trivia_questions').upsert(payload);

    if (error) {
      console.error('No se pudo importar el JSON:', error);
      setStatus(status, 'No se pudo importar el JSON. Revisa el formato y los temas.', 'error');
      return;
    }

    setStatus(status, `Importadas ${payload.length} preguntas.`, 'success');
    input.value = '';
    await loadTrivia();
  } catch (error) {
    console.error('JSON de trivia inválido:', error);
    setStatus(status, error.message || 'El archivo no es un JSON válido.', 'error');
    input.value = '';
  }
}

async function loadAnalytics() {
  const container = document.getElementById('admin-analytics-content');
  const status = document.getElementById('admin-analytics-status');
  if (!container || !supabase) return;

  setStatus(status, 'Consultando Vercel…');
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    setStatus(status, 'Tu sesión expiró. Vuelve a iniciar sesión.', 'error');
    return;
  }

  const base = window.location.hostname.endsWith('github.io') ? 'https://otace-ten.vercel.app' : '';
  const response = await fetch(`${base}/api/admin/analytics`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    container.innerHTML = '';
    if (data?.error === 'analytics_not_configured') {
      const missing = Array.isArray(data.missing) && data.missing.length
        ? data.missing.join(', ')
        : 'VERCEL_ANALYTICS_TOKEN o VERCEL_PROJECT_ID';
      setStatus(status, `Faltan ${missing} en Vercel.` + (data.team_missing ? ' También falta VERCEL_TEAM_ID.' : ''), 'error');
    } else if (data?.error === 'vercel_analytics_failed') {
      const code = Number(data.vercel_status);
      let message = 'Vercel rechazó la consulta. Revisa token, Project ID y Team ID.';
      if (code === 401 || code === 403) {
        message = 'Vercel rechazó el token. Revisa que el valor sea el token completo, que no esté vencido y que tenga acceso al equipo conergia.';
      } else if (code === 404) {
        message = 'Vercel no encontró el proyecto o el equipo. Revisa VERCEL_PROJECT_ID y VERCEL_TEAM_ID.';
      } else if (code === 429) {
        message = 'Vercel limitó temporalmente las consultas. Intenta más tarde.';
      } else if (code) {
        message = `Vercel respondió con ${code}. Revisa token, Project ID y Team ID.`;
      }
      if (data.team_missing) message += ' Falta VERCEL_TEAM_ID.';
      if (data.vercel_message) message += ` Detalle de Vercel: ${data.vercel_message}`;
      setStatus(status, message, 'error');
    } else {
      setStatus(status, 'No se pudieron consultar las estadísticas de Vercel.', 'error');
    }
    return;
  }

  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-gutter-md';

  const cards = [
    ['Visitas (30 días)', data.totals?.visitors ?? 0],
    ['Páginas vistas (30 días)', data.totals?.pageviews ?? 0],
  ];

  cards.forEach(([label, value]) => {
    const card = document.createElement('div');
    card.className = 'rounded-lg border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md';
    const labelEl = document.createElement('p');
    labelEl.className = 'font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
    labelEl.textContent = label;
    const valueEl = document.createElement('p');
    valueEl.className = 'font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums';
    valueEl.textContent = String(value);
    card.append(labelEl, valueEl);
    grid.appendChild(card);
  });
  container.appendChild(grid);

  if (data.topPages?.length) {
    const title = document.createElement('h4');
    title.className = 'font-label text-label-lg text-light-primary dark:text-dark-primary mt-4 mb-2';
    title.textContent = 'Páginas principales';
    container.appendChild(title);

    const { table, tbody } = makeTable(['Ruta', 'Páginas vistas', 'Visitantes']);
    data.topPages.forEach((page) => {
      const tr = document.createElement('tr');
      [page.path || '/', page.pageviews, page.visitors].forEach((value) => {
        const td = document.createElement('td');
        td.textContent = String(value ?? '—');
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    container.appendChild(table);
  } else {
    const empty = document.createElement('p');
    empty.className = 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
    empty.textContent = 'Vercel todavía no tiene datos de páginas para mostrar.';
    container.appendChild(empty);
  }

  setStatus(status, '');
}

function applyAdminVisibility(authState) {
  const role = authState.profile?.role;
  const isAdmin = role === 'admin' || role === 'super_admin';

  if (section) section.hidden = !isAdmin;
  if (!isAdmin) return;

  currentUser = authState.user;
  currentRole = role;
  renderShell();
  loadTab(activeTab);
}

export function initAdmin() {
  if (!root || !section) return;
  renderShell();

  onAuthChange((authState) => {
    if (!authState.loading) applyAdminVisibility(authState);
  });
}
