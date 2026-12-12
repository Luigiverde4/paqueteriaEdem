import { listForgottenPackages } from '../services/followUp.service.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function listForgotten(request, response) {
  const forgottenPackages = await listForgottenPackages(request.query.days);
  response.json(forgottenPackages.map(toPackageResponse));
}
