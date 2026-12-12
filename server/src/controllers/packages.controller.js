import { createPackage } from '../services/packages.service.js';
import { HTTP_CREATED } from '../utils/httpError.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function registerPackage(request, response) {
  const createdPackage = await createPackage(request.body, request.staff.id);
  response.status(HTTP_CREATED).json(toPackageResponse(createdPackage));
}
