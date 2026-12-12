import { apiRequest } from './api.js';
import {
  BARCODE_FONT_ERROR_MESSAGE,
  isBarcodeFontReady,
  renderLabel,
} from './label.js';
import { showToast } from './toast.js';

const HTTP_NOT_FOUND = 404;
const HTTP_CONFLICT = 409;
const IN_STORAGE = 'IN_STORAGE';
const EMPTY_VALUE = '—';
const NOT_FOUND_MESSAGE = 'No existe ningún paquete con ese código.';
const LABEL_PRINTED_MESSAGE = 'Etiqueta marcada como impresa';

const STATUS_LABELS = {
  IN_STORAGE: 'En almacén',
  DELIVERED: 'Entregado',
  RETURNED: 'Devuelto',
};

const EVENT_LABELS = {
  RECEIVED: 'Recibido',
  LOCATION_CHANGED: 'Cambio de ubicación',
  NOTIFIED: 'Aviso',
  DELIVERED: 'Entregado',
  RETURNED: 'Devuelto',
};

// Los mismos canales que acepta el aviso de los olvidados (OLV-1).
const CHANNEL_LABELS = {
  whatsapp: 'WhatsApp',
  email: 'email',
  phone: 'teléfono',
  in_person: 'en persona',
  other: 'otro canal',
};

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

const message = document.getElementById('message');
const detail = document.getElementById('detail');
const locationForm = document.getElementById('location-form');
const locationInput = document.getElementById('location-input');
const locationButton = document.getElementById('location-button');
const locationMessage = document.getElementById('location-message');
const reprintButton = document.getElementById('reprint-button');
const labelPrint = document.getElementById('label-print');

const packageCode = new URLSearchParams(window.location.search).get('code');

// Código del paquete cuya etiqueta está en la página, para marcarla al imprimir.
let labelPackageCode = null;

function formatDate(isoDate) {
  return isoDate ? dateTimeFormatter.format(new Date(isoDate)) : EMPTY_VALUE;
}

function packagePath(code, suffix = '') {
  return `/packages/${encodeURIComponent(code)}${suffix}`;
}

// El mensaje de «no existe» lleva un enlace al buscador por código, que hoy es el
// de la recogida, para probar con otro código.
function showNotFound() {
  const backLink = document.createElement('a');
  backLink.href = '/recepcion/recogida.html';
  backLink.textContent = 'Buscar otro paquete';

  message.className = 'alert alert--error';
  message.replaceChildren(`${NOT_FOUND_MESSAGE} `, backLink);
  hideDetail();
}

function showError(text) {
  message.className = 'alert alert--error';
  message.textContent = text;
  hideDetail();
}

// Sin ficha a la vista no hay etiqueta que marcar como impresa con Ctrl+P.
function hideDetail() {
  message.hidden = false;
  detail.hidden = true;
  labelPackageCode = null;
}

function getDataRows(packageData) {
  const rows = [
    ['Código', packageData.code],
    ['Estado', STATUS_LABELS[packageData.status] ?? packageData.status],
    ['Destinatario', packageData.recipientName],
    ['Empresa', packageData.recipientCompany],
    ['Transportista', packageData.carrier],
    ['Nº de seguimiento', packageData.trackingNumber],
    ['Descripción', packageData.description],
    ['Ubicación', packageData.location],
    ['Llegada', formatDate(packageData.receivedAt)],
  ];

  if (packageData.deliveredAt) {
    rows.push(
      ['Recogido por', packageData.pickedUpByName],
      ['Entregado el', formatDate(packageData.deliveredAt)],
    );
  }

  return rows;
}

function renderData(packageData) {
  const items = getDataRows(packageData).flatMap(([label, value]) => {
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value || EMPTY_VALUE;
    return [term, description];
  });

  document.getElementById('detail-data').replaceChildren(...items);
}

function describeEventDetails({ type, details }) {
  switch (type) {
    case 'RECEIVED':
      return details?.location ? `Ubicación: ${details.location}` : '';
    case 'LOCATION_CHANGED':
      return `De ${details?.from ?? EMPTY_VALUE} a ${details?.to ?? EMPTY_VALUE}`;
    case 'NOTIFIED':
      return `Aviso por ${CHANNEL_LABELS[details?.channel] ?? details?.channel ?? 'un canal desconocido'}`;
    case 'DELIVERED':
      return details?.pickedUpByName
        ? `Recogido por ${details.pickedUpByName}`
        : '';
    case 'RETURNED':
      return details?.reason ? `Motivo: ${details.reason}` : '';
    default:
      return '';
  }
}

function renderTimeline(events) {
  const template = document.getElementById('event-template');

  const items = events.map(event => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.querySelector('.timeline__type').textContent =
      EVENT_LABELS[event.type] ?? event.type;
    item.querySelector('.timeline__details').textContent =
      describeEventDetails(event);
    const time = item.querySelector('.timeline__time');
    time.dateTime = event.createdAt;
    time.textContent = formatDate(event.createdAt);
    item.querySelector('.timeline__staff').textContent = event.staffName;
    return item;
  });

  document.getElementById('timeline').replaceChildren(...items);
}

function renderSignature(packageData) {
  const signature = document.getElementById('signature');
  signature.hidden = !packageData.hasSignature;
  if (!packageData.hasSignature) {
    return;
  }

  const image = document.getElementById('signature-image');
  image.src = `/api/v1${packagePath(packageData.code, '/signature')}`;
  image.alt = `Firma de ${packageData.pickedUpByName}`;
  document.getElementById('signature-caption').textContent =
    `${packageData.pickedUpByName} · ${formatDate(packageData.deliveredAt)}`;
}

// Solo un paquete en almacén se puede mover, entregar o reetiquetar: la etiqueta
// sirve para encontrarlo en la estantería.
function renderActions(packageData) {
  const isInStorage = packageData.status === IN_STORAGE;

  const deliverLink = document.getElementById('deliver-link');
  deliverLink.hidden = !isInStorage;
  // La recogida lee ?code= y busca el paquete sola.
  deliverLink.href = `/recepcion/recogida.html?${new URLSearchParams({ code: packageData.code })}`;

  reprintButton.hidden = !isInStorage;
  locationForm.hidden = !isInStorage;
  locationInput.value = packageData.location;
}

// Se vuelve a pintar con cada carga para que lleve la ubicación actual. Si ya no
// está en almacén no hay etiqueta, así que Ctrl+P tampoco marca label-printed.
function renderPrintableLabel(packageData) {
  if (packageData.status !== IN_STORAGE) {
    labelPrint.replaceChildren();
    labelPackageCode = null;
    return;
  }
  labelPrint.replaceChildren(renderLabel(packageData));
  labelPackageCode = packageData.code;
}

async function markLabelPrinted(code) {
  try {
    await apiRequest(packagePath(code, '/label-printed'), { method: 'POST' });
    showToast(LABEL_PRINTED_MESSAGE);
  } catch (error) {
    showToast(error.message);
  }
}

function renderPackage(packageData) {
  document.title = `Paquete ${packageData.code} · Paquetería Marina de Empresas`;
  document.getElementById('detail-code').textContent = packageData.code;
  const status = document.getElementById('detail-status');
  status.textContent = STATUS_LABELS[packageData.status] ?? packageData.status;
  status.dataset.status = packageData.status;

  renderData(packageData);
  renderActions(packageData);
  renderSignature(packageData);
  renderPrintableLabel(packageData);
  renderTimeline(packageData.events);

  message.hidden = true;
  detail.hidden = false;
}

// Devuelve si se ha podido pintar la ficha, para que quien recarga sepa si avisar.
async function loadPackage() {
  if (!packageCode) {
    showNotFound();
    return false;
  }

  try {
    renderPackage(await apiRequest(packagePath(packageCode)));
    return true;
  } catch (error) {
    if (error.status === HTTP_NOT_FOUND) {
      showNotFound();
    } else {
      showError(error.message);
    }
    return false;
  }
}

async function saveLocation() {
  const location = locationInput.value.trim();
  if (!location) {
    locationMessage.textContent = 'Indica la nueva ubicación.';
    return;
  }

  locationButton.disabled = true;
  locationMessage.textContent = '';
  try {
    await apiRequest(packagePath(packageCode, '/location'), {
      method: 'PATCH',
      body: { location },
    });
    // Se recarga la ficha entera para que aparezca el evento nuevo en el historial.
    if (await loadPackage()) {
      locationMessage.textContent = 'Ubicación guardada.';
    }
  } catch (error) {
    if (error.status !== HTTP_CONFLICT) {
      locationMessage.textContent = error.message;
      return;
    }
    // Otra persona lo ha entregado o movido: se recarga para enseñar su estado real.
    // El aviso va en un toast porque, si ya no está en almacén, el formulario se oculta.
    await loadPackage();
    showToast(error.message);
  } finally {
    locationButton.disabled = false;
  }
}

reprintButton.addEventListener('click', async () => {
  if (!(await isBarcodeFontReady())) {
    showToast(BARCODE_FONT_ERROR_MESSAGE);
    return;
  }
  window.print();
});

// Como en el registro: así también se marca si se imprime con Ctrl+P. afterprint
// salta aunque se cancele el diálogo y el navegador no deja distinguirlo.
window.addEventListener('afterprint', () => {
  if (labelPackageCode) {
    markLabelPrinted(labelPackageCode);
  }
});

locationForm.addEventListener('submit', event => {
  event.preventDefault();
  saveLocation();
});

loadPackage();
