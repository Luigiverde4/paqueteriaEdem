import { apiRequest } from './api.js';

const HTTP_NOT_FOUND = 404;

// La hora es la de recepción, en Madrid, aunque el servidor guarde en UTC.
const RECEIVED_AT_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

// Cada estado tiene su aviso. El código solo llega si el paquete está en almacén.
const STATUS_MESSAGES = {
  IN_STORAGE: {
    variant: 'alert--success',
    title: 'Tu paquete está en recepción',
    text: receivedAt =>
      `Está esperándote desde el ${receivedAt}. Enseña este código en recepción para recogerlo:`,
  },
  DELIVERED: {
    variant: null,
    title: 'Este paquete ya se recogió',
    text: receivedAt => `Llegó a recepción el ${receivedAt}.`,
  },
  RETURNED: {
    variant: 'alert--warning',
    title: 'Este paquete se devolvió',
    text: () =>
      'Se devolvió al transportista. Si tienes dudas, pregunta en recepción.',
  },
};

const NOT_FOUND_MESSAGE = {
  variant: 'alert--warning',
  title: 'No encontramos ese paquete',
  text: 'Puede que todavía no haya llegado o que el número no sea correcto. Si crees que debería estar, pregunta en recepción.',
};

const form = document.getElementById('track-form');
const submitButton = form.querySelector('button[type="submit"]');
const results = document.getElementById('track-results');
const resultTemplate = document.getElementById('track-result-template');

function renderAlert({ variant, title, text, code = null }) {
  const alert = resultTemplate.content.firstElementChild.cloneNode(true);
  if (variant) {
    alert.classList.add(variant);
  }
  alert.querySelector('[data-field="title"]').textContent = title;
  alert.querySelector('[data-field="text"]').textContent = text;

  const codeField = alert.querySelector('[data-field="code"]');
  codeField.textContent = code ?? '';
  codeField.hidden = !code;
  return alert;
}

function renderTrackedPackage(trackedPackage, index, trackedPackages) {
  const message = STATUS_MESSAGES[trackedPackage.status];
  const receivedAt = RECEIVED_AT_FORMATTER.format(
    new Date(trackedPackage.receivedAt),
  );
  // con varios bultos se numeran para que se sepa que son paquetes distintos
  const position =
    trackedPackages.length > 1
      ? ` (${index + 1} de ${trackedPackages.length})`
      : '';

  return renderAlert({
    variant: message.variant,
    title: `${message.title}${position}`,
    text: message.text(receivedAt),
    code: trackedPackage.code,
  });
}

async function trackPackages(trackingNumber) {
  try {
    const trackedPackages = await apiRequest(
      `/tracking/${encodeURIComponent(trackingNumber)}`,
    );
    return trackedPackages.map(renderTrackedPackage);
  } catch (error) {
    if (error.status === HTTP_NOT_FOUND) {
      return [renderAlert(NOT_FOUND_MESSAGE)];
    }
    return [
      renderAlert({
        variant: 'alert--error',
        title: 'No se ha podido hacer la consulta',
        text: error.message,
      }),
    ];
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  submitButton.disabled = true;

  const trackingNumber = form.trackingNumber.value.trim();
  results.replaceChildren(...(await trackPackages(trackingNumber)));
  submitButton.disabled = false;
});
