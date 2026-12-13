import { apiRequest } from './api.js';

const PANEL_PATH = '/recepcion/';

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const submitButton = document.getElementById('login-button');

// new URL lanza un error con un next mal formado; se trata como si no hubiera.
// (URL.parse lo haría sin try, pero solo existe en navegadores de 2024 en adelante.)
function parseSameOriginUrl(value) {
  try {
    const url = new URL(value, location.origin);
    return url.origin === location.origin ? url : null;
  } catch {
    return null;
  }
}

// Solo se vuelve a páginas de esta misma web: si next apuntara a otra, alguien
// podría mandar un enlace de login que, al entrar, lleve a una web falsa.
function getNextPath() {
  const next = new URLSearchParams(location.search).get('next');
  const nextUrl = next ? parseSameOriginUrl(next) : null;

  return nextUrl
    ? `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`
    : PANEL_PATH;
}

function showError(message) {
  loginError.textContent = message;
  loginError.hidden = false;
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginError.hidden = true;
  submitButton.disabled = true;

  const formData = new FormData(loginForm);
  try {
    await apiRequest('/auth/login', {
      method: 'POST',
      body: {
        email: formData.get('email'),
        password: formData.get('password'),
      },
    });
    location.assign(getNextPath());
  } catch (error) {
    showError(error.message);
    submitButton.disabled = false;
  }
});
