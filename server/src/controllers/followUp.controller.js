import {
  listForgottenPackages,
  notifyRecipient,
} from '../services/followUp.service.js';
import { HTTP_CREATED } from '../utils/httpError.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function listForgotten(request, response) {
  const forgottenPackages = await listForgottenPackages(request.query.days);
  response.json(forgottenPackages.map(toPackageResponse));
}

export async function notify(request, response) {
  const notificationEvent = await notifyRecipient(
    request.params.code,
    request.body?.channel,
    request.staff.id,
  );
  response.status(HTTP_CREATED).json(notificationEvent);
}
