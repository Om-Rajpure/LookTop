import { model } from '@medusajs/framework/utils';

export const RiskFlag = model.define('looktop_risk_flag', {
  id: model.id().primaryKey(),
  subject_ref: model.text(),
  reason_code: model.text(),
  severity: model.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  source: model.text(),
  expires_at: model.dateTime().nullable(),
  reviewed_by: model.text().nullable(),
});
