import { findPackagesByTrackingNumber } from '../services/tracking.service.js';

export async function getTrackedPackages(request, response) {
  const trackedPackages = await findPackagesByTrackingNumber(
    request.params.trackingNumber,
  );
  response.json(trackedPackages);
}
