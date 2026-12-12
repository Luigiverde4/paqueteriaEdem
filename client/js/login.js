import { apiRequest } from './api.js';

const PANEL_PATH = '/recepcion/';

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const submitButton = document.getElementById('login-button');

// Solo se vuelve a páginas de esta misma web: si next apuntara a otra, alguien
// podría mandar un enlace de login que, al entrar, lleve a una web falsa. URL.parse
// devuelve null con un next mal formado, que también lleva al panel.
function getNextPath() {
  const next = new URLSearchParams(location.search).get('next');
  const nextUrl = next ? URL.parse(next, location.origin) : null;

  return nextUrl?.origin === location.origin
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
