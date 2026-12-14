// Aislamiento de la transacción que lee una página y el total (ver repositorios).
export const PAGE_ISOLATION_LEVEL = 'RepeatableRead';

// page y pageSize llegan ya validados por paginationShape (schemas/common.schema.js).
export function toSkipTake({ page, pageSize }) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}
