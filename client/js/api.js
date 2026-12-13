// Se exporta para las URL que no pasan por fetch, como el src de una imagen.
export const API_BASE_URL = '/api/v1';
const NETWORK_ERROR_STATUS = 0;
const NETWORK_ERROR_MESSAGE = 'No se ha podido conectar con el servidor';
const UNEXPECTED_ERROR_MESSAGE = 'Ha ocurrido un error inesperado';
const HTTP_UNAUTHORIZED = 401;
export const LOGIN_PATH = '/recepcion/login';

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const options = { method, headers: { Accept: 'application/json' } };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    // fetch solo falla aqui si no llega al servidor (caido, sin red...)
    throw createApiError(NETWORK_ERROR_MESSAGE, NETWORK_ERROR_STATUS);
  }

  const data = await readJson(response);

  if (!response.ok) {
    // En la página de login un 401 es «credenciales incorrectas» y se muestra
    // allí; en las demás significa que la sesión ha caducado o no existe.
    if (response.status === HTTP_UNAUTHORIZED && !isLoginPage()) {
      redirectToLogin();
    }
    throw createApiError(
      data?.error ?? UNEXPECTED_ERROR_MESSAGE,
      response.status,
    );
  }

  return data;
}

// solo leemos json si el servidor dice que lo manda: un 204 o un 201 sin cuerpo devuelven null
async function readJson(response) {
  const contentType = response.headers.get('Content-Type') ?? '';
  if (!contentType.includes('application/json')) {
    return null;
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// Las páginas se sirven con y sin .html, así que se comparan sin la extensión.
function isLoginPage() {
  return location.pathname.replace(/\.html$/, '') === LOGIN_PATH;
}

// next guarda la página actual para volver a ella después de iniciar sesión.
function redirectToLogin() {
  const loginUrl = new URL(LOGIN_PATH, location.origin);
  loginUrl.searchParams.set('next', `${location.pathname}${location.search}`);
  location.assign(loginUrl);
}

function createApiError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}
