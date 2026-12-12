import { apiRequest } from './api.js';
import { renderLabel } from './label.js';

// se conservan al vaciar el formulario porque suelen llegar varios paquetes juntos
// del mismo transportista y se guardan en el mismo sitio
const KEPT_FIELD_NAMES = ['carrier', 'location'];

const form = document.getElementById('register-form');
const submitButton = form.querySelector('button[type="submit"]');
const errorMessage = document.getElementById('register-error');
const labelSection = document.getElementById('label-section');
const labelPreview = document.getElementById('label-preview');
const printButton = document.getElementById('print-label-button');

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function hideError() {
  errorMessage.hidden = true;
  errorMessage.textContent = '';
}

function resetFormKeeping(fieldNames) {
  const keptValues = fieldNames.map(name => [name, form.elements[name].value]);
  form.reset();
  for (const [name, value] of keptValues) {
    form.elements[name].value = value;
  }
}

function showLabel(packageData) {
  labelPreview.replaceChildren(renderLabel(packageData));
  labelSection.hidden = false;
  printButton.focus();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  hideError();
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
    showError(error.message);
  } finally {
    submitButton.disabled = false;
  }
});
