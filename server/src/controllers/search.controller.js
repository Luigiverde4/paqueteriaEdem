import { searchPackages } from '../services/search.service.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function listPackages(request, response) {
  const foundPackages = await searchPackages(request.query);
  response.json(foundPackages.map(toPackageResponse));
}
