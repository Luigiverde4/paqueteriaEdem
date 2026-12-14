// Se usa al guardar y al consultar, para que «1z 999-aa1» y «1Z999AA1» sean el
// mismo número aunque cada transportista lo imprima con otro formato.
export function normalizeTrackingNumber(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/[\s-]/g, '').toUpperCase();
  return normalized === '' ? null : normalized;
}
