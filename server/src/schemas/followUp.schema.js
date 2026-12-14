import { z } from 'zod';
import {
  optionalText,
  paginationShape,
  positiveIntegerParam,
} from './common.schema.js';

// A la espera de lo que diga recepción (propuesta, sección 15): mientras tanto, un
// paquete está olvidado si lleva más de una semana en almacén.
const FORGOTTEN_AFTER_DAYS = 7;
const MIN_FORGOTTEN_DAYS = 1;
const MAX_FORGOTTEN_DAYS = 365;
const NOTIFICATION_CHANNELS = [
  'whatsapp',
  'email',
  'phone',
  'in_person',
  'other',
];
const RETURN_REASON_MAX_LENGTH = 200;

export const forgottenQuerySchema = z.object({
  days: positiveIntegerParam({
    defaultValue: FORGOTTEN_AFTER_DAYS,
    max: MAX_FORGOTTEN_DAYS,
    message: `El plazo tiene que ser un número entero de días entre ${MIN_FORGOTTEN_DAYS} y ${MAX_FORGOTTEN_DAYS}`,
  }),
  ...paginationShape,
});

export const notifySchema = z.object({
  channel: z.enum(NOTIFICATION_CHANNELS, {
    error: 'El canal del aviso no es válido',
  }),
});

// El motivo es opcional: si llega vacío o solo con espacios se guarda null.
export const returnSchema = z.object({
  reason: optionalText({
    label: 'El motivo',
    maxLength: RETURN_REASON_MAX_LENGTH,
  }),
});
