import { apiRequest } from './api.js';
import { SignaturePad } from './signaturePad.js';

const HTTP_NOT_FOUND = 404;
const HTTP_CONFLICT = 409;
const IN_STORAGE = 'IN_STORAGE';

// Por qué no se puede entregar un paquete que ya no está en almacén.
const NOT_DELIVERABLE_MESSAGES = {
  DELIVERED: 'Este paquete ya se entregó y no se puede volver a entregar.',
  RETURNED: 'Este paquete se devolvió al remitente y ya no está en almacén.',
};

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

const searchForm = document.getElementById('search-form');
const codeInput = document.getElementById('code-input');
const message = document.getElementById('message');
const summary = document.getElementById('summary');
const pickupForm = document.getElementById('pickup-form');
const pickedUpByInput = document.getElementById('picked-up-by-input');
const confirmButton = document.getElementById('confirm-button');

let currentPackage = null;
let signaturePad = null;
// Cada búsqueda tiene su número: si llegan respuestas de búsquedas anteriores
// después de la última, se descartan para no mostrar (ni entregar) otro paquete.
let latestSearchId = 0;

function showMessage(text, variant) {
  message.textContent = text;
  message.className = `alert alert--${variant} pickup__message`;
  message.hidden = false;
}

// Tras entregar, enlace a la ficha para ver la firma y el historial.
function appendDetailLink(code) {
  const detailLink = document.createElement('a');
  detailLink.href = `/recepcion/paquete.html?${new URLSearchParams({ code })}`;
  detailLink.textContent = 'Ver ficha';
  message.append(' ', detailLink);
}

function hideMessage() {
  message.hidden = true;
}

function setText(id, value) {
  document.getElementById(id).textContent = value || '—';
}

function renderSummary(packageData) {
  setText('summary-code', packageData.code);
  setText('summary-location', packageData.location);
  setText('summary-recipient', packageData.recipientName);
  setText('summary-company', packageData.recipientCompany);
  setText('summary-carrier', packageData.carrier);
  setText(
    'summary-received',
    dateTimeFormatter.format(new Date(packageData.receivedAt)),
  );
  summary.hidden = false;
}

function showPickupForm() {
  pickupForm.reset();
  pickupForm.hidden = false;
  // El canvas se mide al crear el componente, así que tiene que estar ya visible.
  signaturePad ??= new SignaturePad(
    document.getElementById('signature-canvas'),
  );
  signaturePad.clear();
  pickedUpByInput.focus();
}

function resetResult() {
  currentPackage = null;
  summary.hidden = true;
  pickupForm.hidden = true;
  hideMessage();
}

async function searchPackage(code) {
  const searchId = ++latestSearchId;
  resetResult();

  let foundPackage;
  try {
    foundPackage = await apiRequest(`/packages/${encodeURIComponent(code)}`);
  } catch (error) {
    if (searchId !== latestSearchId) {
      return;
    }
    const text =
      error.status === HTTP_NOT_FOUND
        ? 'No existe ningún paquete con ese código.'
        : error.message;
    showMessage(text, 'error');
    return;
  }

  if (searchId !== latestSearchId) {
    return;
  }

  currentPackage = foundPackage;
  renderSummary(currentPackage);

  if (currentPackage.status === IN_STORAGE) {
    showPickupForm();
  } else {
    showMessage(NOT_DELIVERABLE_MESSAGES[currentPackage.status], 'warning');
  }
}

function getValidationError() {
  if (!pickedUpByInput.value.trim()) {
    return 'Indica el nombre de quien recoge el paquete.';
  }
  if (signaturePad.isEmpty()) {
    return 'Falta la firma de quien recoge el paquete.';
  }
  return null;
}

async function confirmPickup() {
  const validationError = getValidationError();
  if (validationError) {
    showMessage(validationError, 'error');
    return;
  }

  confirmButton.disabled = true;
  try {
    const deliveredPackage = await apiRequest(
      `/packages/${encodeURIComponent(currentPackage.code)}/pickup`,
      {
        method: 'POST',
        body: {
          pickedUpByName: pickedUpByInput.value.trim(),
          signature: signaturePad.toDataURL(),
        },
      },
    );
    // La tarjeta enseña la ubicación en grande: si se queda, parece que el
    // paquete sigue en la estantería.
    summary.hidden = true;
    pickupForm.hidden = true;
    showMessage(
      `Paquete ${deliveredPackage.code} entregado a ${deliveredPackage.pickedUpByName} el ${dateTimeFormatter.format(new Date(deliveredPackage.deliveredAt))}.`,
      'success',
    );
    appendDetailLink(deliveredPackage.code);
  } catch (error) {
    if (error.status === HTTP_CONFLICT) {
      // Otra persona lo ha entregado o devuelto mientras tanto.
      summary.hidden = true;
      pickupForm.hidden = true;
      showMessage(
        'No se ha podido entregar: el paquete ya no está en almacén. Puede que otra persona lo haya entregado o devuelto hace un momento.',
        'warning',
      );
    } else {
      showMessage(error.message, 'error');
    }
  } finally {
    confirmButton.disabled = false;
  }
}

searchForm.addEventListener('submit', event => {
  event.preventDefault();
  const code = codeInput.value.trim();
  if (!code) {
    showMessage('Escribe el código del paquete.', 'error');
    return;
  }
  searchPackage(code);
});

pickupForm.addEventListener('submit', event => {
  event.preventDefault();
  confirmPickup();
});

document
  .getElementById('fill-recipient-button')
  .addEventListener('click', () => {
    pickedUpByInput.value = currentPackage.recipientName;
    pickedUpByInput.focus();
  });

document
  .getElementById('clear-signature-button')
  .addEventListener('click', () => signaturePad.clear());

// La ficha del paquete enlaza aquí con ?code= para entregar sin volver a teclearlo.
const codeFromUrl = new URLSearchParams(window.location.search).get('code');
if (codeFromUrl) {
  codeInput.value = codeFromUrl;
  searchPackage(codeFromUrl);
}
