import { statsQuerySchema } from '../schemas/stats.schema.js';
import { getStats } from '../services/stats.service.js';

export async function getStatsHandler(request, response) {
  const { from, to } = statsQuerySchema.parse(request.query);
  response.json(await getStats(from, to));
}
