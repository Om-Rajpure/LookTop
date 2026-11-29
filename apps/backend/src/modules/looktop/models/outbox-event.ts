import { model } from '@medusajs/framework/utils';

export const OutboxEvent = model.define('looktop_outbox_event', {
  id: model.id().primaryKey(),
  aggregate_type: model.text(),
  aggregate_id: model.text(),
  event_type: model.text(),
  payload: model.json(),
  published_at: model.dateTime().nullable(),
  attempt_count: model.number().default(0),
  next_attempt_at: model.dateTime().nullable(),
  last_error_code: model.text().nullable(),
});
