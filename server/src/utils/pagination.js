import { ValidationError } from '../domain/errors.js';

const FIRST_PAGE = 1;
// Una pantalla de tabla sin tener que desplazarse demasiado.
const DEFAULT_PAGE_SIZE = 20;
// Sin máximo, un pageSize enorme volvería a traer la tabla entera de una vez.
const MAX_PAGE_SIZE = 50;
// Prisma rechaza un skip que no quepa en 64 bits. Sin tope, que (page - 1) * pageSize
// no se pase dependería de que MAX_PAGE_SIZE siga siendo pequeño; un millón de
// páginas sobra para cualquier listado real.
const MAX_PAGE = 1_000_000;
// Aislamiento de la transacción que lee una página y el total (ver repositorios).
export const PAGE_ISOLATION_LEVEL = 'RepeatableRead';

// Llegan de la query como texto (o como array si el parámetro se repite). Vacío o
// ausente vale el de por defecto.
function parsePositiveInteger(rawValue, { defaultValue, max, errorMessage }) {
  if (rawValue === undefined || rawValue === '') {
    return defaultValue;
  }

  const value = typeof rawValue === 'string' ? Number(rawValue) : NaN;
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new ValidationError(errorMessage);
  }
  return value;
}

// Una página más allá de la última no es un error: devuelve una lista vacía con
// el total, y el cliente decide si salta a la última.
export function parsePagination({ page, pageSize }) {
  return {
    page: parsePositiveInteger(page, {
      defaultValue: FIRST_PAGE,
      max: MAX_PAGE,
      errorMessage: `La página tiene que ser un número entero entre 1 y ${MAX_PAGE}`,
    }),
    pageSize: parsePositiveInteger(pageSize, {
      defaultValue: DEFAULT_PAGE_SIZE,
      max: MAX_PAGE_SIZE,
      errorMessage: `El tamaño de página tiene que ser un número entero entre 1 y ${MAX_PAGE_SIZE}`,
    }),
  };
}

export function toSkipTake({ page, pageSize }) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}
