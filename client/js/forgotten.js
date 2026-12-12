import { apiRequest } from './api.js';

const LAST_NOTIFIED_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});
const PACKAGE_DETAIL_PATH = '/recepcion/paquete.html';
const EMPTY_CELL_TEXT = '—';
const NEVER_NOTIFIED_TEXT = 'Nunca';
const LOADING_TEXT = 'Cargando…';
const NO_FORGOTTEN_PACKAGES_TEXT = 'No hay paquetes olvidados con ese plazo';

// las claves son los canales que acepta la API; los textos, lo que ve recepción
const NOTIFICATION_CHANNEL_LABELS = {
  whatsapp: 'WhatsApp',
  email: 'Email',
  phone: 'Teléfono',
  in_person: 'En persona',
  other: 'Otro',
};

const filterForm = document.getElementById('forgotten-form');
const filterButton = filterForm.querySelector('button[type="submit"]');
const daysInput = document.getElementById('forgotten-days');
const statusMessage = document.getElementById('forgotten-status');
const table = document.getElementById('forgotten-table');
const tableBody = document.getElementById('forgotten-body');
const rowTemplate = document.getElementById('forgotten-row-template');
const notifyDialog = document.getElementById('notify-dialog');
const notifyForm = document.getElementById('notify-form');
const notifyChannels = document.getElementById('notify-channels');
const returnDialog = document.getElementById('return-dialog');
const returnForm = document.getElementById('return-form');
const pageTitle = document.getElementById('forgotten-title');

// cada botón de una fila abre su diálogo
const ROW_ACTION_DIALOGS = { notify: notifyDialog, return: returnDialog };

// fila sobre la que se ha abierto el diálogo, para actualizarla al confirmar
let selectedRow = null;

function showStatus(text, { isError = false } = {}) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle('alert', isError);
  statusMessage.classList.toggle('alert--error', isError);
}

function formatLastNotified(lastNotifiedAt) {
  return lastNotifiedAt
    ? LAST_NOTIFIED_FORMATTER.format(new Date(lastNotifiedAt))
    : NEVER_NOTIFIED_TEXT;
}

function getDetailUrl(code) {
  return `${PACKAGE_DETAIL_PATH}?${new URLSearchParams({ code })}`;
}

function setCellText(row, field, text) {
  row.querySelector(`[data-field="${field}"]`).textContent = text;
}

function renderRow(forgottenPackage) {
  const row = rowTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.code = forgottenPackage.code;

  const codeLink = row.querySelector('[data-field="code"]');
  codeLink.href = getDetailUrl(forgottenPackage.code);
  codeLink.textContent = forgottenPackage.code;
  // «Avisar» se repite en cada fila: el código oculto dice a qué paquete se refiere
  for (const actionCode of row.querySelectorAll('[data-field="actionCode"]')) {
    actionCode.textContent = forgottenPackage.code;
  }

  setCellText(row, 'recipientName', forgottenPackage.recipientName);
  setCellText(
    row,
    'recipientCompany',
    forgottenPackage.recipientCompany ?? EMPTY_CELL_TEXT,
  );
  setCellText(row, 'daysInStorage', String(forgottenPackage.daysInStorage));
  setCellText(
    row,
    'lastNotifiedAt',
    formatLastNotified(forgottenPackage.lastNotifiedAt),
  );
  return row;
}

// se usa al cargar y cada vez que una fila sale del listado
function updateEmptyState() {
  const isEmpty = tableBody.children.length === 0;
  table.hidden = isEmpty;
  showStatus(isEmpty ? NO_FORGOTTEN_PACKAGES_TEXT : '');
}

async function loadForgottenPackages(days) {
  showStatus(LOADING_TEXT);
  filterButton.disabled = true;

  try {
    const forgottenPackages = await apiRequest(
      `/forgotten-packages?${new URLSearchParams({ days })}`,
    );
    tableBody.replaceChildren(...forgottenPackages.map(renderRow));
    updateEmptyState();
  } catch (error) {
    tableBody.replaceChildren();
    table.hidden = true;
    showStatus(error.message, { isError: true });
  } finally {
    filterButton.disabled = false;
  }
}

filterForm.addEventListener('submit', event => {
  event.preventDefault();
  loadForgottenPackages(daysInput.value);
});

loadForgottenPackages(daysInput.value);

function renderChannelOptions() {
  const options = Object.entries(NOTIFICATION_CHANNEL_LABELS).map(
    ([channel, text], index) => {
      const option = document.createElement('label');
      option.className = 'forgotten__channel';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'channel';
      radio.value = channel;
      // con un radio required el navegador ya exige elegir uno del grupo
      radio.required = index === 0;
      option.append(radio, text);
      return option;
    },
  );
  notifyChannels.replaceChildren(...options);
}

function openDialog(dialog, row) {
  selectedRow = row;
  dialog.querySelector('form').reset();
  dialog.querySelector('[role="alert"]').hidden = true;
  dialog.querySelector('[data-field="dialogCode"]').textContent =
    row.dataset.code;
  dialog.showModal();
}

// Si la petición falla, el diálogo sigue abierto con el error para poder
// reintentarlo o cancelar.
async function submitDialogAction(dialog, sendRequest) {
  const errorMessage = dialog.querySelector('[role="alert"]');
  const submitButton = dialog.querySelector('button[type="submit"]');
  errorMessage.hidden = true;
  submitButton.disabled = true;

  try {
    await sendRequest(selectedRow.dataset.code);
    dialog.close();
    return true;
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
    return false;
  } finally {
    submitButton.disabled = false;
  }
}

tableBody.addEventListener('click', event => {
  const actionButton = event.target.closest('button[data-action]');
  if (actionButton) {
    openDialog(
      ROW_ACTION_DIALOGS[actionButton.dataset.action],
      actionButton.closest('tr'),
    );
  }
});

// Escape ya lo cierra el propio <dialog>; esto es para el botón «Cancelar»
document.addEventListener('click', event => {
  event.target
    .closest('[data-action="close-dialog"]')
    ?.closest('dialog')
    .close();
});

notifyForm.addEventListener('submit', event => {
  event.preventDefault();
  const channel = new FormData(notifyForm).get('channel');

  submitDialogAction(notifyDialog, async code => {
    const notificationEvent = await apiRequest(
      `/packages/${encodeURIComponent(code)}/notifications`,
      { method: 'POST', body: { channel } },
    );
    setCellText(
      selectedRow,
      'lastNotifiedAt',
      formatLastNotified(notificationEvent.createdAt),
    );
  });
});

renderChannelOptions();

returnForm.addEventListener('submit', async event => {
  event.preventDefault();
  const reason = new FormData(returnForm).get('reason');
  const { code } = selectedRow.dataset;

  const isReturned = await submitDialogAction(returnDialog, async () => {
    await apiRequest(`/packages/${encodeURIComponent(code)}/return`, {
      method: 'POST',
      body: { reason },
    });
    selectedRow.remove();
  });
  if (!isReturned) {
    return;
  }

  updateEmptyState();
  if (!table.hidden) {
    showStatus(`Paquete ${code} devuelto al transportista`);
  }
  // el diálogo devolvería el foco al botón de una fila que ya no existe
  pageTitle.focus();
});
