import { model } from '@medusajs/framework/utils';

export const CheckoutIntent = model.define('looktop_checkout_intent', {
  id: model.id().primaryKey(),
  cart_id: model.text(),
  session_ref_hash: model.text().nullable(),
  state: model
    .enum(['OPEN', 'PROCESSING', 'COMPLETED', 'FAILED', 'UNKNOWN_RECONCILIATION', 'EXPIRED'])
    .default('OPEN'),
  order_id: model.text().nullable(),
  expires_at: model.dateTime().nullable(),
});
