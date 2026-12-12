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

const filterForm = document.getElementById('forgotten-form');
const filterButton = filterForm.querySelector('button[type="submit"]');
const daysInput = document.getElementById('forgotten-days');
const statusMessage = document.getElementById('forgotten-status');
const table = document.getElementById('forgotten-table');
const tableBody = document.getElementById('forgotten-body');
const rowTemplate = document.getElementById('forgotten-row-template');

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
