// Estados por los que se puede filtrar el buscador. ALL no es un estado del
// paquete sino la ausencia de filtro: lo valida el schema de la query y lo
// traduce el service.
export const ALL_STATUSES = 'ALL';
export const SEARCH_STATUSES = [
  'IN_STORAGE',
  'DELIVERED',
  'RETURNED',
  ALL_STATUSES,
];
