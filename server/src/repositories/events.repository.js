// Solo lo importan otros repositorios, nunca un service: cada escritura sobre un
// paquete abre su propio $transaction y le pasa aquí ese cliente, para que el cambio
// y su evento se guarden juntos o no se guarde ninguno.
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
