import { ValidationError } from '../domain/errors.js';
import { findPackages } from '../repositories/search.repository.js';
import { normalizeTrackingNumber } from '../utils/normalize.js';
import { normalizePackageCode } from '../utils/packageCode.js';
import { parsePagination, toSkipTake } from '../utils/pagination.js';

const ALL_STATUSES = 'ALL';
const SEARCH_STATUSES = ['IN_STORAGE', 'DELIVERED', 'RETURNED', ALL_STATUSES];
// Sin filtro se ven los que hay ahora en almacén, que es lo que recepción busca casi siempre.
const DEFAULT_SEARCH_STATUS = 'IN_STORAGE';
const SEARCH_QUERY_MAX_LENGTH = 100;

// Desde la URL llegan como texto, o como array si el parámetro se repite.
function parseQuery(rawQuery) {
  if (rawQuery === undefined) {
    return null;
  }
  if (typeof rawQuery !== 'string') {
    throw new ValidationError('La búsqueda tiene que ser un texto');
  }

  const query = rawQuery.trim();
  if (query.length > SEARCH_QUERY_MAX_LENGTH) {
    throw new ValidationError(
      `La búsqueda no puede tener más de ${SEARCH_QUERY_MAX_LENGTH} caracteres`,
    );
  }
  return query === '' ? null : query;
}

function parseStatus(rawStatus) {
  if (rawStatus === undefined || rawStatus === '') {
    return DEFAULT_SEARCH_STATUS;
  }
  if (!SEARCH_STATUSES.includes(rawStatus)) {
    throw new ValidationError('El estado de la búsqueda no es válido');
  }
  return rawStatus;
}

// Un mismo texto se prueba como código, como número de seguimiento y como nombre o
// empresa: recepción no tiene que elegir qué está buscando.
export async function searchPackages({
  query: rawQuery,
  status: rawStatus,
  page,
  pageSize,
}) {
  const query = parseQuery(rawQuery);
  const status = parseStatus(rawStatus);
  const pagination = parsePagination({ page, pageSize });

  const { items, total } = await findPackages({
    code: query && normalizePackageCode(query),
    trackingNumber: query && normalizeTrackingNumber(query),
    text: query,
    status: status === ALL_STATUSES ? null : status,
    ...toSkipTake(pagination),
  });
  return { items, total, ...pagination };
}
