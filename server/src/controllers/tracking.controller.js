import { trackingParamsSchema } from '../schemas/tracking.schema.js';
import { findPackagesByTrackingNumber } from '../services/tracking.service.js';

export async function getTrackedPackages(request, response) {
  const { trackingNumber } = trackingParamsSchema.parse(request.params);
  const trackedPackages = await findPackagesByTrackingNumber(trackingNumber);
  response.json(trackedPackages);
}
