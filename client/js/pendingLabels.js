import { apiRequest } from './api.js';
import {
  BARCODE_FONT_ERROR_MESSAGE,
  isBarcodeFontReady,
  renderLabel,
} from './label.js';
import { showToast } from './toast.js';

const RECEIVED_AT_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});
const PACKAGE_DETAIL_PATH = '/recepcion/paquete.html';
const EMPTY_CELL_TEXT = '—';
const LOADING_TEXT = 'Cargando…';
const NO_PENDING_LABELS_TEXT = 'No hay etiquetas pendientes de imprimir';
const PRINT_BUTTON_TEXT = 'Imprimir seleccionadas';
const LABELS_KEPT_TEXT =
  'Las etiquetas siguen en la lista para imprimirlas otra vez';
const NONE_STILL_PENDING_TEXT =
  'Las etiquetas seleccionadas ya no están pendientes: la lista se ha actualizado';
// value del botón «Sí» del diálogo: es lo que queda en returnValue al cerrarlo
const CONFIRM_PRINT_VALUE = 'confirm';

const statusMessage = document.getElementById('pending-labels-status');
const table = document.getElementById('pending-labels-table');
const tableBody = document.getElementById('pending-labels-body');
const rowTemplate = document.getElementById('pending-label-row-template');
const selectAllCheckbox = document.getElementById('select-all');
const printButton = document.getElementById('print-selected-button');
const labelsPrint = document.getElementById('labels-print');
const confirmPrintDialog = document.getElementById('confirm-print-dialog');

// Paquetes que se mandan a imprimir: se marcan si se confirma que salieron bien.
// Se guardan aparte de las casillas porque se podrían cambiar mientras tanto.
let printedCodes = [];
// Desde que se pulsa Imprimir hasta que se contesta si salieron bien: mientras
// tanto el botón sigue desactivado, para que un doble clic no imprima dos veces.
let isPrinting = false;
// Los paquetes de la lista por código, para pintar sus etiquetas al imprimir sin
// volver a pedirlos.
const packagesByCode = new Map();

function showStatus(text, { isError = false } = {}) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle('alert', isError);
  statusMessage.classList.toggle('alert--error', isError);
}

function setCellText(row, field, text) {
  row.querySelector(`[data-field="${field}"]`).textContent = text;
}

function getDetailUrl(code) {
  return `${PACKAGE_DETAIL_PATH}?${new URLSearchParams({ code })}`;
}

function renderRow(pendingPackage, isSelected) {
  const row = rowTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.code = pendingPackage.code;

  const checkbox = row.querySelector('[data-field="selected"]');
  checkbox.value = pendingPackage.code;
  checkbox.checked = isSelected;
  checkbox.setAttribute('aria-label', `Imprimir ${pendingPackage.code}`);

  const codeLink = row.querySelector('[data-field="code"]');
  codeLink.href = getDetailUrl(pendingPackage.code);
  codeLink.textContent = pendingPackage.code;

  setCellText(row, 'recipientName', pendingPackage.recipientName);
  setCellText(
    row,
    'recipientCompany',
    pendingPackage.recipientCompany ?? EMPTY_CELL_TEXT,
  );
  setCellText(row, 'location', pendingPackage.location);
  setCellText(
    row,
    'receivedAt',
    RECEIVED_AT_FORMATTER.format(new Date(pendingPackage.receivedAt)),
  );
  return row;
}

function getRowCheckboxes() {
  return [...tableBody.querySelectorAll('[data-field="selected"]')];
}

function getSelectedCodes() {
  return getRowCheckboxes()
    .filter(checkbox => checkbox.checked)
    .map(checkbox => checkbox.value);
}

// La casilla de la cabecera refleja las de las filas: marcada si están todas,
// a medias (indeterminate) si solo algunas. El botón dice cuántas se imprimirán.
function updateSelectionState() {
  const checkboxes = getRowCheckboxes();
  const selectedCount = getSelectedCodes().length;

  selectAllCheckbox.checked =
    checkboxes.length > 0 && selectedCount === checkboxes.length;
  selectAllCheckbox.indeterminate =
    selectedCount > 0 && selectedCount < checkboxes.length;
  printButton.disabled = isPrinting || selectedCount === 0;
  printButton.textContent =
    selectedCount > 0
      ? `${PRINT_BUTTON_TEXT} (${selectedCount})`
      : PRINT_BUTTON_TEXT;
}

// Sin selectedCodes se marcan todas, como al entrar. Con ellos se respeta lo que
// el usuario había elegido: un paquete que aparece nuevo no se imprime sin verlo.
function renderPendingPackages(pendingPackages, selectedCodes = null) {
  packagesByCode.clear();
  for (const pendingPackage of pendingPackages) {
    packagesByCode.set(pendingPackage.code, pendingPackage);
  }

  tableBody.replaceChildren(
    ...pendingPackages.map(pendingPackage =>
      renderRow(
        pendingPackage,
        selectedCodes?.includes(pendingPackage.code) ?? true,
      ),
    ),
  );
  const isEmpty = pendingPackages.length === 0;
  table.hidden = isEmpty;
  showStatus(isEmpty ? NO_PENDING_LABELS_TEXT : '');
  updateSelectionState();
}

async function loadPendingLabels() {
  if (table.hidden) {
    showStatus(LOADING_TEXT);
  }

  try {
    renderPendingPackages(await apiRequest('/pending-labels'));
  } catch (error) {
    tableBody.replaceChildren();
    table.hidden = true;
    showStatus(error.message, { isError: true });
    updateSelectionState();
  }
}

function markLabelPrinted(code) {
  return apiRequest(`/packages/${encodeURIComponent(code)}/label-printed`, {
    method: 'POST',
  });
}

// Cada etiqueta se marca por separado: si falla una, las demás siguen marcadas
// y la que falló se queda en la lista para volver a imprimirla.
async function markLabelsPrinted(codes) {
  const results = await Promise.allSettled(codes.map(markLabelPrinted));
  const failedCount = results.filter(
    result => result.status === 'rejected',
  ).length;
  const markedCount = codes.length - failedCount;

  if (markedCount > 0) {
    showToast(
      markedCount === 1
        ? '1 etiqueta marcada como impresa'
        : `${markedCount} etiquetas marcadas como impresas`,
    );
  }
  if (failedCount > 0) {
    showToast(
      failedCount === 1
        ? 'No se ha podido marcar 1 etiqueta; sigue en la lista'
        : `No se han podido marcar ${failedCount} etiquetas; siguen en la lista`,
    );
  }
  await loadPendingLabels();
}

selectAllCheckbox.addEventListener('change', () => {
  for (const checkbox of getRowCheckboxes()) {
    checkbox.checked = selectAllCheckbox.checked;
  }
  updateSelectionState();
});

// Un solo listener en el cuerpo de la tabla, porque las filas se sustituyen al
// recargar la lista.
tableBody.addEventListener('change', updateSelectionState);

function finishPrinting() {
  isPrinting = false;
  updateSelectionState();
}

// Se vuelve a pedir la lista antes de imprimir: con la página abierta un rato,
// otro compañero puede haber movido, entregado o etiquetado un paquete, y la
// etiqueta saldría con la ubicación antigua o de un paquete que ya no está.
// Devuelve si se ha abierto el diálogo de impresión.
async function printSelectedLabels(selectedCodes) {
  if (!(await isBarcodeFontReady())) {
    showToast(BARCODE_FONT_ERROR_MESSAGE);
    return false;
  }

  renderPendingPackages(await apiRequest('/pending-labels'), selectedCodes);
  const codesToPrint = getSelectedCodes();
  if (codesToPrint.length === 0) {
    showToast(NONE_STILL_PENDING_TEXT);
    return false;
  }

  const missingCount = selectedCodes.length - codesToPrint.length;
  if (missingCount > 0) {
    showToast(
      missingCount === 1
        ? '1 etiqueta seleccionada ya no estaba pendiente y no se imprime'
        : `${missingCount} etiquetas seleccionadas ya no estaban pendientes y no se imprimen`,
    );
  }

  labelsPrint.replaceChildren(
    ...codesToPrint.map(code => renderLabel(packagesByCode.get(code))),
  );
  printedCodes = codesToPrint;
  window.print();
  return true;
}

printButton.addEventListener('click', async () => {
  const selectedCodes = getSelectedCodes();
  if (isPrinting || selectedCodes.length === 0) {
    return;
  }
  // antes del primer await: si no, un segundo clic encontraría el botón activo
  isPrinting = true;
  updateSelectionState();

  try {
    if (!(await printSelectedLabels(selectedCodes))) {
      finishPrinting();
    }
  } catch (error) {
    showToast(error.message);
    finishPrinting();
  }
});

// afterprint salta también si se cancela el diálogo y el navegador no deja
// distinguirlo: se pregunta antes de marcarlas. Las etiquetas se quitan ya para
// que un Ctrl+P posterior no imprima las mismas.
window.addEventListener('afterprint', () => {
  labelsPrint.replaceChildren();
  if (printedCodes.length > 0 && !confirmPrintDialog.open) {
    confirmPrintDialog.returnValue = '';
    confirmPrintDialog.showModal();
  }
});

// Con Esc el diálogo se cierra sin returnValue, así que cuenta como «No».
confirmPrintDialog.addEventListener('close', async () => {
  const codes = printedCodes;
  printedCodes = [];
  if (confirmPrintDialog.returnValue === CONFIRM_PRINT_VALUE) {
    await markLabelsPrinted(codes);
  } else {
    showToast(LABELS_KEPT_TEXT);
  }
  finishPrinting();
});

loadPendingLabels();
