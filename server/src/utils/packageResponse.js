// Todos los endpoints devuelven el paquete con esta función, para que la firma
// (un dato personal y pesado) no viaje nunca en un JSON por descuido. Se lee
// aparte con GET /packages/:code/signature.
// El parámetro no se llama «package» porque es una palabra reservada en los módulos.
export function toPackageResponse(packageRecord) {
  const { signature, ...packageFields } = packageRecord;
  return { ...packageFields, hasSignature: Boolean(signature) };
}
