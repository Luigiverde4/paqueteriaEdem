import { apiRequest } from './api.js';

const RECEIVED_AT_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});
const PACKAGE_DETAIL_PATH = '/recepcion/paquete.html';
const DEFAULT_STATUS = 'IN_STORAGE';
const STATUS_LABELS = {
  IN_STORAGE: 'En almacén',
  DELIVERED: 'Entregado',
  RETURNED: 'Devuelto',
};
const EMPTY_CELL_TEXT = '—';
const LOADING_TEXT = 'Cargando…';
const NO_RESULTS_TEXT = 'No hay paquetes que coincidan';

const form = document.getElementById('search-form');
const queryInput = document.getElementById('search-query');
const statusSelect = document.getElementById('search-status');
const statusMessage = document.getElementById('search-status-message');
const table = document.getElementById('search-table');
const tableBody = document.getElementById('search-body');
const rowTemplate = document.getElementById('search-row-template');

// Si se busca dos veces seguidas, solo se pinta la última respuesta.
let latestRequestId = 0;

function showStatus(text, { isError = false } = {}) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle('alert', isError);
  statusMessage.classList.toggle('alert--error', isError);
}

function setCellText(row, field, text) {
  row.querySelector(`[data-field="${field}"]`).textContent = text;
}

function renderRow(foundPackage) {
  const row = rowTemplate.content.firstElementChild.cloneNode(true);

  const codeLink = row.querySelector('[data-field="code"]');
  codeLink.href = `${PACKAGE_DETAIL_PATH}?${new URLSearchParams({ code: foundPackage.code })}`;
  codeLink.textContent = foundPackage.code;

  setCellText(row, 'recipientName', foundPackage.recipientName);
  setCellText(
    row,
    'recipientCompany',
    foundPackage.recipientCompany ?? EMPTY_CELL_TEXT,
  );
  setCellText(row, 'location', foundPackage.location);
  setCellText(
    row,
    'receivedAt',
    RECEIVED_AT_FORMATTER.format(new Date(foundPackage.receivedAt)),
  );
  setCellText(row, 'status', STATUS_LABELS[foundPackage.status]);
  return row;
}

async function loadPackages({ query, status }) {
  const requestId = ++latestRequestId;
  showStatus(LOADING_TEXT);

  try {
    const foundPackages = await apiRequest(
      `/packages?${new URLSearchParams({ query, status })}`,
    );
    if (requestId !== latestRequestId) {
      return;
    }
    tableBody.replaceChildren(...foundPackages.map(renderRow));
    table.hidden = foundPackages.length === 0;
    showStatus(foundPackages.length === 0 ? NO_RESULTS_TEXT : '');
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }
    tableBody.replaceChildren();
    table.hidden = true;
    showStatus(error.message, { isError: true });
  }
}

// La búsqueda va en la URL: al volver de una ficha o al recargar se mantiene.
function readSearchFromUrl() {
  const params = new URLSearchParams(location.search);
  return {
    query: params.get('query') ?? '',
    status: params.get('status') ?? DEFAULT_STATUS,
  };
}

function saveSearchInUrl(search) {
  history.replaceState(null, '', `?${new URLSearchParams(search)}`);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const search = { query: queryInput.value.trim(), status: statusSelect.value };
  saveSearchInUrl(search);
  loadPackages(search);
});

function showSearchFromUrl() {
  const search = readSearchFromUrl();
  queryInput.value = search.query;
  statusSelect.value = search.status;
  // un estado inventado en la URL no está en el select y lo dejaría en blanco
  if (statusSelect.value === '') {
    statusSelect.value = DEFAULT_STATUS;
  }
  loadPackages({ query: queryInput.value, status: statusSelect.value });
}

// Al volver atrás desde una ficha, el navegador puede restaurar la página de su
// caché con las filas de antes, sin pedir nada al servidor. Si en la ficha se
// cambió la ubicación o se entregó el paquete, la tabla mostraría datos viejos:
// se vuelve a buscar.
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    showSearchFromUrl();
  }
});

showSearchFromUrl();
