const STORAGE_KEY = 'otace-catalog-selection';
const KIND_LABELS = {
  charla: 'Charla',
  formacion: 'Formación',
};

const panel = document.getElementById('catalog-selection-panel');
const list = document.getElementById('catalog-selection-list');
const count = document.getElementById('catalog-selection-count');
const clearButton = document.getElementById('catalog-clear');
const requestButton = document.getElementById('catalog-request-budget');
const panelStatus = document.getElementById('catalog-selection-status');
const messageField = document.getElementById('lead-message');
const interestField = document.getElementById('lead-interest');
const formSection = document.getElementById('formulario');

let selection = [];
let checkboxes = [];

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.title) : [];
  } catch {
    return [];
  }
}

function saveStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // The selection still works while the page is open.
  }
}

function checkboxTitle(input) {
  const item = input.closest('.program-item');
  return item?.querySelector('.program-title')?.textContent?.trim() || '';
}

function checkboxKind(input) {
  return input.dataset.courseKind === 'charla' ? 'charla' : 'formacion';
}

function aiDurationSelect(input) {
  return input.closest('.program-item')?.querySelector('[data-ai-duration]');
}

function checkboxId(input) {
  if (input.dataset.courseAi === 'true') return 'formacion-ia-profesionales';
  return `${checkboxKind(input)}-${slugify(checkboxTitle(input))}`;
}

function selectionItemFor(input) {
  const kind = checkboxKind(input);
  const title = checkboxTitle(input);
  const id = checkboxId(input);

  if (input.dataset.courseAi === 'true') {
    const select = aiDurationSelect(input);
    const durationLabel = select?.selectedOptions?.[0]?.textContent?.trim() || '';
    return {
      id,
      kind,
      title: durationLabel ? `${title} — ${durationLabel}` : title,
      duration: select?.value || '4',
    };
  }

  return { id, kind, title };
}

function setPanelStatus(text, type = 'info') {
  if (!panelStatus) return;
  panelStatus.textContent = text;
  panelStatus.dataset.state = type;
}

function ensureQuickBar() {
  let bar = document.getElementById('catalog-quick-bar');
  if (bar) return bar;

  bar = document.createElement('div');
  bar.id = 'catalog-quick-bar';
  bar.className = 'catalog-quick-bar';
  bar.hidden = true;
  bar.innerHTML = `
    <div class="catalog-quick-bar-inner">
      <p class="catalog-quick-bar-text"><strong id="catalog-quick-count">0</strong> actividades seleccionadas</p>
      <button class="inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary" id="catalog-quick-request" type="button">Solicitar información</button>
    </div>
  `;
  document.body.appendChild(bar);
  document.getElementById('catalog-quick-request')?.addEventListener('click', requestBudget);
  return bar;
}

function renderPanel() {
  if (!panel || !list || !count) return;

  panel.hidden = selection.length === 0;
  count.textContent = String(selection.length);

  const quickBar = ensureQuickBar();
  quickBar.hidden = selection.length === 0;
  const quickCount = document.getElementById('catalog-quick-count');
  if (quickCount) quickCount.textContent = String(selection.length);

  list.innerHTML = '';

  selection.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'catalog-selection-item';

    const text = document.createElement('span');
    text.textContent = `${KIND_LABELS[item.kind] || 'Actividad'}: ${item.title}`;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'catalog-selection-remove';
    remove.textContent = 'Quitar';
    remove.setAttribute('aria-label', `Quitar ${item.title}`);
    remove.addEventListener('click', () => removeSelection(item.id));

    li.append(text, remove);
    list.appendChild(li);
  });
}

function syncCheckboxes() {
  checkboxes.forEach((input) => {
    const id = checkboxId(input);
    const selected = selection.some((item) => item.id === id);
    input.checked = selected;
    input.setAttribute('aria-label', `Me interesa: ${checkboxTitle(input)}`);

    if (input.dataset.courseAi === 'true') {
      const select = aiDurationSelect(input);
      const stored = selection.find((item) => item.id === id);
      if (select && stored?.duration && Array.from(select.options).some((option) => option.value === stored.duration)) {
        select.value = stored.duration;
      }
    }
  });
}

function addOrUpdateSelection(input) {
  const item = selectionItemFor(input);
  const index = selection.findIndex((existing) => existing.id === item.id);
  if (index === -1) selection.push(item);
  else selection[index] = item;
}

function removeSelection(id) {
  selection = selection.filter((item) => item.id !== id);
  checkboxes.forEach((input) => {
    if (checkboxId(input) === id) input.checked = false;
  });
  saveStorage();
  renderPanel();
}

function handleCheckboxChange(input, event) {
  if (event.target.checked) addOrUpdateSelection(input);
  else selection = selection.filter((item) => item.id !== checkboxId(input));
  saveStorage();
  renderPanel();
  setPanelStatus('');
}

function handleDurationChange(input) {
  if (input.checked) {
    addOrUpdateSelection(input);
    saveStorage();
    renderPanel();
  }
}

function buildMessageBlock() {
  const lines = ['Cursos de interés:'];
  selection.forEach((item) => {
    lines.push(`- ${KIND_LABELS[item.kind] || 'Actividad'}: ${item.title}`);
  });
  return lines.join('\n');
}

function requestBudget() {
  if (selection.length === 0) return;

  if (!messageField) {
    saveStorage();
    setPanelStatus('Abriendo el formulario con los cursos seleccionados…', 'info');
    window.location.href = './index.html?presupuesto=1#formulario';
    return;
  }

  let existing = messageField.value.trim();
  if (existing.startsWith('Cursos de interés:')) {
    const separator = existing.indexOf('\n\n');
    existing = separator === -1 ? '' : existing.slice(separator + 2).trim();
  }

  const block = buildMessageBlock();
  messageField.value = existing ? `${block}\n\n${existing}` : block;
  messageField.dispatchEvent(new Event('input', { bubbles: true }));

  if (interestField) interestField.value = 'Presupuesto de formación';

  const leadStatus = document.getElementById('lead-status');
  if (leadStatus) {
    leadStatus.textContent = 'Cursos seleccionados añadidos al mensaje.';
    leadStatus.dataset.state = 'info';
  }

  setPanelStatus('Cursos añadidos al formulario. Puedes revisar o editar el mensaje antes de enviarlo.', 'success');
  formSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.setTimeout(() => messageField.focus({ preventScroll: true }), 650);
}

function clearSelection() {
  selection = [];
  saveStorage();
  syncCheckboxes();
  renderPanel();
  setPanelStatus('');
}

function initCatalog() {
  checkboxes = Array.from(document.querySelectorAll('.program-checkbox'));
  if (!checkboxes.length) return;

  ensureQuickBar();
  selection = readStorage();
  checkboxes.forEach((input) => {
    input.dataset.courseId = checkboxId(input);
    input.setAttribute('aria-label', `Me interesa: ${checkboxTitle(input)}`);
    input.addEventListener('change', (event) => handleCheckboxChange(input, event));

    if (input.dataset.courseAi === 'true') {
      aiDurationSelect(input)?.addEventListener('change', () => handleDurationChange(input));
    }
  });

  selection = selection.filter((item) => checkboxes.some((input) => checkboxId(input) === item.id));
  syncCheckboxes();
  renderPanel();

  clearButton?.addEventListener('click', clearSelection);
  requestButton?.addEventListener('click', requestBudget);

  document.querySelectorAll('a[href="#formulario"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (selection.length === 0) return;
      event.preventDefault();
      requestBudget();
    });
  });

  if (new URLSearchParams(window.location.search).get('presupuesto') === '1' && selection.length > 0) {
    requestBudget();
  }
}

initCatalog();
