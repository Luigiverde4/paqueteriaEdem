import { apiRequest } from './api.js';
import {
  createPagination,
  FIRST_PAGE,
  getPageCount,
  isPageOutOfRange,
  readPageParam,
} from './pagination.js';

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
const pagination = createPagination(
  document.getElementById('search-pagination'),
  showPage,
);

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

async function loadPackages(search) {
  const requestId = ++latestRequestId;
  showStatus(LOADING_TEXT);

  try {
    const pageResult = await apiRequest(
      `/packages?${new URLSearchParams(search)}`,
    );
    if (requestId !== latestRequestId) {
      return;
    }
    // una página que ya no existe (enlace viejo, paquetes entregados desde
    // entonces): se enseña la última que queda
    if (isPageOutOfRange(pageResult)) {
      showSearch({ ...search, page: getPageCount(pageResult) });
      return;
    }
    const isEmpty = pageResult.items.length === 0;
    tableBody.replaceChildren(...pageResult.items.map(renderRow));
    table.hidden = isEmpty;
    pagination.render(pageResult);
    showStatus(isEmpty ? NO_RESULTS_TEXT : '');
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }
    tableBody.replaceChildren();
    table.hidden = true;
    pagination.hide();
    showStatus(error.message, { isError: true });
  }
}

// Un estado que no está en el desplegable (enlace viejo o editado a mano) haría
// que el servidor respondiera 400 al cambiar de página: se usa el de por defecto.
function readStatusParam(params) {
  const status = params.get('status');
  const isKnownStatus = [...statusSelect.options].some(
    option => option.value === status,
  );
  return isKnownStatus ? status : DEFAULT_STATUS;
}

// La búsqueda y la página van en la URL: al volver de una ficha o al recargar
// se mantienen.
function readSearchFromUrl() {
  const params = new URLSearchParams(location.search);
  return {
    query: params.get('query') ?? '',
    status: readStatusParam(params),
    page: readPageParam(params),
  };
}

function saveSearchInUrl(search) {
  history.replaceState(null, '', `?${new URLSearchParams(search)}`);
}

function showSearch(search) {
  saveSearchInUrl(search);
  loadPackages(search);
}

// Cambiar de página mantiene la última búsqueda lanzada, que es la de la URL, y
// no lo que haya escrito en el campo sin buscar.
function showPage(page) {
  showSearch({ ...readSearchFromUrl(), page });
}

// Una búsqueda nueva empieza siempre por la primera página. Los controles se
// ocultan hasta que llega: siguen apuntando a la búsqueda anterior.
form.addEventListener('submit', event => {
  event.preventDefault();
  pagination.hide();
  showSearch({
    query: queryInput.value.trim(),
    status: statusSelect.value,
    page: FIRST_PAGE,
  });
});

function showSearchFromUrl() {
  const search = readSearchFromUrl();
  queryInput.value = search.query;
  statusSelect.value = search.status;
  loadPackages(search);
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
