// Con un secreto corto se pueden falsificar sesiones probando claves, así que el
// servidor no arranca sin uno de verdad: es mejor fallar aquí que en producción.
const SESSION_SECRET_MIN_LENGTH = 32;

function readSessionSecret() {
  const secret = process.env.SESSION_SECRET ?? '';
  if (secret.length < SESSION_SECRET_MIN_LENGTH) {
    throw new Error(
      `SESSION_SECRET falta o tiene menos de ${SESSION_SECRET_MIN_LENGTH} caracteres. ` +
        'Genera uno con el comando de .env.example y añádelo a tu .env.',
    );
  }
  return secret;
}

export const SESSION_SECRET = readSessionSecret();
export const IS_PRODUCTION = process.env.NODE_ENV === 'production';
