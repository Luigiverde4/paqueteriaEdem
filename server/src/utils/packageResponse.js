// Todos los endpoints devuelven el paquete con esta función, para que la firma
// (un dato personal y pesado) no viaje nunca en un JSON por descuido. Se lee
// aparte con GET /packages/:code/signature.
// El parámetro no se llama «package» porque es una palabra reservada en los módulos.
// Los repositorios que no leen la firma de la BBDD (para no cargar los bytes)
// ya traen hasSignature calculado, y se respeta.
export function toPackageResponse(packageRecord) {
  const { signature, hasSignature, ...packageFields } = packageRecord;
  return {
    ...packageFields,
    hasSignature: hasSignature ?? Boolean(signature),
  };
}
