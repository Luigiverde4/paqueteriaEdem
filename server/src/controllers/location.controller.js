import { changeLocation } from '../services/location.service.js';
import { HTTP_OK } from '../utils/httpError.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function patchLocation(request, response) {
  const updatedPackage = await changeLocation(
    request.params.code,
    request.body?.location,
    request.staff.id,
  );
  response.status(HTTP_OK).json(toPackageResponse(updatedPackage));
}
