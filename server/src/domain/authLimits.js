// Longitudes máximas de las credenciales. Las comparten el login y el límite de
// intentos, para que los dos traten igual un valor demasiado largo.
// 254 es la longitud máxima de una dirección de email (RFC 5321).
export const EMAIL_MAX_LENGTH = 254;
// Tope para no hashear megas de texto: una contraseña real nunca llega a tanto.
export const PASSWORD_MAX_LENGTH = 128;
