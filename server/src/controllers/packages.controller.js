import {
  createPackage,
  markPackageLabelPrinted,
} from '../services/packages.service.js';
import { HTTP_CREATED, HTTP_NO_CONTENT } from '../utils/httpError.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function registerPackage(request, response) {
  const createdPackage = await createPackage(request.body, request.staff.id);
  response.status(HTTP_CREATED).json(toPackageResponse(createdPackage));
}

export async function markLabelAsPrinted(request, response) {
  await markPackageLabelPrinted(request.params.code);
  response.status(HTTP_NO_CONTENT).end();
}
