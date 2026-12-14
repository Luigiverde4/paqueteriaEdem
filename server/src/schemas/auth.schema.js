import { z } from 'zod';

const MISSING_CREDENTIALS_MESSAGE = 'El email y la contraseña son obligatorios';

// Sin tope de longitud: un email o una contraseña demasiado largos no son un 400
// sino unas credenciales que no son de nadie (401), y eso lo decide el service.
export const loginSchema = z.object({
  // «Recepcion@EDEM.es » y «recepcion@edem.es» son el mismo empleado y gastan los
  // mismos intentos en el límite de login.
  email: z
    .string({ error: MISSING_CREDENTIALS_MESSAGE })
    .trim()
    .toLowerCase()
    .min(1, MISSING_CREDENTIALS_MESSAGE),
  password: z
    .string({ error: MISSING_CREDENTIALS_MESSAGE })
    .min(1, MISSING_CREDENTIALS_MESSAGE),
});
