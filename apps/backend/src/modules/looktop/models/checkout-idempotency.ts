import { model } from '@medusajs/framework/utils';

export const CheckoutIdempotency = model.define('looktop_checkout_idempotency', {
  id: model.id().primaryKey(),
  scope: model.text(),
  key_hash: model.text(),
  request_hash: model.text(),
  state: model.enum(['PROCESSING', 'SUCCEEDED', 'FAILED_FINAL', 'UNKNOWN_RECONCILIATION']).default('PROCESSING'),
  result_ref: model.text().nullable(),
  expires_at: model.dateTime(),
});
