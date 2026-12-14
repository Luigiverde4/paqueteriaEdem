import { z } from 'zod';
import { requiredText } from './common.schema.js';

const MAX_PICKED_UP_BY_NAME_LENGTH = 100;
// Una firma a mano alzada en PNG ocupa unas decenas de KB; 500 KB deja margen de
// sobra y queda por debajo del límite de express.json una vez pasada a base64.
const MAX_SIGNATURE_BYTES = 500 * 1024;

const SIGNATURE_DATA_URL_PREFIX = 'data:image/png;base64,';
// Los 4 primeros bytes de cualquier PNG: comprobarlos evita guardar otra cosa
// disfrazada con la cabecera de data URL.
const PNG_MAGIC_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const NOT_PNG_MESSAGE = 'La firma tiene que ser una imagen PNG';

function decodeSignature(dataUrl) {
  return Buffer.from(dataUrl.slice(SIGNATURE_DATA_URL_PREFIX.length), 'base64');
}

function hasPngMagicBytes(signature) {
  return signature.subarray(0, PNG_MAGIC_BYTES.length).equals(PNG_MAGIC_BYTES);
}

export const pickupSchema = z.object({
  pickedUpByName: requiredText({
    maxLength: MAX_PICKED_UP_BY_NAME_LENGTH,
    missingMessage: 'Indica el nombre de quien recoge el paquete',
    tooLongMessage: `El nombre no puede superar los ${MAX_PICKED_UP_BY_NAME_LENGTH} caracteres`,
  }),
  // Llega como data URL y sale como Buffer, que es como se guarda.
  signature: z
    .string({ error: NOT_PNG_MESSAGE })
    .startsWith(SIGNATURE_DATA_URL_PREFIX, NOT_PNG_MESSAGE)
    .transform(decodeSignature)
    .refine(hasPngMagicBytes, { error: NOT_PNG_MESSAGE, abort: true })
    .refine(
      signature => signature.length <= MAX_SIGNATURE_BYTES,
      'La firma es demasiado grande',
    ),
});
