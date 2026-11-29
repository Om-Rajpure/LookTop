import { model } from '@medusajs/framework/utils';

export const WebhookInbox = model.define('looktop_webhook_inbox', {
  id: model.id().primaryKey(),
  provider: model.text(),
  provider_event_id: model.text(),
  event_type: model.text(),
  signature_valid: model.boolean().default(false),
  received_at: model.dateTime(),
  payload: model.json().nullable(),
  processing_state: model
    .enum(['RECEIVED', 'VERIFIED', 'PROCESSING', 'PROCESSED', 'RETRY', 'REJECTED', 'DEAD_LETTER'])
    .default('RECEIVED'),
  processed_at: model.dateTime().nullable(),
  last_error_code: model.text().nullable(),
});
