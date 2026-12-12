import {
  getPackageByCode,
  getSignature,
  pickUpPackage,
} from '../services/pickup.service.js';
import { HTTP_OK } from '../utils/httpError.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function getPackage(request, response) {
  const packageWithEvents = await getPackageByCode(request.params.code);
  response.status(HTTP_OK).json(toPackageResponse(packageWithEvents));
}

export async function postPickup(request, response) {
  const deliveredPackage = await pickUpPackage(
    request.params.code,
    request.body,
    request.staff.id,
  );
  response.status(HTTP_OK).json(toPackageResponse(deliveredPackage));
}

export async function getPackageSignature(request, response) {
  const signature = await getSignature(request.params.code);
  // Es un dato personal: que no quede guardada en la caché de un ordenador
  // compartido de recepción, y que el navegador no la interprete como otra cosa.
  response
    .status(HTTP_OK)
    .type('image/png')
    .set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    .send(signature);
}
