import { listPendingLabels } from '../services/pendingLabels.service.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function getPendingLabels(request, response) {
  const pendingPackages = await listPendingLabels();
  response.json(pendingPackages.map(toPackageResponse));
}
