import { searchQuerySchema } from '../schemas/search.schema.js';
import { searchPackages } from '../services/search.service.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function listPackages(request, response) {
  const { items, ...pageInfo } = await searchPackages(
    searchQuerySchema.parse(request.query),
  );
  response.json({ items: items.map(toPackageResponse), ...pageInfo });
}
