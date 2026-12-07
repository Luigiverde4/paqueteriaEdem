const API_BASE_URL = '/api/v1';
const HTTP_NO_CONTENT = 204;
const DEFAULT_ERROR_MESSAGE = 'No se ha podido conectar con el servidor';

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const options = { method, headers: { Accept: 'application/json' } };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, options);

  if (response.status === HTTP_NO_CONTENT) {
    return null;
  }

  // si el servidor no devuelve json (por ejemplo un 502 del proxy) no queremos que pete aqui
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(data?.error ?? DEFAULT_ERROR_MESSAGE);
    error.status = response.status;
    throw error;
  }

  return data;
}
