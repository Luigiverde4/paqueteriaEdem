import { apiRequest } from './api.js';
import { renderLabel } from './label.js';

// se conservan al vaciar el formulario porque suelen llegar varios paquetes juntos
// del mismo transportista y se guardan en el mismo sitio
const KEPT_FIELD_NAMES = ['carrier', 'location'];
const LABEL_PRINTED_MESSAGE = 'Etiqueta marcada como impresa';
// el navegador solo descarga la fuente de las barras al usarla; si se imprime
// antes de que llegue, el código saldría como texto y no como barras
const BARCODE_FONT = "10mm 'Libre Barcode 39'";
const BARCODE_FONT_ERROR_MESSAGE =
  'No se ha podido cargar la fuente del código de barras. Recarga la página e inténtalo de nuevo.';

const form = document.getElementById('register-form');
const submitButton = form.querySelector('button[type="submit"]');
const carrierInput = form.elements.carrier;
const registerError = document.getElementById('register-error');
const labelPreview = document.getElementById('label-preview');
const labelPlaceholder = document.getElementById('label-placeholder');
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

// El <datalist> solo sugiere lo que coincide con el valor escrito, así que el
// transportista que se conserva entre paquetes taparía el resto de opciones. Al
// entrar en el campo se vacía y queda como placeholder; si se sale sin escribir,
// se repone.
function clearCarrierForSuggestions() {
  if (!carrierInput.value) {
    return;
  }
  carrierInput.placeholder = carrierInput.value;
  carrierInput.value = '';
}

function restoreCarrierIfEmpty() {
  if (!carrierInput.value) {
    carrierInput.value = carrierInput.placeholder;
  }
  carrierInput.placeholder = '';
}

// Si el registro siguiente falla, la etiqueta anterior no debe seguir a mano: se
// podría imprimir y pegar en el paquete que no es.
function hideLabel() {
  labelPackageCode = null;
  labelPreview.replaceChildren(labelPlaceholder);
  hideLabelMessages();
  printButton.disabled = true;
}

function showLabel(packageData) {
  labelPackageCode = packageData.code;
  labelPreview.replaceChildren(renderLabel(packageData));
  hideLabelMessages();
  printButton.disabled = false;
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

carrierInput.addEventListener('focus', clearCarrierForSuggestions);
carrierInput.addEventListener('blur', restoreCarrierIfEmpty);
// con Enter el formulario se valida sin salir del campo: hay que reponerlo antes
// o el required lo daría por vacío
carrierInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    restoreCarrierIfEmpty();
  }
});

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

// Sin la fuente las barras saldrían como texto y la etiqueta no se podría escanear,
// así que es mejor no imprimir y avisar. load() rechaza si falla la descarga y
// resuelve vacío si ninguna @font-face coincide.
async function isBarcodeFontReady() {
  try {
    const loadedFonts = await document.fonts.load(BARCODE_FONT);
    return loadedFonts.length > 0;
  } catch {
    return false;
  }
}

printButton.addEventListener('click', async () => {
  hideLabelMessages();
  if (!(await isBarcodeFontReady())) {
    showMessage(labelError, BARCODE_FONT_ERROR_MESSAGE);
    return;
  }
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
