import { z } from 'zod';

// Con un secreto corto se pueden falsificar sesiones probando claves, así que el
// servidor no arranca sin uno de verdad: es mejor fallar aquí que en producción.
const SESSION_SECRET_MIN_LENGTH = 32;
const SESSION_SECRET_MESSAGE =
  `SESSION_SECRET falta o tiene menos de ${SESSION_SECRET_MIN_LENGTH} caracteres. ` +
  'Genera uno con el comando de .env.example y añádelo a tu .env.';

const envSchema = z.object({
  SESSION_SECRET: z
    .string({ error: SESSION_SECRET_MESSAGE })
    .min(SESSION_SECRET_MIN_LENGTH, SESSION_SECRET_MESSAGE),
  NODE_ENV: z.string().optional(),
});

function readEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    // prettifyError da un mensaje legible y no incluye los valores del .env.
    throw new Error(z.prettifyError(result.error));
  }
  return result.data;
}

const env = readEnv();

export const SESSION_SECRET = env.SESSION_SECRET;
export const IS_PRODUCTION = env.NODE_ENV === 'production';
