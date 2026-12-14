import { z } from 'zod';
import { LOCATION_MAX_LENGTH } from '../domain/packageLimits.js';
import { requiredText } from './common.schema.js';

export const changeLocationSchema = z.object({
  location: requiredText({
    maxLength: LOCATION_MAX_LENGTH,
    missingMessage: 'Indica la nueva ubicación del paquete',
    tooLongMessage: `La ubicación no puede superar los ${LOCATION_MAX_LENGTH} caracteres`,
  }),
});
