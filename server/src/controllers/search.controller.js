import { searchPackages } from '../services/search.service.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function listPackages(request, response) {
  const { items, ...pageInfo } = await searchPackages(request.query);
  response.json({ items: items.map(toPackageResponse), ...pageInfo });
}
