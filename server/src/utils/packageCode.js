export const PACKAGE_CODE_PREFIX = 'MDE';
// Sin 0, O, 1, I ni L: se confunden al leerlos en la etiqueta o al dictarlos.
export const PACKAGE_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const PACKAGE_CODE_LENGTH = 4;

const PACKAGE_CODE_BODY_PATTERN = new RegExp(
  `^[${PACKAGE_CODE_ALPHABET}]{${PACKAGE_CODE_LENGTH}}$`,
);

// Recepción puede teclear solo los 4 caracteres o el código completo, con o sin
// guion y en minúsculas; en la BBDD siempre se guarda como MDE-XXXX.
export function normalizePackageCode(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const compact = value.replace(/[\s-]/g, '').toUpperCase();
  const hasPrefix =
    compact.length === PACKAGE_CODE_PREFIX.length + PACKAGE_CODE_LENGTH &&
    compact.startsWith(PACKAGE_CODE_PREFIX);
  const body = hasPrefix ? compact.slice(PACKAGE_CODE_PREFIX.length) : compact;

  return PACKAGE_CODE_BODY_PATTERN.test(body)
    ? `${PACKAGE_CODE_PREFIX}-${body}`
    : null;
}
