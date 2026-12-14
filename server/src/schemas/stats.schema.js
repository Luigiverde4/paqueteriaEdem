import { z } from 'zod';
import { emptyAsMissing } from './common.schema.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// Con años extremos (0000 o 9999), al sumar o restar un día para la consulta la
// fecha se sale del formato YYYY-MM-DD. Ningún paquete cae fuera de estos años.
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

// new Date('2026-02-31') da una fecha válida (3 de marzo): se comprueba que al
// formatearla vuelve a salir el mismo texto.
function isCalendarDay(day) {
  if (!DATE_PATTERN.test(day)) {
    return false;
  }
  const date = new Date(`${day}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
  );
}

function isYearInRange(day) {
  const year = Number(day.slice(0, 4));
  return year >= MIN_YEAR && year <= MAX_YEAR;
}

// Ausente o vacía llega como undefined: el service pone el intervalo por defecto.
function dayParam(fieldName) {
  const formatMessage = `La fecha «${fieldName}» tiene que tener el formato AAAA-MM-DD`;
  return emptyAsMissing(
    z
      .string({ error: formatMessage })
      .refine(isCalendarDay, { error: formatMessage, abort: true })
      .refine(
        isYearInRange,
        `La fecha «${fieldName}» tiene que estar entre los años ${MIN_YEAR} y ${MAX_YEAR}`,
      )
      .optional(),
  );
}

export const statsQuerySchema = z.object({
  from: dayParam('desde'),
  to: dayParam('hasta'),
});
