import { findPendingLabelPackages } from '../repositories/pendingLabels.repository.js';

export function listPendingLabels() {
  return findPendingLabelPackages();
}
