import { apiRequest } from './api.js';
import { renderLabel } from './label.js';

// se conservan al vaciar el formulario porque suelen llegar varios paquetes juntos
// del mismo transportista y se guardan en el mismo sitio
const KEPT_FIELD_NAMES = ['carrier', 'location'];
const LABEL_PRINTED_MESSAGE = 'Etiqueta marcada como impresa';
// el navegador solo descarga la fuente de las barras al usarla; si se imprime
// antes de que llegue, el código saldría como texto y no como barras
const BARCODE_FONT = "10mm 'Libre Barcode 39'";

const form = document.getElementById('register-form');
const submitButton = form.querySelector('button[type="submit"]');
const registerError = document.getElementById('register-error');
const labelSection = document.getElementById('label-section');
const labelPreview = document.getElementById('label-preview');
const labelError = document.getElementById('label-error');
const labelSuccess = document.getElementById('label-success');
const printButton = document.getElementById('print-label-button');

// código del paquete cuya etiqueta se está enseñando, para marcarla al imprimir
let labelPackageCode = null;

function showMessage(element, text) {
  element.textContent = text;
  element.hidden = false;
}

function hideMessage(element) {
  element.hidden = true;
  element.textContent = '';
}

function hideLabelMessages() {
  hideMessage(labelError);
  hideMessage(labelSuccess);
}

function resetFormKeeping(fieldNames) {
  const keptValues = fieldNames.map(name => [name, form.elements[name].value]);
  form.reset();
  for (const [name, value] of keptValues) {
    form.elements[name].value = value;
  }
}

// Si el registro siguiente falla, la etiqueta anterior no debe seguir a mano: se
// podría imprimir y pegar en el paquete que no es.
function hideLabel() {
  labelPackageCode = null;
  labelSection.hidden = true;
  labelPreview.replaceChildren();
}

function showLabel(packageData) {
  labelPackageCode = packageData.code;
  labelPreview.replaceChildren(renderLabel(packageData));
  hideLabelMessages();
  labelSection.hidden = false;
  printButton.focus();
}

async function markLabelPrinted(code) {
  try {
    await apiRequest(`/packages/${encodeURIComponent(code)}/label-printed`, {
      method: 'POST',
    });
    showMessage(labelSuccess, LABEL_PRINTED_MESSAGE);
  } catch (error) {
    showMessage(labelError, error.message);
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  hideMessage(registerError);
  hideLabel();
  submitButton.disabled = true;

  try {
    const body = Object.fromEntries(new FormData(form));
    const registeredPackage = await apiRequest('/packages', {
      method: 'POST',
      body,
    });
    showLabel(registeredPackage);
    resetFormKeeping(KEPT_FIELD_NAMES);
  } catch (error) {
    showMessage(registerError, error.message);
  } finally {
    submitButton.disabled = false;
  }
});

printButton.addEventListener('click', async () => {
  hideLabelMessages();
  await document.fonts.load(BARCODE_FONT);
  window.print();
});

// Un único listener para toda la página: así también se marca si se imprime con
// Ctrl+P y dos clics seguidos no acumulan peticiones. afterprint salta aunque se
// cancele el diálogo de impresión y el navegador no deja distinguirlo, así que se
// acepta marcarla igualmente.
window.addEventListener('afterprint', () => {
  if (labelPackageCode) {
    markLabelPrinted(labelPackageCode);
  }
});
