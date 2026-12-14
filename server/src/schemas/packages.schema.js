import { z } from 'zod';
import {
  CARRIER_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  RECIPIENT_COMPANY_MAX_LENGTH,
  RECIPIENT_NAME_MAX_LENGTH,
  TRACKING_NUMBER_MAX_LENGTH,
} from '../domain/packageLimits.js';
import { normalizeTrackingNumber } from '../utils/normalize.js';
import { optionalText, requiredText } from './common.schema.js';

// El label lleva el artículo y el género para que concuerde «obligatorio» u
// «obligatoria» en el mensaje, que lee recepción.
function requiredField({ label, isFeminine, maxLength }) {
  const requiredWord = isFeminine ? 'obligatoria' : 'obligatorio';
  return requiredText({
    maxLength,
    missingMessage: `${label} es ${requiredWord}`,
    notTextMessage: `${label} tiene que ser un texto`,
    tooLongMessage: `${label} no puede tener más de ${maxLength} caracteres`,
  });
}

const TRACKING_NUMBER_LABEL = 'El número de seguimiento';

// z.object descarta los campos no declarados: así el cuerpo no puede fijar el
// código, el estado ni las fechas del paquete.
export const registerPackageSchema = z.object({
  recipientName: requiredField({
    label: 'El destinatario',
    isFeminine: false,
    maxLength: RECIPIENT_NAME_MAX_LENGTH,
  }),
  recipientCompany: optionalText({
    label: 'La empresa',
    maxLength: RECIPIENT_COMPANY_MAX_LENGTH,
  }),
  carrier: requiredField({
    label: 'El transportista',
    isFeminine: false,
    maxLength: CARRIER_MAX_LENGTH,
  }),
  // Se normaliza antes de medirlo, porque es así como se guarda y como se compara
  // en la consulta pública.
  trackingNumber: z
    .string({ error: `${TRACKING_NUMBER_LABEL} tiene que ser un texto` })
    .nullish()
    .transform(normalizeTrackingNumber)
    .pipe(
      z
        .string()
        .max(
          TRACKING_NUMBER_MAX_LENGTH,
          `${TRACKING_NUMBER_LABEL} no puede tener más de ${TRACKING_NUMBER_MAX_LENGTH} caracteres`,
        )
        .nullable(),
    ),
  location: requiredField({
    label: 'La ubicación',
    isFeminine: true,
    maxLength: LOCATION_MAX_LENGTH,
  }),
  description: optionalText({
    label: 'La descripción',
    maxLength: DESCRIPTION_MAX_LENGTH,
  }),
});
