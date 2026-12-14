import { z } from 'zod';
import { SEARCH_STATUSES } from '../domain/searchStatuses.js';
import {
  emptyAsMissing,
  optionalText,
  paginationShape,
} from './common.schema.js';

// Sin filtro se ven los que hay ahora en almacén, que es lo que recepción busca casi siempre.
const DEFAULT_SEARCH_STATUS = 'IN_STORAGE';
const SEARCH_QUERY_MAX_LENGTH = 100;

export const searchQuerySchema = z.object({
  query: optionalText({
    label: 'La búsqueda',
    maxLength: SEARCH_QUERY_MAX_LENGTH,
  }),
  status: emptyAsMissing(
    z
      .enum(SEARCH_STATUSES, { error: 'El estado de la búsqueda no es válido' })
      .default(DEFAULT_SEARCH_STATUS),
  ),
  ...paginationShape,
});
