import { apiRequest, LOGIN_PATH } from './api.js';
import { showToast } from './toast.js';

const LOGOUT_ERROR_MESSAGE =
  'No se ha podido cerrar la sesión. Inténtalo de nuevo.';

const sessionStaff = document.getElementById('session-staff');
const sessionName = document.getElementById('session-name');
const logoutButton = document.getElementById('logout-button');

// Se pide al cargar cualquier página de recepción, aunque no use la API: si no
// hay sesión, apiRequest responde 401 y lleva al login.
async function showSessionStaff() {
  try {
    const staff = await apiRequest('/auth/me');
    sessionName.textContent = staff.name;
    sessionStaff.hidden = false;
  } catch {
    // Sin sesión ya se está redirigiendo, y sin conexión no hay nombre que poner.
  }
}

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
    location.assign(LOGIN_PATH);
  } catch {
    showToast(LOGOUT_ERROR_MESSAGE);
    logoutButton.disabled = false;
  }
});

showSessionStaff();
