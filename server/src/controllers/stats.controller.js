import { getStats } from '../services/stats.service.js';

export async function getStatsHandler(request, response) {
  response.json(await getStats(request.query.from, request.query.to));
}
