import { z } from 'zod';
import { TRACKING_NUMBER_MAX_LENGTH } from '../domain/packageLimits.js';
import { normalizeTrackingNumber } from '../utils/normalize.js';

const INVALID_TRACKING_NUMBER_MESSAGE = 'El número de seguimiento no es válido';

// Se normaliza antes de medirlo, igual que al registrar el paquete.
export const trackingParamsSchema = z.object({
  trackingNumber: z
    .string()
    .transform(normalizeTrackingNumber)
    .pipe(
      z
        .string({ error: INVALID_TRACKING_NUMBER_MESSAGE })
        .max(TRACKING_NUMBER_MAX_LENGTH, INVALID_TRACKING_NUMBER_MESSAGE),
    ),
});
