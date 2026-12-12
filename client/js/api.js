// Se exporta para las URL que no pasan por fetch, como el src de una imagen.
export const API_BASE_URL = '/api/v1';
const NETWORK_ERROR_STATUS = 0;
const NETWORK_ERROR_MESSAGE = 'No se ha podido conectar con el servidor';
const UNEXPECTED_ERROR_MESSAGE = 'Ha ocurrido un error inesperado';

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

function createApiError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}
