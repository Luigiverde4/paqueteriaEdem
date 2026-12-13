import { apiRequest } from './api.js';
import { NOTIFICATION_CHANNEL_LABELS } from './notificationChannels.js';
import {
  createPagination,
  FIRST_PAGE,
  getPageCount,
  isPageOutOfRange,
} from './pagination.js';
import { showToast } from './toast.js';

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
// espera tras teclear el plazo, para no pedir el listado con cada dígito
const FILTER_DEBOUNCE_MS = 300;

const filterForm = document.getElementById('forgotten-form');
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
const pagination = createPagination(
  document.getElementById('forgotten-pagination'),
  page => loadForgottenPackages(currentDays, page),
);

// cada botón de una fila abre su diálogo
const ROW_ACTION_DIALOGS = { notify: notifyDialog, return: returnDialog };

// Código del paquete del diálogo abierto. Se guarda el código y no la fila porque
// recargar el listado sustituye las filas mientras el diálogo sigue abierto.
let selectedCode = null;
// Al cambiar el plazo pueden quedar varias peticiones en vuelo: solo se pinta la
// última, por si una anterior responde más tarde.
let latestListRequestId = 0;
let isListLoading = false;
let filterTimeoutId = null;
// Para volver a pedir la misma página tras avisar o devolver un paquete. El plazo
// se guarda aparte del campo, que puede tener un valor no válido o aún no
// cargado: así cambiar de página o recargar no cambia el plazo sin querer.
let currentPage = FIRST_PAGE;
let currentDays = daysInput.value;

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

// La fecha y el canal se pintan juntos: al cargar y al registrar un aviso nuevo
function setLastNotified(row, lastNotifiedAt, channel) {
  setCellText(row, 'lastNotifiedAt', formatLastNotified(lastNotifiedAt));
  setCellText(
    row,
    'lastNotifiedChannel',
    NOTIFICATION_CHANNEL_LABELS[channel] ?? '',
  );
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
  setLastNotified(
    row,
    forgottenPackage.lastNotifiedAt,
    forgottenPackage.lastNotifiedChannel,
  );
  return row;
}

function updateEmptyState() {
  const isEmpty = tableBody.children.length === 0;
  table.hidden = isEmpty;
  showStatus(isEmpty ? NO_FORGOTTEN_PACKAGES_TEXT : '');
}

function findRowByCode(code) {
  return [...tableBody.rows].find(row => row.dataset.code === code);
}

// Un plazo nuevo empieza por la primera página.
async function loadForgottenPackages(days, page = FIRST_PAGE) {
  const requestId = ++latestListRequestId;
  // El plazo y la página cambian a la vez: si se devuelve un paquete antes de que
  // llegue la respuesta, la recarga pide esta página y no la del plazo anterior.
  currentDays = days;
  currentPage = page;
  isListLoading = true;
  // con la tabla ya visible, el texto empujaría las filas a cada cambio de plazo
  if (table.hidden) {
    showStatus(LOADING_TEXT);
  }

  try {
    const pageResult = await apiRequest(
      `/forgotten-packages?${new URLSearchParams({ days, page })}`,
    );
    if (requestId !== latestListRequestId) {
      return;
    }
    // al devolver el último paquete de la última página, esa página ya no existe
    if (isPageOutOfRange(pageResult)) {
      loadForgottenPackages(days, getPageCount(pageResult));
      return;
    }
    tableBody.replaceChildren(...pageResult.items.map(renderRow));
    pagination.render(pageResult);
    updateEmptyState();
  } catch (error) {
    if (requestId !== latestListRequestId) {
      return;
    }
    tableBody.replaceChildren();
    table.hidden = true;
    pagination.hide();
    showStatus(error.message, { isError: true });
  } finally {
    if (requestId === latestListRequestId) {
      isListLoading = false;
    }
  }
}

// Con un plazo no válido (vacío, 0…) se deja el listado como está; el campo se
// marca en rojo y, al pulsar Enter, el navegador explica qué falla.
daysInput.addEventListener('input', () => {
  clearTimeout(filterTimeoutId);
  if (daysInput.checkValidity()) {
    // los controles apuntan al plazo anterior hasta que llegue el nuevo
    pagination.hide();
    filterTimeoutId = setTimeout(
      () => loadForgottenPackages(daysInput.value),
      FILTER_DEBOUNCE_MS,
    );
  }
});

// Enter en el campo envía el formulario aunque no tenga botón
filterForm.addEventListener('submit', event => {
  event.preventDefault();
  clearTimeout(filterTimeoutId);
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
  selectedCode = row.dataset.code;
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
    await sendRequest();
    dialog.close();
    // un listado que se estaba pidiendo pudo calcularse antes de esta acción y
    // deshacerla en pantalla al llegar: se pide de nuevo
    if (isListLoading) {
      loadForgottenPackages(currentDays, currentPage);
    }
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
  // se fija ahora: con Escape se puede abrir otro diálogo antes de la respuesta
  const code = selectedCode;

  submitDialogAction(notifyDialog, async () => {
    const notificationEvent = await apiRequest(
      `/packages/${encodeURIComponent(code)}/notifications`,
      { method: 'POST', body: { channel } },
    );
    const row = findRowByCode(code);
    if (row) {
      setLastNotified(
        row,
        notificationEvent.createdAt,
        notificationEvent.details.channel,
      );
    }
    showToast(`Aviso a ${code} registrado`);
  });
});

renderChannelOptions();

returnForm.addEventListener('submit', async event => {
  event.preventDefault();
  const reason = new FormData(returnForm).get('reason');
  // se fija ahora: con Escape se puede abrir otro diálogo antes de la respuesta
  const code = selectedCode;

  const isReturned = await submitDialogAction(returnDialog, async () => {
    await apiRequest(`/packages/${encodeURIComponent(code)}/return`, {
      method: 'POST',
      body: { reason },
    });
    findRowByCode(code)?.remove();
  });
  if (!isReturned) {
    return;
  }

  // Se vuelve a pedir la página: sube el siguiente paquete a ocupar el hueco y se
  // actualiza el total. Si era el único de la página, la carga salta a la anterior.
  loadForgottenPackages(currentDays, currentPage);
  showToast(`Paquete ${code} devuelto al transportista`);
  // el diálogo devolvería el foco al botón de una fila que ya no existe
  pageTitle.focus();
});
