import { ALL_STATUSES } from '../domain/searchStatuses.js';
import { findPackages } from '../repositories/search.repository.js';
import { normalizeTrackingNumber } from '../utils/normalize.js';
import { normalizePackageCode } from '../utils/packageCode.js';
import { toSkipTake } from '../utils/pagination.js';

// Un mismo texto se prueba como código, como número de seguimiento y como nombre o
// empresa: recepción no tiene que elegir qué está buscando.
// Los filtros llegan ya validados por searchQuerySchema: query es un texto o null.
export async function searchPackages({ query, status, page, pageSize }) {
  const pagination = { page, pageSize };

  const { items, total } = await findPackages({
    code: query && normalizePackageCode(query),
    trackingNumber: query && normalizeTrackingNumber(query),
    text: query,
    status: status === ALL_STATUSES ? null : status,
    ...toSkipTake(pagination),
  });
  return { items, total, ...pagination };
}
