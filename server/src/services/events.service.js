// Recibe el cliente de la transacción ($transaction) en vez de usar el global, para
// que el cambio del paquete y su evento se guarden juntos o no se guarde ninguno.
export function recordEvent({
  transaction,
  packageId,
  staffId,
  type,
  details,
}) {
  return transaction.packageEvent.create({
    data: { packageId, staffId, type, details },
  });
}
