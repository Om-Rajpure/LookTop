import { model } from '@medusajs/framework/utils';

export const ConsentLedger = model.define('looktop_consent_ledger', {
  id: model.id().primaryKey(),
  subject_ref: model.text(),
  purpose: model.text(),
  channel: model.text(),
  status: model.enum(['GRANTED', 'WITHDRAWN']).default('GRANTED'),
  source: model.text(),
  captured_at: model.dateTime(),
  withdrawn_at: model.dateTime().nullable(),
});
