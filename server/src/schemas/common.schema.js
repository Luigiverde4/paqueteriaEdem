import { z } from 'zod';

// Una pantalla de tabla sin tener que desplazarse demasiado.
const DEFAULT_PAGE_SIZE = 20;
// Sin máximo, un pageSize enorme volvería a traer la tabla entera de una vez.
const MAX_PAGE_SIZE = 50;
// Prisma rechaza un skip que no quepa en 64 bits. Sin tope, que (page - 1) * pageSize
// no se pase dependería de que MAX_PAGE_SIZE siga siendo pequeño; un millón de
// páginas sobra para cualquier listado real.
const MAX_PAGE = 1_000_000;
const FIRST_PAGE = 1;

function isMissing(value) {
  return value === undefined || value === null;
}

// Desde la URL, un filtro vacío (?status=) equivale a no enviarlo.
export function emptyAsMissing(schema) {
  return z.preprocess(value => (value === '' ? undefined : value), schema);
}

// Un texto solo con espacios cuenta como no enviado.
export function requiredText({
  maxLength,
  missingMessage,
  notTextMessage = missingMessage,
  tooLongMessage,
}) {
  return z
    .string({
      error: issue =>
        isMissing(issue.input) ? missingMessage : notTextMessage,
    })
    .trim()
    .min(1, missingMessage)
    .max(maxLength, tooLongMessage);
}

// Un campo ausente, null o solo con espacios se guarda como null y no como cadena
// vacía.
export function optionalText({ label, maxLength }) {
  return z
    .string({ error: `${label} tiene que ser un texto` })
    .trim()
    .max(maxLength, `${label} no puede tener más de ${maxLength} caracteres`)
    .nullish()
    .transform(text => text || null);
}

// Llegan de la query como texto (o como array si el parámetro se repite, que se
// rechaza). Vacío o ausente vale el de por defecto.
export function positiveIntegerParam({ defaultValue, max, message }) {
  return z
    .string({ error: message })
    .optional()
    .transform(value =>
      value === undefined || value === '' ? defaultValue : Number(value),
    )
    .pipe(
      z
        .number({ error: message })
        .int(message)
        .min(1, message)
        .max(max, message),
    );
}

// Una página más allá de la última no es un error: devuelve una lista vacía con
// el total, y el cliente decide si salta a la última.
export const paginationShape = {
  page: positiveIntegerParam({
    defaultValue: FIRST_PAGE,
    max: MAX_PAGE,
    message: `La página tiene que ser un número entero entre 1 y ${MAX_PAGE}`,
  }),
  pageSize: positiveIntegerParam({
    defaultValue: DEFAULT_PAGE_SIZE,
    max: MAX_PAGE_SIZE,
    message: `El tamaño de página tiene que ser un número entero entre 1 y ${MAX_PAGE_SIZE}`,
  }),
};
