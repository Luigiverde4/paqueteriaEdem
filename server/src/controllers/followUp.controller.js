import {
  listForgottenPackages,
  notifyRecipient,
  returnPackage,
} from '../services/followUp.service.js';
import { forgottenQuerySchema } from '../schemas/followUp.schema.js';
import { HTTP_CREATED } from '../utils/httpError.js';
import { toPackageResponse } from '../utils/packageResponse.js';

export async function listForgotten(request, response) {
  const { items, ...pageInfo } = await listForgottenPackages(
    forgottenQuerySchema.parse(request.query),
  );
  response.json({ items: items.map(toPackageResponse), ...pageInfo });
}

export async function notify(request, response) {
  const notificationEvent = await notifyRecipient(
    request.params.code,
    request.body.channel,
    request.staff.id,
  );
  response.status(HTTP_CREATED).json(notificationEvent);
}

export async function returnToCarrier(request, response) {
  const returnedPackage = await returnPackage(
    request.params.code,
    request.body.reason,
    request.staff.id,
  );
  response.json(toPackageResponse(returnedPackage));
}
