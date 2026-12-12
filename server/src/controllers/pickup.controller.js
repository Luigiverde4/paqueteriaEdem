import {
  getPackageByCode,
  getSignature,
  pickUpPackage,
} from '../services/pickup.service.js';
import { HTTP_OK } from '../utils/httpError.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function getPackage(req, res) {
  const packageWithEvents = await getPackageByCode(req.params.code);
  res.status(HTTP_OK).json(toPackageResponse(packageWithEvents));
}

export async function postPickup(req, res) {
  const deliveredPackage = await pickUpPackage(
    req.params.code,
    req.body,
    req.staff.id,
  );
  res.status(HTTP_OK).json(toPackageResponse(deliveredPackage));
}

export async function getPackageSignature(req, res) {
  const signature = await getSignature(req.params.code);
  // Es un dato personal: que no quede guardada en la caché de un ordenador
  // compartido de recepción, y que el navegador no la interprete como otra cosa.
  res
    .status(HTTP_OK)
    .type('image/png')
    .set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    .send(signature);
}
